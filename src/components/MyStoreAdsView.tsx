import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Camera,
  CheckCircle2,
  Compass,
  ExternalLink,
  ImageOff,
  Link2,
  Loader2,
  Megaphone,
  Package,
  RefreshCw,
  Rocket,
  Save,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  TrendingUp,
} from 'lucide-react';
import {
  calculateExactRoasItemMetrics,
  calculateMyListingAdsMetrics,
  computePlatformDefaults2026,
  createBrazilRequestInit,
  formatBrl,
  inferListingDataOrigin,
  inferSourcesDataOrigin,
  isAllowedBrazilMarketplaceUrl,
  normalizeFavoriteListingUrl,
  RADAR_PLATFORM_TABS,
  safeFetchJson,
  type CatalogAuditBreakdown,
  type CompetitorPeriodFilter,
  type DataOriginType,
  type MarketplaceName,
  type MonitoredListing,
  type MyListingAdsClassification,
  type Platform2026,
  type RadarPlatformTab,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import type {
  MlAdsCampanhasResponse,
  MlItemRealMetrics,
  MlMetricsPeriodKey,
  MlRealMetricsResponse,
  MlRoasItemRecord,
} from '../types/mlMetrics';

interface MyStoreAdsViewProps {
  authToken: string;
  listings: MonitoredListing[];
  catalogAudits: CatalogAuditBreakdown[];
  favoriteUrls?: Set<string>;
  onToggleFavorite?: (item: {
    titulo: string;
    url: string;
    marketplace: 'Mercado Livre' | 'Shopee' | 'Magalu';
    vendedor?: string;
    preco: number;
    qtdFotos?: number;
    nota?: number;
    full?: boolean;
    catalogo?: boolean;
  }) => Promise<void> | void;
  favoriteBusyUrl?: string | null;
  selectedAccountId?: string;
  hasConnectedOAuth?: boolean;
  mlRealMetrics?: MlRealMetricsResponse | null;
  mlMetricsPeriod?: MlMetricsPeriodKey;
}

type AdsSubTab = 'meus_anuncios' | 'gestao_campanhas' | 'concorrencia_ads';
type MyAdSourceMode = 'cadastrado' | 'link_avulso';
type CompetitorInputMode =
  | 'competitor_listing'
  | 'store_catalog'
  | 'search_page_url'
  | 'internal_search';

function AdsThumbnail({
  src,
  alt,
  sizeClass = 'h-11 w-11',
}: {
  src?: string;
  alt: string;
  sizeClass?: string;
}) {
  const [broken, setBroken] = useState(false);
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

interface SelectableMyAdOption {
  key: string;
  itemId?: string;
  contaId?: string;
  sku?: string;
  thumbnail?: string;
  sourceLabel: string;
  titulo: string;
  url: string;
  marketplace: MarketplaceName;
  precoVenda: number;
  custoProduto: number;
  statusCusto: 'Com Custo' | 'Sem Custo';
  impostoPct: number;
  comissaoPct: number;
  taxaFixa: number;
  freteEstimado: number;
  full: boolean;
  catalogo: boolean;
  nota: number;
  vendasPeriodo: number;
  faturamentoPeriodo?: number;
}

interface CompetitorAdsAnalyzedItem {
  id: string;
  titulo: string;
  vendedor: string;
  marketplace: 'Mercado Livre' | 'Shopee' | 'Magalu';
  url: string;
  preco: number;
  ticketMedio?: number;
  full: boolean;
  catalogo: boolean;
  qtdFotos?: number;
  estoqueEstimado?: number;
  nota: number;
  categoria?: string;
  tipoAnuncio?: 'Clássico' | 'Premium';
  comissaoPct?: number;
  taxaFixa?: number;
  pesoVolumetricoKg?: number;
  custoEnvioEstimado?: number;
  freteGratis?: boolean;
  parcelamento?: string;
  vendasEstimadas: number;
  vendasBrutas?: number;
  lucroEstimado?: number;
  visitasEstimadas?: number;
  taxaConversaoPct?: number;
  roasAproximado: number;
  acosAproximadoPct: number;
  margemEstimadaPreAdsPct: number;
  nivelEscalaAds: 'Agressivo' | 'Equilibrado' | 'Conservador';
  estrategiaCampanha: string;
}

interface CompetitorAdsSummary {
  origemLabel: string;
  period?: CompetitorPeriodFilter;
  totalAnalisado: number;
  precoMedio: number;
  roasAproximadoMedio: number;
  acosAproximadoMedioPct: number;
  pctFull: number;
  pctCatalogo: number;
  totalVendasEstimadas?: number;
  totalVendasBrutas?: number;
  totalLucroEstimado?: number;
  estrategiaGeral: string;
}

const ADS_PERIOD_OPTIONS: Array<{ id: CompetitorPeriodFilter; label: string }> = [
  { id: 'hoje', label: 'Hoje' },
  { id: '7d', label: '7 dias' },
  { id: '15d', label: '15 dias' },
  { id: '30d', label: '30 dias' },
];

function mapMarketplaceToPlatform2026(mp: MarketplaceName | string): Platform2026 {
  const lower = String(mp || '').toLowerCase();
  if (lower.includes('shopee')) return 'Shopee CNPJ';
  if (lower.includes('magalu')) return 'Magalu';
  return 'Mercado Livre Clássico (12%)';
}

function getClassificationStyle(cls: MyListingAdsClassification): {
  badge: string;
  border: string;
  text: string;
} {
  if (cls === 'Prioridade Máxima') {
    return {
      badge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
      border: 'border-emerald-500/40',
      text: 'text-emerald-400',
    };
  }
  if (cls === 'Escala Moderada') {
    return {
      badge: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
      border: 'border-amber-500/40',
      text: 'text-amber-300',
    };
  }
  return {
    badge: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
    border: 'border-rose-500/40',
    text: 'text-rose-400',
  };
}

export function MyStoreAdsView({
  authToken,
  listings,
  catalogAudits,
  favoriteUrls,
  onToggleFavorite,
  favoriteBusyUrl,
  selectedAccountId,
  hasConnectedOAuth = false,
  mlRealMetrics = null,
  mlMetricsPeriod = '30d',
}: MyStoreAdsViewProps) {
  const [subTab, setSubTab] = useState<AdsSubTab>('meus_anuncios');

  const [mlAnuncios, setMlAnuncios] = useState<MlItemRealMetrics[]>([]);
  const [mlAnunciosLoading, setMlAnunciosLoading] = useState(false);

  const [savedRoasItems, setSavedRoasItems] = useState<MlRoasItemRecord[]>([]);
  const [savingRoas, setSavingRoas] = useState(false);
  const [roasSaveFeedback, setRoasSaveFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const [campaignsPeriod, setCampaignsPeriod] = useState<'7d' | '15d' | '30d'>('30d');
  const [campaignsData, setCampaignsData] = useState<MlAdsCampanhasResponse | null>(null);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [campaignsError, setCampaignsError] = useState('');
  const [selectedCampaignFilter, setSelectedCampaignFilter] = useState<string>('todas');

  const fetchMlAdsData = useCallback(
    async (force = false) => {
      if (!authToken || !hasConnectedOAuth) {
        setMlAnuncios([]);
        return;
      }
      setMlAnunciosLoading(true);
      try {
        const params = new URLSearchParams();
        if (selectedAccountId && selectedAccountId !== 'all') {
          params.set('contaId', selectedAccountId);
        }
        if (force) params.set('refresh', '1');
        const res = await safeFetchJson<{
          ok?: boolean;
          items?: MlItemRealMetrics[];
        }>(`/api/ml/anuncios?${params.toString()}`, {
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
        });
        if (res.ok && Array.isArray(res.data?.items)) {
          setMlAnuncios(res.data.items);
        }
      } catch {
        // Silencioso para não bloquear a calculadora
      } finally {
        setMlAnunciosLoading(false);
      }
    },
    [authToken, hasConnectedOAuth, selectedAccountId]
  );

  const fetchSavedRoasItems = useCallback(async () => {
    if (!authToken) return;
    try {
      const params = new URLSearchParams();
      if (selectedAccountId && selectedAccountId !== 'all') {
        params.set('contaId', selectedAccountId);
      }
      const res = await safeFetchJson<{
        ok?: boolean;
        items?: MlRoasItemRecord[];
      }>(`/api/ml/roas-item?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
      });
      if (res.ok && Array.isArray(res.data?.items)) {
        setSavedRoasItems(res.data.items);
      }
    } catch {
      // Silencioso
    }
  }, [authToken, selectedAccountId]);

  const fetchAdsCampaigns = useCallback(
    async (force = false, overridePeriod?: '7d' | '15d' | '30d') => {
      if (!authToken || !hasConnectedOAuth) {
        setCampaignsData(null);
        return;
      }
      const activePeriod = overridePeriod ?? campaignsPeriod;
      setCampaignsLoading(true);
      setCampaignsError('');
      try {
        const params = new URLSearchParams();
        params.set('periodo', activePeriod);
        if (selectedAccountId && selectedAccountId !== 'all') {
          params.set('contaId', selectedAccountId);
        }
        if (force) params.set('refresh', '1');
        const res = await safeFetchJson<MlAdsCampanhasResponse>(
          `/api/ml/ads-campanhas?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${authToken}`,
              'Accept-Language': 'pt-BR,pt;q=0.9',
            },
          }
        );
        if (!res.ok || !res.data?.ok) {
          setCampaignsError(
            res.error || 'Não foi possível carregar as campanhas do Mercado Livre Ads.'
          );
          return;
        }
        setCampaignsData(res.data);
      } catch {
        setCampaignsError('Erro de comunicação ao consultar Product Ads.');
      } finally {
        setCampaignsLoading(false);
      }
    },
    [authToken, hasConnectedOAuth, selectedAccountId, campaignsPeriod]
  );

  useEffect(() => {
    void fetchMlAdsData(false);
    void fetchSavedRoasItems();
  }, [fetchMlAdsData, fetchSavedRoasItems]);

  useEffect(() => {
    if (hasConnectedOAuth) {
      void fetchAdsCampaigns(false);
    } else {
      setCampaignsData(null);
    }
  }, [hasConnectedOAuth, fetchAdsCampaigns]);

  // --- MEUS ANÚNCIOS (ROAS / ACOS REAL) ---
  const selectableMyAds = useMemo<SelectableMyAdOption[]>(() => {
    const out: SelectableMyAdOption[] = [];
    const seenUrls = new Set<string>();
    const seenIds = new Set<string>();

    const sourceMlItems =
      mlAnuncios.length > 0 ? mlAnuncios : mlRealMetrics?.items || [];

    for (const item of sourceMlItems) {
      const norm = normalizeFavoriteListingUrl(item.url);
      if (norm) seenUrls.add(norm);
      if (item.itemId) seenIds.add(item.itemId.toUpperCase());

      const preco = Number(item.preco || 0);
      const defaults = computePlatformDefaults2026(
        item.tipoAnuncio === 'Premium'
          ? 'Mercado Livre Premium (17%)'
          : 'Mercado Livre Clássico (12%)',
        preco > 0 ? preco : 99.9
      );
      const custoReal =
        typeof item.custo_real === 'number' && item.custo_real > 0
          ? Number(item.custo_real.toFixed(2))
          : 0;
      const wKey =
        mlMetricsPeriod === '24h'
          ? 'h24'
          : mlMetricsPeriod === '7d'
            ? 'd7'
            : mlMetricsPeriod === '15d'
              ? 'd15'
              : 'd30';
      const winStats = item.janelas?.[wKey] || item.janelas?.d30;

      const defaultShipping = preco >= 79 ? 18 : 0;

      out.push({
        key: `ml-${item.contaId}-${item.itemId}`,
        itemId: item.itemId,
        contaId: item.contaId,
        sku: item.sellerSku || '',
        thumbnail: item.thumbnail || '',
        sourceLabel: `ML Oficial (${item.nomeConta || 'Conta Conectada'})`,
        titulo: item.titulo,
        url: item.url,
        marketplace: 'Mercado Livre',
        precoVenda: Number(preco.toFixed(2)),
        custoProduto: custoReal,
        statusCusto: custoReal > 0 ? 'Com Custo' : 'Sem Custo',
        impostoPct: 6,
        comissaoPct: defaults.comissaoPct,
        taxaFixa: defaults.taxaFixa,
        freteEstimado: defaultShipping,
        full: item.full,
        catalogo: item.catalogo,
        nota: 4.9,
        vendasPeriodo: winStats?.unidades ?? 0,
        faturamentoPeriodo: winStats?.faturamento ?? 0,
      });
    }

    const myConfig = listings.filter((l) => l.tipo === 'Meu Anuncio');
    for (const item of myConfig) {
      const norm = normalizeFavoriteListingUrl(item.url);
      if (norm && seenUrls.has(norm)) continue;
      if (norm) seenUrls.add(norm);

      const preco = item.preco || 0;
      const defaults = computePlatformDefaults2026(
        mapMarketplaceToPlatform2026(item.marketplace),
        preco > 0 ? preco : 99.9
      );
      const custoReal =
        item.meuCusto > 0 ? Number(item.meuCusto.toFixed(2)) : 0;
      const defaultShipping =
        item.marketplace === 'Mercado Livre' && preco >= 79 ? 18 : 0;
      const urlMlbMatch = item.url.match(/\b(MLB-?\d{6,14})\b/i);
      const extractedItemId = urlMlbMatch
        ? urlMlbMatch[1].replace('-', '').toUpperCase()
        : item.id;

      out.push({
        key: `cfg-${item.id}`,
        itemId: extractedItemId,
        contaId:
          item.contaId ||
          (selectedAccountId && selectedAccountId !== 'all'
            ? selectedAccountId
            : 'principal'),
        sku: item.sellerSku || '',
        sourceLabel: 'Meus Anúncios (Planilha)',
        titulo: item.titulo || item.grupoProduto,
        url: item.url,
        marketplace: item.marketplace,
        precoVenda: Number(preco.toFixed(2)),
        custoProduto: custoReal,
        statusCusto: custoReal > 0 ? 'Com Custo' : 'Sem Custo',
        impostoPct: Number((item.impostoPct || 6).toFixed(1)),
        comissaoPct: Number((item.comissaoPct || defaults.comissaoPct).toFixed(1)),
        taxaFixa: Number((item.taxaFixa ?? defaults.taxaFixa).toFixed(2)),
        freteEstimado: Number((item.freteEstimado ?? defaultShipping).toFixed(2)),
        full: item.full,
        catalogo: item.catalogo,
        nota: item.nota || 4.8,
        vendasPeriodo: item.vendasHoje || 0,
      });
    }

    for (const audit of catalogAudits) {
      if (audit.tipoLoja !== 'Minha Loja') continue;
      for (const catItem of audit.itens) {
        const norm = normalizeFavoriteListingUrl(catItem.url);
        const idUp = String(catItem.idAnuncio || '').toUpperCase();
        if ((norm && seenUrls.has(norm)) || (idUp && seenIds.has(idUp))) continue;
        if (norm) seenUrls.add(norm);
        if (idUp) seenIds.add(idUp);

        const defaults = computePlatformDefaults2026(
          mapMarketplaceToPlatform2026(audit.marketplace),
          catItem.preco > 0 ? catItem.preco : 99.9
        );
        const matchedCfg = myConfig.find(
          (c) =>
            c.marketplace === audit.marketplace &&
            c.titulo.toLowerCase().slice(0, 18) ===
              catItem.titulo.toLowerCase().slice(0, 18)
        );
        const custoReal =
          matchedCfg && matchedCfg.meuCusto > 0
            ? Number(matchedCfg.meuCusto.toFixed(2))
            : 0;
        const defaultShipping =
          audit.marketplace === 'Mercado Livre' && catItem.preco >= 79 ? 18 : 0;

        out.push({
          key: `cat-${audit.storeName}-${catItem.idAnuncio}`,
          itemId: catItem.idAnuncio,
          contaId: selectedAccountId && selectedAccountId !== 'all' ? selectedAccountId : 'principal',
          sku: matchedCfg?.sellerSku || '',
          sourceLabel: `Catálogo (${audit.storeName})`,
          titulo: catItem.titulo,
          url: catItem.url,
          marketplace: audit.marketplace,
          precoVenda: catItem.preco,
          custoProduto: custoReal,
          statusCusto: custoReal > 0 ? 'Com Custo' : 'Sem Custo',
          impostoPct: matchedCfg ? matchedCfg.impostoPct : 6,
          comissaoPct: matchedCfg ? matchedCfg.comissaoPct : defaults.comissaoPct,
          taxaFixa: matchedCfg ? matchedCfg.taxaFixa : defaults.taxaFixa,
          freteEstimado: matchedCfg ? matchedCfg.freteEstimado : defaultShipping,
          full: catItem.full,
          catalogo: catItem.catalogo,
          nota: catItem.nota,
          vendasPeriodo: catItem.vendasPeriodo,
        });
      }
    }

    return out;
  }, [
    mlAnuncios,
    mlRealMetrics,
    mlMetricsPeriod,
    listings,
    catalogAudits,
    selectedAccountId,
  ]);

  const [mySourceMode, setMySourceMode] = useState<MyAdSourceMode>('cadastrado');
  const [selectedMyKey, setSelectedMyKey] = useState<string>('');
  const [standaloneMyUrl, setStandaloneMyUrl] = useState<string>('');
  const [myLinkLoading, setMyLinkLoading] = useState(false);
  const [myLinkError, setMyLinkError] = useState('');

  // Campos editáveis para cálculo exato de Margem / ACOS / ROAS
  const [adItemId, setAdItemId] = useState<string>('');
  const [adContaId, setAdContaId] = useState<string>('principal');
  const [adSku, setAdSku] = useState<string>('');
  const [adThumbnail, setAdThumbnail] = useState<string>('');
  const [adFaturamentoPeriodo, setAdFaturamentoPeriodo] = useState<number>(0);
  const [adTitulo, setAdTitulo] = useState<string>('');
  const [adUrl, setAdUrl] = useState<string>('');
  const [adMarketplace, setAdMarketplace] =
    useState<MarketplaceName>('Mercado Livre');
  const [precoVenda, setPrecoVenda] = useState<number>(0);
  const [custoProduto, setCustoProduto] = useState<number>(0);
  const [impostoPct, setImpostoPct] = useState<number>(6.0);
  const [comissaoPct, setComissaoPct] = useState<number>(12.0);
  const [taxaFixa, setTaxaFixa] = useState<number>(0);
  const [freteEstimado, setFreteEstimado] = useState<number>(0);
  const [adFull, setAdFull] = useState<boolean>(true);
  const [adCatalogo, setAdCatalogo] = useState<boolean>(true);
  const [myScrapedMeta, setMyScrapedMeta] = useState<{
    categoria?: string;
    tipoAnuncio?: string;
    fotos?: number;
    estoqueEstimado?: number;
    fonteDados?: string;
    origemDados?: DataOriginType;
  } | null>(null);

  const applySelectableAd = (opt: SelectableMyAdOption) => {
    setSelectedMyKey(opt.key);
    setAdItemId(opt.itemId || '');
    setAdContaId(
      opt.contaId ||
        (selectedAccountId && selectedAccountId !== 'all'
          ? selectedAccountId
          : 'principal')
    );
    setAdSku(opt.sku || '');
    setAdThumbnail(opt.thumbnail || '');
    setAdFaturamentoPeriodo(opt.faturamentoPeriodo || 0);
    setAdTitulo(opt.titulo);
    setAdUrl(opt.url);
    setAdMarketplace(opt.marketplace);
    setPrecoVenda(opt.precoVenda);
    setCustoProduto(opt.custoProduto);
    setImpostoPct(opt.impostoPct);
    setComissaoPct(opt.comissaoPct);
    setTaxaFixa(opt.taxaFixa);
    setFreteEstimado(opt.freteEstimado);
    setAdFull(opt.full);
    setAdCatalogo(opt.catalogo);
    setMyScrapedMeta(null);
    setMyLinkError('');
    setRoasSaveFeedback(null);
  };

  // Inicializa seleção automática quando houver anúncios carregados
  const activeSelectedOption = useMemo(() => {
    if (selectedMyKey) {
      return selectableMyAds.find((o) => o.key === selectedMyKey) || null;
    }
    return selectableMyAds[0] || null;
  }, [selectedMyKey, selectableMyAds]);

  const effectiveCalcInput = useMemo(() => {
    if (mySourceMode === 'cadastrado' && !selectedMyKey && activeSelectedOption) {
      return {
        itemId: activeSelectedOption.itemId || '',
        contaId:
          activeSelectedOption.contaId ||
          (selectedAccountId && selectedAccountId !== 'all'
            ? selectedAccountId
            : 'principal'),
        sku: activeSelectedOption.sku || '',
        thumbnail: activeSelectedOption.thumbnail || '',
        faturamentoPeriodo: activeSelectedOption.faturamentoPeriodo || 0,
        titulo: activeSelectedOption.titulo,
        url: activeSelectedOption.url,
        marketplace: activeSelectedOption.marketplace,
        precoVenda: activeSelectedOption.precoVenda,
        custoProduto: activeSelectedOption.custoProduto,
        impostoPct: activeSelectedOption.impostoPct,
        comissaoPct: activeSelectedOption.comissaoPct,
        taxaFixa: activeSelectedOption.taxaFixa,
        freteEstimado: activeSelectedOption.freteEstimado,
        full: activeSelectedOption.full,
        catalogo: activeSelectedOption.catalogo,
      };
    }
    return {
      itemId: adItemId,
      contaId: adContaId,
      sku: adSku,
      thumbnail: adThumbnail,
      faturamentoPeriodo: adFaturamentoPeriodo,
      titulo: adTitulo || 'Anúncio Selecionado',
      url: adUrl,
      marketplace: adMarketplace,
      precoVenda,
      custoProduto,
      impostoPct,
      comissaoPct,
      taxaFixa,
      freteEstimado,
      full: adFull,
      catalogo: adCatalogo,
    };
  }, [
    mySourceMode,
    selectedMyKey,
    activeSelectedOption,
    selectedAccountId,
    adItemId,
    adContaId,
    adSku,
    adThumbnail,
    adFaturamentoPeriodo,
    adTitulo,
    adUrl,
    adMarketplace,
    precoVenda,
    custoProduto,
    impostoPct,
    comissaoPct,
    taxaFixa,
    freteEstimado,
    adFull,
    adCatalogo,
  ]);

  const hasValidCalcCost = effectiveCalcInput.custoProduto > 0;

  const adsAnalysis = useMemo(
    () => calculateMyListingAdsMetrics(effectiveCalcInput),
    [effectiveCalcInput]
  );

  const exactRoasPreview = useMemo(
    () =>
      calculateExactRoasItemMetrics({
        precoVenda: effectiveCalcInput.precoVenda,
        custoReal: effectiveCalcInput.custoProduto,
        comissaoPct: effectiveCalcInput.comissaoPct,
        taxaFixa: effectiveCalcInput.taxaFixa,
        frete: effectiveCalcInput.freteEstimado,
        impostoPct: effectiveCalcInput.impostoPct,
        faturamentoPeriodo: effectiveCalcInput.faturamentoPeriodo,
      }),
    [effectiveCalcInput]
  );

  const handleSaveItemRoas = async () => {
    if (!hasValidCalcCost) {
      setRoasSaveFeedback({
        type: 'error',
        text: 'Este item está sem custo cadastrado (> R$ 0,00). Cadastre o custo real do UpSeller ou informe acima antes de salvar o ROAS.',
      });
      return;
    }
    const targetItemId =
      effectiveCalcInput.itemId ||
      effectiveCalcInput.url.match(/\b(MLB-?\d{6,14})\b/i)?.[1]?.replace('-', '').toUpperCase() ||
      '';
    const targetSku = effectiveCalcInput.sku || '';
    if (!targetItemId && !targetSku) {
      setRoasSaveFeedback({
        type: 'error',
        text: 'Selecione um anúncio com Item_ID ou SKU para persistir o cálculo na aba Roas_Itens.',
      });
      return;
    }

    setSavingRoas(true);
    setRoasSaveFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        status?: string;
        item?: MlRoasItemRecord | null;
        items?: MlRoasItemRecord[];
        message?: string;
        error?: string;
      }>('/api/ml/roas-item', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          contaId: effectiveCalcInput.contaId || 'principal',
          itemId: targetItemId,
          sku: targetSku,
          titulo: effectiveCalcInput.titulo,
          thumbnail: effectiveCalcInput.thumbnail,
          url: effectiveCalcInput.url,
          preco: effectiveCalcInput.precoVenda,
          custoReal: effectiveCalcInput.custoProduto,
          comissaoPct: effectiveCalcInput.comissaoPct,
          taxaFixa: effectiveCalcInput.taxaFixa,
          frete: effectiveCalcInput.freteEstimado,
          impostoPct: effectiveCalcInput.impostoPct,
          faturamentoPeriodo: effectiveCalcInput.faturamentoPeriodo,
        }),
      });

      if (!res.ok || !res.data?.ok) {
        setRoasSaveFeedback({
          type: 'error',
          text: res.data?.error || res.error || 'Não foi possível salvar o ROAS do item.',
        });
        return;
      }

      if (Array.isArray(res.data.items)) {
        setSavedRoasItems(res.data.items);
      } else {
        await fetchSavedRoasItems();
      }
      setRoasSaveFeedback({
        type: 'ok',
        text:
          res.data.message ||
          `ROAS Objetivo salvo com sucesso para ${targetSku || targetItemId}!`,
      });
    } catch {
      setRoasSaveFeedback({
        type: 'error',
        text: 'Erro de conexão ao salvar o ROAS do item no servidor.',
      });
    } finally {
      setSavingRoas(false);
    }
  };

  const portfolioAdsRows = useMemo(() => {
    const orderWeight: Record<MyListingAdsClassification, number> = {
      'Prioridade Máxima': 0,
      'Escala Moderada': 1,
      'Não Impulsionar': 2,
    };
    return selectableMyAds
      .map((opt) => ({
        opt,
        calc: calculateMyListingAdsMetrics({
          titulo: opt.titulo,
          url: opt.url,
          marketplace: opt.marketplace,
          precoVenda: opt.precoVenda,
          custoProduto: opt.custoProduto,
          impostoPct: opt.impostoPct,
          comissaoPct: opt.comissaoPct,
          taxaFixa: opt.taxaFixa,
          freteEstimado: opt.freteEstimado,
          full: opt.full,
          catalogo: opt.catalogo,
        }),
      }))
      .sort((a, b) => {
        const aHasCost = a.opt.statusCusto === 'Com Custo' && a.opt.custoProduto > 0 ? 0 : 1;
        const bHasCost = b.opt.statusCusto === 'Com Custo' && b.opt.custoProduto > 0 ? 0 : 1;
        if (aHasCost !== bHasCost) return aHasCost - bHasCost;
        return (
          orderWeight[a.calc.classificacao] - orderWeight[b.calc.classificacao] ||
          b.calc.margemRealAntesAdsPct - a.calc.margemRealAntesAdsPct
        );
      });
  }, [selectableMyAds]);

  const campaignReadyRecommendations = useMemo(() => {
    const out: Array<{
      itemId: string;
      titulo: string;
      sellerSku: string;
      thumbnail: string;
      margemReal: number;
      roasObjetivo: number;
      orcamentoSugerido: number;
    }> = [];
    for (const { opt } of portfolioAdsRows) {
      if (opt.statusCusto !== 'Com Custo' || opt.custoProduto <= 0) continue;
      const exact = calculateExactRoasItemMetrics({
        precoVenda: opt.precoVenda,
        custoReal: opt.custoProduto,
        comissaoPct: opt.comissaoPct,
        taxaFixa: opt.taxaFixa,
        frete: opt.freteEstimado,
        impostoPct: opt.impostoPct,
        faturamentoPeriodo: opt.faturamentoPeriodo,
      });
      if (
        !exact.ok ||
        exact.roasObjetivo === null ||
        exact.margemLiquidaReal === null ||
        exact.margemLiquidaReal < 10
      ) {
        continue;
      }
      out.push({
        itemId: opt.itemId || opt.key,
        titulo: opt.titulo,
        sellerSku: opt.sku || '',
        thumbnail: opt.thumbnail || '',
        margemReal: exact.margemLiquidaReal,
        roasObjetivo: exact.roasObjetivo,
        orcamentoSugerido: exact.orcamentoDiarioSugerido,
      });
      if (out.length >= 6) break;
    }
    return out;
  }, [portfolioAdsRows]);

  const handleLoadMyListingUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = standaloneMyUrl.trim();
    if (!clean) {
      setMyLinkError('Cole o link do seu anúncio brasileiro (.com.br).');
      return;
    }
    setMyLinkLoading(true);
    setMyLinkError('');
    setRoasSaveFeedback(null);
    try {
      const res = await safeFetchJson<{
        item?: {
          titulo: string;
          url: string;
          marketplace: MarketplaceName;
          precoVenda: number;
          comissaoPct: number;
          taxaFixa: number;
          freteEstimado: number;
          categoria?: string;
          tipoAnuncio?: string;
          full: boolean;
          catalogo: boolean;
          fotos?: number;
          estoqueEstimado?: number;
          fonteDados?: string;
        };
        origemDados?: DataOriginType;
        error?: string;
      }>(
        '/api/ads/analyze',
        createBrazilRequestInit({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ mode: 'my_listing_url', url: clean }),
        })
      );
      if (!res.ok || !res.data?.item) {
        setMyLinkError(
          res.error ||
            'Não foi possível ler os dados deste link (.com.br). Preencha ou ajuste os valores manualmente abaixo.'
        );
        return;
      }
      const it = res.data.item;
      const extractedId =
        it.url.match(/\b(MLB-?\d{6,14})\b/i)?.[1]?.replace('-', '').toUpperCase() || '';
      setSelectedMyKey('__custom_url__');
      setAdItemId(extractedId);
      setAdContaId(
        selectedAccountId && selectedAccountId !== 'all' ? selectedAccountId : 'principal'
      );
      setAdSku('');
      setAdThumbnail('');
      setAdFaturamentoPeriodo(0);
      setAdTitulo(it.titulo);
      setAdUrl(it.url);
      setAdMarketplace(it.marketplace);
      setPrecoVenda(it.precoVenda > 0 ? it.precoVenda : 0);
      setCustoProduto(0);
      setImpostoPct(6);
      setComissaoPct(it.comissaoPct);
      setTaxaFixa(it.taxaFixa);
      setFreteEstimado(it.freteEstimado);
      setAdFull(it.full);
      setAdCatalogo(it.catalogo);
      setMyScrapedMeta({
        categoria: it.categoria,
        tipoAnuncio: it.tipoAnuncio,
        fotos: it.fotos,
        estoqueEstimado: it.estoqueEstimado,
        fonteDados: it.fonteDados,
        origemDados:
          res.data.origemDados ?? inferListingDataOrigin(it.fonteDados),
      });
    } catch {
      setMyLinkError('Erro de conexão ao consultar o anúncio.');
    } finally {
      setMyLinkLoading(false);
    }
  };

  // --- ANÁLISE DE CONCORRÊNCIA & ADS (4 ENTRADAS) ---
  const [compMode, setCompMode] =
    useState<CompetitorInputMode>('competitor_listing');
  const [compUrl, setCompUrl] = useState('');
  const [compSearchQuery, setCompSearchQuery] = useState('');
  const [compPlatform, setCompPlatform] = useState<RadarPlatformTab>('todos');
  const [compPeriod, setCompPeriod] = useState<CompetitorPeriodFilter>('30d');
  const [compLoading, setCompLoading] = useState(false);
  const [compError, setCompError] = useState('');
  const [compSummary, setCompSummary] = useState<CompetitorAdsSummary | null>(
    null
  );
  const [compItems, setCompItems] = useState<CompetitorAdsAnalyzedItem[]>([]);
  const [compGroundingUrls, setCompGroundingUrls] = useState<string[]>([]);
  const [compOrigin, setCompOrigin] = useState<DataOriginType>('estimativa');
  const [compUpdatedAtBr, setCompUpdatedAtBr] = useState('');

  const runCompetitorAnalysis = async (
    overridePeriod?: CompetitorPeriodFilter
  ) => {
    const activePeriod = overridePeriod ?? compPeriod;
    setCompError('');
    if (compMode === 'internal_search' && compSearchQuery.trim().length < 2) {
      setCompError('Digite pelo menos 2 caracteres na barra de busca interna.');
      return;
    }
    if (compMode !== 'internal_search' && !compUrl.trim()) {
      setCompError('Cole uma URL válida dos marketplaces brasileiros (.com.br).');
      return;
    }

    setCompLoading(true);
    try {
      const res = await safeFetchJson<{
        summary?: CompetitorAdsSummary;
        items?: CompetitorAdsAnalyzedItem[];
        groundingUrls?: string[];
        sourcesUsed?: string[];
        origemDados?: DataOriginType;
        error?: string;
      }>(
        '/api/ads/analyze',
        createBrazilRequestInit({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            mode: compMode,
            url: compMode !== 'internal_search' ? compUrl.trim() : undefined,
            query:
              compMode === 'internal_search' ? compSearchQuery.trim() : undefined,
            platform: compPlatform,
            period: activePeriod,
          }),
        })
      );

      if (!res.ok || !res.data?.items) {
        setCompError(
          res.error || 'Não foi possível calcular o ROAS aproximado.'
        );
        return;
      }

      setCompSummary(res.data.summary || null);
      setCompItems(res.data.items);
      const nextUrls = Array.isArray(res.data.groundingUrls)
        ? res.data.groundingUrls
        : [];
      setCompGroundingUrls(nextUrls);
      setCompOrigin(
        res.data.origemDados ??
          inferSourcesDataOrigin(res.data.sourcesUsed ?? nextUrls)
      );
      setCompUpdatedAtBr(
        new Date().toLocaleTimeString('pt-BR', {
          timeZone: 'America/Sao_Paulo',
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    } catch {
      setCompError('Erro de conexão ao analisar estratégia Ads.');
    } finally {
      setCompLoading(false);
    }
  };

  const handleAnalyzeCompetitorAds = async (e: React.FormEvent) => {
    e.preventDefault();
    await runCompetitorAnalysis();
  };

  const handleChangePeriod = (nextPeriod: CompetitorPeriodFilter) => {
    setCompPeriod(nextPeriod);
    if (
      (compMode === 'internal_search' && compSearchQuery.trim().length >= 2) ||
      (compMode !== 'internal_search' && compUrl.trim().length > 8)
    ) {
      void runCompetitorAnalysis(nextPeriod);
    }
  };

  const compPeriodLabel =
    ADS_PERIOD_OPTIONS.find((p) => p.id === compPeriod)?.label || '30 dias';

  const clsStyle = getClassificationStyle(adsAnalysis.classificacao);

  return (
    <section aria-label="Minha Loja e Ads (ROAS e ACOS)" className="space-y-6">
      {/* Navegação entre Meus Anúncios e Análise de Concorrência & Ads */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
        <div
          role="tablist"
          aria-label="Modos de Minha Loja & Ads"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'meus_anuncios'}
            onClick={() => setSubTab('meus_anuncios')}
            data-testid="tab-ads-meus"
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              subTab === 'meus_anuncios'
                ? 'bg-sky-500 text-slate-950'
                : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-sky-400/60 hover:text-white'
            }`}
          >
            <Calculator className="h-4 w-4 shrink-0" />
            Minha Loja &amp; Ads (ROAS Real)
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'gestao_campanhas'}
            onClick={() => setSubTab('gestao_campanhas')}
            data-testid="tab-ads-campanhas"
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              subTab === 'gestao_campanhas'
                ? 'bg-emerald-500 text-slate-950'
                : 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400 hover:text-white'
            }`}
          >
            <Rocket className="h-4 w-4 shrink-0" />
            Gestão de Campanhas Ads ({campaignsData?.campanhas.length ?? 0})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'concorrencia_ads'}
            onClick={() => setSubTab('concorrencia_ads')}
            data-testid="tab-ads-concorrencia"
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              subTab === 'concorrencia_ads'
                ? 'bg-sky-500 text-slate-950'
                : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:border-sky-400/60 hover:text-white'
            }`}
          >
            <Megaphone className="h-4 w-4 shrink-0" />
            Análise de Concorrência &amp; Ads (4 Entradas)
          </button>
        </div>

        <span className="text-xs text-slate-400">
          {mlAnunciosLoading ? 'Lendo custos UpSeller...' : 'Custo Real UpSeller + Taxas ML'}
        </span>
      </div>

      {/* ================================================================= */}
      {/* SUB-ABA 1: MEUS ANÚNCIOS (MARGEM REAL, ACOS IDEAL, ROAS OBJETIVO) */}
      {/* ================================================================= */}
      {subTab === 'meus_anuncios' && (
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-100">
                  Calculadora Estratégica de Ads — Meus Anúncios
                </h2>
                <p className="text-xs text-slate-400">
                  Selecione um anúncio já importado de &lsquo;Meus Anúncios /
                  Catálogo&rsquo; ou cole o link avulso de qualquer anúncio seu
                  (.com.br).
                </p>
              </div>

              <div className="flex items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/75 p-1">
                <button
                  type="button"
                  onClick={() => setMySourceMode('cadastrado')}
                  className={`min-h-[34px] rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                    mySourceMode === 'cadastrado'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Selecionar de Meus Anúncios ({selectableMyAds.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMySourceMode('link_avulso')}
                  className={`min-h-[34px] rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                    mySourceMode === 'link_avulso'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Colar Link Avulso
                </button>
              </div>
            </div>

            {mySourceMode === 'cadastrado' ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
                <select
                  value={
                    selectedMyKey ||
                    (activeSelectedOption ? activeSelectedOption.key : '')
                  }
                  onChange={(e) => {
                    const chosen = selectableMyAds.find(
                      (o) => o.key === e.target.value
                    );
                    if (chosen) applySelectableAd(chosen);
                  }}
                  aria-label="Selecionar anúncio de Meus Anúncios ou Catálogo"
                  className="min-h-[44px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  {selectableMyAds.length === 0 ? (
                    <option value="">
                      Nenhum anúncio meu cadastrado ainda (use Link Avulso ou
                      importe seu Catálogo)
                    </option>
                  ) : (
                    selectableMyAds.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        [{opt.sourceLabel}] {opt.titulo.slice(0, 68)} ·{' '}
                        {formatBrl(opt.precoVenda)}
                      </option>
                    ))
                  )}
                </select>
                {effectiveCalcInput.url && (
                  <a
                    href={effectiveCalcInput.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/80 px-4 text-xs font-semibold text-sky-300 hover:border-sky-400 whitespace-nowrap shrink-0"
                  >
                    Abrir Anúncio
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleLoadMyListingUrl(e)}
                className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto]"
              >
                <div className="relative">
                  <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="url"
                    value={standaloneMyUrl}
                    onChange={(e) => setStandaloneMyUrl(e.target.value)}
                    placeholder="Cole o link do seu anúncio (.com.br): https://produto.mercadolivre.com.br/MLB-..."
                    aria-label="Link avulso do meu anúncio"
                    className="min-h-[44px] w-full rounded-xl border border-[#334155] bg-slate-900/85 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={myLinkLoading}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {myLinkLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {myLinkLoading ? 'Lendo .com.br...' : 'Carregar Dados Reais'}
                </button>
              </form>
            )}

            {myScrapedMeta && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2 text-xs text-sky-200">
                <DataOriginBadge
                  origin={
                    myScrapedMeta.origemDados ??
                    inferListingDataOrigin(myScrapedMeta.fonteDados)
                  }
                  detail={myScrapedMeta.fonteDados}
                />
                <span className="font-semibold text-slate-100">
                  Leitura Real Extraída:
                </span>
                <span>Categoria: {myScrapedMeta.categoria || 'Brasil'}</span>
                <span>·</span>
                <span>Modalidade: {myScrapedMeta.tipoAnuncio || 'Clássico'}</span>
                <span>·</span>
                <span>{myScrapedMeta.fotos ?? 4} fotos reais</span>
                <span>·</span>
                <span>Estoque est.: {myScrapedMeta.estoqueEstimado ?? 18} un.</span>
                <span>·</span>
                <span>{adFull ? 'Envio FULL' : 'Envio Normal'}</span>
                <span>·</span>
                <span>Catálogo: {adCatalogo ? 'Sim' : 'Não'}</span>
              </div>
            )}

            {myLinkError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
              >
                {myLinkError}
              </div>
            )}

            {/* Inputs Financeiros Editáveis */}
            <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-3 lg:grid-cols-6">
              <label className="block">
                <span className="text-[11px] font-medium text-slate-400">
                  Preço de Venda (R$)
                </span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={effectiveCalcInput.precoVenda}
                  onChange={(e) => {
                    setSelectedMyKey('__manual__');
                    setPrecoVenda(Number(e.target.value) || 0);
                  }}
                  className="font-tabular mt-1 min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-slate-400">
                  Custo Produto (R$)
                </span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={effectiveCalcInput.custoProduto}
                  onChange={(e) => {
                    setSelectedMyKey('__manual__');
                    setCustoProduto(Number(e.target.value) || 0);
                  }}
                  className="font-tabular mt-1 min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-slate-400">
                  Imposto (%)
                </span>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={effectiveCalcInput.impostoPct}
                  onChange={(e) => {
                    setSelectedMyKey('__manual__');
                    setImpostoPct(Number(e.target.value) || 0);
                  }}
                  className="font-tabular mt-1 min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-slate-400">
                  Comissão (%)
                </span>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={effectiveCalcInput.comissaoPct}
                  onChange={(e) => {
                    setSelectedMyKey('__manual__');
                    setComissaoPct(Number(e.target.value) || 0);
                  }}
                  className="font-tabular mt-1 min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-slate-400">
                  Taxa Fixa (R$)
                </span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={effectiveCalcInput.taxaFixa}
                  onChange={(e) => {
                    setSelectedMyKey('__manual__');
                    setTaxaFixa(Number(e.target.value) || 0);
                  }}
                  className="font-tabular mt-1 min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-slate-400">
                  Frete Estimado (R$)
                </span>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={effectiveCalcInput.freteEstimado}
                  onChange={(e) => {
                    setSelectedMyKey('__manual__');
                    setFreteEstimado(Number(e.target.value) || 0);
                  }}
                  className="font-tabular mt-1 min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#334155]/70 pt-3">
              <div className="flex items-center gap-2.5">
                {effectiveCalcInput.thumbnail && (
                  <AdsThumbnail
                    src={effectiveCalcInput.thumbnail}
                    alt={effectiveCalcInput.titulo}
                    sizeClass="h-10 w-10"
                  />
                )}
                <div className="text-xs text-slate-300">
                  <div className="font-semibold text-slate-100">
                    {effectiveCalcInput.titulo}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {hasValidCalcCost
                      ? `ROAS Exato: ${exactRoasPreview.roasObjetivo ?? '—'}x · Orçamento sugerido: ${formatBrl(
                          exactRoasPreview.orcamentoDiarioSugerido
                        )}/dia`
                      : '⚠️ Sem Custo cadastrado — informe o custo real para liberar o cálculo e salvar ROAS'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={savingRoas}
                onClick={() => void handleSaveItemRoas()}
                data-testid="save-item-roas-btn"
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {savingRoas ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {savingRoas ? 'Calculando & Salvando...' : 'Calcular e Salvar ROAS do Item'}
              </button>
            </div>

            {roasSaveFeedback && (
              <div
                role={roasSaveFeedback.type === 'error' ? 'alert' : 'status'}
                className={`rounded-xl border p-3 text-xs ${
                  roasSaveFeedback.type === 'error'
                    ? 'border-rose-500/45 bg-rose-500/10 text-rose-200'
                    : 'border-emerald-500/45 bg-emerald-500/10 text-emerald-200'
                }`}
              >
                {roasSaveFeedback.text}
              </div>
            )}
          </div>

          {/* Painel de Resultado Matemático & Classificação */}
          {!hasValidCalcCost ? (
            <div className="glass-card flex items-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-5 text-xs text-amber-200">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <div className="font-bold text-amber-200">
                  Custo Real Não Cadastrado — Cálculo de ROAS Bloqueado
                </div>
                <p className="mt-0.5 text-amber-200/80">
                  Por política de precisão estrita, não exibimos margem ou ROAS fictício quando o SKU não possui custo real &gt; R$ 0,00. Importe sua planilha UpSeller em Estoque &amp; Lucro ou informe o custo unitário exato acima.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-medium text-slate-400">
                    Margem Real Antes de Ads
                  </div>
                  <div
                    className={`font-tabular mt-2 text-2xl font-bold ${
                      adsAnalysis.margemRealAntesAdsPct >= 15
                        ? 'text-emerald-400'
                        : adsAnalysis.margemRealAntesAdsPct >= 8
                          ? 'text-amber-300'
                          : 'text-rose-400'
                    }`}
                  >
                    {adsAnalysis.margemRealAntesAdsPct.toFixed(1)}%
                  </div>
                  <div className="font-tabular mt-1 text-xs text-slate-300">
                    Lucro pré-Ads: {formatBrl(adsAnalysis.lucroRealAntesAds)} / un.
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-medium text-slate-400">
                    ACOS Máximo Real (Break-even)
                  </div>
                  <div className="font-tabular mt-2 text-2xl font-bold text-sky-300">
                    {adsAnalysis.acosIdealPct > 0
                      ? `${adsAnalysis.acosIdealPct.toFixed(1)}%`
                      : '0,0% (Pausar)'}
                  </div>
                  <div className="font-tabular mt-1 text-xs text-slate-400">
                    ACOS Máx. Limite: {adsAnalysis.acosBreakEvenPct.toFixed(1)}%
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
                    <span>ROAS Objetivo Real</span>
                    <DataOriginBadge origin="leitura_direta" detail="Custo Real" />
                  </div>
                  <div className="font-tabular mt-2 text-2xl font-bold text-emerald-400">
                    {exactRoasPreview.roasObjetivo
                      ? `${exactRoasPreview.roasObjetivo.toFixed(2)}x`
                      : 'Inviável'}
                  </div>
                  <div className="font-tabular mt-1 text-xs text-slate-400">
                    Orçamento inicial: {formatBrl(exactRoasPreview.orcamentoDiarioSugerido)}/dia
                  </div>
                </div>

                <div className={`glass-card rounded-2xl border p-5 ${clsStyle.border}`}>
                  <div className="text-xs font-medium text-slate-400">
                    Classificação da Campanha
                  </div>
                  <div className="mt-2">
                    <span
                      className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-bold ${clsStyle.badge}`}
                    >
                      {adsAnalysis.classificacao}
                    </span>
                  </div>
                  <div className="font-tabular mt-2 text-xs text-slate-300">
                    Lucro após Ads ideal:{' '}
                    <strong className={clsStyle.text}>
                      {formatBrl(adsAnalysis.lucroLiquidoAposAdsIdeal)}
                    </strong>{' '}
                    ({adsAnalysis.margemAposAdsIdealPct.toFixed(1)}%)
                  </div>
                </div>
              </div>

              <div className={`glass-card rounded-2xl border p-5 ${clsStyle.border}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      Diagnóstico Matemático de Mídia Paga
                    </div>
                    <p className="text-sm font-medium text-slate-100">
                      {adsAnalysis.justificativa}
                    </p>
                    <p className="text-xs text-slate-300">
                      <strong className="text-slate-100">Estratégia:</strong>{' '}
                      {adsAnalysis.estrategiaRecomendada}
                    </p>
                  </div>
                  <div className="font-tabular rounded-xl border border-[#334155] bg-slate-900/75 px-4 py-2.5 text-xs text-slate-300">
                    <div>Tarifa ML: {formatBrl(exactRoasPreview.tarifaMl)} · Frete: {formatBrl(exactRoasPreview.frete)}</div>
                    <div>
                      Comissão ({formatBrl(adsAnalysis.comissaoValor)}) + Imposto (
                      {formatBrl(adsAnalysis.impostoValor)})
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Tabela Persistida: Calculadora de ROAS Salva por Item */}
          {savedRoasItems.length > 0 && (
            <div className="glass-card rounded-2xl p-5 space-y-3" data-testid="saved-roas-items-table">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-100">
                    Cálculos de ROAS Salvos por Item ({savedRoasItems.length})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Metas reais salvas na aba Roas_Itens vinculadas à conta ativa e custo UpSeller.
                  </p>
                </div>
                <DataOriginBadge origin="leitura_direta" detail="Roas_Itens" />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#334155] text-slate-400">
                      <th className="py-2.5 pr-3 font-semibold">Anúncio</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Preço / Custo</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Margem Real</th>
                      <th className="px-3 py-2.5 text-right font-semibold">ROAS Objetivo</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Orçamento Inicial</th>
                      <th className="pl-3 py-2.5 text-right font-semibold">Campanha ML</th>
                    </tr>
                  </thead>
                  <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                    {savedRoasItems.map((saved) => (
                      <tr key={`${saved.contaId}-${saved.itemId}-${saved.sku}`}>
                        <td className="max-w-xs py-2.5 pr-3 font-sans">
                          <div className="flex items-center gap-2.5">
                            <AdsThumbnail src={saved.thumbnail} alt={saved.titulo} sizeClass="h-10 w-10" />
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-semibold text-slate-100">
                                {saved.titulo}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {saved.sku || saved.itemId} · Salvo {saved.atualizadoEmBr || 'agora'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <div className="font-semibold text-slate-100">{formatBrl(saved.preco)}</div>
                          <div className="text-[11px] text-slate-400">
                            Custo: {saved.custo_real !== null ? formatBrl(saved.custo_real) : 'Sem Custo'}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-emerald-400 whitespace-nowrap">
                          {saved.margem_liquida_real !== null ? `${saved.margem_liquida_real.toFixed(1)}%` : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-sky-300 whitespace-nowrap">
                          {saved.roas_objetivo !== null ? `${saved.roas_objetivo.toFixed(2)}x` : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-amber-300 whitespace-nowrap">
                          {formatBrl(saved.orcamento_diario_sugerido)}/dia
                        </td>
                        <td className="pl-3 py-2.5 text-right font-sans whitespace-nowrap">
                          <a
                            href="https://www.mercadolivre.com.br/publicidade"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[30px] items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25"
                          >
                            Criar Campanha ↗
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Bloco 🚀 Indicação de Criação de Campanha */}
          <div className="glass-card rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.04] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display flex items-center gap-2 text-sm font-bold text-slate-100">
                  <Rocket className="h-4 w-4 text-emerald-400" />
                  🚀 Indicação de Criação de Campanha (Anúncios Prontos para Escalar)
                </h3>
                <p className="text-xs text-slate-400">
                  Itens validados individualmente com custo real do UpSeller, margem segura e ROAS objetivo calculado.
                </p>
              </div>
              <a
                href="https://www.mercadolivre.com.br/publicidade"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap shrink-0"
              >
                Abrir Campanha no ML ↗
              </a>
            </div>

            {campaignReadyRecommendations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#334155] p-5 text-center text-xs text-slate-400">
                Cadastre o custo real dos seus anúncios no UpSeller para identificar automaticamente quais itens têm margem saudável para nova campanha.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {campaignReadyRecommendations.map((rec) => (
                  <div
                    key={rec.itemId}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3.5"
                  >
                    <div className="flex items-start gap-2.5">
                      <AdsThumbnail src={rec.thumbnail} alt={rec.titulo} sizeClass="h-12 w-12" />
                      <div className="min-w-0 flex-1">
                        <div className="line-clamp-2 text-xs font-semibold text-slate-100">
                          {rec.titulo}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-sky-300">
                          {rec.sellerSku || rec.itemId}
                        </div>
                      </div>
                    </div>
                    <div className="font-tabular grid grid-cols-3 gap-2 border-t border-[#334155]/60 pt-2.5 text-[11px]">
                      <div>
                        <span className="block text-slate-400">Margem</span>
                        <strong className="text-emerald-400">{rec.margemReal.toFixed(1)}%</strong>
                      </div>
                      <div>
                        <span className="block text-slate-400">ROAS Obj.</span>
                        <strong className="text-sky-300">{rec.roasObjetivo.toFixed(2)}x</strong>
                      </div>
                      <div>
                        <span className="block text-slate-400">Orç. Diário</span>
                        <strong className="text-amber-300">{formatBrl(rec.orcamentoSugerido)}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Carteira Completa de Meus Anúncios Ranqueada para Ads */}
          {portfolioAdsRows.length > 0 && (
            <div className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-100">
                    Matriz de Priorização Ads — Minha Loja ({portfolioAdsRows.length} anúncios)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Margem Real, ACOS Máximo e ROAS Objetivo calculados individualmente pelo custo do UpSeller. Clique para carregar na calculadora.
                  </p>
                </div>
                {hasConnectedOAuth && (
                  <button
                    type="button"
                    disabled={mlAnunciosLoading}
                    onClick={() => void fetchMlAdsData(true)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/75 px-3 py-1 text-xs font-semibold text-slate-200 hover:border-sky-400"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${mlAnunciosLoading ? 'animate-spin' : ''}`} />
                    Atualizar Anúncios
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#334155] text-slate-400">
                      <th className="py-2.5 pr-3 font-semibold">Anúncio (Foto &amp; SKU)</th>
                      <th className="px-3 py-2.5 text-right font-semibold">Preço / Custo</th>
                      <th className="px-3 py-2.5 text-right font-semibold">
                        Margem Real Pré-Ads
                      </th>
                      <th className="px-3 py-2.5 text-right font-semibold">ACOS Máximo Real</th>
                      <th className="px-3 py-2.5 text-right font-semibold">
                        ROAS Objetivo Real
                      </th>
                      <th className="pl-3 py-2.5 text-right font-semibold">
                        Status &amp; Ação
                      </th>
                    </tr>
                  </thead>
                  <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                    {portfolioAdsRows.slice(0, 40).map(({ opt, calc }) => {
                      const hasCost = opt.statusCusto === 'Com Custo' && opt.custoProduto > 0;
                      const rowStyle = getClassificationStyle(calc.classificacao);
                      const exactItem = hasCost
                        ? calculateExactRoasItemMetrics({
                            precoVenda: opt.precoVenda,
                            custoReal: opt.custoProduto,
                            comissaoPct: opt.comissaoPct,
                            taxaFixa: opt.taxaFixa,
                            frete: opt.freteEstimado,
                            impostoPct: opt.impostoPct,
                            faturamentoPeriodo: opt.faturamentoPeriodo,
                          })
                        : null;
                      return (
                        <tr
                          key={opt.key}
                          onClick={() => {
                            setMySourceMode('cadastrado');
                            applySelectableAd(opt);
                          }}
                          className="cursor-pointer transition hover:bg-slate-800/45"
                        >
                          <td className="max-w-xs py-2.5 pr-3 font-sans">
                            <div className="flex items-center gap-2.5">
                              <AdsThumbnail src={opt.thumbnail} alt={opt.titulo} sizeClass="h-10 w-10" />
                              <div className="min-w-0 flex-1">
                                <div className="truncate font-semibold text-slate-100">
                                  {opt.titulo}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  <span className="font-mono text-sky-300">{opt.sku || opt.itemId}</span> · {opt.sourceLabel}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            <div className="font-semibold text-slate-100">{formatBrl(opt.precoVenda)}</div>
                            {hasCost ? (
                              <div className="text-[11px] text-emerald-300">
                                Custo: {formatBrl(opt.custoProduto)}
                              </div>
                            ) : (
                              <span className="mt-0.5 inline-block rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-amber-200">
                                Cadastrar Custo
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                            {hasCost ? (
                              <span className={rowStyle.text}>
                                {calc.margemRealAntesAdsPct.toFixed(1)}% (
                                {formatBrl(calc.lucroRealAntesAds)})
                              </span>
                            ) : (
                              <span className="font-sans text-[11px] text-amber-300">
                                Cadastrar Custo
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right text-sky-300 whitespace-nowrap">
                            {hasCost && (exactItem?.acosMaximo ?? 0) > 0
                              ? `${exactItem!.acosMaximo!.toFixed(1)}%`
                              : '—'}
                          </td>
                          <td className="px-3 py-2.5 text-right font-bold text-emerald-400 whitespace-nowrap">
                            {hasCost && exactItem?.roasObjetivo
                              ? `${exactItem.roasObjetivo.toFixed(2)}x`
                              : hasCost
                                ? 'Inviável'
                                : '—'}
                          </td>
                          <td className="pl-3 py-2.5 text-right font-sans whitespace-nowrap">
                            {hasCost ? (
                              <span
                                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${rowStyle.badge}`}
                              >
                                {calc.classificacao}
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                                Cadastrar Custo
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* SUB-ABA 2: GESTÃO DE CAMPANHAS PRODUCT ADS (MERCADO LIVRE)        */}
      {/* ================================================================= */}
      {subTab === 'gestao_campanhas' && (() => {
        const campanhas = campaignsData?.campanhas || [];
        const allAdsItems = campaignsData?.adsItems || [];
        const filteredAdsItems =
          selectedCampaignFilter === 'todas'
            ? allAdsItems
            : allAdsItems.filter(
                (it) =>
                  it.campaignId === selectedCampaignFilter ||
                  it.campaignName === selectedCampaignFilter
              );
        const novaCamp = campaignsData?.novaCampanhaSugerida || null;
        const activeCampaignSummary =
          selectedCampaignFilter !== 'todas'
            ? campanhas.find((c) => c.id === selectedCampaignFilter) || null
            : null;

        return (
          <div className="space-y-6" data-testid="gestao-campanhas-ads-panel">
            <div className="glass-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-bold text-slate-100">
                      Gestão de Campanhas Product Ads — Mercado Livre
                    </h2>
                    <DataOriginBadge origin="leitura_direta" detail="Product Ads API" />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Inspecione cada campanha real, analise Investimento, Cliques, Vendas, ROAS, ACOS e TACOS e veja decisões automáticas por item.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/80 p-1">
                    {(['7d', '15d', '30d'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setCampaignsPeriod(p);
                          void fetchAdsCampaigns(false, p);
                        }}
                        className={`min-h-[30px] rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                          campaignsPeriod === p
                            ? 'bg-sky-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>

                  {hasConnectedOAuth && (
                    <button
                      type="button"
                      disabled={campaignsLoading}
                      onClick={() => void fetchAdsCampaigns(true)}
                      className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-60 whitespace-nowrap"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${campaignsLoading ? 'animate-spin' : ''}`} />
                      {campaignsLoading ? 'Consultando Ads...' : '🔄 Atualizar Campanhas'}
                    </button>
                  )}
                </div>
              </div>

              {!hasConnectedOAuth ? (
                <div className="rounded-xl border border-dashed border-[#334155] bg-slate-900/60 p-8 text-center">
                  <Rocket className="mx-auto h-8 w-8 text-emerald-400" />
                  <h3 className="mt-2 text-sm font-bold text-slate-100">
                    Conecte sua conta do Mercado Livre para gerenciar Product Ads
                  </h3>
                  <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
                    Após conectar o OAuth no topo da página, suas campanhas reais do Mercado Livre Ads serão exibidas aqui com ROAS, ACOS, TACOS e decisões por anúncio.
                  </p>
                </div>
              ) : (
                <>
                  {/* KPIs Consolidados das Campanhas */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                      <div className="text-[11px] text-slate-400">Investimento Ads</div>
                      <div className="font-tabular mt-1 text-base font-bold text-amber-300">
                        {formatBrl(
                          activeCampaignSummary?.gasto ?? campaignsData?.totais.gastoTotalAds ?? 0
                        )}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                      <div className="text-[11px] text-slate-400">Cliques</div>
                      <div className="font-tabular mt-1 text-base font-bold text-sky-300">
                        {(
                          activeCampaignSummary?.cliques ?? campaignsData?.totais.cliquesTotais ?? 0
                        ).toLocaleString('pt-BR')}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                      <div className="text-[11px] text-slate-400">Receita Ads</div>
                      <div className="font-tabular mt-1 text-base font-bold text-emerald-400">
                        {formatBrl(
                          activeCampaignSummary?.receita_atribuida ??
                            campaignsData?.totais.receitaAtribuidaAds ??
                            0
                        )}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                      <div className="text-[11px] text-slate-400">ROAS Real</div>
                      <div className="font-tabular mt-1 text-base font-bold text-emerald-300">
                        {(activeCampaignSummary?.roas_real ?? campaignsData?.totais.roasRealGeral) !==
                        null
                          ? `${(
                              activeCampaignSummary?.roas_real ??
                              campaignsData?.totais.roasRealGeral ??
                              0
                            ).toFixed(2)}x`
                          : '—'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                      <div className="text-[11px] text-slate-400">ACOS Real</div>
                      <div className="font-tabular mt-1 text-base font-bold text-sky-300">
                        {(activeCampaignSummary?.acos_real ?? campaignsData?.totais.acosRealGeral) !==
                        null
                          ? `${(
                              activeCampaignSummary?.acos_real ??
                              campaignsData?.totais.acosRealGeral ??
                              0
                            ).toFixed(1)}%`
                          : '—'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                      <div className="text-[11px] text-slate-400">TACOS Real</div>
                      <div className="font-tabular mt-1 text-base font-bold text-slate-100">
                        {campaignsData?.totais.tacosPct !== null &&
                        campaignsData?.totais.tacosPct !== undefined
                          ? `${campaignsData.totais.tacosPct.toFixed(1)}%`
                          : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Filtro por Campanha */}
                  <div className="flex flex-col gap-3 border-t border-[#334155]/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <label
                        htmlFor="campaign-filter-select"
                        className="text-xs font-semibold text-slate-300"
                      >
                        Filtrar por Campanha:
                      </label>
                      <select
                        id="campaign-filter-select"
                        value={selectedCampaignFilter}
                        onChange={(e) => setSelectedCampaignFilter(e.target.value)}
                        className="min-h-[38px] min-w-[260px] rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                      >
                        <option value="todas">
                          Todas as Campanhas ({campanhas.length} campanhas · {allAdsItems.length} itens)
                        </option>
                        {campanhas.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nome} ({c.status} · Invest: {formatBrl(c.gasto)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <a
                      href={campaignsData?.linkPainelAds || 'https://www.mercadolivre.com.br/publicidade'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 whitespace-nowrap"
                    >
                      Gerenciar no ML Ads ↗
                    </a>
                  </div>
                </>
              )}

              {campaignsError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {campaignsError}
                </div>
              )}

              {campaignsData?.warnings && campaignsData.warnings.length > 0 && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                  {campaignsData.warnings.join(' · ')}
                </div>
              )}
            </div>

            {/* Card Sugestão de Nova Campanha */}
            {hasConnectedOAuth && novaCamp && (
              <div
                className="glass-card rounded-2xl border border-emerald-500/40 bg-emerald-500/[0.04] p-5 space-y-4"
                data-testid="nova-campanha-sugerida-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      ✨ Sugestão de Nova Campanha
                    </span>
                    <h3 className="font-display mt-1.5 text-base font-bold text-slate-100">
                      {novaCamp.nomeSugerido}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-300">{novaCamp.motivo}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="font-tabular text-right text-xs">
                      <div className="text-slate-400">ROAS Objetivo</div>
                      <div className="text-base font-bold text-sky-300">
                        {novaCamp.roasObjetivo ? `${novaCamp.roasObjetivo.toFixed(2)}x` : '—'}
                      </div>
                    </div>
                    <div className="font-tabular text-right text-xs">
                      <div className="text-slate-400">Orçamento Diário</div>
                      <div className="text-base font-bold text-amber-300">
                        {formatBrl(novaCamp.orcamentoDiario)}/dia
                      </div>
                    </div>
                    <a
                      href={novaCamp.linkPainelAds || 'https://www.mercadolivre.com.br/publicidade'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
                    >
                      Abrir Campanha no ML ↗
                    </a>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {novaCamp.anunciosRecomendados.map((rec) => (
                    <div
                      key={rec.itemId}
                      className="flex items-center gap-3 rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3"
                    >
                      <AdsThumbnail src={rec.thumbnail} alt={rec.titulo} sizeClass="h-11 w-11" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-slate-100">
                          {rec.titulo}
                        </div>
                        <div className="font-tabular mt-0.5 text-[11px] text-slate-400">
                          ROAS {rec.roasObjetivo.toFixed(2)}x · {formatBrl(rec.orcamentoSugerido)}/dia
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tabela de Itens nas Campanhas + Decisões 📈 Escalar / 🔄 Migrar / 🛑 Retirar */}
            {hasConnectedOAuth && (
              <div className="glass-card overflow-hidden rounded-2xl">
                {campaignsLoading && filteredAdsItems.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 p-10 text-xs text-slate-300">
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                    Carregando anúncios e métricas das campanhas...
                  </div>
                ) : filteredAdsItems.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-400">
                    Nenhum anúncio ativo encontrado dentro das campanhas selecionadas neste período.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#334155] bg-slate-900/70 text-slate-400">
                          <th className="py-3 pl-4 pr-3 font-semibold">Anúncio &amp; Campanha</th>
                          <th className="px-3 py-3 text-right font-semibold">Investimento</th>
                          <th className="px-3 py-3 text-right font-semibold">Cliques</th>
                          <th className="px-3 py-3 text-right font-semibold">Vendas / Receita</th>
                          <th className="px-3 py-3 text-right font-semibold">ROAS / ACOS</th>
                          <th className="px-3 py-3 text-right font-semibold">TACOS Real</th>
                          <th className="py-3 pl-3 pr-4 text-right font-semibold">Decisão Automática</th>
                        </tr>
                      </thead>
                      <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                        {filteredAdsItems.map((ad) => {
                          const decBadge =
                            ad.decisao === 'Escalar'
                              ? {
                                  label: '📈 Escalar',
                                  cls: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300',
                                }
                              : ad.decisao === 'Migrar de Campanha'
                                ? {
                                    label: '🔄 Migrar de Campanha',
                                    cls: 'border-amber-500/45 bg-amber-500/15 text-amber-200',
                                  }
                                : {
                                    label: '🛑 Retirar da Campanha',
                                    cls: 'border-rose-500/45 bg-rose-500/15 text-rose-300',
                                  };
                          return (
                            <tr key={`${ad.campaignId}-${ad.itemId}`} className="hover:bg-slate-800/35">
                              <td className="max-w-sm py-3 pl-4 pr-3 font-sans">
                                <div className="flex items-start gap-2.5">
                                  <AdsThumbnail src={ad.thumbnail} alt={ad.titulo} sizeClass="h-11 w-11" />
                                  <div className="min-w-0 flex-1">
                                    <div className="line-clamp-2 font-semibold text-slate-100">
                                      {ad.titulo}
                                    </div>
                                    <div className="mt-0.5 text-[11px] text-slate-400">
                                      <span className="font-mono text-sky-300">{ad.sellerSku || ad.itemId}</span> ·{' '}
                                      <span>{ad.campaignName}</span>
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3 text-right font-semibold text-amber-300 whitespace-nowrap">
                                {formatBrl(ad.investimento)}
                              </td>
                              <td className="px-3 py-3 text-right text-sky-300 whitespace-nowrap">
                                {ad.cliques.toLocaleString('pt-BR')}
                              </td>
                              <td className="px-3 py-3 text-right whitespace-nowrap">
                                <div className="font-bold text-emerald-400">{ad.vendas} un.</div>
                                <div className="text-[11px] text-slate-400">
                                  {formatBrl(ad.receitaAds)}
                                </div>
                              </td>
                              <td className="px-3 py-3 text-right whitespace-nowrap">
                                <div className="font-bold text-slate-100">
                                  {ad.roasReal !== null ? `${ad.roasReal.toFixed(2)}x` : '—'}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  ACOS: {ad.acosReal !== null ? `${ad.acosReal.toFixed(1)}%` : '—'}
                                </div>
                              </td>
                              <td className="px-3 py-3 text-right font-semibold text-slate-200 whitespace-nowrap">
                                {ad.tacosReal !== null ? `${ad.tacosReal.toFixed(1)}%` : '—'}
                              </td>
                              <td className="py-3 pl-3 pr-4 text-right font-sans">
                                <span
                                  title={ad.motivoDecisao}
                                  className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${decBadge.cls}`}
                                >
                                  {decBadge.label}
                                </span>
                                <div className="mt-1 max-w-[210px] ml-auto truncate text-[10px] text-slate-400" title={ad.motivoDecisao}>
                                  {ad.motivoDecisao}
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

      {/* ================================================================= */}
      {/* SUB-ABA 2: ANÁLISE DE CONCORRÊNCIA & ADS (4 ENTRADAS)            */}
      {/* ================================================================= */}
      {subTab === 'concorrencia_ads' && (
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-100">
                Inteligência de Concorrência &amp; ROAS Aproximado (4 Entradas)
              </h2>
              <p className="text-xs text-slate-400">
                Analise o ROAS aproximado, ACOS sustentável e estratégia de
                campanha usando qualquer uma das 4 entradas abaixo (.com.br).
              </p>
            </div>

            {/* Seletor das 4 Entradas */}
            <div
              role="tablist"
              aria-label="Entradas de Análise de Concorrência Ads"
              className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4"
            >
              {(
                [
                  [
                    'competitor_listing',
                    '(a) Link Anúncio Concorrente',
                    Link2,
                  ],
                  ['store_catalog', '(b) Link Catálogo da Loja', Store],
                  ['search_page_url', '(c) Link Página de Pesquisa', Compass],
                  ['internal_search', '(d) Pesquisa Interna BR', Search],
                ] as const
              ).map(([modeId, label, Icon]) => {
                const active = compMode === modeId;
                return (
                  <button
                    key={modeId}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setCompMode(modeId);
                      setCompError('');
                    }}
                    className={`flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                      active
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => void handleAnalyzeCompetitorAds(e)}
              className="space-y-3"
            >
              {compMode !== 'internal_search' ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="relative">
                    <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="url"
                      value={compUrl}
                      onChange={(e) => setCompUrl(e.target.value)}
                      placeholder={
                        compMode === 'competitor_listing'
                          ? 'Cole a URL do anúncio concorrente: https://produto.mercadolivre.com.br/...'
                          : compMode === 'store_catalog'
                            ? 'Cole a URL do catálogo inteiro da loja: https://lista.mercadolivre.com.br/_CustId_...'
                            : 'Cole a URL da página de pesquisa: https://lista.mercadolivre.com.br/air-fryer-5l'
                      }
                      aria-label="URL brasileira para análise de ROAS"
                      className="min-h-[44px] w-full rounded-xl border border-[#334155] bg-slate-900/85 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={compLoading}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {compLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <TrendingUp className="h-4 w-4" />
                    )}
                    {compLoading ? 'Analisando...' : 'Calcular ROAS Aproximado'}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={compSearchQuery}
                        onChange={(e) => setCompSearchQuery(e.target.value)}
                        placeholder="Digite qualquer produto ou nicho no Brasil (ex: Fone Bluetooth, Ração 15kg, Air Fryer)..."
                        aria-label="Termo de pesquisa interna Ads"
                        className="min-h-[44px] w-full rounded-xl border border-[#334155] bg-slate-900/85 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={compLoading}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {compLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                      {compLoading ? 'Pesquisando...' : 'Analisar Mercado & ROAS'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {RADAR_PLATFORM_TABS.map((tab) => {
                      const active = compPlatform === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setCompPlatform(tab.id)}
                          className={`min-h-[34px] rounded-xl px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                            active
                              ? 'border border-sky-400 bg-sky-500/20 text-sky-300'
                              : 'border border-[#334155] bg-slate-900/70 text-slate-300 hover:text-white'
                          }`}
                        >
                          {tab.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {/* Filtro de Período + Botão Atualizar Informações Agora */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#334155]/70 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-slate-400">
                    Período de Vendas:
                  </span>
                  <div
                    role="group"
                    aria-label="Filtro de Período Concorrência Ads"
                    className="flex items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/75 p-1"
                  >
                    {ADS_PERIOD_OPTIONS.map((opt) => {
                      const active = compPeriod === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleChangePeriod(opt.id)}
                          className={`min-h-[30px] rounded-lg px-2.5 py-1 text-xs font-semibold transition whitespace-nowrap ${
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

                <button
                  type="button"
                  onClick={() => void runCompetitorAnalysis()}
                  disabled={compLoading}
                  data-testid="btn-refresh-ads-competitors"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/15 px-3.5 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${compLoading ? 'animate-spin' : ''}`}
                  />
                  {compLoading
                    ? 'Atualizando...'
                    : '🔄 Atualizar Informações Agora'}
                </button>
              </div>
            </form>

            {compError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
              >
                {compError}
              </div>
            )}
          </div>

          {!compSummary && !compLoading && (
            <div className="glass-card rounded-2xl p-10 text-center">
              <ShoppingBag className="mx-auto h-9 w-9 text-sky-400" />
              <h3 className="font-display mt-3 text-base font-bold text-slate-100">
                Auditoria de ROAS Aproximado dos Concorrentes
              </h3>
              <p className="mx-auto mt-1.5 max-w-xl text-xs text-slate-400">
                Escolha uma das 4 entradas acima (link de anúncio, catálogo
                inteiro da loja, link de busca ou pesquisa interna) para extrair
                preço atual, fotos reais, estoque, FULL, catálogo, comissão por
                categoria, lucro estimado e ROAS aproximado.
              </p>
            </div>
          )}

          {compSummary && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="glass-card rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
                    <span>Qtd. Estimada Vendida ({compPeriodLabel})</span>
                    <DataOriginBadge origin="estimativa" detail="Vendas & ROAS" />
                  </div>
                  <div className="font-tabular mt-2 text-2xl font-bold text-emerald-400">
                    {(compSummary.totalVendasEstimadas ?? 0).toLocaleString(
                      'pt-BR'
                    )}{' '}
                    un.
                  </div>
                  <div className="font-tabular mt-1 text-xs text-slate-400">
                    ROAS aprox. médio: ~{compSummary.roasAproximadoMedio.toFixed(1)}
                    x · ACOS {compSummary.acosAproximadoMedioPct.toFixed(1)}%
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-medium text-slate-400">
                    Vendas Brutas / Ticket Médio
                  </div>
                  <div className="font-tabular mt-2 text-2xl font-bold text-sky-300">
                    {formatBrl(compSummary.totalVendasBrutas ?? 0)}
                  </div>
                  <div className="font-tabular mt-1 text-xs text-slate-400">
                    Ticket médio: {formatBrl(compSummary.precoMedio)} ·{' '}
                    {compSummary.totalAnalisado} item(ns)
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-medium text-slate-400">
                    Lucro Estimado Líquido ({compPeriodLabel})
                  </div>
                  <div className="font-tabular mt-2 text-2xl font-bold text-amber-300">
                    {formatBrl(compSummary.totalLucroEstimado ?? 0)}
                  </div>
                  <div className="font-tabular mt-1 text-xs text-slate-400">
                    {compSummary.pctFull.toFixed(0)}% FULL · Catálogo:{' '}
                    {compSummary.pctCatalogo.toFixed(0)}%
                  </div>
                </div>

                <div className="glass-card rounded-2xl border border-sky-500/35 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-sky-300">
                    <span>Estratégia de Campanha</span>
                    <div className="flex items-center gap-2">
                      <DataOriginBadge origin={compOrigin} />
                      {compUpdatedAtBr && (
                        <span className="font-tabular text-[11px] text-slate-400">
                          {compUpdatedAtBr}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {compSummary.estrategiaGeral}
                  </p>
                </div>
              </div>

              <div className="glass-card overflow-x-auto rounded-2xl p-3">
                <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#334155] text-slate-400">
                      <th className="px-3 py-2.5 font-semibold">
                        Anúncio, Categoria &amp; Tarifa
                      </th>
                      <th className="px-3 py-2.5 text-right font-semibold">
                        Preço / Ticket
                      </th>
                      <th className="px-3 py-2.5 font-semibold">
                        Logística, Fotos &amp; Estoque
                      </th>
                      <th className="px-3 py-2.5 text-right font-semibold">
                        Qtd. Vendida ({compPeriodLabel})
                      </th>
                      <th className="px-3 py-2.5 text-right font-semibold">
                        Bruto / Lucro Est.
                      </th>
                      <th className="px-3 py-2.5 text-right font-semibold">
                        ROAS / ACOS Est.
                      </th>
                      <th className="px-3 py-2.5 font-semibold">
                        Escala &amp; Estratégia Ads
                      </th>
                      {onToggleFavorite && (
                        <th className="px-3 py-2.5 text-right font-semibold">
                          Favorito
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                    {compItems.map((it) => {
                      const normUrl = normalizeFavoriteListingUrl(it.url);
                      const isFav = Boolean(normUrl && favoriteUrls?.has(normUrl));
                      const isBusy = Boolean(
                        normUrl && favoriteBusyUrl && favoriteBusyUrl === normUrl
                      );
                      return (
                        <tr key={it.id} className="hover:bg-slate-800/35">
                          <td className="max-w-xs px-3 py-3 font-sans">
                            <a
                              href={it.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="line-clamp-2 font-semibold text-slate-100 hover:text-sky-300 hover:underline"
                            >
                              {it.titulo}
                            </a>
                            <div className="mt-0.5 text-[11px] text-slate-400">
                              {it.vendedor} · {it.marketplace}
                            </div>
                            <div className="mt-0.5 text-[11px] text-sky-300/90">
                              {it.categoria || 'Geral Brasil'} ·{' '}
                              {it.tipoAnuncio || 'Clássico'} (
                              {(it.comissaoPct ?? 12).toFixed(1)}%
                              {(it.taxaFixa ?? 0) > 0
                                ? ` + ${formatBrl(it.taxaFixa ?? 0)}`
                                : ''}
                              )
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right">
                            <div className="font-bold text-sky-300">
                              {formatBrl(it.preco)}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Ticket: {formatBrl(it.ticketMedio ?? it.preco)}
                            </div>
                          </td>
                          <td className="px-3 py-3 font-sans text-slate-300">
                            <div>
                              {it.full ? 'FULL' : 'Normal'} · Catálogo:{' '}
                              <strong className="text-slate-100">
                                {it.catalogo ? 'Sim' : 'Não'}
                              </strong>
                            </div>
                            <div className="font-tabular mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                              <span className="inline-flex items-center gap-1">
                                <Camera className="h-3 w-3 text-sky-400" />
                                {it.qtdFotos ?? 4} fotos
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Package className="h-3 w-3 text-slate-400" />
                                Est.: {it.estoqueEstimado ?? 18} un.
                              </span>
                            </div>
                            <div className="font-tabular mt-0.5 text-[11px] text-slate-400">
                              Envio {(it.pesoVolumetricoKg ?? 1).toFixed(1)}kg:{' '}
                              {formatBrl(it.custoEnvioEstimado ?? 0)}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right">
                            <div className="font-bold text-emerald-400">
                              {it.vendasEstimadas.toLocaleString('pt-BR')} un.
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {(it.visitasEstimadas ?? 0).toLocaleString('pt-BR')}{' '}
                              vis. · {(it.taxaConversaoPct ?? 3.2).toFixed(1)}%
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right">
                            <div className="font-semibold text-slate-100">
                              {formatBrl(
                                it.vendasBrutas ?? it.vendasEstimadas * it.preco
                              )}
                            </div>
                            <div className="text-[11px] font-semibold text-amber-300">
                              Lucro: {formatBrl(it.lucroEstimado ?? 0)}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right">
                            <div className="font-bold text-emerald-400">
                              ~{it.roasAproximado.toFixed(1)}x
                            </div>
                            <div className="text-[11px] text-amber-300">
                              ACOS: {it.acosAproximadoPct.toFixed(1)}%
                            </div>
                          </td>
                          <td className="max-w-xs px-3 py-3 font-sans">
                            <span
                              className={`font-semibold ${
                                it.nivelEscalaAds === 'Agressivo'
                                  ? 'text-emerald-400'
                                  : it.nivelEscalaAds === 'Equilibrado'
                                    ? 'text-sky-300'
                                    : 'text-slate-400'
                              }`}
                            >
                              {it.nivelEscalaAds}
                            </span>
                            <div className="mt-0.5 text-[11px] text-slate-400">
                              {it.estrategiaCampanha}
                            </div>
                          </td>
                          {onToggleFavorite && (
                            <td className="px-3 py-3 text-right font-sans">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void onToggleFavorite({
                                    titulo: it.titulo,
                                    url: it.url,
                                    marketplace: it.marketplace,
                                    vendedor: it.vendedor,
                                    preco: it.preco,
                                    qtdFotos: it.qtdFotos,
                                    nota: it.nota,
                                    full: it.full,
                                    catalogo: it.catalogo,
                                  })
                                }
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition whitespace-nowrap ${
                                  isFav
                                    ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                                    : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:border-amber-400/60'
                                }`}
                              >
                                <Star
                                  className={`h-3 w-3 ${
                                    isFav ? 'fill-amber-300 text-amber-300' : ''
                                  }`}
                                />
                                {isFav ? 'Salvo' : 'Favoritar'}
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {compGroundingUrls.length > 0 && (
                <div className="glass-card rounded-2xl p-4 text-xs">
                  <div className="font-semibold text-slate-300">
                    Referências verificadas (.com.br):
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-3">
                    {compGroundingUrls.slice(0, 6).map((u) => (
                      <a
                        key={u}
                        href={u}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="max-w-xs truncate text-sky-300 underline decoration-sky-500/40"
                      >
                        {u}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
