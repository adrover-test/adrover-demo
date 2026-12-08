import { expect, test, type Page } from "@playwright/test";
import { seedDemoSession } from "./demo-session";

async function signInAdmin(page: Page, destination = "admin.html") {
  await page.goto(`admin-login.html?next=${encodeURIComponent(destination)}`);
  await expect(page.getByLabel("Admin email")).toHaveAttribute(
    "placeholder",
    "admin@example.com",
  );
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute(
    "placeholder",
    "Enter your password",
  );
  await page.getByLabel("Admin email").fill("operations@example.com");
  await page
    .getByLabel("Password", { exact: true })
    .fill("admin-demo-password");
  const expected = new URL(
    destination,
    await page.evaluate(() => document.baseURI),
  );
  expected.pathname = expected.pathname.replace(/\.html$/, "/");
  await page.getByRole("button", { name: /Sign in to admin portal/ }).click();
  await expect(page).toHaveURL(expected.toString());
}

test("admin access is separate from advertiser access and logout clears only admin", async ({
  page,
}) => {
  await page.goto("admin.html?section=cabs");
  await expect(page).toHaveURL(/admin-login\/\?next=/);
  await seedDemoSession(page, "client@example.com");
  await expect(page).toHaveURL(/dashboard\/$/);
  await page.goto("admin.html");
  await expect(page).toHaveURL(/admin-login\/\?next=/);
  await signInAdmin(page, "admin.html?section=cabs");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Cabs & drivers", exact: true }),
  ).toBeVisible();
  await page.locator(".portal-exit").click();
  await page.goto("admin.html");
  await expect(page).toHaveURL(/admin-login\/\?next=/);
  await page.goto("dashboard.html");
  await expect(page.locator("main h1")).toHaveText("Welcome back, Advertiser");
});

test("admin ad detail filters sample in-car playback locations by date", async ({
  page,
}) => {
  await signInAdmin(page, "admin.html?section=ad&id=apollo-checkup");
  await expect(
    page.getByRole("heading", { name: "Car playback locations" }),
  ).toBeVisible();
  await expect(
    page.getByText(/not live GPS or verified playback telemetry/i),
  ).toBeVisible();

  const dateFilter = page.getByLabel("Filter by date");
  const today = await dateFilter.inputValue();
  const selectedDate = new Date(`${today}T12:00:00`);
  selectedDate.setDate(selectedDate.getDate() - 1);
  const yesterday = [
    selectedDate.getFullYear(),
    String(selectedDate.getMonth() + 1).padStart(2, "0"),
    String(selectedDate.getDate()).padStart(2, "0"),
  ].join("-");

  await expect(page.locator("#ad-location-records tr")).toHaveCount(100);
  await expect(page.locator(".admin-location-marker")).toHaveCount(100);
  await expect(page.locator("#ad-location-records")).toContainText(
    "Hitec City",
  );
  const secondMarker = page.locator(".admin-location-marker").nth(1);
  const secondVehicle = await secondMarker.getAttribute("data-vehicle");
  await secondMarker.click();
  await expect(page.locator(".admin-location-selected")).toContainText(
    secondVehicle ?? "",
  );
  await expect(page.locator(".admin-location-row-selected")).toContainText(
    secondVehicle ?? "",
  );
  const firstMarker = page.locator(".admin-location-marker").first();
  const todayX = await firstMarker.getAttribute("data-x");
  const todayY = await firstMarker.getAttribute("data-y");
  await dateFilter.fill(yesterday);
  await expect(page.locator(".admin-location-count")).toContainText(
    "100 campaign cabs",
  );
  await expect(page.locator("#ad-location-records tr")).toHaveCount(100);
  await expect(firstMarker).not.toHaveAttribute("data-x", todayX ?? "");
  await expect(firstMarker).not.toHaveAttribute("data-y", todayY ?? "");
  await expect(page.locator("#ad-location-records")).toContainText(
    "Gachibowli",
  );
});

