import { getSleepNights, portalMode } from "@/lib/data";
import { selectedPeriod } from "@/lib/period";
import { defaultPeriod } from "@/lib/presentation";
import { ContextNote, ErrorState, PageHeader, PeriodFilter } from "@/components/analytics-ui";
import { ClinicalChart } from "@/components/clinical-chart";
export default async function SleepPage({searchParams}: {searchParams: Promise<Record<string,string | string[] | undefined>>}) {
  const period = await selectedPeriod(await searchParams, "sleep");
  const result = period.ok ? await getSleepNights(period.data) : period;
  return <><PageHeader title="Sono registrado" description="Duração observada e estágios por fonte, sem estimar intervalos ausentes." /><PeriodFilter period={period.ok ? period.data : defaultPeriod} demo={portalMode() === "demo"} />
  {!result.ok || !period.ok ? <ErrorState error={!result.ok ? result.error : {kind:"invalid_period",message:"Período inválido."}} /> : <>
    <ClinicalChart title="Duração de sono observada" unit="h" from={period.data.from} to={period.data.to} labels={["Adormecido"]} series={result.data.series.map(s => ({key:s.source_key,source:s.source,points:s.points.map(p => ({date:p.date,values:[p.asleep_hours ?? null]}))}))} />
    <ClinicalChart title="Estágios de sono observados" unit="h" from={period.data.from} to={period.data.to} labels={["Essencial", "Profundo", "REM"]} stacked series={result.data.series.filter(s => s.points.some(p => p.core_hours != null)).map(s => ({key:s.source_key,source:s.source,points:s.points.map(p => ({date:p.date,values:[p.core_hours ?? null,p.deep_hours ?? null,p.rem_hours ?? null]}))}))} />
    <div className="sample-note">{[...new Set(result.data.series.flatMap(s => s.points.flatMap(p => p.limitations ?? [])))].map(code => <p key={code}>{sleepLimitations[code] ?? "Limitação técnica de registro."}</p>)}</div>
  </>}
  <ContextNote>Noite = meio-dia a meio-dia UTC, identificada pela data final. Pode incluir cochilos. Tempo na cama não é tempo de sono. Intervalos da mesma categoria são unidos; fontes não são somadas. Estágios ausentes ou conflitantes não são inventados. O primeiro/último intervalo do filtro pode cortar uma noite.</ContextNote></>;
}
const sleepLimitations: Record<string,string> = {overlapping_categories:"Categorias sobrepostas: duração e estágios indisponíveis nessa noite.", stages_unavailable_or_incomplete:"Estágios ausentes ou sem cobertura de todo o sono registrado.", no_asleep_intervals:"Há registros sem intervalos identificados como sono.", unknown_sleep_category:"Categoria de sono não reconhecida.", partial_query_night:"Noite cortada pelo filtro: duração não apresentada.", recorded_intervals_do_not_prove_complete_night:"Intervalos registrados não comprovam acompanhamento da noite inteira."};
