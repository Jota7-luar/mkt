import {
  applyColumnMapping,
  inspectSpreadsheetColumns,
  saveStoredColumnMapping,
  type SpreadsheetColumnMapping,
  type SpreadsheetMappingInspection,
} from "@/lib/spreadsheet-column-mapping";
import {
  buildImportNotice,
  ensureRowsWereValidated,
  hasRequiredValues,
  SpreadsheetImportError,
  toText,
  validateRequiredHeaders,
} from "@/lib/spreadsheet-validation";
import {
  attachLeadRowId,
  attachTrafegoRowId,
  attachVendaRowId,
} from "@/lib/record-utils";
import {
  spreadsheetDefinitions,
  type LeadRow,
  type SpreadsheetKind,
  type SpreadsheetRowMap,
  type TrafegoRow,
  type VendaRow,
} from "@/types/spreadsheet";

type RawRow = Record<string, unknown>;

export type ParseSpreadsheetSuccess<K extends SpreadsheetKind> = {
  rows: SpreadsheetRowMap[K][];
  notice: string;
};

function toBoolean(value: unknown) {
  const normalized = toText(value).trim().toLowerCase();

  if (!normalized) {
    return false;
  }

  return ["sim", "true", "1", "yes", "y"].includes(normalized);
}

function toNumber(value: unknown) {
  const rawValue = toText(value);

  if (!rawValue) {
    return 0;
  }

  const sanitized = rawValue.replace(/[^\d,.-]/g, "");

  if (!sanitized) {
    return 0;
  }

  if (sanitized.includes(",") && sanitized.includes(".")) {
    const hasCommaAsDecimal = sanitized.lastIndexOf(",") > sanitized.lastIndexOf(".");

    if (hasCommaAsDecimal) {
      return Number(sanitized.replace(/\./g, "").replace(",", "."));
    }

    return Number(sanitized.replace(/,/g, ""));
  }

  if (sanitized.includes(",")) {
    return Number(sanitized.replace(/\./g, "").replace(",", "."));
  }

  return Number(sanitized);
}

function parseLeadRows(rows: RawRow[]): LeadRow[] {
  return rows.map((row) =>
    attachLeadRowId({
      nome: toText(row.nome),
      telefone: toText(row.telefone),
      data_entrada: toText(row.data_entrada),
      origem: toText(row.origem),
      campanha: toText(row.campanha),
      responsavel: toText(row.responsavel),
      status: toText(row.status),
      data_primeiro_contato: toText(row.data_primeiro_contato),
    }),
  );
}

function parseVendaRows(rows: RawRow[]): VendaRow[] {
  return rows.map((row) =>
    attachVendaRowId({
      lead: toText(row.lead),
      virou_proposta: toBoolean(row.virou_proposta),
      valor_proposta: toNumber(row.valor_proposta),
      fechou: toBoolean(row.fechou),
      valor_venda: toNumber(row.valor_venda),
      data_fechamento: toText(row.data_fechamento),
    }),
  );
}

function parseTrafegoRows(rows: RawRow[]): TrafegoRow[] {
  return rows.map((row) =>
    attachTrafegoRowId({
      data: toText(row.data),
      canal: toText(row.canal),
      campanha: toText(row.campanha),
      valor_gasto: toNumber(row.valor_gasto),
      cliques: toNumber(row.cliques),
      leads_gerados: toNumber(row.leads_gerados),
    }),
  );
}

function validateAndFilterRows(kind: SpreadsheetKind, rows: RawRow[]) {
  const minimumFields = spreadsheetDefinitions[kind].minimumFields;
  const validRows = rows.filter((row) => hasRequiredValues(row, minimumFields));
  const ignoredRows = rows.length - validRows.length;

  ensureRowsWereValidated(kind, validRows, ignoredRows);

  return {
    validRows,
    ignoredRows,
  };
}

function buildMappingNotice<K extends SpreadsheetKind>(
  inspection: SpreadsheetMappingInspection<K>,
  kind: K,
) {
  const totalFields = inspection.fieldStatuses.length;
  const autoMapped = inspection.autoMappedCount;
  const manualMapped = inspection.fieldStatuses.filter((item) => item.origin === "manual").length;

  if (manualMapped > 0) {
    return `Mapeamento confirmado para ${spreadsheetDefinitions[kind].label}: ${autoMapped} colunas reconhecidas automaticamente e ${manualMapped} ajustadas manualmente.`;
  }

  return `Mapeamento confirmado para ${spreadsheetDefinitions[kind].label}: ${autoMapped} de ${totalFields} colunas reconhecidas automaticamente.`;
}

export async function inspectSpreadsheetFile<K extends SpreadsheetKind>(
  file: File,
  kind: K,
  companyId: string,
) {
  return inspectSpreadsheetColumns(file, kind, companyId);
}

export async function finalizeSpreadsheetImport<K extends SpreadsheetKind>(
  file: File,
  kind: K,
  companyId: string,
  mapping: SpreadsheetColumnMapping<K>,
): Promise<ParseSpreadsheetSuccess<K>> {
  const inspection = await inspectSpreadsheetColumns(file, kind, companyId);
  const finalMapping = {
    ...inspection.mapping,
    ...mapping,
  } as SpreadsheetColumnMapping<K>;

  if (spreadsheetDefinitions[kind].minimumFields.some((field) => !finalMapping[field])) {
    throw new SpreadsheetImportError(
      "mapping_incomplete",
      `Conclua o mapeamento dos campos minimos da planilha de ${spreadsheetDefinitions[kind].label} antes de importar.`,
    );
  }

  const mappedRows = applyColumnMapping(inspection.normalizedRows, kind, finalMapping);

  validateRequiredHeaders(kind, mappedRows);

  const { validRows, ignoredRows } = validateAndFilterRows(kind, mappedRows);
  const notice = `${buildImportNotice(validRows.length, ignoredRows)} ${buildMappingNotice(
    {
      ...inspection,
      mapping: finalMapping,
      fieldStatuses: inspection.fieldStatuses.map((status) => ({
        ...status,
        mappedColumn: finalMapping[status.field] ?? null,
        origin:
          finalMapping[status.field] && finalMapping[status.field] !== inspection.mapping[status.field]
            ? "manual"
            : status.origin,
      })),
    },
    kind,
  )}`;

  saveStoredColumnMapping(companyId, kind, finalMapping);

  if (kind === "leads") {
    return {
      rows: parseLeadRows(validRows) as SpreadsheetRowMap[K][],
      notice,
    };
  }

  if (kind === "vendas") {
    return {
      rows: parseVendaRows(validRows) as SpreadsheetRowMap[K][],
      notice,
    };
  }

  return {
    rows: parseTrafegoRows(validRows) as SpreadsheetRowMap[K][],
    notice,
  };
}