test("admin client views, enquiry search and driver directory work on small screens", async ({
  page,
}) => {
  await signInAdmin(page);
  await expect(page.locator(".dashboard-nav-icon")).toHaveCount(0);
  await expect(
    page
      .getByRole("navigation", { name: "Admin navigation" })
      .getByRole("link"),
  ).toHaveText([
    "Overview",
    "Clients",
    "Enquiries",
    "Cabs & drivers",
    "Ad approvals1",
  ]);
  await expect(page.locator(".dashboard-stat")).toHaveCount(7);
  await expect(
    page.locator(".admin-totals .dashboard-stat").nth(1),
  ).toContainText("1,48,250");
  await expect(
    page.getByRole("region", { name: "Dashboard charts" }),
  ).toBeVisible();
  await expect(page.locator(".admin-revenue-column")).toHaveCount(12);
  await expect(
    page.getByRole("heading", { name: "Monthly ad plays", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".admin-plays-column")).toHaveCount(12);
  await expect(page.locator(".admin-plays-panel")).toContainText(
    "Illustrative monthly history",
  );
  await expect(page.locator(".admin-monthly-plays")).toHaveAccessibleName(
    /^Monthly ad plays:/,
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(
    page.locator(".admin-monthly-plays .admin-revenue-bar").first(),
  ).toHaveCSS("animation-name", "none");
  await expect(page.locator(".admin-chart-legend")).toContainText(
    "Pending approval",
  );
  await expect(
    page.locator(".admin-totals .dashboard-stat").first(),
  ).toContainText("6");
  await expect(
    page.locator(".admin-totals .dashboard-stat").last(),
  ).toContainText("₹2,82,500");
  await expect(page.locator(".dashboard-stat").first()).toContainText("6");
  await page.getByRole("link", { name: "Clients", exact: true }).click();
  await page.getByLabel("Search clients").fill("Apollo");
  await expect(page.locator(".admin-clients-table tbody tr")).toHaveCount(1);
  await page.getByRole("link", { name: /View client/ }).click();
  await expect(page.locator("main h1")).toHaveText("Apollo Diagnostics");
  await page
    .getByRole("link", { name: "View ad Apollo Super Speciality Checkup" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Campaign overview" }),
  ).toBeVisible();
  await expect(page.locator("main h1")).toHaveCount(1);
  await page.getByRole("link", { name: "Enquiries", exact: true }).click();
  await page.getByLabel("Search enquiries").fill("Morning Coffee");
  await expect(page.locator(".admin-enquiries tbody tr")).toHaveCount(1);
  await expect(page.locator(".admin-enquiries")).toContainText(
    "cafe@example.com",
  );
  await page.getByLabel("Search enquiries").fill("no matching enquiry");
  await expect(page.getByText("No enquiries match your search.")).toBeVisible();
  await page.getByRole("link", { name: "Cabs & drivers", exact: true }).click();
  await expect(page.locator(".admin-table tbody tr")).toHaveCount(4);
  await page.getByLabel("Search cabs & drivers").fill("DEMO-TS-003");
  await expect(page.locator(".admin-table tbody tr")).toHaveCount(1);
  await expect(page.locator(".admin-table tbody")).toContainText(
    "Sample Driver Sameer",
  );
  await expect(page.locator(".admin-table tbody")).toContainText(
    "+91 00000 00003",
  );
  await expect(page.locator(".admin-table tbody")).toContainText(
    "sameer@example.com",
  );
  await page
    .getByRole("link", { name: "View details for Sample Driver Sameer" })
    .click();
  await expect(page.locator("main h1")).toHaveText("Sample Driver Sameer");
  await expect(
    page.getByRole("region", { name: "Cab driver details" }),
  ).toContainText("DEMO-TS-003");
  await expect(page.locator(".view-ad-meta")).toContainText("+91 00000 00003");
  await expect(page.locator(".view-ad-meta")).toContainText(
    "sameer@example.com",
  );
  await page.reload();
  await expect(page.locator("main h1")).toHaveText("Sample Driver Sameer");
  await page.setViewportSize({ width: 320, height: 800 });
  for (const section of [
    "dashboard",
    "clients",
    "client&id=sample%3AApollo%20Diagnostics",
    "enquiries",
    "cabs",
    "cab&id=DEMO-CAB-03",
    "approvals",
    "ad&id=cyberfintech-launch",
  ]) {
    await page.goto(`admin.html?section=${section}`);
    await expect(page.locator("main h1")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("enquiry summary filters combine with search and update after follow-up", async ({
  page,
}) => {
  await signInAdmin(page, "admin.html?section=enquiries");
  const summary = page.getByRole("group", {
    name: "Filter enquiries by reply status",
  });
  const total = summary.getByRole("button", { name: /Total enquiries/ });
  const awaiting = summary.getByRole("button", { name: /Awaiting reply/ });
  const replied = summary.getByRole("button", { name: /^Replied/ });
  await expect(total).toHaveAttribute("aria-pressed", "true");
  await expect(total).toContainText("2");
  await expect(awaiting).toContainText("2");
  await expect(replied).toContainText("0");
  await replied.click();
  await expect(page.locator(".admin-enquiries tbody tr")).toHaveCount(0);
  await expect(
    page.getByText("No enquiries match the selected reply status and search."),
  ).toBeVisible();
  await awaiting.click();
  await page.getByLabel("Search enquiries").fill("Morning Coffee");
  const row = page.locator(".admin-enquiries tbody tr");
  await expect(row).toHaveCount(1);
  await expect(total).toContainText("2");
  await row.getByText("Notes & follow-up", { exact: true }).click();
  await row.getByLabel("Reply status", { exact: true }).selectOption("Replied");
  await row.getByRole("button", { name: /Save follow-up/ }).click();
  await expect(row).toHaveCount(0);
  await expect(awaiting).toContainText("1");
  await expect(replied).toContainText("1");
  await replied.click();
  await expect(row).toHaveCount(1);
  await page.getByLabel("Search enquiries").fill("no matching record");
  await expect(row).toHaveCount(0);
  await page.getByRole("button", { name: /Clear enquiry filters/ }).click();
  await expect(row).toHaveCount(2);
  await expect(page.getByLabel("Search enquiries")).toHaveValue("");
  await expect(total).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(replied).toContainText("1");
});

test("admin creates a driver with persistent directory details and updated cab count", async ({
  page,
}) => {
  await signInAdmin(page, "admin.html?section=cabs");
  await page.getByText("Create driver", { exact: true }).click();
  const form = page.getByRole("form", { name: "Create driver", exact: true });
  await form.getByLabel("Driver name").fill("Test Driver");
  await form.getByLabel("Vehicle number").fill("ts 09 ab 1234");
  await form.getByLabel("Vehicle model").fill("Maruti Dzire");
  await form.getByLabel("Driver phone").fill("+91 98765 43210");
  await form.getByLabel("Driver email").fill("driver@example.com");
  await form.getByLabel("Service area").fill("Hitec City");
  await form.getByLabel("Availability").selectOption("Maintenance");
  await form.getByRole("button", { name: /Save driver/ }).click();
  await expect(form.getByRole("status")).toHaveText(
    "Driver created and added to the directory.",
  );
  await expect(page.locator(".admin-table tbody tr")).toHaveCount(5);
  await page.getByLabel("Search cabs & drivers").fill("TS09AB1234");
  await expect(page.locator(".admin-table tbody tr")).toHaveCount(1);
  await expect(page.locator(".admin-table tbody")).toContainText("Maintenance");
  await page
    .getByRole("link", { name: "View details for Test Driver" })
    .click();
  await expect(page.locator("main h1")).toHaveText("Test Driver");
  await page.reload();
  await expect(page.locator(".view-ad-meta")).toContainText(
    "driver@example.com",
  );
  await page.goto("admin.html");
  await expect(
    page.locator(".dashboard-stat").filter({ hasText: "Cabs in directory" }),
  ).toContainText("5");
});

test("driver save failures keep entered details and do not add records", async ({
  page,
}) => {
  await signInAdmin(page, "admin.html?section=cabs");
  await page.getByText("Create driver", { exact: true }).click();
  const form = page.getByRole("form", { name: "Create driver", exact: true });
  await form.getByLabel("Driver name").fill("Unsaved Driver");
  await form.getByLabel("Vehicle number").fill("TS09AB9876");
  await form.getByLabel("Vehicle model").fill("Test car");
  await form.getByLabel("Driver phone").fill("+91 98765 43210");
  await form.getByLabel("Driver email").fill("unsaved@example.com");
  await form.getByLabel("Service area").fill("Hitec City");
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "adrover-drivers")
        throw new Error("Driver storage unavailable");
      return original.call(this, key, value);
    };
  });
  await form.getByRole("button", { name: /Save driver/ }).click();
  await expect(form.getByRole("alert")).toHaveText(
    "Driver storage unavailable",
  );
  await expect(form.getByLabel("Driver name")).toHaveValue("Unsaved Driver");
  await expect(page.locator(".admin-table tbody tr")).toHaveCount(4);
});

test("admin graph filters update both charts with exact period counts and totals", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-11-05T12:00:00Z"));
  await signInAdmin(page);
  const filter = page.getByLabel("Graph period", { exact: true });
  for (const [range, count, label, total] of [
    ["yearly", 10, "Yearly", "1,48,250"],
    ["monthly", 12, "Monthly", "1,48,250"],
    ["weekly", 4, "Weekly", "1,37,250"],
    ["daily", 30, "Daily", "1,37,250"],
  ] as const) {
    await filter.selectOption(range);
    await expect(page.locator(".admin-plays-column")).toHaveCount(count);
    await expect(page.locator(".admin-revenue-column")).toHaveCount(count);
    await expect(
      page.getByRole("heading", { name: `${label} ad plays`, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: `${label} campaign revenue`,
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.locator(".admin-plays-panel .dashboard-panel-tag"),
    ).toHaveText(`${total} plays in period`);
    await expect(page.locator(".admin-monthly-plays")).toHaveAccessibleName(
      new RegExp(`^${label} ad plays:`),
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await expect(page.locator(".admin-plays-column").first()).toContainText(
    "7 Oct",
  );
  await expect(page.locator(".admin-plays-column").last()).toContainText(
    "5 Nov",
  );
  await expect(page.locator(".admin-plays-column").last()).toContainText(
    "43,250",
  );
});

test("client campaign can be approved with plays and INR amount and stays unscheduled", async ({
  page,
}) => {
  const nonGetRequests: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") nonGetRequests.push(request.url());
  });
  await seedDemoSession(page, "new-client@example.com");
  await expect(page).toHaveURL(/dashboard\/$/);
  const id = "admin-review-journey";
  await page.evaluate((campaignId) => {
    localStorage.setItem(
      "adrover-demo-advertisements",
      JSON.stringify([
        {
          id: campaignId,
          ownerEmail: "new-client@example.com",
          name: "Admin review journey",
          brand: "Admin review journey",
          initials: "AR",
          area: "Hyderabad",
          submitted: "2026-11-17",
          dates: "Start date pending approval",
          status: "Pending approval",
          plays: 0,
          target: 10000,
          elapsedDays: 0,
          totalDays: 7,
          cabs: 0,
          fleet: "Fleet reservation is not confirmed",
          note: "Local demo campaign",
        },
      ]),
    );
  }, id);
  await page.goto(`view-ad.html?id=${id}`);
  const clientAdUrl = page.url();

  await signInAdmin(page);
  await expect(page.locator(".dashboard-stat").first()).toContainText("7");
  await page.getByRole("link", { name: "Clients", exact: true }).click();
  await page.getByLabel("Search clients").fill("new-client@example.com");
  await page.getByRole("link", { name: /View client/ }).click();
  await expect(page.locator(".admin-table tbody")).toContainText(
    "Admin review journey",
  );
  await page
    .getByRole("link", { name: "View ad Admin review journey" })
    .click();
  await page.getByLabel("Assigned plays").fill("75000");
  await page.getByLabel("Total campaign amount").fill("18750.50");
  await page.locator(".admin-confirm input").check();
  await page.getByRole("button", { name: /Approve ad/ }).click();
  await expect(page.locator(".admin-success")).toContainText("Ad approved");
  await expect(page.locator(".view-ad-status-bar")).toContainText("Approved");
  await expect(page.locator(".view-ad-status-bar")).toContainText(
    "awaiting payment/scheduling",
  );
  await expect(page.locator(".view-ad-meta")).toContainText("75,000");
  await expect(page.locator(".view-ad-meta")).toContainText("18,750.5");
  await expect(page.locator(".view-ad-meta")).toContainText(
    "operations@example.com",
  );
  await expect(page.getByRole("button", { name: /Approve ad/ })).toHaveCount(0);
  await page.reload();
  await expect(page.locator(".view-ad-status-bar .campaign-status")).toHaveText(
    "Approved",
  );
  await page.goto(clientAdUrl);
  await expect(page.locator(".view-ad-status-bar")).toContainText(
    "awaiting payment/scheduling",
  );
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "0");
  await expect(page.locator(".view-ad-meta")).toContainText("18,750.5");
  await page.goto("advertisements.html");
  await page.getByRole("button", { name: /^Approved/ }).click();
  await expect(page.locator(".ad-list-card")).toHaveCount(1);
  await expect(page.locator(".ad-list-card")).toContainText(
    "75,000 target plays",
  );
  await expect(page.locator(".ad-list-run-state")).not.toContainText("Active");
  await page.goto(`admin.html?section=ad&id=${id}`);
  await expect(page.locator(".view-ad-status-bar .campaign-status")).toHaveText(
    "Approved",
  );
  await page.goto("admin.html");
  await expect(
    page.locator(".admin-totals .dashboard-stat").first(),
  ).toContainText("7");
  await expect(
    page.locator(".admin-totals .dashboard-stat").last(),
  ).toContainText("₹2,82,500");
  expect(nonGetRequests).toEqual([]);
});

test("client info displays advertiser profile changes and separate sign-in email", async ({
  page,
}) => {
  await seedDemoSession(page, "profile-owner@example.com");
  await expect(page).toHaveURL(/dashboard\/$/);
  await page.goto("profile.html");
  await page.getByRole("button", { name: /Edit profile/ }).click();
  await page.getByLabel("Account name").fill("Asha Rao");
  await page.getByLabel("Business name").fill("Sunrise Coffee");
  await page.getByLabel("Business email").fill("contact@sunrise.example");
  await page.getByLabel("Phone number").fill("+91 98765 43210");
  await page.getByLabel("Primary service area").fill("Madhapur");
  await page.getByLabel("Advertiser type").fill("Local business");
  await page.getByRole("button", { name: /Save changes/ }).click();
  await expect(page.getByRole("status")).toContainText("Profile saved");
  await signInAdmin(
    page,
    `admin.html?section=client&id=${encodeURIComponent("profile-owner@example.com")}`,
  );
  const profile = page.getByRole("region", { name: "Advertiser profile" });
  for (const value of [
    "Asha Rao",
    "Sunrise Coffee",
    "contact@sunrise.example",
    "+91 98765 43210",
    "Madhapur",
    "Local business",
    "profile-owner@example.com",
  ]) {
    await expect(profile).toContainText(value);
  }
  await page.reload();
  await expect(profile).toContainText("contact@sunrise.example");
});

test("approval validation and storage failures do not show false success", async ({
  page,
}) => {
  await signInAdmin(page, "admin.html?section=ad&id=cyberfintech-launch");
  await page.getByLabel("Assigned plays").fill("9007199254740992");
  await page.getByLabel("Total campaign amount").fill("12000");
  await page.locator(".admin-confirm input").check();
  await page.getByRole("button", { name: /Approve ad/ }).click();
  await expect(page.getByRole("alert")).toContainText("safe range");
  await page.getByLabel("Assigned plays").fill("50000");
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error("Approval storage unavailable.");
    };
  });
  await page.getByRole("button", { name: /Approve ad/ }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "Approval storage unavailable.",
  );
  await expect(page.locator(".view-ad-status-bar .campaign-status")).toHaveText(
    "Pending approval",
  );
  await expect(page.getByRole("status")).toHaveCount(0);
});

