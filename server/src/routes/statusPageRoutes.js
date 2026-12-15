
const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const StatusPage = require("../models/StatusPage");
const Monitor = require("../models/Monitor");
const Check = require("../models/Check");
const Incident = require("../models/Incident");

const authMiddleware = require("../middleware/authMiddleware");

// PUBLIC: View a status page without logging in.
router.get("/public/:slug", async (req, res) => {
  try {
    const page = await StatusPage.findOne({
      slug: req.params.slug.toLowerCase(),
      isPublic: true,
    });

    if (!page) {
      return res.status(404).json({
        success: false,
        message: "Public status page not found",
      });
    }

    const monitors = await Monitor.find({
      _id: { $in: page.monitorIds },
    }).select("name status lastCheckedAt");

    const monitorIds = monitors.map((monitor) => monitor._id);

    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // Get the latest check for every monitor.
    const latestChecks = await Check.aggregate([
      { $match: { monitorId: { $in: monitorIds } } },
      { $sort: { ts: -1 } },
      {
        $group: {
          _id: "$monitorId",
          ok: { $first: "$ok" },
          ts: { $first: "$ts" },
        },
      },
    ]);

    const latestCheckMap = new Map(
      latestChecks.map((check) => [
        check._id.toString(),
        check,
      ])
    );

    // Calculate uptime over the last 30 days.
    const uptimeStats = await Check.aggregate([
      {
        $match: {
          monitorId: { $in: monitorIds },
          ts: { $gte: since },
        },
      },
      {
        $group: {
          _id: "$monitorId",
          total: { $sum: 1 },
          successful: {
            $sum: { $cond: ["$ok", 1, 0] },
          },
        },
      },
    ]);

    const uptimeMap = new Map(
      uptimeStats.map((stat) => [
        stat._id.toString(),
        Number(((stat.successful / stat.total) * 100).toFixed(2)),
      ])
    );

    // Get recent incidents.
    const incidents = await Incident.find({
      monitorId: { $in: monitorIds },
    })
      .sort({ startedAt: -1 })
      .limit(20)
      .lean();

    const monitorNameMap = new Map(
      monitors.map((monitor) => [
        monitor._id.toString(),
        monitor.name,
      ])
    );

    const services = monitors.map((monitor) => {
      const id = monitor._id.toString();
      const latest = latestCheckMap.get(id);

      let serviceStatus = "unknown";

      if (monitor.status === "paused") {
        serviceStatus = "paused";
      } else if (latest) {
        serviceStatus = latest.ok ? "operational" : "down";
      }

      return {
        id,
        name: monitor.name,
        status: serviceStatus,
        lastCheckedAt: latest?.ts || monitor.lastCheckedAt,
        uptimePercentage: uptimeMap.has(id)
          ? uptimeMap.get(id)
          : null,
      };
    });

    const hasDownService = services.some(
      (service) => service.status === "down"
    );

    const hasUnknownService = services.some(
      (service) => service.status === "unknown"
    );

    const overallStatus = hasDownService
      ? "major_outage"
      : hasUnknownService
        ? "unknown"
        : "operational";

    return res.status(200).json({
      success: true,
      statusPage: {
        title: page.title,
        slug: page.slug,
        overallStatus,
        services,
        incidents: incidents.map((incident) => ({
          id: incident._id,
          monitorName:
            monitorNameMap.get(incident.monitorId.toString()) ||
            "Unknown service",
          startedAt: incident.startedAt,
          resolvedAt: incident.resolvedAt,
          reason: incident.reason,
        })),
        updatedAt: page.updatedAt,
      },
    });
  } catch (error) {
    console.error("Public status page error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch public status page",
    });
  }
});

// All management routes below require authentication.
router.use(authMiddleware);

// GET all status pages belonging to the logged-in user.
router.get("/", async (req, res) => {
  try {
    const pages = await StatusPage.find({
      userId: req.userId,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: pages.length,
      pages,
    });
  } catch (error) {
    console.error("Fetch status pages error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch status pages",
    });
  }
});

// CREATE a status page.
router.post("/", async (req, res) => {
  try {
    const { title, slug, monitorIds = [], isPublic = true } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Title is required and must be at most 100 characters",
      });
    }

    if (
      typeof slug !== "string" ||
      !/^[a-z0-9-]{3,50}$/.test(slug)
    ) {
      return res.status(400).json({
        success: false,
        message: "Slug must be 3-50 characters and contain only lowercase letters, numbers, and hyphens",
      });
    }

    if (
      !Array.isArray(monitorIds) ||
      !monitorIds.every((id) => mongoose.isValidObjectId(id))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid monitor IDs",
      });
    }

    if (typeof isPublic !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isPublic must be true or false",
      });
    }

    const ownedMonitors = await Monitor.find({
      _id: { $in: monitorIds },
      userId: req.userId,
    }).select("_id");

    if (ownedMonitors.length !== new Set(monitorIds.map(String)).size) {
      return res.status(400).json({
        success: false,
        message: "One or more monitors do not belong to you",
      });
    }

    const existingPage = await StatusPage.findOne({
      slug: slug.toLowerCase(),
    });

    if (existingPage) {
      return res.status(409).json({
        success: false,
        message: "This status page URL is already taken",
      });
    }

    const page = await StatusPage.create({
      userId: req.userId,
      title: title.trim(),
      slug: slug.toLowerCase(),
      monitorIds,
      isPublic,
    });

    return res.status(201).json({
      success: true,
      message: "Status page created successfully",
      page,
    });
  } catch (error) {
    console.error("Create status page error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create status page",
    });
  }
});

// UPDATE a status page.
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status page ID",
      });
    }

    const { title, slug, monitorIds, isPublic } = req.body;
    const updates = {};

    if (title !== undefined) {
      if (
        typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid title",
        });
      }

      updates.title = title.trim();
    }

    if (slug !== undefined) {
      if (
        typeof slug !== "string" ||
        !/^[a-z0-9-]{3,50}$/.test(slug)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid slug",
        });
      }

      const existingPage = await StatusPage.findOne({
        slug: slug.toLowerCase(),
        _id: { $ne: req.params.id },
      });

      if (existingPage) {
        return res.status(409).json({
          success: false,
          message: "This status page URL is already taken",
        });
      }

      updates.slug = slug.toLowerCase();
    }

    if (monitorIds !== undefined) {
      if (
        !Array.isArray(monitorIds) ||
        !monitorIds.every((id) => mongoose.isValidObjectId(id))
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid monitor IDs",
        });
      }

      const ownedMonitors = await Monitor.find({
        _id: { $in: monitorIds },
        userId: req.userId,
      }).select("_id");

      if (ownedMonitors.length !== new Set(monitorIds.map(String)).size) {
        return res.status(400).json({
          success: false,
          message: "One or more monitors do not belong to you",
        });
      }

      updates.monitorIds = monitorIds;
    }

    if (isPublic !== undefined) {
      if (typeof isPublic !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isPublic must be true or false",
        });
      }

      updates.isPublic = isPublic;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    const page = await StatusPage.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.userId,
      },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!page) {
      return res.status(404).json({
        success: false,
        message: "Status page not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Status page updated successfully",
      page,
    });
  } catch (error) {
    console.error("Update status page error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update status page",
    });
  }
});

// DELETE a status page.
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status page ID",
      });
    }

    const page = await StatusPage.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!page) {
      return res.status(404).json({
        success: false,
        message: "Status page not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Status page deleted successfully",
    });
  } catch (error) {
    console.error("Delete status page error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete status page",
    });
  }
});

module.exports = router;
