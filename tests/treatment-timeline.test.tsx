import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { TreatmentTimelineChart, TreatmentPeriodFilter } from "@/components/treatment-timeline-chart";
import type { TreatmentTimeline } from "@/features/treatment/timeline-contract";
vi.mock("recharts", () => ({ResponsiveContainer: ({children}: {children: React.ReactNode}) => <div>{children}</div>, ComposedChart: () => <div aria-label="Gráfico longitudinal" />, Line: () => null, CartesianGrid: () => null, XAxis: () => null, YAxis: () => null, Tooltip: () => null, ReferenceArea: () => null, ReferenceLine: () => null}));
const empty: TreatmentTimeline = {measurements:[],administrations:[],dose_changes:[],phases:[],metadata:{period:"30d",as_of:"2026-01-30",from_date:"2026-01-01",timezone:"UTC",sources:[],measurement_count:0,administration_count:0,first_measurement_at:null,last_measurement_at:null,limitations:[]}};
it("renders empty data and all period options", () => {
  render(<><TreatmentPeriodFilter period="30d" asOf="2026-01-30" /><TreatmentTimelineChart data={empty} /></>);
  expect(screen.getByText("Nenhum registro neste período.")).toBeInTheDocument();
  expect(screen.getAllByRole("option").map(item=>item.textContent)).toEqual(["30 dias","60 dias","90 dias","Histórico completo"]);
});
it("toggles metrics and exposes application provenance and dose changes", () => {
  const administration={id:"00000000-0000-4000-8000-000000000001",medication:"Synthetic tirzepatide",administered_on:"2026-01-10",dose_mg:"5",source:"Synthetic source",phase_id:null,notes:null,created_at:"2026-01-10T00:00:00Z",updated_at:"2026-01-10T00:00:00Z"};
  render(<TreatmentTimelineChart data={{...empty,administrations:[administration],dose_changes:[{administration_id:administration.id,previous_administration_id:"previous",administered_on:"2026-01-10",medication:administration.medication,previous_dose_mg:"2.5",dose_mg:"5"}]}} />);
  fireEvent.click(screen.getByLabelText("Massa muscular (kg)"));
  expect(screen.getByLabelText("Massa muscular (kg)")).not.toBeChecked();
  fireEvent.click(screen.getByRole("button", {name:/Synthetic tirzepatide/}));
  expect(screen.getByText("Synthetic source")).toBeInTheDocument();
  expect(screen.getByText(/2.5 → 5 mg/)).toBeInTheDocument();
});

it("shows recorded phase boundaries and exact observed values", () => {
  render(<TreatmentTimelineChart data={{...empty,measurements:[{id:"00000000-0000-4000-8000-000000000001",timestamp:"2026-01-10T12:00:00Z",original_start:"2026-01-10 09:00:00 -0300",metric:"body_fat_percent",value:"25.123456789012",unit:"%",source_id:"00000000-0000-4000-8000-000000000002",source:"Synthetic assessment"}],phases:[{id:"00000000-0000-4000-8000-000000000003",name:"Recorded synthetic phase",started_on:"2026-01-01",ended_on:null,notes:null,created_at:"2026-01-01T00:00:00Z",updated_at:"2026-01-01T00:00:00Z"}]}} />);
  expect(screen.getByText(/Recorded synthetic phase/)).toHaveTextContent("em andamento");
  expect(screen.getByText("25.123456789012 %")).toBeInTheDocument();
  expect(screen.getByText("Synthetic assessment")).toBeInTheDocument();
});
