"use client";
import { useState } from "react";
import { CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TreatmentPeriod, TreatmentTimeline } from "@/features/treatment/timeline-contract";
import { Card } from "./ui/card";

const metrics = [
  {key:"weight",label:"Peso (kg)",unit:"kg",color:"#159c90"},
  {key:"body_fat_kg",label:"Gordura corporal (kg)",unit:"kg",color:"#a66c23"},
  {key:"body_fat_percent",label:"Gordura corporal (%)",unit:"%",color:"#9a57a5"},
  {key:"muscle_mass",label:"Massa muscular (kg)",unit:"kg",color:"#3568b0"},
] as const;
const dateLabel = (value:number) => new Date(value).toLocaleDateString("pt-BR", {timeZone:"UTC"});

export function TreatmentPeriodFilter({period,asOf}:{period:TreatmentPeriod;asOf:string}) {
  return <form action="/peso" className="section-toolbar treatment-period-filter" aria-label="Período do tratamento">
    <label>Período <select name="period" defaultValue={period}><option value="30d">30 dias</option><option value="60d">60 dias</option><option value="90d">90 dias</option><option value="all">Histórico completo</option></select></label>
    <label>Data de referência <input type="date" name="as_of" defaultValue={asOf} required /></label><button type="submit">Aplicar período</button>
  </form>;
}

export function TreatmentLegend({enabled,onToggle}:{enabled:string[];onToggle:(key:string)=>void}) {
  return <fieldset><legend>Métricas observadas</legend>{metrics.map(metric=><label key={metric.key} style={{display:"inline-block",marginRight:16}}><input type="checkbox" checked={enabled.includes(metric.key)} onChange={()=>onToggle(metric.key)} /> {metric.label}</label>)}</fieldset>;
}

export function TreatmentEventMarkers({data,onSelect}:{data:TreatmentTimeline;onSelect:(id:string)=>void}) {
  return <div aria-label="Aplicações registradas">{data.administrations.map(item=>{
    const change=data.dose_changes.find(event=>event.administration_id===item.id);
    return <button key={item.id} type="button" onClick={()=>onSelect(item.id)} style={{margin:4}}>{dateLabel(Date.parse(item.administered_on))} · {item.medication} · {item.dose_mg} mg{change ? ` · Mudança de dose: ${change.previous_dose_mg} → ${change.dose_mg} mg` : ""}</button>;
  })}</div>;
}

