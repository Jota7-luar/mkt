"use client";

import { useState } from "react";
import { Save, X } from "lucide-react";

import type {
  LeadRow,
  SpreadsheetKind,
  SpreadsheetRowInputMap,
  SpreadsheetRowMap,
  TrafegoRow,
  VendaRow,
} from "@/types/spreadsheet";

type FieldType = "text" | "date" | "number" | "boolean";

type FormFieldDefinition<K extends SpreadsheetKind> = {
  name: keyof SpreadsheetRowInputMap[K] & string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder: string;
  helperText?: string;
};

type RecordFormModalProps<K extends SpreadsheetKind> = {
  kind: K;
  mode: "create" | "edit";
  initialRecord?: SpreadsheetRowMap[K] | null;
  leadOptions?: string[];
  onClose: () => void;
  onSubmit: (value: SpreadsheetRowInputMap[K]) => void;
};

const fieldDefinitions = {
  leads: [
    { name: "nome", label: "Nome", type: "text", required: true, placeholder: "Nome do lead" },
    {
      name: "telefone",
      label: "Telefone",
      type: "text",
      required: true,
      placeholder: "(11) 99999-9999",
    },
    {
      name: "data_entrada",
      label: "Data de entrada",
      type: "date",
      required: true,
      placeholder: "",
    },
    {
      name: "origem",
      label: "Origem",
      type: "text",
      required: true,
      placeholder: "Instagram, Google, Indicacao...",
    },
    {
      name: "campanha",
      label: "Campanha",
      type: "text",
      placeholder: "Nome da campanha",
    },
    {
      name: "responsavel",
      label: "Responsavel",
      type: "text",
      placeholder: "Responsavel comercial",
    },
    {
      name: "status",
      label: "Status",
      type: "text",
      required: true,
      placeholder: "Novo, sem resposta, em atendimento...",
    },
    {
      name: "data_primeiro_contato",
      label: "Data do primeiro contato",
      type: "date",
      placeholder: "",
      helperText: "Opcional para casos em que o contato inicial ainda nao aconteceu.",
    },
  ],
  vendas: [
    {
      name: "lead",
      label: "Lead",
      type: "text",
      required: true,
      placeholder: "Nome do lead associado",
    },
    {
      name: "virou_proposta",
      label: "Virou proposta",
      type: "boolean",
      required: true,
      placeholder: "",
    },
    {
      name: "valor_proposta",
      label: "Valor da proposta",
      type: "number",
      placeholder: "0",
    },
    {
      name: "fechou",
      label: "Fechou",
      type: "boolean",
      required: true,
      placeholder: "",
    },
    {
      name: "valor_venda",
      label: "Valor da venda",
      type: "number",
      placeholder: "0",
    },
    {
      name: "data_fechamento",
      label: "Data de fechamento",
      type: "date",
      placeholder: "",
      helperText: "Preencha quando houver fechamento ou previsao de conclusao.",
    },
  ],
  trafego: [
    {
      name: "data",
      label: "Data",
      type: "date",
      required: true,
      placeholder: "",
    },
    {
      name: "canal",
      label: "Canal",
      type: "text",
      required: true,
      placeholder: "Meta Ads, Google, Organico...",
    },
    {
      name: "campanha",
      label: "Campanha",
      type: "text",
      placeholder: "Campanha ou conjunto",
    },
    {
      name: "valor_gasto",
      label: "Valor gasto",
      type: "number",
      required: true,
      placeholder: "0",
    },
    {
      name: "cliques",
      label: "Cliques",
      type: "number",
      placeholder: "0",
    },
    {
      name: "leads_gerados",
      label: "Leads gerados",
      type: "number",
      required: true,
      placeholder: "0",
    },
  ],
} as const satisfies {
  [K in SpreadsheetKind]: readonly FormFieldDefinition<K>[];
};

const kindTitles: Record<SpreadsheetKind, { singular: string; description: string }> = {
  leads: {
    singular: "lead",
    description: "Use este formulario para manter a base comercial da empresa sempre atualizada.",
  },
  vendas: {
    singular: "venda",
    description: "As alteracoes aqui entram no mesmo fluxo das planilhas e recalculam o painel.",
  },
  trafego: {
    singular: "registro de trafego",
    description: "Adicione ou ajuste investimentos e resultados de campanha sem depender apenas do upload.",
  },
};

function defaultValueForField(type: FieldType) {
  if (type === "boolean") {
    return "false";
  }

  if (type === "number") {
    return "0";
  }

  return "";
}

function formatDateForInput(value: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return "";
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  const brMatch = trimmed.match(/^(\d{2})[\/\-](\d{2})[\/\-](\d{4})$/);

  if (brMatch) {
    const [, day, month, year] = brMatch;
    return `${year}-${month}-${day}`;
  }

  const parsed = new Date(trimmed);

  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatValueForForm(
  kind: SpreadsheetKind,
  fieldName: string,
  record?: LeadRow | VendaRow | TrafegoRow | null,
) {
  if (!record) {
    return defaultValueForField(
      fieldDefinitions[kind].find((field) => field.name === fieldName)?.type ?? "text",
    );
  }

  const value = record[fieldName as keyof typeof record];

  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "0";
  }

  if (typeof value === "string") {
    const fieldType = fieldDefinitions[kind].find((field) => field.name === fieldName)?.type;

    if (fieldType === "date") {
      return formatDateForInput(value);
    }

    return value;
  }

  return "";
}

