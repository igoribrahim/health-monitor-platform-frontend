import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { BodyEvolution } from "@/components/body-evolution";
import { BodyComposition } from "@/components/body-composition";
import { ApplicationTimeline } from "@/components/application-timeline";
import { summarizeAssessments } from "@/features/treatment/assessment-presentation";
import { bodyAssessments } from "@/features/treatment/body-fixture";
import { treatmentDemoPeriod } from "@/features/treatment/fixture";
import { demoPeriod } from "@/features/analytics/demo";

vi.mock("@/components/weight-chart", () => ({WeightChart: ({points,markers=[]}: {points:{value:string|null}[];markers?:{date:string}[]}) => <div role="img" aria-label="Peso plotado" data-markers={markers.length}>{points.filter(p => p.value !== null).map((p,i) => <span key={i}>{p.value}</span>)}</div>}));
vi.mock("@/components/clinical-chart", () => ({ClinicalChart: ({title,unit,series}: {title:string;unit:string;series:{points:{values:(string|null)[]}[]}[]}) => <div aria-label="Composição plotada"><h3>{title}</h3><span>{unit}</span><span data-testid="body-values">{JSON.stringify(series.flatMap(s => s.points.map(p => p.values)))}</span></div>}));

it("derives historical summary only from filtered assessments, including empty/single periods", () => {
  const full = summarizeAssessments(bodyAssessments,treatmentDemoPeriod);
  expect(full).toMatchObject({initial:"96.0",latest:"90.0",changeKg:"-6",changePercent:"-6.25",count:3});
  expect(summarizeAssessments(bodyAssessments,{from:"2026-09-12",to:"2026-09-29"})).toMatchObject({initial:"94.0",latest:"94.0",changeKg:null,changePercent:null,count:1});
  expect(summarizeAssessments(bodyAssessments,{from:"2026-09-30",to:"2026-10-07"})).toMatchObject({initial:null,latest:null,changeKg:null,changePercent:null,count:0});
});
it("keeps historical summary fixed to assessments while switching the weight source and its indicators", () => {
  render(<BodyEvolution demo period={treatmentDemoPeriod} apple={demoPeriod("weight",treatmentDemoPeriod)} />);
  const summary = screen.getByRole("region",{name:"Avaliações corporais — dados demonstrativos"});
  expect(within(summary).getByText("96 kg")).toBeInTheDocument();
  expect(within(summary).getByText("−6,0 kg")).toBeInTheDocument();
  expect(within(summary).getByText("−6,25%")).toBeInTheDocument();
  expect(screen.getByRole("heading",{name:"Evolução do peso · Apple Saúde"})).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Fonte do peso"),{target:{value:"assessments"}});
  expect(screen.getByRole("heading",{name:"Evolução do peso · Avaliações corporais"})).toBeInTheDocument();
  const chart = screen.getByRole("img",{name:"Peso plotado"});
  expect(chart).toHaveTextContent("96.0");
  expect(chart).not.toHaveTextContent("72.4");
  fireEvent.click(screen.getByText("Ver medições e valores exatos"));
  const weightRegion = screen.getByRole("region",{name:"Evolução do peso"});
  expect(within(weightRegion).getByRole("columnheader",{name:"Data da avaliação (UTC)"})).toBeInTheDocument();
  expect(within(weightRegion).queryByText(/00:00/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox",{name:"Exibir aplicações relatadas de tirzepatida"}));
  expect(chart).toHaveAttribute("data-markers","6");
});
it("offers one composition plot and updates metric/unit without creating a missing muscle value", () => {
  render(<BodyComposition demo />);
  expect(screen.getAllByLabelText("Composição plotada")).toHaveLength(1);
  fireEvent.change(screen.getByLabelText("Métrica de composição corporal"),{target:{value:"muscleKg"}});
  expect(screen.getByRole("heading",{name:"Massa muscular"})).toBeInTheDocument();
  expect(screen.getByTestId("body-values")).toHaveTextContent('[["40.0"],["39.5"],[null]]');
  fireEvent.change(screen.getByLabelText("Métrica de composição corporal"),{target:{value:"bmi"}});
  expect(screen.getByRole("heading",{name:"IMC"})).toBeInTheDocument();
  expect(screen.getByText("kg/m²")).toBeInTheDocument();
});
it("uses compact application controls and exposes full provenance on explicit selection", () => {
  render(<ApplicationTimeline demo />);
  const timeline = screen.getByRole("list",{name:"Aplicações de tirzepatida"});
  expect(within(timeline).getAllByRole("button")).toHaveLength(6);
  expect(within(timeline).queryByText(/09\/10/)).not.toBeInTheDocument();
  expect(screen.queryByRole("region",{name:"Detalhes da aplicação"})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"16/09/2026 · 10 mg"}));
  const details = screen.getByRole("region",{name:"Detalhes da aplicação"});
  expect(details).toHaveTextContent("Relato fictício de demonstração");
  expect(details).toHaveTextContent("Cenário fictício — não é registro clínico");
  expect(details).toHaveTextContent("Concentração: não informada");
});
it("never exposes fixtures or a source selector in API mode", () => {
  render(<BodyEvolution demo={false} period={treatmentDemoPeriod} apple={{ok:false,error:{kind:"unavailable",message:"API indisponível"}}} />);
  expect(screen.queryByLabelText("Fonte do peso")).not.toBeInTheDocument();
  expect(screen.queryByText("96 kg")).not.toBeInTheDocument();
  expect(screen.queryByRole("list",{name:"Aplicações de tirzepatida"})).not.toBeInTheDocument();
});
