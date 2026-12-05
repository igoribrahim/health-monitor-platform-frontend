import { expect, it, vi } from "vitest";
import { createApiClient } from "@/lib/api-client";
import { timelineSchema, treatmentPeriods } from "@/features/treatment/timeline-contract";
const payload={measurements:[],administrations:[],dose_changes:[],phases:[],metadata:{period:"all",as_of:"2026-01-30",from_date:null,timezone:"UTC",sources:[],measurement_count:0,administration_count:0,first_measurement_at:null,last_measurement_at:null,limitations:[]}};
it.each(treatmentPeriods)("forwards %s and as_of without changing date semantics",async period=>{
  const fetcher=vi.fn().mockResolvedValue(Response.json(payload));
  const result=await createApiClient({baseUrl:"http://127.0.0.1:8000",cookie:"s".repeat(43)},fetcher).treatment(period,"2026-01-30");
  expect(result.ok).toBe(true);
  const url=new URL(fetcher.mock.calls[0][0]);
  expect(url.pathname).toBe("/api/v1/patients/me/treatment-timeline");
  expect(url.searchParams.get("period")).toBe(period);
  expect(url.searchParams.get("as_of")).toBe("2026-01-30");
  expect(fetcher.mock.calls[0][1]).toMatchObject({cache:"no-store",redirect:"error",headers:{Cookie:`__Host-healthsync-session=${"s".repeat(43)}`}});
});
it("validates the timeline contract and rejects private error payloads",async()=>{
  expect(timelineSchema.safeParse(payload).success).toBe(true);
  const fetcher=vi.fn().mockResolvedValue(Response.json({private:"synthetic canary"}));
  const result=await createApiClient({baseUrl:"http://127.0.0.1:8000",cookie:"s".repeat(43)},fetcher).treatment("all");
  expect(result.ok?null:result.error.kind).toBe("invalid_response");
  expect(JSON.stringify(result)).not.toContain("canary");
});
it("preserves authorization failures instead of substituting data",async()=>{
  const fetcher=vi.fn().mockResolvedValue(new Response(null,{status:403}));
  const result=await createApiClient({baseUrl:"http://127.0.0.1:8000",cookie:"s".repeat(43)},fetcher).treatment("all");
  expect(result.ok?null:result.error.kind).toBe("unauthorized");
});