test("backend approval details let admins approve with a confirmed server decision", async ({
  page,
}) => {
  const campaignId = "6a8aa8a6-0d2f-4bbd-9950-a25c7064f93f";
  let campaignStatus = "PendingApproval";
  let approvalBody: unknown;
  await page.route("https://localhost:7100/api/admin/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === "/api/admin/clients") {
      return route.fulfill({
        json: {
          success: true,
          data: {
            items: [
              {
                id: "client-1",
                email: "campaign-owner@example.com",
                name: "Campaign owner",
                campaigns: [
                  {
                    id: campaignId,
                    name: "Backend approval test",
                    brand: "Test brand",
                    description: "Test campaign details",
                    targetArea: "Hyderabad",
                    startDate: "2026-12-01T00:00:00Z",
                    endDate: "2026-12-31T00:00:00Z",
                    submittedAt: "2026-11-25T00:00:00Z",
                    targetPlays: 50000,
                    actualPlays: 0,
                    assignedCabs: 3,
                    approvalAmount: 75000,
                    paidAmount: 0,
                    status: campaignStatus,
                    rejectionReason: null,
                    videoUrl: "https://example.test/video.mp4",
                    imageUrl: "https://example.test/banner.png",
                  },
                ],
              },
            ],
            total: 1,
            pageNumber: 1,
          },
        },
      });
    }
    if (path.endsWith("/refunds")) {
      return route.fulfill({
        json: {
          success: true,
          data: {
            advertisementId: campaignId,
            advertisementStatus: campaignStatus,
            refunds: [],
          },
        },
      });
    }
    if (path.endsWith("/approve")) {
      approvalBody = request.postDataJSON();
      campaignStatus = "Approved";
      return route.fulfill({
        json: {
          success: true,
          data: { id: campaignId, status: campaignStatus },
        },
      });
    }
    return route.fulfill({
      status: 404,
      json: { error: { message: `Unexpected endpoint: ${path}` } },
    });
  });

  await page.addInitScript(() => {
    sessionStorage.setItem(
      "adrover-demo-admin-session",
      JSON.stringify({
        email: "operations@example.com",
        accessToken: "test-superadmin-token",
      }),
    );
  });
  await page.goto(`admin.html?section=ad&id=${campaignId}`);

  await expect(
    page.getByRole("heading", { name: "Backend approval test" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Approve campaign" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Reject campaign" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Back to approvals/ }),
  ).toBeVisible();
  await expect(page.locator(".admin-campaign-details")).toContainText(
    "Test campaign details",
  );
  await expect(page.locator(".admin-campaign-details")).toContainText(
    "2026-11-25",
  );
  await expect(page.locator(".admin-campaign-details")).toContainText(
    "Requested cabs",
  );
  await expect(page.locator(".admin-nav-count")).toHaveText("1");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Reject campaign" }).click();
  const dialog = page.getByRole("dialog", { name: "Reject campaign" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Rejection reason").fill("Artwork needs changes");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).not.toBeVisible();

  await page.getByLabel(/I have reviewed this campaign/).check();
  await page.getByRole("button", { name: "Approve campaign" }).click();

  await expect(page.locator(".admin-success")).toContainText(
    "Campaign approved",
  );
  await expect(
    page.locator(".admin-campaign-details .campaign-status"),
  ).toHaveText("Approved");
  await expect(page.locator(".admin-nav-count")).toHaveText("0");
  expect(approvalBody).toEqual({
    advertisementId: campaignId,
    isApproved: true,
  });
  await expect(
    page.getByRole("heading", { name: "Approve campaign" }),
  ).toHaveCount(0);
});

