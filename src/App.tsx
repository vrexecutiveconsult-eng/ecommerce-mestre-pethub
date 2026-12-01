import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BadgeDollarSign,
  BarChart3,
  Bell,
  Bot,
  Boxes,
  Calculator,
  Compass,
  Flame,
  FolderKanban,
  GitCompareArrows,
  LifeBuoy,
  LogOut,
  Menu,
  Plus,
  SearchCheck,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import {
  BRAZIL_AI_SYSTEM_INSTRUCTION,
  BRAZIL_HTTP_HEADERS,
  buildExecutiveSummaryData,
  buildGeneralRankingCsv,
  detectBrazilMarketplaceFromUrl,
  evaluatePriceAlerts,
  extractMercadoLivreCustId,
  formatBrl,
  isAllowedBrazilMarketplaceUrl,
  loadPriceBandRules,
  normalizeFavoriteListingUrl,
  safeFetchJson,
  type CatalogAuditBreakdown,
  type CatalogImportMode,
  type ExecutiveSummaryHistoryPoint,
  type FavoriteListingRecord,
  type InventoryCostItem,
  type MarketSweepSummaryRow,
  type MarketplaceName,
  type ModuleId,
  type MonitoredListing,
  type PriceBandRule,
  type RankingEntry,
  type RankingSeedCompetitor,
} from './utils/ecommerceLogic';
import { LoginView, type AuthUserSession } from './components/LoginView';
import { DataOriginBadge } from './components/DataOriginBadge';
import { MyStoreStatsBar } from './components/MyStoreStatsBar';
import {
  ExecutiveSummaryView,
  type FactoryPrefillPayload,
  type RescuePrefillPayload,
} from './components/ExecutiveSummaryView';
import {
  AdFactoryView,
  AdRescueView,
  ComparativeAlertsView,
  PeakBattleView,
  PetRadarView,
  PricingCalculatorView,
} from './components/ModuleViews';
import { PlatformPeakView } from './components/PlatformPeakView';
import { CompetitiveSweepView } from './components/CompetitiveSweepView';
import {
  ListingsManagerView,
  type ListingUpdatePayload,
} from './components/ListingsManagerView';
import { GeneralRankingView } from './components/GeneralRankingView';
import { MyStoreAdsView } from './components/MyStoreAdsView';
import { CompetitorSummaryView } from './components/CompetitorSummaryView';
import { NotificationsView } from './components/NotificationsView';
import {
  InventoryProfitView,
  type InventoryToPricePrefill,
} from './components/InventoryProfitView';
import { HelpMePriceView } from './components/HelpMePriceView';
import { MarketTrendsView } from './components/MarketTrendsView';
import { MasterConsultantView } from './components/MasterConsultantView';

interface NavItem {
  id: ModuleId;
  label: string;
  subtitle: string;
  icon: typeof Activity;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'resumo',
    label: '📊 Resumo Executivo',
    subtitle: 'Anúncio vencedor, evolução histórica e auditoria 100% conformes',
    icon: BarChart3,
  },
  {
    id: 'concorrentes',
    label: '🏆 Resumo de Concorrentes',
    subtitle:
      'Leitura real (.com.br), taxas por categoria, lucro líquido estimado e termômetro de competitividade',
    icon: Award,
  },
  {
    id: 'varredura',
    label: '🔍 Varredura & Categoria',
    subtitle: 'Raio-X de preços, Catálogo e Relatório Top Nicho no Brasil',
    icon: SearchCheck,
  },
  {
    id: 'gestao',
    label: '🗂️ Meus Anúncios',
    subtitle: 'Edição, exclusão em tempo real e sugestões automáticas',
    icon: FolderKanban,
  },
  {
    id: 'ads',
    label: '🎯 Minha Loja & Ads',
    subtitle:
      'Margem real pré-Ads, ACOS Ideal, ROAS Objetivo e ROAS aproximado dos concorrentes',
    icon: Target,
  },
  {
    id: 'batalha',
    label: 'Batalha de Horário',
    subtitle: 'Vendas horárias reais (Historico_Hora) e coleta imediata',
    icon: Activity,
  },
  {
    id: 'pico',
    label: '📈 Pico de Compradores',
    subtitle: 'Curva 00h–23h por plataforma BR (Historico_Hora + Busca Brasil)',
    icon: Flame,
  },
  {
    id: 'comparativo',
    label: 'Comparativo & Alertas',
    subtitle: 'Monitoramento lado a lado contra concorrentes',
    icon: GitCompareArrows,
  },
  {
    id: 'radar',
    label: 'Radar de Mercado BR',
    subtitle: 'Mapeamento Nicho Livre de ticket médio, Full, Catálogo e favoritos',
    icon: Compass,
  },
  {
    id: 'calculadora',
    label: 'Precificação 2026',
    subtitle: 'Taxas editáveis por plataforma e margem líquida',
    icon: Calculator,
  },
  {
    id: 'fabrica',
    label: 'Fábrica de Anúncios',
    subtitle: 'Geração de títulos SEO e estrutura de copy',
    icon: Sparkles,
  },
  {
    id: 'resgate',
    label: 'Resgate de Anúncio',
    subtitle: 'Diagnóstico de tráfego e recuperação de conversão',
    icon: LifeBuoy,
  },
  {
    id: 'ranking',
    label: 'Ranking Geral',
    subtitle: 'Campanhas vencedoras por termo/plataforma e batalha direta',
    icon: Trophy,
  },
  {
    id: 'estoque_lucro',
    label: '📦 Estoque, Lucro & Termômetro',
    subtitle:
      'Importação/exportação Estoque_Custos, Lucro Real do Estoque, Potencial de Ranqueamento e recomendação de Ads',
    icon: Boxes,
  },
  {
    id: 'precificar',
    label: '💰 Me Ajude a Precificar',
    subtitle:
      'Pesquisa real Brasil + cálculo automático de comissão e frete em Mercado Livre, Shopee e Magalu',
    icon: BadgeDollarSign,
  },
  {
    id: 'tendencias',
    label: '🔥 Tendências de Mercado BR',
    subtitle:
      'Termos em alta, mais buscados da semana e nichos de baixa concorrência no Brasil',
    icon: Flame,
  },
  {
    id: 'consultor',
    label: '🤖 Consultor Mestre',
    subtitle:
      'IA Gratuita (Gemini) conectada em tempo real aos seus custos, concorrentes e memória na aba Chat_Historico',
    icon: Bot,
  },
  {
    id: 'notificacoes',
    label: '🔔 Notificações & Webhooks',
    subtitle: 'Webhook_URL individual em tempo real para estoque e preço críticos',
    icon: Bell,
  },
];

