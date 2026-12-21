import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Check } from 'lucide-react';
import {
  computeStoreRevenueDistribution,
  formatBrl,
  formatDateKeyInBrasilia,
  sanitizeBrasiliaTimestampLabel,
  type MyStoreGlobalStats,
  type StoreRevenueDistribution,
} from '../utils/ecommerceLogic';
import type {
  MlDashboardPeriodKey,
  MlRealMetricsResponse,
  MlResumoPeriodoResponse,
} from '../types/mlMetrics';
import { DataOriginBadge } from './DataOriginBadge';

export interface CustomDateRange {
  dateFrom: string;
  dateTo: string;
}

interface MyStoreStatsBarProps {
  storeName: string;
  accountKey?: string;
  stats: MyStoreGlobalStats;
  loading?: boolean;
  hasConnectedOAuth?: boolean;
  realVisits24h?: number;
  realConversion30dPct?: number;
  mlRealMetrics?: MlRealMetricsResponse | null;
  mlResumoPeriodo?: MlResumoPeriodoResponse | null;
  mlResumoError?: string;
  dashboardPeriod?: MlDashboardPeriodKey;
  customDateRange?: CustomDateRange;
  onChangeDashboardPeriod?: (
    period: MlDashboardPeriodKey,
    customRange?: CustomDateRange
  ) => void;
}

function getBrasiliaTodayDateStr(): string {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return fmt.format(new Date());
  } catch {
    return formatDateKeyInBrasilia();
  }
}

function formatBrShortDate(isoDate?: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const [, m, d] = isoDate.split('-');
  return `${d}/${m}`;
}

function formatDashboardPeriodBadge(
  p: MlDashboardPeriodKey,
  dateFrom?: string,
  dateTo?: string
): string {
  if (p === 'custom' && dateFrom && dateTo) {
    return `${formatBrShortDate(dateFrom)}–${formatBrShortDate(dateTo)}`;
  }
  if (p === 'hoje') return 'Hoje';
  if (p === '7d') return '7d';
  if (p === '15d') return '15d';
  if (p === 'custom') return 'Custom';
  return '30d';
}