test("rejection dialog submits the reason and handles backend failures", async ({
  page,
}) => {
  const id = "6a8aa8a6-0d2f-4bbd-9950-a25c7064f93f";
  let status = "PendingApproval";
  let attempts = 0;
  let rejectionBody: unknown;
  await page.route("https://localhost:7100/api/admin/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === "/api/admin/clients") {
      return route.fulfill({
        json: {
          success: true,
          data: {
            items: [
              {
                id: "client-1",
                email: "client@example.com",
                campaigns: [
                  {
                    id,
                    name: "Campaign to reject",
                    brand: "Test brand",
                    description: "Test description",
                    targetArea: "Hyderabad",
                    startDate: "2026-12-01T00:00:00Z",
                    endDate: "2026-12-31T00:00:00Z",
                    submittedAt: "2026-11-25T00:00:00Z",
                    targetPlays: 50000,
                    actualPlays: 0,
                    assignedCabs: 3,
                    approvalAmount: 75000,
                    paidAmount: 1000,
                    status,
                    rejectionReason:
                      status === "Rejected" ? "Change the artwork" : null,
                    videoUrl: null,
                    imageUrl: null,
                  },
                ],
              },
            ],
            total: 1,
          },
        },
      });
    }
    if (path.endsWith("/refunds")) {
      return route.fulfill({
        json: {
          success: true,
          data: {
            advertisementId: id,
            advertisementStatus: status,
            refunds: [],
          },
        },
      });
    }
    if (path.endsWith("/reject")) {
      rejectionBody = request.postDataJSON();
      attempts++;
      if (attempts === 1) {
        return route.fulfill({
          status: 400,
          json: {
            success: false,
            error: { message: "Campaign cannot be rejected yet." },
          },
        });
      }
      status = "Rejected";
      return route.fulfill({ json: { success: true, data: { id, status } } });
    }
    return route.fulfill({ status: 404 });
  });
  await page.addInitScript(() => {
    sessionStorage.setItem(
      "adrover-demo-admin-session",
      JSON.stringify({ email: "admin@example.com", accessToken: "test-token" }),
    );
  });
  await page.goto(`admin.html?section=ad&id=${id}`);
  await page.getByRole("button", { name: "Reject campaign" }).click();
  const dialog = page.getByRole("dialog", { name: "Reject campaign" });
  await dialog.getByLabel("Rejection reason").fill("Change the artwork");
  await dialog.getByLabel(/I confirm rejection/).check();
  await dialog.getByRole("button", { name: "Reject & refund" }).click();
  await expect(dialog.getByRole("alert")).toHaveText(
    "Campaign cannot be rejected yet.",
  );
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: "Reject & refund" }),
  ).toBeEnabled();
  await dialog.getByRole("button", { name: "Reject & refund" }).click();
  await expect(
    page.locator(".admin-campaign-details .campaign-status"),
  ).toHaveText("Rejected");
  expect(rejectionBody).toEqual({ rejectionReason: "Change the artwork" });
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("SuperAdmin creates accounts and opens a client account", async ({
  page,
}) => {
  const clientId = "67dcf5ce-bd0a-4359-9758-39053f041f73";
  let createdClient = false;
  let clientAttempts = 0;
  const accounts: unknown[] = [];
  let accessBody: unknown;
  await page.route("https://localhost:7100/api/client-access/**", async (route) => {
    const request = route.request();
    if (new URL(request.url()).pathname === `/api/client-access/${clientId}`) {
      accessBody = request.postDataJSON();
      expect(request.headers().authorization).toBe("Bearer test-superadmin-token");
      return route.fulfill({
        json: { success: true, data: {
          clientId, accessToken: "test-client-access-token", email: "client@example.test",
          fullName: "New Client", expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        } },
      });
    }
    return route.fulfill({ json: { success: true } });
  });
  await page.route("https://localhost:7100/api/admin/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === "/api/admin/accounts") {
      const body = request.postDataJSON();
      if (body.role === "Client" && clientAttempts++ === 0) {
        return route.fulfill({
          status: 409,
          json: { success: false, message: "An account with this email or phone already exists." },
        });
      }
      accounts.push(body);
      if (body.role === "Client") createdClient = true;
      return route.fulfill({
        json: {
          success: true,
          data: {
            id: body.role === "Client" ? clientId : "admin-id",
            role: body.role,
          },
        },
      });
    }
    if (path === "/api/admin/clients") {
      return route.fulfill({
        json: {
          success: true,
          data: {
            items: createdClient
              ? [
                  {
                    id: clientId,
                    name: "New Client",
                    email: "client@example.test",
                    campaigns: [],
                  },
                ]
              : [],
            total: createdClient ? 1 : 0,
          },
        },
      });
    }
    return route.fulfill({
      status: 404,
      json: { message: "Not available in this test" },
    });
  });
  await page.addInitScript(() => {
    sessionStorage.setItem(
      "adrover-demo-admin-session",
      JSON.stringify({
        email: "admin@example.test",
        accessToken: "test-superadmin-token",
      }),
    );
  });
  await page.goto("admin.html?section=clients");
  await page.locator("summary").filter({ hasText: "Create client" }).click();
  const clientForm = page.getByRole("form", { name: "Create client" });
  await clientForm.getByLabel("Full name").fill("New Client");
  await clientForm.getByLabel("Email").fill("client@example.test");
  await clientForm.getByLabel("Phone").fill("919000000003");
  await clientForm.getByLabel("Initial password").fill("StrongPass1!");
  await clientForm.getByRole("button", { name: "Create client" }).click();
  await expect(clientForm.getByRole("alert")).toContainText("already exists");
  await expect(page.locator(".admin-success")).toHaveCount(0);
  await clientForm.getByRole("button", { name: "Create client" }).click();
  await expect(page.locator(".admin-success")).toContainText(
    "Client account created",
  );
  await expect(clientForm.getByLabel("Initial password")).toHaveValue("");
  await page.getByRole("link", { name: "View client" }).click();
  await page.locator("summary").filter({ hasText: "Open client portal" }).click();
  const accessForm = page.getByRole("form", { name: "Open client portal" });
  await accessForm.getByLabel("Your admin password").fill("StrongPass1!");
  const popupPromise = page.waitForEvent("popup");
  await accessForm.getByRole("button", { name: "Open client portal" }).click();
  const clientPage = await popupPromise;
  await clientPage.waitForURL(/dashboard(?:\.html|\/)/);
  await expect(clientPage.getByRole("note").filter({ hasText: "Admin client access" })).toContainText("New Client");
  expect(accessBody).toEqual({ adminPassword: "StrongPass1!" });
  expect(await clientPage.evaluate(() => sessionStorage.getItem("adrover-demo-admin-session"))).toBeNull();
  expect(await page.evaluate(() => sessionStorage.getItem("adrover-demo-admin-session"))).not.toBeNull();
  await clientPage.close();

  await page.goto("admin.html");
  await page.locator("summary").filter({ hasText: "Create admin" }).click();
  const adminForm = page.getByRole("form", { name: "Create admin" });
  await adminForm.getByLabel("Full name").fill("New Admin");
  await adminForm.getByLabel("Email").fill("admin2@example.test");
  await adminForm.getByLabel("Phone").fill("919000000005");
  await adminForm.getByLabel("Initial password").fill("StrongPass1!");
  await adminForm.getByRole("button", { name: "Create admin" }).click();
  await expect(page.locator(".admin-success")).toContainText(
    "Admin account created",
  );
  await expect(adminForm.getByLabel("Initial password")).toHaveValue("");
  expect(accounts).toMatchObject([
    { role: "Client", email: "client@example.test" },
    { role: "SuperAdmin", email: "admin2@example.test" },
  ]);
});

