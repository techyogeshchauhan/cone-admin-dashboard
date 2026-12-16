// Server-side precondition for the one-click development logins. The Super
// Admin's Control Center switch (runtime devRoleLoginVisible) can only show
// them where this is already true; it never enables them on its own.
export function roleLoginEnvironmentEnabled() {
  return (
    process.env.NODE_ENV !== "production" &&
    ["development", "test"].includes(process.env.APP_ENV || "") &&
    process.env.ENABLE_ADMIN_TEST_ACCOUNTS === "true" &&
    process.env.ENABLE_DASHBOARD_ROLE_LOGIN === "true"
  );
}
export function allowAdminTestLogin(
  account: { isTestAccount?: boolean; email?: string },
  token: { coneDashboardTest?: unknown; email?: string },
) {
  return (
    account.isTestAccount === true &&
    token.coneDashboardTest === true &&
    account.email === token.email &&
    account.email?.endsWith("@cone-admin.test") === true &&
    process.env.NODE_ENV !== "production" &&
    ["development", "test"].includes(process.env.APP_ENV || "") &&
    process.env.ENABLE_ADMIN_TEST_ACCOUNTS === "true"
  );
}
