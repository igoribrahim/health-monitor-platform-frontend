import { afterEach, expect, it, vi } from "vitest";
import { selectedPeriod } from "@/lib/period";
vi.mock("@/lib/data", () => ({portalMode: () => "api", getDataQuality: async () => ({ok:true,data:{metrics:[{metric:"heart_rate",last_at:null},{metric:"resting_heart_rate",last_at:"2025-12-15T12:00:00Z"}]}})}));
afterEach(() => vi.useRealTimers());
it("uses available resting samples when ordinary heart rate is absent", async () => {
  expect(await selectedPeriod({}, "heart_rate")).toEqual({ok:true,data:{from:"2025-11-16",to:"2025-12-16"}});
});
