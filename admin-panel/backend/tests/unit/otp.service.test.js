// This file needs a real resend cooldown, so it sets one before the shared setup runs.
import "./otpCooldown.env.js";
import "../setup.js";

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { otpService } from "../../src/services/otp.service.js";

describe("otpService", () => {
  it("issues 6-digit codes that verify once and return the stored meta", () => {
    const code = otpService.issue("signup", "a@example.com", { name: "A" });
    assert.match(code, /^\d{6}$/);
    assert.deepEqual(otpService.verify("signup", "a@example.com", code), { name: "A" });
    assert.throws(() => otpService.verify("signup", "a@example.com", code), { statusCode: 400 });
  });

  it("keeps purposes and emails apart", () => {
    const code = otpService.issue("login", "b@example.com");
    assert.throws(() => otpService.verify("signup", "b@example.com", code), { statusCode: 400 });
    assert.throws(() => otpService.verify("login", "c@example.com", code), { statusCode: 400 });
    otpService.verify("login", "b@example.com", code);
  });

  it("enforces the resend cooldown", () => {
    otpService.issue("login", "d@example.com");
    assert.throws(() => otpService.issue("login", "d@example.com"), (err) => {
      assert.equal(err.statusCode, 429);
      assert.ok(err.details.retryAfter > 0 && err.details.retryAfter <= 60);
      return true;
    });
  });

  it("revoke() clears the cooldown so a failed email can be retried", () => {
    otpService.issue("login", "e@example.com");
    otpService.revoke("login", "e@example.com");
    assert.doesNotThrow(() => otpService.issue("login", "e@example.com"));
  });
});
