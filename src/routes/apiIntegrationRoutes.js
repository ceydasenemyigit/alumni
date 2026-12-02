const express = require('express');
const router = express.Router();
const apiIntegrationController = require('../controllers/apiIntegrationController');

/**
 * Outbound External Integrations API Routes (/api/integrations)
 */
router.get('/status', apiIntegrationController.getAllStatus);
router.get('/github/status', apiIntegrationController.getGitHubStatus);
router.get('/github/:username', apiIntegrationController.getGitHubProfile);
router.get('/users/:id/github', apiIntegrationController.getUserGitHubPortfolio);

module.exports = router;
