
const { Worker } = require("bullmq");
const redisConnection = require("../config/redis");
const Monitor = require("../models/Monitor");
const User = require("../models/User");
const Check = require("../models/Check");
const Incident = require("../models/Incident");
const { assertPublicHttpUrl } = require("../utils/urlSafety");
const checkSSLCertificate = require("../utils/sslChecker");
const sendEmail = require("../utils/emailService");

// Send an alert to the owner of a monitor.
async function sendMonitorAlert(monitor, subject, message) {
  try {
    const user = await User.findById(monitor.userId);

    if (!user || !user.email) {
      console.log(`No email recipient found for ${monitor.url}`);
      return;
    }

    await sendEmail({
      to: user.email,
      subject,
      text: message,
    });
  } catch (err) {
    // Email failure should never stop uptime monitoring.
    console.error(`Alert email failed for ${monitor.url}:`, err.message);
  }
}

const monitorWorker = new Worker(
  "monitor-checks",
  async (job) => {
    const { monitorId } = job.data;
    const monitor = await Monitor.findById(monitorId);

    if (!monitor || monitor.status !== "active") return;

    const started = Date.now();
    let statusCode = null;
    let error = null;
    let ok = false;

    // 1. Validate URL and inspect SSL independently.
    try {
      await assertPublicHttpUrl(monitor.url);

      const sslResult = await checkSSLCertificate(monitor.url);

      await Monitor.updateOne(
        { _id: monitor._id },
        {
          $set: {
            ssl: {
              ...sslResult,
              lastCheckedAt: new Date(),
            },
          },
        }
      );
    } catch (sslErr) {
      console.error(`SSL check failed for ${monitor.url}:`, sslErr.message);
    }

    // 2. Perform the normal HTTP uptime check.
    try {
      await assertPublicHttpUrl(monitor.url);

      const response = await fetch(monitor.url, {
        method: monitor.method,
        signal: AbortSignal.timeout(10000),
        redirect: "manual",
        headers: { "User-Agent": "Pulse-Uptime-Monitor/1.0" },
      });

      statusCode = response.status;
      ok = statusCode === monitor.expectedStatus;

      if (!ok) {
        error = `Expected HTTP ${monitor.expectedStatus}, received HTTP ${statusCode}`;
      }

      if (response.body) {
        await response.body.cancel().catch(() => {});
      }
    } catch (err) {
      error =
        err.name === "TimeoutError" || err.name === "AbortError"
          ? "Request timed out after 10 seconds"
          : err.message || "Request failed";
    }

    // 3. Save the normal uptime check.
    const responseTimeMs = Date.now() - started;

    await Check.create({
      monitorId: monitor._id,
      ok,
      statusCode,
      responseTimeMs,
      error,
    });

    // 4. Manage incidents and send email alerts.
    const openIncident = await Incident.findOne({
      monitorId: monitor._id,
      resolvedAt: null,
    }).sort({ startedAt: -1 });

    if (!ok && !openIncident) {
      const incident = await Incident.create({
        monitorId: monitor._id,
        startedAt: new Date(),
        reason: error || `Unexpected HTTP status ${statusCode}`,
      });

      console.log(`INCIDENT OPENED: ${monitor.url}`);

      await sendMonitorAlert(
        monitor,
        `🚨 Website Down: ${monitor.name}`,
        `Your monitored website is DOWN.

Monitor: ${monitor.name}
URL: ${monitor.url}
Reason: ${incident.reason}
Detected at: ${incident.startedAt.toISOString()}

Pulse Monitoring`
      );
    } else if (ok && openIncident) {
      openIncident.resolvedAt = new Date();
      await openIncident.save();

      console.log(`INCIDENT RESOLVED: ${monitor.url}`);

      await sendMonitorAlert(
        monitor,
        `✅ Website Recovered: ${monitor.name}`,
        `Your monitored website is BACK ONLINE.

Monitor: ${monitor.name}
URL: ${monitor.url}
Recovered at: ${openIncident.resolvedAt.toISOString()}
Downtime reason: ${openIncident.reason}

Pulse Monitoring`
      );
    }

    // 5. Update last checked time.
    await Monitor.updateOne(
      { _id: monitor._id },
      { $set: { lastCheckedAt: new Date() } }
    );

    console.log(
      `Checked ${monitor.url}: ${ok ? "UP" : "DOWN"} (${responseTimeMs}ms)`
    );
  },
  { connection: redisConnection, concurrency: 5 }
);

monitorWorker.on("failed", (job, err) => {
  console.error(`Monitor job ${job?.id} failed:`, err.message);
});

monitorWorker.on("error", (err) => {
  console.error("Monitor worker error:", err.message);
});

module.exports = monitorWorker;
