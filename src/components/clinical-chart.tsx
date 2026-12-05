"use client";
import { useId, useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDate, formatDecimal } from "@/lib/presentation";
import { Card } from "./ui/card";
export type ChartSeries = {key: string; source: string; points: {date: string; values: (string | null)[]}[]};
export function ClinicalChart({title, unit, from, to, labels, series, stacked = false, discrete = false, compact = false}: {title: string; unit: string; from: string; to: string; labels: string[]; series: ChartSeries[]; stacked?: boolean; discrete?: boolean; compact?: boolean}) {
  const id = useId();
  const Heading = compact ? "h3" : "h2";
  const [selected, setSelected] = useState(series[0]?.key ?? "");
  const current = series.find(s => s.key === selected) ?? series[0];
  const rows: {date: string; [key: string]: string | number | null}[] = [];
  for (let instant = Date.parse(from); instant < Date.parse(to); instant += 86400000) {
    const date = new Date(instant).toISOString().slice(0, 10);
    const point = current?.points.find(p => p.date === date);
    if (discrete && !point) continue;
    const row: typeof rows[number] = {date};
    labels.forEach((_, index) => { const value = point?.values[index] ?? null; row[`exact${index}`] = value; row[`v${index}`] = value === null ? null : Number(value); });
    rows.push(row);
  }
  const hasValues = rows.some(row => labels.some((_, index) => row[`v${index}`] !== null));
  const colors = ["#159c90", "#3568b0", "#9a57a5"];
  return <Card className={compact ? "clinical-panel compact-chart" : "activity-panel"}>
    <div className="panel-heading"><div><Heading>{title}</Heading><p>{compact ? `Pontos registrados · ${unit}` : `${formatDate(from)} – ${formatDate(to)} · UTC · fim exclusivo · ${unit}`}</p></div></div>
    {!current ? <p>Nenhum registro neste período</p> : <>
      {!compact && <><label htmlFor={id}>Fonte / dispositivo</label>{" "}
      <select id={id} value={current.key} onChange={event => setSelected(event.target.value)}>{series.map((s, index) => <option key={s.key} value={s.key}>{s.source} · identidade {index + 1}</option>)}</select>
      <p className="sample-note">{discrete ? "Pontos nas datas das avaliações; sem linhas, interpolação ou equivalência presumida entre métodos." : "Uma identidade por vez. Linhas ligam apenas dias consecutivos com registros; lacunas permanecem vazias."}</p></>}
      {!hasValues && <p role="status">Sem valores utilizáveis para esta fonte no período</p>}
      <div className="weight-chart" role="img" aria-label={`${title}, ${unit}. Valores exatos na tabela.`}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{width:720,height:270}}><ComposedChart data={rows} accessibilityLayer margin={{top:20,right:18,left:0,bottom:8}}>
          <CartesianGrid strokeDasharray="3 5" vertical={false} />
          <XAxis dataKey="date" tickFormatter={value => formatDate(String(value))} minTickGap={36} tick={{fontSize:11}} />
          <YAxis width={55} domain={[0,"auto"]} tick={{fontSize:11}} />
          <Tooltip formatter={(value, name) => [formatDecimal(String(value)) + " " + unit, String(name)]} labelFormatter={label => formatDate(String(label)) + " · UTC"} />
          <Legend />
          {labels.map((label,index) => stacked ? <Bar key={label} dataKey={`v${index}`} name={label} stackId="stages" fill={colors[index % colors.length]} isAnimationActive={false} /> : <Line key={label} dataKey={`v${index}`} name={label} stroke={discrete ? "transparent" : colors[index % colors.length]} type="linear" connectNulls={false} dot={{r:4, fill:colors[index % colors.length]}} isAnimationActive={false} />)}
        </ComposedChart></ResponsiveContainer>
      </div>
      {!compact && <details><summary>Valores registrados · {unit}</summary><div className="table-scroll"><table><caption>{title} · {current.source} · UTC</caption><thead><tr><th>Dia</th>{labels.map(label => <th key={label}>{label} ({unit})</th>)}</tr></thead><tbody>{rows.map(row => <tr key={row.date}><td>{formatDate(row.date)}</td>{labels.map((label,index) => <td key={label}>{formatDecimal(row[`exact${index}`] as string | null)}</td>)}</tr>)}</tbody></table></div></details>}
    </>}
  </Card>;
}
