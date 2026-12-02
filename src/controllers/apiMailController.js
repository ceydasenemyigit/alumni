/**
 * ApiMailController
 * Exposes diagnostic and test endpoints for the Outbound Mailing Service (Mailtrap / SMTP).
 */

const mailService = require('../services/mailService');

// GET /api/mail/status - Check Mailtrap/SMTP configuration status (no secrets exposed)
exports.getStatus = (req, res) => {
  res.status(200).json({
    success: true,
    data: mailService.getStatus()
  });
};

// GET /api/mail/verify - Verify live SMTP handshake with Mailtrap
exports.verify = async (req, res) => {
  const result = await mailService.verifyConnection();
  res.status(200).json({
    success: true,
    data: result
  });
};

// POST /api/mail/test - Send a test email through Mailtrap (or console fallback)
exports.sendTest = async (req, res) => {
  try {
    const { to, subject, message } = req.body || {};
    const targetEmail = to || (req.user && req.user.email);

    if (!targetEmail) {
      return res.status(400).json({
        success: false,
        error: 'Bad Request',
        message: 'Recipient email address (to) is required.'
      });
    }

    const result = await mailService.sendTestEmail({
      to: targetEmail,
      subject,
      message
    });

    const statusCode = result.success ? 200 : 502;
    return res.status(statusCode).json({
      success: result.success,
      message: result.success
        ? (result.mode === 'smtp'
          ? 'Test email dispatched to Mailtrap inbox successfully.'
          : 'Test email logged in console fallback mode (configure MAIL_USER and MAIL_PASS in .env to deliver to Mailtrap).')
        : `Mailtrap delivery failed: ${result.error}`,
      data: result
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      error: error.status === 400 ? 'Bad Request' : 'Server Error',
      message: error.message
    });
  }
};

// GET /api/mail/outbox - Inspect recent outbound emails (ADMIN only)
exports.getOutbox = (req, res) => {
  const outbox = mailService.getOutbox();
  res.status(200).json({
    success: true,
    count: outbox.length,
    data: outbox
  });
};
