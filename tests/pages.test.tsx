import { render, screen, fireEvent, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import OverviewPage from "@/app/page";
import WeightPage from "@/app/peso/page";
import ActivityPage from "@/app/atividade/page";
import QualityPage from "@/app/qualidade/page";
import Loading from "@/app/loading";
import ErrorBoundary from "@/app/error";
import { StatusBadge, EmptyState } from "@/components/analytics-ui";
import { getWeightTrend } from "@/lib/data";
import {
  demoSummary,
  demoQuality,
  demoPeriod,
} from "@/features/analytics/demo";
import { defaultPeriod } from "@/lib/presentation";
vi.mock("@/components/weight-chart", () => ({
  WeightChart: () => <div aria-label="Gráfico de peso" />,
}));
vi.mock("@/lib/data", () => ({
  portalMode: () => "demo",
  getHealthSummary: vi.fn(),
  getWeightTrend: vi.fn(),
  getActivitySummary: vi.fn(),
  getDataQuality: vi.fn(),
  getStepsBySource: vi.fn(),
}));
import * as data from "@/lib/data";
beforeEach(() => {
  vi.mocked(data.getStepsBySource).mockResolvedValue({ok:true,data:{from_at:"2026-09-01T00:00:00Z",to_at:"2026-10-01T00:00:00Z",unit:"count",timezone:"UTC",series:[]}});
  vi.mocked(data.getHealthSummary).mockResolvedValue({
    ok: true,
    data: demoSummary,
  });
  vi.mocked(data.getDataQuality).mockResolvedValue({
    ok: true,
    data: demoQuality,
  });
  vi.mocked(data.getWeightTrend).mockResolvedValue(
    demoPeriod("weight", defaultPeriod),
  );
  vi.mocked(data.getActivitySummary).mockResolvedValue(
    demoPeriod("activity", defaultPeriod),
  );
});
describe("portal pages", () => {
  it("renders overview indicators with origin and availability", async () => {
    render(await OverviewPage());
    expect(
      screen.getByRole("heading", { name: "Visão geral" }),
    ).toBeInTheDocument();
    expect(screen.getByText("72,4")).toBeInTheDocument();
    expect(
      screen.getAllByText(/Balança de demonstração/).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("Desatualizado").length).toBeGreaterThan(0);
  });
  it("renders weight periods and API-provided changes", async () => {
    render(await WeightPage({ searchParams: Promise.resolve({}) }));
    expect(
      screen.getByRole("heading", { name: "Evolução do peso", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("De")).toHaveValue("2026-09-02");
    expect(screen.getByLabelText("Até (exclusivo)")).toHaveValue("2026-10-07");
    expect(screen.getByRole("heading", {name:"Composição corporal"})).toBeInTheDocument();
    expect(screen.getByRole("heading", {name:"Sintomas relatados"})).toBeInTheDocument();
    expect(screen.getByRole("list", {name:"Aplicações de tirzepatida"}).children).toHaveLength(6);
    expect(data.getWeightTrend).toHaveBeenCalledWith({from:"2026-09-02",to:"2026-10-07"});
    expect(screen.getAllByText(/−1,6/).length).toBeGreaterThan(0);
  });
  it("renders partial and ambiguous activity without manufactured totals", async () => {
    render(await ActivityPage({ searchParams: Promise.resolve({}) }));
    expect(
      screen.getByRole("heading", { name: "Atividade física" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Fontes ambíguas").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Sem total confiável/).length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText("0 passos")).toBeInTheDocument();
  });
  it("renders quality with a complete accessible status legend", async () => {
    render(await QualityPage());
    expect(
      screen.getByRole("heading", { name: "Qualidade dos dados" }),
    ).toBeInTheDocument();
    for (const label of [
      "Disponível",
      "Ausente",
      "Desatualizado",
      "Fontes ambíguas",
      "Dados insuficientes",
    ])
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
  });
  it("rejects invalid periods before fetching data", async () => {
    render(
      await WeightPage({
        searchParams: Promise.resolve({ from: "invalid", to: "2026-10-01" }),
      }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent("período válido");
    expect(getWeightTrend).not.toHaveBeenCalled();
  });
  it("shows safe server API errors", async () => {
    vi.mocked(data.getWeightTrend).mockResolvedValue({
      ok: false,
      error: { kind: "unauthorized", message: "Acesso não autorizado." },
    });
    render(await WeightPage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Acesso não autorizado.",
    );
  });
  it("renders loading and retry states without dumping exceptions", () => {
    const { unmount } = render(<Loading />);
    expect(screen.getByRole("status")).toHaveTextContent("Carregando");
    unmount();
    const reset = vi.fn();
    render(<ErrorBoundary error={new Error("PRIVATE_CANARY")} reset={reset} />);
    expect(screen.queryByText("PRIVATE_CANARY")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(reset).toHaveBeenCalledOnce();
  });
  it("renders empty and status states with text, not color alone", () => {
    render(
      <>
        <EmptyState
          title="Nenhuma medição"
          description="Escolha outro período."
        />
        <StatusBadge status="missing" />
      </>,
    );
    expect(screen.getByText("Nenhuma medição")).toBeInTheDocument();
    expect(screen.getByText("Ausente")).toBeInTheDocument();
  });
});

it("keeps absent changes unavailable for a single weight observation", async () => {
  const result = demoPeriod("weight", { from: "2026-09-01", to: "2026-09-02" });
  expect(result.ok).toBe(true);
  vi.mocked(data.getWeightTrend).mockResolvedValue(result);
  render(
    await WeightPage({
      searchParams: Promise.resolve({ from: "2026-09-01", to: "2026-09-02" }),
    }),
  );
  expect(within(screen.getByRole("region",{name:"Evolução do peso"})).getAllByText("Não disponível")).toHaveLength(2);
  expect(screen.queryByText("0%")).not.toBeInTheDocument();
  expect(screen.getAllByText("Dados insuficientes").length).toBeGreaterThan(0);
});
it("shows an empty weight period instead of a zero-valued series", async () => {
  vi.mocked(data.getWeightTrend).mockResolvedValue(
    demoPeriod("weight", { from: "2026-09-02", to: "2026-09-03" }),
  );
  render(
    await WeightPage({
      searchParams: Promise.resolve({ from: "2026-09-02", to: "2026-09-03" }),
    }),
  );
  expect(
    screen.getByText("Sem medições de peso neste período"),
  ).toBeInTheDocument();
  expect(within(screen.getByText("Sem medições de peso neste período").closest(".weight-panel") as HTMLElement).queryByLabelText("Gráfico de peso")).not.toBeInTheDocument();
});
