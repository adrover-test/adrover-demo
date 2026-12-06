import { expect, test } from "@playwright/test";
import {
  calculate,
  campaignDescription,
  campaignQuery,
  isVehicleType,
  readCampaign,
  supportedTypes,
} from "../src/lib/campaign";

test("campaign estimate multiplies days and daily plays at 30 paise", () => {
  const result = calculate(20, 10, 2000, "Cabs");
  expect(result).toEqual({
    ok: true,
    estimate: {
      vehicles: 20,
      days: 10,
      dailyPlays: 2000,
      type: "Cabs",
      plays: 20_000,
      cost: 6_000,
    },
  });
  if (!result.ok) throw new Error("Expected a valid estimate");
  expect(campaignDescription(result.estimate)).toContain(
    "2,000 plays per day × 10 days = 20,000 estimated 30-second plays",
  );
  expect(campaignDescription(result.estimate)).toContain(
    "₹6,000 at ₹0.30 per play",
  );
  expect(readCampaign(`?${campaignQuery(result.estimate)}`)).toEqual(result);
});

test("daily plays must be at least 1,000 and in increments of 1,000", () => {
  expect(calculate(10, 7, 999, "Cabs")).toMatchObject({
    ok: false,
    error: expect.stringContaining("at least 1,000"),
  });
  expect(calculate(10, 7, 2500, "Cabs")).toMatchObject({
    ok: false,
    error: expect.stringContaining("multiples of 1,000"),
  });
  expect(calculate(10, 7, 2000, "Cabs")).toMatchObject({
    ok: true,
    estimate: { plays: 14000, cost: 4200 },
  });
  expect(calculate(10, 7, 2500, "Cabs", true)).toMatchObject({
    ok: true,
    estimate: { plays: 17500, cost: 5250 },
  });
  expect(readCampaign("?vehicles=10&days=7&dailyPlays=2500&type=Cabs")).toMatchObject({
    ok: true,
    estimate: { plays: 17500, cost: 5250 },
  });
});

test("cab is the only supported format", () => {
  expect(supportedTypes).toEqual(["Cabs"]);
  expect(isVehicleType("Cabs")).toBe(true);
  expect(isVehicleType("Buses")).toBe(false);
  expect(isVehicleType("Both")).toBe(false);
  expect(calculate(20, 10, 50, "Buses").ok).toBe(false);
  expect(calculate(20, 10, 50, "Both").ok).toBe(false);
  expect(
    readCampaign("?vehicles=20&days=10&dailyPlays=50&type=Buses"),
  ).toMatchObject({ ok: false });
});

test("rejects invalid numbers and unsafe estimates", () => {
  const invalid = [
    "",
    " ",
    "nope",
    "NaN",
    "Infinity",
    "0",
    "-1",
    "1.5",
    null,
    Number.MAX_SAFE_INTEGER + 1,
  ];
  for (const value of invalid) {
    expect(calculate(value, 10, 2000, "Cabs").ok).toBe(false);
    expect(calculate(20, value, 2000, "Cabs").ok).toBe(false);
    expect(calculate(20, 10, value, "Cabs").ok).toBe(false);
  }
  expect(calculate(10, 7, 9007199254740000, "Cabs")).toMatchObject({
    ok: false,
    error: expect.stringContaining("too large"),
  });
  expect(calculate(20, 10, 2000, "Train").ok).toBe(false);
});

test("reads only valid current campaign links", () => {
  expect(readCampaign("?unrelated=true")).toBeNull();
  expect(readCampaign("?vehicles=20")).toMatchObject({ ok: false });
  expect(readCampaign("?ads=1000")).toMatchObject({
    ok: false,
    error: expect.stringContaining("outdated"),
  });
});
