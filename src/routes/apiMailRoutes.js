const express = require('express');
const router = express.Router();
const apiMailController = require('../controllers/apiMailController');
const { authMiddleware, requireRole } = require('../middlewares');

/**
 * Outbound Mailing Service API Routes (/api/mail)
 */
router.get('/status', apiMailController.getStatus);
router.get('/verify', apiMailController.verify);
router.post('/test', apiMailController.sendTest);
router.get('/outbox', authMiddleware, requireRole('ADMIN'), apiMailController.getOutbox);

module.exports = router;
