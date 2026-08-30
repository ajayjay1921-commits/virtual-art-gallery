const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },

    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],

    artworks: [{ type: mongoose.Schema.Types.ObjectId, ref: "Artwork" }]
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
