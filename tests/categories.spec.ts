import { test, expect } from "@playwright/test";
import { completeLocalSetup } from "./helpers/setup";

test.beforeEach(async ({ page }) => {
  await completeLocalSetup(page);
});

test.describe("categories", () => {
  test("starts empty and shows the empty notice", async ({ page }) => {
    await page.goto("/schedule/templates/categories");
    await expect(page.getByText("No categories yet. Tap + to create one.")).toBeVisible();
  });

  test("create a category and see it in the listing", async ({ page }) => {
    await page.goto("/schedule/templates/categories");
    await page.getByLabel("New category").click();
    await expect(page.getByRole("heading", { name: "New category" })).toBeVisible();

    await page.getByLabel("Category name").fill("FocusCat");
    // Pick a different preset color (teal) — exercises the swatch grid.
    await page.getByLabel("teal", { exact: true }).click();
    await page.getByLabel("Save category").click();

    await expect(page).toHaveURL(/\/schedule\/templates\/categories$/);
    await expect(page.getByRole("button", { name: /FocusCat/ })).toBeVisible();
  });

  test("save is disabled until a name is entered", async ({ page }) => {
    await page.goto("/schedule/templates/categories/new");
    await expect(page.getByLabel("Save category")).toBeDisabled();
    await page.getByLabel("Category name").fill("Named");
    await expect(page.getByLabel("Save category")).toBeEnabled();
  });

  test("edit a category: rename persists in the listing", async ({ page }) => {
    await page.goto("/schedule/templates/categories");
    await page.getByLabel("New category").click();
    await page.getByLabel("Category name").fill("OldName");
    await page.getByLabel("Save category").click();
    await expect(page.getByRole("button", { name: /OldName/ })).toBeVisible();

    await page.getByRole("button", { name: /OldName/ }).click();
    await expect(page.getByRole("heading", { name: "OldName" })).toBeVisible();

    const nameField = page.getByLabel("Category name");
    await nameField.fill("NewName");
    await page.getByLabel("Save category").click();

    await expect(page.getByRole("button", { name: /NewName/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /OldName/ })).toBeHidden();
  });

  test("dirty back on create shows discard warning; Keep editing stays", async ({ page }) => {
    await page.goto("/schedule/templates/categories/new");
    await page.getByLabel("Category name").fill("DraftCat");
    await page.getByLabel("Back").click();

    await expect(page.getByText("Discard changes?")).toBeVisible();
    await expect(page.getByText(/category hasn't been saved yet/)).toBeVisible();

    await page.getByRole("button", { name: "Keep editing" }).click();
    await expect(page.getByText("Discard changes?")).toBeHidden();
    await expect(page.getByLabel("Category name")).toHaveValue("DraftCat");
  });

  test("dirty back then Discard leaves without saving", async ({ page }) => {
    await page.goto("/schedule/templates/categories/new");
    await page.getByLabel("Category name").fill("Throwaway");
    await page.getByLabel("Back").click();
    await page.getByRole("button", { name: "Discard" }).click();

    await expect(page).toHaveURL(/\/schedule\/templates\/categories$/);
    await expect(page.getByText("No categories yet. Tap + to create one.")).toBeVisible();
  });

  test("clean back (no edits) skips the warning", async ({ page }) => {
    await page.goto("/schedule/templates/categories/new");
    await page.getByLabel("Back").click();
    await expect(page).toHaveURL(/\/schedule\/templates\/categories$/);
    await expect(page.getByText("Discard changes?")).toBeHidden();
  });
});
