import { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Compass,
  ExternalLink,
  Layers,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  createBrazilRequestInit,
  detectOfferKitVsUnit,
  formatBrl,
  inferListingDataOrigin,
  inferSourcesDataOrigin,
  normalizeFavoriteListingUrl,
  parseMarketSweepRowDetails,
  RADAR_PLATFORM_TABS,
  safeFetchJson,
  type CategoryDemandPoint,
  type CategoryTrendReport,
  type CompetitiveSweepAudit,
  type DataOriginType,
  type MarketSweepSummaryRow,
  type MonitoredListing,
  type RadarKpis,
  type RadarListing,
  type RadarPlatformTab,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';

interface CompetitiveSweepViewProps {
  authToken: string;
  listings: MonitoredListing[];
  marketSweeps?: MarketSweepSummaryRow[];
  onMarketSweepsUpdated?: (sweeps: MarketSweepSummaryRow[]) => void;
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

type SweepSubTab = 'sweep' | 'category';

const CATEGORY_PRESETS = [
  'Eletroportáteis e Cozinha',
  'Eletrônicos e Áudio Bluetooth',
  'Calçados e Moda Esportiva',
  'Casa, Ferramentas e Organização',
  'Pet Shop e Cuidados Animais',
];

function CategoryDemandChart({ data }: { data: CategoryDemandPoint[] }) {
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
      data.length > 1 ? padX + (idx / (data.length - 1)) * plotW : padX + plotW / 2;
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
            <linearGradient id="catDemandGrad" x1="0" y1="0" x2="0" y2="1">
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

          {areaPath && <path d={areaPath} fill="url(#catDemandGrad)" />}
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

export function CompetitiveSweepView({
  authToken,
  listings,
  marketSweeps = [],
  onMarketSweepsUpdated,
  favoriteUrls,
  onToggleFavorite,
  favoriteBusyUrl,
}: CompetitiveSweepViewProps) {
  const [subTab, setSubTab] = useState<SweepSubTab>('sweep');

  // Estados da Varredura Competitiva & Raio-X
  const [platform, setPlatform] = useState<RadarPlatformTab>('todos');
  const [query, setQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('');
  const [sweepLoading, setSweepLoading] = useState(false);
  const [hourlyLoading, setHourlyLoading] = useState(false);
  const [hourlyFeedback, setHourlyFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [sweepError, setSweepError] = useState('');
  const [sweepItems, setSweepItems] = useState<RadarListing[]>([]);
  const [sweepAudit, setSweepAudit] = useState<CompetitiveSweepAudit | null>(null);
  const [sweepKpis, setSweepKpis] = useState<RadarKpis | null>(null);
  const [sweepSources, setSweepSources] = useState<string[]>([]);
  const [sweepGroundingUrls, setSweepGroundingUrls] = useState<string[]>([]);
  const [sweepOrigin, setSweepOrigin] = useState<DataOriginType>('estimativa');
  const [deletingSweepKey, setDeletingSweepKey] = useState<string | null>(null);

  // Estados do Relatório Top Nicho por Categoria
  const [categoriaInput, setCategoriaInput] = useState('');
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');
  const [categoryReport, setCategoryReport] = useState<CategoryTrendReport | null>(
    null
  );

  const monitoredGroups = useMemo(
    () =>
      Array.from(
        new Set(listings.map((l) => l.grupoProduto.trim()).filter(Boolean))
      ).sort(),
    [listings]
  );

  const runCompetitiveSweep = async (
    targetQuery: string,
    targetPlatform: RadarPlatformTab
  ) => {
    const clean = targetQuery.trim();
    if (clean.length < 2) {
      setSweepError(
        'Digite um termo de produto ou selecione um grupo monitorado para varredura.'
      );
      return;
    }

    setSweepLoading(true);
    setSweepError('');
    try {
      const res = await safeFetchJson<{
        items?: RadarListing[];
        audit?: CompetitiveSweepAudit;
        kpis?: RadarKpis;
        marketSweeps?: MarketSweepSummaryRow[];
        sourcesUsed?: string[];
        groundingUrls?: string[];
        origemDados?: DataOriginType;
        error?: string;
      }>(
        '/api/competitive-sweep',
        createBrazilRequestInit({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            query: clean,
            platform: targetPlatform,
            saveToHistory: true,
          }),
        })
      );

      const data = res.data || {};
      if (!res.ok) {
        setSweepError(
          res.error || 'Não foi possível concluir a varredura nos domínios .com.br.'
        );
        return;
      }

      setSweepItems(Array.isArray(data.items) ? data.items : []);
      setSweepAudit(data.audit || null);
      setSweepKpis(data.kpis || null);
      const nextSources = Array.isArray(data.sourcesUsed) ? data.sourcesUsed : [];
      setSweepSources(nextSources);
      setSweepGroundingUrls(
        Array.isArray(data.groundingUrls) ? data.groundingUrls : []
      );
      setSweepOrigin(data.origemDados ?? inferSourcesDataOrigin(nextSources));
      if (Array.isArray(data.marketSweeps)) {
        onMarketSweepsUpdated?.(data.marketSweeps);
      }
    } catch {
      setSweepError('Erro de conexão com o servidor ao consultar o mercado Brasil.');
    } finally {
      setSweepLoading(false);
    }
  };

  const handleCollectHourlySweeps = async () => {
    setHourlyLoading(true);
    setHourlyFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        collectedCount?: number;
        marketSweeps?: MarketSweepSummaryRow[];
        error?: string;
      }>(
        '/api/competitive-sweep/collect-hourly',
        createBrazilRequestInit({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({}),
        })
      );
      if (!res.ok) {
        setHourlyFeedback({
          ok: false,
          text:
            res.error ||
            'Não foi possível gravar a varredura horária na aba Varredura_Mercado.',
        });
        return;
      }
      if (Array.isArray(res.data?.marketSweeps)) {
        onMarketSweepsUpdated?.(res.data.marketSweeps);
      }
      setHourlyFeedback({
        ok: true,
        text: `Varredura horária salva em Varredura_Mercado (${res.data?.collectedCount ?? 0} grupo(s) atualizado(s)).`,
      });
    } catch {
      setHourlyFeedback({
        ok: false,
        text: 'Erro de conexão ao salvar varredura horária.',
      });
    } finally {
      setHourlyLoading(false);
    }
  };

  const handleDeleteSweepRow = async (
    row: MarketSweepSummaryRow,
    rowKey: string
  ) => {
    setDeletingSweepKey(rowKey);
    setSweepError('');
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        deletedRow?: number;
        marketSweeps?: MarketSweepSummaryRow[];
        error?: string;
      }>(
        '/api/sweep/history',
        createBrazilRequestInit({
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            sheetRow: row.sheetRow,
            dataHora: row.dataHora,
            termoOuGrupo: row.termoOuGrupo,
            marketplace: row.marketplace,
          }),
        })
      );
      if (!res.ok) {
        setSweepError(
          res.error || 'Não foi possível excluir o registro da planilha Varredura_Mercado.'
        );
        return;
      }
      if (Array.isArray(res.data?.marketSweeps)) {
        onMarketSweepsUpdated?.(res.data.marketSweeps);
      } else {
        onMarketSweepsUpdated?.(
          marketSweeps.filter(
            (m) =>
              !(
                (row.sheetRow && m.sheetRow === row.sheetRow) ||
                (m.dataHora === row.dataHora &&
                  m.termoOuGrupo === row.termoOuGrupo &&
                  m.marketplace === row.marketplace)
              )
          )
        );
      }
      setHourlyFeedback({
        ok: true,
        text: `Registro "${row.termoOuGrupo}" (${row.dataHora}) removido da planilha Varredura_Mercado.`,
      });
    } catch {
      setSweepError('Erro de conexão ao excluir histórico em Varredura_Mercado.');
    } finally {
      setDeletingSweepKey(null);
    }
  };

  const runCategoryReport = async (targetCategory: string) => {
    const clean = targetCategory.trim();
    if (clean.length < 2) {
      setCatError('Selecione ou digite uma categoria/nicho no Brasil.');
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
          body: JSON.stringify({ categoria: clean }),
        })
      );

      const data = res.data || {};
      if (!res.ok || !data.report) {
        setCatError(
          res.error || 'Não foi possível gerar o Relatório Top Nicho por Categoria.'
        );
        return;
      }
      setCategoryReport(data.report);
    } catch {
      setCatError(
        'Erro de rede ao consultar o mercado Brasil (.com.br) para a categoria.'
      );
    } finally {
      setCatLoading(false);
    }
  };

  return (
    <section aria-label="Varredura Competitiva e Relatório por Categoria" className="space-y-6">
      {/* Seletor de Modo */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
        <div
          role="tablist"
          aria-label="Modos de Varredura de Mercado Brasil"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'sweep'}
            onClick={() => setSubTab('sweep')}
            data-testid="tab-sweep-raiox"
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              subTab === 'sweep'
                ? 'bg-sky-500 text-slate-950'
                : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-sky-400/60 hover:text-white'
            }`}
          >
            <Search className="h-4 w-4 shrink-0" />
            Raio-X de Preços & Catálogo
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'category'}
            onClick={() => setSubTab('category')}
            data-testid="tab-category-report"
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              subTab === 'category'
                ? 'bg-sky-500 text-slate-950'
                : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-sky-400/60 hover:text-white'
            }`}
          >
            <BarChart3 className="h-4 w-4 shrink-0" />
            Relatório Top Nicho por Categoria
          </button>
        </div>

        <span className="text-xs text-slate-400">
          Mercado Brasil (.com.br · BRL R$ · Coleta Direta BR)
        </span>
      </div>

      {/* MODO 1: VARREDURA COMPETITIVA & RAIO-X DE PREÇOS */}
      {subTab === 'sweep' && (
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runCompetitiveSweep(query, platform);
              }}
              className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_240px_auto]"
            >
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Digite produto ou nicho livre no Brasil (ex: Air Fryer 5L, Tênis Corrida, Ração 15kg)..."
                  aria-label="Termo ou produto para varredura competitiva"
                  data-testid="sweep-query-input"
                  className="min-h-[44px] w-full rounded-xl border border-[#334155] bg-slate-900/85 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <select
                value={selectedGroup}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedGroup(val);
                  if (val) {
                    setQuery(val);
                  }
                }}
                aria-label="Selecionar grupo monitorado"
                className="min-h-[44px] rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
              >
                <option value="">
                  {monitoredGroups.length > 0
                    ? 'Ou escolha grupo monitorado...'
                    : 'Nenhum grupo monitorado'}
                </option>
                {monitoredGroups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={sweepLoading}
                data-testid="run-sweep-btn"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {sweepLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Compass className="h-4 w-4" />
                )}
                {sweepLoading ? 'Varrendo .com.br...' : 'Executar Varredura Real'}
              </button>
            </form>

            {/* Seletor de Plataforma BR + Botão Coleta Horária */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {RADAR_PLATFORM_TABS.map((tab) => {
                  const active = platform === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setPlatform(tab.id);
                        if (query.trim().length >= 2) {
                          void runCompetitiveSweep(query, tab.id);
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

              <button
                type="button"
                disabled={hourlyLoading}
                onClick={() => void handleCollectHourlySweeps()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${hourlyLoading ? 'animate-spin' : ''}`}
                />
                {hourlyLoading
                  ? 'Salvando Varredura_Mercado...'
                  : 'Salvar Varredura Horária dos Meus Grupos'}
              </button>
            </div>

            {hourlyFeedback && (
              <div
                role="status"
                className={`rounded-xl border px-3.5 py-2 text-xs ${
                  hourlyFeedback.ok
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                }`}
              >
                {hourlyFeedback.text}
              </div>
            )}
          </div>

          {sweepError && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200"
            >
              {sweepError}
            </div>
          )}

          {!sweepAudit && !sweepLoading && (
            <div className="glass-card rounded-2xl p-10 text-center">
              <Compass className="mx-auto h-10 w-10 text-sky-400" />
              <h2 className="font-display mt-3 text-lg font-bold text-slate-100">
                Raio-X Competitivo 100% Real no Brasil
              </h2>
              <p className="mx-auto mt-1.5 max-w-xl text-sm text-slate-400">
                Digite um produto ou escolha um grupo monitorado para cruzar preços mínimos,
                médios e máximos, participação em Catálogo (Buy Box), lojas por faixa e o
                melhor concorrente em Precificação + Relevância + Escala.
              </p>
            </div>
          )}

          {sweepAudit && (
            <>
              {/* 4 Cards Principais */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-medium text-slate-400">
                    Preço Mínimo
                  </div>
                  <div className="font-tabular mt-2 text-2xl font-bold text-emerald-400">
                    {formatBrl(sweepAudit.precoMinimo)}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Piso encontrado na amostra BR
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-medium text-slate-400">
                    Preço Médio
                  </div>
                  <div className="font-tabular mt-2 text-2xl font-bold text-sky-300">
                    {formatBrl(sweepAudit.precoMedio)}
                  </div>
                  <div className="font-tabular mt-1 text-xs text-slate-400">
                    Mediana: {formatBrl(sweepAudit.precoMediano)}
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-medium text-slate-400">
                    Preço Máximo
                  </div>
                  <div className="font-tabular mt-2 text-2xl font-bold text-amber-300">
                    {formatBrl(sweepAudit.precoMaximo)}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Teto de posicionamento premium
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
                    <span>Vendas Estimadas</span>
                    <DataOriginBadge origin="estimativa" detail="Volume Nicho" />
                  </div>
                  <div className="font-tabular mt-2 text-2xl font-bold text-slate-50">
                    {sweepAudit.vendasEstimadasTotal.toLocaleString('pt-BR')} un.
                  </div>
                  <div className="font-tabular mt-1 text-xs text-slate-400">
                    {sweepAudit.totalAnuncios} anúncios · {sweepAudit.totalLojasUnicas} lojas
                  </div>
                </div>
              </div>

              {/* Card Melhor Concorrente do Produto */}
              {sweepAudit.melhorConcorrente && (
                <div className="glass-card rounded-2xl border border-emerald-500/35 bg-gradient-to-br from-emerald-950/35 via-slate-900/90 to-slate-900/90 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                        <Award className="h-4 w-4 shrink-0" />
                        <span>Melhor Concorrente do Produto (Precificação + Relevância + Escala)</span>
                      </div>
                      <h2 className="font-display mt-2 text-lg font-bold text-slate-50">
                        {sweepAudit.melhorConcorrente.vendedor}
                      </h2>
                      <p className="mt-1 text-sm text-slate-300">
                        {sweepAudit.melhorConcorrente.titulo}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        {(() => {
                          const mc = sweepAudit.melhorConcorrente!;
                          const kitMeta = detectOfferKitVsUnit(mc.titulo, '', mc.preco);
                          const isKit = mc.isKit ?? kitMeta.isKit;
                          const kitQty = mc.kitQuantidade ?? kitMeta.kitQuantidade;
                          const unitPrice = mc.precoPorUnidade ?? kitMeta.precoPorUnidade;
                          return (
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                                isKit
                                  ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                                  : 'border-slate-600/70 bg-slate-800/80 text-slate-200'
                              }`}
                            >
                              {isKit ? `📦 KIT - ${kitQty} un.` : '1️⃣ Unitário'}
                              {unitPrice > 0 ? ` · ${formatBrl(unitPrice)}/un.` : ''}
                            </span>
                          );
                        })()}
                        <span>{sweepAudit.melhorConcorrente.marketplace}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-tabular font-semibold text-emerald-300">
                          {formatBrl(sweepAudit.melhorConcorrente.preco)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {sweepAudit.melhorConcorrente.catalogo
                            ? 'Catálogo (Buy Box)'
                            : 'Anúncio Individual'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {sweepAudit.melhorConcorrente.full
                            ? 'Envio Full'
                            : 'Envio Normal'}
                        </span>
                      </div>
                      <p className="mt-2.5 text-xs text-slate-300">
                        {sweepAudit.melhorConcorrente.justificativa}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-right">
                        <div className="text-[11px] font-medium text-emerald-300">
                          Score Cruzado
                        </div>
                        <div className="font-tabular text-2xl font-extrabold text-emerald-400">
                          {sweepAudit.melhorConcorrente.scoreCruzado.toFixed(1)}
                          <span className="text-xs font-normal text-slate-400">/100</span>
                        </div>
                      </div>
                      {sweepAudit.melhorConcorrente.url && (
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {onToggleFavorite && (
                            <button
                              type="button"
                              disabled={
                                favoriteBusyUrl ===
                                normalizeFavoriteListingUrl(sweepAudit.melhorConcorrente.url)
                              }
                              onClick={() =>
                                void onToggleFavorite({
                                  titulo: sweepAudit.melhorConcorrente!.titulo,
                                  url: sweepAudit.melhorConcorrente!.url,
                                  marketplace: sweepAudit.melhorConcorrente!.marketplace,
                                  vendedor: sweepAudit.melhorConcorrente!.vendedor,
                                  preco: sweepAudit.melhorConcorrente!.preco,
                                  full: sweepAudit.melhorConcorrente!.full,
                                  catalogo: sweepAudit.melhorConcorrente!.catalogo,
                                })
                              }
                              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                                favoriteUrls?.has(
                                  normalizeFavoriteListingUrl(sweepAudit.melhorConcorrente.url)
                                )
                                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                                  : 'border-[#334155] bg-slate-900/80 text-slate-300 hover:border-amber-400/60 hover:text-amber-200'
                              }`}
                            >
                              <Star
                                className={`h-3.5 w-3.5 ${
                                  favoriteUrls?.has(
                                    normalizeFavoriteListingUrl(sweepAudit.melhorConcorrente.url)
                                  )
                                    ? 'fill-amber-300 text-amber-300'
                                    : ''
                                }`}
                              />
                              {favoriteUrls?.has(
                                normalizeFavoriteListingUrl(sweepAudit.melhorConcorrente.url)
                              )
                                ? 'Favoritado'
                                : '⭐ Favoritar'}
                            </button>
                          )}
                          <a
                            href={sweepAudit.melhorConcorrente.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:border-sky-400"
                          >
                            Abrir anúncio BR
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Barras de Composição do Score */}
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                      {
                        label: 'Precificação',
                        score: sweepAudit.melhorConcorrente.precificacaoScore,
                        color: 'bg-sky-400',
                      },
                      {
                        label: 'Relevância',
                        score: sweepAudit.melhorConcorrente.relevanciaScore,
                        color: 'bg-emerald-400',
                      },
                      {
                        label: 'Escala',
                        score: sweepAudit.melhorConcorrente.escalaScore,
                        color: 'bg-amber-400',
                      },
                    ].map((metric) => (
                      <div
                        key={metric.label}
                        className="rounded-xl border border-[#334155]/70 bg-slate-950/60 p-3"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">{metric.label}</span>
                          <span className="font-tabular font-bold text-slate-100">
                            {metric.score}/100
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${metric.color}`}
                            style={{ width: `${metric.score}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Auditoria de Catálogo e Faixas de Preço */}
              <div className="glass-card rounded-2xl p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#334155]/80 pb-4">
                  <div>
                    <h3 className="font-display flex items-center gap-2 text-base font-bold text-slate-100">
                      <Layers className="h-4 w-4 text-sky-400" />
                      Auditoria de Catálogo e Faixas de Preço
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Distribuição real das lojas em Catálogo (Buy Box) e nos três patamares de preço.
                    </p>
                  </div>

                  <div className="font-tabular rounded-xl border border-sky-400/40 bg-sky-500/10 px-4 py-2 text-right">
                    <div className="text-[11px] text-sky-300">Lojas no Catálogo</div>
                    <div className="text-sm font-bold text-slate-50">
                      {sweepAudit.qtdLojasCatalogo} de {sweepAudit.totalLojasUnicas} lojas (
                      {sweepAudit.pctLojasCatalogo.toFixed(1)}%)
                    </div>
                  </div>
                </div>

                {sweepAudit.lojasNoCatalogo.length > 0 && (
                  <div className="rounded-xl border border-[#334155]/70 bg-slate-900/60 p-3.5 text-xs">
                    <span className="font-semibold text-sky-300">
                      Lojas presentes no Catálogo ({sweepAudit.lojasNoCatalogo.length}):{' '}
                    </span>
                    <span className="text-slate-300">
                      {sweepAudit.lojasNoCatalogo.join(' · ')}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                  {sweepAudit.faixasPreco.map((band) => {
                    const accentText =
                      band.faixaId === 'minimo'
                        ? 'text-emerald-400'
                        : band.faixaId === 'medio'
                          ? 'text-sky-300'
                          : 'text-amber-300';
                    return (
                      <div
                        key={band.faixaId}
                        className="rounded-xl border border-[#334155] bg-slate-900/75 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-xs font-bold ${accentText}`}>
                            {band.faixaLabel}
                          </span>
                          <span className="font-tabular text-xs font-semibold text-slate-200">
                            {band.qtdLojas} {band.qtdLojas === 1 ? 'loja' : 'lojas'}
                          </span>
                        </div>
                        <div className="font-tabular mt-1 text-sm font-bold text-slate-100">
                          {formatBrl(band.faixaMin)} – {formatBrl(band.faixaMax)}
                        </div>
                        <div className="font-tabular mt-0.5 text-[11px] text-slate-400">
                          {band.qtdAnuncios} anúncios nesta faixa
                        </div>

                        <div className="mt-3 border-t border-[#334155]/70 pt-2.5">
                          <div className="text-[11px] font-semibold text-slate-400">
                            Lojas identificadas:
                          </div>
                          {band.lojas.length === 0 ? (
                            <p className="mt-1 text-xs text-slate-500">
                              Nenhuma loja nesta faixa.
                            </p>
                          ) : (
                            <ul className="mt-1.5 max-h-36 space-y-1 overflow-y-auto text-xs text-slate-200">
                              {band.lojas.map((loja) => (
                                <li key={loja} className="truncate">
                                  • {loja}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tabela de Anúncios Encontrados */}
              {sweepItems.length > 0 && (
                <div className="glass-card rounded-2xl p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-sm font-bold text-slate-100">
                        Amostra Verificada .com.br ({sweepItems.length} anúncios)
                      </h3>
                      <DataOriginBadge origin={sweepOrigin} />
                    </div>
                    {sweepSources.length > 0 && (
                      <span className="text-[11px] text-slate-400">
                        Fontes: {sweepSources.join(' · ')}
                        {sweepKpis ? ` · Ticket Médio ${formatBrl(sweepKpis.ticketMedio)}` : ''}
                      </span>
                    )}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#334155] text-slate-400">
                          <th className="py-2 pr-3 font-semibold">Loja / Vendedor</th>
                          <th className="px-3 py-2 font-semibold">Anúncio</th>
                          <th className="px-3 py-2 font-semibold">Marketplace</th>
                          <th className="px-3 py-2 font-semibold">Preço</th>
                          <th className="px-3 py-2 font-semibold">Tipo / Logística</th>
                          <th className="pl-3 py-2 font-semibold text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                        {sweepItems.slice(0, 25).map((item) => {
                          const normUrl = normalizeFavoriteListingUrl(item.url);
                          const isFavorited = Boolean(normUrl && favoriteUrls?.has(normUrl));
                          const isBusy = Boolean(
                            normUrl && favoriteBusyUrl && favoriteBusyUrl === normUrl
                          );
                          const kitFallback = detectOfferKitVsUnit(item.titulo, '', item.preco);
                          const isKit = item.isKit ?? kitFallback.isKit;
                          const kitQty = item.kitQuantidade ?? kitFallback.kitQuantidade;
                          const precoUnit = item.precoPorUnidade ?? kitFallback.precoPorUnidade;
                          return (
                            <tr key={item.id} className="hover:bg-slate-800/35">
                              <td className="py-2.5 pr-3 font-sans font-semibold text-sky-300">
                                {item.vendedor}
                              </td>
                              <td className="max-w-xs px-3 py-2.5 font-sans text-slate-100">
                                <div className="truncate">{item.titulo}</div>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                                      isKit
                                        ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                                        : 'border-slate-600/70 bg-slate-800/80 text-slate-200'
                                    }`}
                                  >
                                    {isKit ? `📦 KIT - ${kitQty} un.` : '1️⃣ Unitário'}
                                  </span>
                                  <DataOriginBadge
                                    origin={
                                      item.origemDados ??
                                      inferListingDataOrigin(item.fonte)
                                    }
                                  />
                                </div>
                              </td>
                              <td className="px-3 py-2.5 font-sans text-slate-300">
                                {item.marketplace}
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap">
                                <div className="font-bold text-emerald-400">
                                  {formatBrl(item.preco)}
                                </div>
                                {precoUnit > 0 && (
                                  <div className="text-[11px] font-medium text-sky-300">
                                    {formatBrl(precoUnit)}/un.
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2.5 font-sans text-slate-300">
                                {item.catalogo ? 'Catálogo' : 'Individual'} ·{' '}
                                {item.full ? 'Full' : 'Normal'}
                              </td>
                              <td className="pl-3 py-2.5 text-right font-sans">
                                <div className="inline-flex items-center justify-end gap-2">
                                  {onToggleFavorite && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        void onToggleFavorite({
                                          titulo: item.titulo,
                                          url: item.url,
                                          marketplace: item.marketplace,
                                          vendedor: item.vendedor,
                                          preco: item.preco,
                                          qtdFotos: item.qtdFotos,
                                          nota: item.nota,
                                          full: item.full,
                                          catalogo: item.catalogo,
                                        })
                                      }
                                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition whitespace-nowrap ${
                                        isFavorited
                                          ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                                          : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:border-amber-400/60 hover:text-amber-200'
                                      } disabled:opacity-60`}
                                    >
                                      <Star
                                        className={`h-3 w-3 ${
                                          isFavorited ? 'fill-amber-300 text-amber-300' : ''
                                        }`}
                                      />
                                      {isFavorited ? 'Salvo' : 'Favoritar'}
                                    </button>
                                  )}
                                  <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200"
                                  >
                                    Ver <ExternalLink className="h-3 w-3" />
                                  </a>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {sweepGroundingUrls.length > 0 && (
                <div className="glass-card rounded-2xl p-4 text-xs">
                  <div className="font-semibold text-slate-300">
                    Referências verificadas (.com.br):
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sky-300">
                    {sweepGroundingUrls.slice(0, 6).map((u) => (
                      <a
                        key={u}
                        href={u}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="max-w-[280px] truncate underline decoration-sky-500/40"
                      >
                        {u}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Histórico Horário Gravado em Varredura_Mercado */}
          {marketSweeps.length > 0 && (
            <div className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-slate-100">
                      Histórico Horário Auditado (Varredura_Mercado)
                    </h3>
                    <DataOriginBadge origin="leitura_direta" detail="Varredura_Mercado" />
                  </div>
                  <p className="text-xs text-slate-400">
                    Registros salvos por hora com Mín/Méd/Máx, vendas, Melhor
                    Concorrente, % Catálogo e lojas por faixa de preço.
                  </p>
                </div>
                <span className="font-tabular text-xs text-slate-400">
                  {marketSweeps.length} registro(s)
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#334155] text-slate-400">
                      <th className="py-2 pr-3 font-semibold">Data / Termo</th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Mín · Méd · Máx
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Vendas · Amostra
                      </th>
                      <th className="px-3 py-2 font-semibold">
                        Melhor Concorrente
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Catálogo (%)
                      </th>
                      <th className="px-3 py-2 font-semibold">Lojas Preço Mínimo</th>
                      <th className="px-3 py-2 font-semibold">Lojas Preço Médio</th>
                      <th className="px-3 py-2 font-semibold">Lojas Preço Máximo</th>
                      <th className="pl-3 py-2 text-right font-semibold">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                    {marketSweeps
                      .slice(-12)
                      .reverse()
                      .map((row, idx) => {
                        const details = parseMarketSweepRowDetails(row);
                        const rowKey = `${row.sheetRow ?? 'sr'}-${row.dataHora}-${row.termoOuGrupo}-${idx}`;
                        const isDeleting = deletingSweepKey === rowKey;
                        return (
                          <tr
                            key={rowKey}
                            className="hover:bg-slate-800/35"
                          >
                            <td className="py-2.5 pr-3 font-sans">
                              <div className="font-semibold text-slate-100">
                                {row.termoOuGrupo}
                              </div>
                              <div className="font-tabular text-[11px] text-slate-400">
                                {row.dataHora} · {row.marketplace}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                              <span className="text-emerald-400">
                                {formatBrl(row.precoMin)}
                              </span>{' '}
                              ·{' '}
                              <span className="text-sky-300">
                                {formatBrl(row.precoMed)}
                              </span>{' '}
                              ·{' '}
                              <span className="text-amber-300">
                                {formatBrl(row.precoMax)}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                              {details.vendasEstimadasTotal > 0
                                ? `${details.vendasEstimadasTotal} un.`
                                : '—'}{' '}
                              · {row.totalAnunciosAnalisados} an.
                            </td>
                            <td className="max-w-[200px] px-3 py-2.5 font-sans">
                              <div className="truncate font-semibold text-emerald-300">
                                {details.melhorConcorrenteNome || '—'}
                              </div>
                              {details.melhorConcorrenteScore > 0 && (
                                <div className="font-tabular text-[11px] text-slate-400">
                                  Score {details.melhorConcorrenteScore.toFixed(1)} ·{' '}
                                  {formatBrl(details.melhorConcorrentePreco)}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-right font-semibold text-sky-300 whitespace-nowrap">
                              {row.pctCatalogo.toFixed(1)}% ({row.qtdLojasCatalogo})
                            </td>
                            <td className="max-w-[180px] px-3 py-2.5 font-sans text-[11px] text-emerald-200">
                              {details.lojasMinTexto}
                            </td>
                            <td className="max-w-[180px] px-3 py-2.5 font-sans text-[11px] text-sky-200">
                              {details.lojasMedTexto}
                            </td>
                            <td className="max-w-[180px] px-3 py-2.5 font-sans text-[11px] text-amber-200">
                              {details.lojasMaxTexto}
                            </td>
                            <td className="pl-3 py-2.5 text-right font-sans whitespace-nowrap">
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => void handleDeleteSweepRow(row, rowKey)}
                                data-testid={`delete-sweep-history-${idx}`}
                                aria-label={`Excluir histórico de ${row.termoOuGrupo}`}
                                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-60"
                              >
                                {isDeleting ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                                {isDeleting ? 'Excluindo...' : 'Excluir'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODO 2: RELATÓRIO TOP NICHO POR CATEGORIA */}
      {subTab === 'category' && (
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-5 space-y-4">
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
                aria-label="Categoria ou nicho para relatório executivo"
                data-testid="category-input"
                className="min-h-[44px] flex-1 rounded-xl border border-[#334155] bg-slate-900/85 px-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={catLoading}
                data-testid="run-category-report-btn"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {catLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {catLoading ? 'Consultando Brasil...' : 'Gerar Relatório de Categoria'}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400">Sugestões de nicho BR:</span>
              {CATEGORY_PRESETS.map((preset) => (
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
                Escolha um nicho acima ou digite qualquer categoria para analisar os produtos
                mais vendidos, ticket médio real em R$, curva de demanda e oportunidade de entrada.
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

              {/* Oportunidade de Entrada */}
              <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/5 p-5">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Oportunidade de Entrada Identificada</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">
                  {categoryReport.oportunidadeEntrada}
                </p>
              </div>

              {/* Curva de Demanda + Recomendações */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="glass-card rounded-2xl p-5 lg:col-span-7">
                  <h3 className="font-display mb-3 text-sm font-bold text-slate-100">
                    Curva de Demanda Mensal (Base 100)
                  </h3>
                  <CategoryDemandChart data={categoryReport.curvaDemandaMensal} />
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

              {/* Top Produtos Mais Vendidos */}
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
                          <th className="px-3 py-2 font-semibold">Vendas/Mês Est.</th>
                          <th className="px-3 py-2 font-semibold">% Full / Catálogo</th>
                          <th className="px-3 py-2 font-semibold">Estratégia Vencedora</th>
                          <th className="pl-3 py-2 font-semibold text-right">Ref.</th>
                        </tr>
                      </thead>
                      <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                        {categoryReport.topProdutos.map((prod, idx) => (
                          <tr key={`${prod.produto}-${idx}`} className="hover:bg-slate-800/35">
                            <td className="py-2.5 pr-3 font-sans font-semibold text-slate-100">
                              {prod.produto}
                            </td>
                            <td className="px-3 py-2.5 font-sans text-sky-300">
                              {prod.marketplaceDominante}
                            </td>
                            <td className="px-3 py-2.5 font-bold text-emerald-400">
                              {formatBrl(prod.precoMedio)}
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
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
