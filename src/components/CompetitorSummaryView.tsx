import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Camera,
  CheckCircle2,
  ExternalLink,
  Flame,
  Layers,
  Link2,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  buildCompetitorSummaries,
  detectBrazilMarketplaceFromUrl,
  formatBrl,
  isAllowedBrazilMarketplaceUrl,
  safeFetchJson,
  type CatalogAuditBreakdown,
  type CatalogImportMode,
  type CompetitorPeriodFilter,
  type CompetitorSummaryCardModel,
  type MarketplaceName,
  type MonitoredListing,
  type RankingSeedCompetitor,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import type { ListingUpdatePayload } from './ListingsManagerView';

interface CompetitorSummaryViewProps {
  authToken: string;
  listings: MonitoredListing[];
  storeCompetitors: RankingSeedCompetitor[];
  catalogAudits: CatalogAuditBreakdown[];
  onCompetitorCreated: (listing: MonitoredListing) => void;
  onWorkspaceRefreshed: (payload: {
    listings: MonitoredListing[];
    storeCompetitors: RankingSeedCompetitor[];
    catalogAudits: CatalogAuditBreakdown[];
  }) => void;
  onUpdateListing: (
    payload: ListingUpdatePayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteListing: (
    listing: MonitoredListing
  ) => Promise<{ ok: boolean; error?: string }>;
  onReloadWorkspace: () => Promise<void> | void;
  onOpenAddModal: (defaultMode?: CatalogImportMode) => void;
  syncingMl?: boolean;
  onSyncMl?: () => void;
}

const PERIOD_OPTIONS: Array<{ id: CompetitorPeriodFilter; label: string }> = [
  { id: 'hoje', label: 'Hoje' },
  { id: '7d', label: '7 dias' },
  { id: '15d', label: '15 dias' },
  { id: '30d', label: '30 dias' },
];

function getCompetitivenessStyle(nivel: CompetitorSummaryCardModel['competitividadeNivel']): {
  barClass: string;
  textClass: string;
} {
  if (nivel === 'Alta Pressão') {
    return {
      barClass: 'from-amber-400 to-rose-500',
      textClass: 'text-rose-300',
    };
  }
  if (nivel === 'Competitivo') {
    return {
      barClass: 'from-sky-400 to-amber-400',
      textClass: 'text-amber-300',
    };
  }
  return {
    barClass: 'from-emerald-400 to-sky-400',
    textClass: 'text-emerald-400',
  };
}

export function CompetitorSummaryView({
  authToken,
  listings,
  storeCompetitors,
  catalogAudits,
  onCompetitorCreated,
  onWorkspaceRefreshed,
  onUpdateListing,
  onDeleteListing,
  onReloadWorkspace,
  onOpenAddModal,
  syncingMl = false,
  onSyncMl,
}: CompetitorSummaryViewProps) {
  const [period, setPeriod] = useState<CompetitorPeriodFilter>('30d');
  const [searchTerm, setSearchTerm] = useState('');
  const [marketplaceFilter, setMarketplaceFilter] = useState<
    'Todos' | 'Mercado Livre' | 'Shopee' | 'Magalu'
  >('Todos');

  // Cadastro rápido direto de Link do Anúncio do Concorrente
  const [newCompUrl, setNewCompUrl] = useState('');
  const [newCompName, setNewCompName] = useState('');
  const [addingComp, setAddingComp] = useState(false);

  // Refresh ao vivo ("🔄 Atualizar Informações Agora")
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  // Gaveta / Modal detalhada estilo Métricas de Concorrentes
  const [selectedCompetitorId, setSelectedCompetitorId] = useState<string | null>(
    null
  );

  // Edição e Exclusão de Concorrente
  const [editingCard, setEditingCard] =
    useState<CompetitorSummaryCardModel | null>(null);
  const [editNome, setEditNome] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editMarketplace, setEditMarketplace] =
    useState<MarketplaceName>('Mercado Livre');
  const [editPreco, setEditPreco] = useState(0);
  const [editEstoque, setEditEstoque] = useState(0);
  const [editVendas30d, setEditVendas30d] = useState(0);
  const [editFotos, setEditFotos] = useState(4);
  const [editFull, setEditFull] = useState(false);
  const [editCatalogo, setEditCatalogo] = useState(false);
  const [editTipoAnuncio, setEditTipoAnuncio] = useState<'Clássico' | 'Premium'>(
    'Clássico'
  );
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const competitorCards = useMemo(
    () =>
      buildCompetitorSummaries({
        listings,
        storeCompetitors,
        catalogAudits,
        period,
      }),
    [listings, storeCompetitors, catalogAudits, period]
  );

