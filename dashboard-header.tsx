"use client";

import { Download, LoaderCircle, LogOut, Search } from "lucide-react";

export function DashboardHeader({
  companyName,
  ownerName,
  onExportReport,
  isExporting,
  onLogout,
}: {
  companyName: string;
  ownerName: string;
  onExportReport: () => void;
  isExporting: boolean;
  onLogout: () => void;
}) {
  return (
    <header className="border-b border-[var(--border)] px-5 py-4 sm:px-8 lg:px-10">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-medium text-brand-700">{companyName}</p>
          <h2 className="mt-1 font-[family-name:var(--font-heading)] text-3xl font-semibold tracking-tight text-ink-900">
            Visao geral do funil
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-500">
            Painel da empresa gerenciado por {ownerName}, com leads, vendas, canais, diagnosticos e
            relatorios organizados em um unico lugar.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="flex h-12 min-w-[260px] items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 text-sm text-ink-500 shadow-sm">
            <Search className="h-4 w-4" />
            <span>{companyName}</span>
          </label>

          <button
            type="button"
            onClick={onExportReport}
            disabled={isExporting}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-ink-900 px-5 text-sm font-medium text-white transition hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExporting ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isExporting ? "Gerando PDF..." : "Exportar relatorio"}
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm font-medium text-ink-700 transition hover:bg-ink-50"
          >
            <LogOut className="h-4 w-4" />
            Sair
          </button>
        </div>
      </div>
    </header>
  );
}
