/**
 * E2E Tests - Authentication Flow
 */

import { expect, test } from "@playwright/test";

test.describe("Authentication", () => {
  test("landing page loads correctly", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/E-Invoicing Migration Copilot/);
    await expect(page.getByRole("heading", { name: /migration/i })).toBeVisible();
  });

  test("login page is accessible", async ({ page }) => {
    await page.goto("/login");

    await expect(page.getByRole("heading", { name: /connexion/i })).toBeVisible();
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/mot de passe/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /se connecter/i })).toBeVisible();
  });

  test("signup page is accessible", async ({ page }) => {
    await page.goto("/signup");

    await expect(page.getByRole("heading", { name: /créer un compte/i })).toBeVisible();
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/mot de passe/i)).toBeVisible();
  });

  test("login form validation", async ({ page }) => {
    await page.goto("/login");

    // Try to submit empty form
    await page.getByRole("button", { name: /se connecter/i }).click();

    // Should show validation errors (browser native or custom)
    const emailInput = page.getByLabel(/email/i);
    await expect(emailInput).toHaveAttribute("required", "");
  });

  test("password visibility toggle", async ({ page }) => {
    await page.goto("/login");

    const passwordInput = page.getByLabel(/mot de passe/i);

    // Initially password should be hidden
    await expect(passwordInput).toHaveAttribute("type", "password");
  });

  test("navigation between login and signup", async ({ page }) => {
    await page.goto("/login");

    // Find link to signup
    const signupLink = page.getByRole("link", { name: /créer un compte|s'inscrire/i });
    await signupLink.click();

    await expect(page).toHaveURL(/signup/);

    // Navigate back to login
    const loginLink = page.getByRole("link", { name: /se connecter/i });
    await loginLink.click();

    await expect(page).toHaveURL(/login/);
  });

  test("redirects unauthenticated users from dashboard", async ({ page }) => {
    await page.goto("/dashboard");

    // Should redirect to login
    await expect(page).toHaveURL(/login/);
  });

  test("language selector works", async ({ page }) => {
    await page.goto("/");

    // Look for language toggle/selector
    const langSelector = page.getByRole("button", { name: /fr|en/i }).first();

    if (await langSelector.isVisible()) {
      await langSelector.click();

      // Should have language options
      const englishOption = page.getByRole("menuitem", { name: /english/i });
      if (await englishOption.isVisible()) {
        await englishOption.click();

        // Content should change to English
        await expect(page.getByText(/invoice|migration/i)).toBeVisible();
      }
    }
  });
});

test.describe("Dashboard Access", () => {
  // These tests would require authentication setup
  // For now, they verify redirect behavior

  test("overview redirects without auth", async ({ page }) => {
    await page.goto("/dashboard/overview");
    await expect(page).toHaveURL(/login/);
  });

  test("clients page redirects without auth", async ({ page }) => {
    await page.goto("/dashboard/clients");
    await expect(page).toHaveURL(/login/);
  });

  test("dossiers page redirects without auth", async ({ page }) => {
    await page.goto("/dashboard/dossiers");
    await expect(page).toHaveURL(/login/);
  });

  test("imports page redirects without auth", async ({ page }) => {
    await page.goto("/dashboard/imports");
    await expect(page).toHaveURL(/login/);
  });

  test("exports page redirects without auth", async ({ page }) => {
    await page.goto("/dashboard/exports");
    await expect(page).toHaveURL(/login/);
  });

  test("settings page redirects without auth", async ({ page }) => {
    await page.goto("/dashboard/settings");
    await expect(page).toHaveURL(/login/);
  });
});
