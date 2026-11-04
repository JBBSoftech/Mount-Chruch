// API Permission Validation Middleware
// This middleware validates permissions on every API request

const ChurchConfig = require('../models/ChurchConfig');
const { PERMISSION_STRUCTURE } = require('../../frontend/lib/permissionConfig');

/**
 * Permission validation middleware
 * Checks if the user has permission to access the requested resource
 */
const validatePermission = (requiredService, requiredAction = 'view') => {
  return async (req, res, next) => {
    try {
      const user = req.user;
      
      // SYSTEM_ADMIN has full access
      if (user.role === 'SYSTEM_ADMIN') {
        return next();
      }

      // SUPER_ADMIN needs permission check
      if (user.role === 'SUPER_ADMIN') {
        if (!user.churchId) {
          return res.status(403).json({
            success: false,
            message: 'Church ID not found for user',
          });
        }

        // Fetch church configuration
        const config = await ChurchConfig.findOne({ churchId: user.churchId });
        if (!config) {
          return res.status(403).json({
            success: false,
            message: 'Church configuration not found',
          });
        }

        // Check if the service is enabled
        const serviceConfig = config.services.find(s => s.key === requiredService);
        if (!serviceConfig || !serviceConfig.enabled) {
          return res.status(403).json({
            success: false,
            message: `Service '${requiredService}' is not enabled for your church`,
          });
        }

        // Check if the action is allowed
        const allowedActions = serviceConfig.actions || ['view', 'create', 'edit', 'delete'];
        if (!allowedActions.includes(requiredAction)) {
          return res.status(403).json({
            success: false,
            message: `Action '${requiredAction}' is not allowed for service '${requiredService}'`,
          });
        }

        return next();
      }

      // Other roles are denied
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    } catch (error) {
      console.error('Permission validation error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error validating permissions',
      });
    }
  };
};

/**
 * Heading-level permission validation
 * Checks if a heading (category) is enabled
 */
const validateHeadingPermission = (requiredHeading) => {
  return async (req, res, next) => {
    try {
      const user = req.user;
      
      // SYSTEM_ADMIN has full access
      if (user.role === 'SYSTEM_ADMIN') {
        return next();
      }

      // SUPER_ADMIN needs permission check
      if (user.role === 'SUPER_ADMIN') {
        if (!user.churchId) {
          return res.status(403).json({
            success: false,
            message: 'Church ID not found for user',
          });
        }

        // Fetch church configuration
        const config = await ChurchConfig.findOne({ churchId: user.churchId });
        if (!config) {
          return res.status(403).json({
            success: false,
            message: 'Church configuration not found',
          });
        }

        // Check if the heading is enabled
        const headingEnabled = config.settings?.headingEnabled?.[requiredHeading];
        if (!headingEnabled) {
          return res.status(403).json({
            success: false,
            message: `Heading '${requiredHeading}' is not enabled for your church`,
          });
        }

        return next();
      }

      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    } catch (error) {
      console.error('Heading permission validation error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error validating heading permissions',
      });
    }
  };
};

/**
 * Core feature validation
 * Checks if a core feature is enabled
 */
const validateCoreFeature = (requiredFeature) => {
  return async (req, res, next) => {
    try {
      const user = req.user;
      
      // SYSTEM_ADMIN has full access
      if (user.role === 'SYSTEM_ADMIN') {
        return next();
      }

      // SUPER_ADMIN needs permission check
      if (user.role === 'SUPER_ADMIN') {
        if (!user.churchId) {
          return res.status(403).json({
            success: false,
            message: 'Church ID not found for user',
          });
        }

        // Fetch church configuration
        const config = await ChurchConfig.findOne({ churchId: user.churchId });
        if (!config) {
          return res.status(403).json({
            success: false,
            message: 'Church configuration not found',
          });
        }

        // Check if the core feature is enabled
        const coreFeatures = config.settings?.coreFeatures || {};
        if (!coreFeatures[requiredFeature]) {
          return res.status(403).json({
            success: false,
            message: `Core feature '${requiredFeature}' is not enabled for your church`,
          });
        }

        return next();
      }

      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    } catch (error) {
      console.error('Core feature validation error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error validating core feature permissions',
      });
    }
  };
};

module.exports = {
  validatePermission,
  validateHeadingPermission,
  validateCoreFeature,
};