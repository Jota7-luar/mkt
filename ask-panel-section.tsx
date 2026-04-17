"use client";

import { useMemo, useState } from "react";
import { ArrowRight, BrainCircuit, CircleHelp, Lightbulb, MessageSquareQuote } from "lucide-react";

import type { ExecutiveDiagnosticReport } from "@/lib/ai-diagnostic";
import type { DashboardAnalytics } from "@/lib/dashboard-analytics";
import type { DiagnosticReport } from "@/lib/diagnostic-engine";
import {
  buildPanelAnswer,
  panelQuestions,
  type PanelQuestionId,
} from "@/lib/panel-qa";
import type { UploadState } from "@/types/spreadsheet";

export function AskPanelSection({
  datasets,
  analytics,
  diagnosticReport,
  executiveReport,
}: {
  datasets: UploadState;
  analytics: DashboardAnalytics;
  diagnosticReport: DiagnosticReport;
  executiveReport: ExecutiveDiagnosticReport;
}) {
  const [selectedQuestionId, setSelectedQuestionId] = useState<PanelQuestionId>("main-bottleneck");

  const selectedAnswer = useMemo(
    () =>
      buildPanelAnswer(
        selectedQuestionId,
        datasets,
        analytics,
        diagnosticReport,
        executiveReport,
      ),
    [selectedQuestionId, datasets, analytics, diagnosticReport, executiveReport],
  );

  return (
    <section className="mt-6 rounded-[34px] border border-[var(--border)] bg-[linear-gradient(135deg,rgba(250,252,251,0.98),rgba(240,246,243,0.96),rgba(230,239,235,0.92))] p-6 shadow-sm">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-brand-700">
            <BrainCircuit className="h-3.5 w-3.5" />
            Pergunte ao Painel
          </div>
          <h2 className="mt-4 font-[family-name:var(--font-heading)] text-4xl font-semibold tracking-tight text-ink-900">
            Respostas automaticas para as perguntas que mais importam
          </h2>
          <p className="mt-4 max-w-3xl text-base leading-8 text-ink-600">
            Clique em uma pergunta pronta e o painel responde com base nos dados filtrados, nos
            alertas e no diagnostico atual da operacao.
          </p>
        </div>

        <div className="rounded-[26px] border border-[var(--border)] bg-white/80 p-5 lg:max-w-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">
            Como funciona
          </p>
          <p className="mt-3 text-sm leading-7 text-ink-600">
            Esta area usa regras locais, sem API externa, para responder como um assistente
            analitico dentro do proprio dashboard.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-[28px] border border-[var(--border)] bg-white/75 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink-900">
            <CircleHelp className="h-4 w-4 text-brand-700" />
            Perguntas prontas
          </div>

          <div className="mt-4 space-y-3">
            {panelQuestions.map((question) => {
              const isActive = question.id === selectedQuestionId;

              return (
                <button
                  key={question.id}
                  type="button"
                  onClick={() => setSelectedQuestionId(question.id)}
                  className={`w-full rounded-[22px] border px-4 py-4 text-left transition ${
                    isActive
                      ? "border-brand-300 bg-brand-50/80 shadow-sm"
                      : "border-[var(--border)] bg-white/80 hover:border-brand-200 hover:bg-brand-50/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium leading-6 text-ink-800">{question.label}</p>
                    <ArrowRight
                      className={`mt-1 h-4 w-4 shrink-0 ${isActive ? "text-brand-700" : "text-ink-400"}`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-[28px] border border-[var(--border)] bg-[linear-gradient(135deg,rgba(26,38,35,0.98),rgba(37,57,50,0.96),rgba(61,85,72,0.92))] p-5 text-white shadow-soft">
          <div className="flex items-center gap-2 text-sm font-semibold text-white/90">
            <MessageSquareQuote className="h-4 w-4 text-brand-200" />
            Resposta automatica
          </div>

          <div className="mt-5 rounded-[24px] border border-white/10 bg-white/6 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">
              Titulo da resposta
            </p>
            <h3 className="mt-3 text-3xl font-semibold leading-tight text-white">
              {selectedAnswer.title}
            </h3>

            <p className="mt-4 text-base leading-8 text-white/82">
              {selectedAnswer.explanation}
            </p>

            {selectedAnswer.supportingNote ? (
              <div className="mt-5 rounded-[20px] border border-white/10 bg-black/10 px-4 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">
                  Evidencia de apoio
                </p>
                <p className="mt-2 text-sm leading-6 text-white/80">{selectedAnswer.supportingNote}</p>
              </div>
            ) : null}

            {selectedAnswer.recommendation ? (
              <div className="mt-5 rounded-[20px] border border-brand-300/20 bg-brand-400/10 px-4 py-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-brand-100">
                  <Lightbulb className="h-4 w-4" />
                  Recomendacao pratica
                </div>
                <p className="mt-2 text-sm leading-6 text-white/84">
                  {selectedAnswer.recommendation}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
