/**
 * Outbound Mailing Service (Mailtrap / SMTP Adapter)
 * Decouples controllers from email transport providers using Nodemailer.
 * Automatically delivers to Mailtrap Sandbox when MAIL_USER & MAIL_PASS are configured,
 * and falls back gracefully to console/dry-run mode in local dev without credentials or during tests.
 */

require('dotenv').config();
const nodemailer = require('nodemailer');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_OUTBOX_SIZE = 50;

class MailService {
  constructor() {
    this.transporter = null;
    this.transporterKey = null;
    this.outbox = [];
  }

  getConfig() {
    const driver = (process.env.MAIL_DRIVER || 'mailtrap').toLowerCase();
    const host = process.env.MAIL_HOST || 'sandbox.smtp.mailtrap.io';
    const port = parseInt(process.env.MAIL_PORT || '2525', 10);
    const secure = process.env.MAIL_SECURE === 'true';
    const user = (process.env.MAIL_USER || process.env.MAILTRAP_USER || '').trim();
    const pass = (process.env.MAIL_PASS || process.env.MAILTRAP_PASS || '').trim();
    const fromName = process.env.MAIL_FROM_NAME || 'Istanbul University Alumni Portal';
    const fromAddress = process.env.MAIL_FROM_ADDRESS || 'no-reply@alumni.istanbul.edu.tr';

    const hasRealCredentials =
      Boolean(user) &&
      Boolean(pass) &&
      !user.toLowerCase().startsWith('your_') &&
      !pass.toLowerCase().startsWith('your_');

    const isSmtpActive =
      driver !== 'console' &&
      process.env.NODE_ENV !== 'test' &&
      hasRealCredentials;

    return {
      driver,
      host,
      port,
      secure,
      user,
      pass,
      fromName,
      fromAddress,
      from: `"${fromName}" <${fromAddress}>`,
      hasRealCredentials,
      mode: isSmtpActive ? 'smtp' : 'console'
    };
  }

