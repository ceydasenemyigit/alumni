const crypto = require('crypto');
const userModel = require('../models/userModel');
const alumniProfileModel = require('../models/alumniProfileModel');
const departmentModel = require('../models/departmentModel');
const { generateToken } = require('../middlewares/authMiddleware');
const mailService = require('../services/mailService');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes
const passwordResetTokens = new Map();

function createPasswordResetToken(user) {
  const token = crypto.randomBytes(24).toString('hex');
  passwordResetTokens.set(token, {
    userId: user.id,
    email: user.email,
    expiresAt: Date.now() + RESET_TOKEN_TTL_MS,
    used: false
  });
  return token;
}

function getValidResetRecord(token) {
  if (!token) return null;
  const record = passwordResetTokens.get(String(token).trim());
  if (!record || record.used || Date.now() > record.expiresAt) {
    return null;
  }
  return record;
}

function buildBaseUrl(req) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  const host = req.get && req.get('host');
  if (host) return `${req.protocol || 'http'}://${host}`;
  return `http://localhost:${process.env.PORT || 3000}`;
}

/**
 * AuthController - Handles user registration, login, logout and session state
 */

// GET /register - Render the registration page
exports.getRegister = async (req, res) => {
  try {
    const departments = await departmentModel.findAll();
    res.render('auth/register', {
      title: 'Create Your Account — Register',
      departments,
      error: null,
      formData: {},
      success: null
    });
  } catch (err) {
    res.status(500).render('error', {
      title: 'Registration Service Error',
      message: 'Unable to load registration form: ' + err.message
    });
  }
};

// Helper: Validate registration payload
function validateRegistration(data, isWebForm = false) {
  const firstName = (data.first_name || data.firstName || '').trim();
  const lastName = (data.last_name || data.lastName || '').trim();
  const email = (data.email || '').trim().toLowerCase();
  const password = (data.password || '').trim();
  const confirmPassword = (data.confirm_password || data.confirmPassword || '').trim();
  const role = (data.role || 'ALUMNI').trim().toUpperCase();
  const department = (data.department || data.department_name || '').trim();
  const gradYear = data.graduation_year ? parseInt(data.graduation_year, 10) : null;
  const termsAccepted = data.terms_accepted === true || data.terms_accepted === 'true' || data.terms_accepted === 'on' || data.terms_accepted === '1';

  if (!firstName) {
    const err = new Error('First name (Ad) is required.');
    err.status = 400;
    throw err;
  }

  if (!lastName) {
    const err = new Error('Last name (Soyad) is required.');
    err.status = 400;
    throw err;
  }

  if (!email) {
    const err = new Error('Email address is required.');
    err.status = 400;
    throw err;
  }

  if (!EMAIL_REGEX.test(email)) {
    const err = new Error('Please enter a valid institutional or personal email address.');
    err.status = 400;
    throw err;
  }

  if (!password) {
    const err = new Error('Password is required.');
    err.status = 400;
    throw err;
  }

  if (password.length < 6) {
    const err = new Error('Password must be at least 6 characters in length.');
    err.status = 400;
    throw err;
  }

  if (confirmPassword && password !== confirmPassword) {
    const err = new Error('Passwords do not match. Please re-enter your password.');
    err.status = 400;
    throw err;
  }

  if (isWebForm && !termsAccepted) {
    const err = new Error('You must accept the Alumni Honor Code and Terms of Service to create an account.');
    err.status = 400;
    throw err;
  }

  if (!['STUDENT', 'ALUMNI'].includes(role)) {
    const err = new Error('Self-registration role must be either STUDENT or ALUMNI.');
    err.status = 400;
    throw err;
  }

  return {
    firstName,
    lastName,
    email,
    password,
    role,
    department,
    gradYear,
    currentCompany: (data.current_company || '').trim(),
    currentTitle: (data.current_title || '').trim(),
    linkedinUrl: (data.linkedin_url || '').trim(),
    bio: (data.bio || '').trim()
  };
}

