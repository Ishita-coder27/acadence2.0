import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";

import { emailConfigured, sendPasswordResetEmail, sendVerificationEmail } from "../config/email.js";

const NAMES = ["EMAIL_USER", "BREVO_API_KEY", "EMAIL_PASSWORD", "DEV_LOG_CODES", "NODE_ENV"];
const real = { fetch: globalThis.fetch, log: console.log, error: console.error, env: { ...process.env } };
let calls;
let logged;
let answer;

beforeEach(() => {
  for (const name of NAMES) delete process.env[name];
  calls = [];
  logged = [];
  answer = () => Response.json({ messageId: "1" }, { status: 201 });
  globalThis.fetch = async (url, options) => {
    calls.push({ url, ...options, body: JSON.parse(options.body) });
    return answer();
  };
  console.log = (...words) => logged.push(words.join(" "));
  console.error = console.log;
});

afterEach(() => {
  globalThis.fetch = real.fetch;
  console.log = real.log;
  console.error = real.error;
  for (const name of NAMES) {
    if (real.env[name] === undefined) delete process.env[name];
    else process.env[name] = real.env[name];
  }
});

test("codes go out through Brevo when its key is set", async () => {
  Object.assign(process.env, { EMAIL_USER: "me@example.com", BREVO_API_KEY: "xkeysib-secret" });
  await sendVerificationEmail("asha@example.com", "123456", "Asha <b>");

  assert.equal(calls.length, 1);
  const [{ url, method, headers, body }] = calls;
  assert.equal(`${method} ${url}`, "POST https://api.brevo.com/v3/smtp/email");
  assert.equal(headers["api-key"], "xkeysib-secret");
  assert.equal(body.sender.email, "me@example.com");
  assert.deepEqual(body.to, [{ email: "asha@example.com" }]);
  assert.match(body.subject, /Verify your email/);
  assert.match(body.htmlContent, /123456/);
  assert.match(body.htmlContent, /Asha &lt;b&gt;/);
  assert.match(body.textContent, /123456/);
});

test("a refusal says why, without the code, the key or the person's address", async () => {
  Object.assign(process.env, { EMAIL_USER: "me@example.com", BREVO_API_KEY: "xkeysib-secret" });
  answer = () => Response.json({ code: "unauthorized", message: "Key not found" }, { status: 401 });
  await assert.rejects(sendPasswordResetEmail("asha@example.com", "654321", "Asha"), /401.*Key not found/);
  assert.match(logged.join("\n"), /Key not found/);
  assert.doesNotMatch(logged.join("\n"), /654321|xkeysib|asha@/);
});

test("email counts as set up only with a sender and a way to send", () => {
  assert.equal(emailConfigured(), false);
  process.env.BREVO_API_KEY = "x";
  assert.equal(emailConfigured(), false);
  process.env.EMAIL_USER = "me@example.com";
  assert.equal(emailConfigured(), true);
  delete process.env.BREVO_API_KEY;
  assert.equal(emailConfigured(), false);
  process.env.EMAIL_PASSWORD = "x";
  assert.equal(emailConfigured(), true);
});

test("without email, codes are printed on this computer only", async () => {
  process.env.DEV_LOG_CODES = "true";
  await sendVerificationEmail("asha@example.com", "123456", "Asha");
  assert.match(logged.join("\n"), /123456/);
  process.env.NODE_ENV = "production";
  await assert.rejects(sendVerificationEmail("asha@example.com", "123456", "Asha"), /not set up/);
  assert.equal(calls.length, 0);
});
