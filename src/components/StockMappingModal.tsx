import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  ImageOff,
  Link2,
  Loader2,
  Search,
  Sparkles,
  Unlink,
  X,
} from 'lucide-react';
import {
  formatBrl,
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
}

interface StockMappingModalProps {
  open: boolean;
  upSellerItem: InventoryCostItem | null;
  mlListings: SyncedMlMappingListing[];
  currentlyLinkedMlbId?: string | null;
  saving?: boolean;
  error?: string;
  onClose: () => void;
  onSelectMlListing: (ml: SyncedMlMappingListing) => void;
  onUnlink?: (mlbId: string, contaId: string) => void;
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
  saving = false,
  error = '',
  onClose,
  onSelectMlListing,
  onUnlink,
}: StockMappingModalProps) {
  const [searchTerm, setSearchTerm] = useState('');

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

  const filteredMlListings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return mlListings.slice(0, 60);
    return mlListings
      .filter((ml) => {
        const hay = `${ml.titulo} ${ml.sellerSku} ${ml.mlbId} ${ml.nomeConta}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 60);
  }, [mlListings, searchTerm]);

  const linkedMlListing = currentlyLinkedMlbId
    ? mlById.get(currentlyLinkedMlbId.toUpperCase()) ?? null
    : null;

  if (!open || !upSellerItem) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Vincular item UpSeller a anúncio do Mercado Livre"
      data-testid="stock-mapping-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#334155] bg-[#0F172A] shadow-2xl">
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-3 border-b border-[#334155] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-sky-400 shrink-0" />
              <h2 className="font-display text-base font-bold text-slate-50">
                Mapear Item UpSeller → Anúncio Mercado Livre
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              O vínculo será salvo em SKU_Map_Relationship e atualizará Custo Médio e margem líquida em Catálogo, Promoções e Ads (ROAS).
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
          {/* Dados reais do item do UpSeller */}
          <div className="rounded-xl border border-sky-500/35 bg-sky-500/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono rounded-md border border-sky-400/40 bg-slate-900 px-2 py-0.5 text-xs font-bold text-sky-300">
                  SKU: {upSellerItem.sku}
                </span>
                {linkedMlListing && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    Vinculado a {linkedMlListing.mlbId}
                  </span>
                )}
              </div>
              {linkedMlListing && onUnlink && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => onUnlink(linkedMlListing.mlbId, linkedMlListing.contaId)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                >
                  <Unlink className="h-3 w-3" />
                  Desvincular
                </button>
              )}
            </div>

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
                  Categoria: <strong className="text-slate-300">{upSellerItem.categoria}</strong>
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

          {/* Top 3 Sugestões por Semelhança de Título */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Top 3 Sugestões por Semelhança de Título
              </h4>
            </div>

            {topSuggestions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#334155] p-4 text-center text-xs text-slate-400">
                Nenhuma sugestão automática de alta semelhança encontrada. Use a busca instantânea abaixo para vincular manualmente.
              </div>
            ) : (
              <div className="space-y-2">
                {topSuggestions.map((sug, idx) => {
                  const fullMl = mlById.get(sug.mlbId.toUpperCase());
                  if (!fullMl) return null;
                  const isSelected =
                    currentlyLinkedMlbId?.toUpperCase() === fullMl.mlbId.toUpperCase();
                  return (
                    <div
                      key={`${sug.contaId}-${sug.mlbId}`}
                      data-testid={`mapping-suggestion-${idx}`}
                      className={`flex flex-col gap-3 rounded-xl border p-3 transition sm:flex-row sm:items-center sm:justify-between ${
                        isSelected
                          ? 'border-emerald-500/60 bg-emerald-500/10'
                          : 'border-[#334155] bg-slate-900/70 hover:border-sky-400/50'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <ListingThumb src={sug.thumbnail} alt={sug.titulo} />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-500/30">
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
                          </div>
                          <p className="text-xs font-semibold text-slate-100 line-clamp-2">
                            {sug.titulo}
                          </p>
                          <div className="font-tabular flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
                            <span>Preço ML: <strong className="text-slate-200">{formatBrl(sug.preco)}</strong></span>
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
                        onClick={() => onSelectMlListing(fullMl)}
                        className={`inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition whitespace-nowrap disabled:opacity-50 ${
                          isSelected
                            ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                            : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                        }`}
                      >
                        {saving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        {isSelected ? 'Selecionado' : 'Selecionar este anúncio'}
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
                  const isSelected =
                    currentlyLinkedMlbId?.toUpperCase() === ml.mlbId.toUpperCase();
                  return (
                    <div
                      key={`${ml.contaId}-${ml.mlbId}`}
                      className="flex flex-col gap-2.5 rounded-xl border border-[#334155]/80 bg-slate-900/50 p-2.5 transition hover:border-sky-400/45 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <ListingThumb
                          src={ml.thumbnail}
                          alt={ml.titulo}
                          sizeClass="h-10 w-10"
                        />
                        <div className="min-w-0 flex-1">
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
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => onSelectMlListing(ml)}
                        className={`inline-flex min-h-[32px] shrink-0 items-center justify-center gap-1 rounded-lg px-3 py-1 text-[11px] font-bold transition whitespace-nowrap disabled:opacity-50 ${
                          isSelected
                            ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                            : 'border border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
                        }`}
                      >
                        {isSelected ? 'Vinculado' : 'Selecionar este anúncio'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
