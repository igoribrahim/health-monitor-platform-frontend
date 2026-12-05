import { expect, it } from "vitest";
import { formatPercent, periodFromLatest } from "@/lib/presentation";

it("rounds weight percentages to two places without losing original precision", () => {
  expect(formatPercent("-2.162162162162")).toBe("−2,16");
  expect(formatPercent("1.999999999999")).toBe("2");
  expect(formatPercent("-0.00000001")).toBe("0");
  expect(formatPercent(null)).toBe("Sem registro");
});
it("selects the latest observed UTC day and preceding 30 days", () => {
  expect(periodFromLatest("2025-12-15T23:30:00-03:00")).toEqual({from: "2025-11-17", to: "2025-12-17"});
  expect(periodFromLatest(null)).toBeNull();
});
