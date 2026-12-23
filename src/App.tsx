import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BadgeDollarSign,
  BarChart3,
  Bell,
  Bot,
  Boxes,
  Calculator,
  Check,
  Compass,
  Copy,
  ExternalLink,
  FileBarChart2,
  Flame,
  FolderKanban,
  GitCompareArrows,
  LifeBuoy,
  Link2,
  Loader2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Rocket,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Store,
  Swords,
  Target,
  Trash2,
  TrendingUp,
  Trophy,
  Unlink,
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
  type MercadoLivrePerformanceRow,
  type ModuleId,
  type MonitoredListing,
  type PriceBandRule,
  type RankingEntry,
  type RankingSeedCompetitor,
  type UpsellerSkuMapRow,
} from './utils/ecommerceLogic';
import { LoginView, type AuthUserSession } from './components/LoginView';
import { OptimaSellerLogo } from './components/OptimaSellerLogo';
import { DailyMessageBanner } from './components/DailyMessageBanner';
import { WelcomeTransition } from './components/WelcomeTransition';
import { StockMappingView } from './components/StockMappingView';
import { DataOriginBadge } from './components/DataOriginBadge';
import {
  MyStoreStatsBar,
  type CustomDateRange,
  type MissingCostSoldItem,
} from './components/MyStoreStatsBar';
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
import { StoreReportsView } from './components/StoreReportsView';
import {
  mapDashboardPeriodToMetricsKey,
  normalizeMlMetricsPeriodKey,
  type MlDashboardPeriodKey,
  type MlItemRealMetrics,
  type MlMetricsPeriodKey,
  type MlRealMetricsResponse,
  type MlResumoPeriodoResponse,
} from './types/mlMetrics';

type PillarId =
  | 'resumo_executivo'
  | 'minha_loja'
  | 'mercado_tendencias'
  | 'concorrentes_pillar'
  | 'otimizacao_ads'
  | 'alertas_webhooks';

interface SubTabDef {
  id: ModuleId;
  label: string;
  subtitle: string;
  icon: typeof Activity;
}

interface PillarDef {
  id: PillarId;
  label: string;
  sidebarLabel: string;
  defaultModule: ModuleId;
  icon: typeof Activity;
  tabs: SubTabDef[];
}

interface ConnectedAccountRecord {
  id: string;
  usuario: string;
  nomeConta: string;
  marketplace: string;
  sellerId: string;
  status: string;
  modoConexao?: string;
  ultimaSincronizacao?: string;
  qtdAnuncios?: number;
}

const SIDEBAR_PILLARS: PillarDef[] = [
  {
    id: 'resumo_executivo',
    label: 'Resumo Executivo',
    sidebarLabel: 'Resumo Executivo',
    defaultModule: 'resumo',
    icon: BarChart3,
    tabs: [
      {
        id: 'resumo',
        label: 'Resumo Executivo',
        subtitle:
          'Visão executiva da operação, reputação, ações prioritárias e rankings reais',
        icon: BarChart3,
      },
    ],
  },
  {
    id: 'minha_loja',
    label: 'Minha Loja',
    sidebarLabel: 'Minha Loja',
    defaultModule: 'gestao',
    icon: Store,
    tabs: [
      {
        id: 'gestao',
        label: 'Meus Anúncios & Catálogo',
        subtitle:
          'Edição, exclusão em tempo real, promoções ativas e catálogos da loja',
        icon: FolderKanban,
      },
      {
        id: 'estoque_lucro',
        label: 'Estoque, Lucro & Termômetro',
        subtitle:
          'Importação/exportação de estoque, Lucro Real e recomendação individual de Ads',
        icon: Boxes,
      },
      {
        id: 'mapeamento_estoque',
        label: 'Mapeamento de Estoque',
        subtitle:
          'Vínculo entre SKUs/KIT SKUs do UpSeller e anúncios do Mercado Livre em SKU_Map_Relationship',
        icon: Link2,
      },
      {
        id: 'relatorios_loja',
        label: 'Relatórios da Loja',
        subtitle:
          'Leitura nativa do Relatório ML + Mapa UpSeller, categorias, logística FULL vs Normal e saúde do catálogo',
        icon: FileBarChart2,
      },
      {
        id: 'ads',
        label: 'Ads (ROAS)',
        subtitle:
          'Margem real pré-Ads, ACOS Ideal, ROAS Objetivo e ROAS aproximado dos concorrentes',
        icon: Target,
      },
    ],
  },
  {
    id: 'mercado_tendencias',
    label: 'Mercado & Tendências',
    sidebarLabel: 'Mercado & Tendências',
    defaultModule: 'radar',
    icon: Compass,
    tabs: [
      {
        id: 'radar',
        label: 'Radar de Mercado BR',
        subtitle:
          'Mapeamento Nicho Livre de ticket médio, Full, Catálogo, nuvem de sentimento e favoritos',
        icon: Compass,
      },
      {
        id: 'tendencias',
        label: 'Tendências BR',
        subtitle:
          'Termos em alta, mais buscados da semana e nichos de baixa concorrência no Brasil',
        icon: Flame,
      },
      {
        id: 'pico',
        label: 'Pico de Compradores',
        subtitle:
          'Curva horária 00h–23h por plataforma BR (Google Trends Brasil + Histórico de Vendas)',
        icon: TrendingUp,
      },
    ],
  },
  {
    id: 'concorrentes_pillar',
    label: 'Concorrentes',
    sidebarLabel: 'Concorrentes',
    defaultModule: 'concorrentes',
    icon: Swords,
    tabs: [
      {
        id: 'concorrentes',
        label: 'Resumo de Concorrentes',
        subtitle:
          'Leitura real (.com.br), taxas por categoria, lucro líquido estimado e competitividade',
        icon: Award,
      },
      {
        id: 'varredura',
        label: 'Varredura de Preços',
        subtitle:
          'Raio-X de preços, Catálogo, múltiplos vencedores e histórico auditado no Brasil',
        icon: SearchCheck,
      },
      {
        id: 'batalha',
        label: 'Batalha de Horário',
        subtitle: 'Vendas horárias reais (Histórico) e coleta imediata',
        icon: Activity,
      },
      {
        id: 'ranking',
        label: 'Ranking Geral',
        subtitle:
          'Campanhas vencedoras por termo/plataforma e batalha direta contra concorrentes',
        icon: Trophy,
      },
    ],
  },
  {
    id: 'otimizacao_ads',
    label: 'Otimização, Preço & Ads',
    sidebarLabel: 'Otimização & Preço',
    defaultModule: 'fabrica',
    icon: Rocket,
    tabs: [
      {
        id: 'fabrica',
        label: 'Fábrica de Anúncios SEO',
        subtitle: 'Geração de títulos SEO e estrutura estratégica de alta conversão',
        icon: Sparkles,
      },
      {
        id: 'resgate',
        label: 'Resgate por Link',
        subtitle:
          'Diagnóstico de tráfego e recuperação de conversão com texto limpo pronto para copiar',
        icon: LifeBuoy,
      },
      {
        id: 'precificar',
        label: 'Me Ajude a Precificar',
        subtitle:
          'Pesquisa real Brasil + cálculo de comissão e frete em Mercado Livre, Shopee e Magalu',
        icon: BadgeDollarSign,
      },
      {
        id: 'calculadora',
        label: 'Precificação 2026',
        subtitle: 'Taxas editáveis por plataforma e simulação manual de margem',
        icon: Calculator,
      },
    ],
  },
  {
    id: 'alertas_webhooks',
    label: 'Alertas & Webhooks',
    sidebarLabel: 'Alertas & Webhooks',
    defaultModule: 'notificacoes',
    icon: Bell,
    tabs: [
      {
        id: 'notificacoes',
        label: 'Alertas & Webhooks',
        subtitle:
          'Webhook_URL individual em tempo real para estoque e preço críticos',
        icon: Bell,
      },
      {
        id: 'comparativo',
        label: 'Comparativo & Faixas de Preço',
        subtitle: 'Monitoramento lado a lado e regras de faixas de alerta',
        icon: GitCompareArrows,
      },
    ],
  },
];

