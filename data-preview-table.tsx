"use client";

import { FileText } from "lucide-react";

type PreviewColumn = {
  key: string;
  label: string;
};

type DataPreviewTableProps = {
  title: string;
  fileName: string;
  rowCount: number;
  columns: readonly PreviewColumn[];
  rows: Record<string, unknown>[];
};

function formatValue(columnKey: string, value: unknown) {
  if (typeof value === "boolean") {
    return value ? "Sim" : "Não";
  }

  if (typeof value === "number") {
    if (columnKey.includes("valor")) {
      return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
      }).format(value);
    }

    return new Intl.NumberFormat("pt-BR").format(value);
  }

  return String(value ?? "—") || "—";
}

export function DataPreviewTable({
  title,
  fileName,
  rowCount,
  columns,
  rows,
}: DataPreviewTableProps) {
  return (
    <section className="overflow-hidden rounded-[30px] border border-[var(--border)] bg-[var(--card)] shadow-sm backdrop-blur">
      <div className="flex flex-col gap-4 border-b border-[var(--border)] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-700">
            Prévia importada
          </p>
          <h3 className="mt-2 font-[family-name:var(--font-heading)] text-xl font-semibold text-ink-900">
            {title}
          </h3>
          <p className="mt-2 text-sm leading-6 text-ink-500">
            Mostrando as primeiras linhas lidas do arquivo para validar a estrutura.
          </p>
        </div>

        <div className="rounded-[24px] border border-[var(--border)] bg-white/80 px-4 py-3 text-sm text-ink-600">
          <div className="flex items-center gap-2 font-medium text-ink-800">
            <FileText className="h-4 w-4 text-brand-700" />
            {fileName}
          </div>
          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-ink-400">
            {rowCount} registros importados
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--border)]">
          <thead className="bg-white/60">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-ink-500"
                  scope="col"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] bg-white/20">
            {rows.map((row, index) => (
              <tr key={`${title}-${index}`} className="hover:bg-white/60">
                {columns.map((column) => (
                  <td key={column.key} className="px-6 py-4 text-sm text-ink-700">
                    {formatValue(column.key, row[column.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
