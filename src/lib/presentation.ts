import { expandDecimal } from "./decimal";
import type { Availability, Period, Result, WeightTrend } from "./contracts";

export const defaultPeriod: Period = { from: "2026-09-01", to: "2026-10-01" };
export const statusLabels: Record<Availability, string> = {
  available: "Disponível",
  missing: "Ausente",
  stale: "Desatualizado",
  ambiguous_sources: "Fontes ambíguas",
  insufficient_data: "Dados insuficientes",
};
export const metricLabels: Record<string, string> = {
  weight: "Peso",
  steps: "Passos",
  sleep: "Sono",
  heart_rate: "Frequência cardíaca",
  resting_heart_rate: "Frequência em repouso",
  dietary_energy: "Energia alimentar",
  protein: "Proteínas",
  carbohydrates: "Carboidratos",
  fat: "Gorduras",
};
export function formatDecimal(value: string | null | undefined): string {
  if (value == null) return "Sem registro";
  const expanded = expandDecimal(value);
  if (expanded === null) return "Indisponível";
  const [integer, fraction = ""] = expanded.split(".");
  const negative = integer.startsWith("-");
  const grouped = integer
    .replace("-", "")
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const decimals = fraction.replace(/0+$/, "");
  return `${negative ? "−" : ""}${grouped}${decimals ? "," + decimals : ""}`;
}
export function formatDate(
  value: string | null | undefined,
  includeTime = false,
): string {
  if (!value) return "Sem registro";
  const date = new Date(value.length === 10 ? value + "T00:00:00Z" : value);
  if (!Number.isFinite(date.getTime())) return "Data indisponível";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}
export function readPeriod(
  params: Record<string, string | string[] | undefined>,
): Result<Period> {
  const error: Result<Period> = {
    ok: false,
    error: {
      kind: "invalid_period",
      message:
        "Informe um período válido, com início anterior ao fim e até 366 dias. A data final é exclusiva.",
    },
  };
  if (Object.keys(params).some((key) => !["from", "to"].includes(key)))
    return error;
  if (!Object.keys(params).length) return { ok: true, data: defaultPeriod };
  const { from, to } = params;
  if (typeof from !== "string" || typeof to !== "string") return error;
  const valid = (v: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    Number.isFinite(Date.parse(v + "T00:00:00Z")) &&
    new Date(v + "T00:00:00Z").toISOString().slice(0, 10) === v;
  if (!valid(from) || !valid(to)) return error;
  const days =
    (Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) /
    86400000;
  return days > 0 && days <= 366 ? { ok: true, data: { from, to } } : error;
}
export function sleepLabel(value: string | null | undefined): string {
  if (value == null) return "Sem registro";
  const names: Record<string, string> = {
    InBed: "Na cama",
    Asleep: "Adormecido",
    AsleepUnspecified: "Sono não especificado",
    Awake: "Acordado",
    AsleepCore: "Sono essencial",
    AsleepDeep: "Sono profundo",
    AsleepREM: "Sono REM",
  };
  const short = value.replace("HKCategoryValueSleepAnalysis", "");
  const numeric: Record<string, string> = {
    "0": "Na cama",
    "1": "Adormecido",
    "2": "Acordado",
    "3": "Sono essencial",
    "4": "Sono profundo",
    "5": "Sono REM",
  };
  return names[short] ?? numeric[value] ?? "Categoria de sono registrada";
}
export const limitationLabels: Record<string, string> = {
  older_than_30_days: "Registro com mais de 30 dias na referência da API.",
  multiple_source_identities:
    "Há fontes ou dispositivos diferentes; os registros não foram somados.",
  partial_query_day: "O período inclui apenas parte deste dia.",
  cross_day_interval:
    "O registro atravessa a meia-noite e não pode ser dividido automaticamente.",
  overlapping_intervals:
    "Existem intervalos sobrepostos; não há total diário confiável.",
  interval_gaps: "Há lacunas entre os intervalos registrados.",
  zero_duration_interval:
    "Os registros não comprovam duração de acompanhamento.",
  unusable_normalized_value: "Não há valor normalizado utilizável.",
  unusable_value_or_future_timestamp:
    "Valor indisponível ou data futura em relação à avaliação da API.",
  insufficient_distinct_times:
    "São necessárias medições em momentos distintos para informar variação.",
  zero_baseline_percent_undefined:
    "A variação percentual não está definida para um valor inicial zero.",
  record_start_day_gaps:
    "Há dias sem início de registros no intervalo observado.",
  record_days_do_not_prove_continuous_coverage:
    "Dias com registros não comprovam uso contínuo do dispositivo.",
  intervals_not_reconciled:
    "Os intervalos de passos não foram reconciliados entre dispositivos.",
};
export function limitationLabel(code: string) {
  return limitationLabels[code] ?? "Limitação técnica informada pela API.";
}
export function chartPoints(points: WeightTrend["points"]) {
  return points.map((point) => ({
    timestamp: Date.parse(point.timestamp),
    value: point.value === null ? null : Number(point.value),
    original: point.value,
    source: point.source,
  }));
}


export function formatPercent(value: string | null | undefined): string {
  if (value == null) return formatDecimal(value);
  const expanded = expandDecimal(value);
  if (expanded === null) return "Indisponível";
  const negative = expanded.startsWith("-");
  const [whole, fraction = ""] = expanded.replace(/^-/, "").split(".");
  let cents = BigInt(whole) * 100n + BigInt((fraction + "00").slice(0, 2));
  if (Number(fraction[2] ?? "0") >= 5) cents += 1n;
  return formatDecimal(`${negative && cents !== 0n ? "-" : ""}${cents / 100n}.${String(cents % 100n).padStart(2, "0")}`);
}

export function periodFromLatest(value: string | null | undefined): Period | null {
  if (!value) return null;
  const instant = new Date(value);
  if (!Number.isFinite(instant.getTime())) return null;
  const end = new Date(Date.UTC(instant.getUTCFullYear(), instant.getUTCMonth(), instant.getUTCDate() + 1));
  return { from: new Date(end.getTime() - 30 * 86400000).toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}
