"use client";
import {
  Area,
  ComposedChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DoseMarker } from "@/features/treatment/presentation";
import { useId } from "react";
import type { WeightTrend } from "@/lib/contracts";
import { chartPoints, formatDate, formatDecimal } from "@/lib/presentation";
export function WeightChart({
  points,
  connect,
  markers = [],
  period,
  sourceLabel,
}: {
  points: WeightTrend["points"];
  connect: boolean;
  markers?: DoseMarker[];
  period?: {from: string; to: string};
  sourceLabel?: string;
}) {
  const id = useId().replaceAll(":", "");
  const data = chartPoints(points);
  const hasMeasurements = data.some(point => point.value !== null);
  // Events have their own date positions even when no weight scale exists.
  if (!hasMeasurements && markers.length && period) {
    const first = Date.parse(period.from), duration = Date.parse(period.to) - first;
    return <div className="weight-chart empty-event-chart" role="img" aria-label="Aplicações relatadas no período, sem medições de peso">
      <div className="event-only-plot">{markers.map((marker,index) => <span key={marker.date} className="application-reference-line event-only-line"
        style={{left:`${(Date.parse(marker.date) - first) / duration * 100}%`}}>
        <span className="event-only-label" style={{top:index % 2 * 18}} tabIndex={0}
          title={`${formatDate(marker.date)} · ${marker.doseMg} mg · ${marker.source} · ${marker.verification}`}>
          {formatDecimal(marker.doseMg)} mg
        </span>
      </span>)}</div>
      <div className="event-only-range"><span>{formatDate(period.from)}</span><span>{formatDate(period.to)} · exclusivo</span></div>
    </div>;
  }
  return (
    <div
      className="weight-chart"
      role="img"
      aria-label={`Gráfico de peso em quilogramas${sourceLabel ? ` · ${sourceLabel}` : ""}. Os valores exatos estão na tabela de medições.`}
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        minWidth={0}
        initialDimension={{ width: 720, height: 270 }}
      >
        <ComposedChart
          data={data}
          margin={{ top: 20, right: 18, bottom: 8, left: 0 }}
          accessibilityLayer
        >
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#16a89a" stopOpacity={0.15} />
              <stop offset="100%" stopColor="#16a89a" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 5"
            vertical={false}
            stroke="#e8edf2"
          />
          <XAxis
            dataKey="timestamp"
            type="number"
            domain={period ? [Date.parse(period.from), Date.parse(period.to) - 1] : ["dataMin", "dataMax"]}
            tickFormatter={(value: number) =>
              new Intl.DateTimeFormat("pt-BR", {
                day: "2-digit",
                month: "short",
                timeZone: "UTC",
              }).format(new Date(value))
            }
            tick={{ fontSize: 11, fill: "#66768b" }}
            axisLine={false}
            tickLine={false}
            minTickGap={36}
          />
          <YAxis
            domain={["auto", "auto"]}
            tick={{ fontSize: 11, fill: "#66768b" }}
            tickFormatter={(value: number) => formatDecimal(String(value))}
            axisLine={false}
            tickLine={false}
            width={48}
          />
          <Tooltip
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as
                ReturnType<typeof chartPoints>[number] | undefined;
              return active && point ? (
                <div className="chart-tooltip">
                  <strong>{formatDecimal(point.original)} kg</strong>
                  <span>
                    {formatDate(new Date(point.timestamp).toISOString())} · UTC
                  </span>
                  {sourceLabel && <span>{sourceLabel}</span>}
                  <span>{point.source}</span>
                </div>
              ) : null;
            }}
          />
          {markers.map((marker,index) => <ReferenceLine
            key={marker.date}
            className="application-reference-line"
            x={Date.parse(marker.date + "T00:00:00Z")}
            stroke="#9a57a5" strokeDasharray="5 4"
            label={({viewBox}) => {
              const box = viewBox as {x?: number; y?: number};
              return <text textAnchor="end" x={(box.x ?? 0) - 4} y={(box.y ?? 0) + 12 + (index % 2) * 15} fill="#795087" fontSize={11} tabIndex={0}>
                <title>{`${marker.name} · ${formatDecimal(marker.doseMg)} mg · ${formatDate(marker.date)} · ${marker.source} · ${marker.verification} · ${marker.notes}`}</title>
                {formatDecimal(marker.doseMg)} mg
              </text>;
            }}
          />)}
          {connect && (
            <Area
              dataKey="value"
              type="linear"
              stroke="none"
              fill={`url(#${id})`}
              connectNulls={false}
              isAnimationActive={false}
            />
          )}
          <Line
            dataKey="value"
            type="linear"
            stroke={connect ? "#159c90" : "transparent"}
            strokeWidth={2.5}
            dot={{ r: 4, fill: "#159c90", stroke: "white", strokeWidth: 2 }}
            activeDot={{ r: 6 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
