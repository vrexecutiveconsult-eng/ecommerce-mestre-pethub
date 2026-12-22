import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  BadgeDollarSign,
  Boxes,
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  Download,
  ExternalLink,
  Flame,
  Lightbulb,
  Link2,
  Loader2,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Square,
  Target,
  Thermometer,
  Trash2,
  TrendingUp,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  applyConfirmedInventoryMapping,
  buildInventoryCsvExport,
  buildInventoryProfitInsights,
  buildOfficialBrazilSearchUrl,
  calculateStockCoverageStats,
  formatBrl,
  isAllowedBrazilMarketplaceUrl,
  matchesMultiWordNormalizedSearch,
  normalizeSkuKey,
  parseNumeroBR,
  prepareInventoryImportTable,
  safeFetchJson,
  splitDelimitedTextToMatrix,
  type AdFactoryStrategyOutput,
  type AdsBoostChannel,
  type CatalogAuditBreakdown,
  type HelpMePriceAdviceResult,
  type InventoryColumnMapping,
  type InventoryCostItem,
  type InventoryImportDraft,
  type InventoryProfitInsight,
  type InventoryThermometerOverride,
  type InventoryWeightUnitMode,
  type MarketplaceName,
  type MonitoredListing,
  type PreparedInventoryImportTable,
  type StockCoverageStats,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import { CompositeKitBuilderModal } from './CompositeKitBuilderModal';
import type { MissingCostSoldItem } from './MyStoreStatsBar';
import type { FactoryPrefillPayload } from './ExecutiveSummaryView';
import {
  extractMlbIdFromText,
  type MlItemRealMetrics,
  type MlRealMetricsResponse,
  type MlStockSyncItem,
  type MlStockSyncResponse,
  type OperationalExpenseRecord,
  type OperationalExpensesResponse,
} from '../types/mlMetrics';

export interface InventoryToPricePrefill {
  itemId: string;
  sku: string;
  produto: string;
  custoCompra: number;
  pesoKg: number;
  impostoPct: number;
}

interface InventoryProfitViewProps {
  authToken: string;
  usuario: string;
  inventoryItems: InventoryCostItem[];
  listings: MonitoredListing[];
  catalogAudits: CatalogAuditBreakdown[];
  onInventoryUpdated: (items: InventoryCostItem[]) => void;
  onProfitTargetUpdated?: (
    meta: { tipo: 'pct' | 'brl'; valor: number; atualizadoEm?: string } | null
  ) => void;
  onSendToPricing: (prefill: InventoryToPricePrefill) => void;
  onSendToFactory?: (prefill: FactoryPrefillPayload) => void;
  selectedAccountId?: string;
  hasConnectedOAuth?: boolean;
  mlRealMetrics?: MlRealMetricsResponse | null;
  onRefreshMlMetrics?: () => void;
  mappingCounts?: { mapped: number; pending: number } | null;
  onOpenStockMapping?: (notice?: string) => void;
  missingSoldCostItems?: MissingCostSoldItem[] | null;
  onClearMissingSoldCostFilter?: () => void;
}

function getChannelBadgeClasses(canal: AdsBoostChannel): string {
  if (canal === 'Mercado Livre Ads') {
    return 'border-amber-400/40 bg-amber-400/15 text-amber-300';
  }
  if (canal === 'Shopee Ads') {
    return 'border-orange-500/40 bg-orange-500/15 text-orange-300';
  }
  if (canal === 'Magalu Ads') {
    return 'border-sky-400/40 bg-sky-400/15 text-sky-300';
  }
  return 'border-rose-500/40 bg-rose-500/15 text-rose-300';
}

function getThermometerStyle(nivel: InventoryProfitInsight['termometroNivel']): {
  barClass: string;
  textClass: string;
  badgeClass: string;
} {
  if (nivel === 'Explosivo') {
    return {
      barClass: 'from-amber-400 via-orange-500 to-rose-500',
      textClass: 'text-rose-300',
      badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
    };
  }
  if (nivel === 'Forte') {
    return {
      barClass: 'from-emerald-400 to-amber-400',
      textClass: 'text-emerald-300',
      badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    };
  }
  if (nivel === 'Moderado') {
    return {
      barClass: 'from-sky-400 to-cyan-300',
      textClass: 'text-sky-300',
      badgeClass: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
    };
  }
  return {
    barClass: 'from-slate-500 to-slate-400',
    textClass: 'text-slate-400',
    badgeClass: 'border-slate-600/60 bg-slate-800/70 text-slate-300',
  };
}

function decodeCsvArrayBuffer(buffer: ArrayBuffer): string {
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
  if (!utf8.includes('\uFFFD')) return utf8;
  try {
    return new TextDecoder('windows-1252').decode(buffer);
  } catch {
    return utf8;
  }
}

