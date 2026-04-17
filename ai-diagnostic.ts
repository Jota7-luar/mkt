import type { DashboardAnalytics } from "@/lib/dashboard-analytics";
import type { DiagnosticReport } from "@/lib/diagnostic-engine";

export type ExecutiveChannelInsight = {
  name: string;
  description: string;
  metric: string;
};

export type FunnelBottleneckInsight = {
  stage: string;
  description: string;
  metric: string;
};

export type ExecutiveDiagnosticReport = {
  executiveSummary: string;
  primaryDiagnosis: string;
  priorities: string[];
  opportunities: string[];
  nextSteps: string[];
  aiReading: string;
  bestChannel: ExecutiveChannelInsight | null;
  worstChannel: ExecutiveChannelInsight | null;
  funnelBottleneck: FunnelBottleneckInsight;
};

type ChannelStats = {
  name: string;
  leads: number;
  sales: number;
  spend: number;
  cpl: number | null;
  salesRate: number | null;
};

function normalizeLabel(value: string) {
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

function buildChannelStats(analytics: DashboardAnalytics) {
  const channels = new Map<string, ChannelStats>();

  analytics.leadsByOrigin.forEach((item) => {
    const key = normalizeLabel(item.name);
    channels.set(key, {
      name: item.name,
      leads: item.value,
      sales: 0,
      spend: 0,
      cpl: null,
      salesRate: null,
    });
  });

  analytics.salesByChannel.forEach((item) => {
    const key = normalizeLabel(item.name);
    const current = channels.get(key) ?? {
      name: item.name,
      leads: 0,
      sales: 0,
      spend: 0,
      cpl: null,
      salesRate: null,
    };

    channels.set(key, {
      ...current,
      sales: item.value,
    });
  });

  analytics.spendByChannel.forEach((item) => {
    const key = normalizeLabel(item.name);
    const current = channels.get(key) ?? {
      name: item.name,
      leads: 0,
      sales: 0,
      spend: 0,
      cpl: null,
      salesRate: null,
    };

    channels.set(key, {
      ...current,
      spend: item.value,
    });
  });

  return Array.from(channels.values()).map((channel) => ({
    ...channel,
    cpl: channel.leads > 0 && channel.spend > 0 ? channel.spend / channel.leads : null,
    salesRate: channel.leads > 0 && channel.sales > 0 ? channel.sales / channel.leads : null,
  }));
}

function buildBestChannel(channels: ChannelStats[]): ExecutiveChannelInsight | null {
  if (channels.length === 0) {
    return null;
  }

  const ranked = [...channels].sort((first, second) => {
    if (second.sales !== first.sales) {
      return second.sales - first.sales;
    }

    const firstRate = first.salesRate ?? 0;
    const secondRate = second.salesRate ?? 0;

    if (secondRate !== firstRate) {
      return secondRate - firstRate;
    }

    if (second.leads !== first.leads) {
      return second.leads - first.leads;
    }

    return (first.cpl ?? Number.MAX_SAFE_INTEGER) - (second.cpl ?? Number.MAX_SAFE_INTEGER);
  });

  const winner = ranked[0];

  if (winner.leads === 0 && winner.sales === 0 && winner.spend === 0) {
    return null;
  }

  const metric =
    winner.sales > 0
      ? `${formatNumber(winner.sales)} vendas e ${formatPercent((winner.salesRate ?? 0) * 100)} de aproveitamento`
      : `${formatNumber(winner.leads)} leads mapeados com ${winner.cpl !== null ? formatCurrency(winner.cpl) : "baixo custo conhecido"} por lead`;

  const description =
    winner.sales > 0
      ? `${winner.name} aparece como o canal mais consistente para transformar demanda em venda no momento.`
      : `${winner.name} concentra o melhor volume util entre os canais atuais e pode ser a base para ganhar escala.`;

  return {
    name: winner.name,
    description,
    metric,
  };
}

function buildWorstChannel(channels: ChannelStats[]): ExecutiveChannelInsight | null {
  const comparable = channels.filter((channel) => channel.spend > 0 || channel.leads > 0);

  if (comparable.length === 0) {
    return null;
  }

  const ranked = [...comparable].sort((first, second) => {
    const firstPainScore =
      first.spend + (first.sales === 0 ? 900 : 0) + ((first.cpl ?? 0) * 4) - first.sales * 120;
    const secondPainScore =
      second.spend + (second.sales === 0 ? 900 : 0) + ((second.cpl ?? 0) * 4) - second.sales * 120;

    return secondPainScore - firstPainScore;
  });

  const loser = ranked[0];

  const metric =
    loser.cpl !== null
      ? `${formatCurrency(loser.spend)} investidos com CPL de ${formatCurrency(loser.cpl)}`
      : `${formatCurrency(loser.spend)} investidos com ${formatNumber(loser.leads)} leads mapeados`;

  const description =
    loser.sales === 0
      ? `${loser.name} consome investimento, mas ainda nao mostrou retorno comercial consistente.`
      : `${loser.name} precisa de revisao, porque o custo atual ainda esta alto para o resultado entregue.`;

  return {
    name: loser.name,
    description,
    metric,
  };
}

function buildBottleneckInsight(
  analytics: DashboardAnalytics,
  diagnosticReport: DiagnosticReport,
): FunnelBottleneckInsight {
  const leadToProposalRate =
    analytics.metrics.totalLeads > 0
      ? analytics.metrics.totalPropostas / analytics.metrics.totalLeads
      : 0;
  const proposalToSaleRate =
    analytics.metrics.totalPropostas > 0
      ? analytics.metrics.totalVendas / analytics.metrics.totalPropostas
      : 0;

  if (!analytics.hasAnyData) {
    return {
      stage: "Base ainda nao carregada",
      description: "O sistema precisa de planilhas importadas para identificar o principal gargalo do funil.",
      metric: "Sem dados suficientes",
    };
  }

  if (diagnosticReport.alerts.some((alert) => alert.id.startsWith("pending-leads"))) {
    return {
      stage: "Primeiro contato com o lead",
      description: "A perda mais visivel acontece logo no topo do funil, antes de o lead receber resposta adequada.",
      metric: `${formatPercent(leadToProposalRate * 100)} dos leads avancaram ate proposta`,
    };
  }

  if (
    analytics.metrics.totalPropostas > 0 &&
    (proposalToSaleRate < leadToProposalRate || analytics.metrics.totalVendas === 0)
  ) {
    return {
      stage: "Propostas para fechamento",
      description: "Existe geracao de proposta, mas o ganho real trava na conversao final para venda.",
      metric: `${formatPercent(proposalToSaleRate * 100)} das propostas viram venda`,
    };
  }

  if (analytics.metrics.totalLeads > 0 && analytics.metrics.totalPropostas === 0) {
    return {
      stage: "Qualificacao para proposta",
      description: "O funil ainda nao consegue transformar a base de leads em oportunidades comerciais reais.",
      metric: "Nenhuma proposta registrada ate agora",
    };
  }

  if (leadToProposalRate < 0.25) {
    return {
      stage: "Leads para proposta",
      description: "A equipe ainda converte pouco da entrada em conversas comerciais com potencial real.",
      metric: `${formatPercent(leadToProposalRate * 100)} dos leads avancaram para proposta`,
    };
  }

  return {
    stage: "Escala e previsibilidade",
    description: "O funil parece funcional, e o principal desafio agora e acelerar volume com qualidade.",
    metric: `${formatPercent(analytics.metrics.taxaConversao)} de conversao total`,
  };
}

function buildExecutiveSummary(
  analytics: DashboardAnalytics,
  bottleneck: FunnelBottleneckInsight,
  bestChannel: ExecutiveChannelInsight | null,
  worstChannel: ExecutiveChannelInsight | null,
) {
  if (!analytics.hasAnyData) {
    return "A operacao ainda nao tem dados suficientes no painel. O primeiro passo agora e importar Leads, Vendas e Trafego para liberar uma leitura executiva confiavel.";
  }

  if (bestChannel && worstChannel) {
    return `A operacao comercial ja gera volume, mas ainda perde eficiencia em ${bottleneck.stage.toLowerCase()}. Hoje, ${bestChannel.name} aparece como a frente mais promissora, enquanto ${worstChannel.name} pede revisao por entregar pouco retorno para o investimento atual.`;
  }

  if (bestChannel) {
    return `A operacao mostra sinais de tracao, mas ainda perde ritmo em ${bottleneck.stage.toLowerCase()}. ${bestChannel.name} e o melhor ponto de apoio para acelerar crescimento com mais consistencia.`;
  }

  return `A operacao comercial ja gera sinais no funil, mas o principal gargalo atual esta em ${bottleneck.stage.toLowerCase()}. O foco agora precisa ser destravar a etapa com maior perda antes de ampliar investimento.`;
}

function buildPrimaryDiagnosis(
  diagnosticReport: DiagnosticReport,
  bottleneck: FunnelBottleneckInsight,
) {
  const criticalAlert = diagnosticReport.alerts.find((alert) => alert.severity === "alta");

  if (criticalAlert) {
    return `O maior problema hoje parece estar em ${bottleneck.stage.toLowerCase()}, com destaque para o alerta "${criticalAlert.title}".`;
  }

  if (diagnosticReport.alerts.length > 0) {
    return `O painel indica um quadro de atencao concentrado em ${bottleneck.stage.toLowerCase()}, exigindo ajuste fino no processo comercial.`;
  }

  return `Nao existe um gargalo critico evidente agora, mas a etapa de ${bottleneck.stage.toLowerCase()} merece acompanhamento para manter previsibilidade.`;
}

function buildPriorities(
  diagnosticReport: DiagnosticReport,
  bottleneck: FunnelBottleneckInsight,
  worstChannel: ExecutiveChannelInsight | null,
) {
  const priorities = diagnosticReport.alerts
    .slice(0, 3)
    .map((alert) => alert.recommendation)
    .filter((item, index, items) => items.indexOf(item) === index);

  if (priorities.length < 3) {
    priorities.push(`Atacar o gargalo principal em ${bottleneck.stage.toLowerCase()} com rotina semanal de acompanhamento.`);
  }

  if (worstChannel && priorities.length < 4) {
    priorities.push(`Reavaliar rapidamente o investimento em ${worstChannel.name} antes de ampliar verba.`);
  }

  return priorities.slice(0, 4);
}

function buildExecutiveOpportunities(
  diagnosticReport: DiagnosticReport,
  bestChannel: ExecutiveChannelInsight | null,
  worstChannel: ExecutiveChannelInsight | null,
) {
  const opportunities = diagnosticReport.opportunities
    .map((item) => item.title)
    .filter((item, index, items) => items.indexOf(item) === index);

  if (bestChannel) {
    opportunities.push(`Escalar o aprendizado do canal ${bestChannel.name}`);
  }

  if (worstChannel) {
    opportunities.push(`Corrigir ou cortar desperdicio em ${worstChannel.name}`);
  }

  return opportunities.filter((item, index, items) => items.indexOf(item) === index).slice(0, 4);
}

function buildNextSteps(
  analytics: DashboardAnalytics,
  bottleneck: FunnelBottleneckInsight,
  bestChannel: ExecutiveChannelInsight | null,
  worstChannel: ExecutiveChannelInsight | null,
) {
  const nextSteps: string[] = [];

  if (bestChannel) {
    nextSteps.push(`Revisar a origem ${bestChannel.name} para entender por que ela entrega melhor qualidade comercial.`);
  }

  nextSteps.push(`Reestruturar a etapa de ${bottleneck.stage.toLowerCase()} com indicadores acompanhados semanalmente.`);

  if (worstChannel) {
    nextSteps.push(`Auditar o desempenho de ${worstChannel.name} e ajustar segmentacao, criativo ou verba.`);
  }

  if (analytics.metrics.totalLeads > 0) {
    nextSteps.push("Acompanhar tempo de resposta, conversao e propostas abertas em uma rotina comercial fixa.");
  }

  return nextSteps.slice(0, 4);
}

function buildAiReading(
  diagnosticReport: DiagnosticReport,
  analytics: DashboardAnalytics,
  bottleneck: FunnelBottleneckInsight,
  bestChannel: ExecutiveChannelInsight | null,
) {
  if (!analytics.hasAnyData) {
    return "Assim que a base comercial for importada, esta camada passa a atuar como um analista virtual, transformando o dashboard em uma leitura executiva automatica.";
  }

  if (diagnosticReport.status === "critica") {
    return `A leitura automatica indica que a empresa nao esta com problema de falta de indicador, e sim de foco operacional. O maior risco agora e continuar perdendo eficiencia em ${bottleneck.stage.toLowerCase()} enquanto o time mantem esforco em canais ou etapas que ainda nao devolvem receita na mesma proporcao.`;
  }

  if (bestChannel) {
    return `O painel sugere uma empresa com base comercial valida, mas ainda em fase de calibracao. Existe uma rota clara de crescimento: proteger o que ja funciona em ${bestChannel.name} e remover os atritos que impedem o funil de girar com mais velocidade.`;
  }

  return "A leitura automatica mostra uma operacao em formacao. O caminho mais inteligente agora e transformar o painel em rotina de decisao, usando os proximos ciclos para validar canais, ritmo comercial e qualidade de fechamento.";
}

export function buildExecutiveDiagnostic(
  analytics: DashboardAnalytics,
  diagnosticReport: DiagnosticReport,
): ExecutiveDiagnosticReport {
  const channels = buildChannelStats(analytics);
  const bestChannel = buildBestChannel(channels);
  const worstChannel = buildWorstChannel(channels);
  const funnelBottleneck = buildBottleneckInsight(analytics, diagnosticReport);

  return {
    executiveSummary: buildExecutiveSummary(
      analytics,
      funnelBottleneck,
      bestChannel,
      worstChannel,
    ),
    primaryDiagnosis: buildPrimaryDiagnosis(diagnosticReport, funnelBottleneck),
    priorities: buildPriorities(diagnosticReport, funnelBottleneck, worstChannel),
    opportunities: buildExecutiveOpportunities(diagnosticReport, bestChannel, worstChannel),
    nextSteps: buildNextSteps(analytics, funnelBottleneck, bestChannel, worstChannel),
    aiReading: buildAiReading(diagnosticReport, analytics, funnelBottleneck, bestChannel),
    bestChannel,
    worstChannel,
    funnelBottleneck,
  };
}
