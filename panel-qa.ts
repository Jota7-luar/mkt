import type { ExecutiveDiagnosticReport } from "@/lib/ai-diagnostic";
import type { DashboardAnalytics } from "@/lib/dashboard-analytics";
import type { DiagnosticReport } from "@/lib/diagnostic-engine";
import type { UploadState } from "@/types/spreadsheet";

export type PanelQuestionId =
  | "main-bottleneck"
  | "best-lead-channel"
  | "least-efficient-channel"
  | "where-sales-are-lost"
  | "is-conversion-healthy"
  | "is-cpl-high"
  | "top-responsavel"
  | "keep-all-channels"
  | "what-prioritize-now";

export type PanelQuestion = {
  id: PanelQuestionId;
  label: string;
};

export type PanelAnswer = {
  questionId: PanelQuestionId;
  title: string;
  explanation: string;
  recommendation?: string;
  supportingNote?: string;
};

const cplThresholds = {
  healthy: 80,
  warning: 120,
};

export const panelQuestions: PanelQuestion[] = [
  { id: "main-bottleneck", label: "Qual e o maior gargalo da operacao hoje?" },
  { id: "best-lead-channel", label: "Qual canal esta trazendo mais leads?" },
  { id: "least-efficient-channel", label: "Qual canal parece menos eficiente?" },
  { id: "where-sales-are-lost", label: "Onde estamos perdendo mais vendas?" },
  { id: "is-conversion-healthy", label: "A taxa de conversao esta saudavel?" },
  { id: "is-cpl-high", label: "O custo por lead esta alto?" },
  { id: "top-responsavel", label: "Qual responsavel tem mais leads?" },
  { id: "keep-all-channels", label: "Vale a pena manter todos os canais ativos?" },
  { id: "what-prioritize-now", label: "O que deve ser priorizado agora?" },
];

