import { test, expect, type Page } from "@playwright/test";
import {
  addDays,
  applyDayLabel,
  completeLocalSetup,
  createCategory,
  createTemplate,
} from "./helpers/setup";

test.describe.configure({ timeout: 90_000 });
async function setupTemplate(page: Page, category: string, template: string): Promise<void> {
  await completeLocalSetup(page);
  await createCategory(page, category);
  await createTemplate(page, template);
  await page.getByLabel("Add block").click();
  await page.getByLabel("Title").fill("ApplyBlockTitle");
  await page.getByLabel("Save block").click();
  await expect(page.getByText("ApplyBlockTitle")).toBeVisible();
}

test.describe("apply template calendar", () => {
  test("today starts with No schedule; past days are inert", async ({ page }) => {
    await setupTemplate(page, "ApplyCat", "ApplyTpl");
    await page.goto("/schedule/apply");

    const today = new Date();
    const yesterday = addDays(today, -1);

    // Past day: disabled, no sheet opens on click attempt.
    const past = page.getByLabel(applyDayLabel(yesterday));
    await expect(past).toBeDisabled();
    await page.getByLabel(applyDayLabel(today)).click();
    await expect(page.getByText("No schedule")).toBeVisible();
  });

  test("apply with no repeat: sheet shows template, home renders its blocks", async ({ page }) => {
    await setupTemplate(page, "ApplyCat2", "OneDayTpl");
    await page.goto("/schedule/apply");

    const today = new Date();
    await page.getByLabel(applyDayLabel(today)).click();
    await expect(page.getByText("No schedule")).toBeVisible();
    await page.getByRole("button", { name: "Apply template" }).click();

    await page.getByRole("button", { name: /OneDayTpl/ }).click();
    await expect(page.getByRole("combobox", { name: "Repeat", exact: true })).toBeVisible();
    await page.getByRole("combobox", { name: "Repeat", exact: true }).click();
    await page.getByRole("option", { name: "Do not repeat" }).click();
    await page.getByRole("button", { name: "Apply", exact: true }).click();

    // Back on the month: today carries the template, sheet shows it.
    await expect(page.getByText("OneDayTpl", { exact: true })).toBeVisible();
    await page.getByLabel(applyDayLabel(today)).click();
    await expect(page.getByText(/OneDayTpl · does not repeat/)).toBeVisible();

    // Home renders the applied template's block for today.
    await page.goto("/");
    await expect(page.getByText("ApplyBlockTitle")).toBeVisible();
  });

  test("monthly weekday repeat lands on next month's matching weekday", async ({ page }) => {
    await setupTemplate(page, "ApplyCat5", "MonthlyTpl");
    await page.goto("/schedule/apply");

    const today = new Date();
    const weekdayName = applyDayLabel(today).split(",")[0]!;
    await page.getByLabel(applyDayLabel(today)).click();
    await page.getByRole("button", { name: "Apply template" }).click();
    await page.getByRole("button", { name: /MonthlyTpl/ }).click();
    await page.getByRole("combobox", { name: "Repeat", exact: true }).click();
    await page.getByRole("option", { name: "Monthly" }).click();
    await page.getByRole("combobox", { name: "When", exact: true }).click();
    await page.getByRole("option", { name: `1st ${weekdayName}` }).click();
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(page.getByRole("combobox", { name: "Repeat", exact: true })).toBeHidden();

    await page.getByRole("button", { name: "Next month" }).click();
    const nextMonthFirst = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    const offset = (today.getDay() - nextMonthFirst.getDay() + 7) % 7;
    const target = new Date(today.getFullYear(), today.getMonth() + 1, 1 + offset);
    await page.getByLabel(applyDayLabel(target)).click();
    await expect(page.getByText(/MonthlyTpl · repeats monthly/)).toBeVisible();

    await page.getByLabel("Close day").click();
    await page.getByLabel(applyDayLabel(addDays(target, 1))).click();
    await expect(page.getByText("No schedule")).toBeVisible();
  });

  test("weekly repeat tints matching weekdays; removal clears the whole series", async ({
    page,
  }) => {
    await setupTemplate(page, "ApplyCat3", "WeeklyTpl");
    await page.goto("/schedule/apply");

    const today = new Date();
    const inSeven = addDays(today, 7);

    await page.getByLabel(applyDayLabel(today)).click();
    await page.getByRole("button", { name: "Apply template" }).click();
    await page.getByRole("button", { name: /WeeklyTpl/ }).click();
    await page.getByRole("combobox", { name: "Repeat", exact: true }).click();
    await page.getByRole("option", { name: "Weekly" }).click();
    await page.getByRole("button", { name: "Apply", exact: true }).click();

    // +7 days is the same weekday: same template.
    await page.getByLabel(applyDayLabel(inSeven)).click();
    await expect(page.getByText(/WeeklyTpl · repeats weekly/)).toBeVisible();

    // Removal is series-wise: every occurrence disappears.
    await page.getByRole("button", { name: "Remove series" }).click();
    await expect(page.getByText("Remove series?")).toBeVisible();
    await expect(page.getByText(/every day in the series/)).toBeVisible();
    await page.getByRole("button", { name: "Remove", exact: true }).click();

    await page.getByLabel(applyDayLabel(inSeven)).click();
    await expect(page.getByText("No schedule")).toBeVisible();
    await page.getByLabel("Close day").click();
    await expect(page.getByText("No schedule")).toBeHidden();

    // Today is cleared too — the series is gone.
    await page.getByLabel(applyDayLabel(today)).click();
    await expect(page.getByText("No schedule")).toBeVisible();
    await expect(page.getByText(/WeeklyTpl · repeats weekly/)).toBeHidden();
  });

  test("change template replaces the applied template for the day", async ({ page }) => {
    await setupTemplate(page, "ApplyCat4", "AlphaDays");
    await createTemplate(page, "BetaDays");
    await page.goto("/schedule/apply");

    const today = new Date();
    await page.getByLabel(applyDayLabel(today)).click();
    await page.getByRole("button", { name: "Apply template" }).click();
    await page.getByRole("button", { name: /AlphaDays/ }).click();
    await page.getByRole("combobox", { name: "Repeat", exact: true }).click();
    await page.getByRole("option", { name: "Do not repeat" }).click();
    await page.getByRole("button", { name: "Apply", exact: true }).click();

    await page.getByLabel(applyDayLabel(today)).click();
    await expect(page.getByText(/AlphaDays · does not repeat/)).toBeVisible();
    await page.getByRole("button", { name: "Change template" }).click();
    await page.getByRole("button", { name: /BetaDays/ }).click();
    await page.getByRole("combobox", { name: "Repeat", exact: true }).click();
    await page.getByRole("option", { name: "Do not repeat" }).click();
    await page.getByRole("button", { name: "Apply", exact: true }).click();

    await page.getByLabel(applyDayLabel(today)).click();
    await expect(page.getByText(/BetaDays · does not repeat/)).toBeVisible();
    await expect(page.getByText(/AlphaDays · does not repeat/)).toBeHidden();
  });

  test("home empty day offers Apply template entry to the calendar", async ({ page }) => {
    await completeLocalSetup(page);
    await page.goto("/");
    await expect(page.getByText("No schedule for this day.")).toBeVisible();
    await page.getByRole("button", { name: "Apply template" }).click();
    await expect(page).toHaveURL(/\/schedule\/apply$/);
    await expect(page.getByRole("heading", { name: "Schedule" })).toBeVisible();
  });
});
