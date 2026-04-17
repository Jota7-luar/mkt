import {
  createInitialDashboardFilters,
  type DashboardFilters,
  type PeriodPreset,
} from "@/lib/dashboard-filters";
import {
  createEmptyUploadState,
  type SpreadsheetKind,
  type SpreadsheetRowMap,
  type UploadState,
} from "@/types/spreadsheet";
import {
  sanitizeLeadRow,
  sanitizeTrafegoRow,
  sanitizeVendaRow,
} from "@/lib/record-utils";

const LEGACY_DASHBOARD_STORAGE_KEY = "mr-mkt:dashboard-state:v1";

export type DashboardReportRecord = {
  id: string;
  title: string;
  generatedAt: string;
  hasData: boolean;
};

const validPeriodPresets: PeriodPreset[] = [
  "all",
  "last_7_days",
  "last_30_days",
  "this_month",
  "custom",
];

type PersistedDataset<K extends SpreadsheetKind> = {
  fileName: string | null;
  rows: SpreadsheetRowMap[K][];
  notice: string | null;
};

type PersistedDashboardPayload = {
  version: 2;
  companyId: string;
  datasets: {
    [K in SpreadsheetKind]: PersistedDataset<K>;
  };
  filters: DashboardFilters;
  reports: DashboardReportRecord[];
};

type LegacyDashboardPayload = {
  version?: 1;
  datasets?: Record<string, unknown>;
  filters?: unknown;
};

export type RestoredDashboardState = {
  datasets: UploadState;
  filters: DashboardFilters;
  reports: DashboardReportRecord[];
  restoredDatasets: boolean;
  restoredFilters: boolean;
  restoredReports: boolean;
};

function buildDashboardStorageKey(companyId: string) {
  return `mr-mkt:company-dashboard:${companyId}:v2`;
}

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

function sanitizeRows<K extends SpreadsheetKind>(
  kind: K,
  rows: unknown,
): SpreadsheetRowMap[K][] {
  if (!Array.isArray(rows)) {
    return [];
  }

  if (kind === "leads") {
    return rows
      .map((row) => sanitizeLeadRow(row))
      .filter((row): row is SpreadsheetRowMap[K] => row !== null) as SpreadsheetRowMap[K][];
  }

  if (kind === "vendas") {
    return rows
      .map((row) => sanitizeVendaRow(row))
      .filter((row): row is SpreadsheetRowMap[K] => row !== null) as SpreadsheetRowMap[K][];
  }

  return rows
    .map((row) => sanitizeTrafegoRow(row))
    .filter((row): row is SpreadsheetRowMap[K] => row !== null) as SpreadsheetRowMap[K][];
}

function sanitizeDataset<K extends SpreadsheetKind>(
  kind: K,
  value: unknown,
): UploadState[K] {
  const emptyDataset = createEmptyUploadState()[kind];

  if (!isRecord(value)) {
    return emptyDataset;
  }

  const rows = sanitizeRows(kind, value.rows);
  const fileName = rows.length > 0 && isNullableString(value.fileName) ? value.fileName : null;
  const notice = rows.length > 0 && isNullableString(value.notice) ? value.notice : null;

  return {
    fileName,
    rows,
    isLoading: false,
    error: null,
    notice,
  } as UploadState[K];
}

function sanitizeFilters(value: unknown): DashboardFilters {
  const fallback = createInitialDashboardFilters();

  if (!isRecord(value)) {
    return fallback;
  }

  const periodPreset = validPeriodPresets.includes(value.periodPreset as PeriodPreset)
    ? (value.periodPreset as PeriodPreset)
    : fallback.periodPreset;

  return {
    periodPreset,
    startDate: isString(value.startDate) ? value.startDate : fallback.startDate,
    endDate: isString(value.endDate) ? value.endDate : fallback.endDate,
    origin: isString(value.origin) ? value.origin : fallback.origin,
    campaign: isString(value.campaign) ? value.campaign : fallback.campaign,
    responsavel: isString(value.responsavel) ? value.responsavel : fallback.responsavel,
  };
}

function sanitizeReport(value: unknown): DashboardReportRecord | null {
  if (
    !isRecord(value) ||
    !isString(value.id) ||
    !isString(value.title) ||
    !isString(value.generatedAt) ||
    !isBoolean(value.hasData)
  ) {
    return null;
  }

  return {
    id: value.id,
    title: value.title,
    generatedAt: value.generatedAt,
    hasData: value.hasData,
  };
}