// POST /register - Handle HTML form registration submission
exports.postRegister = async (req, res) => {
  let departments = [];
  try {
    departments = await departmentModel.findAll();
  } catch (e) {
    departments = [];
  }

  try {
    const validated = validateRegistration(req.body, true);

    // Check duplicate email
    const existing = await userModel.findByEmail(validated.email);
    if (existing) {
      const err = new Error(`An account with email '${validated.email}' is already registered. Please sign in or use another email.`);
      err.status = 409;
      throw err;
    }

    // Create user
    const newUser = await userModel.create({
      first_name: validated.firstName,
      last_name: validated.lastName,
      email: validated.email,
      password: validated.password,
      role: validated.role,
      department: validated.department,
      graduation_year: validated.gradYear,
      is_verified: true
    });

    // If ALUMNI and profile details provided, initialize 1:1 alumni profile
    if (validated.role === 'ALUMNI' && (validated.currentCompany || validated.currentTitle || validated.linkedinUrl || validated.bio)) {
      try {
        await alumniProfileModel.create({
          user_id: newUser.id,
          current_company: validated.currentCompany,
          current_title: validated.currentTitle,
          linkedin_url: validated.linkedinUrl,
          bio: validated.bio
        });
      } catch (profileErr) {
        console.warn('Alumni profile creation warning:', profileErr.message);
      }
    }

    // Automatically log in the newly registered user via cookie
    const token = generateToken(newUser);
    if (res.setAuthCookie) {
      res.setAuthCookie(token);
    }

    // Dispatch non-blocking onboarding welcome email via Mailtrap / Outbound MailService
    mailService.sendWelcomeEmail(newUser).catch((mailErr) => {
      console.warn('Welcome email warning:', mailErr.message);
    });

    // Redirect to profile with welcome flag
    res.redirect(`/users/${newUser.id}?registered=true`);
  } catch (err) {
    res.status(err.status || 400).render('auth/register', {
      title: 'Create Your Account — Register',
      departments,
      error: err.message,
      formData: req.body,
      success: null
    });
  }
};

// POST /api/auth/register or /api/register - REST API endpoint for registration
exports.apiRegister = async (req, res) => {
  try {
    const validated = validateRegistration(req.body, false);

    // Check duplicate email
    const existing = await userModel.findByEmail(validated.email);
    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'Conflict',
        message: `An account with email '${validated.email}' is already registered.`
      });
    }

    const newUser = await userModel.create({
      first_name: validated.firstName,
      last_name: validated.lastName,
      email: validated.email,
      password: validated.password,
      role: validated.role,
      department: validated.department,
      graduation_year: validated.gradYear,
      is_verified: true
    });

    let profile = null;
    if (validated.role === 'ALUMNI' && (validated.currentCompany || validated.currentTitle || validated.linkedinUrl || validated.bio)) {
      try {
        profile = await alumniProfileModel.create({
          user_id: newUser.id,
          current_company: validated.currentCompany,
          current_title: validated.currentTitle,
          linkedin_url: validated.linkedinUrl,
          bio: validated.bio
        });
      } catch (profileErr) {
        console.warn('Alumni profile creation warning:', profileErr.message);
      }
    }

    const token = generateToken(newUser);
    if (res.setAuthCookie) {
      res.setAuthCookie(token);
    }

    // Dispatch non-blocking onboarding welcome email via Mailtrap / Outbound MailService
    mailService.sendWelcomeEmail(newUser).catch((mailErr) => {
      console.warn('Welcome email warning:', mailErr.message);
    });

    res.status(201).json({
      success: true,
      message: 'Account registered successfully! A welcome email has been dispatched.',
      token,
      mailDispatched: true,
      data: {
        user: newUser,
        profile: profile
      }
    });
  } catch (err) {
    res.status(err.status || 400).json({
      success: false,
      error: err.status === 409 ? 'Conflict' : 'Validation Error',
      message: err.message
    });
  }
};

// GET /login - Render login page
exports.getLogin = (req, res) => {
  if (req.user) {
    return res.redirect('/users/' + req.user.id);
  }

  res.render('auth/login', {
    title: 'Sign In — Alumni Portal',
    error: null,
    registered: req.query.registered === 'true',
    logged_out: req.query.logged_out === 'true',
    password_reset: req.query.reset === 'true',
    redirect: req.query.redirect || ''
  });
};

