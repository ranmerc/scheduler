import { test, expect, type Page } from "@playwright/test";
import { applyDayLabel, completeLocalSetup, createCategory, createTemplate } from "./helpers/setup";

test.describe.configure({ timeout: 60_000 });

async function waitForPrecache(page: Page): Promise<number> {
  let entries = 0;
  await expect
    .poll(
      async () => {
        entries = await page.evaluate(async () => {
          if (!("serviceWorker" in navigator)) return 0;
          await navigator.serviceWorker.ready;
          const keys = await caches.keys();
          let count = 0;
          for (const key of keys) {
            if (!key.startsWith("scheduler-precache-")) continue;
            const cache = await caches.open(key);
            count += (await cache.keys()).length;
          }
          return count;
        });
        return entries;
      },
      { timeout: 30_000 },
    )
    .toBeGreaterThan(80);
  return entries;
}

test.describe("PWA offline shell", () => {
  test("precaches the static export and cold-starts all flows offline", async ({
    page,
    context,
  }) => {
    await completeLocalSetup(page);
    await createCategory(page, "OfflineCat");
    await createTemplate(page, "OfflineTpl");

    await page.getByLabel("Add block").click();
    await page.getByLabel("Title").fill("OfflineBlock");
    await page.getByLabel("Start", { exact: true }).fill("10:00");
    await page.getByLabel("End", { exact: true }).fill("11:00");
    await page.getByLabel("Save block").click();
    await expect(page.getByText("OfflineBlock")).toBeVisible();

    const today = new Date();
    await page.goto("/schedule/apply");
    await page.getByLabel(applyDayLabel(today)).click();
    await page.getByRole("button", { name: "Apply template" }).click();
    await page.getByRole("button", { name: /OfflineTpl/ }).click();
    await page.getByRole("button", { name: "Apply", exact: true }).click();

    const entries = await waitForPrecache(page);
    expect(entries).toBeGreaterThan(80);

    await context.setOffline(true);

    // Reload the current deep route from the precache.
    await page.reload();
    await expect(page.getByText("Schedule", { exact: true })).toBeVisible();

    // Home cold-starts offline and renders data from the local OPFS DB.
    await page.goto("/");
    await expect(page.getByText("OfflineBlock")).toBeVisible();

    // Deep link + client navigation + local mutation all work offline.
    await page.goto("/schedule/templates/categories");
    await expect(page.getByRole("button", { name: /OfflineCat/ })).toBeVisible();
    await page.getByLabel("New category").click();
    await page.getByLabel("Category name").fill("OfflineTwo");
    await page.getByLabel("Save category").click();
    await expect(page.getByRole("button", { name: /OfflineTwo/ })).toBeVisible();

    await page.goto("/schedule/apply");
    await expect(page.getByLabel(applyDayLabel(today))).toBeVisible();
  });
});
