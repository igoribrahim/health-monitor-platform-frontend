"use client";
import { useId, useState } from "react";
import type { FormEvent } from "react";
import type { Period } from "@/lib/contracts";
import { formatDate, formatDecimal } from "@/lib/presentation";
import { treatmentDemoPeriod, treatmentFixture } from "@/features/treatment/fixture";
import { parseSymptom, symptomNames } from "@/features/treatment/presentation";
import type { Symptom } from "@/features/treatment/presentation";
import { Card } from "./ui/card";
import { Button } from "./ui/button";
import { EmptyState } from "./analytics-ui";

export function TreatmentSection({demo,period = treatmentDemoPeriod}: {demo:boolean;period?:Period}) {
  const id = useId();
  const [symptoms,setSymptoms] = useState<Symptom[]>(treatmentFixture.symptoms);
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  const within = (date:string) => date >= period.from && date < period.to;
  const visibleSymptoms = symptoms.filter(s => within(s.date)).sort((a,b) => a.date.localeCompare(b.date));
  function addSymptom(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const read = (key:string) => String(fields.get(key) ?? "");
    const symptom = parseSymptom({date:read("date"),endDate:read("endDate"),symptom:read("symptom"),intensity:read("intensity"),notes:read("notes"),relatedChange:read("relatedChange")});
    if (!symptom || (symptom.relatedChange && !treatmentFixture.medications.some(m => m.id === symptom.relatedChange))) {
      setError("Informe datas válidas, término igual ou posterior ao início e descrição para Outros.");setMessage("");return;
    }
    setSymptoms(previous => [...previous,symptom]);setError("");
    setMessage(`Adicionado somente nesta sessão.${within(symptom.date) ? "" : " Início fora do período selecionado; altere o filtro para visualizar."}`);
    form.reset();
  }
  return <section className="treatment-section" aria-labelledby={`${id}-heading`}>
    <div className="section-toolbar"><div><h2 id={`${id}-heading`}>Sintomas relatados</h2><p>Exemplos fictícios · temporários nesta sessão</p></div></div>
    {!demo ? <EmptyState title="Sem registros de acompanhamento autorizados" description="O acompanhamento demonstrativo não é associado às medições da API." /> : <>
      <Card className="clinical-panel symptoms-panel">


        {!visibleSymptoms.length && <p className="compact-empty">Nenhum sintoma informado neste período.</p>}
        <details className="symptom-entry"><summary>Adicionar exemplo de sintoma</summary><p>Use apenas exemplos fictícios; descartados ao sair ou recarregar. Sem inferência de causalidade ou gravidade.</p>
        <form className="treatment-form" onSubmit={addSymptom}>
          <label htmlFor={`${id}-date`}>Data de início (UTC)<input id={`${id}-date`} name="date" type="date" required /></label>
          <label htmlFor={`${id}-end`}>Data de término (opcional)<input id={`${id}-end`} name="endDate" type="date" /></label>
          <label htmlFor={`${id}-symptom`}>Sintoma<select aria-label="Sintoma" id={`${id}-symptom`} name="symptom">{symptomNames.map(name => <option key={name}>{name}</option>)}</select></label>
          <label htmlFor={`${id}-intensity`}>Intensidade informada<select aria-label="Intensidade informada" id={`${id}-intensity`} name="intensity"><option value="">Não informada</option>{["Leve","Moderada","Intensa"].map(name => <option key={name}>{name}</option>)}</select></label>
          <label htmlFor={`${id}-relation`}>Referência temporal informada<select aria-label="Referência temporal informada" id={`${id}-relation`} name="relatedChange"><option value="">Não informada</option>{treatmentFixture.medications.map(m => <option value={m.id} key={m.id}>{formatDate(m.date)} · {formatDecimal(m.doseMg)} mg</option>)}</select></label>
          <label htmlFor={`${id}-notes`} className="treatment-notes">Observações do sintoma<textarea id={`${id}-notes`} name="notes" maxLength={2000} placeholder="Use exemplos fictícios. Para Outros, descreva o sintoma." /></label>
          <Button type="submit">Adicionar sintoma à demonstração</Button>
        </form></details>
        {error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
        {visibleSymptoms.length > 0 && <ol className="treatment-timeline" aria-label="Sintomas informados">{visibleSymptoms.map((s,index) => {
          const related = treatmentFixture.medications.find(m => m.id === s.relatedChange);
          return <li key={`${s.date}-${index}`}><p><time dateTime={s.date}>{formatDate(s.date)}</time> · <strong>{s.symptom}</strong> · {s.intensity ? `Intensidade informada: ${s.intensity}` : "Intensidade não informada"}</p><p>{s.endDate ? `Término: ${formatDate(s.endDate)}` : "Término não informado"} · Fonte: {s.source}</p>{s.notes && <p>{s.notes}</p>}<small>{related ? `Referência temporal informada: aplicação de ${formatDate(related.date)} · ${formatDecimal(related.doseMg)} mg. Causalidade não estabelecida.` : "Relação temporal não informada."}</small></li>;
        })}</ol>}
      </Card>
    </>}
  </section>;
}
