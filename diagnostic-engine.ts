import type { DashboardAnalytics } from "@/lib/dashboard-analytics";
import type { UploadState } from "@/types/spreadsheet";

export type AlertSeverity = "baixa" | "media" | "alta";
export type OverallStatus = "saudavel" | "atencao" | "critica";

export type DiagnosticAlert = {
  id: string;
  title: string;
  severity: AlertSeverity;
  description: string;
  recommendation: string;
};

export type DiagnosticOpportunity = {
  title: string;
  description: string;
};

export type DiagnosticNarrative = {
  opening: string;
  highlights: string[];
  nextSteps: string[];
};

export type DiagnosticReport = {
  status: OverallStatus;
  headline: string;
  summary: string;
  alerts: DiagnosticAlert[];
  opportunities: DiagnosticOpportunity[];
  aiNarrative: DiagnosticNarrative;
};

const diagnosticThresholds = {
  highPendingLeadRatio: 0.3,
  mediumPendingLeadRatio: 0.2,
  highCpl: 120,
  mediumCpl: 80,
  minimumLeadsHigh: 10,
  minimumLeadsMedium: 20,
  lowConversionHigh: 5,
  lowConversionMedium: 8,
  highChannelSpend: 1500,
  mediumChannelSpend: 800,
  weakChannelLeadCount: 3,
  weakChannelLeadsGenerated: 5,
  highProposalCount: 8,
  mediumProposalCount: 5,
  lowProposalCloseRateHigh: 0.3,
  lowProposalCloseRateMedium: 0.45,
};

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

