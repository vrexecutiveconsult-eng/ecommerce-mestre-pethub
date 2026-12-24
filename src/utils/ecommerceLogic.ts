import {
  mapPeriodToWindowField,
  type MlAdsCampanhaItemPerformance,
  type MlAdsExecutiveComparison,
  type MlAdsPeriodAggregateMetrics,
  type MlAdsRoiRealBreakdown,
  type MlGroupedPromotionItem,
  type MlItemRealMetrics,
  type MlListingModalityKey,
  type MlMetricsPeriodWindowAlias,
  type MlModalityVariantEntry,
  type MlNetProceedsDetails,
  type MlProductModalityGroup,
  type MlPromocaoRealItem,
  type MlPromotionCanonicalStatus,
  type MlPromotionModalityCode,
  type MlPromotionStatusCategory,
  type MlPromotionsQueryError,
  type MlSellerShippingClassification,
} from '../types/mlMetrics';

export type ModuleId =
  | 'resumo'
  | 'concorrentes'
  | 'varredura'
  | 'gestao'
  | 'ads'
  | 'batalha'
  | 'pico'
  | 'comparativo'
  | 'radar'
  | 'calculadora'
  | 'fabrica'
  | 'resgate'
  | 'ranking'
  | 'estoque_lucro'
  | 'mapeamento_estoque'
  | 'precificar'
  | 'tendencias'
  | 'consultor'
  | 'notificacoes'
  | 'relatorios_loja';

export type TrendDirection = 'up' | 'stable' | 'down';

export type ScalabilityLevel = 'Muito Escalável' | 'Média' | 'Não Escalável';

export interface RankingSeedCompetitor {
  id: string;
  lojaConcorrente: string;
  marketplace: MarketplaceName;
  titulo: string;
  url: string;
  preco: number;
  estoqueAtual: number;
  vendasPeriodo: number;
  full: boolean;
  catalogo: boolean;
  nota: number;
  qtdFotos?: number;
  categoria?: string;
  tipoAnuncio?: 'Clássico' | 'Premium';
  freteGratis?: boolean;
  parcelamento?: string;
  sparklineSeries: number[];
}

export interface RankingEntry {
  id: string;
  posicao: number;
  lojaConcorrente: string;
  marketplace: MarketplaceName;
  titulo: string;
  url: string;
  preco: number;
  estoqueAtual: number;
  vendasPeriodo: number;
  faturamentoEstimado: number;
  full: boolean;
  catalogo: boolean;
  nota: number;
  tendencia: TrendDirection;
  escalabilidade: ScalabilityLevel;
  sparklineSeries: number[];
  matchedMyListing: MonitoredListing | null;
  similarityPct: number;
  battleScore: number | null;
}

export type MarketplaceName =
  | 'Mercado Livre'
  | 'Amazon'
  | 'Shopee'
  | 'Magalu'
  | 'Petz'
  | 'Cobasi';

export type Platform2026 =
  | 'Mercado Livre Clássico (12%)'
  | 'Mercado Livre Premium (17%)'
  | 'Shopee CNPJ'
  | 'Shopee CPF'
  | 'Magalu';

export interface MonitoredListing {
  id: string;
  tipo: 'Meu Anuncio' | 'Concorrente';
  grupoProduto: string;
  marketplace: MarketplaceName;
  url: string;
  titulo: string;
  preco: number;
  estoqueAtual: number;
  vendasHoje: number;
  horarioPico: string;
  full: boolean;
  catalogo: boolean;
  nota: number;
  meuCusto: number;
  impostoPct: number;
  comissaoPct: number;
  taxaFixa: number;
  freteEstimado: number;
  vendasPorHora: number[]; // 24 posições (00h..23h)
  sheetRow?: number;
  qtdFotos?: number;
  categoria?: string;
  vendas30d?: number;
  tipoAnuncio?: 'Clássico' | 'Premium';
  freteGratis?: boolean;
  parcelamento?: string;
  vendedor?: string;
  contaId?: string;
  sellerSku?: string;
  originalPrice?: number;
  precoPromocional?: number;
  promocaoStatus?: string;
  promocaoNome?: string;
  descontoPct?: number;
  origemTabela?: 'config' | 'catalogo_loja';
  custo_real?: number | null;
  margem_real?: number | null;
  lucro_liquido?: number | null;
  status_custo?: 'Com Custo' | 'Sem Custo';
  acos_ideal?: number | null;
  roas_objetivo?: number | null;
  listingTypeId?: string;
  categoryId?: string;
  catalogProductId?: string;
  thumbnail?: string;
  mappedSku?: string;
  tarifaFonte?:
    | 'promotion_net_proceeds'
    | 'order_sale_fee'
    | 'user_listing_prices'
    | 'listing_prices'
    | 'fallback';
}

export interface PricingDefaults {
  comissaoPct: number;
  taxaFixa: number;
  marketplace: MarketplaceName;
}

export interface PricingBreakdown {
  comissaoRs: number;
  impostoRs: number;
  lucroLiquido: number;
  margemPct: number;
  roiPct: number;
  precoEquilibrio: number;
}

export interface ExecutiveKpis {
  faturamentoHoje: number;
  lucroLiquido: number;
  margemMediaPct: number;
  ticketMedio: number;
  totalVendas: number;
  vendasConcorrentes: number;
}

export interface HourlyPoint {
  hora: string;
  meuAnuncio: number;
  concorrente: number;
}

export interface ComparativeRow {
  grupoProduto: string;
  marketplace: MarketplaceName;
  meuListingId?: string;
  meuPreco: number;
  concPreco: number;
  meuEstoque: number;
  concEstoque: number;
  vendasMeu: number;
  vendasConc: number;
  horarioPico: string;
  meuFull: boolean;
  concFull: boolean;
  meuCatalogo: boolean;
  concCatalogo: boolean;
  alertaTexto: string;
  alertaNivel: 'oportunidade' | 'atencao' | 'critico' | 'estavel';
  meuCusto?: number;
  margemMeuPct?: number | null;
  customMinPrice?: number | null;
  customMaxPrice?: number | null;
  customCriticalStock?: number | null;
  hasCustomRule?: boolean;
}

export interface MonitoringPreferences {
  ativoGeral: boolean;
  limiteEstoqueBaixo: number;
  diferencaPrecoAlertaPct: number;
  limiteVendaPico: number;
  margemMinimaAlertaPct?: number;
  alertaMargemMinima?: boolean;
  alertaEstoqueBaixo: boolean;
  alertaDiferencaPreco: boolean;
  alertaVendaPico: boolean;
  alertaCatalogoFull: boolean;
}

export const MONITORING_PREFS_STORAGE_KEY =
  'petpulse_monitoring_preferences_v1';

export const DEFAULT_MONITORING_PREFERENCES: MonitoringPreferences = {
  ativoGeral: true,
  limiteEstoqueBaixo: 5,
  diferencaPrecoAlertaPct: 5,
  limiteVendaPico: 20,
  margemMinimaAlertaPct: 12,
  alertaMargemMinima: false,
  alertaEstoqueBaixo: true,
  alertaDiferencaPreco: true,
  alertaVendaPico: true,
  alertaCatalogoFull: true,
};

export function sanitizeMonitoringPreferences(
  raw?: Partial<MonitoringPreferences> | null
): MonitoringPreferences {
  const toNonNegInt = (value: unknown, fallback: number, min = 0): number => {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.round(n));
  };
  const toPositiveFloat = (
    value: unknown,
    fallback: number,
    min = 1
  ): number => {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Number(Math.max(min, n).toFixed(1));
  };

  return {
    ativoGeral:
      typeof raw?.ativoGeral === 'boolean'
        ? raw.ativoGeral
        : DEFAULT_MONITORING_PREFERENCES.ativoGeral,
    limiteEstoqueBaixo: toNonNegInt(
      raw?.limiteEstoqueBaixo,
      DEFAULT_MONITORING_PREFERENCES.limiteEstoqueBaixo,
      0
    ),
    diferencaPrecoAlertaPct: toPositiveFloat(
      raw?.diferencaPrecoAlertaPct,
      DEFAULT_MONITORING_PREFERENCES.diferencaPrecoAlertaPct,
      1
    ),
    limiteVendaPico: toNonNegInt(
      raw?.limiteVendaPico,
      DEFAULT_MONITORING_PREFERENCES.limiteVendaPico,
      1
    ),
    margemMinimaAlertaPct: toPositiveFloat(
      raw?.margemMinimaAlertaPct,
      DEFAULT_MONITORING_PREFERENCES.margemMinimaAlertaPct ?? 12,
      0
    ),
    alertaMargemMinima:
      typeof raw?.alertaMargemMinima === 'boolean'
        ? raw.alertaMargemMinima
        : DEFAULT_MONITORING_PREFERENCES.alertaMargemMinima,
    alertaEstoqueBaixo:
      typeof raw?.alertaEstoqueBaixo === 'boolean'
        ? raw.alertaEstoqueBaixo
        : DEFAULT_MONITORING_PREFERENCES.alertaEstoqueBaixo,
    alertaDiferencaPreco:
      typeof raw?.alertaDiferencaPreco === 'boolean'
        ? raw.alertaDiferencaPreco
        : DEFAULT_MONITORING_PREFERENCES.alertaDiferencaPreco,
    alertaVendaPico:
      typeof raw?.alertaVendaPico === 'boolean'
        ? raw.alertaVendaPico
        : DEFAULT_MONITORING_PREFERENCES.alertaVendaPico,
    alertaCatalogoFull:
      typeof raw?.alertaCatalogoFull === 'boolean'
        ? raw.alertaCatalogoFull
        : DEFAULT_MONITORING_PREFERENCES.alertaCatalogoFull,
  };
}

export function loadMonitoringPreferences(): MonitoringPreferences {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_MONITORING_PREFERENCES };
    }
    const raw = window.localStorage.getItem(MONITORING_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MONITORING_PREFERENCES };
    return sanitizeMonitoringPreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_MONITORING_PREFERENCES };
  }
}

export function saveMonitoringPreferences(
  prefs: MonitoringPreferences
): MonitoringPreferences {
  const sanitized = sanitizeMonitoringPreferences(prefs);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        MONITORING_PREFS_STORAGE_KEY,
        JSON.stringify(sanitized)
      );
    }
  } catch {
    // Fallback silencioso quando localStorage está indisponível
  }
  return sanitized;
}

export const BRAZIL_ALLOWED_MARKETPLACE_HOSTS = [
  'mercadolivre.com.br',
  'shopee.com.br',
  'magazineluiza.com.br',
] as const;

export const BRAZIL_HTTP_HEADERS: Readonly<Record<string, string>> = {
  'Accept-Language': 'pt-BR,pt;q=0.9',
  'X-Country': 'BR',
};

export const BRAZIL_AI_SYSTEM_INSTRUCTION =
  'Pesquise e considere EXCLUSIVAMENTE o mercado brasileiro (Brasil, idioma pt-BR, moeda BRL R$, marketplaces Mercado Livre Brasil, Shopee Brasil e Magalu Brasil), abrangendo qualquer categoria ou nicho de produto digitado pelo usuário. Ignore totalmente resultados de outros países.';

export function isAllowedBrazilMarketplaceUrl(rawUrl: string): boolean {
  const clean = rawUrl.trim();
  if (!clean) return false;

  let parsed: URL;
  try {
    parsed = new URL(clean);
  } catch {
    return false;
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== 'http:' && protocol !== 'https:') {
    return false;
  }

  const host = parsed.hostname.toLowerCase().replace(/\.+$/, '');
  if (!host) return false;

  if (host === 'api.mercadolibre.com') {
    const upperPath = parsed.pathname.toUpperCase();
    return (
      upperPath.startsWith('/SITES/MLB') ||
      upperPath.startsWith('/REVIEWS/ITEM/MLB')
    );
  }

  return BRAZIL_ALLOWED_MARKETPLACE_HOSTS.some(
    (domain) => host === domain || host.endsWith(`.${domain}`)
  );
}

export function extractMlbItemIdFromUrl(rawUrl: string): string | null {
  if (!isAllowedBrazilMarketplaceUrl(rawUrl)) return null;
  const upper = rawUrl.trim().toUpperCase();
  const hyphenMatch = upper.match(/MLB-(\d{6,14})/);
  if (hyphenMatch) return `MLB${hyphenMatch[1]}`;
  const compactMatch = upper.match(/\b(MLB\d{6,14})\b/);
  if (compactMatch) return compactMatch[1];
  return null;
}

export function extractJsonBlockFromText(rawText: string): unknown {
  const cleaned = String(rawText || '')
    .replace(/```json/gi, '```')
    .replace(/```/g, '')
    .trim();
  if (!cleaned) return null;

  const trimmedStart = cleaned.trimStart();
  if (trimmedStart.startsWith('<')) {
    return null;
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    const matched = cleaned.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (!matched) return null;
    try {
      return JSON.parse(matched[0]);
    } catch {
      return null;
    }
  }
}

export interface SafeFetchJsonResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
  aborted?: boolean;
}

export async function safeFetchJson<T = Record<string, unknown>>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<SafeFetchJsonResult<T>> {
  try {
    const resp = await fetch(input, init);
    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    const rawBody = await resp.text();
    const trimmedBody = rawBody.trimStart();

    if (
      trimmedBody.startsWith('<') ||
      (contentType.includes('text/html') && !trimmedBody.startsWith('{') && !trimmedBody.startsWith('['))
    ) {
      return {
        ok: false,
        status: resp.status,
        data: null,
        error:
          'O servidor retornou HTML inesperado em vez de JSON. Verifique se a API do backend está ativa no ambiente.',
      };
    }

    const parsed = extractJsonBlockFromText(rawBody) as (T & { error?: unknown }) | null;
    if (!resp.ok) {
      const apiError =
        parsed && typeof parsed === 'object' && typeof parsed.error === 'string'
          ? parsed.error
          : `Falha na requisição (HTTP ${resp.status}).`;
      return {
        ok: false,
        status: resp.status,
        data: parsed,
        error: apiError,
      };
    }

    if (parsed === null && rawBody.trim().length > 0) {
      return {
        ok: false,
        status: resp.status,
        data: null,
        error: 'Resposta inválida do servidor: não foi possível extrair JSON válido.',
      };
    }

    return {
      ok: true,
      status: resp.status,
      data: parsed,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        status: 0,
        data: null,
        aborted: true,
      };
    }
    return {
      ok: false,
      status: 0,
      data: null,
      error:
        err instanceof Error && err.message
          ? `Erro de rede: ${err.message}`
          : 'Erro de comunicação com o servidor. Tente novamente.',
    };
  }
}

export function detectBrazilMarketplaceFromUrl(
  rawUrl: string
): MarketplaceName | null {
  if (!isAllowedBrazilMarketplaceUrl(rawUrl)) return null;
  const host = new URL(rawUrl.trim()).hostname.toLowerCase();
  if (
    host === 'mercadolivre.com.br' ||
    host.endsWith('.mercadolivre.com.br') ||
    host === 'api.mercadolibre.com'
  ) {
    return 'Mercado Livre';
  }
  if (host === 'shopee.com.br' || host.endsWith('.shopee.com.br')) {
    return 'Shopee';
  }
  if (
    host === 'magazineluiza.com.br' ||
    host.endsWith('.magazineluiza.com.br')
  ) {
    return 'Magalu';
  }
  return null;
}

export function createBrazilRequestInit(init: RequestInit = {}): RequestInit {
  return {
    ...init,
    headers: {
      ...(init.headers as Record<string, string> | undefined),
      ...BRAZIL_HTTP_HEADERS,
    },
  };
}

export function formatBrl(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isFinite(value) ? value : 0);
}

export function computePlatformDefaults2026(
  plataforma: Platform2026,
  precoVenda: number
): PricingDefaults {
  switch (plataforma) {
    case 'Mercado Livre Clássico (12%)':
      return {
        comissaoPct: 12,
        taxaFixa: precoVenda > 0 && precoVenda < 79 ? 6 : 0,
        marketplace: 'Mercado Livre',
      };
    case 'Mercado Livre Premium (17%)':
      return {
        comissaoPct: 17,
        taxaFixa: precoVenda > 0 && precoVenda < 79 ? 6 : 0,
        marketplace: 'Mercado Livre',
      };
    case 'Shopee CNPJ': {
      if (precoVenda <= 79.99) {
        return { comissaoPct: 20, taxaFixa: 4.5, marketplace: 'Shopee' };
      }
      const taxaBase =
        precoVenda < 100 ? 16 : precoVenda < 200 ? 20 : 26;
      return { comissaoPct: 14, taxaFixa: taxaBase, marketplace: 'Shopee' };
    }
    case 'Shopee CPF': {
      if (precoVenda <= 79.99) {
        return { comissaoPct: 20, taxaFixa: 7.5, marketplace: 'Shopee' };
      }
      const taxaBase =
        precoVenda < 100 ? 16 : precoVenda < 200 ? 20 : 26;
      return {
        comissaoPct: 14,
        taxaFixa: taxaBase + 3,
        marketplace: 'Shopee',
      };
    }
    case 'Magalu':
      return { comissaoPct: 18, taxaFixa: 5, marketplace: 'Magalu' };
  }
}

export function calculatePricingBreakdown(params: {
  precoVenda: number;
  meuCusto: number;
  impostoPct: number;
  comissaoPct: number;
  taxaFixa: number;
  freteEstimado: number;
}): PricingBreakdown {
  const {
    precoVenda,
    meuCusto,
    impostoPct,
    comissaoPct,
    taxaFixa,
    freteEstimado,
  } = params;

  const comissaoRs = precoVenda * (comissaoPct / 100);
  const impostoRs = precoVenda * (impostoPct / 100);
  const lucroLiquido =
    precoVenda - meuCusto - impostoRs - comissaoRs - taxaFixa - freteEstimado;
  const margemPct = precoVenda > 0 ? (lucroLiquido / precoVenda) * 100 : 0;
  const roiPct = meuCusto > 0 ? (lucroLiquido / meuCusto) * 100 : 0;

  const denom = 1 - (impostoPct + comissaoPct) / 100;
  const precoEquilibrio =
    denom > 0 ? (meuCusto + taxaFixa + freteEstimado) / denom : 0;

  return {
    comissaoRs: Number(comissaoRs.toFixed(2)),
    impostoRs: Number(impostoRs.toFixed(2)),
    lucroLiquido: Number(lucroLiquido.toFixed(2)),
    margemPct: Number(margemPct.toFixed(2)),
    roiPct: Number(roiPct.toFixed(2)),
    precoEquilibrio: Number(precoEquilibrio.toFixed(2)),
  };
}

export function calculateKpis(
  listings: MonitoredListing[],
  grupoFiltro: string = 'Todos'
): ExecutiveKpis {
  const filtered =
    grupoFiltro === 'Todos'
      ? listings
      : listings.filter((item) => item.grupoProduto === grupoFiltro);

  const meus = filtered.filter((item) => item.tipo === 'Meu Anuncio');
  const conc = filtered.filter((item) => item.tipo === 'Concorrente');

  let faturamentoHoje = 0;
  let faturamentoComCusto = 0;
  let lucroLiquido = 0;
  let totalVendas = 0;

  for (const item of meus) {
    const vendas = item.vendasHoje;
    const fatItem = vendas * item.preco;
    faturamentoHoje += fatItem;
    totalVendas += vendas;
    if (item.meuCusto > 0) {
      const breakdown = calculatePricingBreakdown({
        precoVenda: item.preco,
        meuCusto: item.meuCusto,
        impostoPct: item.impostoPct,
        comissaoPct: item.comissaoPct,
        taxaFixa: item.taxaFixa,
        freteEstimado: item.freteEstimado,
      });
      faturamentoComCusto += fatItem;
      lucroLiquido += vendas * breakdown.lucroLiquido;
    }
  }

  const vendasConcorrentes = conc.reduce(
    (acc, item) => acc + item.vendasHoje,
    0
  );
  const ticketMedio = totalVendas > 0 ? faturamentoHoje / totalVendas : 0;
  const margemMediaPct =
    faturamentoComCusto > 0 ? (lucroLiquido / faturamentoComCusto) * 100 : 0;

  return {
    faturamentoHoje: Number(faturamentoHoje.toFixed(2)),
    lucroLiquido: Number(lucroLiquido.toFixed(2)),
    margemMediaPct: Number(margemMediaPct.toFixed(1)),
    ticketMedio: Number(ticketMedio.toFixed(2)),
    totalVendas,
    vendasConcorrentes,
  };
}

export function buildHourlyBattleSeries(
  listings: MonitoredListing[],
  grupoFiltro: string = 'Todos'
): HourlyPoint[] {
  const filtered =
    grupoFiltro === 'Todos'
      ? listings
      : listings.filter((item) => item.grupoProduto === grupoFiltro);

  return Array.from({ length: 24 }, (_, hour) => {
    let meuAnuncio = 0;
    let concorrente = 0;
    for (const item of filtered) {
      const qty = item.vendasPorHora[hour] ?? 0;
      if (item.tipo === 'Meu Anuncio') {
        meuAnuncio += qty;
      } else {
        concorrente += qty;
      }
    }
    return {
      hora: `${String(hour).padStart(2, '0')}h`,
      meuAnuncio,
      concorrente,
    };
  });
}

export function buildComparativeRows(
  listings: MonitoredListing[],
  preferences: MonitoringPreferences = DEFAULT_MONITORING_PREFERENCES,
  priceBandRules?: Record<string, PriceBandRule>
): ComparativeRow[] {
  const prefs = sanitizeMonitoringPreferences(preferences);
  const grupos = Array.from(
    new Set(listings.map((item) => item.grupoProduto))
  ).sort();

  return grupos.map((grupo) => {
    const groupItems = listings.filter((i) => i.grupoProduto === grupo);
    const meu = groupItems.find((i) => i.tipo === 'Meu Anuncio');
    const concList = groupItems.filter((i) => i.tipo === 'Concorrente');
    const conc =
      concList.sort((a, b) => a.preco - b.preco)[0] ?? concList[0];

    const meuPreco = meu?.preco ?? 0;
    const concPreco = conc?.preco ?? 0;
    const meuEstoque = meu?.estoqueAtual ?? 0;
    const concEstoque = concList.reduce((acc, i) => acc + i.estoqueAtual, 0);
    const vendasMeu = meu?.vendasHoje ?? 0;
    const vendasConc = concList.reduce((acc, i) => acc + i.vendasHoje, 0);

    const rawRule =
      priceBandRules &&
      ((meu?.id && priceBandRules[meu.id]) ||
        (conc?.id && priceBandRules[conc.id]) ||
        groupItems.map((gi) => priceBandRules[gi.id]).find(Boolean));
    const customRule = rawRule
      ? sanitizePriceBandRule(rawRule.listingId, rawRule)
      : null;
    const activeCustomRule =
      customRule && customRule.enabled ? customRule : null;

    const effectiveStockLimit =
      activeCustomRule?.criticalStock !== null &&
      activeCustomRule?.criticalStock !== undefined
        ? activeCustomRule.criticalStock
        : prefs.limiteEstoqueBaixo;

    let margemMeuPct: number | null = null;
    if (meu && meu.meuCusto > 0 && meuPreco > 0) {
      const brk = calculatePricingBreakdown({
        precoVenda: meuPreco,
        meuCusto: meu.meuCusto,
        impostoPct: meu.impostoPct,
        comissaoPct: meu.comissaoPct > 0 ? meu.comissaoPct : 12,
        taxaFixa: meu.taxaFixa ?? (meuPreco < 79 ? 6 : 0),
        freteEstimado: meu.freteEstimado ?? (meuPreco >= 79 ? 18.5 : 0),
      });
      margemMeuPct = brk.margemPct;
    }

    let alertaTexto = 'Equilíbrio competitivo';
    let alertaNivel: ComparativeRow['alertaNivel'] = 'estavel';

    if (!prefs.ativoGeral) {
      alertaTexto = 'Alertas pausados nas preferências';
      alertaNivel = 'estavel';
    } else if (
      activeCustomRule &&
      activeCustomRule.minPrice !== null &&
      conc &&
      concPreco > 0 &&
      concPreco < activeCustomRule.minPrice
    ) {
      alertaTexto = `Concorrente (${formatBrl(concPreco)}) abaixo do seu limite mín. (${formatBrl(activeCustomRule.minPrice)})`;
      alertaNivel = 'critico';
    } else if (
      activeCustomRule &&
      activeCustomRule.maxPrice !== null &&
      conc &&
      concPreco > activeCustomRule.maxPrice
    ) {
      alertaTexto = `Concorrente (${formatBrl(concPreco)}) acima do limite máx. (${formatBrl(activeCustomRule.maxPrice)}) — oportunidade`;
      alertaNivel = 'oportunidade';
    } else if (
      activeCustomRule &&
      activeCustomRule.minPrice !== null &&
      meu &&
      meuPreco > 0 &&
      meuPreco < activeCustomRule.minPrice
    ) {
      alertaTexto = `Seu preço (${formatBrl(meuPreco)}) abaixo do limite mín. (${formatBrl(activeCustomRule.minPrice)})`;
      alertaNivel = 'atencao';
    } else if (
      activeCustomRule &&
      activeCustomRule.maxPrice !== null &&
      meu &&
      meuPreco > activeCustomRule.maxPrice
    ) {
      alertaTexto = `Seu preço (${formatBrl(meuPreco)}) acima do limite máx. (${formatBrl(activeCustomRule.maxPrice)})`;
      alertaNivel = 'atencao';
    } else if (prefs.alertaEstoqueBaixo && conc && concEstoque === 0) {
      alertaTexto = 'Concorrente zerou estoque — oportunidade de subir preço';
      alertaNivel = 'oportunidade';
    } else if (prefs.alertaEstoqueBaixo && meu && meuEstoque === 0) {
      alertaTexto = 'Seu estoque zerou — reposição urgente';
      alertaNivel = 'critico';
    } else if (prefs.alertaCatalogoFull && conc && conc.full && meu && !meu.full) {
      alertaTexto = 'Concorrente no FULL e você fora do FULL';
      alertaNivel = 'critico';
    } else if (
      (prefs.alertaEstoqueBaixo || activeCustomRule?.criticalStock != null) &&
      meu &&
      meuEstoque > 0 &&
      meuEstoque <= effectiveStockLimit
    ) {
      alertaTexto = `Estoque baixo (${meuEstoque} un. ≤ limite ${effectiveStockLimit})`;
      alertaNivel = 'atencao';
    } else if (
      (prefs.alertaEstoqueBaixo || activeCustomRule?.criticalStock != null) &&
      conc &&
      concEstoque > 0 &&
      concEstoque <= effectiveStockLimit
    ) {
      alertaTexto = `Concorrente com estoque baixo (${concEstoque} un.) — oportunidade`;
      alertaNivel = 'oportunidade';
    } else if (
      prefs.alertaCatalogoFull &&
      conc &&
      conc.catalogo &&
      meu &&
      !meu.catalogo
    ) {
      alertaTexto = 'Concorrente no Catálogo e você fora do Catálogo';
      alertaNivel = 'atencao';
    } else if (
      prefs.alertaMargemMinima &&
      margemMeuPct !== null &&
      margemMeuPct < (prefs.margemMinimaAlertaPct ?? 12)
    ) {
      alertaTexto = `Margem atual (${margemMeuPct.toFixed(1)}%) abaixo do limite (${(prefs.margemMinimaAlertaPct ?? 12).toFixed(1)}%)`;
      alertaNivel = 'atencao';
    } else if (
      prefs.alertaDiferencaPreco &&
      meuPreco > 0 &&
      concPreco > 0
    ) {
      const diffPct = ((meuPreco - concPreco) / concPreco) * 100;
      if (diffPct > prefs.diferencaPrecoAlertaPct) {
        alertaTexto = `Seu preço ${diffPct.toFixed(1)}% acima do concorrente`;
        alertaNivel = 'atencao';
      } else if (diffPct < -prefs.diferencaPrecoAlertaPct) {
        alertaTexto = `Vantagem de preço (${diffPct.toFixed(1)}%)`;
        alertaNivel = 'oportunidade';
      } else if (prefs.alertaVendaPico && conc && vendasConc >= prefs.limiteVendaPico) {
        alertaTexto = `Concorrente em pico de vendas (${vendasConc} un.)`;
        alertaNivel = 'atencao';
      }
    } else if (prefs.alertaVendaPico && conc && vendasConc >= prefs.limiteVendaPico) {
      alertaTexto = `Concorrente em pico de vendas (${vendasConc} un.)`;
      alertaNivel = 'atencao';
    }

    return {
      grupoProduto: grupo,
      marketplace: meu?.marketplace ?? conc?.marketplace ?? 'Mercado Livre',
      meuListingId: meu?.id,
      meuPreco,
      concPreco,
      meuEstoque,
      concEstoque,
      vendasMeu,
      vendasConc,
      horarioPico: meu?.horarioPico ?? conc?.horarioPico ?? '—',
      meuFull: meu?.full ?? false,
      concFull: conc?.full ?? false,
      meuCatalogo: meu?.catalogo ?? false,
      concCatalogo: conc?.catalogo ?? false,
      alertaTexto,
      alertaNivel,
      meuCusto: meu?.meuCusto ?? 0,
      margemMeuPct,
      customMinPrice: activeCustomRule?.minPrice ?? null,
      customMaxPrice: activeCustomRule?.maxPrice ?? null,
      customCriticalStock: activeCustomRule?.criticalStock ?? null,
      hasCustomRule: Boolean(
        activeCustomRule &&
          (activeCustomRule.minPrice !== null ||
            activeCustomRule.maxPrice !== null ||
            activeCustomRule.criticalStock !== null)
      ),
    };
  });
}

export function generateSeoTitles(
  produto: string,
  marca: string,
  beneficioChave: string
): string[] {
  const base = produto.trim() || 'Produto Brasil';
  const brand = marca.trim();
  const benefit = beneficioChave.trim() || 'Alta Qualidade';

  const candidates = [
    `${base} ${brand} ${benefit}`.trim(),
    `${base} Original ${brand} Envio Imediato`.trim(),
    `${base} ${benefit} Pronta Entrega BR`.trim(),
    `${base} ${brand} Uso Diário Nota Fiscal`.trim(),
    `${base} Premium ${benefit} Garantia Brasil`.trim(),
  ];

  return candidates.map((title) => {
    const clean = title.replace(/\s+/g, ' ').trim();
    if (clean.length <= 60) return clean;
    const sliced = clean.slice(0, 60);
    const lastSpace = sliced.lastIndexOf(' ');
    return (lastSpace > 30 ? sliced.slice(0, lastSpace) : sliced).trim();
  });
}

export function analyzeListingDiagnostic(params: {
  titulo: string;
  preco: number;
  fotos: number;
  visitas30d: number;
  vendas30d: number;
}): {
  taxaConversao: number;
  gargalo: 'Tráfego' | 'Conversão' | 'Equilibrado';
  resumo: string;
  acoes: string[];
} {
  const { titulo, fotos, visitas30d, vendas30d } = params;
  const taxaConversao =
    visitas30d > 0 ? Number(((vendas30d / visitas30d) * 100).toFixed(2)) : 0;

  let gargalo: 'Tráfego' | 'Conversão' | 'Equilibrado' = 'Equilibrado';
  let resumo =
    'Desempenho dentro da média da categoria no Brasil; otimizações finas podem escalar margem.';

  if (visitas30d < 200) {
    gargalo = 'Tráfego';
    resumo =
      'Baixo volume de visitas nos últimos 30 dias indica falha de indexação SEO no título ou ausência de envio FULL.';
  } else if (taxaConversao < 1.8) {
    gargalo = 'Conversão';
    resumo =
      'O anúncio atrai cliques, mas converte abaixo de 1,8% por falta de prova visual, quebra de objeções ou preço fora da faixa.';
  }

  const acoes: string[] = [];
  if (titulo.trim().length < 40) {
    acoes.push(
      'Expandir o título para 52–60 caracteres iniciando pela palavra-chave principal de busca.'
    );
  } else {
    acoes.push(
      'Reordenar as primeiras 3 palavras do título para priorizar termos de busca exata dos compradores.'
    );
  }

  if (fotos < 6) {
    acoes.push(
      `Aumentar de ${fotos} para pelo menos 7 fotos incluindo infográfico de medidas e selo de garantia.`
    );
  } else {
    acoes.push(
      'Substituir a foto principal por fundo branco puro com ângulo de embalagem + produto em destaque.'
    );
  }

  acoes.push(
    'Inserir FAQ de 5 perguntas na descrição respondendo tamanho, rendimento e envio imediato.'
  );

  return { taxaConversao, gargalo, resumo, acoes };
}

function normalizeRankingText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const RANKING_STOPWORDS = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'para',
  'com',
  'sem',
  'em',
  'na',
  'no',
  'e',
  'ou',
  'a',
  'o',
  'as',
  'os',
  'um',
  'uma',
  'por',
  'kit',
]);

function extractRankingTokens(text: string): Set<string> {
  const matches = normalizeRankingText(text).match(/[a-z0-9]+/g) ?? [];
  const tokens = new Set<string>();
  for (const tok of matches) {
    if (tok.length > 1 && !RANKING_STOPWORDS.has(tok)) {
      tokens.add(tok);
    }
  }
  return tokens;
}

export function getSparklineColor(trend: TrendDirection): string {
  if (trend === 'up') return '#00E676';
  if (trend === 'down') return '#FF5252';
  return '#FFD600';
}

export function inferListingTrend(series: number[]): TrendDirection {
  if (series.length < 2) {
    return series.length === 1 && series[0] >= 3 ? 'up' : 'stable';
  }
  const prev = series.slice(0, -1);
  const prevAvg = prev.reduce((acc, n) => acc + n, 0) / prev.length;
  const last = series[series.length - 1];

  if (prevAvg === 0) {
    return last > 0 ? 'up' : 'stable';
  }
  if (last >= prevAvg * 1.15 && last > 0) {
    return 'up';
  }
  if (last <= prevAvg * 0.8 || (last === 0 && prevAvg >= 1.5)) {
    return 'down';
  }
  return 'stable';
}

export function inferListingScalability(
  vendasPeriodo: number,
  trend: TrendDirection
): ScalabilityLevel {
  if (
    (trend === 'up' && vendasPeriodo >= 10) ||
    (vendasPeriodo >= 20 && trend !== 'down')
  ) {
    return 'Muito Escalável';
  }
  if (trend !== 'down' && vendasPeriodo >= 5) {
    return 'Média';
  }
  return 'Não Escalável';
}

export function computeListingTitleSimilarity(
  titleA: string,
  titleB: string
): number {
  const normA = normalizeRankingText(titleA);
  const normB = normalizeRankingText(titleB);
  if (!normA || !normB) return 0;

  const toksA = extractRankingTokens(normA);
  const toksB = extractRankingTokens(normB);

  let jaccard = 0;
  let overlapMin = 0;
  if (toksA.size > 0 && toksB.size > 0) {
    let inter = 0;
    for (const tok of toksA) {
      if (toksB.has(tok)) inter += 1;
    }
    const union = toksA.size + toksB.size - inter;
    jaccard = union > 0 ? inter / union : 0;
    overlapMin = inter / Math.min(toksA.size, toksB.size);
  }

  // Similaridade de bigramas (Dice) para captar radicais próximos
  const bigrams = (s: string): string[] => {
    const out: string[] = [];
    for (let i = 0; i < s.length - 1; i++) {
      out.push(s.slice(i, i + 2));
    }
    return out;
  };
  const bgA = bigrams(normA);
  const bgB = bigrams(normB);
  let dice = 0;
  if (bgA.length > 0 && bgB.length > 0) {
    const counts = new Map<string, number>();
    for (const b of bgA) counts.set(b, (counts.get(b) ?? 0) + 1);
    let matches = 0;
    for (const b of bgB) {
      const c = counts.get(b) ?? 0;
      if (c > 0) {
        matches += 1;
        counts.set(b, c - 1);
      }
    }
    dice = (2 * matches) / (bgA.length + bgB.length);
  }

  const blended = 0.45 * jaccard + 0.35 * overlapMin + 0.2 * dice;
  return Number(Math.max(jaccard, dice, blended).toFixed(4));
}

export function calculateBattleComparisonScore(
  myAd: MonitoredListing,
  compAd: {
    preco: number;
    full: boolean;
    catalogo: boolean;
    nota: number;
    vendasPeriodo: number;
  }
): number {
  let pricePts = 1.0;
  if (myAd.preco > 0 && compAd.preco > 0) {
    if (myAd.preco <= compAd.preco) {
      pricePts = 2.5;
    } else {
      const diffRatio = (myAd.preco - compAd.preco) / compAd.preco;
      pricePts = Math.max(0.3, 2.5 * (1 - Math.min(1, diffRatio * 2)));
    }
  }

  let fullPts = 1.0;
  if (myAd.full && !compAd.full) fullPts = 2.0;
  else if (myAd.full && compAd.full) fullPts = 1.6;
  else if (!myAd.full && compAd.full) fullPts = 0.2;

  let catPts = 0.8;
  if (myAd.catalogo && !compAd.catalogo) catPts = 1.5;
  else if (myAd.catalogo && compAd.catalogo) catPts = 1.2;
  else if (!myAd.catalogo && compAd.catalogo) catPts = 0.2;

  const myNota = Math.min(5, Math.max(0, myAd.nota));
  const notaPts =
    myNota > 0
      ? (myNota / 5) * 1.6 + (myNota >= compAd.nota ? 0.4 : 0)
      : 0.7;

  const denomVendas = myAd.vendasHoje + compAd.vendasPeriodo;
  const vendasPts =
    denomVendas > 0
      ? Math.min(2.0, (myAd.vendasHoje / denomVendas) * 2.6)
      : 1.0;

  const total = pricePts + fullPts + catPts + notaPts + vendasPts;
  return Number(Math.min(10, Math.max(0, total)).toFixed(1));
}

function buildRecentSparklineFromHourly(vendasPorHora: number[]): number[] {
  // Agrupa blocos de 4h das 00h às 23h em 6 pontos recentes para o sparkline
  const buckets: number[] = [];
  for (let i = 0; i < 24; i += 4) {
    const sum = vendasPorHora
      .slice(i, i + 4)
      .reduce((acc, v) => acc + (v ?? 0), 0);
    buckets.push(sum);
  }
  return buckets;
}

export function buildGeneralRankingRows(
  listings: MonitoredListing[],
  storeCompetitors: RankingSeedCompetitor[] = []
): RankingEntry[] {
  const myListings = listings.filter((item) => item.tipo === 'Meu Anuncio');
  const compListings = listings.filter((item) => item.tipo === 'Concorrente');

  const rawEntries: Omit<
    RankingEntry,
    'posicao' | 'matchedMyListing' | 'similarityPct' | 'battleScore'
  >[] = [];
  const seenTitles = new Set<string>();

  for (const seed of storeCompetitors) {
    const normT = normalizeRankingText(seed.titulo);
    seenTitles.add(normT);
    const trend = inferListingTrend(seed.sparklineSeries);
    rawEntries.push({
      id: seed.id,
      lojaConcorrente: seed.lojaConcorrente,
      marketplace: seed.marketplace,
      titulo: seed.titulo,
      url: seed.url,
      preco: seed.preco,
      estoqueAtual: seed.estoqueAtual,
      vendasPeriodo: seed.vendasPeriodo,
      faturamentoEstimado: Number((seed.vendasPeriodo * seed.preco).toFixed(2)),
      full: seed.full,
      catalogo: seed.catalogo,
      nota: seed.nota,
      tendencia: trend,
      escalabilidade: inferListingScalability(seed.vendasPeriodo, trend),
      sparklineSeries: seed.sparklineSeries,
    });
  }

  for (const item of compListings) {
    const normT = normalizeRankingText(item.titulo);
    if (seenTitles.has(normT)) continue;
    seenTitles.add(normT);

    const spark = buildRecentSparklineFromHourly(item.vendasPorHora);
    const trend = inferListingTrend(spark);
    rawEntries.push({
      id: item.id,
      lojaConcorrente: `Vitrine ${item.grupoProduto}`,
      marketplace: item.marketplace,
      titulo: item.titulo,
      url: item.url,
      preco: item.preco,
      estoqueAtual: item.estoqueAtual,
      vendasPeriodo: item.vendasHoje,
      faturamentoEstimado: Number((item.vendasHoje * item.preco).toFixed(2)),
      full: item.full,
      catalogo: item.catalogo,
      nota: item.nota,
      tendencia: trend,
      escalabilidade: inferListingScalability(item.vendasHoje, trend),
      sparklineSeries: spark,
    });
  }

  rawEntries.sort(
    (a, b) =>
      b.vendasPeriodo - a.vendasPeriodo ||
      b.faturamentoEstimado - a.faturamentoEstimado ||
      b.preco - a.preco
  );

  return rawEntries.map((entry, idx) => {
    let bestMy: MonitoredListing | null = null;
    let bestSim = 0;

    for (const mine of myListings) {
      const sim = computeListingTitleSimilarity(entry.titulo, mine.titulo);
      if (sim >= 0.45 && sim > bestSim) {
        bestSim = sim;
        bestMy = mine;
      }
    }

    return {
      ...entry,
      posicao: idx + 1,
      matchedMyListing: bestMy,
      similarityPct: bestMy ? Number((bestSim * 100).toFixed(1)) : 0,
      battleScore: bestMy
        ? calculateBattleComparisonScore(bestMy, entry)
        : null,
    };
  });
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r;]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function buildGeneralRankingCsv(rows: RankingEntry[]): string {
  const headers = [
    'Posicao',
    'Loja_Concorrente',
    'Marketplace',
    'Titulo',
    'Preco_BRL',
    'Estoque_Atual',
    'Vendas_Periodo',
    'Faturamento_Estimado_BRL',
    'Tendencia',
    'Escalabilidade',
    'Full',
    'Catalogo',
    'Nota',
    'Anuncio_Similar_Meu',
    'Similaridade_Pct',
    'Nota_Batalha',
    'URL',
  ];

  const trendText = (t: TrendDirection): string =>
    t === 'up' ? 'Em alta' : t === 'down' ? 'Em queda' : 'Estável';

  const lines = rows.map((row) =>
    [
      row.posicao,
      row.lojaConcorrente,
      row.marketplace,
      row.titulo,
      row.preco.toFixed(2),
      row.estoqueAtual,
      row.vendasPeriodo,
      row.faturamentoEstimado.toFixed(2),
      trendText(row.tendencia),
      row.escalabilidade,
      row.full ? 'Sim' : 'Não',
      row.catalogo ? 'Sim' : 'Não',
      row.nota.toFixed(1),
      row.matchedMyListing ? row.matchedMyListing.titulo : 'Sem equivalente',
      row.matchedMyListing ? row.similarityPct.toFixed(1) : '0.0',
      row.battleScore !== null ? row.battleScore.toFixed(1) : '',
      row.url,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return `\uFEFF${[headers.join(','), ...lines].join('\r\n')}`;
}

export interface PriceBandRule {
  listingId: string;
  minPrice: number | null;
  maxPrice: number | null;
  criticalStock?: number | null;
  enabled: boolean;
}

export interface PriceAlertNotification {
  id: string;
  listingId: string;
  listingTitle: string;
  grupoProduto: string;
  marketplace: MarketplaceName;
  competitorId: string;
  competitorTitle: string;
  competitorPrice: number;
  minPrice: number | null;
  maxPrice: number | null;
  criticalStock: number | null;
  breachType:
    | 'below_min'
    | 'above_max'
    | 'critical_stock_mine'
    | 'critical_stock_competitor';
  deltaValue: number;
  deltaPct: number;
  message: string;
}

export const PRICE_BANDS_STORAGE_KEY = 'petpulse_price_bands_v1';

export const DEFAULT_PRICE_BAND_RULES: Record<string, PriceBandRule> = {};

export function sanitizePriceBandRule(
  listingId: string,
  raw?: Partial<PriceBandRule> | null
): PriceBandRule {
  const parseNullablePrice = (val: unknown): number | null => {
    if (val === null || val === undefined || val === '') return null;
    const num = Number(val);
    if (!Number.isFinite(num) || num <= 0) return null;
    return Number(num.toFixed(2));
  };

  const parseNullableStock = (val: unknown): number | null => {
    if (val === null || val === undefined || val === '') return null;
    const num = Number(val);
    if (!Number.isFinite(num)) return null;
    return Math.max(0, Math.round(num));
  };

  const minPrice = parseNullablePrice(raw?.minPrice);
  const maxPrice = parseNullablePrice(raw?.maxPrice);
  const criticalStock = parseNullableStock(raw?.criticalStock);

  return {
    listingId,
    minPrice,
    maxPrice,
    criticalStock,
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : true,
  };
}

export function loadPriceBandRules(): Record<string, PriceBandRule> {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_PRICE_BAND_RULES };
    }
    const raw = window.localStorage.getItem(PRICE_BANDS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PRICE_BAND_RULES };
    const parsed = JSON.parse(raw) as Record<string, Partial<PriceBandRule>>;
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_PRICE_BAND_RULES };
    }
    const clean: Record<string, PriceBandRule> = {};
    for (const [id, rule] of Object.entries(parsed)) {
      clean[id] = sanitizePriceBandRule(id, rule);
    }
    return clean;
  } catch {
    return { ...DEFAULT_PRICE_BAND_RULES };
  }
}

export function savePriceBandRules(
  rules: Record<string, PriceBandRule>
): Record<string, PriceBandRule> {
  const clean: Record<string, PriceBandRule> = {};
  for (const [id, rule] of Object.entries(rules)) {
    const sanitized = sanitizePriceBandRule(id, rule);
    if (
      sanitized.minPrice !== null ||
      sanitized.maxPrice !== null ||
      sanitized.criticalStock !== null
    ) {
      clean[id] = sanitized;
    }
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        PRICE_BANDS_STORAGE_KEY,
        JSON.stringify(clean)
      );
    }
  } catch {
    // Fallback silencioso quando localStorage está indisponível
  }
  return clean;
}

export function evaluatePriceAlerts(
  listings: MonitoredListing[],
  rules: Record<string, PriceBandRule>
): PriceAlertNotification[] {
  const notifications: PriceAlertNotification[] = [];

  for (const listing of listings) {
    const rawRule = rules[listing.id];
    if (!rawRule) continue;
    const rule = sanitizePriceBandRule(listing.id, rawRule);
    if (!rule.enabled) continue;

    const criticalLimit = rule.criticalStock ?? null;
    const hasPriceBand = rule.minPrice !== null || rule.maxPrice !== null;
    if (!hasPriceBand && criticalLimit === null) continue;
    if (
      rule.minPrice !== null &&
      rule.maxPrice !== null &&
      rule.minPrice > rule.maxPrice
    ) {
      continue;
    }

    if (
      criticalLimit !== null &&
      listing.tipo === 'Meu Anuncio' &&
      listing.estoqueAtual <= criticalLimit
    ) {
      notifications.push({
        id: `${listing.id}__self__stock`,
        listingId: listing.id,
        listingTitle: listing.titulo,
        grupoProduto: listing.grupoProduto,
        marketplace: listing.marketplace,
        competitorId: listing.id,
        competitorTitle: listing.titulo,
        competitorPrice: listing.preco,
        minPrice: rule.minPrice,
        maxPrice: rule.maxPrice,
        criticalStock: criticalLimit,
        breachType: 'critical_stock_mine',
        deltaValue: Math.max(0, criticalLimit - listing.estoqueAtual),
        deltaPct: 0,
        message: `Seu anúncio atingiu estoque crítico (${listing.estoqueAtual} un. ≤ limite ${criticalLimit} un.) — evite reduzir preço sem reposição.`,
      });
    }

    const targets =
      listing.tipo === 'Meu Anuncio'
        ? listings.filter(
            (other) =>
              other.tipo === 'Concorrente' &&
              other.grupoProduto === listing.grupoProduto
          )
        : [listing];

    for (const comp of targets) {
      const compCriticalStock =
        criticalLimit !== null && comp.estoqueAtual <= criticalLimit;

      if (compCriticalStock) {
        notifications.push({
          id: `${listing.id}__${comp.id}__comp_stock`,
          listingId: listing.id,
          listingTitle: listing.titulo,
          grupoProduto: listing.grupoProduto,
          marketplace: comp.marketplace,
          competitorId: comp.id,
          competitorTitle: comp.titulo,
          competitorPrice: comp.preco,
          minPrice: rule.minPrice,
          maxPrice: rule.maxPrice,
          criticalStock: criticalLimit,
          breachType: 'critical_stock_competitor',
          deltaValue: Math.max(0, (criticalLimit ?? 0) - comp.estoqueAtual),
          deltaPct: 0,
          message: `Concorrente em estoque crítico (${comp.estoqueAtual} un. ≤ limite ${criticalLimit} un.) — oportunidade de preservar ou elevar sua margem.`,
        });
      }

      if (comp.preco <= 0) continue;

      const stockSuffix = compCriticalStock
        ? ` (Atenção: concorrente em estoque crítico com ${comp.estoqueAtual} un.)`
        : '';

      if (rule.minPrice !== null && comp.preco < rule.minPrice) {
        const deltaValue = Number((rule.minPrice - comp.preco).toFixed(2));
        const deltaPct = Number(
          (((comp.preco - rule.minPrice) / rule.minPrice) * 100).toFixed(1)
        );
        notifications.push({
          id: `${listing.id}__${comp.id}__below`,
          listingId: listing.id,
          listingTitle: listing.titulo,
          grupoProduto: listing.grupoProduto,
          marketplace: comp.marketplace,
          competitorId: comp.id,
          competitorTitle: comp.titulo,
          competitorPrice: comp.preco,
          minPrice: rule.minPrice,
          maxPrice: rule.maxPrice,
          criticalStock: criticalLimit,
          breachType: 'below_min',
          deltaValue,
          deltaPct,
          message: `Concorrente em ${formatBrl(comp.preco)} — ${formatBrl(deltaValue)} (${Math.abs(deltaPct).toFixed(1)}%) abaixo da faixa ideal mínima (${formatBrl(rule.minPrice)}).${stockSuffix}`,
        });
      } else if (rule.maxPrice !== null && comp.preco > rule.maxPrice) {
        const deltaValue = Number((comp.preco - rule.maxPrice).toFixed(2));
        const deltaPct = Number(
          (((comp.preco - rule.maxPrice) / rule.maxPrice) * 100).toFixed(1)
        );
        notifications.push({
          id: `${listing.id}__${comp.id}__above`,
          listingId: listing.id,
          listingTitle: listing.titulo,
          grupoProduto: listing.grupoProduto,
          marketplace: comp.marketplace,
          competitorId: comp.id,
          competitorTitle: comp.titulo,
          competitorPrice: comp.preco,
          minPrice: rule.minPrice,
          maxPrice: rule.maxPrice,
          criticalStock: criticalLimit,
          breachType: 'above_max',
          deltaValue,
          deltaPct,
          message: `Concorrente em ${formatBrl(comp.preco)} — ${formatBrl(deltaValue)} (+${deltaPct.toFixed(1)}%) acima da faixa ideal máxima (${formatBrl(rule.maxPrice)}).${stockSuffix}`,
        });
      }
    }
  }

  return notifications;
}

export type RadarPlatformTab = 'mercadolivre' | 'shopee' | 'magalu' | 'todos';

export type RankingTemperatureTier = 'muito_quente' | 'morno' | 'frio';

export interface RadarPlatformTabOption {
  id: RadarPlatformTab;
  label: string;
  shortLabel: string;
  domainLabel: string;
  allowedDomains: string[];
}

export const RADAR_PLATFORM_TABS: RadarPlatformTabOption[] = [
  {
    id: 'mercadolivre',
    label: 'Mercado Livre Brasil (mercadolivre.com.br)',
    shortLabel: 'Mercado Livre Brasil',
    domainLabel: 'mercadolivre.com.br',
    allowedDomains: ['mercadolivre.com.br'],
  },
  {
    id: 'shopee',
    label: 'Shopee Brasil (shopee.com.br)',
    shortLabel: 'Shopee Brasil',
    domainLabel: 'shopee.com.br',
    allowedDomains: ['shopee.com.br'],
  },
  {
    id: 'magalu',
    label: 'Magalu Brasil (magazineluiza.com.br)',
    shortLabel: 'Magalu Brasil',
    domainLabel: 'magazineluiza.com.br',
    allowedDomains: ['magazineluiza.com.br'],
  },
  {
    id: 'todos',
    label: 'Todos os Marketplaces BR',
    shortLabel: 'Todos os Marketplaces BR',
    domainLabel: 'mercadolivre.com.br · shopee.com.br · magazineluiza.com.br',
    allowedDomains: [
      'mercadolivre.com.br',
      'shopee.com.br',
      'magazineluiza.com.br',
    ],
  },
];

export type DataOriginType = 'leitura_direta' | 'estimativa';

export function inferListingDataOrigin(fonte?: string): DataOriginType {
  const s = String(fonte || '').toLowerCase();
  if (!s) return 'estimativa';
  if (
    s.includes('gemini br + busca oficial') ||
    s.includes('calibração brasil') ||
    s.includes('calibracao brasil') ||
    s.includes('slug & palavras-chave') ||
    s.includes('demanda estimada') ||
    s.includes('dados manuais')
  ) {
    return 'estimativa';
  }
  if (
    s.includes('html direto') ||
    s.includes('ml ssr preloaded') ||
    s.includes('json-ld') ||
    s.includes('coleta direta') ||
    s.includes('html/meta') ||
    s.includes('avaliações diretas') ||
    s.includes('avaliacoes diretas') ||
    s.includes('google trends') ||
    s.includes('tendencias.mercadolivre.com.br') ||
    s.includes('api oficial') ||
    s.includes('sites/mlb') ||
    s.includes('oauth') ||
    s.includes('leitura direta') ||
    s.includes('historico_hora') ||
    s.includes('estoque_custos') ||
    s.includes('catalogo_lojas') ||
    s.includes('configuracao')
  ) {
    return 'leitura_direta';
  }
  return 'estimativa';
}

export function isDirectMarketplaceListingUrl(rawUrl: string): boolean {
  const clean = String(rawUrl || '').trim();
  if (!isAllowedBrazilMarketplaceUrl(clean)) return false;
  try {
    const parsed = new URL(clean);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    if (host.startsWith('lista.')) return false;
    if (path.startsWith('/search') || path.startsWith('/busca')) return false;
    if (host.includes('mercadolivre.com.br')) {
      return (
        host.startsWith('produto.') ||
        /\/p\/mlb/i.test(path) ||
        /\/mlb-?\d{5,}/i.test(path)
      );
    }
    if (host.includes('shopee.com.br')) {
      return /-i\.\d+\.\d+/i.test(path) || /\/product\//i.test(path);
    }
    if (host.includes('magazineluiza.com.br')) {
      return /\/p\//i.test(path);
    }
    return false;
  } catch {
    return false;
  }
}

export function inferSourcesDataOrigin(sources?: string[]): DataOriginType {
  if (!Array.isArray(sources) || sources.length === 0) return 'estimativa';
  for (const src of sources) {
    if (inferListingDataOrigin(src) === 'leitura_direta') {
      return 'leitura_direta';
    }
  }
  return 'estimativa';
}

export function summarizeHourlyCurveStats(indicesBusca24h: number[]): {
  janelaOuro: string;
  horarioMenorConcorrencia: string;
} {
  const arr = Array.from({ length: 24 }, (_, i) =>
    Math.max(0, Math.min(100, Math.round(Number(indicesBusca24h[i]) || 0)))
  );
  let bestStart = 19;
  let bestSum = -1;
  let lowStart = 4;
  let lowSum = Number.MAX_SAFE_INTEGER;

  for (let h = 0; h <= 21; h++) {
    const sum = arr[h] + arr[h + 1] + arr[h + 2];
    if (sum > bestSum) {
      bestSum = sum;
      bestStart = h;
    }
    if (sum < lowSum) {
      lowSum = sum;
      lowStart = h;
    }
  }

  const fmt = (h: number) => `${String(h % 24).padStart(2, '0')}h`;
  return {
    janelaOuro: `${fmt(bestStart)} às ${fmt(bestStart + 3)}`,
    horarioMenorConcorrencia: `${fmt(lowStart)} às ${fmt(lowStart + 3)}`,
  };
}

export interface OfferKitDetection {
  isKit: boolean;
  kitQuantidade: number;
  tipoOferta: 'KIT' | 'Unitário';
  precoPorUnidade: number;
  badgeLabel: string;
}

export function detectOfferKitVsUnit(
  titulo: string,
  descricao = '',
  preco = 0
): OfferKitDetection {
  const normalizeForKit = (raw: string): string =>
    String(raw || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

  const extractQtyFromText = (norm: string): { hasKitKeyword: boolean; qty: number } => {
    if (!norm) return { hasKitKeyword: false, qty: 1 };
    const unitBlockLookahead =
      '(?!(?:\\s*(?:kg|g|gr|mg|ml|l|lt|litro|litros|cm|mm|m|w|v|mah|gb|tb|hz|polegadas|anos|meses|dias)\\b))';

    // 1. "leve 3 pague 2" / "levando 2" / "caixa com 12" / "c/ 3" / "com 4" / "kit 3" / "pack 6"
    const explicitPrefixRegex = new RegExp(
      `(?:kit|combo|pack|lote|fardo|caixa|cx|multipack|leve|levando|contem|c\\/|com)\\s*(?:com\\s+|de\\s+|c\\/\\s+)?(\\d{1,3})${unitBlockLookahead}\\b`,
      'gi'
    );
    let bestQty = 1;
    let m: RegExpExecArray | null;
    while ((m = explicitPrefixRegex.exec(norm)) !== null) {
      const q = Number(m[1]);
      if (Number.isFinite(q) && q >= 2 && q <= 500) {
        bestQty = Math.max(bestQty, q);
      }
    }

    // 2. "10 unidades" / "6 saches" / "12 latas" / "4 potes" / "2 pecas" / "30 un."
    const suffixUnitsRegex =
      /\b(\d{1,3})\s*(?:unidades|unid|un\.?|pecas|pcs|itens|saches|latas|frascos|potes|pacotes|pcts|rolos|pares|capsulas|comprimidos)\b/gi;
    while ((m = suffixUnitsRegex.exec(norm)) !== null) {
      const q = Number(m[1]);
      if (Number.isFinite(q) && q >= 2 && q <= 500) {
        bestQty = Math.max(bestQty, q);
      }
    }

    // 3. "x2", "x3", "2x", "3x" (excluindo medidas como 80x60cm ou 4x4)
    const cleanDims = norm
      .replace(/\b\d+\s*x\s*\d+(?:\s*(?:cm|mm|m))?\b/gi, ' ')
      .replace(/\b\d+\s*(?:cm|mm|kg|g|ml|l)\b/gi, ' ');
    const multRegex = /(?:^|\s)(?:x(\d{1,2})|(\d{1,2})x)(?=\s|$)/gi;
    while ((m = multRegex.exec(cleanDims)) !== null) {
      const q = Number(m[1] || m[2]);
      if (Number.isFinite(q) && q >= 2 && q <= 50) {
        bestQty = Math.max(bestQty, q);
      }
    }

    // 4. Palavras-chave coletivas sem número explícito
    const hasWordKit = /\b(?:kit|combo|pack|multipack|fardo|lote|caixa com|levando)\b/i.test(
      norm
    );
    if (bestQty < 2) {
      if (/\b(?:dupla|par de)\b/i.test(norm)) {
        bestQty = 2;
      } else if (/\btrio\b/i.test(norm)) {
        bestQty = 3;
      } else if (/\bquarteto\b/i.test(norm)) {
        bestQty = 4;
      } else if (hasWordKit) {
        // Se listar itens com "+" (ex: "Kit Shampoo + Condicionador + Escova")
        const plusSegments = norm.split('+').filter((s) => s.trim().length >= 2).length;
        bestQty = plusSegments >= 2 ? Math.min(12, plusSegments) : 2;
      }
    }

    return { hasKitKeyword: hasWordKit || bestQty >= 2, qty: bestQty };
  };

  const titleRes = extractQtyFromText(normalizeForKit(titulo));
  const finalRes =
    titleRes.hasKitKeyword || !descricao
      ? titleRes
      : extractQtyFromText(normalizeForKit(descricao));

  const isKit = finalRes.hasKitKeyword && finalRes.qty >= 2;
  const kitQuantidade = isKit ? Math.min(500, Math.max(2, finalRes.qty)) : 1;
  const tipoOferta: 'KIT' | 'Unitário' = isKit ? 'KIT' : 'Unitário';
  const cleanPreco = Number.isFinite(preco) && preco > 0 ? preco : 0;
  const precoPorUnidade =
    cleanPreco > 0 ? Number((cleanPreco / kitQuantidade).toFixed(2)) : 0;
  const badgeLabel = isKit ? `📦 KIT - ${kitQuantidade} un.` : '1️⃣ Unitário';

  return {
    isKit,
    kitQuantidade,
    tipoOferta,
    precoPorUnidade,
    badgeLabel,
  };
}

export interface RadarListing {
  id: string;
  posicao: number;
  titulo: string;
  vendedor: string;
  marketplace: 'Mercado Livre' | 'Shopee' | 'Magalu';
  url: string;
  permalink?: string;
  foto?: string;
  mlItemId?: string;
  reputacaoVendedor?: string;
  reputacaoCor?: 'green' | 'light_green' | 'yellow' | 'orange' | 'red' | 'neutral';
  freteGratis?: boolean;
  preco: number;
  nota: number;
  avaliacoes: number;
  vendasEstimadas: number;
  vendasReais?: number;
  visitasEstimadas?: number;
  full: boolean;
  catalogo: boolean;
  temperatura: number;
  temperaturaNivel: RankingTemperatureTier;
  temperaturaLabel: string;
  qtdFotos?: number;
  fonte: string;
  origemDados?: DataOriginType;
  isKit?: boolean;
  kitQuantidade?: number;
  tipoOferta?: 'KIT' | 'Unitário';
  precoPorUnidade?: number;
}

export interface RadarKpis {
  ticketMedio: number;
  pctFull: number;
  pctCatalogo: number;
  total: number;
  minPreco: number;
  maxPreco: number;
}

export interface RadarLeaderTerm {
  termo: string;
  count: number;
  pct: number;
}

const PT_SEARCH_STOPWORDS = new Set([
  'de',
  'da',
  'do',
  'dos',
  'das',
  'para',
  'pra',
  'com',
  'sem',
  'em',
  'no',
  'na',
  'nos',
  'nas',
  'por',
  'e',
  'o',
  'a',
  'os',
  'as',
  'um',
  'uma',
  'kit',
  'pct',
  'pacote',
]);

function normalizeRadarText(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/(\d+(?:\.\d+)?)\s*(kg|g|ml|l|un|unidades|unidade|cm|mm)\b/g, '$1$2')
    .replace(/[^a-z0-9.\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stemPortugueseToken(token: string): string {
  if (token.endsWith('oes') && token.length > 5) {
    return `${token.slice(0, -3)}ao`;
  }
  if (token.endsWith('aes') && token.length > 5) {
    return `${token.slice(0, -3)}ao`;
  }
  if (token.endsWith('s') && token.length > 4 && !/\d/.test(token)) {
    return token.slice(0, -1);
  }
  return token;
}

function hasQuantityUnitToken(token: string): boolean {
  return /^\d+(?:\.\d+)?(?:kg|g|ml|l|un|unidades|unidade|cm|mm)$/.test(token) || /^\d+(?:\.\d+)?$/.test(token);
}

export function matchesSearchQueryStrictly(query: string, title: string): boolean {
  const normQuery = normalizeRadarText(query);
  const normTitle = normalizeRadarText(title);
  if (!normQuery || !normTitle) return false;

  const queryTokens = normQuery
    .split(' ')
    .filter((t) => t.length >= 2 && !PT_SEARCH_STOPWORDS.has(t));
  if (queryTokens.length === 0) return false;

  const titleTokens = normTitle.split(' ');
  const titleStems = new Set(titleTokens.map(stemPortugueseToken));
  const paddedTitle = ` ${normTitle} `;

  const tokenMatches = (qToken: string): boolean => {
    if (hasQuantityUnitToken(qToken)) {
      const escaped = qToken.replace(/\./g, '\\.');
      const unitRegex = new RegExp(`(^|\\s)${escaped}(\\s|$)`);
      if (unitRegex.test(normTitle)) return true;
      // Aceita "15kg" vs "15 kg" já unificado em normalizeRadarText, mas também "15unidades" vs "15un"
      if (qToken.endsWith('unidades')) {
        const shortTok = qToken.replace(/unidades$/, 'un');
        return paddedTitle.includes(` ${shortTok} `);
      }
      if (qToken.endsWith('un')) {
        const longTok = qToken.replace(/un$/, 'unidades');
        return paddedTitle.includes(` ${longTok} `);
      }
      return false;
    }

    const qStem = stemPortugueseToken(qToken);
    if (titleTokens.includes(qToken) || titleStems.has(qStem)) {
      return true;
    }
    return titleTokens.some(
      (t) =>
        t.length >= 4 &&
        qStem.length >= 4 &&
        (t.startsWith(qStem) || qStem.startsWith(t))
    );
  };

  let matchedCount = 0;
  for (const qt of queryTokens) {
    const matched = tokenMatches(qt);
    if (hasQuantityUnitToken(qt) && !matched) {
      return false;
    }
    if (matched) matchedCount += 1;
  }

  if (queryTokens.length <= 4) {
    return matchedCount === queryTokens.length;
  }

  const coreTextTokens = queryTokens.filter((t) => !hasQuantityUnitToken(t)).slice(0, 2);
  if (!coreTextTokens.every(tokenMatches)) {
    return false;
  }

  const minRequired = Math.ceil(queryTokens.length * 0.85);
  return matchedCount >= minRequired;
}

export function matchesRadarPlatformUrl(
  url: string,
  platform: RadarPlatformTab
): boolean {
  if (!isAllowedBrazilMarketplaceUrl(url)) return false;
  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase().replace(/\.$/, '');
  } catch {
    return false;
  }

  const isMl = host === 'mercadolivre.com.br' || host.endsWith('.mercadolivre.com.br');
  const isShopee = host === 'shopee.com.br' || host.endsWith('.shopee.com.br');
  const isMagalu =
    host === 'magazineluiza.com.br' || host.endsWith('.magazineluiza.com.br');

  if (platform === 'mercadolivre') return isMl;
  if (platform === 'shopee') return isShopee;
  if (platform === 'magalu') return isMagalu;
  return isMl || isShopee || isMagalu;
}

export function calculateRankingTemperature(params: {
  preco: number;
  medianPreco: number;
  nota: number;
  vendasOuAvaliacoes: number;
  full: boolean;
  catalogo: boolean;
}): {
  graus: number;
  nivel: RankingTemperatureTier;
  label: string;
} {
  const { preco, medianPreco, nota, vendasOuAvaliacoes, full, catalogo } = params;

  const vol = Math.max(0, Number(vendasOuAvaliacoes) || 0);
  const volumeScore =
    vol > 0 ? Math.min(38, Math.round(Math.log10(vol + 1) * 14)) : 0;

  const cleanRating = Math.max(0, Math.min(5, Number(nota) || 0));
  const ratingScore =
    cleanRating > 0
      ? Math.max(0, Math.min(22, Math.round(((cleanRating - 2.5) / 2.5) * 22)))
      : 6;

  const fullScore = full ? 15 : 0;
  const catalogScore = catalogo ? 10 : 0;

  let priceScore = 6;
  if (preco > 0 && medianPreco > 0) {
    const ratio = preco / medianPreco;
    if (ratio <= 0.9) priceScore = 15;
    else if (ratio <= 1.0) priceScore = 13;
    else if (ratio <= 1.1) priceScore = 9;
    else if (ratio <= 1.25) priceScore = 5;
    else priceScore = 2;
  }

  const graus = Math.max(
    0,
    Math.min(100, volumeScore + ratingScore + fullScore + catalogScore + priceScore)
  );

  if (graus >= 80) {
    return {
      graus,
      nivel: 'muito_quente',
      label: '🔥 Muito Quente',
    };
  }
  if (graus >= 50) {
    return {
      graus,
      nivel: 'morno',
      label: '🌡️ Morno',
    };
  }
  return {
    graus,
    nivel: 'frio',
    label: '❄️ Frio',
  };
}

export function calculateRadarKpis(items: RadarListing[]): RadarKpis {
  if (!items || items.length === 0) {
    return {
      ticketMedio: 0,
      pctFull: 0,
      pctCatalogo: 0,
      total: 0,
      minPreco: 0,
      maxPreco: 0,
    };
  }

  const validPrices = items
    .map((item) => item.preco)
    .filter((p) => Number.isFinite(p) && p > 0);
  const ticketMedio =
    validPrices.length > 0
      ? Number(
          (
            validPrices.reduce((acc, p) => acc + p, 0) / validPrices.length
          ).toFixed(2)
        )
      : 0;
  const minPreco = validPrices.length > 0 ? Math.min(...validPrices) : 0;
  const maxPreco = validPrices.length > 0 ? Math.max(...validPrices) : 0;

  const pctFull = Number(
    ((items.filter((i) => i.full).length / items.length) * 100).toFixed(1)
  );
  const pctCatalogo = Number(
    ((items.filter((i) => i.catalogo).length / items.length) * 100).toFixed(1)
  );

  return {
    ticketMedio,
    pctFull,
    pctCatalogo,
    total: items.length,
    minPreco,
    maxPreco,
  };
}

export function calculateRadarLeaderTerms(
  items: RadarListing[],
  topN = 10
): RadarLeaderTerm[] {
  if (!items || items.length === 0) return [];
  const counts = new Map<string, { display: string; count: number }>();

  for (const item of items) {
    const seen = new Set<string>();
    const rawTokens = String(item.titulo || '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2);
    for (const rawTok of rawTokens) {
      const norm = rawTok
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      if (
        norm.length < 2 ||
        PT_SEARCH_STOPWORDS.has(norm) ||
        RANKING_STOPWORDS.has(norm) ||
        seen.has(norm)
      ) {
        continue;
      }
      seen.add(norm);
      const prev = counts.get(norm);
      if (prev) {
        prev.count += 1;
      } else {
        counts.set(norm, { display: rawTok.toLowerCase(), count: 1 });
      }
    }
  }

  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, topN)
    .map((entry) => ({
      termo: entry.display,
      count: entry.count,
      pct: Math.round((entry.count / items.length) * 100),
    }));
}

export interface MyStoreGlobalStats {
  anunciosAtivos: number;
  vendasHoje: number;
  faturamentoBruto: number;
  lucroLiquidoReal: number;
  ticketMedio: number;
  pctFull: number;
  pctCatalogo: number;
  custosTotais?: number | null;
  taxasMarketplaceTotais?: number | null;
  faturamentoComCusto?: number;
}

export interface AuditedListing {
  id: string;
  titulo: string;
  grupoProduto: string;
  marketplace: MarketplaceName;
  url: string;
  preco: number;
  precoMedioConcorrentes: number;
  menorPrecoConcorrente: number;
  estoqueAtual: number;
  vendasHoje: number;
  faturamentoHoje: number;
  lucroLiquidoHoje: number;
  lucroUnitario: number;
  margemPct: number;
  full: boolean;
  catalogo: boolean;
  nota: number;
  conforme100: boolean;
  motivosFalha: string[];
  motivoPrincipal: string;
}

export interface WinningListingSummary {
  id: string;
  titulo: string;
  grupoProduto: string;
  marketplace: MarketplaceName;
  url: string;
  preco: number;
  vendasHoje: number;
  faturamentoHoje: number;
  lucroLiquidoHoje: number;
  margemPct: number;
  full: boolean;
  catalogo: boolean;
  nota: number;
  scoreVencedor: number;
}

export interface CompetitorRankingBar {
  nome: string;
  marketplace: string;
  vendasEstimadas: number;
  faturamentoBruto: number;
}

export interface ExecutiveSummaryHistoryPoint {
  usuario: string;
  dataHora: string;
  totalVendasHoje: number;
  faturamentoHoje: number;
  anuncioVencedor: string;
  qtdConformes100: number;
  qtdParaMelhorar: number;
  topConcorrente: string;
  detalhesJson: string;
}

export interface MarketSweepSummaryRow {
  sheetRow?: number;
  usuario: string;
  dataHora: string;
  termoOuGrupo: string;
  marketplace: string;
  precoMin: number;
  precoMed: number;
  precoMax: number;
  totalAnunciosAnalisados: number;
  qtdLojasCatalogo: number;
  pctCatalogo: number;
  lojasPrecoMin: number | string;
  lojasPrecoMed: number | string;
  lojasPrecoMax: number | string;
  campeaoGeralJson: string;
}

export interface ExecutiveSummaryData {
  stats: MyStoreGlobalStats;
  anuncioVencedor: WinningListingSummary | null;
  conformes100: AuditedListing[];
  paraMelhorar: AuditedListing[];
  topConcorrentes: CompetitorRankingBar[];
}

export function computeMyStoreGlobalStats(
  listings: MonitoredListing[]
): MyStoreGlobalStats {
  const myListings = listings.filter((item) => item.tipo === 'Meu Anuncio');
  const anunciosAtivos = myListings.length;
  if (anunciosAtivos === 0) {
    return {
      anunciosAtivos: 0,
      vendasHoje: 0,
      faturamentoBruto: 0,
      lucroLiquidoReal: 0,
      ticketMedio: 0,
      pctFull: 0,
      pctCatalogo: 0,
      custosTotais: null,
      taxasMarketplaceTotais: null,
      faturamentoComCusto: 0,
    };
  }

  let vendasHoje = 0;
  let faturamentoBruto = 0;
  let lucroLiquidoReal = 0;
  let custosTotais = 0;
  let taxasMarketplaceTotais = 0;
  let faturamentoComCusto = 0;
  let itensComCustoEVenda = 0;
  let fullCount = 0;
  let catalogoCount = 0;

  for (const item of myListings) {
    const vendas = Math.max(0, Number(item.vendasHoje) || 0);
    const preco = Math.max(0, Number(item.preco) || 0);
    vendasHoje += vendas;
    faturamentoBruto += vendas * preco;
    if (item.meuCusto > 0) {
      const breakdown = calculatePricingBreakdown({
        precoVenda: preco,
        meuCusto: item.meuCusto,
        impostoPct: item.impostoPct,
        comissaoPct: item.comissaoPct,
        taxaFixa: item.taxaFixa,
        freteEstimado: item.freteEstimado,
      });
      lucroLiquidoReal += vendas * breakdown.lucroLiquido;
      if (vendas > 0) {
        itensComCustoEVenda += 1;
        faturamentoComCusto += vendas * preco;
        custosTotais += vendas * (item.meuCusto + breakdown.impostoRs);
        taxasMarketplaceTotais +=
          vendas * (breakdown.comissaoRs + item.taxaFixa + item.freteEstimado);
      }
    }
    if (item.full) fullCount += 1;
    if (item.catalogo) catalogoCount += 1;
  }

  const ticketMedio = vendasHoje > 0 ? faturamentoBruto / vendasHoje : 0;
  const pctFull = (fullCount / anunciosAtivos) * 100;
  const pctCatalogo = (catalogoCount / anunciosAtivos) * 100;

  return {
    anunciosAtivos,
    vendasHoje,
    faturamentoBruto: Number(faturamentoBruto.toFixed(2)),
    lucroLiquidoReal: Number(lucroLiquidoReal.toFixed(2)),
    ticketMedio: Number(ticketMedio.toFixed(2)),
    pctFull: Number(pctFull.toFixed(1)),
    pctCatalogo: Number(pctCatalogo.toFixed(1)),
    custosTotais:
      itensComCustoEVenda > 0 ? Number(custosTotais.toFixed(2)) : null,
    taxasMarketplaceTotais:
      itensComCustoEVenda > 0
        ? Number(taxasMarketplaceTotais.toFixed(2))
        : null,
    faturamentoComCusto: Number(faturamentoComCusto.toFixed(2)),
  };
}

export function auditMyListings(
  listings: MonitoredListing[],
  storeCompetitors: RankingSeedCompetitor[] = []
): { conformes100: AuditedListing[]; paraMelhorar: AuditedListing[] } {
  const myListings = listings.filter((item) => item.tipo === 'Meu Anuncio');
  const compListings = listings.filter((item) => item.tipo === 'Concorrente');

  const conformes100: AuditedListing[] = [];
  const paraMelhorar: AuditedListing[] = [];

  for (const mine of myListings) {
    const breakdown = calculatePricingBreakdown({
      precoVenda: mine.preco,
      meuCusto: mine.meuCusto,
      impostoPct: mine.impostoPct,
      comissaoPct: mine.comissaoPct,
      taxaFixa: mine.taxaFixa,
      freteEstimado: mine.freteEstimado,
    });

    const sameGroupComps = compListings.filter(
      (c) =>
        c.grupoProduto.trim().toLowerCase() ===
          mine.grupoProduto.trim().toLowerCase() && c.preco > 0
    );

    const catalogComps = storeCompetitors.filter(
      (c) =>
        c.preco > 0 &&
        computeListingTitleSimilarity(mine.titulo, c.titulo) >= 0.45
    );

    const compPrices = [
      ...sameGroupComps.map((c) => c.preco),
      ...catalogComps.map((c) => c.preco),
    ].filter((p) => Number.isFinite(p) && p > 0);

    const precoMedioConcorrentes =
      compPrices.length > 0
        ? Number(
            (
              compPrices.reduce((acc, p) => acc + p, 0) / compPrices.length
            ).toFixed(2)
          )
        : 0;
    const menorPrecoConcorrente =
      compPrices.length > 0 ? Math.min(...compPrices) : 0;

    const motivosFalha: string[] = [];

    if (!mine.catalogo) {
      if (menorPrecoConcorrente > 0 && mine.preco > menorPrecoConcorrente) {
        motivosFalha.push(
          `Perdeu Catálogo — Concorrente ${formatBrl(
            mine.preco - menorPrecoConcorrente
          )} mais barato`
        );
      } else {
        motivosFalha.push('Perdeu Catálogo / Buy Box inativa');
      }
    }

    if (
      precoMedioConcorrentes > 0 &&
      mine.preco > precoMedioConcorrentes
    ) {
      motivosFalha.push(
        `Preço ${formatBrl(
          mine.preco - precoMedioConcorrentes
        )} acima da média dos concorrentes`
      );
    }

    if (!mine.full) {
      motivosFalha.push('Sem envio Full ativo');
    }

    if (mine.vendasHoje <= 0) {
      motivosFalha.push('Sem vendas recentes');
    }

    if (mine.estoqueAtual <= 0) {
      motivosFalha.push('Estoque zerado');
    }

    const faturamentoHoje = Number((mine.vendasHoje * mine.preco).toFixed(2));
    const lucroLiquidoHoje = Number(
      (mine.vendasHoje * breakdown.lucroLiquido).toFixed(2)
    );

    const audited: AuditedListing = {
      id: mine.id,
      titulo: mine.titulo,
      grupoProduto: mine.grupoProduto,
      marketplace: mine.marketplace,
      url: mine.url,
      preco: mine.preco,
      precoMedioConcorrentes,
      menorPrecoConcorrente,
      estoqueAtual: mine.estoqueAtual,
      vendasHoje: mine.vendasHoje,
      faturamentoHoje,
      lucroLiquidoHoje,
      lucroUnitario: breakdown.lucroLiquido,
      margemPct: breakdown.margemPct,
      full: mine.full,
      catalogo: mine.catalogo,
      nota: mine.nota,
      conforme100: motivosFalha.length === 0,
      motivosFalha,
      motivoPrincipal: motivosFalha[0] ?? '100% Conforme',
    };

    if (audited.conforme100) {
      conformes100.push(audited);
    } else {
      paraMelhorar.push(audited);
    }
  }

  conformes100.sort(
    (a, b) => b.vendasHoje - a.vendasHoje || b.lucroLiquidoHoje - a.lucroLiquidoHoje
  );
  paraMelhorar.sort(
    (a, b) =>
      b.motivosFalha.length - a.motivosFalha.length || a.vendasHoje - b.vendasHoje
  );

  return { conformes100, paraMelhorar };
}

export function selectWinningListing(
  listings: MonitoredListing[]
): WinningListingSummary | null {
  const myListings = listings.filter((item) => item.tipo === 'Meu Anuncio');
  if (myListings.length === 0) return null;

  let best: WinningListingSummary | null = null;

  for (const mine of myListings) {
    const breakdown = calculatePricingBreakdown({
      precoVenda: mine.preco,
      meuCusto: mine.meuCusto,
      impostoPct: mine.impostoPct,
      comissaoPct: mine.comissaoPct,
      taxaFixa: mine.taxaFixa,
      freteEstimado: mine.freteEstimado,
    });
    const faturamentoHoje = Number((mine.vendasHoje * mine.preco).toFixed(2));
    const lucroLiquidoHoje = Number(
      (mine.vendasHoje * breakdown.lucroLiquido).toFixed(2)
    );
    const catalogBonus = mine.catalogo ? 25 : 0;
    const fullBonus = mine.full ? 15 : 0;
    const scoreVencedor = Number(
      (
        mine.vendasHoje * 4 +
        Math.max(0, lucroLiquidoHoje) * 0.25 +
        catalogBonus +
        fullBonus
      ).toFixed(2)
    );

    const candidate: WinningListingSummary = {
      id: mine.id,
      titulo: mine.titulo,
      grupoProduto: mine.grupoProduto,
      marketplace: mine.marketplace,
      url: mine.url,
      preco: mine.preco,
      vendasHoje: mine.vendasHoje,
      faturamentoHoje,
      lucroLiquidoHoje,
      margemPct: breakdown.margemPct,
      full: mine.full,
      catalogo: mine.catalogo,
      nota: mine.nota,
      scoreVencedor,
    };

    if (
      !best ||
      candidate.scoreVencedor > best.scoreVencedor ||
      (candidate.scoreVencedor === best.scoreVencedor &&
        candidate.vendasHoje > best.vendasHoje)
    ) {
      best = candidate;
    }
  }

  return best;
}

export function buildTopCompetitorBars(
  listings: MonitoredListing[],
  storeCompetitors: RankingSeedCompetitor[] = []
): CompetitorRankingBar[] {
  const byStore = new Map<string, CompetitorRankingBar>();

  for (const seed of storeCompetitors) {
    const name = seed.lojaConcorrente.trim() || 'Concorrente';
    const current = byStore.get(name) ?? {
      nome: name,
      marketplace: seed.marketplace,
      vendasEstimadas: 0,
      faturamentoBruto: 0,
    };
    current.vendasEstimadas += Math.max(0, seed.vendasPeriodo);
    current.faturamentoBruto = Number(
      (
        current.faturamentoBruto +
        Math.max(0, seed.vendasPeriodo) * Math.max(0, seed.preco)
      ).toFixed(2)
    );
    byStore.set(name, current);
  }

  for (const item of listings) {
    if (item.tipo !== 'Concorrente') continue;
    const label = `${item.marketplace} (${item.grupoProduto})`;
    const current = byStore.get(label) ?? {
      nome: label,
      marketplace: item.marketplace,
      vendasEstimadas: 0,
      faturamentoBruto: 0,
    };
    current.vendasEstimadas += Math.max(0, item.vendasHoje);
    current.faturamentoBruto = Number(
      (
        current.faturamentoBruto +
        Math.max(0, item.vendasHoje) * Math.max(0, item.preco)
      ).toFixed(2)
    );
    byStore.set(label, current);
  }

  return Array.from(byStore.values())
    .sort(
      (a, b) =>
        b.faturamentoBruto - a.faturamentoBruto ||
        b.vendasEstimadas - a.vendasEstimadas
    )
    .slice(0, 8);
}

export function buildExecutiveSummaryData(
  listings: MonitoredListing[],
  storeCompetitors: RankingSeedCompetitor[] = []
): ExecutiveSummaryData {
  const stats = computeMyStoreGlobalStats(listings);
  const anuncioVencedor = selectWinningListing(listings);
  const { conformes100, paraMelhorar } = auditMyListings(
    listings,
    storeCompetitors
  );
  const topConcorrentes = buildTopCompetitorBars(listings, storeCompetitors);

  return {
    stats,
    anuncioVencedor,
    conformes100,
    paraMelhorar,
    topConcorrentes,
  };
}

export function buildExecutiveSummaryHistoryRecord(
  usuario: string,
  dataHoraBr: string,
  summary: ExecutiveSummaryData
): ExecutiveSummaryHistoryPoint {
  const topConc = summary.topConcorrentes[0]?.nome ?? 'Nenhum concorrente';
  const detailsPayload = {
    anunciosAtivos: summary.stats.anunciosAtivos,
    lucroLiquidoReal: summary.stats.lucroLiquidoReal,
    ticketMedio: summary.stats.ticketMedio,
    pctFull: summary.stats.pctFull,
    pctCatalogo: summary.stats.pctCatalogo,
    vencedorScore: summary.anuncioVencedor?.scoreVencedor ?? 0,
  };
  return {
    usuario,
    dataHora: dataHoraBr,
    totalVendasHoje: summary.stats.vendasHoje,
    faturamentoHoje: summary.stats.faturamentoBruto,
    anuncioVencedor: summary.anuncioVencedor?.titulo ?? 'Sem anúncio ativo',
    qtdConformes100: summary.conformes100.length,
    qtdParaMelhorar: summary.paraMelhorar.length,
    topConcorrente: topConc,
    detalhesJson: JSON.stringify(detailsPayload),
  };
}

// ==============================================================================
// 1. VARREDURA COMPETITIVA & AUDITORIA DE CATÁLOGO / FAIXAS DE PREÇO
// ==============================================================================

export interface CompetitivePriceBandDetail {
  faixaId: 'minimo' | 'medio' | 'maximo';
  faixaLabel: string;
  faixaMin: number;
  faixaMax: number;
  qtdAnuncios: number;
  qtdLojas: number;
  lojas: string[];
}

export interface BestCompetitorProfile {
  titulo: string;
  vendedor: string;
  marketplace: 'Mercado Livre' | 'Shopee' | 'Magalu';
  url: string;
  preco: number;
  vendasEstimadas: number;
  nota: number;
  full: boolean;
  catalogo: boolean;
  scoreCruzado: number;
  precificacaoScore: number;
  relevanciaScore: number;
  escalaScore: number;
  justificativa: string;
  isKit?: boolean;
  kitQuantidade?: number;
  tipoOferta?: 'KIT' | 'Unitário';
  precoPorUnidade?: number;
}

export interface CompetitiveSweepAudit {
  totalAnuncios: number;
  totalLojasUnicas: number;
  precoMinimo: number;
  precoMedio: number;
  precoMediano: number;
  precoMaximo: number;
  vendasEstimadasTotal: number;
  qtdLojasCatalogo: number;
  pctLojasCatalogo: number;
  lojasNoCatalogo: string[];
  melhorConcorrente: BestCompetitorProfile | null;
  faixasPreco: CompetitivePriceBandDetail[];
}

export function buildCompetitiveSweepAudit(
  items: RadarListing[]
): CompetitiveSweepAudit {
  if (items.length === 0) {
    return {
      totalAnuncios: 0,
      totalLojasUnicas: 0,
      precoMinimo: 0,
      precoMedio: 0,
      precoMediano: 0,
      precoMaximo: 0,
      vendasEstimadasTotal: 0,
      qtdLojasCatalogo: 0,
      pctLojasCatalogo: 0,
      lojasNoCatalogo: [],
      melhorConcorrente: null,
      faixasPreco: [
        {
          faixaId: 'minimo',
          faixaLabel: 'Faixa Preço Mínimo',
          faixaMin: 0,
          faixaMax: 0,
          qtdAnuncios: 0,
          qtdLojas: 0,
          lojas: [],
        },
        {
          faixaId: 'medio',
          faixaLabel: 'Faixa Preço Médio',
          faixaMin: 0,
          faixaMax: 0,
          qtdAnuncios: 0,
          qtdLojas: 0,
          lojas: [],
        },
        {
          faixaId: 'maximo',
          faixaLabel: 'Faixa Preço Máximo',
          faixaMin: 0,
          faixaMax: 0,
          qtdAnuncios: 0,
          qtdLojas: 0,
          lojas: [],
        },
      ],
    };
  }

  const validPrices = items
    .map((i) => i.preco)
    .filter((p) => Number.isFinite(p) && p > 0)
    .sort((a, b) => a - b);

  const precoMinimo = validPrices.length > 0 ? validPrices[0] : 0;
  const precoMaximo =
    validPrices.length > 0 ? validPrices[validPrices.length - 1] : 0;
  const precoMedio =
    validPrices.length > 0
      ? Number(
          (
            validPrices.reduce((acc, p) => acc + p, 0) / validPrices.length
          ).toFixed(2)
        )
      : 0;
  const precoMediano =
    validPrices.length > 0
      ? validPrices[Math.floor(validPrices.length / 2)]
      : 0;

  const vendasEstimadasTotal = items.reduce(
    (acc, it) => acc + Math.max(0, Math.round(it.vendasEstimadas || 0)),
    0
  );

  const uniqueStores = new Set<string>();
  const catalogStores = new Set<string>();
  for (const it of items) {
    const storeName = (it.vendedor || `${it.marketplace} Brasil`).trim();
    uniqueStores.add(storeName);
    if (it.catalogo) {
      catalogStores.add(storeName);
    }
  }

  const totalLojasUnicas = uniqueStores.size;
  const qtdLojasCatalogo = catalogStores.size;
  const pctLojasCatalogo =
    totalLojasUnicas > 0
      ? Number(((qtdLojasCatalogo / totalLojasUnicas) * 100).toFixed(1))
      : 0;

  // Divisão em 3 faixas reais: Mínimo, Médio, Máximo
  const spread = Math.max(0, precoMaximo - precoMinimo);
  const cutLow = Number((precoMinimo + spread * 0.33).toFixed(2));
  const cutHigh = Number((precoMinimo + spread * 0.67).toFixed(2));

  const minBandStores = new Set<string>();
  const midBandStores = new Set<string>();
  const maxBandStores = new Set<string>();
  let minBandCount = 0;
  let midBandCount = 0;
  let maxBandCount = 0;

  for (const it of items) {
    const storeName = (it.vendedor || `${it.marketplace} Brasil`).trim();
    if (spread < 0.01) {
      midBandCount += 1;
      midBandStores.add(storeName);
    } else if (it.preco <= cutLow) {
      minBandCount += 1;
      minBandStores.add(storeName);
    } else if (it.preco >= cutHigh) {
      maxBandCount += 1;
      maxBandStores.add(storeName);
    } else {
      midBandCount += 1;
      midBandStores.add(storeName);
    }
  }

  const faixasPreco: CompetitivePriceBandDetail[] = [
    {
      faixaId: 'minimo',
      faixaLabel: 'Faixa Preço Mínimo',
      faixaMin: precoMinimo,
      faixaMax: spread < 0.01 ? precoMinimo : cutLow,
      qtdAnuncios: minBandCount,
      qtdLojas: minBandStores.size,
      lojas: Array.from(minBandStores),
    },
    {
      faixaId: 'medio',
      faixaLabel: 'Faixa Preço Médio',
      faixaMin: spread < 0.01 ? precoMinimo : cutLow,
      faixaMax: spread < 0.01 ? precoMaximo : cutHigh,
      qtdAnuncios: midBandCount,
      qtdLojas: midBandStores.size,
      lojas: Array.from(midBandStores),
    },
    {
      faixaId: 'maximo',
      faixaLabel: 'Faixa Preço Máximo',
      faixaMin: spread < 0.01 ? precoMaximo : cutHigh,
      faixaMax: precoMaximo,
      qtdAnuncios: maxBandCount,
      qtdLojas: maxBandStores.size,
      lojas: Array.from(maxBandStores),
    },
  ];

  // Identifica Melhor Concorrente cruzando Precificação + Relevância + Escala
  const maxSalesInSample = Math.max(
    ...items.map((i) => Math.max(i.vendasEstimadas || 0, i.avaliacoes || 0)),
    1
  );

  let melhorConcorrente: BestCompetitorProfile | null = null;
  for (const it of items) {
    // 1. Precificação (0-100): quanto mais próximo/abaixo do mediano sem estar suspeitamente quebrado
    let precificacaoScore = 60;
    if (precoMediano > 0 && it.preco > 0) {
      const ratio = it.preco / precoMediano;
      if (ratio <= 0.92) precificacaoScore = 96;
      else if (ratio <= 1.0) precificacaoScore = 90;
      else if (ratio <= 1.08) precificacaoScore = 76;
      else if (ratio <= 1.2) precificacaoScore = 58;
      else precificacaoScore = 35;
    }

    // 2. Relevância (0-100): nota + Catálogo + Full
    const ratingPart = it.nota > 0 ? (it.nota / 5) * 45 : 22;
    const catPart = it.catalogo ? 30 : 8;
    const fullPart = it.full ? 25 : 5;
    const relevanciaScore = Math.min(100, Math.round(ratingPart + catPart + fullPart));

    // 3. Escala (0-100): volume relativo normalizado logaritmicamente
    const vol = Math.max(it.vendasEstimadas || 0, it.avaliacoes || 0);
    const escalaScore =
      vol > 0
        ? Math.min(
            100,
            Math.round((Math.log10(vol + 1) / Math.log10(maxSalesInSample + 1)) * 100)
          )
        : 15;

    const scoreCruzado = Number(
      (
        precificacaoScore * 0.34 +
        relevanciaScore * 0.36 +
        escalaScore * 0.3
      ).toFixed(1)
    );

    if (
      !melhorConcorrente ||
      scoreCruzado > melhorConcorrente.scoreCruzado ||
      (scoreCruzado === melhorConcorrente.scoreCruzado &&
        it.vendasEstimadas > melhorConcorrente.vendasEstimadas)
    ) {
      const kitInfo = detectOfferKitVsUnit(it.titulo, '', it.preco);
      melhorConcorrente = {
        titulo: it.titulo,
        vendedor: it.vendedor,
        marketplace: it.marketplace,
        url: it.url,
        preco: it.preco,
        vendasEstimadas: it.vendasEstimadas,
        nota: it.nota,
        full: it.full,
        catalogo: it.catalogo,
        scoreCruzado,
        precificacaoScore,
        relevanciaScore,
        escalaScore,
        isKit: it.isKit ?? kitInfo.isKit,
        kitQuantidade: it.kitQuantidade ?? kitInfo.kitQuantidade,
        tipoOferta: it.tipoOferta ?? kitInfo.tipoOferta,
        precoPorUnidade: it.precoPorUnidade ?? kitInfo.precoPorUnidade,
        justificativa: `Combina preço ${
          it.preco <= precoMediano ? 'abaixo/na mediana' : 'competitivo'
        } (${formatBrl(it.preco)}), ${
          it.catalogo ? 'Catálogo/Buy Box ativo' : 'anúncio individual'
        }${it.full ? ' com envio Full' : ''} e escala de ${
          it.vendasEstimadas
        } vendas/avaliações.`,
      };
    }
  }

  return {
    totalAnuncios: items.length,
    totalLojasUnicas,
    precoMinimo,
    precoMedio,
    precoMediano,
    precoMaximo,
    vendasEstimadasTotal,
    qtdLojasCatalogo,
    pctLojasCatalogo,
    lojasNoCatalogo: Array.from(catalogStores),
    melhorConcorrente,
    faixasPreco,
  };
}

// ==============================================================================
// 2. SUGESTÕES AUTOMÁTICAS PARA GESTÃO DOS MEUS ANÚNCIOS
// ==============================================================================

export interface ListingSuggestion {
  listingId: string;
  grupoProduto: string;
  marketplace: MarketplaceName;
  titulo: string;
  prioridade: 'alta' | 'media' | 'oportunidade';
  categoria: 'Buy Box' | 'Logística Full' | 'Margem' | 'Estoque';
  acaoCurta: string;
  detalhe: string;
  precoSugerido?: number;
}

export function generateListingSuggestions(
  listings: MonitoredListing[],
  storeCompetitors: RankingSeedCompetitor[] = []
): ListingSuggestion[] {
  const myListings = listings.filter((l) => l.tipo === 'Meu Anuncio');
  const compListings = listings.filter((l) => l.tipo === 'Concorrente');
  const suggestions: ListingSuggestion[] = [];

  for (const mine of myListings) {
    const breakdown = calculatePricingBreakdown({
      precoVenda: mine.preco,
      meuCusto: mine.meuCusto,
      impostoPct: mine.impostoPct,
      comissaoPct: mine.comissaoPct,
      taxaFixa: mine.taxaFixa,
      freteEstimado: mine.freteEstimado,
    });

    const sameGroupPrices = compListings
      .filter(
        (c) =>
          c.grupoProduto.trim().toLowerCase() ===
            mine.grupoProduto.trim().toLowerCase() && c.preco > 0
      )
      .map((c) => c.preco);
    const similarCatalogPrices = storeCompetitors
      .filter(
        (c) =>
          c.preco > 0 &&
          computeListingTitleSimilarity(mine.titulo, c.titulo) >= 0.45
      )
      .map((c) => c.preco);
    const allCompPrices = [...sameGroupPrices, ...similarCatalogPrices];
    const minCompPrice =
      allCompPrices.length > 0 ? Math.min(...allCompPrices) : 0;

    if (!mine.catalogo && minCompPrice > 0 && mine.preco > minCompPrice) {
      const targetPrice = Number(Math.max(minCompPrice - 0.5, breakdown.precoEquilibrio).toFixed(2));
      suggestions.push({
        listingId: mine.id,
        grupoProduto: mine.grupoProduto,
        marketplace: mine.marketplace,
        titulo: mine.titulo,
        prioridade: 'alta',
        categoria: 'Buy Box',
        acaoCurta: `Ajustar preço para ${formatBrl(targetPrice)} para disputar Buy Box`,
        detalhe: `Menor concorrente em ${formatBrl(
          minCompPrice
        )}. Ponto de equilíbrio atual: ${formatBrl(breakdown.precoEquilibrio)}.`,
        precoSugerido: targetPrice,
      });
    } else if (!mine.catalogo) {
      suggestions.push({
        listingId: mine.id,
        grupoProduto: mine.grupoProduto,
        marketplace: mine.marketplace,
        titulo: mine.titulo,
        prioridade: 'media',
        categoria: 'Buy Box',
        acaoCurta: 'Vincular SKU ao Catálogo do marketplace',
        detalhe:
          'Anúncios em Catálogo concentram o Buy Box principal e reduzem o CPA orgânico.',
      });
    }

    if (!mine.full) {
      suggestions.push({
        listingId: mine.id,
        grupoProduto: mine.grupoProduto,
        marketplace: mine.marketplace,
        titulo: mine.titulo,
        prioridade: 'media',
        categoria: 'Logística Full',
        acaoCurta: 'Ativar envio Full para elevar conversão',
        detalhe:
          'A entrega no mesmo dia/dia seguinte via Full aumenta a temperatura de ranqueamento.',
      });
    }

    if (mine.preco > 0 && breakdown.margemPct < 10) {
      const targetMarginPrice = Number(
        Math.max(mine.preco * 1.08, breakdown.precoEquilibrio * 1.15).toFixed(2)
      );
      suggestions.push({
        listingId: mine.id,
        grupoProduto: mine.grupoProduto,
        marketplace: mine.marketplace,
        titulo: mine.titulo,
        prioridade: breakdown.margemPct <= 0 ? 'alta' : 'media',
        categoria: 'Margem',
        acaoCurta: `Margem crítica (${breakdown.margemPct.toFixed(1)}%) — revisar custo ou preço`,
        detalhe: `Lucro líquido atual de ${formatBrl(
          breakdown.lucroLiquido
        )}/un. Sugestão para ~15% de margem: ${formatBrl(targetMarginPrice)}.`,
        precoSugerido: targetMarginPrice,
      });
    }

    if (mine.estoqueAtual <= 5 && mine.vendasHoje > 0) {
      suggestions.push({
        listingId: mine.id,
        grupoProduto: mine.grupoProduto,
        marketplace: mine.marketplace,
        titulo: mine.titulo,
        prioridade: 'alta',
        categoria: 'Estoque',
        acaoCurta: `Repor estoque urgentemente (${mine.estoqueAtual} un. restantes)`,
        detalhe:
          'Estoque crítico derruba a relevância no algoritmo antes de zerar.',
      });
    }
  }

  const order: Record<ListingSuggestion['prioridade'], number> = {
    alta: 0,
    media: 1,
    oportunidade: 2,
  };
  return suggestions.sort((a, b) => order[a.prioridade] - order[b.prioridade]);
}

// ==============================================================================
// 3. RELATÓRIO TOP NICHO POR CATEGORIA (BRASIL)
// ==============================================================================

export interface CategoryTopProduct {
  produto: string;
  marketplaceDominante: string;
  precoMedio: number;
  vendasMensaisEst: number;
  pctFull: number;
  pctCatalogo: number;
  destaqueEstrategia: string;
  urlReferencia: string;
}

export interface CategoryDemandPoint {
  mes: string;
  indiceDemanda: number;
}

export interface CategoryTrendReport {
  categoria: string;
  ticketMedio: number;
  crescimentoDemandaPct: number;
  nivelConcorrencia: 'Baixa' | 'Moderada' | 'Alta';
  oportunidadeEntrada: string;
  curvaDemandaMensal: CategoryDemandPoint[];
  topProdutos: CategoryTopProduct[];
  recomendacoesPraticas: string[];
  groundingUrls: string[];
  sourcesUsed?: string[];
  origemDados?: DataOriginType;
}

// ==============================================================================
// 4. RANKING GERAL INTELIGENTE (FOCO EM ESTRUTURA / CAMPANHA VENCEDORA)
// ==============================================================================

export interface IntelligentCampaignRankItem {
  id: string;
  posicao: number;
  estruturaCampanha: string;
  tituloOferta: string;
  marketplace: 'Mercado Livre' | 'Shopee' | 'Magalu';
  url: string;
  preco: number;
  estrategiaPreco: string;
  freteEstrategia: string;
  full: boolean;
  catalogo: boolean;
  conversaoEstPct: number;
  vendasEst: number;
  faturamentoEst: number;
  tendencia: TrendDirection;
  sparklineSeries: number[];
  scoreEstrategia: number;
  escalabilidade: ScalabilityLevel;
}

export function buildIntelligentCampaignRankings(
  items: RadarListing[],
  filterPlatform: RadarPlatformTab = 'todos'
): IntelligentCampaignRankItem[] {
  const filtered = items.filter((it) =>
    filterPlatform === 'todos' ? true : matchesRadarPlatformUrl(it.url, filterPlatform)
  );
  if (filtered.length === 0) return [];

  const sortedPrices = filtered
    .map((i) => i.preco)
    .filter((p) => p > 0)
    .sort((a, b) => a - b);
  const medianPrice =
    sortedPrices.length > 0
      ? sortedPrices[Math.floor(sortedPrices.length / 2)]
      : 0;

  return filtered
    .map((it, idx) => {
      const priceDiffPct =
        medianPrice > 0 ? ((it.preco - medianPrice) / medianPrice) * 100 : 0;
      const estrategiaPreco =
        priceDiffPct <= -5
          ? `Agressiva (${Math.abs(priceDiffPct).toFixed(0)}% abaixo da mediana)`
          : priceDiffPct <= 5
            ? 'Alinhada à mediana do nicho'
            : `Premium (+${priceDiffPct.toFixed(0)}% acima da mediana)`;

      const freteEstrategia = it.full
        ? 'Fulfillment / Entrega Full Prioritária'
        : it.preco >= 79 && it.marketplace === 'Mercado Livre'
          ? 'Frete Grátis ML (acima de R$ 79)'
          : 'Frete Padrão / Cupom de Envio';

      const estruturaTags = [
        it.catalogo ? 'Catálogo Buy Box' : 'Anúncio Individual SEO',
        it.full ? 'Full Ativo' : 'Envio Normal',
        priceDiffPct <= 0 ? 'Preço Competitivo' : 'Ticket Premium',
      ];
      const estruturaCampanha = `Campanha #${idx + 1} · ${estruturaTags.join(' + ')}`;

      const baseConv = 1.4;
      const fullBoost = it.full ? 1.15 : 0;
      const catBoost = it.catalogo ? 0.85 : 0.2;
      const ratingBoost = it.nota >= 4.7 ? 0.65 : it.nota >= 4.3 ? 0.3 : 0;
      const priceBoost = priceDiffPct <= 0 ? 0.55 : 0;
      const conversaoEstPct = Number(
        Math.min(6.8, baseConv + fullBoost + catBoost + ratingBoost + priceBoost).toFixed(1)
      );

      const vol = Math.max(it.vendasEstimadas || 0, it.avaliacoes || 0);
      const basePt = Math.max(1, Math.round(vol * 0.68));
      const sparklineSeries: number[] =
        it.temperatura >= 75
          ? [basePt, Math.round(vol * 0.76), Math.round(vol * 0.85), Math.round(vol * 0.94), vol]
          : it.temperatura >= 50
            ? [Math.round(vol * 0.96), vol, Math.round(vol * 0.98), Math.round(vol * 1.01), vol]
            : [Math.round(vol * 1.25), Math.round(vol * 1.15), Math.round(vol * 1.08), Math.round(vol * 1.02), vol];

      const tendencia = inferListingTrend(sparklineSeries);
      const escalabilidade = inferListingScalability(vol, tendencia);
      const faturamentoEst = Number((vol * it.preco).toFixed(2));

      return {
        id: it.id,
        posicao: idx + 1,
        estruturaCampanha,
        tituloOferta: it.titulo,
        marketplace: it.marketplace,
        url: it.url,
        preco: it.preco,
        estrategiaPreco,
        freteEstrategia,
        full: it.full,
        catalogo: it.catalogo,
        conversaoEstPct,
        vendasEst: vol,
        faturamentoEst,
        tendencia,
        sparklineSeries,
        scoreEstrategia: it.temperatura,
        escalabilidade,
      };
    })
    .sort((a, b) => b.scoreEstrategia - a.scoreEstrategia || b.vendasEst - a.vendasEst)
    .map((item, idx) => ({
      ...item,
      posicao: idx + 1,
      estruturaCampanha: item.estruturaCampanha.replace(/^Campanha #\d+/, `Campanha #${idx + 1}`),
    }));
}

// ==============================================================================
// 5. PONTUAÇÃO OFICIAL DA FÁBRICA DE ANÚNCIOS (0 A 100)
// ==============================================================================

export interface AdFactorySeoTitleItem {
  opcao: number;
  titulo: string;
  caracteres: number;
}

export interface AdFactoryObjectionItem {
  pergunta: string;
  resposta_conversao: string;
}

export interface AdFactoryBenefitItem {
  caracteristica: string;
  beneficio_real: string;
}

export interface AdFactoryComparisonItem {
  criterio: string;
  meu_produto: string;
  outras_opcoes: string;
}

export interface AdFactoryAbTestItem {
  ordem: number;
  variacao_isolada: string;
  o_que_testar: string;
  metrica_observar: string;
  dias_teste: number;
}

export interface AdFactoryBattleScore {
  nota_novo_anuncio: number;
  nota_concorrente: number;
  veredito: string;
  vantagens_novo: string[];
}

export interface AdFactoryStrategyOutput {
  objecoes_15: AdFactoryObjectionItem[];
  top_5_objecoes: string[];
  beneficios_tabela: AdFactoryBenefitItem[];
  beneficios_3_frases: string[];
  beneficio_destaque: string;
  titulos_seo: AdFactorySeoTitleItem[];
  top_3_titulos_explicados: Array<{ titulo: string; por_que_funciona: string }>;
  descricao_pronta: string;
  comparativo_honesto: AdFactoryComparisonItem[];
  comparativo_frase_fechamento: string;
  plano_teste_ab: AdFactoryAbTestItem[];
  placar_batalha: AdFactoryBattleScore;
}

export interface AdFactoryQualityScoreBreakdown {
  total: number; // 0 a 100
  seoTitulo: number; // 0 a 25
  quebraObjecoes: number; // 0 a 25
  forcaBeneficios: number; // 0 a 25
  competitividadeOferta: number; // 0 a 25
  nivel: 'Campeão' | 'Forte' | 'Competitivo' | 'Precisa Ajustes';
  observacoes: string[];
}

export function truncateSeoTitle60(raw: string): string {
  const clean = String(raw || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= 60) return clean;
  const sliced = clean.slice(0, 60);
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > 28 ? sliced.slice(0, lastSpace) : sliced).trim();
}

export const FORBIDDEN_GENERIC_SEO_TERMS: string[] = [
  'melhor do mercado',
  'o melhor',
  'incrivel',
  'imperdivel',
  'maravilhoso',
  'fantastico',
  'espetacular',
  'sensacional',
  'revolucionario',
  'qualidade incomparavel',
  'promocao imperdivel',
  'super oferta',
  'oportunidade unica',
  'top de linha',
  'nota 1000',
  '100% perfeito',
  'barato demais',
  'mais barato',
];

export function detectGenericSeoAdjectives(text: string): string[] {
  const norm = normalizeRankingText(String(text || ''));
  if (!norm) return [];
  const found: string[] = [];
  for (const term of FORBIDDEN_GENERIC_SEO_TERMS) {
    const cleanTerm = normalizeRankingText(term);
    if (cleanTerm && norm.includes(cleanTerm)) {
      found.push(term);
    }
  }
  return found;
}

export function calculateAdFactoryQualityScore(params: {
  produto: string;
  strategy: Partial<AdFactoryStrategyOutput>;
  realKeywords?: string[];
  garantiasBrindes?: string;
  faixaPreco?: string;
  hasCompetitorLink?: boolean;
}): AdFactoryQualityScoreBreakdown {
  const {
    produto,
    strategy,
    realKeywords = [],
    garantiasBrindes = '',
    faixaPreco = '',
    hasCompetitorLink = false,
  } = params;

  const observacoes: string[] = [];

  // 1. SEO do Título (0-25) — com verificação anti-adjetivos genéricos
  const titles = Array.isArray(strategy.titulos_seo) ? strategy.titulos_seo : [];
  const validTitles = titles.filter(
    (t) =>
      typeof t?.titulo === 'string' &&
      t.titulo.trim().length >= 30 &&
      t.titulo.trim().length <= 60
  );
  const productTokens = normalizeRankingText(produto)
    .split(' ')
    .filter((tok) => tok.length > 2 && !RANKING_STOPWORDS.has(tok));
  const kwPool = Array.from(
    new Set([
      ...realKeywords.map((k) => normalizeRankingText(k)),
      ...productTokens,
    ])
  ).filter(Boolean);

  let titlesFrontLoaded = 0;
  const genericInTitles = new Set<string>();
  for (const t of titles) {
    const rawT = String(t?.titulo || '');
    for (const g of detectGenericSeoAdjectives(rawT)) {
      genericInTitles.add(g);
    }
    const normT = normalizeRankingText(rawT);
    const head = normT.slice(0, 26);
    if (kwPool.some((kw) => kw.length > 2 && head.includes(kw))) {
      titlesFrontLoaded += 1;
    }
  }

  let seoTitulo = 0;
  seoTitulo += Math.min(10, validTitles.length);
  seoTitulo += Math.min(9, Math.round((titlesFrontLoaded / Math.max(1, titles.length || 1)) * 9));
  const top3Expl = Array.isArray(strategy.top_3_titulos_explicados)
    ? strategy.top_3_titulos_explicados.length
    : 0;
  seoTitulo += Math.min(4, Math.round((top3Expl / 3) * 4));
  seoTitulo += realKeywords.length >= 5 ? 2 : realKeywords.length > 0 ? 1 : 0;
  if (genericInTitles.size > 0) {
    seoTitulo = Math.max(0, seoTitulo - Math.min(6, genericInTitles.size * 2));
    observacoes.push(
      `Remova termos genéricos/subjetivos dos títulos (${Array.from(genericInTitles).join(', ')}).`
    );
  }
  seoTitulo = Math.max(0, Math.min(25, Math.round(seoTitulo)));
  if (seoTitulo < 20) {
    observacoes.push(
      'Alinhe mais variações de título técnico (45–60 chars) com a palavra-chave líder no início e especificações reais.'
    );
  }

  // 2. Quebra de Objeções (0-25)
  const obj15 = Array.isArray(strategy.objecoes_15) ? strategy.objecoes_15 : [];
  const top5Obj = Array.isArray(strategy.top_5_objecoes)
    ? strategy.top_5_objecoes
    : [];
  const descText = String(strategy.descricao_pronta || '').trim();
  const hasFaqInDesc = /faq|perguntas|d[úu]vidas/i.test(descText);

  let quebraObjecoes = 0;
  quebraObjecoes += Math.min(12, Math.round((obj15.length / 15) * 12));
  quebraObjecoes += Math.min(6, Math.round((top5Obj.length / 5) * 6));
  quebraObjecoes += hasFaqInDesc ? 5 : descText.length >= 250 ? 3 : 0;
  quebraObjecoes += obj15.filter((o) => String(o?.resposta_conversao || '').trim().length >= 18).length >= 10 ? 2 : 0;
  quebraObjecoes = Math.max(0, Math.min(25, Math.round(quebraObjecoes)));
  if (quebraObjecoes < 20) {
    observacoes.push(
      'Garanta 15 objeções respondidas e mantenha o bloco de FAQ completo na descrição pronta.'
    );
  }

  // 3. Força dos Benefícios & Estrutura Técnica (0-25)
  const benTabela = Array.isArray(strategy.beneficios_tabela)
    ? strategy.beneficios_tabela
    : [];
  const benFrases = Array.isArray(strategy.beneficios_3_frases)
    ? strategy.beneficios_3_frases
    : [];
  const destaque = String(strategy.beneficio_destaque || '').trim();
  const genericInDesc = detectGenericSeoAdjectives(descText);

  let forcaBeneficios = 0;
  forcaBeneficios += Math.min(10, Math.round((benTabela.length / 6) * 10));
  forcaBeneficios += Math.min(6, benFrases.length * 2);
  forcaBeneficios += destaque.length >= 20 ? 4 : destaque.length > 0 ? 2 : 0;
  forcaBeneficios += descText.length >= 450 ? 5 : descText.length >= 200 ? 3 : 1;
  if (genericInDesc.length > 0) {
    forcaBeneficios = Math.max(0, forcaBeneficios - Math.min(5, genericInDesc.length * 2));
    observacoes.push(
      `Substitua adjetivos genéricos na descrição (${genericInDesc.join(', ')}) por especificações técnicas mensuráveis.`
    );
  }
  forcaBeneficios = Math.max(0, Math.min(25, Math.round(forcaBeneficios)));
  if (forcaBeneficios < 20) {
    observacoes.push(
      'Reforce a estrutura Gancho + Ficha Técnica Real + Benefícios práticos comprováveis.'
    );
  }

  // 4. Competitividade de Oferta (0-25)
  const compList = Array.isArray(strategy.comparativo_honesto)
    ? strategy.comparativo_honesto
    : [];
  const abPlan = Array.isArray(strategy.plano_teste_ab)
    ? strategy.plano_teste_ab
    : [];
  const placarNota = Number(strategy.placar_batalha?.nota_novo_anuncio ?? 0);

  let competitividadeOferta = 0;
  competitividadeOferta += Math.min(8, Math.round((compList.length / 5) * 8));
  competitividadeOferta += Math.min(6, Math.round((abPlan.length / 4) * 6));
  if (placarNota > 0) {
    competitividadeOferta += Math.min(6, Math.round((placarNota / 10) * 6));
  } else {
    competitividadeOferta += 4;
  }
  competitividadeOferta += garantiasBrindes.trim().length >= 6 ? 3 : 1;
  competitividadeOferta += faixaPreco.trim().length >= 3 || hasCompetitorLink ? 2 : 1;
  competitividadeOferta = Math.max(0, Math.min(25, Math.round(competitividadeOferta)));
  if (competitividadeOferta < 20) {
    observacoes.push(
      'Inclua garantias claras, nota fiscal, comparativo honesto completo e rode o plano de Teste A/B.'
    );
  }

  const total = Math.max(
    0,
    Math.min(
      100,
      seoTitulo + quebraObjecoes + forcaBeneficios + competitividadeOferta
    )
  );

  const nivel: AdFactoryQualityScoreBreakdown['nivel'] =
    total >= 88
      ? 'Campeão'
      : total >= 74
        ? 'Forte'
        : total >= 58
          ? 'Competitivo'
          : 'Precisa Ajustes';

  if (observacoes.length === 0) {
    observacoes.push(
      'Anúncio com SEO técnico estruturado, zero adjetivos genéricos e alta competitividade nos 4 pilares.'
    );
  }

  return {
    total,
    seoTitulo,
    quebraObjecoes,
    forcaBeneficios,
    competitividadeOferta,
    nivel,
    observacoes,
  };
}

// ==============================================================================
// 6. RESGATE DE ANÚNCIO POR LINK (.COM.BR) — DIAGNÓSTICO E ALTERAÇÕES PRONTAS
// ==============================================================================

export type AdRescueBottleneckTag =
  | 'Tráfego/SEO'
  | 'Preço fora da faixa'
  | 'Falta de Full/Catálogo'
  | 'Quebra de Objeções';

export interface AdRescueAnalyzedListing {
  url: string;
  marketplace: 'Mercado Livre' | 'Shopee' | 'Magalu' | 'Manual';
  titulo: string;
  preco: number;
  fotos: number;
  posicaoEstimada: number | null;
  full: boolean;
  catalogo: boolean;
  visitas30d: number;
  vendas30d: number;
  taxaConversaoPct: number;
  precoMedioConcorrencia: number;
  precoMinConcorrencia: number;
  concorrentesDiretos: Array<{
    titulo: string;
    vendedor: string;
    preco: number;
    full: boolean;
    catalogo: boolean;
    url: string;
  }>;
  fonteDados: string;
  origemDados?: DataOriginType;
  precoOrigem?: DataOriginType;
  fotosOrigem?: DataOriginType;
}

export interface AdRescueDiagnosisResult {
  listing: AdRescueAnalyzedListing;
  gargalosDetectados: AdRescueBottleneckTag[];
  gargaloPrincipal: AdRescueBottleneckTag;
  diagnosticoResumo: string;
  palavrasChaveReais?: string[];
  descriptionMode?: 'melhorar' | 'criar_do_zero';
  categoriaNome?: string;
  alteracoesProntas: {
    novosTitulosSeo: string[];
    novaAbertura: string;
    novaDescricaoCompleta: string;
    precoSugerido: number;
    justificativaPreco: string;
    checklistMelhoria: string[];
  };
}

export function estimateBrazilFallbackPriceFromTitle(titulo: string): number {
  const norm = String(titulo || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (!norm) return 79.9;
  const kgMatch = norm.match(/\b(\d+(?:[.,]\d+)?)\s*kg\b/);
  if (kgMatch) {
    const kg = Number(kgMatch[1].replace(',', '.')) || 1;
    if (kg >= 14) return 164.9;
    if (kg >= 9) return 124.9;
    if (kg >= 3) return 79.9;
    return 44.9;
  }
  const kitInfo = detectOfferKitVsUnit(titulo, '', 0);
  if (/tapete\s+higienic/i.test(norm)) {
    return kitInfo.kitQuantidade >= 30 ? 84.9 : 59.9;
  }
  if (/sache|lata|pouch/i.test(norm)) {
    return kitInfo.isKit ? Number((kitInfo.kitQuantidade * 4.5 + 9.9).toFixed(2)) : 32.9;
  }
  if (/antipulga|simparic|nexgard|bravecto|coleira/i.test(norm)) {
    return 119.9;
  }
  if (/arranhador|casinha|cama|caminha|caixa\s+transporte/i.test(norm)) {
    return 139.9;
  }
  if (kitInfo.isKit) {
    return Number(Math.max(49.9, kitInfo.kitQuantidade * 24.9).toFixed(2));
  }
  let hash = 0;
  for (let i = 0; i < norm.length; i += 1) {
    hash = (hash * 31 + norm.charCodeAt(i)) % 997;
  }
  return Number((49.9 + (hash % 8) * 10).toFixed(2));
}

export function cleanAdRescueCopyText(rawText: string): string {
  const input = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!input) return '';

  const headerLinePattern =
    /^\s*(?:[#*>\-_]+\s*)?(?:\d+\s*[\.\)\-:\s]+)?(?:GANCHO|ABERTURA(?:\s+ESTRAT[ÉE]GICA)?|FICHA\s+T[ÉE]CNICA(?:\s+REAL)?|QUEBRA\s+DE\s+OBJE[ÇC][ÕO]ES(?:\s*\(?\s*FAQ\s*\)?)?|FAQ|GARANTIA(?:\s+E\s+CTA)?|CTA)\s*(?:[:\-–]\s*)?$/i;
  const inlinePrefixPattern =
    /^\s*(?:[#*>\-_]+\s*)?(?:\d+\s*[\.\)\-:\s]+)?(?:GANCHO|ABERTURA(?:\s+ESTRAT[ÉE]GICA)?|FICHA\s+T[ÉE]CNICA(?:\s+REAL)?|QUEBRA\s+DE\s+OBJE[ÇC][ÕO]ES(?:\s*\(?\s*FAQ\s*\)?)?|FAQ|GARANTIA(?:\s+E\s+CTA)?)\s*[:\-–]\s+/i;

  const cleanedLines: string[] = [];
  for (const originalLine of input.split('\n')) {
    let line = originalLine.trimEnd();
    if (headerLinePattern.test(line)) {
      if (cleanedLines.length > 0 && cleanedLines[cleanedLines.length - 1] !== '') {
        cleanedLines.push('');
      }
      continue;
    }
    line = line.replace(inlinePrefixPattern, '').trimEnd();
    line = line.replace(/^\s*[-*]\s+/, '• ');
    if (line === '' && cleanedLines[cleanedLines.length - 1] === '') {
      continue;
    }
    cleanedLines.push(line);
  }

  return cleanedLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export interface AdRescueAttributeSignal {
  id?: string;
  name: string;
  valueName: string;
}

const FORBIDDEN_RESCUE_TITLE_TERMS: string[] = [
  'promocao',
  'frete gratis',
  'gratis',
  'oferta',
  'desconto',
  'liquidacao',
  'queima de estoque',
  'imperdivel',
  'melhor do mercado',
  'o melhor',
  'incrivel',
  'maravilhoso',
  'fantastico',
  'espetacular',
  'sensacional',
  'revolucionario',
  'super oferta',
  'oportunidade unica',
  'top de linha',
  'nota 1000',
  '100% perfeito',
  'barato demais',
  'mais barato',
  'barato',
];

export function hasForbiddenAdRescueTitleTerm(text: string): boolean {
  const norm = normalizeRankingText(String(text || ''));
  if (!norm) return false;
  const padded = ` ${norm} `;
  for (const term of FORBIDDEN_RESCUE_TITLE_TERMS) {
    const clean = normalizeRankingText(term);
    if (!clean) continue;
    if (padded.includes(` ${clean} `)) {
      return true;
    }
  }
  return false;
}

export function isTitleRepeatingOriginal(
  candidateTitle: string,
  originalTitle: string
): boolean {
  const candNorm = normalizeRankingText(candidateTitle).replace(/[^a-z0-9\s]/g, '').trim();
  const origNorm = normalizeRankingText(originalTitle).replace(/[^a-z0-9\s]/g, '').trim();
  if (!candNorm || !origNorm) return false;
  if (candNorm === origNorm) return true;
  if (origNorm.length >= 18 && (candNorm.startsWith(origNorm) || origNorm.startsWith(candNorm))) {
    return true;
  }

  const candTokens = candNorm.split(/\s+/).filter((t) => t.length >= 2 && !RANKING_STOPWORDS.has(t));
  const origTokens = origNorm.split(/\s+/).filter((t) => t.length >= 2 && !RANKING_STOPWORDS.has(t));
  if (candTokens.length === 0 || origTokens.length === 0) return false;

  const origSet = new Set(origTokens);
  const candSet = new Set(candTokens);
  const intersection = candTokens.filter((t) => origSet.has(t)).length;
  const jaccard = intersection / Math.max(1, new Set([...candTokens, ...origTokens]).size);

  // If almost identical token set AND starts with the exact same 3 words, treat as repetitive
  const samePrefix =
    candTokens.slice(0, 3).join(' ') === origTokens.slice(0, 3).join(' ');
  if (jaccard >= 0.85 && samePrefix) {
    return true;
  }
  if (candSet.size === origSet.size && jaccard >= 0.95) {
    return true;
  }
  return false;
}

function cleanTitleTokenText(raw: string): string {
  return String(raw || '')
    .replace(/[|•/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractRescueProductSignals(params: {
  titulo: string;
  atributosReais?: AdRescueAttributeSignal[];
  palavrasChaveReais?: string[];
  concorrentesTitulos?: string[];
}): {
  brand: string;
  weightOrQty: string;
  flavorOrVariant: string;
  targetAudience: string;
  materialOrModel: string;
  coreProduct: string;
  extraKeywords: string[];
} {
  const attrs = params.atributosReais || [];
  const findAttr = (keys: string[]): string => {
    for (const a of attrs) {
      const idU = String(a.id || '').toUpperCase();
      const nameL = normalizeRankingText(a.name || '');
      if (keys.some((k) => idU.includes(k) || nameL.includes(k.toLowerCase()))) {
        const val = cleanTitleTokenText(a.valueName);
        if (val && !/^(n\/a|nao se aplica|generica|genérica|outro)$/i.test(val)) {
          return val;
        }
      }
    }
    return '';
  };

  const titleClean = cleanTitleTokenText(params.titulo);
  const qtyMatch = titleClean.match(
    /\b\d+(?:[.,]\d+)?\s*(?:kg|g|ml|l|lt|un|unidades|capsulas|cápsulas|comprimidos|sachês|saches|metros|cm)\b/i
  );
  const brand = findAttr(['BRAND', 'MARCA']);
  const weightOrQty =
    findAttr(['NET_WEIGHT', 'WEIGHT', 'VOLUME_CAPACITY', 'UNITS_PER_PACK', 'PESO']) ||
    (qtyMatch ? qtyMatch[0].replace(/\s+/g, '') : '');
  const flavorOrVariant = findAttr(['FLAVOR', 'SABOR', 'COLOR', 'COR', 'FRAGRANCE', 'AROMA']);
  const targetAudience =
    findAttr(['ANIMAL_SPECIES', 'PET_TYPE', 'DOG_SIZE', 'LIFE_STAGE', 'AGE_GROUP', 'ESPECIE', 'PORTE']) ||
    (titleClean.match(
      /\b(?:c[aã]es?\s+adultos?|c[aã]es?\s+filhotes?|gatos?\s+castrados?|gatos?\s+adultos?|ra[cç]as?\s+pequenas?|ra[cç]as?\s+m[eé]dias?|ra[cç]as?\s+grandes?|pets?|c[aã]es?|gatos?|cachorros?)\b/i
    )?.[0] || '');
  const materialOrModel = findAttr(['MATERIAL', 'MODEL', 'MODELO']);

  // Core noun words (strip trailing filler / forbidden terms)
  const titleWords = titleClean
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !hasForbiddenAdRescueTitleTerm(w));
  const coreProduct = titleWords.slice(0, 4).join(' ') || titleClean.slice(0, 32);

  const origNorm = normalizeRankingText(titleClean);
  const pool = new Set<string>();
  for (const kw of params.palavrasChaveReais || []) {
    const cleanKw = cleanTitleTokenText(kw);
    if (
      cleanKw.length >= 3 &&
      !hasForbiddenAdRescueTitleTerm(cleanKw) &&
      !origNorm.includes(normalizeRankingText(cleanKw))
    ) {
      pool.add(cleanKw);
    }
  }
  for (const compTitle of params.concorrentesTitulos || []) {
    const tokens = cleanTitleTokenText(compTitle).split(/\s+/);
    for (const tok of tokens) {
      const normTok = normalizeRankingText(tok);
      if (
        normTok.length >= 4 &&
        !RANKING_STOPWORDS.has(normTok) &&
        !PT_SEARCH_STOPWORDS.has(normTok) &&
        !hasForbiddenAdRescueTitleTerm(tok) &&
        !origNorm.includes(normTok)
      ) {
        pool.add(tok);
      }
    }
  }

  return {
    brand,
    weightOrQty,
    flavorOrVariant,
    targetAudience,
    materialOrModel,
    coreProduct,
    extraKeywords: Array.from(pool).slice(0, 12),
  };
}

export function buildDistinctSeoTitles60(params: {
  currentTitle: string;
  aiCandidates?: string[];
  palavrasChaveReais?: string[];
  atributosReais?: AdRescueAttributeSignal[];
  concorrentesTitulos?: string[];
}): string[] {
  const sig = extractRescueProductSignals({
    titulo: params.currentTitle,
    atributosReais: params.atributosReais,
    palavrasChaveReais: params.palavrasChaveReais,
    concorrentesTitulos: params.concorrentesTitulos,
  });

  const brand = sig.brand || '';
  const coreWords = sig.coreProduct.split(/\s+/).filter(w => w.toLowerCase() !== brand.toLowerCase() && w.length > 2);
  const shortCore = coreWords.slice(0, 3).join(' ');
  const twoWordCore = coreWords.slice(0, 2).join(' ') || shortCore;

  const kw1 = sig.extraKeywords[0] || '';
  const kw2 = sig.extraKeywords[1] || '';

  const fallbackTemplates = [
    [brand, shortCore, sig.flavorOrVariant, sig.weightOrQty].filter(Boolean).join(' '),
    [kw1 || sig.targetAudience, shortCore, sig.weightOrQty, brand].filter(Boolean).join(' '),
    [brand, twoWordCore, kw2 || sig.materialOrModel, sig.weightOrQty].filter(Boolean).join(' '),
    [shortCore, sig.weightOrQty, 'Original Nota Fiscal'].filter(Boolean).join(' '),
  ];

  const rawPool = [...(params.aiCandidates || []), ...fallbackTemplates];
  const accepted: string[] = [];
  const seenNorm = new Set<string>();

  for (const raw of rawPool) {
    if (accepted.length >= 4) break;
    let cleaned = cleanTitleTokenText(String(raw || ''));
    if (brand) {
      const bReg = new RegExp(`\\b${brand}\\b`, 'gi');
      const matches = cleaned.match(bReg);
      if (matches && matches.length > 1) {
        let first = true;
        cleaned = cleaned.replace(bReg, (m) => {
          if (first) { first = false; return m; }
          return '';
        }).replace(/\s+/g, ' ').trim();
      }
    }
    if (!cleaned || cleaned.length < 12) continue;
    if (hasForbiddenAdRescueTitleTerm(cleaned)) continue;
    const capped = truncateSeoTitle60(cleaned);
    if (capped.length < 12 || capped.length > 60) continue;
    if (hasForbiddenAdRescueTitleTerm(capped)) continue;
    if (isTitleRepeatingOriginal(capped, params.currentTitle)) continue;

    const norm = normalizeRankingText(capped);
    if (!norm || seenNorm.has(norm)) continue;
    if (accepted.some((prev) => isTitleRepeatingOriginal(capped, prev))) continue;

    seenNorm.add(norm);
    accepted.push(capped);
  }

  while (accepted.length < 4) {
    const candidate = truncateSeoTitle60(`${brand} ${shortCore} ${sig.weightOrQty || 'Original'} Pronta Entrega`.trim());
    const norm = normalizeRankingText(candidate);
    if (candidate.length >= 12 && !seenNorm.has(norm)) {
      seenNorm.add(norm);
      accepted.push(candidate);
    } else {
      accepted.push(truncateSeoTitle60(`${shortCore} ${sig.weightOrQty || 'Original'} Envio Imediato`.trim()));
      break;
    }
  }

  return accepted.slice(0, 4);
}

export function buildStructuredSeoDescription(params: {
  titulo: string;
  full?: boolean;
  catalogo?: boolean;
  atributosReais?: AdRescueAttributeSignal[];
  palavrasChaveReais?: string[];
  descricaoAtual?: string;
}): string {
  const sig = extractRescueProductSignals({
    titulo: params.titulo,
    atributosReais: params.atributosReais,
    palavrasChaveReais: params.palavrasChaveReais,
  });
  const kitInfo = detectOfferKitVsUnit(params.titulo, params.descricaoAtual || '', 0);
  const targetLabel = sig.targetAudience || 'quem busca desempenho, praticidade e segurança no dia a dia';

  const ganchoCompra = `${params.titulo}${sig.brand ? ` da marca ${sig.brand}` : ''} é desenvolvido para atender ${targetLabel}, oferecendo alto desempenho${sig.weightOrQty ? ` em apresentação de ${sig.weightOrQty}` : ''}, durabilidade e Nota Fiscal garantida.`;

  const beneficios: string[] = [
    `• Produto original de fábrica, lacrado e conferido antes do envio para total segurança.`,
    `• Especificações técnicas rigorosas e alinhadas ao que há de melhor na categoria.`,
    `• Apresentação ideal${sig.weightOrQty ? ` de ${sig.weightOrQty}` : ''} para uso prático, econômico e eficiente.`,
    `• Atendimento especializado no Brasil e garantia integral contra defeitos de fabricação.`,
  ];

  const specLines: string[] = [];
  if (params.atributosReais && params.atributosReais.length > 0) {
    for (const attr of params.atributosReais.slice(0, 10)) {
      const n = cleanTitleTokenText(attr.name);
      const v = cleanTitleTokenText(attr.valueName);
      if (n && v) {
        specLines.push(`• ${n}: ${v}`);
      }
    }
  }
  if (specLines.length === 0) {
    specLines.push(`• Produto: ${params.titulo}`);
    if (sig.brand) specLines.push(`• Marca: ${sig.brand}`);
    if (sig.weightOrQty) specLines.push(`• Peso / Volume / Quantidade: ${sig.weightOrQty}`);
    if (sig.flavorOrVariant) specLines.push(`• Variante / Sabor / Cor: ${sig.flavorOrVariant}`);
    if (sig.targetAudience) specLines.push(`• Indicação: ${sig.targetAudience}`);
    if (sig.materialOrModel) specLines.push(`• Material / Modelo: ${sig.materialOrModel}`);
    specLines.push('• Condição: Novo, original e lacrado');
  }

  const embalagemLine = kitInfo.isKit
    ? `• Kit com ${kitInfo.kitQuantidade} unidades de ${sig.coreProduct}${sig.weightOrQty ? ` (${sig.weightOrQty})` : ''}, devidamente protegidas para transporte.`
    : `• 01 unidade de ${params.titulo} lacrada de fábrica com proteção contra impactos.`;

  const garantiaEnvio = [
    `• Nota Fiscal Eletrônica (NF-e) emitida em 100% dos pedidos para CPF ou CNPJ.`,
    `• Logística: ${params.full ? 'Envio Full direto do centro de distribuição para entrega expressa.' : 'Postagem rápida com código de rastreamento ativo no Mercado Envios.'}`,
    `• Garantia: Cobertura assegurada contra defeitos de fabricação conforme o Código de Defesa do Consumidor e suporte pós-venda ágil.`,
  ];

  return [
    ganchoCompra,
    '',
    'PRINCIPAIS BENEFÍCIOS:',
    ...beneficios,
    '',
    'ESPECIFICAÇÕES TÉCNICAS:',
    ...specLines,
    '',
    'CONTEÚDO DA EMBALAGEM:',
    embalagemLine,
    '',
    'GARANTIA E ENVIO:',
    ...garantiaEnvio,
  ].join('\n');
}

export function buildFallbackAdRescueDiagnosis(params: {
  url?: string;
  marketplace?: AdRescueAnalyzedListing['marketplace'];
  titulo: string;
  preco: number;
  fotos: number;
  posicaoEstimada?: number | null;
  full?: boolean;
  catalogo?: boolean;
  visitas30d?: number;
  vendas30d?: number;
  precoMedioConcorrencia?: number;
  precoMinConcorrencia?: number;
  concorrentesDiretos?: AdRescueAnalyzedListing['concorrentesDiretos'];
  fonteDados?: string;
  origemDados?: DataOriginType;
  precoOrigem?: DataOriginType;
  fotosOrigem?: DataOriginType;
  palavrasChaveReais?: string[];
  atributosReais?: AdRescueAttributeSignal[];
  descricaoAtual?: string;
}): AdRescueDiagnosisResult {
  const titulo = params.titulo.trim() || 'Produto Técnico Pronta Entrega';
  const precoMedioRaw = Math.max(0, Number(params.precoMedioConcorrencia) || 0);
  const rawPreco = Math.max(0, Number(params.preco) || 0);
  const preco =
    rawPreco > 0
      ? rawPreco
      : precoMedioRaw > 0
        ? Number((precoMedioRaw * 1.04).toFixed(2))
        : estimateBrazilFallbackPriceFromTitle(titulo);
  const rawFotos = Math.max(0, Math.round(Number(params.fotos) || 0));
  const fotos = rawFotos > 0 ? rawFotos : 4;
  const visitas30d = Math.max(0, Math.round(Number(params.visitas30d) || 0));
  const vendas30d = Math.max(0, Math.round(Number(params.vendas30d) || 0));
  const full = Boolean(params.full);
  const catalogo = Boolean(params.catalogo);
  const precoMedio =
    precoMedioRaw > 0 ? precoMedioRaw : Number((preco * 0.94).toFixed(2));
  const rawPrecoMin = Math.max(0, Number(params.precoMinConcorrencia) || 0);
  const precoMin =
    rawPrecoMin > 0 ? rawPrecoMin : Number((precoMedio * 0.85).toFixed(2));
  const taxaConversaoPct =
    visitas30d > 0 ? Number(((vendas30d / visitas30d) * 100).toFixed(2)) : 0;

  const gargalos: AdRescueBottleneckTag[] = [];
  if (
    titulo.length < 44 ||
    (visitas30d > 0 && visitas30d < 250) ||
    (typeof params.posicaoEstimada === 'number' && params.posicaoEstimada > 15)
  ) {
    gargalos.push('Tráfego/SEO');
  }
  if (preco > 0 && precoMedio > 0 && preco > precoMedio * 1.07) {
    gargalos.push('Preço fora da faixa');
  }
  if (!full || !catalogo) {
    gargalos.push('Falta de Full/Catálogo');
  }
  if (
    fotos < 6 ||
    (visitas30d >= 200 && taxaConversaoPct < 1.8) ||
    gargalos.length === 0
  ) {
    gargalos.push('Quebra de Objeções');
  }

  const gargaloPrincipal = gargalos[0] || 'Tráfego/SEO';
  const precoSugerido =
    precoMedio > 0
      ? Number(
          Math.max(precoMin > 0 ? precoMin : precoMedio * 0.92, precoMedio * 0.97).toFixed(2)
        )
      : Number((preco * 0.95).toFixed(2));

  const novosTitulosSeo = buildDistinctSeoTitles60({
    currentTitle: titulo,
    palavrasChaveReais: params.palavrasChaveReais,
    atributosReais: params.atributosReais,
    concorrentesTitulos: (params.concorrentesDiretos || []).map((c) => c.titulo),
  });
  const novaAbertura = [
    `${titulo} original e lacrado, com despacho ágil e emissão de Nota Fiscal para uma compra 100% segura.`,
    '• Postagem rápida com embalagem reforçada contra impactos',
    '• Especificações técnicas transparentes para validação antes do uso',
    '• Suporte técnico e garantia assegurada no Brasil',
  ].join('\n');

  const novaDescricaoCompleta = buildStructuredSeoDescription({
    titulo,
    full,
    catalogo,
    atributosReais: params.atributosReais,
    palavrasChaveReais: params.palavrasChaveReais,
    descricaoAtual: params.descricaoAtual,
  });

  const checklistMelhoria: string[] = [
    `Atualizar o título técnico para um dos 4 modelos SEO (até 60 caracteres) com termos pesquisados pelos compradores e sem repetir o título atual.`,
    fotos >= 6
      ? `✅ Fotos OK (${fotos} fotos reais cadastradas no anúncio).`
      : `Completar de ${fotos} para pelo menos 6 fotos com fundo branco na capa, medidas e infográfico técnico.`,
    !full
      ? `Habilitar envio Full / Fulfillment para reduzir prazo de entrega e ganhar relevância no algoritmo.`
      : `✅ Envio Full Ativo (logística expressa garantida).`,
    !catalogo
      ? `Verificar elegibilidade para vincular o anúncio ao Catálogo / Buy Box da plataforma.`
      : `✅ Posicionado no Catálogo / Buy Box.`,
    `Publicar a descrição SEO estruturada acima com benefícios, especificações reais, conteúdo da embalagem e garantia nacional.`,
  ];

  const justificativaPreco =
    precoMedio > 0
      ? `A média dos concorrentes diretos encontrados no Brasil é de ${formatBrl(
          precoMedio
        )} (mínimo ${formatBrl(precoMin || precoMedio)}). Ajustar para ${formatBrl(
          precoSugerido
        )} posiciona a oferta com competitividade sem queimar margem.`
      : `Ajuste sugerido para testar elasticidade de conversão preservando margem líquida.`;

  const diagnosticoResumo = `Diagnóstico automático no mercado brasileiro: gargalo prioritário em ${gargaloPrincipal}. ${
    gargalos.length > 1
      ? `Fatores secundários detectados: ${gargalos.slice(1).join(', ')}. `
      : ''
  }${
    precoMedio > 0 && preco > 0
      ? `Preço atual (${formatBrl(preco)}) frente à média direta de ${formatBrl(precoMedio)}.`
      : 'Aplique o plano abaixo para elevar cliques e taxa de conversão.'
  }`;

  const resolvedFonte = params.fonteDados || 'Calibração Brasil (.com.br)';
  const resolvedOrigem =
    params.origemDados ??
    (rawPreco > 0 && rawFotos > 0 ? inferListingDataOrigin(resolvedFonte) : 'estimativa');

  return {
    listing: {
      url: params.url || '',
      marketplace: params.marketplace || 'Manual',
      titulo,
      preco,
      fotos,
      posicaoEstimada:
        typeof params.posicaoEstimada === 'number' ? params.posicaoEstimada : null,
      full,
      catalogo,
      visitas30d,
      vendas30d,
      taxaConversaoPct,
      precoMedioConcorrencia: precoMedio,
      precoMinConcorrencia: precoMin,
      concorrentesDiretos: params.concorrentesDiretos || [],
      fonteDados: resolvedFonte,
      origemDados: resolvedOrigem,
      precoOrigem: params.precoOrigem ?? (rawPreco > 0 ? resolvedOrigem : 'estimativa'),
      fotosOrigem: params.fotosOrigem ?? (rawFotos > 0 ? resolvedOrigem : 'estimativa'),
    },
    gargalosDetectados: gargalos,
    gargaloPrincipal,
    diagnosticoResumo,
    palavrasChaveReais: params.palavrasChaveReais || [],
    alteracoesProntas: {
      novosTitulosSeo,
      novaAbertura,
      novaDescricaoCompleta,
      precoSugerido,
      justificativaPreco,
      checklistMelhoria,
    },
  };
}

// ==============================================================================
// 7. ANÁLISE DE SENTIMENTO E NUVEM DE ELOGIOS E QUEIXAS (.COM.BR)
// ==============================================================================

export interface RadarSentimentTerm {
  termo: string;
  tipo: 'elogio' | 'queixa';
  frequencia: number;
  sentimentoScore: number;
  exemploComentario: string;
  dicaFabrica: string;
}

export interface RadarSentimentAnalysis {
  termoPesquisado: string;
  totalComentariosAnalisados: number;
  positivasPct: number;
  neutrasPct: number;
  negativasPct: number;
  elogios: RadarSentimentTerm[];
  queixas: RadarSentimentTerm[];
  termosNuvem: RadarSentimentTerm[];
  resumoExecutivo: string;
  palavrasChaveRecomendadas: string[];
  objecoesParaQuebrar: string[];
  fontesComentarios: string[];
  origemDados?: DataOriginType;
}

function normalizeSentimentTermList(
  rawList: unknown,
  tipo: 'elogio' | 'queixa'
): RadarSentimentTerm[] {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set<string>();
  const normalized: RadarSentimentTerm[] = [];

  for (const entry of rawList) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const termo = String(obj.termo || obj.palavra || obj.tema || '')
      .trim()
      .slice(0, 48);
    if (termo.length < 2) continue;
    const key = normalizeRadarText(termo);
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const freqRaw = Number(obj.frequencia ?? obj.ocorrencias ?? obj.peso ?? 1);
    const frequencia = Number.isFinite(freqRaw)
      ? Math.max(1, Math.min(999, Math.round(freqRaw)))
      : 1;

    const exemploComentario = String(
      obj.exemploComentario || obj.exemplo || obj.trecho || ''
    )
      .trim()
      .slice(0, 240);
    const dicaFabrica = String(
      obj.dicaFabrica || obj.acao || obj.recomendacao || ''
    )
      .trim()
      .slice(0, 220);

    normalized.push({
      termo,
      tipo,
      frequencia,
      sentimentoScore: tipo === 'elogio' ? 85 : -85,
      exemploComentario:
        exemploComentario ||
        (tipo === 'elogio'
          ? `Compradores destacam positivamente "${termo}" nas avaliações no Brasil.`
          : `Clientes relatam atenção ou problema recorrente em "${termo}".`),
      dicaFabrica:
        dicaFabrica ||
        (tipo === 'elogio'
          ? `Destacar "${termo}" nas 3 primeiras fotos e no título SEO.`
          : `Quebrar a objeção sobre "${termo}" logo na abertura e no FAQ.`),
    });
  }

  return normalized.sort((a, b) => b.frequencia - a.frequencia).slice(0, 12);
}

export function normalizeRadarSentimentPayload(
  raw: Record<string, unknown> | null,
  fallbackParams: {
    query: string;
    sources: string[];
    totalComments: number;
  }
): RadarSentimentAnalysis {
  const safeRaw = raw || {};
  const elogios = normalizeSentimentTermList(safeRaw.elogios, 'elogio');
  const queixas = normalizeSentimentTermList(safeRaw.queixas, 'queixa');

  const rawPos = Number(safeRaw.positivasPct);
  const rawNeu = Number(safeRaw.neutrasPct);
  const rawNeg = Number(safeRaw.negativasPct);

  let positivasPct = Number.isFinite(rawPos) && rawPos >= 0 ? rawPos : 0;
  let neutrasPct = Number.isFinite(rawNeu) && rawNeu >= 0 ? rawNeu : 0;
  let negativasPct = Number.isFinite(rawNeg) && rawNeg >= 0 ? rawNeg : 0;

  const totalPct = positivasPct + neutrasPct + negativasPct;
  if (totalPct <= 0) {
    const posWeight = elogios.reduce((acc, item) => acc + item.frequencia, 0);
    const negWeight = queixas.reduce((acc, item) => acc + item.frequencia, 0);
    const sumWeight = posWeight + negWeight;
    if (sumWeight > 0) {
      positivasPct = Math.round((posWeight / sumWeight) * 85);
      negativasPct = Math.round((negWeight / sumWeight) * 85);
      neutrasPct = Math.max(0, 100 - positivasPct - negativasPct);
    } else {
      positivasPct = 70;
      neutrasPct = 15;
      negativasPct = 15;
    }
  } else {
    positivasPct = Math.round((positivasPct / totalPct) * 100);
    negativasPct = Math.round((negativasPct / totalPct) * 100);
    neutrasPct = Math.max(0, 100 - positivasPct - negativasPct);
  }

  const totalRaw = Number(safeRaw.totalComentariosAnalisados);
  const totalComentariosAnalisados =
    Number.isFinite(totalRaw) && totalRaw > 0
      ? Math.round(totalRaw)
      : Math.max(
          fallbackParams.totalComments,
          elogios.reduce((s, e) => s + e.frequencia, 0) +
            queixas.reduce((s, q) => s + q.frequencia, 0)
        );

  // Intercala elogios e queixas por relevância para compor a Nuvem equilibrada
  const termosNuvem: RadarSentimentTerm[] = [];
  const maxLen = Math.max(elogios.length, queixas.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < elogios.length) termosNuvem.push(elogios[i]);
    if (i < queixas.length) termosNuvem.push(queixas[i]);
  }

  const palavrasChaveRecomendadas = Array.isArray(safeRaw.palavrasChaveRecomendadas)
    ? safeRaw.palavrasChaveRecomendadas
        .map((k) => String(k || '').trim())
        .filter((k) => k.length >= 2)
        .slice(0, 10)
    : elogios.slice(0, 6).map((e) => e.termo);

  const objecoesParaQuebrar = Array.isArray(safeRaw.objecoesParaQuebrar)
    ? safeRaw.objecoesParaQuebrar
        .map((k) => String(k || '').trim())
        .filter((k) => k.length >= 2)
        .slice(0, 8)
    : queixas.slice(0, 5).map((q) => q.termo);

  const resumoExecutivo =
    String(safeRaw.resumoExecutivo || '').trim() ||
    `Análise de ${totalComentariosAnalisados} avaliações reais no Brasil para "${fallbackParams.query}": ${positivasPct}% positivas e ${negativasPct}% críticas.`;

  return {
    termoPesquisado: fallbackParams.query,
    totalComentariosAnalisados,
    positivasPct,
    neutrasPct,
    negativasPct,
    elogios,
    queixas,
    termosNuvem,
    resumoExecutivo,
    palavrasChaveRecomendadas,
    objecoesParaQuebrar,
    fontesComentarios: fallbackParams.sources,
    origemDados: inferSourcesDataOrigin(fallbackParams.sources),
  };
}

// ==============================================================================
// 8. PICO DE COMPRADORES NA PLATAFORMA (00h..23h) + CATÁLOGOS + FAVORITOS
// ==============================================================================

export interface PlatformPeakHourPoint {
  hora: string;
  vendasHistorico: number;
  demandaEstimadaUn?: number;
  indiceBuscaBrasil: number;
  conversaoRelativaPct: number;
  recomendacao: string;
}

export interface GoogleTrendsShareSummary {
  mercadoLivrePct: number;
  shopeePct: number;
  magaluPct: number;
  queryComparada: string;
}

export interface PlatformPeakReport {
  platform: RadarPlatformTab;
  termo: string;
  horarioPicoPrincipal: string;
  janelaOuro: string;
  horarioMenorConcorrencia: string;
  totalVendasHistorico: number;
  totalDemandaNicho24h?: number;
  anunciosLideresAnalisados?: number;
  giroMedioMensalLideres?: number;
  usaDemandaEstimada?: boolean;
  origemDadosCurva?: DataOriginType;
  origemDemanda24h?: DataOriginType;
  googleTrendsShare?: GoogleTrendsShareSummary | null;
  resumoEstrategico: string;
  recomendacoesLanceAds: string[];
  serieHoraria: PlatformPeakHourPoint[];
  fonteDados: string;
  atualizadoEmBr: string;
}

export function buildHourlyPlatformSalesSeries(
  listings: MonitoredListing[],
  platform: RadarPlatformTab = 'todos',
  termo: string = ''
): {
  hourlySales: number[];
  totalVendas: number;
  matchedListingsCount: number;
} {
  const normTerm = normalizeRankingText(termo);
  const matchesPlatform = (mp: MarketplaceName): boolean => {
    if (platform === 'todos') return true;
    if (platform === 'mercadolivre') return mp === 'Mercado Livre';
    if (platform === 'shopee') return mp === 'Shopee';
    if (platform === 'magalu') return mp === 'Magalu';
    return true;
  };

  const platformListings = listings.filter((item) =>
    matchesPlatform(item.marketplace)
  );
  const termFiltered = normTerm
    ? platformListings.filter((item) => {
        const hay = normalizeRankingText(`${item.titulo} ${item.grupoProduto}`);
        return hay.includes(normTerm) || matchesSearchQueryStrictly(termo, item.titulo);
      })
    : platformListings;

  // Quando o usuário informa um nicho livre (ex: "Caneta"), não misturar vendas de outros SKUs caso 0 anúncios batam
  const activeSet = normTerm ? termFiltered : platformListings;

  const hourlySales = Array.from({ length: 24 }, (_, hour) => {
    let sum = 0;
    for (const item of activeSet) {
      sum += Math.max(0, Number(item.vendasPorHora[hour] ?? 0));
    }
    return sum;
  });

  const totalVendas = hourlySales.reduce((acc, v) => acc + v, 0);
  return {
    hourlySales,
    totalVendas,
    matchedListingsCount: activeSet.length,
  };
}

export type CatalogImportMode =
  | 'anuncio_unico'
  | 'meu_catalogo'
  | 'meu_cust_id'
  | 'catalogo_concorrente';

export interface CatalogItemSummary {
  idAnuncio: string;
  titulo: string;
  preco: number;
  estoque: number;
  vendasPeriodo: number;
  faturamentoEstimado: number;
  lucroEstimado: number;
  full: boolean;
  catalogo: boolean;
  nota: number;
  qtdFotos: number;
  tendencia: string;
  escalabilidade: string;
  url: string;
}

export interface CatalogAuditBreakdown {
  storeName: string;
  tipoLoja: 'Minha Loja' | 'Concorrente';
  marketplace: MarketplaceName;
  storeUrl: string;
  dataHora: string;
  totalItens: number;
  totalVendasPeriodo: number;
  faturamentoEstimadoTotal: number;
  lucroEstimadoTotal: number;
  margemMediaEstimadaPct: number;
  maisVendidos: CatalogItemSummary[];
  menosVendidos: CatalogItemSummary[];
  itens: CatalogItemSummary[];
}

export function estimateCatalogItemProfit(params: {
  preco: number;
  vendasPeriodo: number;
  marketplace: MarketplaceName;
  full?: boolean;
  custoUnitario?: number;
  impostoPct?: number;
}): {
  faturamentoEstimado: number;
  lucroEstimado: number;
} {
  const preco = Math.max(0, Number(params.preco) || 0);
  const vendas = Math.max(0, Number(params.vendasPeriodo) || 0);
  const faturamentoEstimado = Number((preco * vendas).toFixed(2));
  if (preco <= 0 || vendas <= 0) {
    return { faturamentoEstimado, lucroEstimado: 0 };
  }

  const comissaoPct =
    params.marketplace === 'Mercado Livre'
      ? 16
      : params.marketplace === 'Shopee'
        ? 18
        : 16;
  const taxaFixa = preco < 79 ? 6 : 0;
  const impostoPct = Number.isFinite(params.impostoPct) ? Number(params.impostoPct) : 0;
  const freteUnit = params.full ? 18.5 : preco >= 79 ? 21.9 : 0;
  const custoUnit =
    params.custoUnitario && params.custoUnitario > 0
      ? params.custoUnitario
      : preco * 0.45;

  const lucroUnit =
    preco -
    custoUnit -
    preco * (comissaoPct / 100) -
    preco * (impostoPct / 100) -
    taxaFixa -
    freteUnit;

  return {
    faturamentoEstimado,
    lucroEstimado: Number((lucroUnit * vendas).toFixed(2)),
  };
}

export function buildCatalogAuditBreakdown(params: {
  storeName: string;
  tipoLoja: 'Minha Loja' | 'Concorrente';
  marketplace: MarketplaceName;
  storeUrl: string;
  dataHora?: string;
  rawItems: Array<{
    idAnuncio?: string;
    titulo: string;
    preco: number;
    estoque?: number;
    vendasPeriodo?: number;
    full?: boolean;
    catalogo?: boolean;
    nota?: number;
    qtdFotos?: number;
    tendencia?: string;
    escalabilidade?: string;
    url: string;
  }>;
}): CatalogAuditBreakdown {
  const normalizedItems: CatalogItemSummary[] = params.rawItems
    .filter((item) => item && String(item.titulo || '').trim().length >= 3)
    .map((item, idx) => {
      const preco = Math.max(0, Number(item.preco) || 0);
      const estoque = Math.max(0, Math.round(Number(item.estoque) || 0));
      const vendasPeriodo = Math.max(
        0,
        Math.round(Number(item.vendasPeriodo) || 0)
      );
      const { faturamentoEstimado, lucroEstimado } = estimateCatalogItemProfit({
        preco,
        vendasPeriodo,
        marketplace: params.marketplace,
        full: Boolean(item.full),
      });
      return {
        idAnuncio:
          String(item.idAnuncio || '').trim() || `CAT-${idx + 1}`,
        titulo: String(item.titulo || '').trim(),
        preco: Number(preco.toFixed(2)),
        estoque,
        vendasPeriodo,
        faturamentoEstimado,
        lucroEstimado,
        full: Boolean(item.full),
        catalogo: Boolean(item.catalogo),
        nota: Number((Number(item.nota) || 0).toFixed(1)),
        qtdFotos: Math.max(1, Math.round(Number(item.qtdFotos) || 1)),
        tendencia: String(item.tendencia || 'Estável'),
        escalabilidade: String(item.escalabilidade || 'Média'),
        url: String(item.url || params.storeUrl).trim(),
      };
    });

  const sortedDesc = [...normalizedItems].sort(
    (a, b) =>
      b.vendasPeriodo - a.vendasPeriodo ||
      b.faturamentoEstimado - a.faturamentoEstimado ||
      b.preco - a.preco
  );
  const sortedAsc = [...normalizedItems].sort(
    (a, b) =>
      a.vendasPeriodo - b.vendasPeriodo ||
      a.faturamentoEstimado - b.faturamentoEstimado ||
      a.preco - b.preco
  );

  const totalVendasPeriodo = normalizedItems.reduce(
    (acc, item) => acc + item.vendasPeriodo,
    0
  );
  const faturamentoEstimadoTotal = Number(
    normalizedItems
      .reduce((acc, item) => acc + item.faturamentoEstimado, 0)
      .toFixed(2)
  );
  const lucroEstimadoTotal = Number(
    normalizedItems
      .reduce((acc, item) => acc + item.lucroEstimado, 0)
      .toFixed(2)
  );
  const margemMediaEstimadaPct =
    faturamentoEstimadoTotal > 0
      ? Number(
          ((lucroEstimadoTotal / faturamentoEstimadoTotal) * 100).toFixed(1)
        )
      : 0;

  return {
    storeName: params.storeName.trim() || 'Catálogo Monitorado BR',
    tipoLoja: params.tipoLoja,
    marketplace: params.marketplace,
    storeUrl: params.storeUrl.trim(),
    dataHora: params.dataHora || new Date().toISOString(),
    totalItens: normalizedItems.length,
    totalVendasPeriodo,
    faturamentoEstimadoTotal,
    lucroEstimadoTotal,
    margemMediaEstimadaPct,
    maisVendidos: sortedDesc.slice(0, 5),
    menosVendidos: sortedAsc.slice(0, 5),
    itens: sortedDesc,
  };
}

export interface FavoriteListingRecord {
  id: string;
  titulo: string;
  url: string;
  marketplace: MarketplaceName;
  vendedor: string;
  preco: number;
  qtdFotos: number;
  nota: number;
  full: boolean;
  catalogo: boolean;
  dataHora: string;
  sheetRow?: number;
}

export function normalizeFavoriteListingUrl(rawUrl: string): string {
  const clean = String(rawUrl || '').trim();
  if (!clean) return '';
  try {
    const parsed = new URL(clean);
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    const lowerPath = cleanPath.toLowerCase();
    const keyword =
      parsed.searchParams.get('keyword') ||
      parsed.searchParams.get('q') ||
      '';
    const searchSuffix =
      keyword && (lowerPath === '/search' || lowerPath === '/busca')
        ? `?keyword=${encodeURIComponent(keyword.trim().toLowerCase())}`
        : '';
    return `${parsed.origin.toLowerCase()}${cleanPath}${searchSuffix}`;
  } catch {
    return clean.toLowerCase().replace(/\/+$/, '');
  }
}

export interface ParsedMarketSweepRowDetails {
  vendasEstimadasTotal: number;
  melhorConcorrenteNome: string;
  melhorConcorrenteTitulo: string;
  melhorConcorrentePreco: number;
  melhorConcorrenteScore: number;
  lojasNoCatalogo: string[];
  lojasMinTexto: string;
  lojasMedTexto: string;
  lojasMaxTexto: string;
}

export function parseMarketSweepRowDetails(
  row: MarketSweepSummaryRow
): ParsedMarketSweepRowDetails {
  let parsed: Record<string, unknown> = {};
  try {
    const raw = JSON.parse(String(row.campeaoGeralJson || '{}'));
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      parsed = raw as Record<string, unknown>;
    }
  } catch {
    parsed = {};
  }

  const melhor =
    parsed.melhorConcorrente && typeof parsed.melhorConcorrente === 'object'
      ? (parsed.melhorConcorrente as Record<string, unknown>)
      : parsed;

  const vendasEstimadasTotal = Math.max(
    0,
    Math.round(
      Number(parsed.vendasEstimadasTotal ?? melhor.vendas_est ?? 0) || 0
    )
  );
  const melhorConcorrenteNome = String(
    melhor.vendedor ?? melhor.loja ?? ''
  ).trim();
  const melhorConcorrenteTitulo = String(melhor.titulo ?? '').trim();
  const melhorConcorrentePreco = Math.max(0, Number(melhor.preco ?? 0) || 0);
  const melhorConcorrenteScore = Math.max(
    0,
    Number(melhor.scoreCruzado ?? melhor.score ?? 0) || 0
  );
  const lojasNoCatalogo = Array.isArray(parsed.lojasNoCatalogo)
    ? parsed.lojasNoCatalogo.map((x) => String(x || '').trim()).filter(Boolean)
    : [];

  const formatBandText = (
    rawVal: number | string,
    bandId: 'minimo' | 'medio' | 'maximo'
  ): string => {
    const faixas = Array.isArray(parsed.faixasPreco)
      ? (parsed.faixasPreco as Array<Record<string, unknown>>)
      : [];
    const matchedBand = faixas.find((f) => String(f.faixaId || '') === bandId);
    if (matchedBand) {
      const qtd = Math.max(0, Math.round(Number(matchedBand.qtdLojas) || 0));
      const lojasArr = Array.isArray(matchedBand.lojas)
        ? matchedBand.lojas.map((l) => String(l || '').trim()).filter(Boolean)
        : [];
      if (qtd > 0 || lojasArr.length > 0) {
        const preview = lojasArr.slice(0, 4).join(', ');
        const extra = lojasArr.length > 4 ? ` +${lojasArr.length - 4}` : '';
        return `${qtd || lojasArr.length} loja(s)${preview ? `: ${preview}${extra}` : ''}`;
      }
    }
    const asStr = String(rawVal ?? '').trim();
    if (!asStr || asStr === '0') return '—';
    if (/^\d+(?:\.\d+)?$/.test(asStr)) {
      const num = Number(asStr);
      return num > 0 ? formatBrl(num) : '—';
    }
    return asStr;
  };

  return {
    vendasEstimadasTotal,
    melhorConcorrenteNome,
    melhorConcorrenteTitulo,
    melhorConcorrentePreco,
    melhorConcorrenteScore,
    lojasNoCatalogo,
    lojasMinTexto: formatBandText(row.lojasPrecoMin, 'minimo'),
    lojasMedTexto: formatBandText(row.lojasPrecoMed, 'medio'),
    lojasMaxTexto: formatBandText(row.lojasPrecoMax, 'maximo'),
  };
}

export type MyListingAdsClassification =
  | 'Prioridade Máxima'
  | 'Escala Moderada'
  | 'Não Impulsionar';

export interface MyListingAdsAnalysisInput {
  titulo: string;
  url?: string;
  marketplace: MarketplaceName | string;
  precoVenda: number;
  custoProduto: number;
  impostoPct: number;
  comissaoPct: number;
  taxaFixa: number;
  freteEstimado: number;
  full?: boolean;
  catalogo?: boolean;
  nota?: number;
  vendasPeriodo?: number;
}

export interface MyListingAdsAnalysis {
  precoVenda: number;
  custoProduto: number;
  impostoValor: number;
  comissaoValor: number;
  taxaFixa: number;
  freteEstimado: number;
  custosTotaisAntesAds: number;
  lucroRealAntesAds: number;
  margemRealAntesAdsPct: number;
  acosBreakEvenPct: number;
  acosIdealPct: number;
  roasBreakEven: number;
  roasObjetivoRecomendado: number;
  lucroLiquidoAposAdsIdeal: number;
  margemAposAdsIdealPct: number;
  classificacao: MyListingAdsClassification;
  justificativa: string;
  estrategiaRecomendada: string;
}

export function calculateMyListingAdsMetrics(
  input: MyListingAdsAnalysisInput
): MyListingAdsAnalysis {
  const precoVenda = Math.max(0, Number(input.precoVenda) || 0);
  const custoProduto = Math.max(0, Number(input.custoProduto) || 0);
  const impostoPct = Math.max(0, Number(input.impostoPct) || 0);
  const comissaoPct = Math.max(0, Number(input.comissaoPct) || 0);
  const taxaFixa = Math.max(0, Number(input.taxaFixa) || 0);
  const freteEstimado = Math.max(0, Number(input.freteEstimado) || 0);

  const impostoValor = Number((precoVenda * (impostoPct / 100)).toFixed(2));
  const comissaoValor = Number((precoVenda * (comissaoPct / 100)).toFixed(2));
  const custosTotaisAntesAds = Number(
    (custoProduto + impostoValor + comissaoValor + taxaFixa + freteEstimado).toFixed(2)
  );
  const lucroRealAntesAds = Number((precoVenda - custosTotaisAntesAds).toFixed(2));
  const margemRealAntesAdsPct =
    precoVenda > 0
      ? Number(((lucroRealAntesAds / precoVenda) * 100).toFixed(2))
      : 0;

  const acosBreakEvenPct = Math.max(0, margemRealAntesAdsPct);
  const roasBreakEven =
    acosBreakEvenPct > 0 ? Number((100 / acosBreakEvenPct).toFixed(2)) : 0;

  let classificacao: MyListingAdsClassification;
  let acosIdealPct = 0;

  if (precoVenda <= 0 || margemRealAntesAdsPct < 10 || lucroRealAntesAds < 5) {
    classificacao = 'Não Impulsionar';
    acosIdealPct =
      margemRealAntesAdsPct > 3
        ? Number(Math.min(5, margemRealAntesAdsPct * 0.25).toFixed(2))
        : 0;
  } else if (margemRealAntesAdsPct >= 20 && lucroRealAntesAds >= 12) {
    classificacao = 'Prioridade Máxima';
    acosIdealPct = Number(
      Math.min(14, Math.max(5, margemRealAntesAdsPct * 0.35)).toFixed(2)
    );
  } else {
    classificacao = 'Escala Moderada';
    acosIdealPct = Number(
      Math.min(9.5, Math.max(3.5, margemRealAntesAdsPct * 0.32)).toFixed(2)
    );
  }

  const roasObjetivoRecomendado =
    acosIdealPct > 0 ? Number((100 / acosIdealPct).toFixed(2)) : 0;
  const gastoAdsPorVendaIdeal = Number(
    (precoVenda * (acosIdealPct / 100)).toFixed(2)
  );
  const lucroLiquidoAposAdsIdeal = Number(
    (lucroRealAntesAds - gastoAdsPorVendaIdeal).toFixed(2)
  );
  const margemAposAdsIdealPct =
    precoVenda > 0
      ? Number(((lucroLiquidoAposAdsIdeal / precoVenda) * 100).toFixed(2))
      : 0;

  const hasFullOrCat = Boolean(input.full || input.catalogo);
  let justificativa = '';
  let estrategiaRecomendada = '';

  if (classificacao === 'Não Impulsionar') {
    justificativa =
      lucroRealAntesAds <= 0
        ? `Prejuízo de ${formatBrl(Math.abs(lucroRealAntesAds))}/un. antes de Ads — qualquer investimento em mídia amplia a perda.`
        : `Margem real de ${margemRealAntesAdsPct.toFixed(1)}% (${formatBrl(lucroRealAntesAds)}/un.) não absorve CPC pago sem corroer o caixa.`;
    estrategiaRecomendada =
      'Ajustar preço, renegociar custo ou montar kit de maior ticket antes de ativar campanhas pagas.';
  } else if (classificacao === 'Prioridade Máxima') {
    justificativa = `Margem pré-Ads sólida de ${margemRealAntesAdsPct.toFixed(1)}% (${formatBrl(lucroRealAntesAds)}/un.), deixando ${formatBrl(lucroLiquidoAposAdsIdeal)}/un. livres no ACOS Ideal de ${acosIdealPct.toFixed(1)}%.`;
    estrategiaRecomendada = hasFullOrCat
      ? 'Escalar em Product Ads / Palavras Exatas com orçamento diário progressivo aproveitando Full/Catálogo para maximizar conversão.'
      : 'Escalar lances mantendo ACOS teto rígido e planejar ativação de Full/Catálogo para baixar ainda mais o CPC.';
  } else {
    justificativa = `Margem intermediária de ${margemRealAntesAdsPct.toFixed(1)}% (${formatBrl(lucroRealAntesAds)}/un.) exige controle estrito para não ultrapassar o break-even de ${acosBreakEvenPct.toFixed(1)}%.`;
    estrategiaRecomendada =
      'Rodar campanha conservadora apenas em palavras-chave fundo de funil (cauda longa) respeitando ROAS mínimo recomendado.';
  }

  return {
    precoVenda: Number(precoVenda.toFixed(2)),
    custoProduto: Number(custoProduto.toFixed(2)),
    impostoValor,
    comissaoValor,
    taxaFixa: Number(taxaFixa.toFixed(2)),
    freteEstimado: Number(freteEstimado.toFixed(2)),
    custosTotaisAntesAds,
    lucroRealAntesAds,
    margemRealAntesAdsPct,
    acosBreakEvenPct,
    acosIdealPct,
    roasBreakEven,
    roasObjetivoRecomendado,
    lucroLiquidoAposAdsIdeal,
    margemAposAdsIdealPct,
    classificacao,
    justificativa,
    estrategiaRecomendada,
  };
}

export interface CompetitorAdsApproxInput {
  preco: number;
  marketplace: MarketplaceName | string;
  full?: boolean;
  catalogo?: boolean;
  nota?: number;
  vendasEstimadas?: number;
  precoReferenciaMercado?: number;
}

export interface CompetitorAdsApproxResult {
  roasAproximado: number;
  acosAproximadoPct: number;
  margemEstimadaPreAdsPct: number;
  nivelEscalaAds: 'Agressivo' | 'Equilibrado' | 'Conservador';
  estrategiaCampanha: string;
}

export function estimateCompetitorApproxRoas(
  input: CompetitorAdsApproxInput
): CompetitorAdsApproxResult {
  const preco = Math.max(0, Number(input.preco) || 0);
  const ref = Math.max(0, Number(input.precoReferenciaMercado) || 0);
  const vendas = Math.max(0, Number(input.vendasEstimadas) || 0);
  const nota = Math.max(0, Math.min(5, Number(input.nota) || 0));
  const full = Boolean(input.full);
  const catalogo = Boolean(input.catalogo);

  let basePreAdsMargin = 22;
  const mkt = String(input.marketplace || '').toLowerCase();
  if (mkt.includes('shopee')) basePreAdsMargin -= 1.5;
  else if (mkt.includes('magalu')) basePreAdsMargin -= 1.0;

  if (ref > 0 && preco > 0) {
    const deltaPct = ((preco - ref) / ref) * 100;
    basePreAdsMargin += Math.max(-6, Math.min(6, deltaPct * 0.35));
  }
  if (full) basePreAdsMargin += 2.5;
  if (catalogo) basePreAdsMargin += 1.5;
  if (nota >= 4.6) basePreAdsMargin += 2.0;
  else if (nota > 0 && nota < 4.0) basePreAdsMargin -= 3.0;

  const margemEstimadaPreAdsPct = Number(
    Math.max(10, Math.min(36, basePreAdsMargin)).toFixed(1)
  );

  const acosSustentavelPct = Math.max(
    4.5,
    Math.min(16.0, margemEstimadaPreAdsPct * 0.42)
  );
  const efficiencyMultiplier =
    1.0 +
    (full ? 0.12 : 0) +
    (catalogo ? 0.08 : 0) +
    (vendas >= 80 ? 0.12 : vendas >= 20 ? 0.05 : -0.05);

  const rawRoas = (100 / acosSustentavelPct) * efficiencyMultiplier;
  const roasAproximado = Number(Math.max(3.5, Math.min(20.0, rawRoas)).toFixed(1));
  const acosAproximadoPct = Number((100 / roasAproximado).toFixed(1));

  let nivelEscalaAds: 'Agressivo' | 'Equilibrado' | 'Conservador';
  let estrategiaCampanha: string;
  if (full && (catalogo || vendas >= 50)) {
    nivelEscalaAds = 'Agressivo';
    estrategiaCampanha =
      'Ads de Alta Escala (Product Ads + Full/Buy Box reduzindo CPC efetivo)';
  } else if (full || vendas >= 20 || catalogo) {
    nivelEscalaAds = 'Equilibrado';
    estrategiaCampanha =
      'Campanha de Conversão Moderada focada em busca direta e relevância';
  } else {
    nivelEscalaAds = 'Conservador';
    estrategiaCampanha =
      'Defesa de Margem / Tráfego Segmentado em palavras-chave específicas';
  }

  return {
    roasAproximado,
    acosAproximadoPct,
    margemEstimadaPreAdsPct,
    nivelEscalaAds,
    estrategiaCampanha,
  };
}

export function extractMercadoLivreCustId(rawUrl: string): string {
  const clean = String(rawUrl || '').trim();
  if (!clean) return '';
  const match = clean.match(/_CustId_(\d{4,16})/i);
  if (match) return match[1];
  try {
    const parsed = new URL(clean);
    const paramId =
      parsed.searchParams.get('seller_id') || parsed.searchParams.get('cust_id');
    if (paramId && /^\d{4,16}$/.test(paramId.trim())) {
      return paramId.trim();
    }
  } catch {
    // ignore malformed URL
  }
  return '';
}

export function isGenericMarketplaceTitle(candidate: string): boolean {
  const clean = String(candidate || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[|•·\-–_:()[\]{}.!?,/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!clean || clean.length < 3) return true;
  if (/^mlb\s*\d+$/.test(clean)) return true;

  const genericSet = new Set([
    'mercado livre',
    'mercado livre brasil',
    'mercadolivre',
    'mercadolivre com br',
    'shopee',
    'shopee brasil',
    'shopee br',
    'magalu',
    'magazine luiza',
    'magalu brasil',
    'produto',
    'anuncio',
    'loja',
    'catalogo',
    'anuncio brasil',
    'anuncio brasil com br',
    'anuncio concorrente',
    'anuncio concorrente com br',
    'meu anuncio',
    'meu anuncio com br',
    'produto mercado livre',
    'produto shopee',
    'produto magalu',
    'produto mercado brasil',
    'just a moment',
    'attention required',
    'access denied',
    '403 forbidden',
    'robot or human',
    'verificacao de seguranca',
    'recaptcha',
    'captcha',
    'cloudflare',
    'loja oficial',
    'vendedor brasil',
    'anuncio ativo no mercado livre',
    'anuncio mercado livre',
  ]);

  if (genericSet.has(clean)) return true;
  if (/^(?:mercado livre|shopee|magalu|magazine luiza)\b(?:\s+(?:brasil|oficial|loja|compre e venda))*$/.test(clean)) {
    return true;
  }
  return false;
}

export function extractSearchQueryFromBrazilUrl(rawUrl: string): string {
  const clean = String(rawUrl || '').trim();
  if (!clean) return '';
  try {
    const parsed = new URL(clean);
    const qParam =
      parsed.searchParams.get('keyword') ||
      parsed.searchParams.get('q') ||
      parsed.searchParams.get('query') ||
      parsed.searchParams.get('busca');
    if (qParam && qParam.trim().length >= 2) {
      return qParam.replace(/[+_-]+/g, ' ').trim();
    }
    const segments = parsed.pathname
      .split('/')
      .map((s) => decodeURIComponent(s).trim())
      .filter(Boolean)
      .filter(
        (s) =>
          !/^(busca|search|s|p|loja|perfil|category|categoria|mlb-\d+|_CustId_|_Desde_|_NoIndex_True)$/i.test(
            s
          ) && !/^_CustId_/i.test(s)
      );
    const lastUseful = segments[segments.length - 1] || segments[0] || '';
    const cleaned = lastUseful
      .replace(/^MLB-?\d+-?/i, '')
      .replace(/(?:[-_]JM|\.html?|-i\.\d+\.\d+)$/i, '')
      .replace(/[-_+]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return isGenericMarketplaceTitle(cleaned) ? '' : cleaned;
  } catch {
    return '';
  }
}

export function extractProductSlugTitleFromUrl(rawUrl: string): string {
  const clean = String(rawUrl || '').trim();
  if (!clean) return '';
  const queryWords = extractSearchQueryFromBrazilUrl(clean);
  if (queryWords && !isGenericMarketplaceTitle(queryWords)) {
    return queryWords
      .split(/\s+/)
      .map((word) => {
        if (/^\d+(?:ml|l|g|kg|cm|mm|m|w|v|un|unid)$/i.test(word)) {
          return word.toLowerCase();
        }
        if (word.length <= 2 && /^(de|da|do|dos|das|e|em|com|para|por|no|na)$/i.test(word)) {
          return word.toLowerCase();
        }
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(' ')
      .trim();
  }

  const custId = extractMercadoLivreCustId(clean);
  if (custId) {
    return `Loja Vendedora ID ${custId}`;
  }

  const mlbId = extractMlbItemIdFromUrl(clean);
  if (mlbId) {
    return `Item Catalogado ${mlbId}`;
  }

  try {
    const hostSlug = new URL(clean).hostname
      .replace(/^www\./i, '')
      .replace(/\.com\.br$/i, '')
      .trim();
    if (hostSlug && !isGenericMarketplaceTitle(hostSlug)) {
      return `Item ${hostSlug}`;
    }
  } catch {
    // ignore
  }

  return 'Item Específico do Vendedor';
}

export interface NotificationConfigRecord {
  usuario: string;
  ativoGeral: boolean;
  telegramChatId: string;
  alertaEstoqueBaixo: boolean;
  limiteEstoque: number;
  alertaPromocao: boolean;
  alertaVendaPico: boolean;
  limiteVendaHora: number;
  alertaCatalogoFull: boolean;
  webhookUrl: string;
}

export interface NotificationHistoryRow {
  usuario: string;
  dataHora: string;
  tipoAlerta: string;
  concorrente: string;
  produto: string;
  mensagem: string;
  lida: boolean;
}

export type CompetitorPeriodFilter = 'hoje' | '7d' | '15d' | '30d';

export type CompetitorCategoryName =
  | 'Ração'
  | 'Tapete Higiênico'
  | 'Medicamento'
  | 'Vitamina'
  | 'Brinquedo'
  | 'Areia / Higiene'
  | 'Acessório / Coleira'
  | 'Casa & Eletro'
  | 'Moda & Beleza'
  | 'Geral Brasil';

export interface CompetitorCategoryEconomics {
  categoria: CompetitorCategoryName;
  tipoAnuncio: 'Clássico' | 'Premium';
  comissaoPct: number;
  taxaFixa: number;
  pesoVolumetricoKg: number;
  custoEnvioEstimado: number;
  custoProdutoEstimado: number;
  impostoPct: number;
  lucroUnitarioEstimado: number;
  margemLiquidaEstimadaPct: number;
  parcelamentoTexto: string;
  freteGratis: boolean;
}

export function identifyBrazilProductCategoryAndWeight(
  titulo: string,
  url = ''
): {
  categoria: CompetitorCategoryName;
  pesoVolumetricoKg: number;
} {
  const text = `${titulo || ''} ${url || ''}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  let parsedKg = 0;
  const kgMatch = text.match(/(\d+(?:[.,]\d+)?)\s*kg\b/i);
  if (kgMatch) {
    parsedKg = Number(kgMatch[1].replace(',', '.')) || 0;
  } else {
    const gMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:g|gr|gramas|ml)\b/i);
    if (gMatch) {
      const grams = Number(gMatch[1].replace(',', '.')) || 0;
      if (grams > 0) parsedKg = Math.max(0.2, grams / 1000);
    }
  }

  const unitMatch = text.match(/(\d+)\s*(?:un|unid|unidades|fraldas|tapetes)\b/i);
  const unitCount = unitMatch ? Number(unitMatch[1]) || 0 : 0;

  let categoria: CompetitorCategoryName = 'Geral Brasil';
  let defaultKg = 1.0;

  if (
    /\b(racao|racoes|petisco|biscrok|sache|pate|premier|golden|royal canin|granplus|formula natural|whiskas|pedigree|farmina|nd|special dog|magnus)\b/i.test(
      text
    )
  ) {
    categoria = 'Ração';
    defaultKg = parsedKg > 0 ? parsedKg : 10.1;
  } else if (
    /\b(tapete|higienico|fralda|absorvente|super secao|blue premium|chalesco)\b/i.test(
      text
    )
  ) {
    categoria = 'Tapete Higiênico';
    defaultKg =
      parsedKg > 0
        ? parsedKg
        : unitCount >= 50
          ? 4.2
          : unitCount >= 30
            ? 2.6
            : 2.2;
  } else if (
    /\b(antipulgas|carrapaticida|simparic|bravecto|nexgard|credelli|vermifugo|drontal|otodem|antibiotico|colirio|pomada|remedio|medicamento|revolution|advocate|frontline)\b/i.test(
      text
    )
  ) {
    categoria = 'Medicamento';
    defaultKg = parsedKg > 0 ? parsedKg : 0.25;
  } else if (
    /\b(vitamina|suplemento|omega|condroitina|glicopan|probiotico|organew|condroton|pele e pelo|calcio|polivitaminico)\b/i.test(
      text
    )
  ) {
    categoria = 'Vitamina';
    defaultKg = parsedKg > 0 ? parsedKg : 0.45;
  } else if (
    /\b(brinquedo|mordedor|bolinha|arranhador|kong|pelucia|corda|interativo|varinha|catnip)\b/i.test(
      text
    )
  ) {
    categoria = 'Brinquedo';
    defaultKg = parsedKg > 0 ? parsedKg : 0.65;
  } else if (
    /\b(areia|pipicat|katbom|viva verde|sanitaria|sanitario|shampoo|condicionador|banho|hidratante|sabonete|granulado)\b/i.test(
      text
    )
  ) {
    categoria = 'Areia / Higiene';
    defaultKg = parsedKg > 0 ? parsedKg : 4.0;
  } else if (
    /\b(coleira|peitoral|guia|cama|caminha|comedouro|bebedouro|fonte|caixa de transporte|transportadora|focinhadeira)\b/i.test(
      text
    )
  ) {
    categoria = 'Acessório / Coleira';
    defaultKg =
      parsedKg > 0
        ? parsedKg
        : /\b(cama|caminha|caixa|transportadora)\b/i.test(text)
          ? 2.8
          : 0.5;
  } else if (
    /\b(air fryer|cafeteira|aspirador|liquidificador|ferramenta|furadeira|panela|ventilador|fritadeira)\b/i.test(
      text
    )
  ) {
    categoria = 'Casa & Eletro';
    defaultKg = parsedKg > 0 ? parsedKg : 3.5;
  } else if (
    /\b(tenis|camiseta|perfume|creme|maquiagem|bolsa|mochila|sapato|jaqueta)\b/i.test(
      text
    )
  ) {
    categoria = 'Moda & Beleza';
    defaultKg = parsedKg > 0 ? parsedKg : 0.7;
  }

  return {
    categoria,
    pesoVolumetricoKg: Number(Math.max(0.2, Math.min(35, parsedKg || defaultKg)).toFixed(2)),
  };
}

export function estimateCompetitorCategoryAndEconomics(input: {
  titulo: string;
  url?: string;
  preco: number;
  marketplace: MarketplaceName | string;
  full: boolean;
  catalogo?: boolean;
  tipoAnuncio?: 'Clássico' | 'Premium';
  parcelamento?: string;
  freteGratis?: boolean;
  custoUnitarioOverride?: number;
  impostoPctOverride?: number;
  pesoKgOverride?: number;
}): CompetitorCategoryEconomics {
  const preco = Math.max(0, Number(input.preco) || 0);
  const full = Boolean(input.full);
  const inferred = identifyBrazilProductCategoryAndWeight(
    input.titulo,
    input.url
  );
  const categoria = inferred.categoria;
  const pesoVolumetricoKg =
    typeof input.pesoKgOverride === 'number' &&
    Number.isFinite(input.pesoKgOverride) &&
    input.pesoKgOverride > 0
      ? Number(input.pesoKgOverride.toFixed(2))
      : inferred.pesoVolumetricoKg;
  const mktLower = String(input.marketplace || '').toLowerCase();
  const parcelStr = String(input.parcelamento || '').toLowerCase();

  let tipoAnuncio: 'Clássico' | 'Premium' =
    input.tipoAnuncio === 'Premium' ||
    /sem juros|10x|12x/i.test(parcelStr) ||
    (mktLower.includes('mercado') && preco >= 130 && Boolean(input.catalogo))
      ? 'Premium'
      : 'Clássico';

  if (input.tipoAnuncio === 'Clássico') {
    tipoAnuncio = 'Clássico';
  }

  // Tarifa realista por categoria e modalidade (Clássico vs Premium / Shopee / Magalu)
  let comissaoBaseMlClassico = 12;
  let cogsRatio = 0.46;

  switch (categoria) {
    case 'Ração':
      comissaoBaseMlClassico = 11.5;
      cogsRatio = 0.56;
      break;
    case 'Tapete Higiênico':
      comissaoBaseMlClassico = 12;
      cogsRatio = 0.47;
      break;
    case 'Medicamento':
      comissaoBaseMlClassico = 13;
      cogsRatio = 0.5;
      break;
    case 'Vitamina':
      comissaoBaseMlClassico = 13;
      cogsRatio = 0.43;
      break;
    case 'Brinquedo':
      comissaoBaseMlClassico = 12.5;
      cogsRatio = 0.39;
      break;
    case 'Areia / Higiene':
      comissaoBaseMlClassico = 12;
      cogsRatio = 0.48;
      break;
    case 'Acessório / Coleira':
      comissaoBaseMlClassico = 12.5;
      cogsRatio = 0.41;
      break;
    case 'Casa & Eletro':
      comissaoBaseMlClassico = 11.5;
      cogsRatio = 0.54;
      break;
    case 'Moda & Beleza':
      comissaoBaseMlClassico = 13.5;
      cogsRatio = 0.42;
      break;
    default:
      comissaoBaseMlClassico = 12;
      cogsRatio = 0.46;
  }

  let comissaoPct = comissaoBaseMlClassico;
  let taxaFixa = 0;

  if (mktLower.includes('shopee')) {
    comissaoPct = preco > 0 && preco <= 79.99 ? 20 : 14;
    taxaFixa =
      preco <= 0
        ? 0
        : preco <= 79.99
          ? 4.5
          : preco < 100
            ? 16
            : preco < 200
              ? 20
              : 26;
  } else if (mktLower.includes('magalu')) {
    comissaoPct = categoria === 'Ração' ? 16 : 17.5;
    taxaFixa = preco > 0 ? 5 : 0;
  } else {
    // Mercado Livre Brasil Clássico vs Premium
    comissaoPct =
      tipoAnuncio === 'Premium'
        ? Number((comissaoBaseMlClassico + 5).toFixed(1))
        : comissaoBaseMlClassico;
    taxaFixa = preco > 0 && preco < 79 ? 6 : 0;
  }

  // Custo de envio estimado por peso/volumetria + FULL vs Normal
  let custoEnvioEstimado = 0;
  const freteGratis =
    typeof input.freteGratis === 'boolean'
      ? input.freteGratis
      : mktLower.includes('mercado')
        ? preco >= 79
        : preco >= 39;

  if (mktLower.includes('shopee')) {
    custoEnvioEstimado = full ? 5.5 : 0;
  } else if (freteGratis || preco >= 79) {
    if (pesoVolumetricoKg >= 14) {
      custoEnvioEstimado = full ? 36.9 : 44.9;
    } else if (pesoVolumetricoKg >= 9) {
      custoEnvioEstimado = full ? 29.9 : 36.5;
    } else if (pesoVolumetricoKg >= 4) {
      custoEnvioEstimado = full ? 23.9 : 29.5;
    } else if (pesoVolumetricoKg >= 1.8) {
      custoEnvioEstimado = full ? 19.5 : 24.2;
    } else {
      custoEnvioEstimado = full ? 15.9 : 19.9;
    }
    if (mktLower.includes('magalu')) {
      custoEnvioEstimado = Number((custoEnvioEstimado * 0.92).toFixed(2));
    }
  } else if (full) {
    // Coleta / armazenagem FULL em ticket < 79
    custoEnvioEstimado = pesoVolumetricoKg >= 4 ? 6.5 : 3.2;
  }

  const impostoPct =
    typeof input.impostoPctOverride === 'number' &&
    Number.isFinite(input.impostoPctOverride)
      ? Math.max(0, input.impostoPctOverride)
      : 6;

  const custoProdutoEstimado =
    typeof input.custoUnitarioOverride === 'number' &&
    input.custoUnitarioOverride > 0
      ? Number(input.custoUnitarioOverride.toFixed(2))
      : Number((preco * cogsRatio).toFixed(2));

  const comissaoRs = preco * (comissaoPct / 100);
  const impostoRs = preco * (impostoPct / 100);
  const lucroUnitarioEstimado =
    preco > 0
      ? Number(
          (
            preco -
            custoProdutoEstimado -
            comissaoRs -
            impostoRs -
            taxaFixa -
            custoEnvioEstimado
          ).toFixed(2)
        )
      : 0;
  const margemLiquidaEstimadaPct =
    preco > 0
      ? Number(((lucroUnitarioEstimado / preco) * 100).toFixed(1))
      : 0;

  const parcelamentoTexto =
    input.parcelamento?.trim() ||
    (tipoAnuncio === 'Premium'
      ? preco >= 100
        ? '12x sem juros'
        : '6x sem juros'
      : preco >= 79
        ? '12x com juros'
        : 'À vista / Pix ou parcelado');

  return {
    categoria,
    tipoAnuncio,
    comissaoPct,
    taxaFixa: Number(taxaFixa.toFixed(2)),
    pesoVolumetricoKg,
    custoEnvioEstimado: Number(custoEnvioEstimado.toFixed(2)),
    custoProdutoEstimado,
    impostoPct,
    lucroUnitarioEstimado,
    margemLiquidaEstimadaPct,
    parcelamentoTexto,
    freteGratis,
  };
}

export function scaleCompetitorSalesForPeriod(params: {
  vendasHoje?: number;
  vendas30d?: number;
  period: CompetitorPeriodFilter;
}): number {
  const vHoje = Math.max(0, Number(params.vendasHoje) || 0);
  const v30 = Math.max(0, Number(params.vendas30d) || 0);
  const dailyRate =
    v30 > 0 ? Math.max(vHoje, v30 / 30) : vHoje;

  if (dailyRate <= 0) return 0;

  switch (params.period) {
    case 'hoje':
      return vHoje > 0 ? Math.round(vHoje) : Math.max(1, Math.round(dailyRate));
    case '7d':
      return Math.max(1, Math.round(dailyRate * 7));
    case '15d':
      return Math.max(1, Math.round(dailyRate * 15));
    case '30d':
      return v30 > 0 ? Math.round(v30) : Math.max(1, Math.round(dailyRate * 30));
  }
}

export interface CompetitorDetailedItem {
  id: string;
  titulo: string;
  url: string;
  marketplace: MarketplaceName;
  precoAtual: number;
  ticketMedio: number;
  isKit: boolean;
  kitQuantidade: number;
  tipoOferta: 'KIT' | 'Unitário';
  precoPorUnidade: number;
  catalogo: boolean;
  full: boolean;
  qtdFotos: number;
  estoqueEstimado: number;
  nota: number;
  categoria: CompetitorCategoryName;
  tipoAnuncio: 'Clássico' | 'Premium';
  comissaoPct: number;
  taxaFixa: number;
  pesoVolumetricoKg: number;
  custoEnvioEstimado: number;
  custoProdutoEstimado: number;
  freteGratis: boolean;
  parcelamento: string;
  quantidadeEstimadaVendida: number;
  vendasBrutas: number;
  lucroEstimado: number;
  margemEstimadaPct: number;
  visitasEstimadas: number;
  taxaConversaoPct: number;
  competitividadeScore: number;
  isWinner: boolean;
}

export interface CompetitorSummaryCardModel {
  id: string;
  nomeConcorrente: string;
  marketplace: MarketplaceName;
  sourceType: 'listing' | 'catalog';
  sheetRow?: number;
  urlPrincipal: string;
  grupoProduto: string;
  period: CompetitorPeriodFilter;
  totalItens: number;
  precoAtual: number;
  ticketMedio: number;
  isKit: boolean;
  kitQuantidade: number;
  tipoOferta: 'KIT' | 'Unitário';
  precoPorUnidade: number;
  catalogo: boolean;
  full: boolean;
  qtdFotos: number;
  estoqueEstimado: number;
  nota: number;
  categoriaPrincipal: CompetitorCategoryName;
  tipoAnuncioDominante: 'Clássico' | 'Premium';
  comissaoMediaPct: number;
  custoEnvioMedio: number;
  freteGratis: boolean;
  parcelamento: string;
  quantidadeEstimadaVendida: number;
  vendasBrutas: number;
  lucroEstimado: number;
  margemMediaPct: number;
  visitasEstimadas: number;
  taxaConversaoPct: number;
  competitividadeScore: number;
  competitividadeNivel: 'Alta Pressão' | 'Competitivo' | 'Oportunidade';
  winningItem: CompetitorDetailedItem;
  itens: CompetitorDetailedItem[];
  sourceListing?: MonitoredListing;
}

function estimateConversionAndVisits(params: {
  quantidadeVendida: number;
  full: boolean;
  catalogo: boolean;
  qtdFotos: number;
  nota: number;
}): { taxaConversaoPct: number; visitasEstimadas: number } {
  let conv = 2.4;
  if (params.full) conv += 1.2;
  if (params.catalogo) conv += 0.9;
  if (params.qtdFotos >= 6) conv += 0.5;
  else if (params.qtdFotos <= 2) conv -= 0.4;
  if (params.nota >= 4.7) conv += 0.6;
  else if (params.nota > 0 && params.nota < 4.2) conv -= 0.5;

  const taxaConversaoPct = Number(Math.max(1.2, Math.min(7.8, conv)).toFixed(1));
  const visitasEstimadas =
    params.quantidadeVendida > 0
      ? Math.max(
          params.quantidadeVendida,
          Math.round((params.quantidadeVendida / taxaConversaoPct) * 100)
        )
      : 0;
  return { taxaConversaoPct, visitasEstimadas };
}

function scoreCompetitorCompetitiveness(params: {
  full: boolean;
  catalogo: boolean;
  qtdFotos: number;
  nota: number;
  vendasPeriodo30d: number;
  taxaConversaoPct: number;
  freteGratis: boolean;
}): number {
  let score = 28;
  if (params.full) score += 20;
  if (params.catalogo) score += 14;
  if (params.freteGratis) score += 8;
  score += Math.min(10, Math.round((params.qtdFotos / 8) * 10));
  score += Math.min(10, Math.round((Math.max(0, params.nota) / 5) * 10));
  if (params.vendasPeriodo30d >= 250) score += 10;
  else if (params.vendasPeriodo30d >= 60) score += 6;
  else if (params.vendasPeriodo30d >= 10) score += 3;
  return Math.max(12, Math.min(99, score));
}

export function buildCompetitorSummaries(params: {
  listings: MonitoredListing[];
  storeCompetitors: RankingSeedCompetitor[];
  catalogAudits: CatalogAuditBreakdown[];
  period: CompetitorPeriodFilter;
}): CompetitorSummaryCardModel[] {
  const { listings, storeCompetitors, catalogAudits, period } = params;
  const cards: CompetitorSummaryCardModel[] = [];

  // 1) Concorrentes individuais cadastrados em Configuracao
  const compListings = listings.filter((l) => l.tipo === 'Concorrente');
  for (const item of compListings) {
    const preco = Math.max(0, item.preco || 0);
    const qtdFotos = Math.max(1, item.qtdFotos || 4);
    const nota = item.nota > 0 ? item.nota : 4.6;
    const vendas30d =
      item.vendas30d && item.vendas30d > 0
        ? item.vendas30d
        : item.vendasHoje > 0
          ? item.vendasHoje * 30
          : 0;
    const qtyPeriodo = scaleCompetitorSalesForPeriod({
      vendasHoje: item.vendasHoje,
      vendas30d,
      period,
    });

    const econ = estimateCompetitorCategoryAndEconomics({
      titulo: item.titulo || item.grupoProduto,
      url: item.url,
      preco,
      marketplace: item.marketplace,
      full: item.full,
      catalogo: item.catalogo,
      tipoAnuncio: item.tipoAnuncio,
      parcelamento: item.parcelamento,
      freteGratis: item.freteGratis,
    });
    const comissaoPct =
      item.comissaoPct > 0 ? item.comissaoPct : econ.comissaoPct;
    const custoEnvio =
      item.freteEstimado > 0 ? item.freteEstimado : econ.custoEnvioEstimado;
    const lucroUnit =
      preco > 0
        ? Number(
            (
              preco -
              econ.custoProdutoEstimado -
              preco * (comissaoPct / 100) -
              preco * (econ.impostoPct / 100) -
              econ.taxaFixa -
              custoEnvio
            ).toFixed(2)
          )
        : 0;

    const vendasBrutas = Number((qtyPeriodo * preco).toFixed(2));
    const lucroEstimado = Number((qtyPeriodo * lucroUnit).toFixed(2));
    const margemPct =
      vendasBrutas > 0
        ? Number(((lucroEstimado / vendasBrutas) * 100).toFixed(1))
        : econ.margemLiquidaEstimadaPct;

    const { taxaConversaoPct, visitasEstimadas } = estimateConversionAndVisits({
      quantidadeVendida: qtyPeriodo,
      full: item.full,
      catalogo: item.catalogo,
      qtdFotos,
      nota,
    });
    const compScore = scoreCompetitorCompetitiveness({
      full: item.full,
      catalogo: item.catalogo,
      qtdFotos,
      nota,
      vendasPeriodo30d: vendas30d,
      taxaConversaoPct,
      freteGratis: econ.freteGratis,
    });

    const kitDet = detectOfferKitVsUnit(
      item.titulo || item.grupoProduto,
      '',
      preco
    );
    const detailItem: CompetitorDetailedItem = {
      id: item.id,
      titulo: item.titulo || `${item.grupoProduto} — ${item.marketplace}`,
      url: item.url,
      marketplace: item.marketplace,
      precoAtual: Number(preco.toFixed(2)),
      ticketMedio: Number(preco.toFixed(2)),
      isKit: kitDet.isKit,
      kitQuantidade: kitDet.kitQuantidade,
      tipoOferta: kitDet.tipoOferta,
      precoPorUnidade: kitDet.precoPorUnidade,
      catalogo: item.catalogo,
      full: item.full,
      qtdFotos,
      estoqueEstimado: Math.max(0, item.estoqueAtual || 0),
      nota,
      categoria: (item.categoria as CompetitorCategoryName) || econ.categoria,
      tipoAnuncio: econ.tipoAnuncio,
      comissaoPct,
      taxaFixa: econ.taxaFixa,
      pesoVolumetricoKg: econ.pesoVolumetricoKg,
      custoEnvioEstimado: custoEnvio,
      custoProdutoEstimado: econ.custoProdutoEstimado,
      freteGratis: econ.freteGratis,
      parcelamento: econ.parcelamentoTexto,
      quantidadeEstimadaVendida: qtyPeriodo,
      vendasBrutas,
      lucroEstimado,
      margemEstimadaPct: margemPct,
      visitasEstimadas,
      taxaConversaoPct,
      competitividadeScore: compScore,
      isWinner: true,
    };

    cards.push({
      id: item.id,
      nomeConcorrente: item.vendedor || item.grupoProduto,
      marketplace: item.marketplace,
      sourceType: 'listing',
      sheetRow: item.sheetRow,
      urlPrincipal: item.url,
      grupoProduto: item.grupoProduto,
      period,
      totalItens: 1,
      precoAtual: detailItem.precoAtual,
      ticketMedio: detailItem.ticketMedio,
      isKit: detailItem.isKit,
      kitQuantidade: detailItem.kitQuantidade,
      tipoOferta: detailItem.tipoOferta,
      precoPorUnidade: detailItem.precoPorUnidade,
      catalogo: detailItem.catalogo,
      full: detailItem.full,
      qtdFotos: detailItem.qtdFotos,
      estoqueEstimado: detailItem.estoqueEstimado,
      nota: detailItem.nota,
      categoriaPrincipal: detailItem.categoria,
      tipoAnuncioDominante: detailItem.tipoAnuncio,
      comissaoMediaPct: detailItem.comissaoPct,
      custoEnvioMedio: detailItem.custoEnvioEstimado,
      freteGratis: detailItem.freteGratis,
      parcelamento: detailItem.parcelamento,
      quantidadeEstimadaVendida: qtyPeriodo,
      vendasBrutas,
      lucroEstimado,
      margemMediaPct: margemPct,
      visitasEstimadas,
      taxaConversaoPct,
      competitividadeScore: compScore,
      competitividadeNivel:
        compScore >= 75
          ? 'Alta Pressão'
          : compScore >= 52
            ? 'Competitivo'
            : 'Oportunidade',
      winningItem: detailItem,
      itens: [detailItem],
      sourceListing: item,
    });
  }

  // 2) Lojas Concorrentes importadas em Catalogo_Lojas / storeCompetitors
  const groupedCatalog = new Map<
    string,
    {
      storeName: string;
      marketplace: MarketplaceName;
      storeUrl: string;
      rows: RankingSeedCompetitor[];
    }
  >();

  for (const sc of storeCompetitors) {
    const key = sc.lojaConcorrente.trim().toLowerCase();
    const auditMatch = catalogAudits.find(
      (a) =>
        a.tipoLoja === 'Concorrente' &&
        a.storeName.trim().toLowerCase() === key
    );
    const existing = groupedCatalog.get(key) ?? {
      storeName: sc.lojaConcorrente.trim() || 'Loja Concorrente',
      marketplace: sc.marketplace,
      storeUrl: auditMatch?.storeUrl || sc.url,
      rows: [],
    };
    existing.rows.push(sc);
    groupedCatalog.set(key, existing);
  }

  for (const [, grp] of groupedCatalog.entries()) {
    if (grp.rows.length === 0) continue;
    const detailedRaw: CompetitorDetailedItem[] = grp.rows.map((sc) => {
      const preco = Math.max(0, sc.preco || 0);
      const qtdFotos = Math.max(1, sc.qtdFotos || 4);
      const nota = sc.nota > 0 ? sc.nota : 4.7;
      const qtyPeriodo = scaleCompetitorSalesForPeriod({
        vendas30d: sc.vendasPeriodo,
        period,
      });
      const econ = estimateCompetitorCategoryAndEconomics({
        titulo: sc.titulo,
        url: sc.url,
        preco,
        marketplace: sc.marketplace,
        full: sc.full,
        catalogo: sc.catalogo,
        tipoAnuncio: sc.tipoAnuncio,
        parcelamento: sc.parcelamento,
        freteGratis: sc.freteGratis,
      });
      const vendasBrutas = Number((qtyPeriodo * preco).toFixed(2));
      const lucroEstimado = Number(
        (qtyPeriodo * econ.lucroUnitarioEstimado).toFixed(2)
      );
      const { taxaConversaoPct, visitasEstimadas } = estimateConversionAndVisits({
        quantidadeVendida: qtyPeriodo,
        full: sc.full,
        catalogo: sc.catalogo,
        qtdFotos,
        nota,
      });
      const compScore = scoreCompetitorCompetitiveness({
        full: sc.full,
        catalogo: sc.catalogo,
        qtdFotos,
        nota,
        vendasPeriodo30d: sc.vendasPeriodo,
        taxaConversaoPct,
        freteGratis: econ.freteGratis,
      });

      const kitDet = detectOfferKitVsUnit(sc.titulo, '', preco);
      return {
        id: sc.id,
        titulo: sc.titulo,
        url: sc.url,
        marketplace: sc.marketplace,
        precoAtual: Number(preco.toFixed(2)),
        ticketMedio: Number(preco.toFixed(2)),
        isKit: kitDet.isKit,
        kitQuantidade: kitDet.kitQuantidade,
        tipoOferta: kitDet.tipoOferta,
        precoPorUnidade: kitDet.precoPorUnidade,
        catalogo: sc.catalogo,
        full: sc.full,
        qtdFotos,
        estoqueEstimado: Math.max(0, sc.estoqueAtual || 0),
        nota,
        categoria: econ.categoria,
        tipoAnuncio: econ.tipoAnuncio,
        comissaoPct: econ.comissaoPct,
        taxaFixa: econ.taxaFixa,
        pesoVolumetricoKg: econ.pesoVolumetricoKg,
        custoEnvioEstimado: econ.custoEnvioEstimado,
        custoProdutoEstimado: econ.custoProdutoEstimado,
        freteGratis: econ.freteGratis,
        parcelamento: econ.parcelamentoTexto,
        quantidadeEstimadaVendida: qtyPeriodo,
        vendasBrutas,
        lucroEstimado,
        margemEstimadaPct: econ.margemLiquidaEstimadaPct,
        visitasEstimadas,
        taxaConversaoPct,
        competitividadeScore: compScore,
        isWinner: false,
      };
    });

    detailedRaw.sort(
      (a, b) =>
        b.quantidadeEstimadaVendida - a.quantidadeEstimadaVendida ||
        b.vendasBrutas - a.vendasBrutas
    );
    detailedRaw[0].isWinner = true;
    const winningItem = detailedRaw[0];

    const totalQty = detailedRaw.reduce(
      (s, i) => s + i.quantidadeEstimadaVendida,
      0
    );
    const totalBrutas = Number(
      detailedRaw.reduce((s, i) => s + i.vendasBrutas, 0).toFixed(2)
    );
    const totalLucro = Number(
      detailedRaw.reduce((s, i) => s + i.lucroEstimado, 0).toFixed(2)
    );
    const totalVisitas = detailedRaw.reduce((s, i) => s + i.visitasEstimadas, 0);
    const totalEstoque = detailedRaw.reduce((s, i) => s + i.estoqueEstimado, 0);
    const avgTicket =
      totalQty > 0
        ? Number((totalBrutas / totalQty).toFixed(2))
        : Number(
            (
              detailedRaw.reduce((s, i) => s + i.precoAtual, 0) /
              detailedRaw.length
            ).toFixed(2)
          );
    const convMedia =
      totalVisitas > 0
        ? Number(((totalQty / totalVisitas) * 100).toFixed(1))
        : winningItem.taxaConversaoPct;
    const avgScore = Math.round(
      detailedRaw.reduce((s, i) => s + i.competitividadeScore, 0) /
        detailedRaw.length
    );

    cards.push({
      id: `cat-store-${grp.storeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      nomeConcorrente: grp.storeName,
      marketplace: grp.marketplace,
      sourceType: 'catalog',
      urlPrincipal: grp.storeUrl || winningItem.url,
      grupoProduto: grp.storeName,
      period,
      totalItens: detailedRaw.length,
      precoAtual: winningItem.precoAtual,
      ticketMedio: avgTicket,
      isKit: winningItem.isKit,
      kitQuantidade: winningItem.kitQuantidade,
      tipoOferta: winningItem.tipoOferta,
      precoPorUnidade: winningItem.precoPorUnidade,
      catalogo: detailedRaw.some((i) => i.catalogo),
      full: detailedRaw.some((i) => i.full),
      qtdFotos: Math.round(
        detailedRaw.reduce((s, i) => s + i.qtdFotos, 0) / detailedRaw.length
      ),
      estoqueEstimado: totalEstoque,
      nota: Number(
        (
          detailedRaw.reduce((s, i) => s + i.nota, 0) / detailedRaw.length
        ).toFixed(1)
      ),
      categoriaPrincipal: winningItem.categoria,
      tipoAnuncioDominante: winningItem.tipoAnuncio,
      comissaoMediaPct: Number(
        (
          detailedRaw.reduce((s, i) => s + i.comissaoPct, 0) / detailedRaw.length
        ).toFixed(1)
      ),
      custoEnvioMedio: Number(
        (
          detailedRaw.reduce((s, i) => s + i.custoEnvioEstimado, 0) /
          detailedRaw.length
        ).toFixed(2)
      ),
      freteGratis: detailedRaw.some((i) => i.freteGratis),
      parcelamento: winningItem.parcelamento,
      quantidadeEstimadaVendida: totalQty,
      vendasBrutas: totalBrutas,
      lucroEstimado: totalLucro,
      margemMediaPct:
        totalBrutas > 0
          ? Number(((totalLucro / totalBrutas) * 100).toFixed(1))
          : 0,
      visitasEstimadas: totalVisitas,
      taxaConversaoPct: convMedia,
      competitividadeScore: avgScore,
      competitividadeNivel:
        avgScore >= 75
          ? 'Alta Pressão'
          : avgScore >= 52
            ? 'Competitivo'
            : 'Oportunidade',
      winningItem,
      itens: detailedRaw,
    });
  }

  return cards.sort(
    (a, b) =>
      b.quantidadeEstimadaVendida - a.quantidadeEstimadaVendida ||
      b.vendasBrutas - a.vendasBrutas
  );
}

// =====================================================================
// MÓDULO 1: ESTOQUE, LUCRO & TERMÔMETRO DE IMPULSIONAMENTO (Estoque_Custos)
// =====================================================================

export interface InventoryCostItem {
  id: string;
  sheetRow?: number;
  usuario: string;
  contaId?: string;
  sku: string;
  titulo: string;
  categoria: CompetitorCategoryName;
  marketplace: MarketplaceName;
  estoqueAtual: number;
  custoCompra: number;
  statusCusto?: 'Com Custo' | 'Sem Custo';
  pesoKg: number;
  impostoPct: number;
  precoVendaAtual: number;
  url: string;
  imagem?: string;
  atualizadoEmBr: string;
}

export type AdsBoostChannel =
  | 'Mercado Livre Ads'
  | 'Shopee Ads'
  | 'Magalu Ads'
  | 'Otimizar Oferta Antes';

export interface InventoryThermometerOverride {
  skuOrTitle: string;
  intensidadeBusca: number; // 0..100
  precoMercadoMedio?: number;
  precoMercadoOrigem?: DataOriginType;
  fontesMercado?: string[];
  scoresPorCanal?: {
    mercadolivre: number;
    shopee: number;
    magalu: number;
  };
  canalSugerido?: AdsBoostChannel;
  ideiasInovacao?: string[];
  motivoBusca?: string;
}

export interface InventoryProfitInsight {
  item: InventoryCostItem;
  matchedInCatalog: boolean;
  matchedListingTitle: string;
  matchedListingUrl: string;
  precoReferencia: number;
  precoReferenciaOrigem: DataOriginType;
  precoMercadoMedio?: number;
  precoMercadoOrigem?: DataOriginType;
  fontesMercado?: string[];
  scoresPorCanal?: {
    mercadolivre: number;
    shopee: number;
    magalu: number;
  };
  comissaoPct: number;
  taxaFixa: number;
  freteEstimado: number;
  lucroUnitarioReal: number;
  margemRealPct: number;
  valorEstoqueCusto: number;
  faturamentoPotencialEstoque: number;
  lucroRealEstoque: number;
  potencialRanqueamento: number; // 0..100
  potencialRanqueamentoNivel: 'Alto' | 'Médio' | 'Baixo';
  termometroImpulsionamento: number; // 0..100
  termometroNivel: 'Explosivo' | 'Forte' | 'Moderado' | 'Baixo';
  canalRecomendadoAds: AdsBoostChannel;
  motivoCanalAds: string;
  ideiasInovacao: string[];
}

export function parseNumeroBR(valor: unknown, fallback = 0): number {
  if (typeof valor === 'number') {
    return Number.isFinite(valor) ? valor : fallback;
  }
  const rawStr = String(valor ?? '').replace(/\u00A0/g, ' ').trim();
  if (!rawStr) return fallback;
  const hasBrl = /R\$/i.test(rawStr);
  const clean = rawStr
    .replace(/R\$/gi, '')
    .replace(/(\d)\s*(?:kg|un\.?|pcs?|pçs?|g)\b/gi, '$1')
    .replace(/\b(?:kg|un\.?|pcs?|pçs?|g)\b/gi, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '')
    .trim();
  if (!clean) return fallback;

  let norm = clean;
  if (clean.includes(',') && clean.includes('.')) {
    const lastComma = clean.lastIndexOf(',');
    const lastDot = clean.lastIndexOf('.');
    if (lastComma > lastDot) {
      // Padrão brasileiro: "1.699,00" -> remove pontos de milhar ("1699,00") -> troca vírgula por ponto ("1699.00")
      norm = clean.replace(/\./g, '').replace(',', '.');
    } else if (/\.\d{1,2}$/.test(clean)) {
      // Padrão americano com 1 ou 2 decimais: "1,699.00"
      norm = clean.replace(/,/g, '');
    } else {
      norm = clean.replace(/\./g, '').replace(',', '.');
    }
  } else if (clean.includes(',')) {
    norm = clean.replace(/\./g, '').replace(',', '.');
  } else if ((clean.match(/\./g) || []).length > 1) {
    norm = clean.replace(/\./g, '');
  } else if (hasBrl && /^\d{1,3}\.\d{3}$/.test(clean)) {
    norm = clean.replace(/\./g, '');
  }

  const n = Number(norm);
  return Number.isFinite(n) ? n : fallback;
}

export function parseFlexibleNumberBr(raw: unknown, fallback = 0): number {
  return parseNumeroBR(raw, fallback);
}

function splitDelimitedRow(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function splitDelimitedTextToMatrix(rawText: string): unknown[][] {
  const lines = String(rawText || '')
    .replace(/\u00A0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const sampleLines = lines.slice(0, 8);
  let semiCount = 0;
  let tabCount = 0;
  let commaCount = 0;
  for (const ln of sampleLines) {
    semiCount += (ln.match(/;/g) || []).length;
    tabCount += (ln.match(/\t/g) || []).length;
    commaCount += (ln.match(/,/g) || []).length;
  }

  const delimiter =
    tabCount >= semiCount && tabCount >= commaCount && tabCount > 0
      ? '\t'
      : semiCount >= commaCount && semiCount > 0
        ? ';'
        : ',';

  return lines.map((line) => splitDelimitedRow(line, delimiter));
}

function normalizeHeaderKey(h: unknown): string {
  return String(h ?? '')
    .replace(/^\uFEFF/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function headerMatchesAlias(
  normHeader: string,
  aliases: string[],
  forbiddenParts: string[] = []
): boolean {
  if (!normHeader) return false;
  if (forbiddenParts.some((f) => normHeader.includes(f))) return false;
  const tokens = normHeader.split('_').filter(Boolean);
  return aliases.some((alias) => {
    if (normHeader === alias) return true;
    if (tokens.includes(alias)) return true;
    if (alias.length >= 4 && normHeader.includes(alias)) return true;
    return false;
  });
}

function findColumnIndexByAliases(
  normalizedHeaders: string[],
  aliases: string[],
  forbiddenParts: string[] = []
): number {
  for (const alias of aliases) {
    const exactIdx = normalizedHeaders.findIndex(
      (h) =>
        h === alias && !forbiddenParts.some((f) => h.includes(f))
    );
    if (exactIdx >= 0) return exactIdx;
  }
  for (const alias of aliases) {
    const tokenIdx = normalizedHeaders.findIndex((h) => {
      if (forbiddenParts.some((f) => h.includes(f))) return false;
      return h.split('_').filter(Boolean).includes(alias);
    });
    if (tokenIdx >= 0) return tokenIdx;
  }
  return normalizedHeaders.findIndex((h) =>
    headerMatchesAlias(h, aliases, forbiddenParts)
  );
}

export function parseInventoryWeightToKg(
  rawCell: unknown,
  rawHeader: string,
  fallbackKg: number
): number {
  const rawStr = String(rawCell ?? '').trim().toLowerCase();
  const parsed = parseNumeroBR(rawCell, 0);
  if (!(parsed > 0)) {
    return Number(Math.max(0.05, fallbackKg).toFixed(2));
  }

  const normHeader = normalizeHeaderKey(rawHeader);
  const rawHeaderLower = String(rawHeader || '').toLowerCase();
  const cellSaysKg = /(?:\b|\d)\s*kg\b/i.test(rawStr);
  const cellSaysGrams = !cellSaysKg && /(?:\b|\d)\s*g\b/i.test(rawStr);

  const headerExplicitKg =
    normHeader.includes('peso_kg') ||
    normHeader.includes('_kg') ||
    /\(kg\)/i.test(rawHeaderLower);
  const headerExplicitGrams =
    !headerExplicitKg &&
    (normHeader === 'peso_g' ||
      normHeader.endsWith('_g') ||
      normHeader.includes('volumetria_g') ||
      normHeader.includes('grama') ||
      /\(g\)/i.test(rawHeaderLower));

  let kgVal = parsed;
  if (cellSaysGrams) {
    kgVal = parsed / 1000;
  } else if (cellSaysKg) {
    kgVal = parsed;
  } else if (headerExplicitGrams) {
    kgVal = parsed / 1000;
  } else if (headerExplicitKg) {
    kgVal = parsed;
  } else if (parsed >= 60) {
    kgVal = parsed / 1000;
  }

  return Number(Math.max(0.05, kgVal).toFixed(2));
}

export type InventoryWeightUnitMode = 'auto' | 'g' | 'kg';

export interface InventoryColumnMapping {
  tituloCol: number;
  skuCol: number;
  custoCol: number;
  estoqueCol: number;
  pesoCol: number;
  precoVendaCol: number;
  categoriaCol: number;
  marketplaceCol: number;
  impostoCol: number;
  urlCol: number;
  mappedSkuCol?: number;
  pesoUnitMode: InventoryWeightUnitMode;
}

export interface InventoryProvidedFields {
  titulo?: boolean;
  sku?: boolean;
  categoria?: boolean;
  marketplace?: boolean;
  estoqueAtual?: boolean;
  custoCompra?: boolean;
  pesoKg?: boolean;
  impostoPct?: boolean;
  precoVendaAtual?: boolean;
  url?: boolean;
  imagem?: boolean;
  contaId?: boolean;
  explicitEmptyCost?: boolean;
}

export type InventoryImportDraft = Omit<InventoryCostItem, 'id' | 'sheetRow'> & {
  providedFields?: InventoryProvidedFields;
  mappedSkuAlt?: string;
};

export interface PreparedInventoryImportTable {
  headers: string[];
  rows: unknown[][];
  hasDetectedHeader: boolean;
  suggestedMapping: InventoryColumnMapping;
}

interface ColumnShapeStats {
  nonEmpty: number;
  currencyOrDecimalHits: number;
  integerHits: number;
  descriptiveTextHits: number;
  skuLikeHits: number;
  avgLen: number;
}

function analyzeColumnShape(rows: unknown[][], colIdx: number): ColumnShapeStats {
  let nonEmpty = 0;
  let currencyOrDecimalHits = 0;
  let integerHits = 0;
  let descriptiveTextHits = 0;
  let skuLikeHits = 0;
  let totalLen = 0;

  for (const row of rows.slice(0, 12)) {
    const raw = row[colIdx];
    const s = String(raw ?? '').replace(/\u00A0/g, ' ').trim();
    if (!s) continue;
    nonEmpty += 1;
    totalLen += s.length;

    const hasLetters = /[a-zA-ZÀ-ÿ]/.test(s);
    const hasCurrencyOrDecimal =
      /R\$/i.test(s) ||
      /^\s*(?:R\$\s*)?\d{1,3}(?:\.\d{3})*,\d{1,2}\s*$/i.test(s) ||
      /^\s*\d+[.,]\d{1,2}\s*$/.test(s);
    const isPureInteger = /^\s*\d{1,6}\s*$/.test(s);

    if (hasCurrencyOrDecimal) {
      currencyOrDecimalHits += 1;
    } else if (isPureInteger) {
      integerHits += 1;
    } else if (typeof raw === 'number' && Number.isFinite(raw)) {
      if (Number.isInteger(raw)) integerHits += 1;
      else currencyOrDecimalHits += 1;
    }

    if (hasLetters && !/^R\$/i.test(s)) {
      if (s.length >= 7 && (/\s/.test(s) || s.length >= 12)) {
        descriptiveTextHits += 1;
      } else if (s.length <= 20) {
        skuLikeHits += 1;
      }
    } else if (isPureInteger && s.length <= 8) {
      skuLikeHits += 1;
    }
  }

  return {
    nonEmpty,
    currencyOrDecimalHits,
    integerHits,
    descriptiveTextHits,
    skuLikeHits,
    avgLen: nonEmpty > 0 ? totalLen / nonEmpty : 0,
  };
}

function isNonQuantityIdentifierHeader(normHeader: string): boolean {
  if (!normHeader) return false;
  return (
    normHeader === 'id' ||
    normHeader.includes('id_') ||
    normHeader.includes('_id') ||
    normHeader.includes('variante') ||
    normHeader.includes('variacao') ||
    normHeader.includes('anuncio') ||
    normHeader.includes('mlb') ||
    normHeader.includes('sku') ||
    normHeader.includes('codigo') ||
    normHeader.includes('ean') ||
    normHeader.includes('gtin') ||
    normHeader.includes('ncm') ||
    normHeader.includes('cep') ||
    normHeader.includes('cnpj') ||
    normHeader.includes('cpf')
  );
}

function isNonProductTitleHeader(normHeader: string): boolean {
  if (!normHeader) return false;
  return (
    normHeader.includes('loja') ||
    normHeader.includes('canal') ||
    normHeader.includes('plataforma') ||
    normHeader.includes('marketplace') ||
    normHeader.includes('variante') ||
    normHeader.includes('variacao') ||
    normHeader.includes('url') ||
    normHeader.includes('link') ||
    normHeader.includes('categoria') ||
    normHeader.includes('atualizado') ||
    isNonQuantityIdentifierHeader(normHeader)
  );
}

export function prepareInventoryImportTable(
  matrix: unknown[][]
): PreparedInventoryImportTable {
  const nonEmptyRows = matrix
    .map((row) => (Array.isArray(row) ? row.map((cell) => cell ?? '') : []))
    .filter((row) => row.some((c) => String(c).trim() !== ''));
  if (nonEmptyRows.length === 0) {
    return {
      headers: [],
      rows: [],
      hasDetectedHeader: false,
      suggestedMapping: {
        tituloCol: -1,
        skuCol: -1,
        custoCol: -1,
        estoqueCol: -1,
        pesoCol: -1,
        precoVendaCol: -1,
        categoriaCol: -1,
        marketplaceCol: -1,
        impostoCol: -1,
        urlCol: -1,
        mappedSkuCol: -1,
        pesoUnitMode: 'auto',
      },
    };
  }

  const maxCols = Math.max(...nonEmptyRows.map((r) => r.length), 1);
  const recognitionAliases = [
    'sku',
    'kit_sku',
    'codigo_do_sku',
    'codigo_sku',
    'sku_mestre',
    'sku_pai',
    'sku_filho',
    'codigo_do_produto',
    'mapeado_sku_do_anuncio',
    'mapeado_sku',
    'codigo',
    'cod',
    'id',
    'id_do_anuncio',
    'id_anuncio',
    'id_da_variante',
    'nome_da_loja',
    'variante',
    'ref',
    'titulo',
    'nome_do_produto',
    'nome_produto',
    'produto',
    'nome',
    'descricao',
    'item',
    'custo',
    'custo_medio',
    'custo_de_compra',
    'preco_de_custo',
    'preco_custo',
    'custo_compra',
    'custo_unitario',
    'valor_unitario',
    'imagem',
    'peso',
    'peso_do_pacote',
    'peso_g',
    'peso_volumetria_g',
    'peso_liquido',
    'peso_bruto',
    'estoque',
    'estoque_disponivel',
    'saldo_disponivel',
    'quantidade_disponivel',
    'estoque_total',
    'estoque_atual',
    'saldo',
    'quantidade',
    'qtd',
    'disponivel',
    'preco',
    'preco_venda',
    'valor_venda',
    'ref_venda',
    'preco_atual_ml',
  ];

  let headerRowIdx = -1;
  let bestScore = 0;
  for (let r = 0; r < Math.min(10, nonEmptyRows.length); r += 1) {
    const normRow = nonEmptyRows[r].map(normalizeHeaderKey);
    const score = normRow.reduce(
      (acc, h) => acc + (headerMatchesAlias(h, recognitionAliases) ? 1 : 0),
      0
    );
    if (score >= 2 && score > bestScore) {
      bestScore = score;
      headerRowIdx = r;
    }
  }

  const hasDetectedHeader = headerRowIdx >= 0;
  const rawHeaderCells = hasDetectedHeader ? nonEmptyRows[headerRowIdx] : [];
  const headers = Array.from({ length: maxCols }, (_, i) => {
    const cell = String(rawHeaderCells[i] ?? '').trim();
    return cell || `Coluna ${i + 1}`;
  });
  const rows = (
    hasDetectedHeader ? nonEmptyRows.slice(headerRowIdx + 1) : nonEmptyRows
  ).map((r) =>
    Array.from({ length: maxCols }, (_, i) => (i < r.length ? r[i] ?? '' : ''))
  );

  const normalizedHeaders = headers.map(normalizeHeaderKey);
  const shapes = Array.from({ length: maxCols }, (_, i) =>
    analyzeColumnShape(rows, i)
  );

  let idxTitulo = hasDetectedHeader
    ? findColumnIndexByAliases(
        normalizedHeaders,
        [
          'nome_do_produto',
          'nome_produto',
          'titulo_do_produto',
          'titulo',
          'produto',
          'nome',
          'descricao',
          'item',
          'anuncio',
        ],
        ['sku', 'codigo', 'loja', 'id', 'variante', 'custo', 'preco', 'estoque']
      )
    : -1;
  let idxSku = hasDetectedHeader
    ? findColumnIndexByAliases(
        normalizedHeaders,
        [
          'kit_sku',
          'codigo_do_sku',
          'codigo_sku',
          'sku',
          'sku_mestre',
          'codigo_do_produto',
          'cod_sku',
          'sku_pai',
          'sku_filho',
          'codigo',
          'cod',
          'ref',
          'referencia',
          'id',
        ],
        [
          'mapeado',
          'anuncio',
          'variante',
          'venda',
          'preco',
          'custo',
          'valor',
          'mercado',
          'nome',
          'titulo',
        ]
      )
    : -1;
  if (idxSku < 0 && hasDetectedHeader) {
    idxSku = findColumnIndexByAliases(normalizedHeaders, [
      'mapeado_sku_do_anuncio',
      'mapeado_sku',
    ]);
  }
  const idxMappedSku = hasDetectedHeader
    ? findColumnIndexByAliases(normalizedHeaders, [
        'mapeado_sku_do_anuncio',
        'mapeado_sku',
        'sku_do_anuncio',
        'sku_anuncio',
      ])
    : -1;
  let idxEstoque = hasDetectedHeader
    ? findColumnIndexByAliases(
        normalizedHeaders,
        [
          'estoque_disponivel',
          'saldo_disponivel',
          'quantidade_disponivel',
          'estoque_total',
          'estoque_atual',
          'estoque',
          'saldo',
          'quantidade',
          'qtd',
          'disponivel',
        ],
        ['custo', 'valor', 'preco', 'peso', 'min']
      )
    : -1;
  let idxCusto = hasDetectedHeader
    ? findColumnIndexByAliases(
        normalizedHeaders,
        [
          'custo_medio',
          'custo_de_compra',
          'preco_de_custo',
          'preco_custo',
          'custo_compra',
          'custo_unitario',
          'valor_unitario',
          'preco_de_compra',
          'valor_de_custo',
          'custo',
          'valor_compra',
        ],
        ['total', 'venda', 'estoque', 'peso']
      )
    : -1;
  let idxPeso = hasDetectedHeader
    ? findColumnIndexByAliases(
        normalizedHeaders,
        [
          'peso_do_pacote',
          'peso_da_embalagem',
          'peso_bruto',
          'peso_liquido',
          'peso_volumetria_g',
          'peso_g',
          'peso_kg',
          'peso',
          'volumetria',
        ],
        ['custo', 'preco', 'estoque']
      )
    : -1;
  const idxCategoria = hasDetectedHeader
    ? findColumnIndexByAliases(normalizedHeaders, ['categoria', 'nicho', 'grupo'])
    : -1;
  const idxMkt = hasDetectedHeader
    ? findColumnIndexByAliases(normalizedHeaders, [
        'marketplace',
        'canal',
        'plataforma',
        'nome_da_loja',
        'loja',
        'conta',
      ])
    : -1;
  const idxImposto = hasDetectedHeader
    ? findColumnIndexByAliases(normalizedHeaders, [
        'imposto_pct',
        'imposto',
        'aliquota',
        'taxa_fiscal',
      ])
    : -1;
  const idxPreco = hasDetectedHeader
    ? findColumnIndexByAliases(
        normalizedHeaders,
        [
          'preco_atual_ml',
          'preco_venda',
          'valor_venda',
          'ref_venda',
          'preco_atual',
          'preco_referencia',
          'preco_unitario',
          'preco',
        ],
        ['custo', 'total']
      )
    : -1;
  let idxUrl = hasDetectedHeader
    ? findColumnIndexByAliases(normalizedHeaders, ['url', 'link', 'url_anuncio'])
    : -1;
  if (idxUrl < 0 && hasDetectedHeader) {
    idxUrl = findColumnIndexByAliases(normalizedHeaders, [
      'id_do_anuncio',
      'id_anuncio',
      'mlb',
    ]);
  }

  // Proteção contra coluna de Título apontando para coluna puramente numérica ou não-título (ex: Nome da Loja)
  if (
    idxTitulo < 0 ||
    (shapes[idxTitulo]?.nonEmpty > 0 &&
      shapes[idxTitulo].descriptiveTextHits === 0 &&
      (shapes[idxTitulo].currencyOrDecimalHits > 0 || shapes[idxTitulo].integerHits > 0))
  ) {
    const bestTextCol = shapes
      .map((st, i) => ({ i, st }))
      .filter(
        ({ i, st }) =>
          st.descriptiveTextHits > 0 &&
          (!hasDetectedHeader || !isNonProductTitleHeader(normalizedHeaders[i]))
      )
      .sort(
        (a, b) =>
          b.st.descriptiveTextHits - a.st.descriptiveTextHits ||
          b.st.avgLen - a.st.avgLen
      )[0];
    if (bestTextCol) idxTitulo = bestTextCol.i;
  }

  // Proteção: nunca colocar coluna de moeda/decimal (ex: R$ 1.699,00) no Estoque quando há coluna inteira
  if (
    idxEstoque >= 0 &&
    shapes[idxEstoque] &&
    shapes[idxEstoque].currencyOrDecimalHits > shapes[idxEstoque].integerHits
  ) {
    if (idxCusto < 0) idxCusto = idxEstoque;
    idxEstoque = -1;
  }

  if (idxCusto < 0) {
    const currencyCandidates = shapes
      .map((st, i) => ({ i, st }))
      .filter(
        ({ i, st }) =>
          i !== idxTitulo &&
          i !== idxSku &&
          i !== idxPreco &&
          i !== idxEstoque &&
          i !== idxUrl &&
          i !== idxMappedSku &&
          (!hasDetectedHeader || !isNonQuantityIdentifierHeader(normalizedHeaders[i])) &&
          st.currencyOrDecimalHits > 0
      )
      .sort((a, b) => b.st.currencyOrDecimalHits - a.st.currencyOrDecimalHits);
    if (currencyCandidates[0]) idxCusto = currencyCandidates[0].i;
  }

  if (idxEstoque < 0) {
    const intCandidates = shapes
      .map((st, i) => ({ i, st }))
      .filter(
        ({ i, st }) =>
          i !== idxTitulo &&
          i !== idxSku &&
          i !== idxCusto &&
          i !== idxPeso &&
          i !== idxPreco &&
          i !== idxUrl &&
          i !== idxMappedSku &&
          (!hasDetectedHeader || !isNonQuantityIdentifierHeader(normalizedHeaders[i])) &&
          st.integerHits > 0 &&
          st.currencyOrDecimalHits === 0
      )
      .sort((a, b) => b.st.integerHits - a.st.integerHits);
    if (intCandidates[0]) idxEstoque = intCandidates[0].i;
  }

  if (idxSku < 0) {
    const skuCand = shapes
      .map((st, i) => ({ i, st }))
      .filter(
        ({ i, st }) =>
          i !== idxTitulo &&
          i !== idxCusto &&
          i !== idxEstoque &&
          i !== idxPeso &&
          st.skuLikeHits > 0
      )
      .sort((a, b) => b.st.skuLikeHits - a.st.skuLikeHits);
    if (skuCand[0]) idxSku = skuCand[0].i;
  }

  const pesoHeaderRaw = idxPeso >= 0 ? headers[idxPeso] || '' : '';
  const pesoHeaderNorm = normalizeHeaderKey(pesoHeaderRaw);
  const pesoUnitMode: InventoryWeightUnitMode =
    pesoHeaderNorm.includes('peso_kg') ||
    pesoHeaderNorm.includes('_kg') ||
    /\(kg\)/i.test(pesoHeaderRaw)
      ? 'kg'
      : pesoHeaderNorm === 'peso_g' ||
          pesoHeaderNorm.endsWith('_g') ||
          pesoHeaderNorm.includes('volumetria_g') ||
          pesoHeaderNorm.includes('grama') ||
          /\(g\)/i.test(pesoHeaderRaw)
        ? 'g'
        : 'auto';

  return {
    headers,
    rows,
    hasDetectedHeader,
    suggestedMapping: {
      tituloCol: idxTitulo,
      skuCol: idxSku,
      custoCol: idxCusto,
      estoqueCol: idxEstoque,
      pesoCol: idxPeso,
      precoVendaCol: idxPreco,
      categoriaCol: idxCategoria,
      marketplaceCol: idxMkt,
      impostoCol: idxImposto,
      urlCol: idxUrl,
      mappedSkuCol: idxMappedSku,
      pesoUnitMode,
    },
  };
}

function buildMarketplaceUrlFromCell(rawUrlOrAdId: string): string {
  const trimmed = String(rawUrlOrAdId || '').trim();
  if (!trimmed) return '';
  if (isAllowedBrazilMarketplaceUrl(trimmed)) return trimmed;
  const mlbMatch = trimmed.toUpperCase().match(/^MLB[-_]?(\d{5,15})$/);
  if (mlbMatch) {
    return `https://produto.mercadolivre.com.br/MLB-${mlbMatch[1]}`;
  }
  return '';
}

function isSummaryOrInvalidInventoryText(text: string): boolean {
  const t = String(text || '').trim();
  if (!t || t.length < 2) return true;
  if (/^(?:total|subtotal|soma(?:\s+geral)?|resumo)$/i.test(t)) return true;
  if (/^\d+(?:[.,]\d+)?$/.test(t)) return true;
  return false;
}

export function applyConfirmedInventoryMapping(params: {
  rows: unknown[][];
  headers: string[];
  mapping: InventoryColumnMapping;
  usuario: string;
}): InventoryImportDraft[] {
  const { rows, headers, mapping, usuario } = params;
  const pesoHeaderRaw =
    mapping.pesoCol >= 0 && mapping.pesoCol < headers.length
      ? headers[mapping.pesoCol] || ''
      : mapping.pesoUnitMode === 'g'
        ? 'Peso (g)'
        : mapping.pesoUnitMode === 'kg'
          ? 'Peso (kg)'
          : '';

  const mappedSkuCol =
    typeof mapping.mappedSkuCol === 'number'
      ? mapping.mappedSkuCol
      : headers.findIndex((h) =>
          ['mapeado_sku_do_anuncio', 'mapeado_sku', 'sku_do_anuncio', 'sku_anuncio'].includes(
            normalizeHeaderKey(h)
          )
        );

  const nowBr = new Date().toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const out: InventoryImportDraft[] = [];
  for (let i = 0; i < rows.length; i += 1) {
    const cells = rows[i] || [];
    const getCellRaw = (idx: number): unknown =>
      idx >= 0 && idx < cells.length ? cells[idx] : '';
    const getCellStr = (idx: number): string => String(getCellRaw(idx) ?? '').trim();

    // Sempre ler o título REAL da coluna mapeada — ou aceitar atualização por SKU quando a planilha (ex: SKU_Map_Relationship) não possui coluna de Título
    const rawTitulo = stripCatalogPrefixFromTitle(getCellStr(mapping.tituloCol));
    const rawSku = getCellStr(mapping.skuCol);
    const rawMappedSku = getCellStr(mappedSkuCol);
    const hasRealTitulo =
      mapping.tituloCol >= 0 && !isSummaryOrInvalidInventoryText(rawTitulo);
    const hasRealSku =
      (mapping.skuCol >= 0 && rawSku.length >= 1 && !/^(?:total|subtotal|resumo)$/i.test(rawSku)) ||
      (mappedSkuCol >= 0 && rawMappedSku.length >= 1);

    if (!hasRealTitulo && !hasRealSku) continue;
    if (hasRealTitulo && isSummaryOrInvalidInventoryText(rawTitulo)) continue;
    if (!hasRealTitulo && /^(?:total|subtotal|soma(?:\s+geral)?|resumo)$/i.test(rawSku)) continue;

    const sku = rawSku || rawMappedSku || `SKU-${String(out.length + 1).padStart(3, '0')}`;
    const titulo = hasRealTitulo ? rawTitulo : sku;

    const rawUrlCell = getCellStr(mapping.urlCol);
    const resolvedUrl = buildMarketplaceUrlFromCell(rawUrlCell);
    const mktText = getCellStr(mapping.marketplaceCol).toLowerCase();
    const adIdLooksShopee = /^\d{8,14}$/.test(rawUrlCell.trim());
    const explicitMarketplaceDetected =
      (resolvedUrl ? detectBrazilMarketplaceFromUrl(resolvedUrl) : null) ||
      (mktText.includes('shopee') || mktText.includes('shp')
        ? ('Shopee' as MarketplaceName)
        : mktText.includes('magalu') || mktText.includes('magazine') || mktText.includes('luiza')
          ? ('Magalu' as MarketplaceName)
          : mktText.includes('mercado') || mktText === 'ml' || mktText.includes('_ml')
            ? ('Mercado Livre' as MarketplaceName)
            : adIdLooksShopee
              ? ('Shopee' as MarketplaceName)
              : null);
    const detectedMkt: MarketplaceName = explicitMarketplaceDetected || 'Mercado Livre';

    const inferredCatWeight = identifyBrazilProductCategoryAndWeight(titulo, resolvedUrl);
    const rawCat = getCellStr(mapping.categoriaCol);
    const hasCategoria = mapping.categoriaCol >= 0 && rawCat.length > 0;
    const categoria = (rawCat || inferredCatWeight.categoria) as CompetitorCategoryName;

    const rawPesoCell = getCellRaw(mapping.pesoCol);
    const rawPesoStr = getCellStr(mapping.pesoCol);
    const parsedPesoDirect = parseNumeroBR(rawPesoCell, 0);
    const hasPeso = mapping.pesoCol >= 0 && rawPesoStr !== '' && parsedPesoDirect > 0;
    let pesoKg: number;
    if (mapping.pesoUnitMode === 'g') {
      pesoKg =
        parsedPesoDirect > 0
          ? Number(Math.max(0.05, parsedPesoDirect / 1000).toFixed(2))
          : inferredCatWeight.pesoVolumetricoKg;
    } else if (mapping.pesoUnitMode === 'kg') {
      pesoKg =
        parsedPesoDirect > 0
          ? Number(Math.max(0.05, parsedPesoDirect).toFixed(2))
          : inferredCatWeight.pesoVolumetricoKg;
    } else {
      pesoKg = parseInventoryWeightToKg(
        rawPesoCell,
        pesoHeaderRaw,
        inferredCatWeight.pesoVolumetricoKg
      );
    }

    const rawEstoqueStr = getCellStr(mapping.estoqueCol);
    const hasEstoque =
      mapping.estoqueCol >= 0 &&
      rawEstoqueStr !== '' &&
      rawEstoqueStr !== '-' &&
      rawEstoqueStr !== '—';
    const estoqueRawVal = parseNumeroBR(getCellRaw(mapping.estoqueCol), 0);
    const estoqueAtual = Math.max(0, Math.round(estoqueRawVal));

    const rawCustoStr = getCellStr(mapping.custoCol);
    const parsedCusto = Number(
      Math.max(0, parseNumeroBR(getCellRaw(mapping.custoCol), 0)).toFixed(2)
    );
    const hasCusto = mapping.custoCol >= 0 && rawCustoStr !== '' && parsedCusto > 0;

    const rawImpostoStr = getCellStr(mapping.impostoCol);
    const impostoRaw = parseNumeroBR(getCellRaw(mapping.impostoCol), 0);
    const hasImposto = mapping.impostoCol >= 0 && rawImpostoStr !== '' && impostoRaw > 0;
    const impostoPct = Number(
      Math.max(0, Math.min(35, impostoRaw > 0 ? impostoRaw : 0)).toFixed(1)
    );

    const rawPrecoStr = getCellStr(mapping.precoVendaCol);
    const precoVendaAtual = Number(
      Math.max(0, parseNumeroBR(getCellRaw(mapping.precoVendaCol), 0)).toFixed(2)
    );
    const hasPreco = mapping.precoVendaCol >= 0 && rawPrecoStr !== '' && precoVendaAtual > 0;

    out.push({
      usuario,
      sku,
      mappedSkuAlt:
        rawMappedSku && normalizeSkuKey(rawMappedSku) !== normalizeSkuKey(sku)
          ? rawMappedSku
          : undefined,
      titulo,
      categoria,
      marketplace: detectedMkt,
      estoqueAtual,
      custoCompra: parsedCusto,
      pesoKg,
      impostoPct,
      precoVendaAtual,
      url: isAllowedBrazilMarketplaceUrl(resolvedUrl) ? resolvedUrl : '',
      atualizadoEmBr: nowBr,
      providedFields: {
        titulo: hasRealTitulo,
        sku: hasRealSku,
        categoria: hasCategoria,
        marketplace: Boolean(explicitMarketplaceDetected),
        estoqueAtual: hasEstoque,
        custoCompra: hasCusto,
        pesoKg: hasPeso,
        impostoPct: hasImposto,
        precoVendaAtual: hasPreco,
        url: Boolean(resolvedUrl && isAllowedBrazilMarketplaceUrl(resolvedUrl)),
      },
    });
  }

  return out;
}

export function parseInventoryRowsMatrix(
  matrix: unknown[][],
  usuario: string
): InventoryImportDraft[] {
  const prepared = prepareInventoryImportTable(matrix);
  return applyConfirmedInventoryMapping({
    rows: prepared.rows,
    headers: prepared.headers,
    mapping: prepared.suggestedMapping,
    usuario,
  });
}

export function parseInventoryCsvText(
  rawText: string,
  usuario: string
): InventoryImportDraft[] {
  const matrix = splitDelimitedTextToMatrix(rawText);
  return parseInventoryRowsMatrix(matrix, usuario);
}

function isAutoGeneratedSku(sku: string): boolean {
  return /^SKU-\d{1,5}$/i.test(String(sku || '').trim());
}

function isPlaceholderOnlyTitle(titulo: string, sku: string): boolean {
  const cleanTitle = String(titulo || '').trim();
  if (!cleanTitle || cleanTitle.length < 2) return true;
  if (sku && normalizeSkuKey(cleanTitle) === normalizeSkuKey(sku)) return true;
  return false;
}

export function mergeInventoryCostItemRecords(
  existing: InventoryCostItem,
  incoming: InventoryImportDraft
): InventoryCostItem {
  const pf = incoming.providedFields;

  const existingRealSku = !isAutoGeneratedSku(existing.sku) ? existing.sku.trim() : '';
  const incomingRealSku = !isAutoGeneratedSku(incoming.sku) ? incoming.sku.trim() : '';
  const mergedSku = existingRealSku || incomingRealSku || incoming.sku || existing.sku;

  const incomingHasRealTitle =
    (pf ? pf.titulo === true : true) &&
    !isPlaceholderOnlyTitle(incoming.titulo, mergedSku) &&
    !isSummaryOrInvalidInventoryText(incoming.titulo);
  const existingHasRealTitle =
    !isPlaceholderOnlyTitle(existing.titulo, mergedSku) &&
    !isSummaryOrInvalidInventoryText(existing.titulo);

  const mergedTitulo = incomingHasRealTitle
    ? incoming.titulo.trim()
    : existingHasRealTitle
      ? existing.titulo.trim()
      : incoming.titulo.trim() || existing.titulo.trim() || mergedSku;

  const mergedUrl =
    incoming.url && isAllowedBrazilMarketplaceUrl(incoming.url)
      ? incoming.url
      : existing.url && isAllowedBrazilMarketplaceUrl(existing.url)
        ? existing.url
        : '';

  const mergedMarketplace: MarketplaceName =
    pf?.marketplace === true && incoming.marketplace
      ? incoming.marketplace
      : existing.marketplace || incoming.marketplace || 'Mercado Livre';

  const mergedCategoria: CompetitorCategoryName =
    pf?.categoria === true && incoming.categoria
      ? incoming.categoria
      : existingHasRealTitle && !incomingHasRealTitle
        ? existing.categoria
        : incomingHasRealTitle
          ? (identifyBrazilProductCategoryAndWeight(mergedTitulo, mergedUrl).categoria as CompetitorCategoryName)
          : existing.categoria || incoming.categoria;

  // Nunca zerar custo já salvo caso a nova planilha (ex: SKU_Map_Relationship ou saldo) não traga custo
  const mergedCusto =
    incoming.custoCompra > 0 ? incoming.custoCompra : existing.custoCompra;

  // Atualizar estoque apenas quando a planilha realmente informou a coluna de estoque/saldo;
  // caso contrário (ex: SKU_Map_Relationship sem coluna de estoque), preservar saldo salvo
  const mergedEstoque =
    pf?.estoqueAtual === true
      ? incoming.estoqueAtual
      : pf?.estoqueAtual === false
        ? existing.estoqueAtual
        : incoming.estoqueAtual > 0
          ? incoming.estoqueAtual
          : existing.estoqueAtual;

  const mergedPeso =
    (pf ? pf.pesoKg === true : incoming.pesoKg > 0) && incoming.pesoKg > 0
      ? incoming.pesoKg
      : existing.pesoKg > 0
        ? existing.pesoKg
        : incoming.pesoKg;

  const mergedImposto =
    (pf ? pf.impostoPct === true : false) && incoming.impostoPct > 0
      ? incoming.impostoPct
      : existing.impostoPct > 0
        ? existing.impostoPct
        : incoming.impostoPct;

  const mergedPreco =
    incoming.precoVendaAtual > 0
      ? incoming.precoVendaAtual
      : existing.precoVendaAtual;

  const mergedImagem =
    incoming.imagem && /^https?:\/\//i.test(incoming.imagem)
      ? incoming.imagem
      : existing.imagem || '';
  const mergedContaId = incoming.contaId || existing.contaId || '';
  const mergedStatusCusto: 'Com Custo' | 'Sem Custo' =
    mergedCusto > 0 ? 'Com Custo' : 'Sem Custo';

  return {
    ...existing,
    usuario: existing.usuario || incoming.usuario,
    contaId: mergedContaId,
    sku: mergedSku,
    titulo: mergedTitulo,
    categoria: mergedCategoria,
    marketplace: mergedMarketplace,
    estoqueAtual: mergedEstoque,
    custoCompra: mergedCusto,
    statusCusto: mergedStatusCusto,
    pesoKg: mergedPeso,
    impostoPct: mergedImposto,
    precoVendaAtual: mergedPreco,
    url: mergedUrl,
    imagem: mergedImagem,
    atualizadoEmBr: incoming.atualizadoEmBr || existing.atualizadoEmBr,
  };
}

export function mergeInventoryBatchWithExisting(params: {
  existingRows: InventoryCostItem[];
  incomingItems: InventoryImportDraft[];
  upsellerSkuMap?: UpsellerSkuMapRow[];
}): {
  toUpdate: Array<{ sheetRow: number; item: InventoryCostItem }>;
  toAppend: InventoryCostItem[];
} {
  const { existingRows, incomingItems, upsellerSkuMap = [] } = params;

  // Mapa de equivalência SKU <-> Mapeado SKU do Anúncio via UpSeller
  const skuClusterLookup = new Map<string, Set<string>>();
  const upsellerRowsBySku = new Map<string, UpsellerSkuMapRow[]>();
  const registerSkuPair = (a: string, b: string) => {
    const ka = normalizeSkuKey(a);
    const kb = normalizeSkuKey(b);
    if (!ka) return;
    const setA = skuClusterLookup.get(ka) || new Set<string>([ka]);
    if (kb) setA.add(kb);
    skuClusterLookup.set(ka, setA);
    if (kb) {
      const setB = skuClusterLookup.get(kb) || new Set<string>([kb]);
      setB.add(ka);
      skuClusterLookup.set(kb, setB);
    }
  };

  for (const row of upsellerSkuMap) {
    const skuKey = normalizeSkuKey(row.sku);
    const mappedKey = normalizeSkuKey(row.mapeadoSkuAnuncio);
    if (skuKey) {
      const arr = upsellerRowsBySku.get(skuKey) || [];
      arr.push(row);
      upsellerRowsBySku.set(skuKey, arr);
    }
    if (mappedKey && mappedKey !== skuKey) {
      const arr = upsellerRowsBySku.get(mappedKey) || [];
      arr.push(row);
      upsellerRowsBySku.set(mappedKey, arr);
    }
    registerSkuPair(row.sku, row.mapeadoSkuAnuncio);
  }

  const getEquivalentSkuKeys = (sku: string, alt?: string): string[] => {
    const keys = new Set<string>();
    for (const raw of [sku, alt || '']) {
      const k = normalizeSkuKey(raw);
      if (!k) continue;
      keys.add(k);
      const linked = skuClusterLookup.get(k);
      if (linked) {
        linked.forEach((lk) => keys.add(lk));
      }
    }
    return Array.from(keys);
  };

  const enrichWithUpseller = (
    item: InventoryCostItem,
    allowMarketplaceOverride = false
  ): InventoryCostItem => {
    const keys = getEquivalentSkuKeys(item.sku);
    for (const k of keys) {
      const matches = upsellerRowsBySku.get(k);
      if (!matches || matches.length === 0) continue;
      const mlMatch = matches.find(
        (m) => m.marketplace === 'Mercado Livre' || /^MLB\d+/i.test(m.idAnuncio)
      );
      const preferred = mlMatch || matches[0];
      const hasExistingUrl = Boolean(item.url && isAllowedBrazilMarketplaceUrl(item.url));
      const nextUrl = hasExistingUrl
        ? item.url
        : buildMarketplaceUrlFromCell(preferred.idAnuncio);
      const nextMarketplace =
        allowMarketplaceOverride && !hasExistingUrl && preferred.marketplace
          ? preferred.marketplace
          : item.marketplace || preferred.marketplace || 'Mercado Livre';
      if (nextUrl !== item.url || nextMarketplace !== item.marketplace) {
        return {
          ...item,
          url: nextUrl,
          marketplace: nextMarketplace,
        };
      }
      break;
    }
    return item;
  };

  const workingExisting: InventoryCostItem[] = existingRows.map((row) => ({ ...row }));
  const updatedMap = new Map<number, InventoryCostItem>();
  const toAppend: InventoryCostItem[] = [];

  const findExistingIndex = (item: InventoryImportDraft): number => {
    const candidateKeys = getEquivalentSkuKeys(item.sku, item.mappedSkuAlt);
    if (candidateKeys.length > 0 && !isAutoGeneratedSku(item.sku)) {
      const bySku = workingExisting.findIndex((ex) => {
        if (isAutoGeneratedSku(ex.sku)) return false;
        const exKey = normalizeSkuKey(ex.sku);
        return candidateKeys.includes(exKey);
      });
      if (bySku >= 0) return bySku;
    }

    const incomingRealTitle =
      (item.providedFields ? item.providedFields.titulo !== false : true) &&
      !isPlaceholderOnlyTitle(item.titulo, item.sku);
    if (incomingRealTitle) {
      const normTitle = normalizeHeaderKey(item.titulo);
      if (normTitle.length >= 4) {
        const byTitle = workingExisting.findIndex(
          (ex) =>
            !isPlaceholderOnlyTitle(ex.titulo, ex.sku) &&
            normalizeHeaderKey(ex.titulo) === normTitle
        );
        if (byTitle >= 0) return byTitle;
      }
    }
    return -1;
  };

  const findPendingAppendIndex = (item: InventoryImportDraft): number => {
    const candidateKeys = getEquivalentSkuKeys(item.sku, item.mappedSkuAlt);
    if (candidateKeys.length > 0 && !isAutoGeneratedSku(item.sku)) {
      const bySku = toAppend.findIndex((ap) => {
        if (isAutoGeneratedSku(ap.sku)) return false;
        return candidateKeys.includes(normalizeSkuKey(ap.sku));
      });
      if (bySku >= 0) return bySku;
    }
    const incomingRealTitle =
      (item.providedFields ? item.providedFields.titulo !== false : true) &&
      !isPlaceholderOnlyTitle(item.titulo, item.sku);
    if (incomingRealTitle) {
      const normTitle = normalizeHeaderKey(item.titulo);
      if (normTitle.length >= 4) {
        return toAppend.findIndex(
          (ap) =>
            !isPlaceholderOnlyTitle(ap.titulo, ap.sku) &&
            normalizeHeaderKey(ap.titulo) === normTitle
        );
      }
    }
    return -1;
  };

  for (const rawItem of incomingItems) {
    if (rawItem.mappedSkuAlt) {
      registerSkuPair(rawItem.sku, rawItem.mappedSkuAlt);
    }
    const noExplicitMkt = rawItem.providedFields?.marketplace === false;
    const exIdx = findExistingIndex(rawItem);
    if (exIdx >= 0) {
      const merged = enrichWithUpseller(
        mergeInventoryCostItemRecords(workingExisting[exIdx], rawItem),
        false
      );
      workingExisting[exIdx] = merged;
      if (typeof merged.sheetRow === 'number' && merged.sheetRow >= 2) {
        updatedMap.set(merged.sheetRow, merged);
      }
      continue;
    }

    const apIdx = findPendingAppendIndex(rawItem);
    if (apIdx >= 0) {
      toAppend[apIdx] = enrichWithUpseller(
        mergeInventoryCostItemRecords(toAppend[apIdx], rawItem),
        noExplicitMkt && !toAppend[apIdx].url
      );
    } else {
      const initialItem: InventoryCostItem = enrichWithUpseller(
        {
          id: `import-${toAppend.length + 1}`,
          usuario: rawItem.usuario,
          contaId: rawItem.contaId || '',
          sku: rawItem.sku,
          titulo: rawItem.titulo || rawItem.sku,
          categoria: rawItem.categoria,
          marketplace: rawItem.marketplace,
          estoqueAtual: rawItem.estoqueAtual,
          custoCompra: rawItem.custoCompra,
          statusCusto: rawItem.custoCompra > 0 ? 'Com Custo' : 'Sem Custo',
          pesoKg: rawItem.pesoKg,
          impostoPct: rawItem.impostoPct,
          precoVendaAtual: rawItem.precoVendaAtual,
          url: rawItem.url,
          imagem: rawItem.imagem || '',
          atualizadoEmBr: rawItem.atualizadoEmBr,
        },
        noExplicitMkt
      );
      toAppend.push(initialItem);
    }
  }

  return {
    toUpdate: Array.from(updatedMap.entries()).map(([sheetRow, item]) => ({
      sheetRow,
      item,
    })),
    toAppend,
  };
}

export function buildInventoryCsvExport(items: InventoryCostItem[]): string {
  const escapeCell = (val: string | number): string => {
    const s = String(val ?? '');
    if (/[;"\n\r,]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const header = [
    'SKU',
    'Titulo',
    'Categoria',
    'Marketplace',
    'Estoque_Atual',
    'Custo_Compra_BRL',
    'Peso_Kg',
    'Imposto_Pct',
    'Preco_Atual_BRL',
    'URL',
  ].join(';');

  const lines = items.map((it) =>
    [
      escapeCell(it.sku),
      escapeCell(it.titulo),
      escapeCell(it.categoria),
      escapeCell(it.marketplace),
      escapeCell(it.estoqueAtual),
      escapeCell(it.custoCompra.toFixed(2).replace('.', ',')),
      escapeCell(it.pesoKg.toFixed(2).replace('.', ',')),
      escapeCell(it.impostoPct.toFixed(1).replace('.', ',')),
      escapeCell(it.precoVendaAtual.toFixed(2).replace('.', ',')),
      escapeCell(it.url),
    ].join(';')
  );

  return `\uFEFF${[header, ...lines].join('\r\n')}`;
}

function buildShortProductHandle(titulo: string): string {
  const words = titulo
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .slice(0, 4);
  return words.join(' ') || titulo.slice(0, 28);
}

export function evaluateMultiChannelAdsFit(params: {
  titulo: string;
  categoria: string;
  pesoKg: number;
  precoReferencia: number;
  custoCompra: number;
  impostoPct: number;
  fullAtivo: boolean;
  matchedInCatalog: boolean;
  channelSignals?: {
    mercadolivre: number;
    shopee: number;
    magalu: number;
  };
}): {
  scores: { mercadolivre: number; shopee: number; magalu: number };
  winner: 'Mercado Livre Ads' | 'Shopee Ads' | 'Magalu Ads';
} {
  const {
    titulo,
    categoria,
    pesoKg,
    precoReferencia,
    custoCompra,
    impostoPct,
    fullAtivo,
    matchedInCatalog,
    channelSignals,
  } = params;

  const custoOverride = custoCompra > 0 ? custoCompra : undefined;
  const mlCalc = estimateCompetitorCategoryAndEconomics({
    titulo,
    preco: precoReferencia,
    marketplace: 'Mercado Livre',
    full: fullAtivo,
    catalogo: true,
    custoUnitarioOverride: custoOverride,
    impostoPctOverride: impostoPct,
    pesoKgOverride: pesoKg,
  });
  const shopeeCalc = estimateCompetitorCategoryAndEconomics({
    titulo,
    preco: precoReferencia,
    marketplace: 'Shopee',
    full: false,
    catalogo: false,
    custoUnitarioOverride: custoOverride,
    impostoPctOverride: impostoPct,
    pesoKgOverride: pesoKg,
  });
  const magaluCalc = estimateCompetitorCategoryAndEconomics({
    titulo,
    preco: precoReferencia,
    marketplace: 'Magalu',
    full: false,
    catalogo: true,
    custoUnitarioOverride: custoOverride,
    impostoPctOverride: impostoPct,
    pesoKgOverride: pesoKg,
  });

  // Paridade logística realista: Shopee também consome coparticipação/frete grátis acima de R$79
  const shopeeEffectiveShipCost =
    precoReferencia >= 79 ? Math.max(8.5, Math.min(18, pesoKg * 2.5)) : 4.5;
  const shopeeAdjustedMargin =
    precoReferencia > 0
      ? Number(
          (
            ((precoReferencia * (shopeeCalc.margemLiquidaEstimadaPct / 100) -
              shopeeEffectiveShipCost) /
              precoReferencia) *
            100
          ).toFixed(1)
        )
      : shopeeCalc.margemLiquidaEstimadaPct;

  const titleNorm = titulo
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const catNorm = categoria
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  // Pontuação base equilibrada (0..100) por aderência de busca, ticket e logística no Brasil
  let mlFit = 52 + Math.max(-12, Math.min(20, mlCalc.margemLiquidaEstimadaPct * 0.7));
  let shopeeFit = 48 + Math.max(-12, Math.min(20, shopeeAdjustedMargin * 0.7));
  let magaluFit = 46 + Math.max(-12, Math.min(20, magaluCalc.margemLiquidaEstimadaPct * 0.7));

  if (precoReferencia >= 80 && precoReferencia <= 550) mlFit += 14;
  else if (precoReferencia > 550) mlFit += 10;

  if (precoReferencia > 0 && precoReferencia < 78) shopeeFit += 16;
  else if (precoReferencia >= 78 && precoReferencia <= 130 && pesoKg <= 2.2) shopeeFit += 6;
  else if (precoReferencia > 150) shopeeFit -= 8;

  if (precoReferencia >= 135) magaluFit += 14;
  if (pesoKg >= 3.5) {
    magaluFit += 14; // Magalu Entregas muito competitivo em itens pesados/volumosos
    shopeeFit -= 10;
  }
  if (fullAtivo || matchedInCatalog) mlFit += 8;

  if (
    /\b(racao|antipulga|simparic|bravecto|nexgard|tapete|eletronic|ferramenta|cafeteira|monitor)\b/.test(
      `${titleNorm} ${catNorm}`
    )
  ) {
    mlFit += 9;
  }
  if (
    /\b(kit|sache|petisco|brinquedo|coleira|guia|organiz|acessorio|lindo|pelucia)\b/.test(
      `${titleNorm} ${catNorm}`
    )
  ) {
    shopeeFit += 10;
  }
  if (
    /\b(casa|eletro|cama|caminha|arranhador|caixa\s+transporte|15kg|20kg|panela|aspirador|movel)\b/.test(
      `${titleNorm} ${catNorm}`
    )
  ) {
    magaluFit += 12;
  }

  // Se houver sinais ao vivo de busca (ML BR, Shopee BR, Magalu BR + Google Trends), combina 55% sinal real + 45% aderência estrutural
  if (channelSignals) {
    mlFit = Math.round(channelSignals.mercadolivre * 0.55 + mlFit * 0.45);
    shopeeFit = Math.round(channelSignals.shopee * 0.55 + shopeeFit * 0.45);
    magaluFit = Math.round(channelSignals.magalu * 0.55 + magaluFit * 0.45);
  }

  const scores = {
    mercadolivre: Math.max(18, Math.min(98, Math.round(mlFit))),
    shopee: Math.max(18, Math.min(98, Math.round(shopeeFit))),
    magalu: Math.max(18, Math.min(98, Math.round(magaluFit))),
  };

  const candidates: Array<{
    canal: 'Mercado Livre Ads' | 'Shopee Ads' | 'Magalu Ads';
    score: number;
  }> = [
    { canal: 'Mercado Livre Ads', score: scores.mercadolivre },
    { canal: 'Shopee Ads', score: scores.shopee },
    { canal: 'Magalu Ads', score: scores.magalu },
  ];
  candidates.sort((a, b) => b.score - a.score);

  return {
    scores,
    winner: candidates[0].canal,
  };
}

function buildIndividualChannelReason(params: {
  item: InventoryCostItem;
  canal: AdsBoostChannel;
  precoReferencia: number;
  margemPct: number;
  lucroUnitario: number;
  fullAtivo: boolean;
  scores?: { mercadolivre: number; shopee: number; magalu: number };
}): string {
  const { item, canal, precoReferencia, margemPct, lucroUnitario, fullAtivo, scores } =
    params;
  const shortName = buildShortProductHandle(item.titulo);
  const ticketTxt = formatBrl(precoReferencia);
  const lucroTxt = formatBrl(lucroUnitario);
  const scoresSuffix = scores
    ? ` (Intensidade 3 canais: ML ${scores.mercadolivre} · Shopee ${scores.shopee} · Magalu ${scores.magalu})`
    : '';

  if (canal === 'Otimizar Oferta Antes') {
    return `O item "${shortName}" (${item.categoria}) opera com margem líquida de ${margemPct.toFixed(1)}% (${lucroTxt}/un.) a ${ticketTxt}. Ajuste preço ou monte kit econômico antes de pagar CPC em Ads.${scoresSuffix}`;
  }
  if (canal === 'Mercado Livre Ads') {
    const campaignType =
      precoReferencia >= 120 || fullAtivo
        ? 'Product Ads (Lances em Busca Exata + Envio Full)'
        : 'Product Ads (Campanha Rentabilidade c/ ACOS teto 12%)';
    return `Para "${shortName}" (${ticketTxt}, ${item.pesoKg}kg, lucro ${lucroTxt}/un.), ative ${campaignType} no Mercado Livre Ads para capturar compradores de alta intenção em ${item.categoria}.${scoresSuffix}`;
  }
  if (canal === 'Shopee Ads') {
    const campaignType =
      precoReferencia < 79
        ? 'Ads de Busca + Cupom Seguidor/Combo'
        : 'Ads de Descoberta + Palavra-Chave Longa';
    return `Em "${shortName}" (${ticketTxt}, ${item.pesoKg}kg, margem ${margemPct.toFixed(1)}%), o ${campaignType} na Shopee Ads acelera o giro das ${item.estoqueAtual} un. em estoque com menor CPA.${scoresSuffix}`;
  }
  return `Para "${shortName}" (${item.categoria}, ${item.pesoKg}kg a ${ticketTxt}), utilize Vitrine Patrocinada no Magalu Ads aproveitando frete competitivo do Magalu Entregas e lucro de ${lucroTxt}/un.${scoresSuffix}`;
}

function buildIndividualInnovationIdeas(params: {
  item: InventoryCostItem;
  precoReferencia: number;
  matchedInCatalog: boolean;
  fullAtivo: boolean;
}): string[] {
  const { item, precoReferencia, matchedInCatalog, fullAtivo } = params;
  const shortName = buildShortProductHandle(item.titulo);
  const catLower = item.categoria.toLowerCase();
  const ideas: string[] = [];

  if (precoReferencia < 79) {
    const kitUnits = precoReferencia < 35 ? 3 : 2;
    ideas.push(
      `Crie um Kit Econômico c/ ${kitUnits} unidades de "${shortName}" (~${formatBrl(precoReferencia * kitUnits * 0.94)}) para superar R$ 79, diluir taxa fixa e liberar frete competitivo.`
    );
  } else if (catLower.includes('ração') || catLower.includes('racao') || catLower.includes('tapete') || catLower.includes('areia')) {
    ideas.push(
      `Lance variação "Combo Recorrência" de "${shortName}" com brinde de baixo custo (ex: dosador/saquinho cata-caca) para elevar recompra e diferenciar na disputa de Buy Box.`
    );
  } else if (catLower.includes('vitamina') || catLower.includes('medicamento')) {
    ideas.push(
      `Adicione na 2ª foto de "${shortName}" tabela visual de dosagem por peso/porte, validade garantida e selo de produto original c/ Nota Fiscal.`
    );
  } else {
    ideas.push(
      `Crie variação de cor/tamanho ou kit complementar para "${shortName}" (SKU ${item.sku}) evitando guerra direta de centavos no mesmo anúncio.`
    );
  }

  if (!matchedInCatalog) {
    ideas.push(
      `"${shortName}" (${item.estoqueAtual} un. paradas) ainda está fora do catálogo ativo: publique com título SEO de 60 caracteres focado em ${item.categoria}.`
    );
  } else if (!fullAtivo && item.estoqueAtual >= 10) {
    ideas.push(
      `Envie ${Math.max(5, Math.floor(item.estoqueAtual * 0.5))} un. de "${shortName}" para o Full para ganhar selo de entrega amanhã e elevar conversão.`
    );
  } else {
    ideas.push(
      `Inclua ficha comparativa de medidas e peso (${item.pesoKg}kg) nas imagens de "${shortName}" para reduzir dúvidas e devoluções.`
    );
  }

  return ideas;
}

export function buildInventoryProfitInsights(params: {
  inventoryItems: InventoryCostItem[];
  listings: MonitoredListing[];
  catalogAudits: CatalogAuditBreakdown[];
  thermometerOverrides?: InventoryThermometerOverride[];
}): InventoryProfitInsight[] {
  const { inventoryItems, listings, catalogAudits, thermometerOverrides = [] } =
    params;

  const myListings = listings.filter((l) => l.tipo === 'Meu Anuncio');
  const myCatalogItems = catalogAudits
    .filter((a) => a.tipoLoja === 'Minha Loja')
    .flatMap((a) =>
      a.itens.map((it) => ({
        ...it,
        marketplace: a.marketplace,
      }))
    );

  return inventoryItems
    .map((item) => {
      const normUrl = normalizeFavoriteListingUrl(item.url);
      const itemMlb = extractMlbItemIdFromUrl(item.url);
      const skuLower = item.sku.trim().toLowerCase();

      // 1) Cruzamento automático com o catálogo ativo do usuário
      const matchedListing = myListings.find((l) => {
        if (normUrl && normalizeFavoriteListingUrl(l.url) === normUrl) return true;
        if (itemMlb && extractMlbItemIdFromUrl(l.url) === itemMlb) return true;
        if (
          skuLower &&
          (l.grupoProduto.toLowerCase().includes(skuLower) ||
            l.titulo.toLowerCase().includes(skuLower))
        ) {
          return true;
        }
        return (
          computeListingTitleSimilarity(item.titulo, l.titulo) >= 0.48 ||
          computeListingTitleSimilarity(item.titulo, l.grupoProduto) >= 0.52
        );
      });

      const exactListingMatch = Boolean(
        matchedListing &&
          ((normUrl && normalizeFavoriteListingUrl(matchedListing.url) === normUrl) ||
            (itemMlb && extractMlbItemIdFromUrl(matchedListing.url) === itemMlb) ||
            (skuLower &&
              (matchedListing.grupoProduto.toLowerCase().includes(skuLower) ||
                matchedListing.titulo.toLowerCase().includes(skuLower))))
      );

      const matchedCat = !matchedListing
        ? myCatalogItems.find((c) => {
            if (normUrl && normalizeFavoriteListingUrl(c.url) === normUrl) return true;
            if (itemMlb && extractMlbItemIdFromUrl(c.url) === itemMlb) return true;
            return computeListingTitleSimilarity(item.titulo, c.titulo) >= 0.5;
          })
        : undefined;

      const matchedInCatalog = Boolean(matchedListing || matchedCat);
      const matchedListingTitle =
        matchedListing?.titulo || matchedCat?.titulo || '';
      const matchedListingUrl =
        matchedListing?.url || matchedCat?.url || item.url || '';

      const effectiveMarketplace: MarketplaceName =
        matchedListing?.marketplace ||
        matchedCat?.marketplace ||
        item.marketplace ||
        'Mercado Livre';

      const override = thermometerOverrides.find(
        (ov) =>
          ov.skuOrTitle.toLowerCase() === item.sku.toLowerCase() ||
          ov.skuOrTitle.toLowerCase() === item.titulo.toLowerCase() ||
          computeListingTitleSimilarity(ov.skuOrTitle, item.titulo) >= 0.72
      );

      const precoAtivo =
        exactListingMatch && matchedListing && matchedListing.preco > 0
          ? matchedListing.preco
          : item.precoVendaAtual > 0
            ? item.precoVendaAtual
            : matchedListing && matchedListing.preco > 0
              ? matchedListing.preco
              : matchedCat && matchedCat.preco > 0
                ? matchedCat.preco
                : 0;

      const custoCompra = Math.max(0, item.custoCompra);

      // Elimina R$ 89,90 inventado: prioriza preço explícito/catálogo, depois Média Real das Plataformas BR, depois projeção pelo custo/título
      let precoReferencia = 0;
      let precoReferenciaOrigem: DataOriginType = 'estimativa';
      if (precoAtivo > 0) {
        precoReferencia = Number(precoAtivo.toFixed(2));
        precoReferenciaOrigem = 'leitura_direta';
      } else if (override?.precoMercadoMedio && override.precoMercadoMedio > 0) {
        precoReferencia = Number(override.precoMercadoMedio.toFixed(2));
        precoReferenciaOrigem = override.precoMercadoOrigem ?? 'estimativa';
      } else if (custoCompra > 0) {
        precoReferencia = Number((custoCompra * 1.95).toFixed(2));
        precoReferenciaOrigem = 'estimativa';
      } else {
        precoReferencia = estimateBrazilFallbackPriceFromTitle(item.titulo);
        precoReferenciaOrigem = 'estimativa';
      }

      const fullAtivo = Boolean(matchedListing?.full ?? matchedCat?.full ?? false);
      const catAtivo = Boolean(
        matchedListing?.catalogo ?? matchedCat?.catalogo ?? false
      );

      const econ = estimateCompetitorCategoryAndEconomics({
        titulo: item.titulo,
        url: matchedListingUrl || item.url,
        preco: precoReferencia,
        marketplace: effectiveMarketplace,
        full: fullAtivo,
        catalogo: catAtivo,
        custoUnitarioOverride: custoCompra > 0 ? custoCompra : undefined,
        impostoPctOverride: item.impostoPct,
        pesoKgOverride: item.pesoKg,
      });

      const comissaoPct =
        matchedListing && matchedListing.comissaoPct > 0
          ? matchedListing.comissaoPct
          : econ.comissaoPct;
      const taxaFixa =
        matchedListing && matchedListing.taxaFixa >= 0 && matchedListing.comissaoPct > 0
          ? matchedListing.taxaFixa
          : econ.taxaFixa;
      const freteEstimado =
        matchedListing && matchedListing.freteEstimado > 0
          ? matchedListing.freteEstimado
          : econ.custoEnvioEstimado;

      const breakdown = calculatePricingBreakdown({
        precoVenda: precoReferencia,
        meuCusto: custoCompra > 0 ? custoCompra : econ.custoProdutoEstimado,
        impostoPct: item.impostoPct,
        comissaoPct,
        taxaFixa,
        freteEstimado,
      });

      const valorEstoqueCusto = Number((item.estoqueAtual * custoCompra).toFixed(2));
      const faturamentoPotencialEstoque = Number(
        (item.estoqueAtual * precoReferencia).toFixed(2)
      );
      const lucroRealEstoque = Number(
        (item.estoqueAtual * breakdown.lucroLiquido).toFixed(2)
      );

      // 2) Potencial de Ranqueamento (0..100)
      let rankScore = 34;
      if (matchedInCatalog) rankScore += 18;
      if (fullAtivo) rankScore += 18;
      if (catAtivo) rankScore += 12;
      if (item.estoqueAtual >= 20) rankScore += 10;
      else if (item.estoqueAtual >= 5) rankScore += 5;
      if (breakdown.margemPct >= 18) rankScore += 8;
      else if (breakdown.margemPct >= 10) rankScore += 4;
      rankScore = Math.max(15, Math.min(98, rankScore));

      // 3) Termômetro Multi-Canal Real (Mercado Livre Ads, Shopee Ads e Magalu Ads)
      const multiChannelFit = evaluateMultiChannelAdsFit({
        titulo: item.titulo,
        categoria: item.categoria,
        pesoKg: item.pesoKg,
        precoReferencia,
        custoCompra,
        impostoPct: item.impostoPct,
        fullAtivo,
        matchedInCatalog,
        channelSignals: override?.scoresPorCanal,
      });

      const scoresPorCanal = override?.scoresPorCanal ?? multiChannelFit.scores;

      let thermScore = override
        ? override.intensidadeBusca
        : Math.round(
            Math.max(
              scoresPorCanal.mercadolivre,
              scoresPorCanal.shopee,
              scoresPorCanal.magalu
            ) *
              0.65 +
              (matchedInCatalog ? 12 : 0) +
              (breakdown.margemPct >= 18 ? 14 : breakdown.margemPct >= 10 ? 8 : -6) +
              (item.estoqueAtual >= 15 ? 8 : item.estoqueAtual > 0 ? 4 : -10)
          );
      thermScore = Math.max(12, Math.min(99, Math.round(thermScore)));

      const canalRecomendadoAds: AdsBoostChannel =
        custoCompra > 0 && breakdown.margemPct < 4
          ? 'Otimizar Oferta Antes'
          : override?.canalSugerido &&
              override.canalSugerido !== 'Otimizar Oferta Antes'
            ? override.canalSugerido
            : multiChannelFit.winner;

      const motivoCanalAds =
        override?.motivoBusca ||
        buildIndividualChannelReason({
          item,
          canal: canalRecomendadoAds,
          precoReferencia,
          margemPct: breakdown.margemPct,
          lucroUnitario: breakdown.lucroLiquido,
          fullAtivo,
          scores: scoresPorCanal,
        });

      const defaultIdeas = buildIndividualInnovationIdeas({
        item,
        precoReferencia,
        matchedInCatalog,
        fullAtivo,
      });

      const potencialRanqueamentoNivel: InventoryProfitInsight['potencialRanqueamentoNivel'] =
        rankScore >= 75 ? 'Alto' : rankScore >= 50 ? 'Médio' : 'Baixo';
      const termometroNivel: InventoryProfitInsight['termometroNivel'] =
        thermScore >= 80
          ? 'Explosivo'
          : thermScore >= 60
            ? 'Forte'
            : thermScore >= 40
              ? 'Moderado'
              : 'Baixo';

      return {
        item,
        matchedInCatalog,
        matchedListingTitle,
        matchedListingUrl,
        precoReferencia,
        precoReferenciaOrigem,
        precoMercadoMedio: override?.precoMercadoMedio,
        precoMercadoOrigem: override?.precoMercadoOrigem,
        fontesMercado: override?.fontesMercado,
        scoresPorCanal,
        comissaoPct,
        taxaFixa,
        freteEstimado,
        lucroUnitarioReal: breakdown.lucroLiquido,
        margemRealPct: breakdown.margemPct,
        valorEstoqueCusto,
        faturamentoPotencialEstoque,
        lucroRealEstoque,
        potencialRanqueamento: rankScore,
        potencialRanqueamentoNivel,
        termometroImpulsionamento: thermScore,
        termometroNivel,
        canalRecomendadoAds,
        motivoCanalAds,
        ideiasInovacao:
          override?.ideiasInovacao && override.ideiasInovacao.length > 0
            ? override.ideiasInovacao
            : defaultIdeas.slice(0, 3),
      };
    })
    .sort((a, b) => b.lucroRealEstoque - a.lucroRealEstoque);
}

// =====================================================================
// MÓDULO 2: ME AJUDE A PRECIFICAR (MULTI-PLATAFORMA BRASIL)
// =====================================================================

export interface PlatformPricingChannelAdvice {
  canal:
    | 'Mercado Livre Clássico'
    | 'Mercado Livre Premium'
    | 'Shopee Brasil'
    | 'Magalu Brasil';
  marketplace: MarketplaceName;
  comissaoPct: number;
  taxaFixa: number;
  custoEnvioEstimado: number;
  impostoPct: number;
  precoBreakEven: number;
  precoAdequadoVenda: number;
  lucroLiquidoEstimado: number;
  margemLiquidaPct: number;
  roiSobreCustoPct: number;
  posicaoVsMercado:
    | 'Abaixo da Média BR'
    | 'Competitivo na Faixa BR'
    | 'Acima da Média BR';
  recomendado: boolean;
  observacao: string;
}

export interface HelpMePriceAdviceResult {
  produto: string;
  categoria: CompetitorCategoryName;
  custoCompra: number;
  pesoKg: number;
  impostoPct: number;
  margemAlvoPct: number;
  precoMinMercado: number;
  precoMedioMercado: number;
  precoMaxMercado: number;
  melhorCanal: string;
  channels: PlatformPricingChannelAdvice[];
}

export function calculateMultiPlatformPricingAdvice(input: {
  produto: string;
  custoCompra: number;
  pesoKg?: number;
  impostoPct?: number;
  margemAlvoPct?: number;
  precoMinMercado?: number;
  precoMedioMercado?: number;
  precoMaxMercado?: number;
}): HelpMePriceAdviceResult {
  const produto = input.produto.trim() || 'Produto Brasil';
  const custoCompra = Math.max(0.5, Number(input.custoCompra) || 0);
  const inferred = identifyBrazilProductCategoryAndWeight(produto);
  const pesoKg = Number(
    Math.max(
      0.1,
      Number(input.pesoKg) > 0 ? Number(input.pesoKg) : inferred.pesoVolumetricoKg
    ).toFixed(2)
  );
  const impostoPct = Number(
    Math.max(0, Math.min(35, Number(input.impostoPct) || 0)).toFixed(1)
  );
  const margemAlvoPct = Number(
    Math.max(5, Math.min(45, Number(input.margemAlvoPct) || 15)).toFixed(1)
  );

  const precoMedioBase =
    Number(input.precoMedioMercado) > 0
      ? Number(input.precoMedioMercado)
      : Number((custoCompra * 2.15).toFixed(2));
  const precoMinMercado =
    Number(input.precoMinMercado) > 0
      ? Number(input.precoMinMercado)
      : Number((precoMedioBase * 0.85).toFixed(2));
  const precoMaxMercado =
    Number(input.precoMaxMercado) > 0
      ? Number(input.precoMaxMercado)
      : Number((precoMedioBase * 1.25).toFixed(2));

  const defs: Array<{
    canal: PlatformPricingChannelAdvice['canal'];
    marketplace: MarketplaceName;
    tipoAnuncio?: 'Clássico' | 'Premium';
  }> = [
    {
      canal: 'Mercado Livre Clássico',
      marketplace: 'Mercado Livre',
      tipoAnuncio: 'Clássico',
    },
    {
      canal: 'Mercado Livre Premium',
      marketplace: 'Mercado Livre',
      tipoAnuncio: 'Premium',
    },
    {
      canal: 'Shopee Brasil',
      marketplace: 'Shopee',
    },
    {
      canal: 'Magalu Brasil',
      marketplace: 'Magalu',
    },
  ];

  const rawChannels: PlatformPricingChannelAdvice[] = defs.map((def) => {
    // 1ª passada usa o preço médio de mercado para inferir faixa de taxa fixa e envio real por kg
    const probeEcon = estimateCompetitorCategoryAndEconomics({
      titulo: produto,
      preco: precoMedioBase,
      marketplace: def.marketplace,
      full: def.marketplace === 'Mercado Livre',
      catalogo: def.marketplace !== 'Shopee',
      tipoAnuncio: def.tipoAnuncio,
      custoUnitarioOverride: custoCompra,
      impostoPctOverride: impostoPct,
      pesoKgOverride: pesoKg,
    });

    const pctTotalBreakEven = (probeEcon.comissaoPct + impostoPct) / 100;
    const denomBreakEven = Math.max(0.15, 1 - pctTotalBreakEven);
    const precoBreakEven = Number(
      (
        (custoCompra + probeEcon.taxaFixa + probeEcon.custoEnvioEstimado) /
        denomBreakEven
      ).toFixed(2)
    );

    const denomTarget = Math.max(
      0.12,
      1 - (probeEcon.comissaoPct + impostoPct + margemAlvoPct) / 100
    );
    const precoTarget = Number(
      (
        (custoCompra + probeEcon.taxaFixa + probeEcon.custoEnvioEstimado) /
        denomTarget
      ).toFixed(2)
    );

    // Preço Adequado equilibra margem alvo com competitividade real no mercado BR
    let precoAdequado = precoTarget;
    if (precoMedioBase > precoTarget * 1.06 && precoMedioBase <= precoMaxMercado) {
      // Há espaço de mercado acima da margem alvo sem perder competitividade
      precoAdequado = Number(
        Math.min(precoMedioBase * 0.98, precoTarget * 1.15).toFixed(2)
      );
    } else if (precoTarget > precoMaxMercado && precoMaxMercado > precoBreakEven * 1.05) {
      // Limita ao teto de mercado mantendo lucro saudável acima do break-even
      precoAdequado = Number(
        Math.max(precoBreakEven * 1.08, precoMaxMercado * 0.97).toFixed(2)
      );
    }
    precoAdequado = Math.max(precoAdequado, Number((precoBreakEven * 1.05).toFixed(2)));

    // Recalcula taxas exatas no preço adequado escolhido (ex.: Shopee muda faixa > R$80, ML muda < R$79)
    const finalEcon = estimateCompetitorCategoryAndEconomics({
      titulo: produto,
      preco: precoAdequado,
      marketplace: def.marketplace,
      full: def.marketplace === 'Mercado Livre',
      catalogo: def.marketplace !== 'Shopee',
      tipoAnuncio: def.tipoAnuncio,
      custoUnitarioOverride: custoCompra,
      impostoPctOverride: impostoPct,
      pesoKgOverride: pesoKg,
    });

    const breakdown = calculatePricingBreakdown({
      precoVenda: precoAdequado,
      meuCusto: custoCompra,
      impostoPct,
      comissaoPct: finalEcon.comissaoPct,
      taxaFixa: finalEcon.taxaFixa,
      freteEstimado: finalEcon.custoEnvioEstimado,
    });

    const posicaoVsMercado: PlatformPricingChannelAdvice['posicaoVsMercado'] =
      precoAdequado < precoMedioBase * 0.94
        ? 'Abaixo da Média BR'
        : precoAdequado <= precoMedioBase * 1.08
          ? 'Competitivo na Faixa BR'
          : 'Acima da Média BR';

    const observacao =
      posicaoVsMercado === 'Competitivo na Faixa BR'
        ? `Preço alinhado à média Brasil (${formatBrl(precoMedioBase)}) preservando ${breakdown.margemPct.toFixed(1)}% de margem líquida.`
        : posicaoVsMercado === 'Abaixo da Média BR'
          ? `Altamente competitivo para ganhar Buy Box e volume com lucro líquido de ${formatBrl(breakdown.lucroLiquido)}/un.`
          : `Acima da média BR (${formatBrl(precoMedioBase)}); diferencie por kit, Full ou embalagem maior para proteger conversão.`;

    return {
      canal: def.canal,
      marketplace: def.marketplace,
      comissaoPct: finalEcon.comissaoPct,
      taxaFixa: finalEcon.taxaFixa,
      custoEnvioEstimado: finalEcon.custoEnvioEstimado,
      impostoPct,
      precoBreakEven,
      precoAdequadoVenda: precoAdequado,
      lucroLiquidoEstimado: breakdown.lucroLiquido,
      margemLiquidaPct: breakdown.margemPct,
      roiSobreCustoPct: breakdown.roiPct,
      posicaoVsMercado,
      recomendado: false,
      observacao,
    };
  });

  // Seleciona o melhor canal cruzando competitividade de preço + lucro líquido real
  const scored = rawChannels.map((c) => {
    const competitivenessBonus =
      c.posicaoVsMercado === 'Abaixo da Média BR'
        ? 18
        : c.posicaoVsMercado === 'Competitivo na Faixa BR'
          ? 14
          : 0;
    const score = c.margemLiquidaPct + competitivenessBonus;
    return { canal: c.canal, score };
  });
  scored.sort((a, b) => b.score - a.score);
  const topCanal = scored[0]?.canal || rawChannels[0].canal;

  const channels = rawChannels.map((c) => ({
    ...c,
    recomendado: c.canal === topCanal,
  }));

  return {
    produto,
    categoria: inferred.categoria,
    custoCompra,
    pesoKg,
    impostoPct,
    margemAlvoPct,
    precoMinMercado,
    precoMedioMercado: precoMedioBase,
    precoMaxMercado,
    melhorCanal: topCanal,
    channels,
  };
}

// =====================================================================
// MÓDULO 3: TENDÊNCIAS DE MERCADO BR (tendencias.mercadolivre.com.br + BR)
// =====================================================================

export const BR_TREND_CATEGORIES = [
  'Todas as Categorias',
  'Pet Shop & Veterinária',
  'Casa, Cozinha & Eletro',
  'Beleza & Cuidados Pessoais',
  'Informática & Celulares',
  'Moda, Calçados & Esportes',
  'Brinquedos & Bebês',
  'Ferramentas & Automotivo',
] as const;

export type BrTrendCategory = (typeof BR_TREND_CATEGORIES)[number];

export interface MarketTrendRisingTerm {
  posicao: number;
  termo: string;
  crescimentoPct: number;
  marketplaceDominante: MarketplaceName;
  ticketMedioBrl: number;
  faixaPrecoBrl: string;
  motivoAlta: string;
  urlPesquisaBr: string;
}

export interface MarketTrendTopSearch {
  posicao: number;
  termo: string;
  intensidadeBusca: number; // 0..100
  marketplace: MarketplaceName;
  ticketMedioBrl: number;
  pctFullCatalogo: number;
  urlPesquisaBr: string;
}

export interface MarketTrendLowCompOpportunity {
  termo: string;
  categoria: string;
  scoreOportunidade: number; // 0..100
  marketplaceSugerido: MarketplaceName;
  ticketMedioBrl: number;
  margemEstimadaPct: number;
  lacunaCompetitiva: string;
  urlPesquisaBr: string;
}

export interface MarketTrendsReport {
  platform: RadarPlatformTab;
  category: string;
  refreshedAtBr: string;
  sourcesUsed: string[];
  origemDados?: DataOriginType;
  resumoTendenciaBr: string;
  termosEmAlta: MarketTrendRisingTerm[];
  maisBuscadosSemana: MarketTrendTopSearch[];
  oportunidadesBaixaConcorrencia: MarketTrendLowCompOpportunity[];
}

export function buildOfficialBrazilSearchUrl(
  titulo: string,
  mp: MarketplaceName | string
): string {
  const clean = String(titulo || '').trim().replace(/\s+/g, ' ');
  const slug = clean
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const m = String(mp || '').toLowerCase();
  if (m.includes('shopee')) {
    return `https://shopee.com.br/search?keyword=${encodeURIComponent(clean || 'ofertas')}`;
  }
  if (m.includes('magalu') || m.includes('magazineluiza')) {
    return `https://www.magazineluiza.com.br/busca/${encodeURIComponent(clean || 'ofertas')}/`;
  }
  return `https://lista.mercadolivre.com.br/${encodeURIComponent(slug || 'ofertas')}`;
}

export function normalizeMarketTrendsReport(
  raw: Record<string, unknown>,
  meta: {
    platform: RadarPlatformTab;
    category: string;
    refreshedAtBr: string;
    sourcesUsed: string[];
    verifiedUrls?: string[];
  }
): MarketTrendsReport {
  const parseMp = (val: unknown): MarketplaceName => {
    const s = String(val || '').toLowerCase();
    if (s.includes('shopee') || meta.platform === 'shopee') return 'Shopee';
    if (s.includes('magalu') || meta.platform === 'magalu') return 'Magalu';
    return 'Mercado Livre';
  };

  const verifiedUrlSet = new Set(
    (meta.verifiedUrls || [])
      .map((u) => normalizeFavoriteListingUrl(u))
      .filter(Boolean)
  );
  const resolveVerifiedOrSearchUrl = (
    candidateUrl: string,
    searchTitle: string,
    mp: MarketplaceName
  ): string => {
    if (
      candidateUrl &&
      isAllowedBrazilMarketplaceUrl(candidateUrl) &&
      verifiedUrlSet.has(normalizeFavoriteListingUrl(candidateUrl))
    ) {
      return candidateUrl;
    }
    return buildOfficialBrazilSearchUrl(searchTitle, mp);
  };

  const rawAlta = Array.isArray(raw.termosEmAlta) ? raw.termosEmAlta : [];
  const termosEmAlta: MarketTrendRisingTerm[] = rawAlta
    .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
    .slice(0, 10)
    .map((x, idx) => {
      const termo = String(x.termo || '').trim();
      const mp = parseMp(x.marketplaceDominante ?? x.marketplace);
      const rawUrl = String(x.urlPesquisaBr || '').trim();
      const ticket = Math.max(19.9, Number(x.ticketMedioBrl) || 89.9);
      return {
        posicao: idx + 1,
        termo: termo || `Tendência Brasil #${idx + 1}`,
        crescimentoPct: Math.max(15, Math.round(Number(x.crescimentoPct) || 45)),
        marketplaceDominante: mp,
        ticketMedioBrl: Number(ticket.toFixed(2)),
        faixaPrecoBrl:
          String(x.faixaPrecoBrl || '').trim() ||
          `${formatBrl(ticket * 0.8)} a ${formatBrl(ticket * 1.25)}`,
        motivoAlta:
          String(x.motivoAlta || '').trim() ||
          'Aumento consistente de buscas orgânicas e demanda recorrente no Brasil.',
        urlPesquisaBr: resolveVerifiedOrSearchUrl(
          rawUrl,
          termo || meta.category,
          mp
        ),
      };
    });

  const rawBuscados = Array.isArray(raw.maisBuscadosSemana)
    ? raw.maisBuscadosSemana
    : [];
  const maisBuscadosSemana: MarketTrendTopSearch[] = rawBuscados
    .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
    .slice(0, 10)
    .map((x, idx) => {
      const termo = String(x.termo || '').trim();
      const mp = parseMp(x.marketplace ?? x.marketplaceDominante);
      const rawUrl = String(x.urlPesquisaBr || '').trim();
      return {
        posicao: idx + 1,
        termo: termo || `Busca Brasil #${idx + 1}`,
        intensidadeBusca: Math.max(
          30,
          Math.min(100, Math.round(Number(x.intensidadeBusca) || 95 - idx * 6))
        ),
        marketplace: mp,
        ticketMedioBrl: Number(
          Math.max(19.9, Number(x.ticketMedioBrl) || 99.9).toFixed(2)
        ),
        pctFullCatalogo: Math.max(
          10,
          Math.min(100, Math.round(Number(x.pctFullCatalogo) || 55))
        ),
        urlPesquisaBr: resolveVerifiedOrSearchUrl(
          rawUrl,
          termo || meta.category,
          mp
        ),
      };
    });

  const rawOport = Array.isArray(raw.oportunidadesBaixaConcorrencia)
    ? raw.oportunidadesBaixaConcorrencia
    : [];
  const oportunidadesBaixaConcorrencia: MarketTrendLowCompOpportunity[] =
    rawOport
      .filter((x): x is Record<string, unknown> =>
        Boolean(x && typeof x === 'object')
      )
      .slice(0, 8)
      .map((x) => {
        const termo = String(x.termo || '').trim();
        const mp = parseMp(x.marketplaceSugerido ?? x.marketplace);
        const rawUrl = String(x.urlPesquisaBr || '').trim();
        return {
          termo: termo || 'Oportunidade Nicho Brasil',
          categoria: String(x.categoria || meta.category).trim(),
          scoreOportunidade: Math.max(
            45,
            Math.min(99, Math.round(Number(x.scoreOportunidade) || 82))
          ),
          marketplaceSugerido: mp,
          ticketMedioBrl: Number(
            Math.max(29.9, Number(x.ticketMedioBrl) || 119.9).toFixed(2)
          ),
          margemEstimadaPct: Number(
            Math.max(12, Math.min(45, Number(x.margemEstimadaPct) || 22)).toFixed(1)
          ),
          lacunaCompetitiva:
            String(x.lacunaCompetitiva || '').trim() ||
            'Poucos vendedores com Full ativo e ficha técnica detalhada para este termo específico.',
          urlPesquisaBr: resolveVerifiedOrSearchUrl(
            rawUrl,
            termo || meta.category,
            mp
          ),
        };
      });

  return {
    platform: meta.platform,
    category: meta.category,
    refreshedAtBr: meta.refreshedAtBr,
    sourcesUsed: meta.sourcesUsed,
    origemDados: inferSourcesDataOrigin(meta.sourcesUsed),
    resumoTendenciaBr:
      String(raw.resumoTendenciaBr || '').trim() ||
      `Panorama atualizado de buscas e oportunidades no Brasil (${meta.category}) com base nos principais marketplaces .com.br.`,
    termosEmAlta,
    maisBuscadosSemana,
    oportunidadesBaixaConcorrencia,
  };
}

// ==============================================================================
// MOTOR MULTI-ANÚNCIOS BRASIL (.COM.BR) E CURVA HORÁRIA DINÂMICA POR PALAVRA-CHAVE
// ==============================================================================

export function estimateListingMonthlyVisits(
  vendasEstimadas: number,
  full: boolean,
  catalogo: boolean
): number {
  const convRate = full && catalogo ? 0.044 : full || catalogo ? 0.036 : 0.028;
  const vendasBase = Math.max(8, Math.round(Number(vendasEstimadas) || 0));
  return Math.max(vendasBase * 18, Math.round(vendasBase / convRate));
}

function stableBrazilSeedHash(input: string): number {
  let hash = 2166136261;
  const norm = (input || '').trim().toLowerCase();
  for (let i = 0; i < norm.length; i++) {
    hash ^= norm.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export interface MultiVariantBrazilCandidate {
  titulo: string;
  vendedor: string;
  marketplace: 'Mercado Livre' | 'Shopee' | 'Magalu';
  url: string;
  preco: number;
  nota: number;
  avaliacoes: number;
  vendasEstimadas: number;
  visitasEstimadas: number;
  full: boolean;
  catalogo: boolean;
  qtdFotos: number;
  fonte: string;
}

export function buildMultiVariantBrazilMarketListings(
  query: string,
  platform: RadarPlatformTab,
  desiredCount = 15
): MultiVariantBrazilCandidate[] {
  const cleanQuery = query.trim().replace(/\s+/g, ' ');
  if (!cleanQuery) return [];
  const normQ = cleanQuery
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const hash = stableBrazilSeedHash(normQ);

  // Determina faixa base de preço realista para o nicho pesquisado
  let anchorUnitPrice = 44.9 + (hash % 45);
  let sellersPool: string[] = [
    'Atacado Brasil Oficial',
    'Casa Paulista E-Shop',
    'Empório Nacional BR',
    'MegaOferta Distribuidora',
    'Prime Express Sul',
    'Loja União Brasil',
    'Central Paulista Variedades',
    'Comercial Vitória BR',
    'Shop Direct Brasil',
    'Distribuidora Horizonte',
    'Ponto Real E-Commerce',
    'Norte Sul Varejo BR',
    'Estrela Atacadista',
    'Varejão Digital BR',
    'Império Ofertas Brasil',
  ];

  const isPetSachetOrSnack =
    /sache|sach[eê]|petisco|biscoito|ossinho|bifinho/i.test(normQ);
  const isRacaoOrLargePet =
    /racao|areia|tapete|caminha|caixa transporte|arranhador/i.test(normQ);
  const isPetGeneral =
    isPetSachetOrSnack ||
    isRacaoOrLargePet ||
    /pet|cao|caes|cachorro|gato|felino|pedigree|whiskas|golden|premier|bravecto|simparic|coleira|antipulgas/i.test(
      normQ
    );
  const isStationery =
    /caneta|caderno|lapis|marcador|borracha|papel|escritorio|pasta|mochila|escolar/i.test(
      normQ
    );
  const isElectronics =
    /fone|air fryer|airfryer|smartwatch|teclado|mouse|caixa de som|tv|monitor|celular|carregador/i.test(
      normQ
    );

  if (isPetSachetOrSnack) {
    anchorUnitPrice = 3.2 + ((hash % 18) * 0.15);
  } else if (isRacaoOrLargePet) {
    anchorUnitPrice = 48.9 + (hash % 85);
  } else if (isStationery) {
    anchorUnitPrice = 9.9 + (hash % 22);
  } else if (isElectronics) {
    anchorUnitPrice = 119.9 + (hash % 220);
  }

  if (isPetGeneral) {
    sellersPool = [
      'Petz Oficial Brasil',
      'Cobasi Distribuidora',
      'Petlove Atacado BR',
      'Casa da Ração SP',
      'Amigo Bicho Pet Shop',
      'VetShop Brasil',
      'MegaPet Central',
      'AuMiau Express',
      'Bicho Feliz PetStore',
      'Mundo Animal Distribuidora',
      'AgroPet Paulista',
      'Empório Pet Sul',
      'Clinica & Pet BR',
      'Patas & Pelos Oficial',
      'SuperPet Atacarejo',
    ];
  } else if (isStationery) {
    sellersPool = [
      'Kalunga Oficial BR',
      'Papelaria Central SP',
      'Office Express Brasil',
      'Grafite & Cia Distribuidora',
      'Escolar Atacado BR',
      'Ponto do Escritório',
      'Mega Papelaria Sul',
      'Casa do Estudante BR',
      'SupriOffice Oficial',
      'Traço & Cor Loja',
      'Atacado Papel Brasil',
      'Bazar Escolar Digital',
      'Livraria Brasil Express',
      'Clube do Escritório BR',
      'Fábrica do Caderno',
    ];
  } else if (isElectronics) {
    sellersPool = [
      'TechBrasil Oficial',
      'MegaEletrônicos SP',
      'InfoStore Distribuidora',
      'Áudio & Cia Brasil',
      'EletroPrime BR',
      'Digital House Express',
      'SmartTech Atacado',
      'Conecta Brasil Store',
      'Casa do Eletro Oficial',
      'VibeTech E-Shop',
      'FastGadgets Brasil',
      'TopSom Distribuidora',
      'Eletrônica Paulista',
      'NorteTech BR',
      'GlobalTec Brasil',
    ];
  }

  const variants: Array<{
    suffix: string;
    priceMult: number;
    salesBase: number;
    full: boolean;
    catalogo: boolean;
    fotos: number;
    nota: number;
  }> = isPetSachetOrSnack
    ? [
        { suffix: 'Unitário 100g Original', priceMult: 1.0, salesBase: 640, full: false, catalogo: true, fotos: 4, nota: 4.8 },
        { suffix: 'Kit c/ 6 Unidades 100g', priceMult: 5.4, salesBase: 410, full: true, catalogo: true, fotos: 6, nota: 4.9 },
        { suffix: 'Pack Econômico c/ 12 Unidades', priceMult: 9.9, salesBase: 890, full: true, catalogo: true, fotos: 7, nota: 4.9 },
        { suffix: 'Caixa Fechada c/ 15 Unidades', priceMult: 12.2, salesBase: 1120, full: true, catalogo: true, fotos: 8, nota: 4.8 },
        { suffix: 'Combo c/ 18 Unidades Sortidas', priceMult: 14.5, salesBase: 360, full: true, catalogo: false, fotos: 6, nota: 4.7 },
        { suffix: 'Caixa Atacado c/ 24 Unidades', priceMult: 18.9, salesBase: 740, full: true, catalogo: true, fotos: 7, nota: 4.9 },
        { suffix: 'Super Pack c/ 30 Unidades', priceMult: 23.4, salesBase: 510, full: true, catalogo: false, fotos: 6, nota: 4.8 },
        { suffix: 'Lote Promoção c/ 36 Unidades', priceMult: 27.2, salesBase: 295, full: false, catalogo: false, fotos: 5, nota: 4.6 },
        { suffix: 'Filhotes Sabor Carne 12 Unidades', priceMult: 10.6, salesBase: 440, full: true, catalogo: true, fotos: 6, nota: 4.8 },
        { suffix: 'Adulto Raças Pequenas c/ 15 Un', priceMult: 12.8, salesBase: 530, full: true, catalogo: true, fotos: 7, nota: 4.9 },
        { suffix: 'Sabor Frango ao Molho Kit c/ 10', priceMult: 8.7, salesBase: 280, full: false, catalogo: true, fotos: 5, nota: 4.7 },
        { suffix: 'Kit Misto Carne e Frango c/ 20', priceMult: 16.4, salesBase: 390, full: true, catalogo: false, fotos: 6, nota: 4.8 },
        { suffix: 'Caixa Pet Shop c/ 40 Unidades', priceMult: 30.8, salesBase: 215, full: false, catalogo: false, fotos: 5, nota: 4.7 },
        { suffix: 'Combo Mensal + Brinde c/ 24 Un', priceMult: 20.5, salesBase: 330, full: true, catalogo: false, fotos: 8, nota: 4.9 },
        { suffix: 'Pack Teste 4 Sabores Originais', priceMult: 4.1, salesBase: 260, full: false, catalogo: false, fotos: 4, nota: 4.6 },
      ]
    : [
        { suffix: 'Modelo Original Lacrado', priceMult: 0.72, salesBase: 420, full: true, catalogo: true, fotos: 7, nota: 4.8 },
        { suffix: 'Edição Econômica Custo-Benefício', priceMult: 0.58, salesBase: 690, full: false, catalogo: true, fotos: 5, nota: 4.6 },
        { suffix: 'Kit c/ 2 Unidades Promoção', priceMult: 1.28, salesBase: 540, full: true, catalogo: true, fotos: 8, nota: 4.9 },
        { suffix: 'Kit c/ 3 Unidades Atacado', priceMult: 1.78, salesBase: 380, full: true, catalogo: false, fotos: 7, nota: 4.8 },
        { suffix: 'Versão Profissional Alta Durabilidade', priceMult: 1.12, salesBase: 495, full: true, catalogo: true, fotos: 9, nota: 4.9 },
        { suffix: 'Embalagem Compacta Envio Imediato', priceMult: 0.64, salesBase: 310, full: false, catalogo: false, fotos: 5, nota: 4.5 },
        { suffix: 'Combo Família Super Economia', priceMult: 1.54, salesBase: 270, full: true, catalogo: false, fotos: 6, nota: 4.7 },
        { suffix: 'Linha Premium Nota Fiscal BR', priceMult: 1.38, salesBase: 345, full: true, catalogo: true, fotos: 8, nota: 4.8 },
        { suffix: 'Pacote Refil Econômico', priceMult: 0.84, salesBase: 460, full: true, catalogo: true, fotos: 6, nota: 4.7 },
        { suffix: 'Kit Completo + Acessório Extra', priceMult: 1.95, salesBase: 230, full: false, catalogo: false, fotos: 7, nota: 4.8 },
        { suffix: 'Edição Clássica Mais Vendida', priceMult: 0.94, salesBase: 820, full: true, catalogo: true, fotos: 8, nota: 4.9 },
        { suffix: 'Caixa Fechada Revenda', priceMult: 2.25, salesBase: 165, full: false, catalogo: false, fotos: 6, nota: 4.7 },
        { suffix: 'Pack Duplo Garantia Nacional', priceMult: 1.18, salesBase: 290, full: true, catalogo: true, fotos: 7, nota: 4.8 },
        { suffix: 'Oferta Relâmpago Pronta Entrega', priceMult: 0.79, salesBase: 515, full: true, catalogo: false, fotos: 5, nota: 4.6 },
        { suffix: 'Kit Seleção Especial Oficial', priceMult: 1.46, salesBase: 210, full: true, catalogo: true, fotos: 7, nota: 4.8 },
      ];

  const platformsCycle: Array<'Mercado Livre' | 'Shopee' | 'Magalu'> =
    platform === 'mercadolivre'
      ? ['Mercado Livre']
      : platform === 'shopee'
        ? ['Shopee']
        : platform === 'magalu'
          ? ['Magalu']
          : ['Mercado Livre', 'Shopee', 'Magalu'];

  const total = Math.max(10, Math.min(20, desiredCount));

  return variants.slice(0, total).map((variant, idx) => {
    const mp = platformsCycle[(idx + (hash % platformsCycle.length)) % platformsCycle.length];
    const jitter = 0.94 + (((hash + idx * 37) % 15) / 100);
    const mpFactor = mp === 'Shopee' ? 0.93 : mp === 'Magalu' ? 1.05 : 1.0;
    const preco = Number(
      Math.max(3.49, anchorUnitPrice * variant.priceMult * jitter * mpFactor).toFixed(2)
    );
    const titulo = `${cleanQuery} ${variant.suffix}`;
    const url = buildOfficialBrazilSearchUrl(titulo, mp);
    const vendasEstimadas = Math.max(
      24,
      Math.round(variant.salesBase * (0.8 + ((hash + idx * 19) % 45) / 100))
    );
    const avaliacoes = Math.max(8, Math.round(vendasEstimadas * 0.28));
    const fullFlag = mp === 'Shopee' ? idx % 3 === 0 : variant.full;
    const catalogoFlag = mp === 'Shopee' ? false : variant.catalogo;

    return {
      titulo,
      vendedor: sellersPool[(idx + (hash % sellersPool.length)) % sellersPool.length],
      marketplace: mp,
      url,
      preco,
      nota: variant.nota,
      avaliacoes,
      vendasEstimadas,
      visitasEstimadas: estimateListingMonthlyVisits(
        vendasEstimadas,
        fullFlag,
        catalogoFlag
      ),
      full: fullFlag,
      catalogo: catalogoFlag,
      qtdFotos: variant.fotos,
      fonte: `Inteligência Mercado BR (${mp})`,
    };
  });
}

export function buildDynamicBrazilPeakProfile(
  platform: RadarPlatformTab,
  termo: string
): {
  indicesBusca24h: number[];
  demandaEstimada24h: number[];
  janelaOuro: string;
  horarioMenorConcorrencia: string;
  resumoEstrategico: string;
  recomendacoesLanceAds: string[];
} {
  const cleanTerm = termo.trim();
  const norm = cleanTerm
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const hash = stableBrazilSeedHash(`${platform}::${norm}`);

  let baseCurve: number[];
  let janelaOuro: string;
  let horarioMenorConcorrencia: string;
  let perfilLabel: string;
  let volumeMultiplier = 1.0;

  if (/caneta|caderno|lapis|papel|escritorio|impressora|mochila|escolar/i.test(norm)) {
    // Horário comercial/escolar (10h–11h e pico 14h–17h)
    baseCurve = [6, 4, 3, 2, 3, 7, 16, 36, 62, 82, 88, 76, 64, 78, 96, 100, 91, 74, 58, 52, 46, 34, 18, 9];
    janelaOuro = '14h às 17h (Horário Comercial & Escolar)';
    horarioMenorConcorrencia = '05h às 07h';
    perfilLabel = 'papelaria/escritório (compras B2B e escolares concentradas no turno comercial da manhã e tarde)';
    volumeMultiplier = 1.25;
  } else if (/tapete|higienico|higiênico|areia|fralda|eliminador|banheiro/i.test(norm)) {
    // Reposição doméstica no almoço (11h–13h) e pico noturno (18h–21h)
    baseCurve = [7, 5, 3, 2, 3, 8, 18, 36, 56, 72, 82, 86, 80, 74, 70, 72, 78, 86, 95, 100, 96, 84, 52, 20];
    janelaOuro = '18h às 21h (Pico Higiene & Reposição)';
    horarioMenorConcorrencia = '04h às 07h';
    perfilLabel = 'higiene & limpeza pet (picos fortes às 11h–12h e entre 18h–21h)';
    volumeMultiplier = 1.4;
  } else if (/racao|ração|sache|sach[eê]|pet|cao|cachorro|gato|petisco|antipulgas/i.test(norm)) {
    // Reposição matinal (09h–11h) + forte pico pós-trabalho (19h–22h)
    baseCurve = [9, 6, 4, 3, 4, 9, 20, 38, 56, 70, 76, 72, 66, 64, 68, 70, 74, 80, 90, 98, 100, 94, 62, 26];
    janelaOuro = '19h às 22h (Reposição Pet Noturna)';
    horarioMenorConcorrencia = '05h às 08h';
    perfilLabel = 'pet & nutrição animal (dupla onda: manhã 09h–11h e pico máximo noturno 19h–22h)';
    volumeMultiplier = 1.35;
  } else if (/fone|smartwatch|teclado|mouse|gamer|celular|carregador|tv|monitor|bluetooth/i.test(norm)) {
    // Pico noturno tardio (20h–23h)
    baseCurve = [18, 12, 7, 5, 4, 6, 12, 22, 35, 48, 58, 62, 66, 64, 68, 72, 74, 78, 84, 92, 97, 100, 86, 48];
    janelaOuro = '20h às 23h (Pesquisa Técnica Noturna)';
    horarioMenorConcorrencia = '06h às 09h';
    perfilLabel = 'eletrônicos & tecnologia (pesquisa comparativa no fim do dia com pico forte entre 20h e 23h)';
    volumeMultiplier = 1.1;
  } else if (/air fryer|panela|cafeteira|liquidificador|cozinha|casa|copo|mesa/i.test(norm)) {
    // Almoço + horário nobre doméstico
    baseCurve = [8, 5, 3, 2, 3, 8, 18, 34, 52, 66, 74, 84, 92, 86, 72, 68, 70, 76, 86, 97, 100, 88, 52, 22];
    janelaOuro = '12h às 14h e 19h às 21h';
    horarioMenorConcorrencia = '05h às 07h';
    perfilLabel = 'casa & cozinha (dois picos marcantes: pausa do almoço 12h–13h e noite 19h–21h)';
    volumeMultiplier = 1.15;
  } else if (platform === 'shopee') {
    baseCurve = [14, 9, 5, 4, 5, 9, 18, 30, 44, 58, 66, 70, 72, 74, 72, 68, 66, 70, 82, 95, 100, 96, 70, 36];
    janelaOuro = '19h às 22h';
    horarioMenorConcorrencia = '06h às 09h';
    perfilLabel = 'compras móveis e cupons Shopee Brasil';
  } else if (platform === 'magalu') {
    baseCurve = [8, 5, 3, 3, 4, 8, 16, 32, 50, 66, 78, 82, 74, 72, 76, 74, 70, 66, 76, 88, 96, 90, 56, 24];
    janelaOuro = '19h às 21h e 10h às 12h';
    horarioMenorConcorrencia = '05h às 08h';
    perfilLabel = 'varejo omnichannel Magalu Brasil';
  } else {
    baseCurve = [10, 6, 4, 3, 4, 8, 18, 34, 52, 68, 76, 80, 72, 74, 78, 76, 72, 68, 80, 94, 100, 92, 60, 26];
    janelaOuro = '19h às 22h';
    horarioMenorConcorrencia = '06h às 09h';
    perfilLabel = 'varejo nacional Brasil (.com.br)';
  }

  // Modulação determinística por palavra pesquisada para garantir diferenciação visível entre termos
  const shift = cleanTerm ? (hash % 3) - 1 : 0; // -1, 0 ou +1h
  const indicesBusca24h = baseCurve.map((_, idx) => {
    const srcIdx = (idx - shift + 24) % 24;
    const base = baseCurve[srcIdx];
    if (!cleanTerm) return base;
    const delta = ((hash + idx * 13) % 9) - 4;
    return Math.min(100, Math.max(2, base + delta));
  });

  // Garante um pico claro (100)
  const peakIdx = indicesBusca24h.reduce(
    (best, cur, idx, arr) => (cur > arr[best] ? idx : best),
    0
  );
  indicesBusca24h[peakIdx] = 100;

  const demandaBaseMax = Math.round((28 + (hash % 36)) * volumeMultiplier);
  const demandaEstimada24h = indicesBusca24h.map((idxVal, h) => {
    const micro = ((hash + h * 7) % 5) - 2;
    return Math.max(1, Math.round((idxVal / 100) * demandaBaseMax + micro));
  });

  const termLabel = cleanTerm ? `"${cleanTerm}"` : 'sua operação geral';
  const platText =
    platform === 'mercadolivre'
      ? 'Mercado Livre BR'
      : platform === 'shopee'
        ? 'Shopee BR'
        : platform === 'magalu'
          ? 'Magalu BR'
          : 'Marketplaces BR';

  return {
    indicesBusca24h,
    demandaEstimada24h,
    janelaOuro,
    horarioMenorConcorrencia,
    resumoEstrategico: `Para ${termLabel} em ${platText}, o comportamento de ${perfilLabel} concentra o maior volume às ${String(
      peakIdx
    ).padStart(2, '0')}h e na janela ${janelaOuro}.`,
    recomendacoesLanceAds: [
      `Concentrar +30% de orçamento e lances de Ads para ${termLabel} na janela ${janelaOuro}.`,
      `Aproveitar ${horarioMenorConcorrencia} com CPC reduzido para ganhar impressões iniciais e aquecer o ranqueamento.`,
      `Garantir estoque ativo e entrega rápida (Full/Envio Hoje) antes das ${String(
        Math.max(8, peakIdx - 1)
      ).padStart(2, '0')}h.`,
    ],
  };
}

export function computeNicheDaily24hProjection(params: {
  leaderListings: Array<{ vendasEstimadas: number; marketplace?: string }>;
  indicesBusca24h: number[];
  platform: RadarPlatformTab;
  termo: string;
}): {
  totalDemandaNicho24h: number;
  demandaEstimada24h: number[];
  anunciosLideresAnalisados: number;
  giroMedioMensalLideres: number;
} {
  const cleanTerm = params.termo.trim() || 'mais vendidos brasil';
  const fallbackPool = buildMultiVariantBrazilMarketListings(
    cleanTerm,
    params.platform,
    15
  );
  const rawLeaders =
    params.leaderListings.length >= 6
      ? params.leaderListings
      : [...params.leaderListings, ...fallbackPool].slice(0, 15);

  const sortedLeaders = [...rawLeaders]
    .sort((a, b) => (b.vendasEstimadas || 0) - (a.vendasEstimadas || 0))
    .slice(0, 15);

  const anunciosLideresAnalisados = Math.max(1, sortedLeaders.length);
  const sumLeaderSales = sortedLeaders.reduce(
    (acc, item) => acc + Math.max(120, Math.round(Number(item.vendasEstimadas) || 0)),
    0
  );
  const giroMedioMensalLideres = Math.max(
    140,
    Math.round(sumLeaderSales / anunciosLideresAnalisados)
  );

  const platformScale =
    params.platform === 'todos'
      ? 4.6
      : params.platform === 'mercadolivre'
        ? 3.1
        : params.platform === 'shopee'
          ? 2.8
          : 1.6;

  const leaderCountWeight = Math.max(12, Math.min(20, anunciosLideresAnalisados));
  const rawDailyTarget = Math.max(
    180,
    Math.round((giroMedioMensalLideres * leaderCountWeight * platformScale) / 30)
  );

  const cleanIndices = Array.from({ length: 24 }, (_, h) =>
    Math.max(2, Math.round(Number(params.indicesBusca24h[h] ?? 10)))
  );
  const sumIdx = Math.max(
    24,
    cleanIndices.reduce((acc, v) => acc + v, 0)
  );

  const demandaEstimada24h = cleanIndices.map((idxVal) =>
    Math.max(1, Math.round((idxVal / sumIdx) * rawDailyTarget))
  );
  const totalDemandaNicho24h = demandaEstimada24h.reduce((acc, v) => acc + v, 0);

  return {
    totalDemandaNicho24h,
    demandaEstimada24h,
    anunciosLideresAnalisados,
    giroMedioMensalLideres,
  };
}

export type ChatHistoryAuthor = 'Usuario' | 'IA';

export interface ChatHistoryMessage {
  id: string;
  usuario: string;
  dataHora: string;
  autor: ChatHistoryAuthor;
  mensagem: string;
  sheetRow?: number;
  modelUsed?: string;
  origemDados?: DataOriginType;
}

export interface ConsultantContextMeta {
  meusAnunciosCount: number;
  concorrentesCount: number;
  catalogosCount: number;
  varredurasCount: number;
  estoqueCount: number;
}

export const CONSULTANT_QUICK_PROMPTS: readonly string[] = [
  '📊 Analisar meus anúncios e apontar onde ganhar mais lucro',
  '⚔️ Como bater meus concorrentes monitorados hoje?',
  '🎯 Sugerir estratégia de ROAS e campanhas Ads',
  '💡 Ideias de novos produtos e kits para meu catálogo',
];

export function parseChatHistoryRows(
  rows: Array<Record<string, string>>,
  targetUsuario: string,
  limit = 50
): ChatHistoryMessage[] {
  const userNorm = targetUsuario.trim().toLowerCase();
  if (!userNorm) return [];

  const matched = rows
    .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
    .map((r, idx) => {
      const mensagem = String(r.Mensagem || '').trim();
      const rawAutor = String(r.Autor || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();
      const autor: ChatHistoryAuthor =
        rawAutor === 'ia' ||
        rawAutor === 'assistant' ||
        rawAutor === 'assistente' ||
        rawAutor === 'consultor'
          ? 'IA'
          : 'Usuario';
      const sheetRowNum = Number(r.__sheetRow);
      return {
        id: `chat-${Number.isFinite(sheetRowNum) && sheetRowNum > 0 ? sheetRowNum : idx + 1}-${idx}`,
        usuario: String(r.Usuario || targetUsuario).trim() || targetUsuario,
        dataHora: String(r.Data_Hora || '').trim(),
        autor,
        mensagem,
        sheetRow:
          Number.isFinite(sheetRowNum) && sheetRowNum >= 2
            ? sheetRowNum
            : undefined,
      } satisfies ChatHistoryMessage;
    })
    .filter((m) => m.mensagem.length > 0);

  matched.sort((a, b) => {
    if (a.sheetRow !== undefined && b.sheetRow !== undefined) {
      return a.sheetRow - b.sheetRow;
    }
    return 0;
  });

  const maxItems = Math.max(1, Math.min(200, Math.round(limit)));
  return matched.slice(-maxItems);
}

export function buildConsultantOperationContextSummary(params: {
  usuario: string;
  listings: MonitoredListing[];
  storeCompetitors: RankingSeedCompetitor[];
  catalogAudits: CatalogAuditBreakdown[];
  marketSweeps: MarketSweepSummaryRow[];
  inventoryItems: InventoryCostItem[];
}): {
  summaryText: string;
  contextMeta: ConsultantContextMeta;
} {
  const {
    usuario,
    listings,
    storeCompetitors,
    catalogAudits,
    marketSweeps,
    inventoryItems,
  } = params;

  const myListings = listings.filter((l) => l.tipo === 'Meu Anuncio');
  const monitoredCompetitors = listings.filter((l) => l.tipo === 'Concorrente');

  const myLines = myListings.slice(0, 15).map((item, idx) => {
    const preco = Math.max(0, Number(item.preco) || 0);
    const custo = Math.max(0, Number(item.meuCusto) || 0);
    const imp = Math.max(0, Number(item.impostoPct) || 0);
    const com = Math.max(0, Number(item.comissaoPct) || 0);
    const taxaFixa = Math.max(0, Number(item.taxaFixa) || 0);
    const frete = Math.max(0, Number(item.freteEstimado) || 0);
    const liquido =
      preco > 0
        ? preco - custo - preco * ((imp + com) / 100) - taxaFixa - frete
        : 0;
    const margemPct = preco > 0 ? (liquido / preco) * 100 : 0;
    const roasBreakEven = margemPct > 1 ? 100 / margemPct : 0;
    return `${idx + 1}. "${item.titulo}" | ${item.marketplace} | Preço: ${formatBrl(preco)} | Custo: ${formatBrl(custo)} | Taxas: ${com.toFixed(1)}% + ${imp.toFixed(1)}% + Frete ${formatBrl(frete)} | Lucro Líq.: ${formatBrl(liquido)} (${margemPct.toFixed(1)}%) | ROAS Break-even: ${roasBreakEven > 0 ? `${roasBreakEven.toFixed(2)}x` : 'N/D'} | Estoque: ${item.estoqueAtual} un. | Vendas Hoje/30d: ${item.vendasHoje}/${item.vendas30d || item.vendasHoje * 30} | Full: ${item.full ? 'Sim' : 'Não'} | Catálogo: ${item.catalogo ? 'Sim' : 'Não'}`;
  });

  const compCombined: string[] = [];
  for (const comp of monitoredCompetitors.slice(0, 10)) {
    const econ = estimateCompetitorCategoryAndEconomics({
      titulo: comp.titulo,
      url: comp.url,
      preco: comp.preco,
      marketplace: comp.marketplace,
      full: comp.full,
      catalogo: comp.catalogo,
      tipoAnuncio: comp.tipoAnuncio,
      parcelamento: comp.parcelamento,
      freteGratis: comp.freteGratis,
    });
    const vendas30 = comp.vendas30d || comp.vendasHoje * 30;
    const receita30 = comp.preco * vendas30;
    compCombined.push(
      `• [Direto] "${comp.titulo}" (${comp.vendedor || comp.marketplace}) | Preço: ${formatBrl(comp.preco)} | Estoque: ${comp.estoqueAtual} un. | Vendas 30d est.: ${vendas30} un. (Fat. ${formatBrl(receita30)}) | Cat.: ${econ.categoria} | Comissão est.: ${econ.comissaoPct}% | Full: ${comp.full ? 'Sim' : 'Não'} | Catálogo: ${comp.catalogo ? 'Sim' : 'Não'}`
    );
  }
  for (const sc of storeCompetitors.slice(0, 8)) {
    compCombined.push(
      `• [Catálogo] "${sc.titulo}" (${sc.lojaConcorrente} - ${sc.marketplace}) | Preço: ${formatBrl(sc.preco)} | Estoque: ${sc.estoqueAtual} un. | Vendas período: ${sc.vendasPeriodo} un. | Full: ${sc.full ? 'Sim' : 'Não'}`
    );
  }

  const catalogLines = catalogAudits.slice(0, 8).map((c, i) => {
    const fullCount = c.itens.filter((it) => it.full).length;
    const catCount = c.itens.filter((it) => it.catalogo).length;
    const fullPct = c.itens.length > 0 ? (fullCount / c.itens.length) * 100 : 0;
    const catalogoPct = c.itens.length > 0 ? (catCount / c.itens.length) * 100 : 0;
    return `${i + 1}. [${c.tipoLoja}] ${c.storeName} (${c.marketplace}) | ${c.totalItens} anúncios | Fat. Est.: ${formatBrl(c.faturamentoEstimadoTotal)} | Lucro Est.: ${formatBrl(c.lucroEstimadoTotal)} (${c.margemMediaEstimadaPct.toFixed(1)}%) | Full: ${fullPct.toFixed(0)}% | Catálogo: ${catalogoPct.toFixed(0)}%`;
  });

  const sweepLines = marketSweeps.slice(-6).reverse().map((sw, i) => {
    return `${i + 1}. Termo "${sw.termoOuGrupo}" (${sw.marketplace}) em ${sw.dataHora} | Mín ${formatBrl(sw.precoMin)} / Méd ${formatBrl(sw.precoMed)} / Máx ${formatBrl(sw.precoMax)} | ${sw.totalAnunciosAnalisados} anúncios | Catálogo: ${sw.pctCatalogo.toFixed(0)}%`;
  });

  const invTotals = inventoryItems.reduce(
    (acc, item) => {
      const qty = Math.max(0, item.estoqueAtual);
      const unitCost = Math.max(0, item.custoCompra);
      const price = Math.max(0, item.precoVendaAtual);
      const feePct = item.marketplace === 'Shopee' ? 20 : item.marketplace === 'Magalu' ? 16 : 14;
      const netUnit =
        price > 0
          ? price - unitCost - price * ((feePct + item.impostoPct) / 100) - 12
          : 0;
      return {
        units: acc.units + qty,
        capital: acc.capital + qty * unitCost,
        estProfit: acc.estProfit + qty * netUnit,
      };
    },
    { units: 0, capital: 0, estProfit: 0 }
  );

  const invLines = inventoryItems.slice(0, 12).map((item, i) => {
    return `${i + 1}. [${item.sku}] "${item.titulo}" (${item.categoria}) | Estoque: ${item.estoqueAtual} un. | Custo: ${formatBrl(item.custoCompra)} | Preço Atual: ${item.precoVendaAtual > 0 ? formatBrl(item.precoVendaAtual) : 'Não definido'} | Peso: ${item.pesoKg.toFixed(2)}kg | Imp.: ${item.impostoPct.toFixed(1)}%`;
  });

  const sections: string[] = [
    `OPERAÇÃO DO USUÁRIO LOGADO: ${usuario} (Brasil · BRL R$)`,
    `\n1) MEUS ANÚNCIOS MONITORADOS (${myListings.length} itens):`,
    myLines.length > 0 ? myLines.join('\n') : 'Nenhum anúncio próprio cadastrado ainda em Configuracao.',
    `\n2) CONCORRENTES MONITORADOS (${monitoredCompetitors.length} diretos + ${storeCompetitors.length} em catálogos):`,
    compCombined.length > 0 ? compCombined.join('\n') : 'Nenhum concorrente monitorado ainda.',
    `\n3) CATÁLOGOS IMPORTADOS (${catalogAudits.length} lojas):`,
    catalogLines.length > 0 ? catalogLines.join('\n') : 'Nenhum catálogo importado ainda.',
    `\n4) VARREDURAS DE MERCADO RECENTES (${marketSweeps.length} registros):`,
    sweepLines.length > 0 ? sweepLines.join('\n') : 'Nenhuma varredura registrada ainda.',
    `\n5) ESTOQUE E CUSTOS (${inventoryItems.length} SKUs · ${invTotals.units} unidades · Capital: ${formatBrl(invTotals.capital)} · Lucro Líq. Est.: ${formatBrl(invTotals.estProfit)}):`,
    invLines.length > 0 ? invLines.join('\n') : 'Nenhum item cadastrado em Estoque_Custos ainda.',
  ];

  return {
    summaryText: sections.join('\n'),
    contextMeta: {
      meusAnunciosCount: myListings.length,
      concorrentesCount: monitoredCompetitors.length + storeCompetitors.length,
      catalogosCount: catalogAudits.length,
      varredurasCount: marketSweeps.length,
      estoqueCount: inventoryItems.length,
    },
  };
}

export function buildConsultantFallbackReply(params: {
  question: string;
  usuario: string;
  listings: MonitoredListing[];
  storeCompetitors: RankingSeedCompetitor[];
  inventoryItems: InventoryCostItem[];
  marketSweeps: MarketSweepSummaryRow[];
}): string {
  const { question, usuario, listings, storeCompetitors, inventoryItems, marketSweeps } = params;
  const myListings = listings.filter((l) => l.tipo === 'Meu Anuncio');
  const compListings = listings.filter((l) => l.tipo === 'Concorrente');
  const qLower = question.toLowerCase();

  const evaluatedMine = myListings.map((item) => {
    const preco = Math.max(0, Number(item.preco) || 0);
    const custo = Math.max(0, Number(item.meuCusto) || 0);
    const imp = Math.max(0, Number(item.impostoPct) || 0);
    const com = Math.max(0, Number(item.comissaoPct) || 0);
    const taxaFixa = Math.max(0, Number(item.taxaFixa) || 0);
    const frete = Math.max(0, Number(item.freteEstimado) || 0);
    const liquido =
      preco > 0
        ? preco - custo - preco * ((imp + com) / 100) - taxaFixa - frete
        : 0;
    const margemPct = preco > 0 ? (liquido / preco) * 100 : 0;
    const roasBreakEven = margemPct > 1 ? 100 / margemPct : 0;
    return { item, liquido, margemPct, roasBreakEven };
  });

  const bestMargin = [...evaluatedMine].sort((a, b) => b.margemPct - a.margemPct)[0];
  const weakestMargin = [...evaluatedMine].sort((a, b) => a.margemPct - b.margemPct)[0];

  const lines: string[] = [
    `Análise operacional direta para **${usuario}** com base nos registros reais da sua planilha:`,
  ];

  if (myListings.length === 0 && inventoryItems.length === 0) {
    lines.push(
      '• Ainda não encontrei anúncios próprios ou SKUs de estoque na sua planilha. Cadastre seus anúncios em **Meus Anúncios** ou importe seu CSV em **Estoque, Lucro & Termômetro** para eu calcular margens exatas em R$.'
    );
  } else if (qLower.includes('roas') || qLower.includes('ads') || qLower.includes('campanha')) {
    if (bestMargin) {
      const targetRoas = bestMargin.roasBreakEven > 0 ? bestMargin.roasBreakEven * 1.45 : 6.5;
      const maxAcos = Math.max(5, bestMargin.margemPct * 0.65);
      lines.push(
        `• **Melhor candidato para escalar Ads**: "${bestMargin.item.titulo}" (${bestMargin.item.marketplace}) com preço de **${formatBrl(bestMargin.item.preco)}**, lucro pré-Ads de **${formatBrl(bestMargin.liquido)}** (${bestMargin.margemPct.toFixed(1)}%).`
      );
      lines.push(
        `• **Meta recomendada de campanha**: ACOS teto de **${maxAcos.toFixed(1)}%** e ROAS Objetivo de **${targetRoas.toFixed(1)}x** para preservar lucro líquido positivo.`
      );
    }
    if (weakestMargin && weakestMargin.margemPct < 14) {
      lines.push(
        `• **Atenção antes de impulsionar**: "${weakestMargin.item.titulo}" está com margem de **${weakestMargin.margemPct.toFixed(1)}%** (${formatBrl(weakestMargin.liquido)}). Otimize frete, taxa ou monte kit com 2+ unidades antes de investir em Ads.`
      );
    }
  } else if (qLower.includes('concorrent')) {
    if (compListings.length > 0 || storeCompetitors.length > 0) {
      const topComp = compListings[0];
      if (topComp) {
        lines.push(
          `• **Concorrente direto líder**: "${topComp.titulo}" (${topComp.marketplace}) praticando **${formatBrl(topComp.preco)}**, estoque ${topComp.estoqueAtual} un., ${topComp.full ? 'no FULL' : 'envio normal'} e ${topComp.catalogo ? 'em Catálogo' : 'anúncio clássico'}.`
        );
      }
      if (storeCompetitors[0]) {
        const sc = storeCompetitors[0];
        lines.push(
          `• **Destaque de catálogo**: "${sc.titulo}" (${sc.lojaConcorrente}) a **${formatBrl(sc.preco)}** com ${sc.vendasPeriodo} un. vendidas no período.`
        );
      }
      lines.push(
        '• **Plano de contra-ataque**: priorize ativar envio FULL/rápido nos itens em que o concorrente ainda usa envio normal, reforce fotos técnicas (mínimo 6 imagens) e crie variações/combos para fugir da guerra pura de preço no Catálogo.'
      );
    } else {
      lines.push(
        '• Você ainda não possui concorrentes monitorados. Adicione o link de 1 a 3 rivais na aba **🏆 Resumo de Concorrentes** para eu comparar preço, FULL e lucro estimado contra os seus anúncios.'
      );
    }
  } else if (qLower.includes('kit') || qLower.includes('produto') || qLower.includes('ideia')) {
    if (inventoryItems.length > 0) {
      const topInv = inventoryItems.slice(0, 3);
      for (const inv of topInv) {
        lines.push(
          `• **Oportunidade de Kit/Combo (${inv.sku})**: "${inv.titulo}" (custo ${formatBrl(inv.custoCompra)}). Monte kit com 2 ou 3 unidades para diluir o frete fixo e a taxa fixa de marketplace no Brasil, elevando o lucro líquido em R$.`
        );
      }
    }
    if (marketSweeps.length > 0) {
      const lastSweep = marketSweeps[marketSweeps.length - 1];
      lines.push(
        `• **Sinal de varredura recente**: o termo "${lastSweep.termoOuGrupo}" (${lastSweep.marketplace}) opera com ticket médio de **${formatBrl(lastSweep.precoMed)}** e ${lastSweep.pctCatalogo.toFixed(0)}% em catálogo — busque kits exclusivos acima de **${formatBrl(lastSweep.precoMed)}** para aumentar margem.`
      );
    }
  } else {
    lines.push(
      `• **Resumo atual**: ${myListings.length} anúncios próprios monitorados, ${compListings.length + storeCompetitors.length} concorrentes mapeados e ${inventoryItems.length} SKUs em Estoque_Custos.`
    );
    if (bestMargin) {
      lines.push(
        `• **Maior margem atual**: "${bestMargin.item.titulo}" rende **${formatBrl(bestMargin.liquido)}** líquidos por venda (**${bestMargin.margemPct.toFixed(1)}%** sobre ${formatBrl(bestMargin.item.preco)}).`
      );
    }
    if (weakestMargin && weakestMargin.item.id !== bestMargin?.item.id) {
      lines.push(
        `• **Ponto de revisão imediata**: "${weakestMargin.item.titulo}" tem margem de **${weakestMargin.margemPct.toFixed(1)}%** (${formatBrl(weakestMargin.liquido)}). Revise comissão Clássico vs. Premium e custos de frete na aba Precificação.`
      );
    }
  }

  lines.push(
    '• **Próximo passo prático**: utilize **💰 Me Ajude a Precificar** para simular o preço ideal entre Mercado Livre, Shopee e Magalu com base no seu custo real.'
  );
  return lines.join('\n');
}

// =====================================================================
// CENTRAL DE RELATÓRIOS EXECUTIVOS: ML DESEMPENHO + UPSELLER SKU MAP
// =====================================================================

export type StoreReportCategoryId =
  | 'todos'
  | 'negocio'
  | 'envios'
  | 'concorrencia'
  | 'atendimento';

export interface MercadoLivrePerformanceRow {
  id: string;
  sheetRow?: number;
  usuario: string;
  idAnuncio: string;
  anuncio: string;
  statusAtual: string;
  variacao: string;
  sku: string;
  qualidadeAnuncio: string;
  visitasUnicas: number;
  quantidadeVendas: number;
  unidadesVendidas: number;
  vendasBrutasBrl: number;
  participacaoPct: number;
  conversaoVisitasVendasPct: number;
  totalOpinioes: number;
  opinioesRuins: number;
  opinioesBoas: number;
  categoria: string;
  logisticaTipo: 'FULL' | 'Normal';
  atualizadoEmBr: string;
}

export interface UpsellerSkuMapRow {
  id: string;
  sheetRow?: number;
  usuario: string;
  sku: string;
  mapeadoSkuAnuncio: string;
  variante: string;
  idAnuncio: string;
  idVariante: string;
  nomeDaLoja: string;
  marketplace: MarketplaceName;
  atualizado: string;
  atualizadoEmBr: string;
}

export interface CategoryCompositionEntry {
  categoria: string;
  vendasBrutasBrl: number;
  unidadesVendidas: number;
  quantidadeVendas: number;
  visitasUnicas: number;
  participacaoPct: number;
  ticketMedioBrl: number;
  conversaoMediaPct: number;
  qtdAnuncios: number;
  comportamentoCompra: string;
}

export interface ChampionPerformanceEntry {
  idAnuncio: string;
  sku: string;
  anuncio: string;
  variacao: string;
  statusAtual: string;
  qualidadeAnuncio: string;
  unidadesVendidas: number;
  quantidadeVendas: number;
  vendasBrutasBrl: number;
  visitasUnicas: number;
  conversaoVisitasVendasPct: number;
  participacaoPct: number;
  logisticaTipo: 'FULL' | 'Normal';
  isInativo: boolean;
  kitInfo: OfferKitDetection;
}

export interface MultichannelOpportunityEntry {
  sku: string;
  mapeadoSkuAnuncio: string;
  idAnuncio: string;
  titulo: string;
  categoria: string;
  lojasPresentes: string[];
  canaisPresentes: MarketplaceName[];
  canaisFaltantes: MarketplaceName[];
  unidadesVendidasRef: number;
  vendasBrutasRefBrl: number;
  estoqueAtualRef: number;
  potencialMensalBrl: number;
  prioridade: 'Alta' | 'Média' | 'Base';
  motivo: string;
}

export interface LogisticsBucketSummary {
  tipo: 'FULL' | 'Normal';
  qtdAnuncios: number;
  vendasBrutasBrl: number;
  unidadesVendidas: number;
  visitasUnicas: number;
  conversaoMediaPct: number;
  ticketMedioBrl: number;
  participacaoReceitaPct: number;
}

export interface LogisticsDelayAlert {
  idAnuncio: string;
  sku: string;
  anuncio: string;
  visitasUnicas: number;
  unidadesVendidas: number;
  conversaoPct: number;
  vendasBrutasBrl: number;
  motivoAlerta: string;
  acaoRecomendada: string;
}

export interface ProblemListingEntry {
  idAnuncio: string;
  sku: string;
  anuncio: string;
  statusAtual: string;
  qualidadeAnuncio: string;
  visitasUnicas: number;
  unidadesVendidas: number;
  vendasBrutasBrl: number;
  conversaoPct: number;
  totalOpinioes: number;
  opinioesRuins: number;
  opinioesBoas: number;
  taxaReclamacaoPct: number;
  problemas: Array<'visitas_sem_venda' | 'qualidade_basica' | 'opinioes_ruins'>;
  acaoRecomendada: string;
}

export interface StoreReportsExecutiveData {
  origemDados: DataOriginType;
  totalAnunciosMl: number;
  totalMapeamentosUpseller: number;
  faturamentoBrutoTotalBrl: number;
  unidadesVendidasTotais: number;
  visitasTotais: number;
  conversaoMediaGeralPct: number;
  composicaoCategorias: CategoryCompositionEntry[];
  maisVendidos: ChampionPerformanceEntry[];
  campeoesConversao: ChampionPerformanceEntry[];
  campeoesInativosAlert: ChampionPerformanceEntry[];
  oportunidadesMulticanal: MultichannelOpportunityEntry[];
  coberturaCanais: Array<{
    marketplace: MarketplaceName;
    skusMapeados: number;
    lojasCount: number;
  }>;
  desempenhoEnvios: {
    full: LogisticsBucketSummary;
    normal: LogisticsBucketSummary;
    diferencaConversaoPp: number;
    alertasAtrasoLogistica: LogisticsDelayAlert[];
  };
  anunciosProblemasSaude: {
    saudeGeralPct: number;
    visitasDesperdicadas: number;
    visitasSemVenda: ProblemListingEntry[];
    qualidadeBasica: ProblemListingEntry[];
    opinioesRuinsList: ProblemListingEntry[];
    todosComProblemas: ProblemListingEntry[];
  };
}

export function normalizeMlAdId(raw: unknown): string {
  const clean = String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/^#/, '')
    .replace(/\s+/g, '');
  if (!clean) return '';
  const mlbMatch = clean.match(/MLB[-_]*(\d{5,15})/);
  if (mlbMatch) return `MLB${mlbMatch[1]}`;
  return clean;
}

export function normalizeSkuKey(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, ' ');
}

function parseIntegerBr(raw: unknown, fallback = 0): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : fallback;
  }
  const clean = String(raw ?? '').trim().replace(/\s+/g, '');
  if (!clean || clean === '-' || clean === '—') return fallback;
  if (/^\d{1,3}(\.\d{3})+$/.test(clean)) {
    const intVal = Number(clean.replace(/\./g, ''));
    return Number.isFinite(intVal) ? Math.max(0, Math.round(intVal)) : fallback;
  }
  return Math.max(0, Math.round(parseNumeroBR(clean, fallback)));
}

function parseMlMoneyBr(raw: unknown, fallback = 0): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? Number(Math.max(0, raw).toFixed(2)) : fallback;
  }
  const clean = String(raw ?? '').trim();
  if (!clean || clean === '-' || clean === '—') return fallback;
  if (/^\d{1,3}(\.\d{3})+$/.test(clean.replace(/\s+/g, ''))) {
    const val = Number(clean.replace(/\./g, ''));
    return Number.isFinite(val) ? Number(Math.max(0, val).toFixed(2)) : fallback;
  }
  return Number(Math.max(0, parseNumeroBR(clean, fallback)).toFixed(2));
}

function parsePercentBrCell(raw: unknown, fallback = 0): number {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return fallback;
    if (raw > 0 && raw < 1) {
      // Caso venha decimal puro de planilha sem símbolo '%'
      return Number((raw * 100).toFixed(2));
    }
    return Number(raw.toFixed(2));
  }
  const str = String(raw ?? '').trim();
  if (!str || str === '-' || str === '—') return fallback;
  const n = parseNumeroBR(str, fallback);
  if (!Number.isFinite(n)) return fallback;
  return Number(Math.max(0, n).toFixed(2));
}

function inferMarketplaceFromUpsellerRow(
  idAnuncio: string,
  nomeDaLoja: string
): MarketplaceName {
  const idNorm = String(idAnuncio || '').trim().toUpperCase();
  const lojaNorm = normalizeHeaderKey(nomeDaLoja);
  if (
    idNorm.startsWith('MLB') ||
    lojaNorm.includes('mercado') ||
    lojaNorm.includes('_ml') ||
    lojaNorm === 'ml'
  ) {
    return 'Mercado Livre';
  }
  if (lojaNorm.includes('shopee') || lojaNorm.includes('shp')) {
    return 'Shopee';
  }
  if (
    lojaNorm.includes('magalu') ||
    lojaNorm.includes('magazine') ||
    lojaNorm.includes('luiza')
  ) {
    return 'Magalu';
  }
  if (/^\d{8,14}$/.test(idNorm)) {
    return 'Shopee';
  }
  return 'Mercado Livre';
}

export function findMlPerformanceHeaderRowIndex(matrix: unknown[][]): number {
  let bestRow = -1;
  let bestScore = 0;

  const limit = Math.min(matrix.length, 25);
  for (let r = 0; r < limit; r += 1) {
    const row = Array.isArray(matrix[r]) ? matrix[r] : [];
    const normCells = row.map((c) => normalizeHeaderKey(c));
    if (normCells.filter(Boolean).length < 4) continue;

    let score = 0;
    if (normCells.some((c) => c === 'id_do_anuncio' || c === 'id_anuncio')) score += 3;
    if (normCells.some((c) => c === 'anuncio' || c === 'titulo_do_anuncio' || c === 'titulo')) score += 2;
    if (normCells.some((c) => c.includes('status_atual') || c === 'status')) score += 2;
    if (normCells.some((c) => c.includes('qualidade_do_anuncio') || c.includes('qualidade'))) score += 2;
    if (normCells.some((c) => c.includes('visitas_unicas') || c === 'visitas')) score += 2;
    if (normCells.some((c) => c.includes('unidades_vendidas'))) score += 2;
    if (normCells.some((c) => c.includes('vendas_brutas'))) score += 3;
    if (normCells.some((c) => c.includes('participacao'))) score += 2;
    if (normCells.some((c) => c.includes('conversao_de_visitas') || c.includes('conversao'))) score += 2;
    if (normCells.some((c) => c.includes('opinioes_ruins') || c.includes('total_de_opinioes'))) score += 2;
    if (normCells.some((c) => c === 'sku')) score += 1;
    if (normCells.some((c) => c === 'variacao')) score += 1;

    if (score > bestScore) {
      bestScore = score;
      bestRow = r;
    }
  }

  return bestScore >= 6 ? bestRow : -1;
}

export function parseMercadoLivrePerformanceMatrix(
  matrix: unknown[][],
  usuario: string,
  atualizadoEmBr = ''
): MercadoLivrePerformanceRow[] {
  if (!Array.isArray(matrix) || matrix.length < 2) return [];

  const detectedHeaderRow = findMlPerformanceHeaderRowIndex(matrix);
  const headerIdx = detectedHeaderRow >= 0 ? detectedHeaderRow : 0;
  const rawHeaders = (matrix[headerIdx] || []).map((c) => String(c ?? '').trim());
  const normHeaders = rawHeaders.map((h) => normalizeHeaderKey(h));

  const idCol = findColumnIndexByAliases(normHeaders, [
    'id_do_anuncio',
    'id_anuncio',
    'mlb',
    'codigo_anuncio',
  ]);
  const anuncioCol = findColumnIndexByAliases(
    normHeaders,
    ['anuncio', 'titulo_do_anuncio', 'titulo', 'nome_do_anuncio', 'produto'],
    ['id', 'qualidade', 'status', 'sku']
  );
  const statusCol = findColumnIndexByAliases(normHeaders, ['status_atual', 'status', 'situacao']);
  const variacaoCol = findColumnIndexByAliases(
    normHeaders,
    ['variacao', 'variante', 'atributos'],
    ['id']
  );
  const skuCol = findColumnIndexByAliases(normHeaders, ['sku', 'codigo_sku']);
  const qualidadeCol = findColumnIndexByAliases(normHeaders, [
    'qualidade_do_anuncio',
    'qualidade_anuncio',
    'qualidade',
  ]);
  const visitasCol = findColumnIndexByAliases(
    normHeaders,
    ['visitas_unicas', 'visitas', 'visualizacoes'],
    ['conversao']
  );
  const qtdVendasCol = findColumnIndexByAliases(normHeaders, [
    'quantidade_de_vendas',
    'qtd_vendas',
    'vendas',
    'pedidos',
  ], ['unidades', 'brutas', 'conversao']);
  const unidadesCol = findColumnIndexByAliases(normHeaders, [
    'unidades_vendidas',
    'unidades',
    'itens_vendidos',
  ]);
  const vendasBrutasCol = findColumnIndexByAliases(normHeaders, [
    'vendas_brutas_brl',
    'vendas_brutas',
    'faturamento_bruto',
    'receita_bruta',
    'valor_bruto',
  ]);
  const participacaoCol = findColumnIndexByAliases(normHeaders, [
    'de_participacao',
    'participacao',
    'participacao_pct',
    'share',
  ]);
  const conversaoCol = findColumnIndexByAliases(normHeaders, [
    'conversao_de_visitas_em_vendas',
    'conversao_visitas_vendas',
    'taxa_de_conversao',
    'conversao',
  ]);
  const totalOpCol = findColumnIndexByAliases(normHeaders, [
    'total_de_opinioes',
    'total_opinioes',
    'opinioes',
    'avaliacoes',
  ]);
  const ruinsOpCol = findColumnIndexByAliases(normHeaders, [
    'opinioes_ruins',
    'avaliacoes_ruins',
    'negativas',
  ]);
  const boasOpCol = findColumnIndexByAliases(normHeaders, [
    'opinioes_boas',
    'avaliacoes_boas',
    'positivas',
  ]);
  const logisticaCol = findColumnIndexByAliases(normHeaders, [
    'tipo_de_logistica',
    'logistica',
    'forma_de_envio',
    'envio',
    'full',
  ]);
  const categoriaCol = findColumnIndexByAliases(normHeaders, ['categoria', 'departamento']);

  if (idCol < 0 && anuncioCol < 0) return [];

  const results: MercadoLivrePerformanceRow[] = [];
  const dataRows = matrix.slice(headerIdx + 1);

  dataRows.forEach((row, idx) => {
    if (!Array.isArray(row)) return;
    const cells = row.map((c) => String(c ?? '').trim());
    if (!cells.some(Boolean)) return;

    const idAnuncioRaw = idCol >= 0 ? cells[idCol] : '';
    const anuncioRaw = anuncioCol >= 0 ? cells[anuncioCol] : '';
    const skuRaw = skuCol >= 0 ? cells[skuCol] : '';

    const idAnuncio = normalizeMlAdId(idAnuncioRaw);
    const anuncio = anuncioRaw.replace(/\s+/g, ' ').trim();
    const firstNonEmptyNorm = normalizeHeaderKey(idAnuncio || anuncio);
    if (
      !anuncio &&
      !idAnuncio
    ) {
      return;
    }
    if (
      firstNonEmptyNorm === 'total' ||
      firstNonEmptyNorm === 'totais' ||
      firstNonEmptyNorm === 'subtotal' ||
      firstNonEmptyNorm === 'resumo'
    ) {
      return;
    }
    // Ignorar linhas de rodapé/aviso sem ID e sem título significativo
    if (!idAnuncio && anuncio.length < 4) return;

    const statusAtual = (statusCol >= 0 ? cells[statusCol] : '') || 'Ativo';
    const variacao = variacaoCol >= 0 ? cells[variacaoCol] : '';
    const sku = normalizeSkuKey(skuRaw);
    const qualidadeAnuncio = (qualidadeCol >= 0 ? cells[qualidadeCol] : '') || 'Satisfatória';

    const visitasUnicas = parseIntegerBr(
      visitasCol >= 0 ? row[visitasCol] : 0,
      0
    );
    const quantidadeVendas = parseIntegerBr(
      qtdVendasCol >= 0 ? row[qtdVendasCol] : 0,
      0
    );
    const unidadesVendidas = parseIntegerBr(
      unidadesCol >= 0 ? row[unidadesCol] : qtdVendasCol >= 0 ? row[qtdVendasCol] : 0,
      0
    );
    const vendasBrutasBrl = parseMlMoneyBr(
      vendasBrutasCol >= 0 ? row[vendasBrutasCol] : 0,
      0
    );
    const participacaoPct = parsePercentBrCell(
      participacaoCol >= 0 ? row[participacaoCol] : 0,
      0
    );
    let conversaoVisitasVendasPct = parsePercentBrCell(
      conversaoCol >= 0 ? row[conversaoCol] : 0,
      0
    );
    if (conversaoVisitasVendasPct === 0 && visitasUnicas > 0 && quantidadeVendas > 0) {
      conversaoVisitasVendasPct = Number(((quantidadeVendas / visitasUnicas) * 100).toFixed(2));
    }

    const totalOpinioes = parseIntegerBr(
      totalOpCol >= 0 ? row[totalOpCol] : 0,
      0
    );
    const opinioesRuins = parseIntegerBr(
      ruinsOpCol >= 0 ? row[ruinsOpCol] : 0,
      0
    );
    const opinioesBoas = parseIntegerBr(
      boasOpCol >= 0 ? row[boasOpCol] : 0,
      0
    );

    const logCell = logisticaCol >= 0 ? cells[logisticaCol].toLowerCase() : '';
    const isFull =
      logCell.includes('full') ||
      logCell === 'sim' ||
      logCell === 'true' ||
      /\bfull\b/i.test(anuncio);

    const catExplicit = categoriaCol >= 0 ? cells[categoriaCol] : '';
    const inferredCat = identifyBrazilProductCategoryAndWeight(anuncio || sku, '').categoria;
    const categoria = catExplicit || inferredCat;

    const titleFinal = anuncio || (sku ? `SKU ${sku}` : idAnuncio);
    const uniqueKey = `${idAnuncio || 'NOID'}-${sku || 'NOSKU'}-${idx + 1}`;

    results.push({
      id: `mlperf-${uniqueKey}`,
      usuario,
      idAnuncio: idAnuncio || `ML-${idx + 1}`,
      anuncio: titleFinal,
      statusAtual,
      variacao,
      sku,
      qualidadeAnuncio,
      visitasUnicas,
      quantidadeVendas,
      unidadesVendidas,
      vendasBrutasBrl,
      participacaoPct,
      conversaoVisitasVendasPct,
      totalOpinioes: Math.max(totalOpinioes, opinioesRuins + opinioesBoas),
      opinioesRuins,
      opinioesBoas,
      categoria,
      logisticaTipo: isFull ? 'FULL' : 'Normal',
      atualizadoEmBr,
    });
  });

  return results;
}

export function parseMercadoLivrePerformanceCsvText(
  rawText: string,
  usuario: string,
  atualizadoEmBr = ''
): MercadoLivrePerformanceRow[] {
  const matrix = splitDelimitedTextToMatrix(rawText);
  return parseMercadoLivrePerformanceMatrix(matrix, usuario, atualizadoEmBr);
}

export function findUpsellerHeaderRowIndex(matrix: unknown[][]): number {
  let bestRow = -1;
  let bestScore = 0;

  const limit = Math.min(matrix.length, 15);
  for (let r = 0; r < limit; r += 1) {
    const row = Array.isArray(matrix[r]) ? matrix[r] : [];
    const normCells = row.map((c) => normalizeHeaderKey(c));
    if (normCells.filter(Boolean).length < 3) continue;

    let score = 0;
    if (normCells.some((c) => c === 'sku')) score += 3;
    if (normCells.some((c) => c.includes('mapeado_sku'))) score += 3;
    if (normCells.some((c) => c === 'variante' || c === 'variacao')) score += 2;
    if (normCells.some((c) => c === 'id_do_anuncio' || c === 'id_anuncio')) score += 3;
    if (normCells.some((c) => c === 'id_da_variante' || c === 'id_variante')) score += 2;
    if (normCells.some((c) => c.includes('nome_da_loja') || c === 'loja')) score += 2;
    if (normCells.some((c) => c === 'atualizado' || c === 'data_atualizacao')) score += 1;

    if (score > bestScore) {
      bestScore = score;
      bestRow = r;
    }
  }

  return bestScore >= 6 ? bestRow : -1;
}

export function parseUpsellerSkuMapMatrix(
  matrix: unknown[][],
  usuario: string,
  atualizadoEmBr = ''
): UpsellerSkuMapRow[] {
  if (!Array.isArray(matrix) || matrix.length < 2) return [];

  const detectedIdx = findUpsellerHeaderRowIndex(matrix);
  const headerIdx = detectedIdx >= 0 ? detectedIdx : 0;
  const rawHeaders = (matrix[headerIdx] || []).map((c) => String(c ?? '').trim());
  const normHeaders = rawHeaders.map((h) => normalizeHeaderKey(h));

  const skuCol = findColumnIndexByAliases(
    normHeaders,
    ['sku', 'sku_mestre', 'sku_interno'],
    ['mapeado', 'anuncio']
  );
  const mappedSkuCol = findColumnIndexByAliases(normHeaders, [
    'mapeado_sku_do_anuncio',
    'mapeado_sku',
    'sku_do_anuncio',
    'sku_anuncio',
  ]);
  const varianteCol = findColumnIndexByAliases(
    normHeaders,
    ['variante', 'variacao'],
    ['id']
  );
  const idAnuncioCol = findColumnIndexByAliases(normHeaders, [
    'id_do_anuncio',
    'id_anuncio',
    'item_id',
  ]);
  const idVarianteCol = findColumnIndexByAliases(normHeaders, [
    'id_da_variante',
    'id_variante',
    'variation_id',
  ]);
  const lojaCol = findColumnIndexByAliases(normHeaders, [
    'nome_da_loja',
    'loja',
    'conta',
  ]);
  const atualizadoCol = findColumnIndexByAliases(normHeaders, [
    'atualizado',
    'atualizado_em',
    'ultima_atualizacao',
  ]);

  if (skuCol < 0 && mappedSkuCol < 0 && idAnuncioCol < 0) return [];

  const rows: UpsellerSkuMapRow[] = [];
  matrix.slice(headerIdx + 1).forEach((row, idx) => {
    if (!Array.isArray(row)) return;
    const cells = row.map((c) => String(c ?? '').trim());
    if (!cells.some(Boolean)) return;

    const sku = normalizeSkuKey(skuCol >= 0 ? cells[skuCol] : '');
    const mapeadoSkuAnuncio = normalizeSkuKey(
      mappedSkuCol >= 0 ? cells[mappedSkuCol] : ''
    );
    const idAnuncio = normalizeMlAdId(idAnuncioCol >= 0 ? cells[idAnuncioCol] : '');
    const variante = varianteCol >= 0 ? cells[varianteCol] : '';
    const idVariante = idVarianteCol >= 0 ? cells[idVarianteCol] : '';
    const nomeDaLoja = (lojaCol >= 0 ? cells[lojaCol] : '') || 'Loja Principal';
    const atualizado = atualizadoCol >= 0 ? cells[atualizadoCol] : '';

    if (!sku && !mapeadoSkuAnuncio && !idAnuncio) return;

    const marketplace = inferMarketplaceFromUpsellerRow(idAnuncio, nomeDaLoja);

    rows.push({
      id: `upmap-${sku || mapeadoSkuAnuncio || 'SKU'}-${idAnuncio || idx + 1}-${idx + 1}`,
      usuario,
      sku: sku || mapeadoSkuAnuncio,
      mapeadoSkuAnuncio: mapeadoSkuAnuncio || sku,
      variante,
      idAnuncio,
      idVariante,
      nomeDaLoja,
      marketplace,
      atualizado,
      atualizadoEmBr,
    });
  });

  return rows;
}

export function parseUpsellerSkuMapCsvText(
  rawText: string,
  usuario: string,
  atualizadoEmBr = ''
): UpsellerSkuMapRow[] {
  const matrix = splitDelimitedTextToMatrix(rawText);
  return parseUpsellerSkuMapMatrix(matrix, usuario, atualizadoEmBr);
}

export function buildStoreReportsExecutiveData(params: {
  mlPerformance: MercadoLivrePerformanceRow[];
  upsellerSkuMap: UpsellerSkuMapRow[];
  inventoryItems: InventoryCostItem[];
  listings: MonitoredListing[];
  catalogAudits: CatalogAuditBreakdown[];
}): StoreReportsExecutiveData {
  const {
    mlPerformance,
    upsellerSkuMap,
    inventoryItems,
    listings,
    catalogAudits,
  } = params;

  const myListings = listings.filter((l) => l.tipo === 'Meu Anuncio');
  const fullListingIds = new Set<string>();
  for (const l of listings) {
    if (l.full) {
      const mlb = extractMlbItemIdFromUrl(l.url);
      if (mlb) fullListingIds.add(mlb);
    }
  }
  for (const cat of catalogAudits) {
    for (const it of cat.itens) {
      if (it.full) {
        const mlb = normalizeMlAdId(it.idAnuncio) || extractMlbItemIdFromUrl(it.url);
        if (mlb) fullListingIds.add(mlb);
      }
    }
  }

  const upsellerByAdId = new Map<string, UpsellerSkuMapRow[]>();
  const upsellerBySku = new Map<string, UpsellerSkuMapRow[]>();
  for (const mapRow of upsellerSkuMap) {
    const adId = normalizeMlAdId(mapRow.idAnuncio);
    if (adId) {
      const arr = upsellerByAdId.get(adId) || [];
      arr.push(mapRow);
      upsellerByAdId.set(adId, arr);
    }
    const skuKey = normalizeSkuKey(mapRow.sku);
    if (skuKey) {
      const arr = upsellerBySku.get(skuKey) || [];
      arr.push(mapRow);
      upsellerBySku.set(skuKey, arr);
    }
    const mappedKey = normalizeSkuKey(mapRow.mapeadoSkuAnuncio);
    if (mappedKey && mappedKey !== skuKey) {
      const arr = upsellerBySku.get(mappedKey) || [];
      arr.push(mapRow);
      upsellerBySku.set(mappedKey, arr);
    }
  }

  // Enriquecer linhas do ML com SKU do UpSeller (quando faltante) e status FULL de anúncios monitorados
  const enrichedMlRows: MercadoLivrePerformanceRow[] =
    mlPerformance.length > 0
      ? mlPerformance.map((row) => {
          const adNorm = normalizeMlAdId(row.idAnuncio);
          const upMatches = adNorm ? upsellerByAdId.get(adNorm) : undefined;
          const resolvedSku =
            row.sku || upMatches?.[0]?.sku || upMatches?.[0]?.mapeadoSkuAnuncio || '';
          const resolvedLogistica: 'FULL' | 'Normal' =
            row.logisticaTipo === 'FULL' || (adNorm && fullListingIds.has(adNorm))
              ? 'FULL'
              : 'Normal';
          const resolvedCat =
            row.categoria ||
            identifyBrazilProductCategoryAndWeight(row.anuncio, '').categoria;
          return {
            ...row,
            sku: resolvedSku,
            logisticaTipo: resolvedLogistica,
            categoria: resolvedCat,
          };
        })
      : myListings.map((l, idx) => {
          const mlb = extractMlbItemIdFromUrl(l.url) || `MON-${idx + 1}`;
          const unidades30 = Math.max(0, l.vendas30d || l.vendasHoje * 30);
          const fat = Number((unidades30 * Math.max(0, l.preco)).toFixed(2));
          const visitasEst = Math.max(unidades30 * 18, l.vendasHoje > 0 ? 120 : 40);
          const conv = visitasEst > 0 ? Number(((unidades30 / visitasEst) * 100).toFixed(2)) : 0;
          const cat = l.categoria || identifyBrazilProductCategoryAndWeight(l.titulo, l.url).categoria;
          return {
            id: `monperf-${l.id}`,
            usuario: '',
            idAnuncio: mlb,
            anuncio: l.titulo,
            statusAtual: l.estoqueAtual > 0 ? 'Ativo' : 'Inativo',
            variacao: '',
            sku: '',
            qualidadeAnuncio: (l.qtdFotos ?? 0) >= 6 ? 'Profissional' : 'Satisfatória',
            visitasUnicas: visitasEst,
            quantidadeVendas: unidades30,
            unidadesVendidas: unidades30,
            vendasBrutasBrl: fat,
            participacaoPct: 0,
            conversaoVisitasVendasPct: conv,
            totalOpinioes: l.nota > 0 ? 10 : 0,
            opinioesRuins: l.nota > 0 && l.nota < 4.2 ? 2 : 0,
            opinioesBoas: l.nota >= 4.2 ? 8 : 5,
            categoria: cat,
            logisticaTipo: l.full ? 'FULL' : 'Normal',
            atualizadoEmBr: '',
          };
        });

  const faturamentoBrutoTotalBrl = Number(
    enrichedMlRows.reduce((acc, r) => acc + r.vendasBrutasBrl, 0).toFixed(2)
  );
  const unidadesVendidasTotais = enrichedMlRows.reduce(
    (acc, r) => acc + r.unidadesVendidas,
    0
  );
  const visitasTotais = enrichedMlRows.reduce((acc, r) => acc + r.visitasUnicas, 0);
  const pedidosTotais = enrichedMlRows.reduce(
    (acc, r) => acc + Math.max(r.quantidadeVendas, r.unidadesVendidas),
    0
  );
  const conversaoMediaGeralPct =
    visitasTotais > 0 ? Number(((pedidosTotais / visitasTotais) * 100).toFixed(2)) : 0;

  // 1) Composição de Vendas por Categorias
  const catMap = new Map<
    string,
    {
      vendasBrutasBrl: number;
      unidadesVendidas: number;
      quantidadeVendas: number;
      visitasUnicas: number;
      qtdAnuncios: number;
    }
  >();
  for (const row of enrichedMlRows) {
    const cat = row.categoria || 'Geral & Variedades';
    const cur = catMap.get(cat) || {
      vendasBrutasBrl: 0,
      unidadesVendidas: 0,
      quantidadeVendas: 0,
      visitasUnicas: 0,
      qtdAnuncios: 0,
    };
    cur.vendasBrutasBrl += row.vendasBrutasBrl;
    cur.unidadesVendidas += row.unidadesVendidas;
    cur.quantidadeVendas += row.quantidadeVendas;
    cur.visitasUnicas += row.visitasUnicas;
    cur.qtdAnuncios += 1;
    catMap.set(cat, cur);
  }

  const composicaoCategorias: CategoryCompositionEntry[] = Array.from(catMap.entries())
    .map(([categoria, agg]) => {
      const share =
        faturamentoBrutoTotalBrl > 0
          ? Number(((agg.vendasBrutasBrl / faturamentoBrutoTotalBrl) * 100).toFixed(1))
          : 0;
      const ticket =
        agg.unidadesVendidas > 0
          ? Number((agg.vendasBrutasBrl / agg.unidadesVendidas).toFixed(2))
          : 0;
      const conv =
        agg.visitasUnicas > 0
          ? Number(((Math.max(agg.quantidadeVendas, agg.unidadesVendidas) / agg.visitasUnicas) * 100).toFixed(2))
          : 0;

      let comportamentoCompra = 'Demanda equilibrada';
      if (conv >= 4 && agg.unidadesVendidas >= 10) {
        comportamentoCompra = 'Compra rápida e recorrente — escala imediata em Ads/FULL';
      } else if (ticket >= 250 && conv < 2.5) {
        comportamentoCompra = 'Compra comparativa de ticket alto — exige prova visual e frete rápido';
      } else if (agg.visitasUnicas >= 100 && conv < 1.5) {
        comportamentoCompra = 'Alto tráfego com baixa conversão — revisar preço e kit';
      } else if (agg.unidadesVendidas > 0) {
        comportamentoCompra = 'Giro constante — ideal para combos de 2+ unidades';
      }

      return {
        categoria,
        vendasBrutasBrl: Number(agg.vendasBrutasBrl.toFixed(2)),
        unidadesVendidas: agg.unidadesVendidas,
        quantidadeVendas: agg.quantidadeVendas,
        visitasUnicas: agg.visitasUnicas,
        participacaoPct: share,
        ticketMedioBrl: ticket,
        conversaoMediaPct: conv,
        qtdAnuncios: agg.qtdAnuncios,
        comportamentoCompra,
      };
    })
    .sort((a, b) => b.vendasBrutasBrl - a.vendasBrutasBrl || b.unidadesVendidas - a.unidadesVendidas);

  // 2) Mais Vendidos & Campeões de Conversão (+ alerta se Inativo)
  const championEntries: ChampionPerformanceEntry[] = enrichedMlRows.map((row) => {
    const unitPrice =
      row.unidadesVendidas > 0 ? row.vendasBrutasBrl / row.unidadesVendidas : 0;
    const isInativo = /inativ|pausad|sem estoque|finalizad|suspens/i.test(
      row.statusAtual
    );
    const shareComputed =
      row.participacaoPct > 0
        ? row.participacaoPct
        : faturamentoBrutoTotalBrl > 0
          ? Number(((row.vendasBrutasBrl / faturamentoBrutoTotalBrl) * 100).toFixed(1))
          : 0;

    return {
      idAnuncio: row.idAnuncio,
      sku: row.sku,
      anuncio: row.anuncio,
      variacao: row.variacao,
      statusAtual: row.statusAtual,
      qualidadeAnuncio: row.qualidadeAnuncio,
      unidadesVendidas: row.unidadesVendidas,
      quantidadeVendas: row.quantidadeVendas,
      vendasBrutasBrl: row.vendasBrutasBrl,
      visitasUnicas: row.visitasUnicas,
      conversaoVisitasVendasPct: row.conversaoVisitasVendasPct,
      participacaoPct: shareComputed,
      logisticaTipo: row.logisticaTipo,
      isInativo,
      kitInfo: detectOfferKitVsUnit(row.anuncio, row.variacao, unitPrice),
    };
  });

  const maisVendidos = [...championEntries]
    .filter((c) => c.unidadesVendidas > 0 || c.vendasBrutasBrl > 0)
    .sort((a, b) => b.vendasBrutasBrl - a.vendasBrutasBrl || b.unidadesVendidas - a.unidadesVendidas)
    .slice(0, 12);

  const campeoesConversao = [...championEntries]
    .filter((c) => c.visitasUnicas >= 5 && c.unidadesVendidas > 0)
    .sort(
      (a, b) =>
        b.conversaoVisitasVendasPct - a.conversaoVisitasVendasPct ||
        b.unidadesVendidas - a.unidadesVendidas
    )
    .slice(0, 12);

  const campeoesInativosAlert = championEntries
    .filter(
      (c) =>
        c.isInativo &&
        (c.unidadesVendidas > 0 ||
          c.vendasBrutasBrl > 0 ||
          c.participacaoPct >= 2 ||
          c.conversaoVisitasVendasPct >= 2.5)
    )
    .sort((a, b) => b.vendasBrutasBrl - a.vendasBrutasBrl || b.conversaoVisitasVendasPct - a.conversaoVisitasVendasPct);

  // 3) Oportunidades Multicanal (Cruzando UpSeller + ML Desempenho + Estoque_Custos + Anúncios Monitorados)
  const ALL_TARGET_CHANNELS: MarketplaceName[] = [
    'Mercado Livre',
    'Shopee',
    'Magalu',
  ];

  interface MultiSkuAccumulator {
    sku: string;
    mapeadoSkuAnuncio: string;
    idAnuncio: string;
    titulo: string;
    categoria: string;
    lojas: Set<string>;
    canais: Set<MarketplaceName>;
    unidadesVendidasRef: number;
    vendasBrutasRefBrl: number;
    estoqueAtualRef: number;
  }

  const skuGroupMap = new Map<string, MultiSkuAccumulator>();
  const ensureSkuAcc = (key: string, init: Partial<MultiSkuAccumulator>): MultiSkuAccumulator => {
    const existing = skuGroupMap.get(key);
    if (existing) return existing;
    const created: MultiSkuAccumulator = {
      sku: init.sku || key,
      mapeadoSkuAnuncio: init.mapeadoSkuAnuncio || init.sku || key,
      idAnuncio: init.idAnuncio || '',
      titulo: init.titulo || `SKU ${key}`,
      categoria: init.categoria || 'Geral & Variedades',
      lojas: new Set<string>(),
      canais: new Set<MarketplaceName>(),
      unidadesVendidasRef: 0,
      vendasBrutasRefBrl: 0,
      estoqueAtualRef: 0,
    };
    skuGroupMap.set(key, created);
    return created;
  };

  for (const up of upsellerSkuMap) {
    const skuKey = normalizeSkuKey(up.sku || up.mapeadoSkuAnuncio || up.idAnuncio);
    if (!skuKey) continue;
    const acc = ensureSkuAcc(skuKey, {
      sku: up.sku || skuKey,
      mapeadoSkuAnuncio: up.mapeadoSkuAnuncio || up.sku,
      idAnuncio: up.idAnuncio,
      titulo: up.variante ? `${up.sku} (${up.variante})` : `SKU ${up.sku}`,
    });
    if (!acc.idAnuncio && up.idAnuncio) acc.idAnuncio = up.idAnuncio;
    if (up.nomeDaLoja) acc.lojas.add(up.nomeDaLoja);
    if (ALL_TARGET_CHANNELS.includes(up.marketplace)) {
      acc.canais.add(up.marketplace);
    }
  }

  for (const ml of enrichedMlRows) {
    const adId = normalizeMlAdId(ml.idAnuncio);
    const matchedUpseller: UpsellerSkuMapRow | undefined =
      (adId ? upsellerByAdId.get(adId)?.[0] : undefined) ||
      (ml.sku ? upsellerBySku.get(normalizeSkuKey(ml.sku))?.[0] : undefined);
    const key = normalizeSkuKey(
      matchedUpseller?.sku || ml.sku || adId || ml.anuncio.slice(0, 32)
    );
    if (!key) continue;
    const acc = ensureSkuAcc(key, {
      sku: matchedUpseller?.sku || ml.sku || adId,
      mapeadoSkuAnuncio: matchedUpseller?.mapeadoSkuAnuncio || ml.sku || adId,
      idAnuncio: ml.idAnuncio,
      titulo: ml.anuncio,
      categoria: ml.categoria,
    });
    if (ml.anuncio && (acc.titulo.startsWith('SKU ') || ml.anuncio.length > acc.titulo.length)) {
      acc.titulo = ml.anuncio;
    }
    if (ml.categoria) acc.categoria = ml.categoria;
    if (!acc.idAnuncio) acc.idAnuncio = ml.idAnuncio;
    acc.canais.add('Mercado Livre');
    acc.unidadesVendidasRef += ml.unidadesVendidas;
    acc.vendasBrutasRefBrl += ml.vendasBrutasBrl;
  }

  for (const inv of inventoryItems) {
    const key = normalizeSkuKey(inv.sku || inv.titulo.slice(0, 32));
    if (!key) continue;
    const existing = skuGroupMap.get(key);
    if (existing) {
      if (existing.titulo.startsWith('SKU ') && inv.titulo) {
        existing.titulo = inv.titulo;
      }
      existing.estoqueAtualRef = Math.max(existing.estoqueAtualRef, inv.estoqueAtual);
      if (inv.precoVendaAtual > 0 && existing.vendasBrutasRefBrl === 0) {
        existing.vendasBrutasRefBrl = Number(
          (inv.precoVendaAtual * Math.min(inv.estoqueAtual, 10)).toFixed(2)
        );
      }
    } else if (inv.estoqueAtual > 0) {
      const acc = ensureSkuAcc(key, {
        sku: inv.sku,
        mapeadoSkuAnuncio: inv.sku,
        titulo: inv.titulo,
        categoria: inv.categoria,
      });
      acc.estoqueAtualRef = inv.estoqueAtual;
      if (inv.marketplace && ALL_TARGET_CHANNELS.includes(inv.marketplace) && inv.url) {
        acc.canais.add(inv.marketplace);
      }
      if (inv.precoVendaAtual > 0) {
        acc.vendasBrutasRefBrl = Number(
          (inv.precoVendaAtual * Math.min(inv.estoqueAtual, 8)).toFixed(2)
        );
      } else if (inv.custoCompra > 0) {
        acc.vendasBrutasRefBrl = Number(
          (inv.custoCompra * 2.1 * Math.min(inv.estoqueAtual, 8)).toFixed(2)
        );
      }
    }
  }

  const oportunidadesMulticanal: MultichannelOpportunityEntry[] = Array.from(
    skuGroupMap.values()
  )
    .map((acc) => {
      const canaisPresentes = Array.from(acc.canais);
      const canaisFaltantes = ALL_TARGET_CHANNELS.filter((c) => !acc.canais.has(c));
      if (canaisFaltantes.length === 0) return null;

      const baseMensal =
        acc.vendasBrutasRefBrl > 0
          ? acc.vendasBrutasRefBrl
          : acc.estoqueAtualRef > 0
            ? acc.estoqueAtualRef * 45
            : 0;
      const fatorPorCanal = canaisPresentes.length > 0 ? 0.38 : 0.65;
      const potencialMensalBrl = Number(
        (baseMensal * fatorPorCanal * canaisFaltantes.length).toFixed(2)
      );

      const prioridade: MultichannelOpportunityEntry['prioridade'] =
        acc.unidadesVendidasRef >= 5 || acc.vendasBrutasRefBrl >= 400
          ? 'Alta'
          : acc.unidadesVendidasRef > 0 || acc.estoqueAtualRef >= 5
            ? 'Média'
            : 'Base';

      const motivo =
        canaisPresentes.length === 0
          ? `SKU parado no estoque (${acc.estoqueAtualRef} un.) sem vínculo ativo nos canais BR.`
          : `Já possui validação em ${canaisPresentes.join(' + ')} (${acc.unidadesVendidasRef} un. vendidas), mas ainda não opera em ${canaisFaltantes.join(' e ')}.`;

      return {
        sku: acc.sku,
        mapeadoSkuAnuncio: acc.mapeadoSkuAnuncio,
        idAnuncio: acc.idAnuncio,
        titulo: acc.titulo,
        categoria: acc.categoria,
        lojasPresentes: Array.from(acc.lojas),
        canaisPresentes,
        canaisFaltantes,
        unidadesVendidasRef: acc.unidadesVendidasRef,
        vendasBrutasRefBrl: Number(acc.vendasBrutasRefBrl.toFixed(2)),
        estoqueAtualRef: acc.estoqueAtualRef,
        potencialMensalBrl,
        prioridade,
        motivo,
      } satisfies MultichannelOpportunityEntry;
    })
    .filter((x): x is MultichannelOpportunityEntry => Boolean(x))
    .sort(
      (a, b) =>
        b.vendasBrutasRefBrl - a.vendasBrutasRefBrl ||
        b.unidadesVendidasRef - a.unidadesVendidasRef ||
        b.potencialMensalBrl - a.potencialMensalBrl
    )
    .slice(0, 25);

  const coberturaCanais = ALL_TARGET_CHANNELS.map((mkt) => {
    const matchedUps = upsellerSkuMap.filter((u) => u.marketplace === mkt);
    const skus = new Set<string>(matchedUps.map((u) => normalizeSkuKey(u.sku || u.idAnuncio)));
    const lojas = new Set<string>(matchedUps.map((u) => u.nomeDaLoja).filter(Boolean));
    if (mkt === 'Mercado Livre') {
      for (const ml of enrichedMlRows) {
        skus.add(normalizeSkuKey(ml.sku || ml.idAnuncio));
      }
    }
    return {
      marketplace: mkt,
      skusMapeados: skus.size,
      lojasCount: Math.max(lojas.size, mkt === 'Mercado Livre' && enrichedMlRows.length > 0 ? 1 : 0),
    };
  });

  // 4) Desempenho em Envios & Logística (FULL vs Normal + Alertas de atraso)
  const calcLogisticsBucket = (tipo: 'FULL' | 'Normal'): LogisticsBucketSummary => {
    const rows = enrichedMlRows.filter((r) => r.logisticaTipo === tipo);
    const vendasBrutasBrl = Number(
      rows.reduce((acc, r) => acc + r.vendasBrutasBrl, 0).toFixed(2)
    );
    const unidadesVendidas = rows.reduce((acc, r) => acc + r.unidadesVendidas, 0);
    const visitasUnicas = rows.reduce((acc, r) => acc + r.visitasUnicas, 0);
    const pedidos = rows.reduce(
      (acc, r) => acc + Math.max(r.quantidadeVendas, r.unidadesVendidas),
      0
    );
    const conversaoMediaPct =
      visitasUnicas > 0 ? Number(((pedidos / visitasUnicas) * 100).toFixed(2)) : 0;
    const ticketMedioBrl =
      unidadesVendidas > 0 ? Number((vendasBrutasBrl / unidadesVendidas).toFixed(2)) : 0;
    const participacaoReceitaPct =
      faturamentoBrutoTotalBrl > 0
        ? Number(((vendasBrutasBrl / faturamentoBrutoTotalBrl) * 100).toFixed(1))
        : 0;
    return {
      tipo,
      qtdAnuncios: rows.length,
      vendasBrutasBrl,
      unidadesVendidas,
      visitasUnicas,
      conversaoMediaPct,
      ticketMedioBrl,
      participacaoReceitaPct,
    };
  };

  const fullBucket = calcLogisticsBucket('FULL');
  const normalBucket = calcLogisticsBucket('Normal');
  const diferencaConversaoPp = Number(
    (fullBucket.conversaoMediaPct - normalBucket.conversaoMediaPct).toFixed(2)
  );

  const alertasAtrasoLogistica: LogisticsDelayAlert[] = enrichedMlRows
    .filter((r) => {
      const isNormalHighTraffic =
        r.logisticaTipo === 'Normal' &&
        (r.visitasUnicas >= 40 || r.unidadesVendidas >= 5) &&
        r.conversaoVisitasVendasPct < Math.max(1.8, fullBucket.conversaoMediaPct * 0.85);
      const hasDeliveryNegative = r.opinioesRuins > 0;
      return isNormalHighTraffic || hasDeliveryNegative;
    })
    .map((r) => {
      const isNormalBottleneck = r.logisticaTipo === 'Normal';
      return {
        idAnuncio: r.idAnuncio,
        sku: r.sku,
        anuncio: r.anuncio,
        visitasUnicas: r.visitasUnicas,
        unidadesVendidas: r.unidadesVendidas,
        conversaoPct: r.conversaoVisitasVendasPct,
        vendasBrutasBrl: r.vendasBrutasBrl,
        motivoAlerta: isNormalBottleneck
          ? `Envio Normal com ${r.visitasUnicas} visitas e conversão de ${r.conversaoVisitasVendasPct.toFixed(1)}% (prazo de entrega menos competitivo frente ao FULL).`
          : `Anúncio com ${r.opinioesRuins} opinião(ões) ruim(ns) — risco de atraso ou divergência na entrega afetando reputação.`,
        acaoRecomendada: isNormalBottleneck
          ? 'Enviar lote inicial para o FULL ou ativar Flex/Coleta no mesmo dia.'
          : 'Auditar embalagem, prazo de postagem e descrição para eliminar reclamações pós-venda.',
      };
    })
    .sort((a, b) => b.visitasUnicas - a.visitasUnicas)
    .slice(0, 12);

  // 5) Anúncios com Problemas & Saúde (Visitas sem venda, Qualidade Básica, Opiniões ruins)
  const problemMap = new Map<string, ProblemListingEntry>();
  let visitasDesperdicadas = 0;

  for (const r of enrichedMlRows) {
    const probs: ProblemListingEntry['problemas'] = [];
    const hasZeroSaleVisits =
      r.visitasUnicas > 0 && r.unidadesVendidas === 0 && r.quantidadeVendas === 0;
    const isBasicQuality = /b[aá]sic|incomplet|ruim|baix/i.test(r.qualidadeAnuncio);
    const hasBadReviews = r.opinioesRuins > 0;

    if (hasZeroSaleVisits) {
      probs.push('visitas_sem_venda');
      visitasDesperdicadas += r.visitasUnicas;
    }
    if (isBasicQuality) probs.push('qualidade_basica');
    if (hasBadReviews) probs.push('opinioes_ruins');

    if (probs.length === 0) continue;

    const taxaReclamacaoPct =
      r.totalOpinioes > 0
        ? Number(((r.opinioesRuins / r.totalOpinioes) * 100).toFixed(1))
        : 0;

    let acaoRecomendada = 'Revisar ficha técnica e fotos no Resgate por Link.';
    if (probs.includes('opinioes_ruins') && probs.includes('visitas_sem_venda')) {
      acaoRecomendada =
        'Urgente: corrigir motivo das opiniões ruins na descrição e reestruturar preço/fotos antes de perder mais tráfego.';
    } else if (probs.includes('visitas_sem_venda')) {
      acaoRecomendada = `Atraiu ${r.visitasUnicas} visitas sem converter — auditar preço vs concorrentes e melhorar 3 primeiras fotos.`;
    } else if (probs.includes('qualidade_basica')) {
      acaoRecomendada =
        'Preencher 100% da ficha técnica, EAN e subir para 7+ imagens para sair da qualidade Básica.';
    } else if (probs.includes('opinioes_ruins')) {
      acaoRecomendada = `Responder/tratar causas das ${r.opinioesRuins} avaliações negativas para proteger conversão.`;
    }

    problemMap.set(r.id, {
      idAnuncio: r.idAnuncio,
      sku: r.sku,
      anuncio: r.anuncio,
      statusAtual: r.statusAtual,
      qualidadeAnuncio: r.qualidadeAnuncio,
      visitasUnicas: r.visitasUnicas,
      unidadesVendidas: r.unidadesVendidas,
      vendasBrutasBrl: r.vendasBrutasBrl,
      conversaoPct: r.conversaoVisitasVendasPct,
      totalOpinioes: r.totalOpinioes,
      opinioesRuins: r.opinioesRuins,
      opinioesBoas: r.opinioesBoas,
      taxaReclamacaoPct,
      problemas: probs,
      acaoRecomendada,
    });
  }

  const todosComProblemas = Array.from(problemMap.values());
  const visitasSemVenda = todosComProblemas
    .filter((p) => p.problemas.includes('visitas_sem_venda'))
    .sort((a, b) => b.visitasUnicas - a.visitasUnicas);
  const qualidadeBasica = todosComProblemas
    .filter((p) => p.problemas.includes('qualidade_basica'))
    .sort((a, b) => b.visitasUnicas - a.visitasUnicas);
  const opinioesRuinsList = todosComProblemas
    .filter((p) => p.problemas.includes('opinioes_ruins'))
    .sort((a, b) => b.opinioesRuins - a.opinioesRuins || b.taxaReclamacaoPct - a.taxaReclamacaoPct);

  const saudeGeralPct =
    enrichedMlRows.length > 0
      ? Number(
          Math.max(
            0,
            ((enrichedMlRows.length - todosComProblemas.length) / enrichedMlRows.length) * 100
          ).toFixed(1)
        )
      : 100;

  return {
    origemDados: mlPerformance.length > 0 ? 'leitura_direta' : 'estimativa',
    totalAnunciosMl: mlPerformance.length,
    totalMapeamentosUpseller: upsellerSkuMap.length,
    faturamentoBrutoTotalBrl,
    unidadesVendidasTotais,
    visitasTotais,
    conversaoMediaGeralPct,
    composicaoCategorias,
    maisVendidos,
    campeoesConversao,
    campeoesInativosAlert,
    oportunidadesMulticanal,
    coberturaCanais,
    desempenhoEnvios: {
      full: fullBucket,
      normal: normalBucket,
      diferencaConversaoPp,
      alertasAtrasoLogistica,
    },
    anunciosProblemasSaude: {
      saudeGeralPct,
      visitasDesperdicadas,
      visitasSemVenda,
      qualidadeBasica,
      opinioesRuinsList,
      todosComProblemas,
    },
  };
}

export interface MlItemAttributeInput {
  id?: string | null;
  name?: string | null;
  value_id?: string | null;
  value_name?: string | null;
  value_struct?: {
    number?: number | string | null;
    unit?: string | null;
  } | null;
  values?: Array<{
    id?: string | null;
    name?: string | null;
    struct?: {
      number?: number | string | null;
      unit?: string | null;
    } | null;
  }> | null;
}

export interface MlExtensionRawItemInput {
  id?: string | null;
  title?: string | null;
  permalink?: string | null;
  status?: string | null;
  seller_id?: string | number | null;
  category_id?: string | null;
  price?: number | string | null;
  available_quantity?: number | string | null;
  sold_quantity?: number | string | null;
  listing_type_id?: string | null;
  pictures?: Array<{
    id?: string | null;
    url?: string | null;
    secure_url?: string | null;
  }> | null;
  thumbnail?: string | null;
  secure_thumbnail?: string | null;
  catalog_listing?: boolean | null;
  catalog_product_id?: string | null;
  seller_custom_field?: string | null;
  shipping?: {
    mode?: string | null;
    logistic_type?: string | null;
    free_shipping?: boolean | null;
    dimensions?: string | null;
    tags?: string[] | null;
  } | null;
  attributes?: MlItemAttributeInput[] | null;
}

export type UnitsPerPackValidationStatus =
  | 'validado'
  | 'ajustado_pelo_titulo'
  | 'corrigido_para_unitario'
  | 'divergente_titulo';

export interface ParsedMlExtensionItem {
  id: string;
  contaId: string;
  sellerId: string;
  categoryId: string;
  title: string;
  permalink: string;
  status: string;
  price: number;
  availableQuantity: number;
  /** Total acumulado histórico retornado pelo ML; NUNCA usado como vendas 7d/30d */
  soldQuantityHistorico: number;
  vendas7d: 0;
  vendas30d: 0;
  listingTypeId: string;
  tipoAnuncio: 'Clássico' | 'Premium';
  qtdFotos: number;
  thumbnailUrl: string;
  catalogListing: boolean;
  catalogProductId: string;
  shippingMode: string;
  logisticType: string;
  freeShipping: boolean;
  full: boolean;
  logisticaResumo: string;
  sellerSku: string;
  saleFormat: string;
  unitsPerPack: number;
  unitsPerPackRaw: number | null;
  unitsValidationStatus: UnitsPerPackValidationStatus;
  unitsValidationNote: string;
  packageWeightKg: number | null;
  packageDimensions: {
    heightCm: number | null;
    widthCm: number | null;
    lengthCm: number | null;
    formattedCm: string;
  };
  kitInfo: OfferKitDetection;
  origemDados: DataOriginType;
  origemDadosLabel: '🟢 Leitura Direta';
  atualizadoEmBr: string;
}

export interface ListingChangelogSnapshot {
  preco: number;
  estoque: number;
  logistica: string;
  titulo: string;
  qtdFotos: number;
  status: string;
}

export type ChangelogFieldName =
  | 'Importacao_Inicial'
  | 'Preco'
  | 'Estoque'
  | 'Logistica'
  | 'Titulo'
  | 'Qtd_Fotos'
  | 'Status';

export interface ListingChangelogDiffEntry {
  campo: ChangelogFieldName;
  valorAnterior: string;
  valorNovo: string;
}

function parseMlMeasurementValue(
  attr: MlItemAttributeInput | undefined
): { value: number; unit: string } | null {
  if (!attr) return null;
  const structNum = attr.value_struct?.number;
  const structUnit = String(attr.value_struct?.unit || '').trim().toLowerCase();
  if (structNum !== undefined && structNum !== null && structNum !== '') {
    const num =
      typeof structNum === 'number' ? structNum : parseNumeroBR(structNum, NaN);
    if (Number.isFinite(num) && num > 0) {
      return { value: num, unit: structUnit };
    }
  }
  const firstVal = Array.isArray(attr.values) ? attr.values[0] : undefined;
  if (firstVal?.struct?.number !== undefined && firstVal.struct.number !== null) {
    const num =
      typeof firstVal.struct.number === 'number'
        ? firstVal.struct.number
        : parseNumeroBR(firstVal.struct.number, NaN);
    if (Number.isFinite(num) && num > 0) {
      return {
        value: num,
        unit: String(firstVal.struct.unit || '').trim().toLowerCase(),
      };
    }
  }
  const rawName = String(attr.value_name || firstVal?.name || '').trim();
  if (!rawName) return null;
  const match = rawName.match(
    /(\d+(?:[.,]\d+)?)\s*(kg|g|gr|mg|cm|mm|m|unidades|unid|un\.?|pcs|pecas)?/i
  );
  if (!match) return null;
  const parsed = parseNumeroBR(match[1], NaN);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return {
    value: parsed,
    unit: String(match[2] || '').trim().toLowerCase(),
  };
}

function convertWeightToKg(
  measured: { value: number; unit: string } | null
): number | null {
  if (!measured || measured.value <= 0) return null;
  const unit = measured.unit;
  if (unit === 'kg' || unit === 'quilo' || unit === 'quilos') {
    return Number(measured.value.toFixed(3));
  }
  if (unit === 'mg') {
    return Number((measured.value / 1_000_000).toFixed(4));
  }
  if (unit === 'g' || unit === 'gr' || unit === 'grama' || unit === 'gramas') {
    return Number((measured.value / 1000).toFixed(3));
  }
  if (measured.value > 30) {
    return Number((measured.value / 1000).toFixed(3));
  }
  return Number(measured.value.toFixed(3));
}

function convertDimensionToCm(
  measured: { value: number; unit: string } | null
): number | null {
  if (!measured || measured.value <= 0) return null;
  const unit = measured.unit;
  if (unit === 'mm') return Number((measured.value / 10).toFixed(2));
  if (unit === 'm' || unit === 'metro' || unit === 'metros') {
    return Number((measured.value * 100).toFixed(2));
  }
  return Number(measured.value.toFixed(2));
}

function hasExplicitNumericCountInTitle(title: string): boolean {
  const norm = String(title || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const unitBlock =
    '(?!(?:\\s*(?:kg|g|gr|mg|ml|l|lt|litro|litros|cm|mm|m|w|v|mah|gb|tb|hz|polegadas|anos|meses|dias)\\b))';
  const explicitPrefix = new RegExp(
    `(?:kit|combo|pack|lote|fardo|caixa|cx|multipack|leve|levando|contem|c\\/|com)\\s*(?:com\\s+|de\\s+|c\\/\\s+)?\\d{1,3}${unitBlock}\\b`,
    'i'
  );
  const explicitSuffix =
    /\b\d{1,3}\s*(?:unidades|unid|un\.?|pecas|pcs|itens|saches|latas|frascos|potes|pacotes|pcts|rolos|pares|capsulas|comprimidos)\b/i;
  const cleanDims = norm
    .replace(/\b\d+\s*x\s*\d+(?:\s*(?:cm|mm|m))?\b/gi, ' ')
    .replace(/\b\d+\s*(?:cm|mm|kg|g|ml|l)\b/gi, ' ');
  const explicitMult = /(?:^|\s)(?:x\d{1,2}|\d{1,2}x)(?=\s|$)/i;
  const namedCount = /\b(?:dupla|par de|trio|quarteto)\b/i;
  return (
    explicitPrefix.test(norm) ||
    explicitSuffix.test(norm) ||
    explicitMult.test(cleanDims) ||
    namedCount.test(norm)
  );
}

function titleContainsMeasurementMatchingNumber(
  title: string,
  candidateNumber: number
): boolean {
  if (!Number.isFinite(candidateNumber) || candidateNumber <= 1) return false;
  const norm = String(title || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const regex = new RegExp(
    `\\b${Math.round(candidateNumber)}\\s*(?:kg|g|gr|mg|ml|l|lt|cm|mm|m|w|v|mah|gb|tb)\\b`,
    'i'
  );
  return regex.test(norm);
}

export function parseMercadoLivreExtensionItem(
  rawItem: MlExtensionRawItemInput,
  options?: {
    contaId?: string;
    nowBr?: string;
  }
): ParsedMlExtensionItem {
  const attrs = Array.isArray(rawItem.attributes) ? rawItem.attributes : [];
  const findAttr = (attrId: string): MlItemAttributeInput | undefined =>
    attrs.find(
      (a) =>
        a &&
        typeof a === 'object' &&
        String(a.id || '').trim().toUpperCase() === attrId.toUpperCase()
    );
  const readAttrText = (attr: MlItemAttributeInput | undefined): string => {
    if (!attr) return '';
    const direct = String(attr.value_name ?? '').trim();
    if (direct) return direct;
    const first = Array.isArray(attr.values) ? attr.values[0] : undefined;
    return String(first?.name ?? '').trim();
  };

  const rawPermalink = String(rawItem.permalink || '').trim();
  const normalizedId =
    normalizeMlAdId(rawItem.id) ||
    normalizeMlAdId(rawPermalink) ||
    '';
  const title =
    String(rawItem.title || '').trim() ||
    normalizedId ||
    'Anúncio Mercado Livre';
  const safePermalink = isAllowedBrazilMarketplaceUrl(rawPermalink)
    ? rawPermalink
    : normalizedId.startsWith('MLB')
      ? `https://produto.mercadolivre.com.br/${normalizedId.replace(
          /^(MLB)(\d+)$/,
          '$1-$2'
        )}`
      : '';

  const priceRaw = rawItem.price;
  const price =
    typeof priceRaw === 'number'
      ? Number(Math.max(0, priceRaw).toFixed(2))
      : Number(Math.max(0, parseNumeroBR(priceRaw, 0)).toFixed(2));
  const availableQuantity = Math.max(
    0,
    Math.round(
      typeof rawItem.available_quantity === 'number'
        ? rawItem.available_quantity
        : parseNumeroBR(rawItem.available_quantity, 0)
    )
  );
  // IMPORTANTE: sold_quantity do Mercado Livre é histórico vitalício — NUNCA mapear para vendas7d/vendas30d
  const soldQuantityHistorico = Math.max(
    0,
    Math.round(
      typeof rawItem.sold_quantity === 'number'
        ? rawItem.sold_quantity
        : parseNumeroBR(rawItem.sold_quantity, 0)
    )
  );

  const listingTypeId = String(rawItem.listing_type_id || '')
    .trim()
    .toLowerCase();
  const tipoAnuncio: 'Clássico' | 'Premium' =
    listingTypeId === 'gold_pro' ? 'Premium' : 'Clássico';

  const pictures = Array.isArray(rawItem.pictures)
    ? rawItem.pictures.filter((p) => Boolean(p && (p.secure_url || p.url)))
    : [];
  const thumbnailUrl = String(
    pictures[0]?.secure_url ||
      pictures[0]?.url ||
      rawItem.secure_thumbnail ||
      rawItem.thumbnail ||
      ''
  ).trim();
  const qtdFotos =
    pictures.length > 0 ? pictures.length : thumbnailUrl ? 1 : 0;

  const shipping = rawItem.shipping || {};
  const shippingMode = String(shipping.mode || '').trim();
  const logisticType = String(shipping.logistic_type || '').trim();
  const freeShipping = Boolean(shipping.free_shipping);
  const shippingTags = Array.isArray(shipping.tags)
    ? shipping.tags.map((t) => String(t).toLowerCase())
    : [];
  const full =
    logisticType.toLowerCase() === 'fulfillment' ||
    shippingTags.some((t) => t.includes('fulfillment'));
  const logisticaLabel = full
    ? 'FULL'
    : logisticType
      ? logisticType
      : shippingMode || 'Normal';
  const logisticaResumo = `${logisticaLabel} | ${
    freeShipping ? 'Frete Grátis' : 'Frete Pago'
  }${shippingMode ? ` (${shippingMode})` : ''}`;

  const sellerSku =
    normalizeSkuKey(readAttrText(findAttr('SELLER_SKU'))) ||
    normalizeSkuKey(rawItem.seller_custom_field || '');
  const saleFormat = readAttrText(findAttr('SALE_FORMAT'));
  const saleFormatNorm = normalizeHeaderKey(saleFormat);

  // Extração & Validação de UNITS_PER_PACK contra o título
  const rawUnitsMeasured = parseMlMeasurementValue(findAttr('UNITS_PER_PACK'));
  const unitsPerPackRaw =
    rawUnitsMeasured && Number.isFinite(rawUnitsMeasured.value)
      ? Math.max(1, Math.round(rawUnitsMeasured.value))
      : null;

  const titleKitBase = detectOfferKitVsUnit(title, '', price);
  const explicitTitleQty = hasExplicitNumericCountInTitle(title);

  let unitsPerPack = 1;
  let unitsValidationStatus: UnitsPerPackValidationStatus = 'validado';
  let unitsValidationNote = 'Unidade unitária consistente com o título.';

  if (titleKitBase.isKit && titleKitBase.kitQuantidade >= 2) {
    if (!unitsPerPackRaw || unitsPerPackRaw <= 1) {
      unitsPerPack = titleKitBase.kitQuantidade;
      unitsValidationStatus = 'ajustado_pelo_titulo';
      unitsValidationNote = `UNITS_PER_PACK ausente ou 1 no ML; ajustado para ${unitsPerPack} un. conforme título.`;
    } else if (explicitTitleQty && unitsPerPackRaw !== titleKitBase.kitQuantidade) {
      unitsPerPack = titleKitBase.kitQuantidade;
      unitsValidationStatus = 'ajustado_pelo_titulo';
      unitsValidationNote = `UNITS_PER_PACK (${unitsPerPackRaw}) diverge do título (${titleKitBase.kitQuantidade} un.); priorizado o título.`;
    } else {
      unitsPerPack = unitsPerPackRaw;
      unitsValidationStatus = 'validado';
      unitsValidationNote = `UNITS_PER_PACK (${unitsPerPack} un.) validado com o título.`;
    }
  } else {
    if (unitsPerPackRaw && unitsPerPackRaw > 1) {
      const conflictsWithMeasure = titleContainsMeasurementMatchingNumber(
        title,
        unitsPerPackRaw
      );
      if (
        conflictsWithMeasure ||
        saleFormatNorm === 'unidade' ||
        (!saleFormatNorm.includes('kit') && !saleFormatNorm.includes('pack'))
      ) {
        unitsPerPack = 1;
        unitsValidationStatus = 'corrigido_para_unitario';
        unitsValidationNote = conflictsWithMeasure
          ? `UNITS_PER_PACK (${unitsPerPackRaw}) coincide com medida/peso no título; corrigido para 1 unidade.`
          : `Título unitário sem indicação de kit; UNITS_PER_PACK (${unitsPerPackRaw}) corrigido para 1 unidade.`;
      } else {
        unitsPerPack = unitsPerPackRaw;
        unitsValidationStatus = 'divergente_titulo';
        unitsValidationNote = `SALE_FORMAT indica ${saleFormat || 'Pack/Kit'} (${unitsPerPackRaw} un.), porém o título não informa kit explicitamente.`;
      }
    } else {
      unitsPerPack = 1;
      unitsValidationStatus = 'validado';
      unitsValidationNote =
        'Anúncio unitário (1 un.) confirmado pelo título e atributos.';
    }
  }

  let packageWeightKg = convertWeightToKg(
    parseMlMeasurementValue(findAttr('SELLER_PACKAGE_WEIGHT'))
  );
  let heightCm = convertDimensionToCm(
    parseMlMeasurementValue(findAttr('SELLER_PACKAGE_HEIGHT'))
  );
  let widthCm = convertDimensionToCm(
    parseMlMeasurementValue(findAttr('SELLER_PACKAGE_WIDTH'))
  );
  let lengthCm = convertDimensionToCm(
    parseMlMeasurementValue(findAttr('SELLER_PACKAGE_LENGTH'))
  );

  const shipDims = String(shipping.dimensions || '').trim();
  if (shipDims) {
    const dimMatch = shipDims.match(
      /(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d+(?:[.,]\d+)?))?/i
    );
    if (dimMatch) {
      const h = Number(dimMatch[1]);
      const w = Number(dimMatch[2]);
      const l = Number(dimMatch[3]);
      const wg = dimMatch[4] ? parseNumeroBR(dimMatch[4], 0) : 0;
      if (heightCm === null && Number.isFinite(h) && h > 0) {
        heightCm = Number(h.toFixed(2));
      }
      if (widthCm === null && Number.isFinite(w) && w > 0) {
        widthCm = Number(w.toFixed(2));
      }
      if (lengthCm === null && Number.isFinite(l) && l > 0) {
        lengthCm = Number(l.toFixed(2));
      }
      if (packageWeightKg === null && Number.isFinite(wg) && wg > 0) {
        packageWeightKg = Number((wg / 1000).toFixed(3));
      }
    }
  }

  const formattedCm =
    heightCm !== null && widthCm !== null && lengthCm !== null
      ? `${heightCm}x${widthCm}x${lengthCm} cm`
      : [heightCm, widthCm, lengthCm].some((v) => v !== null)
        ? `${heightCm ?? '?'}x${widthCm ?? '?'}x${lengthCm ?? '?'} cm`
        : '';

  const effectiveKitInfo: OfferKitDetection =
    unitsPerPack >= 2
      ? {
          isKit: true,
          kitQuantidade: unitsPerPack,
          tipoOferta: 'KIT',
          precoPorUnidade:
            price > 0 ? Number((price / unitsPerPack).toFixed(2)) : 0,
          badgeLabel: `📦 KIT - ${unitsPerPack} un.`,
        }
      : {
          isKit: false,
          kitQuantidade: 1,
          tipoOferta: 'Unitário',
          precoPorUnidade: price,
          badgeLabel: '1️⃣ Unitário',
        };

  return {
    id: normalizedId,
    contaId: String(options?.contaId || '').trim(),
    sellerId: String(rawItem.seller_id ?? '').trim(),
    categoryId: String(rawItem.category_id ?? '').trim(),
    title,
    permalink: safePermalink,
    status: String(rawItem.status || 'active').trim().toLowerCase(),
    price,
    availableQuantity,
    soldQuantityHistorico,
    vendas7d: 0,
    vendas30d: 0,
    listingTypeId: listingTypeId || 'gold_special',
    tipoAnuncio,
    qtdFotos,
    thumbnailUrl,
    catalogListing: Boolean(rawItem.catalog_listing),
    catalogProductId: String(rawItem.catalog_product_id ?? '').trim(),
    shippingMode,
    logisticType,
    freeShipping,
    full,
    logisticaResumo,
    sellerSku,
    saleFormat,
    unitsPerPack,
    unitsPerPackRaw,
    unitsValidationStatus,
    unitsValidationNote,
    packageWeightKg,
    packageDimensions: {
      heightCm,
      widthCm,
      lengthCm,
      formattedCm,
    },
    kitInfo: effectiveKitInfo,
    origemDados: 'leitura_direta',
    origemDadosLabel: '🟢 Leitura Direta',
    atualizadoEmBr: options?.nowBr || '',
  };
}

export function computeListingChangelogDiffs(
  previous: ListingChangelogSnapshot | null,
  next: ListingChangelogSnapshot
): ListingChangelogDiffEntry[] {
  if (!previous) {
    return [
      {
        campo: 'Importacao_Inicial',
        valorAnterior: '—',
        valorNovo: `R$ ${next.preco.toFixed(2)} | Estoque ${next.estoque} | ${next.logistica} | ${next.qtdFotos} foto(s) | ${next.status}`,
      },
    ];
  }

  const diffs: ListingChangelogDiffEntry[] = [];

  if (Math.abs((Number(previous.preco) || 0) - next.preco) >= 0.01) {
    diffs.push({
      campo: 'Preco',
      valorAnterior: `R$ ${(Number(previous.preco) || 0).toFixed(2)}`,
      valorNovo: `R$ ${next.preco.toFixed(2)}`,
    });
  }

  const prevStock = Math.max(0, Math.round(Number(previous.estoque) || 0));
  const nextStock = Math.max(0, Math.round(next.estoque));
  if (prevStock !== nextStock) {
    diffs.push({
      campo: 'Estoque',
      valorAnterior: String(prevStock),
      valorNovo: String(nextStock),
    });
  }

  const prevLog = String(previous.logistica || '').trim();
  const nextLog = String(next.logistica || '').trim();
  if (prevLog.toLowerCase() !== nextLog.toLowerCase()) {
    diffs.push({
      campo: 'Logistica',
      valorAnterior: prevLog || '—',
      valorNovo: nextLog || '—',
    });
  }

  const prevTitle = String(previous.titulo || '').trim();
  const nextTitle = String(next.titulo || '').trim();
  if (prevTitle !== nextTitle) {
    diffs.push({
      campo: 'Titulo',
      valorAnterior: prevTitle || '—',
      valorNovo: nextTitle || '—',
    });
  }

  const prevPhotos = Math.max(0, Math.round(Number(previous.qtdFotos) || 0));
  const nextPhotos = Math.max(0, Math.round(next.qtdFotos));
  if (prevPhotos !== nextPhotos) {
    diffs.push({
      campo: 'Qtd_Fotos',
      valorAnterior: String(prevPhotos),
      valorNovo: String(nextPhotos),
    });
  }

  const prevStatus = String(previous.status || '').trim().toLowerCase();
  const nextStatus = String(next.status || '').trim().toLowerCase();
  if (prevStatus !== nextStatus) {
    diffs.push({
      campo: 'Status',
      valorAnterior: prevStatus || '—',
      valorNovo: nextStatus || '—',
    });
  }

  return diffs;
}

export function isStrictlyDirectProductPermalink(rawUrl: string): boolean {
  const clean = String(rawUrl || '').trim();
  if (!clean) return false;
  const lower = clean.toLowerCase();
  if (
    lower.includes('/jm/search') ||
    lower.includes('lista.mercadolivre') ||
    lower.includes('/mclics/') ||
    /\/\/click\d*\./i.test(lower) ||
    lower.includes('/count/')
  ) {
    return false;
  }
  return isDirectMarketplaceListingUrl(clean);
}

export interface ResolvedRealCostEconomics {
  custo_real: number | null;
  margem_real: number | null;
  lucro_liquido: number | null;
  status_custo: 'Com Custo' | 'Sem Custo';
  acos_ideal: number | null;
  roas_objetivo: number | null;
  impostoPct: number;
  comissaoPct: number;
  taxaFixa: number;
  tarifaMl: number;
  freteEstimado: number;
  tarifaIndisponivel?: boolean;
  freteIndisponivel?: boolean;
  matchedSku?: string;
}

export function resolveListingRealCostEconomics(params: {
  precoVenda: number;
  sellerSku?: string;
  itemId?: string;
  contaId?: string;
  titulo?: string;
  listingTypeId?: string;
  catalogListing?: boolean;
  comissaoPctOverride?: number;
  impostoPctOverride?: number;
  taxaFixaOverride?: number;
  tarifaMlOverride?: number;
  freteOverride?: number;
  tarifaIndisponivel?: boolean;
  freteIndisponivel?: boolean;
  directCostOverride?: number;
  inventoryItems: InventoryCostItem[];
  upsellerSkuMap?: UpsellerSkuMapRow[];
  skuMapRelationships?: SkuMapRelationshipRecord[];
}): ResolvedRealCostEconomics {
  const preco = Math.max(0, Number(params.precoVenda) || 0);
  const sellerSkuNorm = normalizeSkuKey(params.sellerSku || '');
  const itemMlbUpper = normalizeMlAdId(params.itemId || '') || '';
  const contaNorm = String(params.contaId || '').trim().toLowerCase();
  const tituloNorm = stripCatalogPrefixFromTitle(params.titulo || '').toLowerCase();

  const invList = params.inventoryItems || [];
  const findInvBySkuPreferConta = (skuKeyNorm: string): InventoryCostItem | undefined => {
    if (!skuKeyNorm) return undefined;
    const matches = invList.filter((inv) => normalizeSkuKey(inv.sku || '') === skuKeyNorm);
    if (matches.length === 0) return undefined;
    if (contaNorm) {
      const sameConta = matches.find(
        (m) => String(m.contaId || '').trim().toLowerCase() === contaNorm
      );
      if (sameConta) return sameConta;
    }
    return matches[0];
  };

  const relList = params.skuMapRelationships || [];
  const matchingManualRel = itemMlbUpper
    ? relList.find(
        (rel) =>
          normalizeMlAdId(rel.mlbId) === itemMlbUpper &&
          (!contaNorm ||
            !rel.contaId ||
            rel.contaId.trim().toLowerCase() === contaNorm)
      )
    : undefined;

  let matchedInv: InventoryCostItem | undefined;

  const mlTitleClean = stripCatalogPrefixFromTitle(params.titulo || '');
  const isCompatibleAutoMatch = (inv: InventoryCostItem | undefined): boolean => {
    if (!inv) return false;
    const invTitleClean = stripCatalogPrefixFromTitle(inv.titulo || '');
    if (!mlTitleClean || !invTitleClean) return true;
    const compat = evaluateCriticalTitleCompatibility({
      upSellerTitle: invTitleClean,
      upSellerSku: inv.sku || '',
      mlTitle: mlTitleClean,
      mlSku: params.sellerSku || '',
    });
    return compat.compatible;
  };

  // Se o usuário trocou manualmente o vínculo para este MLB_ID, aplica a troca explícita primeiro
  if (
    matchingManualRel &&
    String(matchingManualRel.tipoVinculo || '').toLowerCase() === 'troca_manual'
  ) {
    matchedInv = findInvBySkuPreferConta(normalizeSkuKey(matchingManualRel.skuUpSeller));
  }

  // 1) Primeiro por SKU exato (case-insensitive / trim / espaços normalizados), com trava de medidas/sabor
  if (!matchedInv && sellerSkuNorm) {
    const candidate = findInvBySkuPreferConta(sellerSkuNorm);
    if (isCompatibleAutoMatch(candidate)) {
      matchedInv = candidate;
    }
  }

  // 2) Depois por vínculo manual salvo na aba SKU_Map_Relationship (Usuario, Conta_ID, MLB_ID, SKU_UpSeller)
  if (!matchedInv && matchingManualRel) {
    const relType = String(matchingManualRel.tipoVinculo || '').trim().toLowerCase();
    const candidate = findInvBySkuPreferConta(normalizeSkuKey(matchingManualRel.skuUpSeller));
    if (relType === 'manual' || relType === 'troca_manual' || isCompatibleAutoMatch(candidate)) {
      matchedInv = candidate;
    }
  }

  // 3) Depois pelo Mapa_SKUs_UpSeller importado ou MLB direto na URL do item
  if (!matchedInv) {
    const candidateSkus = new Set<string>();
    if (sellerSkuNorm) candidateSkus.add(sellerSkuNorm);

    for (const mapRow of params.upsellerSkuMap || []) {
      const mapSku = normalizeSkuKey(mapRow.sku || '');
      const mapAnuncioSku = normalizeSkuKey(mapRow.mapeadoSkuAnuncio || '');
      const mapItemId = normalizeMlAdId(mapRow.idAnuncio || '') || '';

      const hitsSku =
        sellerSkuNorm &&
        (mapSku === sellerSkuNorm || mapAnuncioSku === sellerSkuNorm);
      const hitsId = itemMlbUpper && mapItemId === itemMlbUpper;
      if (hitsSku || hitsId) {
        if (mapSku) candidateSkus.add(mapSku);
        if (mapAnuncioSku) candidateSkus.add(mapAnuncioSku);
      }
    }

    for (const inv of invList) {
      const invSku = normalizeSkuKey(inv.sku || '');
      const invMlb =
        extractMlbItemIdFromUrl(inv.url || '') ||
        normalizeMlAdId(inv.sku || '') ||
        '';
      if (invSku && candidateSkus.has(invSku) && isCompatibleAutoMatch(inv)) {
        matchedInv = inv;
        break;
      }
      if (itemMlbUpper && invMlb && invMlb === itemMlbUpper && isCompatibleAutoMatch(inv)) {
        matchedInv = inv;
        break;
      }
    }
  }

  if (!matchedInv && tituloNorm.length >= 4) {
    matchedInv = invList.find(
      (inv) => stripCatalogPrefixFromTitle(inv.titulo || '').toLowerCase() === tituloNorm
    );
  }

  const custoCandidate =
    matchedInv && matchedInv.custoCompra > 0
      ? matchedInv.custoCompra
      : Number(params.directCostOverride) || 0;

  const tarifaIndisponivel = Boolean(params.tarifaIndisponivel);
  const freteIndisponivel = Boolean(params.freteIndisponivel);

  const comissaoPct = tarifaIndisponivel
    ? 0
    : params.comissaoPctOverride && params.comissaoPctOverride > 0
      ? Number(params.comissaoPctOverride.toFixed(2))
      : 0;
  const impostoPct =
    matchedInv && matchedInv.impostoPct >= 0
      ? Number(matchedInv.impostoPct.toFixed(2))
      : params.impostoPctOverride !== undefined && params.impostoPctOverride >= 0
        ? Number(params.impostoPctOverride.toFixed(2))
        : 0;
  const taxaFixa = tarifaIndisponivel
    ? 0
    : params.taxaFixaOverride !== undefined && params.taxaFixaOverride >= 0
      ? Number(params.taxaFixaOverride.toFixed(2))
      : 0;
  const freteEstimado = freteIndisponivel
    ? 0
    : params.freteOverride !== undefined && params.freteOverride >= 0
      ? Number(params.freteOverride.toFixed(2))
      : 0;

  const comissaoValor = Number(((preco * comissaoPct) / 100).toFixed(2));
  const summedTarifa = Number((comissaoValor + taxaFixa).toFixed(2));
  const tarifaMl = tarifaIndisponivel
    ? 0
    : params.tarifaMlOverride !== undefined && params.tarifaMlOverride >= 0
      ? Number(params.tarifaMlOverride.toFixed(2))
      : summedTarifa;

  if (custoCandidate <= 0 || tarifaIndisponivel || freteIndisponivel) {
    return {
      custo_real: custoCandidate > 0 ? Number(custoCandidate.toFixed(2)) : null,
      margem_real: null,
      lucro_liquido: null,
      status_custo: custoCandidate > 0 ? 'Com Custo' : 'Sem Custo',
      acos_ideal: null,
      roas_objetivo: null,
      impostoPct,
      comissaoPct,
      taxaFixa,
      tarifaMl,
      freteEstimado,
      tarifaIndisponivel,
      freteIndisponivel,
      matchedSku: matchedInv?.sku || params.sellerSku || undefined,
    };
  }

  const breakdown = calculatePricingBreakdown({
    precoVenda: preco,
    meuCusto: custoCandidate,
    impostoPct,
    comissaoPct,
    taxaFixa,
    freteEstimado,
  });

  const lucroLiquidoRaw =
    params.tarifaMlOverride !== undefined && params.tarifaMlOverride >= 0
      ? preco - custoCandidate - breakdown.impostoRs - tarifaMl - freteEstimado
      : breakdown.lucroLiquido;
  const lucroLiquido = Number(lucroLiquidoRaw.toFixed(2));
  const margemReal =
    preco > 0
      ? Number(((lucroLiquidoRaw / preco) * 100).toFixed(2))
      : Number(breakdown.margemPct.toFixed(2));
  const roasObjetivo =
    margemReal > 0 ? Number((1 / (margemReal / 100)).toFixed(2)) : null;
  const acosIdeal =
    margemReal > 0 ? Number(Math.max(0, margemReal * 0.6).toFixed(2)) : null;

  return {
    custo_real: Number(custoCandidate.toFixed(2)),
    margem_real: preco > 0 ? margemReal : null,
    lucro_liquido: preco > 0 ? lucroLiquido : null,
    status_custo: 'Com Custo',
    acos_ideal: acosIdeal,
    roas_objetivo: roasObjetivo,
    impostoPct,
    comissaoPct,
    taxaFixa,
    tarifaMl,
    freteEstimado,
    tarifaIndisponivel: false,
    freteIndisponivel: false,
    matchedSku: matchedInv?.sku || params.sellerSku || undefined,
  };
}

export type AdsCampaignSuggestedAction =
  | 'Escalar'
  | 'Manter'
  | 'Migrar de Campanha'
  | 'Pausar/Retirar';

export interface AdsCampaignSuggestionItem {
  itemId: string;
  titulo: string;
  sellerSku: string;
  url: string;
  thumbnail: string;
  preco: number;
  status_custo: 'Com Custo' | 'Sem Custo';
  custo_real: number | null;
  margem_real: number | null;
  lucro_liquido: number | null;
  margem_liquida_maxima_pct: number | null;
  roas_objetivo: number | null;
  acos_teto_pct: number | null;
  orcamento_diario_sugerido: number;
  acao_recomendada: AdsCampaignSuggestedAction;
  nome_campanha: string;
  motivo: string;
  link_painel_ads: string;
  visitas30d: number;
  unidades30d: number;
  faturamento30d: number;
  taxaConversaoPct: number;
  emCampanhaAtiva: boolean;
  roasAtualAds: number | null;
  acosAtualAds: number | null;
  gastoAdsPeriodo: number;
}

export function buildCampaignSuggestionForListing(params: {
  itemId: string;
  titulo: string;
  sellerSku?: string;
  url: string;
  thumbnail?: string;
  preco: number;
  visitas30d: number;
  unidades30d: number;
  faturamento30d: number;
  taxaConversaoPct: number;
  full?: boolean;
  catalogo?: boolean;
  costEcon: ResolvedRealCostEconomics;
  hasActiveAd: boolean;
  adStats?: {
    spend: number;
    clicks: number;
    impressions: number;
    revenue: number;
    acos: number | null;
    roas: number | null;
    campaignName?: string;
  };
}): AdsCampaignSuggestionItem {
  const {
    itemId,
    titulo,
    url,
    preco,
    visitas30d,
    unidades30d,
    faturamento30d,
    taxaConversaoPct,
    costEcon,
    hasActiveAd,
    adStats,
  } = params;
  const sellerSku = String(params.sellerSku || '').trim();
  const thumbnail = String(params.thumbnail || '').trim();
  const linkPainelAds = 'https://www.mercadolivre.com.br/publicidade';

  if (costEcon.status_custo === 'Sem Custo' || costEcon.margem_real === null) {
    return {
      itemId,
      titulo,
      sellerSku,
      url,
      thumbnail,
      preco,
      status_custo: 'Sem Custo',
      custo_real: null,
      margem_real: null,
      lucro_liquido: null,
      margem_liquida_maxima_pct: null,
      roas_objetivo: null,
      acos_teto_pct: null,
      orcamento_diario_sugerido: 0,
      acao_recomendada: 'Pausar/Retirar',
      nome_campanha: `Revisar Custo · ${sellerSku || itemId}`,
      motivo:
        'Sem Custo cadastrado para este SKU — importe o custo real antes de definir ROAS Objetivo ou investir em Ads.',
      link_painel_ads: linkPainelAds,
      visitas30d,
      unidades30d,
      faturamento30d,
      taxaConversaoPct,
      emCampanhaAtiva: hasActiveAd,
      roasAtualAds: adStats?.roas ?? null,
      acosAtualAds: adStats?.acos ?? null,
      gastoAdsPeriodo: Number((adStats?.spend || 0).toFixed(2)),
    };
  }

  const margemReal = costEcon.margem_real;
  if (margemReal <= 0 || (costEcon.lucro_liquido ?? 0) <= 0) {
    return {
      itemId,
      titulo,
      sellerSku,
      url,
      thumbnail,
      preco,
      status_custo: 'Com Custo',
      custo_real: costEcon.custo_real,
      margem_real: margemReal,
      lucro_liquido: costEcon.lucro_liquido,
      margem_liquida_maxima_pct: margemReal,
      roas_objetivo: null,
      acos_teto_pct: 0,
      orcamento_diario_sugerido: 0,
      acao_recomendada: 'Pausar/Retirar',
      nome_campanha: `Retirar · Margem Negativa · ${sellerSku || itemId}`,
      motivo: `Margem pré-Ads de ${margemReal.toFixed(1)}% gera prejuízo por unidade — pausar ou retirar de Product Ads.`,
      link_painel_ads: linkPainelAds,
      visitas30d,
      unidades30d,
      faturamento30d,
      taxaConversaoPct,
      emCampanhaAtiva: hasActiveAd,
      roasAtualAds: adStats?.roas ?? null,
      acosAtualAds: adStats?.acos ?? null,
      gastoAdsPeriodo: Number((adStats?.spend || 0).toFixed(2)),
    };
  }

  const margemDecimal = margemReal / 100;
  const roasObjetivo = Number((1 / margemDecimal).toFixed(2));
  const acosTetoPct = Number(margemReal.toFixed(2));

  let acao: AdsCampaignSuggestedAction = 'Manter';
  let motivo = '';
  const adAcos = adStats?.acos ?? null;
  const adRoas = adStats?.roas ?? null;
  const adSpend = adStats?.spend ?? 0;

  if (hasActiveAd && adAcos !== null && adAcos > acosTetoPct) {
    acao = adSpend > 25 && (adStats?.revenue ?? 0) <= 0 ? 'Pausar/Retirar' : 'Migrar de Campanha';
    motivo = `ACOS real de ${adAcos.toFixed(1)}% ultrapassou o teto de margem (${acosTetoPct.toFixed(1)}%). Ajustar ROAS Objetivo mínimo para ${roasObjetivo}x.`;
  } else if (hasActiveAd && adSpend >= 30 && (adStats?.revenue ?? 0) === 0) {
    acao = 'Pausar/Retirar';
    motivo = `Consumo de ${formatBrl(adSpend)} sem receita atribuída no período. Pausar item ou corrigir oferta/fotos antes de retomar.`;
  } else if (
    margemReal >= 15 &&
    ((hasActiveAd && adRoas !== null && adRoas >= roasObjetivo * 1.15) ||
      (!hasActiveAd && (unidades30d >= 4 || taxaConversaoPct >= 1.5)))
  ) {
    acao = 'Escalar';
    motivo = hasActiveAd
      ? `ROAS real de ${adRoas?.toFixed(2)}x supera o mínimo de equilíbrio (${roasObjetivo}x) com margem de ${margemReal.toFixed(1)}%.`
      : `Conversão real de ${taxaConversaoPct.toFixed(2)}% (${unidades30d} un./30d) e margem de ${margemReal.toFixed(1)}% justificam campanha dedicada de escala.`;
  } else if (!hasActiveAd && margemReal >= 10) {
    acao = 'Migrar de Campanha';
    motivo = `Anúncio lucrativo (${margemReal.toFixed(1)}% de margem) ainda sem entrega em Ads — incluir em campanha Rentabilidade com ROAS Objetivo ${roasObjetivo}x.`;
  } else if (margemReal < 10) {
    acao = 'Migrar de Campanha';
    motivo = `Margem estreita de ${margemReal.toFixed(1)}% requer ROAS mínimo de ${roasObjetivo}x em campanha separada de proteção.`;
  } else {
    acao = 'Manter';
    motivo = `Desempenho equilibrado dentro da meta de ROAS ${roasObjetivo}x e margem de ${margemReal.toFixed(1)}%.`;
  }

  const dailyRevBase = faturamento30d > 0 ? faturamento30d / 30 : preco * 0.5;
  const rawDailyBudget =
    acao === 'Pausar/Retirar'
      ? 0
      : acao === 'Escalar'
        ? Math.max(25, Math.min(250, dailyRevBase * (margemDecimal * 0.55) + 15))
        : acao === 'Manter'
          ? Math.max(15, Math.min(120, dailyRevBase * (margemDecimal * 0.35) + 10))
          : Math.max(12, Math.min(80, dailyRevBase * (margemDecimal * 0.3) + 8));

  const orcamentoDiarioSugerido =
    rawDailyBudget > 0 ? Number(rawDailyBudget.toFixed(2)) : 0;

  const skuTag = sellerSku || itemId;
  const nomeCampanha = `PADS · ${acao} · ${skuTag} · ROAS ${roasObjetivo}x`;

  return {
    itemId,
    titulo,
    sellerSku,
    url,
    thumbnail,
    preco,
    status_custo: 'Com Custo',
    custo_real: costEcon.custo_real,
    margem_real: margemReal,
    lucro_liquido: costEcon.lucro_liquido,
    margem_liquida_maxima_pct: margemReal,
    roas_objetivo: roasObjetivo,
    acos_teto_pct: acosTetoPct,
    orcamento_diario_sugerido: orcamentoDiarioSugerido,
    acao_recomendada: acao,
    nome_campanha: nomeCampanha,
    motivo,
    link_painel_ads: linkPainelAds,
    visitas30d,
    unidades30d,
    faturamento30d,
    taxaConversaoPct,
    emCampanhaAtiva: hasActiveAd,
    roasAtualAds: adRoas,
    acosAtualAds: adAcos,
    gastoAdsPeriodo: Number(adSpend.toFixed(2)),
  };
}

export type PromotionProfitClassification =
  | 'lucrativa'
  | 'prejuizo'
  | 'sem_custo';

export function classifyPromotionProfitability(
  lucroLiquido: number | null | undefined,
  statusCusto: 'Com Custo' | 'Sem Custo'
): PromotionProfitClassification {
  if (
    statusCusto === 'Sem Custo' ||
    lucroLiquido === null ||
    lucroLiquido === undefined ||
    !Number.isFinite(lucroLiquido)
  ) {
    return 'sem_custo';
  }
  return lucroLiquido > 0 ? 'lucrativa' : 'prejuizo';
}

export interface ExactRoasItemCalculationResult {
  ok: boolean;
  status: 'Calculado' | 'Sem Custo';
  tarifaMl: number;
  frete: number;
  impostoValor: number;
  lucroLiquido: number | null;
  margemLiquidaReal: number | null;
  roasObjetivo: number | null;
  acosMaximo: number | null;
  orcamentoDiarioSugerido: number;
}

export function calculateExactRoasItemMetrics(params: {
  precoVenda: number;
  custoReal: number;
  comissaoPct: number;
  taxaFixa: number;
  frete: number;
  impostoPct: number;
  faturamentoPeriodo?: number;
  diasPeriodo?: number;
}): ExactRoasItemCalculationResult {
  const preco = Math.max(0, Number(params.precoVenda) || 0);
  const custo = Number(params.custoReal) || 0;
  const comissaoPct = Math.max(0, Number(params.comissaoPct) || 0);
  const taxaFixa = Math.max(0, Number(params.taxaFixa) || 0);
  const frete = Math.max(0, Number(params.frete) || 0);
  const impostoPct = Math.max(0, Number(params.impostoPct) || 0);

  if (custo <= 0 || preco <= 0) {
    return {
      ok: false,
      status: 'Sem Custo',
      tarifaMl: 0,
      frete,
      impostoValor: 0,
      lucroLiquido: null,
      margemLiquidaReal: null,
      roasObjetivo: null,
      acosMaximo: null,
      orcamentoDiarioSugerido: 0,
    };
  }

  const breakdown = calculatePricingBreakdown({
    precoVenda: preco,
    meuCusto: custo,
    impostoPct,
    comissaoPct,
    taxaFixa,
    freteEstimado: frete,
  });

  const tarifaMl = Number((breakdown.comissaoRs + taxaFixa).toFixed(2));
  const impostoValor = Number(breakdown.impostoRs.toFixed(2));
  const lucroLiquido = Number(breakdown.lucroLiquido.toFixed(2));
  const margemLiquidaReal = Number(breakdown.margemPct.toFixed(2));

  if (margemLiquidaReal <= 0 || lucroLiquido <= 0) {
    return {
      ok: true,
      status: 'Calculado',
      tarifaMl,
      frete: Number(frete.toFixed(2)),
      impostoValor,
      lucroLiquido,
      margemLiquidaReal,
      roasObjetivo: null,
      acosMaximo: 0,
      orcamentoDiarioSugerido: 0,
    };
  }

  const margemDec = margemLiquidaReal / 100;
  const roasObjetivo = Number((1 / margemDec).toFixed(2));
  const acosMaximo = Number(margemLiquidaReal.toFixed(2));
  const dias = Math.max(1, Number(params.diasPeriodo) || 30);
  const dailyRev =
    params.faturamentoPeriodo && params.faturamentoPeriodo > 0
      ? params.faturamentoPeriodo / dias
      : preco * 0.5;
  const orcamentoDiarioSugerido = Number(
    Math.max(15, Math.min(250, dailyRev * (margemDec * 0.5) + 15)).toFixed(2)
  );

  return {
    ok: true,
    status: 'Calculado',
    tarifaMl,
    frete: Number(frete.toFixed(2)),
    impostoValor,
    lucroLiquido,
    margemLiquidaReal,
    roasObjetivo,
    acosMaximo,
    orcamentoDiarioSugerido,
  };
}

export interface WinningListingCandidate {
  visitas: number;
  unidadesVendidas: number;
  taxaConversaoPct: number;
  faturamento: number;
}

export function selectStrictRealWinningListing<
  T extends WinningListingCandidate,
>(candidates: T[]): T | null {
  const withRealSales = candidates.filter((c) => c.unidadesVendidas > 0);
  if (withRealSales.length === 0) return null;

  const sorted = [...withRealSales].sort((a, b) => {
    const aBoth = a.visitas > 0 && a.unidadesVendidas > 0 ? 1 : 0;
    const bBoth = b.visitas > 0 && b.unidadesVendidas > 0 ? 1 : 0;
    if (aBoth !== bBoth) return bBoth - aBoth;

    const aScore = a.unidadesVendidas * (1 + Math.min(20, a.taxaConversaoPct) / 10);
    const bScore = b.unidadesVendidas * (1 + Math.min(20, b.taxaConversaoPct) / 10);
    if (Math.abs(bScore - aScore) > 0.01) return bScore - aScore;

    if (b.unidadesVendidas !== a.unidadesVendidas) {
      return b.unidadesVendidas - a.unidadesVendidas;
    }
    if (b.taxaConversaoPct !== a.taxaConversaoPct) {
      return b.taxaConversaoPct - a.taxaConversaoPct;
    }
    if (b.visitas !== a.visitas) return b.visitas - a.visitas;
    return b.faturamento - a.faturamento;
  });

  return sorted[0] ?? null;
}

export type AdsCampaignCardDecision =
  | 'Escalar'
  | 'Migrar de Campanha'
  | 'Retirar da Campanha';

export function classifyCampaignAdDecision(params: {
  roasReal: number | null;
  acosReal: number | null;
  roasObjetivo: number | null;
  acosMaximo: number | null;
  investimento: number;
  receitaAds: number;
  vendas: number;
  statusCusto: 'Com Custo' | 'Sem Custo';
  margemReal: number | null;
}): { decisao: AdsCampaignCardDecision; motivo: string } {
  const {
    roasReal,
    acosReal,
    roasObjetivo,
    acosMaximo,
    investimento,
    receitaAds,
    vendas,
    statusCusto,
    margemReal,
  } = params;

  if (statusCusto === 'Sem Custo') {
    if (investimento >= 25 && receitaAds <= 0 && vendas <= 0) {
      return {
        decisao: 'Retirar da Campanha',
        motivo: `Gasto de ${formatBrl(investimento)} sem vendas atribuídas e SKU sem custo cadastrado.`,
      };
    }
    return {
      decisao: 'Migrar de Campanha',
      motivo: 'Cadastre o custo real do SKU para validar se o ROAS atual preserva margem positiva.',
    };
  }

  if (margemReal !== null && margemReal <= 0) {
    return {
      decisao: 'Retirar da Campanha',
      motivo: `Margem pré-Ads de ${margemReal.toFixed(1)}% não cobre os custos do item.`,
    };
  }

  if (investimento >= 25 && receitaAds <= 0 && vendas <= 0) {
    return {
      decisao: 'Retirar da Campanha',
      motivo: `Investimento de ${formatBrl(investimento)} sem retorno em vendas atribuídas no período.`,
    };
  }

  if (
    acosReal !== null &&
    acosMaximo !== null &&
    acosMaximo > 0 &&
    acosReal > acosMaximo * 1.1
  ) {
    return {
      decisao: 'Retirar da Campanha',
      motivo: `ACOS real (${acosReal.toFixed(1)}%) está acima do ACOS máximo sustentável (${acosMaximo.toFixed(1)}%).`,
    };
  }

  if (
    roasReal !== null &&
    roasObjetivo !== null &&
    roasReal >= roasObjetivo &&
    vendas >= 1 &&
    (acosReal === null || acosMaximo === null || acosReal <= acosMaximo)
  ) {
    return {
      decisao: 'Escalar',
      motivo: `ROAS real de ${roasReal.toFixed(2)}x supera o objetivo (${roasObjetivo.toFixed(2)}x) com ACOS dentro da margem.`,
    };
  }

  if (acosReal !== null && acosMaximo !== null && acosReal > acosMaximo) {
    return {
      decisao: 'Migrar de Campanha',
      motivo: `ACOS (${acosReal.toFixed(1)}%) levemente acima da meta (${acosMaximo.toFixed(1)}%); isolar em campanha com ROAS Objetivo ${roasObjetivo ?? 'ajustado'}x.`,
    };
  }

  return {
    decisao: 'Migrar de Campanha',
    motivo: roasObjetivo
      ? `Movimentar para campanha segmentada com ROAS Objetivo ${roasObjetivo.toFixed(2)}x para ganhar volume controlado.`
      : 'Segmentar em campanha dedicada por faixa de margem.',
  };
}

export function deduceAutoBuyerProfileAndObjections(params: {
  produto: string;
  marca?: string;
  fichaTecnica?: string;
  realKeywords?: string[];
}): {
  perfilComprador: string;
  principaisQueixasCategoria: string[];
} {
  const prodLower = `${params.produto} ${params.fichaTecnica || ''}`.toLowerCase();
  const specs = (params.fichaTecnica || '')
    .split(/[\n,;•]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);
  const kws = (params.realKeywords || []).filter(Boolean).slice(0, 4);

  let perfilComprador =
    'Comprador brasileiro exigente em custo-benefício real, entrega rápida e especificações exatas na ficha técnica';
  const queixas: string[] = [];

  if (/(pet|c[aã]o|c[aã]es|gato|gatos|ra[cç][aã]o|tapete higi|areia|arranhador|coleira)/i.test(prodLower)) {
    perfilComprador =
      'Tutores de cães e gatos que priorizam composição segura, rendimento real da embalagem e qualidade nutricional ou funcional para o pet';
    queixas.push(
      'Divergência entre capacidade/peso anunciado e tamanho real para o porte do animal',
      'Falta de informação clara sobre absorção, vedação ou resistência a mordidas/uso diário',
      'Dúvidas sobre validade, composição segura para pets e envio protegido contra rasgos'
    );
  } else if (/(cozinha|garrafa|inox|panela|pote|airfryer|caf[eé]|filtro|copo)/i.test(prodLower)) {
    perfilComprador =
      'Consumidores domésticos e entusiastas de praticidade na cozinha que conferem capacidade exata (ml/L), material livre de BPA/ferrugem e vedação térmica';
    queixas.push(
      'Vazamento na tampa ou perda rápida de temperatura/vedação',
      'Capacidade em mL/litros ou diâmetro incompatível com o esperado nas fotos',
      'Material fino que amassa no transporte ou descasca após poucas lavagens'
    );
  } else if (/(ferramenta|furadeira|chave|parafuso|serra|broca|trena|industrial)/i.test(prodLower)) {
    perfilComprador =
      'Profissionais autônomos, instaladores e entusiastas de faça-você-mesmo que verificam torque, bitola exata, voltagem/encaixe e durabilidade mecânica';
    queixas.push(
      'Falta de clareza sobre encaixe, voltagem (110V/220V/Bivolt) ou compatibilidade de bits/brocas',
      'Peças com folga ou desgaste prematuro sob carga contínua',
      'Ausência de lista exata de acessórios inclusos no kit'
    );
  } else if (/(fone|carregador|cabo|usb|bluetooth|teclado|mouse|led|suporte|smart)/i.test(prodLower)) {
    perfilComprador =
      'Usuários conectados que buscam compatibilidade confirmada (USB-C/iOS/Android/Windows), homologação/segurança elétrica e estabilidade de conexão';
    queixas.push(
      'Incompatibilidade com modelo específico de aparelho por falta de especificação do conector',
      'Autonomia de bateria ou potência (W) real abaixo do indicado no título',
      'Ausência de certificação ou embalagem frágil sujeita a defeito no transporte'
    );
  } else {
    queixas.push(
      `Dúvida sobre medidas exatas e atributos técnicos de ${params.produto}`,
      'Receio de receber versão diferente ou incompleta frente às fotos do anúncio',
      'Incerteza sobre garantia no Brasil, Nota Fiscal e prazo real de postagem'
    );
  }

  if (specs[0]) {
    queixas.push(`Confirmação objetiva do atributo técnico informado (${specs[0]})`);
  }
  if (kws[0]) {
    queixas.push(`Comparação direta com buscas reais por "${kws[0]}" antes de fechar o carrinho`);
  }

  return {
    perfilComprador,
    principaisQueixasCategoria: queixas.slice(0, 5),
  };
}

export const ML_PROMOTIONS_PERMISSION_WARNING =
  'Reconecte a conta do Mercado Livre para autorizar leitura de promoções';

export function buildMlPromotionsHeaders(accessToken: string): Record<string, string> {
  return {
    Authorization: `Bearer ${accessToken}`,
    version: 'v2',
    Accept: 'application/json',
  };
}

export function normalizeMlPromotionStatus(
  rawStatus: unknown
): MlPromotionCanonicalStatus {
  const s = String(rawStatus || '').trim().toLowerCase();
  if (s === 'started' || s === 'active' || s === 'in_progress') return 'started';
  if (s === 'candidate' || s === 'eligible' || s === 'suggested') return 'candidate';
  if (s === 'pending' || s === 'scheduled' || s === 'future' || s === 'upcoming') {
    return 'pending';
  }
  if (s === 'paused') return 'paused';
  if (s === 'finished' || s === 'ended' || s === 'expired' || s === 'closed') {
    return 'finished';
  }
  if (s === 'cancelled' || s === 'canceled' || s === 'rejected' || s === 'deleted') {
    return 'cancelled';
  }
  if (s === 'unavailable' || s === 'not_available' || s === 'blocked' || s === 'ineligible') {
    return 'unavailable';
  }
  return 'unknown';
}

export function classifyMlPromotionStatus(status: MlPromotionCanonicalStatus): {
  category: MlPromotionStatusCategory;
  label:
    | 'Ativa'
    | 'Elegível'
    | 'Futura'
    | 'Pausada'
    | 'Encerrada'
    | 'Cancelada'
    | 'Indisponível'
    | 'Desconhecido';
} {
  switch (status) {
    case 'started':
      return { category: 'ativa', label: 'Ativa' };
    case 'candidate':
      return { category: 'elegivel', label: 'Elegível' };
    case 'pending':
      return { category: 'futura', label: 'Futura' };
    case 'paused':
      return { category: 'pausada', label: 'Pausada' };
    case 'finished':
      return { category: 'encerrada', label: 'Encerrada' };
    case 'cancelled':
      return { category: 'cancelada', label: 'Cancelada' };
    case 'unavailable':
      return { category: 'indisponivel', label: 'Indisponível' };
    default:
      return { category: 'desconhecido', label: 'Desconhecido' };
  }
}

export function classifyMlPromotionModality(rawType: unknown): {
  code: MlPromotionModalityCode;
  label: string;
  isUnknown: boolean;
  coFunded: boolean;
  meliFullFunded: boolean;
  fulfillmentLiquidation: boolean;
  allowsZeroPrice: boolean;
} {
  const t = String(rawType || '').trim().toUpperCase();
  const base = {
    coFunded: false,
    meliFullFunded: false,
    fulfillmentLiquidation: false,
    allowsZeroPrice: false,
  };
  switch (t) {
    case 'LIGHTNING':
      return { ...base, code: 'LIGHTNING', label: 'Oferta Relâmpago (LIGHTNING)', isUnknown: false };
    case 'SMART_LIGHTNING':
      return {
        ...base,
        code: 'SMART_LIGHTNING',
        label: 'Oferta Relâmpago Compartilhada (SMART_LIGHTNING)',
        isUnknown: false,
        coFunded: true,
      };
    case 'DEAL':
      return { ...base, code: 'DEAL', label: 'Campanha / Deal (DEAL)', isUnknown: false };
    case 'DOD':
      return { ...base, code: 'DOD', label: 'Oferta do Dia (DOD)', isUnknown: false };
    case 'PRICE_DISCOUNT':
      return { ...base, code: 'PRICE_DISCOUNT', label: 'Desconto no Preço (PRICE_DISCOUNT)', isUnknown: false };
    case 'MARKETPLACE_CAMPAIGN':
      return { ...base, code: 'MARKETPLACE_CAMPAIGN', label: 'Campanha Marketplace (MARKETPLACE_CAMPAIGN)', isUnknown: false, coFunded: true };
    case 'SELLER_CAMPAIGN':
      return { ...base, code: 'SELLER_CAMPAIGN', label: 'Campanha do Vendedor (SELLER_CAMPAIGN)', isUnknown: false };
    case 'SMART':
      return { ...base, code: 'SMART', label: 'Campanha Inteligente (SMART)', isUnknown: false, coFunded: true };
    case 'PRE_NEGOTIATED':
      return { ...base, code: 'PRE_NEGOTIATED', label: 'Pré-Negociada (PRE_NEGOTIATED)', isUnknown: false, coFunded: true };
    case 'VOLUME':
      return { ...base, code: 'VOLUME', label: 'Desconto por Volume (VOLUME)', isUnknown: false };
    case 'SELLER_COUPON_CAMPAIGN':
      return { ...base, code: 'SELLER_COUPON_CAMPAIGN', label: 'Cupom do Vendedor (SELLER_COUPON_CAMPAIGN)', isUnknown: false };
    case 'PRICE_MATCHING':
      return { ...base, code: 'PRICE_MATCHING', label: 'Preço Competitivo Co-financiado (PRICE_MATCHING)', isUnknown: false, coFunded: true };
    case 'PRICE_MATCHING_MELI_ALL':
      return {
        ...base,
        code: 'PRICE_MATCHING_MELI_ALL',
        label: 'Preço Competitivo 100% Mercado Livre (PRICE_MATCHING_MELI_ALL)',
        isUnknown: false,
        meliFullFunded: true,
        allowsZeroPrice: false,
      };
    case 'UNHEALTHY_STOCK':
      return {
        ...base,
        code: 'UNHEALTHY_STOCK',
        label: 'Liquidação de Estoque Full (UNHEALTHY_STOCK)',
        isUnknown: false,
        fulfillmentLiquidation: true,
      };
    default:
      return {
        ...base,
        code: 'UNKNOWN',
        label: t ? `Modalidade não mapeada (${t})` : 'Modalidade não identificada',
        isUnknown: true,
      };
  }
}

export function parseOptionalNonNegativeFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'boolean') return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const normalized = trimmed.replace(',', '.');
    if (!/^-?\d+(?:\.\d+)?$/.test(normalized)) return null;
    const parsed = Number(normalized);
    return Number.isFinite(parsed) && parsed >= 0 ? Number(parsed.toFixed(2)) : null;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 ? Number(value.toFixed(2)) : null;
  }
  return null;
}

export function parseOptionalPositiveFiniteNumber(value: unknown): number | null {
  const n = parseOptionalNonNegativeFiniteNumber(value);
  return n !== null && n > 0 ? n : null;
}

export function formatMlPromotionDisplayName(
  officialName: string | null | undefined
): string {
  const clean = String(officialName || '').trim();
  return clean || 'Nome não informado pela API';
}

export interface MlApiFetchResult<T = unknown> {
  ok: boolean;
  data: T | null;
  httpStatus: number | null;
  permissionDenied: boolean;
  error: MlPromotionsQueryError | null;
  attempts: number;
}

export async function fetchMlApiJsonWithRetry<T = unknown>(params: {
  url: string;
  headers: Record<string, string>;
  timeoutMs?: number;
  maxRetries?: number;
  retryBaseDelayMs?: number;
  itemId?: string;
  campaignId?: string;
  fetchImpl?: typeof fetch;
}): Promise<MlApiFetchResult<T>> {
  const fetchFn = params.fetchImpl || fetch;
  const timeoutMs = Math.max(500, params.timeoutMs ?? 7000);
  const maxRetries = Math.max(0, Math.min(3, params.maxRetries ?? 2));
  const baseDelayMs = Math.max(10, params.retryBaseDelayMs ?? 350);
  const endpoint = params.url.split('?')[0];

  const makeErr = (
    errorType: MlPromotionsQueryError['errorType'],
    message: string,
    httpStatus: number | null
  ): MlPromotionsQueryError => ({
    endpoint,
    itemId: params.itemId,
    campaignId: params.campaignId,
    httpStatus,
    errorType,
    message,
    occurredAtIso: new Date().toISOString(),
  });

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let resp: globalThis.Response;
    try {
      resp = await fetchFn(params.url, {
        headers: params.headers,
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timer);
      const isTimeout =
        err instanceof Error &&
        (err.name === 'AbortError' || /abort|timeout/i.test(err.message));
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, baseDelayMs * (attempt + 1)));
        continue;
      }
      return {
        ok: false,
        data: null,
        httpStatus: null,
        permissionDenied: false,
        error: makeErr(
          isTimeout ? 'timeout' : 'network_error',
          isTimeout
            ? `Tempo esgotado (${timeoutMs}ms) ao consultar ${endpoint}.`
            : `Erro de conexão ao consultar ${endpoint}: ${err instanceof Error ? err.message : 'falha de rede'}`,
          null
        ),
        attempts: attempt + 1,
      };
    }
    clearTimeout(timer);

    if (resp.status === 401) {
      return {
        ok: false,
        data: null,
        httpStatus: 401,
        permissionDenied: true,
        error: makeErr(
          'http_401',
          'Token de acesso inválido ou expirado (HTTP 401).',
          401
        ),
        attempts: attempt + 1,
      };
    }
    if (resp.status === 403) {
      return {
        ok: false,
        data: null,
        httpStatus: 403,
        permissionDenied: true,
        error: makeErr(
          'http_403',
          'Permissão insuficiente para consultar este recurso no Mercado Livre (HTTP 403).',
          403
        ),
        attempts: attempt + 1,
      };
    }
    if (resp.status === 404) {
      return {
        ok: false,
        data: null,
        httpStatus: 404,
        permissionDenied: false,
        error: makeErr(
          'http_404',
          'Recurso não encontrado na API do Mercado Livre (HTTP 404).',
          404
        ),
        attempts: attempt + 1,
      };
    }
    if (resp.status === 400) {
      return {
        ok: false,
        data: null,
        httpStatus: 400,
        permissionDenied: false,
        error: makeErr(
          'http_400',
          'Requisição inválida rejeitada pela API do Mercado Livre (HTTP 400).',
          400
        ),
        attempts: attempt + 1,
      };
    }
    if (
      resp.status === 429 ||
      resp.status === 500 ||
      resp.status === 502 ||
      resp.status === 503
    ) {
      if (attempt < maxRetries) {
        const retryAfterRaw = Number(resp.headers?.get?.('retry-after') ?? 0);
        const retryDelayMs =
          Number.isFinite(retryAfterRaw) && retryAfterRaw > 0
            ? Math.min(2000, retryAfterRaw * 1000)
            : baseDelayMs * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, retryDelayMs));
        continue;
      }
      return {
        ok: false,
        data: null,
        httpStatus: resp.status,
        permissionDenied: false,
        error: makeErr(
          resp.status === 429 ? 'http_429' : 'http_5xx',
          resp.status === 429
            ? 'Limite de requisições do Mercado Livre atingido (HTTP 429).'
            : `Instabilidade temporária na API do Mercado Livre (HTTP ${resp.status}).`,
          resp.status
        ),
        attempts: attempt + 1,
      };
    }
    if (!resp.ok) {
      return {
        ok: false,
        data: null,
        httpStatus: resp.status,
        permissionDenied: false,
        error: makeErr(
          'http_5xx',
          `Erro inesperado HTTP ${resp.status} ao consultar ${endpoint}.`,
          resp.status
        ),
        attempts: attempt + 1,
      };
    }

    const rawText = await resp.text().catch(() => null);
    if (rawText === null) {
      return {
        ok: false,
        data: null,
        httpStatus: resp.status,
        permissionDenied: false,
        error: makeErr(
          'incomplete_response',
          `Resposta incompleta ao ler corpo HTTP de ${endpoint}.`,
          resp.status
        ),
        attempts: attempt + 1,
      };
    }
    try {
      const parsed = JSON.parse(rawText) as T;
      return {
        ok: true,
        data: parsed,
        httpStatus: resp.status,
        permissionDenied: false,
        error: null,
        attempts: attempt + 1,
      };
    } catch {
      return {
        ok: false,
        data: null,
        httpStatus: resp.status,
        permissionDenied: false,
        error: makeErr(
          'invalid_json',
          `JSON inválido retornado por ${endpoint}.`,
          resp.status
        ),
        attempts: attempt + 1,
      };
    }
  }

  return {
    ok: false,
    data: null,
    httpStatus: null,
    permissionDenied: false,
    error: makeErr('network_error', `Falha desconhecida ao consultar ${endpoint}.`, null),
    attempts: maxRetries + 1,
  };
}

export interface PaginatedMlCampaignItemsResult {
  items: Array<Record<string, unknown>>;
  pagesFetched: number;
  totalReported: number | null;
  incomplete: boolean;
  incompleteReason: string | null;
  permissionDenied: boolean;
  errors: MlPromotionsQueryError[];
}

export async function paginateMlPromotionCampaignItems(params: {
  campaignId: string;
  campaignName: string | null;
  campaignType: string;
  headers: Record<string, string>;
  limit?: number;
  maxPages?: number;
  timeoutMs?: number;
  maxRetries?: number;
  retryBaseDelayMs?: number;
  fetchImpl?: typeof fetch;
}): Promise<PaginatedMlCampaignItemsResult> {
  const out: Array<Record<string, unknown>> = [];
  const errors: MlPromotionsQueryError[] = [];
  const seenKeys = new Set<string>();
  const limit = Math.max(1, Math.min(50, params.limit ?? 50));
  const maxPages = Math.max(1, Math.min(50, params.maxPages ?? 25));

  if (!params.campaignId) {
    return {
      items: out,
      pagesFetched: 0,
      totalReported: null,
      incomplete: false,
      incompleteReason: null,
      permissionDenied: false,
      errors,
    };
  }

  let searchAfter = '';
  let offset = 0;
  let pagesFetched = 0;
  let totalReported: number | null = null;
  let incomplete = false;
  let incompleteReason: string | null = null;
  let permissionDenied = false;

  while (pagesFetched < maxPages) {
    const qs = new URLSearchParams();
    qs.set('app_version', 'v2');
    qs.set('limit', String(limit));
    const normalizedCampaignType = String(params.campaignType || '').trim().toUpperCase();
    if (normalizedCampaignType) {
      qs.set('promotion_type', normalizedCampaignType);
    }
    if (searchAfter) {
      qs.set('search_after', searchAfter);
    } else if (offset > 0) {
      qs.set('offset', String(offset));
    }

    const url = `https://api.mercadolibre.com/seller-promotions/promotions/${encodeURIComponent(
      params.campaignId
    )}/items?${qs.toString()}`;
    const res = await fetchMlApiJsonWithRetry<unknown>({
      url,
      headers: params.headers,
      timeoutMs: params.timeoutMs,
      maxRetries: params.maxRetries,
      retryBaseDelayMs: params.retryBaseDelayMs,
      campaignId: params.campaignId,
      fetchImpl: params.fetchImpl,
    });

    if (!res.ok) {
      if (res.permissionDenied) permissionDenied = true;
      if (res.error) errors.push(res.error);
      incomplete = true;
      incompleteReason =
        res.error?.message || `Falha na página ${pagesFetched + 1} da campanha ${params.campaignId}.`;
      break;
    }

    pagesFetched += 1;
    const json = res.data as
      | {
          results?: Array<Record<string, unknown>>;
          paging?: {
            searchAfter?: string;
            search_after?: string;
            total?: number;
            offset?: number;
            limit?: number;
          };
        }
      | Array<Record<string, unknown>>
      | null;

    const pageItems = Array.isArray(json)
      ? json
      : Array.isArray(json?.results)
        ? json.results
        : null;

    if (!pageItems) {
      errors.push({
        endpoint: url.split('?')[0],
        campaignId: params.campaignId,
        httpStatus: res.httpStatus,
        errorType: 'schema_mismatch',
        message: 'Resposta de itens de campanha sem lista válida em "results".',
        occurredAtIso: new Date().toISOString(),
      });
      incomplete = true;
      incompleteReason = 'Estrutura inesperada na resposta de paginação da campanha.';
      break;
    }

    for (const entry of pageItems) {
      if (!entry || typeof entry !== 'object') continue;
      const itemId = String(entry.id || entry.item_id || '').trim().toUpperCase();
      const offerId = String(entry.offer_id || '').trim();
      const status = String(entry.status || '').trim().toLowerCase();
      const dedupeId = `${itemId}::${offerId}::${status}::${String(entry.price ?? '')}`;
      if (itemId && seenKeys.has(dedupeId)) continue;
      if (itemId) seenKeys.add(dedupeId);

      out.push({
        ...entry,
        __campaignId: params.campaignId,
        __campaignName: params.campaignName || '',
        __campaignType: params.campaignType,
      });
    }

    if (pageItems.length === 0) break;

    const paging = !Array.isArray(json) && json?.paging ? json.paging : null;
    if (paging && typeof paging.total === 'number' && Number.isFinite(paging.total)) {
      totalReported = paging.total;
    }

    const hasCursorKey = Boolean(
      paging && ('searchAfter' in paging || 'search_after' in paging)
    );
    const nextCursor = paging
      ? String(paging.searchAfter || paging.search_after || '').trim()
      : '';
    if (hasCursorKey) {
      if (!nextCursor || nextCursor === searchAfter) {
        break;
      }
      searchAfter = nextCursor;
      if (pagesFetched >= maxPages) {
        incomplete = true;
        incompleteReason = `Teto de segurança de ${maxPages} páginas atingido na campanha ${params.campaignId}.`;
        break;
      }
      continue;
    }

    if (totalReported !== null) {
      const nextOffset = offset + pageItems.length;
      if (nextOffset >= totalReported) break;
      offset = nextOffset;
      if (pagesFetched >= maxPages) {
        incomplete = true;
        incompleteReason = `Teto de segurança de ${maxPages} páginas atingido (${out.length}/${totalReported} itens).`;
        break;
      }
      continue;
    }

    break;
  }

  return {
    items: out,
    pagesFetched,
    totalReported,
    incomplete,
    incompleteReason,
    permissionDenied,
    errors,
  };
}

function toPositiveFinitePrice(value: unknown): number {
  const n = parseOptionalPositiveFiniteNumber(value);
  return n !== null ? n : 0;
}

export function getMlOfficialFixedFeeByPrice(price: number): number {
  const p = Number(price || 0);
  if (!Number.isFinite(p) || p <= 0 || p >= 79) return 0;
  if (p < 30) return 6.85;
  if (p < 50) return 7.90;
  return 8.75;
}

export interface SimulatedPromoPriceMetrics {
  simulatedPrice: number;
  descontoPct: number;
  comissaoPct: number;
  comissaoValor: number;
  taxaFixa: number;
  tarifaMl: number;
  impostoValor: number;
  frete: number;
  gastosUnitario: number;
  voceRecebeMl: number | null;
  breakEvenPrice: number | null;
  lucroLiquido: number | null;
  margemPct: number | null;
  atingeMeta: boolean;
  tier: 'favoravel' | 'atencao' | 'prejuizo' | 'sem_custo' | 'indisponivel';
}

export function simulatePromoPriceMetrics(params: {
  simulatedPrice: number;
  originalPrice: number;
  custoReal: number | null;
  comissaoPct: number;
  frete: number;
  impostoPct: number;
  gastosUnitario: number;
  taxaFixaOverride?: number | null;
  baseDealPrice?: number | null;
  baseTarifaMl?: number | null;
  tarifaIndisponivel?: boolean;
  freteIndisponivel?: boolean;
  profitTarget?: { tipo: 'pct' | 'brl'; valor: number } | null;
}): SimulatedPromoPriceMetrics {
  const simulatedPrice = Number(Math.max(0, Number(params.simulatedPrice) || 0).toFixed(2));
  const originalPrice = Number(Math.max(0, Number(params.originalPrice) || 0).toFixed(2));
  const tarifaIndisponivel = Boolean(params.tarifaIndisponivel);
  const freteIndisponivel = Boolean(params.freteIndisponivel);
  const comissaoPct = tarifaIndisponivel ? 0 : Math.max(0, Number(params.comissaoPct) || 0);
  const frete = freteIndisponivel ? 0 : Number(Math.max(0, Number(params.frete) || 0).toFixed(2));
  const impostoPct = Math.max(0, Number(params.impostoPct) || 0);
  const gastosUnitario = Number(Math.max(0, Number(params.gastosUnitario) || 0).toFixed(2));

  const descontoPct =
    originalPrice > 0 && simulatedPrice > 0 && simulatedPrice < originalPrice
      ? Number((((originalPrice - simulatedPrice) / originalPrice) * 100).toFixed(1))
      : 0;

  const baseDealPrice =
    typeof params.baseDealPrice === 'number' &&
    Number.isFinite(params.baseDealPrice) &&
    params.baseDealPrice > 0
      ? Number(params.baseDealPrice.toFixed(2))
      : 0;
  const baseTarifaMl =
    typeof params.baseTarifaMl === 'number' &&
    Number.isFinite(params.baseTarifaMl) &&
    params.baseTarifaMl > 0
      ? Number(params.baseTarifaMl.toFixed(2))
      : 0;
  const hasTaxaFixaOverride =
    typeof params.taxaFixaOverride === 'number' &&
    Number.isFinite(params.taxaFixaOverride) &&
    params.taxaFixaOverride >= 0;

  const taxaFixa = tarifaIndisponivel
    ? 0
    : hasTaxaFixaOverride
      ? Number((params.taxaFixaOverride as number).toFixed(2))
      : 0;

  let comissaoValor: number;
  let tarifaMl: number;
  if (tarifaIndisponivel) {
    comissaoValor = 0;
    tarifaMl = 0;
  } else if (
    baseDealPrice > 0 &&
    baseTarifaMl > 0 &&
    Math.abs(simulatedPrice - baseDealPrice) <= 0.005
  ) {
    tarifaMl = baseTarifaMl;
    comissaoValor = Math.max(0, Number((tarifaMl - taxaFixa).toFixed(2)));
  } else {
    comissaoValor = Number(((simulatedPrice * comissaoPct) / 100).toFixed(2));
    tarifaMl = Number((comissaoValor + taxaFixa).toFixed(2));
  }

  const impostoValor = Number(((simulatedPrice * impostoPct) / 100).toFixed(2));
  const voceRecebeMl =
    !tarifaIndisponivel && !freteIndisponivel
      ? Number((simulatedPrice - comissaoValor - taxaFixa - frete).toFixed(2))
      : null;

  const breakEvenDenom = 1 - (comissaoPct + impostoPct) / 100;
  const breakEvenPrice =
    params.custoReal !== null &&
    Number.isFinite(params.custoReal) &&
    params.custoReal > 0 &&
    !tarifaIndisponivel &&
    !freteIndisponivel &&
    breakEvenDenom > 0
      ? Number(
          ((params.custoReal + frete + taxaFixa + gastosUnitario) / breakEvenDenom).toFixed(2)
        )
      : null;

  if (tarifaIndisponivel || freteIndisponivel) {
    return {
      simulatedPrice,
      descontoPct,
      comissaoPct,
      comissaoValor,
      taxaFixa,
      tarifaMl,
      impostoValor,
      frete,
      gastosUnitario,
      voceRecebeMl: null,
      breakEvenPrice: null,
      lucroLiquido: null,
      margemPct: null,
      atingeMeta: false,
      tier: 'indisponivel',
    };
  }

  if (params.custoReal === null || !Number.isFinite(params.custoReal) || params.custoReal <= 0) {
    return {
      simulatedPrice,
      descontoPct,
      comissaoPct,
      comissaoValor,
      taxaFixa,
      tarifaMl,
      impostoValor,
      frete,
      gastosUnitario,
      voceRecebeMl,
      breakEvenPrice: null,
      lucroLiquido: null,
      margemPct: null,
      atingeMeta: false,
      tier: 'sem_custo',
    };
  }

  const lucroLiquido = Number(
    (
      simulatedPrice -
      params.custoReal -
      tarifaMl -
      frete -
      impostoValor -
      gastosUnitario
    ).toFixed(2)
  );
  const margemPct =
    simulatedPrice > 0 ? Number(((lucroLiquido / simulatedPrice) * 100).toFixed(2)) : 0;

  const target =
    params.profitTarget && params.profitTarget.valor > 0 ? params.profitTarget : null;
  const atingeMeta = target
    ? target.tipo === 'pct'
      ? margemPct >= target.valor
      : lucroLiquido >= target.valor
    : lucroLiquido > 0;

  const tier: 'favoravel' | 'atencao' | 'prejuizo' =
    lucroLiquido <= 0 ? 'prejuizo' : atingeMeta ? 'favoravel' : 'atencao';

  return {
    simulatedPrice,
    descontoPct,
    comissaoPct,
    comissaoValor,
    taxaFixa,
    tarifaMl,
    impostoValor,
    frete,
    gastosUnitario,
    voceRecebeMl,
    breakEvenPrice,
    lucroLiquido,
    margemPct,
    atingeMeta,
    tier,
  };
}

export function extractMlPromotionPriceAndDiscount(params: {
  rawPromo: Record<string, unknown>;
  fallbackPrice: number;
  fallbackOriginalPrice?: number;
}): {
  originalPrice: number | null;
  dealPrice: number | null;
  precoMin: number | null;
  precoMax: number | null;
  hasOfficialRange: boolean;
  descontoPct: number | null;
  hasSuggestedPrice: boolean;
} {
  const { rawPromo, fallbackPrice, fallbackOriginalPrice } = params;
  const normStatus = normalizeMlPromotionStatus(rawPromo.status);
  const offersArr = Array.isArray(rawPromo.offers)
    ? (rawPromo.offers as Array<Record<string, unknown>>)
    : [];
  const firstOffer = offersArr.at(0) || {};

  // Zero representa valor efetivamente igual a zero; null representa informação ausente/indisponível.
  const originalPrice =
    parseOptionalNonNegativeFiniteNumber(rawPromo.original_price) ??
    parseOptionalNonNegativeFiniteNumber(firstOffer.original_price) ??
    parseOptionalPositiveFiniteNumber(fallbackOriginalPrice) ??
    parseOptionalPositiveFiniteNumber(fallbackPrice) ??
    null;

  const rawPrice = parseOptionalNonNegativeFiniteNumber(rawPromo.price);
  const suggestedPrice = parseOptionalNonNegativeFiniteNumber(
    rawPromo.suggested_discounted_price
  );
  const firstOfferNewPrice = parseOptionalNonNegativeFiniteNumber(firstOffer.new_price);
  const firstOfferPrice = parseOptionalNonNegativeFiniteNumber(firstOffer.price);
  const rawDealPriceField = parseOptionalNonNegativeFiniteNumber(rawPromo.deal_price);

  let precoMin: number | null = null;
  let precoMax: number | null = null;
  let rawDealPrice: number | null = null;
  let hasSuggestedPrice = false;

  if (normStatus === 'started') {
    const activePrice =
      rawPrice ?? firstOfferPrice ?? firstOfferNewPrice ?? rawDealPriceField ?? null;
    precoMin = activePrice;
    precoMax = activePrice;
    rawDealPrice = activePrice;
  } else {
    // Faixa oficial para propostas elegíveis ('candidate'):
    // Nunca inventa preços usando discount_percentage / max_discount_percentage.
    const minApi =
      parseOptionalNonNegativeFiniteNumber(rawPromo.min_discounted_price) ??
      parseOptionalNonNegativeFiniteNumber(firstOffer.min_price) ??
      null;
    const maxApi =
      parseOptionalNonNegativeFiniteNumber(rawPromo.max_discounted_price) ??
      suggestedPrice ??
      firstOfferNewPrice ??
      rawPrice ??
      null;
    precoMax = maxApi ?? minApi ?? null;
    precoMin =
      minApi !== null && (precoMax === null || minApi <= precoMax)
        ? minApi
        : precoMax;

    // Preço inicial exibido: prioriza suggested_discounted_price -> offers[0].new_price -> precoMax -> price
    rawDealPrice = suggestedPrice ?? firstOfferNewPrice ?? precoMax ?? rawPrice ?? null;
    hasSuggestedPrice = Boolean(
      suggestedPrice !== null ||
        firstOfferNewPrice !== null ||
        (minApi !== null && maxApi !== null)
    );
  }

  const dealPrice = rawDealPrice !== null ? Number(rawDealPrice.toFixed(2)) : null;
  const hasOfficialRange =
    precoMin !== null && precoMax !== null && precoMax > precoMin;

  const descontoPct =
    originalPrice !== null &&
    originalPrice > 0 &&
    dealPrice !== null &&
    dealPrice >= 0 &&
    dealPrice < originalPrice
      ? Number((((originalPrice - dealPrice) / originalPrice) * 100).toFixed(1))
      : null;

  return {
    originalPrice,
    dealPrice,
    precoMin,
    precoMax,
    hasOfficialRange,
    descontoPct,
    hasSuggestedPrice,
  };
}

export function extractMlItemNumericDigits(rawIdOrUrl: unknown): string {
  const s = String(rawIdOrUrl || '').trim().toUpperCase();
  if (!s) return '';
  const match = s.match(/MLB[-_]?(\d{5,16})/);
  return match ? match[1] : '';
}

export function isSyntheticMlItemUrl(rawUrl: unknown): boolean {
  const s = String(rawUrl || '').trim();
  if (!s) return true;
  return /^https?:\/\/(?:produto\.)?mercadolivre\.com\.br\/MLB-?\d+\/?$/i.test(s);
}

export function resolveMlOfficialPermalink(
  rawPermalink: unknown,
  itemId: unknown
): string {
  const clean = String(rawPermalink || '').trim();
  const isBrokenUnhyphenated =
    /^https?:\/\/produto\.mercadolivre\.com\.br\/MLB\d+\/?$/i.test(clean);
  if (clean && !isBrokenUnhyphenated && isAllowedBrazilMarketplaceUrl(clean)) {
    return clean;
  }
  const digits =
    extractMlItemNumericDigits(itemId) || extractMlItemNumericDigits(clean);
  return digits ? `https://produto.mercadolivre.com.br/MLB-${digits}` : '';
}

export function extractMlSellerSkuFromItemBody(
  body: Record<string, unknown> | null | undefined
): string {
  if (!body || typeof body !== 'object') return '';
  const attrs = Array.isArray(body.attributes)
    ? (body.attributes as Array<Record<string, unknown>>)
    : [];
  const skuAttr = attrs.find(
    (a) => String(a.id || '').toUpperCase() === 'SELLER_SKU'
  );
  const directSku = String(
    skuAttr?.value_name || skuAttr?.value_id || ''
  ).trim();
  if (directSku) return directSku;

  const customField = String(body.seller_custom_field || '').trim();
  if (customField) return customField;

  const variations = Array.isArray(body.variations)
    ? (body.variations as Array<Record<string, unknown>>)
    : [];
  for (const v of variations) {
    const vAttrs = Array.isArray(v.attributes)
      ? (v.attributes as Array<Record<string, unknown>>)
      : [];
    const vSkuAttr = vAttrs.find(
      (a) => String(a.id || '').toUpperCase() === 'SELLER_SKU'
    );
    const vSku = String(
      vSkuAttr?.value_name ||
        vSkuAttr?.value_id ||
        v.seller_custom_field ||
        ''
    ).trim();
    if (vSku) return vSku;
  }
  return '';
}

export interface SkuMapRelationshipRecord {
  sheetRow?: number;
  usuario: string;
  contaId: string;
  mlbId: string;
  skuUpSeller: string;
  tituloMl?: string;
  tituloUpSeller?: string;
  tipoVinculo?: string;
  atualizadoEmBr?: string;
}

export interface UpSellerTitleSimilaritySuggestion {
  sku: string;
  titulo: string;
  imagem: string;
  custoCompra: number;
  statusCusto: 'Com Custo' | 'Sem Custo';
  estoqueAtual: number;
  score: number;
  motivosMatch: string[];
}

export function stripCatalogPrefixFromTitle(rawTitle: unknown): string {
  return String(rawTitle ?? '')
    .replace(/^\s*catalog\s*:\s*/i, '')
    .trim();
}

export function parseStrictUpSellerDecimalCost(rawCost: unknown): {
  custo: number | null;
  statusCusto: 'Com Custo' | 'Sem Custo';
} {
  if (rawCost === null || rawCost === undefined) {
    return { custo: null, statusCusto: 'Sem Custo' };
  }
  if (typeof rawCost === 'number') {
    if (!Number.isFinite(rawCost) || rawCost <= 0) {
      return { custo: null, statusCusto: 'Sem Custo' };
    }
    return { custo: Number(rawCost.toFixed(2)), statusCusto: 'Com Custo' };
  }
  const str = String(rawCost).replace(/\u00A0/g, ' ').trim();
  if (
    !str ||
    /^[-—–]+$/.test(str) ||
    /^(?:nan|n\/a|na|null|undefined|sem\s*custo)$/i.test(str)
  ) {
    return { custo: null, statusCusto: 'Sem Custo' };
  }
  const parsed = parseNumeroBR(str, NaN);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return { custo: null, statusCusto: 'Sem Custo' };
  }
  return { custo: Number(parsed.toFixed(2)), statusCusto: 'Com Custo' };
}

function normalizeExactUpSellerHeader(raw: unknown): string {
  return String(raw ?? '')
    .replace(/\u00A0/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function sanitizeImageHttpUrl(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return s.startsWith('http://') ? `https://${s.slice(7)}` : s;
  } catch {
    return '';
  }
}

export function parseUpSellerInventoryMatrix(
  matrix: unknown[][],
  usuario: string,
  options?: { contaId?: string }
): {
  matchedExactUpSeller: boolean;
  detectedHeaders: string[];
  sheetKind: 'lista_estoque' | 'lista_kits' | 'generic';
  items: InventoryImportDraft[];
} {
  const nonEmptyRows = matrix
    .map((r) => (Array.isArray(r) ? r.map((c) => c ?? '') : []))
    .filter((r) => r.some((c) => String(c).trim() !== ''));

  if (nonEmptyRows.length === 0) {
    return {
      matchedExactUpSeller: false,
      detectedHeaders: [],
      sheetKind: 'generic',
      items: [],
    };
  }

  let headerIdx = -1;
  let skuCol = -1;
  let isKitSheet = false;
  let tituloCol = -1;
  let custoCol = -1;
  let disponivelCol = -1;
  let estoqueAtualCol = -1;
  let imagemCol = -1;

  for (let r = 0; r < Math.min(15, nonEmptyRows.length); r += 1) {
    const normCells = nonEmptyRows[r].map(normalizeExactUpSellerHeader);
    const idxKitSku = normCells.findIndex((h) => h === 'kit sku');
    const idxSku = normCells.findIndex((h) => h === 'sku');
    const candSkuCol = idxKitSku >= 0 ? idxKitSku : idxSku;
    const candTituloCol = normCells.findIndex((h) => h === 'titulo');
    const candCustoCol = normCells.findIndex((h) => h === 'custo medio');
    const candDispCol = normCells.findIndex((h) => h === 'disponivel');
    const candEstCol = normCells.findIndex((h) => h === 'estoque atual');
    const candImgCol = normCells.findIndex((h) => h === 'imagem');

    const hasCoreMatch =
      candSkuCol >= 0 &&
      (candCustoCol >= 0 ||
        candDispCol >= 0 ||
        candEstCol >= 0 ||
        candTituloCol >= 0);

    if (hasCoreMatch) {
      headerIdx = r;
      skuCol = candSkuCol;
      isKitSheet = idxKitSku >= 0;
      tituloCol = candTituloCol;
      custoCol = candCustoCol;
      disponivelCol = candDispCol;
      estoqueAtualCol = candEstCol;
      imagemCol = candImgCol;
      break;
    }
  }

  if (headerIdx < 0) {
    return {
      matchedExactUpSeller: false,
      detectedHeaders: [],
      sheetKind: 'generic',
      items: [],
    };
  }

  const headerRow = nonEmptyRows[headerIdx];
  const detectedHeaders = headerRow.map((c) => String(c ?? '').trim());
  const dataRows = nonEmptyRows.slice(headerIdx + 1);
  const nowBr = new Date().toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const contaId = String(options?.contaId || '').trim();

  const items: InventoryImportDraft[] = [];
  for (const row of dataRows) {
    const skuOriginal = String(row[skuCol] ?? '').trim();
    if (!skuOriginal || /^(?:total|subtotal|soma(?:\s+geral)?|resumo)$/i.test(skuOriginal)) {
      continue;
    }

    const rawTitle = tituloCol >= 0 ? String(row[tituloCol] ?? '').trim() : '';
    const cleanedTitle = stripCatalogPrefixFromTitle(rawTitle);
    if (cleanedTitle && /^(?:total|subtotal|soma(?:\s+geral)?|resumo)$/i.test(cleanedTitle)) {
      continue;
    }
    const titulo = cleanedTitle || skuOriginal;

    // Custo Médio do UpSeller já é o valor fechado do item/kit (nunca multiplicar por Unidades_Kit)
    const rawCost = custoCol >= 0 ? row[custoCol] : '';
    const parsedCost = parseStrictUpSellerDecimalCost(rawCost);
    const custoCompra = parsedCost.custo ?? 0;

    // Estoque: Disponível e Estoque Atual
    const rawDisp = disponivelCol >= 0 ? String(row[disponivelCol] ?? '').trim() : '';
    const rawEst = estoqueAtualCol >= 0 ? String(row[estoqueAtualCol] ?? '').trim() : '';
    const hasDisp = rawDisp !== '' && rawDisp !== '-' && rawDisp !== '—';
    const hasEst = rawEst !== '' && rawEst !== '-' && rawEst !== '—';
    const estoqueSource = hasDisp ? row[disponivelCol] : hasEst ? row[estoqueAtualCol] : 0;
    const estoqueAtual = Math.max(0, Math.round(parseNumeroBR(estoqueSource, 0)));

    const imagem = imagemCol >= 0 ? sanitizeImageHttpUrl(row[imagemCol]) : '';
    const inferred = identifyBrazilProductCategoryAndWeight(titulo, '');

    items.push({
      usuario,
      contaId,
      sku: skuOriginal,
      titulo,
      categoria: inferred.categoria as CompetitorCategoryName,
      marketplace: 'Mercado Livre',
      estoqueAtual,
      custoCompra,
      statusCusto: parsedCost.statusCusto,
      pesoKg: inferred.pesoVolumetricoKg,
      impostoPct: 0,
      precoVendaAtual: 0,
      url: '',
      imagem,
      atualizadoEmBr: nowBr,
      providedFields: {
        sku: true,
        titulo: Boolean(cleanedTitle),
        custoCompra: parsedCost.custo !== null,
        explicitEmptyCost: custoCol >= 0 && parsedCost.custo === null,
        estoqueAtual: hasDisp || hasEst,
        imagem: Boolean(imagem),
        contaId: Boolean(contaId),
        marketplace: false,
        categoria: false,
        pesoKg: false,
        impostoPct: false,
        precoVendaAtual: false,
        url: false,
      },
    });
  }

  return {
    matchedExactUpSeller: true,
    detectedHeaders,
    sheetKind: isKitSheet ? 'lista_kits' : 'lista_estoque',
    items,
  };
}

const PT_SIMILARITY_STOPWORDS = new Set([
  'de',
  'da',
  'do',
  'dos',
  'das',
  'para',
  'pra',
  'com',
  'sem',
  'ao',
  'aos',
  'em',
  'no',
  'na',
  'nos',
  'nas',
  'e',
  'ou',
  'o',
  'a',
  'os',
  'as',
  'um',
  'uma',
  'kit',
  'combo',
  'oferta',
  'promocao',
  'original',
  'novo',
  'nova',
  'super',
  'un',
  'und',
  'unid',
  'unidade',
  'unidades',
  'sache',
  'saches',
  'pacote',
  'pacotes',
  'caixa',
  'caixas',
  'cx',
  'catalog',
]);

const GENERIC_SUGGESTION_TOKENS = new Set([
  'pet',
  'pets',
  'cao',
  'caes',
  'cachorro',
  'cachorros',
  'gato',
  'gatos',
  'felino',
  'felinos',
  'canino',
  'caninos',
  'animal',
  'animais',
  'adulto',
  'adultos',
  'filhote',
  'filhotes',
  'senior',
  'porte',
  'pequeno',
  'pequena',
  'medio',
  'media',
  'grande',
  'gigante',
  'mini',
  'micro',
  'raca',
  'racas',
  'todas',
  'todos',
  'toda',
  'todo',
  'tam',
  'tamanho',
  'tamanhos',
  'cor',
  'cores',
  'azul',
  'rosa',
  'preto',
  'preta',
  'branco',
  'branca',
  'marrom',
  'cinza',
  'verde',
  'bege',
  'vermelho',
  'vermelha',
  'amarelo',
  'amarela',
  'roxo',
  'roxa',
  'lilas',
  'dourado',
  'prata',
  'estampa',
  'estampado',
  'estampada',
  'liso',
  'lisa',
  'premium',
  'plus',
  'pro',
  'max',
  'ultra',
  'extra',
  'linha',
  'tipo',
  'uso',
  'dia',
  'mais',
  'alta',
  'qualidade',
  'melhor',
  'top',
  'casa',
  'soft',
  'comfort',
  'conforto',
  'macio',
  'macia',
  'natural',
  'tradicional',
  'classic',
  'classico',
  'especial',
  'care',
  'vet',
  'med',
  'box',
  'pack',
  'pote',
  'lata',
  'frasco',
  'refil',
  'sabor',
  'sabores',
  'pct',
  'pcts',
  'display',
  'fardo',
  'item',
  'itens',
  'peca',
  'pecas',
  'pcs',
]);

export function normalizeSearchText(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\/\-*_.,:;()[\]{}|+]+/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesMultiWordNormalizedSearch(
  haystack: string,
  rawQuery: string
): boolean {
  const qNorm = normalizeSearchText(rawQuery);
  if (!qNorm) return true;
  const tokens = qNorm.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const hayNorm = normalizeSearchText(haystack);
  if (tokens.every((tk) => hayNorm.includes(tk))) return true;
  // Fallback compacto para códigos com /, -, * (ex.: "P54-CARNE" vs "p54carne" ou "100/g" vs "100g")
  const hayCompact = hayNorm.replace(/\s+/g, '');
  const qCompact = qNorm.replace(/\s+/g, '');
  if (qCompact.length >= 2 && hayCompact.includes(qCompact)) return true;
  return tokens.every((tk) => hayNorm.includes(tk) || hayCompact.includes(tk));
}

const FLAVOR_CANONICAL_MAP: Record<string, string> = {
  carne: 'carne',
  carnes: 'carne',
  bovino: 'carne',
  bovina: 'carne',
  frango: 'frango',
  frangos: 'frango',
  galinha: 'frango',
  ave: 'frango',
  aves: 'frango',
  peixe: 'peixe',
  peixes: 'peixe',
  salmao: 'salmao',
  cordeiro: 'cordeiro',
  atum: 'atum',
  peru: 'peru',
  pato: 'pato',
  figado: 'figado',
  legume: 'legumes',
  legumes: 'legumes',
  vegetal: 'legumes',
  vegetais: 'legumes',
  sardinha: 'sardinha',
  camarao: 'camarao',
  bacon: 'bacon',
  queijo: 'queijo',
  churrasco: 'churrasco',
  costela: 'costela',
  picanha: 'picanha',
  linguica: 'linguica',
  javali: 'javali',
  suino: 'suino',
  suina: 'suino',
  porco: 'suino',
  vitela: 'vitela',
  truta: 'truta',
  bacalhau: 'bacalhau',
  presunto: 'presunto',
  salame: 'salame',
  calabresa: 'calabresa',
  morango: 'morango',
  baunilha: 'baunilha',
  chocolate: 'chocolate',
  cacau: 'chocolate',
  banana: 'banana',
  menta: 'menta',
  hortela: 'menta',
  laranja: 'laranja',
  limao: 'limao',
  uva: 'uva',
  cereja: 'cereja',
  maca: 'maca',
  mel: 'mel',
  coco: 'coco',
  maracuja: 'maracuja',
  mamao: 'mamao',
  amendoim: 'amendoim',
  canela: 'canela',
  gengibre: 'gengibre',
  aveia: 'aveia',
  cenoura: 'cenoura',
  batata: 'batata',
  espinafre: 'espinafre',
  abobora: 'abobora',
  misto: 'misto',
  mistos: 'misto',
  sortido: 'sortido',
  sortidos: 'sortido',
  mix: 'misto',
  tradicional: 'tradicional',
  peperoni: 'pepperoni',
  pepperoni: 'pepperoni',
  faisao: 'faisao',
  coelho: 'coelho',
  lombo: 'lombo',
  leite: 'leite',
  iogurte: 'iogurte',
  cafe: 'cafe',
  caramelo: 'caramelo',
  framboesa: 'framboesa',
  pessego: 'pessego',
  abacaxi: 'abacaxi',
  melancia: 'melancia',
  eucalipto: 'eucalipto',
  lavanda: 'lavanda',
  camomila: 'camomila',
  alecrim: 'alecrim',
  citronela: 'citronela',
  aloe: 'aloe',
  bambu: 'bambu',
  talco: 'talco',
};

interface ExtractedTitleSignals {
  normalizedText: string;
  tokens: string[];
  tokenSet: Set<string>;
  bigrams: Set<string>;
  quantities: Set<number>;
  weightsCanonical: Set<string>;
  flavors: Set<string>;
}

export interface CriticalTitleCompatibility {
  compatible: boolean;
  weightStatus: 'exact' | 'missing_both' | 'missing_one' | 'conflict';
  quantityStatus: 'exact' | 'missing_both' | 'missing_one' | 'conflict';
  flavorStatus: 'exact' | 'missing_both' | 'missing_one' | 'conflict';
  upWeights: string[];
  mlWeights: string[];
  upQuantities: number[];
  mlQuantities: number[];
  upFlavors: string[];
  mlFlavors: string[];
  conflictReasons: string[];
  matchReasons: string[];
}

function areSetsEqual<T>(a: Set<T>, b: Set<T>): boolean {
  if (a.size !== b.size) return false;
  for (const val of a) {
    if (!b.has(val)) return false;
  }
  return true;
}

function extractTitleSimilaritySignals(
  titleText: string,
  skuText = ''
): ExtractedTitleSignals {
  const cleanTitle = stripCatalogPrefixFromTitle(titleText)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const cleanSku = String(skuText || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const combined = `${cleanTitle} ${cleanSku}`.trim();

  const quantities = new Set<number>();
  const unitNounQtyRe =
    /\b(\d{1,4})\s*(?:saches?|un|und|unid|unidades?|potes?|latas?|pacotes?|pcts?|rolos?|tapetes?|folhas?|capsulas?|comprimidos?|doses?|frascos?|cx|caixas?|itens?|pcs?|pecas?|displays?|fardos?)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = unitNounQtyRe.exec(combined)) !== null) {
    const q = Number(m[1]);
    if (Number.isInteger(q) && q >= 1 && q <= 2000) {
      quantities.add(q);
    }
  }

  const otherQtyPatterns = [
    /\b(?:kit|combo|pack|cx|caixa|display|fardo|pct|pacote)\s*(?:c\/|com|de|-|\s)?\s*(\d{1,4})\b(?!\s*(?:kg|g|gr|gramas?|mg|ml|l|lt|litros?|cm|mm)\b)/gi,
    /\bc\/\s*(\d{1,4})\b(?!\s*(?:kg|g|gr|gramas?|mg|ml|l|lt|litros?|cm|mm)\b)/gi,
    /\b[pk](?:it)?[-_]?(\d{1,4})\b(?!\s*(?:kg|g|gr|gramas?|mg|ml|l|lt|litros?|cm|mm)\b)/gi,
    /(?:^|[-_\s])(\d{1,4})\s*x(?=\s*(?:un|und|unid|unidades?|saches?|potes?|latas?|pcts?|pacotes?|frascos?|cx|caixas?|$))/gi,
  ];
  for (const re of otherQtyPatterns) {
    while ((m = re.exec(combined)) !== null) {
      const q = Number(m[1]);
      if (Number.isInteger(q) && q >= 2 && q <= 2000) {
        quantities.add(q);
      }
    }
  }

  const weightsCanonical = new Set<string>();
  const weightRe = /(\d+(?:[.,]\d+)?)\s*(kg|g|gr|gramas?|mg|ml|l|lt|litros?|cm|mm)\b/gi;
  let wm: RegExpExecArray | null;
  while ((wm = weightRe.exec(combined)) !== null) {
    const val = Number(wm[1].replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) continue;
    const unit = wm[2].toLowerCase();
    if (unit === 'kg') {
      weightsCanonical.add(`${Math.round(val * 1000)}g`);
    } else if (unit === 'g' || unit === 'gr' || unit.startsWith('grama')) {
      weightsCanonical.add(`${Math.round(val)}g`);
    } else if (unit === 'mg') {
      weightsCanonical.add(`${Math.round(val)}mg`);
    } else if (unit === 'l' || unit === 'lt' || unit.startsWith('litro')) {
      weightsCanonical.add(`${Math.round(val * 1000)}ml`);
    } else if (unit === 'ml') {
      weightsCanonical.add(`${Math.round(val)}ml`);
    } else {
      weightsCanonical.add(`${val}${unit}`);
    }
  }

  const rawTokens = combined
    .replace(/\b[pk](\d{1,4})\b/gi, '$1')
    .split(/[^a-z0-9]+/)
    .map((t) => t.trim())
    .filter((t) => {
      if (!t || t.length < 2) return false;
      if (PT_SIMILARITY_STOPWORDS.has(t)) return false;
      // Evita duplicar tokens de gramatura já comparados estruturalmente
      if (/^\d+(?:g|kg|gr|mg|ml|l|lt|cm|mm)$/.test(t)) return false;
      return true;
    });

  const flavors = new Set<string>();
  for (const t of rawTokens) {
    const canonFlavor = FLAVOR_CANONICAL_MAP[t];
    if (canonFlavor) {
      flavors.add(canonFlavor);
    }
  }

  const dedupedTokens: string[] = [];
  const tokenSet = new Set<string>();
  for (const t of rawTokens) {
    if (!tokenSet.has(t)) {
      tokenSet.add(t);
      dedupedTokens.push(t);
    }
  }

  const bigrams = new Set<string>();
  for (let i = 0; i + 1 < rawTokens.length; i += 1) {
    if (rawTokens[i] !== rawTokens[i + 1]) {
      bigrams.add(`${rawTokens[i]} ${rawTokens[i + 1]}`);
    }
  }

  return {
    normalizedText: cleanTitle,
    tokens: dedupedTokens,
    tokenSet,
    bigrams,
    quantities,
    weightsCanonical,
    flavors,
  };
}

function compareCriticalSignals(
  upSignals: ExtractedTitleSignals,
  mlSignals: ExtractedTitleSignals
): CriticalTitleCompatibility {
  const upWeights = Array.from(upSignals.weightsCanonical).sort();
  const mlWeights = Array.from(mlSignals.weightsCanonical).sort();
  const upQuantities = Array.from(upSignals.quantities).sort((a, b) => a - b);
  const mlQuantities = Array.from(mlSignals.quantities).sort((a, b) => a - b);
  const upFlavors = Array.from(upSignals.flavors).sort();
  const mlFlavors = Array.from(mlSignals.flavors).sort();

  const conflictReasons: string[] = [];
  const matchReasons: string[] = [];

  // 1) Gramatura / Peso / Volume / Medida — trava estrita (ex.: 110g != 45g != 180g)
  let weightStatus: CriticalTitleCompatibility['weightStatus'] = 'missing_both';
  if (upWeights.length > 0 && mlWeights.length > 0) {
    if (areSetsEqual(upSignals.weightsCanonical, mlSignals.weightsCanonical)) {
      weightStatus = 'exact';
      matchReasons.push(`Gramatura exata: ${upWeights.join(' + ')}`);
    } else {
      weightStatus = 'conflict';
      conflictReasons.push(
        `Gramatura divergente: ${upWeights.join('/')} ≠ ${mlWeights.join('/')}`
      );
    }
  } else if (upWeights.length > 0 || mlWeights.length > 0) {
    weightStatus = 'missing_one';
  }

  // 2) Quantidade de unidades / kit — trava estrita (ex.: 10 != 7 != 24)
  let quantityStatus: CriticalTitleCompatibility['quantityStatus'] = 'missing_both';
  if (upQuantities.length > 0 && mlQuantities.length > 0) {
    if (areSetsEqual(upSignals.quantities, mlSignals.quantities)) {
      quantityStatus = 'exact';
      matchReasons.push(`Quantidade exata: ${upQuantities.join('/')} un.`);
    } else {
      quantityStatus = 'conflict';
      conflictReasons.push(
        `Quantidade divergente: ${upQuantities.join('/')} un. ≠ ${mlQuantities.join('/')} un.`
      );
    }
  } else if (upQuantities.length > 0 || mlQuantities.length > 0) {
    quantityStatus = 'missing_one';
  }

  // 3) Sabor / Variante — trava estrita quando ambos especificam sabor
  let flavorStatus: CriticalTitleCompatibility['flavorStatus'] = 'missing_both';
  if (upFlavors.length > 0 && mlFlavors.length > 0) {
    const overlap = upFlavors.filter((f) => mlSignals.flavors.has(f));
    if (areSetsEqual(upSignals.flavors, mlSignals.flavors)) {
      flavorStatus = 'exact';
      matchReasons.push(`Sabor exato: ${upFlavors.join(', ')}`);
    } else if (overlap.length === 0) {
      flavorStatus = 'conflict';
      conflictReasons.push(
        `Sabor divergente: ${upFlavors.join('/')} ≠ ${mlFlavors.join('/')}`
      );
    } else {
      // Um título traz sabor extra diferente (ex.: Carne vs Carne + Frango) -> alerta/conflito
      flavorStatus = 'conflict';
      conflictReasons.push(
        `Sabores divergentes: ${upFlavors.join('/')} ≠ ${mlFlavors.join('/')}`
      );
    }
  } else if (upFlavors.length > 0 || mlFlavors.length > 0) {
    flavorStatus = 'missing_one';
  }

  const compatible =
    weightStatus !== 'conflict' &&
    quantityStatus !== 'conflict' &&
    flavorStatus !== 'conflict';

  return {
    compatible,
    weightStatus,
    quantityStatus,
    flavorStatus,
    upWeights,
    mlWeights,
    upQuantities,
    mlQuantities,
    upFlavors,
    mlFlavors,
    conflictReasons,
    matchReasons,
  };
}

export function evaluateCriticalTitleCompatibility(params: {
  upSellerTitle: string;
  upSellerSku?: string;
  mlTitle: string;
  mlSku?: string;
}): CriticalTitleCompatibility {
  const upSignals = extractTitleSimilaritySignals(
    params.upSellerTitle || '',
    params.upSellerSku || ''
  );
  const mlSignals = extractTitleSimilaritySignals(
    params.mlTitle || '',
    params.mlSku || ''
  );
  return compareCriticalSignals(upSignals, mlSignals);
}

export function rankUpSellerSuggestionsForMlListing(params: {
  mlTitle: string;
  mlSku?: string;
  upSellerItems: InventoryCostItem[];
  limit?: number;
}): UpSellerTitleSimilaritySuggestion[] {
  const limit = Math.max(1, Math.min(10, params.limit ?? 3));
  const mlSignals = extractTitleSimilaritySignals(params.mlTitle, params.mlSku || '');

  const scored: UpSellerTitleSimilaritySuggestion[] = [];

  for (const up of params.upSellerItems || []) {
    const upCleanTitle = stripCatalogPrefixFromTitle(up.titulo || up.sku);
    const upSignals = extractTitleSimilaritySignals(upCleanTitle, up.sku || '');
    if (upSignals.tokens.length === 0 && upSignals.quantities.size === 0) continue;

    // Trava estrita: rejeita qualquer divergência de gramatura, quantidade ou sabor
    const compat = compareCriticalSignals(upSignals, mlSignals);
    if (!compat.compatible) {
      continue;
    }

    const matchedTokens: string[] = [];
    for (const tk of upSignals.tokens) {
      if (mlSignals.tokenSet.has(tk)) {
        matchedTokens.push(tk);
      } else if (
        tk.length >= 4 &&
        mlSignals.tokens.some((mt) => mt.startsWith(tk) || tk.startsWith(mt))
      ) {
        matchedTokens.push(tk);
      }
    }

    const nonNumericMatched = matchedTokens.filter((t) => !/^\d+$/.test(t));
    const upRecall =
      upSignals.tokens.length > 0
        ? matchedTokens.length / upSignals.tokens.length
        : 0;
    const unionSize = new Set([...mlSignals.tokens, ...upSignals.tokens]).size;
    const jaccard = unionSize > 0 ? matchedTokens.length / unionSize : 0;

    let score = upRecall * 44 + jaccard * 18;
    const motivosMatch: string[] = [...compat.matchReasons];

    if (compat.quantityStatus === 'exact') {
      score += 26;
    } else if (compat.quantityStatus === 'missing_one') {
      const hasMultiPack =
        compat.upQuantities.some((q) => q >= 2) ||
        compat.mlQuantities.some((q) => q >= 2);
      if (hasMultiPack) {
        // Evita sugerir kit multipack para anúncio unitário sem quantidade explícita
        continue;
      }
      score -= 10;
    }

    if (compat.weightStatus === 'exact') {
      score += 20;
    } else if (compat.weightStatus === 'missing_one') {
      score -= 12;
    }

    if (compat.flavorStatus === 'exact') {
      score += 12;
    } else if (compat.flavorStatus === 'missing_one') {
      score -= 8;
    }

    // Bigramas (marca/sabor adjacente, ex: "carne molho")
    let bigramHits = 0;
    for (const bg of upSignals.bigrams) {
      if (mlSignals.bigrams.has(bg)) {
        bigramHits += 1;
      }
    }
    if (bigramHits > 0) {
      score += Math.min(14, bigramHits * 7);
    }

    const specificKeywordsMatched = nonNumericMatched.filter(
      (t) => t.length >= 3 && !GENERIC_SUGGESTION_TOKENS.has(t)
    );
    if (specificKeywordsMatched.length > 0) {
      motivosMatch.push(`Palavras: ${specificKeywordsMatched.slice(0, 4).join(', ')}`);
    } else if (nonNumericMatched.length > 0) {
      motivosMatch.push(`Palavras: ${nonNumericMatched.slice(0, 4).join(', ')}`);
    }

    // Bloqueia sugestões irrelevantes: exige pelo menos 1 palavra-chave específica do produto
    // (ex.: impede sugerir medicamento só por compartilhar "cães", "gatos", "pet" ou "100g" com um cobertor)
    if (specificKeywordsMatched.length === 0) {
      continue;
    }

    const boundedScore = Math.max(0, Math.min(99, Math.round(score)));
    if (boundedScore <= 22) continue;

    scored.push({
      sku: up.sku,
      titulo: upCleanTitle,
      imagem: up.imagem || '',
      custoCompra: up.custoCompra > 0 ? Number(up.custoCompra.toFixed(2)) : 0,
      statusCusto: up.custoCompra > 0 ? 'Com Custo' : 'Sem Custo',
      estoqueAtual: up.estoqueAtual,
      score: boundedScore,
      motivosMatch,
    });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.statusCusto !== b.statusCusto) {
      return a.statusCusto === 'Com Custo' ? -1 : 1;
    }
    return a.titulo.length - b.titulo.length;
  });

  return scored.slice(0, limit);
}

export interface MlListingTitleSimilaritySuggestion {
  mlbId: string;
  contaId: string;
  titulo: string;
  sellerSku: string;
  thumbnail: string;
  url: string;
  preco: number;
  estoqueMl: number;
  score: number;
  motivosMatch: string[];
}

export function rankMlSuggestionsForUpSellerItem<
  T extends {
    mlbId: string;
    contaId: string;
    titulo: string;
    sellerSku?: string;
    thumbnail?: string;
    url?: string;
    preco?: number;
    estoqueMl?: number;
  },
>(params: {
  upSellerSku: string;
  upSellerTitle: string;
  mlListings: T[];
  limit?: number;
}): MlListingTitleSimilaritySuggestion[] {
  const limit = Math.max(1, Math.min(10, params.limit ?? 3));
  const cleanUpTitle = stripCatalogPrefixFromTitle(
    params.upSellerTitle || params.upSellerSku
  );
  const upSignals = extractTitleSimilaritySignals(
    cleanUpTitle,
    params.upSellerSku || ''
  );
  const upSkuNorm = normalizeSkuKey(params.upSellerSku || '');

  const scored: MlListingTitleSimilaritySuggestion[] = [];

  for (const ml of params.mlListings || []) {
    const mlCleanTitle = stripCatalogPrefixFromTitle(ml.titulo || ml.mlbId);
    const mlSignals = extractTitleSimilaritySignals(
      mlCleanTitle,
      ml.sellerSku || ''
    );
    const mlSkuNorm = normalizeSkuKey(ml.sellerSku || '');
    const exactSkuMatch = Boolean(upSkuNorm && mlSkuNorm && upSkuNorm === mlSkuNorm);

    // Trava estrita: exclui qualquer anúncio com divergência de gramatura, quantidade ou sabor
    const compat = compareCriticalSignals(upSignals, mlSignals);
    if (!compat.compatible) {
      continue;
    }

    const matchedTokens: string[] = [];
    for (const tk of upSignals.tokens) {
      if (mlSignals.tokenSet.has(tk)) {
        matchedTokens.push(tk);
      } else if (
        tk.length >= 4 &&
        mlSignals.tokens.some((mt) => mt.startsWith(tk) || tk.startsWith(mt))
      ) {
        matchedTokens.push(tk);
      }
    }

    const nonNumericMatched = matchedTokens.filter((t) => !/^\d+$/.test(t));
    const upRecall =
      upSignals.tokens.length > 0
        ? matchedTokens.length / upSignals.tokens.length
        : 0;
    const unionSize = new Set([...mlSignals.tokens, ...upSignals.tokens]).size;
    const jaccard = unionSize > 0 ? matchedTokens.length / unionSize : 0;

    let score = exactSkuMatch ? 99 : upRecall * 44 + jaccard * 18;
    const motivosMatch: string[] = [];
    if (exactSkuMatch) {
      motivosMatch.push('SKU exato');
    }
    motivosMatch.push(...compat.matchReasons);

    if (!exactSkuMatch) {
      if (compat.quantityStatus === 'exact') {
        score += 26;
      } else if (compat.quantityStatus === 'missing_one') {
        const hasMultiPack =
          compat.upQuantities.some((q) => q >= 2) ||
          compat.mlQuantities.some((q) => q >= 2);
        if (hasMultiPack) {
          continue;
        }
        score -= 10;
      }

      if (compat.weightStatus === 'exact') {
        score += 20;
      } else if (compat.weightStatus === 'missing_one') {
        score -= 12;
      }

      if (compat.flavorStatus === 'exact') {
        score += 12;
      } else if (compat.flavorStatus === 'missing_one') {
        score -= 8;
      }

      let bigramHits = 0;
      for (const bg of upSignals.bigrams) {
        if (mlSignals.bigrams.has(bg)) {
          bigramHits += 1;
        }
      }
      if (bigramHits > 0) {
        score += Math.min(14, bigramHits * 7);
      }
    }

    const specificKeywordsMatched = nonNumericMatched.filter(
      (t) => t.length >= 3 && !GENERIC_SUGGESTION_TOKENS.has(t)
    );
    if (specificKeywordsMatched.length > 0) {
      motivosMatch.push(`Palavras: ${specificKeywordsMatched.slice(0, 4).join(', ')}`);
    } else if (nonNumericMatched.length > 0) {
      motivosMatch.push(`Palavras: ${nonNumericMatched.slice(0, 4).join(', ')}`);
    }

    // Exige pelo menos 1 palavra-chave específica de produto (exceto quando o SKU é idêntico)
    if (!exactSkuMatch && specificKeywordsMatched.length === 0) {
      continue;
    }

    const boundedScore = Math.max(0, Math.min(99, Math.round(score)));
    if (boundedScore <= 22) continue;

    scored.push({
      mlbId: ml.mlbId,
      contaId: ml.contaId,
      titulo: mlCleanTitle,
      sellerSku: ml.sellerSku || '',
      thumbnail: ml.thumbnail || '',
      url: ml.url || '',
      preco: Number(ml.preco || 0),
      estoqueMl: Number(ml.estoqueMl || 0),
      score: boundedScore,
      motivosMatch,
    });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.titulo.length - b.titulo.length;
  });

  return scored.slice(0, limit);
}

export function matchMlListingWithUpSellerAndMap(params: {
  contaId: string;
  itemId: string;
  sellerSku?: string;
  mlTitle: string;
  upSellerItems: InventoryCostItem[];
  skuMapRelationships: SkuMapRelationshipRecord[];
  upsellerSkuMap?: UpsellerSkuMapRow[];
}): {
  vinculado: boolean;
  tipoVinculo: 'sku_exato' | 'vinculo_manual' | 'mapa_upseller' | 'sem_vinculo';
  custoVinculado: InventoryCostItem | null;
  sugestoes: UpSellerTitleSimilaritySuggestion[];
  conflitoAutoBloqueado?: string[];
} {
  const itemMlbUpper = normalizeMlAdId(params.itemId) || params.itemId.trim().toUpperCase();
  const sellerSkuNorm = normalizeSkuKey(params.sellerSku || '');
  const contaNorm = String(params.contaId || '').trim().toLowerCase();
  const invList = params.upSellerItems || [];
  let conflitoAutoBloqueado: string[] | undefined;

  const findInvBySku = (skuKeyNorm: string): InventoryCostItem | undefined => {
    if (!skuKeyNorm) return undefined;
    const matches = invList.filter((inv) => normalizeSkuKey(inv.sku) === skuKeyNorm);
    if (matches.length === 0) return undefined;
    if (contaNorm) {
      const sameConta = matches.find(
        (m) => String(m.contaId || '').trim().toLowerCase() === contaNorm
      );
      if (sameConta) return sameConta;
    }
    return matches[0];
  };

  const relMatch = (params.skuMapRelationships || []).find(
    (r) =>
      normalizeMlAdId(r.mlbId) === itemMlbUpper &&
      (!contaNorm || !r.contaId || r.contaId.trim().toLowerCase() === contaNorm)
  );

  // Caso o usuário tenha trocado ou confirmado manualmente um vínculo, respeita a escolha explícita
  if (
    relMatch &&
    ['troca_manual', 'manual'].includes(String(relMatch.tipoVinculo || '').toLowerCase())
  ) {
    const manualInv = findInvBySku(normalizeSkuKey(relMatch.skuUpSeller));
    if (manualInv) {
      return {
        vinculado: true,
        tipoVinculo: 'vinculo_manual',
        custoVinculado: manualInv,
        sugestoes: [],
      };
    }
  }

  // 1) Primeiro por SKU exato — protegido pela trava estrita de gramatura, quantidade e sabor
  if (sellerSkuNorm) {
    const exactInv = findInvBySku(sellerSkuNorm);
    if (exactInv) {
      const compat = evaluateCriticalTitleCompatibility({
        upSellerTitle: exactInv.titulo || '',
        upSellerSku: exactInv.sku || '',
        mlTitle: params.mlTitle || '',
        mlSku: params.sellerSku || '',
      });
      if (compat.compatible) {
        return {
          vinculado: true,
          tipoVinculo: 'sku_exato',
          custoVinculado: exactInv,
          sugestoes: [],
        };
      }
      conflitoAutoBloqueado = compat.conflictReasons;
    }
  }

  // 2) Depois por vínculo salvo na aba SKU_Map_Relationship (revalida trava se for vínculo automático)
  if (relMatch) {
    const relInv = findInvBySku(normalizeSkuKey(relMatch.skuUpSeller));
    if (relInv) {
      const relType = String(relMatch.tipoVinculo || '').trim().toLowerCase();
      const isExplicitManual = relType === 'manual' || relType === 'troca_manual';
      if (isExplicitManual) {
        return {
          vinculado: true,
          tipoVinculo: 'vinculo_manual',
          custoVinculado: relInv,
          sugestoes: [],
        };
      }
      const compat = evaluateCriticalTitleCompatibility({
        upSellerTitle: relInv.titulo || '',
        upSellerSku: relInv.sku || '',
        mlTitle: params.mlTitle || '',
        mlSku: params.sellerSku || '',
      });
      if (compat.compatible) {
        return {
          vinculado: true,
          tipoVinculo: 'sku_exato',
          custoVinculado: relInv,
          sugestoes: [],
        };
      }
      conflitoAutoBloqueado = compat.conflictReasons;
    }
  }

  // 3) Depois pelo Mapa_SKUs_UpSeller importado (protegido pela trava estrita)
  for (const mapRow of params.upsellerSkuMap || []) {
    const mapId = normalizeMlAdId(mapRow.idAnuncio) || '';
    const mapSku = normalizeSkuKey(mapRow.sku);
    const mapAdSku = normalizeSkuKey(mapRow.mapeadoSkuAnuncio);
    const hitsId = itemMlbUpper && mapId === itemMlbUpper;
    const hitsSku =
      sellerSkuNorm && (mapSku === sellerSkuNorm || mapAdSku === sellerSkuNorm);
    if (hitsId || hitsSku) {
      const inv = findInvBySku(mapSku) || findInvBySku(mapAdSku);
      if (inv) {
        const compat = evaluateCriticalTitleCompatibility({
          upSellerTitle: inv.titulo || '',
          upSellerSku: inv.sku || '',
          mlTitle: params.mlTitle || '',
          mlSku: params.sellerSku || '',
        });
        if (compat.compatible) {
          return {
            vinculado: true,
            tipoVinculo: 'mapa_upseller',
            custoVinculado: inv,
            sugestoes: [],
          };
        }
        conflitoAutoBloqueado = compat.conflictReasons;
      }
    }
  }

  // 4) Sem vínculo automático -> retorna até 3 sugestões estritamente compatíveis
  const sugestoes = rankUpSellerSuggestionsForMlListing({
    mlTitle: params.mlTitle,
    mlSku: params.sellerSku,
    upSellerItems: invList,
    limit: 3,
  });

  return {
    vinculado: false,
    tipoVinculo: 'sem_vinculo',
    custoVinculado: null,
    sugestoes,
    ...(conflitoAutoBloqueado && conflitoAutoBloqueado.length > 0
      ? { conflitoAutoBloqueado }
      : {}),
  };
}

export type StockCoverageStatusTier =
  | 'urgente'
  | 'atencao'
  | 'saudavel'
  | 'parado'
  | 'sem_dados';

export interface StockCoverageStats {
  vendas30d: number;
  giroDiarioReal: number;
  diasCobertura: number | null;
  alertaCobertura: StockCoverageStatusTier;
  sugestaoRecompra30d: number;
}

export function calculateStockCoverageStats(params: {
  estoqueDisponivel: number;
  vendas30d: number;
  hasSalesData?: boolean;
}): StockCoverageStats {
  const estoque = Math.max(0, Math.round(Number(params.estoqueDisponivel) || 0));
  const vendas30d = Math.max(0, Math.round(Number(params.vendas30d) || 0));
  const hasSalesData = params.hasSalesData ?? true;

  if (!hasSalesData) {
    return {
      vendas30d: 0,
      giroDiarioReal: 0,
      diasCobertura: null,
      alertaCobertura: 'sem_dados',
      sugestaoRecompra30d: 0,
    };
  }

  const rawGiro = vendas30d / 30;
  const giroDiarioReal = Number(rawGiro.toFixed(2));

  if (vendas30d === 0) {
    return {
      vendas30d: 0,
      giroDiarioReal: 0,
      diasCobertura: estoque > 0 ? null : 0,
      alertaCobertura: estoque > 0 ? 'parado' : 'sem_dados',
      sugestaoRecompra30d: 0,
    };
  }

  const diasCobertura = Number((estoque / rawGiro).toFixed(1));
  const sugestaoBase = Math.max(0, Math.ceil(rawGiro * 30 - estoque));

  if (diasCobertura < 7) {
    return {
      vendas30d,
      giroDiarioReal,
      diasCobertura,
      alertaCobertura: 'urgente',
      sugestaoRecompra30d: Math.max(1, sugestaoBase),
    };
  }

  if (diasCobertura <= 15) {
    return {
      vendas30d,
      giroDiarioReal,
      diasCobertura,
      alertaCobertura: 'atencao',
      sugestaoRecompra30d: sugestaoBase,
    };
  }

  if (diasCobertura > 45) {
    return {
      vendas30d,
      giroDiarioReal,
      diasCobertura,
      alertaCobertura: 'parado',
      sugestaoRecompra30d: 0,
    };
  }

  return {
    vendas30d,
    giroDiarioReal,
    diasCobertura,
    alertaCobertura: 'saudavel',
    sugestaoRecompra30d: 0,
  };
}

export interface BuyBoxMatchProfitability {
  hasCost: boolean;
  leaderPrice: number;
  lucroLiquido: number;
  margemPct: number;
  lucroPositivo: boolean;
  atingeMeta: boolean;
  metaLabel: string;
}

export function evaluateBuyBoxMatchProfitability(params: {
  leaderPrice: number;
  meuCusto: number;
  impostoPct: number;
  comissaoPct: number;
  taxaFixaAtual?: number;
  freteEstimadoAtual?: number;
  profitTarget?: { tipo: 'pct' | 'brl'; valor: number } | null;
}): BuyBoxMatchProfitability {
  const leaderPrice = Math.max(0, Number(params.leaderPrice) || 0);
  const meuCusto = Math.max(0, Number(params.meuCusto) || 0);
  const impostoPct = Math.max(0, Number(params.impostoPct) || 0);
  const comissaoPct = Number(params.comissaoPct) > 0 ? Number(params.comissaoPct) : 12;

  const origTaxaFixa = Number(params.taxaFixaAtual) || 0;
  const origFrete = Number(params.freteEstimadoAtual) || 0;

  let taxaFixa = origTaxaFixa;
  let freteEstimado = origFrete;

  if (leaderPrice > 0 && leaderPrice < 79) {
    taxaFixa = origTaxaFixa > 0 ? origTaxaFixa : 6;
    if (origTaxaFixa === 0 && origFrete >= 15) {
      freteEstimado = 0;
    }
  } else if (leaderPrice >= 79) {
    taxaFixa = origTaxaFixa === 6 ? 0 : origTaxaFixa;
    freteEstimado = origFrete > 0 ? origFrete : 18.5;
  }

  const breakdown = calculatePricingBreakdown({
    precoVenda: leaderPrice,
    meuCusto,
    impostoPct,
    comissaoPct,
    taxaFixa,
    freteEstimado,
  });

  const targetType = params.profitTarget ? params.profitTarget.tipo : 'pct';
  const targetValue = params.profitTarget ? params.profitTarget.valor : 15;
  const hasCost = meuCusto > 0 && leaderPrice > 0;
  const lucroPositivo = hasCost && breakdown.lucroLiquido > 0;
  const atingeMeta =
    hasCost &&
    (targetType === 'pct'
      ? breakdown.margemPct >= targetValue
      : breakdown.lucroLiquido >= targetValue);

  return {
    hasCost,
    leaderPrice,
    lucroLiquido: breakdown.lucroLiquido,
    margemPct: breakdown.margemPct,
    lucroPositivo,
    atingeMeta,
    metaLabel: targetType === 'pct' ? `${targetValue}%` : formatBrl(targetValue),
  };
}

export function computeAdsPctVariation(
  current: number | null | undefined,
  previous: number | null | undefined
): number | null {
  if (
    current === null ||
    current === undefined ||
    previous === null ||
    previous === undefined ||
    !Number.isFinite(current) ||
    !Number.isFinite(previous) ||
    previous === 0
  ) {
    return null;
  }
  return Number((((current - previous) / Math.abs(previous)) * 100).toFixed(1));
}

export function buildAdsPeriodAggregateMetrics(raw: {
  investido: number;
  receitaAds: number;
  vendasAds: number;
  cliques: number;
  impressoes: number;
  faturamentoTotalConta: number;
}): MlAdsPeriodAggregateMetrics {
  const investido = Number(Math.max(0, Number(raw.investido) || 0).toFixed(2));
  const receitaAds = Number(Math.max(0, Number(raw.receitaAds) || 0).toFixed(2));
  const vendasAds = Math.max(0, Math.round(Number(raw.vendasAds) || 0));
  const cliques = Math.max(0, Math.round(Number(raw.cliques) || 0));
  const impressoes = Math.max(0, Math.round(Number(raw.impressoes) || 0));
  const faturamentoTotalConta = Number(
    Math.max(0, Number(raw.faturamentoTotalConta) || 0).toFixed(2)
  );

  return {
    investido,
    receitaAds,
    roas: investido > 0 ? Number((receitaAds / investido).toFixed(2)) : null,
    acos: receitaAds > 0 ? Number(((investido / receitaAds) * 100).toFixed(2)) : null,
    tacos:
      faturamentoTotalConta > 0
        ? Number(((investido / faturamentoTotalConta) * 100).toFixed(2))
        : null,
    vendasAds,
    cliques,
    impressoes,
    faturamentoTotalConta,
    ctr: impressoes > 0 ? Number(((cliques / impressoes) * 100).toFixed(2)) : null,
    cvr: cliques > 0 ? Number(((vendasAds / cliques) * 100).toFixed(2)) : null,
    cpc: cliques > 0 ? Number((investido / cliques).toFixed(2)) : null,
    cpa: vendasAds > 0 ? Number((investido / vendasAds).toFixed(2)) : null,
    ticketMedioAds:
      vendasAds > 0 ? Number((receitaAds / vendasAds).toFixed(2)) : null,
    participacaoAdsPct:
      faturamentoTotalConta > 0
        ? Number(((receitaAds / faturamentoTotalConta) * 100).toFixed(2))
        : null,
  };
}

export function calculateAdsExecutiveComparison(
  currRaw: {
    investido: number;
    receitaAds: number;
    vendasAds: number;
    cliques: number;
    impressoes: number;
    faturamentoTotalConta: number;
  },
  prevRaw: {
    investido: number;
    receitaAds: number;
    vendasAds: number;
    cliques: number;
    impressoes: number;
    faturamentoTotalConta: number;
  }
): MlAdsExecutiveComparison {
  const atual = buildAdsPeriodAggregateMetrics(currRaw);
  const anterior = buildAdsPeriodAggregateMetrics(prevRaw);

  return {
    atual,
    anterior,
    variacaoPct: {
      investido: computeAdsPctVariation(atual.investido, anterior.investido),
      receitaAds: computeAdsPctVariation(atual.receitaAds, anterior.receitaAds),
      roas: computeAdsPctVariation(atual.roas, anterior.roas),
      acos: computeAdsPctVariation(atual.acos, anterior.acos),
      tacos: computeAdsPctVariation(atual.tacos, anterior.tacos),
      vendasAds: computeAdsPctVariation(atual.vendasAds, anterior.vendasAds),
      ctr: computeAdsPctVariation(atual.ctr, anterior.ctr),
      cvr: computeAdsPctVariation(atual.cvr, anterior.cvr),
      cpc: computeAdsPctVariation(atual.cpc, anterior.cpc),
      cpa: computeAdsPctVariation(atual.cpa, anterior.cpa),
      ticketMedioAds: computeAdsPctVariation(
        atual.ticketMedioAds,
        anterior.ticketMedioAds
      ),
      participacaoAdsPct: computeAdsPctVariation(
        atual.participacaoAdsPct,
        anterior.participacaoAdsPct
      ),
    },
  };
}

export function calculateAdsRealRoiBreakdown(
  items: MlAdsCampanhaItemPerformance[],
  totalSpendFallback?: number
): MlAdsRoiRealBreakdown {
  let receitaAnalisada = 0;
  let receitaTotalAds = 0;
  let investimentoItemsTotal = 0;
  let investimentoItensComCusto = 0;
  let investimentoZeroRetornoSemCusto = 0;
  let custosUpSeller = 0;
  let impostos = 0;
  let tarifasFreteMl = 0;
  let itensComCustoCount = 0;
  let itensSemCustoCount = 0;

  for (const it of items) {
    const rev = Math.max(0, Number(it.receitaAds) || 0);
    const spend = Math.max(0, Number(it.investimento) || 0);
    receitaTotalAds += rev;
    investimentoItemsTotal += spend;

    const hasCost =
      it.status_custo === 'Com Custo' &&
      it.custoUnitario !== null &&
      it.custoUnitario > 0;

    if (hasCost) {
      itensComCustoCount += 1;
      receitaAnalisada += rev;
      investimentoItensComCusto += spend;
      custosUpSeller += Math.max(0, Number(it.custoTotal) || 0);
      impostos += Math.max(0, Number(it.impostosTotal) || 0);
      tarifasFreteMl += Math.max(0, Number(it.tarifasFreteTotal) || 0);
    } else {
      itensSemCustoCount += 1;
      if (rev === 0 && spend > 0) {
        investimentoZeroRetornoSemCusto += spend;
      }
    }
  }

  const investimentoTotalAds = Number(
    (typeof totalSpendFallback === 'number' && totalSpendFallback > investimentoItemsTotal
      ? totalSpendFallback
      : investimentoItemsTotal
    ).toFixed(2)
  );

  // Quando todos os itens geradores de receita possuem custo UpSeller, usa todo investimento Ads (incluindo campanhas sem vendas)
  const extraSpendSemItem =
    itensSemCustoCount === 0
      ? Math.max(0, investimentoTotalAds - investimentoItemsTotal)
      : 0;
  const investimentoBaseRoi = Number(
    (investimentoItensComCusto + investimentoZeroRetornoSemCusto + extraSpendSemItem).toFixed(2)
  );

  const receitaAnalisadaRound = Number(receitaAnalisada.toFixed(2));
  const custosRound = Number(custosUpSeller.toFixed(2));
  const impostosRound = Number(impostos.toFixed(2));
  const tarifasRound = Number(tarifasFreteMl.toFixed(2));
  const lucroLiquidoReal = Number(
    (
      receitaAnalisadaRound -
      custosRound -
      impostosRound -
      tarifasRound -
      investimentoBaseRoi
    ).toFixed(2)
  );

  const retornoPorRealInvestido =
    investimentoBaseRoi > 0
      ? Number((lucroLiquidoReal / investimentoBaseRoi).toFixed(2))
      : null;

  const totalItens = itensComCustoCount + itensSemCustoCount;
  const coberturaCustoPct =
    totalItens > 0 ? Number(((itensComCustoCount / totalItens) * 100).toFixed(1)) : 0;

  return {
    receitaAnalisada: receitaAnalisadaRound,
    receitaTotalAds: Number(receitaTotalAds.toFixed(2)),
    investimentoTotalAds,
    investimentoItensComCusto: investimentoBaseRoi,
    custosUpSeller: custosRound,
    impostos: impostosRound,
    tarifasFreteMl: tarifasRound,
    lucroLiquidoReal,
    retornoPorRealInvestido,
    itensComCustoCount,
    itensSemCustoCount,
    coberturaCustoPct,
  };
}

export interface AdsPeriodHighlight {
  key: 'maior_receita' | 'melhor_roas' | 'melhor_conversao' | 'pior_acos';
  label: string;
  item: MlAdsCampanhaItemPerformance;
  metricValueText: string;
  secondaryText: string;
}

export interface AdsMathConclusion {
  id: string;
  titulo: string;
  texto: string;
  tipo: 'positivo' | 'atencao' | 'critico' | 'info';
}

export interface AdsHighlightsAndConclusionsResult {
  highlights: AdsPeriodHighlight[];
  conclusions: AdsMathConclusion[];
  melhoresAnuncios: MlAdsCampanhaItemPerformance[];
  semRetornoDireto: MlAdsCampanhaItemPerformance[];
}

export function buildAdsHighlightsAndMathConclusions(params: {
  items: MlAdsCampanhaItemPerformance[];
  comparison?: MlAdsExecutiveComparison | null;
}): AdsHighlightsAndConclusionsResult {
  const { items, comparison } = params;

  const highlights: AdsPeriodHighlight[] = [];

  const withRevenue = items.filter((i) => i.receitaAds > 0);
  const maiorReceita = [...withRevenue].sort(
    (a, b) => b.receitaAds - a.receitaAds || b.vendas - a.vendas
  )[0];
  if (maiorReceita) {
    highlights.push({
      key: 'maior_receita',
      label: 'Maior Receita',
      item: maiorReceita,
      metricValueText: formatBrl(maiorReceita.receitaAds),
      secondaryText: `${maiorReceita.vendas} un. · Invest. ${formatBrl(maiorReceita.investimento)}`,
    });
  }

  const withValidRoas = items.filter(
    (i) => i.investimento > 0 && i.receitaAds > 0 && (i.roasReal ?? 0) > 0
  );
  const melhorRoas = [...withValidRoas].sort(
    (a, b) => (b.roasReal ?? 0) - (a.roasReal ?? 0) || b.receitaAds - a.receitaAds
  )[0];
  if (melhorRoas && melhorRoas.roasReal !== null) {
    highlights.push({
      key: 'melhor_roas',
      label: 'Melhor ROAS',
      item: melhorRoas,
      metricValueText: `${melhorRoas.roasReal.toFixed(2)}x`,
      secondaryText: `ACOS ${melhorRoas.acosReal !== null ? `${melhorRoas.acosReal.toFixed(1)}%` : '—'} · ${formatBrl(melhorRoas.receitaAds)}`,
    });
  }

  const withCvr = items
    .map((i) => ({
      item: i,
      cvrVal:
        i.cvr !== null && i.cvr !== undefined
          ? i.cvr
          : i.cliques > 0 && i.vendas > 0
            ? Number(((i.vendas / i.cliques) * 100).toFixed(2))
            : 0,
    }))
    .filter((x) => x.item.cliques > 0 && x.item.vendas > 0 && x.cvrVal > 0);
  const melhorConversao = [...withCvr].sort(
    (a, b) => b.cvrVal - a.cvrVal || b.item.vendas - a.item.vendas
  )[0];
  if (melhorConversao) {
    highlights.push({
      key: 'melhor_conversao',
      label: 'Melhor Conversão',
      item: melhorConversao.item,
      metricValueText: `${melhorConversao.cvrVal.toFixed(2)}%`,
      secondaryText: `${melhorConversao.item.vendas} vendas em ${melhorConversao.item.cliques} cliques`,
    });
  }

  const withValidAcos = items.filter(
    (i) => i.investimento > 0 && i.receitaAds > 0 && (i.acosReal ?? 0) > 0
  );
  const piorAcos = [...withValidAcos].sort(
    (a, b) => (b.acosReal ?? 0) - (a.acosReal ?? 0) || b.investimento - a.investimento
  )[0];
  if (piorAcos && piorAcos.acosReal !== null) {
    highlights.push({
      key: 'pior_acos',
      label: 'Pior ACOS',
      item: piorAcos,
      metricValueText: `${piorAcos.acosReal.toFixed(1)}%`,
      secondaryText: `Invest. ${formatBrl(piorAcos.investimento)} · Rec. ${formatBrl(piorAcos.receitaAds)}`,
    });
  } else {
    const worstZero = [...items]
      .filter((i) => i.investimento > 0 && i.vendas === 0)
      .sort((a, b) => b.investimento - a.investimento)[0];
    if (worstZero) {
      highlights.push({
        key: 'pior_acos',
        label: 'Pior ACOS',
        item: worstZero,
        metricValueText: 'Sem vendas',
        secondaryText: `Invest. ${formatBrl(worstZero.investimento)} sem retorno direto`,
      });
    }
  }

  // Conclusões automáticas por regras matemáticas puras (Sem IA)
  const conclusions: AdsMathConclusion[] = [];
  const totalReceita = items.reduce((acc, it) => acc + Math.max(0, it.receitaAds), 0);

  if (items.length > 0 && totalReceita > 0) {
    const sortedByRev = [...items].sort((a, b) => b.receitaAds - a.receitaAds);
    const top3 = sortedByRev.slice(0, 3);
    const top3Rev = top3.reduce((acc, it) => acc + Math.max(0, it.receitaAds), 0);
    const concPct = Number(((top3Rev / totalReceita) * 100).toFixed(1));
    conclusions.push({
      id: 'concentracao_top3',
      titulo: 'Concentração dos Top 3 Anúncios',
      texto: `Os ${top3.length} principais anúncios concentram ${concPct.toFixed(1)}% da receita atribuída (${formatBrl(top3Rev)} de ${formatBrl(totalReceita)}). ${
        concPct >= 75
          ? 'Alta dependência: proteja o estoque e o orçamento desses líderes e valide novos candidatos.'
          : 'Distribuição equilibrada entre múltiplos anúncios da conta.'
      }`,
      tipo: concPct >= 75 ? 'atencao' : 'info',
    });
  }

  const withPrev = items.filter(
    (it) => typeof it.receitaAdsAnterior === 'number'
  );
  if (withPrev.length > 0) {
    const deltas = withPrev.map((it) => {
      const prevRev = it.receitaAdsAnterior ?? 0;
      const diff = Number((it.receitaAds - prevRev).toFixed(2));
      const pct = prevRev > 0 ? Number(((diff / prevRev) * 100).toFixed(1)) : null;
      return { it, prevRev, diff, pct };
    });

    const topGrowth = [...deltas]
      .filter((d) => d.diff > 0)
      .sort((a, b) => b.diff - a.diff)[0];
    if (topGrowth) {
      conclusions.push({
        id: 'maior_crescimento',
        titulo: 'Maior Crescimento no Período',
        texto: `"${topGrowth.it.titulo.slice(0, 48)}${topGrowth.it.titulo.length > 48 ? '…' : ''}" cresceu +${formatBrl(topGrowth.diff)}${
          topGrowth.pct !== null ? ` (+${topGrowth.pct.toFixed(1)}%)` : ' (novo destaque)'
        } em receita Ads frente ao período anterior (${formatBrl(topGrowth.prevRev)} → ${formatBrl(topGrowth.it.receitaAds)}).`,
        tipo: 'positivo',
      });
    }

    const topDrop = [...deltas]
      .filter((d) => d.diff < 0)
      .sort((a, b) => a.diff - b.diff)[0];
    if (topDrop) {
      conclusions.push({
        id: 'maior_queda',
        titulo: 'Maior Queda no Período',
        texto: `"${topDrop.it.titulo.slice(0, 48)}${topDrop.it.titulo.length > 48 ? '…' : ''}" recuou ${formatBrl(topDrop.diff)}${
          topDrop.pct !== null ? ` (${topDrop.pct.toFixed(1)}%)` : ''
        } frente ao período anterior (${formatBrl(topDrop.prevRev)} → ${formatBrl(topDrop.it.receitaAds)}). Verifique Buy Box, estoque ou lances.`,
        tipo: 'atencao',
      });
    }
  }

  if (comparison) {
    const currAcos = comparison.atual.acos;
    const prevAcos = comparison.anterior.acos;
    if (currAcos !== null && prevAcos !== null) {
      const diffPp = Number((currAcos - prevAcos).toFixed(1));
      const improved = diffPp < 0;
      conclusions.push({
        id: 'variacao_acos',
        titulo: 'Variação de ACOS Real',
        texto:
          diffPp === 0
            ? `O ACOS geral manteve-se estável em ${currAcos.toFixed(1)}% na comparação entre períodos.`
            : `O ACOS geral ${improved ? 'melhorou' : 'subiu'} ${Math.abs(diffPp).toFixed(1)} p.p. (de ${prevAcos.toFixed(1)}% para ${currAcos.toFixed(1)}%), ${
                improved
                  ? 'elevando a eficiência do investimento em mídia.'
                  : 'pressionando a margem líquida sobre o faturamento Ads.'
              }`,
        tipo: improved ? 'positivo' : diffPp >= 3 ? 'critico' : 'atencao',
      });
    } else if (currAcos !== null) {
      conclusions.push({
        id: 'variacao_acos',
        titulo: 'Eficiência de ACOS Atual',
        texto: `ACOS médio consolidado em ${currAcos.toFixed(1)}% (ROAS ${
          comparison.atual.roas !== null ? `${comparison.atual.roas.toFixed(2)}x` : '—'
        }). Sem histórico equivalente no período anterior para comparação direta.`,
        tipo: 'info',
      });
    }
  }

  const semRetornoDireto = [...items]
    .filter((i) => i.investimento > 0 && i.vendas === 0)
    .sort((a, b) => b.investimento - a.investimento);

  if (semRetornoDireto.length > 0) {
    const wastedSpend = semRetornoDireto.reduce((acc, it) => acc + it.investimento, 0);
    conclusions.push({
      id: 'desperdicio_sem_retorno',
      titulo: 'Investimento Sem Retorno Direto',
      texto: `${semRetornoDireto.length} anúncio(s) consumiram ${formatBrl(wastedSpend)} sem nenhuma venda atribuída no período. Avalie pausa imediata ou revisão de preço/fotos.`,
      tipo: 'critico',
    });
  }

  const melhoresAnuncios = [...items]
    .filter((i) => i.vendas > 0 || i.receitaAds > 0)
    .sort((a, b) => {
      const aHasProfit = a.lucroLiquidoAds !== null ? 0 : 1;
      const bHasProfit = b.lucroLiquidoAds !== null ? 0 : 1;
      if (aHasProfit !== bHasProfit) return aHasProfit - bHasProfit;
      if (a.lucroLiquidoAds !== null && b.lucroLiquidoAds !== null) {
        if (b.lucroLiquidoAds !== a.lucroLiquidoAds) {
          return b.lucroLiquidoAds - a.lucroLiquidoAds;
        }
      }
      return b.receitaAds - a.receitaAds;
    });

  return {
    highlights,
    conclusions,
    melhoresAnuncios,
    semRetornoDireto,
  };
}

export interface OperationalExpenseAllocationResult {
  gastoUnitarioRateado: number;
  gastoTotalItem30d: number;
  percentualSobreFaturamento: number;
  semFaturamentoBase: boolean;
}

export function calculateOperationalExpenseAllocation(params: {
  totalGastosMensais: number;
  faturamentoConta30d: number;
  faturamentoItem30d: number;
  unidadesItem30d: number;
  precoAtual: number;
}): OperationalExpenseAllocationResult {
  const totalGastosMensais = Math.max(0, Number(params.totalGastosMensais) || 0);
  const faturamentoConta30d = Math.max(0, Number(params.faturamentoConta30d) || 0);
  const faturamentoItem30d = Math.max(0, Number(params.faturamentoItem30d) || 0);
  const unidadesItem30d = Math.max(0, Number(params.unidadesItem30d) || 0);
  const precoAtual = Math.max(0, Number(params.precoAtual) || 0);

  if (totalGastosMensais <= 0) {
    return {
      gastoUnitarioRateado: 0,
      gastoTotalItem30d: 0,
      percentualSobreFaturamento: 0,
      semFaturamentoBase: false,
    };
  }

  if (faturamentoConta30d <= 0) {
    return {
      gastoUnitarioRateado: 0,
      gastoTotalItem30d: 0,
      percentualSobreFaturamento: 0,
      semFaturamentoBase: true,
    };
  }

  const ratio = totalGastosMensais / faturamentoConta30d;
  const percentualSobreFaturamento = Number((ratio * 100).toFixed(2));

  if (unidadesItem30d > 0 && faturamentoItem30d > 0) {
    const gastoTotalItem30d = Number(
      (totalGastosMensais * (faturamentoItem30d / faturamentoConta30d)).toFixed(2)
    );
    const gastoUnitarioRateado = Number(
      (gastoTotalItem30d / unidadesItem30d).toFixed(2)
    );
    return {
      gastoUnitarioRateado,
      gastoTotalItem30d,
      percentualSobreFaturamento,
      semFaturamentoBase: false,
    };
  }

  const gastoUnitarioRateado = Number((precoAtual * ratio).toFixed(2));
  return {
    gastoUnitarioRateado,
    gastoTotalItem30d: 0,
    percentualSobreFaturamento,
    semFaturamentoBase: false,
  };
}

export interface IdealPriceWithExpensesResult {
  precoIdeal: number | null;
  lucroNoPrecoIdeal: number | null;
  margemNoPrecoIdealPct: number | null;
  taxaFixaAplicada: number;
  freteAplicado: number;
}

export function calculateIdealPriceWithOperationalExpenses(params: {
  custoReal: number;
  comissaoPct: number;
  impostoPct: number;
  gastoOperacionalUnitario: number;
  freteAcima79?: number;
  taxaFixaAbaixo79?: number;
  profitTarget?: { tipo: 'pct' | 'brl'; valor: number } | null;
}): IdealPriceWithExpensesResult {
  const custoReal = Math.max(0, Number(params.custoReal) || 0);
  if (custoReal <= 0) {
    return {
      precoIdeal: null,
      lucroNoPrecoIdeal: null,
      margemNoPrecoIdealPct: null,
      taxaFixaAplicada: 0,
      freteAplicado: 0,
    };
  }

  const target =
    params.profitTarget && params.profitTarget.valor > 0
      ? params.profitTarget
      : { tipo: 'pct' as const, valor: 15 };

  const c = Math.max(0, Number(params.comissaoPct) || 0) / 100;
  const t = Math.max(0, Number(params.impostoPct) || 0) / 100;
  const g = Math.max(0, Number(params.gastoOperacionalUnitario) || 0);
  const taxaFixaBelow =
    params.taxaFixaAbaixo79 !== undefined && params.taxaFixaAbaixo79 >= 0
      ? Number(params.taxaFixaAbaixo79)
      : 6;
  const freteAbove =
    params.freteAcima79 !== undefined && params.freteAcima79 > 0
      ? Number(params.freteAcima79)
      : 18.5;

  const denom =
    target.tipo === 'pct' ? 1 - c - t - target.valor / 100 : 1 - c - t;

  if (!Number.isFinite(denom) || denom <= 0.001) {
    return {
      precoIdeal: null,
      lucroNoPrecoIdeal: null,
      margemNoPrecoIdealPct: null,
      taxaFixaAplicada: 0,
      freteAplicado: 0,
    };
  }

  const targetBrlAdd = target.tipo === 'brl' ? target.valor : 0;
  const rawBelow = (custoReal + taxaFixaBelow + g + targetBrlAdd) / denom;
  const rawAbove = (custoReal + freteAbove + g + targetBrlAdd) / denom;

  const pBelow = Number((Math.ceil(rawBelow * 100) / 100).toFixed(2));
  const pAbove = Number((Math.ceil(rawAbove * 100) / 100).toFixed(2));

  let chosenPrice: number;
  let taxaFixaAplicada: number;
  let freteAplicado: number;

  if (pBelow > 0 && pBelow < 79) {
    chosenPrice = pBelow;
    taxaFixaAplicada = taxaFixaBelow;
    freteAplicado = 0;
  } else if (pAbove >= 79) {
    chosenPrice = pAbove;
    taxaFixaAplicada = 0;
    freteAplicado = freteAbove;
  } else {
    chosenPrice = 79;
    taxaFixaAplicada = 0;
    freteAplicado = freteAbove;
  }

  const lucroNoPrecoIdeal = Number(
    (
      chosenPrice -
      custoReal -
      chosenPrice * c -
      chosenPrice * t -
      taxaFixaAplicada -
      freteAplicado -
      g
    ).toFixed(2)
  );
  const margemNoPrecoIdealPct =
    chosenPrice > 0
      ? Number(((lucroNoPrecoIdeal / chosenPrice) * 100).toFixed(2))
      : null;

  return {
    precoIdeal: chosenPrice,
    lucroNoPrecoIdeal,
    margemNoPrecoIdealPct,
    taxaFixaAplicada,
    freteAplicado,
  };
}

export interface RealProfitWithExpensesEvaluation {
  custoReal: number | null;
  lucroAntesGastos: number | null;
  gastoOperacionalRateado: number;
  lucroLiquidoReal: number | null;
  margemRealPct: number | null;
  precoIdeal: number | null;
  atingeMeta: boolean;
  emPrejuizo: boolean;
  metaLucroLabel: string;
}

export function evaluateRealProfitWithOperationalExpenses(params: {
  precoVenda: number;
  econ: ResolvedRealCostEconomics;
  gastoOperacionalUnitario: number;
  profitTarget?: { tipo: 'pct' | 'brl'; valor: number } | null;
}): RealProfitWithExpensesEvaluation {
  const precoVenda = Math.max(0, Number(params.precoVenda) || 0);
  const g = Number(Math.max(0, Number(params.gastoOperacionalUnitario) || 0).toFixed(2));
  const target =
    params.profitTarget && params.profitTarget.valor > 0
      ? params.profitTarget
      : null;
  const metaLucroLabel = target
    ? target.tipo === 'pct'
      ? `${target.valor}%`
      : formatBrl(target.valor)
    : '15% (padrão)';

  if (
    params.econ.tarifaIndisponivel ||
    params.econ.freteIndisponivel ||
    params.econ.status_custo === 'Sem Custo' ||
    params.econ.lucro_liquido === null ||
    params.econ.custo_real === null
  ) {
    return {
      custoReal: params.econ.custo_real ?? null,
      lucroAntesGastos: null,
      gastoOperacionalRateado: g,
      lucroLiquidoReal: null,
      margemRealPct: null,
      precoIdeal: null,
      atingeMeta: false,
      emPrejuizo: false,
      metaLucroLabel,
    };
  }

  const lucroAntesGastos = Number(params.econ.lucro_liquido.toFixed(2));
  const lucroLiquidoReal = Number((lucroAntesGastos - g).toFixed(2));
  const margemRealPct =
    precoVenda > 0
      ? Number(((lucroLiquidoReal / precoVenda) * 100).toFixed(2))
      : null;

  const atingeMeta = target
    ? target.tipo === 'pct'
      ? margemRealPct !== null && margemRealPct >= target.valor
      : lucroLiquidoReal >= target.valor
    : lucroLiquidoReal > 0;

  const emPrejuizo =
    lucroLiquidoReal <= 0 || (target !== null && !atingeMeta);

  const ideal = calculateIdealPriceWithOperationalExpenses({
    custoReal: params.econ.custo_real,
    comissaoPct: params.econ.comissaoPct,
    impostoPct: params.econ.impostoPct,
    gastoOperacionalUnitario: g,
    freteAcima79:
      params.econ.freteEstimado > 0 ? params.econ.freteEstimado : undefined,
    profitTarget: target,
  });

  return {
    custoReal: params.econ.custo_real,
    lucroAntesGastos,
    gastoOperacionalRateado: g,
    lucroLiquidoReal,
    margemRealPct,
    precoIdeal: ideal.precoIdeal,
    atingeMeta,
    emPrejuizo,
    metaLucroLabel,
  };
}

export interface StoreRevenueDistribution {
  hasData: boolean;
  faturamentoBase: number;
  custosRs: number;
  custosPct: number;
  taxasMarketplaceRs: number;
  taxasMarketplacePct: number;
  lucroLiquidoRs: number;
  lucroLiquidoPositivoRs: number;
  lucroLiquidoPct: number;
  isNegativeProfit: boolean;
}

export function computeStoreRevenueDistribution(params: {
  faturamentoComCusto: number | null | undefined;
  custosTotais: number | null | undefined;
  taxasMarketplaceTotais: number | null | undefined;
  lucroLiquidoReal: number | null | undefined;
}): StoreRevenueDistribution {
  const custosRs =
    typeof params.custosTotais === 'number' && Number.isFinite(params.custosTotais)
      ? Number(Math.max(0, params.custosTotais).toFixed(2))
      : null;
  const taxasMarketplaceRs =
    typeof params.taxasMarketplaceTotais === 'number' &&
    Number.isFinite(params.taxasMarketplaceTotais)
      ? Number(Math.max(0, params.taxasMarketplaceTotais).toFixed(2))
      : null;
  const lucroLiquidoRs =
    typeof params.lucroLiquidoReal === 'number' &&
    Number.isFinite(params.lucroLiquidoReal)
      ? Number(params.lucroLiquidoReal.toFixed(2))
      : null;

  if (custosRs === null || taxasMarketplaceRs === null || lucroLiquidoRs === null) {
    return {
      hasData: false,
      faturamentoBase: 0,
      custosRs: 0,
      custosPct: 0,
      taxasMarketplaceRs: 0,
      taxasMarketplacePct: 0,
      lucroLiquidoRs: 0,
      lucroLiquidoPositivoRs: 0,
      lucroLiquidoPct: 0,
      isNegativeProfit: false,
    };
  }

  const lucroLiquidoPositivoRs = Number(Math.max(0, lucroLiquidoRs).toFixed(2));
  const totalSlices = custosRs + taxasMarketplaceRs + lucroLiquidoPositivoRs;
  const rawBase =
    typeof params.faturamentoComCusto === 'number' &&
    Number.isFinite(params.faturamentoComCusto) &&
    params.faturamentoComCusto > 0
      ? Number(params.faturamentoComCusto.toFixed(2))
      : Number(totalSlices.toFixed(2));

  if (totalSlices <= 0) {
    return {
      hasData: false,
      faturamentoBase: rawBase,
      custosRs,
      custosPct: 0,
      taxasMarketplaceRs,
      taxasMarketplacePct: 0,
      lucroLiquidoRs,
      lucroLiquidoPositivoRs: 0,
      lucroLiquidoPct: 0,
      isNegativeProfit: lucroLiquidoRs < 0,
    };
  }

  const custosPct = Number(((custosRs / totalSlices) * 100).toFixed(1));
  const taxasMarketplacePct = Number(
    ((taxasMarketplaceRs / totalSlices) * 100).toFixed(1)
  );
  const lucroLiquidoPct =
    lucroLiquidoPositivoRs > 0
      ? Number(Math.max(0, 100 - custosPct - taxasMarketplacePct).toFixed(1))
      : 0;

  return {
    hasData: true,
    faturamentoBase: rawBase,
    custosRs,
    custosPct,
    taxasMarketplaceRs,
    taxasMarketplacePct,
    lucroLiquidoRs,
    lucroLiquidoPositivoRs,
    lucroLiquidoPct,
    isNegativeProfit: lucroLiquidoRs < 0,
  };
}

export function parseMlAdvertiserIdFromResponse(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const list = Array.isArray(payload)
    ? (payload as Array<Record<string, unknown>>)
    : Array.isArray((payload as { advertisers?: unknown[] }).advertisers)
      ? ((payload as { advertisers: Array<Record<string, unknown>> }).advertisers)
      : [];
  if (list.length === 0) return '';
  const mlbFirst =
    list.find((a) => String(a?.site_id || '').trim().toUpperCase() === 'MLB') ||
    list[0];
  if (!mlbFirst || typeof mlbFirst !== 'object') return '';
  const rawId = mlbFirst.advertiser_id ?? mlbFirst.id ?? '';
  const trimmed = String(rawId || '').trim();
  return trimmed && trimmed !== 'undefined' && trimmed !== 'null' ? trimmed : '';
}

export function isValidMlOrderStatus(status: unknown): boolean {
  const norm = String(status || '').trim().toLowerCase();
  if (!norm) return false;
  return norm !== 'cancelled' && norm !== 'invalid';
}

export function formatDateKeyInBrasilia(nowMs: number = Date.now()): string {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = Object.fromEntries(
    fmt.formatToParts(new Date(nowMs)).map((p) => [p.type, p.value])
  );
  return `${parts.year || '2026'}-${parts.month || '01'}-${parts.day || '01'}`;
}

export function getBrasiliaOrderDateRange(
  daysBack: number = 0,
  nowMs: number = Date.now()
): {
  hojeYYYYMMDD: string;
  fromYYYYMMDD: string;
  fromHojeIso: string;
  toHojeIso: string;
  fromRangeIso: string;
  toRangeIso: string;
} {
  const safeDaysBack = Math.max(0, Math.floor(daysBack));
  const hojeYYYYMMDD = formatDateKeyInBrasilia(nowMs);
  const fromYYYYMMDD =
    safeDaysBack === 0
      ? hojeYYYYMMDD
      : formatDateKeyInBrasilia(nowMs - safeDaysBack * 86400_000);
  const fromHojeIso = `${hojeYYYYMMDD}T00:00:00.000-03:00`;
  const toHojeIso = `${hojeYYYYMMDD}T23:59:59.999-03:00`;
  return {
    hojeYYYYMMDD,
    fromYYYYMMDD,
    fromHojeIso,
    toHojeIso,
    fromRangeIso: `${fromYYYYMMDD}T00:00:00.000-03:00`,
    toRangeIso: toHojeIso,
  };
}

export function buildMlOrdersSearchUrl(params: {
  sellerId: string;
  fromIso: string;
  toIso: string;
  limit?: number;
  offset?: number;
}): string {
  const limit = Math.max(1, Math.min(50, Math.round(params.limit ?? 50)));
  const offset = Math.max(0, Math.round(params.offset ?? 0));
  return `https://api.mercadolibre.com/orders/search?seller=${encodeURIComponent(
    params.sellerId
  )}&sort=date_desc&order.date_created.from=${params.fromIso}&order.date_created.to=${params.toIso}&limit=${limit}&offset=${offset}`;
}

export function computeTodayVisitsMerged(params: {
  dayMapValue: number;
  timeWindowLast1Value: number;
  dateRangeTodayValue: number;
}): number {
  return Math.max(
    0,
    Math.round(params.dayMapValue || 0),
    Math.round(params.timeWindowLast1Value || 0),
    Math.round(params.dateRangeTodayValue || 0)
  );
}

// Rejeita timestamps zerados, NaN ou anteriores a 2020-01-01 (evita 1969-12-31 21:00:00 em BRT)
const MIN_VALID_EPOCH_MS = 1_577_836_800_000;

export function isValidEpochTimestampMs(ts: unknown): ts is number {
  return typeof ts === 'number' && Number.isFinite(ts) && ts >= MIN_VALID_EPOCH_MS;
}

export function isMlMetricsCacheFresh(params: {
  atualizadoEmMs: unknown;
  proximaAtualizacaoEmMs?: unknown;
  nowMs?: number;
  ttlMs?: number;
}): boolean {
  const nowMs = params.nowMs ?? Date.now();
  const ttlMs = params.ttlMs ?? 300_000;
  if (!isValidEpochTimestampMs(params.atualizadoEmMs)) return false;
  const ageMs = nowMs - params.atualizadoEmMs;
  if (ageMs < 0 || ageMs > ttlMs) return false;
  if (
    params.proximaAtualizacaoEmMs !== undefined &&
    params.proximaAtualizacaoEmMs !== null
  ) {
    if (!isValidEpochTimestampMs(params.proximaAtualizacaoEmMs)) return false;
    if (nowMs >= params.proximaAtualizacaoEmMs) return false;
  }
  return true;
}

export function sanitizeBrasiliaTimestampLabel(value: unknown): string {
  const text = String(value || '').trim();
  if (!text) return '';
  if (text.startsWith('1969-') || text.startsWith('1970-01-01')) return '';
  return text;
}

export interface StrictDailyOrderBucket {
  dateKeyBr: string;
  faturamento: number;
  unidades: number;
  pedidos: number;
}

export interface StrictDailyOrdersSummary {
  faturamento: number;
  unidades: number;
  pedidos: number;
  ticketMedio: number;
}

/**
 * Soma literal e deduplicada de pedidos reais do Mercado Livre (GET /orders/search)
 * agrupados exclusivamente pela data exata de criação em America/Sao_Paulo (-03:00).
 * Dias sem pedidos retornam estritamente 0 (sem curvas simuladas nem estimativas).
 */
export function buildStrictDailyOrderSeries(params: {
  dateSlots: Array<{ dateKeyBr: string; dataBr: string }>;
  dailyTotalsByDate: ReadonlyMap<string, StrictDailyOrderBucket>;
}): {
  rows: Array<{
    dateKeyBr: string;
    dataBr: string;
    faturamento: number;
    unidades: number;
    pedidos: number;
  }>;
  totals: StrictDailyOrdersSummary;
} {
  let totalFaturamento = 0;
  let totalUnidades = 0;
  let totalPedidos = 0;

  const rows = params.dateSlots.map((slot) => {
    const bucket = params.dailyTotalsByDate.get(slot.dateKeyBr);
    const faturamento = bucket
      ? Number(Math.max(0, Number(bucket.faturamento) || 0).toFixed(2))
      : 0;
    const unidades = bucket ? Math.max(0, Math.round(Number(bucket.unidades) || 0)) : 0;
    const pedidos = bucket ? Math.max(0, Math.round(Number(bucket.pedidos) || 0)) : 0;

    totalFaturamento += faturamento;
    totalUnidades += unidades;
    totalPedidos += pedidos;

    return {
      dateKeyBr: slot.dateKeyBr,
      dataBr: slot.dataBr,
      faturamento,
      unidades,
      pedidos,
    };
  });

  const roundedFat = Number(totalFaturamento.toFixed(2));
  const ticketMedio =
    totalPedidos > 0 ? Number((roundedFat / totalPedidos).toFixed(2)) : 0;

  return {
    rows,
    totals: {
      faturamento: roundedFat,
      unidades: totalUnidades,
      pedidos: totalPedidos,
      ticketMedio,
    },
  };
}

export type MlReputationMetricKey =
  | 'claims'
  | 'delayed_handling_time'
  | 'cancellations';

export interface MlReputationMetricSafety {
  key: MlReputationMetricKey;
  label: string;
  rate: number;
  ratePct: number;
  value: number;
  period: string;
  salesBase: number;
  limiteVerdePct: number;
  limiteLiderPct: number;
  limiteMaximoVerde: number | null;
  limiteMaximoLider: number | null;
  faltamParaAlertaVerde: number | null;
  faltamParaAlertaLider: number | null;
  folgaVerdePct: number | null;
  emAlertaVerde: boolean;
  emAlertaLider: boolean;
  status: 'saudavel' | 'atencao' | 'critico' | 'sem_dados';
}

export interface MlReputationSafetyResult {
  levelId: string | null;
  levelLabel: string;
  powerSellerStatus: string | null;
  transactionsCompleted: number;
  salesWindowCompleted: number;
  overallStatus: 'saudavel' | 'atencao' | 'critico' | 'sem_dados';
  metrics: {
    claims: MlReputationMetricSafety;
    delayed_handling_time: MlReputationMetricSafety;
    cancellations: MlReputationMetricSafety;
  };
  menorMargem: {
    key: MlReputationMetricKey;
    label: string;
    faltamParaAlertaVerde: number;
    emAlertaVerde: boolean;
  } | null;
}

const ML_REPUTATION_LEVEL_LABELS: Record<string, string> = {
  '5_green': 'Verde (Excelente)',
  '4_light_green': 'Verde Claro (Bom)',
  '3_yellow': 'Amarelo (Atenção)',
  '2_orange': 'Laranja (Risco)',
  '1_red': 'Vermelho (Crítico)',
};

const ML_REPUTATION_THRESHOLDS: Record<
  MlReputationMetricKey,
  { label: string; greenRate: number; liderRate: number }
> = {
  claims: {
    label: 'Reclamações',
    greenRate: 0.02,
    liderRate: 0.01,
  },
  delayed_handling_time: {
    label: 'Atraso no envio',
    greenRate: 0.1,
    liderRate: 0.06,
  },
  cancellations: {
    label: 'Cancelamentos',
    greenRate: 0.015,
    liderRate: 0.005,
  },
};

export function computeMlReputationMetricSafety(params: {
  key: MlReputationMetricKey;
  rate?: unknown;
  value?: unknown;
  period?: unknown;
  salesWindowCompleted?: unknown;
  transactionsCompleted?: unknown;
}): MlReputationMetricSafety {
  const cfg = ML_REPUTATION_THRESHOLDS[params.key];
  const rawRate = Number(params.rate);
  const rate = Number.isFinite(rawRate) && rawRate > 0 ? rawRate : 0;
  const ratePct = Number((rate * 100).toFixed(2));
  const value = Math.max(0, Math.round(Number(params.value) || 0));
  const period = String(params.period || '').trim();

  const windowSales = Math.max(0, Math.round(Number(params.salesWindowCompleted) || 0));
  const totalSales = Math.max(0, Math.round(Number(params.transactionsCompleted) || 0));
  let salesBase = windowSales;
  if (salesBase === 0 && value > 0 && rate > 0) {
    salesBase = Math.max(value, Math.round(value / rate));
  } else if (salesBase === 0 && totalSales > 0) {
    salesBase = totalSales;
  }

  const limiteVerdePct = Number((cfg.greenRate * 100).toFixed(2));
  const limiteLiderPct = Number((cfg.liderRate * 100).toFixed(2));

  if (salesBase <= 0) {
    return {
      key: params.key,
      label: cfg.label,
      rate,
      ratePct,
      value,
      period,
      salesBase: 0,
      limiteVerdePct,
      limiteLiderPct,
      limiteMaximoVerde: null,
      limiteMaximoLider: null,
      faltamParaAlertaVerde: null,
      faltamParaAlertaLider: null,
      folgaVerdePct: null,
      emAlertaVerde: rate > cfg.greenRate,
      emAlertaLider: rate > cfg.liderRate,
      status: rate > cfg.greenRate ? 'critico' : 'sem_dados',
    };
  }

  const limiteMaximoVerde = Math.floor(salesBase * cfg.greenRate);
  const limiteMaximoLider = Math.floor(salesBase * cfg.liderRate);
  const emAlertaVerde = rate > cfg.greenRate || value > limiteMaximoVerde;
  const emAlertaLider = rate > cfg.liderRate || value > limiteMaximoLider;
  const faltamParaAlertaVerde = Math.max(0, limiteMaximoVerde - value);
  const faltamParaAlertaLider = Math.max(0, limiteMaximoLider - value);
  const folgaVerdePct = Number(((cfg.greenRate - rate) * 100).toFixed(2));

  let status: MlReputationMetricSafety['status'] = 'saudavel';
  if (emAlertaVerde) {
    status = 'critico';
  } else if (faltamParaAlertaVerde <= 2 || rate >= cfg.greenRate * 0.75) {
    status = 'atencao';
  }

  return {
    key: params.key,
    label: cfg.label,
    rate,
    ratePct,
    value,
    period,
    salesBase,
    limiteVerdePct,
    limiteLiderPct,
    limiteMaximoVerde,
    limiteMaximoLider,
    faltamParaAlertaVerde,
    faltamParaAlertaLider,
    folgaVerdePct,
    emAlertaVerde,
    emAlertaLider,
    status,
  };
}

export function computeMlReputationSafety(
  sellerReputation: Record<string, unknown> | null | undefined
): MlReputationSafetyResult {
  const rep =
    sellerReputation && typeof sellerReputation === 'object' ? sellerReputation : {};
  const levelIdRaw = String(rep.level_id || '').trim();
  const levelId = levelIdRaw || null;
  const levelLabel = levelId
    ? ML_REPUTATION_LEVEL_LABELS[levelId] || levelId
    : 'Sem nível definido';
  const powerSellerRaw = String(rep.power_seller_status || '').trim();
  const powerSellerStatus = powerSellerRaw || null;

  const transactions =
    rep.transactions && typeof rep.transactions === 'object'
      ? (rep.transactions as Record<string, unknown>)
      : {};
  const transactionsCompleted = Math.max(
    0,
    Math.round(Number(transactions.completed) || 0)
  );

  const metricsObj =
    rep.metrics && typeof rep.metrics === 'object'
      ? (rep.metrics as Record<string, unknown>)
      : {};
  const salesMetric =
    metricsObj.sales && typeof metricsObj.sales === 'object'
      ? (metricsObj.sales as Record<string, unknown>)
      : {};
  const salesWindowCompleted = Math.max(
    0,
    Math.round(Number(salesMetric.completed) || 0)
  );

  const readMetric = (k: MlReputationMetricKey) =>
    metricsObj[k] && typeof metricsObj[k] === 'object'
      ? (metricsObj[k] as Record<string, unknown>)
      : {};

  const claimsRaw = readMetric('claims');
  const delaysRaw = readMetric('delayed_handling_time');
  const cancelsRaw = readMetric('cancellations');

  const claims = computeMlReputationMetricSafety({
    key: 'claims',
    rate: claimsRaw.rate,
    value: claimsRaw.value,
    period: claimsRaw.period || salesMetric.period,
    salesWindowCompleted,
    transactionsCompleted,
  });
  const delayed_handling_time = computeMlReputationMetricSafety({
    key: 'delayed_handling_time',
    rate: delaysRaw.rate,
    value: delaysRaw.value,
    period: delaysRaw.period || salesMetric.period,
    salesWindowCompleted,
    transactionsCompleted,
  });
  const cancellations = computeMlReputationMetricSafety({
    key: 'cancellations',
    rate: cancelsRaw.rate,
    value: cancelsRaw.value,
    period: cancelsRaw.period || salesMetric.period,
    salesWindowCompleted,
    transactionsCompleted,
  });

  const list = [claims, delayed_handling_time, cancellations];
  const hasCritical = list.some((m) => m.status === 'critico');
  const hasWarning = list.some((m) => m.status === 'atencao');
  const hasData = list.some((m) => m.status !== 'sem_dados') || levelId !== null;
  const overallStatus: MlReputationSafetyResult['overallStatus'] = !hasData
    ? 'sem_dados'
    : hasCritical || (levelId !== null && ['3_yellow', '2_orange', '1_red'].includes(levelId))
      ? 'critico'
      : hasWarning || levelId === '4_light_green'
        ? 'atencao'
        : 'saudavel';

  const withMargin = list.filter(
    (m): m is MlReputationMetricSafety & { faltamParaAlertaVerde: number } =>
      m.faltamParaAlertaVerde !== null
  );
  withMargin.sort((a, b) => a.faltamParaAlertaVerde - b.faltamParaAlertaVerde);
  const tightest = withMargin[0] || null;

  return {
    levelId,
    levelLabel,
    powerSellerStatus,
    transactionsCompleted,
    salesWindowCompleted,
    overallStatus,
    metrics: {
      claims,
      delayed_handling_time,
      cancellations,
    },
    menorMargem: tightest
      ? {
          key: tightest.key,
          label: tightest.label,
          faltamParaAlertaVerde: tightest.faltamParaAlertaVerde,
          emAlertaVerde: tightest.emAlertaVerde,
        }
      : null,
  };
}

export interface ClaimSkuConcentrationEntry {
  sku: string;
  itemId: string;
  titulo: string;
  thumbnail: string;
  totalReclamacoes: number;
  percentualDoTotal: number;
  claimIds: string[];
  concentrado: boolean;
}

export function aggregateClaimsBySku(
  claims: Array<{
    claimId: string;
    itemId?: string;
    sku?: string;
    titulo?: string;
    thumbnail?: string;
  }>
): ClaimSkuConcentrationEntry[] {
  const totalClaims = claims.length;
  if (totalClaims === 0) return [];

  const buckets = new Map<
    string,
    {
      sku: string;
      itemId: string;
      titulo: string;
      thumbnail: string;
      claimIds: string[];
    }
  >();

  for (const c of claims) {
    const cleanSku = String(c.sku || '').trim();
    const cleanItem = String(c.itemId || '').trim().toUpperCase();
    const key = cleanSku
      ? `sku:${normalizeSkuKey(cleanSku) || cleanSku.toLowerCase()}`
      : cleanItem
        ? `item:${cleanItem}`
        : 'sem_identificacao';
    const existing = buckets.get(key);
    if (existing) {
      existing.claimIds.push(c.claimId);
      if (!existing.titulo && c.titulo) existing.titulo = c.titulo;
      if (!existing.thumbnail && c.thumbnail) existing.thumbnail = c.thumbnail;
      if (!existing.itemId && cleanItem) existing.itemId = cleanItem;
    } else {
      buckets.set(key, {
        sku: cleanSku || cleanItem || 'Não identificado',
        itemId: cleanItem,
        titulo: String(c.titulo || cleanItem || 'Anúncio não identificado').trim(),
        thumbnail: String(c.thumbnail || '').trim(),
        claimIds: [c.claimId],
      });
    }
  }

  return Array.from(buckets.values())
    .map((b) => {
      const count = b.claimIds.length;
      const pct = Number(((count / totalClaims) * 100).toFixed(1));
      const concentrado = count >= 2 || (totalClaims >= 3 && pct >= 40);
      return {
        sku: b.sku,
        itemId: b.itemId,
        titulo: b.titulo,
        thumbnail: b.thumbnail,
        totalReclamacoes: count,
        percentualDoTotal: pct,
        claimIds: b.claimIds,
        concentrado,
      };
    })
    .sort((a, b) => b.totalReclamacoes - a.totalReclamacoes);
}

export type DailyActionCategory =
  | 'estancar_prejuizo'
  | 'evitar_ruptura'
  | 'oportunidade_lucro'
  | 'atencao_pos_venda';

export interface DailyActionQueueItem {
  id: string;
  categoria: DailyActionCategory;
  categoriaLabel: string;
  prioridade: number;
  contaId: string;
  nomeConta: string;
  itemId: string;
  sku: string;
  titulo: string;
  thumbnail: string;
  url: string;
  subtipo:
    | 'promocao_prejuizo'
    | 'ads_prejuizo'
    | 'ruptura_estoque'
    | 'promocao_elegivel'
    | 'reclamacao_aberta'
    | 'sem_custo_com_venda';
  impactoFinanceiroRs: number;
  resumoAcao: string;
  acaoRecomendada: string;
  detalhes: Record<string, number | string | boolean | null>;
}

const DAILY_ACTION_CATEGORY_PRIORITY: Record<DailyActionCategory, number> = {
  estancar_prejuizo: 1,
  evitar_ruptura: 2,
  atencao_pos_venda: 3,
  oportunidade_lucro: 4,
};

export function buildDailyActionQueue(params: {
  estancarPrejuizo: DailyActionQueueItem[];
  evitarRuptura: DailyActionQueueItem[];
  oportunidadeLucro: DailyActionQueueItem[];
  atencaoPosVenda: DailyActionQueueItem[];
}): {
  categorias: {
    estancar_prejuizo: DailyActionQueueItem[];
    evitar_ruptura: DailyActionQueueItem[];
    oportunidade_lucro: DailyActionQueueItem[];
    atencao_pos_venda: DailyActionQueueItem[];
  };
  filaPriorizada: DailyActionQueueItem[];
  resumo: {
    totalAcoes: number;
    estancarPrejuizoCount: number;
    evitarRupturaCount: number;
    oportunidadeLucroCount: number;
    atencaoPosVendaCount: number;
    impactoTotalFinanceiroRs: number;
  };
} {
  const sortByImpact = (arr: DailyActionQueueItem[]) =>
    [...arr]
      .map((item) => ({
        ...item,
        impactoFinanceiroRs: Number(
          Math.max(0, Number(item.impactoFinanceiroRs) || 0).toFixed(2)
        ),
        prioridade: DAILY_ACTION_CATEGORY_PRIORITY[item.categoria],
      }))
      .sort((a, b) => {
        if (b.impactoFinanceiroRs !== a.impactoFinanceiroRs) {
          return b.impactoFinanceiroRs - a.impactoFinanceiroRs;
        }
        return a.prioridade - b.prioridade;
      });

  const estancar_prejuizo = sortByImpact(params.estancarPrejuizo);
  const evitar_ruptura = sortByImpact(params.evitarRuptura);
  const oportunidade_lucro = sortByImpact(params.oportunidadeLucro);
  const atencao_pos_venda = sortByImpact(params.atencaoPosVenda);

  const filaPriorizada = [
    ...estancar_prejuizo,
    ...evitar_ruptura,
    ...oportunidade_lucro,
    ...atencao_pos_venda,
  ].sort((a, b) => {
    if (b.impactoFinanceiroRs !== a.impactoFinanceiroRs) {
      return b.impactoFinanceiroRs - a.impactoFinanceiroRs;
    }
    return a.prioridade - b.prioridade;
  });

  const impactoTotalFinanceiroRs = Number(
    filaPriorizada
      .reduce((sum, item) => sum + item.impactoFinanceiroRs, 0)
      .toFixed(2)
  );

  return {
    categorias: {
      estancar_prejuizo,
      evitar_ruptura,
      oportunidade_lucro,
      atencao_pos_venda,
    },
    filaPriorizada,
    resumo: {
      totalAcoes: filaPriorizada.length,
      estancarPrejuizoCount: estancar_prejuizo.length,
      evitarRupturaCount: evitar_ruptura.length,
      oportunidadeLucroCount: oportunidade_lucro.length,
      atencaoPosVendaCount: atencao_pos_venda.length,
      impactoTotalFinanceiroRs,
    },
  };
}

export function computeWindowConversionPct(
  visitas: number,
  unidades: number
): number {
  const safeVisitas = Math.max(0, Number(visitas) || 0);
  const safeUnidades = Math.max(0, Number(unidades) || 0);
  if (safeVisitas <= 0) return 0;
  return Number(((safeUnidades / safeVisitas) * 100).toFixed(2));
}

export function resolveRealListingDisplayTitle(params: {
  titulo?: string | null;
  itemId?: string | null;
  sellerSku?: string | null;
  permalink?: string | null;
}): string {
  const rawTitle = String(params.titulo || '').trim();
  const normItemId = normalizeMlAdId(params.itemId || '');
  const isBareMlbOnly = (val: string): boolean => {
    const t = val.trim();
    if (!t) return true;
    if (/^#?MLB-?\d{5,15}$/i.test(t)) return true;
    if (normItemId && normalizeMlAdId(t) === normItemId && t.replace(/[\s#_-]/g, '').toUpperCase() === normItemId) {
      return true;
    }
    return false;
  };

  if (!isBareMlbOnly(rawTitle) && !isGenericMarketplaceTitle(rawTitle)) {
    return rawTitle;
  }

  const rawUrl = String(params.permalink || '').trim();
  if (rawUrl) {
    const fromSlug = extractProductSlugTitleFromUrl(rawUrl);
    if (
      fromSlug &&
      !isBareMlbOnly(fromSlug) &&
      !isGenericMarketplaceTitle(fromSlug) &&
      !/^(Item Catalogado|Loja Vendedora)\b/i.test(fromSlug)
    ) {
      return fromSlug;
    }
  }

  const sku = String(params.sellerSku || '').trim();
  if (sku && !isBareMlbOnly(sku)) {
    return `Anúncio SKU ${sku}`;
  }

  if (normItemId) {
    return `Anúncio ${normItemId}`;
  }

  return 'Anúncio Mercado Livre';
}

export function buildOfficialHourlyRankings(
  items: MlItemRealMetrics[],
  periodo: MlMetricsPeriodWindowAlias | string = '30d'
): {
  maisAcessados: MlItemRealMetrics[];
  maisComprados: MlItemRealMetrics[];
  maiorConversao: MlItemRealMetrics[];
} {
  const w = mapPeriodToWindowField(periodo);
  const safeList = Array.isArray(items) ? items : [];

  const getWin = (it: MlItemRealMetrics) => {
    const raw = it.janelas?.[w];
    const visitas = Math.max(0, Math.round(Number(raw?.visitas) || 0));
    const unidades = Math.max(0, Math.round(Number(raw?.unidades) || 0));
    const pedidos = Math.max(0, Math.round(Number(raw?.pedidos) || 0));
    const faturamento = Number(Math.max(0, Number(raw?.faturamento) || 0).toFixed(2));
    const convExact = visitas > 0 ? (unidades / visitas) * 100 : 0;
    const convPct = computeWindowConversionPct(visitas, unidades);
    return { visitas, unidades, pedidos, faturamento, convExact, convPct };
  };

  const maisAcessados = safeList
    .filter((it) => getWin(it).visitas > 0)
    .sort((a, b) => {
      const wa = getWin(a);
      const wb = getWin(b);
      if (wb.visitas !== wa.visitas) return wb.visitas - wa.visitas;
      if (wb.unidades !== wa.unidades) return wb.unidades - wa.unidades;
      if (wb.faturamento !== wa.faturamento) return wb.faturamento - wa.faturamento;
      return wb.convExact - wa.convExact;
    });

  const maisComprados = safeList
    .filter((it) => getWin(it).unidades > 0)
    .sort((a, b) => {
      const wa = getWin(a);
      const wb = getWin(b);
      if (wb.unidades !== wa.unidades) return wb.unidades - wa.unidades;
      if (wb.faturamento !== wa.faturamento) return wb.faturamento - wa.faturamento;
      if (wb.pedidos !== wa.pedidos) return wb.pedidos - wa.pedidos;
      return wb.visitas - wa.visitas;
    });

  const maiorConversao = safeList
    .filter((it) => getWin(it).visitas > 0)
    .sort((a, b) => {
      const wa = getWin(a);
      const wb = getWin(b);
      const diffConv = wb.convExact - wa.convExact;
      if (Math.abs(diffConv) > 1e-9) return diffConv;
      if (wb.unidades !== wa.unidades) return wb.unidades - wa.unidades;
      if (wb.faturamento !== wa.faturamento) return wb.faturamento - wa.faturamento;
      return wb.visitas - wa.visitas;
    });

  return {
    maisAcessados,
    maisComprados,
    maiorConversao,
  };
}

function isFallbackOrPlaceholderPromoTitle(title: string): boolean {
  const clean = String(title || '').trim();
  if (!clean) return true;
  if (/^#?MLB[-_]?\d{5,15}$/i.test(clean)) return true;
  if (isGenericMarketplaceTitle(clean)) return true;
  if (/^An[uú]ncio\s+(?:SKU\s+|MLB\d+|Mercado Livre|sem t[ií]tulo)/i.test(clean)) {
    return true;
  }
  return false;
}

export interface ExtractedMlItemApiMetadata {
  itemId: string;
  title: string;
  thumbnail: string;
  sellerSku: string;
  permalink: string;
  preco: number;
  originalPrice: number;
  listingTypeId: string;
  categoryId: string;
  catalogo: boolean;
  catalogProductId: string;
  freeShipping: boolean;
  logisticType?: string;
  shippingMode?: string;
  billableWeight?: number | null;
  status: string;
}

function forceHttpsThumbnailUrl(raw: unknown): string {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  if (clean.startsWith('//')) return `https:${clean}`;
  return clean.replace(/^http:\/\//i, 'https://');
}

export function extractMlItemMetadataFromApiBody(
  body: Record<string, unknown> | null | undefined
): ExtractedMlItemApiMetadata | null {
  if (!body || typeof body !== 'object') return null;
  const itemId = normalizeMlAdId(body.id);
  if (!itemId || !/^MLB\d+$/.test(itemId)) return null;

  const title = String(body.title || '').trim();
  const pics = Array.isArray(body.pictures)
    ? (body.pictures as Array<Record<string, unknown>>)
    : [];
  const firstPicSecure = String(pics.at(0)?.secure_url || '').trim();
  const firstPicUrl = String(pics.at(0)?.url || '').trim();
  const thumbId = String(body.thumbnail_id || '').trim();
  const variations = Array.isArray(body.variations)
    ? (body.variations as Array<Record<string, unknown>>)
    : [];
  const firstVarPicId =
    Array.isArray(variations[0]?.picture_ids) && variations[0].picture_ids[0]
      ? String(variations[0].picture_ids[0]).trim()
      : '';
  const resolvedPicId = thumbId || firstVarPicId;
  const rawThumb = String(
    firstPicSecure ||
      body.secure_thumbnail ||
      body.thumbnail ||
      firstPicUrl ||
      (resolvedPicId ? `https://http2.mlstatic.com/D_${resolvedPicId}-I.jpg` : '')
  ).trim();
  const thumbnail = forceHttpsThumbnailUrl(rawThumb);
  const sellerSku = extractMlSellerSkuFromItemBody(body);
  const permalink = String(body.permalink || '').trim();
  const preco = Number(body.price) || 0;
  const originalPrice =
    body.original_price !== null && body.original_price !== undefined
      ? Number(body.original_price) || 0
      : preco;
  const listingTypeId = String(body.listing_type_id || '').trim();
  const categoryId = String(body.category_id || '').trim();
  const catalogo = Boolean(body.catalog_listing);
  const catalogProductId = String(body.catalog_product_id || '').trim();
  const shippingObj =
    body.shipping && typeof body.shipping === 'object'
      ? (body.shipping as Record<string, unknown>)
      : {};
  const freeShipping = Boolean(shippingObj.free_shipping);
  const logisticType = String(shippingObj.logistic_type || '').trim().toLowerCase();
  const shippingMode = String(shippingObj.mode || '').trim().toLowerCase();
  const billableWeight = parseOptionalPositiveFiniteNumber(
    shippingObj.billable_weight ?? body.billable_weight
  );
  const status = String(body.status || 'active').trim().toLowerCase();

  return {
    itemId,
    title,
    thumbnail,
    sellerSku,
    permalink,
    preco: Number(preco.toFixed(2)),
    originalPrice: Number(originalPrice.toFixed(2)),
    listingTypeId,
    categoryId,
    catalogo,
    catalogProductId,
    freeShipping,
    logisticType,
    shippingMode,
    billableWeight,
    status,
  };
}

export interface MlListingTypeBadgeInfo {
  modality: MlListingModalityKey;
  badgeText: string;
  shortLabel: string;
  listingTypeId: string;
  isPremium: boolean;
  isClassic: boolean;
}

export function getMlListingTypeBadgeInfo(
  listingTypeId?: string | null,
  tipoAnuncioFallback?: string | null
): MlListingTypeBadgeInfo {
  const raw = String(listingTypeId || '').trim().toLowerCase();
  const fb = String(tipoAnuncioFallback || '').trim().toLowerCase();
  if (raw === 'gold_pro' || (!raw && fb === 'premium')) {
    return {
      modality: 'premium',
      badgeText: '💎 Premium',
      shortLabel: 'Premium',
      listingTypeId: raw || 'gold_pro',
      isPremium: true,
      isClassic: false,
    };
  }
  if (raw === 'gold_special' || (!raw && (fb === 'clássico' || fb === 'classico'))) {
    return {
      modality: 'classic',
      badgeText: '🏷️ Clássico',
      shortLabel: 'Clássico',
      listingTypeId: raw || 'gold_special',
      isPremium: false,
      isClassic: true,
    };
  }
  return {
    modality: 'other',
    badgeText: raw ? `🏷️ ${raw}` : '🏷️ Anúncio',
    shortLabel: raw || 'Padrão',
    listingTypeId: raw,
    isPremium: false,
    isClassic: false,
  };
}

export interface ParsedMlListingPriceFee {
  source: 'user_listing_prices' | 'listing_prices' | 'fallback';
  saleFeeAmount: number;
  officialAmount?: number;
  officialSaleFeeAmount: number | null;
  officialGrossAmount: number | null;
  officialFixedFee: number | null;
  officialPercentageFee: number | null;
  officialFinancingAddOnFee: number | null;
  fixedFeeAlreadyIncludedInSaleFee: boolean;
  missingFeeParams: string[];
  feeAmountDiffFromPercentage: number | null;
  hasFeeAmountDivergence: boolean;
  feeAmountDivergenceNota: string | null;
  comissaoPct: number;
  taxaFixa: number;
  listingTypeId: string;
  tarifaIndisponivel?: boolean;
}

/**
 * Monta os query params oficiais de GET /sites/MLB/listing_prices sem inventar
 * parâmetros logísticos ausentes (logistic_type, shipping_mode, billable_weight).
 */
export function buildMlListingPricesQueryParams(params: {
  price: number;
  categoryId?: string;
  listingTypeId?: string;
  logisticType?: string;
  shippingMode?: string;
  billableWeight?: number | null;
  currencyId?: string;
}): URLSearchParams {
  const price = Number(Math.max(0, Number(params.price) || 0).toFixed(2));
  const categoryId = String(params.categoryId || '').trim().toUpperCase();
  const listingTypeId = String(params.listingTypeId || '').trim().toLowerCase();
  const logisticType = String(params.logisticType || '').trim().toLowerCase();
  const shippingMode = String(params.shippingMode || '').trim().toLowerCase();
  const billableWeight =
    typeof params.billableWeight === 'number' &&
    Number.isFinite(params.billableWeight) &&
    params.billableWeight > 0
      ? Math.round(params.billableWeight)
      : null;
  const currencyId = String(params.currencyId || 'BRL').trim().toUpperCase() || 'BRL';

  const qs = new URLSearchParams();
  if (price > 0) qs.set('price', price.toFixed(2));
  if (categoryId) qs.set('category_id', categoryId);
  if (listingTypeId) qs.set('listing_type_id', listingTypeId);
  qs.set('currency_id', currencyId);
  if (logisticType) qs.set('logistic_type', logisticType);
  if (shippingMode) qs.set('shipping_mode', shippingMode);
  if (billableWeight !== null) qs.set('billable_weight', String(billableWeight));
  return qs;
}

export function parseMlListingPriceFee(params: {
  apiJson: unknown;
  price: number;
  listingTypeId?: string;
  categoryId?: string;
  logisticType?: string;
  shippingMode?: string;
  billableWeight?: number | null;
  currencyId?: string;
  catalogListing?: boolean;
  officialSource?: 'user_listing_prices' | 'listing_prices';
}): ParsedMlListingPriceFee {
  const price = Math.max(0, Number(params.price) || 0);
  const targetType = String(params.listingTypeId || '').trim().toLowerCase();
  const missingFeeParams: string[] = [];
  if (price <= 0) missingFeeParams.push('price');
  if (!targetType) missingFeeParams.push('listing_type_id');
  if (params.categoryId !== undefined && !String(params.categoryId || '').trim()) {
    missingFeeParams.push('category_id');
  }
  if (params.logisticType !== undefined && !String(params.logisticType || '').trim()) {
    missingFeeParams.push('logistic_type');
  }
  if (params.shippingMode !== undefined && !String(params.shippingMode || '').trim()) {
    missingFeeParams.push('shipping_mode');
  }
  if (
    params.billableWeight !== undefined &&
    (params.billableWeight === null || !(Number(params.billableWeight) > 0))
  ) {
    missingFeeParams.push('billable_weight');
  }
  const rawList = Array.isArray(params.apiJson)
    ? (params.apiJson as Array<Record<string, unknown>>)
    : params.apiJson && typeof params.apiJson === 'object'
      ? [params.apiJson as Record<string, unknown>]
      : [];

  const matchedEntry =
    (targetType
      ? rawList.find(
          (e) => String(e?.listing_type_id || '').trim().toLowerCase() === targetType
        )
      : undefined) || rawList.at(0) || {};

  const details =
    matchedEntry.sale_fee_details && typeof matchedEntry.sale_fee_details === 'object'
      ? (matchedEntry.sale_fee_details as Record<string, unknown>)
      : {};

  const officialSaleFeeAmount = parseOptionalNonNegativeFiniteNumber(
    matchedEntry.sale_fee_amount ?? matchedEntry.amount
  );
  const officialGrossAmount = parseOptionalNonNegativeFiniteNumber(details.gross_amount);
  const officialPercentageFee = parseOptionalNonNegativeFiniteNumber(
    details.percentage_fee ?? matchedEntry.percentage_fee
  );
  const officialFixedFee = parseOptionalNonNegativeFiniteNumber(details.fixed_fee);
  const officialFinancingAddOnFee = parseOptionalNonNegativeFiniteNumber(
    details.financing_add_on_fee
  );

  // Conforme documentação oficial de /sites/$SITE/listing_prices, sale_fee_details.fixed_fee
  // já integra sale_fee_amount e nunca deve ser somado novamente.
  const fixedFeeAlreadyIncludedInSaleFee =
    officialSaleFeeAmount !== null && officialFixedFee !== null && officialFixedFee > 0;

  const hasOfficialSource =
    (officialSaleFeeAmount !== null && officialSaleFeeAmount > 0) ||
    (officialGrossAmount !== null && officialGrossAmount > 0) ||
    (officialPercentageFee !== null && officialPercentageFee >= 0 &&
      (details.percentage_fee !== undefined || matchedEntry.percentage_fee !== undefined));
  const resolvedListingTypeId = String(
    matchedEntry.listing_type_id || targetType || ''
  ).trim();

  if (!hasOfficialSource) {
    return {
      source: 'fallback',
      saleFeeAmount: 0,
      officialAmount: 0,
      officialSaleFeeAmount: null,
      officialGrossAmount: null,
      officialFixedFee: null,
      officialPercentageFee: null,
      officialFinancingAddOnFee: null,
      fixedFeeAlreadyIncludedInSaleFee: false,
      missingFeeParams,
      feeAmountDiffFromPercentage: null,
      hasFeeAmountDivergence: false,
      feeAmountDivergenceNota: null,
      comissaoPct: 0,
      taxaFixa: 0,
      listingTypeId: resolvedListingTypeId,
      tarifaIndisponivel: true,
    };
  }

  const officialBaseTotal =
    officialSaleFeeAmount !== null && officialSaleFeeAmount > 0
      ? officialSaleFeeAmount
      : officialGrossAmount !== null && officialGrossAmount > 0
        ? officialGrossAmount
        : 0;

  const derivedFixedFee =
    officialFixedFee !== null
      ? officialFixedFee
      : officialSaleFeeAmount !== null &&
          officialPercentageFee !== null &&
          price > 0
        ? Math.max(
            0,
            Number((officialSaleFeeAmount - (price * officialPercentageFee) / 100).toFixed(2))
          )
        : 0;

  const percentageFee =
    officialPercentageFee !== null
      ? officialPercentageFee
      : officialBaseTotal > 0 && price > 0
        ? Number(((Math.max(0, officialBaseTotal - derivedFixedFee) / price) * 100).toFixed(2))
        : 0;

  // Mantém exclusivamente a comissão percentual oficial em saleFeeAmount
  // para não somar a taxa fixa duas vezes quando o custo operacional vem da API de shipping.
  // Todos os valores literais da API permanecem preservados em official*.
  const comissaoValor = Number(((price * percentageFee) / 100).toFixed(2));
  const expectedTotalWithDetails = Number(
    (
      comissaoValor +
      (officialFixedFee ?? 0) +
      (officialFinancingAddOnFee ?? 0)
    ).toFixed(2)
  );
  const feeAmountDiffFromPercentage =
    officialSaleFeeAmount !== null
      ? Number((officialSaleFeeAmount - expectedTotalWithDetails).toFixed(2))
      : null;
  const hasFeeAmountDivergence =
    feeAmountDiffFromPercentage !== null &&
    Math.abs(feeAmountDiffFromPercentage) > 0.05;
  const feeAmountDivergenceNota = hasFeeAmountDivergence
    ? `Divergência entre sale_fee_amount oficial (${officialSaleFeeAmount!.toFixed(2)}) e soma percentual+fixa+financiamento (${expectedTotalWithDetails.toFixed(2)}): diferença de ${feeAmountDiffFromPercentage!.toFixed(2)}. Valores oficiais preservados sem ajuste silencioso.`
    : null;

  return {
    source: params.officialSource || 'listing_prices',
    saleFeeAmount: comissaoValor,
    officialAmount: officialBaseTotal > 0 ? Number(officialBaseTotal.toFixed(2)) : comissaoValor,
    officialSaleFeeAmount,
    officialGrossAmount,
    officialFixedFee,
    // Preserva estritamente o percentual retornado pela API (null quando omitido).
    officialPercentageFee,
    officialFinancingAddOnFee,
    fixedFeeAlreadyIncludedInSaleFee,
    missingFeeParams,
    feeAmountDiffFromPercentage,
    hasFeeAmountDivergence,
    feeAmountDivergenceNota,
    comissaoPct: percentageFee,
    taxaFixa: 0,
    listingTypeId: resolvedListingTypeId,
    tarifaIndisponivel: false,
  };
}

export interface ParsedMlSellerShippingCost {
  /** Custo efetivamente informado (BRL), ou null quando indisponível/não comprovado pela API. */
  cost: number | null;
  source: 'shipping_options_free' | 'buyer_pays' | 'unavailable';
  endpointSource: 'users_shipping_options_free' | 'items_shipping_options_quote' | 'none';
  classification: MlSellerShippingClassification;
  freeShipping: boolean;
  /** Custo de tabela da transportadora antes de descontos/subsídios (list_cost bruto). */
  listCost: number | null;
  /** Custo exibido ao comprador (options[0].cost), quando retornado. */
  buyerCost: number | null;
  /** Desconto/subsídio informado pela API (coverage.all_country.discount ou options[0].discount). */
  discountAmount: number | null;
  /** True quando originado de cotação por CEP (/items/{id}/shipping_options) e não do endpoint do vendedor. */
  isEstimatedQuote: boolean;
  reason?: string | null;
}

export interface MlPromotionQuotePayload {
  price: number;
  currencyId: string;
  comissaoPct: number;
  comissao: number;
  comissaoCalculoOrigem: 'valor_calculado_radar' | 'indisponivel';
  frete: number | null;
  voceRecebeMl: number | null;
  tarifaIndisponivel: boolean;
  freteIndisponivel: boolean;
  tarifaFonte: 'listing_prices' | 'user_listing_prices' | 'fallback';
  tarifaOrigem: 'valor_oficial_api' | 'indisponivel';
  officialSaleFeeAmount: number | null;
  officialGrossAmount: number | null;
  officialFixedFee: number | null;
  officialPercentageFee: number | null;
  officialFinancingAddOnFee: number | null;
  fixedFeeAlreadyIncludedInSaleFee: boolean;
  fixedFeeNota: string;
  feeAmountDiffFromPercentage: number | null;
  hasFeeAmountDivergence: boolean;
  feeAmountDivergenceNota: string | null;
  missingFeeParams: string[];
  billableWeightNota: string | null;
  freteFonte: 'shipping_options_free' | 'buyer_pays' | 'unavailable';
  freteEndpointSource: 'users_shipping_options_free' | 'items_shipping_options_quote' | 'none';
  freteClassificacao: MlSellerShippingClassification;
  freteOrigem: 'valor_oficial_api' | 'valor_calculado_radar' | 'indisponivel';
  freteListCost: number | null;
  freteBuyerCost: number | null;
  freteDiscountAmount: number | null;
  freteCotacaoEstimada: boolean;
  freteMotivo: string | null;
  freteCobrancaEfetivaNota: string;
  voceRecebeMlOrigem: 'valor_calculado_radar' | 'indisponivel';
  voceRecebeMlMotivo: string;
  netProceeds: null;
  netProceedsDetails: null;
}

export function buildMlPromotionQuotePayload(params: {
  price: number;
  feeResult: ParsedMlListingPriceFee;
  shipResult: ParsedMlSellerShippingCost;
  currencyId?: string;
}): MlPromotionQuotePayload {
  const price = Number(Math.max(0, Number(params.price) || 0).toFixed(2));
  const currencyId = String(params.currencyId || 'BRL').trim().toUpperCase() || 'BRL';
  const { feeResult, shipResult } = params;

  const tarifaIndisponivel = Boolean(
    feeResult.tarifaIndisponivel || feeResult.source === 'fallback'
  );
  const freteIndisponivel =
    shipResult.source === 'unavailable' || shipResult.cost === null;
  const comissaoPct = tarifaIndisponivel
    ? 0
    : Number((feeResult.comissaoPct || 0).toFixed(2));
  const comissao = tarifaIndisponivel
    ? 0
    : Number(((price * comissaoPct) / 100).toFixed(2));
  const frete = freteIndisponivel
    ? null
    : Number((shipResult.cost as number).toFixed(2));
  const voceRecebeMl =
    tarifaIndisponivel || freteIndisponivel || frete === null
      ? null
      : Number((price - comissao - frete).toFixed(2));

  const missingFeeParams = Array.isArray(feeResult.missingFeeParams)
    ? [...feeResult.missingFeeParams]
    : [];
  const billableWeightNota = missingFeeParams.includes('billable_weight')
    ? 'billable_weight é opcional/contextual no MLB (obrigatório no MLA); sua ausência não bloqueia a cotação, mas pode limitar precisão em logísticas específicas.'
    : null;

  const freteOrigem: 'valor_oficial_api' | 'valor_calculado_radar' | 'indisponivel' =
    freteIndisponivel
      ? 'indisponivel'
      : shipResult.isEstimatedQuote
        ? 'valor_calculado_radar'
        : 'valor_oficial_api';

  // O endpoint de cotação consulta listing_prices + shipping_options/free;
  // nunca retorna net_proceeds oficial do Mercado Livre.
  const voceRecebeMlOrigem: 'valor_calculado_radar' | 'indisponivel' =
    voceRecebeMl !== null ? 'valor_calculado_radar' : 'indisponivel';
  const voceRecebeMlMotivo =
    voceRecebeMl !== null
      ? 'Calculado pelo Radar (preço - comissão - frete); endpoint de cotação não retorna net_proceeds oficial do Mercado Livre.'
      : 'Indisponível: tarifa ou frete oficial não retornou pela API do Mercado Livre.';

  return {
    price,
    currencyId,
    comissaoPct,
    comissao,
    comissaoCalculoOrigem: tarifaIndisponivel ? 'indisponivel' : 'valor_calculado_radar',
    frete,
    voceRecebeMl,
    tarifaIndisponivel,
    freteIndisponivel,
    tarifaFonte: feeResult.source,
    tarifaOrigem: tarifaIndisponivel ? 'indisponivel' : 'valor_oficial_api',
    officialSaleFeeAmount: feeResult.officialSaleFeeAmount ?? null,
    officialGrossAmount: feeResult.officialGrossAmount ?? null,
    officialFixedFee: feeResult.officialFixedFee ?? null,
    officialPercentageFee: feeResult.officialPercentageFee ?? null,
    officialFinancingAddOnFee: feeResult.officialFinancingAddOnFee ?? null,
    fixedFeeAlreadyIncludedInSaleFee: Boolean(feeResult.fixedFeeAlreadyIncludedInSaleFee),
    fixedFeeNota: feeResult.fixedFeeAlreadyIncludedInSaleFee
      ? 'fixed_fee positivo já está incluído em sale_fee_amount e não é somado novamente.'
      : feeResult.officialFixedFee === 0
        ? 'API retornou fixed_fee = 0 (sem taxa fixa embutida nesta faixa/anúncio).'
        : 'fixed_fee não retornado ou indisponível; nenhuma taxa fixa foi somada automaticamente.',
    feeAmountDiffFromPercentage: feeResult.feeAmountDiffFromPercentage ?? null,
    hasFeeAmountDivergence: Boolean(feeResult.hasFeeAmountDivergence),
    feeAmountDivergenceNota: feeResult.feeAmountDivergenceNota ?? null,
    missingFeeParams,
    billableWeightNota,
    freteFonte: shipResult.source,
    freteEndpointSource: shipResult.endpointSource,
    freteClassificacao: shipResult.classification,
    freteOrigem,
    freteListCost: shipResult.listCost,
    freteBuyerCost: shipResult.buyerCost,
    freteDiscountAmount: shipResult.discountAmount,
    freteCotacaoEstimada: shipResult.isEstimatedQuote,
    freteMotivo: shipResult.reason ?? null,
    freteCobrancaEfetivaNota:
      'Cotação informativa da API de frete; não comprova cobrança efetiva após uma venda concluída.',
    voceRecebeMlOrigem,
    voceRecebeMlMotivo,
    netProceeds: null,
    netProceedsDetails: null,
  };
}

function extractMlShippingDiscountAmount(rawDiscount: unknown): number | null {
  if (rawDiscount === null || rawDiscount === undefined) return null;
  if (typeof rawDiscount === 'number' || typeof rawDiscount === 'string') {
    return parseOptionalNonNegativeFiniteNumber(rawDiscount);
  }
  if (typeof rawDiscount === 'object' && !Array.isArray(rawDiscount)) {
    const obj = rawDiscount as Record<string, unknown>;
    return (
      parseOptionalNonNegativeFiniteNumber(obj.promoted_amount) ??
      parseOptionalNonNegativeFiniteNumber(obj.amount) ??
      null
    );
  }
  return null;
}

export function parseMlOfficialSellerShippingCost(params: {
  apiJson: unknown;
  freeShipping?: boolean;
  price?: number;
  endpointSource?: 'users_shipping_options_free' | 'items_shipping_options_quote';
}): ParsedMlSellerShippingCost {
  const root =
    params.apiJson && typeof params.apiJson === 'object'
      ? (params.apiJson as Record<string, unknown>)
      : null;
  const coverage =
    root?.coverage && typeof root.coverage === 'object'
      ? (root.coverage as Record<string, unknown>)
      : null;
  const allCountry =
    coverage?.all_country && typeof coverage.all_country === 'object'
      ? (coverage.all_country as Record<string, unknown>)
      : null;
  const optionsArr = Array.isArray(root?.options)
    ? (root.options as Array<Record<string, unknown>>)
    : [];
  const firstOption = optionsArr.at(0) ?? null;

  // 1) Endpoint oficial da conta do vendedor: GET /users/{seller_id}/shipping_options/free
  const coverageListCost = allCountry
    ? parseOptionalNonNegativeFiniteNumber(allCountry.list_cost)
    : null;
  const coverageDiscount = allCountry
    ? extractMlShippingDiscountAmount(allCountry.discount)
    : null;

  if (
    params.endpointSource !== 'items_shipping_options_quote' &&
    coverageListCost !== null
  ) {
    if (coverageListCost === 0 && params.freeShipping === false) {
      return {
        cost: 0,
        source: 'buyer_pays',
        endpointSource: 'users_shipping_options_free',
        classification: 'pago_pelo_comprador',
        freeShipping: false,
        listCost: 0,
        buyerCost: null,
        discountAmount: coverageDiscount,
        isEstimatedQuote: false,
        reason: 'API oficial informou list_cost=0 e free_shipping=false.',
      };
    }
    return {
      cost: coverageListCost,
      source: 'shipping_options_free',
      endpointSource: 'users_shipping_options_free',
      classification:
        params.freeShipping === true && coverageDiscount !== null && coverageDiscount > 0
          ? 'beneficio_frete_gratis'
          : 'custo_operacional_vendedor',
      freeShipping: Boolean(params.freeShipping),
      listCost: coverageListCost,
      buyerCost: params.freeShipping === true ? 0 : null,
      discountAmount: coverageDiscount,
      isEstimatedQuote: false,
      reason:
        coverageDiscount !== null && coverageDiscount > 0
          ? 'list_cost informado com subsídio/desconto separado em discountAmount; confirmar valor líquido final no faturamento.'
          : null,
    };
  }

  // 2) Endpoint de cotação por destino (comprador): GET /items/{item_id}/shipping_options?zip_code=...
  const optionListCost = firstOption
    ? parseOptionalNonNegativeFiniteNumber(firstOption.list_cost)
    : null;
  const optionBuyerCost = firstOption
    ? parseOptionalNonNegativeFiniteNumber(firstOption.cost)
    : null;
  const optionDiscount = firstOption
    ? extractMlShippingDiscountAmount(firstOption.discount)
    : null;
  const optionCostType = String(firstOption?.cost_type || '').trim().toLowerCase();

  if (firstOption && optionListCost !== null) {
    const buyerIsFree = optionCostType === 'free' || optionBuyerCost === 0;
    if (optionListCost === 0 && params.freeShipping === false) {
      return {
        cost: 0,
        source: 'buyer_pays',
        endpointSource: 'items_shipping_options_quote',
        classification: 'pago_pelo_comprador',
        freeShipping: false,
        listCost: 0,
        buyerCost: optionBuyerCost,
        discountAmount: optionDiscount,
        isEstimatedQuote: true,
        reason: 'Cotação por CEP retornou list_cost=0 com free_shipping=false.',
      };
    }
    return {
      cost: optionListCost,
      source: 'shipping_options_free',
      endpointSource: 'items_shipping_options_quote',
      classification: 'cotacao_estimada',
      freeShipping: Boolean(params.freeShipping ?? buyerIsFree),
      listCost: optionListCost,
      buyerCost: optionBuyerCost,
      discountAmount: optionDiscount,
      isEstimatedQuote: true,
      reason:
        'Cotação obtida de /items/{id}/shipping_options?zip_code=01001000 (valor de tabela/CEP do comprador; pode divergir do valor final cobrado do vendedor).',
    };
  }

  // 3) REGRA ESTRITA: nunca assumir custo R$ 0,00 / buyer_pays apenas porque free_shipping=false
  //    quando a API não retornou dados válidos de frete.
  return {
    cost: null,
    source: 'unavailable',
    endpointSource: 'none',
    classification: 'indisponivel',
    freeShipping: Boolean(params.freeShipping),
    listCost: null,
    buyerCost: null,
    discountAmount: null,
    isEstimatedQuote: false,
    reason:
      params.freeShipping === false
        ? 'API de shipping não retornou custo operacional; free_shipping=false não garante custo zero ao vendedor (ex.: tarifa fixa em itens < R$ 79).'
        : 'API de shipping não retornou dados válidos para este anúncio.',
  };
}

export interface ParsedStrictOfficialMlPromotion {
  status: MlPromotionCanonicalStatus;
  rawStatus: string;
  statusCategory: MlPromotionStatusCategory;
  statusLabel:
    | 'Ativa'
    | 'Elegível'
    | 'Futura'
    | 'Pausada'
    | 'Encerrada'
    | 'Cancelada'
    | 'Indisponível'
    | 'Desconhecido';
  promocaoId: string;
  promocaoNome: string;
  nomeInformadoPelaApi: boolean;
  promocaoTipo: string;
  modalityCode: MlPromotionModalityCode;
  modalityLabel: string;
  isUnknownType: boolean;
  coFunded: boolean;
  meliFullFunded: boolean;
  fulfillmentLiquidation: boolean;
  dataInicio: string | null;
  dataFim: string | null;
  originalPrice: number | null;
  originalPriceSource: 'api_promotion' | 'api_offer' | null;
  dealPrice: number;
  precoMin: number;
  precoMax: number;
  precoSugerido: number | null;
  hasOfficialRange: boolean;
  descontoPct: number | null;
  descontoSource: 'api_offer' | 'calculado_radar' | 'indisponivel';
  dedupeCampaignKey: string;
  hasSuggestedPrice: boolean;
  suggestedPriceSource:
    | 'suggested_discounted_price'
    | 'offer_suggested_discounted_price'
    | 'offer_new_price'
    | null;
  netProceeds: number | null;
  netProceedsDetails: MlNetProceedsDetails | null;
  feeDiscount: number | null;
  meliPercentage: number | null;
  sellerPercentage: number | null;
  rawPayloadSnapshot?: Record<string, unknown>;
}

export function parseMlNetProceeds(rawValue: unknown): {
  numeric: number | null;
  details: MlNetProceedsDetails | null;
} {
  if (rawValue === null || rawValue === undefined) {
    return { numeric: null, details: null };
  }
  if (typeof rawValue === 'object' && !Array.isArray(rawValue)) {
    const obj = rawValue as Record<string, unknown>;
    const amount = parseOptionalPositiveFiniteNumber(obj.amount);
    const currencyRaw = String(obj.currency_id || '').trim().toUpperCase();
    const currencyId = currencyRaw || null;
    const sellingFee = parseOptionalNonNegativeFiniteNumber(obj.selling_fee);
    const shippingFee = parseOptionalNonNegativeFiniteNumber(obj.shipping_fee);
    if (amount === null && currencyId === null && sellingFee === null && shippingFee === null) {
      return { numeric: null, details: null };
    }
    // Só expõe como número BRL se a moeda não for estrangeira explícita (ex.: USD em CBT/Global Selling).
    const isBrlCompatible = !currencyId || currencyId === 'BRL';
    return {
      numeric: isBrlCompatible ? amount : null,
      details: {
        amount,
        currencyId,
        sellingFee,
        shippingFee,
        sourceFormat: 'object',
      },
    };
  }
  const num = parseOptionalPositiveFiniteNumber(rawValue);
  if (num === null) return { numeric: null, details: null };
  return {
    numeric: num,
    details: {
      amount: num,
      currencyId: null,
      sellingFee: null,
      shippingFee: null,
      sourceFormat: 'number',
    },
  };
}

export function parseStrictOfficialMlPromotionEntry(params: {
  rawPromo: Record<string, unknown> | null | undefined;
  itemId: string;
  campaignNameById?: Map<string, string>;
  fallbackPrice?: number;
  fallbackOriginalPrice?: number;
  includeNonActionable?: boolean;
}): ParsedStrictOfficialMlPromotion | null {
  const rawPromo = params.rawPromo;
  if (!rawPromo || typeof rawPromo !== 'object') return null;

  const rawStatus = String(rawPromo.status ?? '').trim();
  const normStatus = normalizeMlPromotionStatus(rawStatus);
  const statusInfo = classifyMlPromotionStatus(normStatus);

  // Por padrão retorna apenas acionáveis ('started' e 'candidate').
  // Quando includeNonActionable=true, preserva também futuras/pausadas/encerradas/canceladas/desconhecidas.
  if (!params.includeNonActionable && normStatus !== 'started' && normStatus !== 'candidate') {
    return null;
  }

  const itemUpper = (normalizeMlAdId(params.itemId) || params.itemId || '').toUpperCase();
  const campaignObj =
    rawPromo.campaign && typeof rawPromo.campaign === 'object'
      ? (rawPromo.campaign as Record<string, unknown>)
      : {};

  const rawIdCandidate =
    rawPromo.id && String(rawPromo.id).trim().toUpperCase() !== itemUpper
      ? String(rawPromo.id).trim()
      : '';
  const promocaoId = String(
    rawIdCandidate ||
      campaignObj.id ||
      rawPromo.campaign_id ||
      rawPromo.__campaignId ||
      ''
  ).trim();

  if (/^VITRINE_/i.test(promocaoId)) return null;

  const promocaoTipo = String(
    rawPromo.type || campaignObj.type || rawPromo.__campaignType || ''
  ).trim();
  const modalityInfo = classifyMlPromotionModality(promocaoTipo);

  const explicitCampaignName = String(
    rawPromo.name ||
      campaignObj.name ||
      rawPromo.__campaignName ||
      (promocaoId && params.campaignNameById?.get(promocaoId)) ||
      ''
  ).trim();

  // Exige nome ou identificador real de campanha vindo da API
  if (!explicitCampaignName && !promocaoId) {
    return null;
  }

  // REGRA ESTRITA: nunca inventar nomes sintéticos como "Campanha 12345" ou "Campanha ML"
  const nomeInformadoPelaApi = Boolean(explicitCampaignName);
  const promocaoNome = explicitCampaignName;

  const dataInicioRaw = String(rawPromo.start_date || campaignObj.start_date || '').trim();
  const dataFimRaw = String(rawPromo.finish_date || campaignObj.finish_date || '').trim();
  const dataInicio = dataInicioRaw || null;
  const dataFim = dataFimRaw || null;

  const offersArr = Array.isArray(rawPromo.offers)
    ? (rawPromo.offers as Array<Record<string, unknown>>)
    : [];
  const firstOffer = offersArr.at(0) ?? null;

  // REGRA ESTRITA: nunca usar fallbackOriginalPrice ou fallbackPrice como preço original oficial.
  const apiPromoOriginalPrice = parseOptionalPositiveFiniteNumber(rawPromo.original_price);
  const apiOfferOriginalPrice = parseOptionalPositiveFiniteNumber(firstOffer?.original_price);
  const originalPrice = apiPromoOriginalPrice ?? apiOfferOriginalPrice ?? null;
  const originalPriceSource: 'api_promotion' | 'api_offer' | null =
    apiPromoOriginalPrice !== null
      ? 'api_promotion'
      : apiOfferOriginalPrice !== null
        ? 'api_offer'
        : null;

  const safeMinApi =
    parseOptionalPositiveFiniteNumber(rawPromo.min_discounted_price) ??
    parseOptionalPositiveFiniteNumber(firstOffer?.min_price) ??
    0;
  const safeMaxApi =
    parseOptionalPositiveFiniteNumber(rawPromo.max_discounted_price) ??
    parseOptionalPositiveFiniteNumber(firstOffer?.max_price) ??
    0;

  const sugRoot = parseOptionalPositiveFiniteNumber(rawPromo.suggested_discounted_price);
  const sugOffer = parseOptionalPositiveFiniteNumber(firstOffer?.suggested_discounted_price);
  const sugOfferNewPrice = parseOptionalPositiveFiniteNumber(firstOffer?.new_price);

  const precoSugerido = sugRoot ?? sugOffer ?? sugOfferNewPrice ?? null;
  const hasSuggestedPrice = precoSugerido !== null;
  const suggestedPriceSource:
    | 'suggested_discounted_price'
    | 'offer_suggested_discounted_price'
    | 'offer_new_price'
    | null =
    sugRoot !== null
      ? 'suggested_discounted_price'
      : sugOffer !== null
        ? 'offer_suggested_discounted_price'
        : sugOfferNewPrice !== null
          ? 'offer_new_price'
          : null;
  const safeSugApi = precoSugerido ?? 0;

  let precoFinal = 0;
  let sliderMin = 0;
  let sliderMax = 0;

  if (normStatus === 'candidate') {
    const tetoPermitido =
      safeMaxApi > 0
        ? safeMaxApi
        : safeSugApi > 0
          ? safeSugApi
          : toPositiveFinitePrice(rawPromo.price);
    const pisoPermitido =
      safeMinApi > 0 && safeMinApi <= tetoPermitido ? safeMinApi : tetoPermitido;
    const precoInicial =
      safeSugApi > 0 && safeSugApi >= pisoPermitido && safeSugApi <= tetoPermitido
        ? safeSugApi
        : tetoPermitido;

    precoFinal = precoInicial > 0 ? Number(precoInicial.toFixed(2)) : 0;
    sliderMin = pisoPermitido > 0 ? Number(pisoPermitido.toFixed(2)) : 0;
    sliderMax = tetoPermitido > 0 ? Number(tetoPermitido.toFixed(2)) : 0;
  } else {
    const activePrice =
      toPositiveFinitePrice(rawPromo.price) ||
      toPositiveFinitePrice(rawPromo.effective_price) ||
      safeSugApi ||
      safeMaxApi ||
      0;
    precoFinal = activePrice > 0 ? Number(activePrice.toFixed(2)) : 0;
    sliderMin = precoFinal;
    sliderMax = precoFinal;
  }

  if (!params.includeNonActionable && precoFinal <= 0) {
    return null;
  }
  if (!params.includeNonActionable && originalPrice !== null && precoFinal > originalPrice) {
    return null;
  }

  const hasOfficialRange = sliderMin > 0 && sliderMax > sliderMin;

  const apiDiscountPct =
    parseOptionalNonNegativeFiniteNumber(rawPromo.discount_percentage) ??
    parseOptionalNonNegativeFiniteNumber(firstOffer?.discount_percentage);

  let descontoPct: number | null = null;
  let descontoSource: 'api_offer' | 'calculado_radar' | 'indisponivel' = 'indisponivel';
  if (apiDiscountPct !== null) {
    descontoPct = apiDiscountPct;
    descontoSource = 'api_offer';
  } else if (originalPrice !== null && precoFinal > 0 && precoFinal <= originalPrice) {
    descontoPct = Number((((originalPrice - precoFinal) / originalPrice) * 100).toFixed(1));
    descontoSource = 'calculado_radar';
  }

  const dedupeCampaignKey = (
    promocaoId ||
    explicitCampaignName ||
    `${promocaoTipo || 'unknown'}::${rawStatus || 'unknown'}`
  ).toLowerCase();

  const netProceedsParsed = [
    parseMlNetProceeds(rawPromo.net_proceeds),
    parseMlNetProceeds(rawPromo.seller_receive_amount),
    parseMlNetProceeds(firstOffer?.net_proceeds),
    parseMlNetProceeds(firstOffer?.seller_receive_amount),
  ].find((entry) => entry.details !== null) || { numeric: null, details: null };

  const netProceeds =
    netProceedsParsed.numeric !== null &&
    (precoFinal <= 0 || netProceedsParsed.numeric < precoFinal)
      ? netProceedsParsed.numeric
      : null;

  // REGRA ESTRITA: preservar null quando não informado pela API (nunca transformar ausência em 0)
  const feeDiscount =
    parseOptionalNonNegativeFiniteNumber(rawPromo.fee_discount) ??
    parseOptionalNonNegativeFiniteNumber(firstOffer?.fee_discount);

  const meliPercentage =
    parseOptionalNonNegativeFiniteNumber(rawPromo.meli_percentage) ??
    parseOptionalNonNegativeFiniteNumber(firstOffer?.meli_percentage);

  const sellerPercentage =
    parseOptionalNonNegativeFiniteNumber(rawPromo.seller_percentage) ??
    parseOptionalNonNegativeFiniteNumber(firstOffer?.seller_percentage);

  return {
    status: normStatus,
    rawStatus,
    statusCategory: statusInfo.category,
    statusLabel: statusInfo.label,
    promocaoId,
    promocaoNome,
    nomeInformadoPelaApi,
    promocaoTipo,
    modalityCode: modalityInfo.code,
    modalityLabel: modalityInfo.label,
    isUnknownType: modalityInfo.isUnknown,
    coFunded: modalityInfo.coFunded,
    meliFullFunded: modalityInfo.meliFullFunded,
    fulfillmentLiquidation: modalityInfo.fulfillmentLiquidation,
    dataInicio,
    dataFim,
    originalPrice,
    originalPriceSource,
    dealPrice: precoFinal,
    precoMin: sliderMin,
    precoMax: sliderMax,
    precoSugerido,
    hasOfficialRange,
    descontoPct,
    descontoSource,
    dedupeCampaignKey,
    hasSuggestedPrice,
    suggestedPriceSource,
    netProceeds,
    netProceedsDetails: netProceedsParsed.details,
    feeDiscount,
    meliPercentage,
    sellerPercentage,
    ...(modalityInfo.isUnknown || normStatus === 'unknown'
      ? { rawPayloadSnapshot: rawPromo }
      : {}),
  };
}

export interface CatalogoLojaPromoFallback {
  itemId: string;
  titulo: string;
  thumbnail: string;
  sellerSku: string;
  permalink: string;
  preco: number;
  originalPrice: number;
  catalogo: boolean;
  listingTypeId?: string;
  categoryId?: string;
  catalogProductId?: string;
}

export function shouldEmitPromotionsPermissionWarning(params: {
  totalPromocoes: number;
  totalAgrupadas: number;
  mainQueryPermissionDenied: boolean;
}): boolean {
  const hasAnyPromotions =
    Math.max(0, Number(params.totalPromocoes) || 0) > 0 ||
    Math.max(0, Number(params.totalAgrupadas) || 0) > 0;
  if (hasAnyPromotions) return false;
  return Boolean(params.mainQueryPermissionDenied);
}

export function mergeMlPromoMetadataWithCatalogFallback(params: {
  itemId: string;
  apiMeta?: Partial<ExtractedMlItemApiMetadata> | null;
  prevMeta?: {
    titulo?: string;
    sellerSku?: string;
    url?: string;
    permalinkLiteral?: string;
    thumbnail?: string;
    preco?: number;
    originalPrice?: number;
    listingTypeId?: string;
    categoryId?: string;
    catalogo?: boolean;
    catalogProductId?: string;
    freeShipping?: boolean;
    logisticType?: string;
    shippingMode?: string;
    billableWeight?: number | null;
    status?: string;
    faturamento30d?: number;
    unidades30d?: number;
  } | null;
  catalogFallback?: CatalogoLojaPromoFallback | null;
}): {
  itemId: string;
  titulo: string;
  sellerSku: string;
  url: string;
  permalinkLiteral: string;
  thumbnail: string;
  preco: number;
  originalPrice: number;
  listingTypeId: string;
  categoryId: string;
  catalogo: boolean;
  catalogProductId: string;
  freeShipping: boolean | undefined;
  logisticType: string;
  shippingMode: string;
  billableWeight: number | null;
  status: string;
  faturamento30d: number;
  unidades30d: number;
} {
  const normId = normalizeMlAdId(params.itemId) || String(params.itemId || '').trim().toUpperCase();
  const api = params.apiMeta || {};
  const prev = params.prevMeta || {};
  const cat = params.catalogFallback || null;

  const pickRealTitle = (...candidates: Array<string | undefined>): string => {
    for (const cand of candidates) {
      const clean = String(cand || '').trim();
      if (clean && !isFallbackOrPlaceholderPromoTitle(clean)) {
        return clean;
      }
    }
    return '';
  };

  const sellerSku =
    String(api.sellerSku || '').trim() ||
    String(prev.sellerSku || '').trim() ||
    String(cat?.sellerSku || '').trim();

  const literalPermalink =
    String(api.permalink || '').trim() ||
    String(prev.permalinkLiteral || '').trim() ||
    String(cat?.permalink || '').trim();

  const url = resolveMlOfficialPermalink(
    literalPermalink || prev.url || cat?.permalink,
    normId
  );

  const realTitle = pickRealTitle(api.title, prev.titulo, cat?.titulo);
  const titulo =
    realTitle ||
    resolveRealListingDisplayTitle({
      titulo: api.title || prev.titulo || cat?.titulo,
      itemId: normId,
      sellerSku,
      permalink: literalPermalink || url,
    });

  const thumbnail =
    forceHttpsThumbnailUrl(api.thumbnail) ||
    forceHttpsThumbnailUrl(prev.thumbnail) ||
    forceHttpsThumbnailUrl(cat?.thumbnail);

  const preco = Number(
    (
      Number(api.preco) ||
      Number(prev.preco) ||
      Number(cat?.preco) ||
      0
    ).toFixed(2)
  );
  const originalPrice = Number(
    (
      Number(api.originalPrice) ||
      Number(prev.originalPrice) ||
      Number(cat?.originalPrice) ||
      preco
    ).toFixed(2)
  );

  return {
    itemId: normId,
    titulo,
    sellerSku,
    url: literalPermalink || url,
    permalinkLiteral: literalPermalink,
    thumbnail,
    preco,
    originalPrice,
    listingTypeId: String(api.listingTypeId || prev.listingTypeId || cat?.listingTypeId || '').trim(),
    categoryId: String(api.categoryId || prev.categoryId || cat?.categoryId || '').trim(),
    catalogo: Boolean(api.catalogo ?? prev.catalogo ?? cat?.catalogo ?? false),
    catalogProductId: String(api.catalogProductId || prev.catalogProductId || cat?.catalogProductId || '').trim(),
    freeShipping:
      typeof api.freeShipping === 'boolean'
        ? api.freeShipping
        : typeof prev.freeShipping === 'boolean'
          ? prev.freeShipping
          : undefined,
    logisticType: String(api.logisticType || prev.logisticType || '').trim().toLowerCase(),
    shippingMode: String(api.shippingMode || prev.shippingMode || '').trim().toLowerCase(),
    billableWeight:
      typeof api.billableWeight === 'number' && api.billableWeight > 0
        ? api.billableWeight
        : typeof prev.billableWeight === 'number' && prev.billableWeight > 0
          ? prev.billableWeight
          : null,
    status: String(api.status || prev.status || 'active').trim().toLowerCase(),
    faturamento30d: Math.max(0, Number(prev.faturamento30d) || 0),
    unidades30d: Math.max(0, Number(prev.unidades30d) || 0),
  };
}

export function groupPromotionsByMlbId(
  promocoes: MlPromocaoRealItem[]
): MlGroupedPromotionItem[] {
  const safeList = Array.isArray(promocoes) ? promocoes : [];
  const groupsMap = new Map<
    string,
    {
      contaId: string;
      nomeConta: string;
      sellerId: string;
      itemId: string;
      titulo: string;
      sellerSku: string;
      permalink: string;
      url: string;
      thumbnail: string;
      listingTypeId: string;
      listingTypeLabel: string;
      categoryId: string;
      catalogProductId: string;
      mappedSku: string;
      rawEntries: MlPromocaoRealItem[];
    }
  >();

  for (const promo of safeList) {
    const normItemId =
      normalizeMlAdId(promo.itemId) || String(promo.itemId || '').trim().toUpperCase();
    if (!normItemId) continue;

    const contaKey = String(promo.contaId || '').trim().toLowerCase();
    const groupKey = `${contaKey}::${normItemId}`;

    const candidateTitle = resolveRealListingDisplayTitle({
      titulo: promo.title || promo.titulo,
      itemId: normItemId,
      sellerSku: promo.SELLER_SKU || promo.sellerSku,
      permalink: promo.permalink || promo.url,
    });
    const candidateSku = String(promo.SELLER_SKU || promo.sellerSku || '').trim();
    const candidatePermalink = String(promo.permalink || '').trim();
    const candidateUrl = String(promo.url || candidatePermalink || '').trim();
    const candidateThumb = String(promo.thumbnail || '')
      .trim()
      .replace(/^http:\/\//i, 'https://');
    const candidateListingTypeId = String(promo.listingTypeId || '').trim();
    const candidateListingTypeLabel =
      String(promo.listingTypeLabel || '').trim() ||
      getMlListingTypeBadgeInfo(candidateListingTypeId).badgeText;
    const candidateCategoryId = String(promo.categoryId || '').trim();
    const candidateCatalogProductId = String(promo.catalogProductId || '').trim();
    const candidateMappedSku = String(promo.mappedSku || candidateSku || '').trim();

    const normalizedEntry: MlPromocaoRealItem = {
      ...promo,
      itemId: normItemId,
      titulo: candidateTitle,
      title: candidateTitle,
      sellerSku: candidateSku,
      SELLER_SKU: candidateSku,
      permalink: candidatePermalink || candidateUrl,
      url: candidateUrl || candidatePermalink,
      thumbnail: candidateThumb,
      listingTypeId: candidateListingTypeId || promo.listingTypeId,
      listingTypeLabel: candidateListingTypeLabel,
      categoryId: candidateCategoryId || promo.categoryId,
      catalogProductId: candidateCatalogProductId || promo.catalogProductId,
      mappedSku: candidateMappedSku || promo.mappedSku,
    };

    const existing = groupsMap.get(groupKey);
    if (!existing) {
      groupsMap.set(groupKey, {
        contaId: promo.contaId,
        nomeConta: promo.nomeConta,
        sellerId: promo.sellerId,
        itemId: normItemId,
        titulo: candidateTitle,
        sellerSku: candidateSku,
        permalink: candidatePermalink || candidateUrl,
        url: candidateUrl || candidatePermalink,
        thumbnail: candidateThumb,
        listingTypeId: candidateListingTypeId,
        listingTypeLabel: candidateListingTypeLabel,
        categoryId: candidateCategoryId,
        catalogProductId: candidateCatalogProductId,
        mappedSku: candidateMappedSku,
        rawEntries: [normalizedEntry],
      });
    } else {
      if (
        candidateTitle &&
        !isFallbackOrPlaceholderPromoTitle(candidateTitle) &&
        isFallbackOrPlaceholderPromoTitle(existing.titulo)
      ) {
        existing.titulo = candidateTitle;
      }
      if (!existing.sellerSku && candidateSku) {
        existing.sellerSku = candidateSku;
      }
      if (!existing.thumbnail && candidateThumb) {
        existing.thumbnail = candidateThumb;
      }
      if (!existing.listingTypeId && candidateListingTypeId) {
        existing.listingTypeId = candidateListingTypeId;
        existing.listingTypeLabel = candidateListingTypeLabel;
      }
      if (!existing.categoryId && candidateCategoryId) {
        existing.categoryId = candidateCategoryId;
      }
      if (!existing.catalogProductId && candidateCatalogProductId) {
        existing.catalogProductId = candidateCatalogProductId;
      }
      if (!existing.mappedSku && candidateMappedSku) {
        existing.mappedSku = candidateMappedSku;
      }
      if (candidatePermalink && (!existing.permalink || isSyntheticMlItemUrl(existing.permalink))) {
        existing.permalink = candidatePermalink;
        existing.url = candidateUrl || candidatePermalink;
      }
      existing.rawEntries.push(normalizedEntry);
    }
  }

  const out: MlGroupedPromotionItem[] = [];

  for (const g of groupsMap.values()) {
    const campaignByKey = new Map<string, MlPromocaoRealItem>();
    const keyByCampaignName = new Map<string, string>();
    for (const raw of g.rawEntries) {
      const enriched: MlPromocaoRealItem = {
        ...raw,
        titulo: g.titulo,
        title: g.titulo,
        sellerSku: g.sellerSku || raw.sellerSku,
        SELLER_SKU: g.sellerSku || raw.SELLER_SKU || raw.sellerSku,
        permalink: g.permalink || raw.permalink,
        url: g.url || g.permalink || raw.url,
        thumbnail: g.thumbnail || raw.thumbnail,
        listingTypeId: g.listingTypeId || raw.listingTypeId,
        listingTypeLabel: g.listingTypeLabel || raw.listingTypeLabel,
        categoryId: g.categoryId || raw.categoryId,
        catalogProductId: g.catalogProductId || raw.catalogProductId,
        mappedSku: g.mappedSku || raw.mappedSku,
      };
      const cleanId = String(enriched.promocaoId || '').trim().toLowerCase();
      const rawCleanName = String(enriched.promocaoNome || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');
      const cleanName =
        rawCleanName && rawCleanName !== 'nome não informado pela api' ? rawCleanName : '';
      const existingByNameKey = cleanName ? keyByCampaignName.get(cleanName) : undefined;
      const cKey =
        (cleanId && campaignByKey.has(`id::${cleanId}`) ? `id::${cleanId}` : undefined) ||
        existingByNameKey ||
        (cleanId ? `id::${cleanId}` : `name::${cleanName}::${enriched.deal_price.toFixed(2)}`);

      if (cleanName && !keyByCampaignName.has(cleanName)) {
        keyByCampaignName.set(cleanName, cKey);
      }

      const prev = campaignByKey.get(cKey);
      if (!prev) {
        campaignByKey.set(cKey, enriched);
      } else {
        const shouldReplace =
          (prev.status !== 'started' && enriched.status === 'started') ||
          (prev.status === enriched.status &&
            ((!prev.promocaoId && Boolean(enriched.promocaoId)) ||
              (enriched.deal_price > 0 &&
                (prev.deal_price <= 0 || enriched.deal_price < prev.deal_price))));
        if (shouldReplace) {
          campaignByKey.set(cKey, {
            ...enriched,
            promocaoId: enriched.promocaoId || prev.promocaoId,
          });
        } else if (!prev.promocaoId && enriched.promocaoId) {
          campaignByKey.set(cKey, { ...prev, promocaoId: enriched.promocaoId });
        }
      }
    }

    const opcoesCampanha = Array.from(campaignByKey.values()).sort((a, b) => {
      const aStarted = a.status === 'started' ? 1 : 0;
      const bStarted = b.status === 'started' ? 1 : 0;
      if (aStarted !== bStarted) return bStarted - aStarted;

      const aProfit = a.lucro_liquido ?? Number.NEGATIVE_INFINITY;
      const bProfit = b.lucro_liquido ?? Number.NEGATIVE_INFINITY;
      if (aProfit !== bProfit) return bProfit - aProfit;

      if (a.deal_price !== b.deal_price) return b.deal_price - a.deal_price;
      return (a.desconto_pct ?? 0) - (b.desconto_pct ?? 0);
    });

    const campanhaPrincipal = opcoesCampanha[0];
    const hasActiveCampaign = opcoesCampanha.some((c) => c.status === 'started');
    const hasEligibleCampaign = opcoesCampanha.some((c) => c.status !== 'started');
    const statusPrincipal: MlPromotionCanonicalStatus = hasActiveCampaign
      ? 'started'
      : campanhaPrincipal.status;
    const statusPrincipalLabel: '✅ Você já ativou' | '🔥 Promoção Válida - Ativar' =
      hasActiveCampaign ? '✅ Você já ativou' : '🔥 Promoção Válida - Ativar';

    const profits = opcoesCampanha
      .map((c) => c.lucro_liquido)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const melhorLucroLiquido = profits.length > 0 ? Math.max(...profits) : null;

    out.push({
      contaId: g.contaId,
      nomeConta: g.nomeConta,
      sellerId: g.sellerId,
      itemId: g.itemId,
      titulo: g.titulo,
      title: g.titulo,
      sellerSku: g.sellerSku,
      SELLER_SKU: g.sellerSku,
      url: g.url,
      permalink: g.permalink,
      thumbnail: g.thumbnail,
      listingTypeId: g.listingTypeId || undefined,
      listingTypeLabel: g.listingTypeLabel || undefined,
      categoryId: g.categoryId || undefined,
      catalogProductId: g.catalogProductId || undefined,
      mappedSku: g.mappedSku || undefined,
      statusPrincipal,
      statusPrincipalLabel,
      hasActiveCampaign,
      hasEligibleCampaign,
      campanhaPrincipal,
      opcoesCampanha,
      totalCampanhas: opcoesCampanha.length,
      melhorLucroLiquido,
    });
  }

  return out.sort((a, b) => {
    const aActive = a.hasActiveCampaign ? 1 : 0;
    const bActive = b.hasActiveCampaign ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive;

    const aViable =
      a.campanhaPrincipal.status_custo === 'Com Custo' &&
      !a.campanhaPrincipal.em_prejuizo &&
      (a.campanhaPrincipal.lucro_liquido ?? 0) > 0
        ? 1
        : 0;
    const bViable =
      b.campanhaPrincipal.status_custo === 'Com Custo' &&
      !b.campanhaPrincipal.em_prejuizo &&
      (b.campanhaPrincipal.lucro_liquido ?? 0) > 0
        ? 1
        : 0;
    if (aViable !== bViable) return bViable - aViable;

    const aProfit = a.melhorLucroLiquido ?? Number.NEGATIVE_INFINITY;
    const bProfit = b.melhorLucroLiquido ?? Number.NEGATIVE_INFINITY;
    if (aProfit !== bProfit) return bProfit - aProfit;

    return (b.campanhaPrincipal.original_price || 0) - (a.campanhaPrincipal.original_price || 0);
  });
}

function groupModalityItemsGeneric<T>(
  items: T[],
  extract: (item: T) => {
    itemId: string;
    contaId: string;
    nomeConta: string;
    mappedSku: string;
    catalogProductId: string;
    listingTypeId: string;
    tipoAnuncioFallback?: string;
    title: string;
    thumbnail: string;
    allowMerge: boolean;
  }
): Array<MlProductModalityGroup<T>> {
  const groups: Array<MlProductModalityGroup<T>> = [];
  const bySkuKey = new Map<string, MlProductModalityGroup<T>>();
  const byCatalogKey = new Map<string, MlProductModalityGroup<T>>();
  const bySingleKey = new Map<string, MlProductModalityGroup<T>>();

  for (const item of items) {
    const meta = extract(item);
    const contaKey = String(meta.contaId || '').trim().toLowerCase() || 'default';
    const cleanSku = normalizeSkuKey(meta.mappedSku || '');
    const cleanCatalog = String(meta.catalogProductId || '').trim().toUpperCase();
    const skuMapKey = meta.allowMerge && cleanSku ? `${contaKey}::sku::${cleanSku}` : '';
    const catMapKey =
      meta.allowMerge && cleanCatalog ? `${contaKey}::cat::${cleanCatalog}` : '';
    const singleMapKey = `${contaKey}::item::${meta.itemId || String(groups.length)}`;

    let target =
      (skuMapKey ? bySkuKey.get(skuMapKey) : undefined) ||
      (catMapKey ? byCatalogKey.get(catMapKey) : undefined) ||
      (!skuMapKey && !catMapKey ? bySingleKey.get(singleMapKey) : undefined);

    if (!target) {
      const groupKey = skuMapKey || catMapKey || singleMapKey;
      target = {
        groupKey,
        productTitle: meta.title,
        thumbnail: meta.thumbnail,
        mappedSku: String(meta.mappedSku || '').trim(),
        catalogProductId: cleanCatalog,
        contaId: meta.contaId,
        nomeConta: meta.nomeConta,
        variants: [],
      };
      groups.push(target);
      if (skuMapKey) bySkuKey.set(skuMapKey, target);
      if (catMapKey) byCatalogKey.set(catMapKey, target);
      if (!skuMapKey && !catMapKey) bySingleKey.set(singleMapKey, target);
    } else {
      if (skuMapKey && !bySkuKey.has(skuMapKey)) bySkuKey.set(skuMapKey, target);
      if (catMapKey && !byCatalogKey.has(catMapKey)) byCatalogKey.set(catMapKey, target);
      if (!target.thumbnail && meta.thumbnail) target.thumbnail = meta.thumbnail;
      if (!target.mappedSku && meta.mappedSku) target.mappedSku = String(meta.mappedSku).trim();
      if (!target.catalogProductId && cleanCatalog) target.catalogProductId = cleanCatalog;
      if (
        meta.title &&
        !isFallbackOrPlaceholderPromoTitle(meta.title) &&
        isFallbackOrPlaceholderPromoTitle(target.productTitle)
      ) {
        target.productTitle = meta.title;
      }
    }

    const badgeInfo = getMlListingTypeBadgeInfo(
      meta.listingTypeId,
      meta.tipoAnuncioFallback
    );
    const variantEntry: MlModalityVariantEntry<T> = {
      modality: badgeInfo.modality,
      modalityLabel: badgeInfo.badgeText,
      itemId: meta.itemId,
      listingTypeId: badgeInfo.listingTypeId,
      data: item,
    };
    const existingIdx = target.variants.findIndex(
      (v) => v.itemId.toUpperCase() === meta.itemId.toUpperCase()
    );
    if (existingIdx >= 0) {
      target.variants[existingIdx] = variantEntry;
    } else {
      target.variants.push(variantEntry);
    }
  }

  const orderWeight: Record<MlListingModalityKey, number> = {
    classic: 0,
    premium: 1,
    other: 2,
  };
  for (const g of groups) {
    g.variants.sort((a, b) => orderWeight[a.modality] - orderWeight[b.modality]);
  }
  return groups;
}

export function groupPromotionsByModality(
  groupedPromos: MlGroupedPromotionItem[]
): Array<MlProductModalityGroup<MlGroupedPromotionItem>> {
  return groupModalityItemsGeneric(groupedPromos || [], (g) => ({
    itemId: normalizeMlAdId(g.itemId) || g.itemId.toUpperCase(),
    contaId: String(g.contaId || ''),
    nomeConta: String(g.nomeConta || ''),
    mappedSku: String(g.mappedSku || g.SELLER_SKU || g.sellerSku || '').trim(),
    catalogProductId: String(g.catalogProductId || '').trim(),
    listingTypeId: String(
      g.listingTypeId || g.campanhaPrincipal?.listingTypeId || ''
    ).trim(),
    title: String(g.title || g.titulo || g.itemId),
    thumbnail: String(g.thumbnail || g.campanhaPrincipal?.thumbnail || '').trim(),
    allowMerge: true,
  }));
}

export function groupMonitoredListingsByModality<
  T extends MonitoredListing & {
    realMetrics?: MlItemRealMetrics | null;
  },
>(listings: T[]): Array<MlProductModalityGroup<T>> {
  return groupModalityItemsGeneric(listings || [], (item) => {
    const mlb =
      item.realMetrics?.itemId ||
      extractMlbItemIdFromUrl(item.url) ||
      normalizeMlAdId(item.id) ||
      item.id;
    const isOwn = item.tipo === 'Meu Anuncio';
    return {
      itemId: normalizeMlAdId(mlb) || String(mlb || item.id).toUpperCase(),
      contaId: String(item.contaId || item.realMetrics?.contaId || ''),
      nomeConta: String(item.vendedor || item.realMetrics?.nomeConta || ''),
      mappedSku: isOwn
        ? String(
            item.mappedSku ||
              item.realMetrics?.mappedSku ||
              item.sellerSku ||
              item.realMetrics?.sellerSku ||
              ''
          ).trim()
        : '',
      catalogProductId: isOwn
        ? String(item.catalogProductId || item.realMetrics?.catalogProductId || '').trim()
        : '',
      listingTypeId: String(
        item.listingTypeId || item.realMetrics?.listingTypeId || ''
      ).trim(),
      tipoAnuncioFallback: item.tipoAnuncio || item.realMetrics?.tipoAnuncio,
      title: String(item.titulo || item.grupoProduto || item.id),
      thumbnail: String(item.thumbnail || item.realMetrics?.thumbnail || '').trim(),
      allowMerge: isOwn,
    };
  });
}



