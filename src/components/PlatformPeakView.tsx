import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Clock,
  Flame,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  createBrazilRequestInit,
  formatBrl,
  RADAR_PLATFORM_TABS,
  safeFetchJson,
  type MonitoredListing,
  type PlatformPeakHourPoint,
  type PlatformPeakReport,
  type RadarPlatformTab,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import type { MlBuyerPeakResponse } from '../types/mlMetrics';

interface PlatformPeakViewProps {
  authToken: string;
  listings: MonitoredListing[];
  hasConnectedOAuth?: boolean;
  selectedAccountId?: string;
  onForceCollect?: () => Promise<void> | void;
  forceCollecting?: boolean;
}

function buildSmoothCurvePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function PlatformPeakChart({
  series,
  usaDemandaEstimada = false,
  termo = '',
  origemDadosCurva = 'estimativa',
  hasGoogleTrends = false,
}: {
  series: PlatformPeakHourPoint[];
  usaDemandaEstimada?: boolean;
  termo?: string;
  origemDadosCurva?: 'leitura_direta' | 'estimativa';
  hasGoogleTrends?: boolean;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (series.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#334155] text-xs text-slate-400">
        Sem dados horários disponíveis para o recorte atual.
      </div>
    );
  }

  const width = 920;
  const height = 285;
  const padL = 44;
  const padR = 44;
  const padT = 22;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const slotW = innerW / series.length;
  const barW = Math.max(8, Math.min(20, slotW * 0.46));

  const getBarValue = (pt: PlatformPeakHourPoint) =>
    usaDemandaEstimada ? pt.demandaEstimadaUn ?? 0 : pt.vendasHistorico;

  const maxSales = Math.max(4, ...series.map((s) => getBarValue(s)));
  const scaledMaxSales = Math.ceil(maxSales / 4) * 4;

  const lineCoords = series.map((pt, idx) => ({
    x: padL + idx * slotW + slotW / 2,
    y: padT + innerH - (Math.min(100, Math.max(0, pt.indiceBuscaBrasil)) / 100) * innerH,
  }));

  const linePath = buildSmoothCurvePath(lineCoords);
  const baseLineY = (padT + innerH).toFixed(1);
  const areaPath =
    lineCoords.length > 0
      ? `${linePath} L ${lineCoords[lineCoords.length - 1].x.toFixed(1)} ${baseLineY} L ${lineCoords[0].x.toFixed(1)} ${baseLineY} Z`
      : '';

  const activePoint = hoveredIdx !== null ? series[hoveredIdx] : null;
  const barMetricLabel = usaDemandaEstimada
    ? 'Vendas Est. Nicho BR (un./h)'
    : 'Vendas Reais Historico_Hora (un.)';

  return (
    <div className="glass-card rounded-2xl p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Curva de Pico de Compradores (00h–23h · Brasília)
            {termo.trim() && (
              <span className="ml-2 text-sm font-medium text-sky-300">
                · &ldquo;{termo.trim()}&rdquo;
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-400">
            {usaDemandaEstimada
              ? `Barras verdes: vendas estimadas por hora para "${termo || 'o nicho'}" no Brasil · Linha âmbar: índice de demanda (0–100)`
              : 'Barras verdes: vendas reais em Historico_Hora · Linha âmbar: índice de demanda de compradores no Brasil (0–100)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-300">
          <DataOriginBadge
            origin={origemDadosCurva}
            detail={hasGoogleTrends ? 'Google Trends BR' : undefined}
          />
          <span className="flex items-center gap-2 whitespace-nowrap">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-400" />
            {barMetricLabel}
          </span>
          <span className="flex items-center gap-2 whitespace-nowrap">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-400" />
            Índice Busca Brasil (0–100)
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[620px]"
          role="img"
          aria-label="Gráfico comparativo de vendas reais versus índice de compradores no Brasil por hora"
        >
          <defs>
            <linearGradient id="peakDemandFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padT + innerH * (1 - ratio);
            const leftTick = Math.round(scaledMaxSales * ratio);
            const rightTick = Math.round(100 * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#334155"
                  strokeOpacity="0.45"
                  strokeDasharray="3 4"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-emerald-400/80 text-[10px] font-tabular"
                >
                  {leftTick}
                </text>
                <text
                  x={width - padR + 8}
                  y={y + 4}
                  textAnchor="start"
                  className="fill-amber-300/80 text-[10px] font-tabular"
                >
                  {rightTick}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#peakDemandFill)" />}

          {series.map((pt, idx) => {
            const centerX = padL + idx * slotW + slotW / 2;
            const barVal = getBarValue(pt);
            const barH = (Math.max(0, barVal) / scaledMaxSales) * innerH;
            const barY = padT + innerH - barH;
            const isActive = hoveredIdx === idx;
            return (
              <g key={pt.hora}>
                <rect
                  x={centerX - barW / 2}
                  y={barY}
                  width={barW}
                  height={Math.max(2, barH)}
                  rx={3}
                  fill={isActive ? '#34D399' : '#10B981'}
                  fillOpacity={barVal > 0 ? 0.85 : 0.2}
                />
                {idx % 2 === 0 && (
                  <text
                    x={centerX}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px] font-tabular"
                  >
                    {pt.hora}
                  </text>
                )}
              </g>
            );
          })}

          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {series.map((pt, idx) => {
            const cx = lineCoords[idx].x;
            const cy = lineCoords[idx].y;
            const isActive = hoveredIdx === idx;
            return (
              <g key={`hit-${pt.hora}`}>
                {isActive && (
                  <line
                    x1={cx}
                    y1={padT}
                    x2={cx}
                    y2={padT + innerH}
                    stroke="#64748B"
                    strokeDasharray="2 3"
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isActive ? 5 : 3}
                  fill="#F59E0B"
                  stroke="#0B0F19"
                  strokeWidth="1.5"
                />
                <rect
                  x={padL + idx * slotW}
                  y={padT}
                  width={slotW}
                  height={innerH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-3 flex min-h-[24px] flex-wrap items-center justify-between gap-2 border-t border-[#334155]/70 pt-3 text-xs text-slate-400">
        {activePoint ? (
          <div className="font-tabular flex flex-wrap items-center gap-3 text-slate-200">
            <span className="font-semibold text-sky-300">{activePoint.hora}</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-300">
              {usaDemandaEstimada ? 'Vendas Est. Nicho:' : 'Vendas Reais:'}{' '}
              {getBarValue(activePoint)} un./h
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">
              Índice Compradores BR: {activePoint.indiceBuscaBrasil}/100
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-sans text-slate-300">
              {activePoint.recomendacao}
            </span>
          </div>
        ) : (
          <span>Passe o cursor sobre as barras ou curva para detalhes por hora.</span>
        )}
        <span className="font-tabular">Fuso: Brasília (BRT)</span>
      </div>
    </div>
  );
}

export function PlatformPeakView({
  authToken,
  listings,
  hasConnectedOAuth = false,
  selectedAccountId,
  onForceCollect,
  forceCollecting = false,
}: PlatformPeakViewProps) {
  const [platform, setPlatform] = useState<RadarPlatformTab>('todos');
  const [termo, setTermo] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [report, setReport] = useState<PlatformPeakReport | null>(null);
  const requestSeqRef = useRef(0);

  const [buyerPeakPeriod, setBuyerPeakPeriod] = useState<'7d' | '15d' | '30d'>('30d');
  const [buyerPeakData, setBuyerPeakData] = useState<MlBuyerPeakResponse | null>(null);
  const [buyerPeakLoading, setBuyerPeakLoading] = useState(false);
  const [buyerPeakError, setBuyerPeakError] = useState('');

  const fetchAccountBuyerPeak = useCallback(
    async (force = false, overridePeriod?: '7d' | '15d' | '30d') => {
      if (!authToken || !hasConnectedOAuth) {
        setBuyerPeakData(null);
        return;
      }
      const activePeriod = overridePeriod ?? buyerPeakPeriod;
      setBuyerPeakLoading(true);
      setBuyerPeakError('');
      try {
        const params = new URLSearchParams();
        params.set('periodo', activePeriod);
        if (selectedAccountId && selectedAccountId !== 'all') {
          params.set('contaId', selectedAccountId);
        }
        if (force) {
          params.set('force', 'true');
          params.set('refresh', '1');
        }
        const res = await safeFetchJson<MlBuyerPeakResponse>(
          `/api/ml/pico-compradores?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${authToken}`,
              'Accept-Language': 'pt-BR,pt;q=0.9',
            },
          }
        );
        if (!res.ok || !res.data?.ok) {
          setBuyerPeakError(
            res.error || 'Não foi possível ler os horários reais de venda da conta.'
          );
          return;
        }
        setBuyerPeakData(res.data);
      } catch {
        setBuyerPeakError('Erro ao consultar os pedidos pagos por hora no Mercado Livre.');
      } finally {
        setBuyerPeakLoading(false);
      }
    },
    [authToken, hasConnectedOAuth, selectedAccountId, buyerPeakPeriod]
  );

  useEffect(() => {
    if (hasConnectedOAuth) {
      void fetchAccountBuyerPeak(false);
    } else {
      setBuyerPeakData(null);
    }
  }, [hasConnectedOAuth, fetchAccountBuyerPeak]);

  const quickGroups = useMemo(
    () =>
      Array.from(
        new Set(listings.map((item) => item.grupoProduto.trim()).filter(Boolean))
      ).slice(0, 6),
    [listings]
  );

  const fetchPeakReport = useCallback(
    async (targetPlatform: RadarPlatformTab, targetTerm: string) => {
      const reqId = ++requestSeqRef.current;
      setLoading(true);
      setErrorMsg('');
      try {
        const res = await safeFetchJson<{
          report?: PlatformPeakReport;
          error?: string;
        }>(
          '/api/platform-peak',
          createBrazilRequestInit({
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              platform: targetPlatform,
              termo: targetTerm.trim(),
            }),
          })
        );

        if (reqId !== requestSeqRef.current) return;

        const data = res.data || {};
        if (!res.ok || !data.report) {
          setErrorMsg(
            res.error ||
              'Não foi possível calcular o Pico de Compradores na plataforma.'
          );
          return;
        }
        setReport(data.report);
      } catch {
        if (reqId !== requestSeqRef.current) return;
        setErrorMsg(
          'Erro de comunicação ao consultar o Pico de Compradores no Brasil.'
        );
      } finally {
        if (reqId === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [authToken]
  );

  useEffect(() => {
    void fetchPeakReport('todos', '');
  }, [fetchPeakReport]);

  return (
    <section
      aria-label="Pico de Compradores na Plataforma"
      className="space-y-6"
    >
      {/* Bloco 1: Horários Reais de Venda da Conta Conectada (🟢 Leitura Direta) */}
      {hasConnectedOAuth && (
        <div
          className="glass-card rounded-2xl border border-emerald-500/35 p-5 space-y-4"
          data-testid="account-real-buyer-peak"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-bold text-slate-100">
                  Horários Reais de Venda da Sua Conta (Brasília · BRT)
                </h2>
                <DataOriginBadge origin="leitura_direta" detail="Pedidos Pagos ML" />
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Distribuição real por hora (00h–23h) e dia da semana extraída diretamente dos pedidos pagos da conta selecionada.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/80 p-1">
                {(['7d', '15d', '30d'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setBuyerPeakPeriod(p);
                      void fetchAccountBuyerPeak(false, p);
                    }}
                    className={`min-h-[30px] rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      buyerPeakPeriod === p
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={buyerPeakLoading}
                onClick={() => void fetchAccountBuyerPeak(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${buyerPeakLoading ? 'animate-spin' : ''}`} />
                Atualizar Horários Reais
              </button>
            </div>
          </div>

          {buyerPeakError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              {buyerPeakError}
            </div>
          )}

          {buyerPeakLoading && !buyerPeakData ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
              Lendo pedidos pagos por horário na API do Mercado Livre...
            </div>
          ) : buyerPeakData ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3.5">
                  <div className="text-[11px] text-slate-400">Horário Pico Real</div>
                  <div className="font-tabular mt-1 text-xl font-bold text-amber-300">
                    {buyerPeakData.horarioPico || '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3.5">
                  <div className="text-[11px] text-slate-400">Melhor Dia da Semana</div>
                  <div className="mt-1 text-xl font-bold text-emerald-400">
                    {buyerPeakData.diaPico || '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3.5">
                  <div className="text-[11px] text-slate-400">Pedidos Pagos ({buyerPeakPeriod})</div>
                  <div className="font-tabular mt-1 text-xl font-bold text-sky-300">
                    {buyerPeakData.totalPedidosPagos.toLocaleString('pt-BR')} ({buyerPeakData.totalUnidades} un.)
                  </div>
                </div>
                <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3.5">
                  <div className="text-[11px] text-slate-400">Faturamento Analisado</div>
                  <div className="font-tabular mt-1 text-xl font-bold text-slate-100">
                    {formatBrl(buyerPeakData.faturamentoTotal)}
                  </div>
                </div>
              </div>

              {buyerPeakData.porHora.length > 0 && (() => {
                const maxUnits = Math.max(1, ...buyerPeakData.porHora.map((h) => h.unidades));
                return (
                  <div className="rounded-xl border border-[#334155]/80 bg-slate-900/60 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span className="font-semibold">Volume Real de Unidades por Hora (00h–23h)</span>
                      <span className="font-tabular text-[11px] text-slate-400">
                        Atualizado: {buyerPeakData.atualizadoEmBr || 'agora'}
                      </span>
                    </div>
                    <div className="grid grid-cols-12 gap-1.5 pt-2 sm:grid-cols-[repeat(24,minmax(0,1fr))]">
                      {buyerPeakData.porHora.map((pt) => {
                        const pctH = Math.max(6, Math.round((pt.unidades / maxUnits) * 100));
                        const isTop = pt.hora === buyerPeakData.horarioPico && pt.unidades > 0;
                        return (
                          <div
                            key={pt.hora}
                            title={`${pt.hora}: ${pt.unidades} un. (${pt.pedidos} pedidos · ${formatBrl(pt.faturamento)})`}
                            className="flex flex-col items-center gap-1"
                          >
                            <span className="font-tabular text-[10px] text-slate-400">
                              {pt.unidades > 0 ? pt.unidades : ''}
                            </span>
                            <div className="flex h-24 w-full items-end rounded bg-slate-800/70 p-0.5">
                              <div
                                className={`w-full rounded-sm transition-all ${
                                  isTop
                                    ? 'bg-amber-400'
                                    : pt.unidades > 0
                                      ? 'bg-emerald-400/85'
                                      : 'bg-slate-700/40'
                                }`}
                                style={{ height: `${pt.unidades > 0 ? pctH : 4}%` }}
                              />
                            </div>
                            <span className="font-tabular text-[9px] text-slate-400">
                              {pt.hora.replace('h', '')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {buyerPeakData.porDiaSemana.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {buyerPeakData.porDiaSemana.map((d) => (
                    <div
                      key={d.diaSemana}
                      className={`rounded-xl border px-3 py-2 text-xs ${
                        d.diaSemana === buyerPeakData.diaPico && d.unidades > 0
                          ? 'border-emerald-500/45 bg-emerald-500/10'
                          : 'border-[#334155]/70 bg-slate-900/60'
                      }`}
                    >
                      <div className="font-semibold text-slate-200">{d.diaSemana}</div>
                      <div className="font-tabular mt-0.5 font-bold text-emerald-400">
                        {d.unidades} un. ({d.participacaoPct.toFixed(0)}%)
                      </div>
                      <div className="font-tabular text-[10px] text-slate-400">
                        {formatBrl(d.faturamento)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-medium text-slate-300">
              Cruzamento de vendas horárias reais (Historico_Hora) + demanda Brasil (.com.br · BRT)
            </span>
            {report && (
              <DataOriginBadge
                origin={report.origemDadosCurva ?? 'estimativa'}
                detail={report.googleTrendsShare ? 'Google Trends BR' : undefined}
              />
            )}
          </div>
          {onForceCollect && (
            <button
              type="button"
              disabled={forceCollecting}
              onClick={() => void onForceCollect()}
              data-testid="pico-force-collect-btn"
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${forceCollecting ? 'animate-spin' : ''}`}
              />
              {forceCollecting ? 'Coletando...' : '🔄 Forçar Coleta Agora'}
            </button>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void fetchPeakReport(platform, termo);
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={termo}
              onChange={(e) => setTermo(e.target.value)}
              placeholder="Nicho Livre (opcional): Air Fryer, Tênis Corrida, Ração 15kg, Fone Bluetooth..."
              aria-label="Termo ou nicho livre para analisar pico de compradores"
              data-testid="platform-peak-term-input"
              className="min-h-[44px] w-full rounded-xl border border-[#334155] bg-slate-900/85 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            data-testid="platform-peak-submit-btn"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {loading ? 'Analisando Horários...' : 'Analisar Pico 24h'}
          </button>
        </form>

        <div
          role="tablist"
          aria-label="Plataforma brasileira para análise de pico"
          className="flex flex-wrap items-center gap-2"
        >
          {RADAR_PLATFORM_TABS.map((tab) => {
            const active = platform === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setPlatform(tab.id);
                  void fetchPeakReport(tab.id, termo);
                }}
                className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  active
                    ? 'border border-sky-400 bg-sky-500/20 text-sky-300'
                    : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                {tab.shortLabel}
              </button>
            );
          })}
        </div>

        {quickGroups.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400">Seus grupos:</span>
            {quickGroups.map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => {
                  setTermo(grp);
                  void fetchPeakReport(platform, grp);
                }}
                className="rounded-lg border border-[#334155] bg-slate-900/75 px-2.5 py-1 text-xs text-slate-300 hover:border-sky-400 hover:text-white whitespace-nowrap shrink-0"
              >
                {grp}
              </button>
            ))}
          </div>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {report && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="glass-card rounded-2xl p-5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                Horário Pico Principal
              </div>
              <div
                data-testid="pico-principal-kpi"
                className="font-tabular mt-2 text-2xl font-bold text-amber-300"
              >
                {report.horarioPicoPrincipal}
              </div>
              <div className="mt-1 text-xs text-slate-400">
                Maior concentração de compradores
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                Janela de Ouro
              </div>
              <div className="font-tabular mt-2 text-2xl font-bold text-emerald-400">
                {report.janelaOuro}
              </div>
              <div className="mt-1 text-xs text-slate-400">
                Melhor faixa para lances de Ads
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Clock className="h-3.5 w-3.5 text-sky-400" />
                Menor Concorrência
              </div>
              <div className="font-tabular mt-2 text-2xl font-bold text-sky-300">
                {report.horarioMenorConcorrencia}
              </div>
              <div className="mt-1 text-xs text-slate-400">
                CPC mais baixo / janela econômica
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs font-medium text-slate-400">
                <span className="flex items-center gap-2">
                  <BarChart3 className="h-3.5 w-3.5 text-emerald-400" />
                  {report.usaDemandaEstimada
                    ? 'Demanda & Vendas 24h (Nicho)'
                    : 'Vendas Reais Historico_Hora'}
                </span>
                <DataOriginBadge
                  origin={report.origemDemanda24h ?? 'estimativa'}
                  detail={!report.usaDemandaEstimada ? 'Historico_Hora' : undefined}
                />
              </div>
              {(() => {
                const nicheDailyTotal =
                  report.totalDemandaNicho24h ??
                  report.serieHoraria.reduce(
                    (acc, r) => acc + (r.demandaEstimadaUn ?? 0),
                    0
                  );
                return report.usaDemandaEstimada ? (
                  <>
                    <div
                      data-testid="pico-demanda-nicho-kpi"
                      className="font-tabular mt-2 text-xl font-bold text-slate-50 sm:text-2xl"
                    >
                      ~{nicheDailyTotal.toLocaleString('pt-BR')} un./dia{' '}
                      <span className="text-sm font-semibold text-emerald-400">
                        no nicho
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                      <span>
                        Suas vendas planilha:{' '}
                        <span className="font-tabular font-semibold text-slate-300">
                          {report.totalVendasHistorico.toLocaleString('pt-BR')} un.
                        </span>
                        {report.anunciosLideresAnalisados
                          ? ` · ${report.anunciosLideresAnalisados} líderes BR`
                          : ''}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div
                      data-testid="pico-demanda-nicho-kpi"
                      className="font-tabular mt-2 text-2xl font-bold text-slate-50"
                    >
                      {report.totalVendasHistorico.toLocaleString('pt-BR')} un.
                    </div>
                    <div className="mt-1 truncate text-xs text-slate-400">
                      Demanda nicho BR: ~{nicheDailyTotal.toLocaleString('pt-BR')} un./dia
                    </div>
                  </>
                );
              })()}
            </div>
          </div>

          {report.googleTrendsShare && (
            <div
              data-testid="google-trends-share-strip"
              className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-200">
                  Interesse de Busca Google Trends BR (0–100 média):
                </span>
                <DataOriginBadge origin="leitura_direta" detail="Google Trends BR" />
              </div>
              <div className="font-tabular flex flex-wrap items-center gap-4 text-slate-200">
                <span>
                  Mercado Livre:{' '}
                  <strong className="text-amber-300">
                    {report.googleTrendsShare.mercadoLivrePct}%
                  </strong>
                </span>
                <span>
                  Shopee:{' '}
                  <strong className="text-orange-300">
                    {report.googleTrendsShare.shopeePct}%
                  </strong>
                </span>
                <span>
                  Magalu:{' '}
                  <strong className="text-sky-300">
                    {report.googleTrendsShare.magaluPct}%
                  </strong>
                </span>
              </div>
            </div>
          )}

          <PlatformPeakChart
            series={report.serieHoraria}
            usaDemandaEstimada={report.usaDemandaEstimada}
            termo={report.termo}
            origemDadosCurva={report.origemDadosCurva ?? 'estimativa'}
            hasGoogleTrends={Boolean(report.googleTrendsShare)}
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="glass-card rounded-2xl p-5 lg:col-span-5 space-y-4">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-100">
                  Leitura Estratégica de Horários
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {report.resumoEstrategico}
                </p>
              </div>

              <div className="border-t border-[#334155]/70 pt-3">
                <h4 className="text-xs font-semibold text-sky-300">
                  Recomendações de Ads &amp; Buy Box
                </h4>
                <ul className="mt-2.5 space-y-2 text-xs text-slate-300">
                  {report.recomendacoesLanceAds.map((tip, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-[#334155]/70 bg-slate-900/65 p-3"
                    >
                      <span className="font-bold text-emerald-400">{idx + 1}. </span>
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5 lg:col-span-7">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-100">
                    Grade Horária 00h–23h (Brasília)
                  </h3>
                  <DataOriginBadge
                    origin={report.origemDadosCurva ?? 'estimativa'}
                    detail={report.googleTrendsShare ? 'Google Trends BR' : undefined}
                  />
                </div>
                <span className="font-tabular text-[11px] text-slate-400">
                  Atualizado: {report.atualizadoEmBr}
                </span>
              </div>

              <div className="max-h-[360px] overflow-y-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-[#0F172A]">
                    <tr className="border-b border-[#334155] text-slate-400">
                      <th className="py-2 pr-3 font-semibold">Hora</th>
                      <th className="px-3 py-2 text-right font-semibold">
                        {report.usaDemandaEstimada ? 'Vendas Est. Nicho' : 'Vendas Reais'}
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Índice BR
                      </th>
                      <th className="pl-3 py-2 font-semibold">Recomendação</th>
                    </tr>
                  </thead>
                  <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                    {report.serieHoraria.map((row) => (
                      <tr key={row.hora} className="hover:bg-slate-800/35">
                        <td className="py-2 pr-3 font-semibold text-sky-300">
                          {row.hora}
                        </td>
                        <td className="px-3 py-2 text-right text-emerald-300">
                          {(report.usaDemandaEstimada
                            ? row.demandaEstimadaUn ?? 0
                            : row.vendasHistorico
                          ).toLocaleString('pt-BR')}{' '}
                          un.
                        </td>
                        <td className="px-3 py-2 text-right text-amber-300">
                          {row.indiceBuscaBrasil}/100
                        </td>
                        <td className="pl-3 py-2 font-sans text-slate-300">
                          {row.recomendacao}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
