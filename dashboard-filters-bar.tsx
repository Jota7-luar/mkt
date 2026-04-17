"use client";

import { CalendarRange, DatabaseZap, Filter, RotateCcw, SlidersHorizontal } from "lucide-react";

import type { DashboardFilterOptions, DashboardFilters, PeriodPreset } from "@/lib/dashboard-filters";

const periodOptions: Array<{ value: PeriodPreset; label: string }> = [
  { value: "all", label: "Todo periodo" },
  { value: "last_7_days", label: "Ultimos 7 dias" },
  { value: "last_30_days", label: "Ultimos 30 dias" },
  { value: "this_month", label: "Este mes" },
  { value: "custom", label: "Personalizado" },
];

type DashboardFiltersBarProps = {
  filters: DashboardFilters;
  options: DashboardFilterOptions;
  hasSourceData: boolean;
  hasActiveFilters: boolean;
  canClearAll: boolean;
  summary: {
    leads: number;
    vendas: number;
    trafego: number;
  };
  onChange: (filters: DashboardFilters) => void;
  onReset: () => void;
  onClearAll: () => void;
};

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-500">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-12 w-full rounded-2xl border border-[var(--border)] bg-white px-4 text-sm text-ink-900 outline-none transition focus:border-brand-400"
      >
        <option value="all">Todos</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

export function DashboardFiltersBar({
  filters,
  options,
  hasSourceData,
  hasActiveFilters,
  canClearAll,
  summary,
  onChange,
  onReset,
  onClearAll,
}: DashboardFiltersBarProps) {
  const isCustomPeriod = filters.periodPreset === "custom";

  return (
    <section className="mt-6 rounded-[32px] border border-[var(--border)] bg-[linear-gradient(135deg,rgba(255,255,255,0.96),rgba(243,247,245,0.92))] p-6 shadow-sm">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filtros globais
          </div>
          <h2 className="mt-4 font-[family-name:var(--font-heading)] text-3xl font-semibold tracking-tight text-ink-900">
            Analise o painel por recortes especificos
          </h2>
          <p className="mt-3 text-sm leading-7 text-ink-500">
            Escolha periodo, canal, campanha e responsavel para atualizar metricas, graficos,
            alertas e diagnostico em tempo real.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-[24px] border border-[var(--border)] bg-white/80 px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-medium text-ink-500">
              <Filter className="h-4 w-4 text-brand-700" />
              Leads no recorte
            </div>
            <p className="mt-3 font-[family-name:var(--font-heading)] text-3xl font-semibold text-ink-900">
              {summary.leads}
            </p>
          </div>

          <div className="rounded-[24px] border border-[var(--border)] bg-white/80 px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-medium text-ink-500">
              <CalendarRange className="h-4 w-4 text-brand-700" />
              Vendas no recorte
            </div>
            <p className="mt-3 font-[family-name:var(--font-heading)] text-3xl font-semibold text-ink-900">
              {summary.vendas}
            </p>
          </div>

          <div className="rounded-[24px] border border-[var(--border)] bg-white/80 px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-medium text-ink-500">
              <Filter className="h-4 w-4 text-brand-700" />
              Linhas de trafego
            </div>
            <p className="mt-3 font-[family-name:var(--font-heading)] text-3xl font-semibold text-ink-900">
              {summary.trafego}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[28px] border border-[var(--border)] bg-white/80 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-500">
            Periodo
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {periodOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onChange({ ...filters, periodPreset: option.value })}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  filters.periodPreset === option.value
                    ? "bg-ink-900 text-white"
                    : "bg-ink-100 text-ink-600 hover:bg-ink-200"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {isCustomPeriod ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-500">
                  Data inicial
                </span>
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(event) => onChange({ ...filters, startDate: event.target.value })}
                  className="mt-2 h-12 w-full rounded-2xl border border-[var(--border)] bg-white px-4 text-sm text-ink-900 outline-none transition focus:border-brand-400"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-500">
                  Data final
                </span>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(event) => onChange({ ...filters, endDate: event.target.value })}
                  className="mt-2 h-12 w-full rounded-2xl border border-[var(--border)] bg-white px-4 text-sm text-ink-900 outline-none transition focus:border-brand-400"
                />
              </label>
            </div>
          ) : null}
        </div>

        <div className="rounded-[28px] border border-[var(--border)] bg-white/80 p-5">
          <div className="grid gap-4">
            <FilterSelect
              label="Canal / Origem"
              value={filters.origin}
              options={options.origins}
              onChange={(value) => onChange({ ...filters, origin: value })}
            />

            <FilterSelect
              label="Campanha"
              value={filters.campaign}
              options={options.campaigns}
              onChange={(value) => onChange({ ...filters, campaign: value })}
            />

            <FilterSelect
              label="Responsavel"
              value={filters.responsavel}
              options={options.responsaveis}
              onChange={(value) => onChange({ ...filters, responsavel: value })}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 rounded-[24px] border border-[var(--border)] bg-white/70 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="text-sm leading-6 text-ink-600">
          {hasSourceData ? (
            <>
              Os filtros afetam metricas, graficos, alertas e diagnostico e ficam salvos
              localmente no navegador.
              {filters.responsavel !== "all"
                ? " Ao filtrar por responsavel, a analise de trafego fica oculta quando nao ha atribuicao direta."
                : ""}
            </>
          ) : (
            "Importe planilhas validadas para liberar os filtros globais do painel."
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onReset}
            disabled={!hasActiveFilters}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-white px-4 text-sm font-medium text-ink-700 transition hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            Limpar filtros
          </button>

          <button
            type="button"
            onClick={onClearAll}
            disabled={!canClearAll}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 text-sm font-medium text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <DatabaseZap className="h-4 w-4" />
            Limpar dados salvos
          </button>
        </div>
      </div>
    </section>
  );
}
