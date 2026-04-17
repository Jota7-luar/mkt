"use client";

import { AlertTriangle, CheckCircle2, Link2, Sparkles } from "lucide-react";

import type {
  SpreadsheetColumnOption,
  SpreadsheetColumnMapping,
  SpreadsheetMappingInspection,
} from "@/lib/spreadsheet-column-mapping";
import { spreadsheetDefinitions, type SpreadsheetFieldMap, type SpreadsheetKind } from "@/types/spreadsheet";

function statusStyles(origin: string) {
  if (origin === "saved" || origin === "exact" || origin === "alias") {
    return {
      chip: "bg-emerald-50 text-emerald-700 border-emerald-100",
      label: "Auto",
    };
  }

  if (origin === "manual") {
    return {
      chip: "bg-sky-50 text-sky-700 border-sky-100",
      label: "Manual",
    };
  }

  if (origin === "ambiguous") {
    return {
      chip: "bg-amber-50 text-amber-700 border-amber-100",
      label: "Revisar",
    };
  }

  return {
    chip: "bg-red-50 text-red-700 border-red-100",
    label: "Pendente",
  };
}

function summaryLabel(total: number, singular: string, plural: string) {
  return total === 1 ? singular : plural;
}

function ColumnSelect<K extends SpreadsheetKind>({
  kind,
  field,
  label,
  isMinimum,
  columns,
  value,
  onChange,
}: {
  kind: K;
  field: SpreadsheetFieldMap[K];
  label: string;
  isMinimum: boolean;
  columns: SpreadsheetColumnOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-ink-900">{label}</span>
        {isMinimum ? (
          <span className="rounded-full bg-ink-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-600">
            Minimo
          </span>
        ) : null}
      </div>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-12 w-full rounded-2xl border border-[var(--border)] bg-white px-4 text-sm text-ink-900 outline-none transition focus:border-brand-400"
      >
        <option value="">Nao mapear agora</option>
        {columns.map((column) => (
          <option key={`${kind}-${field}-${column.normalized}`} value={column.normalized}>
            {column.original}
            {column.sample ? ` - ex.: ${column.sample}` : ""}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ColumnMappingPanel<K extends SpreadsheetKind>({
  kind,
  fileName,
  inspection,
  onChangeMapping,
  onConfirm,
  onCancel,
  isSubmitting,
}: {
  kind: K;
  fileName: string;
  inspection: SpreadsheetMappingInspection<K>;
  onChangeMapping: (mapping: SpreadsheetColumnMapping<K>) => void;
  onConfirm: () => void;
  onCancel: () => void;
  isSubmitting: boolean;
}) {
  const config = spreadsheetDefinitions[kind];
  const autoRecognizedCount = inspection.fieldStatuses.filter(
    (field) => field.origin === "saved" || field.origin === "exact" || field.origin === "alias",
  ).length;
  const needsReviewCount = inspection.fieldStatuses.filter(
    (field) => field.origin === "ambiguous" || !field.mappedColumn,
  ).length;

  return (
    <section className="rounded-[32px] border border-[var(--border)] bg-[linear-gradient(135deg,rgba(255,255,255,0.98),rgba(241,246,244,0.94))] p-6 shadow-sm">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-brand-700">
            <Link2 className="h-3.5 w-3.5" />
            Mapeamento inteligente
          </div>
          <h2 className="mt-4 font-[family-name:var(--font-heading)] text-3xl font-semibold tracking-tight text-ink-900">
            Revise as colunas antes de importar a planilha de {config.label}
          </h2>
          <p className="mt-3 text-sm leading-7 text-ink-500">
            O sistema tentou reconhecer os campos automaticamente com base em sinonimos e nomes
            equivalentes. Quando houver duvida, voce pode ajustar o mapeamento manualmente.
          </p>
        </div>

        <div className="rounded-[24px] border border-[var(--border)] bg-white/85 p-5 lg:max-w-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
            Arquivo em revisao
          </p>
          <p className="mt-2 text-base font-semibold text-ink-900">{fileName}</p>
          <p className="mt-2 text-sm leading-6 text-ink-500">
            Campos minimos para continuar: {config.minimumFields.join(", ")}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-[24px] border border-[var(--border)] bg-white/85 px-5 py-4">
              <div className="flex items-center gap-2 text-sm font-medium text-ink-500">
                <CheckCircle2 className="h-4 w-4 text-brand-700" />
                Reconhecidas automaticamente
              </div>
              <p className="mt-3 font-[family-name:var(--font-heading)] text-3xl font-semibold text-ink-900">
                {autoRecognizedCount}
              </p>
            </div>

            <div className="rounded-[24px] border border-[var(--border)] bg-white/85 px-5 py-4">
              <div className="flex items-center gap-2 text-sm font-medium text-ink-500">
                <AlertTriangle className="h-4 w-4 text-brand-700" />
                Campos para revisar
              </div>
              <p className="mt-3 font-[family-name:var(--font-heading)] text-3xl font-semibold text-ink-900">
                {needsReviewCount}
              </p>
            </div>
          </div>

          <div className="rounded-[28px] border border-[var(--border)] bg-white/82 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink-900">
              <Sparkles className="h-4 w-4 text-brand-700" />
              Status da deteccao
            </div>

            <div className="mt-4 space-y-3">
              {inspection.fieldStatuses.map((field) => {
                const styles = statusStyles(field.origin);

                return (
                  <article
                    key={String(field.field)}
                    className="rounded-[22px] border border-[var(--border)] bg-white/80 px-4 py-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-semibold text-ink-900">{field.fieldLabel}</h4>
                          {field.isMinimum ? (
                            <span className="rounded-full bg-ink-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-600">
                              Minimo
                            </span>
                          ) : null}
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${styles.chip}`}
                          >
                            {styles.label}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-ink-600">
                          {field.mappedColumnLabel
                            ? `Coluna identificada: ${field.mappedColumnLabel}`
                            : "Nenhuma coluna confiavel foi associada automaticamente a este campo."}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>

        <div className="rounded-[28px] border border-[var(--border)] bg-white/82 p-5">
          <p className="text-sm font-semibold text-ink-900">Ajuste manual do mapeamento</p>
          <p className="mt-2 text-sm leading-6 text-ink-500">
            Escolha a coluna correspondente para cada campo esperado. Os campos minimos precisam
            estar mapeados para concluir a importacao.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {inspection.fieldStatuses.map((field) => (
              <ColumnSelect
                key={String(field.field)}
                kind={kind}
                field={field.field}
                label={field.fieldLabel}
                isMinimum={field.isMinimum}
                columns={inspection.columns}
                value={inspection.mapping[field.field] ?? ""}
                onChange={(value) =>
                  onChangeMapping({
                    ...inspection.mapping,
                    [field.field]: value || undefined,
                  })
                }
              />
            ))}
          </div>

          <div className="mt-5 rounded-[22px] border border-[var(--border)] bg-brand-50/55 px-4 py-4 text-sm leading-6 text-brand-900/80">
            {inspection.canImport
              ? `Tudo certo para importar. ${inspection.unresolvedFields.length} ${summaryLabel(
                  inspection.unresolvedFields.length,
                  "campo opcional ainda sem mapeamento",
                  "campos opcionais ainda sem mapeamento",
                )}.`
              : `Ainda faltam ${inspection.unresolvedMinimumFields.length} ${summaryLabel(
                  inspection.unresolvedMinimumFields.length,
                  "campo minimo",
                  "campos minimos",
                )} para concluir a importacao.`}
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex h-11 items-center justify-center rounded-2xl border border-[var(--border)] bg-white px-4 text-sm font-medium text-ink-700 transition hover:bg-ink-50"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={!inspection.canImport || isSubmitting}
              className="inline-flex h-11 items-center justify-center rounded-2xl bg-ink-900 px-5 text-sm font-medium text-white transition hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Importando..." : "Confirmar e importar"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
