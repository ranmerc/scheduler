import { test, expect, type Page } from "@playwright/test";
import {
  addDays,
  applyDayLabel,
  completeLocalSetup,
  createCategory,
  createTemplate,
} from "./helpers/setup";

// Full visual flow coverage. Every screen is screenshotted into
// test-results/flows/ and asserted to have no document-level scroll or
// element spilling outside the 412x915 viewport (excluding clipped
// scroll containers). Run against the static export: npm run build first.

const SHOTS = "test-results/flows";

test.describe.configure({ timeout: 120_000 });

/** Collect elements whose box leaves the viewport without a clipping parent. */
async function overflowIssues(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const issues: string[] = [];
    const doc = document.scrollingElement!;
    if (doc.scrollWidth > vw + 1) {
      issues.push(`document scrollWidth ${doc.scrollWidth} > ${vw}`);
    }
    if (doc.scrollHeight > vh + 1) {
      issues.push(`document scrollHeight ${doc.scrollHeight} > ${vh}`);
    }
    for (const el of Array.from(document.body.querySelectorAll<HTMLElement>("*"))) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      if (r.right <= vw + 1 && r.left >= -1) continue;
      let p: HTMLElement | null = el.parentElement;
      let clipped = false;
      while (p && p !== document.body) {
        const ps = getComputedStyle(p);
        if (/(auto|scroll|hidden)/.test(ps.overflowX) || /(auto|scroll|hidden)/.test(ps.overflow)) {
          clipped = true;
          break;
        }
        p = p.parentElement;
      }
      const cls = typeof el.className === "string" ? el.className.split(" ")[0] : "";
      if (!clipped) {
        issues.push(
          `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ""} x=${Math.round(r.left)}..${Math.round(r.right)}`,
        );
      }
    }
    return issues.slice(0, 10);
  });
}

/** Screenshot the current viewport and fail on layout overflow. */
async function snap(page: Page, name: string): Promise<void> {
  await page.waitForTimeout(300);
  const issues = await overflowIssues(page);
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
  expect(issues, `layout issues on ${name}`).toEqual([]);
}

