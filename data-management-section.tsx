"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  FilePenLine,
  type LucideIcon,
  Megaphone,
  Plus,
  ReceiptText,
  Trash2,
  Users,
  X,
} from "lucide-react";

import { PanelCard } from "@/components/panel-card";
import { RecordFormModal } from "@/components/crud/record-form-modal";
import type {
  LeadRow,
  LeadRowInput,
  SpreadsheetKind,
  TrafegoRow,
  TrafegoRowInput,
  UploadState,
  VendaRow,
  VendaRowInput,
} from "@/types/spreadsheet";

type DataManagementSectionProps = {
  datasets: UploadState;
  hasActiveFilters: boolean;
  onCreateLead: (value: LeadRowInput) => void;
  onUpdateLead: (id: string, value: LeadRowInput) => void;
  onDeleteLead: (id: string) => void;
  onCreateVenda: (value: VendaRowInput) => void;
  onUpdateVenda: (id: string, value: VendaRowInput) => void;
  onDeleteVenda: (id: string) => void;
  onCreateTrafego: (value: TrafegoRowInput) => void;
  onUpdateTrafego: (id: string, value: TrafegoRowInput) => void;
  onDeleteTrafego: (id: string) => void;
};

type ModalState =
  | { kind: "leads"; mode: "create" | "edit"; record: LeadRow | null }
  | { kind: "vendas"; mode: "create" | "edit"; record: VendaRow | null }
  | { kind: "trafego"; mode: "create" | "edit"; record: TrafegoRow | null }
  | null;

type DeleteTarget =
  | { kind: "leads"; id: string; label: string }
  | { kind: "vendas"; id: string; label: string }
  | { kind: "trafego"; id: string; label: string }
  | null;

type TabDefinition = {
  kind: SpreadsheetKind;
  label: string;
  description: string;
  icon: LucideIcon;
};

const PAGE_SIZE = 8;

const tabs: TabDefinition[] = [
  {
    kind: "leads",
    label: "Leads",
    description: "Cadastre e ajuste a base comercial da empresa.",
    icon: Users,
  },
  {
    kind: "vendas",
    label: "Vendas",
    description: "Mantenha propostas e fechamentos atualizados.",
    icon: ReceiptText,
  },
  {
    kind: "trafego",
    label: "Trafego",
    description: "Gerencie investimento, cliques e leads dos canais.",
    icon: Megaphone,
  },
];

const tableHeaders: Record<SpreadsheetKind, string[]> = {
  leads: ["Nome", "Origem", "Campanha", "Responsavel", "Status", "Entrada"],
  vendas: ["Lead", "Proposta", "Fechou", "Valor venda", "Fechamento", "Valor proposta"],
  trafego: ["Data", "Canal", "Campanha", "Valor gasto", "Cliques", "Leads gerados"],
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return "-";
  }

  const parsed = new Date(trimmed);

  if (Number.isNaN(parsed.getTime())) {
    return trimmed;
  }

  return new Intl.DateTimeFormat("pt-BR").format(parsed);
}

function formatBoolean(value: boolean) {
  return value ? "Sim" : "Nao";
}

function leadLabel(row: LeadRow) {
  return row.nome || "Lead sem nome";
}

function vendaLabel(row: VendaRow) {
  return row.lead || "Venda sem lead";
}

function trafegoLabel(row: TrafegoRow) {
  return `${row.canal || "Canal"}${row.campanha ? ` - ${row.campanha}` : ""}`;
}

function renderLeadCells(row: LeadRow) {
  return [row.nome, row.origem || "-", row.campanha || "-", row.responsavel || "-", row.status, formatDate(row.data_entrada)];
}

function renderVendaCells(row: VendaRow) {
  return [
    row.lead,
    formatBoolean(row.virou_proposta),
    formatBoolean(row.fechou),
    formatCurrency(row.valor_venda),
    formatDate(row.data_fechamento),
    formatCurrency(row.valor_proposta),
  ];
}

function renderTrafegoCells(row: TrafegoRow) {
  return [
    formatDate(row.data),
    row.canal,
    row.campanha || "-",
    formatCurrency(row.valor_gasto),
    new Intl.NumberFormat("pt-BR").format(row.cliques),
    new Intl.NumberFormat("pt-BR").format(row.leads_gerados),
  ];
}

