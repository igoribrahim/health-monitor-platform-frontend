"use client";
import { useState } from "react";
import { doseMarkers, weightWithGaps } from "@/features/treatment/presentation";
import type { Medication } from "@/features/treatment/presentation";
import { observationBounds } from "@/features/treatment/weight-observations";
import { WeightIndicators } from "./weight-indicators";
import { DoseMarkers } from "./dose-markers";
import { formatPercent } from "@/lib/presentation";
import Link from "next/link";
import { ArrowRight, ChartNoAxesCombined } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { WeightChart } from "./weight-chart";
import { EmptyState, Limitations, StatusBadge } from "./analytics-ui";
import { formatDate, formatDecimal } from "@/lib/presentation";
import type { WeightTrend } from "@/lib/contracts";
export function WeightPanel({
  data,
  preview = false,
  applications,
  sourceLabel,
  discrete = false,
  compact = false,
}: {
  data: WeightTrend;
  preview?: boolean;
  applications?: Medication[];
  sourceLabel?: string;
  discrete?: boolean;
  compact?: boolean;
}) {
  const [showApplications, setShowApplications] = useState(false);
  const period = {from:data.from_at.slice(0,10),to:data.to_at.slice(0,10)};
  const markers = applications && showApplications ? doseMarkers(applications, period) : [];
  const bounds = observationBounds(data.status !== "ambiguous_sources" ? data.points : []);
  const usable = data.points.some((point) => point.value !== null);
  return (
    <Card className={compact ? "weight-panel clinical-panel source-weight-panel" : "weight-panel"}>
      <div className="panel-heading">
        <div>
          <h2>
            <ChartNoAxesCombined size={18} aria-hidden="true" />
            Evolução do peso{sourceLabel ? ` · ${sourceLabel}` : ""}
          </h2>
          <p>
            {formatDate(data.from_at)} a {formatDate(data.to_at)} · fim
            exclusivo · UTC
          </p>
        </div>
        {preview ? (
          <Link href="/peso" className="text-link">
            Ver detalhes
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        ) : (
          <StatusBadge status={data.status} />
        )}
      </div>
      <CardContent className="chart-content">
        {applications && <label className="application-toggle"><input type="checkbox" checked={showApplications} onChange={e => setShowApplications(e.target.checked)} /> Exibir aplicações relatadas de tirzepatida</label>}
        {compact && <WeightIndicators compact summary={{...bounds,changeKg:data.change_kg ?? null,changePercent:data.change_percent ?? null}} />}
        {data.count === 0 || !usable ? (<>
          <EmptyState
            title="Sem medições de peso neste período"
            description="Escolha outro período. A ausência de registros não é um valor igual a zero."
          />
          {markers.length > 0 && <WeightChart points={weightWithGaps([],period)} connect={false} markers={markers} period={period} sourceLabel={sourceLabel} />}
        </>) : (
          <>
            {!compact && <div className="chart-summary">
              <div>
                <span className="chart-caption">
                  PESO REGISTRADO <span>· kg</span>
                </span>
                <p>
                  {data.count} medições{" "}
                  <span>Sem interpolação de valores ausentes</span>
                </p>
              </div>
              <div className="change-tag">
                {data.change_kg == null
                  ? "Variação não disponível"
                  : `${formatDecimal(data.change_kg)} kg`}
                {data.change_percent != null && (
                  <span>{formatPercent(data.change_percent)}%</span>
                )}
              </div>
            </div>}
            <WeightChart
              points={applications ? weightWithGaps(data.points, period) : data.points}
              markers={markers}
              period={applications ? period : undefined}
              connect={!discrete && data.status === "available"}
              sourceLabel={sourceLabel}
            />
            {!compact && data.status !== "available" && (
              <div className="chart-status">
                <StatusBadge status={data.status} />
                <span>Pontos preservados; sem linha ou variação inferida.</span>
              </div>
            )}
            <div className="chart-legend">
              <span />
              {sourceLabel ?? "Medição de peso"}
              <span className="legend-muted">
                Fonte:{" "}
                {[...new Set(data.points.map((point) => point.source))].join(
                  " · ",
                )}
              </span>
            </div>
          </>
        )}
        {applications && showApplications && <><DoseMarkers markers={markers} /><p className="sample-note">Dose relatada não equivale a dose documentada ou verificada. Proximidade temporal não estabelece causalidade.</p></>}
        {!compact && <Limitations codes={data.limitations} />}
        {!preview && data.points.length > 0 && (
          <details className="measurement-details">
            <summary>Ver medições e valores exatos</summary>
            {compact && <Limitations codes={data.limitations} />}
            <div className="table-scroll">
              <table>
                <caption className="sr-only">
                  {discrete ? "Avaliações corporais por data; horário não informado" : "Medições de peso em UTC, preservando a precisão da API"}
                </caption>
                <thead>
                  <tr>
                    <th>{discrete ? "Data da avaliação (UTC)" : "Data e hora (UTC)"}</th>
                    <th>Peso</th>
                    <th>Fonte</th>
                  </tr>
                </thead>
                <tbody>
                  {data.points.map((point, index) => (
                    <tr key={`${point.timestamp}-${index}`}>
                      <td>{formatDate(point.timestamp, !discrete)}</td>
                      <td>
                        {formatDecimal(point.value)}
                        {point.value !== null ? " kg" : ""}
                      </td>
                      <td>{point.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
