const dns = require("node:dns/promises");
const net = require("node:net");

function isPrivateIPv4(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  return a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19));
}

function isPrivateIPv6(ip) {
  const value = ip.toLowerCase().split("%")[0];
  return value === "::" || value === "::1" || value.startsWith("fc") ||
    value.startsWith("fd") || value.startsWith("fe8") ||
    value.startsWith("fe9") || value.startsWith("fea") ||
    value.startsWith("feb") || value.startsWith("::ffff:127.") ||
    value.startsWith("::ffff:10.") || value.startsWith("::ffff:192.168.");
}

async function assertPublicHttpUrl(rawUrl) {
  let url;
  try { url = new URL(rawUrl); } catch { throw new Error("Invalid URL"); }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only HTTP and HTTPS URLs are allowed");
  if (url.username || url.password) throw new Error("URLs containing credentials are not allowed");
  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local")) {
    throw new Error("Local network URLs are not allowed");
  }
  const ipVersion = net.isIP(hostname);
  if (ipVersion === 4 && isPrivateIPv4(hostname)) throw new Error("Private or reserved IP addresses are not allowed");
  if (ipVersion === 6 && isPrivateIPv6(hostname)) throw new Error("Private or reserved IP addresses are not allowed");
  if (!ipVersion) {
    let records;
    try { records = await dns.lookup(hostname, { all: true, verbatim: true }); }
    catch { throw new Error("Hostname could not be resolved"); }
    if (!records.length || records.some((r) =>
      (net.isIP(r.address) === 4 && isPrivateIPv4(r.address)) ||
      (net.isIP(r.address) === 6 && isPrivateIPv6(r.address))
    )) throw new Error("Host resolves to a private or reserved IP address");
  }
  return url;
}

module.exports = { assertPublicHttpUrl };