function formatPercent(value: number) {
  return `${value.toFixed(1).replace(".", ",")}%`;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

function isPendingStatus(status: string) {
  const normalized = normalizeText(status);

  if (!normalized) {
    return false;
  }

  return [
    "sem resposta",
    "sem_resposta",
    "novo",
    "novo lead",
    "novo_lead",
    "aguardando",
    "pendente",
    "sem retorno",
    "sem_retorno",
    "nao atendido",
    "nao_atendido",
  ].includes(normalized);
}

function buildStatusLabel(status: OverallStatus) {
  if (status === "critica") {
    return "Critica";
  }

  if (status === "atencao") {
    return "Atencao";
  }

  return "Situacao saudavel";
}

function normalizeLeadKey(value: string) {
  return normalizeText(value);
}

export function buildDiagnosticReport(
  datasets: UploadState,
  analytics: DashboardAnalytics,
): DiagnosticReport {
  const alerts: DiagnosticAlert[] = [];
  const opportunities: DiagnosticOpportunity[] = [];

  const leads = datasets.leads.rows;
  const vendas = datasets.vendas.rows;
  const trafego = datasets.trafego.rows;

  const pendingLeads = leads.filter((lead) => isPendingStatus(lead.status));
  const pendingLeadRatio = leads.length > 0 ? pendingLeads.length / leads.length : 0;

  if (pendingLeadRatio >= diagnosticThresholds.highPendingLeadRatio) {
    alerts.push({
      id: "pending-leads-high",
      title: "Muitos leads sem resposta",
      severity: "alta",
      description: `${formatPercent(pendingLeadRatio * 100)} dos leads importados ainda estao em status inicial ou sem retorno.`,
      recommendation:
        "Revise o SLA do primeiro contato, distribua melhor a fila e crie follow-ups automaticos para os leads mais recentes.",
    });
  } else if (pendingLeadRatio >= diagnosticThresholds.mediumPendingLeadRatio) {
    alerts.push({
      id: "pending-leads-medium",
      title: "Leads acumulando no topo do funil",
      severity: "media",
      description: `${formatPercent(pendingLeadRatio * 100)} dos leads ainda nao avancaram para atendimento efetivo.`,
      recommendation:
        "Mapeie gargalos entre entrada e primeiro contato para reduzir atraso operacional.",
    });
  }

  if (
    analytics.metrics.totalLeads >= diagnosticThresholds.minimumLeadsHigh &&
    analytics.metrics.taxaConversao < diagnosticThresholds.lowConversionHigh
  ) {
    alerts.push({
      id: "low-conversion-high",
      title: "Taxa de conversao baixa",
      severity: "alta",
      description: `A conversao atual esta em ${formatPercent(analytics.metrics.taxaConversao)}, abaixo do nivel esperado para o volume importado.`,
      recommendation:
        "Revise atendimento inicial, qualificacao, follow-up e oferta comercial para recuperar conversoes no funil.",
    });
  } else if (
    analytics.metrics.totalLeads >= diagnosticThresholds.minimumLeadsMedium &&
    analytics.metrics.taxaConversao < diagnosticThresholds.lowConversionMedium
  ) {
    alerts.push({
      id: "low-conversion-medium",
      title: "Conversao abaixo do ideal",
      severity: "media",
      description: `A conversao atual esta em ${formatPercent(analytics.metrics.taxaConversao)} e pode melhorar com ajustes comerciais.`,
      recommendation:
        "Analise as etapas entre proposta e fechamento para identificar onde a perda esta concentrada.",
    });
  }

  if (analytics.metrics.custoPorLead !== null) {
    if (analytics.metrics.custoPorLead >= diagnosticThresholds.highCpl) {
      alerts.push({
        id: "high-cpl-high",
        title: "Custo por lead alto",
        severity: "alta",
        description: `O CPL atual esta em ${formatCurrency(analytics.metrics.custoPorLead)}, acima da referencia inicial do MVP.`,
        recommendation:
          "Reavalie campanhas com menor eficiencia e ajuste segmentacao, criativos ou verba para reduzir aquisicao.",
      });
    } else if (analytics.metrics.custoPorLead >= diagnosticThresholds.mediumCpl) {
      alerts.push({
        id: "high-cpl-medium",
        title: "Custo por lead em atencao",
        severity: "media",
        description: `O CPL atual esta em ${formatCurrency(analytics.metrics.custoPorLead)} e merece acompanhamento.`,
        recommendation:
          "Compare canais com melhor geracao de leads antes de ampliar investimento.",
      });
    }
  }

  if (analytics.metrics.totalLeads > 0 && analytics.metrics.totalLeads < diagnosticThresholds.minimumLeadsHigh) {
    alerts.push({
      id: "few-leads-high",
      title: "Poucos leads gerados",
      severity: "alta",
      description: `O painel possui apenas ${formatNumber(analytics.metrics.totalLeads)} leads, o que reduz o potencial do funil.`,
      recommendation:
        "Amplie captacao no topo do funil com novas campanhas, ofertas de entrada ou canais organicos.",
    });
  } else if (
    analytics.metrics.totalLeads >= diagnosticThresholds.minimumLeadsHigh &&
    analytics.metrics.totalLeads < diagnosticThresholds.minimumLeadsMedium
  ) {
    alerts.push({
      id: "few-leads-medium",
      title: "Volume de leads abaixo do desejado",
      severity: "media",
      description: `Foram importados ${formatNumber(analytics.metrics.totalLeads)} leads, ainda abaixo da meta inicial de volume.`,
      recommendation:
        "Teste campanhas com maior alcance e acompanhe semanalmente a geracao de novos contatos.",
    });
  }

  if (
    (analytics.metrics.totalPropostas > 0 || analytics.metrics.totalLeads >= diagnosticThresholds.minimumLeadsHigh) &&
    analytics.metrics.totalVendas === 0
  ) {
    alerts.push({
      id: "no-sales",
      title: "Nenhuma venda fechada",
      severity: "alta",
      description:
        "O funil ja tem leads ou propostas registradas, mas ainda nao apareceu nenhuma venda fechada.",
      recommendation:
        "Audite perdas recentes, objeções recorrentes e ritmo de follow-up para reativar o fechamento.",
    });
  }

  if (analytics.metrics.totalPropostas > 0) {
    const proposalCloseRate = analytics.metrics.totalVendas / analytics.metrics.totalPropostas;

    if (
      analytics.metrics.totalPropostas >= diagnosticThresholds.highProposalCount &&
      proposalCloseRate < diagnosticThresholds.lowProposalCloseRateHigh
    ) {
      alerts.push({
        id: "proposal-gap-high",
        title: "Muitas propostas sem fechamento",
        severity: "alta",
        description: `${formatNumber(analytics.metrics.totalPropostas)} propostas geraram apenas ${formatNumber(analytics.metrics.totalVendas)} vendas.`,
        recommendation:
          "Reforce negociacao, recuperacao de propostas paradas e clareza de valor na etapa final da venda.",
      });
    } else if (
      analytics.metrics.totalPropostas >= diagnosticThresholds.mediumProposalCount &&
      proposalCloseRate < diagnosticThresholds.lowProposalCloseRateMedium
    ) {
      alerts.push({
        id: "proposal-gap-medium",
        title: "Fechamento abaixo do esperado",
        severity: "media",
        description: "O volume de propostas esta razoavel, mas o aproveitamento ainda esta baixo.",
        recommendation:
          "Priorize contatos quentes e documente as principais razoes de perda por proposta.",
      });
    }
  }

  const leadOriginMap = new Map<string, string>();
  const closedSalesByOrigin = new Map<string, number>();
  const leadCountByOrigin = new Map<string, number>();
  const trafficByChannel = new Map<
    string,
    { label: string; spend: number; generatedLeads: number }
  >();

  leads.forEach((lead) => {
    const leadKey = normalizeLeadKey(lead.nome);
    const originKey = normalizeText(lead.origem || "Nao informado");
    const originLabel = lead.origem.trim() || "Nao informado";

    if (leadKey) {
      leadOriginMap.set(leadKey, originKey);
    }

    leadCountByOrigin.set(originKey, (leadCountByOrigin.get(originKey) ?? 0) + 1);

    if (!trafficByChannel.has(originKey)) {
      trafficByChannel.set(originKey, {
        label: originLabel,
        spend: 0,
        generatedLeads: 0,
      });
    }
  });

  vendas
    .filter((venda) => venda.fechou)
    .forEach((venda) => {
      const leadOrigin = leadOriginMap.get(normalizeLeadKey(venda.lead)) ?? "origem nao identificada";
      closedSalesByOrigin.set(leadOrigin, (closedSalesByOrigin.get(leadOrigin) ?? 0) + 1);
    });

  trafego.forEach((row) => {
    const channelKey = normalizeText(row.canal || "Nao informado");
    const channelLabel = row.canal.trim() || "Nao informado";
    const previous = trafficByChannel.get(channelKey) ?? {
      label: channelLabel,
      spend: 0,
      generatedLeads: 0,
    };

    trafficByChannel.set(channelKey, {
      label: previous.label || channelLabel,
      spend: previous.spend + row.valor_gasto,
      generatedLeads: previous.generatedLeads + row.leads_gerados,
    });
  });

  const weakChannels = Array.from(trafficByChannel.entries())
    .map(([key, channel]) => ({
      key,
      label: channel.label,
      spend: channel.spend,
      generatedLeads: channel.generatedLeads,
      leadCount: leadCountByOrigin.get(key) ?? 0,
      salesCount: closedSalesByOrigin.get(key) ?? 0,
    }))
    .filter(
      (channel) =>
        channel.spend >= diagnosticThresholds.mediumChannelSpend &&
        (channel.salesCount === 0 ||
          channel.leadCount <= diagnosticThresholds.weakChannelLeadCount ||
          channel.generatedLeads <= diagnosticThresholds.weakChannelLeadsGenerated),
    )
    .sort((first, second) => second.spend - first.spend);

  const primaryWeakChannel = weakChannels[0];

  if (primaryWeakChannel) {
    const severity: AlertSeverity =
      primaryWeakChannel.spend >= diagnosticThresholds.highChannelSpend &&
      primaryWeakChannel.salesCount === 0
        ? "alta"
        : "media";

    alerts.push({
      id: "weak-channel",
      title: "Canal com gasto alto e resultado fraco",
      severity,
      description: `${primaryWeakChannel.label} consumiu ${formatCurrency(primaryWeakChannel.spend)} e trouxe ${formatNumber(primaryWeakChannel.leadCount)} leads mapeados com ${formatNumber(primaryWeakChannel.salesCount)} vendas.`,
      recommendation:
        "Revise segmentacao, mensagem e pagina desse canal antes de ampliar investimento.",
    });
  }

  const sortedAlerts = alerts.sort((first, second) => {
    const severityOrder = { alta: 3, media: 2, baixa: 1 };
    return severityOrder[second.severity] - severityOrder[first.severity];
  });

  if (sortedAlerts.some((alert) => alert.id.startsWith("pending-leads"))) {
    opportunities.push({
      title: "Acelerar primeiro contato",
      description:
        "Existe espaco para melhorar resposta inicial e redistribuicao de leads para o time comercial.",
    });
  }

  if (primaryWeakChannel) {
    opportunities.push({
      title: `Reavaliar verba em ${primaryWeakChannel.label}`,
      description:
        "O canal esta consumindo budget relevante e merece revisao de criativo, segmentacao e oferta.",
    });
  }

  if (analytics.metrics.totalVendas > 0 && analytics.metrics.valorTotalVendido > 0) {
    opportunities.push({
      title: "Escalar o que ja fecha",
      description:
        "Ja existem vendas registradas, entao vale identificar origens e campanhas com maior qualidade para ganhar escala.",
    });
  } else if (analytics.metrics.totalPropostas > 0) {
    opportunities.push({
      title: "Atacar propostas abertas",
      description:
        "A base ja tem negociacoes iniciadas, o que abre uma oportunidade rapida de recuperacao via follow-up estruturado.",
    });
  }

  if (!analytics.hasAnyData) {
    opportunities.push({
      title: "Importar base inicial",
      description:
        "Comece enviando planilhas de Leads, Vendas e Trafego para liberar os alertas automaticos e a leitura executiva.",
    });
  } else if (opportunities.length === 0) {
    opportunities.push({
      title: "Continuar monitorando a operacao",
      description:
        "Com a base atual, o painel nao encontrou gargalos relevantes. Vale manter rotina semanal de acompanhamento.",
    });
  }

  let status: OverallStatus = "saudavel";

  if (!analytics.hasAnyData) {
    status = "atencao";
  } else if (sortedAlerts.some((alert) => alert.severity === "alta")) {
    status = "critica";
  } else if (sortedAlerts.length > 0) {
    status = "atencao";
  }

  const headline = buildStatusLabel(status);
  const summary =
    !analytics.hasAnyData
      ? "Importe planilhas para o sistema gerar alertas e uma leitura inicial da operacao comercial."
      : status === "critica"
        ? "O painel encontrou sinais claros de gargalo no funil e no investimento. Vale agir nas prioridades ainda nesta rodada."
        : status === "atencao"
          ? "Existem pontos de melhoria no funil comercial, mas com ajustes bem direcionados a operacao pode ganhar eficiencia."
          : "Os principais indicadores estao equilibrados no momento. O foco agora pode ser ganho de escala e acompanhamento continuo.";

  const aiNarrative: DiagnosticNarrative = {
    opening: !analytics.hasAnyData
      ? "Ainda nao ha dados suficientes para um diagnostico inteligente. Assim que as planilhas forem importadas, este bloco passa a interpretar o funil automaticamente."
      : status === "critica"
        ? "A leitura automatica sugere que o funil perdeu eficiencia em pontos importantes. O maior risco esta em transformar volume em receita com velocidade."
        : status === "atencao"
          ? "A operacao tem base para crescer, mas alguns indicadores mostram atrito entre captacao, atendimento e fechamento."
          : "A leitura automatica indica uma operacao comercial relativamente equilibrada, com espaco para otimizar escala e produtividade.",
    highlights: [
      analytics.metrics.totalLeads > 0
        ? `${formatNumber(analytics.metrics.totalLeads)} leads ja foram analisados nesta sessao.`
        : "Nenhum lead foi importado ate o momento.",
      analytics.metrics.totalVendas > 0
        ? `${formatNumber(analytics.metrics.totalVendas)} vendas fechadas geraram ${formatCurrency(analytics.metrics.valorTotalVendido)} em receita.`
        : "Ainda nao ha vendas fechadas registradas nesta leitura.",
      sortedAlerts.length > 0
        ? `${formatNumber(sortedAlerts.length)} alertas automaticos foram priorizados para orientar a proxima acao.`
        : "Nenhum alerta relevante foi encontrado nas regras iniciais do MVP.",
    ],
    nextSteps: opportunities.slice(0, 3).map((item) => item.title),
  };

  return {
    status,
    headline,
    summary,
    alerts: sortedAlerts,
    opportunities: opportunities.slice(0, 4),
    aiNarrative,
  };
}
