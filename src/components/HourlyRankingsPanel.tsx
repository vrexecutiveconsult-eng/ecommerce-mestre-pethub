import { useMemo, useState } from 'react';
import {
  Clock,
  ExternalLink,
  Eye,
  ImageOff,
  LifeBuoy,
  RefreshCw,
  ShoppingBag,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  buildOfficialHourlyRankings,
  computeWindowConversionPct,
  formatBrl,
  resolveRealListingDisplayTitle,
  sanitizeBrasiliaTimestampLabel,
} from '../utils/ecommerceLogic';
import {
  mapPeriodToWindowField,
  normalizeMlMetricsPeriodKey,
  type MlDailyPurchasePoint,
  type MlItemRealMetrics,
  type MlMetricsPeriodKey,
  type MlMetricsPeriodWindowAlias,
  type MlRealMetricsResponse,
} from '../types/mlMetrics';

type RankingTabId = 'maisAcessados' | 'maisComprados' | 'maiorConversao';

interface HourlyRankingsPanelProps {
  metrics: MlRealMetricsResponse | null;
  loading: boolean;
  refreshing: boolean;
  periodo: MlMetricsPeriodWindowAlias | string;
  onChangePeriodo: (p: MlMetricsPeriodKey) => void;
  onManualRefresh: () => void;
  onOpenInRescue?: (item: MlItemRealMetrics) => void;
  compactLimit?: number;
}

const PERIOD_OPTIONS: Array<{ id: MlMetricsPeriodKey; label: string }> = [
  { id: '24h', label: '24h' },
  { id: '7d', label: '7d' },
  { id: '15d', label: '15d' },
  { id: '30d', label: '30d' },
];

function HourlyRankThumbnail({ src, alt }: { src?: string; alt: string }) {
  const [broken, setBroken] = useState(false);
  const safeSrc = useMemo(() => {
    const clean = String(src || '').trim();
    if (!clean) return '';
    return clean.startsWith('http://') ? `https://${clean.slice(7)}` : clean;
  }, [src]);

  if (!safeSrc || broken) {
    return (
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#334155] bg-slate-900/90 text-slate-500"
        title={alt}
      >
        <ImageOff className="h-4 w-4" />
      </div>
    );
  }
  return (
    <img
      src={safeSrc}
      alt={alt}
      loading="lazy"
      onError={() => setBroken(true)}
      className="h-11 w-11 shrink-0 rounded-xl border border-[#334155] bg-slate-950 object-cover"
    />
  );
}

export function PurchaseHistorySparkline({
  historicoDiario,
  historicoHorario,
  horarioPico,
}: {
  historicoDiario?: MlDailyPurchasePoint[];
  historicoHorario?: number[];
  horarioPico?: string;
}) {
  const { bars, modeLabel } = useMemo(() => {
    const daily = Array.isArray(historicoDiario) ? historicoDiario.slice(-14) : [];
    const totalDailyUnits = daily.reduce((acc, d) => acc + (d.unidades || 0), 0);
    if (daily.length > 0 && totalDailyUnits > 0) {
      return {
        bars: daily.map((d) => ({
          label: d.dataBr,
          value: d.unidades,
          title: `${d.dataBr}: ${d.unidades} un. (${formatBrl(d.faturamento)})`,
        })),
        modeLabel: `Últimos ${daily.length} dias`,
      };
    }

    const hourly = Array.isArray(historicoHorario) ? historicoHorario : [];
    const sliced = hourly.length === 24 ? hourly : Array(24).fill(0);
    return {
      bars: sliced.map((val, h) => ({
        label: `${String(h).padStart(2, '0')}h`,
        value: val,
        title: `${String(h).padStart(2, '0')}h: ${val} un.`,
      })),
      modeLabel:
        horarioPico && horarioPico !== '—' ? `Pico ${horarioPico}` : 'Curva 00h–23h',
    };
  }, [historicoDiario, historicoHorario, horarioPico]);

  const maxVal = Math.max(...bars.map((b) => b.value), 1);
  const hasAny = bars.some((b) => b.value > 0);

  return (
    <div className="flex flex-col items-end gap-1">
      <div
        className="flex h-7 items-end gap-[2px] rounded-md border border-[#334155]/70 bg-slate-950/75 px-1.5 py-1"
        title={
          hasAny
            ? `Histórico real de compras (${modeLabel})`
            : 'Sem pedidos pagos neste recorte'
        }
      >
        {bars.map((b, idx) => {
          const pct = b.value > 0 ? Math.max(18, Math.round((b.value / maxVal) * 100)) : 8;
          return (
            <span
              key={`${b.label}-${idx}`}
              title={b.title}
              className={`w-[3px] rounded-t-xs transition-all ${
                b.value > 0 ? 'bg-emerald-400' : 'bg-slate-700/60'
              }`}
              style={{ height: `${pct}%` }}
            />
          );
        })}
      </div>
      <span className="font-tabular text-[10px] text-slate-400">
        {hasAny ? modeLabel : '0 pedidos no recorte'}
      </span>
    </div>
  );
}

