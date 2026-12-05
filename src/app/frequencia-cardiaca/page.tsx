import { getHeartTrend, portalMode } from "@/lib/data";
import { selectedPeriod } from "@/lib/period";
import { defaultPeriod } from "@/lib/presentation";
import { ContextNote, ErrorState, PageHeader, PeriodFilter } from "@/components/analytics-ui";
import { ClinicalChart } from "@/components/clinical-chart";
export default async function HeartPage({searchParams}: {searchParams: Promise<Record<string,string | string[] | undefined>>}) {
  const period = await selectedPeriod(await searchParams, "heart_rate");
  const results = period.ok ? await Promise.all([getHeartTrend(period.data),getHeartTrend(period.data,true)]) : [period];
  return <><PageHeader title="Frequência cardíaca" description="Média, mínima e máxima das amostras observadas por dia e fonte." /><PeriodFilter period={period.ok ? period.data : defaultPeriod} demo={portalMode() === "demo"} />
  {results.map((result,index) => !result.ok ? <ErrorState key={index} error={result.error} /> : period.ok && <div key={index}>
    <ClinicalChart title={index === 0 ? "Frequência cardíaca observada" : "Frequência cardíaca em repouso"} unit="bpm" from={period.data.from} to={period.data.to} labels={["Média", "Mínima", "Máxima"]} series={result.data.series.map(s => ({key:s.source_key,source:s.source,points:s.points.map(p => ({date:p.date,values:[p.mean,p.minimum,p.maximum]}))}))} />
    <details><summary>Quantidade de amostras por fonte e dia</summary>{result.data.series.map((s,index) => <div key={s.source_key}><h3>{s.source} · identidade {index+1}</h3>{s.points.map(p => <p key={p.date}>{p.date} · {p.count} válidas · {p.rejected} não utilizáveis</p>)}</div>)}</details>
  </div>)}
  <ContextNote>Média aritmética das amostras, não média contínua nem ponderada pelo tempo. Dias parciais usam apenas amostras dentro do filtro. Fontes/dispositivos não são combinados. Não há sessões de exercício persistidas: frequência durante treinos indisponível, sem inferência por batimentos elevados.</ContextNote></>;
}
