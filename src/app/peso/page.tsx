import type { Metadata } from "next";
import { TreatmentTimelineChart, TreatmentPeriodFilter } from "@/components/treatment-timeline-chart";
import { treatmentPeriods, type TreatmentPeriod } from "@/features/treatment/timeline-contract";
import { selectedPeriod } from "@/lib/period";
import { getTreatmentTimeline, getWeightTrend, portalMode } from "@/lib/data";
import { defaultPeriod } from "@/lib/presentation";
import { ErrorState, PageHeader, PeriodFilter } from "@/components/analytics-ui";
import { BodyEvolution } from "@/components/body-evolution";
import { treatmentDemoPeriod } from "@/features/treatment/fixture";

export const metadata: Metadata = { title: "Evolução do peso" };
type Props = {searchParams:Promise<Record<string,string|string[]|undefined>>};
export default async function WeightPage({searchParams}:Props) {
  const params = await searchParams;
  const demo = portalMode() === "demo";
  if (!demo) {
    const periodValue=params.period ?? "30d";
    const asOf=typeof params.as_of === "string" ? params.as_of : undefined;
    const valid=typeof periodValue === "string" && treatmentPeriods.includes(periodValue as TreatmentPeriod) && (!params.as_of || (typeof params.as_of === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.as_of)));
    const treatmentPeriod=valid ? periodValue as TreatmentPeriod : "30d";
    const result=valid ? await getTreatmentTimeline(treatmentPeriod,asOf) : {ok:false as const,error:{kind:"invalid_period" as const,message:"Período inválido."}};
    return <div className="weight-page"><PageHeader title="Evolução do peso" description="Evolução corporal e acompanhamento do tratamento." /><TreatmentPeriodFilter period={treatmentPeriod} asOf={asOf ?? new Date().toISOString().slice(0,10)} />{result.ok ? <TreatmentTimelineChart data={result.data} /> : <ErrorState error={result.error} />}</div>;
  }
  const period = demo && !Object.keys(params).length
    ? {ok:true as const,data:treatmentDemoPeriod}
    : await selectedPeriod(params,"weight");
  const result = period.ok ? await getWeightTrend(period.data) : period;
  return <div className="weight-page">
    <PageHeader title="Evolução do peso" description="Evolução corporal e acompanhamento do tratamento." />
    <PeriodFilter period={period.ok ? period.data : defaultPeriod} demo={demo} demoRange={treatmentDemoPeriod} />
    <p className="provenance-notice">{demo ? "Dados demonstrativos de diferentes origens. Avaliações corporais, medições do Apple Saúde e aplicações relatadas são apresentadas separadamente. Métodos não confirmados; doses não verificadas documentalmente." : "As origens permanecem separadas. Avaliações corporais e tratamento não estão integrados à API nesta POC."}</p>
    {!period.ok ? <ErrorState error={period.error} /> : <BodyEvolution key={`${period.data.from}:${period.data.to}`} demo={demo} period={period.data} apple={result} />}
  </div>;
}