// POST /login - Process Web Form Login
exports.postLogin = async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = (req.body.password || '').trim();
  const redirectTarget = req.body.redirect || req.query.redirect || '';

  if (!email || !password) {
    return res.status(400).render('auth/login', {
      title: 'Sign In — Alumni Portal',
      error: 'Please enter both email address and password.',
      registered: false,
      logged_out: false,
      redirect: redirectTarget
    });
  }

  try {
    const user = await userModel.findByEmail(email);
    if (!user || !userModel.verifyPassword(user, password)) {
      return res.status(401).render('auth/login', {
        title: 'Sign In — Alumni Portal',
        error: 'Invalid email address or password. Please try again.',
        registered: false,
        logged_out: false,
        redirect: redirectTarget
      });
    }

    // Generate token and issue HTTP-only auth cookie
    const token = generateToken(user);
    if (res.setAuthCookie) {
      res.setAuthCookie(token);
    }

    // Redirect to requested page or user profile
    const safeRedirect = redirectTarget && redirectTarget.startsWith('/') ? redirectTarget : `/users/${user.id}`;
    res.redirect(safeRedirect);
  } catch (err) {
    res.status(500).render('auth/login', {
      title: 'Sign In — Alumni Portal',
      error: 'Authentication error: ' + err.message,
      registered: false,
      logged_out: false,
      redirect: redirectTarget
    });
  }
};

// POST /logout or GET /logout - Web Form Logout
exports.postLogout = (req, res) => {
  if (res.clearAuthCookie) {
    res.clearAuthCookie();
  }
  res.redirect('/login?logged_out=true');
};

exports.getLogout = (req, res) => {
  if (res.clearAuthCookie) {
    res.clearAuthCookie();
  }
  res.redirect('/login?logged_out=true');
};

// POST /api/auth/login or /api/login - REST API Login
exports.apiLogin = async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = (req.body.password || '').trim();

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      message: 'Email and password are required.'
    });
  }

  try {
    const user = await userModel.findByEmail(email);
    if (!user || !userModel.verifyPassword(user, password)) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Invalid email address or password.'
      });
    }

    const token = generateToken(user);
    if (res.setAuthCookie) {
      res.setAuthCookie(token);
    }

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        department: user.department || user.department_name,
        graduation_year: user.graduation_year,
        is_verified: user.is_verified
      }
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: err.message
    });
  }
};

// POST /api/auth/logout or /api/logout - REST API Logout
exports.apiLogout = (req, res) => {
  if (res.clearAuthCookie) {
    res.clearAuthCookie();
  }
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.'
  });
};

// GET /api/auth/me or /api/me - REST API Current Authenticated User
exports.apiMe = (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Not authenticated. Please provide a valid Bearer token or cookie.'
    });
  }

  res.status(200).json({
    success: true,
    user: req.user
  });
};

// --- Password Recovery & Reset Workflows (Web + REST API) ---

// GET /forgot-password - Render Forgot Password page
exports.getForgotPassword = (req, res) => {
  res.render('auth/forgot-password', {
    title: 'Forgot Password — Alumni Portal',
    error: null,
    success: null,
    email: ''
  });
};

// POST /forgot-password - Process forgot password request & dispatch reset link via Mailtrap
exports.postForgotPassword = async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();

  if (!email || !EMAIL_REGEX.test(email)) {
    return res.status(400).render('auth/forgot-password', {
      title: 'Forgot Password — Alumni Portal',
      error: 'Please enter a valid email address.',
      success: null,
      email
    });
  }

  try {
    const user = await userModel.findByEmail(email);
    if (user) {
      const token = createPasswordResetToken(user);
      const resetUrl = `${buildBaseUrl(req)}/reset-password/${token}`;
      await mailService.sendPasswordResetEmail({
        user,
        resetUrl,
        token,
        expiresInMinutes: 30
      });
    }

    return res.status(200).render('auth/forgot-password', {
      title: 'Forgot Password — Alumni Portal',
      error: null,
      success: `If an account exists for ${email}, a password reset link has been sent to your email inbox (valid for 30 minutes).`,
      email
    });
  } catch (err) {
    return res.status(500).render('auth/forgot-password', {
      title: 'Forgot Password — Alumni Portal',
      error: 'Failed to process password reset request: ' + err.message,
      success: null,
      email
    });
  }
};

