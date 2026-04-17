import type { UploadState } from "@/types/spreadsheet";

export type DetailEntityType = "canal" | "campanha" | "responsavel";

export type DetailSelection = {
  type: DetailEntityType;
  value: string;
};

export type DetailExplorerItem = {
  name: string;
  count: number;
  subtitle: string;
};

export type DetailExplorerOptions = {
  channels: DetailExplorerItem[];
  campaigns: DetailExplorerItem[];
  responsaveis: DetailExplorerItem[];
};

export type DetailMetric = {
  label: string;
  value: string;
  helper: string;
};

export type DetailMessage = {
  title: string;
  description: string;
};

export type DetailRelatedItem = {
  name: string;
  description: string;
};

export type DetailTrendPoint = {
  label: string;
  leads: number;
  propostas: number;
  vendas: number;
};

type DetailTrendField = Exclude<keyof DetailTrendPoint, "label">;

export type DetailBreakdownDatum = {
  name: string;
  value: number;
};

export type DetailView = {
  type: DetailEntityType;
  value: string;
  title: string;
  subtitle: string;
  scopeNote: string;
  summary: string;
  diagnosis: string;
  metrics: DetailMetric[];
  highlights: DetailMessage[];
  alerts: DetailMessage[];
  recommendations: string[];
  trendTitle: string;
  trendDescription: string;
  trend: DetailTrendPoint[];
  breakdownTitle: string;
  breakdownDescription: string;
  breakdown: DetailBreakdownDatum[];
  breakdownVariant: "bar" | "pie";
  relatedTitle: string;
  relatedItems: DetailRelatedItem[];
  empty: boolean;
  emptyMessage: string;
};

type LinkedSale = {
  venda: UploadState["vendas"]["rows"][number];
  lead: UploadState["leads"]["rows"][number] | null;
};

type CampaignAggregate = {
  name: string;
  leads: number;
  propostas: number;
  vendas: number;
  gasto: number;
  valorVendido: number;
};

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function normalizeLeadKey(value: string) {
  return normalizeText(value);
}