test("admin client access creates a complete campaign and checks out", async ({ page }) => {
  const requests: string[] = [];
  let created: Record<string, unknown> | undefined;
  await page.addInitScript(() => {
    sessionStorage.setItem("adrover-client-token", "client-access-token");
    sessionStorage.setItem("adrover-demo-session", JSON.stringify({ email: "client@example.test" }));
    sessionStorage.setItem("adrover-client-access", JSON.stringify({
      email: "client@example.test", fullName: "Client", expiresAt: new Date(Date.now() + 900000).toISOString(),
    }));
    Object.defineProperty(HTMLMediaElement.prototype, "duration", { get: () => 15 });
    Object.defineProperty(HTMLVideoElement.prototype, "videoWidth", { get: () => 320 });
    Object.defineProperty(HTMLVideoElement.prototype, "videoHeight", { get: () => 180 });
    window.Razorpay = class {
      constructor(private options: { handler: (result: object) => void }) {}
      on() {}
      open() {
        this.options.handler({
          razorpay_order_id: "order_test", razorpay_payment_id: "payment_test", razorpay_signature: "signature_test",
        });
      }
    } as typeof window.Razorpay;
  });
  await page.route("https://localhost:7100/api/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === "POST") requests.push(path);
    if (path === "/api/Advertisements" && request.method() === "POST") {
      created = request.postDataJSON();
      return route.fulfill({ json: { success: true, data: { id: "client-ad-1" } } });
    }
    if (path === "/api/Payments/create-order")
      return route.fulfill({ json: { success: true, data: {
        orderId: "order_test", keyId: "rzp_test", amount: 2100, currency: "INR", status: "Pending",
      } } });
    if (path === "/api/Payments/verify")
      return route.fulfill({ json: { success: true, data: { status: "Completed" } } });
    return route.fulfill({ json: { success: true, data: {} } });
  });
  await page.goto("create-ad.html");
  await page.locator("#ad-name").fill("Client campaign");
  await page.locator("#ad-brand").fill("Client brand");
  await page.locator("#ad-description").fill("Campaign description");
  await page.locator("#target-area").fill("Hyderabad");
  const start = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
  await page.locator("#start-date").fill(start);
  await page.locator("#ad-banner").setInputFiles({ name: "banner.png", mimeType: "image/png", buffer: Buffer.from([1, 2, 3]) });
  const videoBytes = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 180;
    const stream = canvas.captureStream(10);
    const recorder = new MediaRecorder(stream, { mimeType: "video/mp4" });
    const chunks: Blob[] = [];
    const finished = new Promise<Blob>((resolve) => {
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onstop = () => resolve(new Blob(chunks, { type: "video/mp4" }));
    });
    recorder.start();
    for (let frame = 0; frame < 10; frame++) {
      canvas.getContext("2d")?.fillRect(0, 0, 320, 180);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    recorder.stop();
    const video = await finished;
    stream.getTracks().forEach((track) => track.stop());
    return Array.from(new Uint8Array(await video.arrayBuffer()));
  });
  await page.locator("#campaign-video").setInputFiles({ name: "video.mp4", mimeType: "video/mp4", buffer: Buffer.from(videoBytes) });
  await expect(page.locator(".video-playback-bar")).toContainText("15 seconds");
  await page.getByRole("button", { name: /^Continue/ }).click();
  await expect(page.getByText("Review your registration")).toBeVisible();
  await page.locator("#review-consent").check();
  await page.getByRole("button", { name: "Check payment/continue" }).click();
  await page.waitForURL(/view-ad(?:\.html|\/)\?id=client-ad-1/);
  expect(created).toMatchObject({
    name: "Client campaign", brand: "Client brand", targetPlays: 7000,
    assignedCabs: 10, approvalAmount: 2100,
  });
  expect(requests).toEqual([
    "/api/Advertisements",
    "/api/Advertisements/client-ad-1/upload-video",
    "/api/Advertisements/client-ad-1/upload-image",
    "/api/Payments/create-order",
    "/api/Payments/verify",
  ]);
});

