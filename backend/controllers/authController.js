const crypto = require('crypto');
const User = require('../models/User');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const SavedOpportunity = require('../models/SavedOpportunity');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const { generateToken, setAuthCookie, clearAuthCookie } = require('../utils/generateToken');
const { setCsrfCookie, clearCsrfCookie, CSRF_COOKIE_NAME } = require('../middleware/securityMiddleware');
const { isEmailConfigured, sendPasswordResetEmail } = require('../services/emailService');
const { createNotification, notifyAdmins } = require('../services/notificationService');

// Strip hidden fields (handled by User schema toJSON) and attach profile completion %
const buildSafeUserPayload = (user) => {
  const safeUser = user.toJSON();
  safeUser.profileCompletion = user.calculateProfileCompletion
    ? user.calculateProfileCompletion()
    : 100;
  return safeUser;
};

/**
 * POST /api/auth/register
 * Public registration for student or organizer accounts ONLY.
 * Admin registration is strictly blocked.
 */
const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      college,
      degree,
      branch,
      academicYear,
      organizationName,
      organizationType,
      organizationWebsite,
      organizationDescription,
    } = req.body;

    // Never permit public registration of administrator accounts
    if (role === 'admin') {
      return next(new ApiError(403, 'Admin accounts cannot be registered publicly.'));
    }

    // Check if an account already exists with this email address
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return next(new ApiError(409, 'An account with this email address already exists.'));
    }

    const safeRole = role === 'organizer' ? 'organizer' : 'student';

    const userData = {
      name: name.trim(),
      email: normalizedEmail,
      password, // Hashed automatically by User model pre('save') hook using bcryptjs
      role: safeRole,
      phone: phone ? phone.trim() : '',
      isActive: true,
    };

    if (safeRole === 'student') {
      userData.college = college ? college.trim() : '';
      userData.degree = degree ? degree.trim() : '';
      userData.branch = branch ? branch.trim() : '';
      userData.academicYear = academicYear ? academicYear.trim() : '';
      userData.isVerified = true;
      userData.verificationStatus = 'verified';
    } else {
      // Every new organizer starts in 'pending' status until approved by an admin
      const now = new Date();
      userData.organizationName = organizationName ? organizationName.trim() : '';
      userData.organizationType = organizationType ? organizationType.trim() : '';
      userData.organizationWebsite = organizationWebsite ? organizationWebsite.trim() : '';
      userData.organizationDescription = organizationDescription
        ? organizationDescription.trim()
        : '';
      userData.isVerified = false;
      userData.verificationStatus = 'pending';
      userData.verificationRequestedAt = now;
      userData.verificationHistory = [
        {
          status: 'pending',
          note: 'Initial verification request submitted during registration.',
          changedAt: now,
          changedBy: null,
        },
      ];
    }

    // Save the new user document in MongoDB Atlas
    const newUser = await User.create(userData);

    // Issue JWT inside an HttpOnly cookie + paired CSRF token cookie
    const token = generateToken(newUser._id, newUser.role);
    setAuthCookie(res, token, true);
    const csrfToken = setCsrfCookie(res);

    await createNotification({
      user: newUser._id,
      title: safeRole === 'organizer' ? 'Account Verification Pending' : 'Welcome to OpportunityHub!',
      message:
        safeRole === 'student'
          ? 'Complete your profile and upload your resume to start applying for internships, hackathons, and more.'
          : 'Your organization details have been submitted successfully. Our admin team is reviewing your account. You will be able to publish opportunities once your account is approved.',
      type: safeRole === 'organizer' ? 'verification' : 'system',
    });

    if (safeRole === 'organizer') {
      await notifyAdmins({
        title: 'New Recruiter Verification Request',
        message: `${newUser.organizationName || newUser.name} (${newUser.email}) registered as an organizer and is awaiting admin verification.`,
        type: 'verification',
      });
    }

    return res.status(201).json({
      success: true,
      message:
        safeRole === 'organizer'
          ? 'Organizer account created successfully. Verification is pending admin review.'
          : 'Student account created successfully.',
      data: {
        user: buildSafeUserPayload(newUser),
        csrfToken,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/login
 * Verifies user email and password, then issues a JWT in an HttpOnly cookie.
 */
const login = async (req, res, next) => {
  try {
    const { email, password, rememberMe = true } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    // Explicitly include password field because User schema sets select: false
    const existingUser = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!existingUser) {
      return next(new ApiError(401, 'Invalid email or password.'));
    }

    // Compare plain password with stored bcryptjs hash
    const isPasswordValid = await existingUser.matchPassword(password);
    if (!isPasswordValid) {
      return next(new ApiError(401, 'Invalid email or password.'));
    }

    // Suspended organizers may sign in to view their reason & status,
    // while requireVerifiedOrganizer blocks posting/applicant routes.
    if (!existingUser.isActive && existingUser.role !== 'organizer') {
      return next(new ApiError(403, 'Your account has been suspended. Please contact support.'));
    }

    const token = generateToken(existingUser._id, existingUser.role);
    setAuthCookie(res, token, Boolean(rememberMe));
    const csrfToken = setCsrfCookie(res);

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      data: {
        user: buildSafeUserPayload(existingUser),
        csrfToken,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/logout
 * Clears authentication and CSRF cookies.
 */
const logout = async (_req, res, next) => {
  try {
    clearAuthCookie(res);
    clearCsrfCookie(res);
    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated user profile plus quick summary stats.
 */
const getMe = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user._id);
    if (!currentUser) {
      return next(new ApiError(404, 'User not found.'));
    }

    const csrfToken = req.cookies?.[CSRF_COOKIE_NAME] || setCsrfCookie(res);

    const unreadNotifications = await Notification.countDocuments({
      user: currentUser._id,
      isRead: false,
    });

    const userPayload = buildSafeUserPayload(currentUser);
    userPayload.unreadNotifications = unreadNotifications;

    if (currentUser.role === 'student') {
      const [total, pending, shortlisted, accepted, underReview, savedCount] = await Promise.all([
        Application.countDocuments({ student: currentUser._id }),
        Application.countDocuments({ student: currentUser._id, status: 'Pending' }),
        Application.countDocuments({ student: currentUser._id, status: 'Shortlisted' }),
        Application.countDocuments({ student: currentUser._id, status: 'Accepted' }),
        Application.countDocuments({ student: currentUser._id, status: 'Under Review' }),
        SavedOpportunity.countDocuments({ student: currentUser._id }),
      ]);
      userPayload.stats = { total, pending, underReview, shortlisted, accepted, savedCount };
    } else if (currentUser.role === 'organizer') {
      const opportunityIds = await Opportunity.find({ createdBy: currentUser._id }).distinct('_id');
      const [
        totalOpportunities,
        publishedOpportunities,
        draftOpportunities,
        totalApplicants,
        pendingApplications,
        shortlistedApplications,
        acceptedApplications,
      ] = await Promise.all([
        Opportunity.countDocuments({ createdBy: currentUser._id }),
        Opportunity.countDocuments({ createdBy: currentUser._id, status: 'Published' }),
        Opportunity.countDocuments({ createdBy: currentUser._id, status: 'Draft' }),
        Application.countDocuments({ opportunity: { $in: opportunityIds } }),
        Application.countDocuments({ opportunity: { $in: opportunityIds }, status: 'Pending' }),
        Application.countDocuments({ opportunity: { $in: opportunityIds }, status: 'Shortlisted' }),
        Application.countDocuments({ opportunity: { $in: opportunityIds }, status: 'Accepted' }),
      ]);
      userPayload.stats = {
        totalOpportunities,
        publishedOpportunities,
        draftOpportunities,
        totalApplicants,
        pendingApplications,
        shortlistedApplications,
        acceptedApplications,
      };
    }

    return res.status(200).json({
      success: true,
      message: 'Current user fetched successfully.',
      data: { user: userPayload, csrfToken },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/forgot-password
 * Generates a single-use SHA-256 hashed reset token valid for 15 minutes.
 * Never reveals whether an email exists and never returns tokens in production.
 */
const forgotPassword = async (req, res, next) => {
  try {
    const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    const genericMessage =
      'If an account exists for that email, password reset instructions have been sent.';

    if (!user) {
      return res.status(200).json({
        success: true,
        message: genericMessage,
        data: null,
      });
    }

    // Generate cryptographically random token and store only its SHA-256 hash
    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    const expiresInMinutes = 15;

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpire = new Date(Date.now() + expiresInMinutes * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const baseAppUrl = (
      process.env.APP_URL ||
      (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim()
    ).replace(/\/+$/, '');
    const resetUrl = `${baseAppUrl}/forgot-password?token=${rawToken}`;

    if (isEmailConfigured()) {
      try {
        await sendPasswordResetEmail({
          to: user.email,
          name: user.name,
          resetUrl,
          expiresInMinutes,
        });
      } catch (mailError) {
        console.error('[EMAIL ERROR] Password reset delivery failed:', mailError.message);
      }
      return res.status(200).json({
        success: true,
        message: genericMessage,
        data: null,
      });
    }

    if (process.env.NODE_ENV === 'production') {
      console.warn(
        '[SECURITY WARNING] Password reset requested in production without RESEND_API_KEY or SMTP_* configured.'
      );
      return res.status(200).json({
        success: true,
        message: genericMessage,
        data: null,
      });
    }

    // Development-only preview token when email credentials are not yet configured
    return res.status(200).json({
      success: true,
      message:
        'Reset token generated (development mode preview returned because no email provider is configured).',
      data: {
        devResetToken: rawToken,
        expiresInMinutes,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/reset-password
 * Validates single-use reset token, updates password, and clears the token.
 */
const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const hashedToken = crypto.createHash('sha256').update(String(token || '')).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: new Date() },
    }).select('+password +resetPasswordToken +resetPasswordExpire');

    if (!user) {
      return next(new ApiError(400, 'Reset token is invalid or has expired.'));
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You can now log in.',
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
};
