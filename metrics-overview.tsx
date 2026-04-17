"use client";

import { BadgeDollarSign, BarChart3, BriefcaseBusiness, DollarSign, Funnel, Users } from "lucide-react";

import { MetricCard } from "@/components/metric-card";
import type { MetricSummary } from "@/lib/dashboard-analytics";

function formatCurrency(value: number | null) {
  if (value === null) {
    return "-";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

function formatPercent(value: number) {
  return `${value.toFixed(1).replace(".", ",")}%`;
}

export function MetricsOverview({
  metrics,
  hasSourceData,
}: {
  metrics: MetricSummary;
  hasSourceData: boolean;
}) {
  const hasData =
    metrics.totalLeads > 0 ||
    metrics.totalPropostas > 0 ||
    metrics.totalVendas > 0 ||
    metrics.totalInvestido > 0;

  const metricCards = [
    {
      label: "Total de leads",
      value: formatNumber(metrics.totalLeads),
      description: hasData
        ? "Quantidade de linhas importadas na planilha de Leads."
        : hasSourceData
          ? "Nenhum dado encontrado para os filtros atuais."
          : "Importe uma planilha para visualizar os indicadores do painel.",
      icon: Users,
      tone: "brand" as const,
      emptyState: !hasData,
    },
    {
      label: "Total de propostas",
      value: formatNumber(metrics.totalPropostas),
      description: hasData
        ? "Registros em Vendas com virou_proposta marcado como verdadeiro."
        : hasSourceData
          ? "Ajuste os filtros para voltar a visualizar propostas neste recorte."
          : "As propostas aparecem assim que a planilha de Vendas for validada.",
      icon: BriefcaseBusiness,
      tone: "ink" as const,
      emptyState: !hasData,
    },
    {
      label: "Total de vendas",
      value: formatNumber(metrics.totalVendas),
      description: hasData
        ? "Quantidade de registros fechados com fechou = true."
        : hasSourceData
          ? "Nenhuma venda foi encontrada para a combinacao atual de filtros."
          : "As vendas fechadas serao exibidas depois da importacao.",
      icon: BadgeDollarSign,
      tone: "brand" as const,
      emptyState: !hasData,
    },
    {
      label: "Taxa de conversao",
      value: formatPercent(metrics.taxaConversao),
      description:
        metrics.totalLeads > 0
          ? "Calculo: total de vendas dividido pelo total de leads."
          : "Envie uma planilha de Leads para calcular a conversao.",
      icon: Funnel,
      tone: "amber" as const,
      emptyState: !hasData,
    },
    {
      label: "Valor total vendido",
      value: formatCurrency(metrics.valorTotalVendido),
      description: hasData
        ? "Soma de valor_venda apenas das vendas fechadas."
        : hasSourceData
          ? "O recorte atual nao possui vendas para compor receita."
          : "O valor vendido aparece quando houver vendas validadas no painel.",
      icon: DollarSign,
      tone: "ink" as const,
      emptyState: !hasData,
    },
    {
      label: "Custo por lead",
      value: formatCurrency(metrics.custoPorLead),
      description:
        metrics.custoPorLead === null
          ? "Envie Leads e Trafego para calcular este indicador."
          : "Investimento total dividido pela quantidade de leads importados.",
      icon: BarChart3,
      tone: "brand" as const,
      emptyState: !hasData,
    },
  ];

  return (
    <section className="mt-6">
      {!hasData ? (
        <div className="mb-4 rounded-[24px] border border-dashed border-[var(--border)] bg-white/60 px-5 py-4 text-sm leading-6 text-ink-500">
          {hasSourceData
            ? "Nenhum dado encontrado para os filtros selecionados. Ajuste os recortes para visualizar os indicadores novamente."
            : "Importe uma planilha valida para preencher os cards automaticamente. Enquanto isso, o painel permanece preparado sem exibir dados quebrados."}
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {metricCards.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </div>
    </section>
  );
}
