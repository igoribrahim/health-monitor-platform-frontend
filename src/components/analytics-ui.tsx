import {
  CircleCheck,
  CircleDashed,
  Clock3,
  Layers3,
  Info,
  AlertCircle,
  Database,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type {
  Availability,
  Indicator,
  PortalError,
  MetricQuality,
  Period,
} from "@/lib/contracts";
import {
  formatDate,
  formatDecimal,
  limitationLabel,
  metricLabels,
  sleepLabel,
  statusLabels,
} from "@/lib/presentation";
import { Button } from "./ui/button";

const statusIcons = {
  available: CircleCheck,
  missing: CircleDashed,
  stale: Clock3,
  ambiguous_sources: Layers3,
  insufficient_data: Info,
};
export function StatusBadge({ status }: { status: Availability }) {
  const Icon = statusIcons[status];
  return (
    <Badge variant="outline" className={`status-badge status-${status}`}>
      <Icon aria-hidden="true" size={13} />
      {statusLabels[status]}
    </Badge>
  );
}
export function PageHeader({
  eyebrow = "Paciente autorizado",
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-description">{description}</p>
      </div>
      {children}
    </header>
  );
}
export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="empty-state">
      <Database size={26} aria-hidden="true" />
      <span className="eyebrow">HealthSync · Acompanhamento com contexto</span>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
export function ErrorState({ error }: { error: PortalError }) {
  return (
    <div role="alert" className="error-state">
      <AlertCircle size={22} aria-hidden="true" />
      <div>
        <h2>Não foi possível exibir os dados</h2>
        <p>{error.message}</p>
      </div>
    </div>
  );
}
export function IndicatorCard({
  title,
  indicator,
  kind,
  icon,
}: {
  title: string;
  indicator: Indicator;
  kind?: "sleep";
  icon: React.ReactNode;
}) {
  const value =
    kind === "sleep"
      ? sleepLabel(indicator.value)
      : formatDecimal(indicator.value);
  return (
    <Card className="indicator-card">
      <div className="indicator-top">
        <span>{title}</span>
        <span className={`metric-icon ${kind === "sleep" ? "violet" : ""}`}>
          {icon}
        </span>
      </div>
      <p
        className={`indicator-value ${kind === "sleep" ? "category-value" : ""}`}
      >
        {value}
        {indicator.value != null && indicator.unit && (
          <span>{indicator.unit === "count" ? "passos" : indicator.unit}</span>
        )}
      </p>
      <StatusBadge status={indicator.status} />
      <div className="indicator-meta">
        <p>
          {formatDate(indicator.timestamp)}
          {indicator.timestamp ? " · UTC" : ""}
        </p>
        <p>
          {indicator.source
            ? `Fonte: ${indicator.source}`
            : "Origem não disponível"}
        </p>
      </div>
      {indicator.status === "stale" && (
        <p className="indicator-note">
          Registro antigo; não representa o estado atual.
        </p>
      )}
    </Card>
  );
}
export function PeriodFilter({
  period,
  demo,
  demoRange,
}: {
  period: Period;
  demo: boolean;
  demoRange?: Period;
}) {
  return (
    <form method="get" className="period-filter" aria-label="Filtro de período">
      <div>
        <label htmlFor="from">De</label>
        <input
          id="from"
          name="from"
          type="date"
          required
          defaultValue={period.from}
          min={demo ? demoRange?.from ?? "2026-09-01" : undefined}
          max={demo ? (demoRange ? new Date(Date.parse(demoRange.to) - 86400000).toISOString().slice(0,10) : "2026-09-30") : undefined}
        />
      </div>
      <span className="period-divider" aria-hidden="true">
        —
      </span>
      <div>
        <label htmlFor="to">Até (exclusivo)</label>
        <input
          id="to"
          name="to"
          type="date"
          required
          defaultValue={period.to}
          min={demo ? (demoRange ? new Date(Date.parse(demoRange.from) + 86400000).toISOString().slice(0,10) : "2026-09-02") : undefined}
          max={demo ? demoRange?.to ?? "2026-10-01" : undefined}
        />
      </div>
      <Button type="submit">Aplicar período</Button>
      <span className="period-timezone">Datas em UTC</span>
    </form>
  );
}
export function Limitations({ codes }: { codes: string[] | undefined }) {
  if (!codes?.length) return null;
  return (
    <ul className="limitations">
      {codes.map((code) => (
        <li key={code}>{limitationLabel(code)}</li>
      ))}
    </ul>
  );
}
export function QualityList({ metrics }: { metrics: MetricQuality[] }) {
  return (
    <ul className="quality-list">
      {metrics.map((metric) => (
        <li key={metric.metric}>
          <div>
            <span
              className={`quality-dot status-${metric.status}`}
              aria-hidden="true"
            />
            <div>
              <strong>{metricLabels[metric.metric] ?? "Outra métrica"}</strong>
              <small>
                {metric.count
                  ? `${formatDecimal(String(metric.count))} medições`
                  : "Nenhum registro disponível"}
              </small>
            </div>
          </div>
          <StatusBadge status={metric.status} />
        </li>
      ))}
    </ul>
  );
}
export function ContextNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="context-note">
      <Info size={17} aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}
