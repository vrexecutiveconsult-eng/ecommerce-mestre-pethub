import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Copy,
  Eye,
  ExternalLink,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  formatBrl,
  type AuditedListing,
  type CompetitorRankingBar,
  type ExecutiveSummaryData,
  type ExecutiveSummaryHistoryPoint,
  type MarketSweepSummaryRow,
  type WinningListingSummary,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import {
  HourlyRankingsPanel,
  PurchaseHistorySparkline,
} from './HourlyRankingsPanel';
import {
  extractMlbIdFromText,
  mapPeriodToWindowField,
  type MlItemRealMetrics,
  type MlMetricsPeriodKey,
  type MlRealMetricsResponse,
} from '../types/mlMetrics';

export interface RescuePrefillPayload {
  titulo: string;
  preco: number;
  vendas: number;
  motivoPrincipal: string;
  url?: string;
  itemId?: string;
}

export interface FactoryPrefillPayload {
  produto: string;
  beneficio: string;
  url: string;
}

interface ExecutiveSummaryViewProps {
  usuario: string;
  summary: ExecutiveSummaryData;
  summaryHistory: ExecutiveSummaryHistoryPoint[];
  marketSweeps: MarketSweepSummaryRow[];
  lastUpdatedBr: string;
  syncing: boolean;
  hasConnectedOAuth?: boolean;
  mlRealMetrics?: MlRealMetricsResponse | null;
  mlMetricsLoading?: boolean;
  mlMetricsRefreshing?: boolean;
  mlMetricsPeriod?: MlMetricsPeriodKey;
  onChangeMlPeriod?: (p: MlMetricsPeriodKey) => void;
  onRefreshMlMetrics?: () => void;
  onOpenListingInRescue?: (item: MlItemRealMetrics) => void;
  onRefresh: (saveSnapshot: boolean) => void;
  onOpenAddModal: () => void;
  onOptimizeListing: (payload: RescuePrefillPayload) => void;
  onCloneWinner: (payload: FactoryPrefillPayload) => void;
}

