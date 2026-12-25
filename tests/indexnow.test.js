import assert from "node:assert/strict";
import test from "node:test";
import { INDEXNOW_ENDPOINT, buildIndexNowPayload, submitIndexNow } from "../src/indexnow.js";

test("buildIndexNowPayload validates host, key, and URLs", () => {
  const payload = buildIndexNowPayload({
    host: "https://example.com/",
    key: "0123456789abcdef0123456789abcdef",
    urls: ["https://example.com/", "https://example.com/pricing"],
  });
  assert.equal(payload.host, "example.com");
  assert.equal(payload.keyLocation, "https://example.com/0123456789abcdef0123456789abcdef.txt");
  assert.equal(payload.urlList.length, 2);

  assert.throws(() => buildIndexNowPayload({ host: "", key: "0123456789abcdef", urls: ["https://a.com"] }));
  assert.throws(() => buildIndexNowPayload({ host: "a.com", key: "bad", urls: ["https://a.com"] }));
  assert.throws(() => buildIndexNowPayload({ host: "a.com", key: "0123456789abcdef", urls: [] }));
});

test("submitIndexNow supports dry-run and handles 200/202/400 responses", async () => {
  const dry = await submitIndexNow({
    host: "example.com",
    key: "0123456789abcdef0123456789abcdef",
    urls: ["https://example.com/"],
    dryRun: true,
  });
  assert.equal(dry.ok, true);
  assert.equal(dry.dryRun, true);
  assert.equal(dry.endpoint, INDEXNOW_ENDPOINT);

  const ok202 = await submitIndexNow({
    host: "example.com",
    key: "0123456789abcdef0123456789abcdef",
    urls: ["https://example.com/"],
    fetchImpl: async () => ({ status: 202 }),
  });
  assert.equal(ok202.ok, true);
  assert.equal(ok202.status, 202);

  const err400 = await submitIndexNow({
    host: "example.com",
    key: "0123456789abcdef0123456789abcdef",
    urls: ["https://example.com/"],
    fetchImpl: async () => ({ status: 400 }),
  });
  assert.equal(err400.ok, false);
  assert.equal(err400.status, 400);
});
