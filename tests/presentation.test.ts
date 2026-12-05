import { describe, expect, it } from "vitest";
import {
  formatDecimal,
  formatDate,
  readPeriod,
  statusLabels,
  sleepLabel,
  chartPoints,
} from "@/lib/presentation";

describe("presentation rules", () => {
  it("keeps missing data distinct from a genuine zero", () => {
    expect(formatDecimal(null)).toBe("Sem registro");
    expect(formatDecimal("0.000000000000")).toBe("0");
  });
  it("does not lose decimal precision", () => {
    expect(formatDecimal("72.400000000001")).toBe("72,400000000001");
    expect(formatDecimal("123456789012345678.123456789012")).toBe(
      "123.456.789.012.345.678,123456789012",
    );
    expect(formatDecimal("-1.600000000000")).toBe("−1,6");
  });
  it("renders dates explicitly in UTC", () => {
    expect(formatDate("2026-09-01T23:00:00-03:00")).toContain("02/09/2026");
    expect(formatDate(null)).toBe("Sem registro");
  });
  it("validates real dates, exclusive bounds and duplicate parameters", () => {
    for (const params of [
      { from: "2026-02-30", to: "2026-03-01" },
      { from: "2026-09-02", to: "2026-09-01" },
      { from: ["2026-09-01", "2026-09-02"], to: "2026-09-03" },
      { from: "2026-01-01", to: "2028-01-01" },
      { patient_id: "synthetic" },
    ])
      expect(readPeriod(params).ok).toBe(false);
    expect(readPeriod({ from: "2026-09-01", to: "2026-10-01" }).ok).toBe(true);
  });
  it("provides explicit status and category labels", () => {
    expect(statusLabels.ambiguous_sources).toBe("Fontes ambíguas");
    expect(statusLabels.stale).toBe("Desatualizado");
    expect(sleepLabel("HKCategoryValueSleepAnalysisAsleepCore")).toBe(
      "Sono essencial",
    );
  });
  it("preserves missing points and original decimals for chart tooltips", () => {
    const points = chartPoints([
      {
        timestamp: "2026-09-01T12:00:00Z",
        end_at: "2026-09-01T12:00:00Z",
        source: "Synthetic",
        unit: "kg",
        value: null,
      },
      {
        timestamp: "2026-09-02T12:00:00Z",
        end_at: "2026-09-02T12:00:00Z",
        source: "Synthetic",
        unit: "kg",
        value: "72.400000000001",
      },
    ]);
    expect(points[0].value).toBeNull();
    expect(points[1].original).toBe("72.400000000001");
  });
});

it("preserves exact API decimals including PostgreSQL scientific zero", () => {
  expect(formatDecimal("0E-12")).toBe("0");
  expect(formatDecimal("1E-12")).toBe("0,000000000001");
  expect(formatDecimal("-1.234E+3")).toBe("−1.234");
  expect(formatDecimal("1E+99999999")).toBe("Indisponível");
});
