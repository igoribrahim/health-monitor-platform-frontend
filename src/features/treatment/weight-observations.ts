import type { Period, WeightTrend } from "@/lib/contracts";
import { expandDecimal } from "@/lib/decimal";
import { validDate } from "./presentation";

type Point = WeightTrend["points"][number];
function usable(point: Point): boolean {
  return validDate(point.timestamp.slice(0,10)) && Number.isFinite(Date.parse(point.timestamp))
    && point.unit === "kg" && point.value !== null && expandDecimal(point.value) !== null;
}
export function observationBounds(points: Point[]): {initial:string|null;latest:string|null} {
  const observed = points.filter(usable).sort((a,b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  if (!observed.length || new Set(observed.map(p => p.source)).size !== 1) return {initial:null,latest:null};
  return {initial:observed[0].value,latest:observed.at(-1)!.value};
}
function decimal(integer: bigint, scale: number): string {
  const sign = integer < 0n ? "-" : "";
  const digits = (integer < 0n ? -integer : integer).toString().padStart(scale + 1,"0");
  if (!scale) return sign + digits;
  return (sign + digits.slice(0,-scale) + "." + digits.slice(-scale)).replace(/0+$/,"").replace(/\.$/,"");
}
/** Derive demo summaries from existing observations, never assessment replacements. */
export function weightWindow(input: Point[], period: Period): WeightTrend {
  const from_at = period.from+"T00:00:00Z", to_at = period.to+"T00:00:00Z";
  const points = input.filter(p => validDate(p.timestamp.slice(0,10)) && Date.parse(p.timestamp) >= Date.parse(from_at) && Date.parse(p.timestamp) < Date.parse(to_at))
    .sort((a,b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const result: WeightTrend = {from_at,to_at,unit:"kg",count:points.length,points,status:points.length ? "insufficient_data" : "missing",change_kg:null,change_percent:null,limitations:[]};
  if (!points.length) return result;
  if (new Set(points.map(p => p.source)).size > 1) {
    result.status = "ambiguous_sources"; result.limitations = ["multiple_source_identities"]; return result;
  }
  if (!points.every(usable)) {result.limitations = ["unusable_normalized_value"]; return result;}
  if (points.length < 2 || Date.parse(points[0].timestamp) === Date.parse(points.at(-1)!.timestamp)) {
    result.limitations = ["insufficient_distinct_times"]; return result;
  }
  const first = expandDecimal(points[0].value!)!, last = expandDecimal(points.at(-1)!.value!)!;
  const scale = Math.max(first.split(".")[1]?.length ?? 0,last.split(".")[1]?.length ?? 0);
  const scaled = (value: string) => {
    const [whole,fraction = ""] = value.split(".");
    return BigInt(whole+fraction.padEnd(scale,"0"));
  };
  const initial = scaled(first), change = scaled(last) - initial;
  result.status = "available";
  result.change_kg = decimal(change,scale);
  result.change_percent = initial === 0n ? null : decimal(change * 100n * 10n**12n / initial,12);
  if (initial === 0n) result.limitations = ["zero_baseline_percent_undefined"];
  return result;
}
