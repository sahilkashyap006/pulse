require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
});
const mongoose = require("mongoose");
const { Queue } = require("bullmq");

const connectDB = require("./config/db");
const redisConnection = require("./config/redis");

const Monitor = require("./models/Monitor");
const Check = require("./models/Check");
const Incident = require("./models/Incident");

const oldMonitorIds = [
  "6aedd130ad78f179d03ee30e",
];
const oldUserId = "6aedce3ead78f179d03ee306";

const cleanup = async () => {
  const queue = new Queue("monitor-checks", {
    connection: redisConnection,
  });

  try {
    await connectDB();

    const monitors = await Monitor.find({
      _id: { $in: oldMonitorIds },
      userId: oldUserId,
    });

   if (monitors.length !== 1) {
  throw new Error("Expected exactly 1 old Google monitor. Nothing deleted.");
}

    console.log("Monitors selected:");
    monitors.forEach((monitor) => {
      console.log(`${monitor.name} — ${monitor.url}`);
    });

    console.log("\nRemoving scheduled jobs...");

    for (const monitor of monitors) {
      await queue.removeJobScheduler(`monitor-${monitor._id}`);
      console.log(`Schedule removed: ${monitor.name}`);
    }

    const ids = monitors.map((monitor) => monitor._id);

    const checks = await Check.deleteMany({
      monitorId: { $in: ids },
    });

    const incidents = await Incident.deleteMany({
      monitorId: { $in: ids },
    });

    const deleted = await Monitor.deleteMany({
      _id: { $in: ids },
      userId: oldUserId,
    });

    console.log("\nCleanup completed:");
    console.log("Checks deleted:", checks.deletedCount);
    console.log("Incidents deleted:", incidents.deletedCount);
    console.log("Monitors deleted:", deleted.deletedCount);
  } catch (error) {
    console.error("Cleanup failed:", error.message);
  } finally {
    await queue.close();
    await mongoose.disconnect();
    await redisConnection.quit();
  }
};

cleanup();