function CompetitorRankingChart({
  data,
}: {
  data: CompetitorRankingBar[];
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-[#334155] p-6 text-center text-xs text-slate-400">
        Nenhum concorrente coletado no monitoramento ainda.
      </div>
    );
  }

  const maxRev = Math.max(...data.map((d) => d.faturamentoBruto), 1);

  return (
    <div className="space-y-3">
      <div className="space-y-2.5">
        {data.map((item, idx) => {
          const widthPct = Math.max(
            6,
            Math.round((item.faturamentoBruto / maxRev) * 100)
          );
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={`${item.nome}-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`rounded-xl border px-3.5 py-2.5 transition ${
                isHovered
                  ? 'border-sky-400/60 bg-slate-800/75'
                  : 'border-[#334155]/70 bg-slate-900/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-slate-100">
                    {idx + 1}. {item.nome}
                  </span>
                  <span className="ml-2 text-[11px] text-slate-400">
                    {item.marketplace}
                  </span>
                </div>
                <div className="font-tabular shrink-0 text-right">
                  <span className="font-semibold text-emerald-400">
                    {item.vendasEstimadas} un.
                  </span>
                  <span className="mx-1.5 text-slate-600">·</span>
                  <span className="font-semibold text-sky-300">
                    {formatBrl(item.faturamentoBruto)}
                  </span>
                </div>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-300"
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function EvolutionHistoryChart({
  history,
}: {
  history: ExecutiveSummaryHistoryPoint[];
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (history.length === 0) {
    return (
      <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-[#334155] p-6 text-center text-xs text-slate-400">
        Sem registros no histórico diário ainda. Salve um snapshot ou aguarde a
        atualização automática horária.
      </div>
    );
  }

  const points = history.slice(-14);
  const w = 540;
  const h = 210;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const maxSales = Math.max(...points.map((p) => p.totalVendasHoje), 1);
  const maxConf = Math.max(...points.map((p) => p.qtdConformes100), 1);
  const yMax = Math.max(maxSales, maxConf, 5);

  const getX = (i: number) =>
    points.length === 1
      ? padL + innerW / 2
      : padL + (i / (points.length - 1)) * innerW;
  const getY = (val: number) => padT + innerH - (val / yMax) * innerH;

  const salesPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.totalVendasHoje)}`)
    .join(' ');
  const confPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(p.qtdConformes100)}`)
    .join(' ');

  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-sky-300">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            Vendas Hoje
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            100% Conformes
          </span>
        </div>
        {hovered && (
          <span className="font-tabular rounded-md border border-[#334155] bg-slate-900/90 px-2 py-0.5 text-[11px] text-slate-200">
            {hovered.dataHora}: {hovered.totalVendasHoje} vendas ·{' '}
            {hovered.qtdConformes100} conformes
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-52 w-full overflow-visible"
        role="img"
        aria-label="Curva histórica de evolução de vendas e anúncios 100% conformes"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const y = padT + innerH - frac * innerH;
          const labelVal = Math.round(frac * yMax);
          return (
            <g key={frac}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="#1E293B"
                strokeDasharray="4 4"
              />
              <text
                x={padL - 6}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[10px]"
              >
                {labelVal}
              </text>
            </g>
          );
        })}

        <path
          d={salesPath}
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={confPath}
          fill="none"
          stroke="#10B981"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, i) => {
          const cx = getX(i);
          const cySales = getY(p.totalVendasHoje);
          const cyConf = getY(p.qtdConformes100);
          const brMatch = p.dataHora.match(/^(\d{2}\/\d{2})\/\d{4}(?:\s+(\d{2}:\d{2}))?/);
          const isoMatch = p.dataHora.match(/^\d{4}-(\d{2})-(\d{2})/);
          const shortLabel = brMatch
            ? `${brMatch[1]}${brMatch[2] && points.length <= 6 ? ` ${brMatch[2]}` : ''}`
            : isoMatch
              ? `${isoMatch[2]}/${isoMatch[1]}`
              : p.dataHora.slice(0, 10);
          return (
            <g
              key={`${p.dataHora}-${i}`}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <circle cx={cx} cy={cySales} r="4.5" fill="#38BDF8" />
              <circle cx={cx} cy={cyConf} r="4.5" fill="#10B981" />
              {(points.length <= 7 || i % 2 === 0 || i === points.length - 1) && (
                <text
                  x={cx}
                  y={h - 10}
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px]"
                >
                  {shortLabel}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function ExecutiveSummaryView({
  usuario,
  summary,
  summaryHistory,
  marketSweeps,
  lastUpdatedBr,
  syncing,
  hasConnectedOAuth = false,
  mlRealMetrics = null,
  mlMetricsLoading = false,
  mlMetricsRefreshing = false,
  mlMetricsPeriod = '30d',
  onChangeMlPeriod,
  onRefreshMlMetrics,
  onOpenListingInRescue,
  onRefresh,
  onOpenAddModal,
  onOptimizeListing,
  onCloneWinner,
}: ExecutiveSummaryViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [winnerDetail, setWinnerDetail] =
    useState<WinningListingSummary | null>(null);

  const winner = summary.anuncioVencedor;
  const periodWinKey = mapPeriodToWindowField(mlMetricsPeriod);

  const findRealMetricsMatch = (url?: string, id?: string, titulo?: string) => {
    const items = mlRealMetrics?.items || [];
    if (items.length === 0) return null;
    const mlb =
      extractMlbIdFromText(url || '') || extractMlbIdFromText(id || '');
    if (mlb) {
      const byId = items.find((it) => it.itemId.toUpperCase() === mlb);
      if (byId) return byId;
    }
    const cleanTitle = String(titulo || '').trim().toLowerCase();
    if (cleanTitle) {
      return (
        items.find((it) => it.titulo.trim().toLowerCase() === cleanTitle) || null
      );
    }
    return null;
  };

  const winnerReal = winner
    ? findRealMetricsMatch(winner.url, winner.id, winner.titulo)
    : null;
  const resumoPeriodo = mlRealMetrics?.resumo?.[periodWinKey];

  return (
    <div className="space-y-6">
      {/* Barra de ações do Resumo Executivo */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
          <span>
            Conta: <strong className="text-slate-200">{usuario}</strong>
            {lastUpdatedBr && (
              <>
                {' '}
                · Última leitura (BRT):{' '}
                <strong className="font-tabular text-slate-300">
                  {lastUpdatedBr}
                </strong>
              </>
            )}
          </span>
          <DataOriginBadge
            origin="leitura_direta"
            detail={hasConnectedOAuth ? 'API Oficial ML' : 'Base Oficial'}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={syncing}
            onClick={() => onRefresh(false)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/75 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-sky-400/60 hover:text-white disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            Atualizar Dados
          </button>
          <button
            type="button"
            disabled={syncing || summary.stats.anunciosAtivos === 0}
            onClick={() => onRefresh(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            Salvar Snapshot do Dia
          </button>
        </div>
      </div>

      {/* Painel de Métricas Reais Oficiais (Visitas + Pedidos Pagos + Conversão) */}
      {hasConnectedOAuth && mlRealMetrics?.hasConnectedOAuth && resumoPeriodo && (
        <section
          aria-label="Métricas Reais Oficiais da Loja Conectada"
          data-testid="executive-real-metrics-strip"
          className="glass-card rounded-2xl border border-emerald-500/35 bg-gradient-to-r from-emerald-950/30 via-slate-900/80 to-sky-950/25 p-4"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-100">
                Desempenho Real da Loja Conectada ({mlMetricsPeriod})
              </span>
              <DataOriginBadge origin="leitura_direta" detail="Visitas & Pedidos Reais" />
            </div>
            {mlRealMetrics.atualizadoEmBr && (
              <span className="text-[11px] text-slate-400">
                Cache 1h · Atualizado em {mlRealMetrics.atualizadoEmBr}
              </span>
            )}
          </div>
          <div className="font-tabular grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3">
              <div className="font-sans text-[11px] text-slate-400">
                Visitas Reais ({mlMetricsPeriod})
              </div>
              <div className="mt-1 text-lg font-bold text-sky-300">
                {resumoPeriodo.visitas.toLocaleString('pt-BR')}
              </div>
            </div>
            <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3">
              <div className="font-sans text-[11px] text-slate-400">
                Unidades Vendidas ({mlMetricsPeriod})
              </div>
              <div className="mt-1 text-lg font-bold text-emerald-400">
                {resumoPeriodo.unidades.toLocaleString('pt-BR')} un.
              </div>
            </div>
            <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3">
              <div className="font-sans text-[11px] text-slate-400">
                Pedidos Pagos ({mlMetricsPeriod})
              </div>
              <div className="mt-1 text-lg font-bold text-slate-100">
                {resumoPeriodo.pedidos.toLocaleString('pt-BR')}
              </div>
            </div>
            <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3">
              <div className="font-sans text-[11px] text-slate-400">
                Faturamento Real ({mlMetricsPeriod})
              </div>
              <div className="mt-1 text-lg font-bold text-emerald-300">
                {formatBrl(resumoPeriodo.faturamento)}
              </div>
            </div>
            <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3">
              <div className="font-sans text-[11px] text-slate-400">
                Conversão Real ({mlMetricsPeriod})
              </div>
              <div className="mt-1 text-lg font-bold text-amber-300">
                {resumoPeriodo.taxaConversaoPct.toFixed(2)}%
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Estado vazio se usuário ainda não cadastrou anúncios */}
      {summary.stats.anunciosAtivos === 0 && (
        <div className="glass-card rounded-2xl border border-dashed border-[#334155] p-10 text-center">
          <Trophy className="mx-auto h-9 w-9 text-sky-400/80" />
          <h2 className="font-display mt-3 text-lg font-bold text-slate-100">
            Nenhum anúncio real cadastrado para @{usuario}
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-400">
            Conecte sua conta do Mercado Livre ou cadastre seus anúncios em{' '}
            <strong className="text-sky-300">Minha Loja</strong> para acompanhar
            visitas exatas, pedidos pagos, Buy Box e o Resumo Executivo sem
            estimativas nos seus próprios produtos.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            <Plus className="h-4 w-4" />
            Cadastrar Anúncio Real
          </button>
        </div>
      )}

      {/* Card Destaque — 🏆 Anúncio Vencedor */}
      {winner && (
        <section
          aria-label="Anúncio Vencedor"
          data-testid="card-anuncio-vencedor"
          className="relative overflow-hidden rounded-2xl border border-emerald-500/45 bg-gradient-to-br from-emerald-950/45 via-slate-900/90 to-slate-950/95 p-6 shadow-[0_14px_40px_rgba(16,185,129,0.14)]"
        >
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300">
                  🏆 Anúncio Vencedor
                </span>
                {(hasConnectedOAuth || winnerReal) && (
                  <DataOriginBadge
                    origin="leitura_direta"
                    detail="Vendas & Visitas Reais"
                  />
                )}
                <span className="rounded-md border border-[#334155] bg-slate-900/80 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                  {winner.marketplace} · {winner.grupoProduto}
                </span>
                {winner.catalogo && (
                  <span className="rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                    Catálogo (Buy Box)
                  </span>
                )}
                {winner.full && (
                  <span className="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                    Envio FULL
                  </span>
                )}
              </div>

              <h2 className="font-display text-xl font-bold text-slate-50">
                {winner.titulo}
              </h2>

              <div className="font-tabular flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-300">
                <span>
                  Preço:{' '}
                  <strong className="text-slate-50">
                    {formatBrl(winner.preco)}
                  </strong>
                </span>
                {winnerReal && (
                  <>
                    <span>
                      Visitas ({mlMetricsPeriod}):{' '}
                      <strong className="text-sky-300">
                        {winnerReal.janelas[periodWinKey].visitas.toLocaleString(
                          'pt-BR'
                        )}
                      </strong>
                    </span>
                    <span>
                      Conversão ({mlMetricsPeriod}):{' '}
                      <strong className="text-amber-300">
                        {winnerReal.janelas[
                          periodWinKey
                        ].taxaConversaoPct.toFixed(2)}
                        %
                      </strong>
                    </span>
                  </>
                )}
                <span>
                  Vendas 24h:{' '}
                  <strong className="text-emerald-400">
                    {winnerReal
                      ? winnerReal.janelas.h24.unidades
                      : winner.vendasHoje}{' '}
                    un.
                  </strong>
                </span>
                <span>
                  Faturamento:{' '}
                  <strong className="text-sky-300">
                    {formatBrl(winner.faturamentoHoje)}
                  </strong>
                </span>
                <span>
                  Lucro Líquido:{' '}
                  <strong className="text-emerald-300">
                    {formatBrl(winner.lucroLiquidoHoje)}
                  </strong>{' '}
                  ({winner.margemPct.toFixed(1)}%)
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setWinnerDetail(winner)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#334155] bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-100 transition hover:border-emerald-400/60 hover:text-white whitespace-nowrap"
              >
                <Eye className="h-4 w-4 text-emerald-400" />
                Ver Detalhes
              </button>
              <button
                type="button"
                onClick={() =>
                  onCloneWinner({
                    produto: winner.titulo,
                    beneficio: `Estrutura vencedora · Margem ${winner.margemPct.toFixed(
                      1
                    )}% · ${winner.marketplace}`,
                    url: winner.url,
                  })
                }
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 whitespace-nowrap"
              >
                <Copy className="h-4 w-4" />
                Clonar Estrutura
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Ranking Horário Atualizado a Cada 1h + Histórico de Compras */}
      {hasConnectedOAuth && (
        <HourlyRankingsPanel
          metrics={mlRealMetrics}
          loading={mlMetricsLoading}
          refreshing={mlMetricsRefreshing}
          periodo={mlMetricsPeriod}
          onChangePeriodo={(p) => onChangeMlPeriod?.(p)}
          onManualRefresh={() => onRefreshMlMetrics?.()}
          onOpenInRescue={onOpenListingInRescue}
          compactLimit={6}
        />
      )}

      {/* Gráficos Executivos Interativos (Dark Mode) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="glass-card rounded-2xl p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-semibold text-slate-100">
                  Ranking Visual dos Top Concorrentes
                </h3>
                <DataOriginBadge origin="estimativa" detail="Concorrência Externa" />
              </div>
              <p className="text-xs text-slate-400">
                Estimativa de faturamento bruto consolidado por loja concorrente
              </p>
            </div>
            <TrendingUp className="h-4 w-4 text-sky-400" />
          </div>
          <CompetitorRankingChart data={summary.topConcorrentes} />
        </div>

        <div className="glass-card rounded-2xl p-5 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-semibold text-slate-100">
                  Curva Histórica de Evolução
                </h3>
                <DataOriginBadge origin="leitura_direta" detail="Histórico Diário" />
              </div>
              <p className="text-xs text-slate-400">
                Evolução contínua das vendas da sua operação e anúncios 100% conformes
              </p>
            </div>
            <Award className="h-4 w-4 text-emerald-400" />
          </div>
          <EvolutionHistoryChart history={summaryHistory} />
        </div>
      </div>

      {/* Auditoria Automática dos Meus Anúncios com Framer Motion */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Bloco 🟢 Meus Anúncios 100% Conformes */}
        <section
          aria-label="Meus Anúncios 100% Conformes"
          data-testid="bloco-conformes-100"
          className="glass-card rounded-2xl border border-emerald-500/30 p-5 lg:col-span-6"
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#334155]/70 pb-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                🟢 Meus Anúncios 100% Conformes
              </h3>
            </div>
            <span className="font-tabular rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
              {summary.conformes100.length}
            </span>
          </div>

          {summary.conformes100.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#334155] p-6 text-center text-xs text-slate-400">
              Nenhum anúncio atingiu todos os critérios simultâneos (Catálogo
              ativo, preço competitivo, envio Full e vendas recorrentes).
            </div>
          ) : (
            <div className="space-y-3">
              {summary.conformes100.map((item: AuditedListing, idx: number) => {
                const realMatch = findRealMetricsMatch(item.url, item.id, item.titulo);
                const realWin = realMatch?.janelas[periodWinKey];
                return (
                <motion.article
                  key={item.id}
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 12 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.28,
                    delay: prefersReducedMotion ? 0 : Math.min(idx * 0.05, 0.25),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                  className="rounded-xl border border-emerald-500/35 bg-slate-900/75 p-4 transition-colors hover:border-emerald-400/70"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-400">
                        <span>{item.marketplace} · {item.grupoProduto}</span>
                        {(hasConnectedOAuth || realMatch) && (
                          <DataOriginBadge origin="leitura_direta" detail="API Oficial ML" />
                        )}
                      </div>
                      <h4 className="mt-0.5 text-sm font-semibold text-slate-100">
                        {item.titulo}
                      </h4>
                    </div>

                    <motion.span
                      initial={
                        prefersReducedMotion ? false : { scale: 0.9, opacity: 0 }
                      }
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.25, delay: 0.08 }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.22)] whitespace-nowrap"
                    >
                      <Sparkles className="h-3 w-3" />
                      100% Conforme
                    </motion.span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="font-tabular flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                      <span>
                        Preço:{' '}
                        <strong className="text-sky-300">
                          {formatBrl(item.preco)}
                        </strong>
                      </span>
                      {realWin && (
                        <>
                          <span>
                            Visitas ({mlMetricsPeriod}):{' '}
                            <strong className="text-sky-300">
                              {realWin.visitas.toLocaleString('pt-BR')}
                            </strong>
                          </span>
                          <span>
                            Conversão:{' '}
                            <strong className="text-amber-300">
                              {realWin.taxaConversaoPct.toFixed(2)}%
                            </strong>
                          </span>
                        </>
                      )}
                      <span>
                        Vendas 24h:{' '}
                        <strong className="text-emerald-400">
                          {realMatch ? realMatch.janelas.h24.unidades : item.vendasHoje} un.
                        </strong>
                      </span>
                      <span>
                        Lucro:{' '}
                        <strong className="text-emerald-300">
                          {formatBrl(item.lucroLiquidoHoje)}
                        </strong>
                      </span>
                      <span>Catálogo + FULL ativos</span>
                    </div>
                    {realMatch && (
                      <PurchaseHistorySparkline
                        historicoDiario={realMatch.historicoDiario}
                        historicoHorario={realMatch.historicoHorario}
                        horarioPico={realMatch.horarioPico}
                      />
                    )}
                  </div>
                </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* Bloco 🟠 Meus Anúncios para Melhorar */}
        <section
          aria-label="Meus Anúncios para Melhorar"
          data-testid="bloco-para-melhorar"
          className="glass-card rounded-2xl border border-amber-500/35 p-5 lg:col-span-6"
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#334155]/70 pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-400" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                🟠 Meus Anúncios para Melhorar
              </h3>
            </div>
            <span className="font-tabular rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300">
              {summary.paraMelhorar.length}
            </span>
          </div>

          {summary.paraMelhorar.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#334155] p-6 text-center text-xs text-slate-400">
              {summary.stats.anunciosAtivos === 0
                ? 'Sem anúncios ativos para auditar.'
                : 'Excelente! Todos os seus anúncios ativos estão 100% conformes.'}
            </div>
          ) : (
            <div className="space-y-3">
              {summary.paraMelhorar.map((item: AuditedListing, idx: number) => {
                const realMatch = findRealMetricsMatch(item.url, item.id, item.titulo);
                const realWin = realMatch?.janelas[periodWinKey];
                return (
                <motion.article
                  key={item.id}
                  initial={
                    prefersReducedMotion ? false : { opacity: 0, y: 12 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.28,
                    delay: prefersReducedMotion ? 0 : Math.min(idx * 0.05, 0.25),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                  className="rounded-xl border border-amber-500/35 bg-slate-900/75 p-4 transition-colors hover:border-amber-400/70"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-400">
                        <span>{item.marketplace} · {item.grupoProduto}</span>
                        {(hasConnectedOAuth || realMatch) && (
                          <DataOriginBadge origin="leitura_direta" detail="API Oficial ML" />
                        )}
                      </div>
                      <h4 className="mt-0.5 text-sm font-semibold text-slate-100">
                        {item.titulo}
                      </h4>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {item.motivosFalha.map((motivo, mIdx) => (
                          <span
                            key={mIdx}
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                              motivo.includes('Perdeu Catálogo') ||
                              motivo.includes('Estoque zerado')
                                ? 'border-rose-500/45 bg-rose-500/15 text-rose-300'
                                : 'border-amber-500/45 bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {motivo}
                          </span>
                        ))}
                      </div>
                    </div>

                    <motion.button
                      type="button"
                      whileHover={
                        prefersReducedMotion ? undefined : { scale: 1.03 }
                      }
                      whileTap={
                        prefersReducedMotion ? undefined : { scale: 0.97 }
                      }
                      onClick={() =>
                        onOptimizeListing({
                          titulo: item.titulo,
                          preco: item.preco,
                          vendas: realMatch
                            ? realMatch.janelas.d30.unidades
                            : item.vendasHoje,
                          motivoPrincipal: item.motivosFalha.join(' | '),
                          url: realMatch?.url || item.url,
                          itemId:
                            realMatch?.itemId ||
                            extractMlbIdFromText(item.url) ||
                            undefined,
                        })
                      }
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.2)] transition hover:bg-amber-300 whitespace-nowrap"
                    >
                      ⚡ Otimizar Agora
                    </motion.button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="font-tabular flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span>
                        Meu Preço:{' '}
                        <strong className="text-slate-200">
                          {formatBrl(item.preco)}
                        </strong>
                      </span>
                      {realWin && (
                        <>
                          <span>
                            Visitas ({mlMetricsPeriod}):{' '}
                            <strong className="text-sky-300">
                              {realWin.visitas.toLocaleString('pt-BR')}
                            </strong>
                          </span>
                          <span>
                            Conversão:{' '}
                            <strong className="text-amber-300">
                              {realWin.taxaConversaoPct.toFixed(2)}%
                            </strong>
                          </span>
                        </>
                      )}
                      {item.precoMedioConcorrentes > 0 && (
                        <span>
                          Média Conc.:{' '}
                          <strong className="text-sky-300">
                            {formatBrl(item.precoMedioConcorrentes)}
                          </strong>
                        </span>
                      )}
                      <span>
                        Vendas 24h:{' '}
                        <strong className="text-slate-200">
                          {realMatch ? realMatch.janelas.h24.unidades : item.vendasHoje} un.
                        </strong>
                      </span>
                      <span>
                        Estoque:{' '}
                        <strong className="text-slate-200">
                          {item.estoqueAtual} un.
                        </strong>
                      </span>
                    </div>
                    {realMatch && (
                      <PurchaseHistorySparkline
                        historicoDiario={realMatch.historicoDiario}
                        historicoHorario={realMatch.historicoHorario}
                        horarioPico={realMatch.horarioPico}
                      />
                    )}
                  </div>
                </motion.article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Resumo da Varredura de Mercado */}
      {marketSweeps.length > 0 && (
        <section
          aria-label="Varredura Horária de Mercado"
          className="glass-card rounded-2xl p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-base font-semibold text-slate-100">
                  Última Varredura Real de Mercado (.com.br)
                </h3>
                <DataOriginBadge origin="leitura_direta" detail="Monitoramento de Mercado" />
              </div>
              <p className="text-xs text-slate-400">
                Faixas reais de preço e penetração de Catálogo registradas nas coletas de mercado
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#334155] text-slate-400">
                  <th className="py-2.5 pr-3 font-semibold">Termo / Grupo</th>
                  <th className="px-3 py-2.5 font-semibold">Marketplace</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Mín. Mercado</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Médio Mercado</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Máx. Mercado</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Analisados</th>
                  <th className="pl-3 py-2.5 text-right font-semibold">% Catálogo</th>
                </tr>
              </thead>
              <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                {marketSweeps.slice(-10).reverse().map((row, idx) => (
                  <tr key={`${row.termoOuGrupo}-${row.dataHora}-${idx}`}>
                    <td className="py-2.5 pr-3 font-sans font-semibold text-slate-100">
                      {row.termoOuGrupo}
                      <div className="font-tabular text-[10px] font-normal text-slate-500">
                        {row.dataHora}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-sans text-slate-300">
                      {row.marketplace}
                    </td>
                    <td className="px-3 py-2.5 text-right text-emerald-400">
                      {formatBrl(row.precoMin)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-sky-300">
                      {formatBrl(row.precoMed)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-amber-300">
                      {formatBrl(row.precoMax)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {row.totalAnunciosAnalisados}
                    </td>
                    <td className="pl-3 py-2.5 text-right font-semibold text-sky-300">
                      {row.pctCatalogo.toFixed(1)}% ({row.qtdLojasCatalogo})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Modal de Detalhes do Anúncio Vencedor */}
      {winnerDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="winner-modal-title"
        >
          <div className="glass-card w-full max-w-lg rounded-2xl border border-emerald-500/40 p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#334155] pb-3.5">
              <div>
                <div className="text-xs font-bold text-emerald-400">
                  🏆 Detalhes do Anúncio Vencedor
                </div>
                <h3
                  id="winner-modal-title"
                  className="font-display mt-1 text-lg font-bold text-slate-50"
                >
                  {winnerDetail.titulo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWinnerDetail(null)}
                aria-label="Fechar detalhes"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="font-tabular mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                <span className="font-sans text-slate-400">Vendas Hoje</span>
                <div className="mt-1 text-base font-bold text-emerald-400">
                  {winnerDetail.vendasHoje} un.
                </div>
              </div>
              <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                <span className="font-sans text-slate-400">Lucro Líquido Real</span>
                <div className="mt-1 text-base font-bold text-emerald-300">
                  {formatBrl(winnerDetail.lucroLiquidoHoje)}
                </div>
              </div>
              <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                <span className="font-sans text-slate-400">Faturamento</span>
                <div className="mt-1 text-base font-bold text-sky-300">
                  {formatBrl(winnerDetail.faturamentoHoje)}
                </div>
              </div>
              <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                <span className="font-sans text-slate-400">Margem / Nota</span>
                <div className="mt-1 text-base font-bold text-slate-100">
                  {winnerDetail.margemPct.toFixed(1)}% · {winnerDetail.nota.toFixed(1)} ★
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              {winnerDetail.url ? (
                <a
                  href={winnerDetail.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Abrir anúncio no marketplace (.com.br)
                </a>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setWinnerDetail(null)}
                className="min-h-[38px] rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
