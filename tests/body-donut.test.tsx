import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CompositionDonut } from "@/components/composition-donut";
import { BodyComposition } from "@/components/body-composition";
import { compositionParts } from "@/features/treatment/composition-presentation";
import { bodyAssessments } from "@/features/treatment/body-fixture";

vi.mock("recharts", () => ({
  ResponsiveContainer: ({children}:{children:React.ReactNode}) => <div>{children}</div>,
  PieChart: ({children}:{children:React.ReactNode}) => <div aria-label="Rosca renderizada">{children}</div>,
  Pie: ({data,children}:{data:{value:number}[];children:React.ReactNode}) => <div data-testid="donut-values">{JSON.stringify(data.map(p=>p.value))}{children}</div>,
  Cell: () => null, Tooltip: () => null,
}));
vi.mock("@/components/clinical-chart", () => ({ClinicalChart: ({title}:{title:string}) => <div><h3>{title}</h3></div>}));

it("subtracts decimal kilograms exactly for all three historical assessments", () => {
  expect(bodyAssessments.map(a => compositionParts(a)?.remainingKg)).toEqual(["72.0","71.44","69.3"]);
  expect(compositionParts({weightKg:"100.000000000001",fatKg:"42.123456789012"})).toMatchObject({remainingKg:"57.876543210989",weightKg:"100.000000000001",fatKg:"42.123456789012"});
});
it("rejects unusable masses without deriving fat mass from a percentage", () => {
  for (const [weightKg,fatKg] of [[null,"2"],["0","0"],["-1","0"],["10",null],["10","-1"],["10","11"],["NaN","1"],["10","Infinity"],["1e400","1"]]) {
    expect(compositionParts({weightKg,fatKg})).toBeNull();
  }
  expect(compositionParts({weightKg:"10",fatKg:"10"})).toMatchObject({remainingKg:"0",fatShare:"100.00",remainingShare:"0.00"});
  expect(compositionParts({weightKg:"10",fatKg:"0"})).toMatchObject({remainingKg:"10",fatShare:"0.00",remainingShare:"100.00"});
});
it("selects the latest assessment in the period and updates both donut parts and provenance", () => {
  render(<BodyComposition demo />);
  expect(screen.getByLabelText("Avaliação para composição")).toHaveValue("2026-09-29");
  expect(screen.getByTestId("donut-values")).toHaveTextContent("[20.7,69.3]");
  const snapshot = screen.getByRole("region",{name:"Composição da avaliação selecionada"});
  expect(within(snapshot).getByText("23%")).toBeInTheDocument();
  expect(within(snapshot).getByText(/Dados inteiramente fictícios/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Avaliação para composição"),{target:{value:"2026-09-12"}});
  expect(screen.getByTestId("donut-values")).toHaveTextContent("[22.56,71.44]");
  expect(within(screen.getByRole("region",{name:"Composição da avaliação selecionada"})).getAllByText(/71,44 kg/).length).toBeGreaterThan(0);
  expect(screen.getByRole("heading",{name:"Gordura corporal"})).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Métrica de composição corporal"),{target:{value:"muscleKg"}});
  expect(screen.getByRole("heading",{name:"Massa muscular"})).toBeInTheDocument();
  expect(screen.getByLabelText("Avaliação para composição")).toHaveValue("2026-09-12");
});
it("resets assessment choices to the filtered dates and never offers an out-of-period assessment", () => {
  const {rerender} = render(<BodyComposition demo period={{from:"2026-09-02",to:"2026-09-13"}} />);
  const selector = screen.getByLabelText("Avaliação para composição");
  expect(within(selector).getAllByRole("option")).toHaveLength(2);
  expect(selector).toHaveValue("2026-09-12");
  rerender(<BodyComposition demo period={{from:"2026-09-12",to:"2026-09-29"}} />);
  expect(screen.getByLabelText("Avaliação para composição")).toHaveValue("2026-09-12");
  expect(within(screen.getByLabelText("Avaliação para composição")).getAllByRole("option")).toHaveLength(1);
  rerender(<BodyComposition demo period={{from:"2026-09-30",to:"2026-10-07"}} />);
  expect(screen.queryByLabelText("Avaliação para composição")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Rosca renderizada")).not.toBeInTheDocument();
  expect(screen.getByText("Sem avaliações neste período")).toBeInTheDocument();
});
it("shows explicit invalid-data state without a donut or a fabricated replacement", () => {
  render(<CompositionDonut assessment={{...bodyAssessments[0],fatKg:null}} />);
  expect(screen.queryByLabelText("Rosca renderizada")).not.toBeInTheDocument();
  expect(screen.getByText(/Proporções indisponíveis/)).toBeInTheDocument();
  expect(screen.queryByText(/90 kg/)).not.toBeInTheDocument();
});
it("exposes a keyboard and touch detail for each part, explicitly arithmetic rather than muscle", () => {
  render(<CompositionDonut assessment={bodyAssessments[2]} />);
  const remaining = screen.getByRole("button",{name:/Demais componentes corporais/});
  fireEvent.focus(remaining);
  expect(screen.getByRole("tooltip")).toHaveTextContent("69,3 kg");
  expect(screen.getByRole("tooltip")).toHaveTextContent("calculado");
  fireEvent.keyDown(remaining,{key:"Escape"});
  expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  fireEvent.click(remaining);
  fireEvent.mouseLeave(remaining);
  expect(screen.getByRole("tooltip")).toHaveTextContent("peso − massa de gordura");
});
