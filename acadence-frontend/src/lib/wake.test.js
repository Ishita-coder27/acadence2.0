import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { wakeServer } from "../suite/wake.js";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const later = (ms, value) => new Promise((resolve) => setTimeout(resolve, ms, value));
const failure = (method, response, more) => Object.assign(new Error("failed"), { config: { method, url: "/x" }, response, ...more });

/** An axios stand-in and a server that wakes up `ms` after the first GET. */
function setUp({ ms = 0, never = false, options = {} } = {}) {
  let handle;
  let firstGet = 0;
  const server = { gets: 0, sent: [] };
  globalThis.fetch = async () => {
    server.gets += 1;
    firstGet ||= Date.now();
    if (never || Date.now() - firstGet < ms) throw new TypeError("Failed to fetch");
    return { ok: true };
  };
  const client = async (config) => {
    server.sent.push(config);
    return "answer";
  };
  client.interceptors = { response: { use: (_, onError) => (handle = onError) } };
  wakeServer(client, "https://server/health", { patience: 150, pause: 5, atOnce: 20, ...options });
  return { server, fail: (...error) => handle(failure(...error)) };
}

test("opening the site wakes the server", async () => {
  const { server } = setUp();
  await later(5);
  assert.equal(server.gets, 1);
});

test("a request that failed because the server slept is sent again, once", async () => {
  const { server, fail } = setUp({ ms: 60 });
  assert.equal(await fail("post"), "answer");
  assert.equal(server.sent.length, 1);
  assert.equal(server.sent[0].sentAgain, true);
  await assert.rejects(fail("post", undefined, { config: server.sent[0] }));
});

test("the host's own error page counts as asleep", async () => {
  const { fail } = setUp({ ms: 60 });
  assert.equal(await fail("post", { status: 503, data: "<html>Loading</html>" }), "answer");
});

test("the server's own answers are passed on at once", async () => {
  const { server, fail } = setUp();
  for (const response of [{ status: 400, data: { message: "No" } }, { status: 503, data: { message: "Not set up" } }, { status: 500, data: "" }]) {
    await assert.rejects(fail("get", response));
  }
  assert.equal(server.sent.length, 0);
});

test("nothing is done twice when the server was awake all along", async () => {
  const { server, fail } = setUp();
  await later(10);
  await assert.rejects(fail("post"));
  assert.equal(server.sent.length, 0);
  assert.equal(await fail("get"), "answer"); // reading twice is harmless
});

test("gives up when the server never wakes, and leaves cancelled requests alone", async () => {
  const { server, fail } = setUp({ never: true });
  await assert.rejects(fail("get"));
  await assert.rejects(fail("get", undefined, { code: "ERR_CANCELED" }));
  assert.equal(server.sent.length, 0);
});
