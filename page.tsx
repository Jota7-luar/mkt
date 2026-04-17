"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bot,
  Building2,
  Database,
  FileSpreadsheet,
  Target,
  TrendingUp,
} from "lucide-react";

import { ChartsSection } from "@/components/analytics/charts-section";
import { CompanyAuthScreen } from "@/components/auth/company-auth-screen";
import { DataManagementSection } from "@/components/crud/data-management-section";
import { DetailInsightsSection } from "@/components/details/detail-insights-section";
import { DiagnosticsSection } from "@/components/diagnostics/diagnostics-section";
import { DashboardFiltersBar } from "@/components/filters/dashboard-filters-bar";
import { MetricsOverview } from "@/components/analytics/metrics-overview";
import { DashboardHeader } from "@/components/dashboard-header";
import { DashboardShell } from "@/components/dashboard-shell";
import { PanelCard } from "@/components/panel-card";
import { AskPanelSection } from "@/components/qa/ask-panel-section";
import { UploadSection } from "@/components/uploads/upload-section";
import { buildExecutiveDiagnostic } from "@/lib/ai-diagnostic";
import {
  clearCompanySession,
  loadCurrentCompanyAccount,
  type CompanyAccount,
} from "@/lib/company-auth";
import {
  buildMappingInspection,
  type MappingOrigin,
  type SpreadsheetColumnMapping,
  type SpreadsheetMappingInspection,
} from "@/lib/spreadsheet-column-mapping";
import { buildDashboardAnalytics } from "@/lib/dashboard-analytics";
import {
  applyDashboardFilters,
  createInitialDashboardFilters,
  getDashboardFilterOptions,
  type DashboardFilters,
} from "@/lib/dashboard-filters";
import {
  loadPersistedDashboardState,
  savePersistedDashboardState,
  type DashboardReportRecord,
  clearPersistedDashboardState,
} from "@/lib/dashboard-persistence";
import { buildDiagnosticReport } from "@/lib/diagnostic-engine";
import { exportExecutiveReportPdf } from "@/lib/executive-report-pdf";
import { attachRecordId } from "@/lib/record-utils";
import type { DetailSelection } from "@/lib/detail-insights";
import {
  finalizeSpreadsheetImport,
  inspectSpreadsheetFile,
} from "@/lib/spreadsheet-parser";
import {
  createEmptyUploadState,
  spreadsheetDefinitions,
  type LeadRowInput,
  type SpreadsheetKind,
  type SpreadsheetRowInputMap,
  type UploadState,
  type VendaRowInput,
  type TrafegoRowInput,
} from "@/types/spreadsheet";

const modules = [
  {
    title: "Empresa e sessao",
    description: "Cada conta representa uma empresa com acesso proprio ao dashboard.",
    icon: Building2,
  },
  {
    title: "Upload inteligente",
    description: "A importacao reconhece sinonimos de colunas e aceita ajustes manuais.",
    icon: FileSpreadsheet,
  },
  {
    title: "CRUD operacional",
    description: "Leads, vendas e trafego agora podem ser mantidos direto no painel.",
    icon: Database,
  },
  {
    title: "Visoes de detalhe",
    description: "Agora o painel aprofunda canal, campanha e responsavel com leitura contextual.",
    icon: TrendingUp,
  },
  {
    title: "Diagnostico IA",
    description: "Leitura executiva e perguntas ao painel continuam funcionando por empresa.",
    icon: Bot,
  },
];

type FeedbackTone = "info" | "success" | "error";

type PendingMappingState = {
  kind: SpreadsheetKind;
  file: File;
  fileName: string;
  inspection: SpreadsheetMappingInspection<SpreadsheetKind>;
  autoOrigins: Partial<Record<string, MappingOrigin>>;
};

function areFiltersAtDefault(filters: DashboardFilters) {
  return JSON.stringify(filters) === JSON.stringify(createInitialDashboardFilters());
}

function createReportRecord(hasData: boolean): DashboardReportRecord {
  return {
    id:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `report-${Date.now()}`,
    title: "Relatorio Executivo",
    generatedAt: new Date().toISOString(),
    hasData,
  };
}

function manualDatasetNotice(kind: SpreadsheetKind) {
  return `Base de ${spreadsheetDefinitions[kind].label} atualizada manualmente no painel. O dashboard foi recalculado com os dados mais recentes da empresa.`;
}

function singularDatasetLabel(kind: SpreadsheetKind) {
  if (kind === "leads") {
    return "Lead";
  }

  if (kind === "vendas") {
    return "Venda";
  }

  return "Registro de trafego";
}

