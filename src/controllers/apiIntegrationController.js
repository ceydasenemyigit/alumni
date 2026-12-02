/**
 * ApiIntegrationController
 * Exposes RESTful endpoints for Outbound Integrations (GitHub Portfolio Enrichment + Service Telemetry).
 */

const githubService = require('../services/githubService');
const mailService = require('../services/mailService');
const userModel = require('../models/userModel');
const alumniProfileModel = require('../models/alumniProfileModel');

// GET /api/integrations/status - Combined telemetry for all outbound services
exports.getAllStatus = (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      mailing: mailService.getStatus(),
      github: githubService.getStatus()
    }
  });
};

// GET /api/integrations/github/status - GitHub API adapter status
exports.getGitHubStatus = (req, res) => {
  res.status(200).json({
    success: true,
    data: githubService.getStatus()
  });
};

// GET /api/integrations/github/:username - Fetch live GitHub profile & repositories
exports.getGitHubProfile = async (req, res) => {
  try {
    const bypassCache = req.query.refresh === 'true';
    const data = await githubService.getProfile(req.params.username, { bypassCache });

    return res.status(200).json({
      success: true,
      data
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      error: error.status === 404 ? 'Not Found' : error.status === 400 ? 'Bad Request' : 'Integration Error',
      message: error.message
    });
  }
};

// GET /api/integrations/users/:id/github - Enrich a registered user from alumni_profiles.github_url
exports.getUserGitHubPortfolio = async (req, res) => {
  try {
    const user = await userModel.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: `User ID ${req.params.id} not found.`
      });
    }

    const profile = await alumniProfileModel.findByUserId(user.id);
    if (!profile || !profile.github_url) {
      return res.status(404).json({
        success: false,
        error: 'Not Linked',
        message: `User ID ${user.id} has not linked a GitHub profile URL yet.`
      });
    }

    const githubData = await githubService.getProfile(profile.github_url, {
      bypassCache: req.query.refresh === 'true'
    });

    return res.status(200).json({
      success: true,
      data: {
        user_id: user.id,
        full_name: `${user.first_name} ${user.last_name}`.trim(),
        github_url: profile.github_url,
        github: githubData
      }
    });
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      error: error.status === 404 ? 'Not Found' : error.status === 400 ? 'Bad Request' : 'Integration Error',
      message: error.message
    });
  }
};