export function InventoryProfitView({
  authToken,
  usuario,
  inventoryItems,
  listings,
  catalogAudits,
  onInventoryUpdated,
  onProfitTargetUpdated,
  onSendToPricing,
  onSendToFactory,
  selectedAccountId,
  hasConnectedOAuth,
  mlRealMetrics,
  onRefreshMlMetrics,
  mappingCounts = null,
  onOpenStockMapping,
  missingSoldCostItems = null,
  onClearMissingSoldCostFilter,
}: InventoryProfitViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<
    'todos' | 'vinculados' | 'sem_vinculo'
  >('todos');
  const [adsFilter, setAdsFilter] = useState<'todos' | AdsBoostChannel>('todos');
  const [coverageFilter, setCoverageFilter] = useState<
    'todos' | 'urgente' | 'atencao' | 'parado'
  >('todos');
  const [onlyWithoutCost, setOnlyWithoutCost] = useState(false);
  const [kitBuilderOpen, setKitBuilderOpen] = useState(false);
  const [quickCostDrafts, setQuickCostDrafts] = useState<Record<string, string>>({});
  const [quickCostSavingId, setQuickCostSavingId] = useState<string | null>(null);
  const [resolvedMissingIds, setResolvedMissingIds] = useState<Set<string>>(new Set());

  // Ativa automaticamente o filtro "Sem Custo" quando o usuário clica no alerta ⚠️ ! da barra superior
  useEffect(() => {
    if (missingSoldCostItems && missingSoldCostItems.length > 0) {
      setOnlyWithoutCost(true);
      setResolvedMissingIds(new Set());
    }
  }, [missingSoldCostItems]);

  // Sincronização Direta de Estoque ML
  const [syncingMlStock, setSyncingMlStock] = useState(false);
  const [lastStockSyncTime, setLastStockSyncTime] = useState<string | null>(null);
  const [mlStockItems, setMlStockItems] = useState<MlStockSyncItem[]>([]);

  const mlStockLookup = useMemo(() => {
    const map = new Map<string, MlStockSyncItem>();
    for (const it of mlStockItems) {
      if (it.id) map.set(it.id.toUpperCase(), it);
      if (it.sellerSku) map.set(it.sellerSku.trim().toLowerCase(), it);
    }
    return map;
  }, [mlStockItems]);

  const realItemLookup = useMemo(() => {
    const byId = new Map<string, MlItemRealMetrics>();
    const bySku = new Map<string, MlItemRealMetrics>();
    for (const it of mlRealMetrics?.items || []) {
      if (it.itemId) byId.set(it.itemId.toUpperCase(), it);
      if (it.sellerSku) bySku.set(it.sellerSku.trim().toLowerCase(), it);
    }
    return { byId, bySku };
  }, [mlRealMetrics]);

  const handleSyncMlStock = useCallback(async () => {
    setSyncingMlStock(true);
    setFeedback(null);
    try {
      const res = await safeFetchJson<MlStockSyncResponse>(
        '/api/ml/sincronizar-estoque',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            contaId:
              selectedAccountId && selectedAccountId !== 'all'
                ? selectedAccountId
                : undefined,
          }),
        }
      );

      if (!res.ok || !res.data?.ok) {
        setFeedback({
          type: 'error',
          text: res.data?.error || res.error || 'Falha ao sincronizar estoque do Mercado Livre.',
        });
        return;
      }

      const payload = res.data;
      setLastStockSyncTime(
        payload.atualizadoEmBr || new Date().toLocaleTimeString('pt-BR')
      );
      if (Array.isArray(payload.itens)) {
        setMlStockItems(payload.itens);
      }
      if (Array.isArray(payload.items)) {
        onInventoryUpdated(payload.items as InventoryCostItem[]);
      }
      if (onRefreshMlMetrics) {
        onRefreshMlMetrics();
      }

      setFeedback({
        type: 'ok',
        text:
          payload.message ||
          `Estoque sincronizado diretamente do Mercado Livre: ${payload.totalSincronizados} anúncios atualizados (${payload.totalEstoqueML} un. totais: ${payload.totalEstoqueFull} Full / ${payload.totalEstoqueProprio} Próprio).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Erro ao conectar com a API de sincronização de estoque.',
      });
    } finally {
      setSyncingMlStock(false);
    }
  }, [authToken, selectedAccountId, onInventoryUpdated, onRefreshMlMetrics]);

  // Edição inline de custo com lápis (✏️)
  const [editingInlineItemId, setEditingInlineItemId] = useState<string | null>(null);
  const [inlineCostInput, setInlineCostInput] = useState<string>('');
  const [inlineSavingItemId, setInlineSavingItemId] = useState<string | null>(null);

  const [thermometerOverrides, setThermometerOverrides] = useState<
    InventoryThermometerOverride[]
  >([]);
  const [thermometerUpdatedBr, setThermometerUpdatedBr] = useState('');
  const [calibrating, setCalibrating] = useState(false);

  const [importingCsv, setImportingCsv] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [csvPasteText, setCsvPasteText] = useState('');
  const [pendingImport, setPendingImport] = useState<{
    sourceLabel: string;
    table: PreparedInventoryImportTable;
    mapping: InventoryColumnMapping;
  } | null>(null);

  // Seleção em massa e exclusão
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  // Modal adicionar / editar item manual
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingSheetRow, setEditingSheetRow] = useState<number | null>(null);
  const [formSku, setFormSku] = useState('');
  const [formTitulo, setFormTitulo] = useState('');
  const [formCategoria, setFormCategoria] = useState('Outros');
  const [formMarketplace, setFormMarketplace] =
    useState<MarketplaceName>('Mercado Livre');
  const [formEstoque, setFormEstoque] = useState('20');
  const [formCusto, setFormCusto] = useState('45');
  const [formPeso, setFormPeso] = useState('1.5');
  const [formImposto, setFormImposto] = useState('6');
  const [formPrecoAtual, setFormPrecoAtual] = useState('119.9');
  const [formUrl, setFormUrl] = useState('');
  const [savingItem, setSavingItem] = useState(false);
  const [deletingRow, setDeletingRow] = useState<number | null>(null);

  // Gaveta / Modal Rápido Otimizar Oferta
  const [optimizeInsight, setOptimizeInsight] =
    useState<InventoryProfitInsight | null>(null);
  const [optTituloBase, setOptTituloBase] = useState('');
  const [optCusto, setOptCusto] = useState('');
  const [optPeso, setOptPeso] = useState('');
  const [optImposto, setOptImposto] = useState('');
  const [optPrecoAtual, setOptPrecoAtual] = useState('');
  const [optLoading, setOptLoading] = useState(false);
  const [optError, setOptError] = useState('');
  const [optStrategy, setOptStrategy] =
    useState<AdFactoryStrategyOutput | null>(null);
  const [optPricing, setOptPricing] =
    useState<HelpMePriceAdviceResult | null>(null);
  const [optCopiedKey, setOptCopiedKey] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  // Estado da Meta de Lucro (% ou R$)
  const [profitTarget, setProfitTarget] = useState<{
    tipo: 'pct' | 'brl';
    valor: number;
    atualizadoEm?: string;
  } | null>(null);
  const [profitTargetLoading, setProfitTargetLoading] = useState(false);
  const [profitTargetModalOpen, setProfitTargetModalOpen] = useState(false);
  const [targetFormType, setTargetFormType] = useState<'pct' | 'brl'>('pct');
  const [targetFormValue, setTargetFormValue] = useState<string>('20');
  const [targetSaving, setTargetSaving] = useState(false);
  const [targetError, setTargetError] = useState('');

  // Gastos Operacionais Mensais (Rateio no Lucro Líquido e Preço Ideal)
  const [operationalExpenses, setOperationalExpenses] = useState<
    OperationalExpenseRecord[]
  >([]);
  const [expensesTotalMonthly, setExpensesTotalMonthly] = useState(0);
  const [expensesLoading, setExpensesLoading] = useState(false);
  const [expensePanelOpen, setExpensePanelOpen] = useState(false);
  const [expenseFormTipo, setExpenseFormTipo] = useState('');
  const [expenseFormValor, setExpenseFormValor] = useState('');
  const [expenseSaving, setExpenseSaving] = useState(false);
  const [expenseDeletingId, setExpenseDeletingId] = useState<string | null>(null);
  const [expenseError, setExpenseError] = useState('');

  const insights = useMemo(
    () =>
      buildInventoryProfitInsights({
        inventoryItems,
        listings,
        catalogAudits,
        thermometerOverrides,
      }),
    [inventoryItems, listings, catalogAudits, thermometerOverrides]
  );

  const coverageByItemId = useMemo(() => {
    const map = new Map<
      string,
      {
        coverage: StockCoverageStats;
        saldoML: number | null;
        mlStockItem?: MlStockSyncItem;
        matchingListing?: MonitoredListing;
        realItem?: MlItemRealMetrics;
      }
    >();

    const listingById = new Map<string, MonitoredListing>();
    const listingBySku = new Map<string, MonitoredListing>();
    for (const l of listings) {
      if (l.id) listingById.set(l.id.toUpperCase(), l);
      const lSku = l.sellerSku?.trim().toLowerCase();
      if (lSku && !listingBySku.has(lSku)) listingBySku.set(lSku, l);
    }

    for (const row of insights) {
      const { item } = row;
      const mlbIdFromUrl = extractMlbIdFromText(row.matchedListingUrl || '');
      const mlbUpper = mlbIdFromUrl ? mlbIdFromUrl.toUpperCase() : '';
      const skuKey = item.sku.trim().toLowerCase();

      const mlStockItem =
        (mlbUpper ? mlStockLookup.get(mlbUpper) : undefined) ||
        (skuKey ? mlStockLookup.get(skuKey) : undefined);

      const matchingListing =
        (mlbUpper ? listingById.get(mlbUpper) : undefined) ||
        (skuKey ? listingBySku.get(skuKey) : undefined);

      const realItem =
        (mlbUpper ? realItemLookup.byId.get(mlbUpper) : undefined) ||
        (matchingListing?.id
          ? realItemLookup.byId.get(matchingListing.id.toUpperCase())
          : undefined) ||
        (skuKey ? realItemLookup.bySku.get(skuKey) : undefined);

      const saldoML = mlStockItem
        ? mlStockItem.estoqueTotal
        : realItem
          ? realItem.estoqueAtual
          : matchingListing
            ? matchingListing.estoqueAtual
            : null;

      const hasSalesData = Boolean(
        mlStockItem?.vendas30d != null ||
          realItem != null ||
          matchingListing?.vendas30d != null
      );

      const vendas30d =
        mlStockItem?.vendas30d ??
        realItem?.janelas?.d30?.unidades ??
        realItem?.vendas30d ??
        matchingListing?.vendas30d ??
        0;

      const coverage = calculateStockCoverageStats({
        estoqueDisponivel: saldoML != null ? saldoML : item.estoqueAtual,
        vendas30d,
        hasSalesData,
      });

      map.set(item.id, {
        coverage,
        saldoML,
        mlStockItem,
        matchingListing,
        realItem,
      });
    }

    return map;
  }, [insights, mlStockLookup, realItemLookup, listings]);

  const coverageCounts = useMemo(() => {
    let urgente = 0;
    let atencao = 0;
    let parado = 0;
    for (const entry of coverageByItemId.values()) {
      if (entry.coverage.alertaCobertura === 'urgente') urgente += 1;
      else if (entry.coverage.alertaCobertura === 'atencao') atencao += 1;
      else if (entry.coverage.alertaCobertura === 'parado') parado += 1;
    }
    return { urgente, atencao, parado };
  }, [coverageByItemId]);

  const semCustoCount = useMemo(
    () => insights.filter((r) => r.item.custoCompra <= 0).length,
    [insights]
  );

  const filteredInsights = useMemo(() => {
    const q = searchTerm.trim();
    const activeMissingSkuNorms =
      missingSoldCostItems && missingSoldCostItems.length > 0
        ? new Set(
            missingSoldCostItems
              .map((m) => normalizeSkuKey(m.sellerSku || ''))
              .filter(Boolean)
          )
        : null;
    return insights.filter((row) => {
      if (onlyWithoutCost && row.item.custoCompra > 0) return false;
      if (
        activeMissingSkuNorms &&
        activeMissingSkuNorms.size > 0 &&
        onlyWithoutCost &&
        !activeMissingSkuNorms.has(normalizeSkuKey(row.item.sku))
      ) {
        return false;
      }
      if (catalogFilter === 'vinculados' && !row.matchedInCatalog) return false;
      if (catalogFilter === 'sem_vinculo' && row.matchedInCatalog) return false;
      if (adsFilter !== 'todos' && row.canalRecomendadoAds !== adsFilter) {
        return false;
      }
      if (coverageFilter !== 'todos') {
        const cov = coverageByItemId.get(row.item.id)?.coverage;
        if (!cov || cov.alertaCobertura !== coverageFilter) return false;
      }
      if (!q) return true;
      return matchesMultiWordNormalizedSearch(
        `${row.item.titulo} ${row.item.sku} ${row.item.categoria} ${row.canalRecomendadoAds}`,
        q
      );
    });
  }, [
    insights,
    searchTerm,
    catalogFilter,
    adsFilter,
    coverageFilter,
    coverageByItemId,
    onlyWithoutCost,
    missingSoldCostItems,
  ]);

  const validFilteredIds = useMemo(
    () => filteredInsights.map((r) => r.item.id),
    [filteredInsights]
  );

  const selectedVisibleCount = useMemo(
    () =>
      filteredInsights.filter((r) => selectedIds.has(r.item.id)).length,
    [filteredInsights, selectedIds]
  );

  const selectedSheetRows = useMemo(
    () =>
      insights
        .filter(
          (r) =>
            selectedIds.has(r.item.id) &&
            typeof r.item.sheetRow === 'number' &&
            r.item.sheetRow >= 2
        )
        .map((r) => r.item.sheetRow as number),
    [insights, selectedIds]
  );

  const allFilteredSelected =
    validFilteredIds.length > 0 &&
    selectedVisibleCount === validFilteredIds.length;

  const toggleSelectItem = (id: string) => {
    setConfirmBulkDelete(false);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    setConfirmBulkDelete(false);
    if (allFilteredSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of validFilteredIds) next.delete(id);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of validFilteredIds) next.add(id);
        return next;
      });
    }
  };

  const kpis = useMemo(() => {
    const totalCustoEstoque = insights.reduce(
      (s, r) => s + r.valorEstoqueCusto,
      0
    );
    const totalLucroReal = insights.reduce((s, r) => s + r.lucroRealEstoque, 0);
    const totalFaturamentoPotencial = insights.reduce(
      (s, r) => s + r.faturamentoPotencialEstoque,
      0
    );
    const vinculados = insights.filter((r) => r.matchedInCatalog).length;

    const channelCounts: Record<AdsBoostChannel, number> = {
      'Mercado Livre Ads': 0,
      'Shopee Ads': 0,
      'Magalu Ads': 0,
      'Otimizar Oferta Antes': 0,
    };
    for (const r of insights) {
      channelCounts[r.canalRecomendadoAds] =
        (channelCounts[r.canalRecomendadoAds] || 0) + 1;
    }
    const topChannelEntry = (
      Object.entries(channelCounts) as Array<[AdsBoostChannel, number]>
    ).sort((a, b) => b[1] - a[1])[0];

    return {
      totalItens: insights.length,
      totalUnidades: insights.reduce((s, r) => s + r.item.estoqueAtual, 0),
      totalCustoEstoque,
      totalLucroReal,
      totalFaturamentoPotencial,
      vinculados,
      channelCounts,
      canalLider: topChannelEntry && topChannelEntry[1] > 0 ? topChannelEntry[0] : 'Mercado Livre Ads',
      canalLiderQtd: topChannelEntry ? topChannelEntry[1] : 0,
    };
  }, [insights]);

  const categoryProfitInsights = useMemo(() => {
    const map = new Map<
      string,
      { count: number; unidades: number; custo: number; faturamento: number; lucro: number }
    >();
    for (const row of insights) {
      const cat = row.item.categoria?.trim() || 'Geral / Outros';
      const existing = map.get(cat) || {
        count: 0,
        unidades: 0,
        custo: 0,
        faturamento: 0,
        lucro: 0,
      };
      existing.count += 1;
      existing.unidades += row.item.estoqueAtual;
      existing.custo += row.valorEstoqueCusto;
      existing.faturamento += row.faturamentoPotencialEstoque;
      existing.lucro += row.lucroRealEstoque;
      map.set(cat, existing);
    }
    return Array.from(map.entries())
      .map(([categoria, d]) => {
        const margemPct = d.faturamento > 0 ? (d.lucro / d.faturamento) * 100 : 0;
        const roiPct = d.custo > 0 ? (d.lucro / d.custo) * 100 : 0;
        return {
          categoria,
          ...d,
          margemPct,
          roiPct,
        };
      })
      .sort((a, b) => b.lucro - a.lucro);
  }, [insights]);

  const loadProfitTarget = useCallback(async () => {
    if (!authToken) return;
    setProfitTargetLoading(true);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        meta?: { tipo: 'pct' | 'brl'; valor: number; atualizadoEm?: string } | null;
        error?: string;
      }>('/api/metas/lucro', {
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
      });
      if (res.ok && res.data?.ok) {
        const nextMeta = res.data.meta ?? null;
        setProfitTarget(nextMeta);
        onProfitTargetUpdated?.(nextMeta);
        if (nextMeta) {
          setTargetFormType(nextMeta.tipo);
          setTargetFormValue(String(nextMeta.valor));
        }
      } else {
        setFeedback({
          type: 'error',
          text: res.data?.error || res.error || 'Falha ao carregar meta de lucro da conta.',
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de conexão ao carregar meta de lucro da conta.',
      });
    } finally {
      setProfitTargetLoading(false);
    }
  }, [authToken, onProfitTargetUpdated]);

  useEffect(() => {
    void loadProfitTarget();
  }, [loadProfitTarget]);

  const loadOperationalExpenses = useCallback(async () => {
    if (!authToken) return;
    setExpensesLoading(true);
    setExpenseError('');
    try {
      const params = new URLSearchParams();
      if (
        selectedAccountId &&
        selectedAccountId !== 'todos' &&
        selectedAccountId !== 'all'
      ) {
        params.set('contaId', selectedAccountId);
      }
      const qs = params.toString();
      const res = await safeFetchJson<OperationalExpensesResponse & { error?: string }>(
        `/api/gastos${qs ? `?${qs}` : ''}`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
        }
      );
      if (res.ok && res.data?.ok) {
        setOperationalExpenses(Array.isArray(res.data.gastos) ? res.data.gastos : []);
        setExpensesTotalMonthly(Number(res.data.totalMensal) || 0);
      } else {
        setExpenseError(
          res.data?.error ||
            res.error ||
            'Falha ao carregar gastos operacionais mensais.'
        );
      }
    } catch {
      setExpenseError('Erro de comunicação ao carregar gastos operacionais mensais.');
    } finally {
      setExpensesLoading(false);
    }
  }, [authToken, selectedAccountId]);

  useEffect(() => {
    void loadOperationalExpenses();
  }, [loadOperationalExpenses]);

  const handleAddOperationalExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || expenseSaving) return;
    const cleanTipo = expenseFormTipo.trim();
    const parsedValor = parseNumeroBR(expenseFormValor, 0);
    if (!cleanTipo) {
      setExpenseError('Informe o nome do gasto (ex.: Embalagem, Sistema ERP, Aluguel).');
      return;
    }
    if (!Number.isFinite(parsedValor) || parsedValor <= 0) {
      setExpenseError('Informe um valor mensal maior que zero.');
      return;
    }

    setExpenseSaving(true);
    setExpenseError('');
    try {
      const targetConta =
        selectedAccountId &&
        selectedAccountId !== 'todos' &&
        selectedAccountId !== 'all'
          ? selectedAccountId
          : 'TODAS';
      const res = await safeFetchJson<{
        ok?: boolean;
        totalMensal?: number;
        error?: string;
      }>('/api/gastos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          tipoGasto: cleanTipo,
          valorMensal: parsedValor,
          contaId: targetConta,
        }),
      });
      if (!res.ok || !res.data?.ok) {
        setExpenseError(res.data?.error || res.error || 'Erro ao salvar gasto operacional.');
        return;
      }
      setExpenseFormTipo('');
      setExpenseFormValor('');
      await loadOperationalExpenses();
      onRefreshMlMetrics?.();
      setFeedback({
        type: 'ok',
        text: `Gasto operacional "${cleanTipo}" (${formatBrl(parsedValor)}/mês) salvo e aplicado no rateio real.`,
      });
    } catch {
      setExpenseError('Erro de conexão ao salvar gasto operacional.');
    } finally {
      setExpenseSaving(false);
    }
  };

  const handleDeleteOperationalExpense = async (id: string, tipoGasto: string) => {
    if (!authToken || expenseDeletingId) return;
    setExpenseDeletingId(id);
    setExpenseError('');
    try {
      const res = await safeFetchJson<{ ok?: boolean; error?: string }>(
        `/api/gastos/${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
        }
      );
      if (!res.ok || !res.data?.ok) {
        setExpenseError(res.data?.error || res.error || 'Não foi possível remover o gasto.');
        return;
      }
      await loadOperationalExpenses();
      onRefreshMlMetrics?.();
      setFeedback({
        type: 'ok',
        text: `Gasto operacional "${tipoGasto}" removido e rateio recalculado.`,
      });
    } catch {
      setExpenseError('Erro de conexão ao remover gasto operacional.');
    } finally {
      setExpenseDeletingId(null);
    }
  };

  const handleSaveProfitTarget = async () => {
    if (!authToken) return;
    setTargetSaving(true);
    setTargetError('');
    try {
      const parsed = parseNumeroBR(targetFormValue);
      if (parsed <= 0) {
        setTargetError('Informe um valor positivo maior que zero.');
        setTargetSaving(false);
        return;
      }
      if (targetFormType === 'pct' && parsed > 100) {
        setTargetError('Para margem percentual, informe um valor entre 1% e 100%.');
        setTargetSaving(false);
        return;
      }

      const res = await safeFetchJson<{
        ok?: boolean;
        meta?: { tipo: 'pct' | 'brl'; valor: number; atualizadoEm?: string };
        error?: string;
      }>('/api/metas/lucro', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({ tipo: targetFormType, valor: parsed }),
      });

      if (res.ok && res.data?.ok && res.data.meta) {
        setProfitTarget(res.data.meta);
        onProfitTargetUpdated?.(res.data.meta);
        setProfitTargetModalOpen(false);
        setFeedback({
          type: 'ok',
          text: `Meta de Lucro configurada com sucesso: ${
            targetFormType === 'pct'
              ? `${parsed.toLocaleString('pt-BR')}% de margem líquida`
              : formatBrl(parsed)
          }`,
        });
      } else {
        setTargetError(
          res.data?.error || res.error || 'Falha ao salvar meta de lucro.'
        );
      }
    } catch (err) {
      setTargetError(err instanceof Error ? err.message : 'Erro ao salvar meta.');
    } finally {
      setTargetSaving(false);
    }
  };

  const handleDeleteProfitTarget = async () => {
    if (!authToken) return;
    setTargetSaving(true);
    setTargetError('');
    try {
      const res = await safeFetchJson<{ ok?: boolean; error?: string }>(
        '/api/metas/lucro',
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
        }
      );
      if (res.ok && res.data?.ok) {
        setProfitTarget(null);
        onProfitTargetUpdated?.(null);
        setProfitTargetModalOpen(false);
        setFeedback({
          type: 'ok',
          text: 'Meta de Lucro excluída com sucesso.',
        });
      } else {
        setTargetError(
          res.data?.error || res.error || 'Falha ao excluir meta.'
        );
      }
    } catch (err) {
      setTargetError(err instanceof Error ? err.message : 'Erro ao excluir meta.');
    } finally {
      setTargetSaving(false);
    }
  };

  const profitTargetProgress = useMemo(() => {
    if (!profitTarget) return null;
    const { tipo, valor } = profitTarget;
    if (tipo === 'pct') {
      const currentMarginPct =
        kpis.totalFaturamentoPotencial > 0
          ? (kpis.totalLucroReal / kpis.totalFaturamentoPotencial) * 100
          : 0;
      const progressPct = valor > 0 ? (currentMarginPct / valor) * 100 : 0;
      const reached = currentMarginPct >= valor;
      const diffPp = currentMarginPct - valor;
      return {
        tipo: 'pct' as const,
        metaValor: valor,
        metaLabel: `${valor.toLocaleString('pt-BR')}%`,
        atualValor: currentMarginPct,
        atualLabel: `${currentMarginPct.toFixed(1)}%`,
        progressPct: Math.max(0, Math.min(100, progressPct)),
        reached,
        diffLabel:
          diffPp >= 0
            ? `+${diffPp.toFixed(1)} p.p. acima da meta`
            : `${Math.abs(diffPp).toFixed(1)} p.p. para atingir`,
      };
    } else {
      const currentLucro = kpis.totalLucroReal;
      const progressPct = valor > 0 ? (currentLucro / valor) * 100 : 0;
      const reached = currentLucro >= valor;
      const diffBrl = currentLucro - valor;
      return {
        tipo: 'brl' as const,
        metaValor: valor,
        metaLabel: formatBrl(valor),
        atualValor: currentLucro,
        atualLabel: formatBrl(currentLucro),
        progressPct: Math.max(0, Math.min(100, progressPct)),
        reached,
        diffLabel:
          diffBrl >= 0
            ? `${formatBrl(diffBrl)} acima da meta`
            : `${formatBrl(Math.abs(diffBrl))} para atingir`,
      };
    }
  }, [profitTarget, kpis.totalLucroReal, kpis.totalFaturamentoPotencial]);

  const previewMappedItems = useMemo(() => {
    if (!pendingImport) return [];
    return applyConfirmedInventoryMapping({
      rows: pendingImport.table.rows.slice(0, 3),
      headers: pendingImport.table.headers,
      mapping: pendingImport.mapping,
      usuario,
    });
  }, [pendingImport, usuario]);

  const handleDownloadCsv = (onlyTemplate = false) => {
    const sourceItems: InventoryCostItem[] = onlyTemplate
      ? [
          {
            id: 'tpl-1',
            usuario,
            sku: 'PET-RAC-15KG',
            titulo: 'Ração Golden Special Cães Adultos 15kg Frango',
            categoria: 'Ração',
            marketplace: 'Mercado Livre',
            estoqueAtual: 28,
            custoCompra: 92.5,
            pesoKg: 15,
            impostoPct: 6,
            precoVendaAtual: 159.9,
            url: buildOfficialBrazilSearchUrl(
              'Ração Golden Special Cães Adultos 15kg Frango',
              'Mercado Livre'
            ),
            atualizadoEmBr: '',
          },
          {
            id: 'tpl-2',
            usuario,
            sku: 'PET-TAP-30UN',
            titulo: 'Tapete Higiênico Super Seco Cães 80x60cm 30 Unidades',
            categoria: 'Tapete Higiênico',
            marketplace: 'Shopee',
            estoqueAtual: 65,
            custoCompra: 34.9,
            pesoKg: 2.2,
            impostoPct: 6,
            precoVendaAtual: 74.9,
            url: buildOfficialBrazilSearchUrl(
              'Tapete Higiênico Super Seco Cães 80x60cm 30 Unidades',
              'Shopee'
            ),
            atualizadoEmBr: '',
          },
        ]
      : inventoryItems;

    const csv = buildInventoryCsvExport(sourceItems);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = onlyTemplate
      ? 'Modelo_Estoque_Custos.csv'
      : `Estoque_Custos_${usuario}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sendParsedItemsToServer = async (
    parsedItems: InventoryImportDraft[],
    sourceLabel: string
  ) => {
    if (parsedItems.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Não foi possível identificar produtos válidos na planilha. Confira colunas como SKU/Código, Título/Produto, Estoque, Custo Unitário, Peso e Preço.',
      });
      return;
    }

    setImportingCsv(true);
    setFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        importedCount?: number;
        updatedCount?: number;
        items?: InventoryCostItem[];
        error?: string;
      }>('/api/inventory/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({ items: parsedItems }),
      });

      const data = res.data || {};
      if (!res.ok || !Array.isArray(data.items)) {
        setFeedback({
          type: 'error',
          text:
            res.error ||
            'Falha ao importar planilha para a aba Estoque_Custos no Google Sheets.',
        });
        return;
      }

      onInventoryUpdated(data.items);
      setSelectedIds(new Set());
      setPasteModalOpen(false);
      setCsvPasteText('');
      setFeedback({
        type: 'ok',
        text: `${sourceLabel} sincronizado com Estoque_Custos: ${data.importedCount ?? 0} novo(s) e ${data.updatedCount ?? 0} atualizado(s) (${parsedItems.length} lido(s)).`,
      });
      if (onOpenStockMapping && parsedItems.length > 0) {
        onOpenStockMapping(
          `Planilha "${sourceLabel}" importada (${data.importedCount ?? 0} novo(s), ${data.updatedCount ?? 0} atualizado(s)). Confirme o mapeamento abaixo ou clique em ⚡ Mapear Automático por SKU.`
        );
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de conexão ao enviar planilha para o servidor.',
      });
    } finally {
      setImportingCsv(false);
    }
  };

  const openColumnConfirmator = (
    matrix: unknown[][],
    sourceLabel: string,
    precomputedTable?: PreparedInventoryImportTable
  ) => {
    const table = precomputedTable ?? prepareInventoryImportTable(matrix);
    if (table.rows.length === 0 || table.headers.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Não foi possível localizar linhas de dados válidas nesta planilha. Verifique se há cabeçalho e produtos preenchidos.',
      });
      return;
    }
    setFeedback(null);
    setPasteModalOpen(false);
    setPendingImport({
      sourceLabel,
      table,
      mapping: { ...table.suggestedMapping },
    });
  };

  const handleConfirmPendingImport = async () => {
    if (!pendingImport) return;
    if (
      pendingImport.mapping.tituloCol < 0 &&
      pendingImport.mapping.skuCol < 0
    ) {
      setFeedback({
        type: 'error',
        text: 'Selecione ao menos a coluna de Nome / Título do Produto ou a coluna de SKU antes de salvar.',
      });
      return;
    }
    const mapped = applyConfirmedInventoryMapping({
      rows: pendingImport.table.rows,
      headers: pendingImport.table.headers,
      mapping: pendingImport.mapping,
      usuario,
    });
    const label = pendingImport.sourceLabel;
    setPendingImport(null);
    await sendParsedItemsToServer(mapped, label);
  };

  const runCsvImport = async (rawText: string) => {
    const matrix = splitDelimitedTextToMatrix(rawText);
    openColumnConfirmator(matrix, 'CSV/Planilha Colada');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const fileName = file.name.toLowerCase();
    try {
      const buffer = await file.arrayBuffer();

      if (fileName.endsWith('.pdf')) {
        if (buffer.byteLength > 10 * 1024 * 1024) {
          setFeedback({
            type: 'error',
            text: 'O arquivo PDF excede o limite máximo de 10 MB para leitura segura.',
          });
          return;
        }
        setImportingCsv(true);
        setFeedback(null);
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i += 0x8000) {
          binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        }
        const base64Data = btoa(binary);
        const pdfRes = await safeFetchJson<{
          ok?: boolean;
          items?: Array<Omit<InventoryCostItem, 'id' | 'sheetRow'>>;
          previewTable?: PreparedInventoryImportTable;
          source?: string;
          error?: string;
        }>('/api/inventory/parse-pdf', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
          body: JSON.stringify({
            fileName: file.name,
            base64Data,
          }),
        });
        setImportingCsv(false);
        const pdfData = pdfRes.data || {};
        if (!pdfRes.ok || !Array.isArray(pdfData.items) || pdfData.items.length === 0) {
          setFeedback({
            type: 'error',
            text:
              pdfRes.error ||
              'Não foi possível extrair produtos válidos deste PDF. Verifique se possui texto selecionável.',
          });
          return;
        }

        const label = pdfData.source
          ? `${pdfData.source} (${file.name})`
          : `PDF (${file.name})`;
        if (pdfData.previewTable && pdfData.previewTable.rows.length > 0) {
          openColumnConfirmator([], label, pdfData.previewTable);
        } else {
          const fallbackMatrix: unknown[][] = [
            ['SKU', 'Produto / Título', 'Custo Unitário (R$)', 'Estoque (Unidades)', 'Peso (kg)', 'Preço Atual (R$)'],
            ...pdfData.items.map((it) => [
              it.sku,
              it.titulo,
              it.custoCompra.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
              it.estoqueAtual,
              it.pesoKg.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
              it.precoVendaAtual > 0
                ? it.precoVendaAtual.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                : '',
            ]),
          ];
          openColumnConfirmator(fallbackMatrix, label);
        }
        return;
      }

      if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
        const workbook = XLSX.read(buffer, { type: 'array' });
        let bestMatrix: unknown[][] = [];
        for (const sheetName of workbook.SheetNames) {
          const sheet = workbook.Sheets[sheetName];
          if (!sheet) continue;
          const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
            header: 1,
            raw: false,
            defval: '',
          });
          const nonEmptyCount = matrix.filter(
            (r) => Array.isArray(r) && r.some((c) => String(c ?? '').trim() !== '')
          ).length;
          if (nonEmptyCount > bestMatrix.length) {
            bestMatrix = matrix;
          }
        }
        openColumnConfirmator(bestMatrix, `Excel (${file.name})`);
        return;
      }

      // .csv / .tsv / .txt com suporte a vírgula, ponto-e-vírgula, UTF-8 e Windows-1252
      const decodedText = decodeCsvArrayBuffer(buffer);
      const matrix = splitDelimitedTextToMatrix(decodedText);
      openColumnConfirmator(matrix, `Arquivo (${file.name})`);
    } catch {
      setImportingCsv(false);
      setFeedback({
        type: 'error',
        text: `Não foi possível ler o arquivo "${file.name}". Verifique se é um .xlsx, .xls, .csv ou .pdf válido.`,
      });
    }
  };

  const openCreateModal = () => {
    setEditingSheetRow(null);
    setFormSku('');
    setFormTitulo('');
    setFormCategoria('Ração');
    setFormMarketplace('Mercado Livre');
    setFormEstoque('20');
    setFormCusto('49.90');
    setFormPeso('2.0');
    setFormImposto('6');
    setFormPrecoAtual('119.90');
    setFormUrl('');
    setItemModalOpen(true);
  };

  const openEditModal = (item: InventoryCostItem) => {
    setEditingSheetRow(item.sheetRow ?? null);
    setFormSku(item.sku);
    setFormTitulo(item.titulo);
    setFormCategoria(item.categoria);
    setFormMarketplace(item.marketplace);
    setFormEstoque(String(item.estoqueAtual));
    setFormCusto(String(item.custoCompra));
    setFormPeso(String(item.pesoKg));
    setFormImposto(String(item.impostoPct));
    setFormPrecoAtual(String(item.precoVendaAtual));
    setFormUrl(item.url);
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = formTitulo.trim();
    if (cleanTitle.length < 2) {
      setFeedback({
        type: 'error',
        text: 'Informe o nome completo do produto.',
      });
      return;
    }
    const cleanUrl = formUrl.trim();
    if (cleanUrl && !isAllowedBrazilMarketplaceUrl(cleanUrl)) {
      setFeedback({
        type: 'error',
        text: 'URL bloqueada: informe apenas domínios brasileiros (.com.br).',
      });
      return;
    }

    setSavingItem(true);
    setFeedback(null);
    try {
      const isEdit = editingSheetRow !== null && editingSheetRow >= 2;
      const res = await safeFetchJson<{
        ok?: boolean;
        items?: InventoryCostItem[];
        error?: string;
      }>('/api/inventory', {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          sheetRow: editingSheetRow ?? undefined,
          sku: formSku.trim(),
          titulo: cleanTitle,
          categoria: formCategoria,
          marketplace: formMarketplace,
          estoqueAtual: Math.max(0, Math.round(parseNumeroBR(formEstoque, 0))),
          custoCompra: Number(Math.max(0, parseNumeroBR(formCusto, 0)).toFixed(2)),
          pesoKg: Number(Math.max(0.05, parseNumeroBR(formPeso, 1)).toFixed(2)),
          impostoPct: Number(Math.max(0, Math.min(35, parseNumeroBR(formImposto, 6))).toFixed(1)),
          precoVendaAtual: Number(Math.max(0, parseNumeroBR(formPrecoAtual, 0)).toFixed(2)),
          url: cleanUrl,
        }),
      });
      const data = res.data || {};
      if (!res.ok || !Array.isArray(data.items)) {
        setFeedback({
          type: 'error',
          text: res.error || 'Falha ao salvar item em Estoque_Custos.',
        });
        return;
      }
      onInventoryUpdated(data.items);
      setItemModalOpen(false);
      setFeedback({
        type: 'ok',
        text: isEdit
          ? 'Item atualizado na aba Estoque_Custos.'
          : 'Novo item salvo na aba Estoque_Custos.',
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de comunicação ao salvar item de estoque.',
      });
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async (item: InventoryCostItem) => {
    if (!item.sheetRow || item.sheetRow < 2) return;
    setDeletingRow(item.sheetRow);
    setFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        items?: InventoryCostItem[];
        error?: string;
      }>('/api/inventory', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({ sheetRow: item.sheetRow }),
      });
      const data = res.data || {};
      if (!res.ok || !Array.isArray(data.items)) {
        setFeedback({
          type: 'error',
          text: res.error || 'Não foi possível excluir o item da planilha.',
        });
        return;
      }
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
      onInventoryUpdated(data.items);
      setFeedback({
        type: 'ok',
        text: `"${item.titulo}" removido da aba Estoque_Custos.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de comunicação ao excluir item de estoque.',
      });
    } finally {
      setDeletingRow(null);
    }
  };

  const handleSaveInlineCost = async (item: InventoryCostItem) => {
    const parsedCost = parseNumeroBR(inlineCostInput, 0);
    setInlineSavingItemId(item.id);
    setFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        items?: InventoryCostItem[];
        error?: string;
      }>('/api/custos/manual', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          sku: item.sku,
          titulo: item.titulo,
          custoCompra: parsedCost,
          custoMedio: parsedCost,
          estoqueAtual: item.estoqueAtual,
          pesoKg: item.pesoKg,
          impostoPct: item.impostoPct,
          precoVendaAtual: item.precoVendaAtual,
          categoria: item.categoria,
          marketplace: item.marketplace,
          url: item.url,
          sheetRow: item.sheetRow,
        }),
      });
      const data = res.data || {};
      if (res.ok && Array.isArray(data.items)) {
        onInventoryUpdated(data.items);
        setEditingInlineItemId(null);
        setFeedback({
          type: 'ok',
          text: `Custo do SKU "${item.sku}" atualizado para R$ ${parsedCost.toFixed(2)} e recalculado na hora!`,
        });
      } else {
        setFeedback({
          type: 'error',
          text: res.error || data.error || 'Falha ao salvar custo do item.',
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de conexão ao salvar custo do item.',
      });
    } finally {
      setInlineSavingItemId(null);
    }
  };

  const handleBulkDeleteSelected = async () => {
    if (selectedSheetRows.length === 0 || bulkDeleting) return;
    setBulkDeleting(true);
    setFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        deletedCount?: number;
        items?: InventoryCostItem[];
        error?: string;
      }>('/api/inventory/bulk', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({ sheetRows: selectedSheetRows }),
      });
      const data = res.data || {};
      if (!res.ok || !Array.isArray(data.items)) {
        setFeedback({
          type: 'error',
          text:
            res.error ||
            'Não foi possível excluir em massa os itens selecionados de Estoque_Custos.',
        });
        return;
      }
      onInventoryUpdated(data.items);
      setSelectedIds(new Set());
      setConfirmBulkDelete(false);
      setFeedback({
        type: 'ok',
        text: `${data.deletedCount ?? selectedSheetRows.length} item(ns) excluído(s) de uma vez da aba Estoque_Custos (@${usuario}).`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de conexão ao excluir itens selecionados em massa.',
      });
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleClearAllCosts = async () => {
    if (inventoryItems.length === 0 || clearingAll) return;
    setClearingAll(true);
    setFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        clearedAll?: boolean;
        deletedCount?: number;
        items?: InventoryCostItem[];
        error?: string;
      }>('/api/custos', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({ clearAll: true }),
      });
      const data = res.data || {};
      if (!res.ok || !data.ok) {
        setFeedback({
          type: 'error',
          text:
            data.error ||
            res.error ||
            'Não foi possível excluir toda a planilha de custos.',
        });
        return;
      }
      onInventoryUpdated(Array.isArray(data.items) ? data.items : []);
      setSelectedIds(new Set());
      setConfirmBulkDelete(false);
      setConfirmClearAll(false);
      setFeedback({
        type: 'ok',
        text: `Planilha de custos limpa completamente (${data.deletedCount ?? inventoryItems.length} item(ns) removido(s) de @${usuario}).`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de conexão ao limpar toda a planilha de custos.',
      });
    } finally {
      setClearingAll(false);
    }
  };

  const handleCalibrateThermometer = async () => {
    if (insights.length === 0 || calibrating) return;
    setCalibrating(true);
    setFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        overrides?: InventoryThermometerOverride[];
        refreshedAtBr?: string;
        error?: string;
      }>('/api/inventory/thermometer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          items: insights.slice(0, 45).map((row) => ({
            sku: row.item.sku,
            titulo: row.item.titulo,
            categoria: row.item.categoria,
            precoReferencia: row.precoReferencia,
            custoCompra: row.item.custoCompra,
            pesoKg: row.item.pesoKg,
            estoqueAtual: row.item.estoqueAtual,
            impostoPct: row.item.impostoPct,
            margemRealPct: row.margemRealPct,
            lucroUnitarioReal: row.lucroUnitarioReal,
            matchedInCatalog: row.matchedInCatalog,
            fullAtivo: false,
          })),
        }),
      });
      const data = res.data || {};
      if (!res.ok || !Array.isArray(data.overrides)) {
        setFeedback({
          type: 'error',
          text:
            res.error ||
            'Não foi possível calibrar o termômetro de buscas agora.',
        });
        return;
      }
      setThermometerOverrides(data.overrides);
      setThermometerUpdatedBr(data.refreshedAtBr || '');
      setFeedback({
        type: 'ok',
        text: `Termômetro de Impulsionamento atualizado individualmente para ${data.overrides.length} SKU(s) via gemini-3.5-flash-lite.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de rede ao consultar intensidade de buscas nos marketplaces BR.',
      });
    } finally {
      setCalibrating(false);
    }
  };

  const runOfferOptimization = async (params: {
    insight: InventoryProfitInsight;
    titulo: string;
    custo: number;
    peso: number;
    imposto: number;
    precoRef: number;
  }) => {
    setOptLoading(true);
    setOptError('');
    try {
      const [factoryRes, pricingRes] = await Promise.all([
        safeFetchJson<{
          strategy?: AdFactoryStrategyOutput;
          error?: string;
        }>('/api/ad-factory/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
          body: JSON.stringify({
            produto: params.titulo,
            faixaPreco: formatBrl(params.precoRef),
            custo: params.custo,
            tom: 'Profissional',
            garantiasBrindes: 'Nota Fiscal + Envio Imediato Brasil',
            fichaTecnica: `${params.titulo} | Categoria: ${params.insight.item.categoria} | Peso: ${params.peso}kg | SKU: ${params.insight.item.sku}`,
            linkConcorrente: params.insight.matchedListingUrl || '',
          }),
        }),
        safeFetchJson<{
          advice?: HelpMePriceAdviceResult;
          error?: string;
        }>('/api/pricing/help', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
          body: JSON.stringify({
            produto: params.titulo,
            custoCompra: Math.max(0.5, params.custo),
            pesoKg: Math.max(0.05, params.peso),
            impostoPct: params.imposto,
            margemAlvoPct: 18,
          }),
        }),
      ]);

      if (factoryRes.ok && factoryRes.data?.strategy) {
        setOptStrategy(factoryRes.data.strategy);
      } else if (!factoryRes.ok) {
        setOptError(
          factoryRes.error || 'Não foi possível gerar título e descrição agora.'
        );
      }
      if (pricingRes.ok && pricingRes.data?.advice) {
        setOptPricing(pricingRes.data.advice);
      } else if (!pricingRes.ok) {
        setOptError((prev) =>
          prev ||
          pricingRes.data?.error ||
          pricingRes.error ||
          'Não foi possível calcular recomendação de preço agora.'
        );
      }
    } catch {
      setOptError('Erro de comunicação ao otimizar oferta deste SKU.');
    } finally {
      setOptLoading(false);
    }
  };

  const openOptimizeDrawer = (row: InventoryProfitInsight) => {
    setOptimizeInsight(row);
    setOptTituloBase(row.item.titulo);
    setOptCusto(String(row.item.custoCompra));
    setOptPeso(String(row.item.pesoKg));
    setOptImposto(String(row.item.impostoPct));
    setOptPrecoAtual(String(row.precoReferencia));
    setOptStrategy(null);
    setOptPricing(null);
    setOptError('');
    setOptCopiedKey(null);
    void runOfferOptimization({
      insight: row,
      titulo: row.item.titulo,
      custo: row.item.custoCompra,
      peso: row.item.pesoKg,
      imposto: row.item.impostoPct,
      precoRef: row.precoReferencia,
    });
  };

  const handleCopyOpt = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setOptCopiedKey(key);
      setTimeout(() => {
        setOptCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      setOptCopiedKey(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Barra de Ações: Importação Excel/CSV + Exportação + Termômetro */}
      <section className="glass-card rounded-2xl p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-100">
              Gestão de Estoque & Cruzamento com Catálogo Ativo
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Importe sua planilha Excel (.xlsx/.xls), CSV (.csv/.tsv) ou PDF
              (.pdf) de compras e saldo. Reconhece nativamente planilhas de
              Custo do UpSeller e Mercado Livre (mapeando SKU, Nome, Custo de Compra,
              Estoque e Peso) e calcula lucro real, margem líquida e onde impulsionar cada item.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.tsv,.txt,.pdf"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => void handleSyncMlStock()}
              disabled={syncingMlStock}
              data-testid="sync-ml-stock-inventory-btn"
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-60 whitespace-nowrap shadow-sm"
              title="Sincronizar saldo de estoque direto da API oficial do Mercado Livre (Full vs. Próprio)"
            >
              {syncingMlStock ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-300" />
              ) : (
                <span className="text-sm">📦</span>
              )}
              <span>Sincronizar Estoque ML</span>
              <span className="inline-flex items-center rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-500/30">
                🟢 Leitura Direta
              </span>
              {lastStockSyncTime && (
                <span className="hidden sm:inline font-mono text-[11px] text-emerald-300/80">
                  ({lastStockSyncTime})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={importingCsv}
              data-testid="import-excel-csv-btn"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap"
            >
              {importingCsv ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              Importar Excel / CSV / PDF
            </button>

            <button
              type="button"
              onClick={() => setPasteModalOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/80 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-sky-400 whitespace-nowrap"
            >
              Colar Planilha
            </button>

            {onOpenStockMapping && (
              <button
                type="button"
                onClick={() => onOpenStockMapping()}
                data-testid="open-stock-mapping-tab-btn"
                className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/12 px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/20 whitespace-nowrap"
              >
                <Link2 className="h-3.5 w-3.5 text-amber-300" />
                <span>Mapeamento de Estoque</span>
                {mappingCounts && (
                  <span className="font-tabular rounded-md border border-[#334155] bg-slate-950/80 px-1.5 py-0.5 text-[10px]">
                    <span className="text-emerald-300">🟢 {mappingCounts.mapped}</span>
                    {' · '}
                    <span className="text-amber-300">🟡 {mappingCounts.pending}</span>
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => handleDownloadCsv(false)}
              disabled={inventoryItems.length === 0}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar Estoque (.CSV)
            </button>

            <button
              type="button"
              onClick={() => handleDownloadCsv(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-sky-400 hover:text-white whitespace-nowrap"
            >
              Baixar Modelo
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar Item
            </button>

            <button
              type="button"
              onClick={() => setKitBuilderOpen(true)}
              data-testid="open-kit-builder-btn"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 whitespace-nowrap"
            >
              🧩 Montar Kit Composto
            </button>

            <button
              type="button"
              onClick={() => void handleCalibrateThermometer()}
              disabled={calibrating || insights.length === 0}
              data-testid="calibrate-thermometer-btn"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/25 disabled:opacity-50 whitespace-nowrap"
            >
              {calibrating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Thermometer className="h-3.5 w-3.5" />
              )}
              {calibrating
                ? 'Analisando SKUs (IA)...'
                : 'Atualizar Termômetro de Pesquisas'}
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </section>

      {/* Painel de Edição Rápida: Itens Vendidos Sem Custo (vindo do alerta ⚠️ ! da barra superior) */}
      {missingSoldCostItems && missingSoldCostItems.length > 0 && (
        <section
          data-testid="missing-sold-costs-panel"
          className="space-y-3 rounded-2xl border border-amber-400/50 bg-amber-500/10 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
              <span>
                Itens vendidos no período sem custo cadastrado ({missingSoldCostItems.filter((it) => !resolvedMissingIds.has(it.itemId)).length} pendentes)
              </span>
            </div>
            <div className="flex items-center gap-2">
              {onOpenStockMapping && (
                <button
                  type="button"
                  onClick={() => onOpenStockMapping()}
                  className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
                >
                  Abrir Mapeamento N:1
                </button>
              )}
              {onClearMissingSoldCostFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setOnlyWithoutCost(false);
                    onClearMissingSoldCostFilter();
                  }}
                  className="rounded-lg border border-[#334155] bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white"
                >
                  Limpar filtro
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            {missingSoldCostItems.map((sold) => {
              const isResolved = resolvedMissingIds.has(sold.itemId);
              const draftVal = quickCostDrafts[sold.itemId] ?? '';
              const isSaving = quickCostSavingId === sold.itemId;
              const targetSku = sold.sellerSku?.trim() || sold.itemId;
              return (
                <div
                  key={sold.itemId}
                  className={`flex flex-col gap-2.5 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                    isResolved
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-amber-500/30 bg-slate-950/75'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-mono font-bold text-sky-300">
                        {sold.itemId}
                      </span>
                      {sold.sellerSku && (
                        <span className="font-mono text-slate-400">
                          SKU: {sold.sellerSku}
                        </span>
                      )}
                      <span className="font-tabular text-amber-300 font-semibold">
                        {sold.unidadesVendidas} un. · {formatBrl(sold.faturamento)}
                      </span>
                    </div>
                    <p className="truncate text-xs font-medium text-slate-100">
                      {sold.titulo}
                    </p>
                  </div>

                  {isResolved ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Custo salvo
                    </span>
                  ) : (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={draftVal}
                        onChange={(e) =>
                          setQuickCostDrafts((prev) => ({
                            ...prev,
                            [sold.itemId]: e.target.value,
                          }))
                        }
                        placeholder="Custo R$"
                        className="font-tabular min-h-[34px] w-24 rounded-lg border border-[#334155] bg-slate-900 px-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={async () => {
                          const parsed = parseNumeroBR(draftVal);
                          if (!parsed || parsed <= 0) {
                            setFeedback({
                              type: 'error',
                              text: `Informe um custo unitário válido (> 0) para ${sold.itemId}.`,
                            });
                            return;
                          }
                          setQuickCostSavingId(sold.itemId);
                          try {
                            const saveRes = await safeFetchJson<{
                              ok?: boolean;
                              items?: InventoryCostItem[];
                              error?: string;
                            }>('/api/custos/manual', {
                              method: 'POST',
                              headers: {
                                'Content-Type': 'application/json',
                                Authorization: `Bearer ${authToken}`,
                              },
                              body: JSON.stringify({
                                contaId:
                                  selectedAccountId && selectedAccountId !== 'all'
                                    ? selectedAccountId
                                    : undefined,
                                sku: targetSku,
                                titulo: sold.titulo,
                                custoCompra: parsed,
                                precoVendaAtual: sold.preco || 0,
                              }),
                            });
                            if (!saveRes.ok || !saveRes.data?.ok) {
                              setFeedback({
                                type: 'error',
                                text:
                                  saveRes.data?.error ||
                                  saveRes.error ||
                                  'Falha ao salvar custo.',
                              });
                              return;
                            }
                            await safeFetchJson('/api/custos/vincular', {
                              method: 'POST',
                              headers: {
                                'Content-Type': 'application/json',
                                Authorization: `Bearer ${authToken}`,
                              },
                              body: JSON.stringify({
                                contaId:
                                  selectedAccountId && selectedAccountId !== 'all'
                                    ? selectedAccountId
                                    : undefined,
                                mlbId: sold.itemId,
                                skuUpSeller: targetSku,
                                tituloMl: sold.titulo,
                                sellerSku: sold.sellerSku || '',
                                preco: sold.preco || 0,
                              }),
                            });
                            if (Array.isArray(saveRes.data.items)) {
                              onInventoryUpdated(saveRes.data.items);
                            }
                            setResolvedMissingIds((prev) => {
                              const next = new Set(prev);
                              next.add(sold.itemId);
                              return next;
                            });
                            setFeedback({
                              type: 'ok',
                              text: `Custo de ${formatBrl(parsed)} salvo e vinculado a ${sold.itemId}.`,
                            });
                            onRefreshMlMetrics?.();
                          } finally {
                            setQuickCostSavingId(null);
                          }
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-500 px-3 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                      >
                        {isSaving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          'Salvar'
                        )}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Banner / Card Executivo: Meta de Lucro da Loja (% ou R$) */}
      <section className="glass-card rounded-2xl border border-sky-500/20 bg-slate-900/70 p-4 transition-all">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 rounded-xl border p-2.5 ${
                profitTargetProgress?.reached
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                  : 'border-sky-500/40 bg-sky-500/15 text-sky-400'
              }`}
            >
              <Target className="h-5 w-5 shrink-0" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-sm font-bold text-slate-100">
                  Meta de Lucro da Loja
                </h3>
                {profitTarget && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold border ${
                      profitTargetProgress?.reached
                        ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                        : 'border-sky-500/40 bg-sky-500/20 text-sky-300'
                    }`}
                  >
                    {profitTargetProgress?.reached
                      ? '🎉 Meta Atingida'
                      : '📈 Em Progresso'}
                  </span>
                )}
              </div>

              {profitTargetProgress ? (
                <div className="mt-1 space-y-1.5">
                  <p className="text-xs text-slate-300">
                    Alvo:{' '}
                    <strong className="text-white">
                      {profitTargetProgress.metaLabel}
                    </strong>{' '}
                    (
                    {profitTargetProgress.tipo === 'pct'
                      ? 'Margem Líquida'
                      : 'Lucro em Caixa'}
                    ) · Atual:{' '}
                    <strong
                      className={
                        profitTargetProgress.reached
                          ? 'text-emerald-400'
                          : 'text-sky-300'
                      }
                    >
                      {profitTargetProgress.atualLabel}
                    </strong>{' '}
                    <span className="text-slate-400">
                      ({profitTargetProgress.diffLabel})
                    </span>
                  </p>
                  {/* Barra de Progresso */}
                  <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-all duration-500 ${
                        profitTargetProgress.reached
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                          : 'bg-gradient-to-r from-sky-500 to-cyan-400'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(0, profitTargetProgress.progressPct))}%`,
                      }}
                    />
                  </div>
                </div>
              ) : (
                <p className="mt-0.5 text-xs text-slate-400">
                  Nenhuma meta cadastrada. Defina sua meta de margem líquida (%)
                  ou lucro real em reais (R$) para acompanhar o termômetro do seu
                  estoque.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {profitTarget ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setTargetFormType(profitTarget.tipo);
                    setTargetFormValue(String(profitTarget.valor));
                    setTargetError('');
                    setProfitTargetModalOpen(true);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-sky-400 hover:text-white"
                >
                  <Pencil className="h-3.5 w-3.5 text-sky-400" />
                  Editar Meta
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteProfitTarget()}
                  disabled={targetSaving}
                  title="Excluir meta de lucro"
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 transition hover:border-rose-400 hover:bg-rose-500/20 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTargetFormType('pct');
                  setTargetFormValue('20');
                  setTargetError('');
                  setProfitTargetModalOpen(true);
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 whitespace-nowrap"
              >
                <Target className="h-3.5 w-3.5" />
                Definir Meta de Lucro
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Gastos Operacionais Mensais & Impacto no Preço Ideal */}
      <section
        data-testid="operational-expenses-section"
        className="glass-card rounded-2xl border border-amber-500/20 bg-slate-900/70 p-4 transition-all"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-xl border border-amber-500/40 bg-amber-500/15 p-2.5 text-amber-300">
              <BadgeDollarSign className="h-5 w-5 shrink-0" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-sm font-bold text-slate-100">
                  Gastos Operacionais Mensais (Rateio no Lucro &amp; Preço Ideal)
                </h3>
                <span className="font-tabular inline-flex items-center rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                  Total: {formatBrl(expensesTotalMonthly)}/mês
                </span>
                <span className="text-[11px] text-slate-400">
                  ({operationalExpenses.length} item(ns))
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Embalagem, ERP, aluguel e impostos fixos são rateados proporcionalmente sobre o faturamento real 30d da conta para recalcular o Lucro Líquido Real e o Preço Ideal de cada anúncio.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setExpensePanelOpen((v) => !v)}
            data-testid="toggle-operational-expenses-btn"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {expensePanelOpen ? 'Ocultar Gastos' : 'Gerenciar Gastos Operacionais'}
          </button>
        </div>

        {!expensePanelOpen && expenseError && (
          <p role="alert" className="mt-2 text-xs font-medium text-rose-400">
            {expenseError}
          </p>
        )}

        {expensePanelOpen && (
          <div className="mt-4 space-y-3 border-t border-[#334155]/70 pt-4">
            <form
              onSubmit={(e) => void handleAddOperationalExpense(e)}
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-12"
            >
              <div className="sm:col-span-6">
                <label
                  htmlFor="op-expense-tipo"
                  className="mb-1 block text-[11px] font-medium text-slate-400"
                >
                  Tipo de Gasto
                </label>
                <input
                  id="op-expense-tipo"
                  type="text"
                  value={expenseFormTipo}
                  onChange={(e) => setExpenseFormTipo(e.target.value)}
                  placeholder="Ex.: Embalagem, Sistema ERP, Aluguel, Imposto Fixo"
                  className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-950/80 px-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="op-expense-valor"
                  className="mb-1 block text-[11px] font-medium text-slate-400"
                >
                  Valor Mensal (R$)
                </label>
                <input
                  id="op-expense-valor"
                  type="text"
                  value={expenseFormValor}
                  onChange={(e) => setExpenseFormValor(e.target.value)}
                  placeholder="Ex.: 450,00"
                  className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-950/80 px-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="flex items-end sm:col-span-3">
                <button
                  type="submit"
                  disabled={expenseSaving}
                  data-testid="add-operational-expense-btn"
                  className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
                >
                  {expenseSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  Adicionar Gasto
                </button>
              </div>
            </form>

            {expenseError && (
              <p className="text-xs font-medium text-rose-400">{expenseError}</p>
            )}

            {expensesLoading && operationalExpenses.length === 0 ? (
              <div className="flex items-center gap-2 py-2 text-xs text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Carregando gastos operacionais...
              </div>
            ) : operationalExpenses.length === 0 ? (
              <p className="text-xs text-slate-400">
                Nenhum gasto operacional cadastrado ainda. Adicione despesas mensais acima para ratear automaticamente sobre seus anúncios.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {operationalExpenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#334155]/80 bg-slate-950/75 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-100">
                        {exp.tipoGasto}
                      </div>
                      <div className="font-tabular text-[11px] text-amber-300 font-bold">
                        {formatBrl(exp.valorMensal)}/mês{' '}
                        <span className="font-normal text-slate-500">
                          · {exp.contaId === 'TODAS' ? 'Todas Contas' : exp.contaId}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={expenseDeletingId === exp.id}
                      onClick={() =>
                        void handleDeleteOperationalExpense(exp.id, exp.tipoGasto)
                      }
                      aria-label={`Excluir gasto ${exp.tipoGasto}`}
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      {expenseDeletingId === exp.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Trash2 className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 5 KPIs Consolidados com Somas Exatas */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="glass-card stat-card-interactive rounded-2xl p-4">
          <div className="text-xs font-medium leading-snug text-slate-400">
            Total de Unidades Físicas
          </div>
          <div className="mt-1.5 flex items-center">
            <DataOriginBadge origin="leitura_direta" detail="Soma Exata" />
          </div>
          <div className="font-tabular mt-2.5 flex items-center justify-between text-2xl font-bold text-white">
            <span>{kpis.totalUnidades.toLocaleString('pt-BR')} un.</span>
            <Boxes className="h-4 w-4 shrink-0 text-sky-400" />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {kpis.totalItens} SKUs · {kpis.vinculados}/{kpis.totalItens} no catálogo
          </p>
        </div>

        <div className="glass-card stat-card-interactive rounded-2xl p-4">
          <div className="text-xs font-medium leading-snug text-slate-400">
            Capital Investido em Estoque
          </div>
          <div className="mt-1.5 flex items-center">
            <DataOriginBadge origin="leitura_direta" detail="Estoque_Custos" />
          </div>
          <div className="font-tabular mt-2.5 flex items-center justify-between text-2xl font-bold text-sky-300">
            <span>{formatBrl(kpis.totalCustoEstoque)}</span>
            <BadgeDollarSign className="h-4 w-4 shrink-0 text-sky-400" />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Soma exata (custo unit. × unidades)
          </p>
        </div>

        <div className="glass-card stat-card-interactive rounded-2xl p-4">
          <div className="text-xs font-medium leading-snug text-slate-400">
            Valor Total de Referência de Venda
          </div>
          <div className="mt-1.5 flex items-center">
            <DataOriginBadge origin="leitura_direta" detail="Ref. Venda" />
          </div>
          <div className="font-tabular mt-2.5 flex items-center justify-between text-2xl font-bold text-slate-50">
            <span>{formatBrl(kpis.totalFaturamentoPotencial)}</span>
            <Link2 className="h-4 w-4 shrink-0 text-emerald-400" />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Potencial bruto (preço ref. × estoque)
          </p>
        </div>

        <div className="glass-card stat-card-interactive rounded-2xl p-4">
          <div className="text-xs font-medium leading-snug text-slate-400">
            Lucro Real do Estoque
          </div>
          <div className="mt-1.5 flex items-center">
            <DataOriginBadge origin="estimativa" detail="Margem Líquida" />
          </div>
          <div
            className={`font-tabular mt-2.5 flex items-center justify-between text-2xl font-bold ${
              kpis.totalLucroReal >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            <span>{formatBrl(kpis.totalLucroReal)}</span>
            <TrendingUp className="h-4 w-4 shrink-0 text-emerald-400" />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Líquido após comissão, frete e impostos
          </p>
        </div>

        <div className="glass-card stat-card-interactive rounded-2xl p-4">
          <div className="text-xs font-medium leading-snug text-slate-400">
            Canal Líder de Impulsionamento
          </div>
          <div className="mt-1.5 flex items-center">
            <DataOriginBadge origin="estimativa" detail="Termômetro BR" />
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 text-lg font-bold text-amber-300">
            <span className="truncate">{kpis.canalLider}</span>
            <Megaphone className="h-4 w-4 shrink-0 text-amber-400" />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {kpis.canalLiderQtd} SKU(s) prioritário(s)
            {thermometerUpdatedBr ? ` · Calibrado ${thermometerUpdatedBr}` : ''}
          </p>
        </div>
      </section>

      {/* Gráfico de Projeção de Margem Líquida & Rentabilidade por Categoria */}
      <section className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#334155]/70 pb-3">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-100">
              📊 Projeção de Margem Líquida & Rentabilidade por Categoria
            </h3>
            <p className="text-xs text-slate-400">
              Desempenho financeiro consolidado por categoria de produtos no estoque físico atual
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300">
            {categoryProfitInsights.length} Categoria(s) Analisada(s)
          </span>
        </div>

        {/* Gráfico Visual Comparativo: Margem Líquida (%) & Rentabilidade Projetada (R$) por Categoria */}
        {categoryProfitInsights.length > 0 && (() => {
          const topCats = categoryProfitInsights.slice(0, 8);
          const maxLucro = Math.max(
            1,
            ...topCats.map((c) => Math.abs(c.lucro))
          );
          const targetPctLine =
            profitTarget && profitTarget.tipo === 'pct'
              ? profitTarget.valor
              : 20;

          return (
            <div
              data-testid="category-margin-projection-chart"
              className="rounded-xl border border-[#334155]/80 bg-slate-950/65 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                    Rentabilidade Líquida (R$) — Na Meta
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
                    Abaixo da Meta
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-4 border-t-2 border-dashed border-sky-400" />
                    Linha da Meta ({profitTarget?.tipo === 'brl' ? formatBrl(profitTarget.valor) : `${targetPctLine}% Margem`})
                  </span>
                </div>
                <span>Exibindo top {topCats.length} categoria(s)</span>
              </div>

              <div className="space-y-2.5">
                {topCats.map((cat) => {
                  const isTargetMet = profitTarget
                    ? profitTarget.tipo === 'pct'
                      ? cat.margemPct >= profitTarget.valor
                      : cat.lucro >= profitTarget.valor
                    : cat.margemPct >= 20;
                  const profitWidthPct = Math.max(
                    4,
                    Math.min(100, (Math.max(0, cat.lucro) / maxLucro) * 100)
                  );
                  const marginWidthPct = Math.max(
                    0,
                    Math.min(100, cat.margemPct)
                  );

                  return (
                    <div
                      key={`chart-${cat.categoria}`}
                      className="grid grid-cols-1 gap-1.5 sm:grid-cols-12 sm:items-center sm:gap-3 text-xs"
                    >
                      <div className="sm:col-span-3 truncate font-semibold text-slate-200" title={cat.categoria}>
                        {cat.categoria}
                      </div>
                      <div className="sm:col-span-6 space-y-1">
                        {/* Barra Rentabilidade (R$) */}
                        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              cat.lucro < 0
                                ? 'bg-rose-500'
                                : isTargetMet
                                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                                  : 'bg-gradient-to-r from-amber-500 to-orange-400'
                            }`}
                            style={{ width: `${profitWidthPct}%` }}
                          />
                        </div>
                        {/* Barra Projeção de Margem (%) com marcador da Meta */}
                        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                          <div
                            className="h-full rounded-full bg-sky-400/90 transition-all duration-500"
                            style={{ width: `${marginWidthPct}%` }}
                          />
                          {(!profitTarget || profitTarget.tipo === 'pct') && (
                            <div
                              title={`Meta: ${targetPctLine}%`}
                              className="absolute top-0 bottom-0 w-0.5 bg-white/80"
                              style={{ left: `${Math.min(100, Math.max(0, targetPctLine))}%` }}
                            />
                          )}
                        </div>
                      </div>
                      <div className="sm:col-span-3 flex items-center justify-between sm:justify-end gap-2 font-tabular text-[11px]">
                        <span
                          className={`font-bold ${
                            cat.lucro >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {formatBrl(cat.lucro)}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-bold ${
                            isTargetMet
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {cat.margemPct.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {categoryProfitInsights.map((cat) => {
            const isTargetMet = profitTarget
              ? profitTarget.tipo === 'pct'
                ? cat.margemPct >= profitTarget.valor
                : cat.lucro >= profitTarget.valor
              : cat.margemPct >= 20;

            return (
              <div
                key={cat.categoria}
                className="rounded-xl border border-[#334155]/80 bg-slate-900/80 p-4 space-y-3 shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-display text-sm font-bold text-slate-100 truncate"
                    title={cat.categoria}
                  >
                    {cat.categoria}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold border ${
                      isTargetMet
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {isTargetMet ? '✨ Acima da Meta' : '⚠️ Abaixo da Meta'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-950/60 p-2 border border-[#334155]/50">
                    <span className="text-slate-400 block text-[10px]">SKUs / Unidades</span>
                    <strong className="text-white text-sm font-tabular">
                      {cat.count} SKU · {cat.unidades.toLocaleString('pt-BR')} un.
                    </strong>
                  </div>
                  <div className="rounded-lg bg-slate-950/60 p-2 border border-[#334155]/50">
                    <span className="text-slate-400 block text-[10px]">Capital Custo</span>
                    <strong className="text-sky-300 text-sm font-tabular">
                      {formatBrl(cat.custo)}
                    </strong>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1 border-t border-[#334155]/50">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Lucro Real Líquido:</span>
                    <strong
                      className={`font-tabular font-bold ${
                        cat.lucro >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatBrl(cat.lucro)}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Margem Líquida Média:</span>
                    <strong
                      className={`font-tabular font-bold ${
                        cat.margemPct >= 20 ? 'text-emerald-300' : 'text-sky-300'
                      }`}
                    >
                      {cat.margemPct.toFixed(1)}%
                    </strong>
                  </div>
                  {/* Barra de Margem */}
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-all duration-500 ${
                        cat.margemPct >= 25
                          ? 'bg-emerald-400'
                          : cat.margemPct >= 15
                          ? 'bg-sky-400'
                          : 'bg-amber-400'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(0, cat.margemPct))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filtros + Seleção Tudo & Exclusão em Massa */}
      <section className="glass-card space-y-3 rounded-2xl p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar por SKU, produto, categoria ou canal Ads..."
              className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/80 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={catalogFilter}
              onChange={(e) =>
                setCatalogFilter(
                  e.target.value as 'todos' | 'vinculados' | 'sem_vinculo'
                )
              }
              className="min-h-[38px] rounded-xl border border-[#334155] bg-slate-900/80 px-3 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
            >
              <option value="todos">Todos os Itens</option>
              <option value="vinculados">Cruzados c/ Catálogo Ativo</option>
              <option value="sem_vinculo">Sem Vínculo Ativo</option>
            </select>

            <select
              value={adsFilter}
              onChange={(e) =>
                setAdsFilter(e.target.value as 'todos' | AdsBoostChannel)
              }
              data-testid="ads-channel-filter"
              aria-label="Filtrar por Canal de Ads"
              className="min-h-[38px] rounded-xl border border-[#334155] bg-slate-900/80 px-3 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
            >
              <option value="todos">
                Todos os Canais Ads ({kpis.totalItens})
              </option>
              <option value="Mercado Livre Ads">
                Mercado Livre Ads ({kpis.channelCounts['Mercado Livre Ads'] || 0})
              </option>
              <option value="Shopee Ads">
                Shopee Ads ({kpis.channelCounts['Shopee Ads'] || 0})
              </option>
              <option value="Magalu Ads">
                Magalu Ads ({kpis.channelCounts['Magalu Ads'] || 0})
              </option>
              <option value="Otimizar Oferta Antes">
                Otimizar Oferta Antes (
                {kpis.channelCounts['Otimizar Oferta Antes'] || 0})
              </option>
            </select>

            <button
              type="button"
              onClick={() => setOnlyWithoutCost((prev) => !prev)}
              data-testid="filter-only-no-cost-btn"
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                onlyWithoutCost
                  ? 'border-amber-400 bg-amber-500/25 text-amber-200 ring-1 ring-amber-400 shadow-sm'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              ⚠️ Apenas Sem Custo ({semCustoCount})
            </button>
          </div>
        </div>

        {/* Filtros de Giro Diário & Dias de Cobertura */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#334155]/60 pt-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Cobertura &amp; Recompra (Vendas 30d):
          </span>
          <button
            type="button"
            onClick={() => setCoverageFilter('todos')}
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-xl border px-3 py-1 text-xs font-semibold transition ${
              coverageFilter === 'todos'
                ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                : 'border-[#334155] bg-slate-900/80 text-slate-300 hover:border-slate-500'
            }`}
          >
            Todos ({insights.length})
          </button>
          <button
            type="button"
            onClick={() =>
              setCoverageFilter((prev) => (prev === 'urgente' ? 'todos' : 'urgente'))
            }
            data-testid="filter-coverage-urgente-btn"
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-xl border px-3 py-1 text-xs font-semibold transition ${
              coverageFilter === 'urgente'
                ? 'border-rose-400 bg-rose-500/25 text-rose-200 ring-1 ring-rose-400'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
            }`}
          >
            🔴 Comprar Urgente (&lt; 7 dias) ({coverageCounts.urgente})
          </button>
          <button
            type="button"
            onClick={() =>
              setCoverageFilter((prev) => (prev === 'atencao' ? 'todos' : 'atencao'))
            }
            data-testid="filter-coverage-atencao-btn"
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-xl border px-3 py-1 text-xs font-semibold transition ${
              coverageFilter === 'atencao'
                ? 'border-amber-400 bg-amber-500/25 text-amber-200 ring-1 ring-amber-400'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
            }`}
          >
            🟡 Atenção (7 a 15 dias) ({coverageCounts.atencao})
          </button>
          <button
            type="button"
            onClick={() =>
              setCoverageFilter((prev) => (prev === 'parado' ? 'todos' : 'parado'))
            }
            data-testid="filter-coverage-parado-btn"
            className={`inline-flex min-h-[32px] items-center gap-1 rounded-xl border px-3 py-1 text-xs font-semibold transition ${
              coverageFilter === 'parado'
                ? 'border-cyan-400 bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400'
                : 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20'
            }`}
          >
            🧊 Estoque Parado (&gt; 45 dias) ({coverageCounts.parado})
          </button>
        </div>

        {/* Barra de Seleção em Massa + Limpar Toda Planilha no Topo da Lista */}
        {inventoryItems.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#334155]/70 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              {filteredInsights.length > 0 && (
                <button
                  type="button"
                  onClick={handleToggleSelectAll}
                  data-testid="select-all-inventory-btn"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/85 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-sky-400 hover:text-sky-300"
                >
                  {allFilteredSelected ? (
                    <CheckSquare className="h-3.5 w-3.5 text-sky-400" />
                  ) : (
                    <Square className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  {allFilteredSelected
                    ? '☑️ Desmarcar Todos'
                    : '☑️ Selecionar Tudo'}
                </button>
              )}

              <span className="font-tabular text-xs text-slate-400">
                {selectedIds.size > 0
                  ? `${selectedIds.size} selecionado(s)`
                  : `${filteredInsights.length} produto(s) na lista`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedIds.size > 0 && (
                <>
                  {!confirmBulkDelete ? (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClearAll(false);
                        setConfirmBulkDelete(true);
                      }}
                      disabled={bulkDeleting || clearingAll}
                      data-testid="bulk-delete-inventory-btn"
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-rose-500/45 bg-rose-500/15 px-3.5 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 disabled:opacity-50 whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      🗑️ Excluir Selecionados ({selectedIds.size})
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl border border-rose-500/50 bg-rose-950/60 px-3 py-1">
                      <span className="text-xs font-medium text-rose-200">
                        Apagar {selectedSheetRows.length} de @{usuario}?
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleBulkDeleteSelected()}
                        disabled={bulkDeleting}
                        data-testid="confirm-bulk-delete-inventory-btn"
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-bold text-slate-950 hover:bg-rose-400 disabled:opacity-50"
                      >
                        {bulkDeleting && (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        )}
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmBulkDelete(false)}
                        disabled={bulkDeleting}
                        className="rounded-lg border border-slate-600 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </>
              )}

              {!confirmClearAll ? (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmBulkDelete(false);
                    setConfirmClearAll(true);
                  }}
                  disabled={clearingAll || bulkDeleting}
                  data-testid="clear-all-costs-btn"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-500/10 px-3.5 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 disabled:opacity-50 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Excluir Toda Planilha ({inventoryItems.length})
                </button>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-rose-500/60 bg-rose-950/75 px-3 py-1">
                  <span className="text-xs font-semibold text-rose-200">
                    Excluir todos os {inventoryItems.length} custos?
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleClearAllCosts()}
                    disabled={clearingAll}
                    data-testid="confirm-clear-all-costs-btn"
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-bold text-slate-950 hover:bg-rose-400 disabled:opacity-50"
                  >
                    {clearingAll && <Loader2 className="h-3 w-3 animate-spin" />}
                    Sim, Excluir Tudo
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    disabled={clearingAll}
                    className="rounded-lg border border-slate-600 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Lista de Cards Analíticos por SKU */}
      {filteredInsights.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center">
          <Boxes className="mx-auto h-10 w-10 text-slate-500" />
          <h3 className="font-display mt-3 text-base font-semibold text-slate-200">
            {inventoryItems.length === 0
              ? 'Nenhum item na aba Estoque_Custos'
              : 'Nenhum item corresponde aos filtros atuais'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
            {inventoryItems.length === 0
              ? 'Importe sua planilha Excel (.xlsx/.xls), CSV (.csv/.tsv) ou PDF (.pdf), ou cadastre seu primeiro SKU para calcular capital em estoque, lucro real e recomendações individuais.'
              : 'Limpe a busca ou altere o filtro de catálogo/canal Ads.'}
          </p>
          {inventoryItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setCatalogFilter('todos');
                setAdsFilter('todos');
                setCoverageFilter('todos');
                setOnlyWithoutCost(false);
              }}
              className="mt-4 inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-4 text-xs font-semibold text-sky-300 hover:bg-sky-500/25"
            >
              Mostrar Todos os Canais
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredInsights.map((row) => {
            const { item } = row;
            const therm = getThermometerStyle(row.termometroNivel);
            const isSelected = selectedIds.has(item.id);

            const covEntry = coverageByItemId.get(item.id);
            const mlStockItem = covEntry?.mlStockItem;
            const matchingListing = covEntry?.matchingListing;
            const realItem = covEntry?.realItem;
            const coverageStats = covEntry?.coverage;
            const saldoML = covEntry?.saldoML ?? null;

            const isFull = mlStockItem
              ? mlStockItem.isFull
              : realItem
                ? realItem.full
                : matchingListing
                  ? matchingListing.full
                  : false;
            const fullQty = mlStockItem
              ? mlStockItem.estoqueFull
              : isFull && saldoML != null
                ? saldoML
                : 0;
            const proprioQty = mlStockItem
              ? mlStockItem.estoqueProprio
              : !isFull && saldoML != null
                ? saldoML
                : 0;
            const physicalUpSeller = item.estoqueAtual;
            const hasStockDivergence =
              saldoML != null && Math.abs(saldoML - physicalUpSeller) > 0;
            const stockAlert =
              saldoML === 0 ? 'esgotado' : saldoML != null && saldoML < 5 ? 'critico' : null;

            return (
              <article
                key={item.id}
                className={`glass-card listing-card-interactive rounded-2xl p-5 ${
                  isSelected
                    ? 'border-sky-400/70 bg-sky-500/5'
                    : 'hover:border-sky-500/40'
                }`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  {/* Checkbox + Cabeçalho SKU + Vínculo Catálogo */}
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <label className="mt-1 flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectItem(item.id)}
                        aria-label={`Selecionar ${item.titulo}`}
                        data-testid={`select-item-${item.sku}`}
                        className="h-4 w-4 cursor-pointer rounded border-slate-600 bg-slate-900 accent-sky-500"
                      />
                    </label>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-tabular rounded-md border border-[#334155] bg-slate-900/90 px-2 py-0.5 font-semibold text-slate-300">
                          {item.sku}
                        </span>
                        <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-slate-300">
                          {item.categoria}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold ${
                            row.matchedInCatalog
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {row.matchedInCatalog
                            ? 'Catálogo Ativo Vinculado'
                            : 'Sem Vínculo no Catálogo'}
                        </span>
                      </div>

                      <h3 className="text-[17px] font-bold leading-snug tracking-tight text-white line-clamp-3 break-words">
                        {item.titulo}
                      </h3>

                      {row.matchedListingTitle && (
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                          <span className="break-words">
                            Anúncio ativo: {row.matchedListingTitle}
                          </span>
                          {row.matchedListingUrl && (
                            <a
                              href={row.matchedListingUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 text-sky-400 hover:text-sky-300"
                            >
                              Ver anúncio <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Ações */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openOptimizeDrawer(row)}
                      data-testid={`optimize-offer-btn-${item.sku}`}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 whitespace-nowrap"
                    >
                      <Wand2 className="h-3.5 w-3.5 text-amber-300" />
                      Otimizar Oferta
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSendToPricing({
                          itemId: item.id,
                          sku: item.sku,
                          produto: item.titulo,
                          custoCompra: item.custoCompra,
                          pesoKg: item.pesoKg,
                          impostoPct: item.impostoPct,
                        })
                      }
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25 whitespace-nowrap"
                    >
                      Precificar Multi-Canal
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      aria-label={`Editar ${item.titulo}`}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/75 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-400"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </button>

                    {item.sheetRow && item.sheetRow >= 2 && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteItem(item)}
                        disabled={deletingRow === item.sheetRow}
                        aria-label={`Excluir ${item.titulo}`}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        {deletingRow === item.sheetRow ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        Excluir
                      </button>
                    )}
                  </div>
                </div>

                {/* Grade Métricas Financeiras + Ranqueamento + Termômetro */}
                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#334155]/70 pt-4 md:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-[#334155]/70 bg-slate-900/60 p-3">
                    <div className="text-[11px] font-medium text-slate-400">
                      Custo Exato UpSeller, Peso &amp; Saldo
                    </div>
                    <div className="font-tabular mt-1 flex flex-wrap items-center gap-1.5 text-sm font-bold">
                      <span className="text-slate-400 font-medium text-xs">Custo:</span>
                      {editingInlineItemId === item.id ? (
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-slate-400">R$</span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            autoFocus
                            value={inlineCostInput}
                            onChange={(e) => setInlineCostInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void handleSaveInlineCost(item);
                              } else if (e.key === 'Escape') {
                                setEditingInlineItemId(null);
                              }
                            }}
                            className="w-24 rounded border border-sky-400 bg-slate-900 px-1.5 py-0.5 text-xs text-white focus:outline-none"
                            placeholder="0,00"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveInlineCost(item)}
                            disabled={inlineSavingItemId === item.id}
                            title="Confirmar (Enter)"
                            className="rounded bg-emerald-500 p-1 text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                          >
                            {inlineSavingItemId === item.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Check className="h-3 w-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingInlineItemId(null)}
                            disabled={inlineSavingItemId === item.id}
                            title="Cancelar (Esc)"
                            className="rounded border border-slate-600 p-1 text-slate-400 hover:text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <span
                            className={
                              item.custoCompra > 0
                                ? 'text-emerald-300'
                                : 'text-amber-300 font-semibold text-xs'
                            }
                          >
                            {item.custoCompra > 0
                              ? formatBrl(item.custoCompra)
                              : '⚠️ Sem Custo'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingInlineItemId(item.id);
                              setInlineCostInput(
                                item.custoCompra > 0 ? String(item.custoCompra) : ''
                              );
                            }}
                            title="Editar custo rápido (✏️)"
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-sky-300 transition"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                      <span className="font-normal text-slate-300 text-xs">
                        · {item.pesoKg} kg ({Math.round(item.pesoKg * 1000)}g)
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                      <span>
                        Ref. venda:{' '}
                        <strong className="font-tabular text-slate-200">
                          {formatBrl(row.precoReferencia)}
                        </strong>
                      </span>
                      <DataOriginBadge
                        origin={row.precoReferenciaOrigem}
                        detail={row.fontesMercado?.join(' · ') || undefined}
                      />
                    </div>
                    {row.precoMercadoMedio && row.precoMercadoMedio > 0 && (
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                        <span>
                          Média BR:{' '}
                          <strong className="font-tabular text-sky-300">
                            {formatBrl(row.precoMercadoMedio)}
                          </strong>
                        </span>
                        <DataOriginBadge
                          origin={row.precoMercadoOrigem ?? 'estimativa'}
                          detail={row.fontesMercado?.join(' · ') || 'Mercado BR'}
                        />
                      </div>
                    )}

                    {/* Bloco Dedicado: Saldo Total ML + Full vs Próprio + Alertas + Divergência UpSeller */}
                    <div className="mt-2.5 rounded-lg border border-[#334155]/80 bg-slate-950/70 p-2.5 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-slate-400 font-medium">Saldo Total ML:</span>
                        {saldoML != null ? (
                          <span className="font-tabular font-bold text-slate-100">
                            <strong className="text-white text-sm">{saldoML} un.</strong>
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500 italic">Sem vínculo ML</span>
                        )}
                      </div>

                      {saldoML != null && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {isFull ? (
                            <span className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                              ⚡ Full ({fullQty} un.)
                              {proprioQty > 0 && (
                                <span className="text-slate-300 font-normal">· Próprio: {proprioQty} un.</span>
                              )}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded border border-sky-400/40 bg-sky-400/15 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                              🏢 Depósito Próprio ({proprioQty} un.)
                            </span>
                          )}

                          {stockAlert === 'esgotado' && (
                            <span className="inline-flex items-center gap-1 rounded border border-rose-500/50 bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                              🔴 Esgotado (0 un.)
                            </span>
                          )}
                          {stockAlert === 'critico' && (
                            <span className="inline-flex items-center gap-1 rounded border border-amber-500/50 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                              🟡 Estoque Crítico (&lt; 5 un.)
                            </span>
                          )}
                        </div>
                      )}

                      <div className="pt-1 border-t border-[#334155]/60 flex flex-wrap items-center justify-between gap-1 text-[11px]">
                        <span className="text-slate-400">
                          Saldo Físico (UpSeller): <strong className="text-slate-200">{physicalUpSeller} un.</strong>
                        </span>
                        {hasStockDivergence ? (
                          <span
                            className="inline-flex items-center gap-1 rounded border border-amber-500/50 bg-amber-950/60 px-1.5 py-0.5 font-bold text-amber-300"
                            title={`Divergência detectada: ML possui ${saldoML} un. enquanto UpSeller indica ${physicalUpSeller} un.`}
                          >
                            ⚠️ Divergência: ML ({saldoML} un.) vs. UpSeller ({physicalUpSeller} un.)
                          </span>
                        ) : saldoML != null ? (
                          <span className="text-emerald-400 text-[10px] font-semibold">
                            ✅ Saldo Alinhado
                          </span>
                        ) : null}
                      </div>

                      {coverageStats && coverageStats.alertaCobertura !== 'sem_dados' && (
                        <div className="pt-1.5 border-t border-[#334155]/60 space-y-1 text-[11px]">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="text-slate-400">
                              Giro Diário Real:{' '}
                              <strong className="font-tabular text-slate-200">
                                {coverageStats.giroDiarioReal.toFixed(2).replace('.', ',')} un./dia
                              </strong>{' '}
                              <span className="text-slate-500">
                                ({coverageStats.vendas30d} un. / 30d)
                              </span>
                            </span>
                            <span className="font-tabular font-semibold text-slate-200">
                              {coverageStats.diasCobertura !== null
                                ? `${coverageStats.diasCobertura.toFixed(1).replace('.', ',')} dias de cobertura`
                                : 'Sem giro 30d'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {coverageStats.alertaCobertura === 'urgente' && (
                              <span className="inline-flex items-center gap-1 rounded border border-rose-500/50 bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                                🔴 Comprar Urgente (&lt; 7 dias)
                              </span>
                            )}
                            {coverageStats.alertaCobertura === 'atencao' && (
                              <span className="inline-flex items-center gap-1 rounded border border-amber-500/50 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                                🟡 Atenção (7 a 15 dias)
                              </span>
                            )}
                            {coverageStats.alertaCobertura === 'parado' && (
                              <span className="inline-flex items-center gap-1 rounded border border-cyan-500/50 bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                                🧊 Estoque Parado (&gt; 45 dias)
                              </span>
                            )}
                            {coverageStats.alertaCobertura === 'saudavel' && (
                              <span className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                🟢 Cobertura Saudável
                              </span>
                            )}
                            {coverageStats.sugestaoRecompra30d > 0 &&
                              (coverageStats.alertaCobertura === 'urgente' ||
                                coverageStats.alertaCobertura === 'atencao') && (
                                <span className="text-[10px] font-semibold text-rose-200">
                                  Sugestão recompra (30d):{' '}
                                  <strong className="font-tabular text-white">
                                    +{coverageStats.sugestaoRecompra30d} un.
                                  </strong>
                                </span>
                              )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#334155]/70 bg-slate-900/60 p-3">
                    <div className="text-[11px] font-medium text-slate-400">
                      Lucro Real do Estoque
                    </div>
                    <div
                      className={`font-tabular mt-1 text-sm font-bold ${
                        row.lucroRealEstoque >= 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {formatBrl(row.lucroRealEstoque)}
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      Unitário: {formatBrl(row.lucroUnitarioReal)} (
                      {row.margemRealPct.toFixed(1)}% margem)
                    </div>
                    {realItem && (realItem.preco_ideal || realItem.gastos) ? (
                      <div className="mt-1.5 border-t border-[#334155]/60 pt-1.5 space-y-0.5 text-[11px] font-tabular">
                        {typeof realItem.gastos === 'number' && realItem.gastos > 0 && (
                          <div className="text-amber-300">
                            Gasto Oper. rateado: -{formatBrl(realItem.gastos)}/un.
                          </div>
                        )}
                        {typeof realItem.preco_ideal === 'number' &&
                          realItem.preco_ideal > 0 && (
                            <div className="text-sky-300 font-semibold">
                              Preço Ideal p/ Meta: {formatBrl(realItem.preco_ideal)}
                            </div>
                          )}
                      </div>
                    ) : null}
                  </div>

                  <div className="rounded-xl border border-[#334155]/70 bg-slate-900/60 p-3">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                      <span>Potencial de Ranqueamento</span>
                      <span className="font-tabular font-bold text-sky-300">
                        {row.potencialRanqueamento}/100 ({row.potencialRanqueamentoNivel})
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400"
                        style={{ width: `${row.potencialRanqueamento}%` }}
                      />
                    </div>
                    <div className="mt-1.5 text-[11px] text-slate-400">
                      Comissão {row.comissaoPct}% + Frete est.{' '}
                      {formatBrl(row.freteEstimado)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#334155]/70 bg-slate-900/60 p-3">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Flame className="h-3.5 w-3.5 text-amber-400" />
                        Termômetro de Impulsionamento
                      </span>
                      <span
                        className={`font-tabular font-bold ${therm.textClass}`}
                      >
                        {row.termometroImpulsionamento}/100 · {row.termometroNivel}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${therm.barClass}`}
                        style={{
                          width: `${row.termometroImpulsionamento}%`,
                        }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      {row.canalRecomendadoAds === 'Otimizar Oferta Antes' ? (
                        <button
                          type="button"
                          onClick={() => openOptimizeDrawer(row)}
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold transition hover:brightness-110 ${getChannelBadgeClasses(
                            row.canalRecomendadoAds
                          )}`}
                        >
                          <Wand2 className="h-3 w-3" />
                          {row.canalRecomendadoAds}
                        </button>
                      ) : (
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${getChannelBadgeClasses(
                            row.canalRecomendadoAds
                          )}`}
                        >
                          {row.canalRecomendadoAds}
                        </span>
                      )}
                    </div>
                    {row.scoresPorCanal && (
                      <div className="mt-2 grid grid-cols-3 gap-1.5 text-[10px]">
                        <div className="rounded-lg border border-amber-400/25 bg-amber-500/10 px-1.5 py-1 text-center">
                          <div className="text-amber-200/80">ML Ads</div>
                          <div className="font-tabular font-bold text-amber-300">
                            {row.scoresPorCanal.mercadolivre}
                          </div>
                        </div>
                        <div className="rounded-lg border border-orange-500/25 bg-orange-500/10 px-1.5 py-1 text-center">
                          <div className="text-orange-200/80">Shopee</div>
                          <div className="font-tabular font-bold text-orange-300">
                            {row.scoresPorCanal.shopee}
                          </div>
                        </div>
                        <div className="rounded-lg border border-sky-400/25 bg-sky-500/10 px-1.5 py-1 text-center">
                          <div className="text-sky-200/80">Magalu</div>
                          <div className="font-tabular font-bold text-sky-300">
                            {row.scoresPorCanal.magalu}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Recomendação Individualizada de Ads + Ideias de Inovação */}
                <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
                  <div className="rounded-xl border border-[#334155]/60 bg-slate-950/45 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Onde Impulsionar ({row.canalRecomendadoAds})
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-300">
                      {row.motivoCanalAds}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#334155]/60 bg-slate-950/45 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-sky-300">
                      <Lightbulb className="h-3.5 w-3.5" />
                      Ideias de Inovação de Anúncio
                    </div>
                    <ul className="mt-1 space-y-1 leading-relaxed text-slate-300">
                      {row.ideiasInovacao.map((idea, idx) => (
                        <li key={idx}>• {idea}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Gaveta / Modal Rápido Otimizar Oferta */}
      {optimizeInsight && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-end bg-black/75"
          role="dialog"
          aria-modal="true"
          aria-label="Otimizar Oferta do SKU"
        >
          <div className="glass-card flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-[#334155] p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#334155]/70 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Wand2 className="h-5 w-5 text-amber-400" />
                  <h3 className="font-display text-lg font-bold text-slate-100">
                    Otimizar Oferta · {optimizeInsight.item.sku}
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Título SEO (&lt;60 caracteres), descrição pronta para copiar e
                  preço ideal multi-plataforma calculados na hora.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOptimizeInsight(null)}
                aria-label="Fechar gaveta de otimização"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Parâmetros Pré-preenchidos do SKU */}
            <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-[#334155]/80 bg-slate-900/75 p-4 sm:grid-cols-4">
              <div className="sm:col-span-4">
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Produto / Título Base
                </label>
                <input
                  type="text"
                  value={optTituloBase}
                  onChange={(e) => setOptTituloBase(e.target.value)}
                  className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-950/80 px-3 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Custo Unit. (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={optCusto}
                  onChange={(e) => setOptCusto(e.target.value)}
                  className="font-tabular min-h-[36px] w-full rounded-xl border border-[#334155] bg-slate-950/80 px-3 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Peso (kg)
                </label>
                <input
                  type="number"
                  step="0.05"
                  value={optPeso}
                  onChange={(e) => setOptPeso(e.target.value)}
                  className="font-tabular min-h-[36px] w-full rounded-xl border border-[#334155] bg-slate-950/80 px-3 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Imposto (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={optImposto}
                  onChange={(e) => setOptImposto(e.target.value)}
                  className="font-tabular min-h-[36px] w-full rounded-xl border border-[#334155] bg-slate-950/80 px-3 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Preço Ref. (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={optPrecoAtual}
                  onChange={(e) => setOptPrecoAtual(e.target.value)}
                  className="font-tabular min-h-[36px] w-full rounded-xl border border-[#334155] bg-slate-950/80 px-3 text-xs text-slate-100"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1 sm:col-span-4">
                <button
                  type="button"
                  disabled={optLoading || optTituloBase.trim().length < 3}
                  onClick={() =>
                    void runOfferOptimization({
                      insight: optimizeInsight,
                      titulo: optTituloBase.trim(),
                      custo: parseNumeroBR(optCusto, 0),
                      peso: parseNumeroBR(optPeso, 1) || 1,
                      imposto: parseNumeroBR(optImposto, 6),
                      precoRef: parseNumeroBR(optPrecoAtual, 0),
                    })
                  }
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
                >
                  {optLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Regerar Título, Copy & Preço
                </button>

                {onSendToFactory && (
                  <button
                    type="button"
                    onClick={() => {
                      onSendToFactory({
                        produto: optTituloBase.trim() || optimizeInsight.item.titulo,
                        beneficio: `SKU: ${optimizeInsight.item.sku} | Categoria: ${optimizeInsight.item.categoria} | Peso: ${optPeso}kg | Custo: R$ ${optCusto}`,
                        url: optimizeInsight.matchedListingUrl || optimizeInsight.item.url || '',
                      });
                      setOptimizeInsight(null);
                    }}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-indigo-400/45 bg-indigo-500/15 px-3 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
                  >
                    Abrir na Fábrica de Anúncios
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onSendToPricing({
                      itemId: optimizeInsight.item.id,
                      sku: optimizeInsight.item.sku,
                      produto: optTituloBase.trim() || optimizeInsight.item.titulo,
                      custoCompra: parseNumeroBR(optCusto, optimizeInsight.item.custoCompra),
                      pesoKg: parseNumeroBR(optPeso, optimizeInsight.item.pesoKg) || optimizeInsight.item.pesoKg,
                      impostoPct: parseNumeroBR(optImposto, optimizeInsight.item.impostoPct),
                    });
                    setOptimizeInsight(null);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                >
                  <BadgeDollarSign className="h-3.5 w-3.5" />
                  Abrir em Me Ajude a Precificar
                </button>
              </div>
            </div>

            {optError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
              >
                {optError}
              </div>
            )}

            {optLoading ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-xs text-slate-400">
                <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
                <span>
                  Gerando títulos SEO, copy estratégica e simulando preço ideal no Brasil...
                </span>
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                {/* Preço Ideal por Marketplace */}
                {optPricing && (
                  <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-sm font-bold text-emerald-300">
                        Preço Ideal por Marketplace ({optPricing.melhorCanal})
                      </h4>
                      <span className="font-tabular text-xs text-slate-400">
                        Média mercado BR: {formatBrl(optPricing.precoMedioMercado)}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {optPricing.channels.map((ch) => (
                        <div
                          key={ch.canal}
                          className={`rounded-xl border p-3 text-xs ${
                            ch.recomendado
                              ? 'border-emerald-500/50 bg-emerald-500/10'
                              : 'border-[#334155]/70 bg-slate-950/60'
                          }`}
                        >
                          <div className="flex items-center justify-between font-semibold text-slate-100">
                            <span>{ch.canal}</span>
                            <span className="font-tabular text-sky-300">
                              {formatBrl(ch.precoAdequadoVenda)}
                            </span>
                          </div>
                          <div className="font-tabular mt-1 text-slate-300">
                            Lucro Líq.:{' '}
                            <strong className="text-emerald-300">
                              {formatBrl(ch.lucroLiquidoEstimado)}
                            </strong>{' '}
                            ({ch.margemLiquidaPct.toFixed(1)}%)
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            Comissão {ch.comissaoPct}% + Frete est.{' '}
                            {formatBrl(ch.custoEnvioEstimado)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Títulos SEO */}
                {optStrategy && (
                  <>
                    <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-4">
                      <h4 className="font-display text-sm font-bold text-sky-300">
                        Títulos SEO Prontos (até 60 caracteres)
                      </h4>
                      <div className="mt-3 space-y-2">
                        {optStrategy.titulos_seo.map((t, idx) => (
                          <div
                            key={t.opcao ?? idx}
                            className="flex items-center justify-between gap-3 rounded-xl border border-[#334155]/70 bg-slate-950/70 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold text-slate-100">
                                {t.titulo}
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-400">
                                Opção {t.opcao ?? idx + 1} ·{' '}
                                {t.caracteres || t.titulo.length} caracteres
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyOpt(`title-${idx}`, t.titulo)
                              }
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#334155] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-sky-400"
                            >
                              {optCopiedKey === `title-${idx}` ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-400" />
                                  Copiado
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  Copiar
                                </>
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Descrição Pronta */}
                    <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-display text-sm font-bold text-slate-100">
                          Descrição Estratégica Pronta para Copiar
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyOpt(
                              'desc',
                              optStrategy.descricao_pronta
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#334155] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-sky-400"
                        >
                          {optCopiedKey === 'desc' ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                              Copiado
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copiar Descrição
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[#334155]/70 bg-slate-950/75 p-3 font-sans text-xs leading-relaxed text-slate-200">
                        {optStrategy.descricao_pronta}
                      </pre>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Colar CSV / Planilha */}
      {pasteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Colar CSV de Estoque e Custos"
        >
          <div className="glass-card w-full max-w-xl rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-100">
                Colar Planilha CSV / Excel (Estoque_Custos)
              </h3>
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                aria-label="Fechar"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Aceita separadores ponto e vírgula (;), vírgula (,) ou tabulação do
              Excel/Google Sheets com colunas flexíveis (SKU/Código,
              Produto/Título, Custo Unitário, Peso em g/kg, Estoque, Preço de
              Venda).
            </p>
            <textarea
              rows={8}
              value={csvPasteText}
              onChange={(e) => setCsvPasteText(e.target.value)}
              placeholder={
                'SKU;Produto;Estoque;Custo Unitário;Peso (g);Preço Venda\nPET-01;Ração Golden 15kg;24;R$ 92,50;15000;R$ 159,90'
              }
              className="mt-3 w-full rounded-xl border border-[#334155] bg-slate-900/90 p-3 font-mono text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="min-h-[38px] rounded-xl border border-[#334155] px-4 text-xs font-medium text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={importingCsv || !csvPasteText.trim()}
                onClick={() => void runCsvImport(csvPasteText)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sky-500 px-4 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
              >
                {importingCsv && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Importar para Estoque_Custos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Adicionar / Editar Item de Estoque */}
      {itemModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Cadastro de Item de Estoque"
        >
          <div className="glass-card max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-100">
                {editingSheetRow
                  ? 'Editar Item em Estoque_Custos'
                  : 'Novo Item em Estoque_Custos'}
              </h3>
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                aria-label="Fechar"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">SKU</label>
                  <input
                    type="text"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    placeholder="PET-001"
                    className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-slate-400">
                    Produto / Título
                  </label>
                  <input
                    type="text"
                    required
                    value={formTitulo}
                    onChange={(e) => setFormTitulo(e.target.value)}
                    placeholder="Ex: Ração Golden Special 15kg"
                    className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Categoria
                  </label>
                  <select
                    value={formCategoria}
                    onChange={(e) => setFormCategoria(e.target.value)}
                    className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  >
                    <option value="Ração">Ração</option>
                    <option value="Brinquedo">Brinquedo</option>
                    <option value="Medicamento">Medicamento</option>
                    <option value="Vitamina">Vitamina</option>
                    <option value="Tapete Higiênico">Tapete Higiênico</option>
                    <option value="Areia & Higiene">Areia & Higiene</option>
                    <option value="Acessórios Pet">Acessórios Pet</option>
                    <option value="Outros">Outros</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Marketplace Principal
                  </label>
                  <select
                    value={formMarketplace}
                    onChange={(e) =>
                      setFormMarketplace(e.target.value as MarketplaceName)
                    }
                    className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  >
                    <option value="Mercado Livre">Mercado Livre</option>
                    <option value="Shopee">Shopee</option>
                    <option value="Magalu">Magalu</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Estoque (un.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formEstoque}
                    onChange={(e) => setFormEstoque(e.target.value)}
                    className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Custo Compra (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formCusto}
                    onChange={(e) => setFormCusto(e.target.value)}
                    className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Peso/Vol. (kg)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    value={formPeso}
                    onChange={(e) => setFormPeso(e.target.value)}
                    className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Imposto (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="35"
                    value={formImposto}
                    onChange={(e) => setFormImposto(e.target.value)}
                    className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Preço Atual / Ref. (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formPrecoAtual}
                    onChange={(e) => setFormPrecoAtual(e.target.value)}
                    className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    URL do Anúncio (.com.br opcional)
                  </label>
                  <input
                    type="url"
                    value={formUrl}
                    onChange={(e) => setFormUrl(e.target.value)}
                    placeholder="https://produto.mercadolivre.com.br/..."
                    className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="min-h-[38px] rounded-xl border border-[#334155] px-4 text-xs font-medium text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingItem}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sky-500 px-4 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
                >
                  {savingItem && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Salvar na Planilha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Confirmador Visual de Colunas (Antes de Gravar no Google Sheets) */}
      {pendingImport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar Colunas da Planilha"
        >
          <div className="glass-card max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[#334155]/70 pb-4">
              <div>
                <h3 className="font-display text-base font-bold text-slate-100">
                  Confirmador Visual de Colunas · {pendingImport.sourceLabel}
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Confira as primeiras 3 linhas da sua planilha e confirme qual
                  coluna representa o Nome do Produto, SKU, Custo Unitário (ex:
                  1.699,00), Estoque e Peso antes de salvar no Google Sheets.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                aria-label="Fechar confirmador de colunas"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Seletores Claros de Colunas */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-sky-300">
                  Nome / Título do Produto
                </label>
                <select
                  value={pendingImport.mapping.tituloCol}
                  onChange={(e) =>
                    setPendingImport((prev) =>
                      prev
                        ? {
                            ...prev,
                            mapping: {
                              ...prev.mapping,
                              tituloCol: Number(e.target.value),
                            },
                          }
                        : null
                    )
                  }
                  className="min-h-[38px] w-full rounded-xl border border-sky-500/50 bg-slate-900/90 px-3 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  <option value={-1}>
                    -- Sem título (manter título salvo pelo SKU) --
                  </option>
                  {pendingImport.table.headers.map((h, i) => (
                    <option key={i} value={i}>
                      Coluna {i + 1}: {h}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-200">
                  SKU / Código *
                </label>
                <select
                  value={pendingImport.mapping.skuCol}
                  onChange={(e) =>
                    setPendingImport((prev) =>
                      prev
                        ? {
                            ...prev,
                            mapping: {
                              ...prev.mapping,
                              skuCol: Number(e.target.value),
                            },
                          }
                        : null
                    )
                  }
                  className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/90 px-3 text-xs text-slate-100"
                >
                  <option value={-1}>Gerar SKU automático</option>
                  {pendingImport.table.headers.map((h, i) => (
                    <option key={i} value={i}>
                      Coluna {i + 1}: {h}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-emerald-300">
                  Custo Unitário (R$)
                </label>
                <select
                  value={pendingImport.mapping.custoCol}
                  onChange={(e) =>
                    setPendingImport((prev) =>
                      prev
                        ? {
                            ...prev,
                            mapping: {
                              ...prev.mapping,
                              custoCol: Number(e.target.value),
                            },
                          }
                        : null
                    )
                  }
                  className="min-h-[38px] w-full rounded-xl border border-emerald-500/40 bg-slate-900/90 px-3 text-xs text-slate-100"
                >
                  <option value={-1}>Manter salvo (ou R$ 0,00 se novo)</option>
                  {pendingImport.table.headers.map((h, i) => (
                    <option key={i} value={i}>
                      Coluna {i + 1}: {h}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Estoque (Unidades)
                </label>
                <select
                  value={pendingImport.mapping.estoqueCol}
                  onChange={(e) =>
                    setPendingImport((prev) =>
                      prev
                        ? {
                            ...prev,
                            mapping: {
                              ...prev.mapping,
                              estoqueCol: Number(e.target.value),
                            },
                          }
                        : null
                    )
                  }
                  className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/90 px-3 text-xs text-slate-100"
                >
                  <option value={-1}>Manter salvo (ou 0 un. se novo)</option>
                  {pendingImport.table.headers.map((h, i) => (
                    <option key={i} value={i}>
                      Coluna {i + 1}: {h}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Peso (g / kg)
                </label>
                <div className="flex gap-2">
                  <select
                    value={pendingImport.mapping.pesoCol}
                    onChange={(e) =>
                      setPendingImport((prev) =>
                        prev
                          ? {
                              ...prev,
                              mapping: {
                                ...prev.mapping,
                                pesoCol: Number(e.target.value),
                              },
                            }
                          : null
                      )
                    }
                    className="min-h-[38px] flex-1 rounded-xl border border-[#334155] bg-slate-900/90 px-2.5 text-xs text-slate-100"
                  >
                    <option value={-1}>Manter salvo / estimar</option>
                    {pendingImport.table.headers.map((h, i) => (
                      <option key={i} value={i}>
                        Col {i + 1}: {h}
                      </option>
                    ))}
                  </select>
                  <select
                    value={pendingImport.mapping.pesoUnitMode}
                    onChange={(e) =>
                      setPendingImport((prev) =>
                        prev
                          ? {
                              ...prev,
                              mapping: {
                                ...prev.mapping,
                                pesoUnitMode: e.target
                                  .value as InventoryWeightUnitMode,
                              },
                            }
                          : null
                      )
                    }
                    aria-label="Unidade do Peso"
                    className="min-h-[38px] rounded-xl border border-[#334155] bg-slate-900/90 px-2 text-xs text-slate-200"
                  >
                    <option value="auto">Auto</option>
                    <option value="g">Gramas (g)</option>
                    <option value="kg">Quilos (kg)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Preço Atual de Venda (R$)
                </label>
                <select
                  value={pendingImport.mapping.precoVendaCol}
                  onChange={(e) =>
                    setPendingImport((prev) =>
                      prev
                        ? {
                            ...prev,
                            mapping: {
                              ...prev.mapping,
                              precoVendaCol: Number(e.target.value),
                            },
                          }
                        : null
                    )
                  }
                  className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/90 px-3 text-xs text-slate-100"
                >
                  <option value={-1}>
                    Manter salvo / usar Termômetro BR
                  </option>
                  {pendingImport.table.headers.map((h, i) => (
                    <option key={i} value={i}>
                      Coluna {i + 1}: {h}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Canal / Loja (Marketplace)
                </label>
                <select
                  value={pendingImport.mapping.marketplaceCol}
                  onChange={(e) =>
                    setPendingImport((prev) =>
                      prev
                        ? {
                            ...prev,
                            mapping: {
                              ...prev.mapping,
                              marketplaceCol: Number(e.target.value),
                            },
                          }
                        : null
                    )
                  }
                  className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/90 px-3 text-xs text-slate-100"
                >
                  <option value={-1}>Detectar por URL / manter salvo</option>
                  {pendingImport.table.headers.map((h, i) => (
                    <option key={i} value={i}>
                      Coluna {i + 1}: {h}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  URL ou ID do Anúncio
                </label>
                <select
                  value={pendingImport.mapping.urlCol}
                  onChange={(e) =>
                    setPendingImport((prev) =>
                      prev
                        ? {
                            ...prev,
                            mapping: {
                              ...prev.mapping,
                              urlCol: Number(e.target.value),
                            },
                          }
                        : null
                    )
                  }
                  className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/90 px-3 text-xs text-slate-100"
                >
                  <option value={-1}>Não informado (manter salvo)</option>
                  {pendingImport.table.headers.map((h, i) => (
                    <option key={i} value={i}>
                      Coluna {i + 1}: {h}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Pré-visualização das 3 primeiras linhas brutas da planilha */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">
                  Pré-visualização da Planilha (3 primeiras linhas brutas ·{' '}
                  {pendingImport.table.rows.length} linha(s) detectada(s))
                </span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-[#334155] bg-slate-950/70">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#334155] bg-slate-900/90 text-[11px] text-slate-400">
                    <tr>
                      {pendingImport.table.headers.map((h, idx) => (
                        <th key={idx} className="whitespace-nowrap px-3 py-2">
                          Col {idx + 1}: {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#334155]/60 text-slate-200">
                    {pendingImport.table.rows.slice(0, 3).map((rawRow, rIdx) => (
                      <tr key={rIdx}>
                        {pendingImport.table.headers.map((_, cIdx) => (
                          <td
                            key={cIdx}
                            className="max-w-[220px] truncate px-3 py-2 text-[11px]"
                          >
                            {String(rawRow[cIdx] ?? '') || '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Prévia Interpretada ao Vivo (com parseNumeroBR) */}
            <div className="mt-4">
              <div className="mb-2 text-xs font-semibold text-emerald-300">
                Prévia Interpretada em Tempo Real (Mescla inteligente por SKU no Google Sheets)
              </div>
              {previewMappedItems.length === 0 ? (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                  Ajuste os seletores acima para enxergar os SKUs/títulos e os
                  valores em R$ interpretados.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-emerald-500/35 bg-slate-950/70">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#334155] bg-slate-900/90 text-[11px] text-slate-400">
                      <tr>
                        <th className="px-3 py-2">SKU</th>
                        <th className="px-3 py-2">Nome / Título Real</th>
                        <th className="px-3 py-2">Canal</th>
                        <th className="px-3 py-2">Custo Unit. (R$)</th>
                        <th className="px-3 py-2">Estoque (un.)</th>
                        <th className="px-3 py-2">Peso (kg)</th>
                        <th className="px-3 py-2">Preço Venda (R$)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#334155]/60 text-slate-100">
                      {previewMappedItems.map((it, idx) => (
                        <tr key={idx}>
                          <td className="font-tabular px-3 py-2 text-slate-300">
                            {it.sku}
                          </td>
                          <td className="max-w-[240px] truncate px-3 py-2 font-semibold text-white">
                            {it.providedFields?.titulo === false ? (
                              <span className="text-sky-300">
                                {it.sku} · (mantém título salvo)
                              </span>
                            ) : (
                              it.titulo
                            )}
                          </td>
                          <td className="px-3 py-2 text-slate-300">
                            {it.marketplace}
                          </td>
                          <td className="font-tabular px-3 py-2 font-semibold text-emerald-300">
                            {it.custoCompra > 0
                              ? formatBrl(it.custoCompra)
                              : 'Manter salvo'}
                          </td>
                          <td className="font-tabular px-3 py-2">
                            {it.providedFields?.estoqueAtual === false
                              ? 'Manter salvo'
                              : `${it.estoqueAtual} un.`}
                          </td>
                          <td className="font-tabular px-3 py-2">
                            {it.providedFields?.pesoKg === false
                              ? 'Manter salvo'
                              : `${it.pesoKg} kg (${Math.round(it.pesoKg * 1000)}g)`}
                          </td>
                          <td className="font-tabular px-3 py-2 text-sky-300">
                            {it.precoVendaAtual > 0
                              ? formatBrl(it.precoVendaAtual)
                              : 'Via Termômetro BR'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="min-h-[38px] rounded-xl border border-[#334155] px-4 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={
                  importingCsv ||
                  (pendingImport.mapping.tituloCol < 0 &&
                    pendingImport.mapping.skuCol < 0) ||
                  previewMappedItems.length === 0
                }
                onClick={() => void handleConfirmPendingImport()}
                data-testid="confirm-column-mapping-btn"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                {importingCsv && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirmar e Mesclar no Google Sheets ({pendingImport.table.rows.length}{' '}
                linha(s))
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Configurar Meta de Lucro da Loja (% ou R$) */}
      {profitTargetModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-profit-target-title"
        >
          <div className="glass-card max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-sky-500/30 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#334155]/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl border border-sky-500/40 bg-sky-500/15 p-2 text-sky-400">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="modal-profit-target-title"
                    className="font-display text-base font-bold text-slate-100"
                  >
                    Meta de Lucro da Operação
                  </h2>
                  <p className="text-xs text-slate-400">
                    Defina o objetivo para acompanhar a saúde do seu estoque
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfitTargetModalOpen(false)}
                aria-label="Fechar modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Seletor de Tipo */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Tipo de Meta
                </label>
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#334155] bg-slate-900/80 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setTargetFormType('pct');
                      if (targetFormType !== 'pct') setTargetFormValue('20');
                      setTargetError('');
                    }}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold transition ${
                      targetFormType === 'pct'
                        ? 'bg-sky-500 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    % Margem Líquida
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTargetFormType('brl');
                      if (targetFormType !== 'brl') setTargetFormValue('50000');
                      setTargetError('');
                    }}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold transition ${
                      targetFormType === 'brl'
                        ? 'bg-sky-500 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    R$ Lucro em Caixa
                  </button>
                </div>
              </div>

              {/* Campo de Entrada de Valor */}
              <div>
                <label
                  htmlFor="target-value-input"
                  className="mb-1.5 block text-xs font-semibold text-slate-300"
                >
                  {targetFormType === 'pct'
                    ? 'Margem Líquida Alvo (%)'
                    : 'Lucro Total Alvo (R$)'}
                </label>
                <div className="relative">
                  <input
                    id="target-value-input"
                    type="text"
                    value={targetFormValue}
                    onChange={(e) => {
                      setTargetFormValue(e.target.value);
                      setTargetError('');
                    }}
                    placeholder={targetFormType === 'pct' ? '20' : '50000'}
                    data-testid="profit-target-input"
                    className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/90 px-3.5 pr-10 text-sm font-semibold text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    {targetFormType === 'pct' ? '%' : 'BRL'}
                  </span>
                </div>
              </div>

              {/* Atalhos Rápidos de Meta */}
              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-slate-400">
                  Sugestões Rápidas:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {targetFormType === 'pct'
                    ? ['10', '15', '20', '25', '30'].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setTargetFormValue(val)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                            targetFormValue === val
                              ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                              : 'border-[#334155] bg-slate-900/60 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {val}%
                        </button>
                      ))
                    : ['10000', '25000', '50000', '100000'].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setTargetFormValue(val)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                            targetFormValue === val
                              ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                              : 'border-[#334155] bg-slate-900/60 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {formatBrl(Number(val))}
                        </button>
                      ))}
                </div>
              </div>

              {/* Dica Explicativa */}
              <div className="rounded-xl border border-[#334155]/60 bg-slate-900/50 p-3 text-xs text-slate-400 leading-relaxed">
                {targetFormType === 'pct'
                  ? 'A margem líquida é calculada sobre o faturamento potencial de referência menos taxas de comissão, frete e custos de estoque.'
                  : 'O lucro em reais representa o total líquido esperado da venda do estoque físico atual.'}
              </div>

              {targetError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {targetError}
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between gap-2 border-t border-[#334155]/70 pt-4">
              <div>
                {profitTarget && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteProfitTarget()}
                    disabled={targetSaving}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Excluir Meta
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setProfitTargetModalOpen(false)}
                  disabled={targetSaving}
                  className="min-h-[38px] rounded-xl border border-[#334155] px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveProfitTarget()}
                  disabled={targetSaving}
                  data-testid="save-profit-target-btn"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
                >
                  {targetSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  {targetSaving ? 'Salvando...' : 'Salvar Meta'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <CompositeKitBuilderModal
        open={kitBuilderOpen}
        authToken={authToken}
        selectedAccountId={selectedAccountId}
        inventoryItems={inventoryItems}
        mlItems={mlRealMetrics?.items || []}
        onClose={() => setKitBuilderOpen(false)}
        onKitSaved={({ items, message, linkedMlbId }) => {
          onInventoryUpdated(items);
          setFeedback({ type: 'ok', text: message });
          if (linkedMlbId) {
            onRefreshMlMetrics?.();
          }
        }}
      />
    </div>
  );
}
