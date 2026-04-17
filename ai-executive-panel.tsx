"use client";

import { ArrowRight, BrainCircuit, Radar, Sparkles, Target, TrendingDown, TrendingUp } from "lucide-react";

import type { ExecutiveDiagnosticReport } from "@/lib/ai-diagnostic";

function InsightCard({
  title,
  description,
  metric,
  tone,
  icon: Icon,
}: {
  title: string;
  description: string;
  metric: string;
  tone: "brand" | "amber" | "ink";
  icon: typeof TrendingUp;
}) {
  const toneStyles = {
    brand: "border-brand-200/70 bg-brand-50/60 text-brand-900",
    amber: "border-amber-200/70 bg-amber-50/60 text-amber-900",
    ink: "border-ink-200/70 bg-white/10 text-white",
  };

  const iconStyles = {
    brand: "bg-white text-brand-700",
    amber: "bg-white text-amber-700",
    ink: "bg-white/10 text-white",
  };

  return (
    <article className={`rounded-[24px] border p-4 ${toneStyles[tone]}`}>
      <div className="flex items-start gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${iconStyles[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-70">{title}</p>
          <p className="mt-2 text-base font-semibold">{description}</p>
          <p className="mt-3 text-sm opacity-80">{metric}</p>
        </div>
      </div>
    </article>
  );
}

function ListBlock({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <div className="rounded-[24px] border border-white/10 bg-white/5 p-5">
      <div className="flex items-center gap-2 text-sm font-semibold text-white">
        <ArrowRight className="h-4 w-4 text-brand-200" />
        {title}
      </div>
      <div className="mt-4 space-y-3">
        {items.map((item) => (
          <div
            key={item}
            className="rounded-2xl border border-white/10 bg-black/10 px-4 py-3 text-sm leading-6 text-white/80"
          >
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AiExecutivePanel({ report }: { report: ExecutiveDiagnosticReport }) {
  return (
    <section className="rounded-[34px] border border-[var(--border)] bg-[linear-gradient(135deg,rgba(26,38,35,0.98),rgba(34,52,47,0.96),rgba(61,85,72,0.92))] p-6 shadow-soft">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-white/70">
            <BrainCircuit className="h-3.5 w-3.5 text-brand-200" />
            Diagnostico IA
          </div>
          <h2 className="mt-4 font-[family-name:var(--font-heading)] text-4xl font-semibold tracking-tight text-white">
            Leitura executiva da operacao comercial
          </h2>
          <p className="mt-4 text-base leading-8 text-white/80">{report.aiReading}</p>
        </div>

        <div className="rounded-[26px] border border-white/10 bg-black/10 p-5 lg:max-w-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">
            Resumo executivo
          </p>
          <p className="mt-3 text-lg leading-8 text-white/92">{report.executiveSummary}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="rounded-[28px] border border-white/10 bg-white/6 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Sparkles className="h-4 w-4 text-brand-200" />
            Diagnostico principal
          </div>
          <p className="mt-4 text-2xl font-semibold leading-10 text-white/95">
            {report.primaryDiagnosis}
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <InsightCard
              title="Melhor canal"
              description={
                report.bestChannel?.name ?? "Ainda sem dados suficientes para apontar um canal vencedor"
              }
              metric={report.bestChannel?.metric ?? "Importe Leads, Vendas e Trafego para comparar performance"}
              tone="brand"
              icon={TrendingUp}
            />
            <InsightCard
              title="Canal mais fragil"
              description={
                report.worstChannel?.name ?? "Sem sinal claro de ineficiencia critica no momento"
              }
              metric={report.worstChannel?.metric ?? "O painel ainda nao encontrou um ponto de perda relevante por canal"}
              tone="amber"
              icon={TrendingDown}
            />
            <InsightCard
              title="Maior gargalo"
              description={report.funnelBottleneck.stage}
              metric={report.funnelBottleneck.metric}
              tone="ink"
              icon={Target}
            />
          </div>
        </div>

        <div className="rounded-[28px] border border-white/10 bg-white/6 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Radar className="h-4 w-4 text-brand-200" />
            Radar da leitura
          </div>
          <div className="mt-4 space-y-4">
            {report.bestChannel ? (
              <div className="rounded-[22px] border border-white/10 bg-black/10 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">
                  Canal com melhor sinal
                </p>
                <p className="mt-2 text-base font-semibold text-white">{report.bestChannel.name}</p>
                <p className="mt-2 text-sm leading-6 text-white/78">
                  {report.bestChannel.description}
                </p>
              </div>
            ) : null}

            {report.worstChannel ? (
              <div className="rounded-[22px] border border-white/10 bg-black/10 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">
                  Canal com pior relacao de esforco
                </p>
                <p className="mt-2 text-base font-semibold text-white">{report.worstChannel.name}</p>
                <p className="mt-2 text-sm leading-6 text-white/78">
                  {report.worstChannel.description}
                </p>
              </div>
            ) : null}

            <div className="rounded-[22px] border border-white/10 bg-black/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/55">
                Etapa do funil com maior atrito
              </p>
              <p className="mt-2 text-base font-semibold text-white">
                {report.funnelBottleneck.stage}
              </p>
              <p className="mt-2 text-sm leading-6 text-white/78">
                {report.funnelBottleneck.description}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <ListBlock title="Prioridades de acao" items={report.priorities} />
        <ListBlock title="Oportunidades identificadas" items={report.opportunities} />
        <ListBlock title="Proximos passos recomendados" items={report.nextSteps} />
      </div>
    </section>
  );
}
