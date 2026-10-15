import { TEST_STORAGE_DIR } from "../setup.js";

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { describe, it, before } from "node:test";
import request from "supertest";
import { createApp } from "../../app.js";
import { mailProvider } from "../../src/providers/mail.provider.js";

let app;
before(async () => {
  app = await createApp();
});

// Reads the 6-digit code from the most recent email sent to `email`.
function lastCodeFor(email) {
  const mail = mailProvider.outbox.findLast((m) => m.to === email);
  assert.ok(mail, `no email sent to ${email}`);
  return mail.text.match(/\b(\d{6})\b/)[1];
}

async function signUp(agent, name, email) {
  await agent.post("/api/v1/auth/signup/request-otp").send({ name, email }).expect(200);
  return agent.post("/api/v1/auth/signup/verify").send({ email, otp: lastCodeFor(email) });
}

describe("sign-up", () => {
  it("creates the account after the emailed code is verified, and logs in", async () => {
    const agent = request.agent(app);
    const res = await signUp(agent, "Ridam Satkar", "ridam@example.com");

    assert.equal(res.status, 201);
    assert.equal(res.body.data.admin.email, "ridam@example.com");
    assert.equal(res.body.data.admin.name, "Ridam Satkar");

    const cookie = res.headers["set-cookie"][0];
    assert.match(cookie, /miam_admin=/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Strict/);
    assert.match(cookie, /Path=\/api/);

    const me = await agent.get("/api/v1/auth/me").expect(200);
    assert.equal(me.body.data.admin.email, "ridam@example.com");

    const saved = JSON.parse(await fs.readFile(path.join(TEST_STORAGE_DIR, "admins.json"), "utf8"));
    assert.equal(saved.length, 1);
  });

  it("says the user already exists for a registered email, ignoring case and spaces", async () => {
    const res = await request(app)
      .post("/api/v1/auth/signup/request-otp")
      .send({ name: "Someone Else", email: "  RIDAM@Example.com " })
      .expect(409);
    assert.equal(res.body.message, "User already exists");
  });

  it("rejects bad input with field errors", async () => {
    const res = await request(app)
      .post("/api/v1/auth/signup/request-otp")
      .send({ name: "R", email: "not-an-email" })
      .expect(422);
    const paths = res.body.errors.map((e) => e.path).sort();
    assert.deepEqual(paths, ["body.email", "body.name"]);
  });

  it("does not create an account if the code is never verified", async () => {
    await request(app)
      .post("/api/v1/auth/signup/request-otp")
      .send({ name: "Pending User", email: "pending@example.com" })
      .expect(200);
    await request(app)
      .post("/api/v1/auth/login/request-otp")
      .send({ email: "pending@example.com" })
      .expect(404);
  });
});

describe("login", () => {
  it("returns 404 for an email with no account", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login/request-otp")
      .send({ email: "nobody@example.com" })
      .expect(404);
    assert.equal(res.body.message, "No account found for this email");
  });

  it("logs in with the emailed code", async () => {
    const agent = request.agent(app);
    await agent.post("/api/v1/auth/login/request-otp").send({ email: "ridam@example.com" }).expect(200);
    const res = await agent
      .post("/api/v1/auth/login/verify")
      .send({ email: "ridam@example.com", otp: lastCodeFor("ridam@example.com") })
      .expect(200);
    assert.equal(res.body.data.admin.email, "ridam@example.com");
    await agent.get("/api/v1/auth/me").expect(200);
  });

  it("codes are single use", async () => {
    const email = "ridam@example.com";
    await request(app).post("/api/v1/auth/login/request-otp").send({ email }).expect(200);
    const otp = lastCodeFor(email);
    await request(app).post("/api/v1/auth/login/verify").send({ email, otp }).expect(200);
    const again = await request(app).post("/api/v1/auth/login/verify").send({ email, otp }).expect(400);
    assert.match(again.body.message, /expired or not requested/);
  });

  it("a login code can't be used to finish a sign-up", async () => {
    const email = "ridam@example.com";
    await request(app).post("/api/v1/auth/login/request-otp").send({ email }).expect(200);
    await request(app)
      .post("/api/v1/auth/signup/verify")
      .send({ email, otp: lastCodeFor(email) })
      .expect(400);
  });

  it("counts down wrong attempts, then burns the code", async () => {
    const email = "ridam@example.com";
    await request(app).post("/api/v1/auth/login/request-otp").send({ email }).expect(200);
    const realCode = lastCodeFor(email);
    const wrong = realCode === "000000" ? "111111" : "000000";

    const first = await request(app).post("/api/v1/auth/login/verify").send({ email, otp: wrong }).expect(400);
    assert.equal(first.body.details.attemptsLeft, 4);
    for (let i = 0; i < 3; i++) {
      await request(app).post("/api/v1/auth/login/verify").send({ email, otp: wrong }).expect(400);
    }
    const last = await request(app).post("/api/v1/auth/login/verify").send({ email, otp: wrong }).expect(400);
    assert.match(last.body.message, /Too many incorrect attempts/);

    // even the right code no longer works
    await request(app).post("/api/v1/auth/login/verify").send({ email, otp: realCode }).expect(400);
  });
});

describe("session", () => {
  it("/me needs a cookie", async () => {
    const res = await request(app).get("/api/v1/auth/me").expect(401);
    assert.equal(res.body.message, "Please log in");
  });

  it("rejects a tampered cookie", async () => {
    await request(app).get("/api/v1/auth/me").set("Cookie", "miam_admin=not.a.jwt").expect(401);
  });

  it("logout clears the cookie", async () => {
    const agent = request.agent(app);
    await agent.post("/api/v1/auth/login/request-otp").send({ email: "ridam@example.com" }).expect(200);
    await agent
      .post("/api/v1/auth/login/verify")
      .send({ email: "ridam@example.com", otp: lastCodeFor("ridam@example.com") })
      .expect(200);

    const res = await agent.post("/api/v1/auth/logout").expect(200);
    assert.match(res.headers["set-cookie"][0], /miam_admin=;/);
    await agent.get("/api/v1/auth/me").expect(401);
  });

  it("blocks POSTs from foreign origins", async () => {
    await request(app)
      .post("/api/v1/auth/login/request-otp")
      .set("Origin", "https://evil.example")
      .send({ email: "ridam@example.com" })
      .expect(403);
  });

  it("allows the configured admin frontend origin", async () => {
    await request(app)
      .post("/api/v1/auth/login/request-otp")
      .set("Origin", "http://localhost:5500")
      .send({ email: "ridam@example.com" })
      .expect(200);
  });
});
