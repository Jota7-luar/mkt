import type { UploadState } from "@/types/spreadsheet";

export type MetricSummary = {
  totalLeads: number;
  totalPropostas: number;
  totalVendas: number;
  taxaConversao: number;
  valorTotalVendido: number;
  custoPorLead: number | null;
  totalInvestido: number;
};

export type ChartDatum = {
  name: string;
  value: number;
};

export type DashboardAnalytics = {
  metrics: MetricSummary;
  leadsByOrigin: ChartDatum[];
  salesByChannel: ChartDatum[];
  spendByChannel: ChartDatum[];
  funnel: ChartDatum[];
  hasAnyData: boolean;
};

function aggregateCounts(values: string[]) {
  const grouped = new Map<string, number>();

  values.forEach((value) => {
    const label = value.trim() || "Nao informado";
    grouped.set(label, (grouped.get(label) ?? 0) + 1);
  });

  return Array.from(grouped.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((first, second) => second.value - first.value);
}

function aggregateTotals(items: Array<{ label: string; amount: number }>) {
  const grouped = new Map<string, number>();

  items.forEach(({ label, amount }) => {
    const safeLabel = label.trim() || "Nao informado";
    grouped.set(safeLabel, (grouped.get(safeLabel) ?? 0) + amount);
  });

  return Array.from(grouped.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((first, second) => second.value - first.value);
}

function normalizeLeadKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

export function buildDashboardAnalytics(datasets: UploadState): DashboardAnalytics {
  const leads = datasets.leads.rows;
  const vendas = datasets.vendas.rows;
  const trafego = datasets.trafego.rows;

  const totalLeads = leads.length;
  const totalPropostas = vendas.filter((item) => item.virou_proposta).length;
  const totalVendas = vendas.filter((item) => item.fechou).length;
  const totalInvestido = trafego.reduce((sum, item) => sum + item.valor_gasto, 0);
  const valorTotalVendido = vendas
    .filter((item) => item.fechou)
    .reduce((sum, item) => sum + item.valor_venda, 0);
  const taxaConversao = totalLeads > 0 ? (totalVendas / totalLeads) * 100 : 0;
  const custoPorLead = totalLeads > 0 ? totalInvestido / totalLeads : null;

  const leadsByOrigin = aggregateCounts(leads.map((item) => item.origem));

  const leadOriginMap = new Map<string, string>();

  leads.forEach((lead) => {
    const key = normalizeLeadKey(lead.nome);

    if (key && !leadOriginMap.has(key)) {
      leadOriginMap.set(key, lead.origem.trim() || "Origem nao identificada");
    }
  });

  const salesByChannel = aggregateCounts(
    vendas
      .filter((item) => item.fechou)
      .map((item) => leadOriginMap.get(normalizeLeadKey(item.lead)) ?? "Origem nao identificada"),
  );

  const spendByChannel = aggregateTotals(
    trafego.map((item) => ({
      label: item.canal,
      amount: item.valor_gasto,
    })),
  );

  const funnel: ChartDatum[] = [
    { name: "Leads", value: totalLeads },
    { name: "Propostas", value: totalPropostas },
    { name: "Vendas", value: totalVendas },
  ];

  return {
    metrics: {
      totalLeads,
      totalPropostas,
      totalVendas,
      taxaConversao,
      valorTotalVendido,
      custoPorLead,
      totalInvestido,
    },
    leadsByOrigin,
    salesByChannel,
    spendByChannel,
    funnel,
    hasAnyData: totalLeads > 0 || vendas.length > 0 || trafego.length > 0,
  };
}
