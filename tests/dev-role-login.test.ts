import express from "express";
import supertest from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("../server/firebase.js", () => ({ auth: {}, db: {} }));
import { registerDevRoleLogin } from "../server/dev-role-login.js";
const keys = [
  "NODE_ENV",
  "APP_ENV",
  "ENABLE_ADMIN_TEST_ACCOUNTS",
  "ENABLE_DASHBOARD_ROLE_LOGIN",
  "ALLOW_REMOTE_ROLE_LOGIN",
  "CORS_ALLOWED_ORIGINS",
] as const;
const initial = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
describe("Dashboard development login endpoint", () => {
  const read = vi.fn(),
    verify = vi.fn(),
    shown = vi.fn();
  const app = express();
  app.use(express.json());
  registerDevRoleLogin(app, {
    readCredentials: read,
    verifyAccount: verify,
    shownBySuperAdmin: shown,
  });
  const api = supertest(app);
  beforeEach(() => {
    process.env.NODE_ENV = "test";
    process.env.APP_ENV = "development";
    process.env.ENABLE_ADMIN_TEST_ACCOUNTS = "true";
    process.env.ENABLE_DASHBOARD_ROLE_LOGIN = "true";
    read.mockResolvedValue({
      accounts: [
        {
          role: "superadmin",
          email: "superadmin@cone-admin.test",
          password: "fixture-only-password",
        },
      ],
    });
    verify.mockResolvedValue(true);
    shown.mockResolvedValue(true);
  });
  afterEach(() => {
    vi.clearAllMocks();
    for (const key of keys) {
      if (initial[key] === undefined) delete process.env[key];
      else process.env[key] = initial[key];
    }
  });
  it("returns the matching existing fixture for loopback UI requests", async () => {
    const result = await api
      .post("/api/dev/role-login")
      .set("Origin", "http://localhost:3000")
      .send({ role: "superadmin" });
    expect(result.status).toBe(200);
    expect(result.body.email).toBe("superadmin@cone-admin.test");
    expect(result.headers["cache-control"]).toBe("no-store");
    expect(verify).toHaveBeenCalledOnce();
  });
  it("also supports an explicitly enabled local testing environment", async () => {
    process.env.APP_ENV = "test";
    expect(
      (
        await api
          .post("/api/dev/role-login")
          .set("Origin", "http://localhost:3000")
          .send({ role: "superadmin" })
      ).status,
    ).toBe(200);
  });
  it.each(["APP_ENV", "NODE_ENV"])(
    "never exposes credentials when %s is production",
    async (key) => {
      process.env[key] = "production";
      const result = await api
        .post("/api/dev/role-login")
        .set("Origin", "http://localhost:3000")
        .send({ role: "superadmin" });
      expect(result.status).toBe(404);
      expect(read).not.toHaveBeenCalled();
      expect(JSON.stringify(result.body)).not.toContain("password");
    },
  );
  it.each(["ENABLE_ADMIN_TEST_ACCOUNTS", "ENABLE_DASHBOARD_ROLE_LOGIN"])(
    "can be disabled with %s",
    async (key) => {
      process.env[key] = "false";
      expect(
        (
          await api
            .post("/api/dev/role-login")
            .set("Origin", "http://localhost:3000")
            .send({ role: "superadmin" })
        ).status,
      ).toBe(404);
      expect(read).not.toHaveBeenCalled();
    },
  );
  it.each(["https://external.example", "null", ""])(
    "rejects non-local or missing origins: %s",
    async (origin) => {
      expect(
        (
          await api
            .post("/api/dev/role-login")
            .set("Origin", origin)
            .send({ role: "superadmin" })
        ).status,
      ).toBe(403);
      expect(read).not.toHaveBeenCalled();
    },
  );
  it("rejects forwarded requests", async () => {
    expect(
      (
        await api
          .post("/api/dev/role-login")
          .set("Origin", "http://localhost:3000")
          .set("X-Forwarded-For", "203.0.113.1")
          .send({ role: "superadmin" })
      ).status,
    ).toBe(403);
  });
  it("allows forwarded requests from a configured origin only when remote login is enabled", async () => {
    process.env.ALLOW_REMOTE_ROLE_LOGIN = "true";
    process.env.CORS_ALLOWED_ORIGINS = "https://cone.example";
    const remote = () =>
      api
        .post("/api/dev/role-login")
        .set("Host", "cone.example")
        .set("Origin", "https://cone.example")
        .set("X-Forwarded-For", "203.0.113.1")
        .send({ role: "superadmin" });
    expect((await remote()).status).toBe(200);
    expect(
      (
        await api
          .post("/api/dev/role-login")
          .set("Origin", "https://external.example")
          .set("X-Forwarded-For", "203.0.113.1")
          .send({ role: "superadmin" })
      ).status,
    ).toBe(403);
    process.env.APP_ENV = "production";
    expect((await remote()).status).toBe(404);
  });
  it("rejects unsupported roles without reading credentials", async () => {
    expect(
      (
        await api
          .post("/api/dev/role-login")
          .set("Origin", "http://localhost:3000")
          .send({ role: "owner" })
      ).status,
    ).toBe(400);
    expect(read).not.toHaveBeenCalled();
  });
  it("refuses stale or non-test Firebase profiles", async () => {
    verify.mockResolvedValue(false);
    const result = await api
      .post("/api/dev/role-login")
      .set("Origin", "http://localhost:3000")
      .send({ role: "superadmin" });
    expect(result.status).toBe(503);
    expect(result.body.password).toBeUndefined();
  });
  it("names a used-up Firebase quota instead of blaming the credentials", async () => {
    verify.mockRejectedValue(
      Object.assign(new Error("8 RESOURCE_EXHAUSTED: Quota exceeded."), {
        code: 8,
      }),
    );
    const result = await api
      .post("/api/dev/role-login")
      .set("Origin", "http://localhost:3000")
      .send({ role: "superadmin" });
    expect(result.status).toBe(503);
    expect(result.body.error).toMatch(/quota or rate exhaustion/);
    expect(result.body.password).toBeUndefined();
  });
  it("refuses one-click logins while the Super Admin has them hidden", async () => {
    shown.mockResolvedValue(false);
    const result = await api
      .post("/api/dev/role-login")
      .set("Origin", "http://localhost:3000")
      .send({ role: "organizer" });
    expect(result.status).toBe(404);
    expect(read).not.toHaveBeenCalled();
    expect(result.body.password).toBeUndefined();
  });
  it("fails closed when the Super Admin setting cannot be read", async () => {
    shown.mockRejectedValue(
      Object.assign(new Error("14 UNAVAILABLE: offline"), { code: 14 }),
    );
    const result = await api
      .post("/api/dev/role-login")
      .set("Origin", "http://localhost:3000")
      .send({ role: "organizer" });
    expect(result.status).toBe(503);
    expect(read).not.toHaveBeenCalled();
    expect(result.body.password).toBeUndefined();
  });
  it.each([true, false])(
    "tells the sign-in page the Super Admin's choice: %s",
    async (choice) => {
      shown.mockResolvedValue(choice);
      const result = await api.get("/api/public/dev-role-login");
      expect(result.status).toBe(200);
      expect(result.body).toEqual({ visible: choice });
      expect(result.headers["cache-control"]).toBe("no-store");
      expect(read).not.toHaveBeenCalled();
    },
  );
  it.each(["ENABLE_ADMIN_TEST_ACCOUNTS", "ENABLE_DASHBOARD_ROLE_LOGIN"])(
    "stays hidden without %s, whatever the Super Admin chose",
    async (key) => {
      process.env[key] = "false";
      const result = await api.get("/api/public/dev-role-login");
      expect(result.body).toEqual({ visible: false });
      expect(shown).not.toHaveBeenCalled();
    },
  );
  it("stays hidden in production, whatever the Super Admin chose", async () => {
    process.env.APP_ENV = "production";
    expect((await api.get("/api/public/dev-role-login")).body).toEqual({
      visible: false,
    });
    expect(shown).not.toHaveBeenCalled();
  });
  it("hides the section when the setting cannot be read", async () => {
    shown.mockRejectedValue(new Error("offline"));
    expect((await api.get("/api/public/dev-role-login")).body).toEqual({
      visible: false,
    });
  });
  it("says how to create the test accounts when their file is missing", async () => {
    read.mockRejectedValue(
      Object.assign(new Error("no such file"), { code: "ENOENT" }),
    );
    const result = await api
      .post("/api/dev/role-login")
      .set("Origin", "http://localhost:3000")
      .send({ role: "superadmin" });
    expect(result.body.error).toMatch(/npm run setup:admin-test-accounts/);
  });
});
