"use client";

import {
  AlertTriangle,
  ArrowRight,
  CircleAlert,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import { AiExecutivePanel } from "@/components/diagnostics/ai-executive-panel";
import { PanelCard } from "@/components/panel-card";
import type { ExecutiveDiagnosticReport } from "@/lib/ai-diagnostic";
import type {
  AlertSeverity,
  DiagnosticReport,
  OverallStatus,
} from "@/lib/diagnostic-engine";

function severityStyles(severity: AlertSeverity) {
  if (severity === "alta") {
    return {
      badge: "bg-red-50 text-red-700 border-red-100",
      icon: "text-red-600",
    };
  }

  if (severity === "media") {
    return {
      badge: "bg-amber-50 text-amber-700 border-amber-100",
      icon: "text-amber-600",
    };
  }

  return {
    badge: "bg-sky-50 text-sky-700 border-sky-100",
    icon: "text-sky-600",
  };
}

function statusStyles(status: OverallStatus) {
  if (status === "critica") {
    return {
      chip: "bg-red-50 text-red-700 border-red-100",
      panel: "from-red-50/95 to-white",
      icon: ShieldAlert,
    };
  }

  if (status === "atencao") {
    return {
      chip: "bg-amber-50 text-amber-700 border-amber-100",
      panel: "from-amber-50/95 to-white",
      icon: CircleAlert,
    };
  }

  return {
    chip: "bg-emerald-50 text-emerald-700 border-emerald-100",
    panel: "from-emerald-50/95 to-white",
    icon: ShieldCheck,
  };
}

function severityLabel(severity: AlertSeverity) {
  if (severity === "alta") {
    return "Alta";
  }

  if (severity === "media") {
    return "Media";
  }

  return "Baixa";
}

export function DiagnosticsSection({
  report,
  executiveReport,
  hasSourceData,
  hasFilteredData,
}: {
  report: DiagnosticReport;
  executiveReport: ExecutiveDiagnosticReport;
  hasSourceData: boolean;
  hasFilteredData: boolean;
}) {
  const status = statusStyles(report.status);
  const StatusIcon = status.icon;

  if (hasSourceData && !hasFilteredData) {
    return (
      <section className="mt-6">
        <div className="rounded-[32px] border border-dashed border-[var(--border)] bg-white/60 px-6 py-12 text-center">
          <p className="font-[family-name:var(--font-heading)] text-2xl font-semibold text-ink-900">
            Nenhum dado encontrado para os filtros atuais
          </p>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-ink-500">
            Ajuste periodo, canal, campanha ou responsavel para voltar a visualizar
            alertas, oportunidades e a leitura executiva deste painel.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mt-6 space-y-4">
      <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4">
          <PanelCard
            eyebrow="Alertas e diagnostico"
            title="Resumo geral da operacao"
            description="Leitura automatica baseada nas regras do MVP para priorizar os gargalos mais urgentes."
          >
            <div
              className={`rounded-[28px] border border-[var(--border)] bg-gradient-to-br ${status.panel} p-6`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${status.chip}`}>
                    {report.headline}
                  </span>
                  <h3 className="mt-4 font-[family-name:var(--font-heading)] text-3xl font-semibold text-ink-900">
                    Diagnostico inicial do painel
                  </h3>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-600">{report.summary}</p>
                </div>

                <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-white/85 shadow-sm">
                  <StatusIcon className="h-7 w-7 text-ink-900" />
                </div>
              </div>
            </div>
          </PanelCard>

          <PanelCard
            eyebrow="Alertas automaticos"
            title="Prioridades encontradas"
            description="Cada alerta traz gravidade, contexto e recomendacao pratica para a proxima acao."
          >
            <div className="space-y-3">
              {report.alerts.length > 0 ? (
                report.alerts.map((alert) => {
                  const severity = severityStyles(alert.severity);

                  return (
                    <article
                      key={alert.id}
                      className="rounded-[26px] border border-[var(--border)] bg-white/80 p-5 shadow-sm"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-3">
                          <div className="mt-1 flex h-10 w-10 items-center justify-center rounded-2xl bg-ink-100">
                            <AlertTriangle className={`h-5 w-5 ${severity.icon}`} />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-base font-semibold text-ink-900">{alert.title}</h4>
                              <span
                                className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${severity.badge}`}
                              >
                                Gravidade {severityLabel(alert.severity)}
                              </span>
                            </div>
                            <p className="mt-3 text-sm leading-6 text-ink-600">{alert.description}</p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 rounded-[20px] border border-[var(--border)] bg-brand-50/60 px-4 py-4">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                          Recomendacao pratica
                        </p>
                        <p className="mt-2 text-sm leading-6 text-ink-700">{alert.recommendation}</p>
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="rounded-[26px] border border-dashed border-[var(--border)] bg-white/60 px-6 py-10 text-center">
                  <p className="font-[family-name:var(--font-heading)] text-xl font-semibold text-ink-900">
                    Nenhum alerta automatico relevante por enquanto
                  </p>
                  <p className="mt-3 text-sm leading-6 text-ink-500">
                    Assim que as planilhas forem importadas, o sistema passa a avaliar funil,
                    volume, custo e desempenho por canal.
                  </p>
                </div>
              )}
            </div>
          </PanelCard>
        </div>

        <div className="space-y-4">
          <PanelCard
            eyebrow="Radar executivo"
            title="Leitura rapida para decisao"
            description="Resumo das frentes que mais merecem atencao na operacao."
          >
            <div className="space-y-3">
              <article className="rounded-[24px] border border-[var(--border)] bg-white/80 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                  Melhor canal
                </p>
                <p className="mt-2 text-base font-semibold text-ink-900">
                  {executiveReport.bestChannel?.name ?? "Ainda sem leitura suficiente"}
                </p>
                <p className="mt-2 text-sm leading-6 text-ink-600">
                  {executiveReport.bestChannel?.description ??
                    "Assim que os dados forem importados, o painel vai destacar o canal mais consistente."}
                </p>
              </article>

              <article className="rounded-[24px] border border-[var(--border)] bg-white/80 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                  Pior canal
                </p>
                <p className="mt-2 text-base font-semibold text-ink-900">
                  {executiveReport.worstChannel?.name ?? "Sem alerta forte por enquanto"}
                </p>
                <p className="mt-2 text-sm leading-6 text-ink-600">
                  {executiveReport.worstChannel?.description ??
                    "O sistema ainda nao encontrou um canal claramente ineficiente."}
                </p>
              </article>

              <article className="rounded-[24px] border border-[var(--border)] bg-white/80 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                  Gargalo do funil
                </p>
                <p className="mt-2 text-base font-semibold text-ink-900">
                  {executiveReport.funnelBottleneck.stage}
                </p>
                <p className="mt-2 text-sm leading-6 text-ink-600">
                  {executiveReport.funnelBottleneck.description}
                </p>
              </article>
            </div>
          </PanelCard>

          <PanelCard
            eyebrow="Oportunidades"
            title="Espacos de ganho identificados"
            description="Leituras objetivas que ajudam a decidir onde atacar primeiro."
          >
            <div className="space-y-3">
              {report.opportunities.map((opportunity) => (
                <article
                  key={opportunity.title}
                  className="rounded-[24px] border border-[var(--border)] bg-white/80 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold text-ink-900">{opportunity.title}</h4>
                      <p className="mt-2 text-sm leading-6 text-ink-600">{opportunity.description}</p>
                    </div>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-brand-600" />
                  </div>
                </article>
              ))}
            </div>
          </PanelCard>
        </div>
      </div>

      <AiExecutivePanel report={executiveReport} />
    </section>
  );
}
