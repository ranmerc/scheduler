import { expect, type Page } from "@playwright/test";

/**
 * Complete the first-visit setup gate exactly as a user would:
 * /database choice -> "On this device only" -> Continue.
 * Playwright gives every test a fresh browser context, so storage
 * (localStorage + OPFS) starts empty and the gate always fires.
 */
export async function completeLocalSetup(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page).toHaveURL(/\/database$/);
  await page.getByRole("button", { name: /On this device only/ }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Create a category through the UI and return to the categories listing. */
export async function createCategory(page: Page, name: string): Promise<void> {
  await page.goto("/schedule/templates/categories");
  await page.getByLabel("New category").click();
  await page.getByLabel("Category name").fill(name);
  await page.getByLabel("Save category").click();
  await expect(page.getByRole("button", { name: new RegExp(escapeRegExp(name)) })).toBeVisible();
}

/** Create a template through the UI; lands on its edit page. */
export async function createTemplate(page: Page, name: string): Promise<void> {
  await page.goto("/schedule/templates/new");
  await page.getByLabel("Schedule name").fill(name);
  await page.getByLabel("Continue").click();
  await expect(page).toHaveURL(/\/schedule\/templates\/edit\?id=/);
  await expect(page.getByRole("heading", { name })).toBeVisible();
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;
const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

// Aria-label used by the apply month grid for a date (formatSheetDate).
export function applyDayLabel(d: Date): string {
  return `${WEEKDAY_NAMES[d.getDay()]}, ${MONTH_NAMES[d.getMonth()]!.slice(0, 3)} ${d.getDate()}, ${d.getFullYear()}`;
}

export function addDays(d: Date, days: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + days);
  return out;
}
