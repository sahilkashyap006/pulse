const test = require("node:test");
const assert = require("node:assert/strict");
const { assertPublicHttpUrl } = require("../src/utils/urlSafety");

test("rejects non-http protocols", async () => {
  await assert.rejects(() => assertPublicHttpUrl("file:///etc/passwd"));
});
test("rejects localhost", async () => {
  await assert.rejects(() => assertPublicHttpUrl("http://localhost:5000"));
});
test("rejects private IPv4 addresses", async () => {
  await assert.rejects(() => assertPublicHttpUrl("http://192.168.1.10"));
});
test("rejects credentials embedded in URLs", async () => {
  await assert.rejects(() => assertPublicHttpUrl("https://user:pass@example.com"));
});