export function HourlyRankingsPanel({
  metrics,
  loading,
  refreshing,
  periodo,
  onChangePeriodo,
  onManualRefresh,
  onOpenInRescue,
  compactLimit = 8,
}: HourlyRankingsPanelProps) {
  const [activeTab, setActiveTab] = useState<RankingTabId>('maisAcessados');
  const [showAll, setShowAll] = useState(false);

  const normalizedPeriodo = normalizeMlMetricsPeriodKey(periodo);
  const windowKey = mapPeriodToWindowField(periodo);

  const effectiveRankings = useMemo(() => {
    if (metrics?.items && metrics.items.length > 0) {
      return buildOfficialHourlyRankings(metrics.items, normalizedPeriodo);
    }
    return (
      metrics?.rankings ?? {
        maisAcessados: [],
        maisComprados: [],
        maiorConversao: [],
      }
    );
  }, [metrics, normalizedPeriodo]);

  const activeTabList = effectiveRankings[activeTab] || [];

  const rankedItems = useMemo(() => {
    return showAll ? activeTabList : activeTabList.slice(0, compactLimit);
  }, [activeTabList, showAll, compactLimit]);

  const totalTabCount = activeTabList.length;

  if (!metrics?.hasConnectedOAuth && !loading) {
    return null;
  }

  return (
    <section
      aria-label="Ranking Horário Oficial Mercado Livre"
      data-testid="hourly-rankings-panel"
      className="glass-card rounded-2xl border border-white/[0.08] p-5 space-y-4"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-400" />
            <h3 className="font-display text-sm font-bold text-slate-100">
              Ranking Horário Oficial
            </h3>
            <span className="text-xs text-slate-400">
              · Leitura direta (atualização a cada 5 min)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3 text-cyan-400" />
              {sanitizeBrasiliaTimestampLabel(metrics?.atualizadoEmBr)
                ? `Atualizado em ${sanitizeBrasiliaTimestampLabel(metrics?.atualizadoEmBr)}`
                : 'Carregando dados oficiais...'}
            </span>
            {sanitizeBrasiliaTimestampLabel(metrics?.proximaAtualizacaoEmBr) && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Próxima: {sanitizeBrasiliaTimestampLabel(metrics?.proximaAtualizacaoEmBr)}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Período das métricas reais"
            className="flex items-center gap-0.5 rounded-lg border border-white/10 bg-slate-950/70 p-0.5"
          >
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangePeriodo(opt.id)}
                data-testid={`ml-period-${opt.id}`}
                className={`h-7 rounded-md px-2.5 text-xs font-semibold transition ${
                  normalizedPeriodo === opt.id
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={refreshing || loading}
            onClick={onManualRefresh}
            data-testid="refresh-hourly-ranking-btn"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-xs font-semibold text-emerald-300 transition hover:border-emerald-400/50 hover:bg-emerald-500/10 disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing || loading ? 'animate-spin' : ''}`}
            />
            {refreshing ? 'Atualizando...' : 'Atualizar'}
          </button>
        </div>
      </div>

      {/* Abas Rápidas do Ranking */}
      <div
        role="tablist"
        aria-label="Critérios de ranking horário"
        className="flex flex-wrap items-center gap-2 border-b border-[#334155]/70 pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'maisAcessados'}
          onClick={() => setActiveTab('maisAcessados')}
          data-testid="ranking-tab-acessados"
          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
            activeTab === 'maisAcessados'
              ? 'bg-sky-500 text-slate-950'
              : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-sky-400/60 hover:text-white'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          Mais Acessados ({effectiveRankings.maisAcessados.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'maisComprados'}
          onClick={() => setActiveTab('maisComprados')}
          data-testid="ranking-tab-comprados"
          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
            activeTab === 'maisComprados'
              ? 'bg-emerald-500 text-slate-950'
              : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-emerald-400/60 hover:text-white'
          }`}
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          Mais Comprados ({effectiveRankings.maisComprados.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'maiorConversao'}
          onClick={() => setActiveTab('maiorConversao')}
          data-testid="ranking-tab-conversao"
          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
            activeTab === 'maiorConversao'
              ? 'bg-amber-400 text-slate-950'
              : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-amber-400/60 hover:text-white'
          }`}
        >
          <Zap className="h-3.5 w-3.5" />
          Melhor Conversão % ({effectiveRankings.maiorConversao.length})
        </button>
      </div>

      {loading && rankedItems.length === 0 ? (
        <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-400">
          <RefreshCw className="h-4 w-4 animate-spin text-sky-400" />
          Consultando visitas e pedidos pagos oficiais no Mercado Livre...
        </div>
      ) : rankedItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#334155] p-6 text-center text-xs text-slate-400">
          {activeTab === 'maisAcessados'
            ? `Nenhum anúncio com visitas reais registradas no período (${normalizedPeriodo}).`
            : activeTab === 'maisComprados'
              ? `Nenhum anúncio com unidades vendidas registradas no período (${normalizedPeriodo}).`
              : `Nenhum anúncio com visitas reais para cálculo de conversão em (${normalizedPeriodo}).`}
        </div>
      ) : (
        <div className="space-y-2.5">
          {rankedItems.map((item, idx) => {
            const win = item.janelas[windowKey];
            const convPct = computeWindowConversionPct(win.visitas, win.unidades);
            const displayTitle = resolveRealListingDisplayTitle({
              titulo: item.titulo,
              itemId: item.itemId,
              sellerSku: item.sellerSku,
              permalink: item.url,
            });
            return (
              <article
                key={`${activeTab}-${normalizedPeriodo}-${item.itemId}`}
                data-testid={`hourly-rank-item-${item.itemId}`}
                className="listing-card-interactive flex flex-col gap-3 rounded-xl border border-[#334155]/80 bg-slate-900/65 p-3.5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span
                    className={`font-tabular inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${
                      idx === 0
                        ? 'border-amber-400/60 bg-amber-500/20 text-amber-300'
                        : idx === 1
                          ? 'border-slate-400/50 bg-slate-500/20 text-slate-200'
                          : idx === 2
                            ? 'border-orange-500/50 bg-orange-500/15 text-orange-300'
                            : 'border-[#334155] bg-slate-950/70 text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </span>

                  <HourlyRankThumbnail src={item.thumbnail} alt={displayTitle} />

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      <span className="font-mono font-bold text-sky-300">
                        {item.sellerSku ? `${item.sellerSku} · ${item.itemId}` : item.itemId}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.nomeConta}</span>
                      {item.full && (
                        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                          FULL
                        </span>
                      )}
                      {item.catalogo && (
                        <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                          Catálogo
                        </span>
                      )}
                      <span className="font-tabular text-slate-300">
                        Estoque: {item.estoqueAtual} un.
                      </span>
                    </div>

                    <div className="flex items-start gap-2">
                      <h4
                        title={displayTitle}
                        className="line-clamp-2 text-xs font-semibold text-slate-100 sm:text-sm"
                      >
                        {displayTitle}
                      </h4>
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Abrir ${displayTitle}`}
                          className="mt-0.5 shrink-0 text-slate-400 hover:text-sky-300"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 lg:justify-end">
                  <div className="font-tabular grid grid-cols-2 gap-x-4 gap-y-2 text-right text-xs sm:grid-cols-5 sm:gap-3">
                    <div>
                      <div className="font-sans text-[10px] text-slate-400">Preço</div>
                      <div className="font-bold text-slate-100">
                        {formatBrl(item.preco)}
                      </div>
                    </div>
                    <div>
                      <div className="font-sans text-[10px] text-slate-400">
                        Visitas ({normalizedPeriodo})
                      </div>
                      <div className="font-bold text-sky-300">
                        {win.visitas.toLocaleString('pt-BR')}
                      </div>
                    </div>
                    <div>
                      <div className="font-sans text-[10px] text-slate-400">
                        Vendas ({normalizedPeriodo})
                      </div>
                      <div className="font-bold text-emerald-400">
                        {win.unidades.toLocaleString('pt-BR')} un.
                      </div>
                    </div>
                    <div>
                      <div className="font-sans text-[10px] text-slate-400">
                        Faturamento ({normalizedPeriodo})
                      </div>
                      <div className="font-bold text-cyan-300">
                        {formatBrl(win.faturamento)}
                      </div>
                    </div>
                    <div>
                      <div className="font-sans text-[10px] text-slate-400">
                        Conversão %
                      </div>
                      <div className="font-bold text-amber-300">
                        {convPct.toFixed(2)}%
                      </div>
                    </div>
                  </div>

                  <PurchaseHistorySparkline
                    historicoDiario={item.historicoDiario}
                    historicoHorario={item.historicoHorario}
                    horarioPico={item.horarioPico}
                  />

                  {onOpenInRescue && (
                    <button
                      type="button"
                      onClick={() => onOpenInRescue(item)}
                      title="Abrir diagnóstico completo OAuth no Resgate de Anúncio"
                      className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-300 transition hover:bg-sky-500/20 whitespace-nowrap"
                    >
                      <LifeBuoy className="h-3.5 w-3.5" />
                      Diagnosticar
                    </button>
                  )}
                </div>
              </article>
            );
          })}

          {totalTabCount > compactLimit && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="rounded-xl border border-[#334155] bg-slate-900/75 px-4 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-sky-400 hover:text-white"
              >
                {showAll
                  ? `Mostrar Top ${compactLimit}`
                  : `Ver todos os ${totalTabCount} anúncios no ranking`}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