// GET /reset-password/:token - Render Reset Password form
exports.getResetPassword = (req, res) => {
  const { token } = req.params;
  const record = getValidResetRecord(token);

  if (!record) {
    return res.status(400).render('auth/reset-password', {
      title: 'Reset Password — Alumni Portal',
      token,
      validToken: false,
      email: null,
      error: 'This password reset link is invalid, expired, or has already been used. Please request a new one.'
    });
  }

  return res.render('auth/reset-password', {
    title: 'Reset Password — Alumni Portal',
    token,
    validToken: true,
    email: record.email,
    error: null
  });
};

// POST /reset-password/:token - Apply new password & send confirmation email
exports.postResetPassword = async (req, res) => {
  const { token } = req.params;
  const password = (req.body.password || '').trim();
  const confirmPassword = (req.body.confirm_password || '').trim();
  const record = getValidResetRecord(token);

  if (!record) {
    return res.status(400).render('auth/reset-password', {
      title: 'Reset Password — Alumni Portal',
      token,
      validToken: false,
      email: null,
      error: 'This password reset link is invalid, expired, or has already been used.'
    });
  }

  if (password.length < 6) {
    return res.status(400).render('auth/reset-password', {
      title: 'Reset Password — Alumni Portal',
      token,
      validToken: true,
      email: record.email,
      error: 'New password must be at least 6 characters long.'
    });
  }

  if (password !== confirmPassword) {
    return res.status(400).render('auth/reset-password', {
      title: 'Reset Password — Alumni Portal',
      token,
      validToken: true,
      email: record.email,
      error: 'Passwords do not match. Please re-enter both fields.'
    });
  }

  try {
    const updatedUser = await userModel.updatePassword(record.userId, password);
    record.used = true;

    mailService.sendPasswordChangedEmail(updatedUser).catch((mailErr) => {
      console.warn('Password changed email warning:', mailErr.message);
    });

    return res.redirect('/login?reset=true');
  } catch (err) {
    return res.status(err.status || 500).render('auth/reset-password', {
      title: 'Reset Password — Alumni Portal',
      token,
      validToken: true,
      email: record.email,
      error: err.message
    });
  }
};

// POST /api/auth/forgot-password - REST API password reset trigger
exports.apiForgotPassword = async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();

  if (!email || !EMAIL_REGEX.test(email)) {
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      message: 'A valid email address is required.'
    });
  }

  try {
    const user = await userModel.findByEmail(email);
    let mailResult = null;
    let resetToken = null;

    if (user) {
      resetToken = createPasswordResetToken(user);
      const resetUrl = `${buildBaseUrl(req)}/reset-password/${resetToken}`;
      mailResult = await mailService.sendPasswordResetEmail({
        user,
        resetUrl,
        token: resetToken,
        expiresInMinutes: 30
      });
    }

    const payload = {
      success: true,
      message: `If an account exists for ${email}, a password reset email has been dispatched.`,
      mailDispatched: Boolean(mailResult && mailResult.success)
    };

    // Expose token only in automated test mode to enable full reset-flow integration testing
    if (process.env.NODE_ENV === 'test' && resetToken) {
      payload.testResetToken = resetToken;
    }

    return res.status(200).json(payload);
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: err.message
    });
  }
};

// POST /api/auth/reset-password (or /api/auth/reset-password/:token) - REST API password update
exports.apiResetPassword = async (req, res) => {
  const token = (req.params.token || req.body.token || '').trim();
  const password = (req.body.password || '').trim();
  const confirmPassword = req.body.confirm_password !== undefined ? String(req.body.confirm_password).trim() : password;

  const record = getValidResetRecord(token);
  if (!record) {
    return res.status(400).json({
      success: false,
      error: 'Invalid Token',
      message: 'Password reset token is invalid, expired, or has already been used.'
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      message: 'New password must be at least 6 characters long.'
    });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      message: 'Passwords do not match.'
    });
  }

  try {
    const updatedUser = await userModel.updatePassword(record.userId, password);
    record.used = true;

    const mailResult = await mailService.sendPasswordChangedEmail(updatedUser);

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. A security confirmation email was sent.',
      mailDispatched: Boolean(mailResult && mailResult.success)
    });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      error: 'Reset Password Error',
      message: err.message
    });
  }
};
