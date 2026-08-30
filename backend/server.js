const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const fs = require("fs");
require("dotenv").config();

const app = express();

/* =========================
   ENSURE UPLOADS FOLDER
========================= */
if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads");
}

/* =========================
   MIDDLEWARE
========================= */
app.use(cors({ origin: "*" }));
app.use(express.json());
app.use("/uploads", express.static("uploads"));

/* =========================
   ROUTES
========================= */
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/artworks", require("./routes/artworkRoutes"));
app.use("/api/bids", require("./routes/bidRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));

/* =========================
   DB CONNECTION
========================= */
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

/* =========================
   MODELS
========================= */
const Artwork = require("./models/Artwork");
const Bid = require("./models/Bid");
const Notification = require("./models/Notification");

/* =========================
   AUTO SELL + NOTIFY
========================= */
setInterval(async () => {
  try {
    const io = app.get("io");
    const now = new Date();

    const artworks = await Artwork.find({
      forSale: true,
      sold: false,
      auctionEndTime: { $lte: now },
    });

    for (const art of artworks) {
      const highestBid = await Bid.findOne({ artwork: art._id })
        .sort({ amount: -1 })
        .populate("bidder", "username");

      if (highestBid) {
        const buyerId = String(highestBid.bidder._id);
        const artistId = String(art.artist);

        // ✅ Mark as sold
        art.sold = true;
        art.forSale = false;
        art.soldTo = buyerId;
        art.soldAmount = highestBid.amount;

        await art.save();

        /* 🔔 SAVE NOTIFICATIONS */
        await Notification.create({
          user: buyerId,
          message: `🎉 You won "${art.title}" for ₹${highestBid.amount}`,
        });

        await Notification.create({
          user: artistId,
          message: `💰 Your artwork "${art.title}" sold for ₹${highestBid.amount}`,
        });

        /* 🔥 REAL-TIME SOCKET NOTIFICATIONS */
        io.to(buyerId).emit("notification", {
          message: `🎉 You won "${art.title}" for ₹${highestBid.amount}`,
        });

        io.to(artistId).emit("notification", {
          message: `💰 Your artwork sold for ₹${highestBid.amount}`,
        });

        console.log(`✅ Auto-sold + notified: ${art.title}`);
      } else {
        console.log(`⚠️ No bids for: ${art.title}`);
      }
    }
  } catch (err) {
    console.error("Auto-sell error:", err);
  }
}, 5000); // runs every 5 sec

/* =========================
   SOCKET.IO SETUP
========================= */
const http = require("http");
const { Server } = require("socket.io");

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" },
});

/* Store io globally */
app.set("io", io);

/* =========================
   SOCKET CONNECTION
========================= */
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join", (userId) => {
    console.log("User joined room:", userId);
    socket.join(String(userId));
  });

  socket.on("disconnect", () => {
    console.log("User disconnected");
  });
});

/* =========================
   SERVER START
========================= */
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on ${PORT}`);
});