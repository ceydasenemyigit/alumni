const userModel = require('../models/userModel');
const alumniProfileModel = require('../models/alumniProfileModel');
const githubService = require('../services/githubService');

/**
 * UserController - Handles server-side rendered HTML views for Users
 */

// GET /users - Listing view
exports.index = async (req, res) => {
  try {
    const users = await userModel.findAll(req.query);
    res.render('users/index', {
      title: 'Alumni User Directory',
      users,
      search: req.query.search || '',
      activeRole: req.query.role || ''
    });
  } catch (err) {
    res.status(500).render('error', {
      title: 'Directory Error',
      message: err.message
    });
  }
};

// GET /users/new - Render user creation form
exports.newForm = (req, res) => {
  res.render('users/new', {
    title: 'Register New User',
    error: null,
    formData: {}
  });
};

// POST /users - Create new user from web form
exports.create = async (req, res) => {
  try {
    const newUser = await userModel.create(req.body);
    res.redirect(`/users/${newUser.id}`);
  } catch (err) {
    res.status(err.status || 400).render('users/new', {
      title: 'Register New User',
      error: err.message,
      formData: req.body
    });
  }
};

// GET /users/:id - Render single user details view
exports.show = async (req, res) => {
  try {
    const user = await userModel.findById(req.params.id);
    if (!user) {
      return res.status(404).render('error', {
        title: 'User Not Found',
        message: `User with ID #${req.params.id} does not exist.`
      });
    }

    const alumniProfile = await alumniProfileModel.findByUserId(user.id).catch(() => null);
    let githubData = null;
    if (alumniProfile && alumniProfile.github_url) {
      githubData = await githubService.getProfile(alumniProfile.github_url).catch(() => null);
    }

    res.render('users/show', {
      title: `${user.first_name} ${user.last_name}`,
      user,
      alumniProfile,
      githubData
    });
  } catch (err) {
    res.status(500).render('error', {
      title: 'User Error',
      message: err.message
    });
  }
};

// GET /users/:id/edit - Render user edit form
exports.editForm = async (req, res) => {
  try {
    const user = await userModel.findById(req.params.id);
    if (!user) {
      return res.status(404).render('error', {
        title: 'User Not Found',
        message: `User with ID #${req.params.id} does not exist.`
      });
    }
    res.render('users/edit', {
      title: `Edit ${user.first_name} ${user.last_name}`,
      user,
      error: null
    });
  } catch (err) {
    res.status(500).render('error', {
      title: 'Edit Error',
      message: err.message
    });
  }
};

// POST /users/:id (or PUT) - Update user from form
exports.update = async (req, res) => {
  try {
    const updated = await userModel.update(req.params.id, req.body);
    res.redirect(`/users/${updated.id}`);
  } catch (err) {
    const user = (await userModel.findById(req.params.id)) || { id: req.params.id, ...req.body };
    res.status(err.status || 400).render('users/edit', {
      title: 'Edit User',
      user,
      error: err.message
    });
  }
};

// POST /users/:id/delete (or DELETE) - Remove user
exports.delete = async (req, res) => {
  try {
    await userModel.delete(req.params.id);
    res.redirect('/users');
  } catch (err) {
    res.status(err.status || 404).render('error', {
      title: 'Action Failed',
      message: err.message
    });
  }
};