function parseFlexibleDate(value: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const brMatch = trimmed.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/);

  if (brMatch) {
    const [, day, month, year] = brMatch;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatDateLabel(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

function formatPercent(value: number | null) {
  if (value === null) {
    return "-";
  }

  return `${value.toFixed(1).replace(".", ",")}%`;
}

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

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function buildLinkedSales(datasets: UploadState) {
  const leadMap = new Map<string, UploadState["leads"]["rows"][number]>();

  datasets.leads.rows.forEach((lead) => {
    const key = normalizeLeadKey(lead.nome);

    if (key && !leadMap.has(key)) {
      leadMap.set(key, lead);
    }
  });

  return datasets.vendas.rows.map((venda) => ({
    venda,
    lead: leadMap.get(normalizeLeadKey(venda.lead)) ?? null,
  }));
}

function createTrendAccumulator() {
  return new Map<
    string,
    {
      sortKey: number;
      item: DetailTrendPoint;
    }
  >();
}

function registerTrendValue(
  accumulator: ReturnType<typeof createTrendAccumulator>,
  rawDate: string,
  field: DetailTrendField,
) {
  const parsedDate = parseFlexibleDate(rawDate);

  if (!parsedDate) {
    return;
  }

  const key = parsedDate.toISOString().slice(0, 10);
  const current =
    accumulator.get(key) ??
    {
      sortKey: parsedDate.getTime(),
      item: {
        label: formatDateLabel(parsedDate),
        leads: 0,
        propostas: 0,
        vendas: 0,
      },
    };

  current.item[field] += 1;
  accumulator.set(key, current);
}

function finalizeTrend(accumulator: ReturnType<typeof createTrendAccumulator>) {
  return Array.from(accumulator.values())
    .sort((first, second) => first.sortKey - second.sortKey)
    .map((entry) => entry.item);
}

function buildExplorerCollection(values: string[], subtitleBuilder: (count: number) => string) {
  const grouped = new Map<string, { name: string; count: number }>();

  values.forEach((value) => {
    const label = value.trim();

    if (!label) {
      return;
    }

    const key = normalizeText(label);
    const current = grouped.get(key) ?? { name: label, count: 0 };
    current.count += 1;
    grouped.set(key, current);
  });

  return Array.from(grouped.values())
    .sort((first, second) => second.count - first.count || first.name.localeCompare(second.name, "pt-BR"))
    .map((item) => ({
      name: item.name,
      count: item.count,
      subtitle: subtitleBuilder(item.count),
    }))
    .slice(0, 8);
}

export function buildDetailExplorerOptions(datasets: UploadState): DetailExplorerOptions {
  return {
    channels: buildExplorerCollection(
      [
        ...datasets.leads.rows.map((lead) => lead.origem),
        ...datasets.trafego.rows.map((row) => row.canal),
      ],
      (count) => `${formatNumber(count)} registros relacionados`,
    ),
    campaigns: buildExplorerCollection(
      [
        ...datasets.leads.rows.map((lead) => lead.campanha),
        ...datasets.trafego.rows.map((row) => row.campanha),
      ],
      (count) => `${formatNumber(count)} ocorrencias na base`,
    ),
    responsaveis: buildExplorerCollection(
      datasets.leads.rows.map((lead) => lead.responsavel),
      (count) => `${formatNumber(count)} leads no recorte atual`,
    ),
  };
}

function buildChannelCampaignAggregates(leads: UploadState["leads"]["rows"], linkedSales: LinkedSale[], trafego: UploadState["trafego"]["rows"]) {
  const campaigns = new Map<string, CampaignAggregate>();

  leads.forEach((lead) => {
    const campaignName = lead.campanha.trim() || "Sem campanha";
    const current = campaigns.get(campaignName) ?? {
      name: campaignName,
      leads: 0,
      propostas: 0,
      vendas: 0,
      gasto: 0,
      valorVendido: 0,
    };

    current.leads += 1;
    campaigns.set(campaignName, current);
  });

  linkedSales.forEach(({ venda, lead }) => {
    const campaignName = lead?.campanha.trim() || "Sem campanha";
    const current = campaigns.get(campaignName) ?? {
      name: campaignName,
      leads: 0,
      propostas: 0,
      vendas: 0,
      gasto: 0,
      valorVendido: 0,
    };

    if (venda.virou_proposta) {
      current.propostas += 1;
    }

    if (venda.fechou) {
      current.vendas += 1;
      current.valorVendido += venda.valor_venda;
    }

    campaigns.set(campaignName, current);
  });

  trafego.forEach((row) => {
    const campaignName = row.campanha.trim() || "Sem campanha";
    const current = campaigns.get(campaignName) ?? {
      name: campaignName,
      leads: 0,
      propostas: 0,
      vendas: 0,
      gasto: 0,
      valorVendido: 0,
    };

    current.gasto += row.valor_gasto;
    campaigns.set(campaignName, current);
  });

  return Array.from(campaigns.values()).sort(
    (first, second) =>
      second.vendas - first.vendas ||
      second.leads - first.leads ||
      second.gasto - first.gasto,
  );
}

function buildResponsavelSourceAggregates(leads: UploadState["leads"]["rows"], linkedSales: LinkedSale[]) {
  const origins = new Map<string, { name: string; leads: number; vendas: number; propostas: number }>();

  leads.forEach((lead) => {
    const originName = lead.origem.trim() || "Origem nao informada";
    const current = origins.get(originName) ?? {
      name: originName,
      leads: 0,
      vendas: 0,
      propostas: 0,
    };

    current.leads += 1;
    origins.set(originName, current);
  });

  linkedSales.forEach(({ venda, lead }) => {
    const originName = lead?.origem.trim() || "Origem nao informada";
    const current = origins.get(originName) ?? {
      name: originName,
      leads: 0,
      vendas: 0,
      propostas: 0,
    };

    if (venda.virou_proposta) {
      current.propostas += 1;
    }

    if (venda.fechou) {
      current.vendas += 1;
    }

    origins.set(originName, current);
  });

  return Array.from(origins.values()).sort(
    (first, second) =>
      second.vendas - first.vendas ||
      second.propostas - first.propostas ||
      second.leads - first.leads,
  );
}

function buildChannelDetail(datasets: UploadState, value: string): DetailView {
  const normalizedValue = normalizeText(value);
  const linkedSales = buildLinkedSales(datasets);
  const leads = datasets.leads.rows.filter((lead) => normalizeText(lead.origem) === normalizedValue);
  const sales = linkedSales.filter(({ lead }) => normalizeText(lead?.origem ?? "") === normalizedValue);
  const traffic = datasets.trafego.rows.filter((row) => normalizeText(row.canal) === normalizedValue);
  const propostas = sales.filter((item) => item.venda.virou_proposta);
  const closedSales = sales.filter((item) => item.venda.fechou);
  const pendingLeads = leads.filter((lead) =>
    ["sem resposta", "novo", "pendente", "aguardando"].includes(normalizeText(lead.status)),
  );
  const totalSpend = sum(traffic.map((row) => row.valor_gasto));
  const totalSold = sum(closedSales.map((item) => item.venda.valor_venda));
  const conversion = leads.length > 0 ? (closedSales.length / leads.length) * 100 : null;
  const cpl = leads.length > 0 && totalSpend > 0 ? totalSpend / leads.length : null;
  const trendAccumulator = createTrendAccumulator();

  leads.forEach((lead) => registerTrendValue(trendAccumulator, lead.data_entrada, "leads"));
  propostas.forEach((item) =>
    registerTrendValue(trendAccumulator, item.venda.data_fechamento || item.lead?.data_entrada || "", "propostas"),
  );
  closedSales.forEach((item) =>
    registerTrendValue(trendAccumulator, item.venda.data_fechamento || item.lead?.data_entrada || "", "vendas"),
  );

  const campaigns = buildChannelCampaignAggregates(
    leads,
    sales,
    traffic,
  );
  const alerts: DetailMessage[] = [];

  if (totalSpend > 0 && closedSales.length === 0) {
    alerts.push({
      title: "Investimento sem fechamento",
      description: `Este canal consumiu ${formatCurrency(totalSpend)} no recorte atual, mas ainda nao gerou vendas fechadas.`,
    });
  }

  if (conversion !== null && conversion < 5 && leads.length >= 8) {
    alerts.push({
      title: "Conversao abaixo do ideal",
      description: `A conversao atual do canal esta em ${formatPercent(conversion)}, sugerindo perda entre atendimento e fechamento.`,
    });
  }

  if (pendingLeads.length > 0 && pendingLeads.length / Math.max(leads.length, 1) > 0.3) {
    alerts.push({
      title: "Leads travados no topo do funil",
      description: `${formatNumber(pendingLeads.length)} leads deste canal ainda estao sem resposta ou em status inicial.`,
    });
  }

  return {
    type: "canal",
    value,
    title: `Canal: ${value}`,
    subtitle: "Visao aprofundada do desempenho comercial e da qualidade do canal no recorte atual.",
    scopeNote: "Esta leitura respeita os filtros globais ativos antes de aprofundar o item selecionado.",
    summary:
      leads.length === 0 && traffic.length === 0
        ? ""
        : `${value} gerou ${formatNumber(leads.length)} leads, ${formatNumber(closedSales.length)} vendas e ${formatCurrency(totalSpend)} em investimento no recorte atual.`,
    diagnosis:
      leads.length === 0 && traffic.length === 0
        ? ""
        : closedSales.length === 0 && totalSpend > 0
          ? "O canal segue ativo em investimento, mas ainda nao mostrou retorno comercial concreto."
          : conversion !== null && conversion < 5
            ? "O canal gera entrada, mas ainda perde eficiencia no meio ou no fim do funil."
            : "O canal apresenta sinais saudaveis dentro deste recorte e pode servir de base para ganhos de escala.",
    metrics: [
      {
        label: "Total de leads",
        value: formatNumber(leads.length),
        helper: "Leads com origem vinculada a este canal.",
      },
      {
        label: "Total de vendas",
        value: formatNumber(closedSales.length),
        helper: "Vendas fechadas associadas aos leads deste canal.",
      },
      {
        label: "Taxa de conversao",
        value: formatPercent(conversion),
        helper: "Fechamentos em relacao ao volume de leads.",
      },
      {
        label: "Gasto total",
        value: formatCurrency(totalSpend),
        helper: "Soma do investimento em trafego para este canal.",
      },
      {
        label: "Custo por lead",
        value: formatCurrency(cpl),
        helper: "Investimento dividido pela quantidade de leads.",
      },
      {
        label: "Campanhas vinculadas",
        value: formatNumber(campaigns.length),
        helper: "Campanhas que apareceram neste canal no recorte atual.",
      },
    ],
    highlights: [
      {
        title: "Valor vendido pelo canal",
        description: `${formatCurrency(totalSold)} em receita fechada vinculada a este canal.`,
      },
      {
        title: "Campanha mais relevante",
        description:
          campaigns[0]
            ? `${campaigns[0].name} concentra a maior parte do resultado atual deste canal.`
            : "Ainda nao ha campanhas suficientes para destacar uma lideranca clara.",
      },
    ],
    alerts,
    recommendations: [
      cpl !== null && cpl > 120
        ? "Revise segmentacao, criativos e oferta para reduzir o custo por lead antes de ampliar verba."
        : "Mantenha este canal sob acompanhamento semanal para preservar consistencia de volume e qualidade.",
      closedSales.length === 0
        ? "Audite rapidamente a jornada de atendimento dos leads vindos deste canal para entender onde o funil trava."
        : "Identifique as campanhas internas com melhor aproveitamento e replique os aprendizados nas proximas rodadas.",
      pendingLeads.length > 0
        ? "Crie uma rotina de resposta e follow-up exclusiva para leads recentes deste canal."
        : "Use este canal como benchmark para comparar desempenho de outras frentes de aquisicao.",
    ],
    trendTitle: "Tendencia do canal ao longo do tempo",
    trendDescription: "Evolucao de leads, propostas e vendas associadas a este canal dentro do recorte selecionado.",
    trend: finalizeTrend(trendAccumulator),
    breakdownTitle: "Campanhas vinculadas ao canal",
    breakdownDescription: "Distribuicao por campanha para entender onde o canal performa melhor.",
    breakdown: campaigns.slice(0, 6).map((item) => ({
      name: item.name,
      value: item.leads,
    })),
    breakdownVariant: "bar",
    relatedTitle: "Leituras complementares do canal",
    relatedItems: campaigns.slice(0, 5).map((item) => ({
      name: item.name,
      description: `${formatNumber(item.leads)} leads, ${formatNumber(item.vendas)} vendas e ${formatCurrency(item.gasto)} de gasto.`,
    })),
    empty: leads.length === 0 && traffic.length === 0,
    emptyMessage:
      "Nao encontramos leads nem trafego para este canal dentro do recorte atual. Ajuste os filtros globais ou selecione outro canal.",
  };
}

function buildCampaignDetail(datasets: UploadState, value: string): DetailView {
  const normalizedValue = normalizeText(value);
  const linkedSales = buildLinkedSales(datasets);
  const leads = datasets.leads.rows.filter((lead) => normalizeText(lead.campanha) === normalizedValue);
  const sales = linkedSales.filter(({ lead }) => normalizeText(lead?.campanha ?? "") === normalizedValue);
  const traffic = datasets.trafego.rows.filter((row) => normalizeText(row.campanha) === normalizedValue);
  const propostas = sales.filter((item) => item.venda.virou_proposta);
  const closedSales = sales.filter((item) => item.venda.fechou);
  const totalSpend = sum(traffic.map((row) => row.valor_gasto));
  const totalSold = sum(closedSales.map((item) => item.venda.valor_venda));
  const conversion = leads.length > 0 ? (closedSales.length / leads.length) * 100 : null;
  const cpl = leads.length > 0 && totalSpend > 0 ? totalSpend / leads.length : null;
  const roi = totalSpend > 0 ? totalSold / totalSpend : null;
  const trendAccumulator = createTrendAccumulator();

  leads.forEach((lead) => registerTrendValue(trendAccumulator, lead.data_entrada, "leads"));
  propostas.forEach((item) =>
    registerTrendValue(trendAccumulator, item.venda.data_fechamento || item.lead?.data_entrada || "", "propostas"),
  );
  closedSales.forEach((item) =>
    registerTrendValue(trendAccumulator, item.venda.data_fechamento || item.lead?.data_entrada || "", "vendas"),
  );

  const allCampaigns = buildChannelCampaignAggregates(datasets.leads.rows, linkedSales, datasets.trafego.rows);
  const comparison = allCampaigns
    .filter((item) => item.name.trim())
    .sort((first, second) => second.vendas - first.vendas || second.leads - first.leads)
    .slice(0, 6);
  const selectedCampaignAggregate = allCampaigns.find(
    (item) => normalizeText(item.name) === normalizedValue,
  );

  if (
    selectedCampaignAggregate &&
    !comparison.some((item) => normalizeText(item.name) === normalizedValue)
  ) {
    comparison.pop();
    comparison.push(selectedCampaignAggregate);
  }
  const pendingLeads = leads.filter((lead) =>
    ["sem resposta", "novo", "pendente", "aguardando"].includes(normalizeText(lead.status)),
  );
  const alerts: DetailMessage[] = [];

  if (totalSpend > 0 && closedSales.length === 0) {
    alerts.push({
      title: "Gasto sem retorno fechado",
      description: `A campanha consumiu ${formatCurrency(totalSpend)} sem registrar vendas fechadas neste recorte.`,
    });
  }

  if (conversion !== null && conversion < 5 && leads.length >= 6) {
    alerts.push({
      title: "Campanha com eficiencia baixa",
      description: `A campanha converte apenas ${formatPercent(conversion)} dos leads em vendas.`,
    });
  }

  if (pendingLeads.length > 0 && pendingLeads.length / Math.max(leads.length, 1) > 0.35) {
    alerts.push({
      title: "Leads desta campanha estao parados",
      description: `${formatNumber(pendingLeads.length)} leads da campanha ainda estao sem resposta efetiva.`,
    });
  }

  return {
    type: "campanha",
    value,
    title: `Campanha: ${value}`,
    subtitle: "Analise de eficiencia, resultado comercial e comparacao da campanha dentro do recorte atual.",
    scopeNote: "A campanha e avaliada sobre os dados ja filtrados no dashboard para manter coerencia com a leitura executiva.",
    summary:
      leads.length === 0 && traffic.length === 0
        ? ""
        : `${value} acumulou ${formatNumber(leads.length)} leads, ${formatNumber(closedSales.length)} vendas e ${formatCurrency(totalSpend)} em investimento.`,
    diagnosis:
      leads.length === 0 && traffic.length === 0
        ? ""
        : roi !== null && roi >= 3
          ? "A campanha mostra boa eficiencia financeira e pode ser candidata a escalar."
          : closedSales.length === 0 && totalSpend > 0
            ? "A campanha esta ativa em investimento, mas ainda nao transformou esse volume em vendas fechadas."
            : "A campanha tem potencial, mas precisa de calibracao comercial para entregar mais retorno com o mesmo esforco.",
    metrics: [
      {
        label: "Leads gerados",
        value: formatNumber(leads.length),
        helper: "Leads associados a esta campanha.",
      },
      {
        label: "Vendas associadas",
        value: formatNumber(closedSales.length),
        helper: "Vendas fechadas ligadas aos leads da campanha.",
      },
      {
        label: "Valor vendido",
        value: formatCurrency(totalSold),
        helper: "Receita fechada atribuida a esta campanha.",
      },
      {
        label: "Gasto",
        value: formatCurrency(totalSpend),
        helper: "Soma do investimento registrado na base de trafego.",
      },
      {
        label: "Eficiencia da campanha",
        value: roi !== null ? `${roi.toFixed(1).replace(".", ",")}x` : formatPercent(conversion),
        helper: roi !== null ? "Razao entre valor vendido e gasto." : "Conversao comercial da campanha.",
      },
      {
        label: "Custo por lead",
        value: formatCurrency(cpl),
        helper: "Investimento dividido pelo total de leads gerados.",
      },
    ],
    highlights: [
      {
        title: "Comparacao simples com outras campanhas",
        description:
          comparison[0]
            ? `${comparison[0].name} lidera o ranking atual. Use essa referencia para comparar volume, conversao e custo.`
            : "Ainda nao ha campanhas suficientes para uma comparacao relevante.",
      },
      {
        title: "Etapa mais sensivel da campanha",
        description:
          propostas.length > 0 && closedSales.length < propostas.length
            ? "A maior perda desta campanha parece acontecer entre proposta e fechamento."
            : "O principal desafio desta campanha ainda esta no topo do funil e na qualificacao inicial.",
      },
    ],
    alerts,
    recommendations: [
      totalSpend > 0 && closedSales.length === 0
        ? "Revisite segmentacao, criativo e oferta antes de manter o mesmo ritmo de investimento."
        : "Mapeie o padrao dos leads que viraram venda para ampliar o aproveitamento desta campanha.",
      pendingLeads.length > 0
        ? "Priorize a reativacao dos leads parados desta campanha nas proximas rotinas do time."
        : "Use esta campanha como base para testar variacoes com a mesma promessa comercial.",
      comparison.some((item) => item.name !== value)
        ? "Compare a campanha com as melhores do ranking para identificar gaps de mensagem, publico e velocidade comercial."
        : "Continue alimentando a base para liberar uma comparacao mais robusta entre campanhas.",
    ],
    trendTitle: "Tendencia da campanha ao longo do tempo",
    trendDescription: "Evolucao de leads, propostas e vendas vinculadas a esta campanha no recorte atual.",
    trend: finalizeTrend(trendAccumulator),
    breakdownTitle: "Comparacao com outras campanhas",
    breakdownDescription: "Volume de leads nas principais campanhas visiveis no recorte atual.",
    breakdown: comparison.map((item) => ({
      name: item.name,
      value: item.leads,
    })),
    breakdownVariant: "bar",
    relatedTitle: "Leituras complementares da campanha",
    relatedItems: comparison.slice(0, 5).map((item) => ({
      name: item.name,
      description: `${formatNumber(item.leads)} leads, ${formatNumber(item.vendas)} vendas e ${formatCurrency(item.gasto)} de gasto.`,
    })),
    empty: leads.length === 0 && traffic.length === 0,
    emptyMessage:
      "Nao encontramos dados suficientes para esta campanha no recorte atual. Amplie os filtros ou escolha outra campanha para continuar.",
  };
}

function buildResponsavelDetail(datasets: UploadState, value: string): DetailView {
  const normalizedValue = normalizeText(value);
  const linkedSales = buildLinkedSales(datasets);
  const leads = datasets.leads.rows.filter((lead) => normalizeText(lead.responsavel) === normalizedValue);
  const sales = linkedSales.filter(({ lead }) => normalizeText(lead?.responsavel ?? "") === normalizedValue);
  const propostas = sales.filter((item) => item.venda.virou_proposta);
  const closedSales = sales.filter((item) => item.venda.fechou);
  const conversion = leads.length > 0 ? (closedSales.length / leads.length) * 100 : null;
  const pendingLeads = leads.filter((lead) =>
    ["sem resposta", "novo", "pendente", "aguardando"].includes(normalizeText(lead.status)),
  );
  const proposalCloseRate = propostas.length > 0 ? (closedSales.length / propostas.length) * 100 : null;
  const totalSold = sum(closedSales.map((item) => item.venda.valor_venda));
  const trendAccumulator = createTrendAccumulator();
  const statusMap = new Map<string, number>();

  leads.forEach((lead) => {
    registerTrendValue(trendAccumulator, lead.data_entrada, "leads");
    statusMap.set(lead.status.trim() || "Nao informado", (statusMap.get(lead.status.trim() || "Nao informado") ?? 0) + 1);
  });

  propostas.forEach((item) =>
    registerTrendValue(trendAccumulator, item.venda.data_fechamento || item.lead?.data_entrada || "", "propostas"),
  );
  closedSales.forEach((item) =>
    registerTrendValue(trendAccumulator, item.venda.data_fechamento || item.lead?.data_entrada || "", "vendas"),
  );

  const topSources = buildResponsavelSourceAggregates(leads, sales);
  const alerts: DetailMessage[] = [];

  if (pendingLeads.length > 0 && pendingLeads.length / Math.max(leads.length, 1) > 0.35) {
    alerts.push({
      title: "Leads sem resposta acima do ideal",
      description: `${formatNumber(pendingLeads.length)} leads deste responsavel ainda estao parados no topo do funil.`,
    });
  }

  if (propostas.length >= 4 && proposalCloseRate !== null && proposalCloseRate < 35) {
    alerts.push({
      title: "Fechamento abaixo do esperado",
      description: `Apenas ${formatPercent(proposalCloseRate)} das propostas deste responsavel viraram venda.`,
    });
  }

  if (leads.length >= 8 && conversion !== null && conversion < 5) {
    alerts.push({
      title: "Conversao geral baixa",
      description: `A conversao total deste responsavel esta em ${formatPercent(conversion)} dentro do recorte atual.`,
    });
  }

  return {
    type: "responsavel",
    value,
    title: `Responsavel: ${value}`,
    subtitle: "Leitura operacional do funil atendido por este responsavel dentro do recorte atual.",
    scopeNote: "A visao do responsavel considera os filtros globais ativos e cruza vendas pelos leads vinculados a ele.",
    summary:
      leads.length === 0
        ? ""
        : `${value} aparece com ${formatNumber(leads.length)} leads, ${formatNumber(propostas.length)} propostas e ${formatNumber(closedSales.length)} vendas neste recorte.`,
    diagnosis:
      leads.length === 0
        ? ""
        : pendingLeads.length > 0 && pendingLeads.length / Math.max(leads.length, 1) > 0.35
          ? "O principal gargalo deste responsavel parece estar na velocidade de resposta e no avanco inicial do atendimento."
          : proposalCloseRate !== null && proposalCloseRate < 35
            ? "O atendimento avanca ate proposta, mas ainda perde forca na etapa de fechamento."
            : "O desempenho deste responsavel esta razoavelmente equilibrado e merece acompanhamento para ganhar escala sem perder qualidade.",
    metrics: [
      {
        label: "Leads atendidos",
        value: formatNumber(leads.length),
        helper: "Leads alocados para este responsavel.",
      },
      {
        label: "Propostas",
        value: formatNumber(propostas.length),
        helper: "Registros com proposta gerada para este responsavel.",
      },
      {
        label: "Vendas",
        value: formatNumber(closedSales.length),
        helper: "Vendas fechadas associadas aos leads dele.",
      },
      {
        label: "Conversao",
        value: formatPercent(conversion),
        helper: "Fechamentos sobre o total de leads atendidos.",
      },
      {
        label: "Leads sem resposta",
        value: formatNumber(pendingLeads.length),
        helper: "Leads ainda travados em status inicial.",
      },
      {
        label: "Valor vendido",
        value: formatCurrency(totalSold),
        helper: "Receita fechada associada ao responsavel.",
      },
    ],
    highlights: [
      {
        title: "Status predominante",
        description:
          Array.from(statusMap.entries()).sort((first, second) => second[1] - first[1])[0]
            ? `${Array.from(statusMap.entries()).sort((first, second) => second[1] - first[1])[0][0]} e o status mais frequente na carteira atual deste responsavel.`
            : "Ainda nao ha volume suficiente para destacar um status predominante.",
      },
      {
        title: "Origem que mais chega para este responsavel",
        description:
          topSources[0]
            ? `${topSources[0].name} e a origem mais recorrente entre os leads deste responsavel.`
            : "Ainda nao ha volume suficiente para identificar uma origem dominante.",
      },
    ],
    alerts,
    recommendations: [
      pendingLeads.length > 0
        ? "Reduza o tempo de resposta e acompanhe diariamente os leads novos ou sem retorno."
        : "Mantenha uma rotina padronizada de follow-up para preservar a qualidade deste responsavel.",
      proposalCloseRate !== null && proposalCloseRate < 35
        ? "Revise abordagem de fechamento, tratamento de objecoes e recuperacao de propostas abertas."
        : "Documente as boas praticas que estao ajudando este responsavel a avancar no funil.",
      topSources[0]
        ? `Aprofunde a leitura dos leads vindos de ${topSources[0].name} para replicar o melhor perfil de entrada.`
        : "Continue alimentando a base para habilitar comparacoes mais ricas por origem e carteira.",
    ],
    trendTitle: "Evolucao do responsavel ao longo do tempo",
    trendDescription: "Leads, propostas e vendas associados a este responsavel no recorte selecionado.",
    trend: finalizeTrend(trendAccumulator),
    breakdownTitle: "Status dos leads deste responsavel",
    breakdownDescription: "Distribuicao atual da carteira para localizar gargalos do atendimento.",
    breakdown: Array.from(statusMap.entries())
      .map(([name, count]) => ({ name, value: count }))
      .sort((first, second) => second.value - first.value)
      .slice(0, 6),
    breakdownVariant: "pie",
    relatedTitle: "Leituras complementares do responsavel",
    relatedItems: topSources.slice(0, 5).map((item) => ({
      name: item.name,
      description: `${formatNumber(item.leads)} leads, ${formatNumber(item.propostas)} propostas e ${formatNumber(item.vendas)} vendas nesta origem.`,
    })),
    empty: leads.length === 0,
    emptyMessage:
      "Nao encontramos leads para este responsavel no recorte atual. Revise os filtros ou selecione outro nome para aprofundar a analise.",
  };
}

export function buildDetailView(datasets: UploadState, selection: DetailSelection): DetailView {
  if (selection.type === "canal") {
    return buildChannelDetail(datasets, selection.value);
  }

  if (selection.type === "campanha") {
    return buildCampaignDetail(datasets, selection.value);
  }

  return buildResponsavelDetail(datasets, selection.value);
}
