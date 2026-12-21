import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AnimatedMetricNumber } from './MyStoreStatsBar';
import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Eye,
  ExternalLink,
  ImageOff,
  Loader2,
  MousePointerClick,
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
  sanitizeBrasiliaTimestampLabel,
  type AuditedListing,
  type CompetitorRankingBar,
  type ExecutiveSummaryData,
  type ExecutiveSummaryHistoryPoint,
  type MarketSweepSummaryRow,
  type ModuleId,
  type WinningListingSummary,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import { ReputationAndActionCenter } from './ReputationAndActionCenter';
import {
  HourlyRankingsPanel,
  PurchaseHistorySparkline,
} from './HourlyRankingsPanel';
import {
  extractMlbIdFromText,
  mapPeriodToWindowField,
  type MlDashboardPeriodKey,
  type MlItemRealMetrics,
  type MlMetricsPeriodKey,
  type MlPeriodDailySeriesPoint,
  type MlPeriodWinningListing,
  type MlRealMetricsResponse,
  type MlResumoPeriodoResponse,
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
  selectedAccountId?: string;
  mlResumoPeriodo?: MlResumoPeriodoResponse | null;
  mlResumoLoading?: boolean;
  mlResumoError?: string;
  dashboardPeriod?: MlDashboardPeriodKey;
  onChangeDashboardPeriod?: (p: MlDashboardPeriodKey) => void;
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
  authToken?: string;
  actionRefreshSignal?: number;
  onNavigateModule?: (moduleId: ModuleId) => void;
}

