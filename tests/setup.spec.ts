import { test, expect } from "@playwright/test";
import { completeLocalSetup } from "./helpers/setup";

test.describe("first-visit setup gate", () => {
  test("redirects any deep link to /database before setup", async ({ page }) => {
    await page.goto("/schedule/templates");
    await expect(page).toHaveURL(/\/database$/);
    await expect(page.getByRole("heading", { name: "Set up your database" })).toBeVisible();
  });

  test("choosing local-only completes setup and reaches home", async ({ page }) => {
    await completeLocalSetup(page);
    // Home must not bounce back to /database once completed.
    await page.goto("/schedule/templates");
    await expect(page).toHaveURL(/\/schedule\/templates$/);
    await page.goto("/schedule/templates/categories");
    await expect(page).toHaveURL(/\/schedule\/templates\/categories$/);
  });

  test("local detail screen shows Continue only before completion", async ({ page }) => {
    await page.goto("/database");
    await page.getByRole("button", { name: /On this device only/ }).click();
    await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);

    // After completion /database opens straight on the local detail
    // view (no choice step, no Continue).
    await page.goto("/database");
    await expect(page.getByRole("heading", { name: "On this device" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeHidden();
  });

  test("failed Turso save does not claim success or complete setup", async ({ page }) => {
    await page.goto("/database");
    await page.getByRole("button", { name: /Sync with Turso/ }).click();
    await page.getByLabel("Database URL").fill("libsql://nonexistent.invalid:8080");
    await page.getByLabel("Auth token").fill("bad-token");
    await page.getByRole("button", { name: "Save", exact: true }).click();

    await expect(page.getByText(/Saved locally — sync will retry/)).toBeVisible();
    await expect(page.getByText("Connected. Sync is on.")).toBeHidden();
    await expect(page).toHaveURL(/\/database$/);
  });

  test("Disconnect clears the saved URL and token fields", async ({ page }) => {
    await page.goto("/database");
    await page.getByRole("button", { name: /Sync with Turso/ }).click();
    await page.getByLabel("Database URL").fill("libsql://nonexistent.invalid:8080");
    await page.getByLabel("Auth token").fill("bad-token");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText(/Saved locally — sync will retry/)).toBeVisible();

    await page.getByRole("button", { name: "Disconnect" }).click();
    await expect(page.getByLabel("Database URL")).toHaveValue("");
    await expect(page.getByLabel("Auth token")).toHaveValue("");
  });
});
