import * as XLSX from "xlsx";

import {
  normalizeHeader,
  SpreadsheetImportError,
  toText,
  validateFileBeforeRead,
} from "@/lib/spreadsheet-validation";
import { spreadsheetDefinitions, type SpreadsheetFieldMap, type SpreadsheetKind } from "@/types/spreadsheet";

type RawRow = Record<string, unknown>;

export type SpreadsheetColumnOption = {
  original: string;
  normalized: string;
  sample: string;
};

export type SpreadsheetColumnMapping<K extends SpreadsheetKind> = Partial<
  Record<SpreadsheetFieldMap[K], string>
>;

export type MappingOrigin = "saved" | "exact" | "alias" | "manual" | "ambiguous" | "unmapped";

export type MappingFieldStatus<K extends SpreadsheetKind> = {
  field: SpreadsheetFieldMap[K];
  fieldLabel: string;
  isMinimum: boolean;
  mappedColumn: string | null;
  mappedColumnLabel: string | null;
  origin: MappingOrigin;
  candidates: SpreadsheetColumnOption[];
};

export type SpreadsheetMappingInspection<K extends SpreadsheetKind> = {
  kind: K;
  columns: SpreadsheetColumnOption[];
  mapping: SpreadsheetColumnMapping<K>;
  fieldStatuses: MappingFieldStatus<K>[];
  autoMappedCount: number;
  unresolvedMinimumFields: SpreadsheetFieldMap[K][];
  unresolvedFields: SpreadsheetFieldMap[K][];
  canImport: boolean;
  normalizedRows: RawRow[];
};

type StoredMappingPayload<K extends SpreadsheetKind> = {
  version: 1;
  mapping: SpreadsheetColumnMapping<K>;
};

const columnAliases: {
  [K in SpreadsheetKind]: Partial<Record<SpreadsheetFieldMap[K], string[]>>;
} = {
  leads: {
    nome: ["lead", "cliente", "nome_contato", "contact_name"],
    telefone: ["celular", "whatsapp", "contato", "fone", "phone", "telefone_1"],
    data_entrada: ["data_lead", "entrada", "created_at", "data_cadastro", "data_criacao"],
    origem: ["canal", "source", "midia", "origem_lead", "fonte"],
    campanha: ["campaign", "anuncio", "ads", "utm_campaign"],
    responsavel: ["vendedor", "atendente", "owner", "consultor", "closer"],
    status: ["etapa", "situacao", "fase", "status_lead"],
    data_primeiro_contato: ["primeiro_contato", "data_contato", "first_contact"],
  },
  vendas: {
    lead: ["nome", "cliente", "lead_name", "contato"],
    virou_proposta: ["proposta", "gerou_proposta", "tem_proposta", "proposal"],
    valor_proposta: ["proposta_valor", "valor_orcamento", "orcamento", "budget"],
    fechou: ["venda", "ganhou", "fechado", "closed_won"],
    valor_venda: ["valor_fechado", "receita", "venda_valor", "faturamento"],
    data_fechamento: ["fechamento", "closing_date", "closed_at", "data_venda"],
  },
  trafego: {
    data: ["date", "dia", "data_campanha"],
    canal: ["origem", "source", "midia", "plataforma"],
    campanha: ["campaign", "anuncio", "conjunto", "nome_campanha"],
    valor_gasto: ["investimento", "spend", "gasto", "custo", "ad_spend"],
    cliques: ["clicks", "trafego", "total_cliques"],
    leads_gerados: ["leads", "conversoes", "captados", "qtd_leads"],
  },
};

