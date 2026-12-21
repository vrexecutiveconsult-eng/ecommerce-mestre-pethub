import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  ImageOff,
  Link2,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  evaluateCriticalTitleCompatibility,
  formatBrl,
  matchesMultiWordNormalizedSearch,
  normalizeSkuKey,
  rankMlSuggestionsForUpSellerItem,
  stripCatalogPrefixFromTitle,
  type InventoryCostItem,
} from '../utils/ecommerceLogic';

export interface SyncedMlMappingListing {
  contaId: string;
  nomeConta: string;
  mlbId: string;
  itemId: string;
  titulo: string;
  sellerSku: string;
  thumbnail: string;
  url: string;
  preco: number;
  estoqueMl: number;
  vinculado: boolean;
  tipoVinculo: string;
  skuUpSellerVinculado: string | null;
  tituloUpSellerVinculado: string | null;
  custo_real: number | null;
  status_custo: 'Com Custo' | 'Sem Custo';
  margem_real: number | null;
  lucro_liquido: number | null;
  conflitoAutoBloqueado?: string[];
}

interface StockMappingModalProps {
  open: boolean;
  upSellerItem: InventoryCostItem | null;
  mlListings: SyncedMlMappingListing[];
  currentlyLinkedMlbId?: string | null;
  linkedMlbIdsForCurrentSku?: string[];
  saving?: boolean;
  error?: string;
  onClose: () => void;
  onSelectMlListing: (ml: SyncedMlMappingListing, targetSkuUpSeller: string) => void;
  onUnlink?: (mlbId: string, contaId: string, skuUpSeller: string) => void;
}

