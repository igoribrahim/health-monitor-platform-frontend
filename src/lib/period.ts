import "server-only";
import { getDataQuality, portalMode } from "./data";
import { defaultPeriod, periodFromLatest, readPeriod } from "./presentation";
import type { Period, Result } from "./contracts";

export async function selectedPeriod(params: Record<string, string | string[] | undefined>, metric: string): Promise<Result<Period>> {
  if (Object.keys(params).length || portalMode() === "demo") return readPeriod(params);
  const quality = await getDataQuality();
  if (!quality.ok) return quality;
  const metrics = metric === "heart_rate" ? ["heart_rate", "resting_heart_rate"] : [metric];
  const latest = quality.data.metrics
    .filter(item => metrics.includes(item.metric) && item.last_at)
    .map(item => item.last_at!)
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
  const period = periodFromLatest(latest);
  // Empty metrics use an explicit current UTC window, never a hidden demo period.
  return {ok: true, data: period ?? periodFromLatest(new Date().toISOString()) ?? defaultPeriod};
}
