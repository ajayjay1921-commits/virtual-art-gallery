const express = require("express");
const User = require("../models/User");
const Artwork = require("../models/Artwork");
const auth = require("../middleware/authMiddleware");
const Notification = require("../models/Notification");

const router = express.Router();

/* =========================
   GET LOGGED-IN USER PROFILE
========================= */
router.get("/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-password")
      .populate("followers following", "username");

    const artworks = await Artwork.find({ artist: req.user.id });

    res.json({ user, artworks });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   GET ANY USER PROFILE
========================= */
router.get("/:id", async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-password")
      .populate("followers following", "username");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const artworks = await Artwork.find({ artist: req.params.id });

    res.json({ user, artworks });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/* =========================
   FOLLOW / UNFOLLOW USER
========================= */
router.put("/follow/:id", auth, async (req, res) => {
  try {
    const targetUserId = req.params.id;
    const myId = req.user.id;

    // 🚫 Prevent self-follow
    if (targetUserId === myId) {
      return res
        .status(400)
        .json({ message: "You cannot follow yourself" });
    }

    const targetUser = await User.findById(targetUserId);
    const me = await User.findById(myId);

    if (!targetUser || !me) {
      return res.status(404).json({ message: "User not found" });
    }

    const isFollowing = me.following.includes(targetUserId);

    if (isFollowing) {
      // 🔁 UNFOLLOW
      me.following = me.following.filter(
        id => id.toString() !== targetUserId
      );

      targetUser.followers = targetUser.followers.filter(
        id => id.toString() !== myId
      );

      await me.save();
      await targetUser.save();

      return res.json({
        message: "Unfollowed",
        following: false,
        followersCount: targetUser.followers.length
      });
    } else {
      // ➕ FOLLOW
      me.following.push(targetUserId);
      targetUser.followers.push(myId);

      // 🔔 FOLLOW NOTIFICATION
      await Notification.create({
        user: targetUserId,
        message: `${me.username} started following you`,
        type: "follow",
        read: false
      });

      await me.save();
      await targetUser.save();

      return res.json({
        message: "Followed",
        following: true,
        followersCount: targetUser.followers.length
      });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
