"use client";
import { useState } from "react";
import type { Period, Result, WeightTrend } from "@/lib/contracts";
import { bodyAssessments } from "@/features/treatment/body-fixture";
import { treatmentFixture } from "@/features/treatment/fixture";
import { assessmentWeight, summarizeAssessments } from "@/features/treatment/assessment-presentation";
import { WeightPanel } from "./weight-panel";
import { WeightIndicators } from "./weight-indicators";
import { ApplicationTimeline } from "./application-timeline";
import { BodyComposition, AssessmentHistory } from "./body-composition";
import { TreatmentSection } from "./treatment-section";
import { ErrorState } from "./analytics-ui";

export function BodyEvolution({demo,period,apple}: {demo:boolean;period:Period;apple:Result<WeightTrend>}) {
  const [source,setSource] = useState("apple");
  const assessments = demo ? bodyAssessments : [];
  const historical = assessmentWeight(assessments,period);
  const summary = summarizeAssessments(assessments,period);
  const selected = demo && source === "assessments" ? {ok:true as const,data:historical} : apple;
  return <div className="body-evolution">
    <section className="assessment-summary" aria-label={demo ? "Avaliações corporais — dados demonstrativos" : "Avaliações corporais — sem dados autorizados"}>
      <div className="section-toolbar"><div><h2>Avaliações corporais — {demo ? "dados demonstrativos" : "sem dados autorizados"}</h2><p>{summary.count} {summary.count === 1 ? "avaliação" : "avaliações"} no período · Cenário fictício</p></div><span className="source-chip">Avaliações corporais</span></div>
      <WeightIndicators summary={summary} />
      {summary.count < 2 && <p className="sample-note">{summary.count ? "Uma avaliação: variações não disponíveis." : "Sem avaliações neste período; nenhuma variação calculada."}</p>}
    </section>
    <section aria-label="Evolução do peso" className="weight-source-section">
      {demo && <div className="source-toolbar"><label htmlFor="weight-source">Fonte do peso<select id="weight-source" value={source} onChange={e => setSource(e.target.value)}><option value="apple">Apple Saúde</option><option value="assessments">Avaliações corporais</option></select></label><p>Uma origem por vez · kg</p></div>}
      {!selected.ok ? <ErrorState error={selected.error} /> : <WeightPanel key={source} compact data={selected.data}
        sourceLabel={demo && source === "assessments" ? "Avaliações corporais" : "Apple Saúde"}
        discrete={source === "assessments"} applications={demo ? treatmentFixture.medications : undefined} />}
    </section>
    <ApplicationTimeline demo={demo} period={period} />
    <BodyComposition demo={demo} period={period} />
    <TreatmentSection demo={demo} period={period} />
    <details className="historical-details"><summary>Detalhamento histórico e proveniência</summary>
      <div className="historical-content"><AssessmentHistory demo={demo} period={period} />
        <h3>Origem e limites dos registros</h3>
        <p>Apple Saúde: medições automáticas, aqui representadas pela fixture original. Avaliações corporais: registros históricos Cenário fictício, sem confirmação do método ou equipamento por avaliação. As fontes são independentes e não são reconciliadas.</p>
        <p>Os indicadores históricos são diferenças aritméticas entre registros do período, não uma avaliação de eficácia ou equivalência dos métodos. Não há interpolação nem interpretação de perda de músculo.</p>
        <p>Aplicações: relato inteiramente fictício; nenhum prontuário ou prescrição utilizado. Dose relatada não equivale a dose documentada ou efetivamente verificada. Formulação não confirmada; concentração e volume não informados. Administração e preparo simulados apenas para demonstração. Nenhuma dose é convertida ou recomendada.</p>
        <p>Sintomas: intensidade e referência temporal informadas manualmente; apenas exemplos temporários em React state. Nenhuma causalidade ou gravidade é inferida. Todos os filtros usam UTC, início inclusivo e fim exclusivo.</p>
      </div>
    </details>
  </div>;
}
