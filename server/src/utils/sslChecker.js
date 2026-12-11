
const tls = require("tls");

function formatName(name) {
  if (!name) return null;

  return Object.entries(name)
    .map(([key, value]) => `${key}=${value}`)
    .join(", ");
}

function getErrorMessage(err) {
  switch (err.code) {
    case "ECONNREFUSED":
      return "Connection refused: HTTPS port is not accepting connections";

    case "ETIMEDOUT":
      return "Connection timed out: HTTPS server did not respond";

    case "ENOTFOUND":
      return "DNS error: Hostname could not be found";

    case "EHOSTUNREACH":
      return "Host unreachable: Server could not be reached";

    case "ENETUNREACH":
      return "Network unreachable: No route to the server";

    case "ECONNRESET":
      return "Connection reset by the remote server";

    default:
      return err.message || "SSL check failed";
  }
}

function emptyResult(status, error = null) {
  return {
    status,
    issuer: null,
    subject: null,
    expiresAt: null,
    daysRemaining: null,
    error,
  };
}

function checkSSLCertificate(url) {
  return new Promise((resolve) => {
    let settled = false;
    let socket;

    const finish = (result) => {
      if (settled) return;

      settled = true;

      if (socket) {
        socket.destroy();
      }

      resolve(result);
    };

    try {
      const parsedUrl = new URL(url);

      if (parsedUrl.protocol !== "https:") {
        return finish({
          ...emptyResult("not_applicable"),
        });
      }

      const hostname = parsedUrl.hostname;
      const port = Number(parsedUrl.port) || 443;

      socket = tls.connect({
        host: hostname,
        port,
        servername: hostname,
        rejectUnauthorized: false,
      });

      socket.setTimeout(10000);

      socket.once("secureConnect", () => {
        const cert = socket.getPeerCertificate();

        if (!cert || !cert.valid_to) {
          return finish(
            emptyResult("invalid", "Certificate not found")
          );
        }

        const expiresAt = new Date(cert.valid_to);

        const daysRemaining = Math.ceil(
          (expiresAt.getTime() - Date.now()) /
            (1000 * 60 * 60 * 24)
        );

        let status = "valid";

        if (daysRemaining <= 0) {
          status = "expired";
        } else if (!socket.authorized) {
          status = "invalid";
        } else if (daysRemaining <= 30) {
          status = "expiring";
        }

        finish({
          status,
          issuer: formatName(cert.issuer),
          subject: formatName(cert.subject),
          expiresAt,
          daysRemaining,
          error: socket.authorizationError
            ? String(socket.authorizationError)
            : null,
        });
      });

      socket.once("timeout", () => {
        finish(
          emptyResult(
            "error",
            "Connection timed out: SSL server did not respond within 10 seconds"
          )
        );
      });

      socket.once("error", (err) => {
        finish(
          emptyResult("error", getErrorMessage(err))
        );
      });
    } catch (err) {
      finish(
        emptyResult("error", getErrorMessage(err))
      );
    }
  });
}

module.exports = checkSSLCertificate;
