import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Pencil,
  RefreshCw,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  AdFactoryQualityScoreBreakdown,
  AdFactoryStrategyOutput,
  AdRescueDiagnosisResult,
  BRAZIL_AI_SYSTEM_INSTRUCTION,
  buildComparativeRows,
  buildHourlyBattleSeries,
  calculateAdFactoryQualityScore,
  calculateKpis,
  calculatePricingBreakdown,
  calculateRadarKpis,
  calculateRadarLeaderTerms,
  cleanAdRescueCopyText,
  computePlatformDefaults2026,
  DataOriginType,
  detectBrazilMarketplaceFromUrl,
  detectOfferKitVsUnit,
  estimateCompetitorApproxRoas,
  estimateListingMonthlyVisits,
  evaluatePriceAlerts,
  formatBrl,
  generateSeoTitles,
  inferListingDataOrigin,
  inferSourcesDataOrigin,
  isAllowedBrazilMarketplaceUrl,
  isDirectMarketplaceListingUrl,
  loadMonitoringPreferences,
  loadPriceBandRules,
  MarketplaceName,
  matchesRadarPlatformUrl,
  matchesSearchQueryStrictly,
  MonitoredListing,
  MonitoringPreferences,
  normalizeFavoriteListingUrl,
  Platform2026,
  PriceAlertNotification,
  PriceBandRule,
  RADAR_PLATFORM_TABS,
  RadarLeaderTerm,
  RadarListing,
  resolveMlOfficialPermalink,
  RadarPlatformTab,
  RadarSentimentAnalysis,
  safeFetchJson,
  savePriceBandRules,
  truncateSeoTitle60,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import type { FactoryPrefillPayload } from './ExecutiveSummaryView';
import { HourlyBattleChart } from './HourlyBattleChart';
import { PurchaseHistorySparkline } from './HourlyRankingsPanel';
import { MarginGauge } from './MarginGauge';
import {
  extractMlbIdFromText,
  type MlItemRealMetrics,
  type MlOfficialItemDetailPayload,
} from '../types/mlMetrics';
import { MonitoringPreferencesCard } from './MonitoringPreferencesCard';
import { SentimentCloudChart } from './SentimentCloudChart';

const PLATFORMS: Platform2026[] = [
  'Mercado Livre Clássico (12%)',
  'Mercado Livre Premium (17%)',
  'Shopee CNPJ',
  'Shopee CPF',
  'Magalu',
];

interface PeakBattleViewProps {
  listings: MonitoredListing[];
  onOpenAddModal: () => void;
  onForceCollect?: () => Promise<void> | void;
  forceCollecting?: boolean;
  collectFeedback?: { ok: boolean; text: string } | null;
}

