import { expect, test } from "@playwright/test";
import { seedDemoSession } from "./demo-session";
import { mockClientPortal } from "./client-fixtures";

test("create ad requires increments of 1,000", async ({ page }) => {
  await mockClientPortal(page);
  await seedDemoSession(page, "client@example.com", "create-ad.html");
  const plays = page.locator("#plays-per-day");
  await expect(plays).toHaveAttribute("step", "1000");
  await expect(plays).toHaveValue("1000");
  await plays.focus();
  await plays.press("ArrowUp");
  await expect(plays).toHaveValue("2000");
  await plays.fill("2500");
  expect(await plays.evaluate((input: HTMLInputElement) => input.validity.stepMismatch)).toBe(true);
  await plays.fill("3000");
  expect(await plays.evaluate((input: HTMLInputElement) => input.validity.valid)).toBe(true);
});

test("existing payment order retains its non-multiple amount", async ({ page }) => {
  const draft = {
    id: "legacy-order",
    progress: { id: "legacy-order", name: "Legacy campaign", brand: "Brand", targetArea: "Hyderabad", videoDurationSeconds: 30, days: "14", dailyPlays: "1200", cabs: "10", startDate: "2027-01-01", step: "payment", consent: true },
    hasVideo: true, hasBanner: true, status: "Draft", amount: 5040, paidAmount: 0, paymentStarted: true,
  };
  await mockClientPortal(page);
  await page.route("**/api/Advertisements/drafts**", (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({ json: { success: true, data: path.endsWith("/legacy-order") ? draft : [draft] } });
  });
  await seedDemoSession(page, "client@example.com", "dashboard.html?draft=legacy-order");
  const dialog = page.getByRole("dialog", { name: "Continue campaign setup" });
  await expect(dialog.locator("#summary-daily-plays")).toHaveValue("1200");
  await expect(dialog.locator("#summary-daily-plays")).toBeDisabled();
  await expect(dialog.locator("#summary-price")).toHaveText("₹5,040");
  await expect(dialog.getByRole("button", { name: /Check payment/ })).toBeEnabled();
});
