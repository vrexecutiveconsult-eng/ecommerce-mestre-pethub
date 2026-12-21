import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  ImageOff,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  evaluateCriticalTitleCompatibility,
  formatBrl,
  matchesMultiWordNormalizedSearch,
  normalizeSkuKey,
  rankUpSellerSuggestionsForMlListing,
  safeFetchJson,
  stripCatalogPrefixFromTitle,
  type InventoryCostItem,
  type SkuMapRelationshipRecord,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import {
  StockMappingModal,
  type SyncedMlMappingListing,
} from './StockMappingModal';

interface CustosMapeamentoResponse {
  ok?: boolean;
  contaId?: string;
  resumo?: {
    totalAnunciosMl: number;
    totalVinculados: number;
    totalSemVinculo: number;
    totalComCusto: number;
    totalSemCusto: number;
    vinculosExatos: number;
    vinculosManuais: number;
    baseUpSellerTotal: number;
  };
  itens?: SyncedMlMappingListing[];
  baseUpSeller?: InventoryCostItem[];
  relacoesManuais?: SkuMapRelationshipRecord[];
  error?: string;
}

interface SkippedConflictItem {
  mlbId: string;
  contaId: string;
  skuUpSeller: string;
  tituloUpSeller: string;
  tituloMl: string;
  motivos: string[];
}

interface StockMappingViewProps {
  authToken: string;
  usuario: string;
  selectedAccountId: string;
  hasConnectedOAuth: boolean;
  inventoryItems: InventoryCostItem[];
  importedNotice?: string;
  onDismissImportedNotice?: () => void;
  onCountsChange?: (counts: { mapped: number; pending: number }) => void;
  onMappingChanged?: () => void;
}

