import { expect, test } from "@playwright/test";

test("clean registration URL supports navigation, direct access, refresh and legacy links", async ({
  page,
}) => {
  await page.goto("index.html");
  const desktopNav = page.getByRole("navigation", { name: "Main navigation" });
  const mobile = await page.getByLabel("Open navigation").isVisible();
  if (mobile) await page.getByLabel("Open navigation").click();
  await (
    mobile
      ? page.getByRole("navigation", { name: "Mobile navigation" })
      : desktopNav
  )
    .getByRole("link", { name: "Register", exact: true })
    .click();
  await expect(page).toHaveURL(/\/register\/$/);
  await expect(
    page.getByRole("heading", { name: "Name your ad and add a banner" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator("#registration-video")).toBeVisible();
  await page.goto("register/?source=test");
  await expect(page).toHaveURL(/\/register\/\?source=test$/);
  await expect(page.locator("header .logo")).toBeVisible();
  await page.goto("register.html");
  await expect(page.locator("#registration-video")).toBeVisible();
  await expect(page).toHaveURL(/\/register\/$/);
});