export function AnimatedMetricNumber({
  value,
  format,
  durationMs = 420,
}: {
  value: number;
  format: (n: number) => string;
  durationMs?: number;
}) {
  const safeTarget = Number.isFinite(value) ? value : 0;
  const [displayValue, setDisplayValue] = useState<number>(safeTarget);
  const currentRef = useRef<number>(safeTarget);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const startVal = currentRef.current;
    if (Math.abs(safeTarget - startVal) < 0.0001) {
      currentRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (
      prefersReduced ||
      typeof window === 'undefined' ||
      typeof window.requestAnimationFrame !== 'function'
    ) {
      currentRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    let startTime: number | null = null;
    const step = (ts: number) => {
      if (startTime === null) startTime = ts;
      const elapsed = ts - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = startVal + (safeTarget - startVal) * eased;
      currentRef.current = next;
      setDisplayValue(next);
      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        currentRef.current = safeTarget;
        setDisplayValue(safeTarget);
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [safeTarget, durationMs]);

  return <>{format(displayValue)}</>;
}

type DonutSliceKey = 'custos' | 'taxas' | 'lucro';

function StoreStatsDistributionDonut({
  distribution,
  periodLabel,
}: {
  distribution: StoreRevenueDistribution;
  periodLabel: string;
}) {
  const [hoveredKey, setHoveredKey] = useState<DonutSliceKey | null>(null);

  const slices: Array<{
    key: DonutSliceKey;
    label: string;
    pct: number;
    valueRs: number;
    color: string;
    textCls: string;
  }> = [
    {
      key: 'custos',
      label: 'Custos',
      pct: distribution.custosPct,
      valueRs: distribution.custosRs,
      color: '#6366F1',
      textCls: 'text-indigo-300',
    },
    {
      key: 'taxas',
      label: 'Taxas ML',
      pct: distribution.taxasMarketplacePct,
      valueRs: distribution.taxasMarketplaceRs,
      color: '#38BDF8',
      textCls: 'text-sky-300',
    },
    {
      key: 'lucro',
      label: 'Lucro Líq.',
      pct: distribution.lucroLiquidoPct,
      valueRs: distribution.lucroLiquidoRs,
      color: distribution.isNegativeProfit ? '#F43F5E' : '#10B981',
      textCls: distribution.isNegativeProfit ? 'text-rose-400' : 'text-emerald-400',
    },
  ];

  const radius = 22;
  const strokeW = 7.5;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  const activeSlice = hoveredKey
    ? slices.find((s) => s.key === hoveredKey) || null
    : null;
  const centerPct = activeSlice
    ? activeSlice.pct
    : distribution.lucroLiquidoPct;
  const centerColorCls = activeSlice
    ? activeSlice.textCls
    : distribution.isNegativeProfit
      ? 'text-rose-400'
      : 'text-emerald-400';

  return (
    <div
      data-testid="store-stats-donut-breakdown"
      className="flex items-center gap-3 border-t border-[#334155]/70 pt-2 lg:border-t-0 lg:border-l lg:border-[#334155]/80 lg:pt-0 lg:pl-4 shrink-0"
    >
      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
        <svg
          viewBox="0 0 60 60"
          className="h-full w-full -rotate-90"
          role="img"
          aria-label={`Distribuição percentual (${periodLabel}): Custos ${distribution.custosPct.toFixed(1)}%, Taxas do Marketplace ${distribution.taxasMarketplacePct.toFixed(1)}%, Lucro Líquido Real ${distribution.lucroLiquidoPct.toFixed(1)}%`}
        >
          <circle
            cx="30"
            cy="30"
            r={radius}
            fill="none"
            stroke="#1E293B"
            strokeWidth={strokeW}
          />
          {distribution.hasData &&
            slices.map((s) => {
              const effectivePct = s.key === 'lucro' && distribution.isNegativeProfit ? 0 : s.pct;
              if (effectivePct <= 0) return null;
              const segLen = (effectivePct / 100) * circumference;
              const offset = -cumulative;
              cumulative += segLen;
              const isDimmed = hoveredKey !== null && hoveredKey !== s.key;
              return (
                <circle
                  key={s.key}
                  cx="30"
                  cy="30"
                  r={radius}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={hoveredKey === s.key ? strokeW + 1.5 : strokeW}
                  strokeOpacity={isDimmed ? 0.35 : 1}
                  strokeDasharray={`${segLen.toFixed(2)} ${circumference.toFixed(2)}`}
                  strokeDashoffset={offset.toFixed(2)}
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => setHoveredKey(s.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                />
              );
            })}
        </svg>
        <div className="font-tabular pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
          <span className={`text-[10px] font-bold ${distribution.hasData ? centerColorCls : 'text-slate-500'}`}>
            {distribution.hasData ? `${Math.round(centerPct)}%` : '—'}
          </span>
        </div>
      </div>

      {!distribution.hasData ? (
        <div className="text-[11px] leading-tight text-slate-400">
          <div className="font-semibold text-slate-300">Distribuição ({periodLabel})</div>
          <div className="text-[10px] text-slate-500">
            Cadastre custos ou aguarde vendas
          </div>
        </div>
      ) : (
        <div className="font-tabular flex flex-col gap-0.5 text-[11px] leading-4">
          {slices.map((s) => {
            const isHighlighted = hoveredKey === s.key;
            return (
              <div
                key={s.key}
                onMouseEnter={() => setHoveredKey(s.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className={`flex cursor-default items-center justify-between gap-2.5 rounded px-1 transition-colors duration-150 ${
                  isHighlighted ? 'bg-slate-800/80' : ''
                }`}
              >
                <span className="flex items-center gap-1.5 text-slate-300 whitespace-nowrap">
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: s.color }}
                  />
                  <span>{s.label}</span>
                </span>
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <strong className={s.textCls}>{s.pct.toFixed(1)}%</strong>
                  <span className="text-[10px] text-slate-400">
                    ({formatBrl(s.valueRs)})
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MyStoreStatsBar({
  storeName,
  accountKey,
  stats,
  loading = false,
  hasConnectedOAuth = false,
  realVisits24h,
  realConversion30dPct,
  mlRealMetrics = null,
  mlResumoPeriodo,
  mlResumoError = '',
  dashboardPeriod = '30d',
  customDateRange,
  onChangeDashboardPeriod,
}: MyStoreStatsBarProps) {
  const todayBr = getBrasiliaTodayDateStr();
  const resumoMatchesPeriod = Boolean(
    hasConnectedOAuth &&
      mlResumoPeriodo?.ok &&
      mlResumoPeriodo.hasConnectedOAuth &&
      (dashboardPeriod === 'custom'
        ? mlResumoPeriodo.periodo === 'custom'
        : mlResumoPeriodo.periodo === dashboardPeriod)
  );
  const useStrictMlTotals = resumoMatchesPeriod;
  const directResumoWindow =
    hasConnectedOAuth && !mlResumoError && dashboardPeriod !== 'custom' && mlRealMetrics?.resumo
      ? dashboardPeriod === 'hoje'
        ? mlRealMetrics.resumo.h24
        : dashboardPeriod === '7d'
          ? mlRealMetrics.resumo.d7
          : dashboardPeriod === '15d'
            ? mlRealMetrics.resumo.d15
            : mlRealMetrics.resumo.d30
      : null;
  const realUpdatedBr =
    sanitizeBrasiliaTimestampLabel(mlResumoPeriodo?.atualizadoEmBr) ||
    sanitizeBrasiliaTimestampLabel(mlRealMetrics?.atualizadoEmBr);
  const effectivePeriod = resumoMatchesPeriod
    ? mlResumoPeriodo!.periodo
    : dashboardPeriod;
  const effectiveDateFrom = resumoMatchesPeriod
    ? mlResumoPeriodo?.dateFrom ?? customDateRange?.dateFrom
    : customDateRange?.dateFrom;
  const effectiveDateTo = resumoMatchesPeriod
    ? mlResumoPeriodo?.dateTo ?? customDateRange?.dateTo
    : customDateRange?.dateTo;
  const periodLabel = formatDashboardPeriodBadge(
    effectivePeriod,
    effectiveDateFrom,
    effectiveDateTo
  );

  const [showCustomPicker, setShowCustomPicker] = useState(
    dashboardPeriod === 'custom'
  );
  const [draftFrom, setDraftFrom] = useState<string>(
    customDateRange?.dateFrom || todayBr
  );
  const [draftTo, setDraftTo] = useState<string>(
    customDateRange?.dateTo || todayBr
  );
  const [rangeError, setRangeError] = useState<string>('');

  useEffect(() => {
    if (customDateRange?.dateFrom) setDraftFrom(customDateRange.dateFrom);
    if (customDateRange?.dateTo) setDraftTo(customDateRange.dateTo);
  }, [customDateRange?.dateFrom, customDateRange?.dateTo]);

  useEffect(() => {
    if (dashboardPeriod === 'custom') {
      setShowCustomPicker(true);
    }
  }, [dashboardPeriod]);

  const handleApplyCustomRange = () => {
    if (!draftFrom || !draftTo) {
      setRangeError('Selecione data inicial e final.');
      return;
    }
    if (draftFrom > draftTo) {
      setRangeError('Data inicial maior que a data final.');
      return;
    }
    const diffDays =
      (Date.parse(`${draftTo}T12:00:00Z`) -
        Date.parse(`${draftFrom}T12:00:00Z`)) /
      86400_000;
    if (diffDays > 180) {
      setRangeError('Máximo de 180 dias.');
      return;
    }
    setRangeError('');
    onChangeDashboardPeriod?.('custom', {
      dateFrom: draftFrom,
      dateTo: draftTo,
    });
  };

  const transitionToken = `${accountKey ?? storeName}::${
    mlResumoPeriodo?.contaId ?? ''
  }::${periodLabel}`;
  const prevTransitionTokenRef = useRef<string>(transitionToken);
  const [fadeActive, setFadeActive] = useState(false);

  useEffect(() => {
    if (prevTransitionTokenRef.current === transitionToken) {
      return;
    }
    prevTransitionTokenRef.current = transitionToken;

    let rafId: number | null = null;
    setFadeActive(false);
    if (
      typeof window !== 'undefined' &&
      typeof window.requestAnimationFrame === 'function'
    ) {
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

  const anunciosAtivos = useStrictMlTotals
    ? mlResumoPeriodo!.totais.anunciosAtivos
    : mlRealMetrics?.resumo?.totalAnuncios ?? stats.anunciosAtivos;
  const visitasPeriodo = useStrictMlTotals
    ? mlResumoPeriodo!.totais.visitas
    : directResumoWindow?.visitas ?? realVisits24h;
  const hasOrdersError = hasConnectedOAuth && Boolean(mlResumoError);
  const vendasPeriodo = hasOrdersError
    ? null
    : useStrictMlTotals
      ? mlResumoPeriodo!.totais.unidadesVendidas
      : directResumoWindow?.unidades ?? (hasConnectedOAuth ? 0 : stats.vendasHoje);
  const conversaoPeriodo = hasOrdersError
    ? null
    : useStrictMlTotals
      ? mlResumoPeriodo!.totais.taxaConversaoPct
      : directResumoWindow?.taxaConversaoPct ?? realConversion30dPct;
  const faturamentoBruto = hasOrdersError
    ? null
    : useStrictMlTotals
      ? mlResumoPeriodo!.totais.faturamento
      : directResumoWindow?.faturamento ?? (hasConnectedOAuth ? 0 : stats.faturamentoBruto);
  const lucroLiquidoReal = hasOrdersError
    ? null
    : useStrictMlTotals
      ? mlResumoPeriodo!.totais.lucroLiquidoReal
      : hasConnectedOAuth
        ? null
        : stats.lucroLiquidoReal;
  const directTicketMedio =
    directResumoWindow && directResumoWindow.pedidos > 0
      ? Number((directResumoWindow.faturamento / directResumoWindow.pedidos).toFixed(2))
      : directResumoWindow
        ? 0
        : null;
  const ticketMedio = hasOrdersError
    ? null
    : useStrictMlTotals
      ? mlResumoPeriodo!.totais.ticketMedio
      : directTicketMedio ?? (hasConnectedOAuth ? 0 : stats.ticketMedio);
  const pctFull = useStrictMlTotals
    ? mlResumoPeriodo!.totais.pctFull
    : stats.pctFull;
  const pctCatalogo = useStrictMlTotals
    ? mlResumoPeriodo!.totais.pctCatalogo
    : stats.pctCatalogo;

  const custosTotais = hasOrdersError
    ? null
    : useStrictMlTotals
      ? mlResumoPeriodo!.totais.custosTotais
      : hasConnectedOAuth
        ? null
        : stats.custosTotais;
  const taxasMarketplaceTotais = hasOrdersError
    ? null
    : useStrictMlTotals
      ? mlResumoPeriodo!.totais.taxasMarketplaceTotais
      : hasConnectedOAuth
        ? null
        : stats.taxasMarketplaceTotais;
  const faturamentoComCusto = hasOrdersError
    ? 0
    : useStrictMlTotals
      ? mlResumoPeriodo!.totais.faturamentoComCusto
      : hasConnectedOAuth
        ? 0
        : stats.faturamentoComCusto;

  const revenueDistribution = useMemo(
    () =>
      computeStoreRevenueDistribution({
        faturamentoComCusto,
        custosTotais,
        taxasMarketplaceTotais,
        lucroLiquidoReal,
      }),
    [faturamentoComCusto, custosTotais, taxasMarketplaceTotais, lucroLiquidoReal]
  );

  const profitClass =
    lucroLiquidoReal === null
      ? 'text-amber-300'
      : lucroLiquidoReal >= 0
        ? 'text-emerald-400'
        : 'text-rose-400';

  return (
    <section
      aria-label="Minha Loja Estatísticas Gerais"
      data-testid="minha-loja-stats-bar"
      className="border-b border-[#334155] bg-[#0F172A]/85 px-5 py-2.5 backdrop-blur-md lg:px-8"
    >
      <div
        onAnimationEnd={() => setFadeActive(false)}
        className={`mx-auto flex max-w-[1200px] flex-col gap-2 transition-opacity duration-200 ${
          loading ? 'opacity-75' : 'opacity-100'
        } ${fadeActive ? 'stats-bar-fade-enter' : ''}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-tight text-slate-100 whitespace-nowrap">
            <span>🏪 Minha Loja (Estatísticas Gerais) · {storeName}</span>
            {hasConnectedOAuth && (
              <DataOriginBadge
                origin="leitura_direta"
                detail={`OAuth ML · ${periodLabel}`}
              />
            )}
            {hasConnectedOAuth && realUpdatedBr && (
              <span
                data-testid="statsbar-updated-br"
                className="font-tabular text-[11px] font-normal text-slate-400"
              >
                · {realUpdatedBr} BRT
              </span>
            )}
            {loading && (
              <span className="text-[11px] font-normal text-sky-300">
                · Sincronizando...
              </span>
            )}
          </div>

          {hasConnectedOAuth && onChangeDashboardPeriod && (
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Filtro de período da barra de estatísticas da loja"
                className="flex items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/85 p-0.5"
              >
                {(
                  [
                    { id: 'hoje', label: 'Hoje' },
                    { id: '7d', label: '7d' },
                    { id: '15d', label: '15d' },
                    { id: '30d', label: '30d' },
                  ] as Array<{ id: MlDashboardPeriodKey; label: string }>
                ).map((opt) => {
                  const isActive = dashboardPeriod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setShowCustomPicker(false);
                        setRangeError('');
                        onChangeDashboardPeriod(opt.id);
                      }}
                      data-testid={`statsbar-period-${opt.id}`}
                      className={`min-h-[28px] rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-sky-500 text-slate-950 shadow-sm'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setShowCustomPicker((prev) => !prev)}
                  data-testid="statsbar-period-custom-toggle"
                  className={`inline-flex min-h-[28px] items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 ${
                    dashboardPeriod === 'custom' || showCustomPicker
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Calendar className="h-3 w-3 shrink-0" />
                  <span>
                    {dashboardPeriod === 'custom' &&
                    effectiveDateFrom &&
                    effectiveDateTo
                      ? `${formatBrShortDate(effectiveDateFrom)}–${formatBrShortDate(effectiveDateTo)}`
                      : 'Personalizado'}
                  </span>
                </button>
              </div>

              {showCustomPicker && (
                <div
                  data-testid="statsbar-custom-date-range"
                  className="card-enter-smooth flex flex-wrap items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-slate-900/90 px-2.5 py-1 text-[11px]"
                >
                  <label className="flex items-center gap-1 text-slate-400">
                    <span>De</span>
                    <input
                      type="date"
                      value={draftFrom}
                      max={draftTo || todayBr}
                      onChange={(e) => setDraftFrom(e.target.value)}
                      aria-label="Data inicial"
                      data-testid="statsbar-date-from"
                      className="font-tabular rounded-lg border border-[#334155] bg-slate-950 px-2 py-0.5 text-[11px] text-slate-100 focus:border-sky-400 focus:outline-none"
                    />
                  </label>
                  <label className="flex items-center gap-1 text-slate-400">
                    <span>Até</span>
                    <input
                      type="date"
                      value={draftTo}
                      min={draftFrom}
                      max={todayBr}
                      onChange={(e) => setDraftTo(e.target.value)}
                      aria-label="Data final"
                      data-testid="statsbar-date-to"
                      className="font-tabular rounded-lg border border-[#334155] bg-slate-950 px-2 py-0.5 text-[11px] text-slate-100 focus:border-sky-400 focus:outline-none"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleApplyCustomRange}
                    data-testid="statsbar-date-apply"
                    className="inline-flex min-h-[26px] items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-0.5 text-[11px] font-bold text-slate-950 transition-all duration-150 hover:bg-emerald-400 disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <Check className="h-3 w-3" />
                    Aplicar
                  </button>
                  {rangeError && (
                    <span className="text-[11px] font-medium text-rose-400">
                      {rangeError}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="font-tabular flex flex-1 flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs">
            <div className="store-stat-tile flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">Anúncios Ativos:</span>
              <strong
                data-testid="store-stat-anuncios"
                className="text-slate-100"
              >
                <AnimatedMetricNumber
                  value={anunciosAtivos}
                  format={(n) => Math.round(n).toLocaleString('pt-BR')}
                />
              </strong>
            </div>

            {typeof visitasPeriodo === 'number' && hasConnectedOAuth && (
              <div className="store-stat-tile flex items-baseline gap-1.5 whitespace-nowrap">
                <span className="text-slate-400">
                  Visitas ({useStrictMlTotals || directResumoWindow ? periodLabel : '24h'}):
                </span>
                <strong
                  data-testid="store-stat-visitas-24h"
                  className="text-sky-300"
                >
                  <AnimatedMetricNumber
                    value={visitasPeriodo}
                    format={(n) => Math.round(n).toLocaleString('pt-BR')}
                  />
                </strong>
              </div>
            )}

            <div className="store-stat-tile flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">
                Vendas ({useStrictMlTotals || directResumoWindow ? periodLabel : '24h'}):
              </span>
              <strong data-testid="store-stat-vendas" className={vendasPeriodo === null ? 'text-rose-400' : 'text-emerald-300'}>
                {vendasPeriodo === null ? (
                  'Erro API'
                ) : (
                  <AnimatedMetricNumber
                    value={vendasPeriodo}
                    format={(n) => `${Math.round(n)} un.`}
                  />
                )}
              </strong>
            </div>

            {typeof conversaoPeriodo === 'number' && hasConnectedOAuth && (
              <div className="store-stat-tile flex items-baseline gap-1.5 whitespace-nowrap">
                <span className="text-slate-400">
                  Conversão ({useStrictMlTotals || directResumoWindow ? periodLabel : '30d'}):
                </span>
                <strong
                  data-testid="store-stat-conversao-30d"
                  className="text-amber-300"
                >
                  <AnimatedMetricNumber
                    value={conversaoPeriodo}
                    format={(n) => `${n.toFixed(2)}%`}
                  />
                </strong>
              </div>
            )}

            <div className="store-stat-tile flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">Faturamento ({periodLabel}):</span>
              <strong
                data-testid="store-stat-faturamento"
                className={faturamentoBruto === null ? 'text-rose-400' : 'text-slate-100'}
              >
                {faturamentoBruto === null ? (
                  'Erro API'
                ) : (
                  <AnimatedMetricNumber
                    value={faturamentoBruto}
                    format={formatBrl}
                  />
                )}
              </strong>
            </div>

            <div className="store-stat-tile flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">Lucro Líquido Real:</span>
              <strong data-testid="store-stat-lucro" className={hasOrdersError ? 'text-rose-400' : profitClass}>
                {hasOrdersError ? (
                  'Erro API'
                ) : lucroLiquidoReal === null ? (
                  'Cadastrar Custos'
                ) : (
                  <AnimatedMetricNumber
                    value={lucroLiquidoReal}
                    format={formatBrl}
                  />
                )}
              </strong>
            </div>

            <div className="store-stat-tile flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">Ticket Médio:</span>
              <strong data-testid="store-stat-ticket" className={ticketMedio === null ? 'text-rose-400' : 'text-slate-100'}>
                {ticketMedio === null ? (
                  'Erro API'
                ) : (
                  <AnimatedMetricNumber value={ticketMedio} format={formatBrl} />
                )}
              </strong>
            </div>

            <div className="store-stat-tile flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">% no Full:</span>
              <strong data-testid="store-stat-full" className="text-emerald-300">
                <AnimatedMetricNumber
                  value={pctFull}
                  format={(n) => `${n.toFixed(1)}%`}
                />
              </strong>
            </div>

            <div className="store-stat-tile flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">% Catálogo (Buy Box):</span>
              <strong
                data-testid="store-stat-catalogo"
                className="text-sky-300"
              >
                <AnimatedMetricNumber
                  value={pctCatalogo}
                  format={(n) => `${n.toFixed(1)}%`}
                />
              </strong>
            </div>
          </div>

          <StoreStatsDistributionDonut
            distribution={revenueDistribution}
            periodLabel={periodLabel}
          />
        </div>
      </div>
    </section>
  );
}
