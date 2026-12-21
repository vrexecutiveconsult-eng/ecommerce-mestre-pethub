import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  ImageOff,
  Layers,
  LayoutGrid,
  LayoutList,
  LifeBuoy,
  Lightbulb,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Store,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  calculatePricingBreakdown,
  detectBrazilMarketplaceFromUrl,
  evaluateBuyBoxMatchProfitability,
  formatBrl,
  generateListingSuggestions,
  isAllowedBrazilMarketplaceUrl,
  parseNumeroBR,
  resolveMlOfficialPermalink,
  safeFetchJson,
  type BuyBoxMatchProfitability,
  type CatalogAuditBreakdown,
  type CatalogImportMode,
  type FavoriteListingRecord,
  type InventoryCostItem,
  type ListingSuggestion,
  type MarketplaceName,
  type MonitoredListing,
  type RankingSeedCompetitor,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import {
  HourlyRankingsPanel,
  PurchaseHistorySparkline,
} from './HourlyRankingsPanel';
import {
  extractMlbIdFromText,
  mapPeriodToWindowField,
  type MlCatalogBuyBoxInfo,
  type MlCatalogBuyBoxResponse,
  type MlItemRealMetrics,
  type MlMetricsPeriodKey,
  type MlProfitDiagnosisResponse,
  type MlPromocaoRealItem,
  type MlPromocoesResponse,
  type MlRealMetricsResponse,
  type MlStockSyncItem,
  type MlStockSyncResponse,
} from '../types/mlMetrics';

export interface ListingUpdatePayload {
  sheetRow?: number;
  originalUrl: string;
  originalGrupo: string;
  tipo: 'Meu Anuncio' | 'Concorrente';
  grupoProduto: string;
  marketplace: MarketplaceName;
  url: string;
  preco: number;
  meuCusto: number;
  impostoPct: number;
  comissaoPct: number;
  taxaFixa: number;
  freteEstimado: number;
}