export function PeakBattleView({
  listings,
  onOpenAddModal,
  onForceCollect,
  forceCollecting = false,
  collectFeedback = null,
}: PeakBattleViewProps) {
  const [selectedGroup, setSelectedGroup] = useState<string>('Todos');

  const groups = [
    'Todos',
    ...Array.from(new Set(listings.map((item) => item.grupoProduto))).sort(),
  ];

  const kpis = calculateKpis(listings, selectedGroup);
  const hourlySeries = buildHourlyBattleSeries(listings, selectedGroup);

  const handleExportCsv = () => {
    const headers = [
      'Tipo',
      'Grupo_Produto',
      'Marketplace',
      'Titulo',
      'Preco',
      'Estoque_Atual',
      'Vendas_Hoje',
    ];
    const rows = listings
      .filter((l) => selectedGroup === 'Todos' || l.grupoProduto === selectedGroup)
      .map((l) => [
        l.tipo,
        l.grupoProduto,
        l.marketplace,
        `"${l.titulo.replace(/"/g, '""')}"`,
        l.preco.toFixed(2),
        String(l.estoqueAtual),
        String(l.vendasHoje),
      ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'relatorio-ecommerce-mestre.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (listings.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-10 text-center">
        <h2 className="font-display text-xl font-bold text-slate-100">
          Nenhum anúncio monitorado ainda
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
          Cadastre o link do seu anúncio ou concorrente para acompanhar vendas
          horárias reais, estoque e lucro líquido.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 whitespace-nowrap"
          >
            Adicionar Primeiro Anúncio
          </button>
          {onForceCollect && (
            <button
              type="button"
              disabled={forceCollecting}
              onClick={() => void onForceCollect()}
              data-testid="force-collect-empty-btn"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-4 w-4 ${forceCollecting ? 'animate-spin' : ''}`}
              />
              {forceCollecting ? 'Coletando .com.br...' : '🔄 Forçar Coleta Agora'}
            </button>
          )}
        </div>
        {collectFeedback && (
          <div
            role={collectFeedback.ok ? 'status' : 'alert'}
            className={`mx-auto mt-4 max-w-lg rounded-xl border px-4 py-2.5 text-xs ${
              collectFeedback.ok
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            {collectFeedback.text}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label
            htmlFor="grupo-filter"
            className="text-sm font-medium text-slate-300"
          >
            Grupo de Produto
          </label>
          <select
            id="grupo-filter"
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            className="min-h-[40px] rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
          >
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <DataOriginBadge origin="leitura_direta" detail="Base Oficial" />
          {onForceCollect && (
            <button
              type="button"
              disabled={forceCollecting}
              onClick={() => void onForceCollect()}
              data-testid="force-collect-now-btn"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`h-4 w-4 ${forceCollecting ? 'animate-spin' : ''}`}
              />
              {forceCollecting ? 'Coletando .com.br...' : '🔄 Forçar Coleta Agora'}
            </button>
          )}

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#334155] bg-slate-900/70 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-sky-400/60 hover:text-white whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4 text-sky-400" />
            Exportar Relatório
          </button>
        </div>
      </div>

      {collectFeedback && (
        <div
          role={collectFeedback.ok ? 'status' : 'alert'}
          className={`rounded-2xl border px-4 py-3 text-xs ${
            collectFeedback.ok
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
          }`}
        >
          {collectFeedback.text}
        </div>
      )}

      {/* 4 KPIs Glassmorphism */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="glass-card glass-card-interactive rounded-2xl p-6">
          <div className="text-xs font-medium text-slate-400">
            Faturamento Hoje
          </div>
          <div className="font-tabular mt-2 text-2xl font-bold text-slate-50">
            {formatBrl(kpis.faturamentoHoje)}
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Meus anúncios ativos · Hoje
          </div>
        </div>

        <div className="glass-card glass-card-interactive rounded-2xl p-6">
          <div className="text-xs font-medium text-slate-400">
            Lucro Líquido
          </div>
          <div
            className={`font-tabular mt-2 text-2xl font-bold ${
              kpis.lucroLiquido >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatBrl(kpis.lucroLiquido)}
          </div>
          <div className="mt-2 font-tabular text-xs text-slate-300">
            Margem líquida: {kpis.margemMediaPct.toFixed(1)}%
          </div>
        </div>

        <div className="glass-card glass-card-interactive rounded-2xl p-6">
          <div className="text-xs font-medium text-slate-400">
            Ticket Médio
          </div>
          <div className="font-tabular mt-2 text-2xl font-bold text-slate-50">
            {formatBrl(kpis.ticketMedio)}
          </div>
          <div className="mt-2 text-xs text-slate-400">
            Receita média por pedido
          </div>
        </div>

        <div className="glass-card glass-card-interactive rounded-2xl p-6">
          <div className="text-xs font-medium text-slate-400">
            Total Vendas
          </div>
          <div className="font-tabular mt-2 text-2xl font-bold text-slate-50">
            {kpis.totalVendas} un.
          </div>
          <div className="mt-2 font-tabular text-xs text-slate-400">
            Concorrentes: {kpis.vendasConcorrentes} un.
          </div>
        </div>
      </div>

      <HourlyBattleChart data={hourlySeries} />
    </div>
  );
}

export function ComparativeAlertsView({
  listings,
  priceBandRules: externalBandRules,
  onSavePriceBandRules,
  priceAlerts: externalPriceAlerts,
}: {
  listings: MonitoredListing[];
  priceBandRules?: Record<string, PriceBandRule>;
  onSavePriceBandRules?: (next: Record<string, PriceBandRule>) => void;
  priceAlerts?: PriceAlertNotification[];
}) {
  const [search, setSearch] = useState('');
  const [filterAlert, setFilterAlert] = useState<'todos' | 'alertas' | 'personalizados'>('todos');
  const [preferences, setPreferences] = useState<MonitoringPreferences>(() =>
    loadMonitoringPreferences()
  );
  const [internalBandRules, setInternalBandRules] = useState<
    Record<string, PriceBandRule>
  >(() => loadPriceBandRules());
  const [editingGroupKey, setEditingGroupKey] = useState<string | null>(null);
  const [inlineMinPrice, setInlineMinPrice] = useState('');
  const [inlineMaxPrice, setInlineMaxPrice] = useState('');
  const [inlineCriticalStock, setInlineCriticalStock] = useState('');
  const [inlineError, setInlineError] = useState('');

  const activeBandRules = externalBandRules ?? internalBandRules;
  const handleUpdateBandRules = onSavePriceBandRules ?? setInternalBandRules;

  const activePriceAlerts =
    externalPriceAlerts ?? evaluatePriceAlerts(listings, activeBandRules);

  const allComparativeRows = buildComparativeRows(
    listings,
    preferences,
    activeBandRules
  );
  const activeAlertsCount = allComparativeRows.filter(
    (row) => row.alertaNivel !== 'estavel'
  ).length;
  const customRulesCount = allComparativeRows.filter(
    (row) => row.hasCustomRule
  ).length;

  const rows = allComparativeRows.filter((row) => {
    const matchesSearch = row.grupoProduto
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    const matchesFilter =
      filterAlert === 'todos' ||
      (filterAlert === 'alertas' && row.alertaNivel !== 'estavel') ||
      (filterAlert === 'personalizados' && Boolean(row.hasCustomRule));
    return matchesSearch && matchesFilter;
  });

  const openInlineRuleEditor = (row: (typeof allComparativeRows)[number]) => {
    setEditingGroupKey(row.grupoProduto);
    setInlineMinPrice(row.customMinPrice != null ? String(row.customMinPrice) : '');
    setInlineMaxPrice(row.customMaxPrice != null ? String(row.customMaxPrice) : '');
    setInlineCriticalStock(
      row.customCriticalStock != null ? String(row.customCriticalStock) : ''
    );
    setInlineError('');
  };

  const handleSaveInlineRule = (row: (typeof allComparativeRows)[number]) => {
    const targetListingId =
      row.meuListingId ||
      listings.find((l) => l.grupoProduto === row.grupoProduto)?.id;
    if (!targetListingId) return;

    const minNum = inlineMinPrice.trim() ? Number(inlineMinPrice) : null;
    const maxNum = inlineMaxPrice.trim() ? Number(inlineMaxPrice) : null;
    const stockNum = inlineCriticalStock.trim()
      ? Number(inlineCriticalStock)
      : null;

    if (minNum !== null && (!Number.isFinite(minNum) || minNum <= 0)) {
      setInlineError('Mínimo inválido.');
      return;
    }
    if (maxNum !== null && (!Number.isFinite(maxNum) || maxNum <= 0)) {
      setInlineError('Máximo inválido.');
      return;
    }
    if (minNum !== null && maxNum !== null && minNum > maxNum) {
      setInlineError('Mínimo > Máximo.');
      return;
    }
    if (stockNum !== null && (!Number.isFinite(stockNum) || stockNum < 0)) {
      setInlineError('Estoque inválido.');
      return;
    }

    const nextRules = { ...activeBandRules };
    if (minNum === null && maxNum === null && stockNum === null) {
      delete nextRules[targetListingId];
    } else {
      nextRules[targetListingId] = {
        listingId: targetListingId,
        minPrice: minNum !== null ? Number(minNum.toFixed(2)) : null,
        maxPrice: maxNum !== null ? Number(maxNum.toFixed(2)) : null,
        criticalStock: stockNum !== null ? Math.round(stockNum) : null,
        enabled: true,
      };
    }

    const saved = savePriceBandRules(nextRules);
    handleUpdateBandRules(saved);
    setEditingGroupKey(null);
    setInlineError('');
  };

  const handleClearInlineRule = (row: (typeof allComparativeRows)[number]) => {
    const targetListingId =
      row.meuListingId ||
      listings.find((l) => l.grupoProduto === row.grupoProduto)?.id;
    if (!targetListingId) return;
    const nextRules = { ...activeBandRules };
    delete nextRules[targetListingId];
    const saved = savePriceBandRules(nextRules);
    handleUpdateBandRules(saved);
    setEditingGroupKey(null);
    setInlineError('');
  };

  return (
    <div className="space-y-6">
      <MonitoringPreferencesCard
        listings={listings}
        preferences={preferences}
        onChangePreferences={setPreferences}
        priceBandRules={activeBandRules}
        onSavePriceBandRules={handleUpdateBandRules}
        activeComparativeAlertsCount={activeAlertsCount}
        activePriceAlerts={activePriceAlerts}
      />

      {listings.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Nenhum anúncio configurado para comparação
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-400">
            Adicione seu anúncio e os links concorrentes (.com.br) para ativar a
            comparação automática de preço, estoque e Buy Box. As preferências globais acima já ficam salvas para seus próximos anúncios.
          </p>
        </div>
      ) : (
        <>
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por grupo de produto..."
            aria-label="Filtrar por grupo de produto"
            className="min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/75 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/70 p-1">
          <button
            type="button"
            onClick={() => setFilterAlert('todos')}
            className={`min-h-[34px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              filterAlert === 'todos'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Todos os Grupos ({allComparativeRows.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterAlert('alertas')}
            className={`min-h-[34px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              filterAlert === 'alertas'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Apenas Alertas Ativos ({activeAlertsCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterAlert('personalizados')}
            className={`min-h-[34px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              filterAlert === 'personalizados'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Limites Personalizados ({customRulesCount})
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DataOriginBadge origin="leitura_direta" detail="Base Oficial" />
          <DataOriginBadge origin="estimativa" detail="ROAS Aprox." />
        </div>
      </div>

      <div className="glass-card overflow-x-auto rounded-2xl p-2">
        <table className="w-full min-w-[960px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#334155] text-xs font-semibold text-slate-400">
              <th className="px-4 py-3.5">Grupo de Produto</th>
              <th className="px-4 py-3.5 text-right">Meu Preço</th>
              <th className="px-4 py-3.5 text-right">Concorrente</th>
              <th className="px-4 py-3.5">Limites Personalizados (Mín / Máx / Est.)</th>
              <th className="px-4 py-3.5 text-right whitespace-nowrap">ROAS Aprox. (Conc.)</th>
              <th className="px-4 py-3.5 text-right">Vendas (Meu / Conc)</th>
              <th className="px-4 py-3.5">Pico</th>
              <th className="px-4 py-3.5">Full · Catálogo</th>
              <th className="px-4 py-3.5">Alerta Operacional</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#334155]/60">
            {rows.map((row) => {
              const concRoas =
                row.concPreco > 0
                  ? estimateCompetitorApproxRoas({
                      preco: row.concPreco,
                      marketplace: row.marketplace,
                      full: row.meuFull,
                      catalogo: row.meuCatalogo,
                      vendasEstimadas: row.vendasConc,
                      precoReferenciaMercado:
                        row.meuPreco > 0 ? row.meuPreco : row.concPreco,
                    })
                  : null;
              const isEditingThis = editingGroupKey === row.grupoProduto;
              return (
              <tr
                key={row.grupoProduto}
                className="transition-colors hover:bg-slate-800/35"
              >
                <td className="px-4 py-3.5">
                  <div className="font-semibold text-slate-100">
                    {row.grupoProduto}
                  </div>
                  <div className="text-xs text-slate-400">
                    {row.marketplace} · Estoque: {row.meuEstoque} un.
                    {row.margemMeuPct !== null && row.margemMeuPct !== undefined && (
                      <span className="ml-1.5 text-sky-300">
                        · Margem {row.margemMeuPct.toFixed(1)}%
                      </span>
                    )}
                  </div>
                </td>
                <td className="font-tabular px-4 py-3.5 text-right font-semibold text-sky-300">
                  {row.meuPreco > 0 ? formatBrl(row.meuPreco) : '—'}
                </td>
                <td className="font-tabular px-4 py-3.5 text-right font-semibold text-amber-300">
                  {row.concPreco > 0 ? formatBrl(row.concPreco) : '—'}
                </td>
                <td className="px-4 py-3.5 text-xs">
                  {isEditingThis ? (
                    <div className="space-y-1.5 rounded-xl border border-sky-500/40 bg-slate-950/90 p-2.5 min-w-[230px]">
                      <div className="grid grid-cols-3 gap-1.5">
                        <div>
                          <label className="block text-[10px] text-slate-400">Mín (R$)</label>
                          <input
                            type="number"
                            min={0}
                            step={0.01}
                            value={inlineMinPrice}
                            onChange={(e) => setInlineMinPrice(e.target.value)}
                            placeholder="Mín"
                            className="font-tabular w-full rounded border border-[#334155] bg-slate-900 px-1.5 py-1 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400">Máx (R$)</label>
                          <input
                            type="number"
                            min={0}
                            step={0.01}
                            value={inlineMaxPrice}
                            onChange={(e) => setInlineMaxPrice(e.target.value)}
                            placeholder="Máx"
                            className="font-tabular w-full rounded border border-[#334155] bg-slate-900 px-1.5 py-1 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400">Est. Crít.</label>
                          <input
                            type="number"
                            min={0}
                            step={1}
                            value={inlineCriticalStock}
                            onChange={(e) => setInlineCriticalStock(e.target.value)}
                            placeholder="un."
                            className="font-tabular w-full rounded border border-[#334155] bg-slate-900 px-1.5 py-1 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                          />
                        </div>
                      </div>
                      {inlineError && (
                        <div className="text-[10px] font-semibold text-rose-400">
                          {inlineError}
                        </div>
                      )}
                      <div className="flex items-center justify-end gap-1.5 pt-0.5">
                        {row.hasCustomRule && (
                          <button
                            type="button"
                            onClick={() => handleClearInlineRule(row)}
                            className="rounded border border-rose-500/40 px-2 py-0.5 text-[10px] font-semibold text-rose-300 hover:bg-rose-500/15"
                          >
                            Limpar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingGroupKey(null)}
                          className="rounded border border-[#334155] px-2 py-0.5 text-[10px] text-slate-300 hover:text-white"
                        >
                          <X className="inline h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveInlineRule(row)}
                          className="inline-flex items-center gap-1 rounded bg-sky-500 px-2 py-0.5 text-[10px] font-bold text-slate-950 hover:bg-sky-400"
                        >
                          <Check className="h-3 w-3" /> Salvar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="space-y-0.5 font-tabular">
                        {row.hasCustomRule ? (
                          <>
                            <div className="font-semibold text-sky-300">
                              {row.customMinPrice != null ? formatBrl(row.customMinPrice) : '—'}{' '}
                              a{' '}
                              {row.customMaxPrice != null ? formatBrl(row.customMaxPrice) : '—'}
                            </div>
                            {row.customCriticalStock != null && (
                              <div className="text-[11px] text-amber-300">
                                Est. crítico &le; {row.customCriticalStock} un.
                              </div>
                            )}
                          </>
                        ) : (
                          <span className="text-[11px] text-slate-500">
                            Padrão global (&plusmn;{preferences.diferencaPrecoAlertaPct}% · &le;{preferences.limiteEstoqueBaixo} un.)
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => openInlineRuleEditor(row)}
                        title="Definir limites personalizados para este grupo"
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#334155] bg-slate-900/80 px-2 py-1 text-[11px] font-semibold text-sky-300 hover:border-sky-400 hover:text-white"
                      >
                        <SlidersHorizontal className="h-3 w-3" />
                        {row.hasCustomRule ? 'Editar' : 'Definir'}
                      </button>
                    </div>
                  )}
                </td>
                <td className="font-tabular px-4 py-3.5 text-right whitespace-nowrap">
                  {concRoas ? (
                    <div>
                      <div className="font-bold text-amber-300">
                        ~{concRoas.roasAproximado.toFixed(1)}x
                      </div>
                      <div className="text-[11px] text-slate-400">
                        ACOS {concRoas.acosAproximadoPct.toFixed(1)}% ·{' '}
                        {concRoas.nivelEscalaAds}
                      </div>
                    </div>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </td>
                <td className="font-tabular px-4 py-3.5 text-right text-slate-200">
                  {row.vendasMeu} / {row.vendasConc} un.
                </td>
                <td className="font-tabular px-4 py-3.5 text-slate-300">
                  {row.horarioPico}
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-300">
                  {row.meuFull ? 'Full' : 'Normal'} ·{' '}
                  {row.meuCatalogo ? 'Catálogo' : 'Clássico'}
                </td>
                <td className="px-4 py-3.5 text-xs font-medium">
                  {row.alertaNivel === 'oportunidade' && (
                    <span className="inline-flex items-center gap-1.5 text-emerald-400">
                      <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                      {row.alertaTexto}
                    </span>
                  )}
                  {row.alertaNivel === 'critico' && (
                    <span className="inline-flex items-center gap-1.5 text-rose-400">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      {row.alertaTexto}
                    </span>
                  )}
                  {row.alertaNivel === 'atencao' && (
                    <span className="inline-flex items-center gap-1.5 text-amber-400">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      {row.alertaTexto}
                    </span>
                  )}
                  {row.alertaNivel === 'estavel' && (
                    <span className="inline-flex items-center gap-1.5 text-slate-400">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      {row.alertaTexto}
                    </span>
                  )}
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
        </>
      )}

      {/* Notificações Ativas de Alertas de Preço e Estoque Crítico */}
      {activePriceAlerts.length > 0 && (
        <section
          aria-labelledby="price-notifications-title"
          className="glass-card rounded-2xl border border-rose-500/40 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#334155]/70 pb-3">
            <div className="flex items-center gap-2.5">
              <BellRing className="h-4 w-4 text-rose-400" />
              <h2
                id="price-notifications-title"
                className="font-display text-sm font-semibold text-slate-100"
              >
                Notificações de Preço Ativas ({activePriceAlerts.length})
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              Disparos refinados por Faixa de Preço Ideal e Estoque Crítico
            </span>
          </div>

          <ul className="mt-3 space-y-2">
            {activePriceAlerts.map((alert) => {
              const badgeLabel =
                alert.breachType === 'below_min'
                  ? 'Abaixo do Mínimo'
                  : alert.breachType === 'above_max'
                  ? 'Acima do Máximo'
                  : alert.breachType === 'critical_stock_competitor'
                  ? 'Concorrente Estoque Crítico'
                  : 'Meu Estoque Crítico';
              const badgeClass =
                alert.breachType === 'below_min'
                  ? 'text-rose-400'
                  : alert.breachType === 'above_max'
                  ? 'text-emerald-400'
                  : 'text-amber-300';

              return (
                <li
                  key={alert.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#334155]/80 bg-slate-900/70 px-4 py-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-slate-100">
                      {alert.grupoProduto} ·{' '}
                      <span className="text-sky-300">{alert.marketplace}</span>
                    </div>
                    <div className="mt-0.5 text-slate-300">{alert.message}</div>
                  </div>
                  <span
                    className={`font-tabular shrink-0 font-semibold ${badgeClass}`}
                  >
                    {badgeLabel}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function getTemperatureTierInfo(listing: RadarListing): {
  badgeClass: string;
  barClass: string;
  textClass: string;
  description: string;
} {
  if (listing.temperaturaNivel === 'muito_quente') {
    return {
      badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
      barClass: 'bg-gradient-to-r from-amber-400 via-orange-500 to-emerald-400',
      textClass: 'text-emerald-300',
      description: 'Líder de algoritmo / Alta conversão',
    };
  }
  if (listing.temperaturaNivel === 'morno') {
    return {
      badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
      barClass: 'bg-gradient-to-r from-sky-400 to-amber-400',
      textClass: 'text-amber-300',
      description: 'Bom giro / Disputável',
    };
  }
  return {
    badgeClass: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
    barClass: 'bg-sky-500/80',
    textClass: 'text-sky-300',
    description: 'Baixa relevância / Pouco tráfego',
  };
}

export function PetRadarView({
  authToken,
  onSendInsightsToFactory,
  favoriteUrls,
  onToggleFavorite,
  favoriteBusyUrl,
}: {
  authToken?: string;
  onSendInsightsToFactory?: (payload: FactoryPrefillPayload) => void;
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
}) {
  const [queryInput, setQueryInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [platform, setPlatform] = useState<RadarPlatformTab>('mercadolivre');
  const [items, setItems] = useState<RadarListing[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sourcesUsed, setSourcesUsed] = useState<string[]>([]);
  const [groundingUrls, setGroundingUrls] = useState<string[]>([]);
  const [radarOrigin, setRadarOrigin] = useState<DataOriginType>('estimativa');
  const [leaderTerms, setLeaderTerms] = useState<RadarLeaderTerm[]>([]);
  const [sentiment, setSentiment] = useState<RadarSentimentAnalysis | null>(null);
  const [sentimentLoading, setSentimentLoading] = useState(false);
  const [sentimentError, setSentimentError] = useState<string | null>(null);
  const [abortController, setAbortController] =
    useState<AbortController | null>(null);

  const processListingCommentsWithGemini = async (
    targetTerm: string,
    targetPlatform: RadarPlatformTab,
    targetItems: RadarListing[],
    signal?: AbortSignal
  ) => {
    if (!targetTerm || targetItems.length === 0) {
      setSentiment(null);
      setSentimentError(null);
      return;
    }

    setSentimentLoading(true);
    setSentimentError(null);
    const res = await safeFetchJson<{
      sentiment?: RadarSentimentAnalysis;
      error?: string;
    }>('/api/radar/sentiment', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept-Language': 'pt-BR,pt;q=0.9',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: JSON.stringify({
        query: targetTerm,
        platform: targetPlatform,
        items: targetItems.slice(0, 15).map((item) => ({
          titulo: item.titulo,
          url: item.permalink || item.url,
          marketplace: item.marketplace,
          nota: item.nota,
        })),
      }),
      signal,
    });

    if (res.aborted) return;
    setSentimentLoading(false);

    if (!res.ok || !res.data?.sentiment) {
      setSentiment(null);
      setSentimentError(
        res.error ||
          'Não foi possível gerar a análise de sentimento nos marketplaces BR.'
      );
      return;
    }

    setSentiment(res.data.sentiment);
  };

  const runRadarSearch = async (
    rawTerm: string,
    targetPlatform: RadarPlatformTab
  ) => {
    const cleanTerm = rawTerm.trim();
    if (cleanTerm.length < 2) {
      setErrorMsg(
        'Digite pelo menos 2 caracteres do produto para pesquisar no Brasil.'
      );
      return;
    }

    if (abortController) {
      abortController.abort();
    }
    const controller = new AbortController();
    setAbortController(controller);

    setActiveQuery(cleanTerm);
    setHasSearched(true);
    setLoading(true);
    setErrorMsg(null);
    setSentiment(null);
    setSentimentError(null);

    let res: {
      ok: boolean;
      aborted?: boolean;
      error?: string;
      data: {
        items?: RadarListing[];
        resumoPrimeiraPagina?: {
          topTermosTitulos?: RadarLeaderTerm[];
        };
        sourcesUsed?: string[];
        groundingUrls?: string[];
        origemDados?: DataOriginType;
        error?: string;
      } | null;
    } | null = null;

    if (targetPlatform === 'mercadolivre') {
      const mlDirectRes = await safeFetchJson<{
        ok?: boolean;
        items?: RadarListing[];
        resumoPrimeiraPagina?: {
          topTermosTitulos?: RadarLeaderTerm[];
        };
        origemDados?: DataOriginType;
        error?: string;
      }>(`/api/ml/radar?q=${encodeURIComponent(cleanTerm)}&limit=45`, {
        headers: {
          'Accept-Language': 'pt-BR,pt;q=0.9',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        signal: controller.signal,
      });
      if (mlDirectRes.aborted) return;
      if (mlDirectRes.ok && Array.isArray(mlDirectRes.data?.items) && mlDirectRes.data.items.length > 0) {
        res = {
          ok: true,
          data: {
            items: mlDirectRes.data.items,
            resumoPrimeiraPagina: mlDirectRes.data.resumoPrimeiraPagina,
            sourcesUsed: ['Mercado Livre API Oficial (/sites/MLB/search)'],
            groundingUrls: mlDirectRes.data.items
              .map((i) => i.permalink || i.url)
              .filter(Boolean)
              .slice(0, 6),
            origemDados: 'leitura_direta',
          },
        };
      }
    }

    if (!res) {
      res = await safeFetchJson<{
        items?: RadarListing[];
        resumoPrimeiraPagina?: {
          topTermosTitulos?: RadarLeaderTerm[];
        };
        sourcesUsed?: string[];
        groundingUrls?: string[];
        origemDados?: DataOriginType;
        error?: string;
      }>('/api/radar/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept-Language': 'pt-BR,pt;q=0.9',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          query: cleanTerm,
          platform: targetPlatform,
        }),
        signal: controller.signal,
      });
    }

    if (res.aborted) {
      return;
    }
    setLoading(false);

    if (!res.ok || !res.data) {
      setItems([]);
      setLeaderTerms([]);
      setSourcesUsed([]);
      setGroundingUrls([]);
      setErrorMsg(
        res.error ||
          'Não foi possível concluir a busca real nos marketplaces brasileiros.'
      );
      return;
    }

    const payload = res.data;
    const verifiedItems = (Array.isArray(payload.items) ? payload.items : [])
      .filter((item) => {
        const linkToCheck = item.permalink || item.url;
        if (!matchesRadarPlatformUrl(linkToCheck, targetPlatform)) return false;
        const isDirectOfficial =
          item.origemDados === 'leitura_direta' ||
          String(item.fonte || '').includes('API Oficial');
        return isDirectOfficial || matchesSearchQueryStrictly(cleanTerm, item.titulo);
      })
      .slice(0, 45)
      .map((item, idx) => ({ ...item, posicao: idx + 1 }));

    const nextSources = Array.isArray(payload.sourcesUsed) ? payload.sourcesUsed : [];
    const serverTerms = payload.resumoPrimeiraPagina?.topTermosTitulos;
    setItems(verifiedItems);
    setLeaderTerms(
      Array.isArray(serverTerms) && serverTerms.length > 0
        ? serverTerms
        : calculateRadarLeaderTerms(verifiedItems, 12)
    );
    setSourcesUsed(nextSources);
    setRadarOrigin(payload.origemDados ?? inferSourcesDataOrigin(nextSources));
    setGroundingUrls(
      (Array.isArray(payload.groundingUrls) ? payload.groundingUrls : []).filter(
        (u) => matchesRadarPlatformUrl(u, targetPlatform)
      )
    );

    if (verifiedItems.length > 0) {
      void processListingCommentsWithGemini(
        cleanTerm,
        targetPlatform,
        verifiedItems,
        controller.signal
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runRadarSearch(queryInput, platform);
  };

  const handleSelectPlatform = (nextPlatform: RadarPlatformTab) => {
    setPlatform(nextPlatform);
    const termToUse = (queryInput.trim() || activeQuery.trim());
    if (hasSearched && termToUse.length >= 2) {
      void runRadarSearch(termToUse, nextPlatform);
    }
  };

  const activePlatformMeta =
    RADAR_PLATFORM_TABS.find((t) => t.id === platform) ||
    RADAR_PLATFORM_TABS[0];
  const kpis = calculateRadarKpis(items);
  const avgRadarRoas =
    items.length > 0
      ? Number(
          (
            items.reduce(
              (acc, it) =>
                acc +
                estimateCompetitorApproxRoas({
                  preco: it.preco,
                  marketplace: it.marketplace,
                  full: it.full,
                  catalogo: it.catalogo,
                  nota: it.nota,
                  vendasEstimadas: it.vendasEstimadas,
                  precoReferenciaMercado: kpis.ticketMedio,
                }).roasAproximado,
              0
            ) / items.length
          ).toFixed(1)
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="radar-query"
            className="block text-xs font-medium text-slate-300"
          >
            Pesquisar produto real no Brasil (Nicho Livre · pt-BR · R$)
          </label>
          <span className="text-[11px] font-medium text-sky-300">
            Somente domínios .com.br ({activePlatformMeta.domainLabel})
          </span>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="radar-query"
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Ex: Air Fryer 5L, Tênis Corrida, Ração Golden 15kg, Fone Bluetooth..."
              className="min-h-[44px] w-full rounded-xl border border-[#334155] bg-slate-900/75 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            {loading ? 'Minerando...' : 'Pesquisar'}
          </button>
        </form>

        <div
          role="tablist"
          aria-label="Seletor de plataforma brasileira"
          className="mt-4 flex flex-wrap gap-2"
        >
          {RADAR_PLATFORM_TABS.map((tab) => {
            const isActive = platform === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectPlatform(tab.id)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200 shadow-sm shadow-sky-500/10'
                    : 'border-[#334155] bg-slate-900/60 text-slate-400 hover:border-slate-500 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card glass-card-interactive rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-400">
            Preço Médio Real (1ª Pág.)
          </div>
          <div
            data-testid="radar-kpi-ticket"
            className="font-tabular mt-2 text-2xl font-bold text-slate-50"
          >
            {formatBrl(kpis.ticketMedio)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {kpis.total > 0
              ? `${kpis.total} anúncios · Teto ${formatBrl(kpis.maxPreco)}`
              : 'Aguardando pesquisa'}
          </div>
        </div>
        <div className="glass-card glass-card-interactive rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-400">
            Menor Preço Real
          </div>
          <div
            data-testid="radar-kpi-min-price"
            className="font-tabular mt-2 text-2xl font-bold text-amber-300"
          >
            {formatBrl(kpis.minPreco)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {kpis.total > 0
              ? `Piso competitivo da 1ª página`
              : 'Calculado sobre os anúncios retornados'}
          </div>
        </div>
        <div className="glass-card glass-card-interactive rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-400">
            Penetração FULL (%)
          </div>
          <div
            data-testid="radar-kpi-full"
            className="font-tabular mt-2 text-2xl font-bold text-emerald-400"
          >
            {kpis.pctFull.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {kpis.total > 0
              ? 'Logística fulfillment ativa na 1ª pág.'
              : 'Calculado sobre os anúncios retornados'}
          </div>
        </div>
        <div className="glass-card glass-card-interactive rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-400">
            Presença em Catálogo (%)
          </div>
          <div
            data-testid="radar-kpi-catalogo"
            className="font-tabular mt-2 text-2xl font-bold text-sky-400"
          >
            {kpis.pctCatalogo.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {kpis.total > 0
              ? 'Anúncios em catalog_listing (Buy Box)'
              : 'Calculado sobre os anúncios retornados'}
          </div>
        </div>
      </div>

      {!loading && items.length > 0 && leaderTerms.length > 0 && (
        <div
          data-testid="radar-leader-terms"
          className="glass-card rounded-2xl border border-sky-500/25 bg-slate-900/70 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              Termos Mais Usados nos Títulos dos Líderes (1ª Página)
            </span>
            <span className="text-[11px] text-slate-400">
              Frequência real nos títulos retornados
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {leaderTerms.map((term) => (
              <span
                key={term.termo}
                className="font-tabular inline-flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-100"
              >
                <span>{term.termo}</span>
                <span className="text-[10px] font-bold text-sky-300">
                  {term.count}x ({term.pct}%)
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="glass-card flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <div>
            <div className="font-semibold text-rose-100">
              Não foi possível minerar os anúncios reais
            </div>
            <p className="mt-1 text-xs text-rose-200/90">{errorMsg}</p>
          </div>
        </div>
      )}

      {loading && (
        <div className="glass-card flex items-center justify-center gap-3 rounded-2xl p-10 text-sm text-sky-200">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-sky-400 border-t-transparent" />
          <span>
            Buscando 10 a 30 anúncios reais de &ldquo;{activeQuery}&rdquo; em{' '}
            {activePlatformMeta.shortLabel}...
          </span>
        </div>
      )}

      {!loading && !hasSearched && (
        <div
          data-testid="radar-empty-initial"
          className="glass-card rounded-2xl border border-dashed border-[#334155] p-10 text-center"
        >
          <Search className="mx-auto h-8 w-8 text-sky-400/80" />
          <h3 className="mt-3 text-base font-semibold text-slate-100">
            Nenhum dado simulado carregado
          </h3>
          <p className="mx-auto mt-1.5 max-w-xl text-sm text-slate-400">
            Digite o nome de um produto no campo acima e clique em{' '}
            <strong className="text-slate-200">Pesquisar</strong> para buscar
            entre 10 e 30 anúncios reais do Brasil em{' '}
            <span className="text-sky-300">
              {activePlatformMeta.shortLabel}
            </span>
            .
          </p>
        </div>
      )}

      {!loading && hasSearched && !errorMsg && items.length === 0 && (
        <div className="glass-card rounded-2xl border border-[#334155] p-8 text-center">
          <h3 className="text-base font-semibold text-slate-100">
            Nenhum anúncio exato encontrado para &ldquo;{activeQuery}&rdquo;
          </h3>
          <p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-400">
            Tente ajustar os termos da busca ou selecionar a aba{' '}
            <strong className="text-slate-200">Todos os Marketplaces BR</strong>{' '}
            para ampliar os resultados estritamente compatíveis com o termo
            pesquisado.
          </p>
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <div className="flex flex-wrap items-center gap-2">
              <DataOriginBadge origin={radarOrigin} />
              <span>
                Exibindo <strong className="text-slate-200">{items.length}</strong>{' '}
                anúncios para{' '}
                <strong className="text-sky-300">&ldquo;{activeQuery}&rdquo;</strong>{' '}
                em {activePlatformMeta.shortLabel}
                {avgRadarRoas > 0 && (
                  <span className="font-tabular text-amber-300">
                    {' '}
                    · ROAS Aprox. Médio: ~{avgRadarRoas.toFixed(1)}x
                  </span>
                )}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {sourcesUsed.length > 0 && (
                <span className="text-slate-400">
                  Fontes: {sourcesUsed.join(' + ')}
                </span>
              )}
              <button
                type="button"
                disabled={sentimentLoading}
                onClick={() =>
                  void processListingCommentsWithGemini(activeQuery, platform, items)
                }
                data-testid="radar-analyze-comments-btn"
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {sentimentLoading
                  ? 'Analisando Comentários...'
                  : 'Analisar Comentários (Gemini)'}
              </button>
            </div>
          </div>

          <div className="glass-card overflow-x-auto rounded-2xl p-2">
            <table className="w-full min-w-[1160px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#334155] text-xs font-semibold text-slate-400">
                  <th className="px-3 py-3">#</th>
                  <th className="px-3 py-3">Anúncio Real &amp; Reputação</th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">Preço (R$)</th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">ROAS Aprox.</th>
                  <th className="px-3 py-3 whitespace-nowrap">Catálogo &amp; Logística</th>
                  <th className="px-3 py-3 whitespace-nowrap">Temperatura de Ranqueamento</th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">Desempenho</th>
                  <th className="px-3 py-3 text-right whitespace-nowrap">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#334155]/60">
                {items.map((item) => {
                  const tempStyle = getTemperatureTierInfo(item);
                  const visitasEst =
                    item.visitasEstimadas && item.visitasEstimadas > 0
                      ? item.visitasEstimadas
                      : estimateListingMonthlyVisits(
                          item.vendasEstimadas,
                          item.full,
                          item.catalogo
                        );
                  const roasEst = estimateCompetitorApproxRoas({
                    preco: item.preco,
                    marketplace: item.marketplace,
                    full: item.full,
                    catalogo: item.catalogo,
                    nota: item.nota,
                    vendasEstimadas: item.vendasEstimadas,
                    precoReferenciaMercado: kpis.ticketMedio,
                  });
                  const directHref = item.permalink || item.url;
                  const isSafeDirectHref = isAllowedBrazilMarketplaceUrl(directHref);
                  const isExactItemPermalink = isDirectMarketplaceListingUrl(directHref);
                  const normUrl = normalizeFavoriteListingUrl(directHref);
                  const isFavorited = Boolean(normUrl && favoriteUrls?.has(normUrl));
                  const isFavBusy = Boolean(
                    normUrl && favoriteBusyUrl && favoriteBusyUrl === normUrl
                  );
                  const kitFallback = detectOfferKitVsUnit(item.titulo, '', item.preco);
                  const isKit = item.isKit ?? kitFallback.isKit;
                  const kitQty = item.kitQuantidade ?? kitFallback.kitQuantidade;
                  const precoPorUn = item.precoPorUnidade ?? kitFallback.precoPorUnidade;
                  const repBadgeClass =
                    item.reputacaoCor === 'green'
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : item.reputacaoCor === 'light_green'
                        ? 'border-lime-500/40 bg-lime-500/15 text-lime-300'
                        : item.reputacaoCor === 'yellow'
                          ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                          : item.reputacaoCor === 'orange' || item.reputacaoCor === 'red'
                            ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                            : 'border-slate-600/60 bg-slate-800/70 text-slate-300';
                  return (
                    <tr
                      key={item.id}
                      className="transition hover:bg-slate-800/35"
                    >
                      <td className="font-tabular px-3 py-3.5 text-slate-400 whitespace-nowrap">
                        #{item.posicao}
                      </td>
                      <td className="max-w-[380px] px-3 py-3.5">
                        <div className="flex items-start gap-3">
                          {item.foto ? (
                            <img
                              src={item.foto}
                              alt={item.titulo}
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="h-12 w-12 shrink-0 rounded-xl border border-[#334155] bg-slate-950 object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#334155] bg-slate-900 text-xs font-bold text-slate-500">
                              IMG
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <a
                              href={isSafeDirectHref ? directHref : '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-slate-100 transition hover:text-sky-300 hover:underline"
                            >
                              {item.titulo}
                            </a>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                              <span
                                className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                                  isKit
                                    ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                                    : 'border-slate-600/70 bg-slate-800/80 text-slate-200'
                                }`}
                              >
                                {isKit ? `📦 KIT - ${kitQty} un.` : '1️⃣ Unitário'}
                              </span>
                              <span className="font-medium text-slate-200">
                                {item.vendedor}
                              </span>
                              {item.reputacaoVendedor && (
                                <span
                                  className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${repBadgeClass}`}
                                >
                                  {item.reputacaoVendedor}
                                </span>
                              )}
                              <DataOriginBadge
                                origin={
                                  item.origemDados ??
                                  inferListingDataOrigin(item.fonte)
                                }
                              />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="font-tabular px-3 py-3.5 text-right whitespace-nowrap">
                        <div className="font-semibold text-slate-100">
                          {formatBrl(item.preco)}
                        </div>
                        {precoPorUn > 0 && (
                          <div className="text-[11px] font-medium text-sky-300">
                            Preço/un.: {formatBrl(precoPorUn)}
                          </div>
                        )}
                      </td>
                      <td className="font-tabular px-3 py-3.5 text-right whitespace-nowrap">
                        <div className="font-bold text-amber-300">
                          ~{roasEst.roasAproximado.toFixed(1)}x
                        </div>
                        <div className="text-[11px] text-slate-400">
                          ACOS {roasEst.acosAproximadoPct.toFixed(1)}% ·{' '}
                          {roasEst.nivelEscalaAds}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1.5">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                              item.catalogo
                                ? 'border-sky-400/40 bg-sky-500/15 text-sky-200'
                                : 'border-slate-600/60 bg-slate-800/70 text-slate-300'
                            }`}
                          >
                            {item.catalogo
                              ? 'Catálogo (Buy Box)'
                              : 'Anúncio Individual'}
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                                item.full
                                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                  : 'border-slate-700 bg-slate-900/70 text-slate-400'
                              }`}
                            >
                              {item.full ? 'Full' : 'Envio Normal'}
                            </span>
                            {item.freteGratis && (
                              <span className="inline-flex items-center rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                                Frete Grátis
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="min-w-[225px] px-3 py-3.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 font-semibold whitespace-nowrap ${tempStyle.badgeClass}`}
                          >
                            {item.temperaturaLabel} ({item.temperatura}°)
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full transition-all ${tempStyle.barClass}`}
                            style={{ width: `${item.temperatura}%` }}
                          />
                        </div>
                        <div className="mt-1 text-[11px] text-slate-400">
                          {tempStyle.description}
                        </div>
                      </td>
                      <td className="font-tabular px-3 py-3.5 text-right whitespace-nowrap">
                        <div className="font-semibold text-emerald-300">
                          {item.vendasReais && item.vendasReais > 0
                            ? `${item.vendasReais.toLocaleString('pt-BR')} un. vendidas`
                            : item.vendasEstimadas > 0
                              ? `${item.vendasEstimadas.toLocaleString('pt-BR')} vendas est.`
                              : 'Sem volume público'}
                        </div>
                        <div className="text-[11px] text-sky-300">
                          {item.vendasReais && item.vendasReais > 0
                            ? item.mlItemId || '1ª página oficial'
                            : `~${visitasEst.toLocaleString('pt-BR')} visitas est.`}{' '}
                          ·{' '}
                          <span className="text-amber-300">
                            {item.nota > 0 ? `${item.nota.toFixed(1)} ★` : 'S/N'}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          {isSafeDirectHref && (
                            <a
                              href={directHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-testid={`radar-open-real-${item.posicao}`}
                              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                                isExactItemPermalink
                                  ? 'border-sky-500/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
                                  : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:border-sky-400/50 hover:text-sky-200'
                              }`}
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              {isExactItemPermalink
                                ? 'Abrir Anúncio Real ↗'
                                : 'Ver Busca Oficial ↗'}
                            </a>
                          )}
                          {onToggleFavorite && (
                            <button
                              type="button"
                              disabled={isFavBusy}
                              onClick={() =>
                                void onToggleFavorite({
                                  titulo: item.titulo,
                                  url: directHref,
                                  marketplace: item.marketplace,
                                  vendedor: item.vendedor,
                                  preco: item.preco,
                                  qtdFotos: item.qtdFotos,
                                  nota: item.nota,
                                  full: item.full,
                                  catalogo: item.catalogo,
                                })
                              }
                              data-testid={`radar-fav-btn-${item.posicao}`}
                              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                                isFavorited
                                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                                  : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:border-amber-400/60 hover:text-amber-200'
                              } disabled:opacity-60`}
                            >
                              <Star
                                className={`h-3.5 w-3.5 ${
                                  isFavorited ? 'fill-amber-300 text-amber-300' : ''
                                }`}
                              />
                              {isFavBusy
                                ? 'Salvando...'
                                : isFavorited
                                  ? 'Favoritado'
                                  : 'Favoritar'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {groundingUrls.length > 0 && (
            <div className="glass-card rounded-2xl p-4">
              <div className="text-xs font-semibold text-slate-300">
                Referências verificadas no Brasil (.com.br)
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {groundingUrls.map((url) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="max-w-xs truncate rounded-lg border border-[#334155] bg-slate-900/70 px-2.5 py-1 text-[11px] text-sky-300 hover:border-sky-400 hover:underline"
                  >
                    {url}
                  </a>
                ))}
              </div>
            </div>
          )}

          <SentimentCloudChart
            sentiment={sentiment}
            loading={sentimentLoading}
            errorMsg={sentimentError}
            firstListingUrl={items[0]?.url || ''}
            onRetry={() =>
              void processListingCommentsWithGemini(activeQuery, platform, items)
            }
            onSendInsightsToFactory={onSendInsightsToFactory}
          />
        </div>
      )}
    </div>
  );
}

interface PricingCalculatorViewProps {
  onSaveListing: (listing: MonitoredListing) => void;
}

export function PricingCalculatorView({
  onSaveListing,
}: PricingCalculatorViewProps) {
  const [plataforma, setPlataforma] = useState<Platform2026>(
    'Mercado Livre Clássico (12%)'
  );
  const [precoVenda, setPrecoVenda] = useState<number>(89.9);
  const [meuCusto, setMeuCusto] = useState<number>(32.0);
  const [impostoPct, setImpostoPct] = useState<number>(6.0);
  const [freteEstimado, setFreteEstimado] = useState<number>(14.9);

  const initialDefaults = computePlatformDefaults2026(
    'Mercado Livre Clássico (12%)',
    89.9
  );
  const [comissaoPct, setComissaoPct] = useState<number>(
    initialDefaults.comissaoPct
  );
  const [taxaFixa, setTaxaFixa] = useState<number>(initialDefaults.taxaFixa);

  const [grupoProduto, setGrupoProduto] = useState<string>('');
  const [urlAnuncio, setUrlAnuncio] = useState<string>('');
  const [savedFeedback, setSavedFeedback] = useState<string>('');

  const handlePlatformChange = (nextPlatform: Platform2026) => {
    setPlataforma(nextPlatform);
    const defs = computePlatformDefaults2026(nextPlatform, precoVenda);
    setComissaoPct(defs.comissaoPct);
    setTaxaFixa(defs.taxaFixa);
  };

  const handlePriceChange = (nextPrice: number) => {
    const safePrice = Number.isFinite(nextPrice) ? Math.max(0, nextPrice) : 0;
    setPrecoVenda(safePrice);
    const defs = computePlatformDefaults2026(plataforma, safePrice);
    setComissaoPct(defs.comissaoPct);
    setTaxaFixa(defs.taxaFixa);
  };

  const breakdown = calculatePricingBreakdown({
    precoVenda,
    meuCusto,
    impostoPct,
    comissaoPct,
    taxaFixa,
    freteEstimado,
  });

  const handleSaveToConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grupoProduto.trim()) {
      setSavedFeedback('Informe o Grupo de Produto antes de salvar.');
      return;
    }
    const trimmedUrl = urlAnuncio.trim();
    if (trimmedUrl && !isAllowedBrazilMarketplaceUrl(trimmedUrl)) {
      setSavedFeedback(
        'URL bloqueada: informe apenas links brasileiros (mercadolivre.com.br, shopee.com.br ou magazineluiza.com.br).'
      );
      return;
    }

    const mkt: MarketplaceName =
      (trimmedUrl ? detectBrazilMarketplaceFromUrl(trimmedUrl) : null) ??
      computePlatformDefaults2026(plataforma, precoVenda).marketplace;

    onSaveListing({
      id: `calc-${Date.now()}`,
      tipo: 'Meu Anuncio',
      grupoProduto: grupoProduto.trim(),
      marketplace: mkt,
      url: trimmedUrl || 'https://produto.mercadolivre.com.br',
      titulo: `${grupoProduto.trim()} (${mkt})`,
      preco: precoVenda,
      estoqueAtual: 25,
      vendasHoje: 0,
      horarioPico: '—',
      full: mkt === 'Mercado Livre',
      catalogo: false,
      nota: 5.0,
      meuCusto,
      impostoPct,
      comissaoPct,
      taxaFixa,
      freteEstimado,
      vendasPorHora: Array(24).fill(0),
    });

    setGrupoProduto('');
    setUrlAnuncio('');
    setSavedFeedback('Precificação salva no painel de monitoramento.');
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <div className="glass-card rounded-2xl p-6">
          <h2 className="font-display mb-4 text-lg font-semibold text-slate-100">
            Regras de Marketplace 2026 (Editável)
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="calc-plat"
                className="mb-1.5 block text-xs font-medium text-slate-400"
              >
                Plataforma
              </label>
              <select
                id="calc-plat"
                value={plataforma}
                onChange={(e) =>
                  handlePlatformChange(e.target.value as Platform2026)
                }
                className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="calc-preco"
                className="mb-1.5 block text-xs font-medium text-slate-400"
              >
                Preço de Venda (R$)
              </label>
              <input
                id="calc-preco"
                type="number"
                min="0"
                step="0.5"
                value={precoVenda}
                onChange={(e) => handlePriceChange(Number(e.target.value))}
                className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="calc-custo"
                className="mb-1.5 block text-xs font-medium text-slate-400"
              >
                Meu Custo (R$)
              </label>
              <input
                id="calc-custo"
                type="number"
                min="0"
                step="0.5"
                value={meuCusto}
                onChange={(e) => setMeuCusto(Number(e.target.value))}
                className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="calc-imposto"
                className="mb-1.5 block text-xs font-medium text-slate-400"
              >
                Imposto (%)
              </label>
              <input
                id="calc-imposto"
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={impostoPct}
                onChange={(e) => setImpostoPct(Number(e.target.value))}
                className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="calc-comissao"
                className="mb-1.5 block text-xs font-medium text-slate-400"
              >
                Comissão (%) — Editável
              </label>
              <input
                id="calc-comissao"
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={comissaoPct}
                onChange={(e) => setComissaoPct(Number(e.target.value))}
                className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="calc-taxa-fixa"
                className="mb-1.5 block text-xs font-medium text-slate-400"
              >
                Taxa Fixa (R$) — Editável
              </label>
              <input
                id="calc-taxa-fixa"
                type="number"
                min="0"
                step="0.5"
                value={taxaFixa}
                onChange={(e) => setTaxaFixa(Number(e.target.value))}
                className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="calc-frete"
                className="mb-1.5 block text-xs font-medium text-slate-400"
              >
                Frete Estimado (R$)
              </label>
              <input
                id="calc-frete"
                type="number"
                min="0"
                step="0.5"
                value={freteEstimado}
                onChange={(e) => setFreteEstimado(Number(e.target.value))}
                className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSaveToConfig}
          className="glass-card space-y-4 rounded-2xl p-6"
        >
          <h3 className="font-display text-base font-semibold text-slate-100">
            Salvar Direto na Configuração
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="calc-grupo"
                className="mb-1.5 block text-xs font-medium text-slate-400"
              >
                Grupo de Produto
              </label>
              <input
                id="calc-grupo"
                type="text"
                value={grupoProduto}
                onChange={(e) => setGrupoProduto(e.target.value)}
                placeholder="Ex: Ração Golden 15kg"
                className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="calc-url"
                className="mb-1.5 block text-xs font-medium text-slate-400"
              >
                URL do Anúncio (opcional)
              </label>
              <input
                id="calc-url"
                type="url"
                value={urlAnuncio}
                onChange={(e) => setUrlAnuncio(e.target.value)}
                placeholder="https://produto.mercadolivre.com.br/..."
                className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 whitespace-nowrap"
            >
              Salvar na Configuração
            </button>
            {savedFeedback && (
              <span className="text-xs font-medium text-emerald-300">
                {savedFeedback}
              </span>
            )}
          </div>
        </form>
      </div>

      <div className="space-y-6 lg:col-span-5">
        <MarginGauge marginPct={breakdown.margemPct} />

        <div className="glass-card space-y-3 rounded-2xl p-6 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#334155] pb-3">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Lucro Líquido Unitário</span>
              <DataOriginBadge origin="estimativa" detail="Simulação 2026" />
            </div>
            <span
              className={`font-tabular text-xl font-bold ${
                breakdown.lucroLiquido >= 0
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }`}
            >
              {formatBrl(breakdown.lucroLiquido)}
            </span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span className="text-slate-400">Comissão ({comissaoPct}%)</span>
            <span className="font-tabular">-{formatBrl(breakdown.comissaoRs)}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span className="text-slate-400">Taxa Fixa</span>
            <span className="font-tabular">-{formatBrl(taxaFixa)}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span className="text-slate-400">Imposto ({impostoPct}%)</span>
            <span className="font-tabular">-{formatBrl(breakdown.impostoRs)}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span className="text-slate-400">Custo + Frete</span>
            <span className="font-tabular">
              -{formatBrl(meuCusto + freteEstimado)}
            </span>
          </div>
          <div className="flex justify-between border-t border-[#334155] pt-3">
            <span className="text-slate-400">ROI / Preço Break-even</span>
            <span className="font-tabular font-semibold text-sky-300">
              {breakdown.roiPct.toFixed(1)}% · {formatBrl(breakdown.precoEquilibrio)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

type AdFactoryStepTab =
  | 'objecoes'
  | 'beneficios'
  | 'titulos'
  | 'descricao'
  | 'comparativo'
  | 'teste_ab';

export function AdFactoryView({
  prefill,
  authToken,
}: {
  prefill?: { produto: string; beneficio: string; url: string } | null;
  authToken?: string;
}) {
  const [produto, setProduto] = useState(prefill?.produto || '');
  const [marca, setMarca] = useState('');
  const [faixaPreco, setFaixaPreco] = useState('');
  const [custo, setCusto] = useState<number>(32);
  const [tom, setTom] = useState<'Casual' | 'Profissional'>('Profissional');
  const [fichaTecnica, setFichaTecnica] = useState(prefill?.beneficio || '');
  const [linkConcorrente, setLinkConcorrente] = useState(prefill?.url || '');

  const [loading, setLoading] = useState(false);
  const [factoryError, setFactoryError] = useState('');
  const [activeStep, setActiveStep] = useState<AdFactoryStepTab>('titulos');

  const [strategy, setStrategy] = useState<AdFactoryStrategyOutput | null>(null);
  const [qualidadeScore, setQualidadeScore] =
    useState<AdFactoryQualityScoreBreakdown | null>(null);
  const [realKeywords, setRealKeywords] = useState<
    Array<{ keyword: string; count: number }>
  >([]);
  const [deducedBuyerProfile, setDeducedBuyerProfile] = useState('');
  const [deducedCategoryComplaints, setDeducedCategoryComplaints] = useState<string[]>([]);
  const [tituloEscolhido, setTituloEscolhido] = useState('');
  const [savingSheet, setSavingSheet] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.produto) {
      setProduto(prefill.produto);
    }
    if (prefill.beneficio) {
      setFichaTecnica(prefill.beneficio);
    }
    if (prefill.url) {
      setLinkConcorrente(prefill.url);
    }
  }, [prefill]);

  const handleCopyText = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanProd = produto.trim();
    const cleanFicha = fichaTecnica.trim();
    const cleanComp = linkConcorrente.trim();

    if (!cleanProd || cleanFicha.length < 5) {
      setFactoryError(
        'Preencha Produto e Ficha Técnica (mín. 5 caracteres) para gerar os 6 passos e calcular o Score 0–100.'
      );
      return;
    }

    if (cleanComp && !isAllowedBrazilMarketplaceUrl(cleanComp)) {
      setFactoryError(
        'Link bloqueado: use apenas URLs brasileiras (.com.br — mercadolivre.com.br, shopee.com.br ou magazineluiza.com.br).'
      );
      return;
    }

    setFactoryError('');
    setSaveFeedback(null);
    setLoading(true);

    try {
      const res = await safeFetchJson<{
        strategy?: AdFactoryStrategyOutput;
        qualidadeScore?: AdFactoryQualityScoreBreakdown;
        realKeywords?: Array<{ keyword: string; count: number }>;
        perfilCompradorDeduzido?: string;
        queixasCategoriaDeduzidas?: string[];
        error?: string;
      }>('/api/ad-factory/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          produto: cleanProd,
          marca: marca.trim(),
          faixaPreco: faixaPreco.trim(),
          custo,
          tom,
          fichaTecnica: cleanFicha,
          linkConcorrente: cleanComp,
        }),
      });

      const payload = res.data || {};
      if (!res.ok || !payload.strategy) {
        setFactoryError(
          res.error ||
            'Não foi possível gerar os 6 passos na Fábrica de Anúncios.'
        );
        return;
      }

      const computedScore =
        payload.qualidadeScore ||
        calculateAdFactoryQualityScore({
          produto: cleanProd,
          strategy: payload.strategy,
          realKeywords: (payload.realKeywords || []).map((k) => k.keyword),
          garantiasBrindes: 'Nota Fiscal eletrônica e garantia legal no Brasil',
          faixaPreco,
          hasCompetitorLink: Boolean(cleanComp),
        });

      setStrategy(payload.strategy);
      setQualidadeScore(computedScore);
      setRealKeywords(payload.realKeywords || []);
      setDeducedBuyerProfile(payload.perfilCompradorDeduzido || '');
      setDeducedCategoryComplaints(
        Array.isArray(payload.queixasCategoriaDeduzidas)
          ? payload.queixasCategoriaDeduzidas
          : []
      );
      setTituloEscolhido(
        payload.strategy.titulos_seo?.[0]?.titulo || truncateSeoTitle60(cleanProd)
      );
      setActiveStep('titulos');
    } catch {
      setFactoryError(
        'Falha de comunicação ao gerar o anúncio campeão. Verifique sua conexão.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToSheets = async () => {
    if (!strategy || !qualidadeScore || !produto.trim()) return;
    setSavingSheet(true);
    setSaveFeedback(null);

    try {
      const hasComp = Boolean(linkConcorrente.trim());
      const notaNovo =
        typeof strategy.placar_batalha?.nota_novo_anuncio === 'number'
          ? strategy.placar_batalha.nota_novo_anuncio
          : qualidadeScore.total / 10;
      const notaConc =
        typeof strategy.placar_batalha?.nota_concorrente === 'number'
          ? strategy.placar_batalha.nota_concorrente
          : 7.0;
      const notaComp = hasComp
        ? `Novo ${notaNovo.toFixed(1)}/10 vs Conc ${notaConc.toFixed(1)}/10`
        : `Autoavaliação ${notaNovo.toFixed(1)}/10`;

      const res = await safeFetchJson<{
        ok?: boolean;
        message?: string;
        error?: string;
      }>('/api/ad-factory/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          produto: produto.trim(),
          tituloEscolhido: tituloEscolhido || strategy.titulos_seo?.[0]?.titulo || produto.trim(),
          descricaoPronta: strategy.descricao_pronta,
          notaComparacao: notaComp,
          pontuacaoSeoQualidade: qualidadeScore.total,
        }),
      });
      const payload = res.data || {};
      if (!res.ok || !payload.ok) {
        setSaveFeedback({
          ok: false,
          message:
            res.error || 'Não foi possível salvar na aba Anuncios_Salvos.',
        });
        return;
      }
      setSaveFeedback({
        ok: true,
        message:
          payload.message ||
          `Salvo na aba Anuncios_Salvos com nota ${qualidadeScore.total}/100!`,
      });
    } catch {
      setSaveFeedback({
        ok: false,
        message: 'Erro de rede ao gravar na aba Anuncios_Salvos.',
      });
    } finally {
      setSavingSheet(false);
    }
  };

  const scoreTone =
    !qualidadeScore
      ? 'text-slate-300'
      : qualidadeScore.total >= 88
        ? 'text-emerald-400'
        : qualidadeScore.total >= 74
          ? 'text-sky-400'
          : qualidadeScore.total >= 58
            ? 'text-amber-400'
            : 'text-rose-400';

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={(e) => void handleGenerate(e)}
        className="glass-card space-y-4 rounded-2xl p-6 lg:col-span-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Fábrica de Anúncios SEO (6 Passos)
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Pesquisa prévia de palavras-chave no Brasil + SEO Técnico sem adjetivos genéricos · Score 0 a 100
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <DataOriginBadge origin="estimativa" detail="SEO & Copy" />
            <span
              className="shrink-0 whitespace-nowrap rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-300"
              title={BRAZIL_AI_SYSTEM_INSTRUCTION}
            >
              Brasil pt-BR
            </span>
          </div>
        </div>

        <div>
          <label
            htmlFor="fab-prod"
            className="mb-1.5 block text-xs font-medium text-slate-400"
          >
            Produto *
          </label>
          <input
            id="fab-prod"
            type="text"
            value={produto}
            onChange={(e) => setProduto(e.target.value)}
            placeholder="ex: Fritadeira Air Fryer 5L Inox ou Tapete Higiênico 30un"
            className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="fab-marca"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Marca
            </label>
            <input
              id="fab-marca"
              type="text"
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
              placeholder="ex: Sua Marca Oficial"
              className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="fab-preco"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Faixa de Preço (R$)
            </label>
            <input
              id="fab-preco"
              type="text"
              value={faixaPreco}
              onChange={(e) => setFaixaPreco(e.target.value)}
              placeholder="ex: R$ 74,90 a R$ 89,90"
              className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="fab-custo"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Custo Unitário (R$)
            </label>
            <input
              id="fab-custo"
              type="number"
              min="0"
              step="0.5"
              value={custo}
              onChange={(e) => setCusto(Number(e.target.value))}
              className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="fab-tom"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Tom de Comunicação
            </label>
            <select
              id="fab-tom"
              value={tom}
              onChange={(e) =>
                setTom(e.target.value as 'Casual' | 'Profissional')
              }
              className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
            >
              <option value="Profissional">Profissional</option>
              <option value="Casual">Casual</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs text-sky-200">
          <strong className="text-sky-300">Inteligência Automática Ativa:</strong>{' '}
          A IA deduz automaticamente o perfil do comprador e as principais queixas da categoria a partir do produto e das buscas reais no Brasil.
        </div>

        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="fab-ficha"
              className="block text-xs font-medium text-slate-400"
            >
              Análise de Queixas, Diferenciais e Ficha Técnica *
            </label>
            {prefill?.beneficio && (
              <span className="rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                Preenchido pelo Radar de Sentimento
              </span>
            )}
          </div>
          <textarea
            id="fab-ficha"
            rows={4}
            value={fichaTecnica}
            onChange={(e) => setFichaTecnica(e.target.value)}
            placeholder="Ex: Queixas reais do mercado, material reforçado, medidas exatas, itens inclusos e diferenciais contra concorrentes..."
            className="w-full rounded-xl border border-[#334155] bg-slate-900/80 p-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="fab-comp-url"
            className="mb-1.5 block text-xs font-medium text-slate-400"
          >
            Link do Concorrente Brasil (opcional · Placar de Batalha)
          </label>
          <input
            id="fab-comp-url"
            type="url"
            value={linkConcorrente}
            onChange={(e) => {
              setLinkConcorrente(e.target.value);
              if (factoryError) setFactoryError('');
            }}
            placeholder="https://produto.mercadolivre.com.br/MLB-..."
            className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
          />
        </div>

        {factoryError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {factoryError}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Gerando 6 Passos & Score...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Gerar Anúncio Campeão
            </>
          )}
        </button>
      </form>

      <div className="space-y-6 lg:col-span-7">
        {!strategy || !qualidadeScore ? (
          <div className="glass-card flex min-h-[420px] flex-col items-center justify-center rounded-2xl p-8 text-center">
            <Sparkles className="mb-3 h-8 w-8 text-sky-400" />
            <h3 className="font-display text-lg font-semibold text-slate-100">
              Pronto para Construir um Anúncio Campeão no Brasil
            </h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
              Preencha os dados do produto e a ficha técnica ao lado. O sistema
              extrai palavras-chave reais das buscas brasileiras, gera os 6
              passos completos de SEO e conversão e calcula o{' '}
              <strong className="text-slate-200">
                Score Oficial da Fábrica de Anúncios (0 a 100)
              </strong>
              .
            </p>
            <div className="mt-6 grid w-full max-w-lg grid-cols-2 gap-3 text-left text-xs text-slate-300">
              <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3">
                <div className="font-semibold text-sky-300">SEO do Título</div>
                <div className="mt-0.5 text-slate-400">0 a 25 pontos</div>
              </div>
              <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3">
                <div className="font-semibold text-emerald-300">
                  Quebra de Objeções
                </div>
                <div className="mt-0.5 text-slate-400">0 a 25 pontos</div>
              </div>
              <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3">
                <div className="font-semibold text-amber-300">
                  Força dos Benefícios
                </div>
                <div className="mt-0.5 text-slate-400">0 a 25 pontos</div>
              </div>
              <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3">
                <div className="font-semibold text-violet-300">
                  Competitividade de Oferta
                </div>
                <div className="mt-0.5 text-slate-400">0 a 25 pontos</div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Score Oficial da Fábrica de Anúncios (0 a 100) */}
            <section
              aria-label="Score Oficial da Fábrica de Anúncios"
              className="glass-card rounded-2xl border border-emerald-500/35 p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                      Score Oficial da Fábrica de Anúncios
                    </span>
                    <DataOriginBadge origin="estimativa" detail="Score 0–100" />
                  </div>
                  <h3 className="font-display mt-1 text-lg font-bold text-slate-100">
                    Qualidade Geral · Nível {qualidadeScore.nivel}
                  </h3>
                </div>
                <div className="flex items-baseline gap-1.5 rounded-xl border border-[#334155] bg-slate-900/80 px-4 py-2">
                  <span
                    data-testid="factory-quality-total"
                    className={`font-tabular font-display text-3xl font-extrabold ${scoreTone}`}
                  >
                    {qualidadeScore.total}
                  </span>
                  <span className="font-tabular text-sm font-semibold text-slate-400">
                    / 100
                  </span>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  {
                    label: 'SEO do Título',
                    val: qualidadeScore.seoTitulo,
                    bar: 'bg-sky-400',
                  },
                  {
                    label: 'Quebra de Objeções',
                    val: qualidadeScore.quebraObjecoes,
                    bar: 'bg-emerald-400',
                  },
                  {
                    label: 'Força dos Benefícios',
                    val: qualidadeScore.forcaBeneficios,
                    bar: 'bg-amber-400',
                  },
                  {
                    label: 'Competitividade de Oferta',
                    val: qualidadeScore.competitividadeOferta,
                    bar: 'bg-violet-400',
                  },
                ].map((criterio) => (
                  <div
                    key={criterio.label}
                    className="rounded-xl border border-[#334155]/80 bg-slate-900/60 p-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">
                        {criterio.label}
                      </span>
                      <span className="font-tabular font-semibold text-slate-100">
                        {criterio.val}/25
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${criterio.bar} transition-all duration-300`}
                        style={{ width: `${(criterio.val / 25) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {qualidadeScore.observacoes.length > 0 && (
                <ul className="mt-4 space-y-1 text-xs text-slate-300">
                  {qualidadeScore.observacoes.map((obs, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{obs}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Perfil do Comprador & Queixas Deduzidas Automaticamente pela IA */}
            {(deducedBuyerProfile || deducedCategoryComplaints.length > 0) && (
              <div
                data-testid="factory-auto-buyer-profile"
                className="glass-card rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.04] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    Perfil Exato do Comprador &amp; Queixas da Categoria (Dedução Automática)
                  </div>
                  <DataOriginBadge origin="leitura_direta" detail="Categoria & Buscas BR" />
                </div>
                {deducedBuyerProfile && (
                  <p className="text-xs leading-relaxed text-slate-200">
                    <strong className="text-slate-100">Perfil do Comprador:</strong>{' '}
                    {deducedBuyerProfile}
                  </p>
                )}
                {deducedCategoryComplaints.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {deducedCategoryComplaints.map((q, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-200"
                      >
                        {q}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Palavras-chave reais extraídas */}
            {realKeywords.length > 0 && (
              <div className="glass-card rounded-2xl p-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Termos Reais Extraídos dos Líderes no Brasil
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {realKeywords.slice(0, 14).map((kw) => (
                    <span
                      key={kw.keyword}
                      className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs text-sky-200"
                    >
                      {kw.keyword}{' '}
                      <span className="font-tabular text-sky-400">
                        ({kw.count}x)
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Abas dos 6 Passos */}
            <div className="glass-card rounded-2xl p-6">
              <div
                role="tablist"
                aria-label="Etapas dos 6 Passos"
                className="mb-5 flex flex-wrap gap-2 border-b border-[#334155] pb-3"
              >
                {(
                  [
                    ['objecoes', '1. Objeções'],
                    ['beneficios', '2. Benefícios'],
                    ['titulos', '3. Títulos SEO (≤60)'],
                    ['descricao', '4. Descrição (Gancho · Ficha · FAQ · CTA)'],
                    ['comparativo', '5. Comparativo'],
                    ['teste_ab', '6. Teste A/B'],
                  ] as Array<[AdFactoryStepTab, string]>
                ).map(([stepId, label]) => (
                  <button
                    key={stepId}
                    type="button"
                    role="tab"
                    aria-selected={activeStep === stepId}
                    onClick={() => setActiveStep(stepId)}
                    className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                      activeStep === stepId
                        ? 'bg-sky-500 text-slate-950'
                        : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-sky-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {activeStep === 'objecoes' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#334155] bg-slate-900/70 p-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                      Top 5 Objeções que Mais Travam a Compra
                    </h4>
                    <ol className="mt-2 list-decimal space-y-1 pl-4 text-sm text-slate-200">
                      {strategy.top_5_objecoes.map((o, i) => (
                        <li key={i}>{o}</li>
                      ))}
                    </ol>
                  </div>
                  <div className="max-h-[320px] space-y-2.5 overflow-y-auto pr-1">
                    {strategy.objecoes_15.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#334155]/70 bg-slate-900/50 p-3 text-sm"
                      >
                        <div className="font-semibold text-slate-100">
                          {idx + 1}. {item.pergunta}
                        </div>
                        <div className="mt-1 text-xs leading-relaxed text-slate-300">
                          {item.resposta_conversao}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeStep === 'beneficios' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                      Destaque Principal
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-100">
                      {strategy.beneficio_destaque}
                    </p>
                  </div>
                  <div className="space-y-2">
                    {strategy.beneficios_tabela.map((b, i) => (
                      <div
                        key={i}
                        className="grid grid-cols-1 gap-2 rounded-xl border border-[#334155]/70 bg-slate-900/50 p-3 text-sm sm:grid-cols-2"
                      >
                        <div className="font-medium text-slate-300">
                          {b.caracteristica}
                        </div>
                        <div className="text-slate-100">{b.beneficio_real}</div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl border border-[#334155] bg-slate-900/70 p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                        3 Frases Prontas de Alto Impacto
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(
                            'ben-frases',
                            strategy.beneficios_3_frases.join('\n')
                          )
                        }
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#334155] px-2.5 py-1 text-xs text-slate-200 hover:border-sky-400"
                      >
                        {copiedId === 'ben-frases' ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-sky-400" />
                            Copiar
                          </>
                        )}
                      </button>
                    </div>
                    <ul className="space-y-1.5 text-sm text-slate-200">
                      {strategy.beneficios_3_frases.map((f, idx) => (
                        <li key={idx}>• {f}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {activeStep === 'titulos' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-100">
                      10 Títulos SEO Otimizados (máx. 60 caracteres)
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyText(
                          'all-titles',
                          strategy.titulos_seo
                            .map((t) => `${t.opcao}. ${t.titulo}`)
                            .join('\n')
                        )
                      }
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#334155] bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400"
                    >
                      {copiedId === 'all-titles' ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-sky-400" />
                          Copiar Todos
                        </>
                      )}
                    </button>
                  </div>
                  <ul className="space-y-2 text-sm">
                    {strategy.titulos_seo.map((t) => (
                      <li
                        key={t.opcao}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#334155]/70 bg-slate-900/50 px-3.5 py-2.5"
                      >
                        <span className="text-slate-100">
                          <span className="font-tabular mr-2 text-xs text-sky-400">
                            #{t.opcao}
                          </span>
                          {t.titulo}
                        </span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-tabular text-xs text-slate-400">
                            {t.titulo.length}/60
                          </span>
                          <button
                            type="button"
                            aria-label={`Copiar título ${t.opcao}`}
                            onClick={() =>
                              void handleCopyText(`t-${t.opcao}`, t.titulo)
                            }
                            className="rounded-lg border border-[#334155] p-1.5 text-slate-300 hover:border-sky-400 hover:text-sky-300"
                          >
                            {copiedId === `t-${t.opcao}` ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {strategy.top_3_titulos_explicados.length > 0 && (
                    <div className="rounded-xl border border-[#334155] bg-slate-900/70 p-4">
                      <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
                        Top 3 Títulos Explicados
                      </div>
                      <div className="space-y-2 text-xs text-slate-300">
                        {strategy.top_3_titulos_explicados.map((item, i) => (
                          <div key={i}>
                            <strong className="text-slate-100">
                              {i + 1}. {item.titulo}
                            </strong>{' '}
                            — {item.por_que_funciona}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeStep === 'descricao' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-100">
                      Descrição Completa (Gancho · Ficha Técnica Real · Quebra de Objeções · Garantia e CTA)
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyText(
                          'desc-full',
                          `${tituloEscolhido || strategy.titulos_seo?.[0]?.titulo || ''}\n\n${strategy.descricao_pronta}`
                        )
                      }
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#334155] bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400"
                    >
                      {copiedId === 'desc-full' ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-sky-400" />
                          Copiar Descrição
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="max-h-[380px] overflow-auto whitespace-pre-wrap rounded-xl border border-[#334155] bg-slate-950/75 p-4 font-sans text-sm leading-relaxed text-slate-200">
                    {strategy.descricao_pronta}
                  </pre>
                </div>
              )}

              {activeStep === 'comparativo' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    {strategy.comparativo_honesto.map((c, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 gap-2 rounded-xl border border-[#334155]/70 bg-slate-900/50 p-3 text-sm sm:grid-cols-3"
                      >
                        <div className="font-semibold text-slate-200">
                          {c.criterio}
                        </div>
                        <div className="text-emerald-300">{c.meu_produto}</div>
                        <div className="text-slate-400">{c.outras_opcoes}</div>
                      </div>
                    ))}
                  </div>
                  {strategy.comparativo_frase_fechamento && (
                    <div className="rounded-xl border border-[#334155] bg-slate-900/70 p-3 text-sm text-slate-200">
                      <strong className="text-sky-300">Fechamento:</strong>{' '}
                      {strategy.comparativo_frase_fechamento}
                    </div>
                  )}
                </div>
              )}

              {activeStep === 'teste_ab' && (
                <div className="space-y-3">
                  {strategy.plano_teste_ab.map((etapa) => (
                    <div
                      key={etapa.ordem}
                      className="rounded-xl border border-[#334155]/70 bg-slate-900/50 p-3.5 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-sky-300">
                          Etapa {etapa.ordem} · {etapa.variacao_isolada}
                        </span>
                        <span className="font-tabular text-xs text-slate-400">
                          {etapa.dias_teste} dias · Métrica: {etapa.metrica_observar}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-300">
                        {etapa.o_que_testar}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Salvar em Anuncios_Salvos com Pontuacao_SEO_Qualidade */}
            <div className="glass-card rounded-2xl p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="fab-titulo-salvar"
                    className="mb-1.5 block text-xs font-medium text-slate-400"
                  >
                    Título Escolhido para Salvar em Anuncios_Salvos (Nota{' '}
                    <span className="font-tabular text-emerald-300">
                      {qualidadeScore.total}/100
                    </span>
                    )
                  </label>
                  <select
                    id="fab-titulo-salvar"
                    value={tituloEscolhido}
                    onChange={(e) => setTituloEscolhido(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  >
                    {(strategy.titulos_seo.length > 0
                      ? strategy.titulos_seo
                      : [{ opcao: 1, titulo: produto, caracteres: produto.length }]
                    ).map((t) => (
                      <option key={t.opcao} value={t.titulo}>
                        {t.titulo} ({t.titulo.length} chars)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="shrink-0">
                  <button
                    type="button"
                    disabled={savingSheet}
                    onClick={() => void handleSaveToSheets()}
                    className="inline-flex min-h-[42px] w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                  >
                    {savingSheet ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Salvando...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        Salvar em Anuncios_Salvos
                      </>
                    )}
                  </button>
                </div>
              </div>
              {saveFeedback && (
                <div
                  className={`mt-3 rounded-xl border px-3 py-2 text-xs ${
                    saveFeedback.ok
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                  }`}
                >
                  {saveFeedback.message}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface RescueStoreOption {
  key: string;
  itemId: string;
  contaId?: string;
  sellerSku?: string;
  titulo: string;
  url: string;
  preco: number;
  visitas30d?: number;
  vendas30d?: number;
  taxaConversaoPct?: number;
}

export function AdRescueView({
  prefill,
  authToken,
  hasConnectedOAuth = false,
  connectedListings = [],
  mlRealItems = [],
}: {
  prefill?: {
    titulo: string;
    preco: number;
    vendas: number;
    motivoPrincipal: string;
    url?: string;
    itemId?: string;
  } | null;
  authToken?: string;
  hasConnectedOAuth?: boolean;
  connectedListings?: MonitoredListing[];
  mlRealItems?: MlItemRealMetrics[];
}) {
  const [selectedStoreItemId, setSelectedStoreItemId] = useState('');
  const [urlAnuncio, setUrlAnuncio] = useState(prefill?.url || '');
  const [showManual, setShowManual] = useState(
    Boolean(prefill?.titulo && !prefill?.itemId && !prefill?.url)
  );
  const [tituloAtual, setTituloAtual] = useState(prefill?.titulo || '');
  const [preco, setPreco] = useState(prefill?.preco ?? 0);
  const [fotos, setFotos] = useState(4);
  const [visitas, setVisitas] = useState(250);
  const [vendas, setVendas] = useState(prefill?.vendas ?? 0);
  const [fullAtivo, setFullAtivo] = useState(false);
  const [catalogoAtivo, setCatalogoAtivo] = useState(false);
  const [descricaoAtual, setDescricaoAtual] = useState('');

  const [loadingDetail, setLoadingDetail] = useState(false);
  const [officialDetail, setOfficialDetail] =
    useState<MlOfficialItemDetailPayload | null>(null);
  const [descriptionMode, setDescriptionMode] = useState<
    'melhorar' | 'criar_do_zero'
  >('melhorar');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [diagnosis, setDiagnosis] = useState<AdRescueDiagnosisResult | null>(
    null
  );
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectableStoreOptions = useMemo<RescueStoreOption[]>(() => {
    const out: RescueStoreOption[] = [];
    const seenIds = new Set<string>();

    for (const item of mlRealItems) {
      const idUpper = item.itemId.toUpperCase();
      if (!idUpper || seenIds.has(idUpper)) continue;
      seenIds.add(idUpper);
      out.push({
        key: idUpper,
        itemId: idUpper,
        contaId: item.contaId,
        sellerSku: item.sellerSku,
        titulo: item.titulo,
        url: item.url,
        preco: item.preco,
        visitas30d: item.janelas.d30.visitas,
        vendas30d: item.janelas.d30.unidades,
        taxaConversaoPct: item.janelas.d30.taxaConversaoPct,
      });
    }

    for (const l of connectedListings) {
      const mlb =
        extractMlbIdFromText(l.url) || extractMlbIdFromText(l.id);
      if (!mlb || seenIds.has(mlb)) continue;
      seenIds.add(mlb);
      out.push({
        key: mlb,
        itemId: mlb,
        contaId: l.contaId,
        sellerSku: l.sellerSku || l.grupoProduto,
        titulo: l.titulo || l.grupoProduto,
        url: l.url,
        preco: l.preco,
        vendas30d: l.vendas30d ?? l.vendasHoje,
      });
    }

    return out;
  }, [mlRealItems, connectedListings]);

  const runRescueAnalysis = async (override?: {
    url?: string;
    itemId?: string;
    titulo?: string;
    preco?: number;
    fotos?: number;
    visitas30d?: number;
    vendas30d?: number;
    full?: boolean;
    catalogo?: boolean;
    descricaoAtual?: string;
    suspeita?: string;
    descriptionMode?: 'melhorar' | 'criar_do_zero';
    categoryName?: string;
  }) => {
    const cleanUrl = (override?.url ?? urlAnuncio).trim();
    const cleanItemId = (override?.itemId ?? selectedStoreItemId).trim();
    const cleanTitle = (override?.titulo ?? tituloAtual).trim();
    const targetPreco = override?.preco ?? preco;
    const targetFotos = override?.fotos ?? fotos;
    const targetVisitas = override?.visitas30d ?? visitas;
    const targetVendas = override?.vendas30d ?? vendas;
    const targetFull = override?.full ?? fullAtivo;
    const targetCatalogo = override?.catalogo ?? catalogoAtivo;
    const targetDesc = (override?.descricaoAtual ?? descricaoAtual).trim();
    const targetSuspeita =
      override?.suspeita ?? prefill?.motivoPrincipal ?? '';
    const targetMode = override?.descriptionMode ?? descriptionMode;

    if (override?.descriptionMode) {
      setDescriptionMode(override.descriptionMode);
    }

    if (!cleanUrl && !cleanTitle && !cleanItemId) {
      setErrorMsg(
        'Selecione um anúncio da sua loja conectada ou cole o Link (URL .com.br) do anúncio.'
      );
      return;
    }

    if (cleanUrl && !isAllowedBrazilMarketplaceUrl(cleanUrl)) {
      setErrorMsg(
        'URL bloqueada: informe um link brasileiro válido (.com.br — mercadolivre.com.br, shopee.com.br ou magazineluiza.com.br).'
      );
      return;
    }

    setErrorMsg('');
    setLoading(true);
    setCheckedSteps({});

    try {
      const res = await safeFetchJson<{
        diagnosis?: AdRescueDiagnosisResult;
        officialDetail?: MlOfficialItemDetailPayload | null;
        error?: string;
      }>('/api/ad-rescue/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          url: cleanUrl,
          itemId: cleanItemId || undefined,
          titulo: cleanTitle,
          preco: targetPreco,
          fotos: targetFotos,
          visitas30d: targetVisitas,
          vendas30d: targetVendas,
          full: targetFull,
          catalogo: targetCatalogo,
          descricaoAtual: targetDesc,
          suspeita: targetSuspeita,
          descriptionMode: targetMode,
          categoryName:
            override?.categoryName ?? officialDetail?.categoryName ?? undefined,
          atributos: officialDetail?.fichaTecnica?.preenchidos ?? undefined,
        }),
      });

      const payload = res.data || {};
      if (!res.ok || !payload.diagnosis) {
        setDiagnosis(null);
        setErrorMsg(
          res.error ||
            payload.error ||
            'A API Gemini não conseguiu gerar o diagnóstico. Tente novamente.'
        );
        return;
      }

      const analyzed = payload.diagnosis;
      setDiagnosis(analyzed);
      if (payload.officialDetail) {
        setOfficialDetail(payload.officialDetail);
      }
      if (analyzed.listing.titulo && !cleanTitle) {
        setTituloAtual(analyzed.listing.titulo);
      }
      if (analyzed.listing.preco > 0 && targetPreco <= 0) {
        setPreco(analyzed.listing.preco);
      }
      if (analyzed.listing.fotos > 0) {
        setFotos(analyzed.listing.fotos);
      }
      setFullAtivo(Boolean(analyzed.listing.full));
      setCatalogoAtivo(Boolean(analyzed.listing.catalogo));
    } catch (err) {
      setDiagnosis(null);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Falha de conexão ao chamar a API Gemini. Tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelectConnectedItem = async (
    rawItemId: string,
    explicitUrl?: string,
    explicitSuspeita?: string
  ) => {
    const cleanId = rawItemId.trim().toUpperCase();
    setSelectedStoreItemId(cleanId);
    setErrorMsg('');

    if (!cleanId) {
      setOfficialDetail(null);
      return;
    }

    const opt = selectableStoreOptions.find((o) => o.itemId === cleanId);
    const targetUrl = resolveMlOfficialPermalink(
      explicitUrl || opt?.url,
      cleanId
    );
    setUrlAnuncio(targetUrl);
    if (opt) {
      setTituloAtual(opt.titulo);
      setPreco(opt.preco);
      if (opt.visitas30d !== undefined) setVisitas(opt.visitas30d);
      if (opt.vendas30d !== undefined) setVendas(opt.vendas30d);
    }

    if (!authToken) {
      await runRescueAnalysis({
        url: targetUrl,
        itemId: cleanId,
        titulo: opt?.titulo || tituloAtual,
        preco: opt?.preco ?? preco,
        visitas30d: opt?.visitas30d ?? visitas,
        vendas30d: opt?.vendas30d ?? vendas,
        suspeita: explicitSuspeita,
      });
      return;
    }

    setLoadingDetail(true);
    try {
      const qs = opt?.contaId ? `?contaId=${encodeURIComponent(opt.contaId)}` : '';
      const detailRes = await safeFetchJson<MlOfficialItemDetailPayload>(
        `/api/ml/anuncio-detalhe/${encodeURIComponent(cleanId)}${qs}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
        }
      );

      if (detailRes.ok && detailRes.data?.ok) {
        const d = detailRes.data;
        const autoMode: 'melhorar' | 'criar_do_zero' = d.descricaoAtual?.trim()
          ? 'melhorar'
          : 'criar_do_zero';
        setOfficialDetail(d);
        setUrlAnuncio(d.permalink || targetUrl);
        setTituloAtual(d.title);
        setPreco(d.price);
        setFotos(d.picturesCount);
        setVisitas(d.visitas.d30);
        setVendas(d.vendasReais.d30.unidades);
        setFullAtivo(d.full);
        setCatalogoAtivo(d.catalogListing);
        setDescricaoAtual(d.descricaoAtual || '');
        setDescriptionMode(autoMode);
        setLoadingDetail(false);

        await runRescueAnalysis({
          url: d.permalink || targetUrl,
          itemId: d.itemId,
          titulo: d.title,
          preco: d.price,
          fotos: d.picturesCount,
          visitas30d: d.visitas.d30,
          vendas30d: d.vendasReais.d30.unidades,
          full: d.full,
          catalogo: d.catalogListing,
          descricaoAtual: d.descricaoAtual || '',
          descriptionMode: autoMode,
          categoryName: d.categoryName,
          suspeita:
            explicitSuspeita ||
            (d.fichaTecnica.obrigatoriosFaltantes > 0
              ? `${d.fichaTecnica.obrigatoriosFaltantes} atributo(s) obrigatório(s) faltando na ficha técnica`
              : ''),
        });
        return;
      }
    } catch {
      // Continua para análise via endpoint caso detalhe falhe
    } finally {
      setLoadingDetail(false);
    }

    await runRescueAnalysis({
      url: targetUrl,
      itemId: cleanId,
      titulo: opt?.titulo || tituloAtual,
      preco: opt?.preco ?? preco,
      visitas30d: opt?.visitas30d ?? visitas,
      vendas30d: opt?.vendas30d ?? vendas,
      suspeita: explicitSuspeita,
    });
  };

  useEffect(() => {
    if (!prefill) return;
    const mlbId =
      prefill.itemId || extractMlbIdFromText(prefill.url || '') || '';
    if (mlbId && (hasConnectedOAuth || authToken)) {
      void handleSelectConnectedItem(
        mlbId,
        prefill.url,
        prefill.motivoPrincipal
      );
      return;
    }

    setSelectedStoreItemId('');
    setOfficialDetail(null);
    if (prefill.url) setUrlAnuncio(prefill.url);
    setTituloAtual(prefill.titulo);
    setPreco(prefill.preco);
    setVendas(prefill.vendas);
    setShowManual(true);
    setDiagnosis(null);
    if (authToken) {
      void runRescueAnalysis({
        url: prefill.url || '',
        titulo: prefill.titulo,
        preco: prefill.preco,
        vendas30d: prefill.vendas,
        suspeita: prefill.motivoPrincipal,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const handleAnalyzeRescue = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = urlAnuncio.trim();
    const mlbFromUrl = extractMlbIdFromText(cleanUrl);
    if (
      mlbFromUrl &&
      hasConnectedOAuth &&
      authToken &&
      (!officialDetail || officialDetail.itemId !== mlbFromUrl)
    ) {
      await handleSelectConnectedItem(mlbFromUrl, cleanUrl);
      return;
    }
    await runRescueAnalysis();
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={(e) => void handleAnalyzeRescue(e)}
        className="glass-card space-y-4 rounded-2xl p-6 lg:col-span-5"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Resgate de Anúncio Automático
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Leitura direta OAuth de preço, fotos, visitas, conversão e ficha técnica
            </p>
          </div>
          {hasConnectedOAuth ? (
            <DataOriginBadge origin="leitura_direta" detail="OAuth ML" />
          ) : (
            <span className="shrink-0 whitespace-nowrap rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-medium text-sky-300">
              .com.br · R$
            </span>
          )}
        </div>

        {(hasConnectedOAuth || selectableStoreOptions.length > 0) && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 space-y-2">
            <label
              htmlFor="resg-store-select"
              className="flex items-center gap-1.5 text-xs font-bold text-emerald-300"
            >
              <Store className="h-3.5 w-3.5" />
              Escolher Anúncio da Loja Conectada (Automático)
            </label>
            <select
              id="resg-store-select"
              value={selectedStoreItemId}
              onChange={(e) => void handleSelectConnectedItem(e.target.value)}
              data-testid="ad-rescue-store-select"
              className="min-h-[42px] w-full rounded-xl border border-emerald-500/40 bg-slate-950/90 px-3 text-xs font-medium text-slate-100 focus:border-emerald-400 focus:outline-none"
            >
              <option value="">
                {selectableStoreOptions.length > 0
                  ? `Selecione um anúncio (${selectableStoreOptions.length} disponíveis)...`
                  : 'Nenhum anúncio sincronizado ainda'}
              </option>
              {selectableStoreOptions.map((opt) => (
                <option key={opt.key} value={opt.itemId}>
                  {opt.sellerSku ? `[${opt.sellerSku}] ` : ''}
                  {opt.titulo}
                  {opt.preco > 0 ? ` — ${formatBrl(opt.preco)}` : ''}
                  {opt.visitas30d !== undefined
                    ? ` · ${opt.visitas30d} vis. / ${(opt.taxaConversaoPct ?? 0).toFixed(1)}% conv.`
                    : ''}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-emerald-200/80">
              Ao escolher um anúncio, preenchemos automaticamente preço, fotos reais, visitas, conversão e atributos faltantes sem digitação manual.
            </p>
          </div>
        )}

        {prefill?.motivoPrincipal && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <strong>Motivo detectado na auditoria:</strong>{' '}
            {prefill.motivoPrincipal}
          </div>
        )}

        <div>
          <label
            htmlFor="resg-url"
            className="mb-1.5 block text-xs font-semibold text-sky-300"
          >
            Ou cole o Link (URL) do Anúncio (.com.br)
          </label>
          <input
            id="resg-url"
            type="url"
            value={urlAnuncio}
            onChange={(e) => {
              setUrlAnuncio(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="https://produto.mercadolivre.com.br/MLB-..."
            className="min-h-[44px] w-full rounded-xl border border-sky-500/50 bg-slate-900/90 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-slate-400">
            Aceita Mercado Livre Brasil, Shopee Brasil ou Magalu Brasil.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading || loadingDetail}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading || loadingDetail ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {loadingDetail
                ? 'Lendo Dados Oficiais OAuth...'
                : 'Gerando Diagnóstico & SEO...'}
            </>
          ) : (
            <>
              <Search className="h-4 w-4" />
              Gerar Diagnóstico e Texto SEO
            </>
          )}
        </button>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="border-t border-[#334155]/70 pt-3">
          <button
            type="button"
            aria-expanded={showManual}
            onClick={() => setShowManual((prev) => !prev)}
            className="flex w-full items-center justify-between text-left text-xs font-semibold text-slate-300 hover:text-sky-300"
          >
            <span>
              {showManual
                ? 'Ocultar Campos / Ajustes Manuais'
                : 'Ajustar métricas ou descrição manualmente (opcional)'}
            </span>
            <span>{showManual ? '−' : '+'}</span>
          </button>

          {showManual && (
            <div className="mt-3 space-y-3">
              <div>
                <label
                  htmlFor="resg-titulo"
                  className="mb-1.5 block text-xs font-medium text-slate-400"
                >
                  Título Atual
                </label>
                <input
                  id="resg-titulo"
                  type="text"
                  value={tituloAtual}
                  onChange={(e) => setTituloAtual(e.target.value)}
                  placeholder="Título do anúncio"
                  className="min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="resg-preco"
                    className="mb-1 block text-xs font-medium text-slate-400"
                  >
                    Preço (R$)
                  </label>
                  <input
                    id="resg-preco"
                    type="number"
                    min="0"
                    step="0.5"
                    value={preco}
                    onChange={(e) => setPreco(Number(e.target.value))}
                    className="font-tabular min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="resg-fotos"
                    className="mb-1 block text-xs font-medium text-slate-400"
                  >
                    Nº de Fotos
                  </label>
                  <input
                    id="resg-fotos"
                    type="number"
                    min="0"
                    max="30"
                    value={fotos}
                    onChange={(e) => setFotos(Number(e.target.value))}
                    className="font-tabular min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="resg-visitas"
                    className="mb-1 block text-xs font-medium text-slate-400"
                  >
                    Visitas (30 dias)
                  </label>
                  <input
                    id="resg-visitas"
                    type="number"
                    min="0"
                    value={visitas}
                    onChange={(e) => setVisitas(Number(e.target.value))}
                    className="font-tabular min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="resg-vendas"
                    className="mb-1 block text-xs font-medium text-slate-400"
                  >
                    Vendas (30 dias)
                  </label>
                  <input
                    id="resg-vendas"
                    type="number"
                    min="0"
                    value={vendas}
                    onChange={(e) => setVendas(Number(e.target.value))}
                    className="font-tabular min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-300">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={fullAtivo}
                    onChange={(e) => setFullAtivo(e.target.checked)}
                    className="h-4 w-4 rounded border-[#334155] bg-slate-900 text-sky-500"
                  />
                  Envio Full Ativo
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={catalogoAtivo}
                    onChange={(e) => setCatalogoAtivo(e.target.checked)}
                    className="h-4 w-4 rounded border-[#334155] bg-slate-900 text-sky-500"
                  />
                  No Catálogo / Buy Box
                </label>
              </div>

              <div>
                <label
                  htmlFor="resg-desc"
                  className="mb-1 block text-xs font-medium text-slate-400"
                >
                  Descrição Atual (texto opcional)
                </label>
                <textarea
                  id="resg-desc"
                  rows={3}
                  value={descricaoAtual}
                  onChange={(e) => setDescricaoAtual(e.target.value)}
                  placeholder="Cole aqui o texto atual do anúncio..."
                  className="w-full rounded-xl border border-[#334155] bg-slate-900/80 p-3 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </form>

      <div className="space-y-6 lg:col-span-7">
        {/* Bloco de Leitura Direta Oficial OAuth (Fotos, Visitas, Conversão e Ficha Técnica Faltante) */}
        {officialDetail && (
          <section
            aria-label="Raio-X Oficial OAuth do Anúncio"
            data-testid="ad-rescue-official-detail"
            className="glass-card rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/30 via-slate-900/85 to-slate-950/90 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <DataOriginBadge origin="leitura_direta" detail="API Oficial ML" />
                  <span className="font-mono text-xs font-bold text-sky-300">
                    {officialDetail.itemId}
                  </span>
                  {officialDetail.sellerSku && (
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-200">
                      SKU: {officialDetail.sellerSku}
                    </span>
                  )}
                  <span className="rounded bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                    {officialDetail.tipoAnuncio}
                  </span>
                </div>
                <h3 className="font-display mt-1.5 text-sm font-bold text-slate-100">
                  {officialDetail.title}
                </h3>
              </div>

              <PurchaseHistorySparkline
                historicoDiario={officialDetail.vendasReais.historicoDiario}
                historicoHorario={officialDetail.vendasReais.historicoHorario}
              />
            </div>

            <div className="font-tabular grid grid-cols-2 gap-2.5 sm:grid-cols-6 text-xs">
              <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 p-2.5">
                <div className="font-sans text-[10px] text-slate-400">Preço Real</div>
                <div className="mt-0.5 font-bold text-slate-100">
                  {formatBrl(officialDetail.price)}
                </div>
              </div>
              <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 p-2.5">
                <div className="font-sans text-[10px] text-slate-400">Fotos Reais</div>
                <div className="mt-0.5 font-bold text-sky-300">
                  {officialDetail.picturesCount} un.
                </div>
              </div>
              <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 p-2.5">
                <div className="font-sans text-[10px] text-slate-400">Visitas (24h / 7d)</div>
                <div className="mt-0.5 font-bold text-sky-300">
                  {officialDetail.visitas.h24} / {officialDetail.visitas.d7}
                </div>
              </div>
              <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 p-2.5">
                <div className="font-sans text-[10px] text-slate-400">Visitas (30d)</div>
                <div className="mt-0.5 font-bold text-sky-300">
                  {officialDetail.visitas.d30.toLocaleString('pt-BR')}
                </div>
              </div>
              <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 p-2.5">
                <div className="font-sans text-[10px] text-slate-400">Vendas Reais (30d)</div>
                <div className="mt-0.5 font-bold text-emerald-400">
                  {officialDetail.vendasReais.d30.unidades} un.
                </div>
              </div>
              <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 p-2.5">
                <div className="font-sans text-[10px] text-slate-400">Conversão Real</div>
                <div className="mt-0.5 font-bold text-amber-300">
                  {officialDetail.vendasReais.d30.taxaConversaoPct.toFixed(2)}%
                </div>
              </div>
            </div>

            {/* Ficha Técnica Completa + Pesos e Atributos Reais da API */}
            <div className="rounded-xl border border-[#334155]/80 bg-slate-900/70 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-slate-100">
                    Ficha Técnica {officialDetail.categoryName ? `(${officialDetail.categoryName})` : 'da Categoria'} ({officialDetail.fichaTecnica.totalPreenchidos}/{officialDetail.fichaTecnica.totalCategoria} preenchidos)
                  </span>
                  {officialDetail.categoryPath && (
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {officialDetail.categoryPath}
                    </div>
                  )}
                </div>
                <span
                  className={`font-tabular rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    officialDetail.fichaTecnica.obrigatoriosFaltantes > 0
                      ? 'bg-rose-500/15 text-rose-300'
                      : 'bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {officialDetail.fichaTecnica.taxaPreenchimentoPct.toFixed(1)}% completa
                  {officialDetail.fichaTecnica.obrigatoriosFaltantes > 0
                    ? ` · ${officialDetail.fichaTecnica.obrigatoriosFaltantes} obrig. faltantes`
                    : ''}
                </span>
              </div>

              {officialDetail.atributosChave &&
                Object.values(officialDetail.atributosChave).some(Boolean) && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 text-[11px]">
                    {[
                      { label: 'Marca', val: officialDetail.atributosChave.marca },
                      { label: 'Linha', val: officialDetail.atributosChave.linha },
                      { label: 'Sabor', val: officialDetail.atributosChave.sabor },
                      {
                        label: 'Espécie Animal',
                        val: officialDetail.atributosChave.especieAnimal,
                      },
                      {
                        label: 'Fase de Vida',
                        val: officialDetail.atributosChave.faseVida,
                      },
                      {
                        label: 'Peso Unitário',
                        val: officialDetail.atributosChave.pesoUnitario,
                      },
                      {
                        label: 'Peso Líquido',
                        val: officialDetail.atributosChave.pesoLiquido,
                      },
                      {
                        label: 'Unid. / Embalagem',
                        val: officialDetail.atributosChave.unidadesPorEmbalagem,
                      },
                      {
                        label: 'Peso Embalagem',
                        val: officialDetail.atributosChave.pesoEmbalagem,
                      },
                      { label: 'Altura', val: officialDetail.atributosChave.altura },
                      { label: 'Largura', val: officialDetail.atributosChave.largura },
                      {
                        label: 'Comprimento',
                        val: officialDetail.atributosChave.comprimento,
                      },
                    ]
                      .filter((entry) => Boolean(entry.val))
                      .map((entry) => (
                        <div
                          key={entry.label}
                          className="rounded-lg border border-sky-500/25 bg-slate-950/65 px-2.5 py-1.5"
                        >
                          <div className="text-[10px] text-slate-400">
                            {entry.label}
                          </div>
                          <div className="font-semibold text-slate-100">
                            {entry.val}
                          </div>
                        </div>
                      ))}
                  </div>
                )}

              {officialDetail.fichaTecnica.preenchidos.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-emerald-300">
                    Todos os Atributos Preenchidos na API ({officialDetail.fichaTecnica.preenchidos.length}):
                  </div>
                  <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pr-1">
                    {officialDetail.fichaTecnica.preenchidos.map((attr) => (
                      <span
                        key={attr.id}
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-100"
                      >
                        <span className="text-emerald-300/90">{attr.name}:</span>
                        <strong className="font-semibold">{attr.valueName}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {officialDetail.fichaTecnica.faltantes.length > 0 ? (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-amber-300">
                    Atributos Faltantes ({officialDetail.fichaTecnica.totalFaltantes}):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {officialDetail.fichaTecnica.faltantes.slice(0, 14).map((attr) => (
                      <span
                        key={attr.id}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] ${
                          attr.required || attr.catalogRequired
                            ? 'border-rose-500/45 bg-rose-500/10 font-semibold text-rose-200'
                            : 'border-[#334155] bg-slate-950/70 text-slate-300'
                        }`}
                      >
                        <span>{attr.name}</span>
                        {attr.required && (
                          <span className="text-[9px] uppercase text-rose-400">
                            Obrig.
                          </span>
                        )}
                        {!attr.required && attr.catalogRequired && (
                          <span className="text-[9px] uppercase text-amber-300">
                            Catálogo
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-xs font-medium text-emerald-300">
                  ✅ Todos os atributos recomendados da ficha técnica estão preenchidos.
                </div>
              )}
            </div>

            {/* Caixa de Leitura Direta da Descrição Atual + Botões de Geração Gemini */}
            <div className="rounded-xl border border-sky-500/35 bg-slate-950/80 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-sky-300">
                  📄 Descrição Atual no Mercado Livre (Leitura Direta)
                </span>
                <span className="text-[11px] text-slate-400">
                  {(officialDetail.descricaoAtual || descricaoAtual).trim()
                    ? `${(officialDetail.descricaoAtual || descricaoAtual).trim().length} caracteres`
                    : 'Vazia na API'}
                </span>
              </div>
              <pre
                data-testid="ad-rescue-current-description"
                className="max-h-44 overflow-auto whitespace-pre-wrap rounded-lg border border-[#334155] bg-slate-900/75 p-3 font-sans text-xs leading-relaxed text-slate-200"
              >
                {(officialDetail.descricaoAtual || descricaoAtual).trim() ||
                  'Anúncio sem descrição cadastrada'}
              </pre>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={loading || loadingDetail}
                  onClick={() =>
                    void runRescueAnalysis({ descriptionMode: 'melhorar' })
                  }
                  data-testid="ad-rescue-btn-melhorar"
                  className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    descriptionMode === 'melhorar'
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-[#334155] bg-slate-900/80 text-slate-200 hover:border-emerald-400/70'
                  }`}
                >
                  {loading && descriptionMode === 'melhorar' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  ✨ Melhorar Descrição Atual
                </button>
                <button
                  type="button"
                  disabled={loading || loadingDetail}
                  onClick={() =>
                    void runRescueAnalysis({ descriptionMode: 'criar_do_zero' })
                  }
                  data-testid="ad-rescue-btn-criar-zero"
                  className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                    descriptionMode === 'criar_do_zero'
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-[#334155] bg-slate-900/80 text-slate-200 hover:border-sky-400/70'
                  }`}
                >
                  {loading && descriptionMode === 'criar_do_zero' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  🆕 Criar Descrição do Zero
                </button>
              </div>
            </div>
          </section>
        )}

        {!officialDetail && (descricaoAtual || tituloAtual || urlAnuncio) && (
          <section className="glass-card rounded-2xl border border-sky-500/35 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-sky-300">
                📄 Descrição Atual no Mercado Livre (Leitura Direta)
              </span>
              <span className="text-[11px] text-slate-400">
                Modo Gemini 3.5 Flash Lite
              </span>
            </div>
            <pre className="max-h-36 overflow-auto whitespace-pre-wrap rounded-lg border border-[#334155] bg-slate-950/75 p-3 font-sans text-xs leading-relaxed text-slate-200">
              {descricaoAtual.trim() || 'Anúncio sem descrição cadastrada'}
            </pre>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={loading || loadingDetail}
                onClick={() =>
                  void runRescueAnalysis({ descriptionMode: 'melhorar' })
                }
                className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  descriptionMode === 'melhorar'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-[#334155] bg-slate-900/80 text-slate-200 hover:border-emerald-400/70'
                }`}
              >
                ✨ Melhorar Descrição Atual
              </button>
              <button
                type="button"
                disabled={loading || loadingDetail}
                onClick={() =>
                  void runRescueAnalysis({ descriptionMode: 'criar_do_zero' })
                }
                className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  descriptionMode === 'criar_do_zero'
                    ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                    : 'border-[#334155] bg-slate-900/80 text-slate-200 hover:border-sky-400/70'
                }`}
              >
                🆕 Criar Descrição do Zero
              </button>
            </div>
          </section>
        )}

        {!diagnosis && !loading && !loadingDetail ? (
          <div className="glass-card flex min-h-[380px] flex-col items-center justify-center rounded-2xl p-8 text-center">
            <AlertTriangle className="mb-3 h-8 w-8 text-amber-400" />
            <h3 className="font-display text-lg font-semibold text-slate-100">
              {hasConnectedOAuth
                ? 'Selecione um Anúncio da Loja ou Cole um Link (.com.br)'
                : 'Cole o Link do Anúncio para Diagnosticar Por Que Não Vende'}
            </h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
              {hasConnectedOAuth
                ? 'Ao selecionar qualquer anúncio no menu ao lado, preenchemos preço real, fotos, visitas exatas, conversão e atributos faltantes da ficha técnica, gerando títulos e descrição SEO automaticamente.'
                : 'Ao colar o link de um anúncio real do Brasil e clicar em Gerar Diagnóstico e Texto SEO, capturamos preço, fotos, posição e palavras-chave reais de busca para entregar títulos técnicos, descrição estratégica completa, preço ideal e checklist.'}
            </p>
          </div>
        ) : loading && !diagnosis ? (
          <div className="glass-card flex min-h-[380px] flex-col items-center justify-center gap-3 rounded-2xl p-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-sky-400" />
            <div className="text-sm font-semibold text-slate-200">
              Analisando anúncio e gerando títulos + descrição SEO...
            </div>
          </div>
        ) : diagnosis ? (
          <>
            {/* Dados Reais Capturados + Diagnóstico de Gargalos */}
            <section
              data-testid="ad-rescue-diagnosis-card"
              className="glass-card rounded-2xl p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <DataOriginBadge
                      origin={
                        officialDetail
                          ? 'leitura_direta'
                          : diagnosis.listing.origemDados ??
                            inferListingDataOrigin(diagnosis.listing.fonteDados)
                      }
                    />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                      {diagnosis.listing.marketplace} · {diagnosis.listing.fonteDados}
                    </span>
                  </div>
                  <h3 className="font-display mt-1.5 text-base font-bold text-slate-100">
                    {diagnosis.listing.titulo}
                  </h3>
                </div>
                <span className="shrink-0 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
                  Gargalo Principal: {diagnosis.gargaloPrincipal}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
                <div className="min-w-0 rounded-xl border border-[#334155] bg-slate-900/60 p-3">
                  <div className="truncate text-[11px] text-slate-400">
                    Preço Real
                  </div>
                  <div className="font-tabular mt-1 text-sm font-bold text-slate-100">
                    {formatBrl(
                      officialDetail
                        ? officialDetail.price
                        : diagnosis.listing.preco > 0
                          ? diagnosis.listing.preco
                          : diagnosis.alteracoesProntas.precoSugerido || 0
                    )}
                  </div>
                </div>
                <div className="min-w-0 rounded-xl border border-[#334155] bg-slate-900/60 p-3">
                  <div className="truncate text-[11px] text-slate-400">
                    Média Categoria
                  </div>
                  <div className="font-tabular mt-1 text-sm font-bold text-emerald-300">
                    {diagnosis.listing.precoMedioConcorrencia > 0
                      ? formatBrl(diagnosis.listing.precoMedioConcorrencia)
                      : diagnosis.listing.preco > 0
                        ? formatBrl(diagnosis.listing.preco)
                        : '—'}
                  </div>
                </div>
                <div className="min-w-0 rounded-xl border border-[#334155] bg-slate-900/60 p-3">
                  <div className="truncate text-[11px] text-slate-400">
                    Fotos Reais
                  </div>
                  <div className="font-tabular mt-1 text-sm font-bold text-slate-100">
                    {officialDetail
                      ? officialDetail.picturesCount
                      : Math.max(1, diagnosis.listing.fotos)}{' '}
                    un.
                  </div>
                </div>
                <div className="min-w-0 rounded-xl border border-[#334155] bg-slate-900/60 p-3">
                  <div className="truncate text-[11px] text-slate-400">
                    {officialDetail ? 'Visitas / Conv. (30d)' : 'Posição Est.'}
                  </div>
                  <div className="font-tabular mt-1 text-sm font-bold text-sky-300">
                    {officialDetail
                      ? `${officialDetail.visitas.d30} · ${officialDetail.vendasReais.d30.taxaConversaoPct.toFixed(1)}%`
                      : diagnosis.listing.posicaoEstimada
                        ? `#${diagnosis.listing.posicaoEstimada}`
                        : 'Fora Top 20'}
                  </div>
                </div>
                <div className="min-w-0 rounded-xl border border-[#334155] bg-slate-900/60 p-3">
                  <div className="truncate text-[11px] text-slate-400">
                    Full / Catálogo
                  </div>
                  <div className="mt-1 text-xs font-semibold text-slate-200">
                    {diagnosis.listing.full ? 'Full Sim' : 'Sem Full'} ·{' '}
                    {diagnosis.listing.catalogo ? 'Catálogo' : 'Individual'}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {diagnosis.gargalosDetectados.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {diagnosis.diagnosticoResumo && (
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {diagnosis.diagnosticoResumo}
                </p>
              )}

              {diagnosis.palavrasChaveReais &&
                diagnosis.palavrasChaveReais.length > 0 && (
                  <div className="mt-4 border-t border-[#334155]/70 pt-3">
                    <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                      Palavras-Chave Reais Pesquisadas no Brasil (.com.br)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {diagnosis.palavrasChaveReais.map((kw) => (
                        <span
                          key={kw}
                          className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-xs text-sky-200"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
            </section>

            {/* Plano de Possíveis Alterações Prontas (Copiar e Colar) */}
            <section className="glass-card space-y-5 rounded-2xl border border-emerald-500/30 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold text-slate-100">
                    Plano de Possíveis Alterações Prontas (Copiar e Colar)
                  </h3>
                  <span className="rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                    {diagnosis.descriptionMode === 'criar_do_zero'
                      ? '🆕 Criada do Zero · Gemini 3.5 Flash Lite'
                      : '✨ Melhorada da Original · Gemini 3.5 Flash Lite'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(
                      'resgate-tudo',
                      [
                        'NOVOS TÍTULOS SEO:',
                        ...diagnosis.alteracoesProntas.novosTitulosSeo.map(
                          (t, i) => `${i + 1}. ${t}`
                        ),
                        '',
                        'QUEBRA DE OBJEÇÃO:',
                        cleanAdRescueCopyText(diagnosis.alteracoesProntas.novaAbertura),
                        '',
                        'NOVA DESCRIÇÃO ESTRATÉGICA:',
                        cleanAdRescueCopyText(
                          diagnosis.alteracoesProntas.novaDescricaoCompleta ||
                            diagnosis.alteracoesProntas.novaAbertura
                        ),
                        '',
                        `PREÇO SUGERIDO: ${formatBrl(
                          diagnosis.alteracoesProntas.precoSugerido
                        )}`,
                        '',
                        'CHECKLIST:',
                        ...diagnosis.alteracoesProntas.checklistMelhoria.map(
                          (c) => `• ${c}`
                        ),
                      ].join('\n')
                    )
                  }
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#334155] bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400"
                >
                  {copiedId === 'resgate-tudo' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Plano Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-sky-400" />
                      Copiar Plano Completo
                    </>
                  )}
                </button>
              </div>

              {/* Novos Títulos SEO */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                    4 Opções de Títulos SEO (≤ 60 caracteres · Sem repetição)
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Termos reais pesquisados sem palavras proibidas
                  </span>
                </div>
                <ul className="space-y-2 text-sm">
                  {diagnosis.alteracoesProntas.novosTitulosSeo.map((t, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#334155]/70 bg-slate-900/60 px-3.5 py-2.5"
                    >
                      <span className="text-slate-100">
                        {idx + 1}. {t}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-tabular text-xs text-slate-400">
                          {t.length}/60
                        </span>
                        <button
                          type="button"
                          aria-label={`Copiar novo título ${idx + 1}`}
                          onClick={() => void handleCopy(`rt-${idx}`, t)}
                          className="rounded-lg border border-[#334155] p-1.5 text-slate-300 hover:border-sky-400"
                        >
                          {copiedId === `rt-${idx}` ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Nova Abertura */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    Quebra de Objeção (Texto Limpo para Copiar)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy(
                        'nova-abertura',
                        cleanAdRescueCopyText(diagnosis.alteracoesProntas.novaAbertura)
                      )
                    }
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#334155] px-2.5 py-1 text-xs text-slate-200 hover:border-sky-400"
                  >
                    {copiedId === 'nova-abertura' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-sky-400" />
                        Copiar Abertura
                      </>
                    )}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap rounded-xl border border-[#334155] bg-slate-950/75 p-4 font-sans text-sm leading-relaxed text-slate-200">
                  {cleanAdRescueCopyText(diagnosis.alteracoesProntas.novaAbertura)}
                </pre>
              </div>

              {/* Nova Descrição SEO Completa */}
              {diagnosis.alteracoesProntas.novaDescricaoCompleta && (
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                        Descrição SEO Completa (Pronta para Copiar e Colar no ML)
                      </span>
                      <div className="text-[11px] text-slate-400">
                        Gancho de Compra · Benefícios · Especificações Técnicas Reais · Embalagem · Garantia/Envio
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(
                          'nova-desc-completa',
                          cleanAdRescueCopyText(
                            diagnosis.alteracoesProntas.novaDescricaoCompleta || ''
                          )
                        )
                      }
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#334155] px-2.5 py-1 text-xs text-slate-200 hover:border-sky-400"
                    >
                      {copiedId === 'nova-desc-completa' ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-sky-400" />
                          Copiar Descrição Completa
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="max-h-[380px] overflow-auto whitespace-pre-wrap rounded-xl border border-[#334155] bg-slate-950/75 p-4 font-sans text-sm leading-relaxed text-slate-200">
                    {cleanAdRescueCopyText(
                      diagnosis.alteracoesProntas.novaDescricaoCompleta || ''
                    )}
                  </pre>
                </div>
              )}

              {/* Ajuste de Preço Sugerido */}
              <div className="rounded-xl border border-[#334155] bg-slate-900/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                    Ajuste de Preço Sugerido
                  </span>
                  <span className="font-tabular text-lg font-extrabold text-emerald-400">
                    {diagnosis.alteracoesProntas.precoSugerido > 0
                      ? formatBrl(diagnosis.alteracoesProntas.precoSugerido)
                      : 'Manter / Revisar margem'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {diagnosis.alteracoesProntas.justificativaPreco}
                </p>
              </div>

              {/* Checklist de Melhoria */}
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Checklist de Melhoria Acionável
                </div>
                <ul className="space-y-2 text-sm text-slate-200">
                  {diagnosis.alteracoesProntas.checklistMelhoria.map(
                    (item, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 rounded-xl border border-[#334155]/60 bg-slate-900/40 p-2.5"
                      >
                        <input
                          id={`chk-resg-${idx}`}
                          type="checkbox"
                          checked={Boolean(checkedSteps[idx])}
                          onChange={(e) =>
                            setCheckedSteps((prev) => ({
                              ...prev,
                              [idx]: e.target.checked,
                            }))
                          }
                          className="mt-0.5 h-4 w-4 rounded border-[#334155] bg-slate-900 text-emerald-500"
                        />
                        <label
                          htmlFor={`chk-resg-${idx}`}
                          className={`cursor-pointer text-xs leading-relaxed ${
                            checkedSteps[idx]
                              ? 'text-slate-500 line-through'
                              : 'text-slate-200'
                          }`}
                        >
                          {item}
                        </label>
                      </li>
                    )
                  )}
                </ul>
              </div>
            </section>

            {/* Concorrentes Diretos Reais na Plataforma */}
            <section className="glass-card rounded-2xl p-5">
              <h4 className="font-display mb-3 text-sm font-semibold text-slate-100">
                Concorrência Direta Detectada no Brasil
              </h4>
              {diagnosis.listing.concorrentesDiretos.length > 0 ? (
                <div className="space-y-2 text-xs">
                  {diagnosis.listing.concorrentesDiretos.map((c, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#334155]/70 bg-slate-900/50 p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-slate-100">
                          {c.titulo}
                        </div>
                        <div className="mt-0.5 text-slate-400">
                          {c.vendedor} · {c.full ? 'Full' : 'Envio Normal'} ·{' '}
                          {c.catalogo ? 'Catálogo' : 'Individual'}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="font-tabular font-bold text-emerald-300">
                          {formatBrl(c.preco)}
                        </span>
                        <a
                          href={c.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Abrir concorrente ${c.titulo}`}
                          className="text-sky-400 hover:text-sky-300"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Nenhum concorrente encontrado na busca.
                </p>
              )}
            </section>
          </>
        ) : null}
      </div>
    </div>
  );
}

