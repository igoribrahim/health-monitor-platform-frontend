import Link from "next/link";
import {
  Scale,
  HeartPulse,
  Moon,
  Footprints,
  CloudDownload,
  ArrowRight,
  CalendarDays,
  Clock3,
  Layers3,
  ShieldCheck,
} from "lucide-react";
import { getHealthSummary, getWeightTrend, portalMode } from "@/lib/data";
import { defaultPeriod, formatDate, periodFromLatest } from "@/lib/presentation";
import {
  ContextNote,
  ErrorState,
  IndicatorCard,
  PageHeader,
  QualityList,
} from "@/components/analytics-ui";
import { WeightPanel } from "@/components/weight-panel";
import { Card } from "@/components/ui/card";
export default async function OverviewPage() {
  const summary = await getHealthSummary();
  const period = portalMode() === "demo" ? defaultPeriod : periodFromLatest(summary.ok ? summary.data.latest_weight.timestamp : null) ?? periodFromLatest(new Date().toISOString())!;
  const weight = summary.ok ? await getWeightTrend(period) : summary;
  return (
    <>
      <PageHeader
        title="Visão geral"
        description="Seus dados de saúde conectados a quem cuida de você."
      >
        <div className="reference-period">
          <CalendarDays size={17} aria-hidden="true" />
          <span>
            {formatDate(period.from)} – {formatDate(period.to)} <small>Prévia · UTC · fim exclusivo</small>
          </span>
        </div>
      </PageHeader>
      {!summary.ok ? (
        <ErrorState error={summary.error} />
      ) : (
        <>
          <div className="import-strip">
            <CloudDownload size={16} aria-hidden="true" />
            <span>
              Última importação{" "}
              <strong>
                {formatDate(summary.data.last_import_at, true)}
                {summary.data.last_import_at ? " · UTC" : ""}
              </strong>
            </span>
            <span className="import-caption">
              A data da importação não atualiza a data das medições.
            </span>
          </div>
          <section
            className="indicator-grid"
            aria-label="Indicadores principais"
          >
            <IndicatorCard
              title="Último peso"
              indicator={summary.data.latest_weight}
              icon={<Scale size={19} aria-hidden="true" />}
            />
            <IndicatorCard
              title="Frequência em repouso"
              indicator={summary.data.latest_resting_heart_rate}
              icon={<HeartPulse size={19} aria-hidden="true" />}
            />
            <IndicatorCard
              title="Último registro de sono"
              kind="sleep"
              indicator={summary.data.latest_sleep}
              icon={<Moon size={19} aria-hidden="true" />}
            />
            <IndicatorCard
              title="Último registro de passos"
              indicator={summary.data.last_steps_record}
              icon={<Footprints size={19} aria-hidden="true" />}
            />
          </section>
          <p className="sample-note">
            Passos exibidos acima representam um registro isolado, não um total
            diário reconciliado.
          </p>
        </>
      )}
      <section
        className="overview-panels"
        aria-label="Evolução e disponibilidade"
      >
        <div>
          {weight.ok ? (
            <WeightPanel data={weight.data} preview />
          ) : (
            <ErrorState error={weight.error} />
          )}
        </div>
        {summary.ok && (
          <Card className="quality-panel">
            <div className="panel-heading">
              <div>
                <h2>Qualidade dos dados</h2>
                <p>Disponibilidade por métrica</p>
              </div>
              <span className="subtle-icon">
                <Layers3 size={19} aria-hidden="true" />
              </span>
            </div>
            <QualityList
              metrics={summary.data.metrics.filter((metric) =>
                ["weight", "resting_heart_rate", "sleep", "steps"].includes(
                  metric.metric,
                ),
              )}
            />
            <Link href="/qualidade" className="panel-bottom-link">
              Ver todas as métricas <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Card>
        )}
      </section>
      <ContextNote>
        Ausência de dados não significa ausência de atividade. Registros
        parciais ou de fontes diferentes não são somados automaticamente.
      </ContextNote>
      <section className="interpretation-section">
        <h2>O contexto faz parte da informação</h2>
        <div className="interpretation-grid">
          <div>
            <Clock3 size={19} aria-hidden="true" />
            <h3>Observe as datas</h3>
            <p>
              Dados antigos continuam visíveis, sempre identificados como
              desatualizados.
            </p>
          </div>
          <div>
            <Layers3 size={19} aria-hidden="true" />
            <h3>Considere a origem</h3>
            <p>
              Fontes e dispositivos distintos podem registrar intervalos
              sobrepostos.
            </p>
          </div>
          <div>
            <ShieldCheck size={19} aria-hidden="true" />
            <h3>Sem conclusões automáticas</h3>
            <p>
              O portal organiza registros e não gera diagnósticos ou
              classificações clínicas.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
