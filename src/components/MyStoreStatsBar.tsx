import { useEffect, useRef, useState } from 'react';
import { formatBrl, type MyStoreGlobalStats } from '../utils/ecommerceLogic';
import type {
  MlDashboardPeriodKey,
  MlResumoPeriodoResponse,
} from '../types/mlMetrics';
import { DataOriginBadge } from './DataOriginBadge';

interface MyStoreStatsBarProps {
  storeName: string;
  accountKey?: string;
  stats: MyStoreGlobalStats;
  loading?: boolean;
  hasConnectedOAuth?: boolean;
  realVisits24h?: number;
  realConversion30dPct?: number;
  mlResumoPeriodo?: MlResumoPeriodoResponse | null;
  dashboardPeriod?: MlDashboardPeriodKey;
}

function formatDashboardPeriodBadge(p: MlDashboardPeriodKey): string {
  if (p === 'hoje') return 'Hoje';
  if (p === '7d') return '7d';
  if (p === '15d') return '15d';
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

    if (prefersReduced || typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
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

export function MyStoreStatsBar({
  storeName,
  accountKey,
  stats,
  loading = false,
  hasConnectedOAuth = false,
  realVisits24h,
  realConversion30dPct,
  mlResumoPeriodo,
  dashboardPeriod = '30d',
}: MyStoreStatsBarProps) {
  const useStrictMlTotals = Boolean(
    hasConnectedOAuth && mlResumoPeriodo?.ok && mlResumoPeriodo.hasConnectedOAuth
  );
  const periodLabel = formatDashboardPeriodBadge(
    mlResumoPeriodo?.periodo ?? dashboardPeriod
  );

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

  const anunciosAtivos = useStrictMlTotals
    ? mlResumoPeriodo!.totais.anunciosAtivos
    : stats.anunciosAtivos;
  const visitasPeriodo = useStrictMlTotals
    ? mlResumoPeriodo!.totais.visitas
    : realVisits24h;
  const vendasPeriodo = useStrictMlTotals
    ? mlResumoPeriodo!.totais.unidadesVendidas
    : stats.vendasHoje;
  const conversaoPeriodo = useStrictMlTotals
    ? mlResumoPeriodo!.totais.taxaConversaoPct
    : realConversion30dPct;
  const faturamentoBruto = useStrictMlTotals
    ? mlResumoPeriodo!.totais.faturamento
    : stats.faturamentoBruto;
  const lucroLiquidoReal = useStrictMlTotals
    ? mlResumoPeriodo!.totais.lucroLiquidoReal
    : stats.lucroLiquidoReal;
  const ticketMedio = useStrictMlTotals
    ? mlResumoPeriodo!.totais.ticketMedio
    : stats.ticketMedio;
  const pctFull = useStrictMlTotals
    ? mlResumoPeriodo!.totais.pctFull
    : stats.pctFull;
  const pctCatalogo = useStrictMlTotals
    ? mlResumoPeriodo!.totais.pctCatalogo
    : stats.pctCatalogo;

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
        className={`mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-5 gap-y-2 transition-opacity duration-200 ${
          loading ? 'opacity-75' : 'opacity-100'
        } ${fadeActive ? 'stats-bar-fade-enter' : ''}`}
      >
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-tight text-slate-100 whitespace-nowrap">
          <span>🏪 Minha Loja (Estatísticas Gerais) · {storeName}</span>
          {hasConnectedOAuth && (
            <DataOriginBadge
              origin="leitura_direta"
              detail={`OAuth ML · ${periodLabel}`}
            />
          )}
          {loading && (
            <span className="text-[11px] font-normal text-sky-300">
              · Sincronizando...
            </span>
          )}
        </div>

        <div className="font-tabular flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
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
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">
                Visitas ({useStrictMlTotals ? periodLabel : '24h'}):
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

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-slate-400">
              Vendas ({useStrictMlTotals ? periodLabel : '24h'}):
            </span>
            <strong data-testid="store-stat-vendas" className="text-emerald-300">
              <AnimatedMetricNumber
                value={vendasPeriodo}
                format={(n) => `${Math.round(n)} un.`}
              />
            </strong>
          </div>

          {typeof conversaoPeriodo === 'number' && hasConnectedOAuth && (
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">
                Conversão ({useStrictMlTotals ? periodLabel : '30d'}):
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

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-slate-400">Faturamento ({periodLabel}):</span>
            <strong
              data-testid="store-stat-faturamento"
              className="text-slate-100"
            >
              <AnimatedMetricNumber
                value={faturamentoBruto}
                format={formatBrl}
              />
            </strong>
          </div>

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-slate-400">Lucro Líquido Real:</span>
            <strong data-testid="store-stat-lucro" className={profitClass}>
              {lucroLiquidoReal === null ? (
                'Cadastrar Custos'
              ) : (
                <AnimatedMetricNumber
                  value={lucroLiquidoReal}
                  format={formatBrl}
                />
              )}
            </strong>
          </div>

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-slate-400">Ticket Médio:</span>
            <strong data-testid="store-stat-ticket" className="text-slate-100">
              <AnimatedMetricNumber value={ticketMedio} format={formatBrl} />
            </strong>
          </div>

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-slate-400">% no Full:</span>
            <strong data-testid="store-stat-full" className="text-emerald-300">
              <AnimatedMetricNumber
                value={pctFull}
                format={(n) => `${n.toFixed(1)}%`}
              />
            </strong>
          </div>

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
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
      </div>
    </section>
  );
}