  const filteredCards = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return competitorCards.filter((c) => {
      if (marketplaceFilter !== 'Todos' && c.marketplace !== marketplaceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.nomeConcorrente.toLowerCase().includes(q) ||
        c.winningItem.titulo.toLowerCase().includes(q) ||
        c.categoriaPrincipal.toLowerCase().includes(q) ||
        c.grupoProduto.toLowerCase().includes(q)
      );
    });
  }, [competitorCards, searchTerm, marketplaceFilter]);

  const selectedCard = useMemo(
    () => competitorCards.find((c) => c.id === selectedCompetitorId) || null,
    [competitorCards, selectedCompetitorId]
  );

  useEffect(() => {
    if (!selectedCompetitorId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCompetitorId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCompetitorId]);

  const globalTotals = useMemo(() => {
    const totalConcorrentes = filteredCards.length;
    const totalVendasQtd = filteredCards.reduce(
      (s, c) => s + c.quantidadeEstimadaVendida,
      0
    );
    const totalVendasBrutas = filteredCards.reduce(
      (s, c) => s + c.vendasBrutas,
      0
    );
    const totalLucroEst = filteredCards.reduce(
      (s, c) => s + c.lucroEstimado,
      0
    );
    return {
      totalConcorrentes,
      totalVendasQtd,
      totalVendasBrutas,
      totalLucroEst,
    };
  }, [filteredCards]);

  const handleAddCompetitorUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = newCompUrl.trim();
    if (!cleanUrl || !isAllowedBrazilMarketplaceUrl(cleanUrl)) {
      setFeedback({
        type: 'error',
        text: 'Informe uma URL brasileira válida (.com.br — Mercado Livre, Shopee ou Magalu).',
      });
      return;
    }

    const detectedMkt =
      detectBrazilMarketplaceFromUrl(cleanUrl) || 'Mercado Livre';
    setAddingComp(true);
    setFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        listing?: MonitoredListing;
        error?: string;
      }>('/api/listings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          tipo: 'Concorrente',
          grupoProduto: newCompName.trim(),
          marketplace: detectedMkt,
          url: cleanUrl,
          autoScrape: true,
        }),
      });

      if (!res.ok || !res.data?.listing) {
        setFeedback({
          type: 'error',
          text:
            res.error ||
            'Não foi possível ler e salvar o link do concorrente.',
        });
        return;
      }

      onCompetitorCreated(res.data.listing);
      setNewCompUrl('');
      setNewCompName('');
      setFeedback({
        type: 'ok',
        text: `Concorrente "${res.data.listing.titulo}" extraído e salvo com sucesso (Categoria: ${res.data.listing.categoria || 'Brasil'}).`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de conexão ao consultar o anúncio concorrente.',
      });
    } finally {
      setAddingComp(false);
    }
  };

  const handleRefreshNow = async (card?: CompetitorSummaryCardModel) => {
    const key = card ? card.id : '__all__';
    setRefreshingId(key);
    setFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        refreshedCount?: number;
        refreshedAtBr?: string;
        listings?: MonitoredListing[];
        storeCompetitors?: RankingSeedCompetitor[];
        catalogAudits?: CatalogAuditBreakdown[];
        error?: string;
      }>('/api/competitors/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify(
          card
            ? {
                sourceType: card.sourceType,
                targetUrl:
                  card.sourceType === 'listing' ? card.urlPrincipal : undefined,
                storeName:
                  card.sourceType === 'catalog'
                    ? card.nomeConcorrente
                    : undefined,
                grupoProduto: card.grupoProduto,
              }
            : {}
        ),
      });

      if (!res.ok || !res.data?.listings) {
        setFeedback({
          type: 'error',
          text:
            res.error ||
            'Não foi possível atualizar os dados do concorrente agora.',
        });
        return;
      }

      onWorkspaceRefreshed({
        listings: res.data.listings,
        storeCompetitors: res.data.storeCompetitors || storeCompetitors,
        catalogAudits: res.data.catalogAudits || catalogAudits,
      });

      setFeedback({
        type: 'ok',
        text: card
          ? `Informações de "${card.nomeConcorrente}" atualizadas às ${res.data.refreshedAtBr || 'agora'}.`
          : `${res.data.refreshedCount || 0} concorrente(s) atualizados diretamente do marketplace (.com.br) às ${res.data.refreshedAtBr || 'agora'}.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Falha de conexão ao atualizar informações dos concorrentes.',
      });
    } finally {
      setRefreshingId(null);
    }
  };

  const openEditCard = (card: CompetitorSummaryCardModel) => {
    setEditingCard(card);
    setEditNome(
      card.sourceType === 'listing'
        ? card.sourceListing?.grupoProduto || card.nomeConcorrente
        : card.nomeConcorrente
    );
    setEditUrl(card.urlPrincipal);
    setEditMarketplace(card.marketplace);
    setEditPreco(card.precoAtual);
    setEditEstoque(card.estoqueEstimado);
    setEditVendas30d(
      card.sourceListing?.vendas30d ||
        Math.round(
          card.period === '30d'
            ? card.quantidadeEstimadaVendida
            : card.quantidadeEstimadaVendida *
                (card.period === 'hoje'
                  ? 30
                  : card.period === '7d'
                    ? 30 / 7
                    : 2)
        )
    );
    setEditFotos(card.qtdFotos);
    setEditFull(card.full);
    setEditCatalogo(card.catalogo);
    setEditTipoAnuncio(card.tipoAnuncioDominante);
    setEditError('');
  };

  const handleSaveEditCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCard) return;
    const cleanName = editNome.trim();
    const cleanUrl = editUrl.trim();
    if (cleanName.length < 2) {
      setEditError('Informe o nome ou grupo do concorrente.');
      return;
    }
    if (!isAllowedBrazilMarketplaceUrl(cleanUrl)) {
      setEditError(
        'Informe uma URL válida do Brasil (.com.br — Mercado Livre, Shopee ou Magalu).'
      );
      return;
    }

    setSavingEdit(true);
    setEditError('');

    if (editingCard.sourceType === 'listing' && editingCard.sourceListing) {
      const src = editingCard.sourceListing;
      const result = await onUpdateListing({
        sheetRow: src.sheetRow,
        originalUrl: src.url,
        originalGrupo: src.grupoProduto,
        tipo: 'Concorrente',
        grupoProduto: cleanName,
        marketplace:
          detectBrazilMarketplaceFromUrl(cleanUrl) || editMarketplace,
        url: cleanUrl,
        preco: Number(editPreco) || 0,
        meuCusto: 0,
        impostoPct: src.impostoPct || 6,
        comissaoPct: editingCard.comissaoMediaPct,
        taxaFixa: src.taxaFixa || 0,
        freteEstimado: editingCard.custoEnvioMedio,
      });

      if (!result.ok) {
        setSavingEdit(false);
        setEditError(result.error || 'Falha ao salvar edição.');
        return;
      }

      // Envia também atualização de métricas (estoque, vendas30d, fotos, full, catalogo, tipoAnuncio)
      const metricsRes = await safeFetchJson<{ ok?: boolean; error?: string }>(
        '/api/listings',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            sheetRow: src.sheetRow,
            originalUrl: cleanUrl,
            originalGrupo: cleanName,
            tipo: 'Concorrente',
            grupoProduto: cleanName,
            marketplace:
              detectBrazilMarketplaceFromUrl(cleanUrl) || editMarketplace,
            url: cleanUrl,
            titulo: editingCard.winningItem.titulo,
            preco: Number(editPreco) || 0,
            estoqueAtual: Number(editEstoque) || 0,
            vendas30d: Number(editVendas30d) || 0,
            qtdFotos: Number(editFotos) || 4,
            full: editFull,
            catalogo: editCatalogo,
            tipoAnuncio: editTipoAnuncio,
            vendedor: cleanName,
          }),
        }
      );
      if (!metricsRes.ok) {
        setSavingEdit(false);
        setEditError(
          metricsRes.data?.error ||
            metricsRes.error ||
            'Falha ao atualizar métricas do concorrente na planilha.'
        );
        return;
      }
      await onReloadWorkspace();
      setSavingEdit(false);
      setEditingCard(null);
      setFeedback({
        type: 'ok',
        text: `Concorrente "${cleanName}" atualizado na planilha.`,
      });
      return;
    }

    // Edição de loja concorrente importada em Lojas_Monitoradas / Catalogo_Lojas
    const res = await safeFetchJson<{ ok?: boolean; error?: string }>(
      '/api/competitors/catalog-store',
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          originalStoreName: editingCard.nomeConcorrente,
          storeName: cleanName,
          url: cleanUrl,
          marketplace:
            detectBrazilMarketplaceFromUrl(cleanUrl) || editMarketplace,
        }),
      }
    );
    setSavingEdit(false);
    if (!res.ok) {
      setEditError(res.error || 'Não foi possível editar o concorrente.');
      return;
    }
    await onReloadWorkspace();
    setEditingCard(null);
    setFeedback({
      type: 'ok',
      text: `Concorrente "${cleanName}" atualizado na planilha.`,
    });
  };

  const handleDeleteCard = async (card: CompetitorSummaryCardModel) => {
    setDeletingId(card.id);
    setFeedback(null);
    if (card.sourceType === 'listing' && card.sourceListing) {
      const res = await onDeleteListing(card.sourceListing);
      setDeletingId(null);
      setConfirmDeleteId(null);
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: res.error || 'Erro ao excluir concorrente da planilha.',
        });
        return;
      }
      if (selectedCompetitorId === card.id) setSelectedCompetitorId(null);
      setFeedback({
        type: 'ok',
        text: `Concorrente "${card.nomeConcorrente}" removido da planilha.`,
      });
      return;
    }

    const res = await safeFetchJson<{ ok?: boolean; error?: string }>(
      '/api/competitors/catalog-store',
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ storeName: card.nomeConcorrente }),
      }
    );
    setDeletingId(null);
    setConfirmDeleteId(null);
    if (!res.ok) {
      setFeedback({
        type: 'error',
        text: res.error || 'Erro ao excluir catálogo concorrente.',
      });
      return;
    }
    if (selectedCompetitorId === card.id) setSelectedCompetitorId(null);
    await onReloadWorkspace();
    setFeedback({
      type: 'ok',
      text: `Concorrente "${card.nomeConcorrente}" removido da planilha.`,
    });
  };

  const periodLabel =
    PERIOD_OPTIONS.find((p) => p.id === period)?.label || '30 dias';

  return (
    <section
      aria-label="Resumo de Concorrentes"
      className="space-y-6"
    >
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-xs ${
            feedback.type === 'error'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Fechar aviso"
            className="rounded-lg p-1 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Barra Superior: Entrada Direta de Link do Concorrente + Botão Atualizar Agora */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-slate-100">
                Monitoramento &amp; Métricas de Concorrentes (.com.br)
              </h2>
              <DataOriginBadge origin="leitura_direta" detail="Anúncio .com.br" />
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Cole o link de um anúncio concorrente para extrair preço atual,
              fotos reais, estoque, FULL/Normal, catálogo, taxas da categoria e
              lucro líquido estimado.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onSyncMl && (
              <button
                type="button"
                onClick={onSyncMl}
                disabled={syncingMl}
                data-testid="btn-sync-ml-competitors"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncingMl ? 'animate-spin' : ''}`}
                />
                {syncingMl ? 'Sincronizando...' : '🔄 Sincronizar'}
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleRefreshNow()}
              disabled={refreshingId !== null || competitorCards.length === 0}
              data-testid="btn-refresh-competitors-all"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  refreshingId === '__all__' ? 'animate-spin' : ''
                }`}
              />
              {refreshingId === '__all__'
                ? 'Atualizando dados reais...'
                : '🔄 Atualizar Informações Agora'}
            </button>

            <button
              type="button"
              onClick={() => onOpenAddModal('catalogo_concorrente')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/75 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-sky-400/60 hover:text-white whitespace-nowrap shrink-0"
            >
              <Layers className="h-3.5 w-3.5" />
              Importar Catálogo Rival
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => void handleAddCompetitorUrl(e)}
          className="grid grid-cols-1 gap-2.5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]"
        >
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="url"
              value={newCompUrl}
              onChange={(e) => setNewCompUrl(e.target.value)}
              placeholder="Cole o Link do Anúncio do Concorrente (ex: https://produto.mercadolivre.com.br/MLB-...)"
              aria-label="Link do anúncio do concorrente"
              className="min-h-[44px] w-full rounded-xl border border-[#334155] bg-slate-900/85 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <input
            type="text"
            value={newCompName}
            onChange={(e) => setNewCompName(e.target.value)}
            placeholder="Nome / Grupo (opcional)"
            aria-label="Nome ou grupo do concorrente"
            className="min-h-[44px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />

          <button
            type="submit"
            disabled={addingComp}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {addingComp ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {addingComp ? 'Lendo anúncio...' : 'Adicionar Concorrente'}
          </button>
        </form>

        {/* Filtros de Período, Busca e Marketplace */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#334155]/70 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-400">
              Período de Vendas:
            </span>
            <div
              role="group"
              aria-label="Filtro de Período"
              className="flex items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/75 p-1"
            >
              {PERIOD_OPTIONS.map((opt) => {
                const active = period === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPeriod(opt.id)}
                    data-testid={`period-filter-${opt.id}`}
                    className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-semibold transition whitespace-nowrap ${
                      active
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filtrar concorrente ou categoria..."
                aria-label="Filtrar concorrentes"
                className="min-h-[36px] w-56 rounded-xl border border-[#334155] bg-slate-900/80 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <select
              value={marketplaceFilter}
              onChange={(e) =>
                setMarketplaceFilter(
                  e.target.value as
                    | 'Todos'
                    | 'Mercado Livre'
                    | 'Shopee'
                    | 'Magalu'
                )
              }
              aria-label="Filtrar por marketplace"
              className="min-h-[36px] rounded-xl border border-[#334155] bg-slate-900/80 px-3 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
            >
              <option value="Todos">Todos Marketplaces</option>
              <option value="Mercado Livre">Mercado Livre BR</option>
              <option value="Shopee">Shopee BR</option>
              <option value="Magalu">Magalu BR</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPIs Consolidados no Período Selecionado */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="glass-card stat-card-interactive rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-400">
            Concorrentes Monitorados
          </div>
          <div className="font-tabular mt-1.5 text-2xl font-bold text-slate-100">
            {globalTotals.totalConcorrentes}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Clique em qualquer card para abrir métricas
          </div>
        </div>

        <div className="glass-card stat-card-interactive rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
            <span>Quantidade Estimada Vendida ({periodLabel})</span>
            <DataOriginBadge origin="estimativa" detail="Período & Taxas" />
          </div>
          <div className="font-tabular mt-1.5 text-2xl font-bold text-emerald-400">
            {globalTotals.totalVendasQtd.toLocaleString('pt-BR')} un.
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Soma calibrada no período selecionado
          </div>
        </div>

        <div className="glass-card stat-card-interactive rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-400">
            Vendas Brutas dos Rivais ({periodLabel})
          </div>
          <div className="font-tabular mt-1.5 text-2xl font-bold text-sky-300">
            {formatBrl(globalTotals.totalVendasBrutas)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Faturamento bruto estimado
          </div>
        </div>

        <div className="glass-card stat-card-interactive rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-400">
            Lucro Estimado Líquido ({periodLabel})
          </div>
          <div className="font-tabular mt-1.5 text-2xl font-bold text-amber-300">
            {formatBrl(globalTotals.totalLucroEst)}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            Com comissão por categoria &amp; frete volumétrico
          </div>
        </div>
      </div>

      {/* Lista de Cards Clicáveis de Concorrentes */}
      {filteredCards.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center">
          <ShoppingBag className="mx-auto h-9 w-9 text-sky-400" />
          <h3 className="font-display mt-3 text-base font-bold text-slate-100">
            Nenhum concorrente cadastrado ou encontrado
          </h3>
          <p className="mx-auto mt-1.5 max-w-lg text-xs text-slate-400">
            Cole o link de um anúncio concorrente na barra acima ou importe o
            catálogo inteiro de uma loja rival para calcular lucro líquido real,
            comissão por categoria e item vencedor.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredCards.map((card) => {
            const compStyle = getCompetitivenessStyle(card.competitividadeNivel);
            const isDeleting = confirmDeleteId === card.id;
            return (
              <article
                key={card.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedCompetitorId(card.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedCompetitorId(card.id);
                  }
                }}
                data-testid={`competitor-card-${card.id}`}
                className="glass-card listing-card-interactive cursor-pointer rounded-2xl p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                {/* Topo Limpo (Zero-Pill Metadata + Ações) */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                      <span className="font-medium text-sky-300">
                        {card.marketplace}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{card.categoriaPrincipal}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {card.tipoAnuncioDominante} ({card.comissaoMediaPct.toFixed(1)}%)
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{card.full ? 'Envio FULL' : 'Envio Normal'}</span>
                      <span aria-hidden="true">·</span>
                      <span>Catálogo: {card.catalogo ? 'Sim' : 'Não'}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <h3 className="font-display min-w-0 truncate text-base font-bold text-slate-100">
                        {card.nomeConcorrente}
                      </h3>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                          card.isKit
                            ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                            : 'border-slate-600/70 bg-slate-800/80 text-slate-200'
                        }`}
                      >
                        {card.isKit ? `📦 KIT - ${card.kitQuantidade} un.` : '1️⃣ Unitário'}
                      </span>
                    </div>
                  </div>

                  {/* Botões Funcionais (Atualizar / Editar / Excluir) */}
                  <div
                    className="flex shrink-0 items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => void handleRefreshNow(card)}
                      disabled={refreshingId !== null}
                      title="Atualizar Informações Agora"
                      aria-label={`Atualizar ${card.nomeConcorrente}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#334155] bg-slate-900/80 text-sky-300 transition hover:border-sky-400 hover:text-white disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          refreshingId === card.id ? 'animate-spin' : ''
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditCard(card)}
                      title="Editar Concorrente"
                      aria-label={`Editar ${card.nomeConcorrente}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#334155] bg-slate-900/80 text-slate-300 transition hover:border-sky-400 hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    {!isDeleting ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(card.id)}
                        title="Excluir Concorrente da planilha"
                        aria-label={`Excluir ${card.nomeConcorrente}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#334155] bg-slate-900/80 text-rose-300 transition hover:border-rose-400 hover:text-rose-200"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={deletingId === card.id}
                          onClick={() => void handleDeleteCard(card)}
                          className="h-8 rounded-lg bg-rose-500 px-2.5 text-[11px] font-semibold text-white hover:bg-rose-400"
                        >
                          {deletingId === card.id ? '...' : 'Confirmar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-8 rounded-lg border border-[#334155] px-2 text-[11px] text-slate-300"
                        >
                          Não
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Termômetro de Competitividade */}
                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-slate-300">
                      <Flame className="h-3.5 w-3.5 text-amber-400" />
                      Termômetro de Competitividade
                    </span>
                    <span className={`font-tabular font-semibold ${compStyle.textClass}`}>
                      {card.competitividadeScore}/100 · {card.competitividadeNivel}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${compStyle.barClass}`}
                      style={{ width: `${card.competitividadeScore}%` }}
                    />
                  </div>
                </div>

                {/* Métricas Chave com Destaque para Quantidade Estimada Vendida */}
                <div className="font-tabular mt-4 grid grid-cols-2 gap-3 border-t border-[#334155]/70 pt-3.5 sm:grid-cols-4">
                  <div>
                    <div className="font-sans text-[11px] text-slate-400">
                      Qtd. Vendida ({periodLabel})
                    </div>
                    <div className="mt-0.5 text-base font-bold text-emerald-400">
                      {card.quantidadeEstimadaVendida.toLocaleString('pt-BR')} un.
                    </div>
                  </div>
                  <div>
                    <div className="font-sans text-[11px] text-slate-400">
                      Vendas Brutas
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-sky-300">
                      {formatBrl(card.vendasBrutas)}
                    </div>
                  </div>
                  <div>
                    <div className="font-sans text-[11px] text-slate-400">
                      Lucro Estimado
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-amber-300">
                      {formatBrl(card.lucroEstimado)}
                    </div>
                  </div>
                  <div>
                    <div className="font-sans text-[11px] text-slate-400">
                      Preço / Ticket Médio
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-slate-100">
                      {formatBrl(card.ticketMedio)}
                    </div>
                    {card.precoPorUnidade > 0 && (
                      <div className="mt-0.5 text-[11px] font-semibold text-sky-300">
                        Preço/un.: {formatBrl(card.precoPorUnidade)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Sinais Extraídos (Fotos, Estoque, Conversão, Frete) */}
                <div className="font-tabular mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-300">
                  <DataOriginBadge origin="leitura_direta" detail="Sinais .com.br" />
                  <span className="inline-flex items-center gap-1">
                    <Camera className="h-3.5 w-3.5 text-sky-400" />
                    {card.qtdFotos} fotos reais
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Package className="h-3.5 w-3.5 text-slate-400" />
                    Estoque est.: {card.estoqueEstimado} un.
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Truck className="h-3.5 w-3.5 text-emerald-400" />
                    Envio est.: {formatBrl(card.custoEnvioMedio)}
                  </span>
                  <span>Conv.: {card.taxaConversaoPct.toFixed(1)}%</span>
                </div>

                {/* Destaque Automático do Item Vencedor */}
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#334155]/70 pt-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                      <Award className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Item Vencedor do Concorrente
                        {card.totalItens > 1 ? ` (Top 1 de ${card.totalItens})` : ''}
                      </span>
                      <span
                        className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                          card.winningItem.isKit
                            ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                            : 'border-slate-600/70 bg-slate-800/80 text-slate-300'
                        }`}
                      >
                        {card.winningItem.isKit
                          ? `📦 KIT - ${card.winningItem.kitQuantidade} un.`
                          : '1️⃣ Unitário'}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-semibold text-slate-100">
                      {card.winningItem.titulo}
                    </p>
                  </div>
                  <div className="font-tabular shrink-0 text-right text-xs">
                    <div className="font-bold text-emerald-400">
                      {card.winningItem.quantidadeEstimadaVendida.toLocaleString('pt-BR')} un.
                    </div>
                    <div className="text-slate-300">
                      {formatBrl(card.winningItem.precoAtual)}
                      {card.winningItem.isKit && card.winningItem.precoPorUnidade > 0 && (
                        <span className="ml-1 text-[11px] text-sky-300">
                          ({formatBrl(card.winningItem.precoPorUnidade)}/un.)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Gaveta / Modal Detalhada Estilo Métricas de Concorrentes */}
      {selectedCard && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75"
          role="dialog"
          aria-modal="true"
          aria-labelledby="competitor-drawer-title"
          onClick={() => setSelectedCompetitorId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-3xl flex-col overflow-y-auto border-l border-[#334155] bg-[#0B1222] p-6 text-slate-100 shadow-2xl"
          >
            {/* Header da Gaveta */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#334155] pb-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-semibold text-sky-300">
                    Métricas de Concorrentes
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedCard.marketplace}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedCard.categoriaPrincipal}</span>
                </div>
                <h2
                  id="competitor-drawer-title"
                  className="font-display mt-1 text-xl font-bold text-slate-100"
                >
                  {selectedCard.nomeConcorrente}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleRefreshNow(selectedCard)}
                  disabled={refreshingId !== null}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 disabled:opacity-50 whitespace-nowrap"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      refreshingId === selectedCard.id ? 'animate-spin' : ''
                    }`}
                  />
                  🔄 Atualizar Informações Agora
                </button>

                <button
                  type="button"
                  onClick={() => openEditCard(selectedCard)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-sky-400 whitespace-nowrap"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </button>

                <a
                  href={selectedCard.urlPrincipal}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:border-sky-400 whitespace-nowrap"
                >
                  Abrir Link
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <button
                  type="button"
                  onClick={() => setSelectedCompetitorId(null)}
                  aria-label="Fechar detalhes do concorrente"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Seletor de Período dentro da Gaveta */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-400">
                Visualizando desempenho estimado para:{' '}
                <strong className="text-slate-100">{periodLabel}</strong>
              </span>
              <div className="flex items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/75 p-1">
                {PERIOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPeriod(opt.id)}
                    className={`min-h-[30px] rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      period === opt.id
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid Principal de Métricas de Concorrentes */}
            <div className="font-tabular mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3.5">
                <div className="font-sans text-[11px] text-slate-400">
                  Vendas Brutas ({periodLabel})
                </div>
                <div className="mt-1 text-lg font-bold text-sky-300">
                  {formatBrl(selectedCard.vendasBrutas)}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5">
                <div className="font-sans text-[11px] text-emerald-200">
                  Quantidade de Vendas Estimadas
                </div>
                <div className="mt-1 text-lg font-bold text-emerald-300">
                  {selectedCard.quantidadeEstimadaVendida.toLocaleString('pt-BR')} un.
                </div>
              </div>

              <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3.5">
                <div className="font-sans text-[11px] text-slate-400">
                  Lucro Estimado (Líquido)
                </div>
                <div className="mt-1 text-lg font-bold text-amber-300">
                  {formatBrl(selectedCard.lucroEstimado)} ({selectedCard.margemMediaPct.toFixed(1)}%)
                </div>
              </div>

              <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3.5">
                <div className="font-sans text-[11px] text-slate-400">
                  Visitas Estimadas ({periodLabel})
                </div>
                <div className="mt-1 text-lg font-bold text-slate-100">
                  {selectedCard.visitasEstimadas.toLocaleString('pt-BR')}
                </div>
              </div>

              <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3.5">
                <div className="font-sans text-[11px] text-slate-400">
                  Taxa de Conversão (%)
                </div>
                <div className="mt-1 text-lg font-bold text-sky-300">
                  {selectedCard.taxaConversaoPct.toFixed(1)}%
                </div>
              </div>

              <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3.5">
                <div className="font-sans text-[11px] text-slate-400">
                  Preço Atual / Ticket Médio
                </div>
                <div className="mt-1 text-lg font-bold text-slate-100">
                  {formatBrl(selectedCard.precoAtual)} / {formatBrl(selectedCard.ticketMedio)}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                  <span
                    className={`inline-flex items-center rounded border px-1.5 py-0.5 font-bold ${
                      selectedCard.isKit
                        ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                        : 'border-slate-600/70 bg-slate-800/80 text-slate-300'
                    }`}
                  >
                    {selectedCard.isKit
                      ? `📦 KIT - ${selectedCard.kitQuantidade} un.`
                      : '1️⃣ Unitário'}
                  </span>
                  {selectedCard.precoPorUnidade > 0 && (
                    <span className="font-semibold text-sky-300">
                      Preço/un.: {formatBrl(selectedCard.precoPorUnidade)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Condições de Venda & Estrutura Realista de Taxas */}
            <div className="mt-5 rounded-2xl border border-[#334155] bg-slate-900/50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-slate-100">
                  Condições de Venda, Categoria &amp; Competitividade
                </h3>
                <span className="font-tabular text-xs font-semibold text-amber-300">
                  Competitividade: {selectedCard.competitividadeScore}/100 ({selectedCard.competitividadeNivel})
                </span>
              </div>

              <div className="font-tabular grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <div>
                  <div className="font-sans text-slate-400">Frete</div>
                  <div className="mt-0.5 font-semibold text-slate-100">
                    {selectedCard.freteGratis ? 'Frete Grátis' : 'Frete Pago'} (
                    {formatBrl(selectedCard.custoEnvioMedio)})
                  </div>
                </div>

                <div>
                  <div className="font-sans text-slate-400">Parcelamento</div>
                  <div className="mt-0.5 font-semibold text-slate-100">
                    {selectedCard.parcelamento}
                  </div>
                </div>

                <div>
                  <div className="font-sans text-slate-400">Logística / Envio</div>
                  <div className="mt-0.5 font-semibold text-emerald-300">
                    {selectedCard.full ? 'FULL (Fulfillment)' : 'Envio Normal'}
                  </div>
                </div>

                <div>
                  <div className="font-sans text-slate-400">Catálogo</div>
                  <div className="mt-0.5 font-semibold text-sky-300">
                    {selectedCard.catalogo ? 'Sim (Buy Box)' : 'Não'}
                  </div>
                </div>

                <div>
                  <div className="font-sans text-slate-400">Categoria Real</div>
                  <div className="mt-0.5 font-semibold text-slate-100">
                    {selectedCard.categoriaPrincipal}
                  </div>
                </div>

                <div>
                  <div className="font-sans text-slate-400">Tarifa Plataforma</div>
                  <div className="mt-0.5 font-semibold text-slate-100">
                    {selectedCard.tipoAnuncioDominante} ({selectedCard.comissaoMediaPct.toFixed(1)}%)
                  </div>
                </div>

                <div>
                  <div className="font-sans text-slate-400">Fotos Reais</div>
                  <div className="mt-0.5 font-semibold text-slate-100">
                    {selectedCard.qtdFotos} foto(s)
                  </div>
                </div>

                <div>
                  <div className="font-sans text-slate-400">Estoque Estimado</div>
                  <div className="mt-0.5 font-semibold text-slate-100">
                    {selectedCard.estoqueEstimado.toLocaleString('pt-BR')} un.
                  </div>
                </div>
              </div>
            </div>

            {/* Destaque Item Vencedor */}
            <div className="mt-5 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Award className="h-4 w-4" />
                Item Vencedor em Vendas ({periodLabel})
              </div>
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                <a
                  href={selectedCard.winningItem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-bold text-slate-100 hover:text-sky-300 hover:underline"
                >
                  {selectedCard.winningItem.titulo}
                </a>
                <span className="font-tabular text-xs font-semibold text-emerald-300">
                  {selectedCard.winningItem.quantidadeEstimadaVendida} un. ·{' '}
                  {formatBrl(selectedCard.winningItem.vendasBrutas)} brutos · Lucro{' '}
                  {formatBrl(selectedCard.winningItem.lucroEstimado)}
                </span>
              </div>
            </div>

            {/* Tabela de Itens do Concorrente */}
            <div className="mt-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <BarChart3 className="h-4 w-4 text-sky-400" />
                Detalhamento por Anúncio ({selectedCard.itens.length} item(ns))
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#334155]">
                <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#334155] bg-slate-900/80 text-slate-400">
                      <th className="px-3 py-2.5 font-semibold">Anúncio &amp; Categoria</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Preço</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Fotos / Est.</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Vendas Est.</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Visitas / Conv.</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Bruto / Lucro</th>
                    </tr>
                  </thead>
                  <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                    {selectedCard.itens.map((it) => (
                      <tr key={it.id} className="hover:bg-slate-800/35">
                        <td className="max-w-xs px-3 py-2.5 font-sans">
                          <a
                            href={it.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="line-clamp-2 font-semibold text-slate-100 hover:text-sky-300 hover:underline"
                          >
                            {it.isWinner ? '🏆 ' : ''}
                            {it.titulo}
                          </a>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                            <span
                              className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                                it.isKit
                                  ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                                  : 'border-slate-600/70 bg-slate-800/80 text-slate-300'
                              }`}
                            >
                              {it.isKit ? `📦 KIT - ${it.kitQuantidade} un.` : '1️⃣ Unitário'}
                            </span>
                            <span>
                              {it.categoria} · {it.tipoAnuncio} ({it.comissaoPct.toFixed(1)}%) ·{' '}
                              {it.pesoVolumetricoKg}kg ({formatBrl(it.custoEnvioEstimado)} envio) ·{' '}
                              {it.full ? 'FULL' : 'Normal'} ·{' '}
                              {it.catalogo ? 'Catálogo' : 'Clássico'}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-sky-300 whitespace-nowrap">
                          <div>{formatBrl(it.precoAtual)}</div>
                          {it.precoPorUnidade > 0 && (
                            <div className="text-[11px] font-normal text-slate-400">
                              {formatBrl(it.precoPorUnidade)}/un.
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-300">
                          <div>{it.qtdFotos} fotos</div>
                          <div className="text-[11px] text-slate-400">
                            {it.estoqueEstimado} un.
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-emerald-400">
                          {it.quantidadeEstimadaVendida.toLocaleString('pt-BR')} un.
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-300">
                          <div>{it.visitasEstimadas.toLocaleString('pt-BR')} vis.</div>
                          <div className="text-[11px] text-sky-300">
                            {it.taxaConversaoPct.toFixed(1)}% conv.
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="font-semibold text-slate-100">
                            {formatBrl(it.vendasBrutas)}
                          </div>
                          <div className="text-[11px] text-amber-300">
                            Lucro: {formatBrl(it.lucroEstimado)}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Editar Concorrente */}
      {editingCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-comp-title"
        >
          <div className="glass-card max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2
                id="edit-comp-title"
                className="font-display text-lg font-bold text-slate-100"
              >
                Editar Concorrente na Planilha
              </h2>
              <button
                type="button"
                onClick={() => setEditingCard(null)}
                aria-label="Fechar modal de edição"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveEditCard(e)} className="space-y-3.5">
              <div>
                <label
                  htmlFor="edit-comp-name"
                  className="mb-1 block text-xs font-medium text-slate-400"
                >
                  Nome / Grupo do Concorrente
                </label>
                <input
                  id="edit-comp-name"
                  type="text"
                  value={editNome}
                  onChange={(e) => setEditNome(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-comp-url"
                  className="mb-1 block text-xs font-medium text-slate-400"
                >
                  URL do Anúncio / Loja (.com.br)
                </label>
                <input
                  id="edit-comp-url"
                  type="url"
                  value={editUrl}
                  onChange={(e) => setEditUrl(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>

              {editingCard.sourceType === 'listing' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-400">
                        Preço Atual (R$)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={editPreco}
                        onChange={(e) => setEditPreco(Number(e.target.value))}
                        className="font-tabular min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-400">
                        Vendas Est. (30 dias)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editVendas30d}
                        onChange={(e) => setEditVendas30d(Number(e.target.value))}
                        className="font-tabular min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-400">
                        Estoque Estimado (un.)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editEstoque}
                        onChange={(e) => setEditEstoque(Number(e.target.value))}
                        className="font-tabular min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-400">
                        Fotos Reais
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={editFotos}
                        onChange={(e) => setEditFotos(Number(e.target.value))}
                        className="font-tabular min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                    <label className="flex items-center gap-2 rounded-xl border border-[#334155] bg-slate-900/70 px-3 py-2">
                      <input
                        type="checkbox"
                        checked={editFull}
                        onChange={(e) => setEditFull(e.target.checked)}
                      />
                      <span>Envio FULL</span>
                    </label>
                    <label className="flex items-center gap-2 rounded-xl border border-[#334155] bg-slate-900/70 px-3 py-2">
                      <input
                        type="checkbox"
                        checked={editCatalogo}
                        onChange={(e) => setEditCatalogo(e.target.checked)}
                      />
                      <span>Catálogo</span>
                    </label>
                    <select
                      value={editTipoAnuncio}
                      onChange={(e) =>
                        setEditTipoAnuncio(
                          e.target.value as 'Clássico' | 'Premium'
                        )
                      }
                      aria-label="Tipo de anúncio"
                      className="rounded-xl border border-[#334155] bg-slate-900/85 px-2 py-2 text-xs text-slate-100"
                    >
                      <option value="Clássico">Clássico</option>
                      <option value="Premium">Premium</option>
                    </select>
                  </div>
                </>
              )}

              {editError && (
                <p className="text-xs font-medium text-rose-400">{editError}</p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCard(null)}
                  className="min-h-[40px] rounded-xl border border-[#334155] px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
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