export default function App() {
  const [authSession, setAuthSession] = useState<AuthUserSession | null>(null);
  const [activeModule, setActiveModule] = useState<ModuleId>('resumo');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [consultantDrawerOpen, setConsultantDrawerOpen] = useState(false);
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
  const [mlPerformance, setMlPerformance] = useState<
    MercadoLivrePerformanceRow[]
  >([]);
  const [upsellerSkuMap, setUpsellerSkuMap] = useState<UpsellerSkuMapRow[]>([]);
  const [connectedAccounts, setConnectedAccounts] = useState<
    ConnectedAccountRecord[]
  >([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [lastUpdatedBr, setLastUpdatedBr] = useState('');
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');
  const [forceCollecting, setForceCollecting] = useState(false);
  const [collectFeedback, setCollectFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [favoriteBusyUrl, setFavoriteBusyUrl] = useState<string | null>(null);
  const [profitTarget, setProfitTarget] = useState<{
    tipo: 'pct' | 'brl';
    valor: number;
    atualizadoEm?: string;
  } | null>(null);

  // Prefills para ações rápidas entre módulos
  const [rescuePrefill, setRescuePrefill] =
    useState<RescuePrefillPayload | null>(null);
  const [factoryPrefill, setFactoryPrefill] =
    useState<FactoryPrefillPayload | null>(null);
  const [pricePrefill, setPricePrefill] =
    useState<InventoryToPricePrefill | null>(null);
  const [stockMappingCounts, setStockMappingCounts] = useState<{
    mapped: number;
    pending: number;
  } | null>(null);
  const [stockMappingImportNotice, setStockMappingImportNotice] = useState('');
  const [missingSoldCostItems, setMissingSoldCostItems] = useState<
    MissingCostSoldItem[] | null
  >(null);

  // Estados de preferências de alertas de preço
  const [priceBandRules, setPriceBandRules] = useState<
    Record<string, PriceBandRule>
  >(() => loadPriceBandRules());
  const [alertsDrawerOpen, setAlertsDrawerOpen] = useState(false);

  // Estados para conexão OAuth do Mercado Livre
  const [connectingMl, setConnectingMl] = useState(false);
  const [syncingMl, setSyncingMl] = useState(false);
  const [disconnectModalOpen, setDisconnectModalOpen] = useState(false);
  const [disconnectPurgeData, setDisconnectPurgeData] = useState(false);
  const [disconnectingAccount, setDisconnectingAccount] = useState(false);
  const [mlSetupModalOpen, setMlSetupModalOpen] = useState(false);
  const [mlSetupData, setMlSetupData] = useState<{
    notConfigured?: boolean;
    error?: string;
    redirectUri?: string;
  } | null>(null);
  const [mlConnectFeedback, setMlConnectFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [copiedRedirectUri, setCopiedRedirectUri] = useState(false);

  // Métricas reais oficiais do Mercado Livre via OAuth (Cache + Polling 5 min)
  const [mlRealMetrics, setMlRealMetrics] =
    useState<MlRealMetricsResponse | null>(null);
  const [mlRealMetricsLoading, setMlRealMetricsLoading] = useState(false);
  const [mlRealMetricsRefreshing, setMlRealMetricsRefreshing] = useState(false);
  const [mlRealMetricsPeriod, setMlRealMetricsPeriod] =
    useState<MlMetricsPeriodKey>('30d');
  const [mlDashboardPeriod, setMlDashboardPeriod] =
    useState<MlDashboardPeriodKey>('30d');
  const [actionRefreshSignal, setActionRefreshSignal] = useState(0);
  const [showWelcomeTransition, setShowWelcomeTransition] = useState(false);
  const [mlCustomDateRange, setMlCustomDateRange] = useState<CustomDateRange>(() => {
    const now = new Date();
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const to = fmt.format(now);
    const from = fmt.format(new Date(now.getTime() - 6 * 86400_000));
    return { dateFrom: from, dateTo: to };
  });
  const [mlResumoPeriodo, setMlResumoPeriodo] =
    useState<MlResumoPeriodoResponse | null>(null);
  const [mlResumoLoading, setMlResumoLoading] = useState(false);
  const [mlResumoError, setMlResumoError] = useState('');
  const [mlApiError, setMlApiError] = useState('');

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
    setShowWelcomeTransition(false);
    setListings([]);
    setStoreCompetitors([]);
    setSummaryHistory([]);
    setMarketSweeps([]);
    setFavorites([]);
    setCatalogAudits([]);
    setInventoryItems([]);
    setMlPerformance([]);
    setUpsellerSkuMap([]);
    setConnectedAccounts([]);
    setSelectedAccountId('all');
    setMlRealMetrics(null);
    setMlRealMetricsLoading(false);
    setMlRealMetricsRefreshing(false);
    setLastUpdatedBr('');
    setWorkspaceError('');
    setMlApiError('');
    setCollectFeedback(null);
    setCatalogAuditResult(null);
    setRescuePrefill(null);
    setFactoryPrefill(null);
    setPricePrefill(null);
    setActiveModule('resumo');
    setAlertsDrawerOpen(false);
    setConsultantDrawerOpen(false);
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
          mlPerformance?: MercadoLivrePerformanceRow[];
          upsellerSkuMap?: UpsellerSkuMapRow[];
          connectedAccounts?: ConnectedAccountRecord[];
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
        setMlPerformance(
          Array.isArray(payload.mlPerformance) ? payload.mlPerformance : []
        );
        setUpsellerSkuMap(
          Array.isArray(payload.upsellerSkuMap) ? payload.upsellerSkuMap : []
        );
        const sessionUserNorm = session.user.usuario.trim().toLowerCase();
        const nextAccounts = Array.isArray(payload.connectedAccounts)
          ? payload.connectedAccounts.filter(
              (acc) =>
                String(acc.usuario || '').trim().toLowerCase() === sessionUserNorm
            )
          : [];
        setConnectedAccounts(nextAccounts);
        setSelectedAccountId((prevId) =>
          prevId === 'all' || nextAccounts.some((acc) => acc.id === prevId)
            ? prevId
            : 'all'
        );
        setLastUpdatedBr(payload.lastUpdatedBr || '');
        try {
          const resMeta = await safeFetchJson<{
            ok?: boolean;
            meta?: { tipo: 'pct' | 'brl'; valor: number; atualizadoEm?: string } | null;
            error?: string;
          }>('/api/metas/lucro', {
            headers: {
              Authorization: `Bearer ${session.token}`,
              'Accept-Language': 'pt-BR,pt;q=0.9',
            },
          });
          if (resMeta.ok && resMeta.data?.ok) {
            setProfitTarget(resMeta.data.meta ?? null);
          } else {
            setMlApiError(
              resMeta.data?.error ||
                resMeta.error ||
                'Não foi possível carregar a meta de lucro da conta.'
            );
          }
        } catch {
          setMlApiError('Erro de comunicação ao carregar a meta de lucro da conta.');
        }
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConsultantDrawerOpen(false);
        setAlertsDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Ouvir mensagens de popup do OAuth do Mercado Livre
  useEffect(() => {
    const handleOAuthMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (
        data.type === 'OAUTH_AUTH_SUCCESS' &&
        data.provider === 'mercadolibre'
      ) {
        setMlConnectFeedback({
          type: 'ok',
          text: `Conta Mercado Livre conectada com sucesso! Loja: ${
            data.nomeConta || data.contaId || ''
          }.`,
        });
        if (authSession) {
          void loadWorkspace(authSession, false);
        }
        setTimeout(() => {
          setMlConnectFeedback(null);
        }, 8000);
      } else if (
        data.type === 'OAUTH_AUTH_ERROR' &&
        data.provider === 'mercadolibre'
      ) {
        setMlConnectFeedback({
          type: 'error',
          text: `Falha na conexão Mercado Livre: ${
            data.error || 'Erro desconhecido na autorização.'
          }`,
        });
      }
    };
    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, [authSession, loadWorkspace]);

  // Checar se retornou de redirect direto (caso sem popup)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const oauthStatus = params.get('oauth');
    if (oauthStatus === 'success') {
      setMlConnectFeedback({
        type: 'ok',
        text: 'Conta oficial do Mercado Livre conectada com sucesso via OAuth!',
      });
      window.history.replaceState({}, document.title, window.location.pathname);
      if (authSession) {
        void loadWorkspace(authSession, false);
      }
    } else if (oauthStatus === 'error') {
      const err = params.get('error') || 'Falha na autorização OAuth.';
      setMlConnectFeedback({
        type: 'error',
        text: `Falha na conexão Mercado Livre: ${err}`,
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [authSession, loadWorkspace]);

  const handleCopyRedirectUri = useCallback((uri: string) => {
    if (!uri) return;
    navigator.clipboard
      .writeText(uri)
      .then(() => {
        setCopiedRedirectUri(true);
        setTimeout(() => setCopiedRedirectUri(false), 2500);
      })
      .catch(() => {});
  }, []);

  const handleConnectMercadoLivre = useCallback(async () => {
    if (!authSession) return;
    setConnectingMl(true);
    setMlConnectFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        url?: string;
        notConfigured?: boolean;
        redirectUri?: string;
        error?: string;
      }>('/api/ml/oauth/start?format=json', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${authSession.token}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
      });

      if (res.status === 401) {
        handleLogout();
        return;
      }

      const data = res.data || {};
      if (data.notConfigured || !data.ok || !data.url) {
        setMlSetupData({
          notConfigured: data.notConfigured ?? true,
          error:
            data.error ||
            'ML_CLIENT_ID e credenciais do Mercado Livre ainda não estão configurados no servidor.',
          redirectUri:
            data.redirectUri ||
            `${window.location.origin}/api/ml/oauth/callback`,
        });
        setMlSetupModalOpen(true);
        return;
      }

      const popupWidth = 620;
      const popupHeight = 740;
      const left = Math.max(
        0,
        Math.round(window.screenX + (window.outerWidth - popupWidth) / 2)
      );
      const top = Math.max(
        0,
        Math.round(window.screenY + (window.outerHeight - popupHeight) / 2)
      );
      const popup = window.open(
        data.url,
        'ml_oauth_popup',
        `width=${popupWidth},height=${popupHeight},left=${left},top=${top},status=no,toolbar=no,menubar=no`
      );

      if (!popup || popup.closed || typeof popup.closed === 'undefined') {
        setMlConnectFeedback({
          type: 'error',
          text: 'O navegador bloqueou a abertura da janela do Mercado Livre. Permita pop-ups neste domínio e tente novamente.',
        });
      } else {
        popup.focus();
      }
    } catch (err) {
      setMlConnectFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Erro ao iniciar conexão com Mercado Livre.',
      });
    } finally {
      setConnectingMl(false);
    }
  }, [authSession, handleLogout]);

  const userConnectedAccounts = useMemo(() => {
    if (!authSession) return [];
    const userNorm = authSession.user.usuario.trim().toLowerCase();
    return connectedAccounts.filter(
      (acc) => acc.usuario.trim().toLowerCase() === userNorm
    );
  }, [authSession, connectedAccounts]);

  const selectedAccount = useMemo(
    () =>
      selectedAccountId === 'all'
        ? null
        : userConnectedAccounts.find((acc) => acc.id === selectedAccountId) ??
          null,
    [selectedAccountId, userConnectedAccounts]
  );

  const accountToDisconnect = useMemo(
    () =>
      selectedAccount ??
      (userConnectedAccounts.length > 0 ? userConnectedAccounts[0] : null),
    [selectedAccount, userConnectedAccounts]
  );

  const lastSyncAgeLabel = useMemo(() => {
    const rawStr =
      selectedAccount?.ultimaSincronizacao ||
      userConnectedAccounts.find((a) => Boolean(a.ultimaSincronizacao))
        ?.ultimaSincronizacao ||
      lastUpdatedBr ||
      '';
    const trimmed = String(rawStr || '').trim();
    if (!trimmed) return 'Aguardando sincronização';

    let parsedDate: Date | null = null;
    const brMatch = trimmed.match(
      /^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/
    );
    if (brMatch) {
      const [, dd, mm, yyyy, hh = '00', min = '00', ss = '00'] = brMatch;
      const d = new Date(
        Number(yyyy),
        Number(mm) - 1,
        Number(dd),
        Number(hh),
        Number(min),
        Number(ss)
      );
      if (!Number.isNaN(d.getTime())) parsedDate = d;
    } else {
      const d = new Date(trimmed);
      if (!Number.isNaN(d.getTime())) parsedDate = d;
    }

    if (!parsedDate) return `Última atualização: ${trimmed}`;
    const diffMs = Math.max(0, Date.now() - parsedDate.getTime());
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'Última atualização: agora';
    if (diffMin < 60) return `Última atualização: há ${diffMin} min`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `Última atualização: há ${diffHours}h`;
    const diffDays = Math.floor(diffHours / 24);
    return `Última atualização: há ${diffDays}d`;
  }, [lastUpdatedBr, selectedAccount, userConnectedAccounts]);

  const hasMultipleAccountsInSelectedMkt = useMemo(() => {
    if (!selectedAccount) return false;
    const mktNorm = selectedAccount.marketplace.trim().toLowerCase();
    if (!mktNorm) return userConnectedAccounts.length > 1;
    return (
      userConnectedAccounts.filter(
        (acc) => acc.marketplace.trim().toLowerCase() === mktNorm
      ).length > 1
    );
  }, [selectedAccount, userConnectedAccounts]);

  const hasConnectedOAuth = useMemo(
    () =>
      userConnectedAccounts.some(
        (acc) => String(acc.modoConexao || '').trim().toLowerCase() === 'oauth'
      ),
    [userConnectedAccounts]
  );

  const fetchMlRealMetrics = useCallback(
    async (
      session: AuthUserSession,
      options?: {
        force?: boolean;
        periodo?: MlMetricsPeriodKey;
        contaId?: string;
      }
    ) => {
      const force = Boolean(options?.force);
      const periodo = options?.periodo ?? mlRealMetricsPeriod;
      const targetContaId =
        options?.contaId !== undefined ? options.contaId : selectedAccountId;

      if (force) {
        setMlRealMetricsRefreshing(true);
      } else {
        setMlRealMetricsLoading(true);
      }

      try {
        const params = new URLSearchParams();
        params.set('periodo', periodo);
        if (targetContaId && targetContaId !== 'all') {
          params.set('contaId', targetContaId);
        }
        if (force) {
          params.set('force', 'true');
          params.set('refresh', '1');
        }
        const endpoint = force
          ? `/api/ml/metricas-reais/atualizar?${params.toString()}`
          : `/api/ml/metricas-reais?${params.toString()}`;

        const res = await safeFetchJson<MlRealMetricsResponse>(endpoint, {
          method: force ? 'POST' : 'GET',
          headers: {
            Authorization: `Bearer ${session.token}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
        });

        if (res.status === 401) {
          handleLogout();
          return;
        }
        if (res.ok && res.data?.ok) {
          setMlRealMetrics(res.data);
          setMlApiError('');
        } else {
          const httpTag = res.status > 0 ? `HTTP ${res.status}: ` : '';
          setMlApiError(
            `${httpTag}${
              res.error ||
              'Não foi possível atualizar as métricas oficiais do Mercado Livre.'
            }`
          );
        }
      } catch (err) {
        setMlApiError(
          `Erro de comunicação ao consultar métricas oficiais do Mercado Livre${
            err instanceof Error && err.message ? `: ${err.message}` : '.'
          }`
        );
      } finally {
        setMlRealMetricsLoading(false);
        setMlRealMetricsRefreshing(false);
      }
    },
    [mlRealMetricsPeriod, selectedAccountId, handleLogout]
  );

  const fetchMlResumoPeriodo = useCallback(
    async (
      session: AuthUserSession,
      options?: {
        force?: boolean;
        periodo?: MlDashboardPeriodKey;
        contaId?: string;
        dateFrom?: string;
        dateTo?: string;
      }
    ) => {
      const force = Boolean(options?.force);
      const periodo = options?.periodo ?? mlDashboardPeriod;
      const targetContaId =
        options?.contaId !== undefined ? options.contaId : selectedAccountId;
      const effectiveFrom = options?.dateFrom ?? mlCustomDateRange.dateFrom;
      const effectiveTo = options?.dateTo ?? mlCustomDateRange.dateTo;

      setMlResumoLoading(true);
      try {
        const params = new URLSearchParams();
        params.set('periodo', periodo);
        if (periodo === 'custom' && effectiveFrom && effectiveTo) {
          params.set('dateFrom', effectiveFrom);
          params.set('dateTo', effectiveTo);
        }
        if (targetContaId && targetContaId !== 'all') {
          params.set('contaId', targetContaId);
        }
        if (force) {
          params.set('force', 'true');
          params.set('refresh', '1');
        }
        const res = await safeFetchJson<MlResumoPeriodoResponse>(
          `/api/ml/resumo-periodo?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${session.token}`,
              'Accept-Language': 'pt-BR,pt;q=0.9',
            },
          }
        );
        if (res.status === 401) {
          handleLogout();
          return;
        }
        if (res.ok && res.data?.ok) {
          setMlResumoPeriodo(res.data);
          setMlResumoError('');
          setMlApiError('');
        } else {
          const httpTag = res.status > 0 ? `HTTP ${res.status}: ` : '';
          const realMsg = `${httpTag}${
            res.error ||
            'Não foi possível carregar o resumo financeiro do período no Mercado Livre.'
          }`;
          setMlResumoPeriodo(null);
          setMlResumoError(realMsg);
          setMlApiError(realMsg);
        }
      } catch (err) {
        const realMsg = `Erro de comunicação ao consultar GET /orders/search no Mercado Livre${
          err instanceof Error && err.message ? `: ${err.message}` : '.'
        }`;
        setMlResumoPeriodo(null);
        setMlResumoError(realMsg);
        setMlApiError(realMsg);
      } finally {
        setMlResumoLoading(false);
      }
    },
    [mlDashboardPeriod, mlCustomDateRange.dateFrom, mlCustomDateRange.dateTo, selectedAccountId, handleLogout]
  );

  const handleChangeDashboardPeriod = useCallback(
    (next: MlDashboardPeriodKey, customRange?: CustomDateRange) => {
      if (next === 'custom' && customRange?.dateFrom && customRange?.dateTo) {
        setMlCustomDateRange(customRange);
      }
      setMlDashboardPeriod(next);
      if (next !== 'custom') {
        setMlRealMetricsPeriod(mapDashboardPeriodToMetricsKey(next));
      }
    },
    []
  );

  const handleChangeMetricsPeriod = useCallback(
    (next: MlMetricsPeriodKey | string) => {
      const normalized = normalizeMlMetricsPeriodKey(next);
      setMlRealMetricsPeriod(normalized);
      setMlDashboardPeriod(normalized === '24h' ? 'hoje' : normalized);
    },
    []
  );

  useEffect(() => {
    if (!authSession) return;
    if (!hasConnectedOAuth) {
      setMlRealMetrics(null);
      setMlResumoPeriodo(null);
      return;
    }
    void fetchMlRealMetrics(authSession, {
      force: false,
      periodo: mlRealMetricsPeriod,
      contaId: selectedAccountId,
    });
    void fetchMlResumoPeriodo(authSession, {
      force: false,
      periodo: mlDashboardPeriod,
      contaId: selectedAccountId,
      dateFrom: mlCustomDateRange.dateFrom,
      dateTo: mlCustomDateRange.dateTo,
    });
  }, [
    authSession,
    hasConnectedOAuth,
    mlRealMetricsPeriod,
    mlDashboardPeriod,
    mlCustomDateRange.dateFrom,
    mlCustomDateRange.dateTo,
    selectedAccountId,
    fetchMlRealMetrics,
    fetchMlResumoPeriodo,
  ]);

  // Contador em tempo real de Mapeados (🟢) vs. Pendentes (🟡) na sub-aba Mapeamento de Estoque
  useEffect(() => {
    if (!authSession) {
      setStockMappingCounts(null);
      return;
    }
    let cancelled = false;
    const params = new URLSearchParams();
    if (selectedAccountId && selectedAccountId !== 'all') {
      params.set('contaId', selectedAccountId);
    }
    void safeFetchJson<{
      ok?: boolean;
      resumo?: { totalVinculados?: number; baseUpSellerTotal?: number };
      itens?: Array<{ skuUpSellerVinculado?: string | null }>;
      baseUpSeller?: Array<{ sku: string }>;
      relacoesManuais?: Array<{ skuUpSeller: string }>;
    }>(`/api/custos/mapeamento?${params.toString()}`, {
      headers: {
        Authorization: `Bearer ${authSession.token}`,
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
    })
      .then((res) => {
        if (cancelled || !res.ok || !res.data?.ok) return;
        const base = Array.isArray(res.data.baseUpSeller) ? res.data.baseUpSeller : [];
        const itens = Array.isArray(res.data.itens) ? res.data.itens : [];
        const rels = Array.isArray(res.data.relacoesManuais) ? res.data.relacoesManuais : [];
        const mappedSkuSet = new Set<string>();
        for (const r of rels) {
          const k = String(r.skuUpSeller || '').trim().toUpperCase();
          if (k) mappedSkuSet.add(k);
        }
        for (const it of itens) {
          const k = String(it.skuUpSellerVinculado || '').trim().toUpperCase();
          if (k) mappedSkuSet.add(k);
        }
        let mapped = 0;
        for (const b of base) {
          const k = String(b.sku || '').trim().toUpperCase();
          if (k && mappedSkuSet.has(k)) mapped += 1;
        }
        setStockMappingCounts({
          mapped,
          pending: Math.max(0, base.length - mapped),
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authSession, selectedAccountId, inventoryItems.length]);

  // Atualização automática a cada 5 minutos (300.000 ms) quando conectado ao Mercado Livre
  useEffect(() => {
    if (!authSession || !hasConnectedOAuth) return;
    const timer = window.setInterval(() => {
      void fetchMlRealMetrics(authSession, {
        force: true,
        periodo: mlRealMetricsPeriod,
        contaId: selectedAccountId,
      });
      void fetchMlResumoPeriodo(authSession, {
        force: true,
        periodo: mlDashboardPeriod,
        contaId: selectedAccountId,
        dateFrom: mlCustomDateRange.dateFrom,
        dateTo: mlCustomDateRange.dateTo,
      });
    }, 300_000);
    return () => window.clearInterval(timer);
  }, [
    authSession,
    hasConnectedOAuth,
    mlRealMetricsPeriod,
    mlDashboardPeriod,
    mlCustomDateRange.dateFrom,
    mlCustomDateRange.dateTo,
    selectedAccountId,
    fetchMlRealMetrics,
    fetchMlResumoPeriodo,
  ]);

  const handleSyncMercadoLivre = useCallback(
    async (targetContaId?: string) => {
      if (!authSession || syncingMl) return;
      setSyncingMl(true);
      setMlConnectFeedback(null);
      try {
        const body: { contaId?: string; force: boolean } = { force: true };
        if (targetContaId && targetContaId !== 'all') {
          body.contaId = targetContaId;
        } else if (selectedAccountId && selectedAccountId !== 'all') {
          body.contaId = selectedAccountId;
        }

        const res = await safeFetchJson<{
          ok?: boolean;
          message?: string;
          mensagem?: string;
          totalItemsSynced?: number;
          itensAtualizados?: number;
          aviso_permissao?: string | null;
          error?: string;
        }>('/api/ml/sincronizar', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authSession.token}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
          body: JSON.stringify(body),
        });

        if (res.status === 401) {
          handleLogout();
          return;
        }

        if (res.ok && res.data?.ok) {
          const count =
            res.data.totalItemsSynced ?? res.data.itensAtualizados ?? 0;
          if (res.data.aviso_permissao) {
            setMlConnectFeedback({
              type: 'error',
              text: `${res.data.aviso_permissao} (${count} anúncio(s) sincronizado(s)).`,
            });
          } else {
            setMlConnectFeedback({
              type: 'ok',
              text:
                res.data.message ||
                res.data.mensagem ||
                `Sincronização concluída com sucesso! ${count} anúncio(s) atualizado(s) com promoções.`,
            });
          }
          await loadWorkspace(authSession, false);
          await Promise.all([
            fetchMlRealMetrics(authSession, { force: true }),
            fetchMlResumoPeriodo(authSession, { force: true }),
          ]);
        } else {
          setMlConnectFeedback({
            type: 'error',
            text:
              res.data?.error ||
              res.error ||
              'Não foi possível concluir a sincronização com o Mercado Livre.',
          });
        }
      } catch (err) {
        setMlConnectFeedback({
          type: 'error',
          text:
            err instanceof Error
              ? err.message
              : 'Erro ao comunicar com o servidor para sincronização.',
        });
      } finally {
        setSyncingMl(false);
      }
    },
    [
      authSession,
      syncingMl,
      selectedAccountId,
      handleLogout,
      loadWorkspace,
      fetchMlRealMetrics,
      fetchMlResumoPeriodo,
    ]
  );

  const handleDisconnectAccount = useCallback(async () => {
    if (!authSession || !accountToDisconnect || disconnectingAccount) return;
    setDisconnectingAccount(true);
    setMlConnectFeedback(null);
    try {
      const purgeParam = disconnectPurgeData ? '?purgeData=1' : '';
      const res = await safeFetchJson<{
        ok?: boolean;
        message?: string;
        error?: string;
      }>(`/api/contas/${accountToDisconnect.id}${purgeParam}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authSession.token}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
      });

      if (res.status === 401) {
        handleLogout();
        return;
      }

      if (res.ok && res.data?.ok) {
        const storeName = accountToDisconnect.nomeConta;
        setMlConnectFeedback({
          type: 'ok',
          text: `Conta "${storeName}" desconectada com sucesso. Os tokens de acesso foram removidos.`,
        });
        setSelectedAccountId('all');
        setDisconnectModalOpen(false);
        setDisconnectPurgeData(false);
        await loadWorkspace(authSession, false);
      } else {
        setMlConnectFeedback({
          type: 'error',
          text:
            res.data?.error ||
            res.error ||
            'Não foi possível desconectar a conta. Tente novamente.',
        });
      }
    } catch (err) {
      setMlConnectFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Erro ao comunicar com o servidor para desconectar conta.',
      });
    } finally {
      setDisconnectingAccount(false);
    }
  }, [
    authSession,
    accountToDisconnect,
    disconnectingAccount,
    disconnectPurgeData,
    handleLogout,
    loadWorkspace,
  ]);

  const scopedUpsellerSkuMap = useMemo(() => {
    if (!selectedAccount) return upsellerSkuMap;
    const acctNameNorm = selectedAccount.nomeConta.trim().toLowerCase();
    const acctMktNorm = selectedAccount.marketplace.trim().toLowerCase();
    const exactStoreMatches = upsellerSkuMap.filter((row) => {
      const loja = row.nomeDaLoja.trim().toLowerCase();
      return Boolean(
        loja &&
          (loja.includes(acctNameNorm) || acctNameNorm.includes(loja))
      );
    });
    if (exactStoreMatches.length > 0 || hasMultipleAccountsInSelectedMkt) {
      return exactStoreMatches;
    }
    if (!acctMktNorm) return upsellerSkuMap;
    return upsellerSkuMap.filter(
      (row) => row.marketplace.trim().toLowerCase() === acctMktNorm
    );
  }, [hasMultipleAccountsInSelectedMkt, selectedAccount, upsellerSkuMap]);

  const scopedAccountSkuSet = useMemo(() => {
    const keys = new Set<string>();
    for (const row of scopedUpsellerSkuMap) {
      const s1 = row.sku.trim().toUpperCase();
      const s2 = row.mapeadoSkuAnuncio.trim().toUpperCase();
      if (s1) keys.add(s1);
      if (s2) keys.add(s2);
    }
    return keys;
  }, [scopedUpsellerSkuMap]);

  const scopedListings = useMemo(() => {
    if (!selectedAccount) return listings;
    const acctIdNorm = selectedAccount.id.trim().toLowerCase();
    const acctNameNorm = selectedAccount.nomeConta.trim().toLowerCase();
    const acctMktNorm = selectedAccount.marketplace.trim().toLowerCase();
    const acctSellerNorm = selectedAccount.sellerId.trim().toLowerCase();

    return listings.filter((item) => {
      if (item.contaId && item.contaId.trim().toLowerCase() === acctIdNorm) {
        return true;
      }
      if (item.contaId && item.contaId.trim().toLowerCase() !== acctIdNorm) {
        return false;
      }
      if (acctSellerNorm && item.url.toLowerCase().includes(acctSellerNorm)) {
        return true;
      }
      if (item.tipo === 'Concorrente') {
        return acctMktNorm
          ? item.marketplace.trim().toLowerCase() === acctMktNorm
          : true;
      }
      const vendedorNorm = String(item.vendedor || '').trim().toLowerCase();
      if (vendedorNorm) {
        if (
          vendedorNorm.includes(acctNameNorm) ||
          acctNameNorm.includes(vendedorNorm)
        ) {
          return true;
        }
        if (hasMultipleAccountsInSelectedMkt) return false;
      } else if (hasMultipleAccountsInSelectedMkt) {
        return false;
      }
      return acctMktNorm
        ? item.marketplace.trim().toLowerCase() === acctMktNorm
        : true;
    });
  }, [hasMultipleAccountsInSelectedMkt, listings, selectedAccount]);

  const scopedStoreCompetitors = useMemo(() => {
    if (!selectedAccount) return storeCompetitors;
    const acctMktNorm = selectedAccount.marketplace.trim().toLowerCase();
    if (!acctMktNorm) return storeCompetitors;
    return storeCompetitors.filter(
      (comp) => comp.marketplace.trim().toLowerCase() === acctMktNorm
    );
  }, [selectedAccount, storeCompetitors]);

  const scopedCatalogAudits = useMemo(() => {
    if (!selectedAccount) return catalogAudits;
    const acctNameNorm = selectedAccount.nomeConta.trim().toLowerCase();
    const acctMktNorm = selectedAccount.marketplace.trim().toLowerCase();
    return catalogAudits.filter((audit) => {
      if (audit.tipoLoja === 'Concorrente') {
        return acctMktNorm
          ? audit.marketplace.trim().toLowerCase() === acctMktNorm
          : true;
      }
      const storeNorm = audit.storeName.trim().toLowerCase();
      if (
        storeNorm &&
        (storeNorm.includes(acctNameNorm) || acctNameNorm.includes(storeNorm))
      ) {
        return true;
      }
      if (hasMultipleAccountsInSelectedMkt) return false;
      return acctMktNorm
        ? audit.marketplace.trim().toLowerCase() === acctMktNorm
        : true;
    });
  }, [catalogAudits, hasMultipleAccountsInSelectedMkt, selectedAccount]);

  const scopedInventoryItems = useMemo(() => {
    if (!selectedAccount) return inventoryItems;
    const acctMktNorm = selectedAccount.marketplace.trim().toLowerCase();
    const acctSellerNorm = selectedAccount.sellerId.trim().toLowerCase();
    return inventoryItems.filter((item) => {
      if (scopedAccountSkuSet.has(item.sku.trim().toUpperCase())) return true;
      if (acctSellerNorm && item.url.toLowerCase().includes(acctSellerNorm)) {
        return true;
      }
      if (hasMultipleAccountsInSelectedMkt) return false;
      return acctMktNorm
        ? item.marketplace.trim().toLowerCase() === acctMktNorm
        : true;
    });
  }, [
    hasMultipleAccountsInSelectedMkt,
    inventoryItems,
    scopedAccountSkuSet,
    selectedAccount,
  ]);

  const scopedMlPerformance = useMemo(() => {
    if (!selectedAccount) return mlPerformance;
    const acctMktNorm = selectedAccount.marketplace.trim().toLowerCase();
    if (acctMktNorm && acctMktNorm !== 'mercado livre') return [];
    if (hasMultipleAccountsInSelectedMkt && scopedAccountSkuSet.size > 0) {
      return mlPerformance.filter((row) =>
        scopedAccountSkuSet.has(row.sku.trim().toUpperCase())
      );
    }
    return mlPerformance;
  }, [
    hasMultipleAccountsInSelectedMkt,
    mlPerformance,
    scopedAccountSkuSet,
    selectedAccount,
  ]);

  const scopedFavorites = useMemo(() => {
    if (!selectedAccount) return favorites;
    const acctMktNorm = selectedAccount.marketplace.trim().toLowerCase();
    if (!acctMktNorm) return favorites;
    return favorites.filter(
      (fav) => fav.marketplace.trim().toLowerCase() === acctMktNorm
    );
  }, [favorites, selectedAccount]);

  const scopedMarketSweeps = useMemo(() => {
    if (!selectedAccount) return marketSweeps;
    const acctMktNorm = selectedAccount.marketplace.trim().toLowerCase();
    if (!acctMktNorm) return marketSweeps;
    return marketSweeps.filter(
      (sw) => sw.marketplace.trim().toLowerCase() === acctMktNorm
    );
  }, [marketSweeps, selectedAccount]);

  const favoriteUrls = useMemo(
    () =>
      new Set(
        scopedFavorites
          .map((fav) => normalizeFavoriteListingUrl(fav.url))
          .filter(Boolean)
      ),
    [scopedFavorites]
  );

  const executiveSummary = useMemo(
    () => buildExecutiveSummaryData(scopedListings, scopedStoreCompetitors),
    [scopedListings, scopedStoreCompetitors]
  );

  const priceAlerts = useMemo(
    () => evaluatePriceAlerts(scopedListings, priceBandRules),
    [scopedListings, priceBandRules]
  );

  if (!authSession) {
    return (
      <LoginView
        onLoginSuccess={(session) => {
          setActiveModule('resumo');
          setShowWelcomeTransition(true);
          setAuthSession(session);
        }}
      />
    );
  }

  if (showWelcomeTransition) {
    return (
      <WelcomeTransition
        onComplete={() => setShowWelcomeTransition(false)}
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

  const activePillar =
    SIDEBAR_PILLARS.find((pillar) =>
      pillar.tabs.some((tab) => tab.id === activeModule)
    ) ?? SIDEBAR_PILLARS[0];

  const currentSubTab =
    activePillar.tabs.find((tab) => tab.id === activeModule) ??
    activePillar.tabs[0];

  const handleSelectPillar = (pillar: PillarDef) => {
    if (activePillar.id !== pillar.id) {
      setActiveModule(pillar.defaultModule);
    }
    setMobileMenuOpen(false);
    setAlertsDrawerOpen(false);
  };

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
        id: listing.id,
        sheetRow: listing.sheetRow,
        url: listing.url,
        grupoProduto: listing.grupoProduto,
        origemTabela: listing.origemTabela,
      }),
    });
    const data = res.data || {};
    if (!res.ok) {
      return {
        ok: false,
        error: res.error || 'Falha ao excluir anúncio da base de dados.',
      };
    }
    setListings((prev) =>
      prev
        .filter((item) => item.id !== listing.id)
        .map((item) =>
          data.deletedRow &&
          item.origemTabela === listing.origemTabela &&
          item.sheetRow &&
          item.sheetRow > data.deletedRow
            ? { ...item, sheetRow: item.sheetRow - 1 }
            : item
        )
    );
    return { ok: true };
  };

  const handleBulkDeleteListings = async (
    listingsToDelete: MonitoredListing[]
  ): Promise<{ ok: boolean; deletedCount?: number; error?: string }> => {
    if (!authSession) return { ok: false, error: 'Sessão expirada.' };
    if (listingsToDelete.length === 0) return { ok: true, deletedCount: 0 };
    const res = await safeFetchJson<{
      ok?: boolean;
      deletedCount?: number;
      error?: string;
    }>('/api/listings/bulk-delete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authSession.token}`,
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
      body: JSON.stringify({
        items: listingsToDelete.map((l) => ({
          id: l.id,
          sheetRow: l.sheetRow,
          url: l.url,
          grupoProduto: l.grupoProduto,
          origemTabela: l.origemTabela,
        })),
      }),
    });
    const data = res.data || {};
    if (!res.ok) {
      return {
        ok: false,
        error: res.error || 'Falha ao excluir anúncios selecionados.',
      };
    }
    const deletedIds = new Set(listingsToDelete.map((l) => l.id));
    setListings((prev) => prev.filter((item) => !deletedIds.has(item.id)));
    void loadWorkspace(authSession, false);
    return { ok: true, deletedCount: data.deletedCount ?? listingsToDelete.length };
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
        text: `Coleta imediata concluída (${data.collectedCount ?? 0} registros atualizados no histórico às ${data.collectedAtBr || 'agora'}).`,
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
      } else {
        setMlApiError(
          res.data?.error || res.error || 'Não foi possível atualizar os favoritos.'
        );
      }
    } catch {
      setMlApiError('Erro de comunicação ao atualizar favoritos.');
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
        error: res.error || 'Falha ao remover catálogo salvo.',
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
        setFormError(res.error || 'Erro ao gravar anúncio na base de dados.');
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
      setFormError('Erro de conexão ao salvar anúncio monitorado.');
    } finally {
      setSavingListing(false);
    }
  };

  const renderSidebarContent = (isMobileDrawer: boolean) => {
    const isCollapsed = !isMobileDrawer && sidebarCollapsed;
    return (
      <div
        className={`flex h-full flex-col justify-between ${
          isCollapsed ? 'px-2.5 py-4' : 'p-4'
        }`}
      >
        <div>
          <div
            className={`mb-6 flex items-center pt-1 ${
              isCollapsed ? 'justify-center' : 'justify-between px-1.5'
            }`}
          >
            {isCollapsed ? (
              <OptimaSellerLogo size="sm" iconOnly />
            ) : (
              <OptimaSellerLogo size="sm" showSubtitle className="min-w-0" />
            )}
            {isMobileDrawer ? (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu lateral"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white md:hidden"
              >
                <X className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSidebarCollapsed((prev) => !prev)}
                aria-label={
                  isCollapsed
                    ? 'Expandir menu lateral'
                    : 'Recolher menu lateral'
                }
                title={isCollapsed ? 'Expandir menu' : 'Recolher menu'}
                data-testid="toggle-sidebar-collapse-btn"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-emerald-400/50 hover:bg-white/[0.06] hover:text-slate-100"
              >
                {isCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          <nav aria-label="Navegação principal" className="space-y-1.5">
            {SIDEBAR_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              const isActive = pillar.id === activePillar.id;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => handleSelectPillar(pillar)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={pillar.label}
                  title={isCollapsed ? pillar.sidebarLabel : undefined}
                  data-testid={`pillar-nav-${pillar.id}`}
                  className={`group relative flex min-h-[44px] w-full items-center rounded-xl text-sm font-medium transition-all duration-200 ease-out whitespace-nowrap ${
                    isCollapsed
                      ? 'justify-center px-2 py-2.5'
                      : 'gap-3 px-3.5 py-2.5 text-left'
                  } ${
                    isActive
                      ? 'border border-emerald-400/30 bg-gradient-to-r from-emerald-500/15 to-cyan-500/10 text-emerald-200 shadow-[0_6px_18px_rgba(16,185,129,0.12)]'
                      : 'border border-transparent text-slate-300 hover:translate-x-0.5 hover:bg-white/[0.04] hover:text-slate-100'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r bg-emerald-400 transition-all duration-200 ease-out ${
                      isActive ? 'scale-y-100 opacity-100' : 'scale-y-0 opacity-0'
                    }`}
                  />
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 transition-transform duration-200 ease-out ${
                      isActive
                        ? 'scale-105 text-emerald-400'
                        : 'text-slate-400 group-hover:scale-105 group-hover:text-slate-200'
                    }`}
                  />
                  {!isCollapsed && (
                    <span className="truncate transition-colors duration-200">
                      {pillar.sidebarLabel}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {isCollapsed ? (
          <div className="flex flex-col items-center gap-2 border-t border-[#334155]/70 pt-3">
            <div
              title={`${authSession.user.nomeExibicao} (@${authSession.user.usuario}) · ${listings.length} anúncios`}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#334155] bg-slate-900/90 text-xs font-bold text-sky-300"
            >
              {authSession.user.usuario.slice(0, 2).toUpperCase()}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sair"
              title="Sair da sessão"
              data-testid="logout-sidebar-btn"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 transition hover:bg-rose-500/20"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3.5">
            <div className="text-[11px] font-medium text-slate-400">
              Sessão Isolada · Brasil (BRL R$)
            </div>
            <div className="mt-1 truncate text-sm font-semibold text-slate-100">
              {authSession.user.nomeExibicao}
            </div>
            <div
              className="font-tabular mt-0.5 text-xs text-sky-300"
              data-locale-headers={`${BRAZIL_HTTP_HEADERS['Accept-Language']} | ${BRAZIL_HTTP_HEADERS['X-Country']}`}
              title={BRAZIL_AI_SYSTEM_INSTRUCTION}
            >
              @{authSession.user.usuario} · {listings.length} anúncios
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
        )}
      </div>
    );
  };

  return (
    <div className="app-canvas min-h-screen bg-[#0B0F19] text-slate-200">
      <div className="flex min-h-screen">
        {/* Sidebar Desktop Fixa Recolhível (6 Pilares) */}
        <aside
          className={`glass-sidebar hidden shrink-0 transition-[width] duration-200 md:sticky md:top-0 md:block md:h-screen ${
            sidebarCollapsed ? 'w-[76px]' : 'w-[260px]'
          }`}
        >
          {renderSidebarContent(false)}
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
              {renderSidebarContent(true)}
            </aside>
          </div>
        )}

        {/* Área Principal */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="glass-topbar sticky top-0 z-30 flex min-h-[58px] items-center justify-between gap-3 px-5 py-2 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Abrir menu lateral"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-200 hover:border-emerald-400/50 md:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm">
                <span className="truncate font-medium text-slate-400 whitespace-nowrap">
                  {activePillar.label}
                </span>
                {activePillar.tabs.length > 1 && (
                  <>
                    <span className="text-slate-600" aria-hidden="true">
                      /
                    </span>
                    <span className="truncate font-semibold text-slate-100">
                      {currentSubTab.label}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="relative flex items-center gap-2">
              {/* Seletor de Conta */}
              <div className="flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-xs font-medium text-slate-200 transition hover:border-white/20">
                <Store className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <select
                  value={selectedAccount ? selectedAccount.id : 'all'}
                  onChange={(e) => setSelectedAccountId(e.target.value)}
                  aria-label="Selecionar conta conectada"
                  data-testid="account-selector"
                  className="max-w-[140px] cursor-pointer bg-transparent py-1 pr-1 text-xs font-semibold text-slate-100 focus:outline-none sm:max-w-[200px]"
                >
                  <option value="all" className="bg-[#0D1322] text-slate-100">
                    Todas as contas
                    {userConnectedAccounts.length > 0
                      ? ` (${userConnectedAccounts.length})`
                      : ''}
                  </option>
                  {userConnectedAccounts.map((acc) => (
                    <option
                      key={acc.id}
                      value={acc.id}
                      className="bg-[#0D1322] text-slate-100"
                    >
                      {acc.marketplace
                        ? `${acc.nomeConta} (${acc.marketplace})`
                        : acc.nomeConta}
                    </option>
                  ))}
                </select>
              </div>

              <span
                data-testid="last-sync-age-label"
                className="hidden font-tabular text-[11px] text-slate-400 2xl:inline whitespace-nowrap"
              >
                {lastSyncAgeLabel}
              </span>

              <button
                type="button"
                onClick={() => void handleSyncMercadoLivre()}
                disabled={syncingMl}
                title={
                  selectedAccount?.ultimaSincronizacao
                    ? `Última sincronização: ${selectedAccount.ultimaSincronizacao} (${lastSyncAgeLabel}). Clique para sincronizar agora.`
                    : `${lastSyncAgeLabel} — Sincronizar anúncios e promoções reais do Mercado Livre`
                }
                data-testid="sync-mercadolivre-btn"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-200 transition hover:border-emerald-400/60 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 shrink-0 ${
                    syncingMl ? 'animate-spin' : ''
                  }`}
                />
                <span className="hidden md:inline">
                  {syncingMl ? 'Sincronizando...' : 'Sincronizar'}
                </span>
              </button>

              {accountToDisconnect && (
                <button
                  type="button"
                  onClick={() => setDisconnectModalOpen(true)}
                  title={`Desconectar a loja ${accountToDisconnect.nomeConta}`}
                  aria-label={`Desconectar a loja ${accountToDisconnect.nomeConta}`}
                  data-testid="disconnect-account-btn"
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/[0.07] px-2.5 text-xs font-medium text-rose-300 transition hover:border-rose-400/60 hover:bg-rose-500/15 whitespace-nowrap"
                >
                  <Unlink className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden xl:inline">Desconectar</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleConnectMercadoLivre}
                disabled={connectingMl}
                title="Conectar conta oficial do Mercado Livre via OAuth"
                data-testid="connect-mercadolivre-oauth-btn"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/[0.08] px-2.5 text-xs font-semibold text-amber-300 transition hover:border-amber-400/60 hover:bg-amber-500/15 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                <Link2
                  className={`h-3.5 w-3.5 shrink-0 ${
                    connectingMl ? 'animate-spin' : ''
                  }`}
                />
                <span className="hidden lg:inline">
                  {connectingMl ? 'Conectando...' : 'Conectar ML'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAlertsDrawerOpen((prev) => !prev)}
                aria-expanded={alertsDrawerOpen}
                aria-label={`Notificações de Alertas de Preço (${priceAlerts.length})`}
                title="Alertas de Preço"
                className={`relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition whitespace-nowrap ${
                  priceAlerts.length > 0
                    ? 'border-rose-500/45 bg-rose-500/10 text-rose-300 hover:border-rose-400'
                    : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                <Bell className="h-3.5 w-3.5 shrink-0" />
                <span
                  className={`font-tabular inline-flex h-4 min-w-[18px] items-center justify-center rounded px-1 text-[10px] font-bold ${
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
                  className="glass-card fixed left-4 right-4 top-16 z-50 rounded-2xl border border-[#334155] p-4 shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-11 sm:w-[400px]"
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
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 px-3 text-xs font-bold text-slate-950 transition hover:brightness-110 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Adicionar Anúncio</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sair"
                title="Sair da sessão"
                data-testid="logout-header-btn"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-rose-400/50 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </header>

          {/* Alerta de Feedback Conexão Mercado Livre */}
          {mlConnectFeedback && (
            <div
              role="status"
              aria-live="polite"
              className={`mx-5 mt-3 flex items-center justify-between gap-3 rounded-xl border p-3 text-xs font-semibold shadow-lg lg:mx-8 ${
                mlConnectFeedback.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {mlConnectFeedback.type === 'ok' ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                )}
                <span>{mlConnectFeedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setMlConnectFeedback(null)}
                className="rounded p-1 text-slate-400 hover:text-white"
                aria-label="Dispensar aviso"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Barra Fixa Executiva: Minha Loja (Estatísticas Gerais) */}
          <MyStoreStatsBar
            storeName={
              selectedAccount
                ? `${authSession.user.nomeExibicao} · ${selectedAccount.nomeConta}`
                : authSession.user.nomeExibicao
            }
            accountKey={selectedAccountId}
            stats={executiveSummary.stats}
            loading={workspaceLoading || mlResumoLoading || mlRealMetricsLoading}
            hasConnectedOAuth={hasConnectedOAuth}
            realVisits24h={mlRealMetrics?.resumo?.h24.visitas}
            realConversion30dPct={mlRealMetrics?.resumo?.d30.taxaConversaoPct}
            mlRealMetrics={mlRealMetrics}
            mlResumoPeriodo={mlResumoPeriodo}
            mlResumoError={mlResumoError}
            dashboardPeriod={mlDashboardPeriod}
            customDateRange={mlCustomDateRange}
            onChangeDashboardPeriod={handleChangeDashboardPeriod}
            onMissingCostsAlertClick={(items) => {
              setMissingSoldCostItems(items);
              setActiveModule('estoque_lucro');
            }}
          />

          {/* Faixa discreta: Palavra & Mentalidade do Dia */}
          <DailyMessageBanner variant="bar" />

          {/* Conteúdo do Módulo */}
          <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 py-5 lg:px-8">
            {/* Barra Horizontal de Sub-Abas do Pilar Atual */}
            {activePillar.tabs.length > 1 && (
              <div
                key={`subtabs-${activePillar.id}`}
                role="tablist"
                aria-label={`Navegação de ${activePillar.label}`}
                className="subtab-bar-enter mb-4 flex items-center gap-1 overflow-x-auto border-b border-white/[0.08]"
              >
                {activePillar.tabs.map((tab) => {
                  const TabIcon = tab.icon;
                  const isTabActive = tab.id === currentSubTab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isTabActive}
                      onClick={() => handleSelectModule(tab.id)}
                      data-testid={`subtab-${tab.id}`}
                      className={`group relative inline-flex min-h-[40px] shrink-0 items-center gap-2 border-b-2 px-3.5 py-2 text-xs font-semibold transition-all duration-200 ease-out whitespace-nowrap ${
                        isTabActive
                          ? 'border-emerald-400 text-emerald-300'
                          : 'border-transparent text-slate-400 hover:border-slate-600 hover:text-slate-100'
                      }`}
                    >
                      <TabIcon
                        className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ease-out ${
                          isTabActive
                            ? 'scale-105 text-emerald-400'
                            : 'text-slate-500 group-hover:scale-105 group-hover:text-slate-300'
                        }`}
                      />
                      <span>{tab.label}</span>
                      {tab.id === 'mapeamento_estoque' && stockMappingCounts && (
                        <span
                          data-testid="subtab-mapeamento-counts"
                          className="font-tabular inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-slate-950/75 px-1.5 py-0.5 text-[10px] font-semibold transition-colors duration-200"
                        >
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                            {stockMappingCounts.mapped}
                          </span>
                          <span className="text-slate-600">·</span>
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
                            {stockMappingCounts.pending}
                          </span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div
              key={`header-${activePillar.id}-${currentSubTab.id}`}
              className="pillar-header-enter mb-4 flex flex-wrap items-baseline justify-between gap-2"
            >
              <div>
                <h1 className="font-display text-xl font-bold tracking-tight text-slate-50 text-balance">
                  {currentSubTab.label}
                </h1>
                <p className="mt-0.5 text-xs text-slate-400">
                  {currentSubTab.subtitle}
                </p>
              </div>
            </div>

            {workspaceError && (
              <div
                role="alert"
                className="mb-5 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200"
              >
                {workspaceError}
              </div>
            )}

            {mlApiError && (
              <div
                role="alert"
                className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-200"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                  <span>{mlApiError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMlApiError('')}
                  className="rounded-lg p-1 text-amber-200/80 hover:bg-white/10 hover:text-white"
                  aria-label="Dispensar aviso da API ML"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div
              key={`panel-${activePillar.id}-${currentSubTab.id}`}
              className="tab-panel-enter"
            >
            {activeModule === 'resumo' && (
              <ExecutiveSummaryView
                usuario={authSession.user.usuario}
                summary={executiveSummary}
                summaryHistory={summaryHistory}
                marketSweeps={scopedMarketSweeps}
                lastUpdatedBr={lastUpdatedBr}
                syncing={workspaceLoading || syncingMl}
                hasConnectedOAuth={hasConnectedOAuth}
                selectedAccountId={selectedAccountId}
                mlResumoPeriodo={mlResumoPeriodo}
                mlResumoLoading={mlResumoLoading}
                mlResumoError={mlResumoError}
                dashboardPeriod={mlDashboardPeriod}
                onChangeDashboardPeriod={handleChangeDashboardPeriod}
                mlRealMetrics={mlRealMetrics}
                mlMetricsLoading={mlRealMetricsLoading}
                mlMetricsRefreshing={mlRealMetricsRefreshing}
                mlMetricsPeriod={mlRealMetricsPeriod}
                onChangeMlPeriod={handleChangeMetricsPeriod}
                onRefreshMlMetrics={() => {
                  void fetchMlRealMetrics(authSession, { force: true });
                  void fetchMlResumoPeriodo(authSession, { force: true });
                  setActionRefreshSignal((prev) => prev + 1);
                }}
                onOpenListingInRescue={(item: MlItemRealMetrics) => {
                  setRescuePrefill({
                    titulo: item.titulo,
                    preco: item.preco,
                    vendas: item.janelas.d30.unidades,
                    motivoPrincipal: `Conversão atual ${item.janelas.d30.taxaConversaoPct.toFixed(
                      2
                    )}% (${item.janelas.d30.visitas} visitas / ${
                      item.janelas.d30.unidades
                    } vendas em 30d)`,
                    url: item.url,
                    itemId: item.itemId,
                  });
                  setActiveModule('resgate');
                }}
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
                authToken={authSession.token}
                actionRefreshSignal={actionRefreshSignal}
                onNavigateModule={(moduleId) => setActiveModule(moduleId)}
              />
            )}

            {activeModule === 'concorrentes' && (
              <CompetitorSummaryView
                authToken={authSession.token}
                listings={scopedListings}
                storeCompetitors={scopedStoreCompetitors}
                catalogAudits={scopedCatalogAudits}
                syncingMl={syncingMl}
                onSyncMl={() => void handleSyncMercadoLivre()}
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
                listings={scopedListings}
                marketSweeps={scopedMarketSweeps}
                onMarketSweepsUpdated={setMarketSweeps}
                favoriteUrls={favoriteUrls}
                onToggleFavorite={handleToggleFavorite}
                favoriteBusyUrl={favoriteBusyUrl}
              />
            )}
            {activeModule === 'gestao' && (
              <ListingsManagerView
                authToken={authSession.token}
                usuario={authSession.user.usuario}
                listings={scopedListings}
                storeCompetitors={scopedStoreCompetitors}
                favorites={scopedFavorites}
                catalogAudits={scopedCatalogAudits}
                inventoryItems={scopedInventoryItems}
                profitTarget={profitTarget}
                hasConnectedOAuth={hasConnectedOAuth}
                mlRealMetrics={mlRealMetrics}
                mlMetricsLoading={mlRealMetricsLoading}
                mlMetricsRefreshing={mlRealMetricsRefreshing}
                mlMetricsPeriod={mlRealMetricsPeriod}
                onChangeMlPeriod={handleChangeMetricsPeriod}
                onRefreshMlMetrics={() => {
                  void fetchMlRealMetrics(authSession, { force: true });
                  void fetchMlResumoPeriodo(authSession, { force: true });
                }}
                selectedAccountId={selectedAccountId}
                onOpenInRescue={(item: MlItemRealMetrics) => {
                  setRescuePrefill({
                    titulo: item.titulo,
                    preco: item.preco,
                    vendas: item.janelas.d30.unidades,
                    motivoPrincipal: `Conversão atual ${item.janelas.d30.taxaConversaoPct.toFixed(
                      2
                    )}% (${item.janelas.d30.visitas} visitas / ${
                      item.janelas.d30.unidades
                    } vendas em 30d)`,
                    url: item.url,
                    itemId: item.itemId,
                  });
                  setActiveModule('resgate');
                }}
                onProfitTargetUpdated={setProfitTarget}
                onUpdateListing={handleUpdateListing}
                onDeleteListing={handleDeleteListing}
                onBulkDeleteListings={handleBulkDeleteListings}
                onDeleteFavorite={handleDeleteFavorite}
                onDeleteCatalog={handleDeleteCatalog}
                onOpenAddModal={(mode) => openAddModal(mode || 'anuncio_unico')}
                onInventoryUpdated={setInventoryItems}
              />
            )}
            {activeModule === 'ads' && (
              <MyStoreAdsView
                authToken={authSession.token}
                listings={scopedListings}
                catalogAudits={scopedCatalogAudits}
                favoriteUrls={favoriteUrls}
                onToggleFavorite={handleToggleFavorite}
                favoriteBusyUrl={favoriteBusyUrl}
                selectedAccountId={selectedAccountId}
                hasConnectedOAuth={hasConnectedOAuth}
                mlRealMetrics={mlRealMetrics}
                mlMetricsPeriod={mlRealMetricsPeriod}
              />
            )}
            {activeModule === 'batalha' && (
              <PeakBattleView
                listings={scopedListings}
                onOpenAddModal={() => openAddModal('anuncio_unico')}
                onForceCollect={handleForceCollectNow}
                forceCollecting={forceCollecting}
                collectFeedback={collectFeedback}
              />
            )}
            {activeModule === 'pico' && (
              <PlatformPeakView
                authToken={authSession.token}
                listings={scopedListings}
                hasConnectedOAuth={hasConnectedOAuth}
                selectedAccountId={selectedAccountId}
                onForceCollect={handleForceCollectNow}
                forceCollecting={forceCollecting}
              />
            )}
            {activeModule === 'comparativo' && (
              <ComparativeAlertsView
                listings={scopedListings}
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
                hasConnectedOAuth={hasConnectedOAuth}
                connectedListings={scopedListings.filter(
                  (l) => l.tipo === 'Meu Anuncio'
                )}
                mlRealItems={mlRealMetrics?.items ?? []}
              />
            )}
            {activeModule === 'ranking' && (
              <GeneralRankingView
                authToken={authSession.token}
                listings={scopedListings}
                storeCompetitors={scopedStoreCompetitors}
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
                inventoryItems={scopedInventoryItems}
                listings={scopedListings}
                catalogAudits={scopedCatalogAudits}
                onInventoryUpdated={setInventoryItems}
                onProfitTargetUpdated={setProfitTarget}
                selectedAccountId={selectedAccountId}
                hasConnectedOAuth={hasConnectedOAuth}
                mlRealMetrics={mlRealMetrics}
                onRefreshMlMetrics={() => {
                  void fetchMlRealMetrics(authSession, { force: true });
                  void fetchMlResumoPeriodo(authSession, { force: true });
                }}
                onSendToPricing={(prefill) => {
                  setPricePrefill(prefill);
                  setActiveModule('precificar');
                }}
                onSendToFactory={(payload) => {
                  setFactoryPrefill(payload);
                  setActiveModule('fabrica');
                }}
                mappingCounts={stockMappingCounts}
                onOpenStockMapping={(notice) => {
                  if (notice) setStockMappingImportNotice(notice);
                  setActiveModule('mapeamento_estoque');
                }}
                missingSoldCostItems={missingSoldCostItems}
                onClearMissingSoldCostFilter={() => setMissingSoldCostItems(null)}
              />
            )}
            {activeModule === 'mapeamento_estoque' && (
              <StockMappingView
                authToken={authSession.token}
                usuario={authSession.user.usuario}
                selectedAccountId={selectedAccountId}
                hasConnectedOAuth={hasConnectedOAuth}
                inventoryItems={scopedInventoryItems}
                importedNotice={stockMappingImportNotice}
                onDismissImportedNotice={() => setStockMappingImportNotice('')}
                onCountsChange={setStockMappingCounts}
                onMappingChanged={() => {
                  void loadWorkspace(authSession, false);
                  void fetchMlRealMetrics(authSession, { force: true });
                  void fetchMlResumoPeriodo(authSession, { force: true });
                }}
              />
            )}
            {activeModule === 'relatorios_loja' && (
              <StoreReportsView
                authToken={authSession.token}
                usuario={authSession.user.usuario}
                mlPerformance={scopedMlPerformance}
                upsellerSkuMap={scopedUpsellerSkuMap}
                inventoryItems={scopedInventoryItems}
                listings={scopedListings}
                catalogAudits={scopedCatalogAudits}
                onMlPerformanceUpdated={setMlPerformance}
                onUpsellerSkuMapUpdated={setUpsellerSkuMap}
                onOptimizeListing={(payload) => {
                  setRescuePrefill(payload);
                  setActiveModule('resgate');
                }}
              />
            )}
            {activeModule === 'precificar' && (
              <HelpMePriceView
                authToken={authSession.token}
                inventoryItems={scopedInventoryItems}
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
            {activeModule === 'notificacoes' && (
              <NotificationsView
                authToken={authSession.token}
                usuario={authSession.user.usuario}
                nomeExibicao={authSession.user.nomeExibicao}
              />
            )}
            </div>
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
                    ? 'Importar Minha Loja por Link'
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
                  ['meu_cust_id', 'Minha Loja (Link)'],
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
                          ? 'Opcional (ex: Minha Loja ML Oficial)'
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
                      ? 'Link da Loja no Mercado Livre'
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

      {/* Modal Confirmar Desconexão da Loja */}
      {disconnectModalOpen && accountToDisconnect && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-disconnect-title"
        >
          <div className="glass-card max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-rose-500/30 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#334155]/80 pb-3">
              <div className="flex items-center gap-2.5 text-rose-400">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <div>
                  <h2
                    id="modal-disconnect-title"
                    className="font-display text-base font-bold text-slate-100"
                  >
                    Desconectar Loja
                  </h2>
                  <p className="text-xs text-slate-400">
                    {accountToDisconnect.nomeConta} · {accountToDisconnect.marketplace || 'Mercado Livre'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDisconnectModalOpen(false)}
                aria-label="Fechar modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-300">
              <p>
                Tem certeza de que deseja desconectar a conta{' '}
                <strong className="text-white">{accountToDisconnect.nomeConta}</strong>
                {accountToDisconnect.sellerId ? ` (ID: ${accountToDisconnect.sellerId})` : ''}?
              </p>
              <div className="rounded-xl border border-[#334155] bg-slate-900/80 p-3 text-slate-300 space-y-1.5">
                <p className="font-semibold text-slate-200">Ações que serão realizadas:</p>
                <ul className="list-inside list-disc space-y-1 text-slate-400">
                  <li>Os tokens OAuth de acesso serão revogados e excluídos da base de dados.</li>
                  <li>As sincronizações automáticas a cada 24 horas serão pausadas.</li>
                </ul>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer rounded-xl border border-[#334155]/70 bg-slate-900/50 p-3 hover:border-slate-500">
                <input
                  type="checkbox"
                  checked={disconnectPurgeData}
                  onChange={(e) => setDisconnectPurgeData(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-700 bg-slate-800 text-rose-500 focus:ring-rose-400"
                />
                <span className="text-xs text-slate-300">
                  <strong className="text-slate-100">Excluir também anúncios sincronizados</strong>
                  <br />
                  Remove do catálogo todos os itens importados desta conta.
                </span>
              </label>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDisconnectModalOpen(false)}
                disabled={disconnectingAccount}
                className="min-h-[38px] rounded-xl border border-[#334155] bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleDisconnectAccount()}
                disabled={disconnectingAccount}
                data-testid="confirm-disconnect-btn"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
              >
                {disconnectingAccount ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                {disconnectingAccount ? 'Desconectando...' : 'Confirmar Desconexão'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Conexão / Configuração Mercado Livre OAuth */}
      {mlSetupModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-ml-setup-title"
        >
          <div className="glass-card max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#334155] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#334155]/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 p-2 text-amber-300">
                  <Link2 className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="modal-ml-setup-title"
                    className="font-display text-base font-bold text-slate-100"
                  >
                    Conexão Oficial Mercado Livre (OAuth)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Sincronização segura sem senhas e com tokens criptografados (AES-256-GCM)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMlSetupModalOpen(false)}
                aria-label="Fechar modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-300">
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div className="space-y-1">
                    <p className="font-semibold text-amber-200">
                      Configuração Inicial de Credenciais (100% Gratuito)
                    </p>
                    <p className="text-slate-300 leading-relaxed">
                      Para autorizar a conta da sua loja no Mercado Livre, registre seu aplicativo no portal oficial do Mercado Livre Developers e adicione as chaves no servidor.
                    </p>
                  </div>
                </div>
              </div>

              {/* Passo a Passo */}
              <div className="space-y-3 rounded-xl border border-[#334155] bg-slate-900/60 p-4">
                <p className="font-semibold text-slate-100">Como configurar em 3 passos:</p>

                <div className="space-y-1.5">
                  <span className="font-semibold text-sky-400">1. Acessar o Mercado Livre Developers:</span>
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/80 px-3 py-2 text-slate-200">
                    <span className="truncate">https://developers.mercadolivre.com.br/devcenter</span>
                    <a
                      href="https://developers.mercadolivre.com.br/devcenter"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-sky-400 hover:text-sky-300 shrink-0"
                    >
                      <span>Abrir</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-sky-400">2. Adicionar a Redirect URI permitida no seu app ML:</span>
                  <p className="text-[11px] text-slate-400">
                    No formulário do app no Mercado Livre Developers, adicione a URL exata de callback:
                  </p>
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[#334155] bg-slate-950/80 px-3 py-2 font-mono text-[11px] text-slate-200">
                    <span className="break-all">{mlSetupData?.redirectUri || `${window.location.origin}/api/ml/oauth/callback`}</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyRedirectUri(
                          mlSetupData?.redirectUri ||
                            `${window.location.origin}/api/ml/oauth/callback`
                        )
                      }
                      title="Copiar URL de Retorno"
                      className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 font-sans text-[11px] font-semibold text-sky-300 hover:bg-slate-700 shrink-0"
                    >
                      {copiedRedirectUri ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span className="text-emerald-400">Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="font-semibold text-sky-400">3. Configurar no arquivo .env do servidor:</span>
                  <pre className="overflow-x-auto rounded-lg bg-slate-950/90 p-3 font-mono text-[11px] text-emerald-400">
{`ML_CLIENT_ID="SEU_APP_ID_AQUI"
ML_CLIENT_SECRET="SUA_SECRET_KEY_AQUI"`}
                  </pre>
                </div>
              </div>

              {/* Garantia de Segurança */}
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-[11px] text-emerald-200">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                <p>
                  <strong>Segurança e Isolamento por Usuário:</strong> Os tokens retornados são cifrados com <strong>AES-256-GCM</strong> derivado de chave segura de sessão e gravados no cofre criptografado da sua conta. Cada usuário ({authSession.user.usuario}) mantém isolamento absoluto de lojas e tokens, com renovação automática contínua via refresh token.
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2.5 border-t border-[#334155]/80 pt-3">
              <button
                type="button"
                onClick={() => setMlSetupModalOpen(false)}
                className="min-h-[38px] rounded-xl bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Botão Flutuante Discreto: Consultor IA */}
      {!consultantDrawerOpen && (
        <button
          type="button"
          onClick={() => setConsultantDrawerOpen(true)}
          data-testid="floating-consultant-btn"
          aria-label="Abrir Consultor IA"
          className="fixed bottom-5 right-5 z-40 inline-flex h-10 items-center gap-2 rounded-full border border-emerald-400/30 bg-[#0F172A]/95 px-4 text-xs font-semibold text-slate-100 shadow-2xl backdrop-blur-md transition hover:border-emerald-400/70 hover:text-emerald-300 whitespace-nowrap"
        >
          <Bot className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>Consultor IA</span>
        </button>
      )}

      {/* Gaveta Lateral (Drawer) do Consultor IA */}
      {consultantDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setConsultantDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Consultor IA"
            data-testid="consultant-drawer"
            className="relative z-10 flex h-full w-full max-w-[540px] flex-col border-l border-[#334155] bg-[#0B0F19] shadow-2xl"
          >
            <MasterConsultantView
              authToken={authSession.token}
              usuario={authSession.user.usuario}
              nomeExibicao={
                selectedAccount
                  ? `${authSession.user.nomeExibicao} (${selectedAccount.nomeConta})`
                  : authSession.user.nomeExibicao
              }
              listingsCount={
                scopedListings.filter((l) => l.tipo === 'Meu Anuncio').length
              }
              competitorsCount={
                scopedListings.filter((l) => l.tipo === 'Concorrente').length +
                scopedStoreCompetitors.length
              }
              catalogsCount={scopedCatalogAudits.length}
              sweepsCount={scopedMarketSweeps.length}
              inventoryCount={scopedInventoryItems.length}
              drawerMode
              onCloseDrawer={() => setConsultantDrawerOpen(false)}
            />
          </aside>
        </div>
      )}
    </div>
  );
}
