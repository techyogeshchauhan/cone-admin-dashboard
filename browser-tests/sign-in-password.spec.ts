import { test, expect } from "@playwright/test";

test("the password can be shown and hidden, and is hidden again on submit", async ({
  page,
}) => {
  await page.route("**/api/**", (route) =>
    route.fulfill({ status: 401, json: { error: "Sign in to continue" } }),
  );
  // Firebase refuses the password, so the form stays on screen.
  await page.route("https://identitytoolkit.googleapis.com/**", (route) =>
    route.fulfill({
      status: 400,
      json: { error: { code: 400, message: "INVALID_LOGIN_CREDENTIALS" } },
    }),
  );
  await page.goto("/");
  const password = page.getByLabel("Password", { exact: true });
  await expect(password).toHaveAttribute("type", "password");
  await page.getByLabel("Email address", { exact: true }).fill("a@example.org");
  await password.fill("secret-value");

  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue("secret-value");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(password).toHaveAttribute("type", "password");

  // Caps Lock is reported under the field and read with it.
  await password.dispatchEvent("keyup", { key: "A", modifierCapsLock: true });
  await expect(page.getByText("Caps Lock is on.")).toBeVisible();
  await expect(password).toHaveAccessibleDescription("Caps Lock is on.");
  await password.dispatchEvent("keyup", { key: "a", modifierCapsLock: false });
  await expect(page.getByText("Caps Lock is on.")).toHaveCount(0);

  await page.getByRole("button", { name: "Show password" }).click();
  await page.getByRole("button", { name: "Sign in to workspace" }).click();
  await expect(password).toHaveAttribute("type", "password");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(password).toHaveValue("secret-value");

  // The reset form and the way back keep the password hidden.
  await page.getByRole("button", { name: "Show password" }).click();
  await page.getByRole("button", { name: "Forgot your password?" }).click();
  await expect(
    page.getByRole("heading", { name: "Reset your password" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to sign in" }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome back." }),
  ).toBeVisible();
  await expect(password).toHaveAttribute("type", "password");
});
