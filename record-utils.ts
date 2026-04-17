import type {
  LeadRow,
  LeadRowInput,
  SpreadsheetKind,
  SpreadsheetRowInputMap,
  SpreadsheetRowMap,
  TrafegoRow,
  TrafegoRowInput,
  VendaRow,
  VendaRowInput,
} from "@/types/spreadsheet";

const kindPrefixes: Record<SpreadsheetKind, string> = {
  leads: "lead",
  vendas: "sale",
  trafego: "traffic",
};

function buildRandomSuffix() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createRecordId(kind: SpreadsheetKind) {
  return `${kindPrefixes[kind]}-${buildRandomSuffix()}`;
}

export function attachRecordId<K extends SpreadsheetKind>(
  kind: K,
  row: SpreadsheetRowInputMap[K],
): SpreadsheetRowMap[K] {
  return {
    ...row,
    id: createRecordId(kind),
  } as SpreadsheetRowMap[K];
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function sanitizeLeadRow(value: unknown): LeadRow | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  const row = value as Partial<LeadRow>;

  if (
    !isNonEmptyString(row.nome) ||
    !isNonEmptyString(row.telefone) ||
    !isNonEmptyString(row.data_entrada) ||
    !isNonEmptyString(row.origem) ||
    typeof row.campanha !== "string" ||
    typeof row.responsavel !== "string" ||
    !isNonEmptyString(row.status) ||
    typeof row.data_primeiro_contato !== "string"
  ) {
    return null;
  }

  return {
    id: isNonEmptyString(row.id) ? row.id : createRecordId("leads"),
    nome: row.nome,
    telefone: row.telefone,
    data_entrada: row.data_entrada,
    origem: row.origem,
    campanha: row.campanha,
    responsavel: row.responsavel,
    status: row.status,
    data_primeiro_contato: row.data_primeiro_contato,
  };
}

export function sanitizeVendaRow(value: unknown): VendaRow | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  const row = value as Partial<VendaRow>;

  if (
    !isNonEmptyString(row.lead) ||
    typeof row.virou_proposta !== "boolean" ||
    typeof row.valor_proposta !== "number" ||
    !Number.isFinite(row.valor_proposta) ||
    typeof row.fechou !== "boolean" ||
    typeof row.valor_venda !== "number" ||
    !Number.isFinite(row.valor_venda) ||
    typeof row.data_fechamento !== "string"
  ) {
    return null;
  }

  return {
    id: isNonEmptyString(row.id) ? row.id : createRecordId("vendas"),
    lead: row.lead,
    virou_proposta: row.virou_proposta,
    valor_proposta: row.valor_proposta,
    fechou: row.fechou,
    valor_venda: row.valor_venda,
    data_fechamento: row.data_fechamento,
  };
}

export function sanitizeTrafegoRow(value: unknown): TrafegoRow | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  const row = value as Partial<TrafegoRow>;

  if (
    !isNonEmptyString(row.data) ||
    !isNonEmptyString(row.canal) ||
    typeof row.campanha !== "string" ||
    typeof row.valor_gasto !== "number" ||
    !Number.isFinite(row.valor_gasto) ||
    typeof row.cliques !== "number" ||
    !Number.isFinite(row.cliques) ||
    typeof row.leads_gerados !== "number" ||
    !Number.isFinite(row.leads_gerados)
  ) {
    return null;
  }

  return {
    id: isNonEmptyString(row.id) ? row.id : createRecordId("trafego"),
    data: row.data,
    canal: row.canal,
    campanha: row.campanha,
    valor_gasto: row.valor_gasto,
    cliques: row.cliques,
    leads_gerados: row.leads_gerados,
  };
}

export function attachLeadRowId(row: LeadRowInput): LeadRow {
  return attachRecordId("leads", row);
}

export function attachVendaRowId(row: VendaRowInput): VendaRow {
  return attachRecordId("vendas", row);
}

export function attachTrafegoRowId(row: TrafegoRowInput): TrafegoRow {
  return attachRecordId("trafego", row);
}
