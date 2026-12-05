"use client";
import { useId, useState } from "react";
import type { Period } from "@/lib/contracts";
import { treatmentDemoPeriod, treatmentFixture } from "@/features/treatment/fixture";
import { formatDate, formatDecimal } from "@/lib/presentation";
import { Card } from "./ui/card";

export function ApplicationTimeline({demo,period = treatmentDemoPeriod}: {demo:boolean;period?:Period}) {
  const id = useId();
  const [selected,setSelected] = useState<string | null>(null);
  const medications = demo ? treatmentFixture.medications.filter(m => m.date >= period.from && m.date < period.to) : [];
  const current = medications.find(m => m.id === selected);
  return <Card className="clinical-panel applications-panel">
    <div className="panel-heading"><div><h2>Aplicações de tirzepatida</h2><p>Doses relatadas pelo paciente · verificação documental pendente</p></div><span className="record-count">{medications.length} no período</span></div>
    {!medications.length ? <p className="compact-empty">{demo ? "Nenhuma aplicação relatada neste período." : "Sem registros de acompanhamento autorizados"}</p> : <>
      <div className="application-scroll" role="region" aria-label="Linha do tempo das aplicações" tabIndex={0}>
        <ol className="application-track" aria-label="Aplicações de tirzepatida">{medications.map(m => <li key={m.id}>
          <button type="button" className="application-event" aria-label={`${formatDate(m.date)} · ${formatDecimal(m.doseMg)} mg`}
            aria-expanded={current?.id === m.id} aria-controls={`${id}-details`} onClick={() => setSelected(current?.id === m.id ? null : m.id)}>
            <time dateTime={m.date}>{formatDate(m.date).slice(0,5)}</time><span className="event-dot" aria-hidden="true" /><strong>{formatDecimal(m.doseMg)} <small>mg</small></strong>
          </button>
        </li>)}</ol>
      </div>
      {current && <section id={`${id}-details`} aria-label="Detalhes da aplicação" className="application-details">
        <div className="panel-heading"><strong>{formatDate(current.date)} · {current.name} · dose relatada: {formatDecimal(current.doseMg)} mg</strong><button type="button" className="text-link" onClick={() => setSelected(null)}>Fechar detalhes</button></div>
        <dl><div><dt>Administração</dt><dd>{current.administration}</dd></div><div><dt>Preparo</dt><dd>{current.preparation}</dd></div><div><dt>Fonte</dt><dd>{current.source}</dd></div><div><dt>Verificação</dt><dd>{current.verification}</dd></div></dl>
        <p>Formulação não confirmada · Concentração: não informada (mg/mL) · Volume: não informado (mL).</p>
        <p>Dose documentada: não disponível · Dose verificada: não disponível.</p>
      </section>}
    </>}
  </Card>;
}