interface ListingsManagerViewProps {
  listings: MonitoredListing[];
  storeCompetitors: RankingSeedCompetitor[];
  favorites?: FavoriteListingRecord[];
  catalogAudits?: CatalogAuditBreakdown[];
  inventoryItems?: InventoryCostItem[];
  profitTarget?: { tipo: 'pct' | 'brl'; valor: number; atualizadoEm?: string } | null;
  hasConnectedOAuth?: boolean;
  selectedAccountId?: string;
  mlRealMetrics?: MlRealMetricsResponse | null;
  mlMetricsLoading?: boolean;
  mlMetricsRefreshing?: boolean;
  mlMetricsPeriod?: MlMetricsPeriodKey;
  onChangeMlPeriod?: (p: MlMetricsPeriodKey) => void;
  onRefreshMlMetrics?: () => void;
  onOpenInRescue?: (item: MlItemRealMetrics) => void;
  onProfitTargetUpdated?: (
    meta: { tipo: 'pct' | 'brl'; valor: number; atualizadoEm?: string } | null
  ) => void;
  authToken?: string;
  usuario?: string;
  onUpdateListing: (
    payload: ListingUpdatePayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteListing: (
    listing: MonitoredListing
  ) => Promise<{ ok: boolean; error?: string }>;
  onBulkDeleteListings?: (
    listingsToDelete: MonitoredListing[]
  ) => Promise<{ ok: boolean; deletedCount?: number; error?: string }>;
  onDeleteFavorite?: (
    fav: FavoriteListingRecord
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteCatalog?: (
    audit: CatalogAuditBreakdown
  ) => Promise<{ ok: boolean; error?: string }>;
  onOpenAddModal: (defaultMode?: CatalogImportMode) => void;
  onInventoryUpdated?: (items: InventoryCostItem[]) => void;
}

type ManagerSubTab = 'listings' | 'promocoes' | 'ranking' | 'catalogs' | 'favorites';

function ListingThumbnail({
  src,
  alt,
  sizeClass = 'h-11 w-11',
}: {
  src?: string;
  alt: string;
  sizeClass?: string;
}) {
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    setBroken(false);
  }, [src]);
  if (!src || broken) {
    return (
      <div
        className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-xl border border-[#334155] bg-slate-900/90 text-slate-500`}
        title={alt}
      >
        <ImageOff className="h-4 w-4" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setBroken(true)}
      className={`${sizeClass} shrink-0 rounded-xl border border-[#334155] bg-slate-950 object-cover`}
    />
  );
}

export function ListingsManagerView({
  listings,
  storeCompetitors,
  favorites = [],
  catalogAudits = [],
  inventoryItems = [],
  profitTarget = null,
  hasConnectedOAuth = false,
  selectedAccountId = '',
  mlRealMetrics = null,
  mlMetricsLoading = false,
  mlMetricsRefreshing = false,
  mlMetricsPeriod = '30d',
  onChangeMlPeriod,
  onRefreshMlMetrics,
  onOpenInRescue,
  onProfitTargetUpdated,
  authToken,
  usuario: _usuario,
  onUpdateListing,
  onDeleteListing,
  onBulkDeleteListings,
  onDeleteFavorite,
  onDeleteCatalog,
  onOpenAddModal,
  onInventoryUpdated,
}: ListingsManagerViewProps) {
  const [subTab, setSubTab] = useState<ManagerSubTab>('listings');
  const [showInlineRanking, setShowInlineRanking] = useState(true);
  const [promosData, setPromosData] = useState<MlPromocoesResponse | null>(null);
  const [promosLoading, setPromosLoading] = useState(false);
  const [promosError, setPromosError] = useState('');
  const [promoStatusFilter, setPromoStatusFilter] = useState<
    'todas' | 'lucrativa' | 'prejuizo' | 'ativas' | 'elegiveis' | 'sem_custo'
  >('todas');
  const [promoSearch, setPromoSearch] = useState('');

  // Modal de Diagnóstico Acionável por IA Real (POST /api/ml/diagnostico-lucro)
  const [diagnosisOpen, setDiagnosisOpen] = useState(false);
  const [diagnosisLoading, setDiagnosisLoading] = useState(false);
  const [diagnosisError, setDiagnosisError] = useState('');
  const [diagnosisTargetId, setDiagnosisTargetId] = useState('');
  const [diagnosisData, setDiagnosisData] = useState<MlProfitDiagnosisResponse | null>(
    null
  );

  const handleRunProfitDiagnosis = useCallback(
    async (params: {
      itemId: string;
      contaId?: string;
      precoPromocional?: number | null;
      promocaoNome?: string | null;
    }) => {
      if (!authToken || !params.itemId) return;
      setDiagnosisOpen(true);
      setDiagnosisLoading(true);
      setDiagnosisError('');
      setDiagnosisTargetId(params.itemId);
      setDiagnosisData(null);
      try {
        const res = await safeFetchJson<MlProfitDiagnosisResponse & { error?: string }>(
          '/api/ml/diagnostico-lucro',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
              'Accept-Language': 'pt-BR,pt;q=0.9',
            },
            body: JSON.stringify({
              itemId: params.itemId,
              contaId: params.contaId || selectedAccountId || undefined,
              precoPromocional: params.precoPromocional ?? undefined,
              promocaoNome: params.promocaoNome ?? undefined,
            }),
          }
        );
        if (!res.ok || !res.data?.ok) {
          setDiagnosisError(
            res.data?.error ||
              res.error ||
              'Não foi possível gerar o diagnóstico de lucro via IA.'
          );
          return;
        }
        setDiagnosisData(res.data);
      } catch {
        setDiagnosisError('Erro de conexão ao consultar diagnóstico acionável por IA.');
      } finally {
        setDiagnosisLoading(false);
      }
    },
    [authToken, selectedAccountId]
  );

  const fetchRealPromotions = useCallback(
    async (forceRefresh = false) => {
      if (!authToken || !hasConnectedOAuth) {
        setPromosData(null);
        return;
      }
      setPromosLoading(true);
      setPromosError('');
      try {
        const params = new URLSearchParams();
        if (
          selectedAccountId &&
          selectedAccountId !== 'todos' &&
          selectedAccountId !== 'all'
        ) {
          params.set('contaId', selectedAccountId);
        }
        if (forceRefresh) {
          params.set('force', 'true');
          params.set('refresh', '1');
        }
        const qs = params.toString();
        const res = await safeFetchJson<MlPromocoesResponse & { error?: string }>(
          `/api/ml/promocoes${qs ? `?${qs}` : ''}`,
          {
            headers: {
              Authorization: `Bearer ${authToken}`,
              'Accept-Language': 'pt-BR,pt;q=0.9',
            },
          }
        );
        if (!res.ok || !res.data?.ok) {
          setPromosError(
            res.data?.error ||
              res.error ||
              'Não foi possível carregar as promoções reais do Mercado Livre.'
          );
          return;
        }
        setPromosData(res.data);
      } catch {
        setPromosError('Erro de conexão ao consultar promoções oficiais no Mercado Livre.');
      } finally {
        setPromosLoading(false);
      }
    },
    [authToken, hasConnectedOAuth, selectedAccountId]
  );

  useEffect(() => {
    if (hasConnectedOAuth && authToken) {
      void fetchRealPromotions(false);
    } else {
      setPromosData(null);
    }
  }, [fetchRealPromotions, hasConnectedOAuth, authToken]);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [tipoFilter, setTipoFilter] = useState<'Todos' | 'Meu Anuncio' | 'Concorrente'>(
    'Todos'
  );
  const [editingListing, setEditingListing] = useState<MonitoredListing | null>(
    null
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteCatalogKey, setConfirmDeleteCatalogKey] = useState<string | null>(
    null
  );
  const [busyCatalogKey, setBusyCatalogKey] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  // Campos do modal de edição
  const [editTipo, setEditTipo] = useState<'Meu Anuncio' | 'Concorrente'>('Meu Anuncio');
  const [editGrupo, setEditGrupo] = useState('');
  const [editMarketplace, setEditMarketplace] =
    useState<MarketplaceName>('Mercado Livre');
  const [editUrl, setEditUrl] = useState('');
  const [editPreco, setEditPreco] = useState(0);
  const [editCusto, setEditCusto] = useState(0);
  const [editImposto, setEditImposto] = useState(6);
  const [editComissao, setEditComissao] = useState(12);
  const [editTaxaFixa, setEditTaxaFixa] = useState(0);
  const [editFrete, setEditFrete] = useState(15);
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const suggestions = useMemo(
    () => generateListingSuggestions(listings, storeCompetitors),
    [listings, storeCompetitors]
  );

  const [promoFilter, setPromoFilter] = useState<'all' | 'valid_promo'>('all');
  const [buyBoxFilter, setBuyBoxFilter] = useState<'all' | 'losing' | 'winning'>('all');
  const [onlyWithoutCost, setOnlyWithoutCost] = useState(false);
  const [selectedListingIds, setSelectedListingIds] = useState<Set<string>>(new Set());
  const [confirmBulkDeleteListings, setConfirmBulkDeleteListings] = useState(false);
  const [deletingBulkListings, setDeletingBulkListings] = useState(false);

  // Monitor de Buy Box / Catálogo (GET /api/ml/buy-box -> /products/{catalog_product_id}/items)
  const [buyBoxData, setBuyBoxData] = useState<MlCatalogBuyBoxResponse | null>(null);
  const [buyBoxLoading, setBuyBoxLoading] = useState(false);
  const [buyBoxError, setBuyBoxError] = useState('');

  const fetchBuyBoxStatus = useCallback(
    async (forceRefresh = false) => {
      if (!authToken || !hasConnectedOAuth) return;
      setBuyBoxLoading(true);
      setBuyBoxError('');
      try {
        const params = new URLSearchParams();
        if (selectedAccountId && selectedAccountId !== 'all') {
          params.set('contaId', selectedAccountId);
        }
        if (forceRefresh) {
          params.set('force', 'true');
          params.set('refresh', '1');
        }
        const qs = params.toString();
        const res = await safeFetchJson<MlCatalogBuyBoxResponse & { error?: string }>(
          `/api/ml/buy-box${qs ? `?${qs}` : ''}`,
          {
            headers: {
              Authorization: `Bearer ${authToken}`,
              'Accept-Language': 'pt-BR,pt;q=0.9',
            },
          }
        );
        if (res.ok && res.data?.ok) {
          setBuyBoxData(res.data);
          if (forceRefresh) {
            setActionFeedback({
              type: 'ok',
              text: `Monitor de Buy Box atualizado (${res.data.totalCatalogActive} anúncios de catálogo: ${res.data.totalWinning} ganhando · ${res.data.totalLosing} perdendo).`,
            });
          }
        } else {
          const msg =
            res.data?.error ||
            res.error ||
            'Não foi possível consultar o status de Buy Box no Mercado Livre.';
          setBuyBoxError(msg);
          if (forceRefresh) {
            setActionFeedback({ type: 'error', text: msg });
          }
        }
      } catch {
        const msg = 'Erro de conexão ao consultar Monitor de Buy Box no Mercado Livre.';
        setBuyBoxError(msg);
        if (forceRefresh) {
          setActionFeedback({ type: 'error', text: msg });
        }
      } finally {
        setBuyBoxLoading(false);
      }
    },
    [authToken, hasConnectedOAuth, selectedAccountId]
  );

  useEffect(() => {
    if (hasConnectedOAuth && authToken) {
      void fetchBuyBoxStatus(false);
    } else {
      setBuyBoxData(null);
      setBuyBoxError('');
    }
  }, [fetchBuyBoxStatus, hasConnectedOAuth, authToken]);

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

  const handleSyncMlStock = useCallback(async () => {
    if (!authToken) return;
    setSyncingMlStock(true);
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
        setActionFeedback({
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
      if (Array.isArray(payload.items) && onInventoryUpdated) {
        onInventoryUpdated(payload.items as InventoryCostItem[]);
      }
      if (onRefreshMlMetrics) {
        onRefreshMlMetrics();
      }

      setActionFeedback({
        type: 'ok',
        text:
          payload.message ||
          `Estoque sincronizado diretamente do Mercado Livre: ${payload.totalSincronizados} anúncios atualizados (${payload.totalEstoqueML} un. totais: ${payload.totalEstoqueFull} Full / ${payload.totalEstoqueProprio} Próprio).`,
      });
    } catch (err) {
      setActionFeedback({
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

  // Edição inline de custo com lápis (✏️) em Meus Anúncios e Promoções
  const [editingCostListingId, setEditingCostListingId] = useState<string | null>(null);
  const [inlineCostValue, setInlineCostValue] = useState<string>('');
  const [inlineCostSavingId, setInlineCostSavingId] = useState<string | null>(null);
  const [editingPromoCostId, setEditingPromoCostId] = useState<string | null>(null);
  const [promoInlineCostValue, setPromoInlineCostValue] = useState<string>('');
  const [promoInlineCostSavingId, setPromoInlineCostSavingId] = useState<string | null>(null);

  // Modal Meta de Lucro (%) ou (R$)
  const [profitTargetModalOpen, setProfitTargetModalOpen] = useState(false);
  const [targetFormType, setTargetFormType] = useState<'pct' | 'brl'>('pct');
  const [targetFormValue, setTargetFormValue] = useState('20');
  const [targetSaving, setTargetSaving] = useState(false);
  const [targetError, setTargetError] = useState('');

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
        onProfitTargetUpdated?.(res.data.meta);
        setProfitTargetModalOpen(false);
        setActionFeedback({
          type: 'ok',
          text: `Meta de Lucro configurada: ${
            targetFormType === 'pct'
              ? `${parsed.toLocaleString('pt-BR')}%`
              : formatBrl(parsed)
          }.`,
        });
      } else {
        setTargetError(res.data?.error || res.error || 'Falha ao salvar meta de lucro.');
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
        onProfitTargetUpdated?.(null);
        setProfitTargetModalOpen(false);
        setActionFeedback({
          type: 'ok',
          text: 'Meta de Lucro removida com sucesso.',
        });
      } else {
        setTargetError(res.data?.error || res.error || 'Falha ao excluir meta.');
      }
    } catch (err) {
      setTargetError(err instanceof Error ? err.message : 'Erro ao excluir meta.');
    } finally {
      setTargetSaving(false);
    }
  };

  const handleSaveInlineListingCost = async (
    item: (typeof listingsWithPromoAnalysis)[0]
  ) => {
    const parsedCost = parseNumeroBR(inlineCostValue, 0);
    setInlineCostSavingId(item.id);
    try {
      const mlbId = extractMlbIdFromText(item.url) || extractMlbIdFromText(item.id);
      const targetSku = item.sellerSku || item.grupoProduto || mlbId || item.id;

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
          sku: targetSku,
          titulo: item.titulo || item.grupoProduto,
          custoCompra: parsedCost,
          custoMedio: parsedCost,
          contaId: selectedAccountId,
          url: item.url,
          mlbId,
          estoqueAtual: item.estoqueAtual,
          precoVendaAtual: item.preco,
          marketplace: item.marketplace,
        }),
      });

      const data = res.data || {};
      if (!res.ok || !data.ok) {
        setActionFeedback({
          type: 'error',
          text:
            data.error ||
            res.error ||
            `Não foi possível salvar o custo de "${item.titulo || targetSku}".`,
        });
        return;
      }

      const updateRes = await onUpdateListing({
        sheetRow: item.sheetRow,
        originalUrl: item.url,
        originalGrupo: item.grupoProduto,
        tipo: item.tipo,
        grupoProduto: item.grupoProduto,
        marketplace: item.marketplace,
        url: item.url,
        preco: item.preco,
        meuCusto: parsedCost,
        impostoPct: item.impostoPct,
        comissaoPct: item.comissaoPct,
        taxaFixa: item.taxaFixa ?? 0,
        freteEstimado: item.freteEstimado ?? 0,
      });

      if (!updateRes.ok) {
        setActionFeedback({
          type: 'error',
          text:
            updateRes.error ||
            `Custo enviado, mas falhou ao atualizar o anúncio "${item.titulo || targetSku}".`,
        });
        return;
      }

      if (Array.isArray(data.items)) {
        onInventoryUpdated?.(data.items);
      }

      setEditingCostListingId(null);
      setActionFeedback({
        type: 'ok',
        text: `Custo do anúncio "${item.titulo || targetSku}" salvo como R$ ${parsedCost.toFixed(2)} e recalculado na hora!`,
      });
    } catch {
      setActionFeedback({
        type: 'error',
        text: 'Erro de conexão ao salvar custo do anúncio.',
      });
    } finally {
      setInlineCostSavingId(null);
    }
  };

  const handleSavePromoInlineCost = async (promo: MlPromocaoRealItem) => {
    const parsedCost = parseNumeroBR(promoInlineCostValue, 0);
    setPromoInlineCostSavingId(promo.itemId);
    try {
      const mlbId = promo.itemId;
      const targetSku = promo.sellerSku || promo.SELLER_SKU || mlbId;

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
          sku: targetSku,
          titulo: promo.titulo || promo.title,
          custoCompra: parsedCost,
          custoMedio: parsedCost,
          contaId: selectedAccountId,
          url: promo.permalink || promo.url,
          mlbId,
          precoVendaAtual: promo.deal_price || promo.preco_atual,
          marketplace: 'Mercado Livre',
        }),
      });

      const data = res.data || {};
      if (!res.ok || !data.ok) {
        setActionFeedback({
          type: 'error',
          text:
            data.error ||
            res.error ||
            `Não foi possível salvar o custo de "${promo.titulo || promo.title || targetSku}".`,
        });
        return;
      }

      if (Array.isArray(data.items)) {
        onInventoryUpdated?.(data.items);
      }

      setEditingPromoCostId(null);
      setActionFeedback({
        type: 'ok',
        text: `Custo de "${promo.titulo || promo.title || targetSku}" salvo como R$ ${parsedCost.toFixed(2)} e recalculado na hora!`,
      });
      void fetchRealPromotions(true);
    } catch {
      setActionFeedback({
        type: 'error',
        text: 'Erro de conexão ao salvar custo da promoção.',
      });
    } finally {
      setPromoInlineCostSavingId(null);
    }
  };

  const filteredListings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return listings.filter((item) => {
      if (tipoFilter !== 'Todos' && item.tipo !== tipoFilter) return false;
      if (!q) return true;
      const sku = String(item.sellerSku || item.grupoProduto || '').toLowerCase();
      const grupo = String(item.grupoProduto || '').toLowerCase();
      const id = String(item.id || '').toLowerCase();
      const titulo = String(item.titulo || '').toLowerCase();
      const mkt = String(item.marketplace || '').toLowerCase();
      const url = String(item.url || '').toLowerCase();
      const vendedor = String(item.vendedor || '').toLowerCase();
      return (
        sku.includes(q) ||
        grupo.includes(q) ||
        id.includes(q) ||
        titulo.includes(q) ||
        mkt.includes(q) ||
        url.includes(q) ||
        vendedor.includes(q)
      );
    });
  }, [listings, searchTerm, tipoFilter]);

  const realItemLookup = useMemo(() => {
    const byId = new Map<string, MlItemRealMetrics>();
    const bySku = new Map<string, MlItemRealMetrics>();
    for (const r of mlRealMetrics?.items || []) {
      if (r.itemId) byId.set(r.itemId.toUpperCase(), r);
      if (r.sellerSku) bySku.set(r.sellerSku.trim().toUpperCase(), r);
    }
    return { byId, bySku };
  }, [mlRealMetrics]);

  const periodWinKey = mapPeriodToWindowField(mlMetricsPeriod);

  const listingsWithPromoAnalysis = useMemo(() => {
    return filteredListings.map((item) => {
      const skuCandidate = String(item.sellerSku || item.grupoProduto || '')
        .trim()
        .toLowerCase();
      const matchingInv = inventoryItems.find((inv) => {
        const invSku = inv.sku.trim().toLowerCase();
        const invTit = inv.titulo.trim().toLowerCase();
        return Boolean(
          (skuCandidate && invSku && invSku === skuCandidate) ||
            (item.titulo && invTit && invTit === item.titulo.trim().toLowerCase())
        );
      });
      const mlbFromItem =
        extractMlbIdFromText(item.url) || extractMlbIdFromText(item.id);
      const realMatch =
        item.tipo === 'Meu Anuncio'
          ? (mlbFromItem ? realItemLookup.byId.get(mlbFromItem) : undefined) ||
            (item.sellerSku
              ? realItemLookup.bySku.get(item.sellerSku.trim().toUpperCase())
              : undefined) ||
            null
          : null;
      const custo =
        matchingInv && matchingInv.custoCompra > 0
          ? matchingInv.custoCompra
          : item.meuCusto;
      const imposto =
        matchingInv && matchingInv.impostoPct >= 0
          ? matchingInv.impostoPct
          : item.impostoPct;
      const comissao = item.comissaoPct > 0 ? item.comissaoPct : 12;
      const taxaFixa = item.taxaFixa ?? (item.preco > 0 && item.preco < 79 ? 6 : 0);
      const frete = item.freteEstimado ?? (item.preco >= 79 ? 18.5 : 0);

      const currentBreakdown = calculatePricingBreakdown({
        precoVenda: item.preco,
        meuCusto: custo,
        impostoPct: imposto,
        comissaoPct: comissao,
        taxaFixa,
        freteEstimado: frete,
      });

      const promoPrice =
        item.precoPromocional && Number(item.precoPromocional) > 0
          ? Number(item.precoPromocional)
          : item.preco;
      const promoBreakdown = calculatePricingBreakdown({
        precoVenda: promoPrice,
        meuCusto: custo,
        impostoPct: imposto,
        comissaoPct: comissao,
        taxaFixa: promoPrice > 0 && promoPrice < 79 && item.taxaFixa === undefined ? 6 : taxaFixa,
        freteEstimado: frete,
      });

      const promoStatus = String(item.promocaoStatus || '').trim().toLowerCase();
      const hasPromo = Boolean(
        promoStatus && promoStatus !== 'none' && promoStatus !== 'nenhuma'
      );
      const isActivePromo =
        hasPromo && (promoStatus === 'started' || promoStatus === 'ativa');
      const isEligiblePromo =
        hasPromo &&
        (promoStatus === 'candidate' ||
          promoStatus === 'pending' ||
          promoStatus === 'elegível' ||
          promoStatus === 'elegivel');

      const targetValue = profitTarget ? profitTarget.valor : 15;
      const currentTargetMet = profitTarget
        ? profitTarget.tipo === 'pct'
          ? currentBreakdown.margemPct >= targetValue
          : currentBreakdown.lucroLiquido >= targetValue
        : currentBreakdown.margemPct >= 15;
      const promoTargetMet = profitTarget
        ? profitTarget.tipo === 'pct'
          ? promoBreakdown.margemPct >= targetValue
          : promoBreakdown.lucroLiquido >= targetValue
        : promoBreakdown.margemPct >= 15;

      const isPromoValid = promoBreakdown.lucroLiquido > 0 && promoTargetMet;

      const mlbClean = (mlbFromItem || item.id || '').toUpperCase();
      const mlStock =
        (mlbClean ? mlStockLookup.get(mlbClean) : undefined) ||
        (item.sellerSku ? mlStockLookup.get(item.sellerSku.trim().toLowerCase()) : undefined);

      const saldoTotalML = mlStock ? mlStock.estoqueTotal : item.estoqueAtual;
      const isFullStock = mlStock ? mlStock.isFull : item.full;
      const saldoFull = mlStock ? mlStock.estoqueFull : (isFullStock ? saldoTotalML : 0);
      const saldoProprio = mlStock ? mlStock.estoqueProprio : (!isFullStock ? saldoTotalML : 0);
      const alertaEstoque = mlStock
        ? mlStock.alertaEstoque
        : saldoTotalML === 0
          ? 'esgotado'
          : saldoTotalML < 5
            ? 'critico'
            : 'normal';
      const upSellerStock = matchingInv ? matchingInv.estoqueAtual : null;
      const temDivergencia =
        matchingInv != null &&
        item.tipo === 'Meu Anuncio' &&
        Math.abs(saldoTotalML - matchingInv.estoqueAtual) > 0;
      const divergenciaQtd =
        matchingInv != null ? saldoTotalML - matchingInv.estoqueAtual : 0;

      const buyBoxInfo: MlCatalogBuyBoxInfo | null =
        item.tipo === 'Meu Anuncio' && mlbClean
          ? buyBoxData?.byItemId?.[mlbClean] ?? null
          : null;
      const buyBoxMatchProfit: BuyBoxMatchProfitability | null =
        buyBoxInfo &&
        buyBoxInfo.status === 'perdendo' &&
        buyBoxInfo.leaderPrice > 0
          ? evaluateBuyBoxMatchProfitability({
              leaderPrice: buyBoxInfo.leaderPrice,
              meuCusto: custo,
              impostoPct: imposto,
              comissaoPct: comissao,
              taxaFixaAtual: taxaFixa,
              freteEstimadoAtual: frete,
              profitTarget,
            })
          : null;

      return {
        ...item,
        resolvedCusto: custo,
        matchedCostFromUpSeller: Boolean(matchingInv && matchingInv.custoCompra > 0),
        currentBreakdown,
        promoBreakdown,
        hasPromo,
        isActivePromo,
        isEligiblePromo,
        currentTargetMet,
        promoTargetMet,
        isPromoValid,
        originalPrice: Number(item.originalPrice) || item.preco,
        precoPromocional: promoPrice,
        promocaoNome: String(item.promocaoNome || ''),
        descontoPct: Number(item.descontoPct) || 0,
        realMetrics: realMatch,
        saldoTotalML,
        saldoFull,
        saldoProprio,
        isFullStock,
        alertaEstoque,
        upSellerStock,
        temDivergencia,
        divergenciaQtd,
        buyBoxInfo,
        buyBoxMatchProfit,
      };
    });
  }, [filteredListings, inventoryItems, profitTarget, realItemLookup, mlStockLookup, buyBoxData]);

  const semCustoListingsCount = useMemo(() => {
    return listingsWithPromoAnalysis.filter(
      (l) => l.tipo === 'Meu Anuncio' && (!l.resolvedCusto || l.resolvedCusto <= 0)
    ).length;
  }, [listingsWithPromoAnalysis]);

  const buyBoxCounts = useMemo(() => {
    let winning = 0;
    let losing = 0;
    for (const l of listingsWithPromoAnalysis) {
      if (l.buyBoxInfo?.status === 'ganhando') winning++;
      else if (l.buyBoxInfo?.status === 'perdendo') losing++;
    }
    return { winning, losing };
  }, [listingsWithPromoAnalysis]);

  const finalFilteredListings = useMemo(() => {
    let result = listingsWithPromoAnalysis;
    if (promoFilter === 'valid_promo') {
      result = result.filter(
        (l) => (l.isActivePromo || l.isEligiblePromo) && l.isPromoValid
      );
    }
    if (buyBoxFilter === 'losing') {
      result = result.filter((l) => l.buyBoxInfo?.status === 'perdendo');
    } else if (buyBoxFilter === 'winning') {
      result = result.filter((l) => l.buyBoxInfo?.status === 'ganhando');
    }
    if (onlyWithoutCost) {
      result = result.filter(
        (l) => l.tipo === 'Meu Anuncio' && (!l.resolvedCusto || l.resolvedCusto <= 0)
      );
    }
    return result;
  }, [listingsWithPromoAnalysis, promoFilter, buyBoxFilter, onlyWithoutCost]);

  const allVisibleSelected =
    finalFilteredListings.length > 0 &&
    finalFilteredListings.every((l) => selectedListingIds.has(l.id));

  const toggleSelectAllVisible = () => {
    setConfirmBulkDeleteListings(false);
    if (allVisibleSelected) {
      setSelectedListingIds((prev) => {
        const next = new Set(prev);
        for (const l of finalFilteredListings) next.delete(l.id);
        return next;
      });
    } else {
      setSelectedListingIds((prev) => {
        const next = new Set(prev);
        for (const l of finalFilteredListings) next.add(l.id);
        return next;
      });
    }
  };

  const toggleSelectListing = (id: string) => {
    setConfirmBulkDeleteListings(false);
    setSelectedListingIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkDeleteListings = async () => {
    if (selectedListingIds.size === 0) return;
    const targets = listings.filter((l) => selectedListingIds.has(l.id));
    if (targets.length === 0) return;
    setDeletingBulkListings(true);

    if (onBulkDeleteListings) {
      const res = await onBulkDeleteListings(targets);
      setDeletingBulkListings(false);
      setConfirmBulkDeleteListings(false);
      if (!res.ok) {
        setActionFeedback({
          type: 'error',
          text: res.error || 'Erro ao excluir anúncios selecionados.',
        });
        return;
      }
      setSelectedListingIds(new Set());
      setActionFeedback({
        type: 'ok',
        text: `${res.deletedCount ?? targets.length} anúncio(s) excluído(s) em massa com sucesso.`,
      });
      return;
    }

    let successCount = 0;
    for (const listing of targets) {
      const res = await onDeleteListing(listing);
      if (res.ok) successCount++;
    }
    setDeletingBulkListings(false);
    setConfirmBulkDeleteListings(false);
    setSelectedListingIds(new Set());
    setActionFeedback({
      type: 'ok',
      text: `${successCount} anúncio(s) excluído(s) com sucesso.`,
    });
  };

  const openEditModal = (
    listing: MonitoredListing,
    suggestedPriceOverride?: number
  ) => {
    setEditingListing(listing);
    setEditTipo(listing.tipo);
    setEditGrupo(listing.grupoProduto);
    setEditMarketplace(listing.marketplace);
    setEditUrl(listing.url);
    setEditPreco(
      suggestedPriceOverride !== undefined ? suggestedPriceOverride : listing.preco
    );
    setEditCusto(listing.meuCusto);
    setEditImposto(listing.impostoPct);
    setEditComissao(listing.comissaoPct);
    setEditTaxaFixa(listing.taxaFixa);
    setEditFrete(listing.freteEstimado);
    setEditError('');
  };

  const handleApplySuggestion = (sug: ListingSuggestion) => {
    const target = listings.find((l) => l.id === sug.listingId);
    if (!target) return;
    openEditModal(target, sug.precoSugerido);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingListing) return;

    const cleanGrupo = editGrupo.trim();
    const cleanUrl = editUrl.trim();
    if (!cleanGrupo) {
      setEditError('Informe o Grupo de Produto.');
      return;
    }
    if (!isAllowedBrazilMarketplaceUrl(cleanUrl)) {
      setEditError(
        'URL bloqueada: informe um link válido do Brasil (.com.br — Mercado Livre, Shopee ou Magalu).'
      );
      return;
    }

    const detectedMkt =
      detectBrazilMarketplaceFromUrl(cleanUrl) ?? editMarketplace;

    setSavingEdit(true);
    setEditError('');
    const result = await onUpdateListing({
      sheetRow: editingListing.sheetRow,
      originalUrl: editingListing.url,
      originalGrupo: editingListing.grupoProduto,
      tipo: editTipo,
      grupoProduto: cleanGrupo,
      marketplace: detectedMkt,
      url: cleanUrl,
      preco: Number(editPreco) || 0,
      meuCusto: editTipo === 'Meu Anuncio' ? Number(editCusto) || 0 : 0,
      impostoPct: Number(editImposto) || 0,
      comissaoPct: Number(editComissao) || 0,
      taxaFixa: Number(editTaxaFixa) || 0,
      freteEstimado: Number(editFrete) || 0,
    });
    setSavingEdit(false);

    if (!result.ok) {
      setEditError(result.error || 'Erro ao salvar alterações na base de dados.');
      return;
    }

    setEditingListing(null);
    setActionFeedback({
      type: 'ok',
      text: `Anúncio "${cleanGrupo}" atualizado com sucesso.`,
    });
  };

  const handleConfirmDelete = async (listing: MonitoredListing) => {
    setBusyId(listing.id);
    const result = await onDeleteListing(listing);
    setBusyId(null);
    setConfirmDeleteId(null);

    if (!result.ok) {
      setActionFeedback({
        type: 'error',
        text: result.error || 'Não foi possível excluir o anúncio.',
      });
      return;
    }

    setActionFeedback({
      type: 'ok',
      text: `Anúncio "${listing.grupoProduto}" removido em tempo real.`,
    });
  };

  const handleConfirmDeleteCatalog = async (
    audit: CatalogAuditBreakdown,
    catKey: string
  ) => {
    if (!onDeleteCatalog) return;
    setBusyCatalogKey(catKey);
    const result = await onDeleteCatalog(audit);
    setBusyCatalogKey(null);
    setConfirmDeleteCatalogKey(null);

    if (!result.ok) {
      setActionFeedback({
        type: 'error',
        text:
          result.error ||
          `Não foi possível remover o catálogo "${audit.storeName}".`,
      });
      return;
    }

    setActionFeedback({
      type: 'ok',
      text: `Catálogo "${audit.storeName}" (${audit.totalItens} itens) excluído com sucesso.`,
    });
  };

  return (
    <section
      aria-label="Gestão Completa dos Meus Anúncios"
      className="space-y-5"
    >
      {actionFeedback && (
        <div
          role={actionFeedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-xs ${
            actionFeedback.type === 'error'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          <span>{actionFeedback.text}</span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            aria-label="Fechar aviso"
            className="rounded-lg p-1 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
        <div
          role="tablist"
          aria-label="Seções de gestão de anúncios e catálogos"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'listings'}
            onClick={() => setSubTab('listings')}
            data-testid="manager-tab-listings"
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              subTab === 'listings'
                ? 'bg-sky-500 text-slate-950'
                : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-sky-400/60 hover:text-white'
            }`}
          >
            <Store className="h-3.5 w-3.5" />
            Anúncios Monitorados ({listings.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'promocoes'}
            onClick={() => setSubTab('promocoes')}
            data-testid="manager-tab-promocoes"
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              subTab === 'promocoes'
                ? 'bg-amber-400 text-slate-950'
                : 'border border-amber-500/40 bg-amber-500/10 text-amber-300 hover:border-amber-400 hover:text-white'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Promoções Reais ({promosData?.promocoes.length ?? 0})
          </button>

          {hasConnectedOAuth && (
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'ranking'}
              onClick={() => setSubTab('ranking')}
              data-testid="manager-tab-ranking"
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                subTab === 'ranking'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400 hover:text-white'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" />
              Ranking Horário (1h) ({mlRealMetrics?.items.length ?? 0})
            </button>
          )}

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'catalogs'}
            onClick={() => setSubTab('catalogs')}
            data-testid="manager-tab-catalogs"
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              subTab === 'catalogs'
                ? 'bg-sky-500 text-slate-950'
                : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-sky-400/60 hover:text-white'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Catálogos Importados ({catalogAudits.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'favorites'}
            onClick={() => setSubTab('favorites')}
            data-testid="manager-tab-favorites"
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              subTab === 'favorites'
                ? 'bg-sky-500 text-slate-950'
                : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-sky-400/60 hover:text-white'
            }`}
          >
            <Star className="h-3.5 w-3.5" />
            ⭐ Favoritos ({favorites.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasConnectedOAuth && (
            <button
              type="button"
              onClick={() => void handleSyncMlStock()}
              disabled={syncingMlStock}
              data-testid="sync-ml-stock-manager-btn"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-60 whitespace-nowrap shrink-0 shadow-sm"
              title="Sincronizar saldo de estoque direto da API oficial do Mercado Livre (Full vs. Próprio)"
            >
              {syncingMlStock ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-300" />
              ) : (
                <span>📦</span>
              )}
              <span>Sincronizar Estoque ML</span>
              <span className="inline-flex items-center rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-500/30">
                🟢 Leitura Direta
              </span>
              {lastStockSyncTime && (
                <span className="hidden sm:inline font-mono text-[10px] text-emerald-300/80">
                  ({lastStockSyncTime})
                </span>
              )}
            </button>
          )}
          {!hasConnectedOAuth && (
            <button
              type="button"
              onClick={() => onOpenAddModal('meu_cust_id')}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20 whitespace-nowrap shrink-0"
            >
              + Importar Loja por Link
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenAddModal('meu_catalogo')}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 whitespace-nowrap shrink-0"
          >
            + Meu Catálogo Geral
          </button>
          <button
            type="button"
            onClick={() => onOpenAddModal('catalogo_concorrente')}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20 whitespace-nowrap shrink-0"
          >
            + Catálogo do Concorrente
          </button>
        </div>
      </div>

      {subTab === 'promocoes' && (() => {
        const allPromos: MlPromocaoRealItem[] = promosData?.promocoes || [];
        const qPromo = promoSearch.trim().toLowerCase();
        const visiblePromos = allPromos.filter((p) => {
          const isPrejuizoOuAbaixo =
            Boolean(p.em_prejuizo) || p.classificacao === 'prejuizo';
          if (promoStatusFilter === 'lucrativa' && (p.classificacao !== 'lucrativa' || p.em_prejuizo)) return false;
          if (promoStatusFilter === 'prejuizo' && !isPrejuizoOuAbaixo) return false;
          if (promoStatusFilter === 'ativas' && p.status !== 'started') return false;
          if (promoStatusFilter === 'elegiveis' && p.status === 'started') return false;
          if (promoStatusFilter === 'sem_custo' && p.status_custo !== 'Sem Custo') return false;
          if (!qPromo) return true;
          return (
            p.titulo.toLowerCase().includes(qPromo) ||
            p.sellerSku.toLowerCase().includes(qPromo) ||
            p.itemId.toLowerCase().includes(qPromo) ||
            p.promocaoNome.toLowerCase().includes(qPromo)
          );
        });

        const totalAtivas = promosData?.resumo?.totalAtivas ?? allPromos.filter((p) => p.status === 'started').length;
        const totalElegiveis = promosData?.resumo?.totalElegiveis ?? allPromos.filter((p) => p.status !== 'started').length;
        const totalLucroPos = promosData?.resumo?.totalLucroPositivo ?? allPromos.filter((p) => p.classificacao === 'lucrativa' && !p.em_prejuizo).length;
        const totalPrejuizo =
          promosData?.resumo?.totalEmPrejuizoOuAbaixoMeta ??
          promosData?.resumo?.totalPrejuizo ??
          allPromos.filter((p) => Boolean(p.em_prejuizo) || p.classificacao === 'prejuizo').length;
        const totalSemCusto = promosData?.resumo?.totalSemCusto ?? allPromos.filter((p) => p.status_custo === 'Sem Custo').length;

        return (
          <div className="space-y-4" data-testid="promocoes-reais-panel">
            <div className="glass-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-bold text-slate-100">
                      Central de Promoções Reais — Mercado Livre
                    </h2>
                    <DataOriginBadge
                      origin="leitura_direta"
                      detail="API /seller-promotions + Vitrine"
                    />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Leitura direta por anúncio e vitrine com desconto de tarifa ML, frete, custo real UpSeller e rateio de gastos operacionais
                    {typeof promosData?.gastosMensaisTotais === 'number' &&
                    promosData.gastosMensaisTotais > 0
                      ? ` (${formatBrl(promosData.gastosMensaisTotais)}/mês)`
                      : ''}
                    .
                  </p>
                </div>

                {hasConnectedOAuth && (
                  <button
                    type="button"
                    disabled={promosLoading}
                    onClick={() => void fetchRealPromotions(true)}
                    data-testid="refresh-promocoes-btn"
                    className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {promosLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    {promosLoading ? 'Consultando ML...' : '🔄 Atualizar Promoções Reais'}
                  </button>
                )}
              </div>

              {!hasConnectedOAuth ? (
                <div className="rounded-xl border border-dashed border-[#334155] bg-slate-900/60 p-8 text-center">
                  <Flame className="mx-auto h-8 w-8 text-amber-400" />
                  <h3 className="mt-2 text-sm font-bold text-slate-100">
                    Conecte sua conta do Mercado Livre para ler promoções oficiais
                  </h3>
                  <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
                    Assim que sua loja estiver conectada via OAuth no topo da tela, listaremos automaticamente todas as promoções ativas e disponíveis com margem e lucro líquido real.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                      <div className="text-[11px] text-slate-400">Total Mapeado</div>
                      <div className="font-tabular mt-1 text-lg font-bold text-slate-100">
                        {allPromos.length}
                      </div>
                    </div>
                    <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3">
                      <div className="text-[11px] text-emerald-300">✅ Já Ativadas</div>
                      <div className="font-tabular mt-1 text-lg font-bold text-emerald-300">
                        {totalAtivas}
                      </div>
                    </div>
                    <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3">
                      <div className="text-[11px] text-amber-300">🔥 Disponíveis p/ Ativar</div>
                      <div className="font-tabular mt-1 text-lg font-bold text-amber-300">
                        {totalElegiveis}
                      </div>
                    </div>
                    <div className="rounded-xl border border-emerald-500/35 bg-slate-900/75 p-3">
                      <div className="text-[11px] text-emerald-300">🟢 Válidas com Lucro</div>
                      <div className="font-tabular mt-1 text-lg font-bold text-emerald-400">
                        {totalLucroPos}
                      </div>
                    </div>
                    <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3">
                      <div className="text-[11px] text-rose-300">🔴 Risco Prejuízo / Sem Custo</div>
                      <div className="font-tabular mt-1 text-lg font-bold text-rose-300">
                        {totalPrejuizo} / {totalSemCusto}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          ['todas', `Todas (${allPromos.length})`],
                          ['lucrativa', `🟢 Válidas c/ Lucro (${totalLucroPos})`],
                          ['prejuizo', `🔴 Risco Prejuízo (${totalPrejuizo})`],
                          ['ativas', `✅ Já Ativadas (${totalAtivas})`],
                          ['elegiveis', `🔥 Disponíveis (${totalElegiveis})`],
                          ['sem_custo', `⚠️ Sem Custo (${totalSemCusto})`],
                        ] as const
                      ).map(([fId, fLabel]) => (
                        <button
                          key={fId}
                          type="button"
                          onClick={() => setPromoStatusFilter(fId)}
                          className={`min-h-[32px] rounded-xl px-3 py-1 text-xs font-semibold transition whitespace-nowrap ${
                            promoStatusFilter === fId
                              ? 'bg-sky-500 text-slate-950'
                              : 'border border-[#334155] bg-slate-900/75 text-slate-300 hover:border-sky-400'
                          }`}
                        >
                          {fLabel}
                        </button>
                      ))}
                    </div>

                    <div className="relative min-w-[230px]">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={promoSearch}
                        onChange={(e) => setPromoSearch(e.target.value)}
                        placeholder="Filtrar promoção, SKU ou anúncio..."
                        className="min-h-[36px] w-full rounded-xl border border-[#334155] bg-slate-900/85 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              {promosData?.aviso_permissao && (
                <div
                  role="alert"
                  data-testid="promocoes-permission-warning"
                  className="flex items-start gap-2.5 rounded-xl border border-amber-500/50 bg-amber-500/15 p-3.5 text-xs text-amber-100"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <div>
                    <div className="font-bold text-amber-200">
                      {promosData.aviso_permissao}
                    </div>
                    <p className="mt-0.5 text-[11px] text-amber-200/80">
                      O Mercado Livre retornou erro de autorização (401/403) ao consultar as campanhas promocionais. Reconecte sua conta no topo da tela para liberar a leitura direta.
                    </p>
                  </div>
                </div>
              )}

              {promosError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {promosError}
                </div>
              )}
            </div>

            {hasConnectedOAuth && (
              <div className="glass-card overflow-hidden rounded-2xl">
                {promosLoading && allPromos.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 p-10 text-xs text-slate-300">
                    <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                    Consultando promoções reais em /seller-promotions no Mercado Livre...
                  </div>
                ) : visiblePromos.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-400">
                    {allPromos.length === 0
                      ? 'Nenhuma promoção ativa ou elegível retornada para esta conta no momento.'
                      : 'Nenhuma promoção encontrada com o filtro selecionado.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#334155] bg-slate-900/70 text-slate-400">
                          <th className="py-3 pl-4 pr-3 font-semibold">Anúncio &amp; Campanha</th>
                          <th className="px-3 py-3 text-right font-semibold">Preço Cheio → Promo</th>
                          <th className="px-3 py-3 text-right font-semibold">Tarifa ML + Frete</th>
                          <th className="px-3 py-3 text-right font-semibold">Custo UpSeller</th>
                          <th className="px-3 py-3 text-right font-semibold">Lucro Líquido Real</th>
                          <th className="px-3 py-3 font-semibold">Status &amp; Viabilidade</th>
                          <th className="py-3 pl-3 pr-4 text-right font-semibold">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                        {visiblePromos.map((promo) => {
                          const safeLink = resolveMlOfficialPermalink(
                            promo.permalink || promo.url,
                            promo.itemId
                          );
                          const displayTitle = String(
                            promo.title || promo.titulo || promo.itemId
                          ).trim();
                          const displaySku = String(
                            promo.SELLER_SKU || promo.sellerSku || ''
                          ).trim();
                          const isStarted = promo.status === 'started';
                          return (
                            <tr
                              key={`${promo.contaId}-${promo.itemId}-${promo.promocaoId}-${promo.status}`}
                              className="transition hover:bg-slate-800/35"
                            >
                              <td className="min-w-[290px] max-w-md py-3 pl-4 pr-3 font-sans">
                                <div className="flex items-start gap-3">
                                  <ListingThumbnail
                                    src={promo.thumbnail}
                                    alt={displayTitle}
                                    sizeClass="h-12 w-12"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <a
                                      href={safeLink}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="block font-semibold leading-snug text-slate-100 hover:text-sky-300 hover:underline"
                                    >
                                      {displayTitle}
                                    </a>
                                    <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-400">
                                      <span className="font-mono text-slate-300">
                                        {promo.itemId}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-mono text-sky-300">
                                        SKU: {displaySku || 'Não informado'}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span>{promo.promocaoNome}</span>
                                      {promo.promocaoTipo && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span className="font-mono text-slate-300">
                                            {promo.promocaoTipo}
                                          </span>
                                        </>
                                      )}
                                      <span aria-hidden="true">·</span>
                                      <span>{promo.nomeConta}</span>
                                    </div>
                                  </div>
                                </div>
                              </td>

                              <td className="px-3 py-3 text-right whitespace-nowrap">
                                <div className="text-[11px] text-slate-400 line-through">
                                  {formatBrl(promo.original_price)}
                                </div>
                                <div className="text-sm font-bold text-amber-300">
                                  {formatBrl(promo.deal_price)}
                                </div>
                                {promo.desconto_pct > 0 && (
                                  <span className="text-[10px] font-semibold text-emerald-300">
                                    -{promo.desconto_pct.toFixed(1)}% OFF
                                  </span>
                                )}
                              </td>

                              <td className="px-3 py-3 text-right whitespace-nowrap text-slate-300">
                                <div>Tarifa: {formatBrl(promo.tarifa_ml)}</div>
                                <div className="text-[11px] text-slate-400">
                                  Frete: {formatBrl(promo.frete)} · Imp: {formatBrl(promo.imposto_valor)}
                                </div>
                                {typeof promo.gastos === 'number' && promo.gastos > 0 && (
                                  <div className="text-[11px] text-amber-300">
                                    Gastos: {formatBrl(promo.gastos)}/un.
                                  </div>
                                )}
                              </td>

                              <td className="px-3 py-3 text-right whitespace-nowrap">
                                {editingPromoCostId === promo.itemId ? (
                                  <div className="inline-flex items-center gap-1">
                                    <span className="text-slate-400 text-xs">R$</span>
                                    <input
                                      type="number"
                                      step="0.01"
                                      min="0"
                                      autoFocus
                                      value={promoInlineCostValue}
                                      onChange={(e) => setPromoInlineCostValue(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          void handleSavePromoInlineCost(promo);
                                        } else if (e.key === 'Escape') {
                                          setEditingPromoCostId(null);
                                        }
                                      }}
                                      className="w-20 rounded border border-sky-400 bg-slate-900 px-1.5 py-0.5 text-xs text-white focus:outline-none"
                                      placeholder="0,00"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => void handleSavePromoInlineCost(promo)}
                                      disabled={promoInlineCostSavingId === promo.itemId}
                                      title="Confirmar (Enter)"
                                      className="rounded bg-emerald-500 p-1 text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                                    >
                                      {promoInlineCostSavingId === promo.itemId ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <Check className="h-3 w-3" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingPromoCostId(null)}
                                      disabled={promoInlineCostSavingId === promo.itemId}
                                      title="Cancelar (Esc)"
                                      className="rounded border border-slate-600 p-1 text-slate-400 hover:text-white"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1.5">
                                    {promo.status_custo === 'Com Custo' && promo.custo_real !== null ? (
                                      <span className="font-semibold text-slate-100">
                                        {formatBrl(promo.custo_real)}
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingPromoCostId(promo.itemId);
                                          setPromoInlineCostValue(promo.custo_real ? String(promo.custo_real) : '');
                                        }}
                                        className="inline-flex items-center rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-sans text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 transition"
                                      >
                                        Cadastrar Custo
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingPromoCostId(promo.itemId);
                                        setPromoInlineCostValue(promo.custo_real ? String(promo.custo_real) : '');
                                      }}
                                      title="Editar Custo Direto (✏️)"
                                      className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-sky-300 transition"
                                    >
                                      <Pencil className="h-3 w-3" />
                                    </button>
                                  </div>
                                )}
                              </td>

                              <td className="px-3 py-3 text-right whitespace-nowrap">
                                {promo.status_custo === 'Com Custo' && promo.lucro_liquido !== null ? (
                                  <div>
                                    <div
                                      className={`text-sm font-bold ${
                                        promo.lucro_liquido > 0 && !promo.em_prejuizo
                                          ? 'text-emerald-400'
                                          : promo.lucro_liquido > 0
                                            ? 'text-amber-300'
                                            : 'text-rose-400'
                                      }`}
                                    >
                                      {formatBrl(promo.lucro_liquido)}
                                    </div>
                                    <div className="text-[11px] text-slate-400">
                                      Margem: {(promo.margem_real ?? 0).toFixed(1)}%
                                    </div>
                                    {typeof promo.preco_ideal === 'number' &&
                                      promo.preco_ideal > 0 && (
                                        <div className="text-[11px] font-semibold text-sky-300">
                                          Ideal: {formatBrl(promo.preco_ideal)}
                                        </div>
                                      )}
                                  </div>
                                ) : (
                                  <span className="font-sans text-[11px] text-slate-500">
                                    Aguardando custo
                                  </span>
                                )}
                              </td>

                              <td className="px-3 py-3 font-sans">
                                <div className="flex flex-col items-start gap-1.5">
                                  <span
                                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                                      isStarted
                                        ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                                        : 'border-amber-500/45 bg-amber-500/15 text-amber-200'
                                    }`}
                                  >
                                    {isStarted
                                      ? '✅ Você já ativou'
                                      : '🔥 Promoção Válida — Ativar'}
                                  </span>

                                  <span
                                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                                      promo.status_custo === 'Sem Custo'
                                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                                        : promo.lucro_liquido !== null && promo.lucro_liquido <= 0
                                          ? 'border-rose-500/45 bg-rose-500/15 text-rose-300'
                                          : promo.em_prejuizo
                                            ? 'border-amber-500/45 bg-amber-500/15 text-amber-200'
                                            : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                    }`}
                                  >
                                    {promo.status_custo === 'Sem Custo'
                                      ? '⚠️ Cadastrar Custo'
                                      : promo.lucro_liquido !== null && promo.lucro_liquido <= 0
                                        ? '🔴 Em Prejuízo'
                                        : promo.em_prejuizo
                                          ? `🟠 Abaixo da Meta${promo.meta_lucro_label ? ` (${promo.meta_lucro_label})` : ''}`
                                          : '🟢 Válida com Lucro'}
                                  </span>
                                </div>
                              </td>

                              <td className="py-3 pl-3 pr-4 text-right font-sans whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleRunProfitDiagnosis({
                                        itemId: promo.itemId,
                                        contaId: promo.contaId,
                                        precoPromocional: promo.deal_price,
                                        promocaoNome: promo.promocaoNome,
                                      })
                                    }
                                    data-testid={`promo-ai-diagnosis-${promo.itemId}`}
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-amber-400/45 bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
                                    title="Gerar diagnóstico acionável com Gemini 3.5 Flash Lite"
                                  >
                                    <Sparkles className="h-3.5 w-3.5" />
                                    Diagnóstico IA
                                  </button>
                                  <a
                                    href={safeLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    data-testid={`promo-open-listing-${promo.itemId}`}
                                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20"
                                  >
                                    Abrir Anúncio ↗
                                  </a>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {subTab === 'ranking' && hasConnectedOAuth && (
        <HourlyRankingsPanel
          metrics={mlRealMetrics}
          loading={mlMetricsLoading}
          refreshing={mlMetricsRefreshing}
          periodo={mlMetricsPeriod}
          onChangePeriodo={(p) => onChangeMlPeriod?.(p)}
          onManualRefresh={() => onRefreshMlMetrics?.()}
          onOpenInRescue={onOpenInRescue}
          compactLimit={15}
        />
      )}

      {subTab === 'catalogs' && (
        <div className="space-y-4">
          {catalogAudits.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center">
              <Layers className="mx-auto h-9 w-9 text-sky-400" />
              <h2 className="font-display mt-3 text-base font-bold text-slate-100">
                Nenhum catálogo importado ainda
              </h2>
              <p className="mx-auto mt-1.5 max-w-lg text-xs text-slate-400">
                Conecte sua conta Mercado Livre no topo ou use os botões acima para importar{' '}
                <strong className="text-slate-200">Meu Catálogo Geral</strong> ou{' '}
                <strong className="text-slate-200">Catálogo do Concorrente</strong> e
                identificar automaticamente Mais Vendidos, Menos Vendidos e Lucro (R$).
              </p>
            </div>
          ) : (
            catalogAudits.map((audit) => {
              const catKey = `${audit.tipoLoja}-${audit.storeName}`;
              const isConfirmingCat = confirmDeleteCatalogKey === catKey;
              const isBusyCat = busyCatalogKey === catKey;
              const isDirectOwnStore =
                audit.tipoLoja === 'Minha Loja' && hasConnectedOAuth;
              return (
              <article
                key={catKey}
                data-testid={`catalog-card-${audit.storeName}`}
                className="glass-card listing-card-interactive rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#334155]/80 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span
                        className={`font-semibold ${
                          audit.tipoLoja === 'Minha Loja'
                            ? 'text-emerald-400'
                            : 'text-amber-300'
                        }`}
                      >
                        {audit.tipoLoja}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-sky-300">{audit.marketplace}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-tabular">{audit.totalItens} itens</span>
                    </div>
                    <h3 className="font-display mt-1 text-base font-bold text-slate-100">
                      {audit.storeName}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <DataOriginBadge
                      origin={isDirectOwnStore ? 'leitura_direta' : 'estimativa'}
                      detail={
                        isDirectOwnStore
                          ? 'API Oficial ML'
                          : 'Estimativa Concorrente'
                      }
                    />
                    <div className="font-tabular flex flex-wrap items-center gap-5 text-xs">
                      <div>
                        <div className="text-slate-400">Vendas Período</div>
                        <div className="mt-0.5 text-sm font-bold text-slate-100">
                          {audit.totalVendasPeriodo.toLocaleString('pt-BR')} un.
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">
                          {isDirectOwnStore ? 'Faturamento' : 'Faturamento Est.'}
                        </div>
                        <div className="mt-0.5 text-sm font-bold text-sky-300">
                          {formatBrl(audit.faturamentoEstimadoTotal)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">
                          {isDirectOwnStore ? 'Lucro Líquido' : 'Lucro Estimado'}
                        </div>
                        <div
                          className={`mt-0.5 text-sm font-bold ${
                            audit.lucroEstimadoTotal >= 0
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {formatBrl(audit.lucroEstimadoTotal)} ({audit.margemMediaEstimadaPct.toFixed(1)}%)
                        </div>
                      </div>
                    </div>

                    {onDeleteCatalog && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        {!isConfirmingCat ? (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCatalogKey(catKey)}
                            data-testid={`delete-catalog-btn-${audit.storeName}`}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-rose-500/45 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 whitespace-nowrap shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Excluir Catálogo
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={isBusyCat}
                              onClick={() =>
                                void handleConfirmDeleteCatalog(audit, catKey)
                              }
                              data-testid={`confirm-delete-catalog-btn-${audit.storeName}`}
                              className="inline-flex min-h-[34px] items-center rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-rose-400 disabled:opacity-60 whitespace-nowrap shrink-0"
                            >
                              {isBusyCat ? 'Excluindo...' : 'Confirmar Exclusão'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusyCat}
                              onClick={() => setConfirmDeleteCatalogKey(null)}
                              className="inline-flex min-h-[34px] items-center rounded-xl border border-[#334155] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
                            >
                              Cancelar
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="rounded-xl border border-[#334155]/80 bg-slate-900/60 p-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                      <TrendingUp className="h-3.5 w-3.5" />
                      Mais Vendidos do Catálogo
                    </h4>
                    <ul className="mt-3 space-y-2.5 text-xs">
                      {audit.maisVendidos.map((item) => (
                        <li
                          key={`top-${item.idAnuncio}-${item.url}`}
                          className="flex items-start justify-between gap-3 border-b border-[#334155]/40 pb-2 last:border-b-0 last:pb-0"
                        >
                          <div className="min-w-0 flex-1">
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block truncate font-medium text-slate-100 hover:text-sky-300"
                            >
                              {item.titulo}
                            </a>
                            <div className="font-tabular mt-0.5 text-[11px] text-slate-400">
                              {formatBrl(item.preco)} · {item.qtdFotos} fotos · Estoque {item.estoque}
                            </div>
                          </div>
                          <div className="font-tabular shrink-0 text-right">
                            <div className="font-bold text-emerald-400">
                              {item.vendasPeriodo} un.
                            </div>
                            <div className="text-[11px] text-slate-300">
                              Lucro: {formatBrl(item.lucroEstimado)}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[#334155]/80 bg-slate-900/60 p-4">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                      <TrendingDown className="h-3.5 w-3.5" />
                      Menos Vendidos (Oportunidade de Otimização)
                    </h4>
                    <ul className="mt-3 space-y-2.5 text-xs">
                      {audit.menosVendidos.map((item) => (
                        <li
                          key={`low-${item.idAnuncio}-${item.url}`}
                          className="flex items-start justify-between gap-3 border-b border-[#334155]/40 pb-2 last:border-b-0 last:pb-0"
                        >
                          <div className="min-w-0 flex-1">
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block truncate font-medium text-slate-100 hover:text-sky-300"
                            >
                              {item.titulo}
                            </a>
                            <div className="font-tabular mt-0.5 text-[11px] text-slate-400">
                              {formatBrl(item.preco)} · {item.qtdFotos} fotos · Estoque {item.estoque}
                            </div>
                          </div>
                          <div className="font-tabular shrink-0 text-right">
                            <div className="font-bold text-amber-300">
                              {item.vendasPeriodo} un.
                            </div>
                            <div className="text-[11px] text-slate-300">
                              Lucro: {formatBrl(item.lucroEstimado)}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
              );
            })
          )}
        </div>
      )}

      {subTab === 'favorites' && (
        <div className="glass-card rounded-2xl p-5">
          {favorites.length === 0 ? (
            <div className="p-6 text-center">
              <Star className="mx-auto h-9 w-9 text-amber-300" />
              <h2 className="font-display mt-3 text-base font-bold text-slate-100">
                Nenhum anúncio favoritado ainda
              </h2>
              <p className="mx-auto mt-1.5 max-w-lg text-xs text-slate-400">
                Clique em <strong className="text-slate-200">⭐ Favoritar</strong> no
                Radar de Mercado, Varredura Competitiva ou Ranking Geral para salvar preço
                exato (R$), URL (.com.br) e quantidade de fotos no catálogo salvo.
              </p>
            </div>
          ) : (
            <div className="space-y-3 overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>Anúncios salvos em Favoritos</span>
                <DataOriginBadge origin="leitura_direta" detail="Base Oficial" />
              </div>
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#334155] text-slate-400">
                    <th className="py-2.5 pr-3 font-semibold">Anúncio Favoritado</th>
                    <th className="px-3 py-2.5 font-semibold">Vendedor / Canal</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Preço Exato</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Qtd. Fotos</th>
                    <th className="px-3 py-2.5 font-semibold">Salvo em</th>
                    <th className="pl-3 py-2.5 text-right font-semibold">Ações</th>
                  </tr>
                </thead>
                <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                  {favorites.map((fav) => (
                    <tr key={fav.id} className="hover:bg-slate-800/35">
                      <td className="max-w-xs truncate py-3 pr-3 font-sans font-semibold text-slate-100">
                        <a
                          href={fav.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-sky-300 hover:underline"
                        >
                          {fav.titulo}
                        </a>
                      </td>
                      <td className="px-3 py-3 font-sans text-slate-300">
                        {fav.vendedor} · <span className="text-sky-300">{fav.marketplace}</span>
                      </td>
                      <td className="px-3 py-3 text-right font-bold text-emerald-400">
                        {fav.preco > 0 ? formatBrl(fav.preco) : '—'}
                      </td>
                      <td className="px-3 py-3 text-right text-slate-200">
                        {fav.qtdFotos} fotos
                      </td>
                      <td className="px-3 py-3 text-slate-400">
                        {fav.dataHora}
                      </td>
                      <td className="pl-3 py-3 text-right font-sans">
                        <div className="inline-flex items-center justify-end gap-2">
                          <a
                            href={fav.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200"
                          >
                            Link <ExternalLink className="h-3 w-3" />
                          </a>
                          {onDeleteFavorite && (
                            <button
                              type="button"
                              onClick={() => void onDeleteFavorite(fav)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                            >
                              <Trash2 className="h-3 w-3" />
                              Remover
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'listings' && (
        <div className="space-y-4">
          {/* Card / Banner da Meta de Lucro & Filtro de Promoções */}
          <div className="glass-card stat-card-interactive rounded-2xl border border-sky-500/20 bg-slate-900/80 p-4 space-y-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-2.5">
                <div className="rounded-xl border border-sky-500/40 bg-sky-500/15 p-2 text-sky-300">
                  <Target className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-xs font-bold text-slate-100">
                      Meta de Lucro:{' '}
                      {profitTarget
                        ? profitTarget.tipo === 'pct'
                          ? `${profitTarget.valor}% Margem Líquida`
                          : formatBrl(profitTarget.valor)
                        : '15% Margem Padrão'}
                    </h3>
                    <span className="inline-flex items-center rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                      🎯 {listingsWithPromoAnalysis.filter((l) => l.tipo === 'Meu Anuncio' && l.currentTargetMet).length} na Meta
                    </span>
                    <span className="inline-flex items-center rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                      ⚠️ {listingsWithPromoAnalysis.filter((l) => l.tipo === 'Meu Anuncio' && !l.currentTargetMet).length} abaixo
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Cruzamento automático com planilha de custos do UpSeller, tarifa do canal, frete e imposto
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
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
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-sky-400 hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5 text-sky-400" />
                      Editar Meta
                    </button>
                    <button
                      type="button"
                      disabled={targetSaving}
                      onClick={() => void handleDeleteProfitTarget()}
                      title="Excluir meta de lucro"
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 transition hover:border-rose-400 hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Excluir Meta</span>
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
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 whitespace-nowrap"
                  >
                    <Target className="h-3.5 w-3.5" />
                    🎯 Adicionar Meta de Lucro (%)
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setPromoFilter(promoFilter === 'valid_promo' ? 'all' : 'valid_promo')
                  }
                  data-testid="filter-valid-promos-btn"
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    promoFilter === 'valid_promo'
                      ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                      : 'border-[#334155] bg-slate-900/80 text-slate-300 hover:border-sky-400'
                  }`}
                >
                  🔥 Ver Apenas Promoções Válidas (
                  {
                    listingsWithPromoAnalysis.filter(
                      (l) => (l.isActivePromo || l.isEligiblePromo) && l.isPromoValid
                    ).length
                  }
                  )
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyWithoutCost((prev) => !prev)}
                  data-testid="filter-top-listings-no-cost-btn"
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                    onlyWithoutCost
                      ? 'border-amber-400 bg-amber-500/25 text-amber-200 ring-1 ring-amber-400 shadow-sm'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:border-amber-400/60'
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                  ⚠️ Apenas Sem Custo ({semCustoListingsCount})
                </button>

                {hasConnectedOAuth && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setBuyBoxFilter((prev) => (prev === 'losing' ? 'all' : 'losing'))
                      }
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                        buyBoxFilter === 'losing'
                          ? 'border-rose-400 bg-rose-500/25 text-rose-200 ring-1 ring-rose-400'
                          : 'border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                      }`}
                    >
                      ⚠️ Perdendo Buy Box ({buyBoxCounts.losing})
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setBuyBoxFilter((prev) => (prev === 'winning' ? 'all' : 'winning'))
                      }
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                        buyBoxFilter === 'winning'
                          ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400'
                          : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                      }`}
                    >
                      🏆 Ganhando Buy Box ({buyBoxCounts.winning})
                    </button>

                    <button
                      type="button"
                      disabled={buyBoxLoading}
                      onClick={() => void fetchBuyBoxStatus(true)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20 disabled:opacity-50 whitespace-nowrap"
                      title="Consultar vencedor atual do Buy Box nos catálogos ativos via API ML"
                    >
                      {buyBoxLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trophy className="h-3.5 w-3.5 text-amber-300" />
                      )}
                      {buyBoxLoading ? 'Lendo Buy Box...' : 'Atualizar Buy Box'}
                    </button>
                  </>
                )}
              </div>
            </div>

            {buyBoxError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
              >
                <span>Monitor de Buy Box: {buyBoxError}</span>
                <button
                  type="button"
                  onClick={() => setBuyBoxError('')}
                  className="rounded px-1.5 py-0.5 text-[11px] font-semibold hover:bg-white/10"
                >
                  Fechar
                </button>
              </div>
            )}

            {selectedListingIds.size > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#334155]/60 pt-3">
                <span className="text-xs font-semibold text-sky-300">
                  {selectedListingIds.size} anúncio(s) selecionado(s)
                </span>
                {!confirmBulkDeleteListings ? (
                  <button
                    type="button"
                    onClick={() => setConfirmBulkDeleteListings(true)}
                    data-testid="bulk-delete-listings-btn"
                    className="inline-flex min-h-[32px] items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Excluir Selecionados ({selectedListingIds.size})
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={deletingBulkListings}
                      onClick={() => void handleBulkDeleteListings()}
                      data-testid="confirm-bulk-delete-listings-btn"
                      className="inline-flex min-h-[32px] items-center rounded-xl bg-rose-600 px-3 py-1 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                    >
                      {deletingBulkListings ? 'Excluindo...' : 'Confirmar Exclusão em Massa'}
                    </button>
                    <button
                      type="button"
                      disabled={deletingBulkListings}
                      onClick={() => setConfirmBulkDeleteListings(false)}
                      className="min-h-[32px] rounded-xl border border-[#334155] px-2.5 py-1 text-xs text-slate-300 hover:text-white"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Ranking Horário Integrado (1h) para Contas OAuth */}
          {hasConnectedOAuth && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowInlineRanking((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200"
                >
                  <Trophy className="h-3.5 w-3.5" />
                  <span>
                    {showInlineRanking
                      ? 'Ocultar Ranking Horário (1h)'
                      : 'Mostrar Ranking Horário (1h) — Mais Acessados, Mais Comprados & Conversão'}
                  </span>
                  {showInlineRanking ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              {showInlineRanking && (
                <HourlyRankingsPanel
                  metrics={mlRealMetrics}
                  loading={mlMetricsLoading}
                  refreshing={mlMetricsRefreshing}
                  periodo={mlMetricsPeriod}
                  onChangePeriodo={(p) => onChangeMlPeriod?.(p)}
                  onManualRefresh={() => onRefreshMlMetrics?.()}
                  onOpenInRescue={onOpenInRescue}
                  compactLimit={5}
                />
              )}
            </div>
          )}

          <div className="space-y-6">
            <div className="space-y-4">
          {/* Barra de Busca em Tempo Real por SKU / Título + Filtros */}
          <div className="glass-card space-y-3 rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <DataOriginBadge
                  origin="leitura_direta"
                  detail={hasConnectedOAuth ? 'API Oficial ML' : 'Base Oficial'}
                />
                <span className="text-xs text-slate-400">
                  <strong className="text-slate-200">{finalFilteredListings.length}</strong> de {listings.length} anúncios
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Alternador Tabela / Cards */}
                <div className="flex items-center gap-0.5 rounded-xl border border-[#334155] bg-slate-900/80 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      viewMode === 'table'
                        ? 'bg-sky-500 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    title="Visualizar em Tabela Executiva"
                  >
                    <LayoutList className="h-3.5 w-3.5" />
                    <span>Tabela</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('cards')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      viewMode === 'cards'
                        ? 'bg-sky-500 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    title="Visualizar em Cards Detalhados"
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Cards</span>
                  </button>
                </div>

                {!hasConnectedOAuth && (
                  <button
                    type="button"
                    onClick={() => onOpenAddModal('meu_cust_id')}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20 whitespace-nowrap shrink-0"
                  >
                    <Store className="h-3.5 w-3.5" />
                    Importar Loja por Link
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenAddModal('anuncio_unico')}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  Novo Anúncio
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              {/* Campo de Busca em Tempo Real por SKU ou Título */}
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por SKU, Código MLB ou Título do anúncio em tempo real..."
                  aria-label="Filtrar por SKU ou título"
                  className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/90 pl-10 pr-9 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:ring-1 focus:ring-sky-400 focus:outline-none transition-all"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    aria-label="Limpar busca"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Filtro por Tipo */}
              <div className="flex items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/80 p-1 shrink-0">
                {(['Todos', 'Meu Anuncio', 'Concorrente'] as const).map((tp) => (
                  <button
                    key={tp}
                    type="button"
                    onClick={() => setTipoFilter(tp)}
                    className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold transition whitespace-nowrap ${
                      tipoFilter === tp
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tp === 'Meu Anuncio' ? 'Meus Anúncios' : tp}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setOnlyWithoutCost((prev) => !prev)}
                data-testid="filter-listings-no-cost-btn"
                className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold transition whitespace-nowrap ${
                  onlyWithoutCost
                    ? 'border-amber-400 bg-amber-500/25 text-amber-200 ring-1 ring-amber-400 shadow-sm'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                ⚠️ Apenas Sem Custo ({semCustoListingsCount})
              </button>
            </div>

            {/* Tags de feedback rápido quando há busca ativa */}
            {searchTerm.trim() && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="text-slate-400">Filtrando por SKU ou título:</span>
                <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-300">
                  {searchTerm}
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="hover:text-rose-300"
                    title="Remover filtro"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
                <span className="text-slate-400">
                  ({finalFilteredListings.length} {finalFilteredListings.length === 1 ? 'anúncio encontrado' : 'anúncios encontrados'})
                </span>
              </div>
            )}
          </div>

          {finalFilteredListings.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center">
              <h2 className="font-display text-base font-bold text-slate-100">
                {listings.length === 0
                  ? 'Nenhum anúncio cadastrado para este usuário'
                  : 'Nenhum anúncio encontrado para esta busca'}
              </h2>
              <p className="mt-1.5 text-xs text-slate-400">
                {searchTerm
                  ? `Nenhum anúncio corresponde ao termo "${searchTerm}". Verifique o SKU ou título digitado.`
                  : 'Cadastre seus anúncios e concorrentes brasileiros (.com.br) para gerenciar preços, custos e sugestões de Buy Box em tempo real.'}
              </p>
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3.5 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/20"
                >
                  <X className="h-3.5 w-3.5" />
                  Limpar Busca
                </button>
              )}
            </div>
          ) : viewMode === 'table' ? (
            /* Visualização em Tabela Executiva de Anúncios Monitorados */
            <div className="glass-card overflow-hidden rounded-2xl">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#334155] bg-slate-900/60 text-slate-400">
                      <th className="py-3 pl-3 pr-2 font-semibold w-10">
                        <input
                          type="checkbox"
                          checked={allVisibleSelected}
                          onChange={toggleSelectAllVisible}
                          aria-label="Selecionar todos os anúncios visíveis"
                          className="h-4 w-4 cursor-pointer rounded border-slate-600 bg-slate-900 text-sky-400 focus:ring-sky-400"
                        />
                      </th>
                      <th className="py-3 pr-3 font-semibold">SKU / ID</th>
                      <th className="px-3 py-3 font-semibold">Anúncio & Canal & Promoção</th>
                      <th className="px-3 py-3 font-semibold">Tipo</th>
                      <th className="px-3 py-3 text-right font-semibold">Preço Atual / Promo</th>
                      <th className="px-3 py-3 text-right font-semibold">Lucro & Margem (Atual vs Promo)</th>
                      <th className="px-3 py-3 text-center font-semibold">Estoque</th>
                      <th className="px-3 py-3 text-center font-semibold">
                        Visitas, Vendas & Histórico ({mlMetricsPeriod})
                      </th>
                      <th className="py-3 pl-3 pr-4 text-right font-semibold">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#334155]/60 text-slate-200">
                    {finalFilteredListings.map((item) => {
                      const breakdown = item.currentBreakdown;
                      const promoBreakdown = item.promoBreakdown;
                      const isConfirmingDelete = confirmDeleteId === item.id;
                      const isBusy = busyId === item.id;
                      const isSelected = selectedListingIds.has(item.id);
                      const hasDifferentPromoPrice =
                        item.hasPromo &&
                        (item.originalPrice > item.precoPromocional ||
                          Math.abs(item.preco - item.precoPromocional) >= 0.05);

                      return (
                        <tr
                          key={item.id}
                          data-testid={`managed-listing-row-${item.id}`}
                          className={`transition-colors ${
                            isSelected
                              ? 'bg-sky-500/10'
                              : !item.currentTargetMet && item.tipo === 'Meu Anuncio'
                                ? 'bg-amber-500/[0.03] hover:bg-slate-800/40'
                                : 'hover:bg-slate-800/40'
                          }`}
                        >
                          <td className="py-3 pl-3 pr-2 align-top">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectListing(item.id)}
                              aria-label={`Selecionar ${item.titulo || item.grupoProduto}`}
                              className="mt-0.5 h-4 w-4 cursor-pointer rounded border-slate-600 bg-slate-900 text-sky-400 focus:ring-sky-400"
                            />
                          </td>
                          <td className="py-3 pr-3 font-tabular align-top">
                            <span className="inline-block rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-bold text-sky-300">
                              {item.sellerSku || item.grupoProduto || item.id}
                            </span>
                            {item.matchedCostFromUpSeller && (
                              <div className="mt-1 text-[10px] text-emerald-400/90">
                                Custo UpSeller
                              </div>
                            )}
                          </td>
                          <td className="max-w-xs px-3 py-3 align-top">
                            <div className="flex items-start gap-2.5">
                              {item.realMetrics?.thumbnail && (
                                <ListingThumbnail
                                  src={item.realMetrics.thumbnail}
                                  alt={item.titulo || item.grupoProduto}
                                  sizeClass="h-10 w-10"
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <div
                                  className="truncate font-semibold text-slate-100"
                                  title={item.titulo || item.grupoProduto}
                                >
                                  {item.titulo || item.grupoProduto}
                                </div>
                                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                                  <span className="text-sky-300 font-medium">{item.marketplace}</span>
                                  <span>·</span>
                                  <span>{item.full ? 'Full' : 'Normal'}</span>
                                  {item.catalogo && (
                                    <>
                                      <span>·</span>
                                      <span className="text-amber-300 font-medium">Catálogo</span>
                                    </>
                                  )}
                                  {item.url && (
                                    <a
                                      href={item.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="ml-1 inline-flex items-center text-slate-400 hover:text-sky-300"
                                      title="Abrir anúncio original"
                                    >
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Badges de Promoção Ativa ou Campanha Elegível */}
                            {item.isActivePromo && (
                              <div className="mt-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-[11px]">
                                <div className="font-bold text-emerald-300">
                                  ✅ Você já ativou esta promoção
                                </div>
                                <div className="mt-0.5 text-slate-300">
                                  {item.promocaoNome ? `${item.promocaoNome} · ` : ''}
                                  <span className="line-through text-slate-400">
                                    {formatBrl(item.originalPrice)}
                                  </span>{' '}
                                  <strong className="text-emerald-300">
                                    {formatBrl(item.precoPromocional)}
                                  </strong>
                                  {item.descontoPct > 0 ? ` (-${item.descontoPct.toFixed(0)}%)` : ''}
                                  {' · '}
                                  <span
                                    className={
                                      promoBreakdown.lucroLiquido > 0
                                        ? 'text-emerald-300 font-semibold'
                                        : 'text-rose-400 font-semibold'
                                    }
                                  >
                                    {promoBreakdown.lucroLiquido > 0
                                      ? 'Lucro positivo'
                                      : 'Prejuízo na promo'}
                                  </span>
                                </div>
                              </div>
                            )}

                            {item.isEligiblePromo && (
                              <div
                                className={`mt-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                                  item.isPromoValid
                                    ? 'border-emerald-500/45 bg-emerald-500/10'
                                    : 'border-rose-500/45 bg-rose-500/10'
                                }`}
                              >
                                <div
                                  className={`font-bold ${
                                    item.isPromoValid ? 'text-emerald-300' : 'text-rose-300'
                                  }`}
                                >
                                  {item.isPromoValid
                                    ? '🔥 Promoção Disponível — Vale Ativar'
                                    : '⚠️ Promoção Disponível — Risco de Prejuízo'}
                                </div>
                                <div className="mt-0.5 text-slate-300">
                                  {item.promocaoNome ? `${item.promocaoNome} · ` : ''}
                                  Oferta: <strong>{formatBrl(item.precoPromocional)}</strong>
                                  {item.descontoPct > 0 ? ` (-${item.descontoPct.toFixed(0)}%)` : ''}
                                </div>
                              </div>
                            )}

                            {/* Monitor de Buy Box / Catálogo */}
                            {item.buyBoxInfo && item.buyBoxInfo.status === 'ganhando' && (
                              <div className="mt-2 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-2.5 py-1.5 text-[11px]">
                                <div className="font-bold text-emerald-300">
                                  🏆 Ganhando Buy Box
                                </div>
                                <div className="mt-0.5 font-tabular text-slate-300">
                                  {item.buyBoxInfo.secondPlacePrice != null ? (
                                    item.buyBoxInfo.priceDiffToSecond != null &&
                                    item.buyBoxInfo.priceDiffToSecond > 0 ? (
                                      <>
                                        2º colocado: <strong>{formatBrl(item.buyBoxInfo.secondPlacePrice)}</strong>{' '}
                                        <span className="text-emerald-300">
                                          (+{formatBrl(item.buyBoxInfo.priceDiffToSecond)} de vantagem)
                                        </span>
                                      </>
                                    ) : item.buyBoxInfo.priceDiffToSecond != null &&
                                      item.buyBoxInfo.priceDiffToSecond < 0 ? (
                                      <>
                                        2º colocado: <strong>{formatBrl(item.buyBoxInfo.secondPlacePrice)}</strong>{' '}
                                        <span className="text-sky-300">
                                          ({formatBrl(Math.abs(item.buyBoxInfo.priceDiffToSecond))} acima, vencendo por entrega/reputação)
                                        </span>
                                      </>
                                    ) : (
                                      <>
                                        2º colocado empatado em{' '}
                                        <strong>{formatBrl(item.buyBoxInfo.secondPlacePrice)}</strong>
                                      </>
                                    )
                                  ) : (
                                    'Única oferta ativa no catálogo'
                                  )}
                                </div>
                              </div>
                            )}

                            {item.buyBoxInfo && item.buyBoxInfo.status === 'perdendo' && (
                              <div className="mt-2 rounded-lg border border-rose-500/45 bg-rose-500/10 px-2.5 py-1.5 text-[11px]">
                                <div className="font-bold text-rose-300">
                                  ⚠️ Perdendo Buy Box · Líder: {formatBrl(item.buyBoxInfo.leaderPrice)}
                                </div>
                                {item.buyBoxMatchProfit ? (
                                  <div className="mt-0.5 font-tabular">
                                    {!item.buyBoxMatchProfit.hasCost ? (
                                      <span className="text-amber-300">
                                        Cadastre o custo para simular se cobrir {formatBrl(item.buyBoxInfo.leaderPrice)} atinge a Meta
                                      </span>
                                    ) : item.buyBoxMatchProfit.lucroPositivo &&
                                      item.buyBoxMatchProfit.atingeMeta ? (
                                      <span className="text-emerald-300 font-semibold">
                                        ✅ Cobrir mantém lucro positivo ({formatBrl(item.buyBoxMatchProfit.lucroLiquido)} · {item.buyBoxMatchProfit.margemPct.toFixed(1)}%) acima da Meta ({item.buyBoxMatchProfit.metaLabel})
                                      </span>
                                    ) : item.buyBoxMatchProfit.lucroPositivo ? (
                                      <span className="text-amber-300 font-semibold">
                                        🟡 Cobrir dá lucro ({formatBrl(item.buyBoxMatchProfit.lucroLiquido)} · {item.buyBoxMatchProfit.margemPct.toFixed(1)}%), mas abaixo da Meta ({item.buyBoxMatchProfit.metaLabel})
                                      </span>
                                    ) : (
                                      <span className="text-rose-300 font-semibold">
                                        🔴 Cobrir {formatBrl(item.buyBoxInfo.leaderPrice)} gera prejuízo ({formatBrl(item.buyBoxMatchProfit.lucroLiquido)})
                                      </span>
                                    )}
                                  </div>
                                ) : null}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3 align-top">
                            <span
                              className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                                item.tipo === 'Meu Anuncio'
                                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                              }`}
                            >
                              {item.tipo === 'Meu Anuncio' ? 'Meu Anúncio' : 'Concorrente'}
                            </span>
                            {item.tipo === 'Meu Anuncio' && (
                              <div className="mt-1">
                                <span
                                  className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                    item.currentTargetMet
                                      ? 'bg-emerald-500/15 text-emerald-300'
                                      : 'bg-amber-500/15 text-amber-300'
                                  }`}
                                >
                                  {item.currentTargetMet ? '🎯 Na Meta' : '⚠️ Abaixo da Meta'}
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="font-tabular px-3 py-3 text-right align-top">
                            {hasDifferentPromoPrice && item.originalPrice > item.precoPromocional && (
                              <div className="text-[11px] text-slate-400 line-through">
                                {formatBrl(item.originalPrice)}
                              </div>
                            )}
                            <div className="font-bold text-sky-300">
                              {formatBrl(item.preco)}
                            </div>
                            {item.hasPromo && item.precoPromocional > 0 && item.precoPromocional !== item.preco && (
                              <div className="mt-0.5 text-[11px] font-semibold text-amber-300">
                                Promo: {formatBrl(item.precoPromocional)}
                              </div>
                            )}
                          </td>
                          <td className="font-tabular px-3 py-3 text-right align-top">
                            {item.tipo === 'Meu Anuncio' ? (
                              <div className="space-y-1">
                                <div className="text-[11px] text-slate-400 flex items-center justify-end gap-1">
                                  <span>Custo:</span>
                                  {editingCostListingId === item.id ? (
                                    <div className="inline-flex items-center gap-1">
                                      <span className="text-slate-400 text-xs">R$</span>
                                      <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        autoFocus
                                        value={inlineCostValue}
                                        onChange={(e) => setInlineCostValue(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter') {
                                            e.preventDefault();
                                            void handleSaveInlineListingCost(item);
                                          } else if (e.key === 'Escape') {
                                            setEditingCostListingId(null);
                                          }
                                        }}
                                        className="w-20 rounded border border-sky-400 bg-slate-900 px-1.5 py-0.5 text-xs text-white focus:outline-none"
                                        placeholder="0,00"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => void handleSaveInlineListingCost(item)}
                                        disabled={inlineCostSavingId === item.id}
                                        title="Confirmar (Enter)"
                                        className="rounded bg-emerald-500 p-1 text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                                      >
                                        {inlineCostSavingId === item.id ? (
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                          <Check className="h-3 w-3" />
                                        )}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingCostListingId(null)}
                                        disabled={inlineCostSavingId === item.id}
                                        title="Cancelar (Esc)"
                                        className="rounded border border-slate-600 p-1 text-slate-400 hover:text-white"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="inline-flex items-center gap-1">
                                      <strong
                                        className={
                                          item.resolvedCusto > 0
                                            ? 'text-slate-200'
                                            : 'text-amber-300 font-semibold'
                                        }
                                      >
                                        {item.resolvedCusto > 0
                                          ? formatBrl(item.resolvedCusto)
                                          : '⚠️ Sem Custo'}
                                      </strong>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingCostListingId(item.id);
                                          setInlineCostValue(
                                            item.resolvedCusto > 0 ? String(item.resolvedCusto) : ''
                                          );
                                        }}
                                        title="Editar Custo Direto (✏️)"
                                        className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-sky-300 transition"
                                      >
                                        <Pencil className="h-3 w-3" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                                <div
                                  className={`text-[11px] font-semibold ${
                                    breakdown.lucroLiquido >= 0
                                      ? 'text-emerald-400'
                                      : 'text-rose-400'
                                  }`}
                                >
                                  Atual: {formatBrl(breakdown.lucroLiquido)} ({breakdown.margemPct.toFixed(1)}%)
                                </div>
                                {item.realMetrics &&
                                  typeof item.realMetrics.gastos === 'number' &&
                                  item.realMetrics.gastos > 0 && (
                                    <div className="text-[10px] text-amber-300">
                                      Gastos: -{formatBrl(item.realMetrics.gastos)}/un.
                                    </div>
                                  )}
                                {item.realMetrics &&
                                  typeof item.realMetrics.preco_ideal === 'number' &&
                                  item.realMetrics.preco_ideal > 0 && (
                                    <div className="text-[10px] font-semibold text-sky-300">
                                      Ideal p/ Meta: {formatBrl(item.realMetrics.preco_ideal)}
                                    </div>
                                  )}
                                {item.hasPromo && (
                                  <div
                                    className={`text-[11px] font-bold ${
                                      promoBreakdown.lucroLiquido > 0
                                        ? item.promoTargetMet
                                          ? 'text-emerald-300'
                                          : 'text-amber-300'
                                        : 'text-rose-400'
                                    }`}
                                  >
                                    Na Promo: {formatBrl(promoBreakdown.lucroLiquido)} ({promoBreakdown.margemPct.toFixed(1)}%)
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
                          <td className="font-tabular px-3 py-3 text-center align-top">
                            <div className="inline-flex flex-col items-center gap-1">
                              <span
                                className={`text-xs font-bold ${
                                  item.saldoTotalML === 0
                                    ? 'text-rose-400'
                                    : item.saldoTotalML < 5
                                      ? 'text-amber-300'
                                      : 'text-slate-100'
                                }`}
                              >
                                {item.saldoTotalML} un.
                              </span>

                              <div className="flex flex-wrap items-center justify-center gap-1">
                                {item.isFullStock ? (
                                  <span className="inline-flex items-center rounded border border-amber-400/40 bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                                    ⚡ Full ({item.saldoFull} un.)
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center rounded border border-sky-400/40 bg-sky-400/15 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                                    🏢 Próprio ({item.saldoProprio} un.)
                                  </span>
                                )}

                                {item.alertaEstoque === 'esgotado' && (
                                  <span className="inline-flex items-center rounded border border-rose-500/50 bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">
                                    🔴 Esgotado
                                  </span>
                                )}
                                {item.alertaEstoque === 'critico' && (
                                  <span className="inline-flex items-center rounded border border-amber-500/50 bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                                    🟡 Crítico
                                  </span>
                                )}
                              </div>

                              {item.temDivergencia && (
                                <span
                                  className="mt-0.5 inline-flex items-center rounded border border-amber-500/50 bg-amber-950/70 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 whitespace-nowrap"
                                  title={`Divergência: ML possui ${item.saldoTotalML} un. enquanto o UpSeller tem ${item.upSellerStock} un.`}
                                >
                                  ⚠️ UpSeller: {item.upSellerStock} un.
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="font-tabular px-3 py-3 text-center align-top">
                            {item.realMetrics ? (
                              <div className="inline-flex flex-col items-center gap-1">
                                <div className="text-sky-300 font-semibold">
                                  {item.realMetrics.janelas[periodWinKey].visitas.toLocaleString('pt-BR')} vis.
                                </div>
                                <div className="text-emerald-400 font-bold">
                                  {item.realMetrics.janelas[periodWinKey].unidades} un. ·{' '}
                                  <span className="text-amber-300">
                                    {item.realMetrics.janelas[periodWinKey].taxaConversaoPct.toFixed(1)}%
                                  </span>
                                </div>
                                <PurchaseHistorySparkline
                                  historicoDiario={item.realMetrics.historicoDiario}
                                  historicoHorario={item.realMetrics.historicoHorario}
                                  horarioPico={item.realMetrics.horarioPico}
                                />
                              </div>
                            ) : (
                              <div className="inline-flex flex-col items-center gap-1">
                                <span className="text-emerald-400 font-semibold">
                                  {item.vendasHoje} un.
                                </span>
                                {item.tipo === 'Meu Anuncio' && hasConnectedOAuth && (
                                  <DataOriginBadge origin="leitura_direta" />
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-3 pl-3 pr-4 text-right align-top">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {item.tipo === 'Meu Anuncio' &&
                                (item.realMetrics?.itemId ||
                                  extractMlbIdFromText(item.url) ||
                                  extractMlbIdFromText(item.id)) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleRunProfitDiagnosis({
                                        itemId:
                                          item.realMetrics?.itemId ||
                                          extractMlbIdFromText(item.url) ||
                                          extractMlbIdFromText(item.id) ||
                                          item.id,
                                        contaId: item.realMetrics?.contaId || selectedAccountId,
                                        precoPromocional: item.hasPromo
                                          ? item.precoPromocional
                                          : null,
                                        promocaoNome: item.promocaoNome || null,
                                      })
                                    }
                                    data-testid={`listing-ai-diagnosis-${item.id}`}
                                    className="inline-flex items-center gap-1 rounded-lg border border-amber-400/45 bg-amber-500/15 px-2 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
                                    title="Gerar diagnóstico acionável de lucro com IA (Gemini 3.5 Flash Lite)"
                                  >
                                    <Sparkles className="h-3 w-3" />
                                  </button>
                                )}
                              {item.realMetrics && onOpenInRescue && (
                                <button
                                  type="button"
                                  onClick={() => onOpenInRescue(item.realMetrics!)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                                  title="Resgatar / Diagnosticar anúncio com dados oficiais"
                                >
                                  <LifeBuoy className="h-3 w-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                data-testid={`edit-listing-btn-${item.id}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#334155] bg-slate-900/80 px-2.5 py-1 text-xs font-semibold text-sky-300 hover:border-sky-400 hover:text-white"
                                title="Editar anúncio"
                              >
                                <Pencil className="h-3 w-3" />
                                <span className="hidden sm:inline">Editar</span>
                              </button>
                              {!isConfirmingDelete ? (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  data-testid={`delete-listing-btn-${item.id}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                                  title="Excluir anúncio"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  <span className="hidden sm:inline">Excluir</span>
                                </button>
                              ) : (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleConfirmDelete(item)}
                                    data-testid={`confirm-delete-btn-${item.id}`}
                                    className="rounded bg-rose-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-rose-400 disabled:opacity-60"
                                  >
                                    {isBusy ? '...' : 'Confirmar'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="rounded border border-[#334155] px-2 py-1 text-[11px] text-slate-300 hover:text-white"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Visualização em Cards */
            <div className="space-y-3">
              {finalFilteredListings.map((item) => {
                const breakdown = item.currentBreakdown;
                const promoBreakdown = item.promoBreakdown;
                const isConfirmingDelete = confirmDeleteId === item.id;
                const isBusy = busyId === item.id;
                const isSelected = selectedListingIds.has(item.id);

                return (
                  <article
                    key={item.id}
                    data-testid={`managed-listing-${item.id}`}
                    className={`glass-card listing-card-interactive rounded-2xl p-4 ${
                      isSelected
                        ? 'border border-sky-400/60 bg-sky-500/10'
                        : !item.currentTargetMet && item.tipo === 'Meu Anuncio'
                          ? 'border border-amber-500/35'
                          : ''
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectListing(item.id)}
                            aria-label={`Selecionar ${item.titulo || item.grupoProduto}`}
                            className="h-4 w-4 cursor-pointer rounded border-slate-600 bg-slate-900 text-sky-400 focus:ring-sky-400"
                          />
                          <span
                            className={`font-semibold ${
                              item.tipo === 'Meu Anuncio'
                                ? 'text-emerald-400'
                                : 'text-amber-300'
                            }`}
                          >
                            {item.tipo === 'Meu Anuncio'
                              ? 'Meu Anúncio'
                              : 'Concorrente'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-sky-300 font-medium">{item.marketplace}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-sky-300 font-semibold">
                            SKU: {item.sellerSku || item.grupoProduto || item.id}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.full ? 'Full' : 'Envio Normal'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.catalogo ? 'Catálogo' : 'Individual'}</span>
                          {item.tipo === 'Meu Anuncio' && (
                            <>
                              {(hasConnectedOAuth || item.realMetrics) && (
                                <DataOriginBadge
                                  origin="leitura_direta"
                                  detail="API Oficial ML"
                                />
                              )}
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                  item.currentTargetMet
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-amber-500/15 text-amber-300'
                                }`}
                              >
                                {item.currentTargetMet ? '🎯 Na Meta' : '⚠️ Abaixo da Meta'}
                              </span>
                            </>
                          )}
                        </div>

                        <h3 className="mt-1.5 truncate text-sm font-bold text-slate-100">
                          {item.titulo || item.grupoProduto}
                        </h3>

                        <div className="font-tabular mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                          <span>
                            Preço atual:{' '}
                            {item.hasPromo && item.originalPrice > item.precoPromocional && (
                              <span className="mr-1.5 text-slate-400 line-through">
                                {formatBrl(item.originalPrice)}
                              </span>
                            )}
                            <strong className="text-sky-300">
                              {formatBrl(item.preco)}
                            </strong>
                          </span>
                          {item.tipo === 'Meu Anuncio' && (
                            <>
                              <div className="inline-flex items-center gap-1.5">
                                <span>Custo{item.matchedCostFromUpSeller ? ' (UpSeller)' : ''}:</span>
                                {editingCostListingId === item.id ? (
                                  <div className="inline-flex items-center gap-1">
                                    <span className="text-slate-400 text-xs">R$</span>
                                    <input
                                      type="number"
                                      step="0.01"
                                      min="0"
                                      autoFocus
                                      value={inlineCostValue}
                                      onChange={(e) => setInlineCostValue(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          void handleSaveInlineListingCost(item);
                                        } else if (e.key === 'Escape') {
                                          setEditingCostListingId(null);
                                        }
                                      }}
                                      className="w-20 rounded border border-sky-400 bg-slate-900 px-1.5 py-0.5 text-xs text-white focus:outline-none"
                                      placeholder="0,00"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => void handleSaveInlineListingCost(item)}
                                      disabled={inlineCostSavingId === item.id}
                                      title="Confirmar (Enter)"
                                      className="rounded bg-emerald-500 p-1 text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                                    >
                                      {inlineCostSavingId === item.id ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <Check className="h-3 w-3" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingCostListingId(null)}
                                      disabled={inlineCostSavingId === item.id}
                                      title="Cancelar (Esc)"
                                      className="rounded border border-slate-600 p-1 text-slate-400 hover:text-white"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1">
                                    <strong
                                      className={
                                        item.resolvedCusto > 0
                                          ? 'text-slate-100'
                                          : 'text-amber-300 font-semibold'
                                      }
                                    >
                                      {item.resolvedCusto > 0
                                        ? formatBrl(item.resolvedCusto)
                                        : '⚠️ Sem Custo'}
                                    </strong>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingCostListingId(item.id);
                                        setInlineCostValue(
                                          item.resolvedCusto > 0 ? String(item.resolvedCusto) : ''
                                        );
                                      }}
                                      title="Editar Custo Direto (✏️)"
                                      className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-sky-300 transition"
                                    >
                                      <Pencil className="h-3 w-3" />
                                    </button>
                                  </div>
                                )}
                              </div>
                              <span>
                                Lucro Atual:{' '}
                                <strong
                                  className={
                                    breakdown.lucroLiquido >= 0
                                      ? 'text-emerald-400'
                                      : 'text-rose-400'
                                  }
                                >
                                  {formatBrl(breakdown.lucroLiquido)} (
                                  {breakdown.margemPct.toFixed(1)}%)
                                </strong>
                              </span>
                              {item.hasPromo && (
                                <span>
                                  Lucro na Promo:{' '}
                                  <strong
                                    className={
                                      promoBreakdown.lucroLiquido > 0
                                        ? item.promoTargetMet
                                          ? 'text-emerald-300'
                                          : 'text-amber-300'
                                        : 'text-rose-400'
                                    }
                                  >
                                    {formatBrl(promoBreakdown.lucroLiquido)} (
                                    {promoBreakdown.margemPct.toFixed(1)}%)
                                  </strong>
                                </span>
                              )}
                            </>
                          )}
                          <div className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border border-[#334155]/60 bg-slate-900/60 px-2 py-1">
                            <span>
                              Estoque ML:{' '}
                              <strong
                                className={
                                  item.saldoTotalML === 0
                                    ? 'text-rose-400 font-bold'
                                    : item.saldoTotalML < 5
                                      ? 'text-amber-300 font-bold'
                                      : 'text-slate-100 font-bold'
                                }
                              >
                                {item.saldoTotalML} un.
                              </strong>
                            </span>

                            {item.isFullStock ? (
                              <span className="inline-flex items-center rounded border border-amber-400/40 bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                                ⚡ Full ({item.saldoFull} un.)
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded border border-sky-400/40 bg-sky-400/15 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                                🏢 Próprio ({item.saldoProprio} un.)
                              </span>
                            )}

                            {item.alertaEstoque === 'esgotado' && (
                              <span className="inline-flex items-center rounded border border-rose-500/50 bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-300">
                                🔴 Esgotado
                              </span>
                            )}
                            {item.alertaEstoque === 'critico' && (
                              <span className="inline-flex items-center rounded border border-amber-500/50 bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                                🟡 Crítico
                              </span>
                            )}

                            {item.temDivergencia && (
                              <span
                                className="inline-flex items-center rounded border border-amber-500/50 bg-amber-950/70 px-1.5 py-0.5 text-[9px] font-bold text-amber-300"
                                title={`Divergência: ML possui ${item.saldoTotalML} un. enquanto o UpSeller tem ${item.upSellerStock} un.`}
                              >
                                ⚠️ Divergência: ML ({item.saldoTotalML} un.) vs. UpSeller ({item.upSellerStock} un.)
                              </span>
                            )}
                          </div>
                          {item.realMetrics ? (
                            <>
                              <span>
                                Visitas ({mlMetricsPeriod}):{' '}
                                <strong className="text-sky-300">
                                  {item.realMetrics.janelas[periodWinKey].visitas.toLocaleString('pt-BR')}
                                </strong>
                              </span>
                              <span>
                                Vendas ({mlMetricsPeriod}):{' '}
                                <strong className="text-emerald-400">
                                  {item.realMetrics.janelas[periodWinKey].unidades} un.
                                </strong>
                              </span>
                              <span>
                                Conversão:{' '}
                                <strong className="text-amber-300">
                                  {item.realMetrics.janelas[periodWinKey].taxaConversaoPct.toFixed(2)}%
                                </strong>
                              </span>
                            </>
                          ) : (
                            <span>
                              Vendas 24h:{' '}
                              <strong className="text-emerald-400">
                                {item.vendasHoje} un.
                              </strong>
                            </span>
                          )}
                        </div>

                        {item.buyBoxInfo && (
                          <div
                            className={`mt-2.5 rounded-xl border px-3 py-2 text-xs ${
                              item.buyBoxInfo.status === 'ganhando'
                                ? 'border-emerald-500/45 bg-emerald-500/10'
                                : item.buyBoxInfo.status === 'perdendo'
                                  ? 'border-rose-500/45 bg-rose-500/10'
                                  : 'border-[#334155]/70 bg-slate-900/50'
                            }`}
                          >
                            {item.buyBoxInfo.status === 'ganhando' ? (
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-emerald-300">
                                  🏆 Ganhando Buy Box
                                </span>
                                <span className="font-tabular text-slate-200">
                                  {item.buyBoxInfo.secondPlacePrice != null
                                    ? `2º colocado: ${formatBrl(item.buyBoxInfo.secondPlacePrice)} (diferença de ${formatBrl(Math.abs(item.buyBoxInfo.priceDiffToSecond ?? 0))})`
                                    : 'Única oferta ativa no catálogo'}
                                </span>
                              </div>
                            ) : item.buyBoxInfo.status === 'perdendo' ? (
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-bold text-rose-300">
                                    ⚠️ Perdendo Buy Box · Líder atual: {formatBrl(item.buyBoxInfo.leaderPrice)}
                                  </span>
                                </div>
                                {item.buyBoxMatchProfit && (
                                  <div className="font-tabular text-[11px]">
                                    {!item.buyBoxMatchProfit.hasCost ? (
                                      <span className="text-amber-300">
                                        Cadastre o custo para validar lucro e Meta de Lucro ao cobrir {formatBrl(item.buyBoxInfo.leaderPrice)}
                                      </span>
                                    ) : item.buyBoxMatchProfit.lucroPositivo &&
                                      item.buyBoxMatchProfit.atingeMeta ? (
                                      <span className="text-emerald-300 font-semibold">
                                        ✅ Cobrir mantém lucro líquido positivo ({formatBrl(item.buyBoxMatchProfit.lucroLiquido)} · {item.buyBoxMatchProfit.margemPct.toFixed(1)}%) e acima da Meta ({item.buyBoxMatchProfit.metaLabel})
                                      </span>
                                    ) : item.buyBoxMatchProfit.lucroPositivo ? (
                                      <span className="text-amber-300 font-semibold">
                                        🟡 Cobrir gera lucro ({formatBrl(item.buyBoxMatchProfit.lucroLiquido)} · {item.buyBoxMatchProfit.margemPct.toFixed(1)}%), abaixo da Meta ({item.buyBoxMatchProfit.metaLabel})
                                      </span>
                                    ) : (
                                      <span className="text-rose-300 font-semibold">
                                        🔴 Cobrir {formatBrl(item.buyBoxInfo.leaderPrice)} gera prejuízo ({formatBrl(item.buyBoxMatchProfit.lucroLiquido)})
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">
                                Catálogo sem ofertas comparáveis no momento
                              </span>
                            )}
                          </div>
                        )}

                        {item.realMetrics && (
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#334155]/70 bg-slate-900/50 px-3 py-2">
                            <span className="text-[11px] font-medium text-slate-400">
                              Histórico real de compras ({item.realMetrics.janelas.d30.pedidos} pedidos pagos em 30d)
                            </span>
                            <PurchaseHistorySparkline
                              historicoDiario={item.realMetrics.historicoDiario}
                              historicoHorario={item.realMetrics.historicoHorario}
                              horarioPico={item.realMetrics.horarioPico}
                            />
                          </div>
                        )}

                        {/* Destaque Visual de Promoção Ativa / Elegível */}
                        {item.isActivePromo && (
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs">
                            <span className="font-bold text-emerald-300">
                              ✅ Você já ativou esta promoção
                              {item.promocaoNome ? ` (${item.promocaoNome})` : ''}
                            </span>
                            <span className="font-tabular text-slate-200">
                              <span className="line-through text-slate-400 mr-1.5">
                                {formatBrl(item.originalPrice)}
                              </span>
                              <strong className="text-emerald-300">
                                {formatBrl(item.precoPromocional)}
                              </strong>{' '}
                              ·{' '}
                              <strong
                                className={
                                  promoBreakdown.lucroLiquido > 0
                                    ? 'text-emerald-300'
                                    : 'text-rose-400'
                                }
                              >
                                {promoBreakdown.lucroLiquido > 0
                                  ? 'Lucro Positivo'
                                  : 'Margem Negativa'}
                              </strong>
                            </span>
                          </div>
                        )}

                        {item.isEligiblePromo && (
                          <div
                            className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                              item.isPromoValid
                                ? 'border-emerald-500/45 bg-emerald-500/10'
                                : 'border-rose-500/45 bg-rose-500/10'
                            }`}
                          >
                            <span
                              className={`font-bold ${
                                item.isPromoValid ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              {item.isPromoValid
                                ? '🔥 Promoção Disponível — Vale Ativar'
                                : '⚠️ Promoção Disponível — Risco de Prejuízo'}
                            </span>
                            <span className="font-tabular text-slate-200">
                              {item.promocaoNome ? `${item.promocaoNome} · ` : ''}
                              Preço Promo: <strong>{formatBrl(item.precoPromocional)}</strong>
                              {item.descontoPct > 0 ? ` (-${item.descontoPct.toFixed(0)}%)` : ''}
                            </span>
                          </div>
                        )}

                        {item.url && (
                          <div className="mt-2">
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex max-w-full items-center gap-1 truncate text-[11px] text-slate-400 hover:text-sky-300"
                            >
                              <ExternalLink className="h-3 w-3 shrink-0" />
                              <span className="truncate">{item.url}</span>
                            </a>
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {item.tipo === 'Meu Anuncio' &&
                          (item.realMetrics?.itemId ||
                            extractMlbIdFromText(item.url) ||
                            extractMlbIdFromText(item.id)) && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleRunProfitDiagnosis({
                                  itemId:
                                    item.realMetrics?.itemId ||
                                    extractMlbIdFromText(item.url) ||
                                    extractMlbIdFromText(item.id) ||
                                    item.id,
                                  contaId: item.realMetrics?.contaId || selectedAccountId,
                                  precoPromocional: item.hasPromo
                                    ? item.precoPromocional
                                    : null,
                                  promocaoNome: item.promocaoNome || null,
                                })
                              }
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 whitespace-nowrap shrink-0"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              Diagnóstico IA
                            </button>
                          )}
                        {item.realMetrics && onOpenInRescue && (
                          <button
                            type="button"
                            onClick={() => onOpenInRescue(item.realMetrics!)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 whitespace-nowrap shrink-0"
                          >
                            <LifeBuoy className="h-3.5 w-3.5" />
                            Resgatar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          data-testid={`edit-listing-btn-${item.id}`}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:border-sky-400 hover:text-white whitespace-nowrap shrink-0"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Editar
                        </button>

                        {!isConfirmingDelete ? (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            data-testid={`delete-listing-btn-${item.id}`}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 whitespace-nowrap shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Excluir
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleConfirmDelete(item)}
                              data-testid={`confirm-delete-btn-${item.id}`}
                              className="inline-flex min-h-[36px] items-center rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-rose-400 disabled:opacity-60 whitespace-nowrap shrink-0"
                            >
                              {isBusy ? 'Excluindo...' : 'Confirmar Exclusão'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="inline-flex min-h-[36px] items-center rounded-xl border border-[#334155] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
                            >
                              Cancelar
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Painel de Sugestões Automáticas */}
        <aside
          aria-label="Sugestões Automáticas"
          className="glass-card rounded-2xl p-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#334155]/80 pb-3">
            <h2 className="font-display flex items-center gap-2 text-sm font-bold text-slate-100">
              <Lightbulb className="h-4 w-4 text-amber-300" />
              Sugestões Automáticas
            </h2>
            <span className="font-tabular text-xs font-semibold text-sky-300">
              {suggestions.length}
            </span>
          </div>

          {suggestions.length === 0 ? (
            <p className="mt-4 text-xs leading-relaxed text-slate-400">
              Seus anúncios estão bem posicionados no momento ou ainda não há dados cruzados de
              Buy Box/margem suficientes para gerar recomendações.
            </p>
          ) : (
            <ul className="mt-4 max-h-[560px] space-y-3 overflow-y-auto pr-1">
              {suggestions.map((sug, idx) => {
                const badgeClass =
                  sug.prioridade === 'alta'
                    ? 'text-rose-400'
                    : sug.prioridade === 'media'
                      ? 'text-amber-300'
                      : 'text-emerald-400';

                return (
                  <li
                    key={`${sug.listingId}-${sug.categoria}-${idx}`}
                    className="rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-bold ${badgeClass}`}>
                        {sug.categoria}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {sug.grupoProduto}
                      </span>
                    </div>

                    <p className="mt-1.5 font-semibold text-slate-100">
                      {sug.acaoCurta}
                    </p>
                    <p className="mt-1 leading-relaxed text-slate-400">
                      {sug.detalhe}
                    </p>

                    <button
                      type="button"
                      onClick={() => handleApplySuggestion(sug)}
                      className="mt-2.5 inline-flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20"
                    >
                      <Pencil className="h-3 w-3" />
                      {sug.precoSugerido !== undefined
                        ? `Aplicar ${formatBrl(sug.precoSugerido)} / Editar`
                        : 'Editar Anúncio'}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
          </div>
        </div>
      )}

      {/* Modal de Edição Completa */}
      {editingListing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-edit-title"
        >
          <div className="glass-card max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6">
            <div className="mb-4 flex items-center justify-between border-b border-[#334155]/80 pb-3">
              <div>
                <h2
                  id="modal-edit-title"
                  className="font-display text-lg font-bold text-slate-100"
                >
                  Editar Anúncio Monitorado
                </h2>
                <p className="text-xs text-slate-400">
                  Atualização direta na base de dados da operação
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingListing(null)}
                aria-label="Fechar edição"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit-tipo"
                    className="mb-1.5 block text-xs font-medium text-slate-400"
                  >
                    Tipo
                  </label>
                  <select
                    id="edit-tipo"
                    value={editTipo}
                    onChange={(e) =>
                      setEditTipo(e.target.value as 'Meu Anuncio' | 'Concorrente')
                    }
                    className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  >
                    <option value="Meu Anuncio">Meu Anuncio</option>
                    <option value="Concorrente">Concorrente</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-mkt"
                    className="mb-1.5 block text-xs font-medium text-slate-400"
                  >
                    Marketplace (Brasil)
                  </label>
                  <select
                    id="edit-mkt"
                    value={editMarketplace}
                    onChange={(e) =>
                      setEditMarketplace(e.target.value as MarketplaceName)
                    }
                    className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  >
                    <option value="Mercado Livre">Mercado Livre (.com.br)</option>
                    <option value="Shopee">Shopee (.com.br)</option>
                    <option value="Magalu">Magalu (magazineluiza.com.br)</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-grupo"
                  className="mb-1.5 block text-xs font-medium text-slate-400"
                >
                  Grupo de Produto
                </label>
                <input
                  id="edit-grupo"
                  type="text"
                  value={editGrupo}
                  onChange={(e) => setEditGrupo(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-url"
                  className="mb-1.5 block text-xs font-medium text-slate-400"
                >
                  URL do Anúncio (somente .com.br)
                </label>
                <input
                  id="edit-url"
                  type="url"
                  value={editUrl}
                  onChange={(e) => setEditUrl(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="edit-preco"
                    className="mb-1.5 block text-xs font-medium text-slate-400"
                  >
                    Preço (R$)
                  </label>
                  <input
                    id="edit-preco"
                    type="number"
                    min="0"
                    step="0.01"
                    value={editPreco}
                    onChange={(e) => setEditPreco(Number(e.target.value))}
                    className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-custo"
                    className="mb-1.5 block text-xs font-medium text-slate-400"
                  >
                    Meu Custo (R$)
                  </label>
                  <input
                    id="edit-custo"
                    type="number"
                    min="0"
                    step="0.01"
                    value={editCusto}
                    onChange={(e) => setEditCusto(Number(e.target.value))}
                    className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-imposto"
                    className="mb-1.5 block text-xs font-medium text-slate-400"
                  >
                    Imposto (%)
                  </label>
                  <input
                    id="edit-imposto"
                    type="number"
                    min="0"
                    max="60"
                    step="0.1"
                    value={editImposto}
                    onChange={(e) => setEditImposto(Number(e.target.value))}
                    className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-comissao"
                    className="mb-1.5 block text-xs font-medium text-slate-400"
                  >
                    Comissão (%)
                  </label>
                  <input
                    id="edit-comissao"
                    type="number"
                    min="0"
                    max="50"
                    step="0.1"
                    value={editComissao}
                    onChange={(e) => setEditComissao(Number(e.target.value))}
                    className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-taxa"
                    className="mb-1.5 block text-xs font-medium text-slate-400"
                  >
                    Taxa Fixa (R$)
                  </label>
                  <input
                    id="edit-taxa"
                    type="number"
                    min="0"
                    step="0.01"
                    value={editTaxaFixa}
                    onChange={(e) => setEditTaxaFixa(Number(e.target.value))}
                    className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-frete"
                    className="mb-1.5 block text-xs font-medium text-slate-400"
                  >
                    Frete Est. (R$)
                  </label>
                  <input
                    id="edit-frete"
                    type="number"
                    min="0"
                    step="0.01"
                    value={editFrete}
                    onChange={(e) => setEditFrete(Number(e.target.value))}
                    className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>

              {editError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingListing(null)}
                  className="min-h-[40px] rounded-xl border border-[#334155] px-4 py-2 text-sm font-medium text-slate-300 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  data-testid="save-edit-listing-btn"
                  className="min-h-[40px] rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
                >
                  {savingEdit ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Modal Configurar Meta de Lucro */}
      {profitTargetModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-listings-profit-target-title"
        >
          <div className="glass-card max-h-[92vh] w-full max-w-md rounded-2xl border border-[#334155] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#334155]/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl border border-sky-500/40 bg-sky-500/15 p-2 text-sky-400">
                  <Target className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="modal-listings-profit-target-title"
                    className="font-display text-base font-bold text-slate-100"
                  >
                    {profitTarget ? 'Editar Meta de Lucro' : 'Adicionar Meta de Lucro'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Referência usada para validar promoções e destacar margens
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
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Tipo de Meta
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTargetFormType('pct');
                      setTargetError('');
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      targetFormType === 'pct'
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : 'border-[#334155] bg-slate-900/70 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    Margem Líquida (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTargetFormType('brl');
                      setTargetError('');
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      targetFormType === 'brl'
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : 'border-[#334155] bg-slate-900/70 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    Lucro Mínimo (R$)
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="listings-profit-target-value"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  {targetFormType === 'pct'
                    ? 'Margem Líquida Alvo (%)'
                    : 'Lucro Líquido Alvo por Unidade / Operação (R$)'}
                </label>
                <input
                  id="listings-profit-target-value"
                  type="text"
                  value={targetFormValue}
                  onChange={(e) => setTargetFormValue(e.target.value)}
                  placeholder={targetFormType === 'pct' ? 'Ex: 20' : 'Ex: 25,00'}
                  className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>

              {targetError && (
                <p className="text-xs font-medium text-rose-400">{targetError}</p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                {profitTarget && (
                  <button
                    type="button"
                    disabled={targetSaving}
                    onClick={() => void handleDeleteProfitTarget()}
                    className="mr-auto rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                  >
                    Excluir Meta
                  </button>
                )}
                <button
                  type="button"
                  disabled={targetSaving}
                  onClick={() => setProfitTargetModalOpen(false)}
                  className="min-h-[38px] rounded-xl border border-[#334155] px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={targetSaving}
                  onClick={() => void handleSaveProfitTarget()}
                  className="min-h-[38px] rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-60"
                >
                  {targetSaving ? 'Salvando...' : 'Salvar Meta'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Diagnóstico Acionável de Lucro via IA Real (gemini-3.5-flash-lite) */}
      {diagnosisOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-ai-profit-diagnosis-title"
          data-testid="ai-profit-diagnosis-modal"
        >
          <div className="glass-card max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-amber-500/35 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#334155]/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl border border-amber-400/45 bg-amber-500/15 p-2 text-amber-300">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="modal-ai-profit-diagnosis-title"
                    className="font-display text-base font-bold text-slate-100"
                  >
                    Diagnóstico Acionável de Lucro (IA Real)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Anúncio {diagnosisTargetId} · Análise exclusiva com números reais OAuth, UpSeller e Gastos
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDiagnosisOpen(false)}
                aria-label="Fechar diagnóstico"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {diagnosisLoading ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-xs text-slate-300">
                <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
                <span>
                  Lendo métricas oficiais do Mercado Livre e consultando gemini-3.5-flash-lite...
                </span>
              </div>
            ) : diagnosisError ? (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
                {diagnosisError}
              </div>
            ) : diagnosisData ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                      <Lightbulb className="h-3.5 w-3.5" />
                      {diagnosisData.recomendacao.tipoAcao.replace(/_/g, ' ').toUpperCase()}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      Modelo: {diagnosisData.modelUsed}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white">
                    {diagnosisData.recomendacao.acaoPrincipal}
                  </div>
                  <p className="text-xs leading-relaxed text-slate-200">
                    {diagnosisData.recomendacao.diagnosticoCurto}
                  </p>
                  {diagnosisData.recomendacao.precoSugerido !== null && (
                    <div className="font-tabular pt-1 text-xs font-bold text-sky-300">
                      Preço Sugerido pela IA: {formatBrl(diagnosisData.recomendacao.precoSugerido)}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 font-tabular text-xs">
                  <div className="rounded-xl border border-[#334155]/80 bg-slate-900/70 p-2.5">
                    <div className="text-[10px] text-slate-400">Preço Atual / Promo</div>
                    <div className="mt-0.5 font-bold text-slate-100">
                      {formatBrl(
                        diagnosisData.dadosReais.precoPromocional ??
                          diagnosisData.dadosReais.precoAtual
                      )}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#334155]/80 bg-slate-900/70 p-2.5">
                    <div className="text-[10px] text-slate-400">Custo + Gastos Rateio</div>
                    <div className="mt-0.5 font-bold text-slate-100">
                      {diagnosisData.dadosReais.custoUpSeller !== null
                        ? formatBrl(diagnosisData.dadosReais.custoUpSeller)
                        : 'Sem custo'}{' '}
                      {diagnosisData.dadosReais.gastoOperacionalRateado > 0 && (
                        <span className="text-amber-300 font-normal">
                          (+{formatBrl(diagnosisData.dadosReais.gastoOperacionalRateado)})
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#334155]/80 bg-slate-900/70 p-2.5">
                    <div className="text-[10px] text-slate-400">Lucro Real (c/ Gastos)</div>
                    <div
                      className={`mt-0.5 font-bold ${
                        (diagnosisData.dadosReais.lucroLiquidoPromocao ??
                          diagnosisData.dadosReais.lucroLiquidoAtual ??
                          0) > 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {diagnosisData.dadosReais.lucroLiquidoPromocao !== null
                        ? formatBrl(diagnosisData.dadosReais.lucroLiquidoPromocao)
                        : diagnosisData.dadosReais.lucroLiquidoAtual !== null
                          ? formatBrl(diagnosisData.dadosReais.lucroLiquidoAtual)
                          : '—'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#334155]/80 bg-slate-900/70 p-2.5">
                    <div className="text-[10px] text-slate-400">
                      Preço Ideal ({diagnosisData.dadosReais.metaLucroLabel})
                    </div>
                    <div className="mt-0.5 font-bold text-sky-300">
                      {diagnosisData.dadosReais.precoIdealParaMeta !== null &&
                      diagnosisData.dadosReais.precoIdealParaMeta > 0
                        ? formatBrl(diagnosisData.dadosReais.precoIdealParaMeta)
                        : '—'}
                    </div>
                  </div>
                </div>

                {diagnosisData.recomendacao.passosPraticos.length > 0 && (
                  <div className="rounded-xl border border-[#334155]/80 bg-slate-900/60 p-4 space-y-2">
                    <h3 className="text-xs font-bold text-slate-200">
                      Passos Práticos Recomendados
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {diagnosisData.recomendacao.passosPraticos.map((passo, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="font-mono font-bold text-amber-300">
                            {idx + 1}.
                          </span>
                          <span>{passo}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {diagnosisData.recomendacao.impactoEstimado && (
                  <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-200">
                    <strong className="text-sky-100">Impacto Esperado:</strong>{' '}
                    {diagnosisData.recomendacao.impactoEstimado}
                  </div>
                )}

                <div className="font-tabular flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 border-t border-[#334155]/70 pt-3">
                  <span>
                    30d Reais: {diagnosisData.dadosReais.vendasReais30d} vendas ·{' '}
                    {diagnosisData.dadosReais.visitasReais30d.toLocaleString('pt-BR')} visitas (
                    {diagnosisData.dadosReais.taxaConversao30dPct.toFixed(2)}% conv.)
                  </span>
                  <button
                    type="button"
                    onClick={() => setDiagnosisOpen(false)}
                    className="rounded-xl border border-[#334155] px-4 py-1.5 text-xs font-semibold text-slate-200 hover:border-sky-400 hover:text-white"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