test("a demo enquiry is visible to admin without changing draft downloads", async ({
  page,
}) => {
  await page.goto("contact.html");
  await page.getByLabel("Your name").fill("Demo Enquirer");
  await page.getByLabel("Business name").fill("New enquiry business");
  await page.getByLabel("Work email").fill("enquiry@example.com");
  await page
    .getByLabel("Campaign objective")
    .selectOption("Introduce my business");
  await page
    .getByLabel("Anything we should know")
    .fill("Please discuss a campaign next month.");
  await page.getByRole("button", { name: /Save enquiry for admin/ }).click();
  await expect(page.locator("#enquiry-status")).toContainText("Enquiry saved");
  await signInAdmin(page, "admin.html?section=enquiries");
  await page.getByLabel("Search enquiries").fill("New enquiry business");
  await expect(page.locator(".admin-enquiries tbody tr")).toHaveCount(1);
  await expect(page.locator(".admin-enquiries")).toContainText(
    "Please discuss a campaign next month.",
  );
  await page.reload();
  await page.getByLabel("Search enquiries").fill("enquiry@example.com");
  await expect(page.locator(".admin-enquiries tbody tr")).toHaveCount(1);
});

test("enquiry reply status and attributed notes persist for another admin sign-in", async ({
  page,
}) => {
  await signInAdmin(page, "admin.html?section=enquiries");
  await page.getByLabel("Search enquiries").fill("Morning Coffee");
  const row = page.locator(".admin-enquiries tbody tr");
  await expect(row.locator(".enquiry-reply-status")).toHaveText(
    "Awaiting reply",
  );
  await row.locator("summary").click();
  await row.getByLabel("Reply status").selectOption("Replied");
  await row
    .getByLabel("Internal note")
    .fill("Called client. Send revised pricing tomorrow.");
  await row.getByRole("button", { name: /Save follow-up/ }).click();
  await expect(row.locator(".enquiry-replied")).toHaveText("Replied");
  await expect(row.locator(".enquiry-note-list")).toContainText(
    "operations@example.com",
  );
  await expect(row.locator(".enquiry-note-list")).toContainText(
    "Called client.",
  );
  await page.locator(".portal-exit").click();
  await page.goto("admin-login.html");
  await page.getByLabel("Admin email").fill("second-admin@example.com");
  await page.getByLabel("Password", { exact: true }).fill("test-password");
  await page.getByRole("button", { name: /Sign in to admin portal/ }).click();
  await expect(page).toHaveURL(/admin\/$/);
  await page.goto("admin.html?section=enquiries");
  await page.getByLabel("Search enquiries").fill("Morning Coffee");
  await row.locator("summary").click();
  await expect(row.locator(".enquiry-note-list")).toContainText(
    "Called client.",
  );
  await row
    .getByLabel("Internal note")
    .fill("Sent revised quote. Waiting for confirmation.");
  await row.getByRole("button", { name: /Save follow-up/ }).click();
  await expect(row.locator(".enquiry-note-list li")).toHaveCount(2);
  await expect(row.locator(".enquiry-note-list")).toContainText(
    "second-admin@example.com",
  );
  await page.reload();
  await page.getByLabel("Search enquiries").fill("Morning Coffee");
  await row.locator("summary").click();
  await expect(row.locator(".enquiry-note-list li")).toHaveCount(2);
  await row.getByLabel("Reply status").selectOption("Awaiting reply");
  await row.getByRole("button", { name: /Save follow-up/ }).click();
  await expect(row.locator(".enquiry-awaiting")).toHaveText("Awaiting reply");
  await expect(row.locator(".enquiry-note-list li")).toHaveCount(2);
});

