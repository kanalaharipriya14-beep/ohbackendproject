const Notification = require('../models/Notification');
const User = require('../models/User');

const createNotification = async ({
  user,
  title,
  message,
  type = 'system',
  relatedOpportunity = null,
  relatedApplication = null,
}) => {
  if (!user) return null;
  try {
    return await Notification.create({
      user,
      title,
      message,
      type,
      relatedOpportunity,
      relatedApplication,
    });
  } catch (err) {
    console.warn('Notification creation failed:', err.message);
    return null;
  }
};

const notifyAdmins = async ({ title, message, type = 'verification' }) => {
  try {
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    if (!admins.length) return;
    await Notification.insertMany(
      admins.map((admin) => ({
        user: admin._id,
        title,
        message,
        type,
      }))
    );
  } catch (err) {
    console.warn('Admin notification broadcast failed:', err.message);
  }
};

const notifyApplicationReceived = async ({ studentId, organizerId, opportunity, applicationId }) => {
  await Promise.all([
    createNotification({
      user: studentId,
      title: 'Application Submitted',
      message: `Your application for "${opportunity.title}" at ${opportunity.organization} has been received.`,
      type: 'application',
      relatedOpportunity: opportunity._id,
      relatedApplication: applicationId,
    }),
    createNotification({
      user: organizerId,
      title: 'New Applicant Received',
      message: `A student just applied for "${opportunity.title}". Review their profile in your Applicants dashboard.`,
      type: 'application',
      relatedOpportunity: opportunity._id,
      relatedApplication: applicationId,
    }),
  ]);
};

const notifyApplicationStatusChange = async ({ studentId, opportunity, applicationId, status, note }) => {
  const statusMessages = {
    'Under Review': `Your application for "${opportunity.title}" is now under review.`,
    Shortlisted: `Great news! You have been shortlisted for "${opportunity.title}" at ${opportunity.organization}.`,
    Accepted: `Congratulations! Your application for "${opportunity.title}" at ${opportunity.organization} has been accepted.`,
    Rejected: `Thank you for applying to "${opportunity.title}". Unfortunately, your application was not selected this time.`,
    Pending: `Your application status for "${opportunity.title}" was updated to Pending.`,
  };

  const baseMsg = statusMessages[status] || `Your application status for "${opportunity.title}" is now ${status}.`;
  const finalMsg = note ? `${baseMsg} Note: ${note}` : baseMsg;

  return createNotification({
    user: studentId,
    title: `Application ${status}`,
    message: finalMsg,
    type: 'status_update',
    relatedOpportunity: opportunity._id,
    relatedApplication: applicationId,
  });
};

const notifyVerificationUpdate = async ({ organizerId, status, note, isReactivation = false }) => {
  if (isReactivation) {
    return createNotification({
      user: organizerId,
      title: 'Organization Reactivated',
      message: note
        ? `Your organization account has been reactivated by the admin team. Note: ${note}`
        : 'Your organization account has been reactivated by the admin team. Your permitted access has been restored.',
      type: 'verification',
    });
  }

  const titles = {
    verified: 'Organization Approved & Verified',
    rejected: 'Verification Request Rejected',
    suspended: 'Organization Account Suspended',
    pending: 'Verification Under Review',
  };
  const messages = {
    verified:
      'Congratulations! Your organization has been verified. You can now create and publish opportunities on OpportunityHub.',
    rejected:
      'Your organization verification request was rejected. Please review the reason, update your organization details, and resubmit your request.',
    suspended:
      'Your organization account has been suspended by the administrator. Your published listings are temporarily hidden from student discovery.',
    pending: 'Your organization verification status has been moved back to pending review.',
  };

  const msg = note ? `${messages[status] || ''} Reason: ${note}` : messages[status] || '';
  return createNotification({
    user: organizerId,
    title: titles[status] || 'Verification Update',
    message: msg.trim(),
    type: 'verification',
  });
};

module.exports = {
  createNotification,
  notifyAdmins,
  notifyApplicationReceived,
  notifyApplicationStatusChange,
  notifyVerificationUpdate,
};
