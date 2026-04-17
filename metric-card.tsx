"use client";

import type { LucideIcon } from "lucide-react";

type MetricCardProps = {
  label: string;
  value: string;
  description: string;
  icon: LucideIcon;
  tone?: "brand" | "ink" | "amber";
  emptyState?: boolean;
};

const toneStyles = {
  brand: "bg-brand-50 text-brand-700",
  ink: "bg-ink-100 text-ink-700",
  amber: "bg-amber-50 text-amber-700",
};

export function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  tone = "brand",
  emptyState = false,
}: MetricCardProps) {
  return (
    <article className="rounded-[28px] border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm backdrop-blur">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-ink-500">{label}</p>
          <strong className="mt-4 block font-[family-name:var(--font-heading)] text-3xl font-semibold text-ink-900">
            {value}
          </strong>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${toneStyles[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-4 text-sm leading-6 text-ink-500">{description}</p>
      {emptyState ? (
        <div className="mt-4 rounded-full bg-ink-100 px-3 py-2 text-xs font-semibold text-ink-500">
          Aguardando dados validados
        </div>
      ) : null}
    </article>
  );
}
