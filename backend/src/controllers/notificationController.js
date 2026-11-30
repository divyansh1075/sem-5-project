import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Get notifications for the authenticated user
 * GET /api/notifications
 */
export const getNotifications = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const rawNotifications = await Notification.find({ recipient: userId })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('sender', 'id name username avatarUrl')
    .populate('post', 'id content images');

  const unreadCount = await Notification.countDocuments({
    recipient: userId,
    isRead: false,
  });




  const notifications = rawNotifications.map((n) => {
    const sender = n.sender || {};
    const post = n.post || {};
    const name = sender.name || sender.username || 'User';
    const initial = name.charAt(0).toUpperCase();
//const initial = name.charAt(0).toUpperCase();
    let action = 'interacted with your profile';
    if (n.type === 'like') {
      action = 'liked your post';
    } else if (n.type === 'comment') {
      action = n.comment ? `commented "${n.comment}"` : 'commented on your post';
    } else if (n.type === 'follow') {
      action = 'started following you';
    } else if (n.type === 'request') {
      action = 'wants to follow you';
    } else if (n.type === 'mention') {
      action = 'mentioned you in a post';
    }

    const postThumb = Array.isArray(post.images) && post.images.length > 0 ? post.images[0] : null;

    return {
      id: n._id.toString(),
      user: sender.username || 'user',
      name,
      avatar: sender.avatarUrl || '',
      initial,
      avatarColor: 'bg-accent',
      action,
      type: n.type,
      postId: post._id ? post._id.toString() : (post.id || null),
      postThumb,
      isRead: Boolean(n.isRead),
      requestStatus: n.requestStatus || 'pending',
      createdAt: n.createdAt,
    };
  });

  res.status(200).json({
    notifications,
    unreadCount,
  });
});

/**
 * Mark all notifications as read for current user
 * PATCH /api/notifications/read-all
 */
export const markAllAsRead = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  await Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true } }
  );

  res.status(200).json({
    success: true,
    unreadCount: 0,
  });
});

/**
 * Mark a single notification as read
 * PATCH /api/notifications/:id/read
 */
export const markAsRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user._id;

  const notif = await Notification.findOneAndUpdate(
    { _id: id, recipient: userId },
    { $set: { isRead: true } },
    { new: true }
  );

  if (!notif) {
    throw new ApiError(404, 'Notification not found');
  }

  const unreadCount = await Notification.countDocuments({
    recipient: userId,
    isRead: false,
  });

  res.status(200).json({
    success: true,
    unreadCount,
  });
});

/**
 * Handle follow request (accept or decline)
 * PATCH /api/notifications/:id/request
 */
export const handleFollowRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action } = req.body || {};
  const userId = req.user._id;

  const status = action === 'accept' ? 'accepted' : 'declined';

  const notif = await Notification.findOneAndUpdate(
    { _id: id, recipient: userId },
    { $set: { requestStatus: status, isRead: true } },
    { new: true }
  );

  if (!notif) {
    throw new ApiError(404, 'Notification not found');
  }

  res.status(200).json({
    success: true,
    requestStatus: status,
  });
});
