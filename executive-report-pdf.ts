import type { jsPDF } from "jspdf";

import type { ExecutiveDiagnosticReport } from "@/lib/ai-diagnostic";
import type { DashboardAnalytics } from "@/lib/dashboard-analytics";
import { createInitialDashboardFilters, type DashboardFilters } from "@/lib/dashboard-filters";
import type { DiagnosticAlert, DiagnosticReport } from "@/lib/diagnostic-engine";

type ExecutiveReportPdfInput = {
  analytics: DashboardAnalytics;
  diagnosticReport: DiagnosticReport;
  executiveReport: ExecutiveDiagnosticReport;
  filters: DashboardFilters;
  generatedAt?: Date;
  productName?: string;
};

const palette = {
  ink: [27, 38, 34] as [number, number, number],
  muted: [84, 97, 91] as [number, number, number],
  soft: [118, 129, 124] as [number, number, number],
  brand: [59, 102, 86] as [number, number, number],
  brandSoft: [237, 245, 241] as [number, number, number],
  border: [220, 229, 225] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};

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

function formatDateTime(value: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(value);
}

function buildFileDate(value: Date) {
  return new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(value)
    .replace(" ", "-")
    .replace(":", "");
}

function hasActiveFilters(filters: DashboardFilters) {
  return JSON.stringify(filters) !== JSON.stringify(createInitialDashboardFilters());
}

function formatFilterValue(value: string) {
  return value === "all" || !value ? "Todos" : value;
}

function formatPeriodLabel(filters: DashboardFilters) {
  if (filters.periodPreset === "last_7_days") {
    return "Ultimos 7 dias";
  }

  if (filters.periodPreset === "last_30_days") {
    return "Ultimos 30 dias";
  }

  if (filters.periodPreset === "this_month") {
    return "Este mes";
  }

  if (filters.periodPreset === "custom") {
    if (filters.startDate && filters.endDate) {
      return `${filters.startDate} ate ${filters.endDate}`;
    }

    if (filters.startDate) {
      return `A partir de ${filters.startDate}`;
    }

    if (filters.endDate) {
      return `Ate ${filters.endDate}`;
    }

    return "Personalizado";
  }

  return "Todo periodo";
}

function buildFilterLines(filters: DashboardFilters) {
  return [
    `Periodo: ${formatPeriodLabel(filters)}`,
    `Canal / Origem: ${formatFilterValue(filters.origin)}`,
    `Campanha: ${formatFilterValue(filters.campaign)}`,
    `Responsavel: ${formatFilterValue(filters.responsavel)}`,
  ];
}

function severityLabel(alert: DiagnosticAlert) {
  if (alert.severity === "alta") {
    return "Alta";
  }

  if (alert.severity === "media") {
    return "Media";
  }

  return "Baixa";
}

function severityColors(severity: DiagnosticAlert["severity"]) {
  if (severity === "alta") {
    return {
      fill: [254, 242, 242] as [number, number, number],
      accent: [220, 38, 38] as [number, number, number],
    };
  }

  if (severity === "media") {
    return {
      fill: [255, 251, 235] as [number, number, number],
      accent: [217, 119, 6] as [number, number, number],
    };
  }

  return {
    fill: [240, 249, 255] as [number, number, number],
    accent: [3, 105, 161] as [number, number, number],
  };
}

function ensureSpace(doc: jsPDF, y: number, heightNeeded: number, topMargin = 18, bottomMargin = 16) {
  const pageHeight = doc.internal.pageSize.getHeight();

  if (y + heightNeeded <= pageHeight - bottomMargin) {
    return y;
  }

  doc.addPage();
  return topMargin;
}

function addSectionTitle(doc: jsPDF, title: string, y: number) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(...palette.ink);
  doc.text(title, 18, y);

  doc.setDrawColor(...palette.border);
  doc.line(18, y + 4, 192, y + 4);

  return y + 10;
}

function addParagraph(doc: jsPDF, text: string, y: number, width = 170) {
  const lines = doc.splitTextToSize(text, width) as string[];
  const lineHeight = 6;
  const heightNeeded = lines.length * lineHeight + 2;
  const nextY = ensureSpace(doc, y, heightNeeded);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...palette.muted);
  doc.text(lines, 18, nextY);

  return nextY + lines.length * lineHeight + 3;
}

