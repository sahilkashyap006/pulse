
const mongoose = require("mongoose");

const monitorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    url: {
      type: String,
      required: true,
      trim: true,
    },

    method: {
      type: String,
      enum: ["GET", "HEAD", "POST"],
      default: "GET",
    },

    expectedStatus: {
      type: Number,
      default: 200,
    },

    intervalSec: {
      type: Number,
      enum: [60, 300, 600],
      default: 300,
    },

    status: {
      type: String,
      enum: ["active", "paused"],
      default: "active",
    },

    lastCheckedAt: {
      type: Date,
      default: null,
    },

    // SSL certificate monitoring information
    ssl: {
      status: {
        type: String,
        enum: [
          "unknown",
          "valid",
          "expiring",
          "expired",
          "invalid",
          "not_applicable",
          "error",
        ],
        default: "unknown",
      },

      issuer: {
        type: String,
        default: null,
      },

      subject: {
        type: String,
        default: null,
      },

      expiresAt: {
        type: Date,
        default: null,
      },

      daysRemaining: {
        type: Number,
        default: null,
      },

      lastCheckedAt: {
        type: Date,
        default: null,
      },

      error: {
        type: String,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Monitor", monitorSchema);
