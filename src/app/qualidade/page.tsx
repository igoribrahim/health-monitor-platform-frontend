import type { Metadata } from "next";
import { getDataQuality } from "@/lib/data";
import { formatDate, formatDecimal, metricLabels } from "@/lib/presentation";
import {
  ContextNote,
  EmptyState,
  ErrorState,
  Limitations,
  PageHeader,
  StatusBadge,
} from "@/components/analytics-ui";
import { Card } from "@/components/ui/card";
import type { Availability } from "@/lib/contracts";
export const metadata: Metadata = { title: "Qualidade dos dados" };
export default async function QualityPage() {
  const result = await getDataQuality();
  const legend: Availability[] = [
    "available",
    "missing",
    "stale",
    "ambiguous_sources",
    "insufficient_data",
  ];
  return (
    <>
      <PageHeader
        title="Qualidade dos dados"
        description="Entenda a disponibilidade, a origem e o período observado em cada métrica."
      />
      {!result.ok ? (
        <ErrorState error={result.error} />
      ) : (
        <>
          <section className="stat-grid">
            <div>
              <span>Métricas acompanhadas</span>
              <strong>{result.data.metrics.length}</strong>
              <small>Contratos disponíveis na API</small>
            </div>
            <div>
              <span>Disponíveis</span>
              <strong>
                {
                  result.data.metrics.filter(
                    (metric) => metric.status === "available",
                  ).length
                }
              </strong>
              <small>Não é uma classificação clínica</small>
            </div>
            <div>
              <span>Sem registros</span>
              <strong>
                {
                  result.data.metrics.filter(
                    (metric) => metric.status === "missing",
                  ).length
                }
              </strong>
              <small>Não representam valores iguais a zero</small>
            </div>
          </section>
          <section
            className="status-legend"
            aria-label="Legenda de disponibilidade"
          >
            {legend.map((status) => (
              <StatusBadge key={status} status={status} />
            ))}
          </section>
          <Card className="quality-table-panel">
            <div className="panel-heading">
              <div>
                <h2>Disponibilidade por métrica</h2>
                <p>
                  Avaliação da API: {formatDate(result.data.evaluated_at, true)}{" "}
                  · UTC
                </p>
              </div>
            </div>
            {result.data.metrics.every((metric) => metric.count === 0) && (
              <EmptyState
                title="Ainda não há medições disponíveis"
                description="As métricas permanecem listadas para indicar a ausência de registros."
              />
            )}
            <div className="table-scroll">
              <table className="quality-table">
                <caption className="sr-only">
                  Contagens, cobertura observada e limitações por métrica
                </caption>
                <thead>
                  <tr>
                    <th>Métrica</th>
                    <th>Medições</th>
                    <th>Período observado (UTC)</th>
                    <th>Fontes</th>
                    <th>Dias com / sem início de registro</th>
                    <th>Status e limitações</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.metrics.map((metric) => (
                    <tr key={metric.metric}>
                      <td>
                        <strong>
                          {metricLabels[metric.metric] ?? "Outra métrica"}
                        </strong>
                      </td>
                      <td>{formatDecimal(String(metric.count))}</td>
                      <td>
                        <span>{formatDate(metric.first_at)}</span>
                        <small>até {formatDate(metric.last_at)}</small>
                      </td>
                      <td>{metric.source_count ?? 0}</td>
                      <td>
                        <strong>
                          {metric.days_with_record_starts ?? 0} /{" "}
                          {metric.days_without_record_starts ?? 0}
                        </strong>
                      </td>
                      <td>
                        <StatusBadge status={metric.status} />
                        <Limitations codes={metric.limitations} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
      <ContextNote>
        Os dias sem início de registro são definidos pela API entre o primeiro e
        o último início observado. Lacunas não comprovam falha de coleta; dias
        com registros não comprovam uso contínuo. Não há pontuação de qualidade
        clínica.
      </ContextNote>
    </>
  );
}
