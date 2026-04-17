"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Funnel,
  FunnelChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { PanelCard } from "@/components/panel-card";
import type { DashboardAnalytics } from "@/lib/dashboard-analytics";

const pieColors = ["#3b6656", "#6a9b86", "#95b8a8", "#bdd4c8", "#dbe9e2"];

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="flex h-[320px] flex-col items-center justify-center rounded-[24px] border border-dashed border-[var(--border)] bg-white/50 px-6 text-center">
      <p className="font-[family-name:var(--font-heading)] text-xl font-semibold text-ink-900">
        Sem dados para este grafico
      </p>
      <p className="mt-3 max-w-md text-sm leading-6 text-ink-500">{message}</p>
    </div>
  );
}

function ChartFrame({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <PanelCard eyebrow="Analise visual" title={title} description={description}>
      <div className="h-[320px]">{children}</div>
    </PanelCard>
  );
}

export function ChartsSection({
  analytics,
  hasSourceData,
  onSelectChannel,
}: {
  analytics: DashboardAnalytics;
  hasSourceData: boolean;
  onSelectChannel?: (channel: string) => void;
}) {
  return (
    <section className="mt-6 grid gap-4 xl:grid-cols-2">
      <ChartFrame
        title="Leads por origem"
        description={
          onSelectChannel
            ? "Distribuicao dos leads importados agrupados pela coluna de origem. Clique em uma fatia para abrir o detalhe do canal."
            : "Distribuicao dos leads importados agrupados pela coluna de origem."
        }
      >
        {analytics.leadsByOrigin.length === 0 ? (
          <EmptyChartState
            message={
              hasSourceData
                ? "Nenhum lead foi encontrado para os filtros atuais. Ajuste o recorte para visualizar a distribuicao por origem."
                : "Importe uma planilha valida de Leads para visualizar a distribuicao por origem."
            }
          />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={analytics.leadsByOrigin}
                dataKey="value"
                nameKey="name"
                innerRadius={68}
                outerRadius={112}
                paddingAngle={3}
              >
                {analytics.leadsByOrigin.map((entry, index) => (
                  <Cell
                    key={entry.name}
                    fill={pieColors[index % pieColors.length]}
                    onClick={() => onSelectChannel?.(entry.name)}
                    cursor={onSelectChannel ? "pointer" : "default"}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => [`${value} leads`, "Volume"]}
                contentStyle={{
                  borderRadius: 16,
                  border: "1px solid rgba(83, 97, 120, 0.12)",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </ChartFrame>

      <ChartFrame
        title="Vendas por canal"
        description={
          onSelectChannel
            ? "Cada venda fechada e agrupada pela origem do lead com mesmo nome na planilha de Leads. Clique em uma barra para aprofundar o canal."
            : "Neste MVP, cada venda fechada e agrupada pela origem do lead com mesmo nome na planilha de Leads."
        }
      >
        {analytics.salesByChannel.length === 0 ? (
          <EmptyChartState
            message={
              hasSourceData
                ? "Nenhuma venda foi encontrada para a combinacao atual de filtros. Tente ampliar o periodo ou liberar outros canais."
                : "Importe Leads e Vendas validados para visualizar a conversao por canal."
            }
          />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.salesByChannel} margin={{ top: 12, right: 10, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(83, 97, 120, 0.12)" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: "#536178", fontSize: 12 }} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "#536178", fontSize: 12 }} />
              <Tooltip
                formatter={(value: number) => [`${value} vendas`, "Fechadas"]}
                contentStyle={{
                  borderRadius: 16,
                  border: "1px solid rgba(83, 97, 120, 0.12)",
                }}
              />
              <Bar dataKey="value" radius={[10, 10, 0, 0]} fill="#4e806b">
                {analytics.salesByChannel.map((entry) => (
                  <Cell
                    key={entry.name}
                    onClick={() => onSelectChannel?.(entry.name)}
                    cursor={onSelectChannel ? "pointer" : "default"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartFrame>

      <ChartFrame
        title="Gasto por canal"
        description={
          onSelectChannel
            ? "Soma do investimento da planilha de Trafego agrupado pela coluna de canal. Clique em uma barra para abrir a visao detalhada."
            : "Soma do investimento da planilha de Trafego agrupado pela coluna de canal."
        }
      >
        {analytics.spendByChannel.length === 0 ? (
          <EmptyChartState
            message={
              hasSourceData
                ? "O recorte atual nao possui linhas de trafego compativeis. Revise canal, campanha, periodo ou responsavel."
                : "Importe uma planilha valida de Trafego para acompanhar o investimento por canal."
            }
          />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.spendByChannel} layout="vertical" margin={{ top: 12, right: 18, left: 12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(83, 97, 120, 0.12)" />
              <XAxis type="number" tickLine={false} axisLine={false} tick={{ fill: "#536178", fontSize: 12 }} />
              <YAxis
                type="category"
                dataKey="name"
                width={96}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#536178", fontSize: 12 }}
              />
              <Tooltip
                formatter={(value: number) => [formatCurrency(value), "Investimento"]}
                contentStyle={{
                  borderRadius: 16,
                  border: "1px solid rgba(83, 97, 120, 0.12)",
                }}
              />
              <Bar dataKey="value" radius={[0, 10, 10, 0]} fill="#263a33">
                {analytics.spendByChannel.map((entry) => (
                  <Cell
                    key={entry.name}
                    onClick={() => onSelectChannel?.(entry.name)}
                    cursor={onSelectChannel ? "pointer" : "default"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartFrame>

      <ChartFrame
        title="Funil simples"
        description="Visao consolidada do volume de leads, propostas e vendas a partir dos arquivos importados."
      >
        {!analytics.hasAnyData ? (
          <EmptyChartState
            message={
              hasSourceData
                ? "Nao ha dados suficientes neste recorte para montar o funil. Ajuste os filtros para continuar a analise."
                : "Importe uma planilha valida para visualizar o funil e acompanhar a progressao entre leads, propostas e vendas."
            }
          />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <FunnelChart>
              <Tooltip
                formatter={(value: number) => [`${value}`, "Registros"]}
                contentStyle={{
                  borderRadius: 16,
                  border: "1px solid rgba(83, 97, 120, 0.12)",
                }}
              />
              <Funnel data={analytics.funnel} dataKey="value" nameKey="name" isAnimationActive>
                {analytics.funnel.map((entry, index) => (
                  <Cell key={entry.name} fill={pieColors[index % pieColors.length]} />
                ))}
              </Funnel>
            </FunnelChart>
          </ResponsiveContainer>
        )}
      </ChartFrame>
    </section>
  );
}
