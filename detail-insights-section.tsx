"use client";

import { useMemo } from "react";
import {
  BarChart3,
  BriefcaseBusiness,
  ChevronRight,
  CircleOff,
  type LucideIcon,
  LineChart as LineChartIcon,
  Target,
  UserRound,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { PanelCard } from "@/components/panel-card";
import {
  buildDetailExplorerOptions,
  buildDetailView,
  type DetailEntityType,
  type DetailExplorerItem,
  type DetailSelection,
} from "@/lib/detail-insights";
import type { UploadState } from "@/types/spreadsheet";

type DetailInsightsSectionProps = {
  datasets: UploadState;
  hasSourceData: boolean;
  hasFilteredData: boolean;
  hasActiveFilters: boolean;
  selection: DetailSelection | null;
  onSelect: (selection: DetailSelection) => void;
  onClearSelection: () => void;
};

const pieColors = ["#3b6656", "#6a9b86", "#95b8a8", "#bdd4c8", "#dbe9e2", "#edf4f0"];

const typeMeta: Record<
  DetailEntityType,
  {
    label: string;
    title: string;
    description: string;
    icon: LucideIcon;
  }
> = {
  canal: {
    label: "Canal",
    title: "Aprofunde por canal",
    description: "Veja custo, conversao, campanhas e tendencia de cada origem.",
    icon: BarChart3,
  },
  campanha: {
    label: "Campanha",
    title: "Aprofunde por campanha",
    description: "Entenda eficiencia, comparacao e alertas de cada campanha.",
    icon: Target,
  },
  responsavel: {
    label: "Responsavel",
    title: "Aprofunde por responsavel",
    description: "Leia status, carteira, propostas e gargalos de cada pessoa.",
    icon: UserRound,
  },
};

function DetailListCard({
  type,
  items,
  onSelect,
}: {
  type: DetailEntityType;
  items: DetailExplorerItem[];
  onSelect: (selection: DetailSelection) => void;
}) {
  const meta = typeMeta[type];
  const Icon = meta.icon;

  return (
    <article className="rounded-[28px] border border-[var(--border)] bg-white/80 p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-[family-name:var(--font-heading)] text-xl font-semibold text-ink-900">
            {meta.title}
          </h3>
          <p className="mt-2 text-sm leading-6 text-ink-500">{meta.description}</p>
        </div>
      </div>

      <div className="mt-5 space-y-2">
        {items.length > 0 ? (
          items.map((item) => (
            <button
              key={`${type}-${item.name}`}
              type="button"
              onClick={() => onSelect({ type, value: item.name })}
              className="flex w-full items-center justify-between rounded-2xl border border-[var(--border)] bg-[linear-gradient(135deg,rgba(255,255,255,0.92),rgba(244,247,245,0.85))] px-4 py-3 text-left transition hover:border-brand-200 hover:bg-brand-50/60"
            >
              <div>
                <p className="text-sm font-semibold text-ink-900">{item.name}</p>
                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-ink-400">
                  {item.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-2 text-ink-500">
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink-700">
                  {item.count}
                </span>
                <ChevronRight className="h-4 w-4 text-brand-600" />
              </div>
            </button>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-white/70 px-4 py-6 text-sm leading-6 text-ink-500">
            Nenhum item disponivel neste recorte ainda.
          </div>
        )}
      </div>
    </article>
  );
}

function EmptyDrawerState({ message }: { message: string }) {
  return (
    <div className="rounded-[28px] border border-dashed border-[var(--border)] bg-white/75 px-6 py-10 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        <CircleOff className="h-6 w-6" />
      </div>
      <h4 className="mt-4 font-[family-name:var(--font-heading)] text-2xl font-semibold text-ink-900">
        Sem dados suficientes neste detalhe
      </h4>
      <p className="mt-3 text-sm leading-6 text-ink-500">{message}</p>
    </div>
  );
}

export function DetailInsightsSection({
  datasets,
  hasSourceData,
  hasFilteredData,
  hasActiveFilters,
  selection,
  onSelect,
  onClearSelection,
}: DetailInsightsSectionProps) {
  const explorerOptions = useMemo(() => buildDetailExplorerOptions(datasets), [datasets]);
  const detailView = useMemo(
    () => (selection ? buildDetailView(datasets, selection) : null),
    [datasets, selection],
  );

  return (
    <>
      <section className="mt-6">
        <PanelCard
          eyebrow="Analise aprofundada"
          title="Visoes de detalhe por canal, campanha e responsavel"
          description="Clique em qualquer item abaixo para abrir uma leitura mais profunda, com metricas, graficos e diagnostico contextual."
        >
          {!hasSourceData ? (
            <div className="rounded-[28px] border border-dashed border-[var(--border)] bg-white/70 px-5 py-10 text-center">
              <p className="font-[family-name:var(--font-heading)] text-2xl font-semibold text-ink-900">
                Importe ou cadastre dados para liberar as visoes de detalhe
              </p>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-ink-500">
                Assim que o painel receber leads, vendas e trafego, esta area passa a detalhar
                canal, campanha e responsavel sem depender de nenhuma integracao externa.
              </p>
            </div>
          ) : !hasFilteredData ? (
            <div className="rounded-[28px] border border-dashed border-[var(--border)] bg-white/70 px-5 py-10 text-center">
              <p className="font-[family-name:var(--font-heading)] text-2xl font-semibold text-ink-900">
                Nenhum item visivel para aprofundar neste recorte
              </p>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-ink-500">
                Ajuste os filtros globais para voltar a enxergar canais, campanhas e responsaveis
                com dados suficientes para leitura detalhada.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-5 rounded-[24px] border border-[var(--border)] bg-brand-50/50 px-5 py-4 text-sm leading-6 text-ink-600">
                {hasActiveFilters
                  ? "As visoes de detalhe respeitam os filtros globais ativos. Isso ajuda a comparar um item dentro do mesmo recorte executivo que voce ja esta analisando."
                  : "Sem filtros extras ativos, a leitura de detalhe considera toda a base atualmente disponivel da empresa."}
              </div>

              <div className="grid gap-4 xl:grid-cols-3">
                <DetailListCard type="canal" items={explorerOptions.channels} onSelect={onSelect} />
                <DetailListCard type="campanha" items={explorerOptions.campaigns} onSelect={onSelect} />
                <DetailListCard
                  type="responsavel"
                  items={explorerOptions.responsaveis}
                  onSelect={onSelect}
                />
              </div>
            </>
          )}
        </PanelCard>
      </section>

      {selection && detailView ? (
        <div className="fixed inset-0 z-50 bg-ink-950/55 backdrop-blur-sm">
          <div className="ml-auto flex h-full w-full max-w-[860px] flex-col overflow-hidden border-l border-white/40 bg-[linear-gradient(180deg,rgba(248,250,249,0.98),rgba(239,244,242,0.98))] shadow-[-24px_0_70px_rgba(15,23,42,0.25)]">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                  Visao detalhada
                </p>
                <h3 className="mt-2 font-[family-name:var(--font-heading)] text-3xl font-semibold text-ink-900">
                  {detailView.title}
                </h3>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-500">{detailView.subtitle}</p>
                <p className="mt-2 text-xs uppercase tracking-[0.16em] text-ink-400">
                  {detailView.scopeNote}
                </p>
              </div>

              <button
                type="button"
                onClick={onClearSelection}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border)] bg-white text-ink-600 transition hover:bg-ink-50"
                aria-label="Fechar detalhe"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              {detailView.empty ? (
                <EmptyDrawerState message={detailView.emptyMessage} />
              ) : (
                <div className="space-y-6">
                  <div className="rounded-[28px] border border-[var(--border)] bg-white/80 p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                      Resumo executivo do item
                    </p>
                    <p className="mt-3 text-base leading-7 text-ink-700">{detailView.summary}</p>
                    <div className="mt-4 rounded-[22px] border border-[var(--border)] bg-brand-50/60 px-4 py-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                        Diagnostico contextual
                      </p>
                      <p className="mt-2 text-sm leading-6 text-ink-700">{detailView.diagnosis}</p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {detailView.metrics.map((metric) => (
                      <article
                        key={metric.label}
                        className="rounded-[24px] border border-[var(--border)] bg-white/80 p-4 shadow-sm"
                      >
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-400">
                          {metric.label}
                        </p>
                        <p className="mt-3 font-[family-name:var(--font-heading)] text-2xl font-semibold text-ink-900">
                          {metric.value}
                        </p>
                        <p className="mt-2 text-sm leading-6 text-ink-500">{metric.helper}</p>
                      </article>
                    ))}
                  </div>

                  <div className="grid gap-4 xl:grid-cols-2">
                    <article className="rounded-[28px] border border-[var(--border)] bg-white/80 p-5 shadow-sm">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                          <LineChartIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="font-[family-name:var(--font-heading)] text-xl font-semibold text-ink-900">
                            {detailView.trendTitle}
                          </h4>
                          <p className="mt-2 text-sm leading-6 text-ink-500">
                            {detailView.trendDescription}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 h-[300px]">
                        {detailView.trend.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={detailView.trend} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(83, 97, 120, 0.12)" />
                              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#536178", fontSize: 12 }} />
                              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "#536178", fontSize: 12 }} />
                              <Tooltip
                                contentStyle={{
                                  borderRadius: 16,
                                  border: "1px solid rgba(83, 97, 120, 0.12)",
                                }}
                              />
                              <Legend />
                              <Bar dataKey="leads" fill="#6a9b86" radius={[8, 8, 0, 0]} name="Leads" />
                              <Bar dataKey="propostas" fill="#3b6656" radius={[8, 8, 0, 0]} name="Propostas" />
                              <Bar dataKey="vendas" fill="#263a33" radius={[8, 8, 0, 0]} name="Vendas" />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex h-full items-center justify-center rounded-[24px] border border-dashed border-[var(--border)] bg-white/60 px-5 text-center text-sm leading-6 text-ink-500">
                            Ainda nao ha datas suficientes para montar a tendencia deste item.
                          </div>
                        )}
                      </div>
                    </article>

                    <article className="rounded-[28px] border border-[var(--border)] bg-white/80 p-5 shadow-sm">
                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                          <BriefcaseBusiness className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="font-[family-name:var(--font-heading)] text-xl font-semibold text-ink-900">
                            {detailView.breakdownTitle}
                          </h4>
                          <p className="mt-2 text-sm leading-6 text-ink-500">
                            {detailView.breakdownDescription}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 h-[300px]">
                        {detailView.breakdown.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            {detailView.breakdownVariant === "pie" ? (
                              <PieChart>
                                <Pie
                                  data={detailView.breakdown}
                                  dataKey="value"
                                  nameKey="name"
                                  innerRadius={60}
                                  outerRadius={105}
                                  paddingAngle={2}
                                >
                                  {detailView.breakdown.map((entry, index) => (
                                    <Cell key={entry.name} fill={pieColors[index % pieColors.length]} />
                                  ))}
                                </Pie>
                                <Tooltip
                                  formatter={(value: number) => [`${value}`, "Volume"]}
                                  contentStyle={{
                                    borderRadius: 16,
                                    border: "1px solid rgba(83, 97, 120, 0.12)",
                                  }}
                                />
                              </PieChart>
                            ) : (
                              <BarChart data={detailView.breakdown} layout="vertical" margin={{ top: 8, right: 10, left: 8, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(83, 97, 120, 0.12)" />
                                <XAxis type="number" tickLine={false} axisLine={false} tick={{ fill: "#536178", fontSize: 12 }} />
                                <YAxis type="category" dataKey="name" width={120} tickLine={false} axisLine={false} tick={{ fill: "#536178", fontSize: 12 }} />
                                <Tooltip
                                  formatter={(value: number) => [`${value}`, "Volume"]}
                                  contentStyle={{
                                    borderRadius: 16,
                                    border: "1px solid rgba(83, 97, 120, 0.12)",
                                  }}
                                />
                                <Bar dataKey="value" fill="#3b6656" radius={[0, 10, 10, 0]} />
                              </BarChart>
                            )}
                          </ResponsiveContainer>
                        ) : (
                          <div className="flex h-full items-center justify-center rounded-[24px] border border-dashed border-[var(--border)] bg-white/60 px-5 text-center text-sm leading-6 text-ink-500">
                            Ainda nao ha distribuicao suficiente para montar este grafico.
                          </div>
                        )}
                      </div>
                    </article>
                  </div>

                  <div className="grid gap-4 xl:grid-cols-[1.08fr_0.92fr]">
                    <article className="rounded-[28px] border border-[var(--border)] bg-white/80 p-5 shadow-sm">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                        Alertas e oportunidades do item
                      </p>
                      <div className="mt-4 space-y-3">
                        {detailView.alerts.length > 0 ? (
                          detailView.alerts.map((alert) => (
                            <div
                              key={alert.title}
                              className="rounded-[22px] border border-[var(--border)] bg-red-50/50 px-4 py-4"
                            >
                              <p className="text-sm font-semibold text-ink-900">{alert.title}</p>
                              <p className="mt-2 text-sm leading-6 text-ink-600">{alert.description}</p>
                            </div>
                          ))
                        ) : (
                          <div className="rounded-[22px] border border-dashed border-[var(--border)] bg-white/60 px-4 py-5 text-sm leading-6 text-ink-500">
                            Nenhum alerta especifico ficou evidente para este item dentro do recorte atual.
                          </div>
                        )}

                        {detailView.highlights.map((highlight) => (
                          <div
                            key={highlight.title}
                            className="rounded-[22px] border border-[var(--border)] bg-white px-4 py-4"
                          >
                            <p className="text-sm font-semibold text-ink-900">{highlight.title}</p>
                            <p className="mt-2 text-sm leading-6 text-ink-600">{highlight.description}</p>
                          </div>
                        ))}
                      </div>
                    </article>

                    <article className="rounded-[28px] border border-[var(--border)] bg-white/80 p-5 shadow-sm">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                        Recomendacoes e contexto
                      </p>
                      <div className="mt-4 space-y-3">
                        {detailView.recommendations.map((recommendation) => (
                          <div
                            key={recommendation}
                            className="rounded-[22px] border border-[var(--border)] bg-brand-50/50 px-4 py-4 text-sm leading-6 text-ink-700"
                          >
                            {recommendation}
                          </div>
                        ))}
                      </div>

                      <div className="mt-5 border-t border-[var(--border)] pt-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                          {detailView.relatedTitle}
                        </p>
                        <div className="mt-3 space-y-3">
                          {detailView.relatedItems.length > 0 ? (
                            detailView.relatedItems.map((item) => (
                              <div
                                key={`${item.name}-${item.description}`}
                                className="rounded-[22px] border border-[var(--border)] bg-white px-4 py-4"
                              >
                                <p className="text-sm font-semibold text-ink-900">{item.name}</p>
                                <p className="mt-2 text-sm leading-6 text-ink-600">{item.description}</p>
                              </div>
                            ))
                          ) : (
                            <div className="rounded-[22px] border border-dashed border-[var(--border)] bg-white/60 px-4 py-5 text-sm leading-6 text-ink-500">
                              Ainda nao ha leituras complementares suficientes para este item.
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
