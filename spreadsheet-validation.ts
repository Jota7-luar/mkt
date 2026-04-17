import { spreadsheetDefinitions, type SpreadsheetKind } from "@/types/spreadsheet";

const supportedExtensions = [".csv", ".xlsx", ".xls"];

type RowShape = Record<string, unknown>;

export class SpreadsheetImportError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "SpreadsheetImportError";
    this.code = code;
  }
}

export function normalizeHeader(header: string) {
  return header
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
}

export function toText(value: unknown) {
  return String(value ?? "").trim();
}

export function validateFileBeforeRead(file: File) {
  const extension = getFileExtension(file.name);

  if (!supportedExtensions.includes(extension)) {
    throw new SpreadsheetImportError(
      "unsupported_file_type",
      "Formato de arquivo nao suportado. Envie uma planilha CSV, XLSX ou XLS.",
    );
  }

  if (file.size === 0) {
    throw new SpreadsheetImportError(
      "empty_file",
      "O arquivo enviado esta vazio. Selecione uma planilha com dados para continuar.",
    );
  }
}

export function validateRequiredHeaders(kind: SpreadsheetKind, rows: RowShape[]) {
  if (!rows.length) {
    throw new SpreadsheetImportError(
      "empty_sheet",
      "A planilha nao possui linhas validas para importacao. Confira se o arquivo contem dados abaixo do cabecalho.",
    );
  }

  const availableHeaders = new Set(Object.keys(rows[0]));
  const missingHeaders = spreadsheetDefinitions[kind].minimumFields.filter(
    (field) => !availableHeaders.has(field),
  );

  if (missingHeaders.length > 0) {
    throw new SpreadsheetImportError(
      "missing_columns",
      `A estrutura da planilha de ${spreadsheetDefinitions[kind].label} esta incompleta. Faltam as colunas obrigatorias: ${missingHeaders.join(", ")}.`,
    );
  }
}

export function buildImportNotice(totalRows: number, ignoredRows: number) {
  if (ignoredRows <= 0) {
    return `Importacao validada com sucesso. ${totalRows} registros prontos para analise.`;
  }

  const validLabel = totalRows === 1 ? "registro valido" : "registros validos";
  const ignoredLabel = ignoredRows === 1 ? "linha ignorada" : "linhas ignoradas";

  return `${totalRows} ${validLabel} importados e ${ignoredRows} ${ignoredLabel} por estarem incompletas.`;
}

export function hasRequiredValues(row: RowShape, requiredFields: readonly string[]) {
  return requiredFields.every((field) => toText(row[field]) !== "");
}

export function ensureRowsWereValidated(kind: SpreadsheetKind, validRows: RowShape[], ignoredRows: number) {
  if (validRows.length === 0) {
    throw new SpreadsheetImportError(
      "invalid_rows_only",
      `Nenhuma linha valida foi encontrada na planilha de ${spreadsheetDefinitions[kind].label}. Confira se os campos obrigatorios estao preenchidos nas linhas importadas.`,
    );
  }

  if (ignoredRows > validRows.length * 3) {
    throw new SpreadsheetImportError(
      "too_many_invalid_rows",
      `A maior parte da planilha de ${spreadsheetDefinitions[kind].label} esta incompleta. Revise os dados antes de importar novamente.`,
    );
  }
}

function getFileExtension(fileName: string) {
  const dotIndex = fileName.lastIndexOf(".");

  if (dotIndex === -1) {
    return "";
  }

  return fileName.slice(dotIndex).toLowerCase();
}