function buildDeleteCopy(target: DeleteTarget) {
  if (!target) {
    return {
      title: "",
      description: "",
    };
  }

  if (target.kind === "leads") {
    return {
      title: "Excluir lead",
      description: `O registro "${target.label}" sera removido da empresa e deixara de alimentar as analises do painel.`,
    };
  }

  if (target.kind === "vendas") {
    return {
      title: "Excluir venda",
      description: `A venda associada a "${target.label}" sera removida e os indicadores serao recalculados em seguida.`,
    };
  }

  return {
    title: "Excluir registro de trafego",
    description: `O registro "${target.label}" sera removido da base e nao participara mais dos graficos e alertas.`,
  };
}

function singularActionLabel(kind: SpreadsheetKind) {
  if (kind === "leads") {
    return "lead";
  }

  if (kind === "vendas") {
    return "venda";
  }

  return "registro";
}

export function DataManagementSection({
  datasets,
  hasActiveFilters,
  onCreateLead,
  onUpdateLead,
  onDeleteLead,
  onCreateVenda,
  onUpdateVenda,
  onDeleteVenda,
  onCreateTrafego,
  onUpdateTrafego,
  onDeleteTrafego,
}: DataManagementSectionProps) {
  const [activeTab, setActiveTab] = useState<SpreadsheetKind>("leads");
  const [pageByTab, setPageByTab] = useState<Record<SpreadsheetKind, number>>({
    leads: 1,
    vendas: 1,
    trafego: 1,
  });
  const [modalState, setModalState] = useState<ModalState>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);

  const currentRows = datasets[activeTab].rows;
  const totalPages = Math.max(1, Math.ceil(currentRows.length / PAGE_SIZE));
  const currentPage = Math.min(pageByTab[activeTab], totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const visibleRows = currentRows.slice(pageStart, pageStart + PAGE_SIZE);

  const leadOptions = useMemo(
    () =>
      Array.from(new Set(datasets.leads.rows.map((lead) => lead.nome.trim()).filter(Boolean))).sort(
        (first, second) => first.localeCompare(second, "pt-BR"),
      ),
    [datasets.leads.rows],
  );

  const currentTabDefinition = tabs.find((tab) => tab.kind === activeTab) ?? tabs[0];
  const CurrentIcon = currentTabDefinition.icon;
  const deleteCopy = buildDeleteCopy(deleteTarget);

  function changePage(nextPage: number) {
    setPageByTab((current) => ({
      ...current,
      [activeTab]: nextPage,
    }));
  }

  function openCreateModal() {
    if (activeTab === "leads") {
      setModalState({ kind: "leads", mode: "create", record: null });
      return;
    }

    if (activeTab === "vendas") {
      setModalState({ kind: "vendas", mode: "create", record: null });
      return;
    }

    setModalState({ kind: "trafego", mode: "create", record: null });
  }

  function confirmDelete() {
    if (!deleteTarget) {
      return;
    }

    if (deleteTarget.kind === "leads") {
      onDeleteLead(deleteTarget.id);
    } else if (deleteTarget.kind === "vendas") {
      onDeleteVenda(deleteTarget.id);
    } else {
      onDeleteTrafego(deleteTarget.id);
    }

    setDeleteTarget(null);
  }

  return (
    <>
      <section className="mt-6">
        <PanelCard
          eyebrow="Gestao manual"
          title="Leads, vendas e trafego tambem podem ser mantidos direto no painel"
          description="Os registros adicionados ou editados nesta area entram no mesmo fluxo dos dados importados e atualizam os indicadores automaticamente."
        >
          <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
            <div className="space-y-3">
              {tabs.map(({ kind, label, description, icon: Icon }) => {
                const isActive = activeTab === kind;

                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setActiveTab(kind)}
                    className={`w-full rounded-[24px] border px-4 py-4 text-left transition ${
                      isActive
                        ? "border-brand-200 bg-brand-50/80 shadow-sm"
                        : "border-[var(--border)] bg-white/75 hover:bg-ink-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                            isActive ? "bg-white text-brand-700" : "bg-ink-50 text-ink-600"
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-ink-900">{label}</p>
                          <p className="text-xs leading-5 text-ink-500">{description}</p>
                        </div>
                      </div>

                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink-700">
                        {datasets[kind].rows.length}
                      </span>
                    </div>
                  </button>
                );
              })}

              <div className="rounded-[24px] border border-dashed border-[var(--border)] bg-white/70 px-4 py-4 text-sm leading-6 text-ink-500">
                {hasActiveFilters
                  ? "Os filtros globais continuam valendo para metricas e diagnosticos. Nesta area, voce gerencia a base completa da empresa."
                  : "Use esta area para complementar ou corrigir a base local sem precisar reenviar planilhas a cada ajuste."}
              </div>
            </div>

            <div className="rounded-[28px] border border-[var(--border)] bg-white/80 p-5 shadow-sm">
              <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                    <CurrentIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-[family-name:var(--font-heading)] text-2xl font-semibold text-ink-900">
                      Base de {currentTabDefinition.label}
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-ink-500">
                      {currentRows.length > 0
                        ? `${currentRows.length} registros disponiveis nesta empresa.`
                        : "Nenhum registro cadastrado ainda nesta base."}
                    </p>
                    <p className="mt-1 text-xs uppercase tracking-[0.18em] text-ink-400">
                      Origem: {datasets[activeTab].fileName ?? "cadastro manual local"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openCreateModal}
                  className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-ink-900 px-5 text-sm font-medium text-white transition hover:bg-ink-800"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar {singularActionLabel(activeTab)}
                </button>
              </div>

              {currentRows.length === 0 ? (
                <div className="mt-5 rounded-[24px] border border-dashed border-[var(--border)] bg-[linear-gradient(135deg,rgba(255,255,255,0.9),rgba(239,244,242,0.9))] px-5 py-8 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                    <BarChart3 className="h-6 w-6" />
                  </div>
                  <h4 className="mt-4 text-lg font-semibold text-ink-900">
                    Nenhum dado em {currentTabDefinition.label.toLowerCase()}
                  </h4>
                  <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-ink-500">
                    Importe uma planilha ou cadastre os primeiros registros manualmente. Assim que a
                    base for preenchida, o painel inteiro sera recalculado automaticamente.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mt-5 overflow-x-auto">
                    <table className="min-w-full border-separate border-spacing-y-3">
                      <thead>
                        <tr>
                          {tableHeaders[activeTab].map((header) => (
                            <th
                              key={header}
                              className="px-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-ink-400"
                            >
                              {header}
                            </th>
                          ))}
                          <th className="px-3 text-right text-xs font-semibold uppercase tracking-[0.16em] text-ink-400">
                            Acoes
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {activeTab === "leads"
                          ? visibleRows.map((row) => {
                              const leadRow = row as LeadRow;

                              return (
                                <tr key={leadRow.id} className="rounded-2xl bg-ink-50/80">
                                  {renderLeadCells(leadRow).map((cell, index) => (
                                    <td
                                      key={`${leadRow.id}-${index}`}
                                      className="border-y border-[var(--border)] px-3 py-4 text-sm text-ink-700 first:rounded-l-2xl first:border-l last:border-r"
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                  <td className="rounded-r-2xl border-y border-r border-[var(--border)] px-3 py-4">
                                    <div className="flex justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setModalState({
                                            kind: "leads",
                                            mode: "edit",
                                            record: leadRow,
                                          })
                                        }
                                        className="flex h-10 items-center gap-2 rounded-2xl border border-[var(--border)] bg-white px-3 text-sm font-medium text-ink-700 transition hover:bg-ink-50"
                                      >
                                        <FilePenLine className="h-4 w-4" />
                                        Editar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDeleteTarget({
                                            kind: "leads",
                                            id: leadRow.id,
                                            label: leadLabel(leadRow),
                                          })
                                        }
                                        className="flex h-10 items-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-3 text-sm font-medium text-red-700 transition hover:bg-red-100"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                        Excluir
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          : null}

                        {activeTab === "vendas"
                          ? visibleRows.map((row) => {
                              const vendaRow = row as VendaRow;

                              return (
                                <tr key={vendaRow.id} className="rounded-2xl bg-ink-50/80">
                                  {renderVendaCells(vendaRow).map((cell, index) => (
                                    <td
                                      key={`${vendaRow.id}-${index}`}
                                      className="border-y border-[var(--border)] px-3 py-4 text-sm text-ink-700 first:rounded-l-2xl first:border-l last:border-r"
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                  <td className="rounded-r-2xl border-y border-r border-[var(--border)] px-3 py-4">
                                    <div className="flex justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setModalState({
                                            kind: "vendas",
                                            mode: "edit",
                                            record: vendaRow,
                                          })
                                        }
                                        className="flex h-10 items-center gap-2 rounded-2xl border border-[var(--border)] bg-white px-3 text-sm font-medium text-ink-700 transition hover:bg-ink-50"
                                      >
                                        <FilePenLine className="h-4 w-4" />
                                        Editar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDeleteTarget({
                                            kind: "vendas",
                                            id: vendaRow.id,
                                            label: vendaLabel(vendaRow),
                                          })
                                        }
                                        className="flex h-10 items-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-3 text-sm font-medium text-red-700 transition hover:bg-red-100"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                        Excluir
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          : null}

                        {activeTab === "trafego"
                          ? visibleRows.map((row) => {
                              const trafegoRow = row as TrafegoRow;

                              return (
                                <tr key={trafegoRow.id} className="rounded-2xl bg-ink-50/80">
                                  {renderTrafegoCells(trafegoRow).map((cell, index) => (
                                    <td
                                      key={`${trafegoRow.id}-${index}`}
                                      className="border-y border-[var(--border)] px-3 py-4 text-sm text-ink-700 first:rounded-l-2xl first:border-l last:border-r"
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                  <td className="rounded-r-2xl border-y border-r border-[var(--border)] px-3 py-4">
                                    <div className="flex justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setModalState({
                                            kind: "trafego",
                                            mode: "edit",
                                            record: trafegoRow,
                                          })
                                        }
                                        className="flex h-10 items-center gap-2 rounded-2xl border border-[var(--border)] bg-white px-3 text-sm font-medium text-ink-700 transition hover:bg-ink-50"
                                      >
                                        <FilePenLine className="h-4 w-4" />
                                        Editar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDeleteTarget({
                                            kind: "trafego",
                                            id: trafegoRow.id,
                                            label: trafegoLabel(trafegoRow),
                                          })
                                        }
                                        className="flex h-10 items-center gap-2 rounded-2xl border border-red-100 bg-red-50 px-3 text-sm font-medium text-red-700 transition hover:bg-red-100"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                        Excluir
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          : null}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-5 flex flex-col gap-3 border-t border-[var(--border)] pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-ink-500">
                      Exibindo {pageStart + 1} a {Math.min(pageStart + PAGE_SIZE, currentRows.length)} de{" "}
                      {currentRows.length} registros.
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => changePage(Math.max(1, currentPage - 1))}
                        disabled={currentPage === 1}
                        className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--border)] bg-white text-ink-600 transition hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      <div className="rounded-2xl border border-[var(--border)] bg-white px-4 py-2 text-sm font-medium text-ink-700">
                        Pagina {currentPage} de {totalPages}
                      </div>

                      <button
                        type="button"
                        onClick={() => changePage(Math.min(totalPages, currentPage + 1))}
                        disabled={currentPage === totalPages}
                        className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--border)] bg-white text-ink-600 transition hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </PanelCard>
      </section>

      {modalState?.kind === "leads" ? (
        <RecordFormModal
          kind="leads"
          mode={modalState.mode}
          initialRecord={modalState.record}
          onClose={() => setModalState(null)}
          onSubmit={(value) => {
            if (modalState.mode === "create") {
              onCreateLead(value);
            } else if (modalState.record) {
              onUpdateLead(modalState.record.id, value);
            }

            setModalState(null);
          }}
        />
      ) : null}

      {modalState?.kind === "vendas" ? (
        <RecordFormModal
          kind="vendas"
          mode={modalState.mode}
          initialRecord={modalState.record}
          leadOptions={leadOptions}
          onClose={() => setModalState(null)}
          onSubmit={(value) => {
            if (modalState.mode === "create") {
              onCreateVenda(value);
            } else if (modalState.record) {
              onUpdateVenda(modalState.record.id, value);
            }

            setModalState(null);
          }}
        />
      ) : null}

      {modalState?.kind === "trafego" ? (
        <RecordFormModal
          kind="trafego"
          mode={modalState.mode}
          initialRecord={modalState.record}
          onClose={() => setModalState(null)}
          onSubmit={(value) => {
            if (modalState.mode === "create") {
              onCreateTrafego(value);
            } else if (modalState.record) {
              onUpdateTrafego(modalState.record.id, value);
            }

            setModalState(null);
          }}
        />
      ) : null}

      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 px-4 py-8 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-[30px] border border-white/60 bg-white p-6 shadow-[0_32px_90px_rgba(15,23,42,0.24)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">
                  Confirmar exclusao
                </p>
                <h3 className="mt-2 font-[family-name:var(--font-heading)] text-2xl font-semibold text-ink-900">
                  {deleteCopy.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[var(--border)] bg-white text-ink-600 transition hover:bg-ink-50"
                aria-label="Fechar confirmacao"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-6 text-ink-500">{deleteCopy.description}</p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-12 rounded-2xl border border-[var(--border)] bg-white px-5 text-sm font-medium text-ink-700 transition hover:bg-ink-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={confirmDelete}
                className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-red-600 px-5 text-sm font-medium text-white transition hover:bg-red-700"
              >
                <Trash2 className="h-4 w-4" />
                Excluir registro
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