  getTransporter() {
    const cfg = this.getConfig();
    if (cfg.mode !== 'smtp') {
      return null;
    }

    const key = `${cfg.host}:${cfg.port}:${cfg.secure}:${cfg.user}`;
    if (!this.transporter || this.transporterKey !== key) {
      this.transporter = nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        auth: {
          user: cfg.user,
          pass: cfg.pass
        }
      });
      this.transporterKey = key;
    }

    return this.transporter;
  }

  getStatus() {
    const cfg = this.getConfig();
    return {
      provider: cfg.host.includes('mailtrap') ? 'Mailtrap' : 'SMTP',
      driver: cfg.driver,
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      from: cfg.from,
      configured: cfg.hasRealCredentials,
      mode: cfg.mode,
      outboxCount: this.outbox.length
    };
  }

  async verifyConnection() {
    const cfg = this.getConfig();
    const transporter = this.getTransporter();

    if (!transporter) {
      return {
        verified: false,
        mode: 'console',
        provider: cfg.host.includes('mailtrap') ? 'Mailtrap' : 'SMTP',
        message: 'Mailtrap credentials are not configured yet (running in console fallback mode). Set MAIL_USER and MAIL_PASS in .env.'
      };
    }

    try {
      await transporter.verify();
      return {
        verified: true,
        mode: 'smtp',
        provider: cfg.host.includes('mailtrap') ? 'Mailtrap' : 'SMTP',
        host: cfg.host,
        port: cfg.port,
        message: 'SMTP connection to Mailtrap verified successfully.'
      };
    } catch (error) {
      return {
        verified: false,
        mode: 'smtp',
        provider: cfg.host.includes('mailtrap') ? 'Mailtrap' : 'SMTP',
        host: cfg.host,
        port: cfg.port,
        error: error.message
      };
    }
  }

  recordOutbox(entry) {
    this.outbox.unshift(entry);
    if (this.outbox.length > MAX_OUTBOX_SIZE) {
      this.outbox.length = MAX_OUTBOX_SIZE;
    }
  }

  getOutbox() {
    return [...this.outbox];
  }

  clearOutbox() {
    this.outbox = [];
  }

  renderLayout({ badge, heading, bodyHtml, ctaLabel, ctaUrl }) {
    const appUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`;
    const resolvedCtaUrl = ctaUrl && ctaUrl.startsWith('http') ? ctaUrl : `${appUrl}${ctaUrl || '/dashboard'}`;

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:24px;background-color:#140c17;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#ffffff;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#1e1223;border:1px solid rgba(244,63,94,0.3);border-radius:16px;overflow:hidden;">
    <tr>
      <td style="padding:24px 28px;background:linear-gradient(135deg,#2a1226,#1a101e);border-bottom:1px solid rgba(255,255,255,0.08);">
        <span style="display:inline-block;background:linear-gradient(135deg,#f43f5e,#ec4899);color:#ffffff;font-size:11px;font-weight:700;letter-spacing:0.06em;padding:4px 12px;border-radius:9999px;text-transform:uppercase;">
          🎓 ${badge || 'Alumni Tracking System'}
        </span>
        <h1 style="margin:14px 0 0;font-size:22px;line-height:1.3;color:#ffffff;">${heading}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;font-size:15px;line-height:1.65;color:#e5d3df;">
        ${bodyHtml}
        ${ctaLabel ? `
        <div style="margin-top:24px;">
          <a href="${resolvedCtaUrl}" style="display:inline-block;background:#f43f5e;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:9999px;">
            ${ctaLabel}
          </a>
        </div>` : ''}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;background:#140c17;border-top:1px solid rgba(255,255,255,0.06);font-size:12px;color:#9f8496;">
        Istanbul University Alumni Tracking System &bull; Automated Outbound Notification
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  async sendMail({ to, subject, text, html, template = 'custom' }) {
    if (!to || !EMAIL_REGEX.test(String(to).trim())) {
      const err = new Error('Valid recipient email address (to) is required.');
      err.status = 400;
      throw err;
    }

    if (!subject || !String(subject).trim()) {
      const err = new Error('Email subject is required.');
      err.status = 400;
      throw err;
    }

    const cfg = this.getConfig();
    const recipient = String(to).trim().toLowerCase();
    const mailOptions = {
      from: cfg.from,
      to: recipient,
      subject: String(subject).trim(),
      text: text || '',
      html: html || `<p>${text || ''}</p>`
    };

    const transporter = this.getTransporter();
    const sentAt = new Date().toISOString();

    if (!transporter) {
      const messageId = `console-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const entry = {
        messageId,
        to: recipient,
        from: cfg.from,
        subject: mailOptions.subject,
        text: mailOptions.text,
        template,
        provider: cfg.host.includes('mailtrap') ? 'Mailtrap' : 'SMTP',
        mode: 'console',
        status: 'SIMULATED',
        sentAt
      };
      this.recordOutbox(entry);
      if (process.env.NODE_ENV !== 'test') {
        console.log(`📧 [MailService:console] -> To: ${recipient} | Subject: "${mailOptions.subject}"`);
      }
      return {
        success: true,
        ...entry
      };
    }

    try {
      const info = await transporter.sendMail(mailOptions);
      const entry = {
        messageId: info.messageId,
        to: recipient,
        from: cfg.from,
        subject: mailOptions.subject,
        text: mailOptions.text,
        template,
        provider: cfg.host.includes('mailtrap') ? 'Mailtrap' : 'SMTP',
        mode: 'smtp',
        status: 'SENT',
        accepted: info.accepted || [recipient],
        sentAt
      };
      this.recordOutbox(entry);
      console.log(`📧 [MailService:Mailtrap] Sent to ${recipient} (ID: ${info.messageId})`);
      return {
        success: true,
        ...entry
      };
    } catch (error) {
      const entry = {
        messageId: null,
        to: recipient,
        from: cfg.from,
        subject: mailOptions.subject,
        text: mailOptions.text,
        template,
        provider: cfg.host.includes('mailtrap') ? 'Mailtrap' : 'SMTP',
        mode: 'smtp',
        status: 'FAILED',
        error: error.message,
        sentAt
      };
      this.recordOutbox(entry);
      console.error(`⚠️ [MailService:Mailtrap] Delivery failed for ${recipient}: ${error.message}`);
      return {
        success: false,
        ...entry
      };
    }
  }

  async sendWelcomeEmail(user) {
    if (!user || !user.email) return null;
    const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Member';
    const roleLabel = (user.role || 'ALUMNI').toUpperCase();
    const portalPath = roleLabel === 'STUDENT' ? '/student' : roleLabel === 'ADMIN' ? '/admin' : '/alumni';

    const subject = `Welcome to Istanbul University Alumni Portal, ${user.first_name || 'Member'}!`;
    const text = [
      `Hello ${fullName},`,
      '',
      `Your ${roleLabel} account has been created successfully on the Istanbul University Alumni Tracking System.`,
      user.department ? `Department: ${user.department}` : '',
      user.graduation_year ? `Class Year: ${user.graduation_year}` : '',
      '',
      `Visit your workspace at: ${portalPath}`,
      '',
      '— Istanbul University Alumni Portal'
    ].filter(Boolean).join('\n');

    const html = this.renderLayout({
      badge: `${roleLabel} Onboarding`,
      heading: `Welcome aboard, ${fullName}!`,
      bodyHtml: `
        <p style="margin:0 0 14px;">Your <strong style="color:#fda4af;">${roleLabel}</strong> account has been created and verified on the Istanbul University Alumni Tracking System.</p>
        <div style="background:rgba(20,12,23,0.6);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px 16px;margin:16px 0;">
          <div><strong>Email:</strong> ${user.email}</div>
          <div><strong>Role:</strong> ${roleLabel}</div>
          ${user.department ? `<div><strong>Department:</strong> ${user.department}</div>` : ''}
          ${user.graduation_year ? `<div><strong>Class Year:</strong> ${user.graduation_year}</div>` : ''}
        </div>
        <p style="margin:0;">You can now explore alumni connections, apply to career vacancies, or publish opportunities from your personalized workspace.</p>
      `,
      ctaLabel: 'Open My Workspace →',
      ctaUrl: portalPath
    });

    return this.sendMail({
      to: user.email,
      subject,
      text,
      html,
      template: 'welcome'
    });
  }

  async sendApplicationSubmittedEmail({ applicant, job, application, poster = null }) {
    const results = [];

    if (applicant && applicant.email) {
      const jobTitle = job ? job.title : `Job #${application.job_posting_id}`;
      const company = job ? job.company : 'Partner Organization';
      const subject = `Application Received: ${jobTitle} at ${company}`;
      const text = `Hello ${applicant.first_name || 'Candidate'}, your application (#${application.id}) for ${jobTitle} at ${company} has been submitted with status ${application.status || 'PENDING'}.`;
      const html = this.renderLayout({
        badge: 'Application Receipt',
        heading: `Application Submitted (#${application.id})`,
        bodyHtml: `
          <p style="margin:0 0 14px;">Hi ${applicant.first_name || 'Candidate'}, we have received your application for:</p>
          <div style="background:rgba(20,12,23,0.6);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px 16px;margin:16px 0;">
            <div><strong>Position:</strong> ${jobTitle}</div>
            <div><strong>Company:</strong> ${company}</div>
            <div><strong>Current Status:</strong> <span style="color:#fde047;">${application.status || 'PENDING'}</span></div>
          </div>
          <p style="margin:0;">You can track status updates anytime from your personal applications tracker.</p>
        `,
        ctaLabel: 'Track My Applications →',
        ctaUrl: '/my/applications'
      });

      results.push(await this.sendMail({
        to: applicant.email,
        subject,
        text,
        html,
        template: 'application_submitted'
      }));
    }

    if (poster && poster.email && (!applicant || poster.email !== applicant.email)) {
      const applicantName = applicant
        ? `${applicant.first_name || ''} ${applicant.last_name || ''}`.trim() || applicant.email
        : `User #${application.user_id}`;
      const jobTitle = job ? job.title : `Job #${application.job_posting_id}`;
      const subject = `New Candidate Application for "${jobTitle}"`;
      const text = `Hello ${poster.first_name || 'Alumnus'}, ${applicantName} has applied to your posted vacancy "${jobTitle}". Review the candidate in your Alumni Workspace (/alumni).`;
      const html = this.renderLayout({
        badge: 'New Candidate Alert',
        heading: `New Applicant for ${jobTitle}`,
        bodyHtml: `
          <p style="margin:0 0 14px;">Hi ${poster.first_name || 'Alumnus'}, a new candidate applied to your vacancy.</p>
          <div style="background:rgba(20,12,23,0.6);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px 16px;margin:16px 0;">
            <div><strong>Candidate:</strong> ${applicantName}</div>
            <div><strong>Vacancy:</strong> ${jobTitle}</div>
            <div><strong>Application ID:</strong> #${application.id}</div>
          </div>
        `,
        ctaLabel: 'Review Candidate Pipeline →',
        ctaUrl: '/alumni'
      });

      results.push(await this.sendMail({
        to: poster.email,
        subject,
        text,
        html,
        template: 'new_candidate_alert'
      }));
    }

    return results;
  }

  async sendApplicationStatusEmail({ applicant, job, application, status }) {
    if (!applicant || !applicant.email) return null;

    const jobTitle = job ? job.title : `Job #${application.job_posting_id}`;
    const company = job ? job.company : 'Partner Organization';
    const cleanStatus = String(status || application.status || 'REVIEWING').toUpperCase();
    const subject = `Application Status Update: ${cleanStatus} — ${jobTitle}`;
    const text = `Hello ${applicant.first_name || 'Candidate'}, your application (#${application.id}) for ${jobTitle} at ${company} is now marked as ${cleanStatus}.`;
    const html = this.renderLayout({
      badge: 'Pipeline Status Update',
      heading: `Your Application is Now ${cleanStatus}`,
      bodyHtml: `
        <p style="margin:0 0 14px;">Hi ${applicant.first_name || 'Candidate'}, there is an update on your job application:</p>
        <div style="background:rgba(20,12,23,0.6);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px 16px;margin:16px 0;">
          <div><strong>Position:</strong> ${jobTitle}</div>
          <div><strong>Company:</strong> ${company}</div>
          <div><strong>Updated Status:</strong> <strong style="color:#fda4af;">${cleanStatus}</strong></div>
        </div>
      `,
      ctaLabel: 'View My Applications →',
      ctaUrl: '/my/applications'
    });

    return this.sendMail({
      to: applicant.email,
      subject,
      text,
      html,
      template: 'application_status_update'
    });
  }

  async sendPasswordResetEmail({ user, resetUrl, token, expiresInMinutes = 30 }) {
    if (!user || !user.email) return null;
    const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Member';
    const appUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`;
    const resolvedUrl = resetUrl || `${appUrl}/reset-password/${token}`;

    const subject = 'Reset Your Password — Istanbul University Alumni Portal';
    const text = [
      `Hello ${fullName},`,
      '',
      'We received a request to reset your password for the Istanbul University Alumni Tracking System.',
      `Open the link below within ${expiresInMinutes} minutes to choose a new password:`,
      resolvedUrl,
      '',
      'If you did not request a password reset, you can safely ignore this email.',
      '',
      '— Istanbul University Alumni Portal Security'
    ].join('\n');

    const html = this.renderLayout({
      badge: 'Password Recovery',
      heading: 'Reset Your Account Password',
      bodyHtml: `
        <p style="margin:0 0 14px;">Hello <strong style="color:#ffffff;">${fullName}</strong>,</p>
        <p style="margin:0 0 14px;">We received a request to reset the password associated with <strong style="color:#fda4af;">${user.email}</strong>.</p>
        <div style="background:rgba(20,12,23,0.6);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px 16px;margin:16px 0;">
          <div><strong>Link Validity:</strong> ${expiresInMinutes} minutes (single-use)</div>
          <div style="margin-top:6px;word-break:break-all;font-size:12px;color:#9f8496;"><strong>Reset URL:</strong> ${resolvedUrl}</div>
        </div>
        <p style="margin:0;font-size:13px;color:#9f8496;">If you did not request this change, no action is needed and your current password remains secure.</p>
      `,
      ctaLabel: 'Reset My Password →',
      ctaUrl: resolvedUrl
    });

    return this.sendMail({
      to: user.email,
      subject,
      text,
      html,
      template: 'password_reset'
    });
  }

  async sendPasswordChangedEmail(user) {
    if (!user || !user.email) return null;
    const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Member';

    const subject = 'Your Password Was Changed — Alumni Portal Security Notice';
    const text = `Hello ${fullName}, your password for the Istanbul University Alumni Tracking System was successfully updated at ${new Date().toISOString()}. If you did not make this change, contact administration immediately.`;
    const html = this.renderLayout({
      badge: 'Security Confirmation',
      heading: 'Password Updated Successfully',
      bodyHtml: `
        <p style="margin:0 0 14px;">Hello <strong style="color:#ffffff;">${fullName}</strong>,</p>
        <p style="margin:0 0 14px;">This is a confirmation that the password for <strong style="color:#fda4af;">${user.email}</strong> has been updated.</p>
        <p style="margin:0;font-size:13px;color:#9f8496;">Updated at: ${new Date().toISOString()}</p>
      `,
      ctaLabel: 'Sign In to Portal →',
      ctaUrl: '/login'
    });

    return this.sendMail({
      to: user.email,
      subject,
      text,
      html,
      template: 'password_changed'
    });
  }

  async sendTestEmail({ to, subject, message }) {
    const emailSubject = subject || 'Mailtrap Integration Test — Alumni Tracking System';
    const bodyText = message || 'This is a test email sent from the Istanbul University Alumni Tracking System via Mailtrap SMTP.';
    const html = this.renderLayout({
      badge: 'Mailtrap Integration Test',
      heading: 'Outbound Mailing Connected!',
      bodyHtml: `
        <p style="margin:0 0 14px;">${bodyText}</p>
        <p style="margin:0;color:#9f8496;font-size:13px;">Dispatched at: ${new Date().toISOString()}</p>
      `,
      ctaLabel: 'Open Alumni Portal →',
      ctaUrl: '/dashboard'
    });

    return this.sendMail({
      to,
      subject: emailSubject,
      text: bodyText,
      html,
      template: 'test'
    });
  }
}

module.exports = new MailService();
