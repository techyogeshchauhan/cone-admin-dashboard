import type { Express } from "express";
import { readFile } from "node:fs/promises";
import path from "node:path";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { auth, db } from "./firebase.js";
import { accessRoles, type AccessRole } from "../shared/schema.js";
import { firebaseOutage } from "./firebase-errors.js";
import { roleLoginEnvironmentEnabled } from "./admin-test-access.js";
import { runtimeConfiguration } from "./control.js";
import { memo } from "./request-cache.js";
type Credentials = { role: AccessRole; email: string; password: string };
type Dependencies = {
  readCredentials: () => Promise<{ accounts: Credentials[] }>;
  verifyAccount: (account: Credentials) => Promise<boolean>;
  // The Super Admin's Control Center switch (runtime devRoleLoginVisible).
  shownBySuperAdmin: () => Promise<boolean>;
};
// The sign-in page asks on every visit; saving runtime configuration evicts
// the "switches" tag (cache-policy.ts), so a change applies at once.
const visibility = memo<boolean>({ tags: ["switches"] });
const defaults: Dependencies = {
  shownBySuperAdmin: () =>
    visibility(
      "devRoleLoginVisible",
      async () => (await runtimeConfiguration()).devRoleLoginVisible,
    ),
  readCredentials: async () =>
    JSON.parse(
      await readFile(
        path.resolve("storage/admin-test-credentials.json"),
        "utf8",
      ),
    ),
  verifyAccount: async (account) => {
    const user = await auth.getUserByEmail(account.email);
    const profile = (await db.doc(`adminUsers/${user.uid}`).get()).data();
    return (
      !user.disabled &&
      user.emailVerified &&
      user.customClaims?.coneDashboardTest === true &&
      profile?.isTestAccount === true &&
      profile.status === "active" &&
      profile.accessRole === account.role &&
      profile.email === account.email
    );
  },
};
function loopback(value: string | undefined) {
  return (
    !!value &&
    ["localhost", "127.0.0.1", "::1", "[::1]", "::ffff:127.0.0.1"].includes(
      value.toLowerCase(),
    )
  );
}
export function registerDevRoleLogin(
  app: Express,
  dependencies: Dependencies = defaults,
) {
  // Public: the sign-in page renders the section only when this is true. It
  // reveals nothing beyond whether the section is shown.
  app.get("/api/public/dev-role-login", async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    let visible = false;
    try {
      visible =
        roleLoginEnvironmentEnabled() &&
        (await dependencies.shownBySuperAdmin());
    } catch {
      // Fail closed: an unreadable setting hides the section.
    }
    res.json({ visible });
  });
  app.post(
    "/api/dev/role-login",
    rateLimit({ windowMs: 60_000, limit: 30 }),
    async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      if (!roleLoginEnvironmentEnabled())
        return void res.status(404).json({ error: "Not found" });
      let origin: URL;
      try {
        origin = new URL(req.get("origin") || "");
      } catch {
        return void res
          .status(403)
          .json({ error: "Local browser access only" });
      }
      // Hosted demo servers can opt in explicitly; the browser origin must
      // still be one of the configured dashboard origins.
      const remote =
        process.env.ALLOW_REMOTE_ROLE_LOGIN === "true" &&
        (process.env.CORS_ALLOWED_ORIGINS || "")
          .split(",")
          .map((value) => value.trim())
          .includes(origin.origin);
      if (
        !remote &&
        (!loopback(req.socket.remoteAddress) ||
          !loopback(req.hostname) ||
          !loopback(origin.hostname) ||
          !["http:", "https:"].includes(origin.protocol) ||
          req.get("x-forwarded-for"))
      )
        return void res
          .status(403)
          .json({ error: "Local browser access only" });
      // Hidden by the Super Admin means switched off, not just out of sight.
      try {
        if (!(await dependencies.shownBySuperAdmin()))
          return void res.status(404).json({ error: "Not found" });
      } catch (error) {
        return void res.status(503).json({
          error:
            firebaseOutage(error)?.message ??
            "Cannot read the sign-in settings. Try again shortly.",
        });
      }
      const parsed = z
        .object({ role: z.enum(accessRoles) })
        .strict()
        .safeParse(req.body);
      if (!parsed.success)
        return void res
          .status(400)
          .json({ error: "Select a supported dashboard role" });
      try {
        const { accounts } = await dependencies.readCredentials();
        const account = accounts.find((a) => a.role === parsed.data.role);
        const expected = `${parsed.data.role.replaceAll("_", "-")}@cone-admin.test`;
        if (
          !account ||
          account.email !== expected ||
          !account.password ||
          !(await dependencies.verifyAccount(account))
        )
          return void res.status(503).json({
            error:
              "This dashboard test account is unavailable. Run npm run setup:admin-test-accounts.",
          });
        // Sent only to the explicitly enabled loopback development UI, never
        // embedded in JavaScript, environment VITE_* values, or production assets.
        res.json({ email: account.email, password: account.password });
      } catch (error) {
        const missing = (error as NodeJS.ErrnoException).code === "ENOENT";
        res.status(503).json({
          error:
            firebaseOutage(error)?.message ??
            (missing
              ? "No dashboard test accounts on this computer. Run npm run setup:admin-test-accounts."
              : "Cannot load dashboard test accounts. Check the API credentials and local test-account setup."),
        });
      }
    },
  );
}
