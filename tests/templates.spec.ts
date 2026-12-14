import { test, expect } from "@playwright/test";
import { completeLocalSetup, createCategory, createTemplate } from "./helpers/setup";

test.beforeEach(async ({ page }) => {
  await completeLocalSetup(page);
});

test.describe("templates and blocks", () => {
  test("name submit creates the template and redirects to its edit page", async ({ page }) => {
    await page.goto("/schedule/templates/new");
    await page.getByLabel("Schedule name").fill("Weekdays");
    await page.getByLabel("Continue").click();

    await expect(page).toHaveURL(/\/schedule\/templates\/edit\?id=[0-9a-f-]+$/);
    await expect(page.getByRole("heading", { name: "Weekdays" })).toBeVisible();
  });

  test("listing shows the created template and its card links back to edit", async ({ page }) => {
    await createTemplate(page, "Weekends");

    await page.goto("/schedule/templates");
    await expect(page.getByText("Weekends", { exact: true })).toBeVisible();
    await expect(page.getByText("0 blocks · 0 h filled")).toBeVisible();

    await page.getByText("Weekends", { exact: true }).click();
    await expect(page).toHaveURL(/\/schedule\/templates\/edit\?id=/);
    await expect(page.getByRole("heading", { name: "Weekends" })).toBeVisible();
  });

  test("add a block with a category; it appears on the creator", async ({ page }) => {
    await createCategory(page, "FocusCat");
    await createTemplate(page, "Workday");

    await page.getByLabel("Add block").click();
    await expect(page.getByRole("heading", { name: "New block" })).toBeVisible();

    await page.getByLabel("Title").fill("Deep work");
    await page.getByLabel("Start", { exact: true }).fill("09:00");
    await page.getByLabel("End", { exact: true }).fill("11:00");
    await page.getByLabel("Save block").click();

    await expect(page.getByRole("heading", { name: "Workday" })).toBeVisible();
    await expect(page.getByText("Deep work")).toBeVisible();
    await expect(page.getByText("2 h")).toBeVisible();
  });

  test("edit a block: title change persists on the creator", async ({ page }) => {
    await createCategory(page, "FocusCat");
    await createTemplate(page, "Workday");

    await page.getByLabel("Add block").click();
    await page.getByLabel("Title").fill("Deep work");
    await page.getByLabel("Save block").click();
    await expect(page.getByText("Deep work")).toBeVisible();

    await page.getByText("Deep work").click();
    await expect(page.getByRole("heading", { name: "Edit block" })).toBeVisible();
    await page.getByLabel("Title").fill("Shallow work");
    await page.getByLabel("Save block").click();

    await expect(page.getByText("Shallow work")).toBeVisible();
    await expect(page.getByText("Deep work")).toBeHidden();
  });

  test("dirty block back warns; Discard does not save the block", async ({ page }) => {
    await createCategory(page, "FocusCat");
    await createTemplate(page, "Workday");

    await page.getByLabel("Add block").click();
    await page.getByLabel("Title").fill("Unsaved block");
    await page.getByLabel("Back").click();

    await expect(page.getByText("Discard changes?")).toBeVisible();
    await expect(page.getByText(/block hasn't been saved yet/)).toBeVisible();

    await page.getByRole("button", { name: "Keep editing" }).click();
    await expect(page.getByLabel("Title")).toHaveValue("Unsaved block");

    await page.getByLabel("Back").click();
    await page.getByRole("button", { name: "Discard" }).click();
    await expect(page.getByText("Unsaved block")).toBeHidden();
  });

  test("empty-categories flow: create link, draft restored on return", async ({ page }) => {
    await createTemplate(page, "NoCats");

    await page.getByLabel("Add block").click();
    await expect(page.getByText(/No categories yet — create one first/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Manage categories" })).toBeHidden();

    // Type a draft title first; it must survive the category detour.
    await page.getByLabel("Title").fill("KeptDraft");

    await page.getByRole("button", { name: "Create a category" }).click();
    await expect(page).toHaveURL(/\/schedule\/templates\/categories\/new\?returnTo=block$/);
    await page.getByLabel("Category name").fill("BrandNewCat");
    await page.getByLabel("Save category").click();

    // Back on the edit page, block step reopened with the draft intact.
    await expect(page.getByRole("heading", { name: "New block" })).toBeVisible();
    await expect(page.getByLabel("Title")).toHaveValue("KeptDraft");

    await page.getByLabel("Save block").click();
    await expect(page.getByText("KeptDraft")).toBeVisible();
  });
  test("edit detour via Manage categories returns to Edit block, no duplicate", async ({
    page,
  }) => {
    await createCategory(page, "FocusCat");
    await createTemplate(page, "Workday");
    await page.getByLabel("Add block").click();
    await page.getByLabel("Title").fill("Deep work");
    await page.getByLabel("Save block").click();
    await expect(page.getByText("Deep work")).toBeVisible();

    await page.getByText("Deep work").click();
    await expect(page.getByRole("heading", { name: "Edit block" })).toBeVisible();
    await page.getByRole("button", { name: "Manage categories" }).click();
    await expect(page).toHaveURL(/\/schedule\/templates\/categories\?returnTo=block$/);
    await page.goBack();

    await expect(page.getByRole("heading", { name: "Edit block" })).toBeVisible();
    await page.getByLabel("Save block").click();
    await expect(page.getByText("Deep work")).toHaveCount(1);
  });

  test("restored draft is cleared after save; next form is empty", async ({ page }) => {
    await createTemplate(page, "NoCats2");
    await page.getByLabel("Add block").click();
    await page.getByLabel("Title").fill("OnceDraft");
    await page.getByRole("button", { name: "Create a category" }).click();
    await page.getByLabel("Category name").fill("DraftCat2");
    await page.getByLabel("Save category").click();
    await expect(page.getByLabel("Title")).toHaveValue("OnceDraft");
    await page.getByLabel("Save block").click();
    await expect(page.getByText("OnceDraft")).toBeVisible();

    await page.getByLabel("Add block").click();
    await expect(page.getByRole("heading", { name: "New block" })).toBeVisible();
    await expect(page.getByLabel("Title")).toHaveValue("");
  });
  test("editing a category mid-detour still returns to the block draft", async ({ page }) => {
    await createCategory(page, "FocusCat");
    await createTemplate(page, "Workday");
    await page.getByLabel("Add block").click();
    await page.getByLabel("Title").fill("DraftTitle");
    await page.getByRole("button", { name: "Manage categories" }).click();
    await expect(page).toHaveURL(/\/schedule\/templates\/categories\?returnTo=block$/);

    await page.getByRole("button", { name: /FocusCat/ }).click();
    await expect(page).toHaveURL(/categories\/edit\?id=.*returnTo=block/);
    await page.getByLabel("Category name").fill("RenamedCat");
    await page.getByLabel("Save category").click();

    // Back through the listing to the block editor with the draft intact.
    await expect(page).toHaveURL(/\/schedule\/templates\/categories\?returnTo=block$/);
    await page.getByLabel("Back").click();
    await expect(page.getByRole("heading", { name: "New block" })).toBeVisible();
    await expect(page.getByLabel("Title")).toHaveValue("DraftTitle");
  });

  test("populated block editor shows Manage categories link to the listing", async ({ page }) => {
    await createCategory(page, "FocusCat");
    await createTemplate(page, "Workday");

    await page.getByLabel("Add block").click();
    await page.getByRole("button", { name: "Manage categories" }).click();
    await expect(page).toHaveURL(/\/schedule\/templates\/categories\?returnTo=block$/);
  });
});
