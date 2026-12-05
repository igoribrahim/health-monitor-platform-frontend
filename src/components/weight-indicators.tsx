import { formatDecimal, formatPercent } from "@/lib/presentation";

export type WeightSummary = {initial:string|null;latest:string|null;changeKg:string|null;changePercent:string|null};
export function WeightIndicators({summary,compact = false}: {summary:WeightSummary;compact?:boolean}) {
  const change = summary.changeKg === null ? null : formatDecimal(summary.changeKg);
  return <dl className={compact ? "weight-indicators inline" : "weight-indicators"}>
    <div><dt>Peso inicial</dt><dd>{summary.initial === null ? "Sem registro" : `${formatDecimal(summary.initial)} kg`}</dd></div>
    <div><dt>Último peso</dt><dd>{summary.latest === null ? "Sem registro" : `${formatDecimal(summary.latest)} kg`}</dd></div>
    <div><dt>Variação absoluta</dt><dd>{change === null ? "Não disponível" : `${change.includes(",") ? change : change + ",0"} kg`}</dd></div>
    <div><dt>Variação percentual</dt><dd>{summary.changePercent === null ? "Não disponível" : `${formatPercent(summary.changePercent)}%`}</dd></div>
  </dl>;
}
