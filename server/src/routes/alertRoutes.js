
const express = require("express");
const mongoose = require("mongoose");

const AlertChannel = require("../models/AlertChannel");
const authMiddleware = require("../middleware/authMiddleware");
const sendTelegramMessage = require("../utils/telegramService");

const router = express.Router();

// All alert routes require authentication
router.use(authMiddleware);

// GET: Fetch the logged-in user's alert channels
router.get("/", async (req, res) => {
  try {
    const channels = await AlertChannel.find({
      userId: req.userId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      channels,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch alert channels",
    });
  }
});

// POST: Verify and save a Telegram channel
router.post("/telegram", async (req, res) => {
  try {
    const { chatId } = req.body;

    if (!chatId || !/^-?\d+$/.test(String(chatId))) {
      return res.status(400).json({
        success: false,
        message: "A valid Telegram chat ID is required",
      });
    }

    const target = String(chatId);

    // Send a test message before saving the channel
    await sendTelegramMessage(
      target,
      "✅ Pulse Telegram alerts connected successfully! You will receive monitoring alerts here."
    );

    const channel = await AlertChannel.findOneAndUpdate(
      {
        userId: req.userId,
        type: "telegram",
        target,
      },
      {
        $set: { verified: true },
        $setOnInsert: {
          userId: req.userId,
          type: "telegram",
          target,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Telegram channel verified and saved successfully",
      channel,
    });
  } catch (error) {
    console.error("Telegram channel setup failed:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to connect Telegram channel",
    });
  }
});

// DELETE: Remove an alert channel
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid alert channel ID",
      });
    }

    const channel = await AlertChannel.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!channel) {
      return res.status(404).json({
        success: false,
        message: "Alert channel not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Alert channel deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete alert channel",
    });
  }
});

module.exports = router;