function addBulletList(doc: jsPDF, items: string[], y: number, emptyMessage: string) {
  if (items.length === 0) {
    return addParagraph(doc, emptyMessage, y);
  }

  let cursor = y;

  items.forEach((item) => {
    const lines = doc.splitTextToSize(item, 160) as string[];
    const blockHeight = lines.length * 6 + 2;

    cursor = ensureSpace(doc, cursor, blockHeight);
    doc.setFillColor(...palette.brand);
    doc.circle(21, cursor + 1.6, 1.3, "F");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(...palette.muted);
    doc.text(lines, 25, cursor + 3);

    cursor += lines.length * 6 + 5;
  });

  return cursor;
}

function addMetricGrid(doc: jsPDF, analytics: DashboardAnalytics, y: number) {
  const metrics = [
    { label: "Total de leads", value: formatNumber(analytics.metrics.totalLeads) },
    { label: "Total de propostas", value: formatNumber(analytics.metrics.totalPropostas) },
    { label: "Total de vendas", value: formatNumber(analytics.metrics.totalVendas) },
    { label: "Taxa de conversao", value: formatPercent(analytics.metrics.taxaConversao) },
    { label: "Valor total vendido", value: formatCurrency(analytics.metrics.valorTotalVendido) },
    { label: "Custo por lead", value: formatCurrency(analytics.metrics.custoPorLead) },
  ];

  const cardWidth = 84;
  const cardHeight = 24;
  const gap = 6;
  let cursor = y;

  for (let index = 0; index < metrics.length; index += 2) {
    cursor = ensureSpace(doc, cursor, cardHeight + 2);

    const row = metrics.slice(index, index + 2);

    row.forEach((metric, rowIndex) => {
      const x = 18 + rowIndex * (cardWidth + gap);

      doc.setFillColor(...palette.brandSoft);
      doc.setDrawColor(...palette.border);
      doc.roundedRect(x, cursor, cardWidth, cardHeight, 4, 4, "FD");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...palette.soft);
      doc.text(metric.label, x + 4, cursor + 7);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.setTextColor(...palette.ink);
      doc.text(metric.value, x + 4, cursor + 17);
    });

    cursor += cardHeight + 6;
  }

  return cursor;
}

function addAlerts(doc: jsPDF, alerts: DiagnosticAlert[], y: number) {
  if (alerts.length === 0) {
    return addParagraph(
      doc,
      "Nenhum alerta automatico relevante foi encontrado para o recorte atual.",
      y,
    );
  }

  let cursor = y;

  alerts.forEach((alert) => {
    const linesDescription = doc.splitTextToSize(alert.description, 156) as string[];
    const linesRecommendation = doc.splitTextToSize(alert.recommendation, 132) as string[];
    const blockHeight = 20 + linesDescription.length * 5 + linesRecommendation.length * 5;

    cursor = ensureSpace(doc, cursor, blockHeight + 2);

    const colors = severityColors(alert.severity);
    doc.setFillColor(...colors.fill);
    doc.setDrawColor(...palette.border);
    doc.roundedRect(18, cursor, 174, blockHeight, 4, 4, "FD");

    doc.setFillColor(...colors.accent);
    doc.rect(18, cursor, 3, blockHeight, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...palette.ink);
    doc.text(alert.title, 25, cursor + 8);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...colors.accent);
    doc.text(`Gravidade ${severityLabel(alert)}`, 25, cursor + 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...palette.muted);
    doc.text(linesDescription, 25, cursor + 22);

    const recommendationY = cursor + 22 + linesDescription.length * 5 + 2;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...palette.ink);
    doc.text("Recomendacao:", 25, recommendationY);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(...palette.muted);
    doc.text(linesRecommendation, 50, recommendationY);

    cursor += blockHeight + 5;
  });

  return cursor;
}

