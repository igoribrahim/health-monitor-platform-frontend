"use client";
import { useId, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { compositionParts } from "@/features/treatment/composition-presentation";
import type { CompositionInput } from "@/features/treatment/composition-presentation";
import { formatDate, formatDecimal } from "@/lib/presentation";

type DonutAssessment = CompositionInput & {date:string;fatPercent:string|null;source:string;verification:string};
type Part = {name:string;value:number;exactKg:string;share:string;color:string;explanation:string};
const kilograms = (value:string) => {
  const formatted = formatDecimal(value);
  return `${formatted.includes(",") ? formatted : formatted+",0"} kg`;
};
function PartDetails({part}:{part:Part}) {
  return <><strong>{part.name} · {kilograms(part.exactKg)}</strong><span>{formatDecimal(part.share)}% do peso · calculado</span><span>{part.explanation}</span></>;
}
export function CompositionDonut({assessment}:{assessment:DonutAssessment}) {
  const id = useId();
  const [hovered,setHovered] = useState<number|null>(null);
  const [pinned,setPinned] = useState<number|null>(null);
  const active = pinned ?? hovered;
  const parts = compositionParts(assessment);
  const segments:Part[] = parts ? [
    {name:"Massa de gordura corporal",value:Number(parts.fatKg),exactKg:parts.fatKg,share:parts.fatShare,color:"#3479a7",explanation:"Massa de gordura informada na avaliação; participação no peso calculada para este gráfico."},
    {name:"Demais componentes corporais",value:Number(parts.remainingKg),exactKg:parts.remainingKg,share:parts.remainingShare,color:"#199888",explanation:"Valor calculado: peso − massa de gordura. Não é uma medição independente de músculo, água, ossos ou massa magra."},
  ] : [];
  const reportedPercent = assessment.fatPercent !== null && Number.isFinite(Number(assessment.fatPercent))
    ? formatDecimal(assessment.fatPercent)+"%" : "Não disponível";
  return <section className="clinical-panel donut-card" aria-label="Composição da avaliação selecionada">
    <div className="panel-heading"><div><h3>Composição da avaliação</h3><p>{formatDate(assessment.date)} · kg</p></div></div>
    {!parts ? <p className="compact-empty">Proporções indisponíveis: peso e massa de gordura ausentes ou inconsistentes. É necessário peso positivo e massa de gordura entre zero e o peso. Os registros não foram corrigidos ou estimados.</p> : <>
      <div className="donut-layout">
        <div className="donut-visual" role="img" aria-label={`Composição em ${formatDate(assessment.date)}: peso ${kilograms(parts.weightKg)}, gordura ${kilograms(parts.fatKg)}, demais componentes ${kilograms(parts.remainingKg)} calculados. Valores e detalhes nos controles ao lado.`}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{width:250,height:250}}>
            <PieChart accessibilityLayer>
              <Pie data={segments} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="90%" paddingAngle={1} stroke="none" isAnimationActive={false}>
                {segments.map(part => <Cell key={part.name} fill={part.color} />)}
              </Pie>
              <Tooltip content={({active:visible,payload}) => {
                const part = payload?.[0]?.payload as Part | undefined;
                return visible && part ? <div className="chart-tooltip"><PartDetails part={part} /></div> : null;
              }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="donut-center" aria-hidden="true"><span>Peso total</span><strong>{formatDecimal(parts.weightKg)}</strong><span>kg</span></div>
        </div>
        <div className="donut-legend" aria-label="Componentes da avaliação">{segments.map((part,index) => <div key={part.name} className="donut-part">
          <button type="button" aria-describedby={active === index ? `${id}-${index}` : undefined}
            onFocus={() => setHovered(index)} onBlur={() => {setHovered(null);setPinned(null);}} onMouseEnter={() => setHovered(index)} onMouseLeave={() => setHovered(null)}
            onClick={() => {setHovered(null);setPinned(pinned === index ? null : index);}} onKeyDown={event => {if(event.key === "Escape") {setHovered(null);setPinned(null);}}}>
            <span className="donut-swatch" style={{background:part.color}} aria-hidden="true" />
            <span><span className="donut-part-name">{part.name}</span><strong>{kilograms(part.exactKg)}</strong><small>{formatDecimal(part.share)}% do peso · calculado</small></span>
          </button>
          {active === index && <div className="chart-tooltip donut-part-tooltip" role="tooltip" id={`${id}-${index}`}><PartDetails part={part} /></div>}
        </div>)}</div>
      </div>
      <p className="reported-fat">Gordura corporal informada <strong>{reportedPercent}</strong></p>
      <p className="sample-note">Demais componentes = diferença aritmética entre peso e massa de gordura, não massa muscular ou massa magra medida. As participações do gráfico são calculadas e arredondadas; o percentual informado permanece separado.</p>
    </>}
    <div className="donut-provenance"><p>{assessment.source}</p><p>{assessment.verification} · método/equipamento não confirmado.</p></div>
  </section>;
}
