import { expect, it } from "vitest";
import { demoPeriod } from "@/features/analytics/demo";
import { observationBounds, weightWindow } from "@/features/treatment/weight-observations";
import type { WeightTrend } from "@/lib/contracts";
const point = (date:string,value:string|null,source="Synthetic"): WeightTrend["points"][number] => ({timestamp:date+"T12:00:00Z",end_at:date+"T12:00:00Z",value,source,unit:"kg"});
it("extends the demo period without extending or replacing Apple Health measurements", () => {
  const original = demoPeriod("weight",{from:"2026-09-01",to:"2026-10-01"});
  const extended = demoPeriod("weight",{from:"2026-08-28",to:"2026-10-31"});
  expect(original.ok && extended.ok && extended.data.points).toEqual(original.ok ? original.data.points : []);
  expect(demoPeriod("weight",{from:"2026-10-01",to:"2026-10-31"})).toMatchObject({ok:true,data:{count:0,change_kg:null,change_percent:null}});
});
it("uses exact decimal observations, valid instants and a single source for changes", () => {
  const period = {from:"2026-09-01",to:"2026-10-01"};
  const result = weightWindow([point("2026-09-20","98"),point("2026-09-01","100"),point("2026-02-30","1")],period);
  expect(result.change_kg).toBe("-2");
  expect(result.change_percent).toBe("-2");
  expect(observationBounds(result.points)).toEqual({initial:"100",latest:"98"});
  expect(weightWindow([point("2026-09-01","100"),point("2026-09-20","98","Other")],period).change_kg).toBeNull();
  expect(weightWindow([point("2026-09-01","0"),point("2026-09-20","98")],period).change_percent).toBeNull();
});
it("does not turn a missing or single observation into a variation", () => {
  expect(observationBounds([point("2026-02-30","10"),point("2026-09-01",null)])).toEqual({initial:null,latest:null});
  expect(weightWindow([point("2026-09-01","100")],{from:"2026-09-01",to:"2026-10-01"}).change_percent).toBeNull();
});