function sanitizeReports(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as DashboardReportRecord[];
  }

  return value
    .map((item) => sanitizeReport(item))
    .filter((item): item is DashboardReportRecord => item !== null);
}

function buildPersistedPayload(
  companyId: string,
  datasets: UploadState,
  filters: DashboardFilters,
  reports: DashboardReportRecord[],
): PersistedDashboardPayload {
  return {
    version: 2,
    companyId,
    datasets: {
      leads: {
        fileName: datasets.leads.rows.length > 0 ? datasets.leads.fileName : null,
        rows: datasets.leads.rows,
        notice: datasets.leads.rows.length > 0 ? datasets.leads.notice : null,
      },
      vendas: {
        fileName: datasets.vendas.rows.length > 0 ? datasets.vendas.fileName : null,
        rows: datasets.vendas.rows,
        notice: datasets.vendas.rows.length > 0 ? datasets.vendas.notice : null,
      },
      trafego: {
        fileName: datasets.trafego.rows.length > 0 ? datasets.trafego.fileName : null,
        rows: datasets.trafego.rows,
        notice: datasets.trafego.rows.length > 0 ? datasets.trafego.notice : null,
      },
    },
    filters,
    reports,
  };
}

function buildFallbackState(): RestoredDashboardState {
  return {
    datasets: createEmptyUploadState(),
    filters: createInitialDashboardFilters(),
    reports: [],
    restoredDatasets: false,
    restoredFilters: false,
    restoredReports: false,
  };
}

function parsePersistedState(rawValue: string) {
  const parsed = JSON.parse(rawValue) as unknown;

  if (!isRecord(parsed)) {
    return buildFallbackState();
  }

  const persistedDatasets = isRecord(parsed.datasets) ? parsed.datasets : {};
  const datasets: UploadState = {
    leads: sanitizeDataset("leads", persistedDatasets.leads),
    vendas: sanitizeDataset("vendas", persistedDatasets.vendas),
    trafego: sanitizeDataset("trafego", persistedDatasets.trafego),
  };
  const filters = sanitizeFilters(parsed.filters);
  const reports = sanitizeReports(parsed.reports);
  const defaultFilters = createInitialDashboardFilters();

  return {
    datasets,
    filters,
    reports,
    restoredDatasets:
      datasets.leads.rows.length > 0 ||
      datasets.vendas.rows.length > 0 ||
      datasets.trafego.rows.length > 0,
    restoredFilters: JSON.stringify(filters) !== JSON.stringify(defaultFilters),
    restoredReports: reports.length > 0,
  };
}

function loadLegacyDashboardState() {
  if (!canUseStorage()) {
    return buildFallbackState();
  }

  try {
    const rawValue = window.localStorage.getItem(LEGACY_DASHBOARD_STORAGE_KEY);

    if (!rawValue) {
      return buildFallbackState();
    }

    const parsed = JSON.parse(rawValue) as LegacyDashboardPayload;

    return parsePersistedState(
      JSON.stringify({
        version: 2,
        companyId: "legacy",
        datasets: parsed.datasets ?? {},
        filters: parsed.filters ?? createInitialDashboardFilters(),
        reports: [],
      }),
    );
  } catch {
    return buildFallbackState();
  }
}

export function loadPersistedDashboardState(companyId: string): RestoredDashboardState {
  const fallback = buildFallbackState();

  if (!canUseStorage() || !companyId) {
    return fallback;
  }

  try {
    const rawValue = window.localStorage.getItem(buildDashboardStorageKey(companyId));

    if (!rawValue) {
      return loadLegacyDashboardState();
    }

    return parsePersistedState(rawValue);
  } catch {
    return fallback;
  }
}

export function savePersistedDashboardState(
  companyId: string,
  datasets: UploadState,
  filters: DashboardFilters,
  reports: DashboardReportRecord[],
) {
  if (!canUseStorage() || !companyId) {
    return;
  }

  try {
    const payload = buildPersistedPayload(companyId, datasets, filters, reports);
    window.localStorage.setItem(buildDashboardStorageKey(companyId), JSON.stringify(payload));
  } catch {
    window.localStorage.removeItem(buildDashboardStorageKey(companyId));
  }
}

export function clearPersistedDashboardState(companyId: string) {
  if (!canUseStorage() || !companyId) {
    return;
  }

  window.localStorage.removeItem(buildDashboardStorageKey(companyId));
}
