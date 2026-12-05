import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { TreatmentSection } from "@/components/treatment-section";
import { ApplicationTimeline } from "@/components/application-timeline";
import { treatmentDemoPeriod } from "@/features/treatment/fixture";
import { BodyComposition, AssessmentHistory } from "@/components/body-composition";
import { treatmentFixture } from "@/features/treatment/fixture";
import { bodyAssessments } from "@/features/treatment/body-fixture";
import { doseMarkers, parseSymptom } from "@/features/treatment/presentation";
import { WeightPanel } from "@/components/weight-panel";
import { demoPeriod } from "@/features/analytics/demo";

vi.mock("@/components/weight-chart", () => ({WeightChart: ({markers = []}: {markers?: {date: string}[]}) => <div aria-label="Peso × tratamento">{markers.map(m => <span key={m.date}>{m.date}</span>)}</div>}));
vi.mock("@/components/clinical-chart", () => ({ClinicalChart: ({title,discrete}: {title:string;discrete?:boolean}) => <div><h3>{title}</h3><span>{discrete ? "Pontos discretos" : "Linha"}</span></div>}));

it("preserves exactly six reported applications without manufacturing a missing week", () => {
  expect(treatmentFixture.medications.map(m => [m.date,m.doseMg])).toEqual([
    ["2026-09-04","2.5"],["2026-09-12","2.5"],["2026-09-16","10"],
    ["2026-09-29","10"],["2026-10-01","12.5"],["2026-10-05","12.5"],
  ]);
  expect(doseMarkers(treatmentFixture.medications,{from:"2026-09-02",to:"2026-10-07"})).toHaveLength(6);
  expect(doseMarkers(treatmentFixture.medications,{from:"2026-09-16",to:"2026-09-29"})).toHaveLength(1);
  expect(treatmentFixture.medications.every(m => m.verification === "Cenário fictício — não é registro clínico" && m.source === "Relato fictício de demonstração")).toBe(true);
});
it("preserves assessment values and missing muscle mass with uncertain equipment provenance", () => {
  expect(bodyAssessments.map(a => [a.date,a.weightKg,a.bmi,a.fatPercent,a.fatKg,a.muscleKg])).toEqual([
    ["2026-09-02","96.0","31.3","25.0","24.0","40.0"],
    ["2026-09-12","94.0","30.7","24.0","22.56","39.5"],
    ["2026-09-29","90.0","29.4","23.0","20.7",null],
  ]);
  render(<><BodyComposition demo /><AssessmentHistory demo period={treatmentDemoPeriod} /></>);
  expect(screen.getByRole("heading",{name:"Composição corporal"})).toBeInTheDocument();
  expect(screen.getAllByText("Pontos discretos")).toHaveLength(1);
  expect(screen.getByText("Não disponível")).toBeInTheDocument();
  expect(screen.getAllByText(/Dados inteiramente fictícios/).length).toBeGreaterThan(0);
});
it("renders all six unverified records and a genuinely empty symptom timeline", () => {
  render(<><ApplicationTimeline demo /><TreatmentSection demo /></>);
  expect(screen.getByRole("heading",{name:"Sintomas relatados"})).toBeInTheDocument();
  const timeline = screen.getByRole("list",{name:"Aplicações de tirzepatida"});
  expect(within(timeline).getAllByRole("listitem")).toHaveLength(6);
  expect(within(timeline).queryByText(/09\/10\/2026/)).not.toBeInTheDocument();
  expect(screen.getByText("Nenhum sintoma informado neste período.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"16/09/2026 · 10 mg"}));
  expect(screen.getByText(/Formulação não confirmada/)).toBeInTheDocument();
});
it("keeps demo treatment and body fixtures out of API mode", () => {
  render(<><TreatmentSection demo={false} /><BodyComposition demo={false} /></>);
  expect(screen.queryByText(/Tirzepatida · 2,5/)).not.toBeInTheDocument();
  expect(screen.queryByRole("button",{name:"Adicionar sintoma à demonstração"})).not.toBeInTheDocument();
  expect(screen.queryByText("96.0")).not.toBeInTheDocument();
});
it("validates optional symptom end dates without assigning intensity or causal attribution", () => {
  const input = {date:"2026-09-16",endDate:"",symptom:"Náusea",intensity:"",notes:"",relatedChange:""};
  expect(parseSymptom(input)).toMatchObject({intensity:null,endDate:null,source:"Relato de demonstração"});
  expect(parseSymptom({...input,endDate:"2026-09-15"})).toBeNull();
  expect(parseSymptom({...input,date:"2026-02-30"})).toBeNull();
});
it("records symptoms only in component memory with optional end date and manual temporal link", () => {
  const {unmount} = render(<TreatmentSection demo />);
  fireEvent.click(screen.getByText("Adicionar exemplo de sintoma"));
  fireEvent.change(screen.getByLabelText("Data de início (UTC)"),{target:{value:"2026-09-17"}});
  fireEvent.change(screen.getByLabelText("Data de término (opcional)"),{target:{value:"2026-09-18"}});
  fireEvent.change(screen.getByLabelText("Sintoma"),{target:{value:"Cefaleia"}});
  fireEvent.change(screen.getByLabelText("Observações do sintoma"),{target:{value:"Exemplo digitado"}});
  fireEvent.click(screen.getByRole("button",{name:"Adicionar sintoma à demonstração"}));
  expect(screen.getByText("Exemplo digitado")).toBeInTheDocument();
  expect(screen.getByText(/Término: 18\/09\/2026/)).toBeInTheDocument();
  unmount(); render(<TreatmentSection demo />);
  expect(screen.queryByText("Exemplo digitado")).not.toBeInTheDocument();
});
it("toggles reported applications on the existing Apple weight chart with provenance tooltip", () => {
  const result = demoPeriod("weight",{from:"2026-09-02",to:"2026-10-07"});
  if (!result.ok) throw new Error("Expected demo period support");
  render(<WeightPanel data={result.data} applications={treatmentFixture.medications} />);
  expect(screen.queryByText("2026-10-05")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox",{name:"Exibir aplicações relatadas de tirzepatida"}));
  expect(screen.getByText("2026-10-05")).toBeInTheDocument();
  fireEvent.focus(screen.getByRole("button",{name:"16/09/2026 · 10 mg"}));
  expect(screen.getByRole("tooltip")).toHaveTextContent("Relato fictício de demonstração");
  expect(screen.getByRole("tooltip")).toHaveTextContent("Cenário fictício — não é registro clínico");
});
