import type { UploadState } from "@/types/spreadsheet";

export type PeriodPreset = "all" | "last_7_days" | "last_30_days" | "this_month" | "custom";

export type DashboardFilters = {
  periodPreset: PeriodPreset;
  startDate: string;
  endDate: string;
  origin: string;
  campaign: string;
  responsavel: string;
};

export type DashboardFilterOptions = {
  origins: string[];
  campaigns: string[];
  responsaveis: string[];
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

function uniqueSorted(values: string[]) {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  );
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

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

function buildDateBounds(filters: DashboardFilters) {
  const now = new Date();
  const today = startOfDay(now);

  if (filters.periodPreset === "last_7_days") {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    return { start, end: endOfDay(now) };
  }

  if (filters.periodPreset === "last_30_days") {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return { start, end: endOfDay(now) };
  }

  if (filters.periodPreset === "this_month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { start, end: endOfDay(now) };
  }

  if (filters.periodPreset === "custom") {
    const start = filters.startDate ? startOfDay(new Date(filters.startDate)) : null;
    const end = filters.endDate ? endOfDay(new Date(filters.endDate)) : null;
    return { start, end };
  }

  return { start: null, end: null };
}

function matchesSelectedValue(selected: string, actual: string) {
  if (selected === "all") {
    return true;
  }

  return normalizeText(selected) === normalizeText(actual);
}

function matchesDate(value: string, filters: DashboardFilters) {
  const { start, end } = buildDateBounds(filters);

  if (!start && !end) {
    return true;
  }

  const parsed = parseFlexibleDate(value);

  if (!parsed) {
    return false;
  }

  if (start && parsed < start) {
    return false;
  }

  if (end && parsed > end) {
    return false;
  }

  return true;
}

export function createInitialDashboardFilters(): DashboardFilters {
  return {
    periodPreset: "all",
    startDate: "",
    endDate: "",
    origin: "all",
    campaign: "all",
    responsavel: "all",
  };
}

export function getDashboardFilterOptions(datasets: UploadState): DashboardFilterOptions {
  return {
    origins: uniqueSorted([
      ...datasets.leads.rows.map((item) => item.origem),
      ...datasets.trafego.rows.map((item) => item.canal),
    ]),
    campaigns: uniqueSorted([
      ...datasets.leads.rows.map((item) => item.campanha),
      ...datasets.trafego.rows.map((item) => item.campanha),
    ]),
    responsaveis: uniqueSorted(datasets.leads.rows.map((item) => item.responsavel)),
  };
}

export function applyDashboardFilters(datasets: UploadState, filters: DashboardFilters): UploadState {
  const filteredLeads = datasets.leads.rows.filter(
    (lead) =>
      matchesDate(lead.data_entrada, filters) &&
      matchesSelectedValue(filters.origin, lead.origem) &&
      matchesSelectedValue(filters.campaign, lead.campanha) &&
      matchesSelectedValue(filters.responsavel, lead.responsavel),
  );

  const filteredLeadMap = new Map(
    filteredLeads
      .map((lead) => [normalizeLeadKey(lead.nome), lead] as const)
      .filter(([key]) => key),
  );

  const filteredVendas = datasets.vendas.rows.filter((venda) => {
    const linkedLead = filteredLeadMap.get(normalizeLeadKey(venda.lead));
    const hasLeadFilters =
      filters.origin !== "all" || filters.campaign !== "all" || filters.responsavel !== "all";

    if (!matchesDate(venda.data_fechamento, filters)) {
      return false;
    }

    if (!hasLeadFilters) {
      return true;
    }

    return Boolean(linkedLead);
  });

  const filteredTrafego = datasets.trafego.rows.filter((row) => {
    if (!matchesDate(row.data, filters)) {
      return false;
    }

    if (!matchesSelectedValue(filters.origin, row.canal)) {
      return false;
    }

    if (!matchesSelectedValue(filters.campaign, row.campanha)) {
      return false;
    }

    if (filters.responsavel !== "all") {
      return false;
    }

    return true;
  });

  return {
    leads: {
      ...datasets.leads,
      rows: filteredLeads,
    },
    vendas: {
      ...datasets.vendas,
      rows: filteredVendas,
    },
    trafego: {
      ...datasets.trafego,
      rows: filteredTrafego,
    },
  };
}