function formatNumber(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

function formatPercent(value: number) {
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

function buildEmptyAnswer(questionId: PanelQuestionId): PanelAnswer {
  return {
    questionId,
    title: "Dados insuficientes para responder",
    explanation:
      "O painel ainda precisa de mais dados filtrados para gerar uma resposta consultiva confiavel para esta pergunta.",
    recommendation:
      "Importe Leads, Vendas e Trafego ou ajuste os filtros atuais para ampliar a base analisada.",
  };
}

function getTopResponsavel(datasets: UploadState) {
  const grouped = new Map<string, number>();

  datasets.leads.rows.forEach((lead) => {
    const key = lead.responsavel.trim() || "Nao informado";
    grouped.set(key, (grouped.get(key) ?? 0) + 1);
  });

  return Array.from(grouped.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((first, second) => second.value - first.value)[0] ?? null;
}

function buildMainBottleneckAnswer(
  analytics: DashboardAnalytics,
  diagnosticReport: DiagnosticReport,
  executiveReport: ExecutiveDiagnosticReport,
): PanelAnswer {
  if (!analytics.hasAnyData) {
    return buildEmptyAnswer("main-bottleneck");
  }

  return {
    questionId: "main-bottleneck",
    title: "Gargalo principal identificado",
    explanation: `A maior perda atual parece acontecer em ${executiveReport.funnelBottleneck.stage.toLowerCase()}. ${executiveReport.funnelBottleneck.description}`,
    recommendation:
      diagnosticReport.alerts[0]?.recommendation ??
      `Priorize ajustes operacionais na etapa de ${executiveReport.funnelBottleneck.stage.toLowerCase()} para acelerar o funil.`,
    supportingNote: executiveReport.funnelBottleneck.metric,
  };
}

function buildBestLeadChannelAnswer(analytics: DashboardAnalytics): PanelAnswer {
  const bestChannel = analytics.leadsByOrigin[0];

  if (!bestChannel) {
    return buildEmptyAnswer("best-lead-channel");
  }

  return {
    questionId: "best-lead-channel",
    title: "Canal com maior volume de leads",
    explanation: `${bestChannel.name} e o canal com maior entrada no recorte atual, somando ${formatNumber(bestChannel.value)} leads no painel.`,
    recommendation:
      "Vale aprofundar a qualidade desse canal para entender se o volume tambem esta virando proposta e venda.",
    supportingNote: `Volume atual: ${formatNumber(bestChannel.value)} leads`,
  };
}

function buildLeastEfficientChannelAnswer(
  analytics: DashboardAnalytics,
  executiveReport: ExecutiveDiagnosticReport,
): PanelAnswer {
  if (!analytics.hasAnyData) {
    return buildEmptyAnswer("least-efficient-channel");
  }

  if (!executiveReport.worstChannel) {
    return {
      questionId: "least-efficient-channel",
      title: "Nenhum canal claramente fragil",
      explanation:
        "No recorte atual, o painel nao encontrou um canal com sinal forte de ineficiencia critica.",
      recommendation:
        "Mantenha o monitoramento, mas continue comparando custo, volume e fechamento por canal.",
    };
  }

  return {
    questionId: "least-efficient-channel",
    title: "Canal com menor eficiencia percebida",
    explanation: executiveReport.worstChannel.description,
    recommendation:
      "Revise segmentacao, oferta e verba deste canal antes de continuar escalando investimento.",
    supportingNote: executiveReport.worstChannel.metric,
  };
}

function buildWhereSalesLostAnswer(
  analytics: DashboardAnalytics,
  executiveReport: ExecutiveDiagnosticReport,
): PanelAnswer {
  if (!analytics.hasAnyData) {
    return buildEmptyAnswer("where-sales-are-lost");
  }

  const totalLeads = analytics.metrics.totalLeads;
  const totalPropostas = analytics.metrics.totalPropostas;
  const totalVendas = analytics.metrics.totalVendas;

  if (totalPropostas > 0 && totalVendas < totalPropostas) {
    return {
      questionId: "where-sales-are-lost",
      title: "Perda concentrada no fechamento",
      explanation: `Hoje a maior perda parece acontecer entre propostas e vendas. O painel registra ${formatNumber(totalPropostas)} propostas para apenas ${formatNumber(totalVendas)} vendas.`,
      recommendation:
        "Revise follow-up comercial, negociacao e argumento de fechamento para recuperar propostas abertas.",
      supportingNote: executiveReport.funnelBottleneck.metric,
    };
  }

  if (totalLeads > 0 && totalPropostas === 0) {
    return {
      questionId: "where-sales-are-lost",
      title: "Perda antes da proposta",
      explanation:
        "A operacao ainda perde volume antes de transformar leads em propostas comerciais, o que trava o funil cedo demais.",
      recommendation:
        "Fortaleca qualificacao, primeiro contato e abordagem comercial inicial para gerar mais oportunidades.",
      supportingNote: `${formatNumber(totalLeads)} leads e nenhuma proposta registrada neste recorte`,
    };
  }

  return {
    questionId: "where-sales-are-lost",
    title: "Perda distribuida no funil",
    explanation:
      "Nao existe uma unica ruptura extrema, mas o painel sugere perda espalhada entre atendimento, proposta e fechamento.",
    recommendation:
      "Monitore semanalmente cada etapa do funil para identificar em qual transicao a equipe perde mais ritmo.",
    supportingNote: executiveReport.funnelBottleneck.metric,
  };
}

function buildConversionAnswer(
  analytics: DashboardAnalytics,
  diagnosticReport: DiagnosticReport,
): PanelAnswer {
  if (analytics.metrics.totalLeads === 0) {
    return buildEmptyAnswer("is-conversion-healthy");
  }

  const conversion = analytics.metrics.taxaConversao;

  if (conversion < 5) {
    return {
      questionId: "is-conversion-healthy",
      title: "Conversao abaixo do saudavel",
      explanation: `A taxa de conversao atual esta em ${formatPercent(conversion)}, indicando um funil com perda relevante para o volume de leads analisado.`,
      recommendation:
        diagnosticReport.alerts.find((alert) => alert.id.includes("conversion"))?.recommendation ??
        "Revise atendimento inicial, qualificacao e fechamento para aumentar o aproveitamento da base.",
    };
  }

  if (conversion < 8) {
    return {
      questionId: "is-conversion-healthy",
      title: "Conversao em zona de atencao",
      explanation: `A conversao atual esta em ${formatPercent(conversion)}. Nao e critica, mas ainda existe espaco claro para melhorar o desempenho comercial.`,
      recommendation:
        "Compare canais, abordagem de proposta e tempo de resposta para encontrar ganhos rapidos.",
    };
  }

  return {
    questionId: "is-conversion-healthy",
    title: "Conversao com sinal positivo",
    explanation: `A taxa de conversao atual esta em ${formatPercent(conversion)}, um sinal mais saudavel para o recorte filtrado do painel.`,
    recommendation:
      "Mantenha a rotina de acompanhamento e proteja os canais e processos que sustentam esse aproveitamento.",
  };
}

function buildCplAnswer(analytics: DashboardAnalytics): PanelAnswer {
  const cpl = analytics.metrics.custoPorLead;

  if (cpl === null) {
    return buildEmptyAnswer("is-cpl-high");
  }

  if (cpl >= cplThresholds.warning) {
    return {
      questionId: "is-cpl-high",
      title: "Custo por lead alto",
      explanation: `O CPL atual esta em ${formatCurrency(cpl)}, acima da referencia inicial do painel para uma operacao mais eficiente.`,
      recommendation:
        "Revise campanhas com menor retorno, corte desperdicios e concentre verba nos canais com melhor qualidade.",
    };
  }

  if (cpl >= cplThresholds.healthy) {
    return {
      questionId: "is-cpl-high",
      title: "Custo por lead em atencao",
      explanation: `O CPL atual esta em ${formatCurrency(cpl)}. Ainda nao e um alerta maximo, mas merece acompanhamento proximo.`,
      recommendation:
        "Compare custo, volume e conversao entre canais antes de ampliar investimento.",
    };
  }

  return {
    questionId: "is-cpl-high",
    title: "Custo por lead controlado",
    explanation: `O CPL atual esta em ${formatCurrency(cpl)}, um sinal mais equilibrado para o recorte atual do dashboard.`,
    recommendation:
      "Aproveite esse equilibrio para testar escala com cautela, sem perder eficiencia comercial.",
  };
}

function buildTopResponsavelAnswer(datasets: UploadState): PanelAnswer {
  const topResponsavel = getTopResponsavel(datasets);

  if (!topResponsavel) {
    return buildEmptyAnswer("top-responsavel");
  }

  return {
    questionId: "top-responsavel",
    title: "Responsavel com maior volume de leads",
    explanation: `${topResponsavel.name} concentra ${formatNumber(topResponsavel.value)} leads no recorte atual, aparecendo como o responsavel com maior carga no painel.`,
    recommendation:
      "Vale comparar tambem a qualidade da carteira e a conversao desse responsavel para equilibrar distribuicao e performance.",
    supportingNote: `Volume atual: ${formatNumber(topResponsavel.value)} leads`,
  };
}

function buildKeepAllChannelsAnswer(
  analytics: DashboardAnalytics,
  executiveReport: ExecutiveDiagnosticReport,
): PanelAnswer {
  if (!analytics.hasAnyData) {
    return buildEmptyAnswer("keep-all-channels");
  }

  const activeChannels = Math.max(analytics.leadsByOrigin.length, analytics.spendByChannel.length);

  if (activeChannels <= 1) {
    return {
      questionId: "keep-all-channels",
      title: "Base ainda pequena para cortar canais",
      explanation:
        "O recorte atual ainda nao mostra variedade suficiente de canais para uma decisao firme de corte.",
      recommendation:
        "Amplie a base comparativa antes de decidir desligar uma frente de aquisicao.",
    };
  }

  if (executiveReport.worstChannel) {
    return {
      questionId: "keep-all-channels",
      title: "Nem todos os canais merecem o mesmo esforco",
      explanation: `${executiveReport.worstChannel.name} mostra um sinal mais fraco de retorno no recorte atual, o que sugere reavaliar se ele deve seguir ativo com o mesmo peso.`,
      recommendation:
        "Mantenha os canais com melhor tracao e revise ou reduza os que combinam custo alto com retorno fraco.",
      supportingNote: executiveReport.worstChannel.metric,
    };
  }

  return {
    questionId: "keep-all-channels",
    title: "Os canais podem seguir ativos por enquanto",
    explanation:
      "No recorte atual, o painel nao encontrou uma frente claramente ruim o bastante para justificar corte imediato.",
    recommendation:
      "Continue acompanhando eficiencia por canal e redistribua verba gradualmente conforme os resultados evoluirem.",
  };
}

function buildPriorityAnswer(
  analytics: DashboardAnalytics,
  executiveReport: ExecutiveDiagnosticReport,
  diagnosticReport: DiagnosticReport,
): PanelAnswer {
  if (!analytics.hasAnyData) {
    return buildEmptyAnswer("what-prioritize-now");
  }

  const topPriority = executiveReport.priorities[0] ?? diagnosticReport.alerts[0]?.recommendation;

  return {
    questionId: "what-prioritize-now",
    title: "Prioridade imediata do painel",
    explanation:
      topPriority ??
      `A prioridade mais clara agora e destravar ${executiveReport.funnelBottleneck.stage.toLowerCase()} para melhorar o ritmo da operacao.`,
    recommendation:
      executiveReport.nextSteps[0] ??
      "Defina um plano semanal com responsavel, meta e acompanhamento da etapa mais critica do funil.",
    supportingNote: executiveReport.primaryDiagnosis,
  };
}

export function buildPanelAnswer(
  questionId: PanelQuestionId,
  datasets: UploadState,
  analytics: DashboardAnalytics,
  diagnosticReport: DiagnosticReport,
  executiveReport: ExecutiveDiagnosticReport,
): PanelAnswer {
  switch (questionId) {
    case "main-bottleneck":
      return buildMainBottleneckAnswer(analytics, diagnosticReport, executiveReport);
    case "best-lead-channel":
      return buildBestLeadChannelAnswer(analytics);
    case "least-efficient-channel":
      return buildLeastEfficientChannelAnswer(analytics, executiveReport);
    case "where-sales-are-lost":
      return buildWhereSalesLostAnswer(analytics, executiveReport);
    case "is-conversion-healthy":
      return buildConversionAnswer(analytics, diagnosticReport);
    case "is-cpl-high":
      return buildCplAnswer(analytics);
    case "top-responsavel":
      return buildTopResponsavelAnswer(datasets);
    case "keep-all-channels":
      return buildKeepAllChannelsAnswer(analytics, executiveReport);
    case "what-prioritize-now":
      return buildPriorityAnswer(analytics, executiveReport, diagnosticReport);
    default:
      return buildEmptyAnswer("main-bottleneck");
  }
}
