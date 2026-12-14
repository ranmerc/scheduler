import { test, expect } from "@playwright/test";
import { completeLocalSetup, createCategory, createTemplate } from "./helpers/setup";

test.beforeEach(async ({ page }) => {
  await completeLocalSetup(page);
});

test.describe("persistence across reload", () => {
  test("categories, template, and block survive a page reload", async ({ page }) => {
    await createCategory(page, "SurvivorCat");
    await createTemplate(page, "SurvivorTemplate");

    await page.getByLabel("Add block").click();
    await page.getByLabel("Title").fill("SurvivorBlock");
    await page.getByLabel("Save block").click();
    await expect(page.getByText("SurvivorBlock")).toBeVisible();

    await page.reload();
    await expect(page.getByText("SurvivorBlock")).toBeVisible();

    await page.goto("/schedule/templates/categories");
    await expect(page.getByRole("button", { name: /SurvivorCat/ })).toBeVisible();

    await page.goto("/schedule/templates");
    await expect(page.getByText("SurvivorTemplate", { exact: true })).toBeVisible();
    await expect(page.getByText(/1 blocks · 6 h filled/)).toBeVisible();
  });

  test("setup completion survives reload (no bounce back to /database)", async ({ page }) => {
    await page.reload();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/schedule/templates");
    await expect(page).toHaveURL(/\/schedule\/templates$/);
  });
});