function SmallMlThumb({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  if (!src || failed) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#334155] bg-slate-900 text-slate-500">
        <ImageOff className="h-4 w-4" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-10 w-10 shrink-0 rounded-lg border border-[#334155] bg-white/95 object-contain p-0.5"
    />
  );
}

export function StockMappingView({
  authToken,
  usuario,
  selectedAccountId,
  hasConnectedOAuth,
  inventoryItems,
  importedNotice = '',
  onDismissImportedNotice,
  onCountsChange,
  onMappingChanged,
}: StockMappingViewProps) {
  const [loading, setLoading] = useState(false);
  const [autoMapping, setAutoMapping] = useState(false);
  const [clearingAuto, setClearingAuto] = useState(false);
  const [confirmClearAutoOpen, setConfirmClearAutoOpen] = useState(false);
  const [savingLink, setSavingLink] = useState(false);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [autoMapConflicts, setAutoMapConflicts] = useState<SkippedConflictItem[]>([]);

  const [mlListings, setMlListings] = useState<SyncedMlMappingListing[]>([]);
  const [baseUpSeller, setBaseUpSeller] = useState<InventoryCostItem[]>(inventoryItems);
  const [relacoes, setRelacoes] = useState<SkuMapRelationshipRecord[]>([]);

  const [viewMode, setViewMode] = useState<'upseller' | 'ml_sem_custo'>('upseller');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'pendentes' | 'mapeados'>('todos');
  const [searchQuery, setSearchQuery] = useState('');

  // Alvo sempre identificado por SKU único normalizado (nunca por índice da lista filtrada/paginada)
  const [modalTargetSkuNorm, setModalTargetSkuNorm] = useState<string | null>(null);
  const [modalTargetSnapshot, setModalTargetSnapshot] =
    useState<InventoryCostItem | null>(null);
  const [modalLinkedMlbId, setModalLinkedMlbId] = useState<string | null>(null);

  // Quando o usuário clica em "Mapear" direto em um anúncio ML sem vínculo, abre seletor explícito de SKU
  const [mlQuickMapTarget, setMlQuickMapTarget] =
    useState<SyncedMlMappingListing | null>(null);
  const [mlQuickMapSearch, setMlQuickMapSearch] = useState('');

  const fetchMappingData = useCallback(
    async (refresh = false) => {
      if (!authToken) return;
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (selectedAccountId && selectedAccountId !== 'all') {
          params.set('contaId', selectedAccountId);
        }
        if (refresh) {
          params.set('refresh', '1');
        }
        const res = await safeFetchJson<CustosMapeamentoResponse>(
          `/api/custos/mapeamento?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${authToken}`,
              'Accept-Language': 'pt-BR,pt;q=0.9',
            },
          }
        );
        if (!res.ok || !res.data?.ok) {
          setError(
            res.data?.error ||
              res.error ||
              'Não foi possível carregar os vínculos de estoque e anúncios.'
          );
          return;
        }
        setMlListings(Array.isArray(res.data.itens) ? res.data.itens : []);
        setBaseUpSeller(
          Array.isArray(res.data.baseUpSeller) && res.data.baseUpSeller.length > 0
            ? res.data.baseUpSeller
            : inventoryItems
        );
        setRelacoes(
          Array.isArray(res.data.relacoesManuais) ? res.data.relacoesManuais : []
        );
      } catch {
        setError('Erro de comunicação ao carregar o Mapeamento de Estoque.');
      } finally {
        setLoading(false);
      }
    },
    [authToken, selectedAccountId, inventoryItems]
  );

  useEffect(() => {
    void fetchMappingData(false);
  }, [fetchMappingData]);

  // Vincula cada item do UpSeller ao anúncio ML correspondente respeitando prioridade manual e trava estrita
  const upSellerRows = useMemo(() => {
    const mlByMlb = new Map<string, SyncedMlMappingListing>();
    const mlBySku = new Map<string, SyncedMlMappingListing[]>();
    for (const ml of mlListings) {
      mlByMlb.set(ml.mlbId.toUpperCase(), ml);
      const skuNorm = normalizeSkuKey(ml.sellerSku);
      if (skuNorm) {
        const list = mlBySku.get(skuNorm) || [];
        list.push(ml);
        mlBySku.set(skuNorm, list);
      }
    }

    const relBySku = new Map<string, SkuMapRelationshipRecord>();
    const relByMlb = new Map<string, SkuMapRelationshipRecord>();
    for (const rel of relacoes) {
      const sNorm = normalizeSkuKey(rel.skuUpSeller);
      const mUpper = rel.mlbId.toUpperCase();
      const prevSkuRel = sNorm ? relBySku.get(sNorm) : undefined;
      const isRelManual =
        rel.tipoVinculo === 'manual' || rel.tipoVinculo === 'troca_manual';
      if (sNorm && (!prevSkuRel || isRelManual)) {
        relBySku.set(sNorm, rel);
      }
      const prevMlbRel = mUpper ? relByMlb.get(mUpper) : undefined;
      if (mUpper && (!prevMlbRel || isRelManual)) {
        relByMlb.set(mUpper, rel);
      }
    }

    return baseUpSeller.map((inv) => {
      const cleanTitle = stripCatalogPrefixFromTitle(inv.titulo || inv.sku);
      const sNorm = normalizeSkuKey(inv.sku);
      const savedRel = sNorm ? relBySku.get(sNorm) : undefined;
      const relType = String(savedRel?.tipoVinculo || '').trim().toLowerCase();
      const isSavedManual = relType === 'manual' || relType === 'troca_manual';

      let linkedMl: SyncedMlMappingListing | null = null;
      let effectiveRel: SkuMapRelationshipRecord | null = savedRel || null;
      let blockedConflicts: string[] = [];

      if (savedRel) {
        const candidateMl = mlByMlb.get(savedRel.mlbId.toUpperCase()) || null;
        if (isSavedManual) {
          linkedMl = candidateMl;
        } else if (candidateMl) {
          const compat = evaluateCriticalTitleCompatibility({
            upSellerTitle: cleanTitle,
            upSellerSku: inv.sku,
            mlTitle: stripCatalogPrefixFromTitle(candidateMl.titulo || candidateMl.mlbId),
            mlSku: candidateMl.sellerSku || '',
          });
          if (compat.compatible) {
            linkedMl = candidateMl;
          } else {
            effectiveRel = null;
            blockedConflicts = compat.conflictReasons;
          }
        }
      }

      if (!linkedMl && !effectiveRel && sNorm) {
        const exactCandidates = mlBySku.get(sNorm) || [];
        for (const cand of exactCandidates) {
          // Não rouba anúncio que já foi vinculado manualmente a outro SKU
          const boundToOther = relByMlb.get(cand.mlbId.toUpperCase());
          if (
            boundToOther &&
            normalizeSkuKey(boundToOther.skuUpSeller) !== sNorm
          ) {
            continue;
          }
          const compat = evaluateCriticalTitleCompatibility({
            upSellerTitle: cleanTitle,
            upSellerSku: inv.sku,
            mlTitle: stripCatalogPrefixFromTitle(cand.titulo || cand.mlbId),
            mlSku: cand.sellerSku || '',
          });
          if (compat.compatible) {
            linkedMl = cand;
            break;
          }
          if (blockedConflicts.length === 0) {
            blockedConflicts = compat.conflictReasons;
          }
        }
      }

      const mapped = Boolean(linkedMl || effectiveRel);
      const tipoVinculo = mapped
        ? effectiveRel?.tipoVinculo || linkedMl?.tipoVinculo || 'sku_exato'
        : 'pendente';

      return {
        skuNorm: sNorm,
        item: { ...inv, titulo: cleanTitle },
        linkedMl,
        manualRel: effectiveRel,
        mapped,
        tipoVinculo,
        blockedConflicts,
      };
    });
  }, [baseUpSeller, mlListings, relacoes]);

  // Resolve o objeto exato da linha clicada pelo SKU normalizado
  const modalUpSellerItem = useMemo(() => {
    if (!modalTargetSkuNorm) return null;
    const liveRow = upSellerRows.find((r) => r.skuNorm === modalTargetSkuNorm);
    if (liveRow) return liveRow.item;
    if (
      modalTargetSnapshot &&
      normalizeSkuKey(modalTargetSnapshot.sku) === modalTargetSkuNorm
    ) {
      return modalTargetSnapshot;
    }
    return null;
  }, [modalTargetSkuNorm, modalTargetSnapshot, upSellerRows]);

  const counts = useMemo(() => {
    const mapped = upSellerRows.filter((r) => r.mapped).length;
    const pending = upSellerRows.length - mapped;
    const autoRelCount = relacoes.filter((r) => {
      const t = String(r.tipoVinculo || '').trim().toLowerCase();
      return t !== 'manual' && t !== 'troca_manual';
    }).length;
    const mlSemCusto = mlListings.filter((m) => m.status_custo === 'Sem Custo').length;
    const pctCoverage =
      upSellerRows.length > 0
        ? Math.round((mapped / upSellerRows.length) * 100)
        : 0;
    return {
      totalUpSeller: upSellerRows.length,
      mapped,
      pending,
      autoRelCount,
      totalMl: mlListings.length,
      mlSemCusto,
      pctCoverage,
    };
  }, [upSellerRows, relacoes, mlListings]);

  useEffect(() => {
    onCountsChange?.({ mapped: counts.mapped, pending: counts.pending });
  }, [counts.mapped, counts.pending, onCountsChange]);

  const filteredUpSellerRows = useMemo(() => {
    const q = searchQuery.trim();
    return upSellerRows.filter((row) => {
      if (statusFilter === 'mapeados' && !row.mapped) return false;
      if (statusFilter === 'pendentes' && row.mapped) return false;
      if (!q) return true;
      return matchesMultiWordNormalizedSearch(
        `${row.item.sku} ${row.item.titulo} ${row.linkedMl?.mlbId || ''} ${row.linkedMl?.titulo || ''} ${row.linkedMl?.sellerSku || ''}`,
        q
      );
    });
  }, [upSellerRows, statusFilter, searchQuery]);

  const filteredMlSemCusto = useMemo(() => {
    const q = searchQuery.trim();
    return mlListings.filter((m) => {
      if (m.status_custo === 'Com Custo' && statusFilter === 'pendentes') return false;
      if (m.status_custo !== 'Com Custo' && statusFilter === 'mapeados') return false;
      if (!q) return true;
      return matchesMultiWordNormalizedSearch(
        `${m.mlbId} ${m.titulo} ${m.sellerSku} ${m.skuUpSellerVinculado || ''}`,
        q
      );
    });
  }, [mlListings, statusFilter, searchQuery]);

  const mlQuickMapTopSuggestions = useMemo(() => {
    if (!mlQuickMapTarget) return [];
    return rankUpSellerSuggestionsForMlListing({
      mlTitle: stripCatalogPrefixFromTitle(mlQuickMapTarget.titulo),
      mlSku: mlQuickMapTarget.sellerSku || '',
      upSellerItems: upSellerRows.map((r) => r.item),
      limit: 3,
    });
  }, [mlQuickMapTarget, upSellerRows]);

  const filteredQuickMapSkus = useMemo(() => {
    if (!mlQuickMapTarget) return [];
    const q = mlQuickMapSearch.trim();
    if (!q) return upSellerRows;
    return upSellerRows.filter((r) =>
      matchesMultiWordNormalizedSearch(`${r.item.sku} ${r.item.titulo}`, q)
    );
  }, [mlQuickMapTarget, mlQuickMapSearch, upSellerRows]);

  const openModalForUpSellerItem = (
    item: InventoryCostItem,
    linkedMlbId: string | null
  ) => {
    const sNorm = normalizeSkuKey(item.sku);
    if (!sNorm) return;
    setModalError('');
    setModalTargetSkuNorm(sNorm);
    setModalTargetSnapshot({
      ...item,
      titulo: stripCatalogPrefixFromTitle(item.titulo || item.sku),
    });
    setModalLinkedMlbId(linkedMlbId);
  };

  const closeModal = () => {
    setModalTargetSkuNorm(null);
    setModalTargetSnapshot(null);
    setModalLinkedMlbId(null);
    setModalError('');
  };

  const handleAutoMap = async () => {
    if (!authToken || autoMapping) return;
    setAutoMapping(true);
    setFeedback(null);
    setAutoMapConflicts([]);
    setError('');
    try {
      const body: Record<string, string> = {};
      if (selectedAccountId && selectedAccountId !== 'all') {
        body.contaId = selectedAccountId;
      }
      const res = await safeFetchJson<{
        ok?: boolean;
        mappedCount?: number;
        conflictCount?: number;
        skippedConflicts?: SkippedConflictItem[];
        message?: string;
        skuMapRelationships?: SkuMapRelationshipRecord[];
        error?: string;
      }>('/api/custos/mapear-automatico', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify(body),
      });
      if (!res.ok || !res.data?.ok) {
        setFeedback({
          type: 'error',
          text:
            res.data?.error ||
            res.error ||
            'Falha ao executar mapeamento automático por SKU.',
        });
        return;
      }
      if (Array.isArray(res.data.skuMapRelationships)) {
        setRelacoes(res.data.skuMapRelationships);
      }
      if (Array.isArray(res.data.skippedConflicts)) {
        setAutoMapConflicts(res.data.skippedConflicts);
      }
      setFeedback({
        type: 'ok',
        text:
          res.data.message ||
          `Mapeamento automático concluído: ${res.data.mappedCount ?? 0} vínculo(s) criado(s).`,
      });
      await fetchMappingData(false);
      onMappingChanged?.();
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de comunicação ao mapear SKUs automaticamente.',
      });
    } finally {
      setAutoMapping(false);
    }
  };

  const handleClearAutomaticLinks = async () => {
    if (!authToken || clearingAuto) return;
    setClearingAuto(true);
    setConfirmClearAutoOpen(false);
    setFeedback(null);
    setAutoMapConflicts([]);
    setError('');
    try {
      const body: Record<string, unknown> = { limparAutomaticos: true };
      if (selectedAccountId && selectedAccountId !== 'all') {
        body.contaId = selectedAccountId;
      }
      const res = await safeFetchJson<{
        ok?: boolean;
        deletedCount?: number;
        preservedManualCount?: number;
        message?: string;
        skuMapRelationships?: SkuMapRelationshipRecord[];
        error?: string;
      }>('/api/custos/desvincular', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify(body),
      });
      if (!res.ok || !res.data?.ok) {
        setFeedback({
          type: 'error',
          text:
            res.data?.error ||
            res.error ||
            'Erro ao limpar vínculos automáticos antigos.',
        });
        return;
      }
      if (Array.isArray(res.data.skuMapRelationships)) {
        setRelacoes(res.data.skuMapRelationships);
      }
      setFeedback({
        type: 'ok',
        text:
          res.data.message ||
          `Limpeza concluída: ${res.data.deletedCount ?? 0} vínculo(s) automático(s) removido(s).`,
      });
      await fetchMappingData(false);
      onMappingChanged?.();
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de comunicação ao limpar vínculos automáticos.',
      });
    } finally {
      setClearingAuto(false);
    }
  };

  const handleConfirmLinkPair = async (
    ml: SyncedMlMappingListing,
    targetSkuUpSeller: string,
    previousMlbId: string | null = null
  ) => {
    const skuNorm = normalizeSkuKey(targetSkuUpSeller);
    const exactItem =
      upSellerRows.find((r) => r.skuNorm === skuNorm)?.item ||
      (modalTargetSnapshot && normalizeSkuKey(modalTargetSnapshot.sku) === skuNorm
        ? modalTargetSnapshot
        : null);

    if (!exactItem || savingLink) return;
    setSavingLink(true);
    setModalError('');
    setFeedback(null);
    try {
      const effectiveContaId =
        ml.contaId ||
        (selectedAccountId !== 'all' ? selectedAccountId : exactItem.contaId || '');
      const res = await safeFetchJson<{
        ok?: boolean;
        message?: string;
        savedPair?: { skuUpSeller: string; mlbId: string; contaId: string };
        previousMlbIdRemoved?: string | null;
        custo_real?: number | null;
        margem_real?: number | null;
        lucro_liquido?: number | null;
        skuMapRelationships?: SkuMapRelationshipRecord[];
        error?: string;
      }>('/api/custos/vincular', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          contaId: effectiveContaId,
          mlbId: ml.mlbId,
          mlbIdAnterior:
            previousMlbId && previousMlbId.toUpperCase() !== ml.mlbId.toUpperCase()
              ? previousMlbId
              : undefined,
          skuUpSeller: exactItem.sku,
          tituloMl: ml.titulo,
          sellerSku: ml.sellerSku,
          preco: ml.preco,
          trocar: Boolean(
            previousMlbId && previousMlbId.toUpperCase() !== ml.mlbId.toUpperCase()
          ),
        }),
      });
      if (!res.ok || !res.data?.ok) {
        const msg =
          res.data?.error ||
          res.error ||
          'Não foi possível salvar o vínculo em SKU_Map_Relationship.';
        setModalError(msg);
        setFeedback({ type: 'error', text: msg });
        return;
      }

      // Atualização imediata do estado local com o par exato retornado pelo servidor
      if (Array.isArray(res.data.skuMapRelationships)) {
        setRelacoes(res.data.skuMapRelationships);
      }
      const savedMlbUpper = (res.data.savedPair?.mlbId || ml.mlbId).toUpperCase();
      const removedPrevUpper = res.data.previousMlbIdRemoved?.toUpperCase() || null;
      const savedSku = res.data.savedPair?.skuUpSeller || exactItem.sku;
      setMlListings((prev) =>
        prev.map((entry) => {
          const upper = entry.mlbId.toUpperCase();
          if (upper === savedMlbUpper) {
            return {
              ...entry,
              vinculado: true,
              tipoVinculo: 'vinculo_manual',
              skuUpSellerVinculado: savedSku,
              tituloUpSellerVinculado: exactItem.titulo,
              custo_real:
                res.data?.custo_real !== undefined
                  ? res.data.custo_real
                  : exactItem.custoCompra > 0
                    ? exactItem.custoCompra
                    : null,
              status_custo:
                (res.data?.custo_real ?? exactItem.custoCompra) > 0
                  ? 'Com Custo'
                  : 'Sem Custo',
              margem_real:
                res.data?.margem_real !== undefined
                  ? res.data.margem_real
                  : entry.margem_real,
              lucro_liquido:
                res.data?.lucro_liquido !== undefined
                  ? res.data.lucro_liquido
                  : entry.lucro_liquido,
              conflitoAutoBloqueado: [],
            };
          }
          if (removedPrevUpper && upper === removedPrevUpper) {
            return {
              ...entry,
              vinculado: false,
              tipoVinculo: 'sem_vinculo',
              skuUpSellerVinculado: null,
              tituloUpSellerVinculado: null,
              custo_real: null,
              status_custo: 'Sem Custo',
              margem_real: null,
              lucro_liquido: null,
            };
          }
          return entry;
        })
      );

      closeModal();
      setMlQuickMapTarget(null);
      setMlQuickMapSearch('');
      setFeedback({
        type: 'ok',
        text:
          res.data.message ||
          `Vínculo confirmado: ${savedSku} ↔ ${savedMlbUpper}.`,
      });
      await fetchMappingData(false);
      onMappingChanged?.();
    } catch {
      setModalError('Erro de comunicação ao salvar vínculo manual.');
    } finally {
      setSavingLink(false);
    }
  };

  const handleUnlink = async (
    mlbId: string,
    contaId: string,
    skuUpSeller = ''
  ) => {
    if (savingLink) return;
    setSavingLink(true);
    setModalError('');
    setFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        deletedCount?: number;
        message?: string;
        skuMapRelationships?: SkuMapRelationshipRecord[];
        error?: string;
      }>('/api/custos/desvincular', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          mlbId,
          contaId,
          skuUpSeller: skuUpSeller || undefined,
        }),
      });
      if (!res.ok || !res.data?.ok) {
        setFeedback({
          type: 'error',
          text: res.data?.error || res.error || 'Erro ao desvincular anúncio.',
        });
        return;
      }

      if (Array.isArray(res.data.skuMapRelationships)) {
        setRelacoes(res.data.skuMapRelationships);
      }
      const targetMlbUpper = mlbId.toUpperCase();
      setMlListings((prev) =>
        prev.map((entry) =>
          entry.mlbId.toUpperCase() === targetMlbUpper
            ? {
                ...entry,
                vinculado: false,
                tipoVinculo: 'sem_vinculo',
                skuUpSellerVinculado: null,
                tituloUpSellerVinculado: null,
                custo_real: null,
                status_custo: 'Sem Custo',
                margem_real: null,
                lucro_liquido: null,
              }
            : entry
        )
      );

      closeModal();
      setFeedback({
        type: 'ok',
        text:
          res.data.message ||
          `Vínculo removido: ${skuUpSeller || mlbId} ↔ ${mlbId}.`,
      });
      await fetchMappingData(false);
      onMappingChanged?.();
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de comunicação ao remover vínculo.',
      });
    } finally {
      setSavingLink(false);
    }
  };

  const handleQuickMapFromMl = (ml: SyncedMlMappingListing) => {
    const linkedSkuNorm = normalizeSkuKey(ml.skuUpSellerVinculado || '');
    if (linkedSkuNorm) {
      const existingRow = upSellerRows.find((r) => r.skuNorm === linkedSkuNorm);
      if (existingRow) {
        openModalForUpSellerItem(existingRow.item, ml.mlbId);
        return;
      }
    }
    if (baseUpSeller.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Importe uma planilha do UpSeller em "Estoque, Lucro & Termômetro" antes de vincular anúncios.',
      });
      return;
    }
    // Sem SKU vinculado -> abre seletor explícito para o usuário escolher o SKU exato daquele anúncio ML
    setMlQuickMapSearch('');
    setMlQuickMapTarget(ml);
  };

  return (
    <div className="space-y-5" data-testid="stock-mapping-view">
      {importedNotice && (
        <div
          role="status"
          data-testid="stock-mapping-import-notice"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/45 bg-emerald-500/12 px-4 py-3 text-xs text-emerald-100"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{importedNotice}</span>
          </div>
          {onDismissImportedNotice && (
            <button
              type="button"
              onClick={onDismissImportedNotice}
              className="rounded-lg px-2 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/20"
            >
              Dispensar
            </button>
          )}
        </div>
      )}

      {/* Cabeçalho e Ações */}
      <section className="glass-card rounded-2xl border border-[#334155] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link2 className="h-4 w-4 text-sky-400" />
              <h2 className="font-display text-base font-bold text-slate-100">
                Mapeamento de Estoque (UpSeller ↔ Mercado Livre)
              </h2>
              <DataOriginBadge
                origin="leitura_direta"
                detail={`Isolado: ${usuario}`}
              />
            </div>
            <p className="text-xs text-slate-400">
              Trava estrita ativa: só vincula automaticamente se <strong className="text-slate-200">gramatura/peso, quantidade e sabor</strong> coincidirem. Vínculos confirmados são gravados em <strong className="text-slate-200">SKU_Map_Relationship</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={autoMapping || clearingAuto || loading || baseUpSeller.length === 0}
              onClick={() => void handleAutoMap()}
              data-testid="auto-map-sku-btn"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap"
            >
              {autoMapping ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Zap className="h-4 w-4" />
              )}
              ⚡ Mapear Automático por SKU
            </button>
            <button
              type="button"
              disabled={clearingAuto || autoMapping || loading}
              onClick={() => setConfirmClearAutoOpen((prev) => !prev)}
              data-testid="clear-auto-links-btn"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/12 px-3.5 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-50 whitespace-nowrap"
            >
              {clearingAuto && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              🧹 Limpar Vínculos Automáticos
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void fetchMappingData(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-sky-400/50 hover:text-white disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
          </div>
        </div>

        {/* Barra de confirmação inline para limpar vínculos automáticos */}
        {confirmClearAutoOpen && (
          <div
            data-testid="confirm-clear-auto-banner"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/45 bg-rose-500/10 px-4 py-3 text-xs text-rose-100"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <span>
                Remover todos os <strong>{counts.autoRelCount} vínculo(s) automático(s)</strong> salvos em <code className="font-mono">SKU_Map_Relationship</code> nesta conta? Vínculos confirmados manualmente serão preservados.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearAutoOpen(false)}
                className="rounded-lg border border-[#334155] bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-slate-300 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={clearingAuto}
                onClick={() => void handleClearAutomaticLinks()}
                data-testid="confirm-clear-auto-submit"
                className="rounded-lg bg-rose-500 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-400 disabled:opacity-50"
              >
                Confirmar limpeza
              </button>
            </div>
          </div>
        )}

        {/* KPIs Mapeados vs Pendentes */}
        <div className="font-tabular mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="stat-card-interactive rounded-xl border border-[#334155] bg-slate-900/70 p-3">
            <div className="font-sans text-[11px] text-slate-400">Itens UpSeller</div>
            <div className="mt-1 text-lg font-bold text-slate-100">
              {counts.totalUpSeller}
            </div>
          </div>
          <div className="stat-card-interactive rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3">
            <div className="font-sans text-[11px] text-emerald-300">🟢 Mapeados</div>
            <div
              data-testid="mapping-count-mapped"
              className="mt-1 text-lg font-bold text-emerald-300"
            >
              {counts.mapped}
            </div>
          </div>
          <div className="stat-card-interactive rounded-xl border border-amber-500/35 bg-amber-500/10 p-3">
            <div className="font-sans text-[11px] text-amber-300">🟡 Pendentes</div>
            <div
              data-testid="mapping-count-pending"
              className="mt-1 text-lg font-bold text-amber-300"
            >
              {counts.pending}
            </div>
          </div>
          <div className="stat-card-interactive rounded-xl border border-[#334155] bg-slate-900/70 p-3">
            <div className="font-sans text-[11px] text-slate-400">Anúncios ML</div>
            <div className="mt-1 text-lg font-bold text-sky-300">
              {counts.totalMl}
            </div>
          </div>
          <div className="stat-card-interactive rounded-xl border border-[#334155] bg-slate-900/70 p-3">
            <div className="font-sans text-[11px] text-slate-400">Cobertura</div>
            <div className="mt-1 text-lg font-bold text-slate-100">
              {counts.pctCoverage}%
            </div>
          </div>
        </div>
      </section>

      {!hasConnectedOAuth && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
          Conecte uma conta oficial do Mercado Livre via OAuth para carregar os anúncios reais e sugerir vínculos compatíveis.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] font-semibold underline opacity-80 hover:opacity-100"
          >
            Fechar
          </button>
        </div>
      )}

      {autoMapConflicts.length > 0 && (
        <div
          data-testid="auto-map-conflicts-panel"
          className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-100"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
              {autoMapConflicts.length} item(ns) bloqueado(s) pela trava estrita (mantidos como Pendentes)
            </div>
            <button
              type="button"
              onClick={() => setAutoMapConflicts([])}
              className="text-[11px] underline opacity-80 hover:opacity-100"
            >
              Ocultar
            </button>
          </div>
          <ul className="space-y-1 text-[11px] text-amber-100/90">
            {autoMapConflicts.slice(0, 8).map((c) => (
              <li key={`${c.contaId}-${c.mlbId}-${c.skuUpSeller}`}>
                <strong className="font-mono">{c.skuUpSeller}</strong> ↔{' '}
                <strong className="font-mono">{c.mlbId}</strong>:{' '}
                <span className="text-amber-300">{c.motivos.join(' · ')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Barra de Filtros */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/80 p-1">
            <button
              type="button"
              onClick={() => setViewMode('upseller')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                viewMode === 'upseller'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Itens UpSeller ({counts.totalUpSeller})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('ml_sem_custo')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                viewMode === 'ml_sem_custo'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Anúncios ML ({counts.totalMl})
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/80 p-1">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'pendentes', label: `🟡 Pendentes (${counts.pending})` },
                { id: 'mapeados', label: `🟢 Mapeados (${counts.mapped})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition whitespace-nowrap ${
                  statusFilter === f.id
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar por SKU, título ou MLB..."
            className="w-full rounded-xl border border-[#334155] bg-slate-950 py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Lista de Itens UpSeller */}
      {viewMode === 'upseller' ? (
        <div className="space-y-2.5">
          {loading && filteredUpSellerRows.length === 0 ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#334155] bg-slate-900/50 p-10 text-xs text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
              Carregando vínculos de estoque...
            </div>
          ) : filteredUpSellerRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#334155] bg-slate-900/40 p-10 text-center text-xs text-slate-400">
              {baseUpSeller.length === 0
                ? 'Nenhum item do UpSeller importado ainda. Importe sua planilha em "Estoque, Lucro & Termômetro" para iniciar o mapeamento automático.'
                : 'Nenhum item corresponde aos filtros atuais.'}
            </div>
          ) : (
            filteredUpSellerRows.map((row) => (
              <article
                key={`${row.item.contaId || 'all'}::${row.skuNorm}`}
                data-sku={row.item.sku}
                data-testid={`mapping-row-${row.item.sku}`}
                className={`listing-card-interactive flex flex-col gap-3 rounded-2xl border p-4 lg:flex-row lg:items-center lg:justify-between ${
                  row.mapped
                    ? 'border-emerald-500/35 bg-slate-900/75'
                    : 'border-amber-500/35 bg-slate-900/75'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                        row.mapped
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {row.mapped ? '🟢 Mapeado' : '🟡 Pendente'}
                    </span>
                    <span className="font-mono rounded border border-[#334155] bg-slate-950 px-2 py-0.5 text-[11px] font-bold text-sky-300">
                      {row.item.sku}
                    </span>
                    {row.tipoVinculo === 'sku_exato' && (
                      <span className="text-[10px] font-semibold text-emerald-300">
                        SKU exato compatível
                      </span>
                    )}
                    {(row.tipoVinculo === 'manual' ||
                      row.tipoVinculo === 'troca_manual' ||
                      row.tipoVinculo === 'vinculo_manual') && (
                      <span className="text-[10px] font-semibold text-sky-300">
                        Vínculo confirmado
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-slate-100">
                    {row.item.titulo}
                  </h3>

                  <div className="font-tabular flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                    <span>
                      Custo Médio:{' '}
                      <strong
                        className={
                          row.item.custoCompra > 0
                            ? 'text-emerald-300'
                            : 'text-amber-300'
                        }
                      >
                        {row.item.custoCompra > 0
                          ? formatBrl(row.item.custoCompra)
                          : 'Sem Custo'}
                      </strong>
                    </span>
                    <span>
                      Disponível:{' '}
                      <strong className="text-slate-100">
                        {row.item.estoqueAtual.toLocaleString('pt-BR')} un.
                      </strong>
                    </span>
                  </div>

                  {!row.mapped && row.blockedConflicts.length > 0 && (
                    <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                      <span>
                        Auto-vínculo bloqueado: {row.blockedConflicts.join(' · ')}
                      </span>
                    </div>
                  )}

                  {row.linkedMl && (
                    <div className="mt-2 flex items-center gap-2.5 rounded-xl border border-[#334155]/80 bg-slate-950/70 p-2">
                      <SmallMlThumb
                        src={row.linkedMl.thumbnail}
                        alt={row.linkedMl.titulo}
                      />
                      <div className="min-w-0 flex-1 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-sky-300">
                            {row.linkedMl.mlbId}
                          </span>
                          <span className="font-tabular text-slate-300">
                            {formatBrl(row.linkedMl.preco)}
                          </span>
                          {row.linkedMl.margem_real !== null && (
                            <span
                              className={`font-tabular font-semibold ${
                                row.linkedMl.margem_real >= 0
                                  ? 'text-emerald-300'
                                  : 'text-rose-400'
                              }`}
                            >
                              Margem: {row.linkedMl.margem_real.toFixed(1)}%
                            </span>
                          )}
                          {row.linkedMl.url && (
                            <a
                              href={row.linkedMl.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-slate-400 hover:text-sky-300"
                              title="Abrir no Mercado Livre"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                        <p className="truncate text-slate-200">
                          {stripCatalogPrefixFromTitle(row.linkedMl.titulo)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openModalForUpSellerItem(
                        row.item,
                        row.linkedMl?.mlbId || row.manualRel?.mlbId || null
                      )
                    }
                    data-testid={`open-mapping-modal-${row.item.sku}`}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition whitespace-nowrap ${
                      row.mapped
                        ? 'border border-[#334155] bg-slate-800/90 text-slate-100 hover:border-sky-400/50'
                        : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                    }`}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    🔗 {row.mapped ? 'Trocar Anúncio' : 'Mapear / Selecionar Anúncio'}
                  </button>
                  {row.mapped && (row.linkedMl || row.manualRel) && (
                    <button
                      type="button"
                      disabled={savingLink}
                      data-testid={`unlink-row-btn-${row.item.sku}`}
                      onClick={() =>
                        void handleUnlink(
                          row.linkedMl?.mlbId || row.manualRel!.mlbId,
                          row.linkedMl?.contaId || row.manualRel!.contaId,
                          row.item.sku
                        )
                      }
                      className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/12 px-3 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-50 whitespace-nowrap"
                    >
                      ❌ Desvincular
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      ) : (
        /* Lista de Anúncios ML */
        <div className="space-y-2.5">
          {filteredMlSemCusto.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#334155] bg-slate-900/40 p-10 text-center text-xs text-slate-400">
              Nenhum anúncio do Mercado Livre encontrado para os filtros selecionados.
            </div>
          ) : (
            filteredMlSemCusto.map((ml) => (
              <article
                key={`${ml.contaId}-${ml.mlbId}`}
                data-mlb={ml.mlbId}
                className={`listing-card-interactive flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                  ml.status_custo === 'Com Custo'
                    ? 'border-emerald-500/35 bg-slate-900/75'
                    : 'border-amber-500/35 bg-slate-900/75'
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <SmallMlThumb src={ml.thumbnail} alt={ml.titulo} />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`rounded border px-1.5 py-0.5 font-bold ${
                          ml.status_custo === 'Com Custo'
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {ml.status_custo === 'Com Custo'
                          ? '🟢 Com Custo'
                          : '🟡 Sem Custo'}
                      </span>
                      <span className="font-mono font-semibold text-sky-300">
                        {ml.mlbId}
                      </span>
                      {ml.sellerSku && (
                        <span className="font-mono text-slate-400">
                          SELLER_SKU: {ml.sellerSku}
                        </span>
                      )}
                      {ml.skuUpSellerVinculado && (
                        <span className="font-mono text-emerald-300">
                          ↔ {ml.skuUpSellerVinculado}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-100">
                      {stripCatalogPrefixFromTitle(ml.titulo)}
                    </h3>
                    {!ml.vinculado &&
                      ml.conflitoAutoBloqueado &&
                      ml.conflitoAutoBloqueado.length > 0 && (
                        <p className="flex items-center gap-1 text-[11px] text-amber-300">
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          Auto-vínculo bloqueado: {ml.conflitoAutoBloqueado.join(' · ')}
                        </p>
                      )}
                    <div className="font-tabular flex flex-wrap items-center gap-x-4 text-xs text-slate-300">
                      <span>
                        Preço ML: <strong>{formatBrl(ml.preco)}</strong>
                      </span>
                      <span>
                        Custo Médio:{' '}
                        <strong
                          className={
                            ml.custo_real !== null
                              ? 'text-emerald-300'
                              : 'text-amber-300'
                          }
                        >
                          {ml.custo_real !== null
                            ? formatBrl(ml.custo_real)
                            : 'Sem Custo'}
                        </strong>
                      </span>
                      {ml.margem_real !== null && (
                        <span
                          className={
                            ml.margem_real >= 0
                              ? 'text-emerald-300'
                              : 'text-rose-400'
                          }
                        >
                          Margem: <strong>{ml.margem_real.toFixed(1)}%</strong>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickMapFromMl(ml)}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-400 whitespace-nowrap"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    🔗 {ml.vinculado ? 'Trocar Vínculo' : 'Mapear SKU'}
                  </button>
                  {ml.vinculado && (
                    <button
                      type="button"
                      disabled={savingLink}
                      onClick={() =>
                        void handleUnlink(
                          ml.mlbId,
                          ml.contaId,
                          ml.skuUpSellerVinculado || ''
                        )
                      }
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/12 px-3 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-50 whitespace-nowrap"
                    >
                      ❌ Desvincular
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* Modal de mapeamento UpSeller -> ML (com confirmação explícita do par exato) */}
      <StockMappingModal
        open={Boolean(modalUpSellerItem)}
        upSellerItem={modalUpSellerItem}
        mlListings={mlListings}
        currentlyLinkedMlbId={modalLinkedMlbId}
        saving={savingLink}
        error={modalError}
        onClose={closeModal}
        onSelectMlListing={(ml, targetSku) =>
          void handleConfirmLinkPair(ml, targetSku, modalLinkedMlbId)
        }
        onUnlink={(mlbId, contaId, skuUpSeller) =>
          void handleUnlink(mlbId, contaId, skuUpSeller)
        }
      />

      {/* Seletor explícito de SKU UpSeller quando o usuário clica em "Mapear SKU" na aba Anúncios ML */}
      {mlQuickMapTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Selecionar SKU UpSeller para o anúncio Mercado Livre"
          data-testid="ml-quick-map-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#334155] bg-[#0F172A] shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#334155] px-5 py-4">
              <div className="flex min-w-0 items-start gap-3">
                <SmallMlThumb
                  src={mlQuickMapTarget.thumbnail}
                  alt={mlQuickMapTarget.titulo}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-slate-50">
                      Vincular SKU UpSeller
                    </h3>
                    <span className="font-mono rounded border border-sky-400/40 bg-sky-500/10 px-1.5 py-0.5 text-[11px] font-bold text-sky-300">
                      {mlQuickMapTarget.mlbId}
                    </span>
                    <span className="font-tabular text-[11px] font-semibold text-slate-300">
                      {formatBrl(mlQuickMapTarget.preco)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {stripCatalogPrefixFromTitle(mlQuickMapTarget.titulo)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={savingLink}
                onClick={() => {
                  setMlQuickMapTarget(null);
                  setMlQuickMapSearch('');
                  setModalError('');
                }}
                aria-label="Fechar janela de seleção de SKU"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="border-b border-[#334155] px-5 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  autoFocus
                  value={mlQuickMapSearch}
                  onChange={(e) => setMlQuickMapSearch(e.target.value)}
                  placeholder="Filtrar SKU ou título do UpSeller..."
                  data-testid="ml-quick-map-search"
                  className="w-full rounded-xl border border-[#334155] bg-slate-950 py-2.5 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
              {modalError && (
                <div
                  role="alert"
                  className="mt-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
                >
                  {modalError}
                </div>
              )}
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {/* Quando busca estiver vazia, mostra até 3 Sugestões Compatíveis com palavra-chave relevante */}
              {!mlQuickMapSearch.trim() && (
                <div className="space-y-2.5" data-testid="ml-quick-map-suggestions">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-400" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      Top 3 Sugestões Compatíveis
                    </h4>
                  </div>
                  {mlQuickMapTopSuggestions.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#334155] bg-slate-900/40 px-4 py-3 text-xs text-slate-400">
                      Nenhuma sugestão com palavra-chave relevante em comum foi encontrada automaticamente. Selecione o SKU exato na lista completa logo abaixo ou use a busca.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {mlQuickMapTopSuggestions.map((sug, idx) => (
                        <div
                          key={`sug-${sug.sku}`}
                          data-testid={`ml-quick-map-suggestion-${idx}`}
                          className="flex flex-col gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span className="rounded border border-amber-500/35 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                                #{idx + 1} · {sug.score}% similar
                              </span>
                              <span className="font-mono font-bold text-sky-300">
                                {sug.sku}
                              </span>
                              <span className="font-tabular text-slate-300">
                                Custo:{' '}
                                <strong
                                  className={
                                    sug.custoCompra > 0
                                      ? 'text-emerald-300'
                                      : 'text-amber-300'
                                  }
                                >
                                  {sug.custoCompra > 0
                                    ? formatBrl(sug.custoCompra)
                                    : 'Sem Custo'}
                                </strong>
                              </span>
                              <span className="font-tabular text-slate-300">
                                Estoque:{' '}
                                <strong className="text-slate-100">
                                  {sug.estoqueAtual.toLocaleString('pt-BR')} un.
                                </strong>
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-slate-100">
                              {sug.titulo}
                            </p>
                            {sug.motivosMatch.length > 0 && (
                              <p className="text-[11px] text-emerald-300/90">
                                {sug.motivosMatch.join(' · ')}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={savingLink}
                            onClick={() =>
                              void handleConfirmLinkPair(
                                mlQuickMapTarget,
                                sug.sku,
                                null
                              )
                            }
                            className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50 whitespace-nowrap"
                          >
                            {savingLink ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            Confirmar Vínculo
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Lista completa rolável de TODOS os SKUs importados do UpSeller */}
              <div className="space-y-2.5" data-testid="ml-quick-map-all-skus">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    {mlQuickMapSearch.trim()
                      ? `Resultados da busca (${filteredQuickMapSkus.length} de ${upSellerRows.length})`
                      : `Todos os SKUs UpSeller (${filteredQuickMapSkus.length})`}
                  </h4>
                  {mlQuickMapSearch.trim() && (
                    <button
                      type="button"
                      onClick={() => setMlQuickMapSearch('')}
                      className="text-[11px] font-semibold text-sky-300 hover:underline"
                    >
                      Limpar busca
                    </button>
                  )}
                </div>

                {filteredQuickMapSkus.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#334155] p-5 text-center text-xs text-slate-400">
                    Nenhum SKU encontrado para &quot;{mlQuickMapSearch}&quot;. Tente outra palavra (a busca ignora acentos, maiúsculas e ordem).
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredQuickMapSkus.map((r) => {
                      const compat = evaluateCriticalTitleCompatibility({
                        upSellerTitle: r.item.titulo,
                        upSellerSku: r.item.sku,
                        mlTitle: stripCatalogPrefixFromTitle(mlQuickMapTarget.titulo),
                        mlSku: mlQuickMapTarget.sellerSku || '',
                      });
                      return (
                        <div
                          key={`${r.item.contaId || 'all'}::${r.skuNorm}`}
                          data-testid={`ml-quick-map-row-${r.item.sku}`}
                          className={`flex flex-col gap-2 rounded-xl border p-3 transition sm:flex-row sm:items-center sm:justify-between ${
                            compat.compatible
                              ? 'border-[#334155] bg-slate-900/70 hover:border-sky-400/50'
                              : 'border-amber-500/35 bg-slate-900/50 hover:border-amber-400/55'
                          }`}
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                              <span className="font-mono font-bold text-sky-300">
                                {r.item.sku}
                              </span>
                              <span className="font-tabular text-slate-300">
                                Custo:{' '}
                                <strong
                                  className={
                                    r.item.custoCompra > 0
                                      ? 'text-emerald-300'
                                      : 'text-amber-300'
                                  }
                                >
                                  {r.item.custoCompra > 0
                                    ? formatBrl(r.item.custoCompra)
                                    : 'Sem Custo'}
                                </strong>
                              </span>
                              <span className="font-tabular text-slate-300">
                                Estoque:{' '}
                                <strong className="text-slate-100">
                                  {r.item.estoqueAtual.toLocaleString('pt-BR')} un.
                                </strong>
                              </span>
                            </div>
                            <p className="text-xs font-medium text-slate-100">
                              {r.item.titulo}
                            </p>
                            {!compat.compatible && (
                              <p className="flex items-center gap-1 text-[10px] text-amber-300">
                                <AlertTriangle className="h-3 w-3 shrink-0" />
                                {compat.conflictReasons.join(' · ')}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={savingLink}
                            onClick={() =>
                              void handleConfirmLinkPair(
                                mlQuickMapTarget,
                                r.item.sku,
                                null
                              )
                            }
                            className="inline-flex min-h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50 whitespace-nowrap"
                          >
                            {savingLink ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            Confirmar Vínculo
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