function parseNumberField(rawValue: string) {
  if (!rawValue.trim()) {
    return 0;
  }

  const parsedValue = Number(rawValue);
  return Number.isFinite(parsedValue) ? parsedValue : Number.NaN;
}

export function RecordFormModal<K extends SpreadsheetKind>({
  kind,
  mode,
  initialRecord,
  leadOptions = [],
  onClose,
  onSubmit,
}: RecordFormModalProps<K>) {
  const fields = fieldDefinitions[kind] as readonly FormFieldDefinition<K>[];
  const [formValues, setFormValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      fields.map((field) => [
        field.name,
        formatValueForForm(
          kind,
          field.name,
          (initialRecord ?? null) as LeadRow | VendaRow | TrafegoRow | null,
        ),
      ]),
    ),
  );
  const [error, setError] = useState<string | null>(null);

  function updateField(fieldName: string, value: string) {
    setFormValues((current) => ({
      ...current,
      [fieldName]: value,
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextValue = {} as SpreadsheetRowInputMap[K];

    for (const field of fields) {
      const rawValue = formValues[field.name] ?? "";

      if (field.required && rawValue.trim() === "" && field.type !== "boolean") {
        setError(`Preencha o campo ${field.label.toLowerCase()} para continuar.`);
        return;
      }

      if (field.type === "number") {
        const parsedValue = parseNumberField(rawValue);

        if (Number.isNaN(parsedValue)) {
          setError(`O campo ${field.label.toLowerCase()} precisa receber um numero valido.`);
          return;
        }

        (nextValue as Record<string, unknown>)[field.name] = parsedValue;
        continue;
      }

      if (field.type === "boolean") {
        (nextValue as Record<string, unknown>)[field.name] = rawValue === "true";
        continue;
      }

      (nextValue as Record<string, unknown>)[field.name] = rawValue.trim();
    }

    setError(null);
    onSubmit(nextValue);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/55 px-4 py-8 backdrop-blur-sm">
      <div className="w-full max-w-3xl overflow-hidden rounded-[32px] border border-white/60 bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(244,247,245,0.96))] shadow-[0_40px_120px_rgba(15,23,42,0.28)]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
              {mode === "create" ? "Novo cadastro" : "Editar registro"}
            </p>
            <h3 className="mt-2 font-[family-name:var(--font-heading)] text-2xl font-semibold text-ink-900">
              {mode === "create" ? "Adicionar" : "Editar"} {kindTitles[kind].singular}
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-500">
              {kindTitles[kind].description}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border)] bg-white text-ink-600 transition hover:bg-ink-50"
            aria-label="Fechar formulario"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-6">
          <div className="grid gap-4 md:grid-cols-2">
            {fields.map((field) => (
              <label key={field.name} className="flex flex-col gap-2">
                <span className="text-sm font-medium text-ink-800">
                  {field.label}
                  {field.required ? <span className="ml-1 text-brand-700">*</span> : null}
                </span>

                {field.type === "boolean" ? (
                  <select
                    value={formValues[field.name] ?? "false"}
                    onChange={(event) => updateField(field.name, event.target.value)}
                    className="h-12 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm text-ink-800 outline-none transition focus:border-brand-300 focus:ring-2 focus:ring-brand-100"
                  >
                    <option value="false">Nao</option>
                    <option value="true">Sim</option>
                  </select>
                ) : (
                  <>
                    <input
                      type={field.type}
                      value={formValues[field.name] ?? ""}
                      onChange={(event) => updateField(field.name, event.target.value)}
                      placeholder={field.placeholder}
                      list={kind === "vendas" && field.name === "lead" ? "lead-options" : undefined}
                      className="h-12 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm text-ink-800 outline-none transition focus:border-brand-300 focus:ring-2 focus:ring-brand-100"
                    />
                    {kind === "vendas" && field.name === "lead" ? (
                      <datalist id="lead-options">
                        {leadOptions.map((leadName) => (
                          <option key={leadName} value={leadName} />
                        ))}
                      </datalist>
                    ) : null}
                  </>
                )}

                {field.helperText ? (
                  <span className="text-xs leading-5 text-ink-500">{field.helperText}</span>
                ) : null}
              </label>
            ))}
          </div>

          {error ? (
            <div className="mt-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[var(--border)] pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="h-12 rounded-2xl border border-[var(--border)] bg-white px-5 text-sm font-medium text-ink-700 transition hover:bg-ink-50"
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-ink-900 px-5 text-sm font-medium text-white transition hover:bg-ink-800"
            >
              <Save className="h-4 w-4" />
              {mode === "create" ? "Salvar registro" : "Salvar alteracoes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
