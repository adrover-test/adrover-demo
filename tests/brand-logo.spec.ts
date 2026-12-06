import { expect, test } from "@playwright/test";
import { mockClientPortal } from "./client-fixtures";
import { seedDemoSession } from "./demo-session";

const publicPages = ["", "faq/", "pricing/", "register/", "contact/", "login/", "admin-login/", "driver-login/"];

test("footer uses the current logo on public pages", async ({ page }) => {
  for (const path of publicPages) {
    await page.goto(path || "./");
    const link = page.locator("footer a.logo");
    const image = link.locator("img");
    await expect(link).toHaveAttribute("aria-label", "AdRover home");
    await expect(link).toHaveAttribute("href", "index.html");
    await expect(image).toBeVisible();
    await expect(image).toHaveAttribute("src", "assets/adrover-nav-logo.png");
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    const box = await image.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  }
});

test("advertiser portal footer uses the current logo", async ({ page }) => {
  await mockClientPortal(page);
  await seedDemoSession(page, "advertiser@example.com");
  const link = page.locator("footer a.logo");
  const image = link.locator("img");
  await expect(link).toHaveAttribute("aria-label", "AdRover home");
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute("src", "assets/adrover-nav-logo.png");
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test("driver language picker uses the current logo", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("adrover-driver-token", "test-token"));
  await page.route("**/api/v1/drivers/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/profile")) {
      await route.fulfill({ json: { id: "driver-1", name: "Test Driver", mobile: "1234567890", preferredLanguage: null, vehicle: null, documents: [] } });
    } else if (path.endsWith("/notifications")) {
      await route.fulfill({ json: { items: [], unreadCount: 0 } });
    } else {
      await route.fulfill({ status: 500, json: { message: `Unexpected endpoint: ${path}` } });
    }
  });
  await page.goto("driver/");
  const link = page.locator(".drv-picker a.logo");
  const image = link.locator("img");
  await expect(link).toHaveAttribute("aria-label", "AdRover");
  await expect(link).toHaveAttribute("href", "driver.html");
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute("src", "assets/adrover-nav-logo.png");
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(image).toHaveCSS("background-color", "rgb(16, 24, 20)");
});
