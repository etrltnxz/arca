import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSetSessionCookieHeader,
  generateLicenseKey,
  getAuthSecret,
  hashPassword,
  isSameOrigin,
  signLicense,
  signSessionToken,
  verifyLicenseKey,
  verifyPassword,
  verifySessionToken,
} from "../netlify/lib/auth.ts";

test("password hashing verifies exact match and rejects wrong password", () => {
  const hash = hashPassword("s3cure-arca-pass", "salt-test-1234");
  assert.equal(verifyPassword("s3cure-arca-pass", hash), true);
  assert.equal(verifyPassword("wrong-password", hash), false);
  assert.equal(verifyPassword("s3cure-arca-pass", "malformed-hash"), false);
});

test("session token signs, verifies, and rejects tampered payloads", () => {
  const token = signSessionToken({ uid: "usr-1", role: "admin", handle: "Commander_Admin" });
  const verified = verifySessionToken(token);
  assert.ok(verified);
  assert.equal(verified.uid, "usr-1");
  assert.equal(verified.role, "admin");

  // Tamper payload (flip a char in body)
  const [body, sig] = token.split(".");
  const tamperedBody = (body[0] === "A" ? "B" : "A") + body.slice(1);
  assert.equal(verifySessionToken(`${tamperedBody}.${sig}`), null);
  assert.equal(verifySessionToken("invalid.token.extra"), null);
});

test("license key generation and HMAC verification reject tampered keys", () => {
  const key = generateLicenseKey("usr-kaelen", "solaris-drift");
  assert.match(key, /^ARC-SOLA-[0-9A-F]{4}-[0-9A-F]{4}$/);
  assert.equal(verifyLicenseKey("usr-kaelen", "solaris-drift", key), true);
  assert.equal(verifyLicenseKey("usr-kaelen", "solaris-drift", "ARC-SOLA-0000-0000"), false);
  assert.equal(verifyLicenseKey("usr-other", "solaris-drift", key), false);

  const sig1 = signLicense("usr-kaelen", "solaris-drift", "Standard", key);
  const sig2 = signLicense("usr-kaelen", "solaris-drift", "Deluxe", key);
  assert.notEqual(sig1, sig2);
});

test("Set-Cookie includes HttpOnly, SameSite=Lax, and Secure on HTTPS requests", () => {
  const httpsReq = new Request("https://arca-launcher.netlify.app/api/auth/login");
  const cookie = buildSetSessionCookieHeader("abc.def", httpsReq);
  assert.match(cookie, /arca_session=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Secure/);

  const httpReq = new Request("http://127.0.0.1:5173/api/auth/login");
  const localCookie = buildSetSessionCookieHeader("abc.def", httpReq);
  assert.doesNotMatch(localCookie, /;\s*Secure\b/);
});

test("isSameOrigin allows matching host and blocks cross-site Origin", () => {
  const okReq = new Request("https://arca-launcher.netlify.app/api/checkout", {
    method: "POST",
    headers: {
      host: "arca-launcher.netlify.app",
      origin: "https://arca-launcher.netlify.app",
    },
  });
  assert.equal(isSameOrigin(okReq), true);

  const evilReq = new Request("https://arca-launcher.netlify.app/api/checkout", {
    method: "POST",
    headers: {
      host: "arca-launcher.netlify.app",
      origin: "https://evil-phishing.example",
    },
  });
  assert.equal(isSameOrigin(evilReq), false);
});

test("getAuthSecret throws in production when ARCA_AUTH_SECRET is unset", () => {
  const prevCtx = process.env.CONTEXT;
  const prevSecret = process.env.ARCA_AUTH_SECRET;
  try {
    process.env.CONTEXT = "production";
    delete process.env.ARCA_AUTH_SECRET;
    assert.throws(() => getAuthSecret(), /ARCA_AUTH_SECRET/);

    process.env.ARCA_AUTH_SECRET = "prod-secret-at-least-16-chars-long";
    assert.equal(getAuthSecret(), "prod-secret-at-least-16-chars-long");
  } finally {
    if (prevCtx === undefined) delete process.env.CONTEXT;
    else process.env.CONTEXT = prevCtx;
    if (prevSecret === undefined) delete process.env.ARCA_AUTH_SECRET;
    else process.env.ARCA_AUTH_SECRET = prevSecret;
  }
});