function longDate(d: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

async function setupCategoryAndTemplate(page: Page, category: string, template: string) {
  await completeLocalSetup(page);
  await createCategory(page, category);
  await createTemplate(page, template);
}

async function addBlock(page: Page, title: string): Promise<void> {
  await page.getByLabel("Add block").click();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Save block").click();
  await expect(page.getByText(title)).toBeVisible();
}

async function applyToday(page: Page, templateName: string): Promise<void> {
  const today = new Date();
  await page.goto("/schedule/apply");
  await page.getByLabel(applyDayLabel(today)).click();
  await page.getByRole("button", { name: "Apply template" }).click();
  await page.getByRole("button", { name: new RegExp(templateName) }).click();
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  // The repeat step still shows the template name while saving; wait for
  // the composer to close so the series write has landed before navigating.
  await expect(page.getByRole("combobox", { name: "Repeat", exact: true })).toBeHidden();
  await expect(page.getByText(templateName, { exact: true }).first()).toBeVisible();
}

test.describe("database setup screens", () => {
  test("choice, local, Turso form, failed save, disconnect", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/database$/);
    await snap(page, "01-database-choice");

    await page.getByRole("button", { name: /On this device only/ }).click();
    await expect(page.getByRole("heading", { name: "On this device" })).toBeVisible();
    await snap(page, "02-database-local-first");

    await page.getByRole("button", { name: "Set up Turso" }).click();
    await expect(page.getByLabel("Database URL")).toBeVisible();
    await snap(page, "03-database-turso-form");

    await page.getByLabel("Database URL").fill("libsql://nonexistent.invalid:8080");
    await page.getByLabel("Auth token").fill("bad-token");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText(/Saved locally — sync will retry/)).toBeVisible();
    await snap(page, "04-database-turso-failed");

    await page.getByRole("button", { name: "Disconnect" }).click();
    await expect(page.getByLabel("Database URL")).toHaveValue("");
    await expect(page.getByLabel("Auth token")).toHaveValue("");
    await snap(page, "05-database-turso-disconnected");
  });

  test("completed setup opens the local detail view", async ({ page }) => {
    await completeLocalSetup(page);
    await page.goto("/database");
    await expect(page.getByRole("heading", { name: "On this device" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeHidden();
    await snap(page, "06-database-local-completed");

    await page.getByLabel("Back").click();
    await expect(page).toHaveURL(/\/schedule\/templates$/);
  });
});

test.describe("home", () => {
  test("empty state and day navigation", async ({ page }) => {
    await completeLocalSetup(page);
    await page.goto("/");
    await expect(page.getByText("No schedule for this day.")).toBeVisible();
    const today = new Date();
    await expect(page.getByText(longDate(today))).toBeVisible();
    await snap(page, "10-home-empty");

    await page.getByRole("button", { name: "Next" }).click();
    const tomorrow = addDays(today, 1);
    await expect(page.getByText(longDate(tomorrow))).toBeVisible();
    await expect(page.getByText("No schedule for this day.")).toBeVisible();
    await snap(page, "11-home-empty-next-day");

    await page.getByRole("button", { name: "Previous" }).click();
    await expect(page.getByText(longDate(today))).toBeVisible();
  });

  test("applied template renders its blocks; other days stay empty", async ({ page }) => {
    await setupCategoryAndTemplate(page, "HomeCat", "HomeTpl");
    await addBlock(page, "HomeBlock");
    await applyToday(page, "HomeTpl");

    await page.goto("/");
    await expect(page.getByText("HomeBlock")).toBeVisible();
    await snap(page, "12-home-with-schedule");

    // DayView auto-scrolls to the current time; scroll up to verify the
    // applied block's actual rendering.
    await page
      .locator(".mantine-ScrollArea-viewport")
      .first()
      .evaluate((el) => {
        el.scrollTop = 0;
      });
    await snap(page, "12b-home-schedule-block");

    await page.getByRole("button", { name: "Previous" }).click();
    await expect(page.getByText("No schedule for this day.")).toBeVisible();
    await snap(page, "13-home-previous-day-empty");
  });

  test("bottom bar calendar action opens the apply calendar", async ({ page }) => {
    await completeLocalSetup(page);
    await page.goto("/");
    await expect(page.getByLabel("Open calendar")).toBeVisible();
    await expect(page.getByText("No schedule for this day.")).toBeVisible();
    await snap(page, "15-home-bottom-bar");

    await page.getByLabel("Open calendar").click();
    await expect(page).toHaveURL(/\/schedule\/apply$/);
    await expect(page.getByRole("heading", { name: "Schedule" })).toBeVisible();
  });

  test("empty state offers Apply template", async ({ page }) => {
    await completeLocalSetup(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Apply template" }).click();
    await expect(page).toHaveURL(/\/schedule\/apply$/);
    await expect(page.getByRole("heading", { name: "Schedule" })).toBeVisible();
    await snap(page, "14-apply-month-empty");
  });
});

test.describe("templates", () => {
  test("empty listing, back to home", async ({ page }) => {
    await completeLocalSetup(page);
    await page.goto("/schedule/templates");
    await expect(page.getByText("No templates yet. Tap + to create one.")).toBeVisible();
    await snap(page, "20-templates-empty");

    await page.getByLabel("Back").click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("create: landing, validation, continue, empty creator", async ({ page }) => {
    await completeLocalSetup(page);
    await page.goto("/schedule/templates/new");
    await expect(page.getByRole("heading", { name: "Scheduler" })).toBeVisible();
    await expect(page.getByLabel("Continue")).toBeDisabled();
    await snap(page, "21-template-landing-empty");

    await page.getByLabel("Schedule name").fill("   ");
    await expect(page.getByLabel("Continue")).toBeDisabled();
    await snap(page, "22-template-landing-invalid");

    await page.getByLabel("Schedule name").fill("Weekdays");
    await page.getByLabel("Continue").click();
    await expect(page).toHaveURL(/\/schedule\/templates\/edit\?id=/);
    await expect(page.getByRole("heading", { name: "Weekdays" })).toBeVisible();
    await expect(page.getByText("0 blocks · 0 h filled")).toBeHidden();
    await snap(page, "23-template-creator-empty");
  });

  test("rename from the creator header", async ({ page }) => {
    await setupCategoryAndTemplate(page, "RenameCat", "BeforeName");
    await page.getByLabel("Edit title").click();
    await expect(page.getByLabel("Schedule name")).toHaveValue("BeforeName");
    await snap(page, "24-template-rename-step");

    await page.getByLabel("Schedule name").fill("AfterName");
    await page.getByLabel("Continue").click();
    await expect(page.getByRole("heading", { name: "AfterName" })).toBeVisible();
    await snap(page, "25-template-creator-renamed");
  });

  test("unknown template id shows not found with a way back", async ({ page }) => {
    await completeLocalSetup(page);
    await page.goto("/schedule/templates/edit?id=does-not-exist");
    await expect(page.getByText("Template not found.")).toBeVisible();
    await snap(page, "27-template-not-found");
    await page.getByLabel("Back").click();
    await expect(page).toHaveURL(/\/schedule\/templates$/);
  });

  test("populated listing shows meta and opens the editor", async ({ page }) => {
    await setupCategoryAndTemplate(page, "ListCat", "ListedTpl");
    await addBlock(page, "ListedBlock");
    await page.goto("/schedule/templates");
    await expect(page.getByText("ListedTpl", { exact: true })).toBeVisible();
    await expect(page.getByText(/1 block · 6 h filled/)).toBeVisible();
    await snap(page, "26-templates-populated");

    await page.getByText("ListedTpl", { exact: true }).click();
    await expect(page.getByRole("heading", { name: "ListedTpl" })).toBeVisible();
  });
});

test.describe("block editor", () => {
  test("no categories: notice, disabled save, create category detour restores draft", async ({
    page,
  }) => {
    await completeLocalSetup(page);
    await createTemplate(page, "NoCatTpl");
    await page.getByLabel("Add block").click();
    await expect(page.getByText(/No categories yet/)).toBeVisible();
    await page.getByLabel("Title").fill("DetourDraft");
    await expect(page.getByLabel("Save block")).toBeDisabled();
    await snap(page, "30-block-no-categories");

    await page.getByRole("button", { name: "Create a category" }).click();
    await expect(page).toHaveURL(/\/schedule\/templates\/categories\/new\?returnTo=block$/);
    await page.getByLabel("Category name").fill("DetourCat");
    await snap(page, "31-category-create-from-block");
    await page.getByLabel("Save category").click();

    await expect(page.getByRole("heading", { name: "New block" })).toBeVisible();
    await expect(page.getByLabel("Title")).toHaveValue("DetourDraft");
    await expect(page.getByLabel("Save block")).toBeEnabled();
    await snap(page, "32-block-draft-restored");
  });

  test("add a block with time and category; dropdown; edit; dirty back", async ({ page }) => {
    await setupCategoryAndTemplate(page, "BlockCat", "BlockTpl");
    await page.getByLabel("Add block").click();
    await expect(page.getByRole("heading", { name: "New block" })).toBeVisible();
    await page.getByLabel("Title").fill("Deep work");
    await page.getByLabel("Start", { exact: true }).fill("09:00");
    await page.getByLabel("End", { exact: true }).fill("11:00");

    await page.getByRole("combobox").click();
    await expect(page.getByRole("option", { name: /BlockCat/ })).toBeVisible();
    await snap(page, "33-block-category-dropdown");
    await page.getByRole("option", { name: /BlockCat/ }).click();

    await page.getByLabel("Save block").click();
    await expect(page.getByRole("heading", { name: "BlockTpl" })).toBeVisible();
    await expect(page.getByText("Deep work")).toBeVisible();
    await expect(page.getByText("2 h")).toBeVisible();
    await snap(page, "34-template-creator-with-block");

    await page.getByText("Deep work").click();
    await expect(page.getByRole("heading", { name: "Edit block" })).toBeVisible();
    await expect(page.getByLabel("Title")).toHaveValue("Deep work");
    await snap(page, "35-block-edit-prefilled");

    await page.getByLabel("Title").fill("Shallow work");
    await page.getByLabel("Back").click();
    await expect(page.getByText("Discard changes?")).toBeVisible();
    await snap(page, "36-block-discard-warning");
    await page.getByRole("button", { name: "Keep editing" }).click();
    await expect(page.getByLabel("Title")).toHaveValue("Shallow work");

    await page.getByLabel("Save block").click();
    await expect(page.getByText("Shallow work")).toBeVisible();
    await snap(page, "37-template-creator-edited-block");
  });

  test("validation: end before start and malformed time", async ({ page }) => {
    await setupCategoryAndTemplate(page, "ValidCat", "ValidTpl");
    await page.getByLabel("Add block").click();
    await page.getByLabel("Title").fill("Oops");
    await page.getByLabel("Start", { exact: true }).fill("10:00");
    await page.getByLabel("End", { exact: true }).fill("09:00");
    await page.getByLabel("End", { exact: true }).blur();
    await expect(page.getByText("End must be after start")).toBeVisible();
    await expect(page.getByLabel("Save block")).toBeDisabled();
    await snap(page, "38-block-validation-end-before-start");

    await page.getByLabel("Start", { exact: true }).fill("9:00");
    await page.getByLabel("Start", { exact: true }).blur();
    await expect(page.getByText(/Use HH:MM/)).toBeVisible();
    await snap(page, "39-block-validation-time-format");
  });

  test("empty slot prefill and clean back", async ({ page }) => {
    await setupCategoryAndTemplate(page, "PrefillCat", "PrefillTpl");
    await expect(page.getByText("24 h")).toBeVisible();
    await snap(page, "40-template-creator-empty-block");

    await page.getByText("24 h").click();
    await expect(page.getByRole("heading", { name: "New block" })).toBeVisible();
    await expect(page.getByLabel("Start", { exact: true })).toHaveValue("00:00");
    await expect(page.getByLabel("End", { exact: true })).toHaveValue("24:00");
    await snap(page, "41-block-prefilled-from-gap");

    await page.getByLabel("Back").click();
    await expect(page.getByRole("heading", { name: "PrefillTpl" })).toBeVisible();
    await expect(page.getByText("Discard changes?")).toBeHidden();
  });

  test("manage categories detour keeps the block draft", async ({ page }) => {
    await setupCategoryAndTemplate(page, "ManageCat", "ManageTpl");
    await page.getByLabel("Add block").click();
    await page.getByLabel("Title").fill("DraftTitle");
    await page.getByRole("button", { name: "Manage categories" }).click();
    await expect(page).toHaveURL(/categories\?returnTo=block$/);
    await snap(page, "42-categories-detour-listing");

    await page.getByLabel("Back").click();
    await expect(page.getByRole("heading", { name: "New block" })).toBeVisible();
    await expect(page.getByLabel("Title")).toHaveValue("DraftTitle");
  });
});

test.describe("categories", () => {
  test("empty listing, create with preset and custom color, edit", async ({ page }) => {
    await completeLocalSetup(page);
    await page.goto("/schedule/templates/categories");
    await expect(page.getByText("No categories yet. Tap + to create one.")).toBeVisible();
    await snap(page, "50-categories-empty");

    await page.getByLabel("New category").click();
    await expect(page.getByRole("heading", { name: "New category" })).toBeVisible();
    await expect(page.getByLabel("Save category")).toBeDisabled();
    await snap(page, "51-category-create");

    await page.getByLabel("Category name").fill("Focus");
    await page.getByLabel("teal", { exact: true }).click();
    await snap(page, "52-category-preset-selected");

    await page.getByLabel("Hex color").fill("#22aa55");
    await snap(page, "53-category-custom-hex");
    await page.getByLabel("Save category").click();
    await expect(page.getByRole("button", { name: "Focus", exact: true })).toBeVisible();
    await snap(page, "54-categories-listing");

    await page.getByRole("button", { name: "Focus", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Focus" })).toBeVisible();
    await snap(page, "55-category-edit");

    await page.getByLabel("Category name").fill("RenamedFocus");
    await page.getByLabel("Save category").click();
    await expect(page.getByRole("button", { name: "RenamedFocus", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Focus", exact: true })).toBeHidden();
    await snap(page, "56-categories-renamed");
  });

  test("dirty back warns; keep editing; discard", async ({ page }) => {
    await completeLocalSetup(page);
    await page.goto("/schedule/templates/categories/new");
    await page.getByLabel("Category name").fill("DraftCat");
    await page.getByLabel("Back").click();
    await expect(page.getByText("Discard changes?")).toBeVisible();
    await snap(page, "57-category-discard-warning");

    await page.getByRole("button", { name: "Keep editing" }).click();
    await expect(page.getByLabel("Category name")).toHaveValue("DraftCat");

    await page.getByLabel("Back").click();
    await page.getByRole("button", { name: "Discard" }).click();
    await expect(page.getByText("No categories yet. Tap + to create one.")).toBeVisible();

    await page.goto("/schedule/templates/categories/new");
    await page.getByLabel("Back").click();
    await expect(page).toHaveURL(/\/schedule\/templates\/categories$/);
  });

  test("unknown id shows not found", async ({ page }) => {
    await completeLocalSetup(page);
    await page.goto("/schedule/templates/categories/edit?id=does-not-exist");
    await expect(page.getByText("Category not found.")).toBeVisible();
    await snap(page, "58-category-not-found");
  });
});

test.describe("long content", () => {
  test("long names truncate instead of spilling", async ({ page }) => {
    const longTemplate = "Very Long Template Name That Hits Sixty Characters Exactly";
    const longBlock = "An Extremely Long Block Title That Must Truncate Cleanly";
    const longCategory = "Category With A Very Long Name For Truncation Checks";

    await completeLocalSetup(page);
    await createCategory(page, longCategory);
    await createTemplate(page, longTemplate);
    await addBlock(page, longBlock);

    await page.goto("/schedule/templates");
    await expect(page.getByText(longTemplate, { exact: true })).toBeVisible();
    await snap(page, "91-templates-long-name");

    await page.goto("/schedule/templates/categories");
    await expect(page.getByRole("button", { name: longCategory, exact: true })).toBeVisible();
    await snap(page, "92-categories-long-name");

    await page.goto("/schedule/templates");
    await page.getByText(longTemplate, { exact: true }).click();
    await expect(page.getByRole("heading", { name: longTemplate })).toBeVisible();
    await snap(page, "93-creator-long-block-title");

    await page.goto("/schedule/apply");
    const today = new Date();
    await page.getByLabel(applyDayLabel(today)).click();
    await page.getByRole("button", { name: "Apply template" }).click();
    await page.getByRole("button").filter({ hasText: longTemplate }).click();
    await snap(page, "94-repeat-long-template-card");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(page.getByRole("combobox", { name: "Repeat", exact: true })).toBeHidden();
    await snap(page, "95-month-long-label");

    await page.getByLabel(applyDayLabel(today)).click();
    await expect(page.getByText(new RegExp(`${longTemplate} · does not repeat`))).toBeVisible();
    await snap(page, "96-sheet-long-name");
  });
});

test.describe("apply flow", () => {
  test("empty picker offers Create Template", async ({ page }) => {
    await completeLocalSetup(page);
    await page.goto("/schedule/apply");
    await snap(page, "60-apply-month");

    const today = new Date();
    await page.getByLabel(applyDayLabel(today)).click();
    await expect(page.getByText("No schedule")).toBeVisible();
    await snap(page, "61-apply-day-sheet-empty");

    await page.getByRole("button", { name: "Apply template" }).click();
    await expect(page.getByText("Create a new template to apply.")).toBeVisible();
    await snap(page, "62-apply-picker-empty");

    await page.getByRole("button", { name: "Create Template" }).click();
    await expect(page).toHaveURL(/\/schedule\/templates\/new$/);
  });

  test("repeat variants, weekday pills, limits", async ({ page }) => {
    await setupCategoryAndTemplate(page, "RepeatCat", "RepeatTpl");
    await addBlock(page, "RepeatBlock");
    await page.goto("/schedule/apply");

    const today = new Date();
    await page.getByLabel(applyDayLabel(today)).click();
    await page.getByRole("button", { name: "Apply template" }).click();
    await expect(page.getByRole("button", { name: /RepeatTpl/ })).toBeVisible();
    await snap(page, "63-apply-picker-populated");

    await page.getByRole("button", { name: /RepeatTpl/ }).click();
    await snap(page, "64-apply-repeat-none");

    await page.getByRole("combobox", { name: "Repeat", exact: true }).click();
    await page.getByRole("option", { name: "Weekly" }).click();
    await snap(page, "65-apply-repeat-weekly");

    await page.getByRole("button", { name: "Tuesday" }).click();
    await page.getByRole("button", { name: "Friday" }).click();
    await snap(page, "66-apply-weekly-multi-day");

    await page.getByRole("combobox", { name: "Repeat", exact: true }).click();
    await page.getByRole("option", { name: "Monthly" }).click();
    await snap(page, "67-apply-repeat-monthly");

    await page.getByRole("combobox", { name: "Repeat", exact: true }).click();
    await page.getByRole("option", { name: "Yearly" }).click();
    await snap(page, "68-apply-repeat-yearly");

    await page.getByRole("combobox", { name: "Repeat", exact: true }).click();
    await page.getByRole("option", { name: "Daily" }).click();
    await snap(page, "69-apply-repeat-daily");

    await page.getByRole("combobox", { name: "Limit", exact: true }).click();
    await expect(page.getByRole("option", { name: /Ends after/ })).toBeVisible();
    await snap(page, "70-apply-limit-dropdown");
    await page.getByRole("option", { name: /Ends after/ }).click();
    await expect(page.getByLabel("Times")).toHaveValue("5");
    await snap(page, "71-apply-limit-count");

    await page.getByLabel("Times").fill("3");
    await page.getByLabel("Times").blur();
    await expect(page.getByRole("combobox", { name: "Limit" })).toHaveValue(/Ends after 3 times/);
    await snap(page, "72-apply-limit-count-three");

    await page.getByRole("combobox", { name: "Limit", exact: true }).click();
    await page.getByRole("option", { name: /^Until / }).click();
    await snap(page, "73-apply-limit-until");
  });

  test("apply without repeat: month label, sheet summary, home blocks", async ({ page }) => {
    await setupCategoryAndTemplate(page, "OneCat", "OneDayTpl");
    await addBlock(page, "OneDayBlock");
    await applyToday(page, "OneDayTpl");
    await snap(page, "80-apply-month-applied");

    const today = new Date();
    await page.getByLabel(applyDayLabel(today)).click();
    await expect(page.getByText(/OneDayTpl · does not repeat/)).toBeVisible();
    await snap(page, "81-apply-sheet-applied");

    await page.getByRole("button", { name: "Edit template" }).click();
    await expect(page).toHaveURL(/\/schedule\/templates\/edit\?id=/);
    await expect(page.getByRole("heading", { name: "OneDayTpl" })).toBeVisible();
    await snap(page, "82-sheet-edit-template");
  });

  test("weekly repeat: +7 label, series removal, confirm cancel", async ({ page }) => {
    await setupCategoryAndTemplate(page, "WeekCat", "WeeklyTpl");
    await addBlock(page, "WeeklyBlock");
    const today = new Date();
    await page.goto("/schedule/apply");
    await page.getByLabel(applyDayLabel(today)).click();
    await page.getByRole("button", { name: "Apply template" }).click();
    await page.getByRole("button", { name: /WeeklyTpl/ }).click();
    await page.getByRole("combobox", { name: "Repeat", exact: true }).click();
    await page.getByRole("option", { name: "Weekly" }).click();
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(page.getByRole("combobox", { name: "Repeat", exact: true })).toBeHidden();

    const inSeven = addDays(today, 7);
    await page.getByLabel(applyDayLabel(inSeven)).click();
    await expect(page.getByText(/WeeklyTpl · repeats weekly/)).toBeVisible();
    await snap(page, "83-apply-weekly-next-week-sheet");

    await page.getByRole("button", { name: "Remove series" }).click();
    await expect(page.getByText("Remove series?")).toBeVisible();
    await snap(page, "84-apply-remove-confirm");
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByText("Remove series?")).toBeHidden();

    await page.getByRole("button", { name: "Remove series" }).click();
    await page.getByRole("button", { name: "Remove", exact: true }).click();
    await page.getByLabel(applyDayLabel(inSeven)).click();
    await expect(page.getByText("No schedule")).toBeVisible();
    await snap(page, "85-apply-day-removed");

    // The day sheet is modal over the grid; close it before tapping a day.
    await page.getByLabel("Close day").click();
    await page.getByLabel(applyDayLabel(today)).click();
    await expect(page.getByText("No schedule")).toBeVisible();
    await expect(page.getByText(/WeeklyTpl · repeats weekly/)).toBeHidden();
    await snap(page, "86-apply-weekly-series-removed");
  });

  test("change template replaces the day", async ({ page }) => {
    await setupCategoryAndTemplate(page, "ChangeCat", "AlphaDays");
    await addBlock(page, "AlphaBlock");
    await createTemplate(page, "BetaDays");
    await applyToday(page, "AlphaDays");

    const today = new Date();
    await page.getByLabel(applyDayLabel(today)).click();
    await page.getByRole("button", { name: "Change template" }).click();
    await page.getByRole("button", { name: /BetaDays/ }).click();
    await snap(page, "87-apply-change-repeat-step");
    await page.getByRole("button", { name: "Apply", exact: true }).click();

    await page.getByLabel(applyDayLabel(today)).click();
    await expect(page.getByText(/BetaDays · does not repeat/)).toBeVisible();
    await expect(page.getByText(/AlphaDays · does not repeat/)).toBeHidden();
    await snap(page, "88-apply-changed-template");
  });

  test("month navigation", async ({ page }) => {
    await completeLocalSetup(page);
    await page.goto("/schedule/apply");
    const today = new Date();
    const monthName = (offset: number) => {
      const d = new Date(today.getFullYear(), today.getMonth() + offset, 1);
      return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(d);
    };
    await expect(page.getByText(monthName(0), { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Previous month" }).click();
    await expect(page.getByText(monthName(-1), { exact: true })).toBeVisible();
    await snap(page, "89-apply-previous-month");
    await page.getByRole("button", { name: "Next month" }).click();
    await page.getByRole("button", { name: "Next month" }).click();
    await expect(page.getByText(monthName(1), { exact: true })).toBeVisible();
    await snap(page, "90-apply-next-month");
  });
});
