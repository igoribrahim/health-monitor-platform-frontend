"use client";
import { useId, useState } from "react";
import { bodyAssessments } from "@/features/treatment/body-fixture";
import { treatmentDemoPeriod } from "@/features/treatment/fixture";
import type { Period } from "@/lib/contracts";
import { formatDate, formatDecimal } from "@/lib/presentation";
import { CompositionDonut } from "./composition-donut";
import { validDate } from "@/features/treatment/presentation";
import { ClinicalChart } from "./clinical-chart";

export function BodyComposition({demo,period = treatmentDemoPeriod}: {demo:boolean;period?:Period}) {
  const id = useId();
  const [selected,setSelected] = useState("fatPercent");
  const [assessmentDate,setAssessmentDate] = useState<string|null>(null);
  const assessments = demo ? bodyAssessments.filter(a => validDate(a.date) && a.date >= period.from && a.date < period.to).sort((a,b) => a.date.localeCompare(b.date)) : [];
  const metrics = [
    {key:"fatPercent",title:"Gordura corporal",unit:"%"},
    {key:"fatKg",title:"Massa de gordura",unit:"kg"},
    {key:"muscleKg",title:"Massa muscular",unit:"kg"},
    {key:"bmi",title:"IMC",unit:"kg/m²"},
  ] as const;
  const assessment = assessments.find(a => a.date === assessmentDate) ?? assessments.at(-1);
  const metric = metrics.find(m => m.key === selected) ?? metrics[0];
  return <section className="composition-panel" aria-label="Composição corporal">
    <div className="section-toolbar"><div><h2>Composição corporal</h2><p>Cenário fictício · origem reportada, método não confirmado</p></div>
    </div>
    {!assessment ? <p className="compact-empty">{demo ? "Sem avaliações neste período" : "Sem avaliações corporais autorizadas"}</p> : <div className="composition-views">
      <div className="assessment-snapshot">
        <label className="composition-select" htmlFor={`${id}-assessment`}>Avaliação para composição<select id={`${id}-assessment`} value={assessment.date} onChange={event => setAssessmentDate(event.target.value)}>
          {assessments.map(a => <option key={a.date} value={a.date}>{formatDate(a.date)}</option>)}
        </select></label>
        <CompositionDonut key={assessment.date} assessment={assessment} />
      </div>
      <div className="composition-longitudinal">
        <label className="composition-select" htmlFor={id}>Métrica de composição corporal<select id={id} value={selected} onChange={e => setSelected(e.target.value)}>{metrics.map(m => <option value={m.key} key={m.key}>{m.title} ({m.unit})</option>)}</select></label>
        <p className="composition-view-note">Evolução entre avaliações · pontos disponíveis, sem interpolação</p>
        <ClinicalChart title={metric.title} unit={metric.unit} from={period.from} to={period.to} labels={[metric.title]} discrete compact
          series={[{key:"historical-assessments",source:"Cenário fictício · método/equipamento não confirmado",points:assessments.map(a => ({date:a.date,values:[a[metric.key]]}))}]} />
      </div>
    </div>}
  </section>;
}

export function AssessmentHistory({demo,period}: {demo:boolean;period:Period}) {
  const assessments = demo ? bodyAssessments.filter(a => a.date >= period.from && a.date < period.to) : [];
  return <>
    <h3>Avaliações corporais históricas</h3>
    {!assessments.length ? <p>Nenhuma avaliação disponível neste período.</p> : <div className="table-scroll" tabIndex={0} role="region" aria-label="Tabela histórica de avaliações"><table className="assessment-table">
      <caption>Dados demonstrativos · datas UTC · conferência documental pendente</caption>
      <thead><tr><th>Data</th><th>Peso (kg)</th><th>Gordura (%)</th><th>Gordura (kg)</th><th>Músculo (kg)</th><th>IMC (kg/m²)</th><th>Origem</th></tr></thead>
      <tbody>{assessments.map(a => <tr key={a.date}><td>{formatDate(a.date)}</td><td>{formatDecimal(a.weightKg)}</td><td>{formatDecimal(a.fatPercent)}</td><td>{formatDecimal(a.fatKg)}</td><td>{a.muscleKg === null ? "Não disponível" : formatDecimal(a.muscleKg)}</td><td>{formatDecimal(a.bmi)}</td><td>{a.source}</td></tr>)}</tbody>
    </table></div>}
    <p>Pendentes de conferência com os documentos originais antes de qualquer importação clínica. Método e equipamento de cada avaliação não confirmados. Diferenças de massa muscular não comprovam perda real de músculo.</p>
  </>;
}
