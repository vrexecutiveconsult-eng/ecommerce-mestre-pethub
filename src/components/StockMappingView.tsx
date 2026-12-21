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
  Unlink,
  Zap,
} from 'lucide-react';
import {
  formatBrl,
  normalizeSkuKey,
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
  const [savingLink, setSavingLink] = useState(false);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const [mlListings, setMlListings] = useState<SyncedMlMappingListing[]>([]);
  const [baseUpSeller, setBaseUpSeller] = useState<InventoryCostItem[]>(inventoryItems);
  const [relacoes, setRelacoes] = useState<SkuMapRelationshipRecord[]>([]);

  const [viewMode, setViewMode] = useState<'upseller' | 'ml_sem_custo'>('upseller');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'pendentes' | 'mapeados'>('todos');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalUpSellerItem, setModalUpSellerItem] = useState<InventoryCostItem | null>(null);
  const [modalLinkedMlbId, setModalLinkedMlbId] = useState<string | null>(null);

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

  // Vincula cada item do UpSeller ao anúncio ML correspondente (manual > sku exato)
  const upSellerRows = useMemo(() => {
    const mlByMlb = new Map<string, SyncedMlMappingListing>();
    const mlBySku = new Map<string, SyncedMlMappingListing>();
    for (const ml of mlListings) {
      mlByMlb.set(ml.mlbId.toUpperCase(), ml);
      const skuNorm = normalizeSkuKey(ml.sellerSku);
      if (skuNorm && !mlBySku.has(skuNorm)) {
        mlBySku.set(skuNorm, ml);
      }
    }

    const relBySku = new Map<string, SkuMapRelationshipRecord>();
    for (const rel of relacoes) {
      const sNorm = normalizeSkuKey(rel.skuUpSeller);
      if (sNorm && !relBySku.has(sNorm)) {
        relBySku.set(sNorm, rel);
      }
    }

    return baseUpSeller.map((inv) => {
      const cleanTitle = stripCatalogPrefixFromTitle(inv.titulo || inv.sku);
      const sNorm = normalizeSkuKey(inv.sku);
      const manualRel = sNorm ? relBySku.get(sNorm) : undefined;
      const linkedFromRel = manualRel
        ? mlByMlb.get(manualRel.mlbId.toUpperCase())
        : undefined;
      const linkedFromMlList = mlListings.find(
        (m) => normalizeSkuKey(m.skuUpSellerVinculado || '') === sNorm && sNorm !== ''
      );
      const linkedFromExactSku = sNorm ? mlBySku.get(sNorm) : undefined;
      const linkedMl = linkedFromRel || linkedFromMlList || linkedFromExactSku || null;
      const mapped = Boolean(linkedMl || manualRel);
      const tipoVinculo = manualRel?.tipoVinculo || linkedMl?.tipoVinculo || 'pendente';

      return {
        item: { ...inv, titulo: cleanTitle },
        linkedMl,
        manualRel: manualRel || null,
        mapped,
        tipoVinculo,
      };
    });
  }, [baseUpSeller, mlListings, relacoes]);

  const counts = useMemo(() => {
    const mapped = upSellerRows.filter((r) => r.mapped).length;
    const pending = upSellerRows.length - mapped;
    const mlSemCusto = mlListings.filter((m) => m.status_custo === 'Sem Custo').length;
    const pctCoverage =
      upSellerRows.length > 0
        ? Math.round((mapped / upSellerRows.length) * 100)
        : 0;
    return {
      totalUpSeller: upSellerRows.length,
      mapped,
      pending,
      totalMl: mlListings.length,
      mlSemCusto,
      pctCoverage,
    };
  }, [upSellerRows, mlListings]);

  useEffect(() => {
    onCountsChange?.({ mapped: counts.mapped, pending: counts.pending });
  }, [counts.mapped, counts.pending, onCountsChange]);

  const filteredUpSellerRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return upSellerRows.filter((row) => {
      if (statusFilter === 'mapeados' && !row.mapped) return false;
      if (statusFilter === 'pendentes' && row.mapped) return false;
      if (!q) return true;
      const hay = `${row.item.sku} ${row.item.titulo} ${row.linkedMl?.mlbId || ''} ${row.linkedMl?.titulo || ''} ${row.linkedMl?.sellerSku || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [upSellerRows, statusFilter, searchQuery]);

  const filteredMlSemCusto = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mlListings.filter((m) => {
      if (m.status_custo === 'Com Custo' && statusFilter === 'pendentes') return false;
      if (m.status_custo !== 'Com Custo' && statusFilter === 'mapeados') return false;
      if (!q) return true;
      const hay = `${m.mlbId} ${m.titulo} ${m.sellerSku} ${m.skuUpSellerVinculado || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [mlListings, statusFilter, searchQuery]);

  const handleAutoMap = async () => {
    if (!authToken || autoMapping) return;
    setAutoMapping(true);
    setFeedback(null);
    setError('');
    try {
      const body: Record<string, string> = {};
      if (selectedAccountId && selectedAccountId !== 'all') {
        body.contaId = selectedAccountId;
      }
      const res = await safeFetchJson<{
        ok?: boolean;
        mappedCount?: number;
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

  const handleSelectMlForUpSeller = async (ml: SyncedMlMappingListing) => {
    if (!modalUpSellerItem || savingLink) return;
    setSavingLink(true);
    setModalError('');
    setFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        message?: string;
        error?: string;
      }>('/api/custos/vincular', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          contaId:
            ml.contaId ||
            (selectedAccountId !== 'all' ? selectedAccountId : modalUpSellerItem.contaId || ''),
          mlbId: ml.mlbId,
          skuUpSeller: modalUpSellerItem.sku,
          tituloMl: ml.titulo,
          sellerSku: ml.sellerSku,
          preco: ml.preco,
          trocar: Boolean(modalLinkedMlbId && modalLinkedMlbId !== ml.mlbId),
        }),
      });
      if (!res.ok || !res.data?.ok) {
        setModalError(
          res.data?.error ||
            res.error ||
            'Não foi possível salvar o vínculo em SKU_Map_Relationship.'
        );
        return;
      }
      setModalUpSellerItem(null);
      setModalLinkedMlbId(null);
      setFeedback({
        type: 'ok',
        text:
          res.data.message ||
          `Vínculo salvo: ${modalUpSellerItem.sku} ↔ ${ml.mlbId}.`,
      });
      await fetchMappingData(false);
      onMappingChanged?.();
    } catch {
      setModalError('Erro de comunicação ao salvar vínculo manual.');
    } finally {
      setSavingLink(false);
    }
  };

  const handleUnlink = async (mlbId: string, contaId: string) => {
    if (savingLink) return;
    setSavingLink(true);
    setModalError('');
    setFeedback(null);
    try {
      const res = await safeFetchJson<{ ok?: boolean; error?: string }>(
        '/api/custos/vincular',
        {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
          body: JSON.stringify({ mlbId, contaId }),
        }
      );
      if (!res.ok || !res.data?.ok) {
        setFeedback({
          type: 'error',
          text: res.data?.error || res.error || 'Erro ao desvincular anúncio.',
        });
        return;
      }
      setModalUpSellerItem(null);
      setModalLinkedMlbId(null);
      setFeedback({
        type: 'ok',
        text: `Vínculo removido para ${mlbId}.`,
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
    // Abre o modal usando o primeiro item UpSeller pendente ou o primeiro item da base
    const fallback =
      upSellerRows.find((r) => !r.mapped)?.item || baseUpSeller[0] || null;
    if (!fallback) {
      setFeedback({
        type: 'error',
        text: 'Importe uma planilha do UpSeller em "Estoque, Lucro & Termômetro" antes de vincular anúncios.',
      });
      return;
    }
    setModalError('');
    setModalUpSellerItem(fallback);
    setModalLinkedMlbId(ml.mlbId);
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

      {/* Cabeçalho e Botão ⚡ Mapear Automático */}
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
              Confirme os vínculos em <strong className="text-slate-200">SKU_Map_Relationship</strong> para atualizar automaticamente o Custo Médio e a margem líquida em Catálogo, Promoções e Ads (ROAS).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={autoMapping || loading || baseUpSeller.length === 0}
              onClick={() => void handleAutoMap()}
              data-testid="auto-map-sku-btn"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap shadow-sm"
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
              disabled={loading}
              onClick={() => void fetchMappingData(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-sky-400/50 hover:text-white disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
          </div>
        </div>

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
          Conecte uma conta oficial do Mercado Livre via OAuth para carregar os anúncios reais e sugerir vínculos por semelhança.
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
                key={`${row.item.contaId || 'all'}-${row.item.sku}-${row.item.id}`}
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
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold border ${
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
                        SKU exato
                      </span>
                    )}
                    {(row.tipoVinculo === 'manual' || row.tipoVinculo === 'troca_manual') && (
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

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setModalError('');
                      setModalUpSellerItem(row.item);
                      setModalLinkedMlbId(
                        row.linkedMl?.mlbId || row.manualRel?.mlbId || null
                      );
                    }}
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
                      onClick={() =>
                        void handleUnlink(
                          row.linkedMl?.mlbId || row.manualRel!.mlbId,
                          row.linkedMl?.contaId || row.manualRel!.contaId
                        )
                      }
                      title="Desvincular"
                      className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      <Unlink className="h-3.5 w-3.5" />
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
                        {ml.status_custo === 'Com Custo' ? '🟢 Com Custo' : '🟡 Sem Custo'}
                      </span>
                      <span className="font-mono font-semibold text-sky-300">
                        {ml.mlbId}
                      </span>
                      {ml.sellerSku && (
                        <span className="font-mono text-slate-400">
                          SELLER_SKU: {ml.sellerSku}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-100">
                      {stripCatalogPrefixFromTitle(ml.titulo)}
                    </h3>
                    <div className="font-tabular flex flex-wrap items-center gap-x-4 text-xs text-slate-300">
                      <span>Preço ML: <strong>{formatBrl(ml.preco)}</strong></span>
                      <span>
                        Custo Médio:{' '}
                        <strong className={ml.custo_real !== null ? 'text-emerald-300' : 'text-amber-300'}>
                          {ml.custo_real !== null ? formatBrl(ml.custo_real) : 'Sem Custo'}
                        </strong>
                      </span>
                      {ml.margem_real !== null && (
                        <span className={ml.margem_real >= 0 ? 'text-emerald-300' : 'text-rose-400'}>
                          Margem: <strong>{ml.margem_real.toFixed(1)}%</strong>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleQuickMapFromMl(ml)}
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-400 whitespace-nowrap"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  🔗 Mapear / Selecionar Anúncio
                </button>
              </article>
            ))
          )}
        </div>
      )}

      <StockMappingModal
        open={Boolean(modalUpSellerItem)}
        upSellerItem={modalUpSellerItem}
        mlListings={mlListings}
        currentlyLinkedMlbId={modalLinkedMlbId}
        saving={savingLink}
        error={modalError}
        onClose={() => {
          setModalUpSellerItem(null);
          setModalLinkedMlbId(null);
          setModalError('');
        }}
        onSelectMlListing={(ml) => void handleSelectMlForUpSeller(ml)}
        onUnlink={(mlbId, contaId) => void handleUnlink(mlbId, contaId)}
      />
    </div>
  );
}
