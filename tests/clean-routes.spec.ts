import { expect, test } from "@playwright/test";

const publicPages = ["faq", "pricing", "register", "contact", "login", "admin-login", "driver-login"];
const protectedPages = ["dashboard", "profile", "create-ad", "advertisements", "view-ad", "payments", "admin", "driver"];

test("all clean page entries exist and contain their correct base and scripts", async ({ request }) => {
  for (const name of [...publicPages, ...protectedPages]) {
    const response = await request.get(`${name}/`);
    expect(response.status(), name).toBe(200);
    const html = await response.text();
    expect(html, name).toContain('<base href="../" />');
    expect(html, name).toContain('type="module"');
  }
});

test("public clean URLs and legacy links work on direct load and refresh", async ({ page }) => {
  for (const name of publicPages) {
    await page.goto(`${name}/?source=check#test`);
    await expect(page).toHaveURL(new RegExp(`/${name}/\\?source=check#test$`));
    await expect(page.locator("header .logo")).toBeVisible();
    await page.reload();
    await expect(page.locator("header .logo")).toBeVisible();
    await page.goto(`${name}.html?source=check#test`);
    await expect(page).toHaveURL(new RegExp(`/${name}/\\?source=check#test$`));
    await expect(page.locator("header .logo")).toBeVisible();
  }
});

test("protected clean URLs keep their authentication gates", async ({ page }) => {
  await page.goto("view-ad/?id=example");
  await expect(page).toHaveURL(/\/login\/\?next=/);
  expect(new URL(page.url()).searchParams.get("next")).toBe("view-ad.html?id=example");
  await page.goto("admin/?section=clients");
  await expect(page).toHaveURL(/\/admin-login\/\?next=/);
  expect(new URL(page.url()).searchParams.get("next")).toBe("admin.html?section=clients");
});

test("client login returns to a protected clean deep link", async ({ page }) => {
  await page.route("**/api/v1/auth/client-login", (route) => route.fulfill({
    json: { success: true, data: { accessToken: "test-token", refreshToken: "refresh-token" } },
  }));
  await page.goto("view-ad/?id=example");
  await expect(page).toHaveURL(/\/login\/\?next=/);
  await page.getByLabel("Email address").fill("client@example.com");
  await page.getByLabel("Password").fill("password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/adrover-test\/view-ad\/\?id=example$/);
});

test("fragment links stay on the current clean page", async ({ page }) => {
  await page.goto("pricing/?source=test");
  await page.locator("a.skip").evaluate((link: HTMLAnchorElement) => link.click());
  await expect(page).toHaveURL(/\/pricing\/\?source=test#main$/);
  await page.goto("index.html?source=home");
  await page.getByRole("link", { name: "Start Campaign" }).click();
  await expect(page).toHaveURL(/\/adrover-test\/pricing\/#planner$/);
  await expect(page.locator("#planner")).toBeInViewport();
  await page.goto("index.html?source=home");
  await page.getByRole("link", { name: /^See how it works/ }).click();
  await expect(page).toHaveURL(/\/adrover-test\/\?source=home#upload$/);
  await expect(page.locator("#upload")).toBeInViewport();
});

test("driver hash navigation stays in the driver portal", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("adrover-driver-token", "test-token"));
  await page.route("**/api/v1/drivers/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/profile")) {
      await route.fulfill({ json: { id: "driver-1", name: "Test Driver", mobile: "1234567890", preferredLanguage: "en", vehicle: null, documents: [] } });
    } else if (path.endsWith("/notifications")) {
      await route.fulfill({ json: { items: [], unreadCount: 0 } });
    } else if (path.endsWith("/issues")) {
      await route.fulfill({ json: { items: [] } });
    } else {
      await route.fulfill({ status: 500, json: { message: `Unexpected endpoint: ${path}` } });
    }
  });
  await page.goto("driver/?source=test#/help");
  const navigation = page.locator(".dashboard-nav");
  await expect(navigation).toBeVisible();
  await navigation.locator('a[href$="#/issues"]').click();
  await expect(page).toHaveURL(/\/driver\/\?source=test#\/issues$/);
  await navigation.locator('a[href$="#/help"]').click();
  await expect(page).toHaveURL(/\/driver\/\?source=test#\/help$/);
  await page.reload();
  await expect(navigation).toBeVisible();
  await expect(page).toHaveURL(/\/driver\/\?source=test#\/help$/);
});