function buildStoredMappingKey(companyId: string, kind: SpreadsheetKind) {
  return `mr-mkt:column-mapping:${companyId}:${kind}:v1`;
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

function formatFieldLabel(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function readWorkbookRows(file: File) {
  return file.arrayBuffer().then((buffer) => {
    try {
      const workbook = XLSX.read(buffer, { type: "array", cellDates: false });
      const firstSheetName = workbook.SheetNames[0];

      if (!firstSheetName) {
        throw new SpreadsheetImportError(
          "missing_sheet",
          "A planilha enviada nao possui abas validas para leitura.",
        );
      }

      const worksheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json<RawRow>(worksheet, {
        defval: "",
        raw: false,
        blankrows: false,
      });

      return rows.filter((row) => Object.values(row).some((value) => toText(value) !== ""));
    } catch (error) {
      if (error instanceof SpreadsheetImportError) {
        throw error;
      }

      throw new SpreadsheetImportError(
        "corrupted_file",
        "Nao foi possivel ler esta planilha. O arquivo pode estar corrompido ou fora do formato esperado.",
      );
    }
  });
}

function buildColumns(rows: RawRow[]) {
  const columns = new Map<string, SpreadsheetColumnOption>();

  rows.forEach((row) => {
    Object.entries(row).forEach(([original, value]) => {
      const normalized = normalizeHeader(original);

      if (!normalized || columns.has(normalized)) {
        return;
      }

      columns.set(normalized, {
        original,
        normalized,
        sample: toText(value),
      });
    });
  });

  return Array.from(columns.values());
}

function normalizeRows(rows: RawRow[]) {
  return rows.map((row) =>
    Object.fromEntries(Object.entries(row).map(([key, value]) => [normalizeHeader(key), value])),
  );
}

function getAliasSet(kind: SpreadsheetKind, field: string) {
  const aliases = columnAliases[kind][field as keyof (typeof columnAliases)[typeof kind]] ?? [];
  return new Set([field, ...aliases].map((value) => normalizeHeader(value)));
}

function inferMapping<K extends SpreadsheetKind>(
  kind: K,
  columns: SpreadsheetColumnOption[],
  storedMapping?: SpreadsheetColumnMapping<K>,
) {
  const mapping = {} as SpreadsheetColumnMapping<K>;
  const origins = {} as Partial<Record<SpreadsheetFieldMap[K], MappingOrigin>>;

  spreadsheetDefinitions[kind].requiredFields.forEach((field) => {
    const storedColumn = storedMapping?.[field];

    if (storedColumn && columns.some((column) => column.normalized === storedColumn)) {
      mapping[field] = storedColumn;
      origins[field] = "saved";
      return;
    }

    const exactMatch = columns.find((column) => column.normalized === field);

    if (exactMatch) {
      mapping[field] = exactMatch.normalized;
      origins[field] = "exact";
      return;
    }

    const aliasSet = getAliasSet(kind, field as string);
    const aliasMatches = columns.filter((column) => aliasSet.has(column.normalized));

    if (aliasMatches.length === 1) {
      mapping[field] = aliasMatches[0].normalized;
      origins[field] = "alias";
      return;
    }

    if (aliasMatches.length > 1) {
      origins[field] = "ambiguous";
      return;
    }

    origins[field] = "unmapped";
  });

  return { mapping, origins };
}

function buildFieldStatuses<K extends SpreadsheetKind>(
  kind: K,
  columns: SpreadsheetColumnOption[],
  mapping: SpreadsheetColumnMapping<K>,
  autoOrigins: Partial<Record<SpreadsheetFieldMap[K], MappingOrigin>>,
) {
  return spreadsheetDefinitions[kind].requiredFields.map((field) => {
    const mappedColumn = mapping[field] ?? null;
    const candidates = columns.filter((column) => {
      const aliasSet = getAliasSet(kind, field as string);
      return aliasSet.has(column.normalized);
    });
    const matchedColumn = columns.find((column) => column.normalized === mappedColumn) ?? null;
    const autoOrigin = autoOrigins[field] ?? "unmapped";
    const origin =
      mappedColumn && autoOrigin !== "saved" && autoOrigin !== "exact" && autoOrigin !== "alias"
        ? "manual"
        : mappedColumn && mapping[field] !== undefined && autoOrigin === "unmapped"
          ? "manual"
          : mappedColumn && mapping[field] !== undefined && autoOrigin === "ambiguous"
            ? "manual"
            : mappedColumn && autoOrigin !== "unmapped"
              ? autoOrigin
              : autoOrigin;

    return {
      field,
      fieldLabel: formatFieldLabel(field as string),
      isMinimum: spreadsheetDefinitions[kind].minimumFields.includes(field),
      mappedColumn,
      mappedColumnLabel: matchedColumn?.original ?? null,
      origin,
      candidates,
    };
  });
}

export function buildMappingInspection<K extends SpreadsheetKind>(
  kind: K,
  columns: SpreadsheetColumnOption[],
  normalizedRows: RawRow[],
  mapping: SpreadsheetColumnMapping<K>,
  autoOrigins: Partial<Record<SpreadsheetFieldMap[K], MappingOrigin>>,
): SpreadsheetMappingInspection<K> {
  const fieldStatuses = buildFieldStatuses(kind, columns, mapping, autoOrigins);
  const unresolvedMinimumFields = fieldStatuses
    .filter((item) => item.isMinimum && !item.mappedColumn)
    .map((item) => item.field);
  const unresolvedFields = fieldStatuses.filter((item) => !item.mappedColumn).map((item) => item.field);
  const autoMappedCount = fieldStatuses.filter(
    (item) => item.origin === "saved" || item.origin === "exact" || item.origin === "alias",
  ).length;

  return {
    kind,
    columns,
    normalizedRows,
    mapping,
    fieldStatuses,
    autoMappedCount,
    unresolvedMinimumFields,
    unresolvedFields,
    canImport: unresolvedMinimumFields.length === 0,
  };
}

export function loadStoredColumnMapping<K extends SpreadsheetKind>(companyId: string, kind: K) {
  if (!canUseStorage() || !companyId) {
    return null;
  }

  try {
    const rawValue = window.localStorage.getItem(buildStoredMappingKey(companyId, kind));

    if (!rawValue) {
      return null;
    }

    const parsed = JSON.parse(rawValue) as unknown;

    if (!isRecord(parsed) || !isRecord(parsed.mapping)) {
      return null;
    }

    const mapping = {} as SpreadsheetColumnMapping<K>;

    spreadsheetDefinitions[kind].requiredFields.forEach((field) => {
      const mappedValue = parsed.mapping[field as string];

      if (isString(mappedValue)) {
        mapping[field] = mappedValue;
      }
    });

    return mapping;
  } catch {
    return null;
  }
}

export function saveStoredColumnMapping<K extends SpreadsheetKind>(
  companyId: string,
  kind: K,
  mapping: SpreadsheetColumnMapping<K>,
) {
  if (!canUseStorage() || !companyId) {
    return;
  }

  const payload: StoredMappingPayload<K> = {
    version: 1,
    mapping,
  };

  window.localStorage.setItem(buildStoredMappingKey(companyId, kind), JSON.stringify(payload));
}

export async function inspectSpreadsheetColumns<K extends SpreadsheetKind>(
  file: File,
  kind: K,
  companyId: string,
) {
  validateFileBeforeRead(file);

  const rawRows = await readWorkbookRows(file);

  if (!rawRows.length) {
    throw new SpreadsheetImportError(
      "empty_sheet",
      "A planilha nao possui linhas validas para importacao. Confira se o arquivo contem dados abaixo do cabecalho.",
    );
  }

  const columns = buildColumns(rawRows);
  const normalizedRows = normalizeRows(rawRows);
  const storedMapping = loadStoredColumnMapping(companyId, kind) ?? undefined;
  const inferred = inferMapping(kind, columns, storedMapping);

  return buildMappingInspection(kind, columns, normalizedRows, inferred.mapping, inferred.origins);
}

export function applyColumnMapping<K extends SpreadsheetKind>(
  rows: RawRow[],
  kind: K,
  mapping: SpreadsheetColumnMapping<K>,
) {
  return rows.map((row) => {
    const normalizedRow = Object.fromEntries(
      Object.entries(row).map(([key, value]) => [normalizeHeader(key), value]),
    );

    return Object.fromEntries(
      spreadsheetDefinitions[kind].requiredFields.map((field) => [
        field,
        mapping[field] ? normalizedRow[mapping[field] as string] ?? "" : "",
      ]),
    );
  });
}