function ListingThumb({
  src,
  alt,
  sizeClass = 'h-12 w-12',
}: {
  src?: string;
  alt: string;
  sizeClass?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  if (!src || failed) {
    return (
      <div
        className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-lg border border-[#334155] bg-slate-900/90 text-slate-500`}
        aria-hidden="true"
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
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 rounded-lg border border-[#334155] bg-white/95 object-contain p-0.5`}
    />
  );
}

export function StockMappingModal({
  open,
  upSellerItem,
  mlListings,
  currentlyLinkedMlbId = null,
  linkedMlbIdsForCurrentSku,
  saving = false,
  error = '',
  onClose,
  onSelectMlListing,
  onUnlink,
}: StockMappingModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCandidateMlbId, setSelectedCandidateMlbId] = useState<string | null>(
    null
  );

  const upSellerSkuNorm = normalizeSkuKey(upSellerItem?.sku || '');

  // Limpa busca e candidato selecionado sempre que o modal abre para outro SKU
  useEffect(() => {
    if (!open || !upSellerSkuNorm) {
      setSearchTerm('');
      setSelectedCandidateMlbId(null);
      return;
    }
    setSearchTerm('');
    setSelectedCandidateMlbId(null);
  }, [open, upSellerSkuNorm]);

  const cleanUpTitle = upSellerItem
    ? stripCatalogPrefixFromTitle(upSellerItem.titulo || upSellerItem.sku)
    : '';

  const topSuggestions = useMemo(() => {
    if (!upSellerItem) return [];
    return rankMlSuggestionsForUpSellerItem({
      upSellerSku: upSellerItem.sku,
      upSellerTitle: cleanUpTitle,
      mlListings,
      limit: 3,
    });
  }, [upSellerItem, cleanUpTitle, mlListings]);

  const mlById = useMemo(() => {
    const map = new Map<string, SyncedMlMappingListing>();
    for (const ml of mlListings) {
      map.set(ml.mlbId.toUpperCase(), ml);
    }
    return map;
  }, [mlListings]);

  const compatByMlbId = useMemo(() => {
    const map = new Map<
      string,
      ReturnType<typeof evaluateCriticalTitleCompatibility>
    >();
    if (!upSellerItem) return map;
    for (const ml of mlListings) {
      map.set(
        ml.mlbId.toUpperCase(),
        evaluateCriticalTitleCompatibility({
          upSellerTitle: cleanUpTitle,
          upSellerSku: upSellerItem.sku,
          mlTitle: stripCatalogPrefixFromTitle(ml.titulo || ml.mlbId),
          mlSku: ml.sellerSku || '',
        })
      );
    }
    return map;
  }, [upSellerItem, cleanUpTitle, mlListings]);

  const filteredMlListings = useMemo(() => {
    const q = searchTerm.trim();
    if (!q) return mlListings;
    return mlListings.filter((ml) =>
      matchesMultiWordNormalizedSearch(
        `${ml.titulo} ${ml.sellerSku} ${ml.mlbId} ${ml.nomeConta}`,
        q
      )
    );
  }, [mlListings, searchTerm]);

  const currentSkuLinkedMlbSet = useMemo(() => {
    const set = new Set<string>();
    if (currentlyLinkedMlbId) {
      set.add(currentlyLinkedMlbId.toUpperCase());
    }
    if (Array.isArray(linkedMlbIdsForCurrentSku)) {
      for (const m of linkedMlbIdsForCurrentSku) {
        if (m) set.add(m.toUpperCase());
      }
    }
    return set;
  }, [currentlyLinkedMlbId, linkedMlbIdsForCurrentSku]);

  const currentSkuLinkedMlbList = useMemo(
    () => Array.from(currentSkuLinkedMlbSet),
    [currentSkuLinkedMlbSet]
  );

  const selectedCandidate = selectedCandidateMlbId
    ? mlById.get(selectedCandidateMlbId.toUpperCase()) ?? null
    : null;

  const selectedCandidateCompat = selectedCandidate
    ? compatByMlbId.get(selectedCandidate.mlbId.toUpperCase()) ?? null
    : null;

  const formatLinkCountLabel = (count: number) =>
    count === 1 ? '1 anúncio' : `${count} anúncios`;

  if (!open || !upSellerItem) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Vincular item UpSeller a anúncio do Mercado Livre"
      data-testid="stock-mapping-modal"
      data-target-sku={upSellerItem.sku}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#334155] bg-[#0F172A] shadow-2xl">
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-3 border-b border-[#334155] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 shrink-0 text-sky-400" />
              <h2 className="font-display text-base font-bold text-slate-50">
                Mapear Item UpSeller → Anúncio Mercado Livre
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Selecione o anúncio desejado e clique em <strong className="text-slate-200">Confirmar Vínculo</strong> para gravar exatamente o par em <strong className="text-slate-200">SKU_Map_Relationship</strong>.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Fechar janela de mapeamento"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Corpo rolável */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Dados exatos do item do UpSeller clicado */}
          <div
            data-testid="stock-mapping-modal-source"
            className="rounded-xl border border-sky-500/35 bg-sky-500/5 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono rounded-md border border-sky-400/40 bg-slate-900 px-2 py-0.5 text-xs font-bold text-sky-300">
                  SKU: {upSellerItem.sku}
                </span>
                {currentSkuLinkedMlbList.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    Vinculado a {formatLinkCountLabel(currentSkuLinkedMlbList.length)}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium text-slate-400">
                N:1 ativo — adicionar outro anúncio mantém os atuais
              </span>
            </div>

            {currentSkuLinkedMlbList.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {currentSkuLinkedMlbList.map((mlbUpper) => {
                  const mlObj = mlById.get(mlbUpper);
                  return (
                    <span
                      key={mlbUpper}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-slate-900/80 px-2 py-1 text-[11px] text-emerald-200"
                    >
                      <span className="font-mono font-semibold">{mlbUpper}</span>
                      {onUnlink && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            onUnlink(
                              mlbUpper,
                              mlObj?.contaId || upSellerItem.contaId || '',
                              upSellerItem.sku
                            )
                          }
                          title={`Desvincular apenas ${mlbUpper}`}
                          className="rounded px-1 text-[10px] font-bold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          ×
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>
            )}

            <h3 className="mt-2 text-sm font-bold text-slate-100">
              {cleanUpTitle}
            </h3>

            <div className="font-tabular mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-300">
              <span>
                Custo Médio:{' '}
                <strong
                  className={
                    upSellerItem.custoCompra > 0 ? 'text-emerald-300' : 'text-amber-300'
                  }
                >
                  {upSellerItem.custoCompra > 0
                    ? formatBrl(upSellerItem.custoCompra)
                    : 'Sem Custo'}
                </strong>
              </span>
              <span>
                Estoque Disponível:{' '}
                <strong className="text-slate-100">
                  {upSellerItem.estoqueAtual.toLocaleString('pt-BR')} un.
                </strong>
              </span>
              {upSellerItem.categoria && (
                <span className="text-slate-400">
                  Categoria:{' '}
                  <strong className="text-slate-300">{upSellerItem.categoria}</strong>
                </span>
              )}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              {error}
            </div>
          )}

          {/* Top 3 Sugestões Estritamente Compatíveis */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Top 3 Sugestões Compatíveis (Trava Gramatura · Qtd · Sabor)
                </h4>
              </div>
            </div>

            {topSuggestions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#334155] p-4 text-center text-xs text-slate-400">
                Nenhuma sugestão automática passou na trava estrita de gramatura, quantidade e sabor. Use a busca manual abaixo para conferir e selecionar o anúncio correto.
              </div>
            ) : (
              <div className="space-y-2">
                {topSuggestions.map((sug, idx) => {
                  const fullMl = mlById.get(sug.mlbId.toUpperCase());
                  if (!fullMl) return null;
                  const isCurrentLink = currentSkuLinkedMlbSet.has(
                    fullMl.mlbId.toUpperCase()
                  );
                  const isCandidate =
                    selectedCandidate?.mlbId.toUpperCase() === fullMl.mlbId.toUpperCase();
                  const linkedOtherSku =
                    !isCurrentLink &&
                    fullMl.skuUpSellerVinculado &&
                    normalizeSkuKey(fullMl.skuUpSellerVinculado) !== upSellerSkuNorm
                      ? fullMl.skuUpSellerVinculado
                      : null;
                  return (
                    <div
                      key={`${sug.contaId}-${sug.mlbId}`}
                      data-testid={`mapping-suggestion-${idx}`}
                      className={`flex flex-col gap-3 rounded-xl border p-3 transition sm:flex-row sm:items-center sm:justify-between ${
                        isCandidate
                          ? 'border-sky-400 bg-sky-500/15'
                          : isCurrentLink
                            ? 'border-emerald-500/60 bg-emerald-500/10'
                            : 'border-[#334155] bg-slate-900/70 hover:border-sky-400/50'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <ListingThumb src={sug.thumbnail} alt={sug.titulo} />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded border border-amber-500/30 bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                              #{idx + 1} · {sug.score}% similar
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-sky-300">
                              {sug.mlbId}
                            </span>
                            {sug.sellerSku && (
                              <span className="font-mono text-[10px] text-slate-400">
                                SELLER_SKU: {sug.sellerSku}
                              </span>
                            )}
                            {isCurrentLink && (
                              <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                                Vinculado a este SKU
                              </span>
                            )}
                            {linkedOtherSku && (
                              <span className="rounded border border-slate-500/40 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                                Ligado a {linkedOtherSku}
                              </span>
                            )}
                          </div>
                          <p className="line-clamp-2 text-xs font-semibold text-slate-100">
                            {sug.titulo}
                          </p>
                          <div className="font-tabular flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
                            <span>
                              Preço ML:{' '}
                              <strong className="text-slate-200">
                                {formatBrl(sug.preco)}
                              </strong>
                            </span>
                            {sug.motivosMatch.length > 0 && (
                              <span className="text-emerald-300/90">
                                {sug.motivosMatch.join(' · ')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setSelectedCandidateMlbId(fullMl.mlbId)}
                        data-testid={`select-suggestion-btn-${fullMl.mlbId}`}
                        className={`inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition whitespace-nowrap disabled:opacity-50 ${
                          isCandidate
                            ? 'bg-sky-400 text-slate-950'
                            : 'border border-emerald-500/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isCandidate ? 'Selecionado ✓' : 'Selecionar'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Busca instantânea em todos os anúncios ML da conta */}
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="🔍 Pesquisar anúncio ML por título, SKU ou código MLB..."
                aria-label="Pesquisar anúncio ML por título, SKU ou código MLB"
                data-testid="stock-mapping-modal-search"
                className="w-full rounded-xl border border-[#334155] bg-slate-950 py-2.5 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {filteredMlListings.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#334155] p-5 text-center text-xs text-slate-400">
                  {mlListings.length === 0
                    ? 'Nenhum anúncio do Mercado Livre sincronizado nesta conta. Clique em Sincronizar no topo para carregar os anúncios.'
                    : `Nenhum anúncio encontrado para "${searchTerm}".`}
                </div>
              ) : (
                filteredMlListings.map((ml) => {
                  const isCurrentLink = currentSkuLinkedMlbSet.has(
                    ml.mlbId.toUpperCase()
                  );
                  const isCandidate =
                    selectedCandidate?.mlbId.toUpperCase() === ml.mlbId.toUpperCase();
                  const linkedOtherSku =
                    !isCurrentLink &&
                    ml.skuUpSellerVinculado &&
                    normalizeSkuKey(ml.skuUpSellerVinculado) !== upSellerSkuNorm
                      ? ml.skuUpSellerVinculado
                      : null;
                  const compat = compatByMlbId.get(ml.mlbId.toUpperCase());
                  const hasConflict = Boolean(compat && !compat.compatible);
                  return (
                    <div
                      key={`${ml.contaId}-${ml.mlbId}`}
                      className={`flex flex-col gap-2.5 rounded-xl border p-2.5 transition sm:flex-row sm:items-center sm:justify-between ${
                        isCandidate
                          ? 'border-sky-400 bg-sky-500/15'
                          : hasConflict
                            ? 'border-amber-500/30 bg-slate-900/50 hover:border-amber-400/55'
                            : 'border-[#334155]/80 bg-slate-900/50 hover:border-sky-400/45'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <ListingThumb
                          src={ml.thumbnail}
                          alt={ml.titulo}
                          sizeClass="h-10 w-10"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="font-mono font-semibold text-sky-300">
                              {ml.mlbId}
                            </span>
                            {ml.sellerSku && (
                              <span className="font-mono text-slate-400">
                                SKU: {ml.sellerSku}
                              </span>
                            )}
                            <span className="font-tabular font-semibold text-slate-200">
                              {formatBrl(ml.preco)}
                            </span>
                            {isCurrentLink && (
                              <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                                Vinculado a este SKU
                              </span>
                            )}
                            {linkedOtherSku && (
                              <span className="rounded border border-slate-500/40 bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                                Ligado a {linkedOtherSku}
                              </span>
                            )}
                            {ml.url && (
                              <a
                                href={ml.url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-0.5 text-slate-400 hover:text-sky-300"
                                title="Abrir anúncio no Mercado Livre"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                          <p className="truncate text-xs font-medium text-slate-100">
                            {stripCatalogPrefixFromTitle(ml.titulo)}
                          </p>
                          {hasConflict && compat && (
                            <p className="flex items-center gap-1 text-[10px] font-medium text-amber-300">
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              {compat.conflictReasons.join(' · ')}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setSelectedCandidateMlbId(ml.mlbId)}
                        data-testid={`select-ml-btn-${ml.mlbId}`}
                        className={`inline-flex min-h-[32px] shrink-0 items-center justify-center gap-1 rounded-lg px-3 py-1 text-[11px] font-bold transition whitespace-nowrap disabled:opacity-50 ${
                          isCandidate
                            ? 'bg-sky-400 text-slate-950'
                            : 'border border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
                        }`}
                      >
                        {isCandidate ? 'Selecionado ✓' : 'Selecionar'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Rodapé fixo com confirmação explícita do par exato (SKU_UpSeller ↔ MLB_ID) */}
        <div
          data-testid="stock-mapping-modal-footer"
          className="border-t border-[#334155] bg-slate-950/95 px-5 py-3.5"
        >
          {selectedCandidate ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-200">
                <span className="font-mono rounded border border-sky-400/40 bg-sky-500/10 px-2 py-0.5 font-bold text-sky-300">
                  {upSellerItem.sku}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="font-mono rounded border border-emerald-400/40 bg-emerald-500/10 px-2 py-0.5 font-bold text-emerald-300">
                  {selectedCandidate.mlbId}
                </span>
                <span className="truncate text-[11px] text-slate-400">
                  {stripCatalogPrefixFromTitle(selectedCandidate.titulo)}
                </span>
              </div>
              {selectedCandidateCompat && !selectedCandidateCompat.compatible && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/45 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>
                    Atenção — divergência detectada:{' '}
                    <strong>{selectedCandidateCompat.conflictReasons.join(' · ')}</strong>.
                    Confirme apenas se este for realmente o anúncio correto.
                  </span>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setSelectedCandidateMlbId(null)}
                  className="rounded-xl border border-[#334155] bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:text-white disabled:opacity-50"
                >
                  Limpar seleção
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onSelectMlListing(selectedCandidate, upSellerItem.sku)}
                  data-testid="confirm-mapping-btn"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Confirmar Vínculo
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                Clique em <strong className="text-slate-200">Selecionar</strong> em uma sugestão ou resultado da busca para habilitar a confirmação.
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="rounded-xl border border-[#334155] bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
