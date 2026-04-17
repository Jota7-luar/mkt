"use client";

import { useRef } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Info,
  LoaderCircle,
  UploadCloud,
} from "lucide-react";

import { ColumnMappingPanel } from "@/components/uploads/column-mapping-panel";
import type {
  SpreadsheetColumnMapping,
  SpreadsheetMappingInspection,
} from "@/lib/spreadsheet-column-mapping";
import { DataPreviewTable } from "@/components/uploads/data-preview-table";
import {
  spreadsheetDefinitions,
  type SpreadsheetKind,
  type UploadState,
} from "@/types/spreadsheet";

const acceptedFileTypes = ".csv,.xlsx,.xls";
const previewLimit = 5;

function summaryLabel(total: number) {
  return total === 1 ? "registro importado" : "registros importados";
}

function UploadCard({
  kind,
  state,
  isPendingMapping,
  onSelectFile,
}: {
  kind: SpreadsheetKind;
  state: UploadState[SpreadsheetKind];
  isPendingMapping: boolean;
  onSelectFile: (kind: SpreadsheetKind, file: File | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const config = spreadsheetDefinitions[kind];

  return (
    <article className="rounded-[28px] border border-[var(--border)] bg-white/75 p-5 shadow-sm backdrop-blur">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-[family-name:var(--font-heading)] text-xl font-semibold text-ink-900">
              Planilha de {config.label}
            </h3>
            <p className="mt-2 max-w-md text-sm leading-6 text-ink-500">{config.helperText}</p>
          </div>
        </div>

        {isPendingMapping ? (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
            Revisar colunas
          </span>
        ) : state.rows.length > 0 ? (
          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            Importado
          </span>
        ) : null}
      </div>

      <div className="mt-5 rounded-[24px] border border-dashed border-brand-300 bg-[linear-gradient(135deg,rgba(242,247,245,0.96),rgba(255,255,255,0.96))] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink-900">CSV ou XLSX</p>
            <p className="mt-2 text-sm leading-6 text-ink-500">
              Clique para selecionar um arquivo com as colunas minimas esperadas da planilha de{" "}
              {config.label.toLowerCase()}.
            </p>
          </div>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-ink-900 px-4 text-sm font-medium text-white transition hover:bg-ink-800"
          >
            {state.isLoading ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <UploadCloud className="h-4 w-4" />
            )}
            {state.isLoading ? "Validando arquivo..." : `Enviar ${config.label}`}
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept={acceptedFileTypes}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            onSelectFile(kind, file);
            event.currentTarget.value = "";
          }}
        />

        <div className="mt-5 flex flex-col gap-3 rounded-[22px] border border-[var(--border)] bg-white/80 px-4 py-4">
          <div className="rounded-[20px] border border-[var(--border)] bg-ink-50/80 px-4 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-500">
              Campos minimos validados
            </p>
            <p className="mt-2 text-sm leading-6 text-ink-700">
              {config.minimumFields.join(", ")}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-400">
                Arquivo atual
              </p>
              <p className="mt-1 text-sm font-medium text-ink-900">
                {state.fileName ?? "Nenhum arquivo enviado ainda"}
              </p>
            </div>
            <div className="rounded-full bg-ink-100 px-3 py-1 text-xs font-semibold text-ink-600">
              {state.rows.length} {summaryLabel(state.rows.length)}
            </div>
          </div>

          {state.error ? (
            <div className="flex items-start gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{state.error}</span>
            </div>
          ) : null}

          {!state.error && state.notice ? (
            <div className="flex items-start gap-2 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{state.notice}</span>
            </div>
          ) : null}

          {!state.error && state.rows.length > 0 ? (
            <div className="flex items-start gap-2 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Upload validado com sucesso. Somente dados consistentes entram no dashboard.</span>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function UploadSection({
  datasets,
  pendingMapping,
  isConfirmingMapping,
  onSelectFile,
  onChangePendingMapping,
  onConfirmPendingMapping,
  onCancelPendingMapping,
}: {
  datasets: UploadState;
  pendingMapping: {
    kind: SpreadsheetKind;
    fileName: string;
    inspection: SpreadsheetMappingInspection<SpreadsheetKind>;
  } | null;
  isConfirmingMapping: boolean;
  onSelectFile: (kind: SpreadsheetKind, file: File | null) => void;
  onChangePendingMapping: (mapping: SpreadsheetColumnMapping<SpreadsheetKind>) => void;
  onConfirmPendingMapping: () => void;
  onCancelPendingMapping: () => void;
}) {
  const totalImportedRows = Object.values(datasets).reduce(
    (total, dataset) => total + dataset.rows.length,
    0,
  );
  const importedFiles = Object.values(datasets).filter((dataset) => dataset.rows.length > 0).length;

  return (
    <section className="rounded-[32px] border border-[var(--border)] bg-[linear-gradient(135deg,rgba(255,255,255,0.96),rgba(241,246,244,0.92))] p-6 shadow-sm">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-700">
            Upload validado
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-heading)] text-3xl font-semibold tracking-tight text-ink-900">
            Importe Leads, Vendas e Trafego sem sair do dashboard
          </h2>
          <p className="mt-3 text-sm leading-7 text-ink-500">
            Os arquivos sao lidos localmente no navegador, ficam salvos no proprio dispositivo e
            passam por validacao e mapeamento inteligente antes de entrar no painel, protegendo os
            indicadores contra dados incompletos, arquivos vazios, formatos incorretos ou nomes de
            coluna diferentes dos esperados.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[24px] border border-[var(--border)] bg-white/80 px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-medium text-ink-500">
              <Database className="h-4 w-4 text-brand-700" />
              Arquivos validados
            </div>
            <p className="mt-3 font-[family-name:var(--font-heading)] text-3xl font-semibold text-ink-900">
              {importedFiles}/3
            </p>
          </div>

          <div className="rounded-[24px] border border-[var(--border)] bg-white/80 px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-medium text-ink-500">
              <CheckCircle2 className="h-4 w-4 text-brand-700" />
              Registros locais
            </div>
            <p className="mt-3 font-[family-name:var(--font-heading)] text-3xl font-semibold text-ink-900">
              {totalImportedRows}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        {(Object.keys(spreadsheetDefinitions) as SpreadsheetKind[]).map((kind) => (
          <UploadCard
            key={kind}
            kind={kind}
            state={datasets[kind]}
            isPendingMapping={pendingMapping?.kind === kind}
            onSelectFile={onSelectFile}
          />
        ))}
      </div>

      {pendingMapping ? (
        <div className="mt-6">
          <ColumnMappingPanel
            kind={pendingMapping.kind}
            fileName={pendingMapping.fileName}
            inspection={pendingMapping.inspection}
            onChangeMapping={onChangePendingMapping}
            onConfirm={onConfirmPendingMapping}
            onCancel={onCancelPendingMapping}
            isSubmitting={isConfirmingMapping}
          />
        </div>
      ) : null}

      <div className="mt-6 space-y-4">
        {(Object.keys(spreadsheetDefinitions) as SpreadsheetKind[])
          .filter((kind) => datasets[kind].rows.length > 0)
          .map((kind) => {
            const config = spreadsheetDefinitions[kind];
            const state = datasets[kind];

            return (
              <DataPreviewTable
                key={kind}
                title={`Previa de ${config.label}`}
                fileName={state.fileName ?? ""}
                rowCount={state.rows.length}
                columns={config.previewColumns}
                rows={state.rows.slice(0, previewLimit) as Record<string, unknown>[]}
              />
            );
          })}

        {totalImportedRows === 0 ? (
          <div className="rounded-[28px] border border-dashed border-[var(--border)] bg-white/55 px-6 py-10 text-center">
            <p className="font-[family-name:var(--font-heading)] text-xl font-semibold text-ink-900">
              Nenhuma planilha validada ainda
            </p>
            <p className="mt-3 text-sm leading-6 text-ink-500">
              Assim que voce enviar uma planilha valida, vamos mostrar aqui as primeiras linhas
              importadas com seguranca para o dashboard.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
