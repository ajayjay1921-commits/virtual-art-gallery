const express = require("express");
const multer = require("multer");
const Artwork = require("../models/Artwork");
const auth = require("../middleware/authMiddleware");

const router = express.Router();

/* =========================
   MULTER
========================= */
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) =>
    cb(null, Date.now() + "-" + file.originalname)
});

const upload = multer({ storage });

/* =========================
   UPLOAD ARTWORK
========================= */
router.post("/", auth, upload.single("image"), async (req, res) => {
  try {
    const {
      title,
      description,
      forSale,
      minBid,
      auctionStartTime,
      auctionEndTime,
      auctionDuration
    } = req.body;

    const isForSale = forSale === "true";

    /* =========================
       VALIDATION
    ========================= */
    if (isForSale && (!auctionStartTime || !auctionEndTime)) {
      return res.status(400).json({
        message: "Start and end time required"
      });
    }

    if (
      isForSale &&
      new Date(auctionStartTime) >= new Date(auctionEndTime)
    ) {
      return res.status(400).json({
        message: "End time must be after start time"
      });
    }

    /* =========================
       SAVE ARTWORK
    ========================= */
    const artwork = new Artwork({
      title,
      description,
      image: req.file.filename,
      artist: req.user.id,
      forSale: isForSale,

      // ✅ FIXED BASE PRICE
      minBid: Number(minBid) || 0,

      // ✅ AUCTION DETAILS
      auctionDuration: Number(auctionDuration) || 2,

      auctionStartTime: isForSale
        ? new Date(auctionStartTime)
        : null,

      auctionEndTime: isForSale
        ? new Date(auctionEndTime)
        : null
    });

    await artwork.save();
    res.json(artwork);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* =========================
   GET ALL ARTWORKS
========================= */
router.get("/", async (req, res) => {
  try {
    const data = await Artwork.find()
      .populate("artist", "username")
      .populate("soldTo", "username");

    res.json(data);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* =========================
   LIKE / UNLIKE
========================= */
router.put("/like/:id", auth, async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);

    if (!artwork) {
      return res.status(404).json({
        message: "Artwork not found"
      });
    }

    const userId = req.user.id;

    const alreadyLiked = artwork.likes.some(
      id => id.toString() === userId
    );

    if (alreadyLiked) {
      artwork.likes = artwork.likes.filter(
        id => id.toString() !== userId
      );
    } else {
      artwork.likes.push(userId);
    }

    await artwork.save();

    res.json({
      likes: artwork.likes.length,
      liked: !alreadyLiked
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* =========================
   UPDATE ARTWORK
========================= */
router.put("/:id", auth, async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);

    if (!artwork) {
      return res.status(404).json({
        message: "Artwork not found"
      });
    }

    if (artwork.artist.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Not authorized"
      });
    }

    if (req.body.forSale !== undefined) {
      artwork.forSale =
        req.body.forSale === true ||
        req.body.forSale === "true";

      if (artwork.forSale) {
        const duration =
          Number(req.body.auctionDuration) ||
          artwork.auctionDuration ||
          2;

        artwork.auctionDuration = duration;

        artwork.auctionEndTime = new Date(
          Date.now() + duration * 60000
        );
      } else {
        artwork.auctionEndTime = null;
      }
    }

    // ✅ allow minBid update too
    if (req.body.minBid !== undefined) {
      artwork.minBid = Number(req.body.minBid) || 0;
    }

    await artwork.save();

    res.json({
      message: "Artwork updated",
      forSale: artwork.forSale,
      minBid: artwork.minBid
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* =========================
   DELETE ARTWORK
========================= */
router.delete("/:id", auth, async (req, res) => {
  try {
    const artwork = await Artwork.findById(req.params.id);

    if (!artwork) {
      return res.status(404).json({
        message: "Artwork not found"
      });
    }

    if (artwork.artist.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Not authorized"
      });
    }

    await artwork.deleteOne();

    res.json({ message: "Artwork deleted" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;