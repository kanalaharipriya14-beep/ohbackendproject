const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');

/**
 * GET /api/notifications
 * Retrieves notifications and unread count for the logged-in user.
 */
const getNotifications = async (req, res, next) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.unreadOnly === 'true') {
      filter.isRead = false;
    }

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .limit(50)
        .populate('relatedOpportunity', 'title organization'),
      Notification.countDocuments({ user: req.user._id, isRead: false }),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Notifications retrieved successfully.',
      data: { notifications, unreadCount },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/notifications/:id/read
 * Marks a single notification belonging to the user as read.
 */
const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    );

    if (!notification) {
      return next(new ApiError(404, 'Notification not found.'));
    }

    const unreadCount = await Notification.countDocuments({ user: req.user._id, isRead: false });

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read.',
      data: { notification, unreadCount },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/notifications/read-all
 * Marks all unread notifications belonging to the user as read.
 */
const markAllAsRead = async (req, res, next) => {
  try {
    const updateResult = await Notification.updateMany(
      { user: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.',
      data: { modifiedCount: updateResult.modifiedCount, unreadCount: 0 },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
