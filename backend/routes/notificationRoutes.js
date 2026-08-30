const express = require("express");
const Notification = require("../models/Notification");
const auth = require("../middleware/authMiddleware");

const router = express.Router();

/* Get my notifications */
router.get("/", auth, async (req, res) => {
  const notifications = await Notification.find({ user: req.user.id })
    .sort({ createdAt: -1 });

  res.json(notifications);
});

/* Get unread count */
router.get("/unread-count", auth, async (req, res) => {
  const count = await Notification.countDocuments({
    user: req.user.id,
    isRead: false
  });

  res.json({ count });
});

/* Mark all as read */
router.put("/mark-read", auth, async (req, res) => {
  await Notification.updateMany(
    { user: req.user.id, isRead: false },
    { isRead: true }
  );

  res.json({ message: "All notifications marked as read" });
});

module.exports = router;
