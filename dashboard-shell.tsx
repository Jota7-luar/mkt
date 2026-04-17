"use client";

import {
  Activity,
  Bell,
  Bot,
  Building2,
  FileText,
  LayoutDashboard,
  MessageSquareQuote,
  PieChart,
  UploadCloud,
} from "lucide-react";

const menuItems = [
  { label: "Visao Geral", icon: LayoutDashboard, active: true },
  { label: "Importacao", icon: UploadCloud },
  { label: "Metricas", icon: Activity },
  { label: "Analises", icon: PieChart },
  { label: "Diagnostico IA", icon: Bot },
  { label: "Pergunte ao Painel", icon: MessageSquareQuote },
  { label: "Relatorios", icon: FileText },
];

type DashboardShellProps = {
  children: React.ReactNode;
  companyName: string;
  ownerName: string;
  email: string;
  reportCount: number;
};

export function DashboardShell({
  children,
  companyName,
  ownerName,
  email,
  reportCount,
}: DashboardShellProps) {
  return (
    <div className="min-h-screen px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] w-full max-w-[1600px] overflow-hidden rounded-[32px] border border-white/60 bg-white/50 shadow-soft backdrop-blur-xl">
        <aside className="hidden w-[310px] flex-col justify-between border-r border-[var(--sidebar-border)] bg-[var(--sidebar)] px-6 py-8 text-white lg:flex">
          <div>
            <div className="mb-8">
              <div className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.24em] text-white/70">
                MVP Comercial
              </div>
              <h1 className="mt-4 font-[family-name:var(--font-heading)] text-2xl font-semibold tracking-tight">
                Painel de Diagnostico
              </h1>
              <p className="mt-3 text-sm leading-6 text-white/70">
                Estrutura preparada para operar por empresa, com dados, filtros e relatorios
                separados por conta.
              </p>
            </div>

            <div className="mb-8 rounded-[28px] border border-white/10 bg-white/5 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
                  <Building2 className="h-5 w-5 text-brand-200" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">
                    Empresa logada
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">{companyName}</p>
                  <p className="mt-2 text-sm text-white/75">{ownerName}</p>
                  <p className="mt-1 text-sm text-white/55">{email}</p>
                </div>
              </div>
            </div>

            <nav className="space-y-2">
              {menuItems.map(({ label, icon: Icon, active }) => (
                <button
                  key={label}
                  className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm transition ${
                    active
                      ? "bg-white text-ink-900 shadow-lg"
                      : "text-white/70 hover:bg-white/5 hover:text-white"
                  }`}
                  type="button"
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="space-y-4">
            <div className="rounded-[28px] border border-white/10 bg-white/5 p-5">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Bell className="h-4 w-4 text-brand-200" />
                Sinais rapidos
              </div>
              <div className="mt-4 space-y-3">
                {[
                  "Painel isolado por empresa logada",
                  "Filtros e uploads persistidos por companyId",
                  `${reportCount} relatorios salvos nesta conta`,
                ].map((alert) => (
                  <div
                    key={alert}
                    className="rounded-2xl border border-white/10 bg-black/10 px-4 py-3 text-sm text-white/75"
                  >
                    {alert}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </aside>

        <div className="flex min-h-full flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}
