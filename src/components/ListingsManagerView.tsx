import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Layers,
  LayoutGrid,
  LayoutList,
  Lightbulb,
  Pencil,
  Plus,
  Search,
  Star,
  Store,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  calculatePricingBreakdown,
  detectBrazilMarketplaceFromUrl,
  formatBrl,
  generateListingSuggestions,
  isAllowedBrazilMarketplaceUrl,
  type CatalogAuditBreakdown,
  type CatalogImportMode,
  type FavoriteListingRecord,
  type ListingSuggestion,
  type MarketplaceName,
  type MonitoredListing,
  type RankingSeedCompetitor,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';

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
  onUpdateListing: (
    payload: ListingUpdatePayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteListing: (
    listing: MonitoredListing
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteFavorite?: (
    fav: FavoriteListingRecord
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteCatalog?: (
    audit: CatalogAuditBreakdown
  ) => Promise<{ ok: boolean; error?: string }>;
  onOpenAddModal: (defaultMode?: CatalogImportMode) => void;
}

type ManagerSubTab = 'listings' | 'catalogs' | 'favorites';

export function ListingsManagerView({
  listings,
  storeCompetitors,
  favorites = [],
  catalogAudits = [],
  onUpdateListing,
  onDeleteListing,
  onDeleteFavorite,
  onDeleteCatalog,
  onOpenAddModal,
}: ListingsManagerViewProps) {
  const [subTab, setSubTab] = useState<ManagerSubTab>('listings');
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

  const filteredListings = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return listings.filter((item) => {
      if (tipoFilter !== 'Todos' && item.tipo !== tipoFilter) return false;
      if (!q) return true;
      const sku = String(item.grupoProduto || '').toLowerCase();
      const id = String(item.id || '').toLowerCase();
      const titulo = String(item.titulo || '').toLowerCase();
      const mkt = String(item.marketplace || '').toLowerCase();
      const url = String(item.url || '').toLowerCase();
      const vendedor = String(item.vendedor || '').toLowerCase();
      return (
        sku.includes(q) ||
        id.includes(q) ||
        titulo.includes(q) ||
        mkt.includes(q) ||
        url.includes(q) ||
        vendedor.includes(q)
      );
    });
  }, [listings, searchTerm, tipoFilter]);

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
      setEditError(result.error || 'Erro ao salvar alterações na planilha.');
      return;
    }

    setEditingListing(null);
    setActionFeedback({
      type: 'ok',
      text: `Anúncio "${cleanGrupo}" atualizado na planilha Google Sheets.`,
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
        text: result.error || 'Não foi possível excluir o anúncio da planilha.',
      });
      return;
    }

    setActionFeedback({
      type: 'ok',
      text: `Anúncio "${listing.grupoProduto}" removido da planilha em tempo real.`,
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
          `Não foi possível remover o catálogo "${audit.storeName}" da planilha Catalogo_Lojas.`,
      });
      return;
    }

    setActionFeedback({
      type: 'ok',
      text: `Catálogo "${audit.storeName}" (${audit.totalItens} itens) excluído da planilha Catalogo_Lojas.`,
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
          <button
            type="button"
            onClick={() => onOpenAddModal('meu_cust_id')}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20 whitespace-nowrap shrink-0"
          >
            + Link ID da Loja (_CustId_)
          </button>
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

      {subTab === 'catalogs' && (
        <div className="space-y-4">
          {catalogAudits.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center">
              <Layers className="mx-auto h-9 w-9 text-sky-400" />
              <h2 className="font-display mt-3 text-base font-bold text-slate-100">
                Nenhum catálogo importado ainda
              </h2>
              <p className="mx-auto mt-1.5 max-w-lg text-xs text-slate-400">
                Use os botões acima para importar seu{' '}
                <strong className="text-slate-200">Link ID da Loja (_CustId_)</strong>,{' '}
                <strong className="text-slate-200">Meu Catálogo Geral</strong> ou{' '}
                <strong className="text-slate-200">Catálogo do Concorrente</strong> e
                identificar automaticamente Mais Vendidos, Menos Vendidos e Lucro Estimado (R$).
              </p>
            </div>
          ) : (
            catalogAudits.map((audit) => {
              const catKey = `${audit.tipoLoja}-${audit.storeName}`;
              const isConfirmingCat = confirmDeleteCatalogKey === catKey;
              const isBusyCat = busyCatalogKey === catKey;
              return (
              <article
                key={catKey}
                data-testid={`catalog-card-${audit.storeName}`}
                className="glass-card rounded-2xl p-5 space-y-4"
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
                    <DataOriginBadge origin="estimativa" detail="Vendas & Lucro Catálogo" />
                    <div className="font-tabular flex flex-wrap items-center gap-5 text-xs">
                      <div>
                        <div className="text-slate-400">Vendas Período</div>
                        <div className="mt-0.5 text-sm font-bold text-slate-100">
                          {audit.totalVendasPeriodo.toLocaleString('pt-BR')} un.
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Faturamento Est.</div>
                        <div className="mt-0.5 text-sm font-bold text-sky-300">
                          {formatBrl(audit.faturamentoEstimadoTotal)}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Lucro Estimado</div>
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
                exato (R$), URL (.com.br) e quantidade de fotos na aba Catalogo_Lojas.
              </p>
            </div>
          ) : (
            <div className="space-y-3 overflow-x-auto">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>Anúncios salvos em Catalogo_Lojas</span>
                <DataOriginBadge origin="leitura_direta" detail="Google Sheets" />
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
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Coluna Esquerda (8 cols): Lista CRUD */}
        <div className="space-y-4 lg:col-span-8">
          {/* Barra de Busca em Tempo Real por SKU / Título + Filtros */}
          <div className="glass-card space-y-3 rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <DataOriginBadge origin="leitura_direta" detail="Google Sheets" />
                <span className="text-xs text-slate-400">
                  <strong className="text-slate-200">{filteredListings.length}</strong> de {listings.length} anúncios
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

                <button
                  type="button"
                  onClick={() => onOpenAddModal('meu_cust_id')}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20 whitespace-nowrap shrink-0"
                >
                  <Store className="h-3.5 w-3.5" />
                  Importar ID da Loja
                </button>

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
                  ({filteredListings.length} {filteredListings.length === 1 ? 'anúncio encontrado' : 'anúncios encontrados'})
                </span>
              </div>
            )}
          </div>

          {filteredListings.length === 0 ? (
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
                      <th className="py-3 pl-4 pr-3 font-semibold">SKU / ID</th>
                      <th className="px-3 py-3 font-semibold">Anúncio & Canal</th>
                      <th className="px-3 py-3 font-semibold">Tipo</th>
                      <th className="px-3 py-3 text-right font-semibold">Preço Venda</th>
                      <th className="px-3 py-3 text-right font-semibold">Custo / Margem</th>
                      <th className="px-3 py-3 text-center font-semibold">Estoque</th>
                      <th className="px-3 py-3 text-center font-semibold">Vendas Hoje</th>
                      <th className="py-3 pl-3 pr-4 text-right font-semibold">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#334155]/60 text-slate-200">
                    {filteredListings.map((item) => {
                      const breakdown = calculatePricingBreakdown({
                        precoVenda: item.preco,
                        meuCusto: item.meuCusto,
                        impostoPct: item.impostoPct,
                        comissaoPct: item.comissaoPct,
                        taxaFixa: item.taxaFixa,
                        freteEstimado: item.freteEstimado,
                      });
                      const isConfirmingDelete = confirmDeleteId === item.id;
                      const isBusy = busyId === item.id;

                      return (
                        <tr
                          key={item.id}
                          data-testid={`managed-listing-row-${item.id}`}
                          className="hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3 pl-4 pr-3 font-tabular">
                            <span className="inline-block rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-bold text-sky-300">
                              {item.grupoProduto || item.id}
                            </span>
                          </td>
                          <td className="max-w-xs px-3 py-3">
                            <div className="truncate font-semibold text-slate-100" title={item.titulo || item.grupoProduto}>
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
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                                item.tipo === 'Meu Anuncio'
                                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                  : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                              }`}
                            >
                              {item.tipo === 'Meu Anuncio' ? 'Meu Anúncio' : 'Concorrente'}
                            </span>
                          </td>
                          <td className="font-tabular px-3 py-3 text-right font-bold text-sky-300">
                            {formatBrl(item.preco)}
                          </td>
                          <td className="font-tabular px-3 py-3 text-right">
                            {item.tipo === 'Meu Anuncio' ? (
                              <div>
                                <div className="text-slate-300">{formatBrl(item.meuCusto)}</div>
                                <div
                                  className={`text-[11px] font-semibold ${
                                    breakdown.lucroLiquido >= 0
                                      ? 'text-emerald-400'
                                      : 'text-rose-400'
                                  }`}
                                >
                                  {formatBrl(breakdown.lucroLiquido)} ({breakdown.margemPct.toFixed(1)}%)
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
                          <td className="font-tabular px-3 py-3 text-center">
                            <span
                              className={`font-semibold ${
                                item.estoqueAtual <= 5 ? 'text-rose-400' : 'text-slate-100'
                              }`}
                            >
                              {item.estoqueAtual} un.
                            </span>
                          </td>
                          <td className="font-tabular px-3 py-3 text-center text-emerald-400 font-semibold">
                            {item.vendasHoje} un.
                          </td>
                          <td className="py-3 pl-3 pr-4 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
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
              {filteredListings.map((item) => {
                const breakdown = calculatePricingBreakdown({
                  precoVenda: item.preco,
                  meuCusto: item.meuCusto,
                  impostoPct: item.impostoPct,
                  comissaoPct: item.comissaoPct,
                  taxaFixa: item.taxaFixa,
                  freteEstimado: item.freteEstimado,
                });
                const isConfirmingDelete = confirmDeleteId === item.id;
                const isBusy = busyId === item.id;

                return (
                  <article
                    key={item.id}
                    data-testid={`managed-listing-${item.id}`}
                    className="glass-card rounded-2xl p-4"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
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
                          <span className="font-mono text-sky-300 font-semibold">SKU: {item.grupoProduto || item.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.full ? 'Full' : 'Envio Normal'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.catalogo ? 'Catálogo' : 'Individual'}</span>
                        </div>

                        <h3 className="mt-1 truncate text-sm font-bold text-slate-100">
                          {item.titulo || item.grupoProduto}
                        </h3>

                        <div className="font-tabular mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                          <span>
                            Preço:{' '}
                            <strong className="text-sky-300">
                              {formatBrl(item.preco)}
                            </strong>
                          </span>
                          {item.tipo === 'Meu Anuncio' && (
                            <>
                              <span>
                                Custo:{' '}
                                <strong className="text-slate-100">
                                  {formatBrl(item.meuCusto)}
                                </strong>
                              </span>
                              <span>
                                Lucro/un:{' '}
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
                            </>
                          )}
                          <span>
                            Estoque:{' '}
                            <strong
                              className={
                                item.estoqueAtual <= 5
                                  ? 'text-rose-400'
                                  : 'text-slate-100'
                              }
                            >
                              {item.estoqueAtual} un.
                            </strong>
                          </span>
                          <span>
                            Vendas hoje:{' '}
                            <strong className="text-emerald-400">
                              {item.vendasHoje} un.
                            </strong>
                          </span>
                        </div>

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

        {/* Coluna Direita (4 cols): Painel Lateral de Sugestões Automáticas */}
        <aside
          aria-label="Sugestões Automáticas"
          className="glass-card h-fit rounded-2xl p-5 lg:col-span-4 lg:sticky lg:top-20"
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
                  Atualização direta na planilha Google Sheets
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
    </section>
  );
}
