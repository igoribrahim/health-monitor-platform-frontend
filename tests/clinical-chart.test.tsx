import { render, screen, fireEvent } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ClinicalChart } from "@/components/clinical-chart";
vi.mock("recharts", () => ({ResponsiveContainer: ({children}: {children: React.ReactNode}) => <div>{children}</div>, ComposedChart: () => <div aria-label="Série observada" />, Line: () => null, Bar: () => null, CartesianGrid: () => null, XAxis: () => null, YAxis: () => null, Tooltip: () => null, Legend: () => null}));
it("keeps same-named sources separate and exposes exact values and missingness", () => {
  render(<ClinicalChart title="Teste" unit="bpm" from="2026-01-01" to="2026-01-03" labels={["Média"]} series={[{key:"a",source:"Synthetic",points:[{date:"2026-01-01",values:["60.123456789012"]}]},{key:"b",source:"Synthetic",points:[{date:"2026-01-01",values:[null]}]}]} />);
  expect(screen.getByText("60,123456789012")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Fonte / dispositivo"), {target: {value:"b"}});
  expect(screen.queryByText("60,123456789012")).not.toBeInTheDocument();
  expect(screen.getAllByText("Sem registro").length).toBeGreaterThan(0);
});
it("shows an explicit empty state", () => {
  render(<ClinicalChart title="Teste" unit="h" from="2026-01-01" to="2026-01-03" labels={["Sono"]} series={[]} />);
  expect(screen.getByText("Nenhum registro neste período")).toBeInTheDocument();
});

it("explains when a selected source has records but no usable values", () => {
  render(<ClinicalChart title="Sono" unit="h" from="2026-01-01" to="2026-01-03" labels={["Sono"]} series={[{key:"a",source:"Synthetic",points:[{date:"2026-01-01",values:[null]}]}]} />);
  expect(screen.getByText("Sem valores utilizáveis para esta fonte no período")).toBeInTheDocument();
});
