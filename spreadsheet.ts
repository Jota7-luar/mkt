export type SpreadsheetKind = "leads" | "vendas" | "trafego";

export interface LeadRowInput {
  nome: string;
  telefone: string;
  data_entrada: string;
  origem: string;
  campanha: string;
  responsavel: string;
  status: string;
  data_primeiro_contato: string;
}

export interface VendaRowInput {
  lead: string;
  virou_proposta: boolean;
  valor_proposta: number;
  fechou: boolean;
  valor_venda: number;
  data_fechamento: string;
}

export interface TrafegoRowInput {
  data: string;
  canal: string;
  campanha: string;
  valor_gasto: number;
  cliques: number;
  leads_gerados: number;
}

export interface LeadRow extends LeadRowInput {
  id: string;
}

export interface VendaRow extends VendaRowInput {
  id: string;
}

export interface TrafegoRow extends TrafegoRowInput {
  id: string;
}

export type SpreadsheetRowMap = {
  leads: LeadRow;
  vendas: VendaRow;
  trafego: TrafegoRow;
};

export type SpreadsheetRowInputMap = {
  leads: LeadRowInput;
  vendas: VendaRowInput;
  trafego: TrafegoRowInput;
};

export type SpreadsheetFieldMap = {
  [K in SpreadsheetKind]: keyof SpreadsheetRowInputMap[K];
};

export type PreviewColumn<Key extends string> = {
  key: Key;
  label: string;
};

export type SpreadsheetDefinition<K extends SpreadsheetKind> = {
  key: K;
  label: string;
  helperText: string;
  requiredFields: readonly SpreadsheetFieldMap[K][];
  minimumFields: readonly SpreadsheetFieldMap[K][];
  previewColumns: readonly PreviewColumn<Extract<SpreadsheetFieldMap[K], string>>[];
};

export type SpreadsheetDefinitions = {
  [K in SpreadsheetKind]: SpreadsheetDefinition<K>;
};

export const spreadsheetDefinitions: SpreadsheetDefinitions = {
  leads: {
    key: "leads",
    label: "Leads",
    helperText: "Importe a base comercial com origem, campanha, responsavel e status do contato.",
    requiredFields: [
      "nome",
      "telefone",
      "data_entrada",
      "origem",
      "campanha",
      "responsavel",
      "status",
      "data_primeiro_contato",
    ],
    minimumFields: ["nome", "telefone", "data_entrada", "origem", "status"],
    previewColumns: [
      { key: "nome", label: "Nome" },
      { key: "origem", label: "Origem" },
      { key: "campanha", label: "Campanha" },
      { key: "status", label: "Status" },
      { key: "responsavel", label: "Responsavel" },
    ],
  },
  vendas: {
    key: "vendas",
    label: "Vendas",
    helperText: "Importe propostas e fechamentos para medir conversao e receita por lead.",
    requiredFields: [
      "lead",
      "virou_proposta",
      "valor_proposta",
      "fechou",
      "valor_venda",
      "data_fechamento",
    ],
    minimumFields: ["lead", "virou_proposta", "fechou"],
    previewColumns: [
      { key: "lead", label: "Lead" },
      { key: "virou_proposta", label: "Virou proposta" },
      { key: "valor_proposta", label: "Valor proposta" },
      { key: "fechou", label: "Fechou" },
      { key: "valor_venda", label: "Valor venda" },
    ],
  },
  trafego: {
    key: "trafego",
    label: "Trafego",
    helperText: "Importe investimento, cliques e leads gerados por canal e campanha.",
    requiredFields: ["data", "canal", "campanha", "valor_gasto", "cliques", "leads_gerados"],
    minimumFields: ["data", "canal", "valor_gasto", "leads_gerados"],
    previewColumns: [
      { key: "data", label: "Data" },
      { key: "canal", label: "Canal" },
      { key: "campanha", label: "Campanha" },
      { key: "valor_gasto", label: "Valor gasto" },
      { key: "leads_gerados", label: "Leads gerados" },
    ],
  },
};

export type ImportedDataset<K extends SpreadsheetKind> = {
  fileName: string | null;
  rows: SpreadsheetRowMap[K][];
  isLoading: boolean;
  error: string | null;
  notice: string | null;
};

export type UploadState = {
  [K in SpreadsheetKind]: ImportedDataset<K>;
};

export function createEmptyUploadState(): UploadState {
  return {
    leads: {
      fileName: null,
      rows: [],
      isLoading: false,
      error: null,
      notice: null,
    },
    vendas: {
      fileName: null,
      rows: [],
      isLoading: false,
      error: null,
      notice: null,
    },
    trafego: {
      fileName: null,
      rows: [],
      isLoading: false,
      error: null,
      notice: null,
    },
  };
}
