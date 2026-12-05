import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { WeightChart } from "@/components/weight-chart";
import { doseMarkers } from "@/features/treatment/presentation";
import { treatmentFixture } from "@/features/treatment/fixture";
vi.mock("recharts", () => ({
  ResponsiveContainer: ({children}:{children:React.ReactNode}) => <div>{children}</div>,
  ComposedChart: ({children,data}:{children:React.ReactNode;data:{value:number|null}[]}) => <svg><text data-testid="plotted-values">{JSON.stringify(data.map(p => p.value))}</text>{children}</svg>,
  YAxis: ({domain,hide}:{domain:unknown;hide:boolean}) => <text data-testid="event-axis">{JSON.stringify({domain,hide})}</text>,
  ReferenceLine: ({x}:{x:number}) => <text data-testid="application-event">{x}</text>,
  XAxis: () => null, CartesianGrid: () => null, Line: () => null, Area: () => null, Tooltip: () => null,
}));
it("positions independent application events without a weight axis or artificial weight values", () => {
  const period={from:"2026-09-15",to:"2026-10-07"};
  render(<WeightChart connect={false} period={period} points={[{timestamp:"2026-09-15T00:00:00Z",end_at:"2026-09-15T00:00:00Z",value:null,unit:"kg",source:"Sem registro"}]} markers={doseMarkers(treatmentFixture.medications,period)} />);
  expect(screen.queryByTestId("event-axis")).not.toBeInTheDocument();
  expect(screen.queryByTestId("plotted-values")).not.toBeInTheDocument();
  expect(screen.getByRole("img",{name:/Aplicações relatadas.*sem medições de peso/})).toBeInTheDocument();
  expect(document.querySelectorAll(".application-reference-line")).toHaveLength(4);
  expect(document.querySelector(".application-reference-line")).toHaveStyle({left:"4.545454545454546%"});
});
