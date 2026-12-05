import "server-only";
import { timelineSchema, type TreatmentPeriod } from "@/features/treatment/timeline-contract";
import type { z } from "zod";
import type { Period, PortalError, Result } from "./contracts";
import { readPeriod } from "./presentation";
import {
  activitySchema, heartSchema, sleepSchema, stepsSourceSchema,
  qualitySchema,
  summarySchema,
  weightSchema,
} from "./validation";

type Config = { baseUrl: string; token?: string; cookie?: string; patient?: string };
export function errorForStatus(status: number): PortalError {
  if (status === 401 || status === 403)
    return {
      kind: "unauthorized",
      message:
        "Acesso não autorizado. Verifique a configuração da integração no servidor.",
    };
  if (status === 413)
    return {
      kind: "too_large",
      message:
        "Há registros demais neste período. Selecione um intervalo menor.",
    };
  if (status === 422 || status === 400)
    return {
      kind: "invalid_period",
      message:
        "O período informado não foi aceito. Revise as datas e tente novamente.",
    };
  return {
    kind: "unavailable",
    message:
      "Não foi possível consultar os registros. Tente novamente mais tarde.",
  };
}
export function createApiClient(config: Config, fetcher: typeof fetch = fetch) {
  async function request<T>(
    path: string,
    schema: z.ZodType<T>,
    period?: Period,
  ): Promise<Result<T>> {
    try {
      const base = new URL(config.baseUrl);
      if (
        !["http:", "https:"].includes(base.protocol) ||
        (!config.token && base.protocol === "http:" && !["localhost","127.0.0.1","[::1]"].includes(base.hostname)) ||
        base.username ||
        base.password ||
        base.pathname !== "/" ||
        base.search ||
        base.hash ||
        (config.token ? config.token.length < 32 : !/^[A-Za-z0-9_-]{32,100}$/.test(config.cookie ?? ""))
      )
        return {
          ok: false,
          error: {
            kind: "configuration",
            message:
              "A integração com a API não está configurada corretamente.",
          },
        };
      const url = new URL(path, base);
      if (period) {
        const checked = readPeriod(period);
        if (!checked.ok) return checked;
        url.searchParams.set("from", period.from);
        url.searchParams.set("to", period.to);
      }
      const response = await fetcher(url.toString(), {
        headers: {
          ...(config.token ? {Authorization: `Bearer ${config.token}`} : {Cookie:`__Host-healthsync-session=${config.cookie}`}),
          ...(config.patient && /^[a-f0-9-]{36}$/i.test(config.patient) ? {"X-HealthSync-Patient":config.patient} : {}),
          Accept: "application/json",
        },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok)
        return { ok: false, error: errorForStatus(response.status) };
      const parsed = schema.safeParse(await response.json());
      return parsed.success
        ? { ok: true, data: parsed.data }
        : {
            ok: false,
            error: {
              kind: "invalid_response",
              message:
                "A API retornou dados em um formato inesperado. Tente novamente mais tarde.",
            },
          };
    } catch {
      return {
        ok: false,
        error: {
          kind: "unavailable",
          message:
            "Não foi possível consultar os registros. Tente novamente mais tarde.",
        },
      };
    }
  }
  // These fixed routes are the complete client surface. No arbitrary proxy exists.
  return {
    treatment: (period: TreatmentPeriod, asOf?: string) => request(`/api/v1/patients/me/treatment-timeline?${new URLSearchParams({period,...(asOf ? {as_of:asOf} : {})})}`, timelineSchema),
    summary: () => request("/api/v1/patients/me/health-summary", summarySchema),
    weight: (period: Period) =>
      request("/api/v1/patients/me/weight-trend", weightSchema, period),
    activity: (period: Period) =>
      request("/api/v1/patients/me/activity-summary", activitySchema, period),
    heart: (period: Period) => request("/api/v1/patients/me/heart-rate-trend", heartSchema, period),
    restingHeart: (period: Period) => request("/api/v1/patients/me/resting-heart-rate-trend", heartSchema, period),
    sleep: (period: Period) => request("/api/v1/patients/me/sleep-nights", sleepSchema, period),
    stepsBySource: (period: Period) => request("/api/v1/patients/me/steps-by-source", stepsSourceSchema, period),
    quality: () => request("/api/v1/patients/me/data-quality", qualitySchema),
  };
}