export function TreatmentTimelineChart({data}:{data:TreatmentTimeline}) {
  const [enabled,setEnabled]=useState<string[]>(metrics.map(item=>item.key));
  const [selected,setSelected]=useState<string|null>(null);
  const current=data.administrations.find(item=>item.id===selected);
  const first=data.metadata.from_date ?? [data.metadata.as_of,...data.measurements.map(item=>item.timestamp.slice(0,10)),...data.administrations.map(item=>item.administered_on),...data.phases.map(item=>item.started_on)].sort()[0];
  const start=Date.parse(first),end=Date.parse(data.metadata.as_of)+86400000-1;
  const points=data.measurements.map(item=>({instant:Date.parse(item.timestamp),[`${item.metric}:${item.source_id}`]:item.value === null ? null : Number(item.value),exact:item.value,source:item.source,unit:item.unit}));
  const series=Array.from(new Map(data.measurements.map(item=>[`${item.metric}:${item.source_id}`,item])).values());
  const empty=!data.measurements.length&&!data.administrations.length&&!data.phases.length;
  return <Card className="clinical-panel treatment-timeline" aria-label="Evolução longitudinal do tratamento">
    <h2>Evolução longitudinal do tratamento</h2>
    <p>{dateLabel(start)} – {dateLabel(end)} · UTC · datas inclusivas</p>
    <TreatmentLegend enabled={enabled} onToggle={key=>setEnabled(previous=>previous.includes(key)?previous.filter(item=>item!==key):[...previous,key])} />
    <p className="sample-note">Pontos nas datas registradas, separados por origem. Sem interpolação ou inferência de efeitos do tratamento. Aplicações e fases somente quando registradas.</p>
    {empty ? <p role="status">Nenhum registro neste período.</p> : <div style={{width:"100%",height:360,minWidth:0}} role="img" aria-label="Peso, gordura, músculo, aplicações e fases nas datas registradas">
      <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{width:720,height:360}}><ComposedChart data={points} accessibilityLayer margin={{top:35,right:16,bottom:10,left:8}}>
        <CartesianGrid strokeDasharray="3 5" vertical={false} />
        <XAxis dataKey="instant" type="number" domain={[start,end]} scale="time" tickFormatter={dateLabel} allowDataOverflow />
        <YAxis yAxisId="kg" unit=" kg" width={65} domain={[0,"auto"]} />
        <YAxis yAxisId="%" orientation="right" unit="%" domain={[0,100]} width={50} />
        <Tooltip content={({active,label})=>{
          const observed=data.measurements.filter(item=>enabled.includes(item.metric)&&Date.parse(item.timestamp)===Number(label));
          return active&&observed.length ? <div className="treatment-tooltip"><p>{dateLabel(Number(label))}</p>{observed.map(item=><p key={item.id}>{metrics.find(metric=>metric.key===item.metric)?.label} · {item.value===null?"Sem valor utilizável":`${item.value} ${item.unit}`} · {item.source}</p>)}</div> : null;
        }} />
        {data.phases.map(phase=><ReferenceArea key={phase.id} yAxisId="kg" x1={Math.max(start,Date.parse(phase.started_on))} x2={Math.min(end,phase.ended_on ? Date.parse(phase.ended_on)+86400000-1 : end)} fill="#159c90" fillOpacity={0.08} label={phase.name} />)}
        {data.administrations.map(item=><ReferenceLine key={item.id} yAxisId="kg" x={Date.parse(item.administered_on)} stroke={data.dose_changes.some(event=>event.administration_id===item.id)?"#a66c23":"#64748b"} strokeDasharray="3 3" label={`${item.dose_mg} mg`} />)}
        {series.map(item=>{const metric=metrics.find(metric=>metric.key===item.metric)!;return enabled.includes(item.metric)?<Line key={`${item.metric}:${item.source_id}`} yAxisId={metric.unit} dataKey={`${item.metric}:${item.source_id}`} name={`${metric.label} · ${item.source}`} stroke="transparent" dot={{r:4,fill:metric.color}} connectNulls={false} isAnimationActive={false} />:null;})}
      </ComposedChart></ResponsiveContainer>
    </div>}
    <TreatmentEventMarkers data={data} onSelect={setSelected} />
    {current && <section aria-label="Detalhes da aplicação"><h3>{current.medication}</h3><dl><dt>Data</dt><dd>{dateLabel(Date.parse(current.administered_on))}</dd><dt>Dose</dt><dd>{current.dose_mg} mg</dd><dt>Origem</dt><dd>{current.source}</dd></dl></section>}
    {data.phases.length>0&&<ul aria-label="Fases registradas">{data.phases.map(phase=><li key={phase.id}>{phase.name} · {phase.started_on} – {phase.ended_on ?? "em andamento"} · fase registrada</li>)}</ul>}
    <details><summary>Valores e origens registrados</summary><div className="table-scroll"><table><thead><tr><th>Data original</th><th>Métrica</th><th>Valor</th><th>Origem</th></tr></thead><tbody>{data.measurements.map(item=><tr key={item.id}><td>{item.original_start}</td><td>{metrics.find(metric=>metric.key===item.metric)?.label}</td><td>{item.value === null ? "Sem valor utilizável" : `${item.value} ${item.unit}`}</td><td>{item.source}</td></tr>)}</tbody></table></div></details>
    <p className="sample-note">Gordura e músculo permanecem sem valores quando não há medições compatíveis na base. Massa magra não é apresentada como massa muscular.</p>
  </Card>;
}