test("enquiry follow-up shows save errors and keeps the unsaved note", async ({
  page,
}) => {
  await signInAdmin(page, "admin.html?section=enquiries");
  await page.getByLabel("Search enquiries").fill("Morning Coffee");
  const row = page.locator(".admin-enquiries tbody tr");
  await row.locator("summary").click();
  await row.getByLabel("Internal note").fill("Do not lose this note.");
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error("Notes storage unavailable.");
    };
  });
  await row.getByRole("button", { name: /Save follow-up/ }).click();
  await expect(row.getByRole("alert")).toHaveText("Notes storage unavailable.");
  await expect(row.getByLabel("Internal note")).toHaveValue(
    "Do not lose this note.",
  );
  await expect(row.locator(".enquiry-note-list li")).toHaveCount(0);
});

test("corrupt admin data is surfaced explicitly", async ({ page }) => {
  await signInAdmin(page);
  await page.evaluate(() =>
    localStorage.setItem("adrover-demo-approvals", '{"broken":true}'),
  );
  await page.reload();
  await expect(page.getByRole("alert")).toHaveText(
    "Saved demo approvals could not be read.",
  );
  await expect(
    page.getByRole("button", { name: /Retry loading/ }),
  ).toBeVisible();
  await expect(page.locator(".dashboard-stat")).toHaveCount(0);
});