export default function App() {
  const [authSession, setAuthSession] = useState<AuthUserSession | null>(null);
  const [activeModule, setActiveModule] = useState<ModuleId>('resumo');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Dados reais isolados do usuário autenticado (sem dados fictícios)
  const [listings, setListings] = useState<MonitoredListing[]>([]);
  const [storeCompetitors, setStoreCompetitors] = useState<
    RankingSeedCompetitor[]
  >([]);
  const [summaryHistory, setSummaryHistory] = useState<
    ExecutiveSummaryHistoryPoint[]
  >([]);
  const [marketSweeps, setMarketSweeps] = useState<MarketSweepSummaryRow[]>([]);
  const [favorites, setFavorites] = useState<FavoriteListingRecord[]>([]);
  const [catalogAudits, setCatalogAudits] = useState<CatalogAuditBreakdown[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryCostItem[]>([]);
  const [lastUpdatedBr, setLastUpdatedBr] = useState('');
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');
  const [forceCollecting, setForceCollecting] = useState(false);
  const [collectFeedback, setCollectFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [favoriteBusyUrl, setFavoriteBusyUrl] = useState<string | null>(null);

  // Prefills para ações rápidas entre módulos
  const [rescuePrefill, setRescuePrefill] =
    useState<RescuePrefillPayload | null>(null);
  const [factoryPrefill, setFactoryPrefill] =
    useState<FactoryPrefillPayload | null>(null);
  const [pricePrefill, setPricePrefill] =
    useState<InventoryToPricePrefill | null>(null);

  // Estados de preferências de alertas de preço
  const [priceBandRules, setPriceBandRules] = useState<
    Record<string, PriceBandRule>
  >(() => loadPriceBandRules());
  const [alertsDrawerOpen, setAlertsDrawerOpen] = useState(false);

  // Estado do formulário do modal de novo anúncio / importação de catálogo
  const [addMode, setAddMode] = useState<CatalogImportMode>('anuncio_unico');
  const [newTipo, setNewTipo] = useState<'Meu Anuncio' | 'Concorrente'>(
    'Meu Anuncio'
  );
  const [newGrupo, setNewGrupo] = useState('');
  const [catalogStoreName, setCatalogStoreName] = useState('');
  const [newMarketplace, setNewMarketplace] =
    useState<MarketplaceName>('Mercado Livre');
  const [newUrl, setNewUrl] = useState('');
  const [newPreco, setNewPreco] = useState(0);
  const [newCusto, setNewCusto] = useState(0);
  const [formError, setFormError] = useState('');
  const [savingListing, setSavingListing] = useState(false);
  const [catalogAuditResult, setCatalogAuditResult] =
    useState<CatalogAuditBreakdown | null>(null);

  const handleLogout = useCallback(() => {
    setAuthSession(null);
    setListings([]);
    setStoreCompetitors([]);
    setSummaryHistory([]);
    setMarketSweeps([]);
    setFavorites([]);
    setCatalogAudits([]);
    setInventoryItems([]);
    setLastUpdatedBr('');
    setWorkspaceError('');
    setCollectFeedback(null);
    setCatalogAuditResult(null);
    setRescuePrefill(null);
    setFactoryPrefill(null);
    setPricePrefill(null);
    setActiveModule('resumo');
    setAlertsDrawerOpen(false);
    setMobileMenuOpen(false);
  }, []);

  const loadWorkspace = useCallback(
    async (session: AuthUserSession, saveSnapshot = false) => {
      setWorkspaceLoading(true);
      setWorkspaceError('');
      try {
        const endpoint = saveSnapshot
          ? '/api/executive/workspace?saveSnapshot=1'
          : '/api/executive/workspace';
        const res = await safeFetchJson<{
          listings?: MonitoredListing[];
          storeCompetitors?: RankingSeedCompetitor[];
          summaryHistory?: ExecutiveSummaryHistoryPoint[];
          marketSweeps?: MarketSweepSummaryRow[];
          favorites?: FavoriteListingRecord[];
          catalogAudits?: CatalogAuditBreakdown[];
          inventoryItems?: InventoryCostItem[];
          lastUpdatedBr?: string;
          error?: string;
        }>(endpoint, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${session.token}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
        });
        if (res.status === 401) {
          handleLogout();
          return;
        }
        const payload = res.data || {};
        if (!res.ok) {
          setWorkspaceError(
            res.error || 'Falha ao ler dados reais da planilha.'
          );
          return;
        }
        setListings(Array.isArray(payload.listings) ? payload.listings : []);
        setStoreCompetitors(
          Array.isArray(payload.storeCompetitors)
            ? payload.storeCompetitors
            : []
        );
        setSummaryHistory(
          Array.isArray(payload.summaryHistory) ? payload.summaryHistory : []
        );
        setMarketSweeps(
          Array.isArray(payload.marketSweeps) ? payload.marketSweeps : []
        );
        setFavorites(
          Array.isArray(payload.favorites) ? payload.favorites : []
        );
        setCatalogAudits(
          Array.isArray(payload.catalogAudits) ? payload.catalogAudits : []
        );
        setInventoryItems(
          Array.isArray(payload.inventoryItems) ? payload.inventoryItems : []
        );
        setLastUpdatedBr(payload.lastUpdatedBr || '');
      } catch {
        setWorkspaceError(
          'Erro de comunicação com o servidor ao carregar seus anúncios.'
        );
      } finally {
        setWorkspaceLoading(false);
      }
    },
    [handleLogout]
  );

  useEffect(() => {
    if (!authSession) return;
    void loadWorkspace(authSession, false);
  }, [authSession, loadWorkspace]);

  const favoriteUrls = useMemo(
    () =>
      new Set(
        favorites
          .map((fav) => normalizeFavoriteListingUrl(fav.url))
          .filter(Boolean)
      ),
    [favorites]
  );

  const executiveSummary = useMemo(
    () => buildExecutiveSummaryData(listings, storeCompetitors),
    [listings, storeCompetitors]
  );

  const priceAlerts = useMemo(
    () => evaluatePriceAlerts(listings, priceBandRules),
    [listings, priceBandRules]
  );

  if (!authSession) {
    return (
      <LoginView
        onLoginSuccess={(session) => {
          setActiveModule('resumo');
          setAuthSession(session);
        }}
      />
    );
  }

  const handleExportRankingCsv = (rowsToExport: RankingEntry[]) => {
    const csv = buildGeneralRankingCsv(rowsToExport);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ranking-geral-concorrentes.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const currentNav =
    NAV_ITEMS.find((item) => item.id === activeModule) ?? NAV_ITEMS[0];

  const handleSelectModule = (id: ModuleId) => {
    setActiveModule(id);
    setMobileMenuOpen(false);
    setAlertsDrawerOpen(false);
  };

  const handleSaveListing = async (listing: MonitoredListing) => {
    if (!authSession) return;
    const res = await safeFetchJson<{ listing?: MonitoredListing }>('/api/listings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authSession.token}`,
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
      body: JSON.stringify(listing),
    });
    if (res.ok && res.data?.listing) {
      setListings((prev) => [res.data!.listing!, ...prev]);
      return;
    }
    setListings((prev) => [listing, ...prev]);
  };

  const handleUpdateListing = async (
    payload: ListingUpdatePayload
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!authSession) return { ok: false, error: 'Sessão expirada.' };
    const res = await safeFetchJson<{ ok?: boolean; sheetRow?: number; error?: string }>(
      '/api/listings',
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authSession.token}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify(payload),
      }
    );
    const data = res.data || {};
    if (!res.ok) {
      return {
        ok: false,
        error: res.error || 'Falha ao atualizar anúncio na planilha.',
      };
    }
    setListings((prev) =>
      prev.map((item) => {
        const sameSheetRow =
          payload.sheetRow !== undefined && item.sheetRow === payload.sheetRow;
        const sameUrlAndGroup =
          item.url.trim().toLowerCase() === payload.originalUrl.trim().toLowerCase() &&
          item.grupoProduto.trim().toLowerCase() ===
            payload.originalGrupo.trim().toLowerCase();
        if (!sameSheetRow && !sameUrlAndGroup) return item;
        return {
          ...item,
          tipo: payload.tipo,
          grupoProduto: payload.grupoProduto,
          marketplace: payload.marketplace,
          url: payload.url,
          preco: payload.preco > 0 ? payload.preco : item.preco,
          meuCusto: payload.meuCusto,
          impostoPct: payload.impostoPct,
          comissaoPct: payload.comissaoPct,
          taxaFixa: payload.taxaFixa,
          freteEstimado: payload.freteEstimado,
          sheetRow: data.sheetRow ?? item.sheetRow,
        };
      })
    );
    return { ok: true };
  };

  const handleDeleteListing = async (
    listing: MonitoredListing
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!authSession) return { ok: false, error: 'Sessão expirada.' };
    const res = await safeFetchJson<{
      ok?: boolean;
      deletedRow?: number;
      error?: string;
    }>('/api/listings', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authSession.token}`,
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
      body: JSON.stringify({
        sheetRow: listing.sheetRow,
        url: listing.url,
        grupoProduto: listing.grupoProduto,
      }),
    });
    const data = res.data || {};
    if (!res.ok) {
      return {
        ok: false,
        error: res.error || 'Falha ao excluir anúncio da planilha.',
      };
    }
    setListings((prev) =>
      prev
        .filter((item) => item.id !== listing.id)
        .map((item) =>
          data.deletedRow && item.sheetRow && item.sheetRow > data.deletedRow
            ? { ...item, sheetRow: item.sheetRow - 1 }
            : item
        )
    );
    return { ok: true };
  };

  const openAddModal = (defaultMode: CatalogImportMode = 'anuncio_unico') => {
    setAddMode(defaultMode);
    setFormError('');
    setCatalogAuditResult(null);
    setAddModalOpen(true);
  };

  const handleForceCollectNow = async () => {
    if (!authSession || forceCollecting) return;
    setForceCollecting(true);
    setCollectFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        collectedCount?: number;
        collectedAtBr?: string;
        listings?: MonitoredListing[];
        storeCompetitors?: RankingSeedCompetitor[];
        favorites?: FavoriteListingRecord[];
        catalogAudits?: CatalogAuditBreakdown[];
        error?: string;
      }>('/api/monitor/force-collect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authSession.token}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({}),
      });
      const data = res.data || {};
      if (!res.ok || !data.ok) {
        setCollectFeedback({
          ok: false,
          text:
            res.error ||
            'Não foi possível executar a coleta imediata nos anúncios cadastrados.',
        });
        return;
      }
      if (Array.isArray(data.listings)) setListings(data.listings);
      if (Array.isArray(data.storeCompetitors)) {
        setStoreCompetitors(data.storeCompetitors);
      }
      if (Array.isArray(data.favorites)) setFavorites(data.favorites);
      if (Array.isArray(data.catalogAudits)) {
        setCatalogAudits(data.catalogAudits);
      }
      if (data.collectedAtBr) setLastUpdatedBr(data.collectedAtBr);
      setCollectFeedback({
        ok: true,
        text: `Coleta imediata concluída (${data.collectedCount ?? 0} registros gravados em Historico_Hora às ${data.collectedAtBr || 'agora'}).`,
      });
    } catch {
      setCollectFeedback({
        ok: false,
        text: 'Erro de conexão ao executar coleta imediata no servidor.',
      });
    } finally {
      setForceCollecting(false);
    }
  };

  const handleToggleFavorite = async (item: {
    titulo: string;
    url: string;
    marketplace: 'Mercado Livre' | 'Shopee' | 'Magalu';
    vendedor?: string;
    preco: number;
    qtdFotos?: number;
    nota?: number;
    full?: boolean;
    catalogo?: boolean;
  }) => {
    if (!authSession) return;
    const normUrl = normalizeFavoriteListingUrl(item.url);
    if (!normUrl) return;
    const alreadySaved = favoriteUrls.has(normUrl);
    setFavoriteBusyUrl(normUrl);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        favorites?: FavoriteListingRecord[];
        error?: string;
      }>('/api/favorites', {
        method: alreadySaved ? 'DELETE' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authSession.token}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify(
          alreadySaved
            ? { url: item.url }
            : {
                titulo: item.titulo,
                url: item.url,
                marketplace: item.marketplace,
                vendedor: item.vendedor,
                preco: item.preco,
                qtdFotos: item.qtdFotos,
                nota: item.nota,
                full: item.full,
                catalogo: item.catalogo,
              }
        ),
      });
      if (res.ok && Array.isArray(res.data?.favorites)) {
        setFavorites(res.data.favorites);
      }
    } finally {
      setFavoriteBusyUrl((prev) => (prev === normUrl ? null : prev));
    }
  };

  const handleDeleteFavorite = async (
    fav: FavoriteListingRecord
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!authSession) return { ok: false, error: 'Sessão expirada.' };
    const res = await safeFetchJson<{
      ok?: boolean;
      favorites?: FavoriteListingRecord[];
      error?: string;
    }>('/api/favorites', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authSession.token}`,
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
      body: JSON.stringify({ url: fav.url, sheetRow: fav.sheetRow }),
    });
    if (!res.ok) {
      return {
        ok: false,
        error: res.error || 'Falha ao remover favorito.',
      };
    }
    if (Array.isArray(res.data?.favorites)) {
      setFavorites(res.data.favorites);
    }
    return { ok: true };
  };

  const handleDeleteCatalog = async (
    audit: CatalogAuditBreakdown
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!authSession) return { ok: false, error: 'Sessão expirada.' };
    const res = await safeFetchJson<{
      ok?: boolean;
      catalogAudits?: CatalogAuditBreakdown[];
      storeCompetitors?: RankingSeedCompetitor[];
      error?: string;
    }>('/api/catalogs', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authSession.token}`,
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
      body: JSON.stringify({
        storeName: audit.storeName,
        tipoLoja: audit.tipoLoja,
      }),
    });
    if (!res.ok) {
      return {
        ok: false,
        error: res.error || 'Falha ao remover catálogo da planilha Catalogo_Lojas.',
      };
    }
    if (Array.isArray(res.data?.catalogAudits)) {
      setCatalogAudits(res.data.catalogAudits);
    } else {
      setCatalogAudits((prev) =>
        prev.filter(
          (c) =>
            !(
              c.storeName.toLowerCase() === audit.storeName.toLowerCase() &&
              c.tipoLoja === audit.tipoLoja
            )
        )
      );
    }
    if (Array.isArray(res.data?.storeCompetitors)) {
      setStoreCompetitors(res.data.storeCompetitors);
    }
    return { ok: true };
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = newUrl.trim();

    if (addMode !== 'anuncio_unico') {
      if (!isAllowedBrazilMarketplaceUrl(trimmedUrl)) {
        setFormError(
          'URL bloqueada: use apenas domínios do Brasil (mercadolivre.com.br, shopee.com.br ou magazineluiza.com.br).'
        );
        return;
      }
      const detectedCustId = extractMercadoLivreCustId(trimmedUrl);
      const effectiveStoreName =
        catalogStoreName.trim() ||
        (addMode === 'meu_cust_id' || detectedCustId
          ? `${authSession.user.usuario}${detectedCustId ? ` · Loja ID ${detectedCustId}` : ' · Minha Loja'}`
          : '');
      if (effectiveStoreName.length < 2) {
        setFormError('Informe o nome da loja ou catálogo.');
        return;
      }
      const detectedMkt =
        detectBrazilMarketplaceFromUrl(trimmedUrl) ?? newMarketplace;
      setSavingListing(true);
      setFormError('');
      try {
        const res = await safeFetchJson<{
          ok?: boolean;
          audit?: CatalogAuditBreakdown;
          importedToListingsCount?: number;
          error?: string;
        }>('/api/catalogs/import', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authSession.token}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
          body: JSON.stringify({
            mode: addMode,
            nomeLoja: effectiveStoreName,
            url: trimmedUrl,
            marketplace: detectedMkt,
          }),
        });
        const data = res.data || {};
        if (!res.ok || !data.audit) {
          setFormError(
            res.error ||
              'Não foi possível varrer o catálogo público dessa loja no Brasil.'
          );
          return;
        }
        if (!catalogStoreName.trim()) {
          setCatalogStoreName(effectiveStoreName);
        }
        setCatalogAuditResult(data.audit);
        setCatalogAudits((prev) => [
          data.audit!,
          ...prev.filter(
            (a) =>
              !(
                a.storeName.toLowerCase() ===
                  data.audit!.storeName.toLowerCase() &&
                a.tipoLoja === data.audit!.tipoLoja
              )
          ),
        ]);
        void loadWorkspace(authSession, false);
      } catch {
        setFormError('Erro de conexão ao importar catálogo da loja.');
      } finally {
        setSavingListing(false);
      }
      return;
    }

    if (!newGrupo.trim()) {
      setFormError('Informe o Grupo do Produto.');
      return;
    }
    if (!isAllowedBrazilMarketplaceUrl(trimmedUrl)) {
      setFormError(
        'Consulta bloqueada: use apenas domínios do Brasil (mercadolivre.com.br, shopee.com.br, magazineluiza.com.br ou endpoint MLB).'
      );
      return;
    }

    const detectedMkt =
      detectBrazilMarketplaceFromUrl(trimmedUrl) ?? newMarketplace;

    setSavingListing(true);
    try {
      const res = await safeFetchJson<{
        listing?: MonitoredListing;
        error?: string;
      }>('/api/listings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authSession.token}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          tipo: newTipo,
          grupoProduto: newGrupo.trim(),
          marketplace: detectedMkt,
          url: trimmedUrl,
          preco: newPreco,
          meuCusto: newTipo === 'Meu Anuncio' ? newCusto : 0,
          impostoPct: 6,
          comissaoPct: 12,
          taxaFixa: 0,
          freteEstimado: 15,
          full: detectedMkt === 'Mercado Livre',
          catalogo: false,
          autoScrape: newTipo === 'Concorrente',
        }),
      });
      const payload = res.data || {};
      if (!res.ok || !payload.listing) {
        setFormError(res.error || 'Erro ao gravar anúncio no Google Sheets.');
        return;
      }
      setListings((prev) => [payload.listing!, ...prev]);
      setNewGrupo('');
      setNewUrl('');
      setNewPreco(0);
      setNewCusto(0);
      setFormError('');
      setAddModalOpen(false);
    } catch {
      setFormError('Erro de conexão ao salvar anúncio na aba Configuracao.');
    } finally {
      setSavingListing(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-6 flex items-center justify-between px-2 pt-1">
          <span className="font-display text-lg font-extrabold tracking-tight text-slate-50 whitespace-nowrap">
            E-Commerce Mestre
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Fechar menu lateral"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Navegação principal" className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeModule;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectModule(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition whitespace-nowrap ${
                  isActive
                    ? 'border border-[#334155] bg-slate-800/80 text-sky-300 shadow-sm'
                    : 'border border-transparent text-slate-300 hover:bg-slate-800/45 hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-sky-400' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="glass-card rounded-xl p-4">
        <div className="text-xs font-medium text-slate-400">
          Sessão Isolada · Brasil (BRL R$)
        </div>
        <div className="mt-1 text-sm font-semibold text-slate-100">
          {authSession.user.nomeExibicao}
        </div>
        <div className="font-tabular mt-0.5 text-xs text-sky-300">
          @{authSession.user.usuario} · {listings.length} anúncios
        </div>
        <div
          className="mt-1.5 text-[11px] text-slate-400"
          data-locale-headers={`${BRAZIL_HTTP_HEADERS['Accept-Language']} | ${BRAZIL_HTTP_HEADERS['X-Country']}`}
          title={BRAZIL_AI_SYSTEM_INSTRUCTION}
        >
          Escopo estrito: .com.br / MLB
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#334155]/60 pt-2.5">
          <DataOriginBadge origin="leitura_direta" />
          <DataOriginBadge origin="estimativa" />
        </div>
        <button
          type="button"
          onClick={handleLogout}
          data-testid="logout-sidebar-btn"
          className="mt-3 inline-flex min-h-[36px] w-full items-center justify-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sair
        </button>
      </div>
    </div>
  );

  return (
    <div className="app-canvas min-h-screen bg-[#0B0F19] text-slate-200">
      <div className="flex min-h-screen">
        {/* Sidebar Desktop Fixa */}
        <aside className="glass-sidebar hidden w-[264px] shrink-0 md:sticky md:top-0 md:block md:h-screen">
          {sidebarContent}
        </aside>

        {/* Drawer Mobile */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <div
              className="fixed inset-0 bg-black/65"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="glass-sidebar relative z-50 h-full w-[264px]">
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Área Principal */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="glass-topbar sticky top-0 z-30 flex items-center justify-between gap-4 px-5 py-3.5 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Abrir menu lateral"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#334155] bg-slate-900/80 text-slate-200 hover:border-sky-400 md:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="flex min-w-0 items-center gap-2 text-sm">
                <span className="hidden text-slate-400 sm:inline whitespace-nowrap">
                  E-Commerce Mestre
                </span>
                <span
                  className="hidden text-slate-600 sm:inline"
                  aria-hidden="true"
                >
                  /
                </span>
                <span className="truncate font-semibold text-slate-100">
                  {currentNav.label}
                </span>
              </div>
            </div>

            <div className="relative flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setAlertsDrawerOpen((prev) => !prev)}
                aria-expanded={alertsDrawerOpen}
                aria-label={`Notificações de Alertas de Preço (${priceAlerts.length})`}
                className={`relative inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  priceAlerts.length > 0
                    ? 'border-rose-500/50 bg-rose-500/10 text-rose-300 hover:border-rose-400'
                    : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:border-sky-400/60 hover:text-white'
                }`}
              >
                <Bell className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Alertas de Preço</span>
                <span
                  className={`font-tabular inline-flex h-5 min-w-[20px] items-center justify-center rounded-md px-1.5 text-[11px] font-bold ${
                    priceAlerts.length > 0
                      ? 'bg-rose-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {priceAlerts.length}
                </span>
              </button>

              {alertsDrawerOpen && (
                <div
                  role="region"
                  aria-label="Painel de Notificações de Preço"
                  className="glass-card fixed left-4 right-4 top-16 z-50 rounded-2xl border border-[#334155] p-4 shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-[400px]"
                >
                  <div className="flex items-center justify-between border-b border-[#334155]/70 pb-2.5">
                    <span className="font-display text-sm font-semibold text-slate-100">
                      Notificações de Preço ({priceAlerts.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setAlertsDrawerOpen(false)}
                      aria-label="Fechar notificações"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {priceAlerts.length === 0 ? (
                    <p className="py-4 text-xs text-slate-400">
                      Nenhum concorrente cruzou os limites aceitáveis configurados no momento.
                    </p>
                  ) : (
                    <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
                      {priceAlerts.map((alert) => (
                        <li
                          key={alert.id}
                          className="rounded-xl border border-[#334155]/80 bg-slate-900/80 p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-100">
                              {alert.grupoProduto}
                            </span>
                            <span
                              className={`font-tabular font-semibold ${
                                alert.breachType === 'below_min'
                                  ? 'text-rose-400'
                                  : alert.breachType === 'above_max'
                                  ? 'text-emerald-400'
                                  : 'text-amber-300'
                              }`}
                            >
                              {alert.breachType === 'below_min'
                                ? 'Abaixo do Mín.'
                                : alert.breachType === 'above_max'
                                ? 'Acima do Máx.'
                                : 'Estoque Crítico'}
                            </span>
                          </div>
                          <p className="mt-1 text-slate-300">{alert.message}</p>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-3 flex flex-col gap-2 border-t border-[#334155]/70 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveModule('notificacoes');
                        setAlertsDrawerOpen(false);
                      }}
                      className="min-h-[36px] w-full rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
                    >
                      Configurar Webhooks em Tempo Real
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveModule('comparativo');
                        setAlertsDrawerOpen(false);
                      }}
                      className="min-h-[36px] w-full rounded-xl border border-[#334155] bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-sky-400"
                    >
                      Configurar Faixas de Preço
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => openAddModal('anuncio_unico')}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Adicionar Anúncio
              </button>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sair"
                data-testid="logout-header-btn"
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/75 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-rose-400/60 hover:text-rose-300 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          </header>

          {/* Barra Fixa Executiva: Minha Loja (Estatísticas Gerais) */}
          <MyStoreStatsBar
            storeName={authSession.user.nomeExibicao}
            stats={executiveSummary.stats}
            loading={workspaceLoading}
          />

          {/* Conteúdo do Módulo */}
          <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 py-6 lg:px-8">
            <div className="mb-5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50 text-balance">
                {currentNav.label}
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                {currentNav.subtitle}
              </p>
            </div>

            {workspaceError && (
              <div
                role="alert"
                className="mb-5 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200"
              >
                {workspaceError}
              </div>
            )}

            {activeModule === 'resumo' && (
              <ExecutiveSummaryView
                usuario={authSession.user.usuario}
                summary={executiveSummary}
                summaryHistory={summaryHistory}
                marketSweeps={marketSweeps}
                lastUpdatedBr={lastUpdatedBr}
                syncing={workspaceLoading}
                onRefresh={(saveSnap) => void loadWorkspace(authSession, saveSnap)}
                onOpenAddModal={() => openAddModal('anuncio_unico')}
                onOptimizeListing={(payload) => {
                  setRescuePrefill(payload);
                  setActiveModule('resgate');
                }}
                onCloneWinner={(payload) => {
                  setFactoryPrefill(payload);
                  setActiveModule('fabrica');
                }}
              />
            )}

            {activeModule === 'concorrentes' && (
              <CompetitorSummaryView
                authToken={authSession.token}
                listings={listings}
                storeCompetitors={storeCompetitors}
                catalogAudits={catalogAudits}
                onCompetitorCreated={(created) =>
                  setListings((prev) => [created, ...prev])
                }
                onWorkspaceRefreshed={({
                  listings: nextListings,
                  storeCompetitors: nextStores,
                  catalogAudits: nextAudits,
                }) => {
                  setListings(nextListings);
                  setStoreCompetitors(nextStores);
                  setCatalogAudits(nextAudits);
                }}
                onUpdateListing={handleUpdateListing}
                onDeleteListing={handleDeleteListing}
                onReloadWorkspace={() => loadWorkspace(authSession, false)}
                onOpenAddModal={(mode) =>
                  openAddModal(mode || 'catalogo_concorrente')
                }
              />
            )}

            {activeModule === 'varredura' && (
              <CompetitiveSweepView
                authToken={authSession.token}
                listings={listings}
                marketSweeps={marketSweeps}
                onMarketSweepsUpdated={setMarketSweeps}
                favoriteUrls={favoriteUrls}
                onToggleFavorite={handleToggleFavorite}
                favoriteBusyUrl={favoriteBusyUrl}
              />
            )}
            {activeModule === 'gestao' && (
              <ListingsManagerView
                listings={listings}
                storeCompetitors={storeCompetitors}
                favorites={favorites}
                catalogAudits={catalogAudits}
                onUpdateListing={handleUpdateListing}
                onDeleteListing={handleDeleteListing}
                onDeleteFavorite={handleDeleteFavorite}
                onDeleteCatalog={handleDeleteCatalog}
                onOpenAddModal={(mode) => openAddModal(mode || 'anuncio_unico')}
              />
            )}
            {activeModule === 'ads' && (
              <MyStoreAdsView
                authToken={authSession.token}
                listings={listings}
                catalogAudits={catalogAudits}
                favoriteUrls={favoriteUrls}
                onToggleFavorite={handleToggleFavorite}
                favoriteBusyUrl={favoriteBusyUrl}
              />
            )}
            {activeModule === 'batalha' && (
              <PeakBattleView
                listings={listings}
                onOpenAddModal={() => openAddModal('anuncio_unico')}
                onForceCollect={handleForceCollectNow}
                forceCollecting={forceCollecting}
                collectFeedback={collectFeedback}
              />
            )}
            {activeModule === 'pico' && (
              <PlatformPeakView
                authToken={authSession.token}
                listings={listings}
                onForceCollect={handleForceCollectNow}
                forceCollecting={forceCollecting}
              />
            )}
            {activeModule === 'comparativo' && (
              <ComparativeAlertsView
                listings={listings}
                priceBandRules={priceBandRules}
                onSavePriceBandRules={setPriceBandRules}
                priceAlerts={priceAlerts}
              />
            )}
            {activeModule === 'radar' && (
              <PetRadarView
                authToken={authSession.token}
                onSendInsightsToFactory={(payload) => {
                  setFactoryPrefill(payload);
                  setActiveModule('fabrica');
                }}
                favoriteUrls={favoriteUrls}
                onToggleFavorite={handleToggleFavorite}
                favoriteBusyUrl={favoriteBusyUrl}
              />
            )}
            {activeModule === 'calculadora' && (
              <PricingCalculatorView
                onSaveListing={(listing) => void handleSaveListing(listing)}
              />
            )}
            {activeModule === 'fabrica' && (
              <AdFactoryView
                prefill={factoryPrefill}
                authToken={authSession.token}
              />
            )}
            {activeModule === 'resgate' && (
              <AdRescueView
                prefill={rescuePrefill}
                authToken={authSession.token}
              />
            )}
            {activeModule === 'ranking' && (
              <GeneralRankingView
                authToken={authSession.token}
                listings={listings}
                storeCompetitors={storeCompetitors}
                onExportCsv={handleExportRankingCsv}
                favoriteUrls={favoriteUrls}
                onToggleFavorite={handleToggleFavorite}
                favoriteBusyUrl={favoriteBusyUrl}
              />
            )}
            {activeModule === 'estoque_lucro' && (
              <InventoryProfitView
                authToken={authSession.token}
                usuario={authSession.user.usuario}
                inventoryItems={inventoryItems}
                listings={listings}
                catalogAudits={catalogAudits}
                onInventoryUpdated={setInventoryItems}
                onSendToPricing={(prefill) => {
                  setPricePrefill(prefill);
                  setActiveModule('precificar');
                }}
              />
            )}
            {activeModule === 'precificar' && (
              <HelpMePriceView
                authToken={authSession.token}
                inventoryItems={inventoryItems}
                prefill={pricePrefill}
              />
            )}
            {activeModule === 'tendencias' && (
              <MarketTrendsView
                authToken={authSession.token}
                onSendToFactory={(payload) => {
                  setFactoryPrefill(payload);
                  setActiveModule('fabrica');
                }}
              />
            )}
            {activeModule === 'consultor' && (
              <MasterConsultantView
                authToken={authSession.token}
                usuario={authSession.user.usuario}
                nomeExibicao={authSession.user.nomeExibicao}
                listingsCount={listings.filter((l) => l.tipo === 'Meu Anuncio').length}
                competitorsCount={
                  listings.filter((l) => l.tipo === 'Concorrente').length +
                  storeCompetitors.length
                }
                catalogsCount={catalogAudits.length}
                sweepsCount={marketSweeps.length}
                inventoryCount={inventoryItems.length}
              />
            )}
            {activeModule === 'notificacoes' && (
              <NotificationsView
                authToken={authSession.token}
                usuario={authSession.user.usuario}
                nomeExibicao={authSession.user.nomeExibicao}
              />
            )}
          </main>
        </div>
      </div>

      {/* Modal Adicionar Anúncio / Importar Catálogo */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-add-title"
        >
          <div className="glass-card max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2
                id="modal-add-title"
                className="font-display text-lg font-bold text-slate-100"
              >
                {addMode === 'anuncio_unico'
                  ? 'Adicionar Anúncio Monitorado'
                  : addMode === 'meu_cust_id'
                    ? 'Importar Minha Loja por ID (_CustId_)'
                    : addMode === 'meu_catalogo'
                      ? 'Importar Meu Catálogo Geral'
                      : 'Importar Catálogo do Concorrente'}
              </h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Fechar modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div
              role="tablist"
              aria-label="Modo de cadastro"
              className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl border border-[#334155] bg-slate-900/75 p-1 sm:grid-cols-4"
            >
              {(
                [
                  ['anuncio_unico', 'Anúncio Único'],
                  ['meu_catalogo', 'Meu Catálogo'],
                  ['meu_cust_id', 'ID da Loja (_CustId_)'],
                  ['catalogo_concorrente', 'Concorrente'],
                ] as Array<[CatalogImportMode, string]>
              ).map(([modeId, label]) => (
                <button
                  key={modeId}
                  type="button"
                  role="tab"
                  aria-selected={addMode === modeId}
                  onClick={() => {
                    setAddMode(modeId);
                    setFormError('');
                    setCatalogAuditResult(null);
                  }}
                  data-testid={`modal-mode-${modeId}`}
                  className={`min-h-[34px] rounded-lg px-2 py-1.5 text-[11px] font-semibold transition whitespace-nowrap ${
                    addMode === modeId
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              {addMode === 'anuncio_unico' ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="add-tipo"
                        className="mb-1.5 block text-xs font-medium text-slate-400"
                      >
                        Tipo
                      </label>
                      <select
                        id="add-tipo"
                        value={newTipo}
                        onChange={(e) =>
                          setNewTipo(
                            e.target.value as 'Meu Anuncio' | 'Concorrente'
                          )
                        }
                        className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                      >
                        <option value="Meu Anuncio">Meu Anuncio</option>
                        <option value="Concorrente">Concorrente</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="add-mkt"
                        className="mb-1.5 block text-xs font-medium text-slate-400"
                      >
                        Marketplace (Brasil)
                      </label>
                      <select
                        id="add-mkt"
                        value={newMarketplace}
                        onChange={(e) =>
                          setNewMarketplace(e.target.value as MarketplaceName)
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
                      htmlFor="add-grupo"
                      className="mb-1.5 block text-xs font-medium text-slate-400"
                    >
                      Grupo de Produto
                    </label>
                    <input
                      id="add-grupo"
                      type="text"
                      value={newGrupo}
                      onChange={(e) => setNewGrupo(e.target.value)}
                      placeholder="Ex: Air Fryer 5L, Tênis Corrida, Ração 15kg"
                      className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="add-store-name"
                      className="mb-1.5 block text-xs font-medium text-slate-400"
                    >
                      Nome da Loja / Catálogo
                    </label>
                    <input
                      id="add-store-name"
                      type="text"
                      value={catalogStoreName}
                      onChange={(e) => setCatalogStoreName(e.target.value)}
                      placeholder={
                        addMode === 'meu_cust_id'
                          ? 'Opcional (ex: PlacePet ML Oficial)'
                          : addMode === 'meu_catalogo'
                            ? 'Ex: Minha Loja Oficial'
                            : 'Ex: Loja Concorrente BR'
                      }
                      className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="add-cat-mkt"
                      className="mb-1.5 block text-xs font-medium text-slate-400"
                    >
                      Marketplace (Brasil)
                    </label>
                    <select
                      id="add-cat-mkt"
                      value={newMarketplace}
                      onChange={(e) =>
                        setNewMarketplace(e.target.value as MarketplaceName)
                      }
                      className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                    >
                      <option value="Mercado Livre">Mercado Livre (.com.br)</option>
                      <option value="Shopee">Shopee (.com.br)</option>
                      <option value="Magalu">Magalu (magazineluiza.com.br)</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="add-url"
                  className="mb-1.5 block text-xs font-medium text-slate-400"
                >
                  {addMode === 'anuncio_unico'
                    ? 'URL do Anúncio (somente .com.br)'
                    : addMode === 'meu_cust_id'
                      ? 'Link do ID da Loja Mercado Livre (_CustId_)'
                      : 'URL da Vitrine / Catálogo da Loja (.com.br)'}
                </label>
                <input
                  id="add-url"
                  type="url"
                  value={newUrl}
                  onChange={(e) => {
                    setNewUrl(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder={
                    addMode === 'anuncio_unico'
                      ? 'https://produto.mercadolivre.com.br/MLB-...'
                      : addMode === 'meu_cust_id'
                        ? 'https://lista.mercadolivre.com.br/_CustId_3661150964'
                        : 'https://www.mercadolivre.com.br/loja/...'
                  }
                  className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </div>

              {addMode === 'anuncio_unico' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="add-preco"
                      className="mb-1.5 block text-xs font-medium text-slate-400"
                    >
                      Preço (R$)
                    </label>
                    <input
                      id="add-preco"
                      type="number"
                      min="0"
                      step="0.01"
                      value={newPreco}
                      onChange={(e) => setNewPreco(Number(e.target.value))}
                      className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="add-custo"
                      className="mb-1.5 block text-xs font-medium text-slate-400"
                    >
                      Meu Custo (R$)
                    </label>
                    <input
                      id="add-custo"
                      type="number"
                      min="0"
                      step="0.01"
                      value={newCusto}
                      onChange={(e) => setNewCusto(Number(e.target.value))}
                      className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {catalogAuditResult && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-emerald-300">
                        Catálogo Importado: {catalogAuditResult.storeName} (
                        {catalogAuditResult.totalItens} itens)
                      </span>
                      <DataOriginBadge origin="leitura_direta" detail="Vitrine .com.br" />
                    </div>
                    <span className="font-tabular font-bold text-slate-100">
                      Lucro Est.: {formatBrl(catalogAuditResult.lucroEstimadoTotal)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <div className="font-semibold text-emerald-300">
                        Mais Vendidos:
                      </div>
                      <ul className="mt-1 space-y-0.5 text-slate-200">
                        {catalogAuditResult.maisVendidos.slice(0, 3).map((it) => (
                          <li key={it.idAnuncio} className="truncate">
                            • {it.titulo} ({it.vendasPeriodo} un.)
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="font-semibold text-amber-300">
                        Menos Vendidos:
                      </div>
                      <ul className="mt-1 space-y-0.5 text-slate-200">
                        {catalogAuditResult.menosVendidos.slice(0, 3).map((it) => (
                          <li key={it.idAnuncio} className="truncate">
                            • {it.titulo} ({it.vendasPeriodo} un.)
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {formError && (
                <p className="text-xs font-medium text-rose-400">{formError}</p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                {catalogAuditResult && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddModalOpen(false);
                      setActiveModule('gestao');
                    }}
                    className="min-h-[40px] rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                  >
                    Abrir Catálogos Importados
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="min-h-[40px] rounded-xl border border-[#334155] px-4 py-2 text-sm font-medium text-slate-300 hover:text-white"
                >
                  {catalogAuditResult ? 'Fechar' : 'Cancelar'}
                </button>
                <button
                  type="submit"
                  disabled={savingListing}
                  className="min-h-[40px] rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
                >
                  {savingListing
                    ? addMode === 'anuncio_unico'
                      ? 'Salvando...'
                      : 'Varrendo Catálogo .com.br...'
                    : addMode === 'anuncio_unico'
                      ? 'Salvar Anúncio'
                      : 'Varrer & Importar Catálogo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