function addPageFooter(doc: jsPDF, productName: string) {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    doc.setPage(pageNumber);
    doc.setDrawColor(...palette.border);
    doc.line(18, pageHeight - 12, pageWidth - 18, pageHeight - 12);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...palette.soft);
    doc.text(productName, 18, pageHeight - 7);
    doc.text(`Pagina ${pageNumber} de ${pageCount}`, pageWidth - 18, pageHeight - 7, {
      align: "right",
    });
  }
}

export async function exportExecutiveReportPdf({
  analytics,
  diagnosticReport,
  executiveReport,
  filters,
  generatedAt = new Date(),
  productName = "Painel de Diagnostico Comercial",
}: ExecutiveReportPdfInput) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const filterLines = buildFilterLines(filters);
  const reportTitle = "Relatorio Executivo";
  const reportSubtitle = analytics.hasAnyData
    ? "Leitura automatica baseada nos dados atualmente visiveis no dashboard."
    : hasActiveFilters(filters)
      ? "Nenhum dado foi encontrado para o recorte atual do painel."
      : "O painel ainda nao possui dados suficientes para uma leitura executiva completa.";

  doc.setFillColor(...palette.brand);
  doc.rect(0, 0, pageWidth, 44, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...palette.white);
  doc.text(productName, 18, 12);

  doc.setFontSize(22);
  doc.text(reportTitle, 18, 23);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Gerado em ${formatDateTime(generatedAt)}`, 18, 31);

  const headerLines = doc.splitTextToSize(reportSubtitle, 110) as string[];
  doc.text(headerLines, 18, 37);

  doc.setFillColor(...palette.white);
  doc.roundedRect(132, 10, 60, 26, 4, 4, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...palette.brand);
  doc.text("Filtros aplicados", 136, 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...palette.muted);
  doc.text(filterLines, 136, 23);

  let y = 54;

  y = addSectionTitle(doc, "Resumo executivo", y);
  y = addParagraph(doc, executiveReport.executiveSummary, y);
  y = addParagraph(doc, executiveReport.primaryDiagnosis, y);

  y += 2;
  y = addSectionTitle(doc, "Metricas principais", y);
  y = addMetricGrid(doc, analytics, y);

  y = addSectionTitle(doc, "Alertas e diagnostico", y + 2);
  y = addAlerts(doc, diagnosticReport.alerts, y);

  y = addSectionTitle(doc, "Prioridades de acao", y + 1);
  y = addBulletList(
    doc,
    executiveReport.priorities,
    y,
    "Ainda nao ha prioridades automaticas para o recorte atual.",
  );

  y = addSectionTitle(doc, "Oportunidades identificadas", y + 2);
  y = addBulletList(
    doc,
    executiveReport.opportunities,
    y,
    "Nenhuma oportunidade relevante foi detectada neste momento.",
  );

  y = addSectionTitle(doc, "Proximos passos recomendados", y + 2);
  y = addBulletList(
    doc,
    executiveReport.nextSteps,
    y,
    "Assim que novas leituras forem registradas, o painel vai sugerir os proximos passos automaticamente.",
  );

  y = addSectionTitle(doc, "Leitura da IA", y + 2);
  y = addParagraph(doc, executiveReport.aiReading, y);

  y = addSectionTitle(doc, "Radar executivo", y + 2);
  y = addBulletList(
    doc,
    [
      executiveReport.bestChannel
        ? `Melhor canal: ${executiveReport.bestChannel.name}. ${executiveReport.bestChannel.description} ${executiveReport.bestChannel.metric}.`
        : "Melhor canal: ainda nao ha leitura suficiente para apontar uma frente vencedora.",
      executiveReport.worstChannel
        ? `Pior canal: ${executiveReport.worstChannel.name}. ${executiveReport.worstChannel.description} ${executiveReport.worstChannel.metric}.`
        : "Pior canal: o painel nao encontrou um canal claramente ineficiente neste recorte.",
      `Gargalo principal: ${executiveReport.funnelBottleneck.stage}. ${executiveReport.funnelBottleneck.description} ${executiveReport.funnelBottleneck.metric}.`,
    ],
    y,
    "",
  );

  addPageFooter(doc, productName);
  doc.save(`relatorio-executivo-${buildFileDate(generatedAt)}.pdf`);
}
