import { selectedPeriod } from "@/lib/period";
import type { Metadata } from "next";
import { getActivitySummary, getStepsBySource, portalMode } from "@/lib/data";
import {
  defaultPeriod,
  formatDate,
  formatDecimal,
} from "@/lib/presentation";
import {
  ContextNote,
  EmptyState,
  ErrorState,
  Limitations,
  PageHeader,
  PeriodFilter,
  StatusBadge,
} from "@/components/analytics-ui";
import { ClinicalChart } from "@/components/clinical-chart";
import { Card } from "@/components/ui/card";
export const metadata: Metadata = { title: "Atividade física" };
type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const coverageLabels = {
  none: "Sem informação",
  partial_intervals: "Intervalos parciais",
  complete_intervals: "Intervalos completos",
  indeterminate: "Cobertura indeterminada",
};
export default async function ActivityPage({ searchParams }: Props) {
  const period = await selectedPeriod(await searchParams, "steps");
  const result = period.ok ? await getActivitySummary(period.data) : period;
  const sourceResult = period.ok ? await getStepsBySource(period.data) : period;
  const max = result.ok
    ? Math.max(1, ...result.data.days.map((day) => day.steps ?? 0))
    : 1;
  return (
    <>
      <PageHeader
        title="Atividade física"
        description="Passos diários com transparência sobre fontes, intervalos e lacunas."
      />
      <PeriodFilter
        period={period.ok ? period.data : defaultPeriod}
        demo={portalMode() === "demo"}
      />
      {!result.ok ? (
        <ErrorState error={result.error} />
      ) : (
        <>
          <section className="stat-grid four" aria-label="Cobertura do período">
            <div>
              <span>Dias com registros</span>
              <strong>{result.data.days_with_records}</strong>
              <small>Presença de informações</small>
            </div>
            <div>
              <span>Dias sem registros</span>
              <strong>{result.data.days_without_records}</strong>
              <small>Não equivalem a zero passos</small>
            </div>
            <div>
              <span>Dias com totais confiáveis</span>
              <strong>{result.data.days_with_reliable_totals}</strong>
              <small>Conforme critérios da API</small>
            </div>
            <div>
              <span>Cobertura de registros</span>
              <strong>{formatDecimal(result.data.coverage_percent)}%</strong>
              <small>Não indica uso contínuo</small>
            </div>
          </section>
          <Card className="activity-panel">
            <div className="panel-heading">
              <div>
                <h2>Registros diários de passos</h2>
                <p>
                  Valores ausentes são preservados; nenhuma fonte é somada pelo
                  portal.
                </p>
              </div>
            </div>
            {result.data.days_with_records === 0 && (
              <EmptyState
                title="Nenhum registro de atividade neste período"
                description="Os dias sem informação permanecem sem total de passos."
              />
            )}
            <div className="table-scroll">
              <table className="activity-table">
                <caption className="sr-only">
                  Passos por dia em UTC, fontes e limitações
                </caption>
                <thead>
                  <tr>
                    <th>Dia (UTC)</th>
                    <th>Passos diários</th>
                    <th>Disponibilidade</th>
                    <th>Origem e contexto</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.days.map((day) => (
                    <tr key={day.date}>
                      <td>
                        <strong>{formatDate(day.date)}</strong>
                      </td>
                      <td>
                        {day.steps == null ? (
                          <div className="missing-total">
                            <span aria-hidden="true">—</span>
                            <small>Sem total confiável</small>
                          </div>
                        ) : (
                          <div className="step-total">
                            <strong>
                              {formatDecimal(String(day.steps))} passos
                            </strong>
                            <div className="step-track" aria-hidden="true">
                              <span
                                style={{ width: `${(day.steps / max) * 100}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </td>
                      <td>
                        <StatusBadge status={day.status} />
                        <small className="coverage-label">
                          {coverageLabels[day.coverage]}
                        </small>
                      </td>
                      <td>
                        <div className="source-caption">
                          {day.sources.length
                            ? day.sources.join(" · ")
                            : "Nenhuma fonte disponível"}
                        </div>
                        <small>
                          {day.source_count}{" "}
                          {day.source_count === 1
                            ? "identidade de fonte"
                            : "identidades de fonte"}{" "}
                          · {day.measurement_count} registros
                        </small>
                        <Limitations codes={day.limitations} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
      {!sourceResult.ok ? <ErrorState error={sourceResult.error} /> : period.ok && <ClinicalChart title="Passos diários por fonte" unit="passos" from={period.data.from} to={period.data.to} labels={["Subtotal dos intervalos observados"]} series={sourceResult.data.series.map(s => ({key:s.source_key,source:s.source,points:s.days.map(d => ({date:d.date,values:[(d.observed_steps ?? d.steps) == null ? null : String(d.observed_steps ?? d.steps)]}))}))} />}
      <ContextNote>
        O gráfico apresenta o subtotal dos intervalos registrados, que pode cobrir apenas parte do dia. Sobreposições permanecem sem valor. Cobertura é o percentual de dias com algum registro, não o tempo de uso
        do dispositivo. Dias parciais, intervalos sobrepostos e fontes ambíguas
        permanecem sem total diário. Cada identidade de fonte/dispositivo é selecionada separadamente; nomes iguais não implicam a mesma identidade.
      </ContextNote>
    </>
  );
}
