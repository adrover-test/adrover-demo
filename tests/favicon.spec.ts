import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const pages = [
  "index",
  "faq",
  "pricing",
  "register",
  "contact",
  "login",
  "dashboard",
  "profile",
  "create-ad",
  "advertisements",
  "view-ad",
  "payments",
  "admin-login",
  "admin",
  "driver-login",
  "driver",
];

test("every built page exposes the supplied tab icon under the site base path", async ({
  request,
}) => {
  const expected = await readFile("public/assets/adrover-favicon.png");
  for (const page of pages) {
    const response = await request.get(`${page}.html`);
    expect(response.ok(), `${page}.html`).toBeTruthy();
    const html = await response.text();
    expect(html, `${page}.html`).toContain(
      'rel="icon" type="image/png" href="./assets/adrover-favicon.png"',
    );
  }
  const icon = await request.get("assets/adrover-favicon.png");
  expect(icon.ok()).toBeTruthy();
  expect(icon.headers()["content-type"]).toContain("image/png");
  expect(await icon.body()).toEqual(expected);
});
