import { useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  Loader2,
  Search,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  buildGeneralRankingRows,
  createBrazilRequestInit,
  estimateCompetitorApproxRoas,
  formatBrl,
  inferListingDataOrigin,
  inferSourcesDataOrigin,
  normalizeFavoriteListingUrl,
  RADAR_PLATFORM_TABS,
  safeFetchJson,
  type CategoryDemandPoint,
  type CategoryTrendReport,
  type DataOriginType,
  type IntelligentCampaignRankItem,
  type MonitoredListing,
  type RadarPlatformTab,
  type RankingEntry,
  type RankingSeedCompetitor,
  type ScalabilityLevel,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import { SparklineChart } from './SparklineChart';

interface GeneralRankingViewProps {
  authToken: string;
  listings: MonitoredListing[];
  storeCompetitors: RankingSeedCompetitor[];
  onExportCsv: (rows: RankingEntry[]) => void;
  favoriteUrls?: Set<string>;
  onToggleFavorite?: (item: {
    titulo: string;
    url: string;
    marketplace: 'Mercado Livre' | 'Shopee' | 'Magalu';
    vendedor?: string;
    preco: number;
    qtdFotos?: number;
    nota?: number;
    full?: boolean;
    catalogo?: boolean;
  }) => Promise<void> | void;
  favoriteBusyUrl?: string | null;
}

type RankingMode = 'intelligent' | 'local' | 'category';

const RANKING_CATEGORY_PRESETS = [
  'Eletroportáteis e Cozinha',
  'Eletrônicos e Áudio Bluetooth',
  'Calçados e Moda Esportiva',
  'Casa, Ferramentas e Organização',
  'Pet Shop e Cuidados Animais',
];

function RankingCategoryDemandChart({ data }: { data: CategoryDemandPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-[#334155] text-xs text-slate-400">
        Curva de demanda indisponível para esta categoria.
      </div>
    );
  }

  const width = 560;
  const height = 190;
  const padX = 36;
  const padY = 22;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const maxVal = Math.max(...data.map((d) => d.indiceDemanda), 100);

  const points = data.map((d, idx) => {
    const x =
      data.length > 1
        ? padX + (idx / (data.length - 1)) * plotW
        : padX + plotW / 2;
    const y = padY + plotH - (Math.max(0, d.indiceDemanda) / maxVal) * plotH;
    return { ...d, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
          padY + plotH
        ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`
      : '';

  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden rounded-xl border border-[#334155]/80 bg-slate-950/60 p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-48 w-full"
          role="img"
          aria-label="Curva de Demanda Mensal da Categoria no Brasil"
        >
          <defs>
            <linearGradient id="rankingCatDemandGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[25, 50, 75, 100].map((tick) => {
            const y = padY + plotH - (tick / maxVal) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="#1E293B"
                  strokeDasharray="3 3"
                />
                <text
                  x={padX - 8}
                  y={y + 3}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="10"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#rankingCatDemandGrad)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((pt, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={`${pt.mes}-${idx}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6 : 4}
                  fill="#0EA5E9"
                  stroke="#0B0F19"
                  strokeWidth="2"
                />
                <text
                  x={pt.x}
                  y={height - 4}
                  textAnchor="middle"
                  fill={isHovered ? '#F8FAFC' : '#94A3B8'}
                  fontSize="10"
                >
                  {pt.mes}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {hoveredIdx !== null && points[hoveredIdx] && (
        <div className="font-tabular text-xs text-sky-300">
          Mês {points[hoveredIdx].mes}: Índice de Demanda{' '}
          <strong>{points[hoveredIdx].indiceDemanda}/100</strong>
        </div>
      )}
    </div>
  );
}

function getTrendLabel(trend: RankingEntry['tendencia']): string {
  if (trend === 'up') return 'Em alta';
  if (trend === 'down') return 'Em queda';
  return 'Estável';
}

function getScalabilityTextClass(level: ScalabilityLevel): string {
  if (level === 'Muito Escalável') return 'text-emerald-400';
  if (level === 'Média') return 'text-amber-300';
  return 'text-rose-400';
}

function matchesLocalPlatform(
  marketplace: string,
  filter: RadarPlatformTab
): boolean {
  if (filter === 'todos') return true;
  const m = marketplace.toLowerCase();
  if (filter === 'mercadolivre') return m.includes('mercado');
  if (filter === 'shopee') return m.includes('shopee');
  if (filter === 'magalu') return m.includes('magalu') || m.includes('magazine');
  return true;
}

export function GeneralRankingView({
  authToken,
  listings,
  storeCompetitors,
  onExportCsv,
  favoriteUrls,
  onToggleFavorite,
  favoriteBusyUrl,
}: GeneralRankingViewProps) {
  const [mode, setMode] = useState<RankingMode>('intelligent');

  // Pesquisa Inteligente de Campanhas Vencedoras (sem exibir nomes de concorrentes)
  const [intelPlatform, setIntelPlatform] = useState<RadarPlatformTab>('todos');
  const [intelQuery, setIntelQuery] = useState('');
  const [intelLoading, setIntelLoading] = useState(false);
  const [intelError, setIntelError] = useState('');
  const [intelCampaigns, setIntelCampaigns] = useState<
    IntelligentCampaignRankItem[]
  >([]);
  const [intelSources, setIntelSources] = useState<string[]>([]);
  const [intelOrigin, setIntelOrigin] = useState<DataOriginType>('estimativa');

  // Catálogo Monitorado Local
  const [rankingSearch, setRankingSearch] = useState('');
  const [localPlatform, setLocalPlatform] = useState<RadarPlatformTab>('todos');
  const [rankingScaleFilter, setRankingScaleFilter] = useState<
    'Todas' | ScalabilityLevel
  >('Todas');
  const [onlyMatchedSimilar, setOnlyMatchedSimilar] = useState(false);
  const [selectedBattleEntry, setSelectedBattleEntry] =
    useState<RankingEntry | null>(null);

  // Relatório Top Nicho por Categoria
  const [categoriaInput, setCategoriaInput] = useState('');
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');
  const [categoryReport, setCategoryReport] = useState<CategoryTrendReport | null>(
    null
  );

  const quickGroups = useMemo(
    () =>
      Array.from(
        new Set(listings.map((l) => l.grupoProduto.trim()).filter(Boolean))
      ).slice(0, 6),
    [listings]
  );

  const rankingRows = useMemo(
    () => buildGeneralRankingRows(listings, storeCompetitors),
    [listings, storeCompetitors]
  );

  const filteredRankingRows = useMemo(() => {
    const query = rankingSearch.trim().toLowerCase();
    return rankingRows.filter((row) => {
      if (!matchesLocalPlatform(row.marketplace, localPlatform)) return false;
      const matchesQuery =
        !query ||
        row.titulo.toLowerCase().includes(query) ||
        row.lojaConcorrente.toLowerCase().includes(query);
      const matchesScale =
        rankingScaleFilter === 'Todas' ||
        row.escalabilidade === rankingScaleFilter;
      const matchesSimilar =
        !onlyMatchedSimilar || row.matchedMyListing !== null;
      return matchesQuery && matchesScale && matchesSimilar;
    });
  }, [
    rankingRows,
    localPlatform,
    rankingSearch,
    rankingScaleFilter,
    onlyMatchedSimilar,
  ]);

  const rankingSummary = useMemo(() => {
    const vendas = filteredRankingRows.reduce(
      (acc, r) => acc + r.vendasPeriodo,
      0
    );
    const faturamento = filteredRankingRows.reduce(
      (acc, r) => acc + r.faturamentoEstimado,
      0
    );
    const confrontos = filteredRankingRows.filter(
      (r) => r.matchedMyListing !== null
    ).length;
    return {
      total: filteredRankingRows.length,
      vendas,
      faturamento,
      confrontos,
    };
  }, [filteredRankingRows]);

  const runIntelligentSearch = async (
    targetQuery: string,
    targetPlatform: RadarPlatformTab
  ) => {
    const clean = targetQuery.trim();
    if (clean.length < 2) {
      setIntelError(
        'Digite um termo de pesquisa (ex: Ração Golden 15kg) para ranquear as campanhas vencedoras no Brasil.'
      );
      return;
    }

    setIntelLoading(true);
    setIntelError('');
    try {
      const res = await safeFetchJson<{
        campaigns?: IntelligentCampaignRankItem[];
        sourcesUsed?: string[];
        origemDados?: DataOriginType;
        error?: string;
      }>(
        '/api/ranking/intelligent',
        createBrazilRequestInit({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            query: clean,
            platform: targetPlatform,
          }),
        })
      );

      const data = res.data || {};
      if (!res.ok) {
        setIntelError(
          res.error ||
            'Não foi possível analisar as campanhas vencedoras nos marketplaces BR.'
        );
        return;
      }

      setIntelCampaigns(Array.isArray(data.campaigns) ? data.campaigns : []);
      const nextSources = Array.isArray(data.sourcesUsed) ? data.sourcesUsed : [];
      setIntelSources(nextSources);
      setIntelOrigin(data.origemDados ?? inferSourcesDataOrigin(nextSources));
    } catch {
      setIntelError('Erro de comunicação ao buscar campanhas vencedoras no Brasil.');
    } finally {
      setIntelLoading(false);
    }
  };

  const runCategoryReport = async (rawCategory: string) => {
    const cleanCat = rawCategory.trim();
    if (cleanCat.length < 2) {
      setCatError(
        'Digite uma categoria ou nicho do Brasil (ex: Eletroportáteis, Pet Shop).'
      );
      return;
    }

    setCatLoading(true);
    setCatError('');
    try {
      const res = await safeFetchJson<{
        report?: CategoryTrendReport;
        error?: string;
      }>(
        '/api/category-report',
        createBrazilRequestInit({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ categoria: cleanCat }),
        })
      );

      const data = res.data || {};
      if (!res.ok || !data.report) {
        setCatError(
          res.error || 'Falha ao consultar relatório da categoria no Brasil.'
        );
        return;
      }
      setCategoryReport(data.report);
    } catch {
      setCatError('Erro de comunicação ao gerar relatório da categoria.');
    } finally {
      setCatLoading(false);
    }
  };

  return (
    <section aria-label="Ranking Geral Inteligente" className="space-y-6">
      {/* Seletor de Modo */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
        <div
          role="tablist"
          aria-label="Modos do Ranking Geral"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'intelligent'}
            onClick={() => setMode('intelligent')}
            data-testid="ranking-mode-intelligent"
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              mode === 'intelligent'
                ? 'bg-sky-500 text-slate-950'
                : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-sky-400/60 hover:text-white'
            }`}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            Campanhas Vencedoras (Pesquisa BR)
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'local'}
            onClick={() => setMode('local')}
            data-testid="ranking-mode-local"
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              mode === 'local'
                ? 'bg-sky-500 text-slate-950'
                : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-sky-400/60 hover:text-white'
            }`}
          >
            <Trophy className="h-4 w-4 shrink-0" />
            Catálogo Monitorado ({rankingRows.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'category'}
            onClick={() => setMode('category')}
            data-testid="ranking-mode-category"
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              mode === 'category'
                ? 'bg-sky-500 text-slate-950'
                : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-sky-400/60 hover:text-white'
            }`}
          >
            <TrendingUp className="h-4 w-4 shrink-0" />
            📈 Top Nicho por Categoria
          </button>
        </div>

        <span className="text-xs text-slate-400">
          Tendências: Verde (Alta) · Amarelo (Estável) · Vermelho (Queda)
        </span>
      </div>

      {/* MODO 1: RANKING GERAL INTELIGENTE POR PLATAFORMA & TERMO (ESTRUTURA DE CAMPANHA) */}
      {mode === 'intelligent' && (
        <div className="space-y-5">
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runIntelligentSearch(intelQuery, intelPlatform);
              }}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={intelQuery}
                  onChange={(e) => setIntelQuery(e.target.value)}
                  placeholder="Digite o termo de pesquisa (ex: Air Fryer 5L, Tênis Corrida, Ração Golden 15kg)..."
                  aria-label="Termo de pesquisa para ranking inteligente de campanhas"
                  data-testid="intelligent-ranking-input"
                  className="min-h-[44px] w-full rounded-xl border border-[#334155] bg-slate-900/85 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={intelLoading}
                data-testid="intelligent-ranking-btn"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {intelLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {intelLoading ? 'Analisando BR...' : 'Analisar Campanhas Vencedoras'}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              {RADAR_PLATFORM_TABS.map((tab) => {
                const active = intelPlatform === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setIntelPlatform(tab.id);
                      if (intelQuery.trim().length >= 2) {
                        void runIntelligentSearch(intelQuery, tab.id);
                      }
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
                      setIntelQuery(grp);
                      void runIntelligentSearch(grp, intelPlatform);
                    }}
                    className="rounded-lg border border-[#334155] bg-slate-900/75 px-2.5 py-1 text-xs text-slate-300 hover:border-sky-400 hover:text-white"
                  >
                    {grp}
                  </button>
                ))}
              </div>
            )}
          </div>

          {intelError && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200"
            >
              {intelError}
            </div>
          )}

          {intelCampaigns.length === 0 && !intelLoading && (
            <div className="glass-card rounded-2xl p-10 text-center">
              <Trophy className="mx-auto h-10 w-10 text-sky-400" />
              <h2 className="font-display mt-3 text-lg font-bold text-slate-100">
                Ranking de Campanhas e Estruturas Vencedoras
              </h2>
              <p className="mx-auto mt-1.5 max-w-xl text-sm text-slate-400">
                Pesquise qualquer produto no Brasil e escolha a plataforma para identificar qual
                estrutura de oferta (estratégia de preço, frete, Full, Catálogo e conversão
                estimada) lidera o ranqueamento, com curva de tendência Verde/Amarelo/Vermelho.
              </p>
            </div>
          )}

          {intelCampaigns.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <div className="flex flex-wrap items-center gap-2">
                  <span>{intelCampaigns.length} campanhas analisadas</span>
                  <DataOriginBadge origin={intelOrigin} />
                </div>
                {intelSources.length > 0 && (
                  <span>Fontes: {intelSources.join(' · ')}</span>
                )}
              </div>

              {intelCampaigns.map((camp) => {
                const medalModifier =
                  camp.posicao === 1
                    ? 'ranking-medal-1'
                    : camp.posicao === 2
                      ? 'ranking-medal-2'
                      : camp.posicao === 3
                        ? 'ranking-medal-3'
                        : '';
                const medalPrefix =
                  camp.posicao === 1
                    ? '🥇 '
                    : camp.posicao === 2
                      ? '🥈 '
                      : camp.posicao === 3
                        ? '🥉 '
                        : '';

                return (
                  <article
                    key={camp.id}
                    data-testid={`intelligent-campaign-${camp.posicao}`}
                    className="ranking-glass-row rounded-2xl p-4 lg:px-5 lg:py-4"
                  >
                    <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[minmax(0,1fr)_165px_210px]">
                      <div className="flex min-w-0 items-start gap-3.5">
                        <div
                          className={`ranking-medal font-tabular flex h-11 min-w-[54px] shrink-0 items-center justify-center rounded-xl px-2 text-sm font-bold ${medalModifier}`}
                        >
                          {medalPrefix}#{camp.posicao}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-bold text-sky-300">
                              {camp.estruturaCampanha}
                            </span>
                            <span aria-hidden="true" className="text-slate-600">
                              ·
                            </span>
                            <span className="text-slate-300">{camp.marketplace}</span>
                            <span aria-hidden="true" className="text-slate-600">
                              ·
                            </span>
                            <span
                              className={`font-semibold ${getScalabilityTextClass(
                                camp.escalabilidade
                              )}`}
                            >
                              {camp.escalabilidade}
                            </span>
                          </div>

                          <h3 className="mt-1 truncate text-sm font-semibold text-slate-100">
                            {camp.tituloOferta}
                          </h3>

                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                            <span>
                              Preço:{' '}
                              <strong className="text-slate-200">
                                {camp.estrategiaPreco}
                              </strong>
                            </span>
                            <span aria-hidden="true" className="hidden sm:inline">·</span>
                            <span>
                              Frete:{' '}
                              <strong className="text-slate-200">
                                {camp.freteEstrategia}
                              </strong>
                            </span>
                          </div>

                          <div className="font-tabular mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                            {(() => {
                              const roas = estimateCompetitorApproxRoas({
                                preco: camp.preco,
                                marketplace: camp.marketplace,
                                full: camp.estruturaCampanha
                                  .toLowerCase()
                                  .includes('full'),
                                catalogo: camp.estruturaCampanha
                                  .toLowerCase()
                                  .includes('cat'),
                                vendasEstimadas: camp.vendasEst,
                              });
                              return (
                                <>
                                  <span>
                                    Oferta:{' '}
                                    <strong className="text-sky-300">
                                      {formatBrl(camp.preco)}
                                    </strong>
                                  </span>
                                  <span>
                                    Conv. Est.:{' '}
                                    <strong className="text-emerald-400">
                                      {camp.conversaoEstPct.toFixed(1)}%
                                    </strong>
                                  </span>
                                  <span>
                                    Vendas Est.:{' '}
                                    <strong className="text-slate-100">
                                      {camp.vendasEst.toLocaleString('pt-BR')} un.
                                    </strong>
                                  </span>
                                  <span>
                                    Fat. Est.:{' '}
                                    <strong className="text-slate-100">
                                      {formatBrl(camp.faturamentoEst)}
                                    </strong>
                                  </span>
                                  <span>
                                    ROAS Aprox.:{' '}
                                    <strong className="text-amber-300">
                                      ~{roas.roasAproximado.toFixed(1)}x
                                    </strong>{' '}
                                    <span className="text-slate-400">
                                      (ACOS {roas.acosAproximadoPct.toFixed(1)}% ·{' '}
                                      {roas.nivelEscalaAds})
                                    </span>
                                  </span>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-start lg:justify-center">
                        <SparklineChart
                          series={camp.sparklineSeries}
                          trend={camp.tendencia}
                          trendLabel={getTrendLabel(camp.tendencia)}
                        />
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <div className="font-tabular rounded-xl border border-[#334155] bg-slate-900/80 px-3 py-1.5 text-right text-xs">
                          <span className="text-slate-400">Score Estrutura: </span>
                          <strong className="text-emerald-400">
                            {camp.scoreEstrategia}/100
                          </strong>
                        </div>
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {camp.url && onToggleFavorite && (
                            <button
                              type="button"
                              disabled={
                                favoriteBusyUrl ===
                                normalizeFavoriteListingUrl(camp.url)
                              }
                              onClick={() =>
                                void onToggleFavorite({
                                  titulo: camp.tituloOferta,
                                  url: camp.url,
                                  marketplace: camp.marketplace,
                                  vendedor: camp.estruturaCampanha,
                                  preco: camp.preco,
                                })
                              }
                              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                                favoriteUrls?.has(
                                  normalizeFavoriteListingUrl(camp.url)
                                )
                                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                                  : 'border-[#334155] bg-slate-900/80 text-slate-300 hover:border-amber-400/60 hover:text-amber-200'
                              }`}
                            >
                              <Star
                                className={`h-3.5 w-3.5 ${
                                  favoriteUrls?.has(
                                    normalizeFavoriteListingUrl(camp.url)
                                  )
                                    ? 'fill-amber-300 text-amber-300'
                                    : ''
                                }`}
                              />
                              {favoriteUrls?.has(
                                normalizeFavoriteListingUrl(camp.url)
                              )
                                ? 'Favoritado'
                                : '⭐ Favoritar'}
                            </button>
                          )}
                          {camp.url && (
                            <a
                              href={camp.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:border-sky-400"
                            >
                              Ver Estrutura BR
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODO 2: CATÁLOGO MONITORADO LOCAL */}
      {mode === 'local' && (
        <div className="space-y-6">
          {/* KPIs Consolidados */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="glass-card glass-card-interactive rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
                <span>Concorrentes Rankeados</span>
                <DataOriginBadge origin="leitura_direta" detail="Catalogo & Config" />
              </div>
              <div className="font-tabular mt-2 text-2xl font-bold text-slate-50">
                {rankingSummary.total}
              </div>
              <div className="mt-1.5 text-xs text-slate-400">
                Lojas e anúncios consolidados
              </div>
            </div>

            <div className="glass-card glass-card-interactive rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
                <span>Vendas Estimadas</span>
                <DataOriginBadge origin="estimativa" detail="Vendas & ROAS" />
              </div>
              <div className="font-tabular mt-2 text-2xl font-bold text-emerald-400">
                {rankingSummary.vendas} un.
              </div>
              <div className="mt-1.5 text-xs text-slate-400">
                Volume total do recorte atual
              </div>
            </div>

            <div className="glass-card glass-card-interactive rounded-2xl p-5">
              <div className="text-xs font-medium text-slate-400">
                Faturamento Bruto Est.
              </div>
              <div className="font-tabular mt-2 text-2xl font-bold text-slate-50">
                {formatBrl(rankingSummary.faturamento)}
              </div>
              <div className="mt-1.5 text-xs text-slate-400">
                Receita estimada concorrente
              </div>
            </div>

            <div className="glass-card glass-card-interactive rounded-2xl p-5">
              <div className="text-xs font-medium text-slate-400">
                Confrontos Diretos
              </div>
              <div className="font-tabular mt-2 text-2xl font-bold text-sky-400">
                {rankingSummary.confrontos}
              </div>
              <div className="mt-1.5 text-xs text-slate-400">
                Similaridade ≥ 45% com seus itens
              </div>
            </div>
          </div>

          {/* Barra de Filtros */}
          <div className="glass-card space-y-3 rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative min-w-[230px] flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={rankingSearch}
                  onChange={(e) => setRankingSearch(e.target.value)}
                  placeholder="Buscar concorrente ou título do anúncio..."
                  aria-label="Buscar concorrente ou título do anúncio"
                  className="min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/75 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/70 p-1">
                  {(
                    [
                      'Todas',
                      'Muito Escalável',
                      'Média',
                      'Não Escalável',
                    ] as const
                  ).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setRankingScaleFilter(level)}
                      className={`min-h-[34px] rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                        rankingScaleFilter === level
                          ? 'bg-sky-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setOnlyMatchedSimilar((v) => !v)}
                  aria-pressed={onlyMatchedSimilar}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    onlyMatchedSimilar
                      ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                      : 'border-[#334155] bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  Parecidos ≥ 45%
                </button>

                <button
                  type="button"
                  onClick={() => onExportCsv(filteredRankingRows)}
                  disabled={filteredRankingRows.length === 0}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/75 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-sky-400/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4 text-sky-400" />
                  Exportar CSV (Excel)
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {RADAR_PLATFORM_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLocalPlatform(tab.id)}
                  className={`min-h-[32px] rounded-xl px-3 py-1 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    localPlatform === tab.id
                      ? 'border border-sky-400 bg-sky-500/20 text-sky-300'
                      : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {filteredRankingRows.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center">
              <h2 className="font-display text-lg font-semibold text-slate-100">
                {rankingRows.length === 0
                  ? 'Nenhum concorrente coletado ainda'
                  : 'Nenhum concorrente encontrado neste filtro'}
              </h2>
              <p className="mt-1.5 text-sm text-slate-400">
                {rankingRows.length === 0
                  ? 'Cadastre concorrentes na aba Configuracao ou Lojas_Monitoradas para alimentar o catálogo local, ou use a aba Campanhas Vencedoras acima.'
                  : 'Ajuste o termo de busca ou limpe o filtro para visualizar todo o ranking.'}
              </p>
              {rankingRows.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setRankingSearch('');
                    setLocalPlatform('todos');
                    setRankingScaleFilter('Todas');
                    setOnlyMatchedSimilar(false);
                  }}
                  className="mt-4 inline-flex min-h-[40px] items-center rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
                >
                  Limpar Filtros
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRankingRows.map((row) => {
                const medalModifier =
                  row.posicao === 1
                    ? 'ranking-medal-1'
                    : row.posicao === 2
                      ? 'ranking-medal-2'
                      : row.posicao === 3
                        ? 'ranking-medal-3'
                        : '';
                const medalPrefix =
                  row.posicao === 1
                    ? '🥇 '
                    : row.posicao === 2
                      ? '🥈 '
                      : row.posicao === 3
                        ? '🥉 '
                        : '';

                return (
                  <article
                    key={row.id}
                    className="ranking-glass-row rounded-2xl p-4 lg:px-5 lg:py-4"
                  >
                    <div className="grid grid-cols-1 items-center gap-3.5 lg:grid-cols-[minmax(0,1fr)_156px_292px]">
                      <div className="flex min-w-0 items-start gap-3.5">
                        <div
                          className={`ranking-medal font-tabular flex h-11 min-w-[52px] shrink-0 items-center justify-center rounded-xl px-2 text-sm font-bold ${medalModifier}`}
                        >
                          {medalPrefix}#{row.posicao}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span className="font-semibold text-sky-300">
                              {row.lojaConcorrente}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{row.marketplace}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-semibold ${getScalabilityTextClass(
                                row.escalabilidade
                              )}`}
                            >
                              {row.escalabilidade}
                            </span>
                          </div>

                          <h2 className="mt-1 truncate text-base font-semibold text-slate-50">
                            {row.titulo}
                          </h2>

                          <div className="font-tabular mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-slate-300">
                            {(() => {
                              const roas = estimateCompetitorApproxRoas({
                                preco: row.preco,
                                marketplace: row.marketplace,
                                full: row.full,
                                catalogo: row.catalogo,
                                nota: row.nota,
                                vendasEstimadas: row.vendasPeriodo,
                              });
                              return (
                                <>
                                  <span className="whitespace-nowrap">
                                    Preço:{' '}
                                    <strong className="text-sky-300">
                                      {formatBrl(row.preco)}
                                    </strong>
                                  </span>
                                  <span className="whitespace-nowrap">
                                    Estoque:{' '}
                                    <strong
                                      className={
                                        row.estoqueAtual === 0
                                          ? 'text-rose-400'
                                          : 'text-slate-100'
                                      }
                                    >
                                      {row.estoqueAtual} un.
                                    </strong>
                                  </span>
                                  <span className="whitespace-nowrap">
                                    Vendas:{' '}
                                    <strong className="text-emerald-400">
                                      {row.vendasPeriodo} un.
                                    </strong>
                                  </span>
                                  <span className="whitespace-nowrap">
                                    Fat. Bruto:{' '}
                                    <strong className="text-slate-100">
                                      {formatBrl(row.faturamentoEstimado)}
                                    </strong>
                                  </span>
                                  <span className="whitespace-nowrap">
                                    ROAS Aprox.:{' '}
                                    <strong className="text-amber-300">
                                      ~{roas.roasAproximado.toFixed(1)}x
                                    </strong>
                                  </span>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-start lg:justify-center">
                        <SparklineChart
                          series={row.sparklineSeries}
                          trend={row.tendencia}
                          trendLabel={getTrendLabel(row.tendencia)}
                        />
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        {row.matchedMyListing && row.battleScore !== null ? (
                          <button
                            type="button"
                            onClick={() => setSelectedBattleEntry(row)}
                            className="compare-hover-box flex min-h-[48px] w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left"
                          >
                            <span className="min-w-0 text-xs text-slate-200">
                              <span className="block whitespace-nowrap font-medium text-slate-300">
                                Anúncio parecido com o seu
                              </span>
                              <span className="font-tabular mt-0.5 block font-bold text-sky-300">
                                Nota: {row.battleScore.toFixed(1)}/10
                              </span>
                            </span>
                            <span className="compare-hover-cta inline-flex shrink-0 items-center rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap">
                              ⚔️ Comparar
                            </span>
                          </button>
                        ) : (
                          <div className="flex min-h-[48px] w-full items-center justify-center rounded-xl border border-dashed border-[#334155] px-3 py-2 text-center text-xs text-slate-500">
                            Sem equivalente ≥ 45% no seu catálogo
                          </div>
                        )}
                        {row.url && onToggleFavorite && (
                          <button
                            type="button"
                            disabled={
                              favoriteBusyUrl ===
                              normalizeFavoriteListingUrl(row.url)
                            }
                            onClick={() =>
                              void onToggleFavorite({
                                titulo: row.titulo,
                                url: row.url,
                                marketplace:
                                  row.marketplace === 'Shopee'
                                    ? 'Shopee'
                                    : row.marketplace === 'Magalu'
                                      ? 'Magalu'
                                      : 'Mercado Livre',
                                vendedor: row.lojaConcorrente,
                                preco: row.preco,
                                nota: row.nota,
                                full: row.full,
                                catalogo: row.catalogo,
                              })
                            }
                            className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition whitespace-nowrap ${
                              favoriteUrls?.has(
                                normalizeFavoriteListingUrl(row.url)
                              )
                                ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                                : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:border-amber-400/60 hover:text-amber-200'
                            }`}
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                favoriteUrls?.has(
                                  normalizeFavoriteListingUrl(row.url)
                                )
                                  ? 'fill-amber-300 text-amber-300'
                                  : ''
                              }`}
                            />
                            {favoriteUrls?.has(
                              normalizeFavoriteListingUrl(row.url)
                            )
                              ? 'Favoritado'
                              : '⭐ Favoritar'}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODO 3: RELATÓRIO TOP NICHO POR CATEGORIA */}
      {mode === 'category' && (
        <div className="space-y-6">
          <div className="glass-card space-y-4 rounded-2xl p-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runCategoryReport(categoriaInput);
              }}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="text"
                value={categoriaInput}
                onChange={(e) => setCategoriaInput(e.target.value)}
                placeholder="Digite qualquer Categoria / Nicho no Brasil (ex: Fones Bluetooth, Panelas Inox, Ração Cães)..."
                aria-label="Categoria ou nicho para relatório executivo no Ranking Geral"
                data-testid="ranking-category-input"
                className="min-h-[44px] flex-1 rounded-xl border border-[#334155] bg-slate-900/85 px-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={catLoading}
                data-testid="ranking-category-btn"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {catLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {catLoading ? 'Consultando Brasil...' : 'Gerar Relatório Top Nicho'}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">Nichos BR:</span>
              {RANKING_CATEGORY_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setCategoriaInput(preset);
                    void runCategoryReport(preset);
                  }}
                  className="min-h-[34px] rounded-xl border border-[#334155] bg-slate-900/75 px-3 py-1 text-xs font-medium text-slate-300 transition hover:border-sky-400 hover:text-white whitespace-nowrap shrink-0"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {catError && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200"
            >
              {catError}
            </div>
          )}

          {!categoryReport && !catLoading && (
            <div className="glass-card rounded-2xl p-10 text-center">
              <TrendingUp className="mx-auto h-10 w-10 text-sky-400" />
              <h2 className="font-display mt-3 text-lg font-bold text-slate-100">
                Relatório Top Nicho por Categoria (Brasil)
              </h2>
              <p className="mx-auto mt-1.5 max-w-xl text-sm text-slate-400">
                Consulte os produtos mais vendidos de qualquer categoria brasileira com
                ticket médio em R$, ROAS aproximado dos campeões, curva de demanda e
                oportunidade de entrada.
              </p>
            </div>
          )}

          {categoryReport && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="glass-card rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
                    <span>Ticket Médio da Categoria</span>
                    <DataOriginBadge
                      origin={
                        categoryReport.origemDados ??
                        inferSourcesDataOrigin(categoryReport.sourcesUsed)
                      }
                    />
                  </div>
                  <div className="font-tabular mt-2 text-2xl font-bold text-sky-300">
                    {formatBrl(categoryReport.ticketMedio)}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {categoryReport.categoria}
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-medium text-slate-400">
                    Crescimento de Demanda
                  </div>
                  <div
                    className={`font-tabular mt-2 text-2xl font-bold ${
                      categoryReport.crescimentoDemandaPct >= 0
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {categoryReport.crescimentoDemandaPct >= 0 ? '+' : ''}
                    {categoryReport.crescimentoDemandaPct.toFixed(1)}%
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Tendência recente no mercado BR
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-medium text-slate-400">
                    Nível de Concorrência
                  </div>
                  <div
                    className={`mt-2 text-2xl font-bold ${
                      categoryReport.nivelConcorrencia === 'Baixa'
                        ? 'text-emerald-400'
                        : categoryReport.nivelConcorrencia === 'Alta'
                          ? 'text-rose-400'
                          : 'text-amber-300'
                    }`}
                  >
                    {categoryReport.nivelConcorrencia}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Saturação de oferta e Buy Box
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/5 p-5">
                <div className="text-xs font-bold text-emerald-400">
                  Oportunidade de Entrada Identificada
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">
                  {categoryReport.oportunidadeEntrada}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="glass-card rounded-2xl p-5 lg:col-span-7">
                  <h3 className="font-display mb-3 text-sm font-bold text-slate-100">
                    Curva de Demanda Mensal (Base 100)
                  </h3>
                  <RankingCategoryDemandChart
                    data={categoryReport.curvaDemandaMensal}
                  />
                </div>

                <div className="glass-card rounded-2xl p-5 lg:col-span-5">
                  <h3 className="font-display mb-3 text-sm font-bold text-slate-100">
                    Recomendações Práticas de Entrada
                  </h3>
                  <ul className="space-y-2.5 text-xs text-slate-300">
                    {categoryReport.recomendacoesPraticas.map((rec, i) => (
                      <li
                        key={i}
                        className="rounded-xl border border-[#334155]/70 bg-slate-900/65 p-3"
                      >
                        <span className="font-bold text-sky-300">{i + 1}. </span>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {categoryReport.topProdutos.length > 0 && (
                <div className="glass-card rounded-2xl p-5">
                  <h3 className="font-display mb-3 text-sm font-bold text-slate-100">
                    Top Produtos Mais Vendidos da Categoria (Brasil)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#334155] text-slate-400">
                          <th className="py-2 pr-3 font-semibold">Produto</th>
                          <th className="px-3 py-2 font-semibold">Canal Dominante</th>
                          <th className="px-3 py-2 font-semibold">Preço Médio</th>
                          <th className="px-3 py-2 font-semibold">ROAS Aprox.</th>
                          <th className="px-3 py-2 font-semibold">Vendas/Mês Est.</th>
                          <th className="px-3 py-2 font-semibold">% Full / Catálogo</th>
                          <th className="px-3 py-2 font-semibold">Estratégia Vencedora</th>
                          <th className="pl-3 py-2 text-right font-semibold">Ref.</th>
                        </tr>
                      </thead>
                      <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                        {categoryReport.topProdutos.map((prod, idx) => {
                          const roas = estimateCompetitorApproxRoas({
                            preco: prod.precoMedio,
                            marketplace: prod.marketplaceDominante,
                            full: prod.pctFull >= 50,
                            catalogo: prod.pctCatalogo >= 50,
                            vendasEstimadas: prod.vendasMensaisEst,
                            precoReferenciaMercado: categoryReport.ticketMedio,
                          });
                          return (
                            <tr
                              key={`${prod.produto}-${idx}`}
                              className="hover:bg-slate-800/35"
                            >
                              <td className="py-2.5 pr-3 font-sans font-semibold text-slate-100">
                                {prod.produto}
                              </td>
                              <td className="px-3 py-2.5 font-sans text-sky-300">
                                {prod.marketplaceDominante}
                              </td>
                              <td className="px-3 py-2.5 font-bold text-emerald-400">
                                {formatBrl(prod.precoMedio)}
                              </td>
                              <td className="px-3 py-2.5 font-bold text-amber-300">
                                ~{roas.roasAproximado.toFixed(1)}x
                              </td>
                              <td className="px-3 py-2.5">
                                {prod.vendasMensaisEst.toLocaleString('pt-BR')} un.
                              </td>
                              <td className="px-3 py-2.5">
                                {prod.pctFull}% Full · {prod.pctCatalogo}% Cat.
                              </td>
                              <td className="max-w-xs px-3 py-2.5 font-sans text-slate-300">
                                {prod.destaqueEstrategia}
                              </td>
                              <td className="pl-3 py-2.5 text-right">
                                {prod.urlReferencia ? (
                                  <a
                                    href={prod.urlReferencia}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200"
                                  >
                                    BR <ExternalLink className="h-3 w-3" />
                                  </a>
                                ) : (
                                  <span className="text-slate-500">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Modal Auditoria de Batalha */}
      {selectedBattleEntry && selectedBattleEntry.matchedMyListing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="battle-modal-title"
        >
          <div className="glass-card w-full max-w-2xl rounded-2xl p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#334155] pb-4">
              <div>
                <div className="text-xs font-medium text-sky-300">
                  Similaridade {selectedBattleEntry.similarityPct.toFixed(0)}% ·{' '}
                  <span className="font-tabular">
                    Nota {selectedBattleEntry.battleScore?.toFixed(1)}/10
                  </span>
                </div>
                <h2
                  id="battle-modal-title"
                  className="font-display mt-1 text-lg font-bold text-slate-50"
                >
                  Auditoria de Batalha: Você vs. {selectedBattleEntry.lojaConcorrente}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBattleEntry(null)}
                aria-label="Fechar auditoria de batalha"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#334155] text-xs text-slate-400">
                    <th className="py-2.5 pr-3 font-semibold">Critério</th>
                    <th className="px-3 py-2.5 font-semibold text-sky-300">
                      Seu Anúncio
                    </th>
                    <th className="pl-3 py-2.5 font-semibold text-amber-300">
                      Concorrente (#{selectedBattleEntry.posicao})
                    </th>
                  </tr>
                </thead>
                <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                  <tr>
                    <td className="py-2.5 pr-3 font-sans text-xs text-slate-400">
                      Título
                    </td>
                    <td className="px-3 py-2.5 font-sans text-xs">
                      {selectedBattleEntry.matchedMyListing.titulo}
                    </td>
                    <td className="pl-3 py-2.5 font-sans text-xs">
                      {selectedBattleEntry.titulo}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans text-xs text-slate-400">
                      Preço
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-100">
                      {formatBrl(selectedBattleEntry.matchedMyListing.preco)}
                    </td>
                    <td className="pl-3 py-2.5 font-semibold text-slate-100">
                      {formatBrl(selectedBattleEntry.preco)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans text-xs text-slate-400">
                      Estoque Atual
                    </td>
                    <td className="px-3 py-2.5">
                      {selectedBattleEntry.matchedMyListing.estoqueAtual} un.
                    </td>
                    <td className="pl-3 py-2.5">
                      {selectedBattleEntry.estoqueAtual} un.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans text-xs text-slate-400">
                      Vendas no Período
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-emerald-400">
                      {selectedBattleEntry.matchedMyListing.vendasHoje} un.
                    </td>
                    <td className="pl-3 py-2.5 font-semibold text-emerald-400">
                      {selectedBattleEntry.vendasPeriodo} un.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans text-xs text-slate-400">
                      FULL / Catálogo
                    </td>
                    <td className="px-3 py-2.5 font-sans text-xs">
                      {selectedBattleEntry.matchedMyListing.full ? 'FULL' : 'Padrão'}{' '}
                      ·{' '}
                      {selectedBattleEntry.matchedMyListing.catalogo
                        ? 'Catálogo'
                        : 'Clássico'}
                    </td>
                    <td className="pl-3 py-2.5 font-sans text-xs">
                      {selectedBattleEntry.full ? 'FULL' : 'Padrão'} ·{' '}
                      {selectedBattleEntry.catalogo ? 'Catálogo' : 'Clássico'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans text-xs text-slate-400">
                      Avaliação
                    </td>
                    <td className="px-3 py-2.5">
                      {selectedBattleEntry.matchedMyListing.nota.toFixed(1)}
                    </td>
                    <td className="pl-3 py-2.5">
                      {selectedBattleEntry.nota.toFixed(1)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedBattleEntry(null)}
                className="min-h-[40px] rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                Fechar Auditoria
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