export default function Home() {
  const [activeAccount, setActiveAccount] = useState<CompanyAccount | null>(null);
  const [datasets, setDatasets] = useState<UploadState>(() => createEmptyUploadState());
  const [filters, setFilters] = useState<DashboardFilters>(() => createInitialDashboardFilters());
  const [reportHistory, setReportHistory] = useState<DashboardReportRecord[]>([]);
  const [hasLoadedStorage, setHasLoadedStorage] = useState(false);
  const [hasBootstrappedAuth, setHasBootstrappedAuth] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: FeedbackTone; message: string } | null>(null);
  const [isExportingReport, setIsExportingReport] = useState(false);
  const [pendingMapping, setPendingMapping] = useState<PendingMappingState | null>(null);
  const [isConfirmingMapping, setIsConfirmingMapping] = useState(false);
  const [detailSelection, setDetailSelection] = useState<DetailSelection | null>(null);

  const filterOptions = useMemo(() => getDashboardFilterOptions(datasets), [datasets]);
  const sourceAnalytics = useMemo(() => buildDashboardAnalytics(datasets), [datasets]);
  const filteredDatasets = useMemo(() => applyDashboardFilters(datasets, filters), [datasets, filters]);
  const analytics = useMemo(() => buildDashboardAnalytics(filteredDatasets), [filteredDatasets]);
  const diagnosticReport = useMemo(
    () => buildDiagnosticReport(filteredDatasets, analytics),
    [filteredDatasets, analytics],
  );
  const executiveReport = useMemo(
    () => buildExecutiveDiagnostic(analytics, diagnosticReport),
    [analytics, diagnosticReport],
  );
  const hasActiveFilters = useMemo(() => !areFiltersAtDefault(filters), [filters]);
  const canClearAll = sourceAnalytics.hasAnyData || hasActiveFilters || reportHistory.length > 0;

  function updateDatasetRows<K extends SpreadsheetKind>(
    kind: K,
    updater: (rows: UploadState[K]["rows"]) => UploadState[K]["rows"],
  ) {
    setDatasets((current) => {
      const nextRows = updater(current[kind].rows);
      const shouldKeepFileName = nextRows.length > 0 && Boolean(current[kind].fileName);

      return {
        ...current,
        [kind]: {
          ...current[kind],
          fileName: shouldKeepFileName ? current[kind].fileName : nextRows.length > 0 ? "Cadastro manual" : null,
          rows: nextRows,
          isLoading: false,
          error: null,
          notice: nextRows.length > 0 ? manualDatasetNotice(kind) : null,
        } as UploadState[K],
      };
    });
  }

  function hydrateCompanyWorkspace(account: CompanyAccount, message?: string) {
    const restoredState = loadPersistedDashboardState(account.id);

    setActiveAccount(account);
    setDatasets(restoredState.datasets);
    setFilters(restoredState.filters);
    setReportHistory(restoredState.reports);
    setHasLoadedStorage(true);
    setPendingMapping(null);
    setDetailSelection(null);

    if (message) {
      setFeedback({
        tone: "success",
        message,
      });
      return;
    }

    if (
      restoredState.restoredDatasets ||
      restoredState.restoredFilters ||
      restoredState.restoredReports
    ) {
      setFeedback({
        tone: "info",
        message: `Sessao restaurada. O painel da empresa ${account.companyName} foi carregado com seus dados locais.`,
      });
    }
  }

  useEffect(() => {
    const account = loadCurrentCompanyAccount();

    if (account) {
      hydrateCompanyWorkspace(account);
    }

    setHasBootstrappedAuth(true);
  }, []);

  useEffect(() => {
    if (!activeAccount || !hasLoadedStorage) {
      return;
    }

    savePersistedDashboardState(activeAccount.id, datasets, filters, reportHistory);
  }, [activeAccount, datasets, filters, reportHistory, hasLoadedStorage]);

  useEffect(() => {
    if (!feedback) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setFeedback(null);
    }, 4500);

    return () => window.clearTimeout(timeoutId);
  }, [feedback]);

  async function handleFileSelect(kind: SpreadsheetKind, file: File | null) {
    if (!file || !activeAccount) {
      return;
    }

    setDatasets((current) => ({
      ...current,
      [kind]: {
        ...current[kind],
        isLoading: true,
        error: null,
        notice: null,
      } as UploadState[typeof kind],
    }));

    try {
      const inspection = await inspectSpreadsheetFile(file, kind, activeAccount.id);
      const needsManualReview =
        inspection.unresolvedFields.length > 0 ||
        inspection.fieldStatuses.some((field) => field.origin === "ambiguous");

      if (!needsManualReview) {
        const result = await finalizeSpreadsheetImport(file, kind, activeAccount.id, inspection.mapping);

        setDatasets((current) => ({
          ...current,
          [kind]: {
            fileName: file.name,
            rows: result.rows,
            isLoading: false,
            error: null,
            notice: result.notice,
          } as UploadState[typeof kind],
        }));
        setPendingMapping(null);
        setFeedback({
          tone: "success",
          message: `Planilha de ${spreadsheetDefinitions[kind].label} importada para ${activeAccount.companyName} com sucesso.`,
        });
        return;
      }

      setDatasets((current) => ({
        ...current,
        [kind]: {
          ...current[kind],
          fileName: file.name,
          isLoading: false,
          error: null,
          notice: "Revise o mapeamento das colunas antes de concluir a importacao.",
        } as UploadState[typeof kind],
      }));
      setPendingMapping({
        kind,
        file,
        fileName: file.name,
        inspection,
        autoOrigins: Object.fromEntries(
          inspection.fieldStatuses.map((field) => [field.field, field.origin]),
        ),
      });
      setFeedback({
        tone: "info",
        message: `O arquivo de ${spreadsheetDefinitions[kind].label} precisa de confirmacao de colunas antes de entrar no dashboard.`,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Nao foi possivel ler esta planilha. Revise o arquivo e tente novamente.";

      setDatasets((current) => ({
        ...current,
        [kind]: {
          ...current[kind],
          fileName: file.name,
          rows: [],
          isLoading: false,
          error: message,
          notice: null,
        } as UploadState[typeof kind],
      }));
      setPendingMapping(null);
    }
  }

  function handleChangePendingMapping(mapping: SpreadsheetColumnMapping<SpreadsheetKind>) {
    setPendingMapping((current) => {
      if (!current) {
        return current;
      }

      const inspection = buildMappingInspection(
        current.kind,
        current.inspection.columns,
        current.inspection.normalizedRows,
        mapping,
        current.autoOrigins as Partial<Record<any, MappingOrigin>>,
      ) as SpreadsheetMappingInspection<SpreadsheetKind>;

      return {
        ...current,
        inspection,
      };
    });
  }

  async function handleConfirmPendingMapping() {
    if (!pendingMapping || !activeAccount) {
      return;
    }

    try {
      setIsConfirmingMapping(true);

      const result = await finalizeSpreadsheetImport(
        pendingMapping.file,
        pendingMapping.kind,
        activeAccount.id,
        pendingMapping.inspection.mapping,
      );

      setDatasets((current) => ({
        ...current,
        [pendingMapping.kind]: {
          fileName: pendingMapping.fileName,
          rows: result.rows,
          isLoading: false,
          error: null,
          notice: result.notice,
        } as UploadState[typeof pendingMapping.kind],
      }));
      setPendingMapping(null);
      setFeedback({
        tone: "success",
        message: `Mapeamento confirmado e planilha de ${spreadsheetDefinitions[pendingMapping.kind].label} importada com sucesso.`,
      });
    } catch (error) {
      setFeedback({
        tone: "error",
        message:
          error instanceof Error
            ? error.message
            : "Nao foi possivel concluir a importacao desta planilha agora.",
      });
    } finally {
      setIsConfirmingMapping(false);
    }
  }

  function handleCancelPendingMapping() {
    if (!pendingMapping) {
      return;
    }

    setDatasets((current) => ({
      ...current,
      [pendingMapping.kind]: {
        ...current[pendingMapping.kind],
        isLoading: false,
        notice: null,
      } as UploadState[typeof pendingMapping.kind],
    }));
    setPendingMapping(null);
    setFeedback({
      tone: "info",
      message: "Importacao cancelada. Nenhum dado novo foi adicionado ao dashboard.",
    });
  }

  function handleResetFilters() {
    setFilters(createInitialDashboardFilters());
    setDetailSelection(null);
    setFeedback({
      tone: "success",
      message: "Filtros resetados. O dashboard voltou para a visao completa da empresa.",
    });
  }

  function handleClearAll() {
    if (!activeAccount) {
      return;
    }

    clearPersistedDashboardState(activeAccount.id);
    setDatasets(createEmptyUploadState());
    setFilters(createInitialDashboardFilters());
    setReportHistory([]);
    setDetailSelection(null);
    setFeedback({
      tone: "success",
      message: `Dados, filtros e historico de relatorios da empresa ${activeAccount.companyName} foram limpos com sucesso.`,
    });
  }

  async function handleExportReport() {
    if (!activeAccount) {
      return;
    }

    const reportRecord = createReportRecord(analytics.hasAnyData);

    try {
      setIsExportingReport(true);

      await exportExecutiveReportPdf({
        analytics,
        diagnosticReport,
        executiveReport,
        filters,
        generatedAt: new Date(reportRecord.generatedAt),
        productName: `Painel de Diagnostico Comercial - ${activeAccount.companyName}`,
      });

      setReportHistory((current) => [reportRecord, ...current].slice(0, 20));
      setFeedback({
        tone: "success",
        message: analytics.hasAnyData
          ? `Relatorio executivo exportado para ${activeAccount.companyName} com base no recorte atual do painel.`
          : `PDF gerado com o estado atual do dashboard de ${activeAccount.companyName} para compartilhamento executivo.`,
      });
    } catch {
      setFeedback({
        tone: "error",
        message: "Nao foi possivel gerar o PDF agora. Revise as dependencias do projeto e tente novamente.",
      });
    } finally {
      setIsExportingReport(false);
    }
  }

  function handleLogout() {
    clearCompanySession();
    setActiveAccount(null);
    setDatasets(createEmptyUploadState());
    setFilters(createInitialDashboardFilters());
    setReportHistory([]);
    setHasLoadedStorage(false);
    setPendingMapping(null);
    setDetailSelection(null);
    setFeedback(null);
  }

  function handleAuthenticated(account: CompanyAccount, message: string) {
    hydrateCompanyWorkspace(account, message);
    setHasBootstrappedAuth(true);
  }

  function handleCreateRecord<K extends SpreadsheetKind>(
    kind: K,
    value: SpreadsheetRowInputMap[K],
  ) {
    updateDatasetRows(kind, (rows) => [attachRecordId(kind, value), ...rows]);
    setFeedback({
      tone: "success",
      message: `${singularDatasetLabel(kind)} adicionado com sucesso ao painel da empresa.`,
    });
  }

  function handleUpdateRecord<K extends SpreadsheetKind>(
    kind: K,
    id: string,
    value: SpreadsheetRowInputMap[K],
  ) {
    updateDatasetRows(kind, (rows) =>
      rows.map((row) => (row.id === id ? ({ ...row, ...value, id } as typeof row) : row)),
    );
    setFeedback({
      tone: "success",
      message: `Registro de ${spreadsheetDefinitions[kind].label.toLowerCase()} atualizado com sucesso.`,
    });
  }

  function handleDeleteRecord(kind: SpreadsheetKind, id: string) {
    updateDatasetRows(kind, (rows) => rows.filter((row) => row.id !== id));
    setFeedback({
      tone: "success",
      message: `Registro removido da base de ${spreadsheetDefinitions[kind].label.toLowerCase()} da empresa.`,
    });
  }

  if (!hasBootstrappedAuth) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="rounded-[28px] border border-[var(--border)] bg-white/80 px-6 py-5 text-sm text-ink-600 shadow-sm">
          Carregando ambiente da empresa...
        </div>
      </main>
    );
  }

  if (!activeAccount) {
    return <CompanyAuthScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <DashboardShell
      companyName={activeAccount.companyName}
      ownerName={activeAccount.ownerName}
      email={activeAccount.email}
      reportCount={reportHistory.length}
    >
      <DashboardHeader
        companyName={activeAccount.companyName}
        ownerName={activeAccount.ownerName}
        onExportReport={handleExportReport}
        isExporting={isExportingReport}
        onLogout={handleLogout}
      />

      <main className="flex-1 px-5 py-6 sm:px-8 lg:px-10">
        <section className="grid gap-4 xl:grid-cols-[1.3fr_0.9fr]">
          <div className="rounded-[32px] border border-[var(--border)] bg-[linear-gradient(135deg,rgba(255,255,255,0.98),rgba(236,244,240,0.88))] p-6 shadow-sm">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
                  <Target className="h-3.5 w-3.5" />
                  Etapa 14 ativa
                </div>
                <h1 className="mt-4 font-[family-name:var(--font-heading)] text-4xl font-semibold leading-tight tracking-tight text-ink-900">
                  O painel agora aprofunda a leitura por canal, campanha e responsavel.
                </h1>
                <p className="mt-4 text-base leading-7 text-ink-500">
                  Alem da importacao inteligente e do CRUD interno, agora o time pode abrir visoes
                  detalhadas para entender melhor performance, gargalos e oportunidades de cada
                  frente da operacao.
                </p>
              </div>

              <div className="grid min-w-full gap-3 sm:grid-cols-2 xl:grid-cols-4 lg:min-w-[520px]">
                {modules.map(({ title, description, icon: Icon }) => (
                  <article
                    key={title}
                    className="rounded-[24px] border border-white/70 bg-white/80 p-4 shadow-sm"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-ink-900">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-ink-500">{description}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>

          <PanelCard
            eyebrow="Leitura aprofundada"
            title="O dashboard agora sai da visao geral e desce para o detalhe operacional"
            description="Canal, campanha e responsavel passam a ter leitura contextual, com metricas, graficos e diagnostico especifico dentro do mesmo recorte executivo."
          >
            <div className="space-y-3">
              {[
                "Canais com detalhe acionado a partir dos graficos",
                "Campanhas e responsaveis com leitura contextual em painel lateral",
                "Diagnostico especifico respeitando os filtros globais",
                `${reportHistory.length} relatorios ja gerados nesta conta`,
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-white/75 px-4 py-3 text-sm text-ink-700"
                >
                  <span>{item}</span>
                  <ArrowRight className="h-4 w-4 text-brand-600" />
                </div>
              ))}
            </div>
          </PanelCard>
        </section>

        {feedback ? (
          <div
            className={`mt-6 rounded-[24px] border px-5 py-4 text-sm leading-6 ${
              feedback.tone === "success"
                ? "border-emerald-100 bg-emerald-50 text-emerald-800"
                : feedback.tone === "error"
                  ? "border-red-100 bg-red-50 text-red-800"
                : "border-sky-100 bg-sky-50 text-sky-800"
            }`}
          >
            {feedback.message}
          </div>
        ) : null}

        <DashboardFiltersBar
          filters={filters}
          options={filterOptions}
          hasSourceData={sourceAnalytics.hasAnyData}
          hasActiveFilters={hasActiveFilters}
          canClearAll={canClearAll}
          summary={{
            leads: filteredDatasets.leads.rows.length,
            vendas: filteredDatasets.vendas.rows.length,
            trafego: filteredDatasets.trafego.rows.length,
          }}
          onChange={setFilters}
          onReset={handleResetFilters}
          onClearAll={handleClearAll}
        />

        <MetricsOverview metrics={analytics.metrics} hasSourceData={sourceAnalytics.hasAnyData} />

        <section className="mt-6">
          <UploadSection
            datasets={datasets}
            pendingMapping={pendingMapping}
            isConfirmingMapping={isConfirmingMapping}
            onSelectFile={handleFileSelect}
            onChangePendingMapping={handleChangePendingMapping}
            onConfirmPendingMapping={handleConfirmPendingMapping}
            onCancelPendingMapping={handleCancelPendingMapping}
          />
        </section>

        <DataManagementSection
          datasets={datasets}
          hasActiveFilters={hasActiveFilters}
          onCreateLead={(value: LeadRowInput) => handleCreateRecord("leads", value)}
          onUpdateLead={(id: string, value: LeadRowInput) => handleUpdateRecord("leads", id, value)}
          onDeleteLead={(id: string) => handleDeleteRecord("leads", id)}
          onCreateVenda={(value: VendaRowInput) => handleCreateRecord("vendas", value)}
          onUpdateVenda={(id: string, value: VendaRowInput) => handleUpdateRecord("vendas", id, value)}
          onDeleteVenda={(id: string) => handleDeleteRecord("vendas", id)}
          onCreateTrafego={(value: TrafegoRowInput) => handleCreateRecord("trafego", value)}
          onUpdateTrafego={(id: string, value: TrafegoRowInput) =>
            handleUpdateRecord("trafego", id, value)
          }
          onDeleteTrafego={(id: string) => handleDeleteRecord("trafego", id)}
        />

        <ChartsSection
          analytics={analytics}
          hasSourceData={sourceAnalytics.hasAnyData}
          onSelectChannel={(channel) => setDetailSelection({ type: "canal", value: channel })}
        />

        <DetailInsightsSection
          datasets={filteredDatasets}
          hasSourceData={sourceAnalytics.hasAnyData}
          hasFilteredData={analytics.hasAnyData}
          hasActiveFilters={hasActiveFilters}
          selection={detailSelection}
          onSelect={setDetailSelection}
          onClearSelection={() => setDetailSelection(null)}
        />

        <DiagnosticsSection
          report={diagnosticReport}
          executiveReport={executiveReport}
          hasSourceData={sourceAnalytics.hasAnyData}
          hasFilteredData={analytics.hasAnyData}
        />

        <AskPanelSection
          datasets={filteredDatasets}
          analytics={analytics}
          diagnosticReport={diagnosticReport}
          executiveReport={executiveReport}
        />
      </main>
    </DashboardShell>
  );
}
