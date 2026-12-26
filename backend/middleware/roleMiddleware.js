const User = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * Higher-order role authorization middleware (Module 10 syllabus pattern).
 * Usage: authorizeRoles(['admin']) or authorizeRoles(['organizer', 'admin'])
 */
const authorizeRoles = (allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'));
  }

  // Check if the authenticated user's role is included in the allowed list
  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(
        403,
        `Forbidden: ${req.user.role} accounts do not have permission to access this resource.`
      )
    );
  }

  next();
};

/**
 * Convenience wrapper keeping existing route calls like authorize('organizer', 'admin') working.
 */
const authorize = (...allowedRoles) => authorizeRoles(allowedRoles);

/**
 * Verification gate for organizer/recruiter actions (Modules 5 & 10).
 * Always checks the latest verification status directly in MongoDB so admin
 * approval, rejection, or suspension takes effect immediately.
 */
const requireVerifiedOrganizer = async (req, _res, next) => {
  try {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }

    // Administrators bypass organizer verification checks
    if (req.user.role === 'admin') {
      return next();
    }

    if (req.user.role !== 'organizer') {
      return next(
        new ApiError(403, 'Forbidden: Only approved organizers or admins can perform this action.')
      );
    }

    // Fetch fresh verification state from MongoDB (never trust stale client or JWT state)
    const freshOrganizer = await User.findById(req.user._id).select(
      'role isVerified verificationStatus isActive suspensionReason rejectionReason'
    );

    if (!freshOrganizer) {
      return next(new ApiError(401, 'Account associated with this session no longer exists.'));
    }

    req.user.isVerified = freshOrganizer.isVerified;
    req.user.verificationStatus = freshOrganizer.verificationStatus;
    req.user.isActive = freshOrganizer.isActive;

    if (freshOrganizer.verificationStatus === 'suspended' || !freshOrganizer.isActive) {
      return next(
        new ApiError(
          403,
          'Your organization account is suspended. You cannot perform this action until an administrator reactivates your account.'
        )
      );
    }

    if (freshOrganizer.verificationStatus !== 'verified' || !freshOrganizer.isVerified) {
      return next(
        new ApiError(
          403,
          'Your organization must be approved by an administrator before you can perform this action.'
        )
      );
    }

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { authorize, authorizeRoles, requireVerifiedOrganizer };