function ProductThumbnail({
  src,
  alt,
  sizeClass = 'h-14 w-14',
}: {
  src?: string;
  alt: string;
  sizeClass?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-xl border border-[#334155] bg-slate-900/90 text-slate-500`}
        aria-hidden="true"
      >
        <ImageOff className="h-5 w-5" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 rounded-xl border border-[#334155] bg-white/95 object-contain p-1`}
    />
  );
}

function RealPeriodSalesVisitsChart({
  series,
  loading,
  errorMessage,
}: {
  series: MlPeriodDailySeriesPoint[];
  loading: boolean;
  errorMessage?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [metricView, setMetricView] = useState<'ambos' | 'faturamento' | 'unidades'>('ambos');

  if (loading && series.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center gap-2 rounded-xl border border-[#334155] bg-slate-900/40 text-xs text-slate-300">
        <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
        Carregando série diária real de vendas e visitas...
      </div>
    );
  }

  if (errorMessage && series.length === 0) {
    return (
      <div
        data-testid="painel-chart-error-empty"
        className="flex h-64 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/10 p-6 text-center text-xs text-rose-200"
      >
        Falha ao carregar pedidos reais em GET /orders/search: {errorMessage}
      </div>
    );
  }

  if (series.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#334155] p-6 text-center text-xs text-slate-400">
        Conecte uma conta oficial do Mercado Livre e sincronize para visualizar a série diária real de Vendas (R$ e un.), Visitas Reais e Cliques.
      </div>
    );
  }

  const w = 720;
  const h = 255;
  const padL = 48;
  const padR = 46;
  const padT = 22;
  const padB = 36;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const maxRev = Math.max(...series.map((d) => d.faturamento), 1);
  const maxUnits = Math.max(...series.map((d) => d.unidades), 1);
  const maxVisits = Math.max(...series.map((d) => Math.max(d.visitas, d.cliques)), 1);

  const stepW = innerW / Math.max(1, series.length);
  const barW = Math.max(8, Math.min(28, stepW * 0.56));
  const getXCenter = (i: number) =>
    series.length === 1
      ? padL + innerW / 2
      : padL + i * stepW + stepW / 2;

  const getRevY = (v: number) => padT + innerH - (v / maxRev) * innerH;
  const getUnitsY = (u: number) => padT + innerH - (u / maxUnits) * innerH;
  const getVisitsY = (vis: number) => padT + innerH - (vis / maxVisits) * innerH;

  const visitsPath = series
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getXCenter(i)} ${getVisitsY(d.visitas)}`)
    .join(' ');
  const clicksPath = series
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getXCenter(i)} ${getVisitsY(d.cliques)}`)
    .join(' ');

  const hovered = hoveredIdx !== null ? series[hoveredIdx] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            {metricView === 'unidades' ? 'Unidades Vendidas (un.)' : 'Vendas Pagas (R$)'}
          </span>
          <span className="inline-flex items-center gap-1.5 text-sky-300">
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            Visitas Reais
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Cliques Reais
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[#334155] bg-slate-900/75 p-0.5 text-[11px]">
          {(['ambos', 'faturamento', 'unidades'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setMetricView(mode)}
              className={`rounded-md px-2.5 py-1 font-semibold transition whitespace-nowrap ${
                metricView === mode
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {mode === 'ambos'
                ? 'R$ + Visitas'
                : mode === 'faturamento'
                  ? 'Só Faturamento'
                  : 'Unidades + Visitas'}
            </button>
          ))}
        </div>
      </div>

      {hovered ? (
        <div
          data-testid="painel-chart-hover-tooltip"
          className="font-tabular flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-400/40 bg-slate-900/90 px-3.5 py-2 text-xs"
        >
          <span className="font-sans font-bold text-slate-100">
            📅 {hovered.dataBr}
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              Vendas: <strong className="text-emerald-400">{formatBrl(hovered.faturamento)}</strong>
            </span>
            <span>
              Unidades: <strong className="text-emerald-300">{hovered.unidades} un.</strong> ({hovered.pedidos} ped.)
            </span>
            <span>
              Visitas: <strong className="text-sky-300">{hovered.visitas.toLocaleString('pt-BR')}</strong>
            </span>
            <span>
              Cliques: <strong className="text-amber-300">{hovered.cliques.toLocaleString('pt-BR')}</strong>
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#334155]/60 bg-slate-900/40 px-3.5 py-2 text-[11px] text-slate-400">
          Passe o mouse sobre qualquer dia do gráfico para inspecionar Faturamento (R$), Unidades Vendidas, Visitas Reais e Cliques exatos.
        </div>
      )}

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-64 w-full overflow-visible"
        role="img"
        aria-label="Gráfico interativo de Vendas reais, Visitas reais e Cliques por dia"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const y = padT + innerH - frac * innerH;
          const leftVal =
            metricView === 'unidades'
              ? Math.round(frac * maxUnits)
              : Math.round(frac * maxRev);
          const rightVal = Math.round(frac * maxVisits);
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
                className="fill-emerald-400/80 text-[10px]"
              >
                {metricView === 'unidades' ? `${leftVal}u` : `R$${leftVal}`}
              </text>
              {metricView !== 'faturamento' && (
                <text
                  x={w - padR + 6}
                  y={y + 4}
                  textAnchor="start"
                  className="fill-sky-400/80 text-[10px]"
                >
                  {rightVal}v
                </text>
              )}
            </g>
          );
        })}

        {series.map((d, i) => {
          const cx = getXCenter(i);
          const primaryVal = metricView === 'unidades' ? d.unidades : d.faturamento;
          const barTop =
            metricView === 'unidades' ? getUnitsY(primaryVal) : getRevY(primaryVal);
          const barH =
            primaryVal > 0 ? Math.max(2, padT + innerH - barTop) : 0;
          const isHov = hoveredIdx === i;
          return (
            <g
              key={d.dateKeyBr}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={cx - stepW / 2}
                y={padT}
                width={stepW}
                height={innerH}
                fill={isHov ? 'rgba(56, 189, 248, 0.08)' : 'transparent'}
                rx={4}
              />
              {barH > 0 && (
                <rect
                  x={cx - barW / 2}
                  y={barTop}
                  width={barW}
                  height={barH}
                  rx={4}
                  fill={isHov ? '#34D399' : '#10B981'}
                />
              )}
              {(series.length <= 8 ||
                i === 0 ||
                i === series.length - 1 ||
                i % Math.ceil(series.length / 7) === 0) && (
                <text
                  x={cx}
                  y={h - 10}
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px]"
                >
                  {d.dataBr.slice(0, 5)}
                </text>
              )}
            </g>
          );
        })}

        {metricView !== 'faturamento' && series.length > 1 && (
          <>
            <path
              d={visitsPath}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none"
            />
            <path
              d={clicksPath}
              fill="none"
              stroke="#FBBF24"
              strokeWidth="1.6"
              strokeDasharray="4 3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none"
            />
          </>
        )}

        {metricView !== 'faturamento' &&
          series.map((d, i) => {
            const cx = getXCenter(i);
            const cyV = getVisitsY(d.visitas);
            const isHov = hoveredIdx === i;
            return (
              <circle
                key={`pt-${d.dateKeyBr}`}
                cx={cx}
                cy={cyV}
                r={isHov ? 5 : 3.2}
                fill="#38BDF8"
                stroke="#0F172A"
                strokeWidth="1.5"
                className="pointer-events-none"
              />
            );
          })}
      </svg>
    </div>
  );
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
        atualização automática.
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
  selectedAccountId = '',
  mlResumoPeriodo = null,
  mlResumoLoading = false,
  mlResumoError = '',
  dashboardPeriod = '30d',
  onChangeDashboardPeriod,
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
  authToken = '',
  actionRefreshSignal = 0,
  onNavigateModule,
}: ExecutiveSummaryViewProps) {
  const prefersReducedMotion = useReducedMotion();
  const [execTab, setExecTab] = useState<'painel' | 'auditoria'>('painel');
  const [winnerDetail, setWinnerDetail] =
    useState<WinningListingSummary | null>(null);
  const [realWinnerDetail, setRealWinnerDetail] =
    useState<MlPeriodWinningListing | null>(null);

  const periodWinKey = mapPeriodToWindowField(mlMetricsPeriod);
  const winner = summary.anuncioVencedor;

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

  const resumoWindowKey: 'h24' | 'd7' | 'd15' | 'd30' =
    dashboardPeriod === 'hoje'
      ? 'h24'
      : dashboardPeriod === '7d'
        ? 'd7'
        : dashboardPeriod === '15d'
          ? 'd15'
          : 'd30';

  const resumoMatchesPeriod = Boolean(
    hasConnectedOAuth &&
      mlResumoPeriodo?.ok &&
      mlResumoPeriodo.hasConnectedOAuth &&
      (dashboardPeriod === 'custom'
        ? mlResumoPeriodo.periodo === 'custom'
        : mlResumoPeriodo.periodo === dashboardPeriod)
  );

  const directResumoWindow =
    hasConnectedOAuth && !mlResumoError && dashboardPeriod !== 'custom'
      ? mlRealMetrics?.resumo?.[resumoWindowKey] ?? null
      : null;

  const periodTotais = mlResumoError
    ? undefined
    : resumoMatchesPeriod
      ? mlResumoPeriodo!.totais
      : directResumoWindow
        ? {
            faturamento: directResumoWindow.faturamento,
            pedidosPagos: directResumoWindow.pedidos,
            unidadesVendidas: directResumoWindow.unidades,
            ticketMedio:
              directResumoWindow.pedidos > 0
                ? Number((directResumoWindow.faturamento / directResumoWindow.pedidos).toFixed(2))
                : 0,
            visitas: directResumoWindow.visitas,
            cliques: directResumoWindow.visitas,
            taxaConversaoPct: directResumoWindow.taxaConversaoPct,
            lucroLiquidoReal: null,
            faturamentoComCusto: 0,
            itensComCusto: 0,
            totalItensComVenda: directResumoWindow.unidades > 0 ? 1 : 0,
            anunciosAtivos: mlRealMetrics?.resumo?.totalAnuncios ?? 0,
            pctFull: 0,
            pctCatalogo: 0,
          }
        : undefined;

  const fallbackWinningFromRealMetrics = useMemo<MlPeriodWinningListing | null>(() => {
    if (!hasConnectedOAuth || Boolean(mlResumoError) || dashboardPeriod === 'custom') return null;
    const candidates = (mlRealMetrics?.items || [])
      .filter((it) => (it.janelas[resumoWindowKey]?.unidades || 0) > 0)
      .sort(
        (a, b) =>
          (b.janelas[resumoWindowKey]?.unidades || 0) -
            (a.janelas[resumoWindowKey]?.unidades || 0) ||
          (b.janelas[resumoWindowKey]?.faturamento || 0) -
            (a.janelas[resumoWindowKey]?.faturamento || 0)
      );
    const best = candidates[0];
    if (!best) return null;
    const win = best.janelas[resumoWindowKey];
    return {
      itemId: best.itemId,
      contaId: best.contaId,
      nomeConta: best.nomeConta,
      sellerId: best.sellerId,
      sellerSku: best.sellerSku,
      titulo: best.titulo,
      url: best.url,
      thumbnail: best.thumbnail || '',
      preco: best.preco,
      estoqueAtual: best.estoqueAtual,
      visitas: win.visitas,
      cliques: win.visitas,
      unidadesVendidas: win.unidades,
      pedidosPagos: win.pedidos,
      faturamento: win.faturamento,
      taxaConversaoPct: win.taxaConversaoPct,
      custo_real: best.custo_real ?? null,
      lucro_liquido: best.lucro_liquido ?? null,
      margem_real: best.margem_real ?? null,
      status_custo: best.status_custo === 'Com Custo' ? 'Com Custo' : 'Sem Custo',
      origemDados: 'leitura_direta',
      seloOrigem: '🟢 Leitura Direta',
    };
  }, [hasConnectedOAuth, mlResumoError, dashboardPeriod, mlRealMetrics?.items, resumoWindowKey]);

  const strictWinningListing = mlResumoError
    ? null
    : resumoMatchesPeriod
      ? mlResumoPeriodo!.anuncioVencedorReal || fallbackWinningFromRealMetrics
      : fallbackWinningFromRealMetrics;

  const displayedUpdatedBr =
    sanitizeBrasiliaTimestampLabel(mlResumoPeriodo?.atualizadoEmBr) ||
    sanitizeBrasiliaTimestampLabel(mlRealMetrics?.atualizadoEmBr) ||
    sanitizeBrasiliaTimestampLabel(lastUpdatedBr);

  const activePeriodLabel =
    dashboardPeriod === 'custom' &&
    mlResumoPeriodo?.dateFrom &&
    mlResumoPeriodo?.dateTo
      ? `${mlResumoPeriodo.dateFrom.slice(8, 10)}/${mlResumoPeriodo.dateFrom.slice(5, 7)}–${mlResumoPeriodo.dateTo.slice(8, 10)}/${mlResumoPeriodo.dateTo.slice(5, 7)}`
      : dashboardPeriod === 'hoje'
        ? 'Hoje'
        : dashboardPeriod === '7d'
          ? '7d'
          : dashboardPeriod === '15d'
            ? '15d'
            : dashboardPeriod === 'custom'
              ? 'Customizado'
              : '30d';

  const transitionToken = `${selectedAccountId ?? ''}::${mlResumoPeriodo?.contaId ?? ''}::${activePeriodLabel}`;
  const prevTransitionTokenRef = useRef<string>(transitionToken);
  const [fadeActive, setFadeActive] = useState(false);

  useEffect(() => {
    if (prevTransitionTokenRef.current === transitionToken) {
      return;
    }
    prevTransitionTokenRef.current = transitionToken;

    let rafId: number | null = null;
    setFadeActive(false);
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(() => {
        setFadeActive(true);
      });
    } else {
      setFadeActive(true);
    }

    const timer = window.setTimeout(() => {
      setFadeActive(false);
    }, 340);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
    };
  }, [transitionToken]);

  return (
    <div className="space-y-6">
      {/* Sub-abas internas: Painel vs Auditoria & Histórico */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Guias do Resumo Executivo"
          className="flex items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/75 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={execTab === 'painel'}
            onClick={() => setExecTab('painel')}
            data-testid="exec-tab-painel"
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              execTab === 'painel'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Painel
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={execTab === 'auditoria'}
            onClick={() => setExecTab('auditoria')}
            data-testid="exec-tab-auditoria"
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              execTab === 'auditoria'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            Auditoria & Histórico
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
          <span>
            Conta: <strong className="text-slate-200">{usuario}</strong>
            {displayedUpdatedBr && (
              <>
                {' '}
                · Atualizado (BRT):{' '}
                <strong
                  data-testid="exec-atualizado-em-br"
                  className="font-tabular text-slate-300"
                >
                  {displayedUpdatedBr}
                </strong>
              </>
            )}
          </span>
          <DataOriginBadge
            origin="leitura_direta"
            detail={hasConnectedOAuth ? 'Polling 5 min · ML' : 'Base Oficial'}
          />
          <button
            type="button"
            disabled={syncing || mlResumoLoading}
            onClick={() => {
              onRefresh(false);
              onRefreshMlMetrics?.();
            }}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20 disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                syncing || mlResumoLoading ? 'animate-spin' : ''
              }`}
            />
            🔄 Sincronizar
          </button>
        </div>
      </div>

      {/* ======================== GUIA PAINEL ======================== */}
      {execTab === 'painel' && (
        <div className="space-y-6">
          <ReputationAndActionCenter
            authToken={authToken}
            selectedAccountId={selectedAccountId}
            hasConnectedOAuth={hasConnectedOAuth}
            refreshSignal={actionRefreshSignal}
            onNavigateModule={onNavigateModule}
          />

          {/* Painel de Vendas (R$ e un.), Visitas Reais e Cliques com Filtro de Período */}
          <section
            aria-label="Painel de Vendas, Visitas e Cliques Reais"
            data-testid="exec-painel-vendas-visitas"
            className="glass-card rounded-2xl border border-[#334155] p-5"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-base font-bold text-slate-100">
                    Painel de Vendas Reais, Visitas & Cliques ({activePeriodLabel})
                  </h2>
                  <DataOriginBadge
                    origin="leitura_direta"
                    detail="Pedidos Pagos + /items/visits"
                  />
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  {hasConnectedOAuth && mlResumoPeriodo?.nomeConta
                    ? `Leitura exclusiva da conta ${mlResumoPeriodo.nomeConta} com atualização automática a cada 5 minutos.`
                    : 'Conecte sua conta do Mercado Livre para acompanhar faturamento real, pedidos pagos, visitas e cliques diários.'}
                </p>
              </div>

              <div
                className="flex flex-wrap items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/80 p-1"
                role="group"
                aria-label="Filtro de período do Painel"
              >
                {(
                  [
                    { id: 'hoje', label: 'Hoje' },
                    { id: '7d', label: '7d' },
                    { id: '15d', label: '15d' },
                    { id: '30d', label: '30d' },
                  ] as Array<{ id: MlDashboardPeriodKey; label: string }>
                ).map((opt) => {
                  const active = dashboardPeriod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeDashboardPeriod?.(opt.id)}
                      data-testid={`painel-period-${opt.id}`}
                      className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-bold transition whitespace-nowrap ${
                        active
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
                {dashboardPeriod === 'custom' && (
                  <span className="inline-flex min-h-[32px] items-center rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 text-xs font-bold text-emerald-300 whitespace-nowrap">
                    {activePeriodLabel}
                  </span>
                )}
              </div>
            </div>

            {/* Erro real de /orders/search */}
            {hasConnectedOAuth && mlResumoError && (
              <div
                role="alert"
                data-testid="painel-orders-error"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/45 bg-rose-500/10 p-3.5 text-xs text-rose-200"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <div>
                  <strong className="font-bold text-rose-100">
                    Erro real na consulta de pedidos (GET /orders/search):
                  </strong>{' '}
                  {mlResumoError}
                </div>
              </div>
            )}

            {/* KPIs do Período */}
            {hasConnectedOAuth && !mlResumoError && periodTotais && (
              <div
                onAnimationEnd={() => setFadeActive(false)}
                className={`font-tabular mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 transition-opacity duration-200 ${
                  mlResumoLoading ? 'opacity-75' : 'opacity-100'
                } ${fadeActive ? 'stats-bar-fade-enter' : ''}`}
              >
                <div className="stat-card-interactive rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3">
                  <div className="font-sans text-[11px] text-slate-400">
                    Faturamento ({activePeriodLabel})
                  </div>
                  <div className="mt-1 text-base font-bold text-emerald-300">
                    <AnimatedMetricNumber
                      value={periodTotais.faturamento}
                      format={formatBrl}
                    />
                  </div>
                </div>
                <div className="stat-card-interactive rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3">
                  <div className="font-sans text-[11px] text-slate-400">
                    Pedidos Pagos
                  </div>
                  <div className="mt-1 text-base font-bold text-slate-100">
                    <AnimatedMetricNumber
                      value={periodTotais.pedidosPagos}
                      format={(n) => Math.round(n).toLocaleString('pt-BR')}
                    />
                  </div>
                </div>
                <div className="stat-card-interactive rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3">
                  <div className="font-sans text-[11px] text-slate-400">
                    Unidades Vendidas
                  </div>
                  <div className="mt-1 text-base font-bold text-emerald-400">
                    <AnimatedMetricNumber
                      value={periodTotais.unidadesVendidas}
                      format={(n) => `${Math.round(n).toLocaleString('pt-BR')} un.`}
                    />
                  </div>
                </div>
                <div className="stat-card-interactive rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3">
                  <div className="font-sans text-[11px] text-slate-400">
                    Visitas / Cliques
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-base font-bold text-sky-300">
                    <MousePointerClick className="h-3.5 w-3.5 shrink-0" />
                    <AnimatedMetricNumber
                      value={periodTotais.visitas}
                      format={(n) => Math.round(n).toLocaleString('pt-BR')}
                    />
                  </div>
                </div>
                <div className="stat-card-interactive rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3">
                  <div className="font-sans text-[11px] text-slate-400">
                    Conversão Real
                  </div>
                  <div className="mt-1 text-base font-bold text-amber-300">
                    <AnimatedMetricNumber
                      value={periodTotais.taxaConversaoPct}
                      format={(n) => `${n.toFixed(2)}%`}
                    />
                  </div>
                </div>
                <div className="stat-card-interactive rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3">
                  <div className="font-sans text-[11px] text-slate-400">
                    Ticket Médio
                  </div>
                  <div className="mt-1 text-base font-bold text-slate-100">
                    <AnimatedMetricNumber
                      value={periodTotais.ticketMedio}
                      format={formatBrl}
                    />
                  </div>
                </div>
              </div>
            )}

            <RealPeriodSalesVisitsChart
              series={mlResumoError ? [] : mlResumoPeriodo?.serieDiaria || []}
              loading={mlResumoLoading}
              errorMessage={mlResumoError}
            />
          </section>

          {/* Card Anúncio Vencedor Real (apenas cruzamento real do período) */}
          {hasConnectedOAuth ? (
            strictWinningListing ? (
              <section
                aria-label="Anúncio Vencedor Real"
                data-testid="card-anuncio-vencedor"
                className="listing-card-interactive relative overflow-hidden rounded-2xl border border-emerald-500/45 bg-gradient-to-br from-emerald-950/45 via-slate-900/90 to-slate-950/95 p-6 shadow-[0_14px_40px_rgba(16,185,129,0.14)]"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-4">
                    <ProductThumbnail
                      src={strictWinningListing.thumbnail}
                      alt={strictWinningListing.titulo}
                      sizeClass="h-16 w-16"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300">
                          🏆 Anúncio Vencedor Real ({activePeriodLabel})
                        </span>
                        <DataOriginBadge
                          origin="leitura_direta"
                          detail="Visitas + Pedidos Pagos"
                        />
                        {strictWinningListing.sellerSku && (
                          <span className="font-mono rounded-md border border-[#334155] bg-slate-900/80 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                            SKU: {strictWinningListing.sellerSku}
                          </span>
                        )}
                      </div>

                      <h2 className="font-display text-lg font-bold text-slate-50">
                        {strictWinningListing.titulo}
                      </h2>

                      <div className="font-tabular flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-300">
                        <span>
                          Preço:{' '}
                          <strong className="text-slate-50">
                            {formatBrl(strictWinningListing.preco)}
                          </strong>
                        </span>
                        <span>
                          Cliques/Visitas:{' '}
                          <strong className="text-sky-300">
                            {strictWinningListing.visitas.toLocaleString('pt-BR')}
                          </strong>
                        </span>
                        <span>
                          Vendas Reais:{' '}
                          <strong className="text-emerald-400">
                            {strictWinningListing.unidadesVendidas} un.
                          </strong>
                        </span>
                        <span>
                          Conversão:{' '}
                          <strong className="text-amber-300">
                            {strictWinningListing.taxaConversaoPct.toFixed(2)}%
                          </strong>
                        </span>
                        <span>
                          Faturamento Real:{' '}
                          <strong className="text-emerald-300">
                            {formatBrl(strictWinningListing.faturamento)}
                          </strong>
                        </span>
                        {strictWinningListing.status_custo === 'Com Custo' &&
                        strictWinningListing.lucro_liquido !== null ? (
                          <span>
                            Lucro/un.:{' '}
                            <strong
                              className={
                                strictWinningListing.lucro_liquido >= 0
                                  ? 'text-emerald-300'
                                  : 'text-rose-400'
                              }
                            >
                              {formatBrl(strictWinningListing.lucro_liquido)} (
                              {(strictWinningListing.margem_real ?? 0).toFixed(1)}%)
                            </strong>
                          </span>
                        ) : (
                          <span className="rounded-md border border-amber-400/40 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-300">
                            Cadastrar Custo no UpSeller
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setRealWinnerDetail(strictWinningListing)}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#334155] bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-100 transition hover:border-emerald-400/60 hover:text-white whitespace-nowrap"
                    >
                      <Eye className="h-4 w-4 text-emerald-400" />
                      Ver Detalhes
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onCloneWinner({
                          produto: strictWinningListing.titulo,
                          beneficio: `Campeão Real ${activePeriodLabel} · Conversão ${strictWinningListing.taxaConversaoPct.toFixed(2)}%`,
                          url: strictWinningListing.url,
                        })
                      }
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 whitespace-nowrap"
                    >
                      <Copy className="h-4 w-4" />
                      Clonar Estrutura
                    </button>
                  </div>
                </div>
              </section>
            ) : (
              <section
                aria-label="Anúncio Vencedor Real"
                data-testid="card-anuncio-vencedor-vazio"
                className="glass-card rounded-2xl border border-dashed border-[#334155] p-6 text-center"
              >
                <div className="flex flex-col items-center gap-2">
                  <Trophy className="h-7 w-7 text-slate-500" />
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-slate-200">
                      Nenhum Anúncio Vencedor com vendas reais na janela {activePeriodLabel}
                    </h3>
                    <DataOriginBadge origin="leitura_direta" detail="Zero Estimativas" />
                  </div>
                  <p className="max-w-xl text-xs text-slate-400">
                    Por regra estrita, classificamos o Anúncio Vencedor exclusivamente pelo cruzamento real de Visitas Reais + Pedidos Pagos no período selecionado, sem usar histórico acumulado (sold_quantity). Selecione 7d, 15d ou 30d ou aguarde novas vendas pagas.
                  </p>
                </div>
              </section>
            )
          ) : (
            winner && (
              <section
                aria-label="Anúncio Vencedor"
                data-testid="card-anuncio-vencedor"
                className="listing-card-interactive relative overflow-hidden rounded-2xl border border-emerald-500/45 bg-gradient-to-br from-emerald-950/45 via-slate-900/90 to-slate-950/95 p-6 shadow-[0_14px_40px_rgba(16,185,129,0.14)]"
              >
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300">
                        🏆 Anúncio Vencedor
                      </span>
                      <span className="rounded-md border border-[#334155] bg-slate-900/80 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                        {winner.marketplace} · {winner.grupoProduto}
                      </span>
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
                      <span>
                        Vendas:{' '}
                        <strong className="text-emerald-400">
                          {winner.vendasHoje} un.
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
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#334155] bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-100 transition hover:border-emerald-400/60 hover:text-white whitespace-nowrap"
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
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 whitespace-nowrap"
                    >
                      <Copy className="h-4 w-4" />
                      Clonar Estrutura
                    </button>
                  </div>
                </div>
              </section>
            )
          )}

          {/* Estado vazio se usuário ainda não cadastrou anúncios e não há OAuth */}
          {!hasConnectedOAuth && summary.stats.anunciosAtivos === 0 && (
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

          {/* Ranking Horário Atualizado + Histórico de Compras */}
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
        </div>
      )}

      {/* ======================== GUIA AUDITORIA & HISTÓRICO ======================== */}
      {execTab === 'auditoria' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-end gap-2.5">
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

          {/* Auditoria Automática dos Meus Anúncios */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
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
        </div>
      )}

      {/* Modal de Detalhes do Anúncio Vencedor Real (API Oficial ML) */}
      {realWinnerDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="real-winner-modal-title"
        >
          <div className="glass-card w-full max-w-lg rounded-2xl border border-emerald-500/40 p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#334155] pb-3.5">
              <div className="flex items-start gap-3">
                <ProductThumbnail
                  src={realWinnerDetail.thumbnail}
                  alt={realWinnerDetail.titulo}
                  sizeClass="h-12 w-12"
                />
                <div>
                  <div className="text-xs font-bold text-emerald-400">
                    🏆 Anúncio Vencedor Real ({activePeriodLabel})
                  </div>
                  <h3
                    id="real-winner-modal-title"
                    className="font-display mt-1 text-base font-bold text-slate-50"
                  >
                    {realWinnerDetail.titulo}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRealWinnerDetail(null)}
                aria-label="Fechar detalhes"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="font-tabular mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                <span className="font-sans text-slate-400">Visitas / Cliques Reais</span>
                <div className="mt-1 text-base font-bold text-sky-300">
                  {realWinnerDetail.visitas.toLocaleString('pt-BR')}
                </div>
              </div>
              <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                <span className="font-sans text-slate-400">Vendas Reais no Período</span>
                <div className="mt-1 text-base font-bold text-emerald-400">
                  {realWinnerDetail.unidadesVendidas} un. ({realWinnerDetail.pedidosPagos} ped.)
                </div>
              </div>
              <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                <span className="font-sans text-slate-400">Conversão Real (%)</span>
                <div className="mt-1 text-base font-bold text-amber-300">
                  {realWinnerDetail.taxaConversaoPct.toFixed(2)}%
                </div>
              </div>
              <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                <span className="font-sans text-slate-400">Faturamento Real</span>
                <div className="mt-1 text-base font-bold text-emerald-300">
                  {formatBrl(realWinnerDetail.faturamento)}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              {realWinnerDetail.url ? (
                <a
                  href={realWinnerDetail.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Abrir anúncio no Mercado Livre ↗
                </a>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setRealWinnerDetail(null)}
                className="min-h-[38px] rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Detalhes do Anúncio Vencedor (Planilha Local quando não OAuth) */}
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
