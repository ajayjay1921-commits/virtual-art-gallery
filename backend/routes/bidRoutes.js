const express = require("express");
const Bid = require("../models/Bid");
const Artwork = require("../models/Artwork");
const Notification = require("../models/Notification");
const auth = require("../middleware/authMiddleware");

const router = express.Router();

/* =========================
   PLACE BID
========================= */
router.post("/:artworkId", auth, async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    const artwork = await Artwork.findById(req.params.artworkId);

    if (!artwork) {
      return res.status(404).json({ message: "Artwork not found" });
    }

    const now = new Date();

    // 🚫 Auction not started
    if (artwork.auctionStartTime && now < artwork.auctionStartTime) {
      return res.status(400).json({
        message: "Auction has not started yet"
      });
    }

    // 🚫 Auction ended
    if (artwork.auctionEndTime && now > artwork.auctionEndTime) {
      return res.status(400).json({
        message: "Auction ended"
      });
    }

    if (!artwork.forSale || artwork.sold) {
      return res.status(400).json({ message: "Not for sale" });
    }

    if (artwork.artist.toString() === req.user.id) {
      return res.status(400).json({
        message: "Cannot bid on your own artwork"
      });
    }

    /* =========================
       MINIMUM BID LOGIC
    ========================= */
    const minimumAllowed =
      artwork.highestBid > 0
        ? artwork.highestBid + 1
        : artwork.minBid;

    if (amount < minimumAllowed) {
      return res.status(400).json({
        message: `Bid must be at least ₹${minimumAllowed}`
      });
    }

    /* =========================
       SAVE BID
    ========================= */
    const bid = new Bid({
      artwork: artwork._id,
      bidder: req.user.id,
      amount
    });

    await bid.save();

    artwork.highestBid = amount;
    artwork.highestBidder = req.user.id;
    await artwork.save();

    /* =========================
       REAL-TIME EVENTS
    ========================= */
    const io = req.app.get("io");

    // 🔄 refresh all feeds
    io.emit("refreshFeed");

    // 🔔 notify artist instantly
    io.to(String(artwork.artist)).emit("notification", {
      message: `💰 New bid ₹${amount} on your artwork`
    });

    /* =========================
       SAVE NOTIFICATION
    ========================= */
    await Notification.create({
      user: artwork.artist,
      message: `New bid of ₹${amount} placed on your artwork`
    });

    res.json({
      message: "Bid placed successfully",
      currentHighest: amount
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* =========================
   GET BIDS
========================= */
router.get("/:artworkId", async (req, res) => {
  try {
    const bids = await Bid.find({
      artwork: req.params.artworkId
    })
      .populate("bidder", "username")
      .sort({ amount: -1 });

    res.json(bids);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* =========================
   ACCEPT BID (MANUAL)
========================= */
router.put("/accept/:bidId", auth, async (req, res) => {
  try {
    const bid = await Bid.findById(req.params.bidId).populate("artwork");

    if (!bid) {
      return res.status(404).json({ message: "Bid not found" });
    }

    const artwork = bid.artwork;

    if (artwork.artist.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (artwork.sold) {
      return res.status(400).json({ message: "Already sold" });
    }

    artwork.sold = true;
    artwork.forSale = false;
    artwork.soldTo = bid.bidder;
    artwork.soldAmount = bid.amount;

    await artwork.save();

    const io = req.app.get("io");

    // 🔔 notify buyer instantly
    io.to(String(bid.bidder)).emit("notification", {
      message: `🎉 Your bid ₹${bid.amount} was accepted`
    });

    await Notification.create({
      user: bid.bidder,
      message: `Your bid of ₹${bid.amount} was accepted`
    });

    io.emit("refreshFeed");

    res.json({ message: "Artwork sold successfully" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;