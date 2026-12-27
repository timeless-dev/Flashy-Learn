import assert from "node:assert/strict";
import { test } from "node:test";
import { authMessage, errorCode, safeNext } from "../src/lib/auth.ts";

test("after signing in, only paths on this site are followed", () => {
  for (const ok of ["/ko", "/settings", "/ko/ranked?exam=1", "/#languages", "/"]) assert.equal(safeNext(ok), ok);
  for (const bad of [null, "", "ko", "//evil.test", "/\\evil.test", "https://evil.test"]) assert.equal(safeNext(bad), null);
});

test("learners never see a technical message", () => {
  assert.match(authMessage("invalid_credentials"), /don't match/);
  assert.match(authMessage("bad_code_verifier"), /different browser/);
  for (const odd of ["unknown", "toString", "Buy now at evil.test"]) assert.equal(authMessage(odd), "Something went wrong. Please try again.");
});

test("the code is read from what Supabase throws", () => {
  assert.equal(errorCode({ code: "otp_expired", message: "x" }), "otp_expired");
  assert.equal(authMessage(errorCode({ name: "AuthRetryableFetchError", message: "Failed to fetch" })), "We couldn't connect. Check your internet and try again.");
  assert.equal(errorCode(null), "unknown");
});
