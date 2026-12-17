import { test, expect, type Page } from "@playwright/test";

type Account = {
  uid: string;
  email: string;
  fullName: string;
  role: string;
  permissions: string[];
};

const superAdmin: Account = {
  uid: "owner",
  email: "superadmin@cone-admin.test",
  fullName: "Test Super Admin",
  role: "superadmin",
  permissions: ["*"],
};

const participant: Account = {
  uid: "person",
  email: "person@example.org",
  fullName: "Example Member",
  role: "participant",
  permissions: ["self"],
};

// Answers Firebase sign-in for the account; `api` answers the dashboard API
// and falls back to an empty list.
async function mockAccount(
  page: Page,
  account: Account,
  api: (endpoint: string, url: URL, method: string) => unknown = () =>
    undefined,
) {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const token = `${encode({ alg: "none", typ: "JWT" })}.${encode({ sub: account.uid, user_id: account.uid, email: account.email, email_verified: true, iat: now, exp: now + 3600, aud: "cone-test", iss: "https://securetoken.google.com/cone-test", firebase: { sign_in_provider: "password" } })}.fixture`;
  await page.route("https://identitytoolkit.googleapis.com/**", (route) =>
    route.fulfill({
      json: route.request().url().includes("accounts:lookup")
        ? {
            users: [
              {
                localId: account.uid,
                email: account.email,
                emailVerified: true,
                providerUserInfo: [
                  {
                    providerId: "password",
                    email: account.email,
                    federatedId: account.email,
                  },
                ],
              },
            ],
          }
        : {
            localId: account.uid,
            email: account.email,
            idToken: token,
            refreshToken: "fixture-refresh",
            expiresIn: "3600",
            registered: true,
          },
    }),
  );
  await page.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    const endpoint = url.pathname;
    if (endpoint === "/api/me")
      return route.fulfill({
        json: {
          uid: account.uid,
          email: account.email,
          fullName: account.fullName,
          role: account.role,
          conferenceId: "main",
          status: "active",
          permissions: account.permissions,
        },
      });
    const answer = api(endpoint, url, route.request().method());
    if (answer !== undefined) return route.fulfill({ json: answer });
    if (endpoint === "/api/overview")
      return route.fulfill({
        json: {
          registrations: 0,
          confirmed: 0,
          presenters: 0,
          mealsServed: 0,
          byRole: {},
          recentImports: [],
        },
      });
    return route.fulfill({ json: [] });
  });
}

async function signIn(page: Page, account: Account) {
  await page.getByLabel("Email address", { exact: true }).fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  await page
    .getByRole("button", { name: "Sign in to workspace", exact: true })
    .click();
}

test("a filtered participants link opens on that page after sign-in", async ({
  page,
}) => {
  const asked: URLSearchParams[] = [];
  await mockAccount(page, superAdmin, (endpoint, url) => {
    if (endpoint !== "/api/records/participants") return undefined;
    asked.push(url.searchParams);
    return {
      rows: [
        {
          id: "asha@example.org",
          fullName: "Asha Rawat",
          email: "asha@example.org",
          role: "attendee",
          registrationStatus: "confirmed",
          version: 1,
        },
      ],
      next: null,
    };
  });
  await page.goto("/participants?status=confirmed");
  await signIn(page, superAdmin);

  await expect(
    page.getByRole("heading", { name: "Participants", level: 1 }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/participants\?status=confirmed$/);
  await expect(page.getByText("Status: confirmed")).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Participants", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  expect(asked.some((params) => params.get("status") === "confirmed")).toBe(
    true,
  );

  // Clearing the filter rewrites the address without adding a history step.
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/participants$/);
  await expect(page.getByText("Status: confirmed")).toHaveCount(0);

  // The address survives a reload.
  await page.goto("/participants?role=presenter");
  await expect(page.getByText("Role: presenter")).toBeVisible();
});

test("a page the role may not open sends it to its own home page", async ({
  page,
}) => {
  await mockAccount(page, participant);
  await page.goto("/settings");
  await signIn(page, participant);

  await expect(
    page.getByRole("heading", { name: "My account", level: 1 }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/account$/);
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  await expect(nav.getByRole("link")).toHaveCount(1);

  // Typing a forbidden address later is redirected the same way.
  await page.goto("/audit");
  await expect(
    page.getByRole("heading", { name: "My account", level: 1 }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/account$/);
});

test("the record editor opens as a drawer and archiving asks first", async ({
  page,
}) => {
  const saved: unknown[] = [];
  const archived: string[] = [];
  await mockAccount(page, superAdmin, (endpoint, _url, method) => {
    if (endpoint === "/api/records/venues" && method === "POST") {
      saved.push(endpoint);
      return { saved: true };
    }
    if (endpoint === "/api/records/venues")
      return {
        rows: [{ id: "hall-a", name: "Hall A", capacity: 120, version: 1 }],
        next: null,
      };
    const archive = endpoint.match(/^\/api\/records\/venues\/(.+)\/archive$/);
    if (archive) {
      archived.push(decodeURIComponent(archive[1]));
      return { archived: true };
    }
    return undefined;
  });
  await page.goto("/venues");
  await signIn(page, superAdmin);
  await expect(
    page.getByRole("heading", { name: "Venues", level: 1 }),
  ).toBeVisible();

  await page
    .getByRole("row", { name: /Hall A/ })
    .getByRole("button", { name: "Edit", exact: true })
    .click();
  const drawer = page.getByRole("dialog", { name: "Edit record" });
  await expect(drawer).toBeVisible();
  await expect(drawer).toHaveClass(/dialog-drawer/);
  await expect(
    drawer.getByRole("button", { name: "Save record" }),
  ).toBeVisible();

  // Cancelling the confirmation keeps the record and the drawer.
  await drawer.getByRole("button", { name: "Archive record" }).click();
  const confirmation = page.getByRole("alertdialog", {
    name: "Archive this record?",
  });
  await expect(confirmation).toBeVisible();
  await confirmation.getByRole("button", { name: "Cancel" }).click();
  await expect(confirmation).toHaveCount(0);
  await expect(drawer).toBeVisible();
  expect(archived).toEqual([]);

  await drawer.getByRole("button", { name: "Archive record" }).click();
  await page
    .getByRole("alertdialog", { name: "Archive this record?" })
    .getByRole("button", { name: "Archive record" })
    .click();
  await expect(drawer).toHaveCount(0);
  expect(archived).toEqual(["hall-a"]);

  // Escape closes a freshly opened drawer.
  await page.getByRole("button", { name: "Add record" }).click();
  await expect(
    page.getByRole("dialog", { name: "Create a record" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("dialog", { name: "Create a record" }),
  ).toHaveCount(0);
  expect(saved).toEqual([]);
});
