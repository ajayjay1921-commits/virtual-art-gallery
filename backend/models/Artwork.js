const mongoose = require("mongoose");

const schema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  image: String,

  artist: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

  forSale: { type: Boolean, default: false },
auctionDuration: {
  type: Number,
  default: 2 // fallback
},

auctionEndTime: {
  type: Date
},
auctionStartTime: {
  type: Date
},

auctionEndTime: {
  type: Date
},

  minBid: { type: Number, default: 0 },
  highestBid: { type: Number, default: 0 },

  highestBidder: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

  sold: { type: Boolean, default: false },
  soldTo: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  soldAmount: Number

}, { timestamps: true });

module.exports = mongoose.model("Artwork", schema);