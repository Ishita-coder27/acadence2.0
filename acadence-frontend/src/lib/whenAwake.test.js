import assert from "node:assert/strict";
import { test } from "node:test";

import { whenAwake } from "../suite/whenAwake.js";

const quick = { patience: 200, pause: 5 };
const failing = (...results) => {
  const request = async () => {
    request.tries += 1;
    const result = results[Math.min(request.tries, results.length) - 1];
    if (result instanceof Error) throw result;
    return result;
  };
  request.tries = 0;
  return request;
};
const refused = (status, data) => Object.assign(new Error(String(status)), { response: { status, data } });
const NETWORK = new Error("Network Error");

test("waits through a sleeping server", async () => {
  const request = failing(NETWORK, refused(503, "<html>Application loading</html>"), refused(502, ""), "signed in");
  assert.equal(await whenAwake(request, quick), "signed in");
  assert.equal(request.tries, 4);
});

test("passes on the server's own answer at once", async () => {
  for (const answer of [refused(400, { message: "Expired" }), refused(503, { message: "Not set up yet" }), refused(500, "")]) {
    const request = failing(answer);
    await assert.rejects(whenAwake(request, quick), answer);
    assert.equal(request.tries, 1);
  }
});

test("gives up in the end", async () => {
  const request = failing(NETWORK);
  await assert.rejects(whenAwake(request, { patience: 40, pause: 10 }), NETWORK);
  assert.ok(request.tries > 1);
});
