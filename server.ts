import 'dotenv/config';
import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import googleTrends from 'google-trends-api';
import { PDFParse } from 'pdf-parse';
import * as XLSX from 'xlsx';
import {
  mapPeriodToWindowField,
  normalizeMlMetricsPeriodKey,
  type MlMetricsPeriodKey,
} from './src/types/mlMetrics';
import {
  buildOfficialHourlyRankings,
  computeWindowConversionPct,
  groupPromotionsByMlbId,
  resolveRealListingDisplayTitle,
  buildMlOrdersSearchUrl,
  buildMlPromotionsHeaders,
  BRAZIL_AI_SYSTEM_INSTRUCTION,
  BRAZIL_HTTP_HEADERS,
  BR_TREND_CATEGORIES,
  buildCampaignSuggestionForListing,
  buildCatalogAuditBreakdown,
  buildCompetitiveSweepAudit,
  buildConsultantFallbackReply,
  buildConsultantOperationContextSummary,
  buildDynamicBrazilPeakProfile,
  buildExecutiveSummaryData,
  buildExecutiveSummaryHistoryRecord,
  buildHourlyPlatformSalesSeries,
  buildIntelligentCampaignRankings,
  buildMultiVariantBrazilMarketListings,
  buildOfficialBrazilSearchUrl,
  buildStrictDailyOrderSeries,
  type StrictDailyOrderBucket,
  calculateAdFactoryQualityScore,
  calculateAdsExecutiveComparison,
  calculateAdsRealRoiBreakdown,
  calculateExactRoasItemMetrics,
  calculateIdealPriceWithOperationalExpenses,
  calculateMultiPlatformPricingAdvice,
  calculateOperationalExpenseAllocation,
  calculatePricingBreakdown,
  calculateRadarKpis,
  calculateRadarLeaderTerms,
  calculateRankingTemperature,
  calculateStockCoverageStats,
  classifyCampaignAdDecision,
  classifyPromotionProfitability,
  cleanAdRescueCopyText,
  computeNicheDaily24hProjection,
  computeListingChangelogDiffs,
  computePlatformDefaults2026,
  evaluateRealProfitWithOperationalExpenses,
  type StockCoverageStatusTier,
  deduceAutoBuyerProfileAndObjections,
  detectBrazilMarketplaceFromUrl,
  detectGenericSeoAdjectives,
  detectOfferKitVsUnit,
  estimateBrazilFallbackPriceFromTitle,
  estimateCompetitorApproxRoas,
  estimateCompetitorCategoryAndEconomics,
  estimateListingMonthlyVisits,
  evaluateMultiChannelAdsFit,
  extractJsonBlockFromText,
  extractMercadoLivreCustId,
  extractMlPromotionPriceAndDiscount,
  extractMlSellerSkuFromItemBody,
  extractMlItemMetadataFromApiBody,
  extractMlbItemIdFromUrl,
  extractProductSlugTitleFromUrl,
  extractSearchQueryFromBrazilUrl,
  computeTodayVisitsMerged,
  FORBIDDEN_GENERIC_SEO_TERMS,
  formatBrl,
  getBrasiliaOrderDateRange,
  getMlListingTypeBadgeInfo,
  hasForbiddenAdRescueTitleTerm,
  identifyBrazilProductCategoryAndWeight,
  inferListingDataOrigin,
  inferListingTrend,
  inferSourcesDataOrigin,
  isAllowedBrazilMarketplaceUrl,
  isDirectMarketplaceListingUrl,
  isGenericMarketplaceTitle,
  isStrictlyDirectProductPermalink,
  isSyntheticMlItemUrl,
  isMlMetricsCacheFresh,
  isTitleRepeatingOriginal,
  isValidEpochTimestampMs,
  isValidMlOrderStatus,
  evaluateCriticalTitleCompatibility,
  matchMlListingWithUpSellerAndMap,
  matchesRadarPlatformUrl,
  matchesSearchQueryStrictly,
  mergeInventoryBatchWithExisting,
  mergeMlPromoMetadataWithCatalogFallback,
  shouldEmitPromotionsPermissionWarning,
  type CatalogoLojaPromoFallback,
  ML_PROMOTIONS_PERMISSION_WARNING,
  normalizeFavoriteListingUrl,
  normalizeMarketTrendsReport,
  normalizeMlAdId,
  normalizeMlPromotionStatus,
  normalizeRadarSentimentPayload,
  normalizeSkuKey,
  parseChatHistoryRows,
  parseFlexibleNumberBr,
  parseMlAdvertiserIdFromResponse,
  parseMlListingPriceFee,
  parseMlOfficialSellerShippingCost,
  parseStrictOfficialMlPromotionEntry,
  type ParsedMlListingPriceFee,
  type ParsedMlSellerShippingCost,
  parseInventoryCsvText,
  parseInventoryRowsMatrix,
  parseInventoryWeightToKg,
  parseMercadoLivreExtensionItem,
  parseMercadoLivrePerformanceCsvText,
  parseMercadoLivrePerformanceMatrix,
  parseNumeroBR,
  parseStrictUpSellerDecimalCost,
  parseUpSellerInventoryMatrix,
  parseUpsellerSkuMapCsvText,
  parseUpsellerSkuMapMatrix,
  prepareInventoryImportTable,
  RADAR_PLATFORM_TABS,
  rankUpSellerSuggestionsForMlListing,
  resolveListingRealCostEconomics,
  resolveMlOfficialPermalink,
  scaleCompetitorSalesForPeriod,
  selectStrictRealWinningListing,
  stripCatalogPrefixFromTitle,
  summarizeHourlyCurveStats,
  aggregateClaimsBySku,
  buildDailyActionQueue,
  computeMlReputationSafety,
  truncateSeoTitle60,
  type ClaimSkuConcentrationEntry,
  type DailyActionQueueItem,
  type AdFactoryQualityScoreBreakdown,
  type AdFactoryStrategyOutput,
  type AdRescueBottleneckTag,
  type AdRescueDiagnosisResult,
  type AdsBoostChannel,
  type AdsCampaignSuggestionItem,
  type CatalogAuditBreakdown,
  type CategoryTrendReport,
  type ChatHistoryMessage,
  type CompetitiveSweepAudit,
  type CompetitorCategoryName,
  type CompetitorPeriodFilter,
  type ConsultantContextMeta,
  type DataOriginType,
  type ExecutiveSummaryHistoryPoint,
  type FavoriteListingRecord,
  type GoogleTrendsShareSummary,
  type InventoryCostItem,
  type InventoryImportDraft,
  type InventoryProvidedFields,
  type InventoryThermometerOverride,
  type ListingChangelogDiffEntry,
  type ListingChangelogSnapshot,
  type MarketSweepSummaryRow,
  type MarketTrendsReport,
  type MarketplaceName,
  type MercadoLivrePerformanceRow,
  type MlExtensionRawItemInput,
  type MonitoredListing,
  type NotificationConfigRecord,
  type NotificationHistoryRow,
  type ParsedMlExtensionItem,
  type PlatformPeakHourPoint,
  type PlatformPeakReport,
  type RadarListing,
  type RadarPlatformTab,
  type RankingSeedCompetitor,
  type ResolvedRealCostEconomics,
  type SkuMapRelationshipRecord,
  type UpsellerSkuMapRow,
} from './src/utils/ecommerceLogic.ts';

const isProdRuntime = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT) || (isProdRuntime ? 8080 : 3000);
const ROOT_DIR = process.cwd();
const SESSION_SECRET =
  (process.env.SESSION_SECRET || '').trim() ||
  crypto.randomBytes(32).toString('hex');

const PRIMARY_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_GEMINI_MODEL = 'gemini-flash-latest';

const TAB_USUARIOS = 'Usuarios';
const TAB_CONFIGURACAO = 'Configuracao';
const TAB_HISTORICO_HORA = 'Historico_Hora';
const TAB_CATALOGO_LOJAS = 'Catalogo_Lojas';
const TAB_LOJAS_MONITORADAS = 'Lojas_Monitoradas';
const TAB_HISTORICO_RESUMO = 'Historico_Resumo';
const TAB_VARREDURA_MERCADO = 'Varredura_Mercado';
const TAB_ANUNCIOS_SALVOS = 'Anuncios_Salvos';
const TAB_CONFIG_NOTIFICACOES = 'Config_Notificacoes';
const TAB_HISTORICO_NOTIFICACOES = 'Historico_Notificacoes';
const TAB_ESTOQUE_CUSTOS = 'Estoque_Custos';
const TAB_CHAT_HISTORICO = 'Chat_Historico';
const TAB_DESEMPENHO_ML = 'Desempenho_ML';
const TAB_MAPA_SKUS_UPSELLER = 'Mapa_SKUs_UpSeller';
const TAB_SKU_MAP_RELATIONSHIP = 'SKU_Map_Relationship';
const TAB_CONTAS_CONECTADAS = 'Contas_Conectadas';
const TAB_TOKENS_OAUTH_CIFRADOS = 'Tokens_OAuth_Cifrados';
const TAB_CHANGELOG_ANUNCIOS = 'Changelog_Anuncios';
const TAB_ROAS_ITENS = 'Roas_Itens';
const TAB_GASTOS_OPERACIONAIS = 'Gastos_Operacionais';

const HEADERS_HISTORICO_HORA = [
  'Usuario',
  'Data_Hora',
  'ID_Anuncio',
  'Tipo',
  'Grupo_Produto',
  'Marketplace',
  'Titulo',
  'Preco',
  'Estoque_Atual',
  'Variacao_Estoque',
  'Vendas_na_Hora',
  'Vendas_Acumuladas_Dia',
  'Full',
  'Catalogo',
  'Nota',
  'Posicao_Ranking',
  'Qtd_Fotos',
  'Categoria',
  'Vendas_30d',
  'Tipo_Anuncio',
  'Frete_Gratis',
  'Parcelamento',
  'Vendedor',
];

const HEADERS_LOJAS_MONITORADAS = [
  'Usuario',
  'Nome_Loja',
  'Marketplace',
  'URL_Loja',
  'Ativo',
  'Tipo_Loja',
];

const HEADERS_CATALOGO_LOJAS = [
  'Usuario',
  'Data_Hora',
  'Tipo',
  'Nome_Loja',
  'ID_Anuncio',
  'Titulo',
  'Preco',
  'Estoque',
  'Vendas_Periodo',
  'Full',
  'Catalogo',
  'Nota',
  'Tendencia',
  'Escalabilidade',
  'URL_Produto',
  'Qtd_Fotos',
  'Conta_ID',
  'Seller_SKU',
  'Original_Price',
  'Preco_Promocional',
  'Promocao_Status',
  'Promocao_Nome',
  'Desconto_Pct',
  'SKU_UpSeller',
  'Custo_Medio',
  'Margem_Pct',
  'Lucro_Liquido',
  'Thumbnail',
];

const HEADERS_HISTORICO_RESUMO = [
  'Usuario',
  'Data_Hora',
  'Total_Vendas_Hoje',
  'Faturamento_Hoje',
  'Anuncio_Vencedor',
  'Qtd_Conformes_100',
  'Qtd_Para_Melhorar',
  'Top_Concorrente',
  'Detalhes_JSON',
];

const HEADERS_VARREDURA_MERCADO = [
  'Usuario',
  'Data_Hora',
  'Termo_ou_Grupo',
  'Marketplace',
  'Preco_Min',
  'Preco_Med',
  'Preco_Max',
  'Total_Anuncios_Analisados',
  'Qtd_Lojas_Catalogo',
  'Pct_Catalogo',
  'Lojas_Preco_Min',
  'Lojas_Preco_Med',
  'Lojas_Preco_Max',
  'Campeao_Geral_JSON',
];

const HEADERS_ANUNCIOS_SALVOS = [
  'Usuario',
  'Data',
  'Produto',
  'Titulo_Escolhido',
  'Descricao_Pronta',
  'Nota_Comparacao',
  'Pontuacao_SEO_Qualidade',
];

const HEADERS_CONFIG_NOTIFICACOES = [
  'Usuario',
  'Ativo_Geral',
  'Telegram_Chat_ID',
  'Alerta_Estoque_Baixo',
  'Limite_Estoque',
  'Alerta_Promocao',
  'Alerta_Venda_Pico',
  'Limite_Venda_Hora',
  'Alerta_Catalogo_Full',
  'Webhook_URL',
  'Meta_Lucro_Tipo',
  'Meta_Lucro_Valor',
  'Meta_Lucro_Atualizado',
];

const HEADERS_HISTORICO_NOTIFICACOES = [
  'Usuario',
  'Data_Hora',
  'Tipo_Alerta',
  'Concorrente',
  'Produto',
  'Mensagem',
  'Lida',
];

const HEADERS_ESTOQUE_CUSTOS = [
  'Usuario',
  'Conta_ID',
  'SKU',
  'Titulo',
  'Categoria',
  'Marketplace',
  'Estoque_Atual',
  'Custo_Compra',
  'Status_Custo',
  'Peso_Kg',
  'Imposto_Pct',
  'Preco_Atual',
  'URL',
  'Imagem',
  'Atualizado_Em',
];

const HEADERS_CHAT_HISTORICO = ['Usuario', 'Data_Hora', 'Autor', 'Mensagem'];

const HEADERS_DESEMPENHO_ML = [
  'Usuario',
  'ID_Anuncio',
  'Anuncio',
  'Status_Atual',
  'Variacao',
  'SKU',
  'Qualidade_Anuncio',
  'Visitas_Unicas',
  'Quantidade_Vendas',
  'Unidades_Vendidas',
  'Vendas_Brutas_BRL',
  'Participacao_Pct',
  'Conversao_Pct',
  'Total_Opinioes',
  'Opinioes_Ruins',
  'Opinioes_Boas',
  'Categoria',
  'Logistica',
  'Atualizado_Em',
];

const HEADERS_MAPA_SKUS_UPSELLER = [
  'Usuario',
  'SKU',
  'Mapeado_SKU_Anuncio',
  'Variante',
  'ID_Anuncio',
  'ID_Variante',
  'Nome_da_Loja',
  'Marketplace',
  'Atualizado',
  'Atualizado_Em',
];

const HEADERS_SKU_MAP_RELATIONSHIP = [
  'Usuario',
  'Conta_ID',
  'MLB_ID',
  'SKU_UpSeller',
  'Titulo_ML',
  'Titulo_UpSeller',
  'Tipo_Vinculo',
  'Atualizado_Em',
];

const HEADERS_CONTAS_CONECTADAS = [
  'Usuario',
  'Conta_ID',
  'Nome_Conta',
  'Marketplace',
  'Seller_ID',
  'Status',
  'Atualizado_Em',
  'Modo_Conexao',
  'Ultima_Sincronizacao',
  'Qtd_Anuncios',
];

const HEADERS_TOKENS_OAUTH_CIFRADOS = [
  'Usuario',
  'Conta_ID',
  'Seller_ID',
  'Payload_Cifrado',
  'Atualizado_Em',
];

const HEADERS_CHANGELOG_ANUNCIOS = [
  'Usuario',
  'Conta_ID',
  'Data_Hora',
  'ID_Anuncio',
  'Seller_ID',
  'Seller_SKU',
  'Origem_Dados',
  'Campo_Alterado',
  'Valor_Anterior',
  'Valor_Novo',
  'Titulo_Atual',
  'Detalhes_JSON',
];

const HEADERS_ROAS_ITENS = [
  'Usuario',
  'Conta_ID',
  'Item_ID',
  'SKU',
  'Titulo',
  'Thumbnail',
  'URL',
  'Preco',
  'Custo_Real',
  'Tarifa_ML',
  'Frete',
  'Imposto_Pct',
  'Lucro_Liquido',
  'Margem_Liquida_Real',
  'ROAS_Objetivo',
  'ACOS_Maximo',
  'Orcamento_Diario_Sugerido',
  'Status',
  'Atualizado_Em',
];

const TAB_CACHE_METRICAS_ML = 'Cache_Metricas_ML';
const HEADERS_CACHE_METRICAS_ML = [
  'Usuario',
  'Conta_ID',
  'Seller_ID',
  'Data_Hora',
  'Timestamp_Ms',
  'Payload_JSON',
];

const HEADERS_GASTOS_OPERACIONAIS = [
  'ID',
  'Usuario',
  'Conta_ID',
  'Tipo_Gasto',
  'Valor_Mensal',
  'Data_Criacao',
];


const HEADERS_CONFIGURACAO = [
  'Usuario',
  'Tipo',
  'Grupo_Produto',
  'Marketplace',
  'URL',
  'Meu_Custo',
  'Imposto_Pct',
  'Comissao_Pct',
  'Taxa_Fixa',
  'Frete_Estimado',
  'Conta_ID',
];

const HEADERS_HISTORICO_HORA_EXTENDED = [
  ...HEADERS_HISTORICO_HORA,
  'Conta_ID',
  'Origem_Dados',
  'Seller_SKU',
  'Status_Anuncio',
  'Logistica_Detalhes',
  'Sale_Format',
  'Units_Per_Pack',
  'Peso_Kg',
  'Dimensoes_Cm',
  'Catalog_Product_ID',
];

interface AuthenticatedUser {
  usuario: string;
  nomeExibicao: string;
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

interface RawCandidateItem {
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
  vendasReais?: number;
  preco: number;
  nota: number;
  avaliacoes: number;
  vendasEstimadas: number;
  visitasEstimadas?: number;
  full: boolean;
  catalogo: boolean;
  qtdFotos?: number;
  fonte: string;
}

interface ServiceAccountInfo {
  client_email: string;
  private_key: string;
}

let cachedGoogleToken: { token: string; expiresAtMs: number } | null = null;
let cachedSpreadsheetId: { key: string; id: string } | null = null;

function getBrasiliaDateParts(): {
  dateTimeBr: string;
  isoDateBr: string;
  hourKeyBr: string;
} {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(
    fmt.formatToParts(now).map((p) => [p.type, p.value])
  );
  const year = parts.year || '2026';
  const month = parts.month || '01';
  const day = parts.day || '01';
  const hour = parts.hour === '24' ? '00' : parts.hour || '00';
  const minute = parts.minute || '00';
  const second = parts.second || '00';
  return {
    dateTimeBr: `${year}-${month}-${day} ${hour}:${minute}:${second}`,
    isoDateBr: `${year}-${month}-${day}`,
    hourKeyBr: `${year}-${month}-${day} ${hour}`,
  };
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function timingSafeTextEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Digest(a), sha256Digest(b));
}

function signAuthToken(user: AuthenticatedUser): string {
  const payload = {
    usuario: user.usuario,
    nomeExibicao: user.nomeExibicao,
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyAuthToken(token: string): AuthenticatedUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!timingSafeTextEqual(sig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as { usuario?: string; nomeExibicao?: string; exp?: number };
    if (
      !decoded.usuario ||
      typeof decoded.exp !== 'number' ||
      decoded.exp < Date.now()
    ) {
      return null;
    }
    return {
      usuario: decoded.usuario,
      nomeExibicao: decoded.nomeExibicao || decoded.usuario,
    };
  } catch {
    return null;
  }
}

function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Autenticação obrigatória. Faça login com seu Usuário e Senha.',
    });
    return;
  }
  const token = authHeader.slice(7).trim();
  const user = verifyAuthToken(token);
  if (!user) {
    res.status(401).json({
      error: 'Sessão expirada ou inválida. Faça login novamente.',
    });
    return;
  }
  req.authUser = user;
  next();
}

function signIntegrationToken(user: AuthenticatedUser): {
  token: string;
  expiresAt: string;
} {
  const expiresMs = Date.now() + 30 * 24 * 60 * 60 * 1000;
  const payload = {
    usuario: user.usuario,
    nomeExibicao: user.nomeExibicao,
    scope: 'extensao',
    jti: crypto.randomBytes(12).toString('hex'),
    iat: Date.now(),
    exp: expiresMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return {
    token: `${encoded}.${sig}`,
    expiresAt: new Date(expiresMs).toISOString(),
  };
}

function verifyIntegrationToken(token: string): AuthenticatedUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!timingSafeTextEqual(sig, expectedSig)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as {
      usuario?: string;
      nomeExibicao?: string;
      scope?: string;
      exp?: number;
    };
    if (
      !decoded.usuario ||
      decoded.scope !== 'extensao' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp < Date.now()
    ) {
      return null;
    }
    return {
      usuario: decoded.usuario,
      nomeExibicao: decoded.nomeExibicao || decoded.usuario,
    };
  } catch {
    return null;
  }
}

function extractRequestAuthToken(req: Request): string {
  const authHeader = String(req.headers.authorization || '').trim();
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  const integrationHeader = String(
    req.headers['x-integration-token'] ||
      req.headers['x-auth-token'] ||
      req.headers['x-token'] ||
      ''
  ).trim();
  if (integrationHeader) return integrationHeader;
  if (typeof req.query?.token === 'string' && req.query.token.trim()) {
    return req.query.token.trim();
  }
  if (req.body && typeof req.body === 'object') {
    const b = req.body as Record<string, unknown>;
    if (typeof b.token === 'string' && b.token.trim()) {
      return b.token.trim();
    }
    if (typeof b.integration_token === 'string' && b.integration_token.trim()) {
      return b.integration_token.trim();
    }
    if (typeof b.integrationToken === 'string' && b.integrationToken.trim()) {
      return b.integrationToken.trim();
    }
  }
  return '';
}

function requireIntegrationAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractRequestAuthToken(req);
  if (!token) {
    res.status(401).json({
      error:
        'Token de integração obrigatório (Authorization: Bearer <token> ou X-Integration-Token).',
    });
    return;
  }
  const user = verifyIntegrationToken(token) || verifyAuthToken(token);
  if (!user) {
    res.status(401).json({
      error:
        'Token de integração inválido ou expirado. Gere um novo token no painel.',
    });
    return;
  }
  req.authUser = user;
  next();
}

function requireAuthOrIntegrationToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractRequestAuthToken(req);
  if (!token) {
    res.status(401).json({
      error: 'Autenticação obrigatória (sessão ou token de integração).',
    });
    return;
  }
  const user = verifyIntegrationToken(token) || verifyAuthToken(token);
  if (!user) {
    res.status(401).json({
      error: 'Credencial inválida ou expirada.',
    });
    return;
  }
  req.authUser = user;
  next();
}

function loadServiceAccountFromEnv(): ServiceAccountInfo | null {
  const raw = (process.env.GCP_SERVICE_ACCOUNT_JSON || '').trim();
  if (!raw || raw === 'MY_GCP_SERVICE_ACCOUNT_JSON') return null;

  let jsonText = raw;
  if (!raw.startsWith('{')) {
    try {
      jsonText = Buffer.from(raw, 'base64').toString('utf8');
    } catch {
      return null;
    }
  }
  try {
    const parsed = JSON.parse(jsonText) as {
      client_email?: string;
      private_key?: string;
    };
    if (!parsed.client_email || !parsed.private_key) return null;
    return {
      client_email: parsed.client_email,
      private_key: parsed.private_key.replace(/\\n/g, '\n'),
    };
  } catch {
    return null;
  }
}

async function getGoogleAccessToken(): Promise<string> {
  if (cachedGoogleToken && cachedGoogleToken.expiresAtMs > Date.now() + 60_000) {
    return cachedGoogleToken.token;
  }

  const sa = loadServiceAccountFromEnv();
  if (!sa) {
    throw new Error(
      'GCP_SERVICE_ACCOUNT_JSON não configurado em Settings > Secrets.'
    );
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const header = Buffer.from(
    JSON.stringify({ alg: 'RS256', typ: 'JWT' })
  ).toString('base64url');
  const claim = Buffer.from(
    JSON.stringify({
      iss: sa.client_email,
      scope:
        'https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.readonly',
      aud: 'https://oauth2.googleapis.com/token',
      exp: nowSec + 3600,
      iat: nowSec,
    })
  ).toString('base64url');

  const unsignedJwt = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsignedJwt);
  const signature = signer.sign(sa.private_key, 'base64url');
  const assertion = `${unsignedJwt}.${signature}`;

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  if (!resp.ok) {
    const errTxt = await resp.text();
    throw new Error(`Falha OAuth Google Sheets (${resp.status}): ${errTxt}`);
  }

  const data = (await resp.json()) as {
    access_token?: string;
    expires_in?: number;
  };
  if (!data.access_token) {
    throw new Error('Token Google OAuth não retornado.');
  }

  cachedGoogleToken = {
    token: data.access_token,
    expiresAtMs: Date.now() + Number(data.expires_in || 3600) * 1000,
  };
  return data.access_token;
}

async function resolveSpreadsheetId(accessToken: string): Promise<string> {
  const rawSheet = (process.env.SHEET_NAME || '').trim();
  if (!rawSheet || rawSheet === 'MY_SHEET_NAME') {
    throw new Error('SHEET_NAME não configurado em Settings > Secrets.');
  }

  if (cachedSpreadsheetId && cachedSpreadsheetId.key === rawSheet) {
    return cachedSpreadsheetId.id;
  }

  const urlMatch = rawSheet.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch) {
    cachedSpreadsheetId = { key: rawSheet, id: urlMatch[1] };
    return urlMatch[1];
  }

  if (/^[a-zA-Z0-9-_]{25,}$/.test(rawSheet) && !rawSheet.includes(' ')) {
    const directCheck = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(rawSheet)}?fields=spreadsheetId`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (directCheck.ok) {
      cachedSpreadsheetId = { key: rawSheet, id: rawSheet };
      return rawSheet;
    }
  }

  const escapedTitle = rawSheet.replace(/'/g, "\\'");
  const q = `name='${escapedTitle}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`;
  const driveUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
    q
  )}&fields=files(id,name)&pageSize=5`;
  const driveResp = await fetch(driveUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!driveResp.ok) {
    throw new Error(`Erro ao localizar planilha "${rawSheet}" no Google Drive.`);
  }
  const driveData = (await driveResp.json()) as {
    files?: Array<{ id?: string; name?: string }>;
  };
  const foundId = driveData.files?.[0]?.id;
  if (!foundId) {
    throw new Error(
      `Planilha "${rawSheet}" não encontrada ou não compartilhada com a Service Account.`
    );
  }
  cachedSpreadsheetId = { key: rawSheet, id: foundId };
  return foundId;
}

const SHEETS_READ_CACHE_TTL_MS = 5 * 60 * 1000;
const SHEETS_READ_CACHE = new Map<
  string,
  {
    cachedAtMs: number;
    expiresAtMs: number;
    records: Array<Record<string, string>>;
  }
>();
const ENSURED_SHEET_TABS_CACHE = new Set<string>();

const ML_ENDPOINT_CACHE_TTL_MS = 5 * 60 * 1000;
const ML_5MIN_RESPONSE_CACHE = new Map<
  string,
  { cachedAtMs: number; expiresAtMs: number; payload: unknown }
>();

function buildSheetsCacheKey(spreadsheetId: string, tabName: string): string {
  return `${spreadsheetId.trim()}::${tabName.trim().toLowerCase()}`;
}

function invalidateSheetTabCache(spreadsheetId: string, tabName?: string): void {
  const sidPrefix = `${spreadsheetId.trim()}::`;
  if (tabName) {
    SHEETS_READ_CACHE.delete(buildSheetsCacheKey(spreadsheetId, tabName));
    return;
  }
  for (const k of SHEETS_READ_CACHE.keys()) {
    if (k.startsWith(sidPrefix)) {
      SHEETS_READ_CACHE.delete(k);
    }
  }
}

function getCachedMlPayload<T>(key: string): T | null {
  const hit = ML_5MIN_RESPONSE_CACHE.get(key);
  if (!hit) return null;
  if (Date.now() >= hit.expiresAtMs) {
    ML_5MIN_RESPONSE_CACHE.delete(key);
    return null;
  }
  return hit.payload as T;
}

function setCachedMlPayload(key: string, payload: unknown): void {
  const now = Date.now();
  ML_5MIN_RESPONSE_CACHE.set(key, {
    cachedAtMs: now,
    expiresAtMs: now + ML_ENDPOINT_CACHE_TTL_MS,
    payload,
  });
}

function invalidateUserMlResponseCaches(usuario: string): void {
  const userNorm = usuario.trim().toLowerCase();
  for (const k of ML_5MIN_RESPONSE_CACHE.keys()) {
    if (k.startsWith(`${userNorm}::`)) {
      ML_5MIN_RESPONSE_CACHE.delete(k);
    }
  }
}

async function ensureSheetTab(
  accessToken: string,
  spreadsheetId: string,
  tabName: string,
  headers: string[]
): Promise<void> {
  const tabKey = buildSheetsCacheKey(spreadsheetId, tabName);
  if (ENSURED_SHEET_TABS_CACHE.has(tabKey)) return;

  const metaResp = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=sheets.properties.title`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!metaResp.ok) return;

  const meta = (await metaResp.json()) as {
    sheets?: Array<{ properties?: { title?: string } }>;
  };
  const exists = (meta.sheets || []).some(
    (s) => s.properties?.title === tabName
  );
  if (exists) {
    ENSURED_SHEET_TABS_CACHE.add(tabKey);
    return;
  }

  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            addSheet: {
              properties: {
                title: tabName,
                gridProperties: { rowCount: 1000, columnCount: Math.max(headers.length, 15) },
              },
            },
          },
        ],
      }),
    }
  );

  if (headers.length > 0) {
    await appendSheetRows(accessToken, spreadsheetId, tabName, [headers]);
  }
  ENSURED_SHEET_TABS_CACHE.add(tabKey);
  invalidateSheetTabCache(spreadsheetId, tabName);
}

function columnIndexToA1(colNumber: number): string {
  let n = Math.max(1, Math.round(colNumber));
  let col = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    n = Math.floor((n - 1) / 26);
  }
  return col;
}

function alignRecordToHeaders(
  headers: string[],
  record: Record<string, string | number>
): Array<string | number> {
  const lookup = new Map<string, string | number>();
  for (const [k, v] of Object.entries(record)) {
    lookup.set(k.trim().toLowerCase(), v);
  }
  return headers.map((h) => {
    const key = String(h || '').trim().toLowerCase();
    return lookup.has(key) ? lookup.get(key)! : '';
  });
}

async function readSheetTabRecords(
  accessToken: string,
  spreadsheetId: string,
  tabName: string,
  defaultHeaders: string[] = [],
  options?: { bypassCache?: boolean }
): Promise<Array<Record<string, string>>> {
  const cacheKey = buildSheetsCacheKey(spreadsheetId, tabName);
  if (!options?.bypassCache) {
    const cached = SHEETS_READ_CACHE.get(cacheKey);
    if (cached && Date.now() < cached.expiresAtMs) {
      return cached.records.map((r) => ({ ...r }));
    }
  }

  if (defaultHeaders.length > 0) {
    await ensureSheetTab(accessToken, spreadsheetId, tabName, defaultHeaders);
  }

  const range = encodeURIComponent(`${tabName}!A1:AZ5000`);
  const resp = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${range}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!resp.ok) {
    return [];
  }
  const data = (await resp.json()) as { values?: string[][] };
  const rows = data.values || [];
  if (rows.length < 2) {
    SHEETS_READ_CACHE.set(cacheKey, {
      cachedAtMs: Date.now(),
      expiresAtMs: Date.now() + SHEETS_READ_CACHE_TTL_MS,
      records: [],
    });
    return [];
  }

  const headers = rows[0].map((h) => String(h || '').trim());
  const records: Array<Record<string, string>> = [];
  rows.slice(1).forEach((row, idx) => {
    if (!row.some((c) => String(c || '').trim() !== '')) return;
    const item: Record<string, string> = {
      __sheetRow: String(idx + 2),
    };
    headers.forEach((h, colIdx) => {
      if (h) {
        item[h] = String(row[colIdx] ?? '').trim();
      }
    });
    records.push(item);
  });

  const nowMs = Date.now();
  SHEETS_READ_CACHE.set(cacheKey, {
    cachedAtMs: nowMs,
    expiresAtMs: nowMs + SHEETS_READ_CACHE_TTL_MS,
    records,
  });
  return records.map((r) => ({ ...r }));
}

async function appendSheetRows(
  accessToken: string,
  spreadsheetId: string,
  tabName: string,
  rows: Array<Array<string | number>>
): Promise<void> {
  if (rows.length === 0) return;
  const range = encodeURIComponent(`${tabName}!A1`);
  const resp = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: rows }),
    }
  );
  if (!resp.ok) {
    const errTxt = await resp.text();
    throw new Error(`Erro ao gravar na aba ${tabName}: ${errTxt}`);
  }
  invalidateSheetTabCache(spreadsheetId, tabName);
}

async function updateSheetRowValues(
  accessToken: string,
  spreadsheetId: string,
  tabName: string,
  rowNumber: number,
  values: Array<string | number>
): Promise<void> {
  const endCol = columnIndexToA1(Math.max(1, values.length));
  const range = encodeURIComponent(`${tabName}!A${rowNumber}:${endCol}${rowNumber}`);
  const resp = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${range}?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [values] }),
    }
  );
  if (!resp.ok) {
    const errTxt = await resp.text();
    throw new Error(`Erro ao atualizar linha ${rowNumber} em ${tabName}: ${errTxt}`);
  }
  invalidateSheetTabCache(spreadsheetId, tabName);
}

async function deleteSheetRowByNumber(
  accessToken: string,
  spreadsheetId: string,
  tabName: string,
  rowNumber: number
): Promise<void> {
  if (rowNumber < 2) {
    throw new Error('Linha inválida para exclusão.');
  }
  const metaResp = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=sheets.properties(sheetId,title)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!metaResp.ok) {
    throw new Error(`Não foi possível consultar propriedades da aba ${tabName}.`);
  }
  const meta = (await metaResp.json()) as {
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  };
  const targetSheet = (meta.sheets || []).find(
    (s) => s.properties?.title === tabName
  );
  const sheetId = targetSheet?.properties?.sheetId;
  if (typeof sheetId !== 'number') {
    throw new Error(`Aba ${tabName} não encontrada para exclusão.`);
  }

  const batchResp = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: rowNumber - 1,
                endIndex: rowNumber,
              },
            },
          },
        ],
      }),
    }
  );
  if (!batchResp.ok) {
    const errTxt = await batchResp.text();
    throw new Error(`Erro ao excluir linha ${rowNumber} em ${tabName}: ${errTxt}`);
  }
  invalidateSheetTabCache(spreadsheetId, tabName);
}

async function deleteSheetRowsDescending(
  accessToken: string,
  spreadsheetId: string,
  tabName: string,
  rowNumbers: number[]
): Promise<number> {
  const validDesc = Array.from(
    new Set(rowNumbers.filter((n) => Number.isInteger(n) && n >= 2))
  ).sort((a, b) => b - a);
  if (validDesc.length === 0) return 0;

  const metaResp = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=sheets.properties(sheetId,title)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!metaResp.ok) {
    throw new Error(`Não foi possível consultar propriedades da aba ${tabName}.`);
  }
  const meta = (await metaResp.json()) as {
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  };
  const targetSheet = (meta.sheets || []).find(
    (s) => s.properties?.title === tabName
  );
  const sheetId = targetSheet?.properties?.sheetId;
  if (typeof sheetId !== 'number') {
    throw new Error(`Aba ${tabName} não encontrada para exclusão.`);
  }

  for (let i = 0; i < validDesc.length; i += 100) {
    const chunk = validDesc.slice(i, i + 100);
    const batchResp = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: chunk.map((rowNumber) => ({
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: rowNumber - 1,
                endIndex: rowNumber,
              },
            },
          })),
        }),
      }
    );
    if (!batchResp.ok) {
      const errTxt = await batchResp.text();
      throw new Error(`Erro ao limpar linhas em ${tabName}: ${errTxt}`);
    }
  }
  invalidateSheetTabCache(spreadsheetId, tabName);
  return validDesc.length;
}

function parseSheetNum(value: unknown, fallback = 0): number {
  return parseFlexibleNumberBr(value, fallback);
}

function isFlagSim(value: unknown): boolean {
  const norm = String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  return norm === 'sim' || norm === 'true' || norm === '1' || norm === 'yes';
}

function normalizeMarketplaceName(raw: string, url: string): MarketplaceName {
  const fromUrl = detectBrazilMarketplaceFromUrl(url);
  if (fromUrl) return fromUrl;
  const lower = raw.toLowerCase();
  if (lower.includes('shopee')) return 'Shopee';
  if (lower.includes('magalu') || lower.includes('magazine')) return 'Magalu';
  return 'Mercado Livre';
}

function buildUserWorkspaceModels(params: {
  usuario: string;
  configRows: Array<Record<string, string>>;
  historyRows: Array<Record<string, string>>;
  catalogoRows: Array<Record<string, string>>;
  inventoryItems?: InventoryCostItem[];
  upsellerSkuMap?: UpsellerSkuMapRow[];
  skuMapRelationships?: SkuMapRelationshipRecord[];
}): {
  listings: MonitoredListing[];
  storeCompetitors: RankingSeedCompetitor[];
  favorites: FavoriteListingRecord[];
  catalogAudits: CatalogAuditBreakdown[];
} {
  const {
    usuario,
    configRows,
    historyRows,
    catalogoRows,
    inventoryItems = [],
    upsellerSkuMap = [],
    skuMapRelationships = [],
  } = params;
  const userNorm = usuario.trim().toLowerCase();
  const { isoDateBr } = getBrasiliaDateParts();

  const userConfig = configRows.filter(
    (r) => String(r.Usuario || '').trim().toLowerCase() === userNorm
  );
  const userHistory = historyRows
    .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
    .sort((a, b) => String(a.Data_Hora || '').localeCompare(String(b.Data_Hora || '')));

  // Determina a data de referência (hoje em Brasília, ou último dia registrado se ainda não houve coleta hoje)
  const historyDays = userHistory
    .map((r) => String(r.Data_Hora || '').slice(0, 10))
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
  const targetDay = historyDays.includes(isoDateBr)
    ? isoDateBr
    : historyDays[historyDays.length - 1] || isoDateBr;

  const listings: MonitoredListing[] = userConfig.map((cfg, idx) => {
    const tipoRaw = String(cfg.Tipo || '').trim().toLowerCase();
    const tipo: 'Meu Anuncio' | 'Concorrente' =
      tipoRaw === 'concorrente' ? 'Concorrente' : 'Meu Anuncio';
    const grupoProduto = String(cfg.Grupo_Produto || '').trim() || `Grupo ${idx + 1}`;
    const url = String(cfg.URL || '').trim();
    const marketplace = normalizeMarketplaceName(
      String(cfg.Marketplace || ''),
      url
    );

    const cfgConta = String(cfg.Conta_ID || cfg.conta_id || '').trim().toLowerCase();
    const matchingHistory = userHistory.filter((h) => {
      const hGrupo = String(h.Grupo_Produto || '').trim().toLowerCase();
      const hTipo = String(h.Tipo || '').trim().toLowerCase();
      const hMkt = String(h.Marketplace || '').trim().toLowerCase();
      const hConta = String(h.Conta_ID || h.conta_id || '').trim().toLowerCase();
      return (
        hGrupo === grupoProduto.toLowerCase() &&
        (tipo === 'Concorrente'
          ? hTipo === 'concorrente'
          : hTipo !== 'concorrente') &&
        (!hMkt || hMkt === marketplace.toLowerCase()) &&
        (!cfgConta || !hConta || hConta === cfgConta)
      );
    });

    const latest = matchingHistory[matchingHistory.length - 1];
    const dayRows = matchingHistory.filter(
      (h) => String(h.Data_Hora || '').slice(0, 10) === targetDay
    );

    const vendasPorHora = Array(24).fill(0) as number[];
    let peakHour = '—';
    let peakSales = -1;
    let vendasHoje = 0;

    for (const row of dayRows) {
      const qty = Math.max(0, Math.round(parseSheetNum(row.Vendas_na_Hora, 0)));
      const dtStr = String(row.Data_Hora || '');
      const hrMatch = dtStr.match(/\b(\d{2}):/);
      const hour = hrMatch ? Math.min(23, Math.max(0, Number(hrMatch[1]))) : 0;
      vendasPorHora[hour] = (vendasPorHora[hour] || 0) + qty;
      vendasHoje += qty;
      if (vendasPorHora[hour] > peakSales && vendasPorHora[hour] > 0) {
        peakSales = vendasPorHora[hour];
        peakHour = `${String(hour).padStart(2, '0')}h`;
      }
    }

    const latestVendasAcum = Math.max(
      0,
      Math.round(parseSheetNum(latest?.Vendas_Acumuladas_Dia, 0))
    );
    const vendas30dRaw = Math.max(
      0,
      Math.round(parseSheetNum(latest?.Vendas_30d, 0))
    );
    const effectiveVendasHoje =
      vendasHoje > 0
        ? vendasHoje
        : latestVendasAcum > 0
          ? latestVendasAcum
          : vendas30dRaw > 0
            ? Math.max(1, Math.round(vendas30dRaw / 30))
            : 0;

    return {
      id: `cfg-${idx}-${Buffer.from(url || grupoProduto).toString('base64url').slice(0, 10)}`,
      tipo,
      grupoProduto,
      marketplace,
      url,
      titulo: String(latest?.Titulo || '').trim() || `${grupoProduto} — ${marketplace}`,
      preco: Number(parseSheetNum(latest?.Preco, 0).toFixed(2)),
      estoqueAtual: Math.max(0, Math.round(parseSheetNum(latest?.Estoque_Atual, 0))),
      vendasHoje: effectiveVendasHoje,
      horarioPico: peakHour,
      full: latest ? isFlagSim(latest.Full) : false,
      catalogo: latest ? isFlagSim(latest.Catalogo) : false,
      nota: Number(parseSheetNum(latest?.Nota, 0).toFixed(1)),
      meuCusto: Number(parseSheetNum(cfg.Meu_Custo, 0).toFixed(2)),
      impostoPct: Number(parseSheetNum(cfg.Imposto_Pct, 0).toFixed(2)),
      comissaoPct: Number(parseSheetNum(cfg.Comissao_Pct, 0).toFixed(2)),
      taxaFixa: Number(parseSheetNum(cfg.Taxa_Fixa, 0).toFixed(2)),
      freteEstimado: Number(parseSheetNum(cfg.Frete_Estimado, 0).toFixed(2)),
      vendasPorHora,
      sheetRow: Number(cfg.__sheetRow) || undefined,
      qtdFotos: Math.max(1, Math.round(parseSheetNum(latest?.Qtd_Fotos, 4))),
      categoria: String(latest?.Categoria || '').trim() || undefined,
      vendas30d:
        vendas30dRaw > 0
          ? vendas30dRaw
          : effectiveVendasHoje > 0
            ? effectiveVendasHoje * 30
            : 0,
      tipoAnuncio:
        String(latest?.Tipo_Anuncio || '').trim().toLowerCase() === 'premium'
          ? 'Premium'
          : String(latest?.Tipo_Anuncio || '').trim().toLowerCase().includes('cl')
            ? 'Clássico'
            : undefined,
      freteGratis: latest?.Frete_Gratis ? isFlagSim(latest.Frete_Gratis) : undefined,
      parcelamento: String(latest?.Parcelamento || '').trim() || undefined,
      vendedor: String(latest?.Vendedor || '').trim() || undefined,
      contaId: String(cfg.Conta_ID || cfg.conta_id || '').trim() || undefined,
      origemTabela: 'config',
    };
  });

  // Consolida Catalogo_Lojas para Concorrentes, Auditorias de Catálogo e Favoritos
  const userCatalog = catalogoRows
    .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
    .sort((a, b) => String(a.Data_Hora || '').localeCompare(String(b.Data_Hora || '')));

  const catalogByItem = new Map<
    string,
    { latest: Record<string, string>; series: number[] }
  >();
  const favoritesMap = new Map<string, FavoriteListingRecord>();
  const storeBatches = new Map<
    string,
    {
      storeName: string;
      tipoLoja: 'Minha Loja' | 'Concorrente';
      marketplace: MarketplaceName;
      latestDataHora: string;
      rows: Map<string, Record<string, string>>;
    }
  >();

  for (const row of userCatalog) {
    const tipoLower = String(row.Tipo || '').trim().toLowerCase();
    const url = String(row.URL_Produto || '').trim();

    if (tipoLower === 'favorito') {
      const normUrl = normalizeFavoriteListingUrl(url || String(row.Titulo || ''));
      if (!normUrl) continue;
      const mp = normalizeMarketplaceName('', url);
      favoritesMap.set(normUrl, {
        id: String(row.ID_Anuncio || `fav-${row.__sheetRow || normUrl}`).trim(),
        titulo: String(row.Titulo || '').trim() || 'Anúncio Favoritado',
        url,
        marketplace: mp,
        vendedor: String(row.Nome_Loja || `${mp} Brasil`).trim(),
        preco: Number(parseSheetNum(row.Preco, 0).toFixed(2)),
        qtdFotos: Math.max(1, Math.round(parseSheetNum(row.Qtd_Fotos, 1))),
        nota: Number(parseSheetNum(row.Nota, 0).toFixed(1)),
        full: isFlagSim(row.Full),
        catalogo: isFlagSim(row.Catalogo),
        dataHora: String(row.Data_Hora || '').trim(),
        sheetRow: Number(row.__sheetRow) || undefined,
      });
      continue;
    }

    const storeName = String(row.Nome_Loja || 'Loja Monitorada').trim();
    const tipoLoja: 'Minha Loja' | 'Concorrente' =
      tipoLower === 'minha loja' || tipoLower === 'meu catalogo' || tipoLower === 'meu anuncio'
        ? 'Minha Loja'
        : 'Concorrente';
    const storeKey = `${tipoLoja}::${storeName.toLowerCase()}`;
    const itemIdKey = String(row.ID_Anuncio || row.URL_Produto || row.Titulo || '').trim();
    if (itemIdKey) {
      const batch = storeBatches.get(storeKey) ?? {
        storeName,
        tipoLoja,
        marketplace: normalizeMarketplaceName('', url),
        latestDataHora: String(row.Data_Hora || '').trim(),
        rows: new Map<string, Record<string, string>>(),
      };
      batch.latestDataHora = String(row.Data_Hora || batch.latestDataHora).trim();
      batch.rows.set(itemIdKey, row);
      storeBatches.set(storeKey, batch);
    }

    if (tipoLower !== 'concorrente') continue;
    const key = `${storeName}::${String(
      row.ID_Anuncio || row.Titulo || ''
    ).trim()}`;
    const existing = catalogByItem.get(key) ?? { latest: row, series: [] };
    existing.latest = row;
    existing.series.push(
      Math.max(0, Math.round(parseSheetNum(row.Vendas_Periodo, 0)))
    );
    catalogByItem.set(key, existing);
  }

  const storeCompetitors: RankingSeedCompetitor[] = [];
  let cIdx = 0;
  for (const [, bundle] of catalogByItem.entries()) {
    const r = bundle.latest;
    const url = String(r.URL_Produto || '').trim();
    const spark = bundle.series.slice(-6);
    storeCompetitors.push({
      id: `cat-${cIdx++}-${String(r.ID_Anuncio || cIdx)}`,
      lojaConcorrente: String(r.Nome_Loja || 'Loja Concorrente').trim(),
      marketplace: normalizeMarketplaceName('', url),
      titulo: String(r.Titulo || '').trim(),
      url,
      preco: Number(parseSheetNum(r.Preco, 0).toFixed(2)),
      estoqueAtual: Math.max(0, Math.round(parseSheetNum(r.Estoque, 0))),
      vendasPeriodo: Math.max(0, Math.round(parseSheetNum(r.Vendas_Periodo, 0))),
      full: isFlagSim(r.Full),
      catalogo: isFlagSim(r.Catalogo),
      nota: Number(parseSheetNum(r.Nota, 0).toFixed(1)),
      qtdFotos: Math.max(1, Math.round(parseSheetNum(r.Qtd_Fotos, 1))),
      sparklineSeries: spark.length > 0 ? spark : [0],
    });
  }
  storeCompetitors.sort(
    (a, b) =>
      b.vendasPeriodo - a.vendasPeriodo ||
      inferListingTrend(b.sparklineSeries).localeCompare(
        inferListingTrend(a.sparklineSeries)
      )
  );

  const catalogAudits: CatalogAuditBreakdown[] = [];
  for (const batch of storeBatches.values()) {
    const rawItems = Array.from(batch.rows.values()).map((r) => ({
      idAnuncio: String(r.ID_Anuncio || '').trim(),
      titulo: String(r.Titulo || '').trim(),
      preco: parseSheetNum(r.Preco, 0),
      estoque: parseSheetNum(r.Estoque, 0),
      vendasPeriodo: parseSheetNum(r.Vendas_Periodo, 0),
      full: isFlagSim(r.Full),
      catalogo: isFlagSim(r.Catalogo),
      nota: parseSheetNum(r.Nota, 0),
      qtdFotos: Math.max(1, Math.round(parseSheetNum(r.Qtd_Fotos, 1))),
      tendencia: String(r.Tendencia || 'Estável').trim(),
      escalabilidade: String(r.Escalabilidade || 'Média').trim(),
      url: String(r.URL_Produto || '').trim(),
    }));
    if (rawItems.length > 0) {
      catalogAudits.push(
        buildCatalogAuditBreakdown({
          storeName: batch.storeName,
          tipoLoja: batch.tipoLoja,
          marketplace: batch.marketplace,
          storeUrl: rawItems[0]?.url || '',
          dataHora: batch.latestDataHora,
          rawItems,
        })
      );
    }
  }

  // Inclui anúncios reais da própria loja sincronizados em Catalogo_Lojas (OAuth / Extensão) na lista gerenciável
  const existingConfigUrls = new Set(
    listings.map((l) => normalizeFavoriteListingUrl(l.url)).filter(Boolean)
  );
  const existingConfigMlbs = new Set(
    listings.map((l) => extractMlbItemIdFromUrl(l.url)).filter(Boolean)
  );

  for (const batch of storeBatches.values()) {
    if (batch.tipoLoja !== 'Minha Loja') continue;
    for (const row of batch.rows.values()) {
      const url = String(row.URL_Produto || '').trim();
      const normUrl = normalizeFavoriteListingUrl(url);
      const idAnuncio = String(row.ID_Anuncio || '').trim();
      const mlbFromUrl = extractMlbItemIdFromUrl(url) || idAnuncio.toUpperCase();
      const preco = Number(parseSheetNum(row.Preco, 0).toFixed(2));
      const originalPriceRaw = Number(parseSheetNum(row.Original_Price, 0).toFixed(2));
      const precoPromoRaw = Number(parseSheetNum(row.Preco_Promocional, 0).toFixed(2));
      const promocaoStatus = String(row.Promocao_Status || '').trim() || undefined;
      const promocaoNome = String(row.Promocao_Nome || '').trim() || undefined;
      const descontoPct = Number(parseSheetNum(row.Desconto_Pct, 0).toFixed(1));
      const sellerSku = String(row.Seller_SKU || '').trim() || undefined;
      const contaId = String(row.Conta_ID || '').trim() || undefined;

      // Se já existir na aba Configuracao, enriquece o anúncio existente com metadados de promoção e Conta_ID
      const existingMatch = listings.find(
        (l) =>
          (normUrl && normalizeFavoriteListingUrl(l.url) === normUrl) ||
          (mlbFromUrl && extractMlbItemIdFromUrl(l.url) === mlbFromUrl)
      );
      if (existingMatch) {
        if (contaId && !existingMatch.contaId) existingMatch.contaId = contaId;
        if (sellerSku && !existingMatch.sellerSku) existingMatch.sellerSku = sellerSku;
        if (originalPriceRaw > 0) existingMatch.originalPrice = originalPriceRaw;
        if (precoPromoRaw > 0) existingMatch.precoPromocional = precoPromoRaw;
        if (promocaoStatus) existingMatch.promocaoStatus = promocaoStatus;
        if (promocaoNome) existingMatch.promocaoNome = promocaoNome;
        if (descontoPct > 0) existingMatch.descontoPct = descontoPct;
        continue;
      }
      if (normUrl && existingConfigUrls.has(normUrl)) continue;
      if (mlbFromUrl && existingConfigMlbs.has(mlbFromUrl)) continue;

      const titulo = String(row.Titulo || '').trim() || idAnuncio || 'Anúncio da Loja';
      const skuOrId = sellerSku || idAnuncio || titulo.slice(0, 42);
      const isCatalog = isFlagSim(row.Catalogo);
      const isFull = isFlagSim(row.Full);

      listings.push({
        id: `cat-own-${idAnuncio || row.__sheetRow || listings.length + 1}`,
        tipo: 'Meu Anuncio',
        grupoProduto: skuOrId,
        sellerSku,
        contaId,
        marketplace: normalizeMarketplaceName('', url) || 'Mercado Livre',
        url,
        titulo,
        preco,
        originalPrice: originalPriceRaw > 0 ? originalPriceRaw : undefined,
        precoPromocional: precoPromoRaw > 0 ? precoPromoRaw : undefined,
        promocaoStatus,
        promocaoNome,
        descontoPct: descontoPct > 0 ? descontoPct : undefined,
        estoqueAtual: Math.max(0, Math.round(parseSheetNum(row.Estoque, 0))),
        // Nunca usar sold_quantity como vendas de hoje ou 30d
        vendasHoje: 0,
        horarioPico: '—',
        full: isFull,
        catalogo: isCatalog,
        nota: Number(parseSheetNum(row.Nota, 4.8).toFixed(1)),
        meuCusto: 0,
        impostoPct: 6,
        comissaoPct: isCatalog ? 14 : 12,
        taxaFixa: preco > 0 && preco < 79 ? 6 : 0,
        freteEstimado: preco >= 79 ? 18.5 : 0,
        vendasPorHora: Array(24).fill(0),
        sheetRow: Number(row.__sheetRow) || undefined,
        qtdFotos: Math.max(1, Math.round(parseSheetNum(row.Qtd_Fotos, 1))),
        vendedor: String(row.Nome_Loja || batch.storeName || '').trim() || undefined,
        origemTabela: 'catalogo_loja',
      });
    }
  }

  // Cruza SELLER_SKU / MLB / Mapa UpSeller com Estoque_Custos; sem custo > 0 => margem_real: null, status_custo: 'Sem Custo'
  const resolvedListings = listings.map((l) => {
    if (l.tipo !== 'Meu Anuncio') return l;
    const itemId =
      extractMlbItemIdFromUrl(l.url) ||
      normalizeMlAdId(l.id.replace(/^cat-own-/i, '')) ||
      undefined;
    const econ = resolveListingRealCostEconomics({
      precoVenda: l.preco,
      sellerSku: l.sellerSku || l.grupoProduto,
      itemId,
      contaId: l.contaId,
      titulo: l.titulo,
      listingTypeId: l.tipoAnuncio === 'Premium' ? 'gold_pro' : undefined,
      catalogListing: l.catalogo,
      comissaoPctOverride: l.comissaoPct > 0 ? l.comissaoPct : undefined,
      impostoPctOverride: l.impostoPct > 0 ? l.impostoPct : undefined,
      taxaFixaOverride: l.taxaFixa,
      freteOverride: l.freteEstimado,
      directCostOverride: l.meuCusto > 0 ? l.meuCusto : undefined,
      inventoryItems,
      upsellerSkuMap,
      skuMapRelationships,
    });
    return {
      ...l,
      meuCusto: econ.custo_real ?? 0,
      impostoPct: econ.impostoPct,
      comissaoPct: econ.comissaoPct,
      taxaFixa: econ.taxaFixa,
      freteEstimado: econ.freteEstimado,
      custo_real: econ.custo_real,
      margem_real: econ.margem_real,
      lucro_liquido: econ.lucro_liquido,
      status_custo: econ.status_custo,
      acos_ideal: econ.acos_ideal,
      roas_objetivo: econ.roas_objetivo,
      mappedSku: econ.matchedSku || l.sellerSku || undefined,
    };
  });

  return {
    listings: resolvedListings,
    storeCompetitors,
    favorites: Array.from(favoritesMap.values()).reverse(),
    catalogAudits,
  };
}

function getServerGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableGeminiError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toUpperCase();
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('500') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('INTERNAL') ||
    msg.includes('OVERLOADED') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('NOT_FOUND') ||
    msg.includes('MODEL_NOT_FOUND') ||
    msg.includes('404') ||
    msg.includes('TIMEOUT') ||
    msg.includes('DEADLINE_EXCEEDED')
  );
}

async function generateGeminiContentWithCascade(
  ai: GoogleGenAI,
  params: {
    contents: string;
    systemInstruction: string;
    responseMimeType?: string;
  }
) {
  const { contents, systemInstruction, responseMimeType } = params;
  const config = {
    systemInstruction,
    ...(responseMimeType ? { responseMimeType } : {}),
  };

  try {
    const response = await ai.models.generateContent({
      model: PRIMARY_GEMINI_MODEL,
      contents,
      config,
    });
    return { response, modelUsed: PRIMARY_GEMINI_MODEL };
  } catch (primaryErr) {
    if (!isRetryableGeminiError(primaryErr)) {
      throw primaryErr;
    }
    await sleepMs(1200);
    try {
      const response = await ai.models.generateContent({
        model: FALLBACK_GEMINI_MODEL,
        contents,
        config,
      });
      return { response, modelUsed: FALLBACK_GEMINI_MODEL };
    } catch (fallbackErr) {
      if (!isRetryableGeminiError(fallbackErr)) {
        throw fallbackErr;
      }
      await sleepMs(1500);
      const response = await ai.models.generateContent({
        model: FALLBACK_GEMINI_MODEL,
        contents,
        config,
      });
      return { response, modelUsed: FALLBACK_GEMINI_MODEL };
    }
  }
}

function parsePriceNumber(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? Number(value.toFixed(2)) : 0;
  }
  const raw = String(value ?? '').trim();
  if (!raw) return 0;
  const cleaned = raw.replace(/R\$/gi, '').replace(/[^\d.,]/g, '');
  if (!cleaned) return 0;
  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed > 0 ? Number(parsed.toFixed(2)) : 0;
}

function normalizeUrlKey(url: string): string {
  try {
    const parsed = new URL(url);
    const cleanPath = parsed.pathname.toLowerCase().replace(/\/+$/, '');
    const keyword =
      parsed.searchParams.get('keyword') ||
      parsed.searchParams.get('q') ||
      '';
    const searchSuffix =
      keyword && (cleanPath === '/search' || cleanPath === '/busca')
        ? `?keyword=${encodeURIComponent(keyword.trim().toLowerCase())}`
        : '';
    return `${parsed.hostname.toLowerCase()}${cleanPath}${searchSuffix}`;
  } catch {
    return url.trim().toLowerCase();
  }
}

function normalizeTitleKey(title: string, marketplace: string): string {
  return `${marketplace}:${title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()}`;
}

// Buscas públicas em marketplaces brasileiros usam coleta direta Node.js (.com.br) + Gemini (gemini-3.5-flash-lite -> gemini-flash-latest)

const BROWSER_SCRAPE_HEADERS: Record<string, string> = {
  ...BRAZIL_HTTP_HEADERS,
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Cache-Control': 'no-cache',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
};

function isAdTrackingMarketplaceUrl(rawUrl: string): boolean {
  const s = String(rawUrl || '').toLowerCase();
  return (
    s.includes('/mclics/') ||
    /\/\/click\d*\./i.test(s) ||
    s.includes('/count/') ||
    s.includes('doubleclick')
  );
}

function extractLiteralAnchorUrlsFromHtml(
  html: string,
  baseOrigin?: string
): Map<string, string> {
  const map = new Map<string, string>();
  const matches = html.matchAll(
    /<a\b[^>]*\bhref\s*=\s*["']([^"'#]+)(?:#[^"']*)?["']/gi
  );
  for (const m of matches) {
    let href = String(m[1] || '').replace(/&amp;/gi, '&').trim();
    if (!href || href.startsWith('javascript:') || href.startsWith('mailto:')) {
      continue;
    }
    if (href.startsWith('/') && baseOrigin) {
      href = `${baseOrigin.replace(/\/+$/, '')}${href}`;
    }
    if (!/^https?:\/\//i.test(href)) continue;
    if (isAdTrackingMarketplaceUrl(href)) continue;
    if (!isAllowedBrazilMarketplaceUrl(href)) continue;
    const key = normalizeUrlKey(href);
    if (!map.has(key)) {
      map.set(key, href);
    }
  }
  return map;
}

function parseJsonLdProductsFromHtml(
  html: string,
  defaultMarketplace: 'Mercado Livre' | 'Shopee' | 'Magalu',
  literalAnchorMap?: Map<string, string>
): RawCandidateItem[] {
  const items: RawCandidateItem[] = [];
  const ldMatches = html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  );
  for (const m of ldMatches) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const queue: unknown[] = Array.isArray(parsed) ? [...parsed] : [parsed];
      while (queue.length > 0 && items.length < 35) {
        const node = queue.shift();
        if (!node || typeof node !== 'object') continue;
        const obj = node as Record<string, unknown>;
        if (Array.isArray(obj.itemListElement)) {
          for (const el of obj.itemListElement) {
            if (el && typeof el === 'object') {
              const elObj = el as Record<string, unknown>;
              queue.push(elObj.item || elObj);
            }
          }
        }
        const typeVal = String(obj['@type'] || '');
        if (!/Product/i.test(typeVal)) continue;

        const titulo = String(obj.name || '').trim();
        const offers = obj.offers as
          | Record<string, unknown>
          | Array<Record<string, unknown>>
          | undefined;
        const firstOffer = Array.isArray(offers) ? offers[0] : offers;
        const rawUrl = String(firstOffer?.url || obj.url || '').trim();
        const preco = parsePriceNumber(firstOffer?.price ?? firstOffer?.lowPrice);
        if (!titulo || preco <= 0 || !isAllowedBrazilMarketplaceUrl(rawUrl)) continue;

        const detectedMp = detectBrazilMarketplaceFromUrl(rawUrl) || defaultMarketplace;
        const mp: 'Mercado Livre' | 'Shopee' | 'Magalu' =
          detectedMp === 'Shopee'
            ? 'Shopee'
            : detectedMp === 'Magalu'
              ? 'Magalu'
              : 'Mercado Livre';
        const literalAnchorUrl = literalAnchorMap?.get(normalizeUrlKey(rawUrl));
        const safeUrl =
          literalAnchorUrl || buildOfficialBrazilSearchUrl(titulo, mp);

        const imgs = obj.image;
        const qtdFotos = Array.isArray(imgs) ? Math.min(20, imgs.length) : imgs ? 1 : 4;
        const agg = obj.aggregateRating as Record<string, unknown> | undefined;
        const nota = agg ? parsePriceNumber(agg.ratingValue) : 0;
        const avaliacoes = agg ? Math.max(0, Math.round(Number(agg.reviewCount) || 0)) : 0;

        items.push({
          titulo,
          vendedor: `${mp} Brasil`,
          marketplace: mp,
          url: safeUrl,
          preco,
          nota: nota > 0 && nota <= 5 ? nota : 0,
          avaliacoes,
          vendasEstimadas: avaliacoes,
          full: /full|magalu/i.test(String(obj.description || '')),
          catalogo: /\/p\/mlb/i.test(safeUrl),
          qtdFotos,
          fonte: `${mp} JSON-LD (.com.br)`,
        });
      }
    } catch {
      // Ignora blocos JSON-LD malformados
    }
  }
  return items;
}

function formatMlSellerReputationLabel(
  sellerObj: Record<string, unknown> | undefined
): {
  label: string;
  color: 'green' | 'light_green' | 'yellow' | 'orange' | 'red' | 'neutral';
} {
  if (!sellerObj) {
    return { label: 'Reputação não informada', color: 'neutral' };
  }
  const rep =
    sellerObj.seller_reputation && typeof sellerObj.seller_reputation === 'object'
      ? (sellerObj.seller_reputation as Record<string, unknown>)
      : undefined;
  if (!rep) {
    return { label: 'Reputação padrão ML', color: 'neutral' };
  }

  const power = String(rep.power_seller_status || '').trim().toLowerCase();
  const levelId = String(rep.level_id || '').trim().toLowerCase();
  const tx =
    rep.transactions && typeof rep.transactions === 'object'
      ? (rep.transactions as Record<string, unknown>)
      : undefined;
  const ratings =
    tx?.ratings && typeof tx.ratings === 'object'
      ? (tx.ratings as Record<string, unknown>)
      : undefined;
  const positivePct =
    ratings && Number.isFinite(Number(ratings.positive))
      ? Math.round(Number(ratings.positive) * 100)
      : 0;
  const completed = Math.max(0, Math.round(Number(tx?.completed) || 0));

  let base = 'Reputação ativa';
  let color: 'green' | 'light_green' | 'yellow' | 'orange' | 'red' | 'neutral' =
    'neutral';
  if (power === 'platinum') {
    base = 'MercadoLíder Platinum';
    color = 'green';
  } else if (power === 'gold') {
    base = 'MercadoLíder Gold';
    color = 'green';
  } else if (power === 'silver') {
    base = 'MercadoLíder';
    color = 'green';
  } else if (levelId === '5_green') {
    base = 'Verde (5/5)';
    color = 'green';
  } else if (levelId === '4_light_green') {
    base = 'Verde Claro (4/5)';
    color = 'light_green';
  } else if (levelId === '3_yellow') {
    base = 'Amarela (3/5)';
    color = 'yellow';
  } else if (levelId === '2_orange') {
    base = 'Laranja (2/5)';
    color = 'orange';
  } else if (levelId === '1_red') {
    base = 'Vermelha (1/5)';
    color = 'red';
  }

  const details: string[] = [];
  if (positivePct > 0) details.push(`${positivePct}% pos.`);
  if (completed > 0) details.push(`${completed.toLocaleString('pt-BR')} vendas`);
  return {
    label: details.length > 0 ? `${base} · ${details.join(' · ')}` : base,
    color,
  };
}

async function fetchMercadoLivreOfficialSearchApi(
  query: string,
  limit = 45,
  oauthAccessToken?: string
): Promise<{ items: RawCandidateItem[]; ok: boolean; status?: number }> {
  const cleanQuery = query.trim();
  if (cleanQuery.length < 2) return { items: [], ok: false };

  const cappedLimit = Math.min(50, Math.max(15, Math.round(limit)));
  const apiUrl = `https://api.mercadolibre.com/sites/MLB/search?q=${encodeURIComponent(
    cleanQuery
  )}&limit=${cappedLimit}`;

  const tryFetchSearch = async (withBearer: boolean): Promise<globalThis.Response | null> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const headers: Record<string, string> = {
        Accept: 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      };
      if (withBearer && oauthAccessToken) {
        headers.Authorization = `Bearer ${oauthAccessToken}`;
      }
      return await fetch(apiUrl, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  let resp = await tryFetchSearch(Boolean(oauthAccessToken));
  if ((!resp || resp.status === 401 || resp.status === 403) && oauthAccessToken) {
    resp = await tryFetchSearch(false);
  }
  if (!resp || !resp.ok) {
    return { items: [], ok: false, status: resp?.status };
  }

  const json = (await resp.json().catch(() => null)) as Record<string, unknown> | null;
  const results = Array.isArray(json?.results)
    ? (json.results as Array<Record<string, unknown>>)
    : [];
  if (results.length === 0) {
    return { items: [], ok: true, status: resp.status };
  }

  const items: RawCandidateItem[] = [];
  for (const r of results) {
    if (items.length >= cappedLimit) break;
    const itemId = String(r.id || '').trim().toUpperCase();
    const titulo = String(r.title || '').trim();
    const preco = Number(r.price) || 0;
    if (!titulo || preco <= 0) continue;

    let rawPermalink = String(r.permalink || '').trim();
    if (rawPermalink.startsWith('http://')) {
      rawPermalink = `https://${rawPermalink.slice(7)}`;
    }
    rawPermalink = rawPermalink.split('#')[0].trim();

    if (
      (!rawPermalink ||
        isAdTrackingMarketplaceUrl(rawPermalink) ||
        !isStrictlyDirectProductPermalink(rawPermalink)) &&
      /^MLB\d{6,14}$/i.test(itemId)
    ) {
      rawPermalink = `https://produto.mercadolivre.com.br/MLB-${itemId.slice(3)}`;
    }

    if (
      !rawPermalink ||
      !isAllowedBrazilMarketplaceUrl(rawPermalink) ||
      !isStrictlyDirectProductPermalink(rawPermalink)
    ) {
      continue;
    }

    let foto = String(r.thumbnail || r.secure_thumbnail || '').trim();
    if (foto.startsWith('http://')) {
      foto = `https://${foto.slice(7)}`;
    }
    if (!/^https:\/\//i.test(foto)) {
      foto = '';
    }

    const shipping =
      r.shipping && typeof r.shipping === 'object'
        ? (r.shipping as Record<string, unknown>)
        : undefined;
    const full = String(shipping?.logistic_type || '').toLowerCase() === 'fulfillment';
    const freteGratis = Boolean(shipping?.free_shipping);
    const catalogo = Boolean(r.catalog_listing);

    const seller =
      r.seller && typeof r.seller === 'object'
        ? (r.seller as Record<string, unknown>)
        : undefined;
    const officialStore = String(r.official_store_name || '').trim();
    const sellerNick = String(seller?.nickname || '').trim();
    const vendedor =
      officialStore ||
      sellerNick ||
      (seller?.id ? `Loja ML #${seller.id}` : 'Vendedor Mercado Livre');
    const repInfo = formatMlSellerReputationLabel(seller);

    const soldQty = Math.max(0, Math.round(Number(r.sold_quantity) || 0));
    const revObj =
      r.reviews && typeof r.reviews === 'object'
        ? (r.reviews as Record<string, unknown>)
        : undefined;
    const notaRaw = Number(revObj?.rating_average);
    const nota =
      Number.isFinite(notaRaw) && notaRaw > 0 && notaRaw <= 5
        ? Number(notaRaw.toFixed(1))
        : 0;
    const avaliacoes = Math.max(0, Math.round(Number(revObj?.total) || 0));

    items.push({
      titulo,
      vendedor,
      marketplace: 'Mercado Livre',
      url: rawPermalink,
      permalink: rawPermalink,
      foto: foto || undefined,
      mlItemId: /^MLB\d+$/i.test(itemId) ? itemId : undefined,
      reputacaoVendedor: repInfo.label,
      reputacaoCor: repInfo.color,
      freteGratis,
      vendasReais: soldQty > 0 ? soldQty : undefined,
      preco,
      nota,
      avaliacoes,
      vendasEstimadas: soldQty,
      full,
      catalogo,
      qtdFotos: foto ? 6 : 4,
      fonte: 'Mercado Livre API Oficial (/sites/MLB/search)',
    });
  }

  return { items, ok: true, status: resp.status };
}

async function fetchMercadoLivrePublicHtml(
  query: string,
  limit = 40
): Promise<RawCandidateItem[]> {
  const slug = query
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const webUrl = `https://lista.mercadolivre.com.br/${encodeURIComponent(slug || 'oferta')}`;
  if (!isAllowedBrazilMarketplaceUrl(webUrl)) return [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const resp = await fetch(webUrl, {
      method: 'GET',
      headers: {
        ...BROWSER_SCRAPE_HEADERS,
        Referer: 'https://www.mercadolivre.com.br/',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!resp.ok || !isAllowedBrazilMarketplaceUrl(resp.url || webUrl)) {
      return [];
    }

    const html = await resp.text();
    const literalAnchorMap = extractLiteralAnchorUrlsFromHtml(
      html,
      'https://www.mercadolivre.com.br'
    );
    const items: RawCandidateItem[] = [];

    const cardBlocks = html.split(/class="[^"]*(?:ui-search-layout__item|poly-card)[^"]*"/i).slice(1);
    for (const block of cardBlocks) {
      if (items.length >= limit) break;
      const snippet = block.slice(0, 6000);
      const linkMatch = snippet.match(
        /href="(https:\/\/(?:produto|www|articulo)\.mercadolivre\.com\.br\/[^"#?]+(?:\?[^"]*)?)"/i
      );
      if (!linkMatch) continue;
      const rawUrl = linkMatch[1].replace(/&amp;/gi, '&').split('#')[0].trim();
      if (isAdTrackingMarketplaceUrl(rawUrl)) continue;
      if (!matchesRadarPlatformUrl(rawUrl, 'mercadolivre')) continue;
      if (!isDirectMarketplaceListingUrl(rawUrl)) continue;

      const titleMatch =
        snippet.match(/class="[^"]*poly-component__title[^"]*"[^>]*>([\s\S]*?)<\/a>/i) ||
        snippet.match(/class="[^"]*ui-search-item__title[^"]*"[^>]*>([\s\S]*?)<\/h\d>/i) ||
        snippet.match(/<a[^>]+href="https:\/\/(?:produto|www)\.mercadolivre\.com\.br\/[^"]+"[^>]*>([\s\S]*?)<\/a>/i);
      const rawTitle = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
      if (!rawTitle || rawTitle.length < 8) continue;

      const fracMatch = snippet.match(/andes-money-amount__fraction[^>]*>([\d.]+)</i);
      const centsMatch = snippet.match(/andes-money-amount__cents[^>]*>(\d{2})</i);
      const preco = fracMatch
        ? parsePriceNumber(`${fracMatch[1]},${centsMatch?.[1] || '00'}`)
        : 0;
      if (preco <= 0) continue;

      const full = /fulfillment|poly-component__shipped-from|enviado pelo full/i.test(snippet);
      const freteGratis = /frete gr[aá]tis/i.test(snippet);
      const catalogo = /\/p\/mlb/i.test(rawUrl);
      const ratingMatch = snippet.match(/poly-reviews__rating[^>]*>(\d[.,]\d)</i) || snippet.match(/(\d[.,]\d)\s*(?:de 5|\(\d+\))/);
      const nota = ratingMatch ? parsePriceNumber(ratingMatch[1]) : 0;
      const revMatch = snippet.match(/poly-reviews__total[^>]*>\(?([\d.]+)\)?/i);
      const avaliacoes = revMatch ? Math.max(0, parseInt(revMatch[1].replace(/\./g, ''), 10) || 0) : 0;
      const imgMatches = snippet.match(/<(?:img|source)\b[^>]*(?:src|data-src|srcset)=/gi);
      const qtdFotos = imgMatches ? Math.min(12, Math.max(1, imgMatches.length)) : 4;
      const thumbMatch = snippet.match(
        /<img\b[^>]+(?:data-src|src)=["'](https:\/\/[^"'\s]+mlstatic\.com[^"'\s]+)["']/i
      );
      const foto = thumbMatch ? thumbMatch[1].replace(/^http:\/\//i, 'https://') : undefined;
      const sellerMatch = snippet.match(/poly-component__seller[^>]*>([\s\S]*?)<\/span>/i);
      const vendedor = sellerMatch
        ? sellerMatch[1].replace(/<[^>]+>/g, ' ').replace(/^por\s+/i, '').replace(/\s+/g, ' ').trim()
        : 'Mercado Livre Brasil';
      const mlbExtracted = extractMlbItemIdFromUrl(rawUrl) || undefined;

      items.push({
        titulo: rawTitle,
        vendedor: vendedor || 'Mercado Livre Brasil',
        marketplace: 'Mercado Livre',
        url: rawUrl,
        permalink: rawUrl,
        foto,
        mlItemId: mlbExtracted,
        freteGratis,
        preco,
        nota: nota > 0 && nota <= 5 ? nota : 0,
        avaliacoes,
        vendasEstimadas: avaliacoes,
        full,
        catalogo,
        qtdFotos,
        fonte: 'ML HTML Direto (.com.br)',
      });
    }

    if (items.length < 8) {
      for (const pre of parsePreloadedStateProducts(html, literalAnchorMap)) {
        if (items.length >= limit) break;
        if (!isDirectMarketplaceListingUrl(pre.url)) continue;
        items.push({
          titulo: pre.titulo,
          vendedor: 'Mercado Livre Brasil',
          marketplace: 'Mercado Livre',
          url: pre.url,
          permalink: pre.url,
          mlItemId: extractMlbItemIdFromUrl(pre.url) || undefined,
          preco: pre.preco,
          nota: pre.nota,
          avaliacoes: pre.vendasPeriodo,
          vendasEstimadas: pre.vendasPeriodo,
          full: pre.full,
          catalogo: pre.catalogo,
          qtdFotos: pre.qtdFotos,
          fonte: 'ML SSR Preloaded (.com.br)',
        });
      }
    }

    if (items.length === 0) {
      items.push(
        ...parseJsonLdProductsFromHtml(html, 'Mercado Livre', literalAnchorMap).filter(
          (p) => isDirectMarketplaceListingUrl(p.url)
        )
      );
    }

    return items.slice(0, limit);
  } catch {
    return [];
  }
}

async function fetchMagaluPublicHtml(
  query: string,
  limit = 30
): Promise<RawCandidateItem[]> {
  const cleanQ = query.trim().replace(/\s+/g, '+');
  const webUrl = `https://www.magazineluiza.com.br/busca/${encodeURIComponent(cleanQ)}/`;
  if (!isAllowedBrazilMarketplaceUrl(webUrl)) return [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const resp = await fetch(webUrl, {
      method: 'GET',
      headers: {
        ...BROWSER_SCRAPE_HEADERS,
        Referer: 'https://www.magazineluiza.com.br/',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!resp.ok || !isAllowedBrazilMarketplaceUrl(resp.url || webUrl)) {
      return [];
    }

    const html = await resp.text();
    const literalAnchorMap = extractLiteralAnchorUrlsFromHtml(
      html,
      'https://www.magazineluiza.com.br'
    );
    const items: RawCandidateItem[] = [];

    const nextDataMatch = html.match(
      /<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i
    );
    if (nextDataMatch) {
      try {
        const nextJson = JSON.parse(nextDataMatch[1]) as Record<string, unknown>;
        const props = nextJson.props as Record<string, unknown> | undefined;
        const pageProps = props?.pageProps as Record<string, unknown> | undefined;
        const dataNode = pageProps?.data as Record<string, unknown> | undefined;
        const searchNode = dataNode?.search as Record<string, unknown> | undefined;
        const rawProducts = Array.isArray(searchNode?.products)
          ? searchNode.products
          : [];
        for (const p of rawProducts) {
          if (items.length >= limit) break;
          if (!p || typeof p !== 'object') continue;
          const obj = p as Record<string, unknown>;
          const titulo = String(obj.title || obj.name || '').trim();
          const priceObj = obj.price as Record<string, unknown> | undefined;
          const preco = parsePriceNumber(
            priceObj?.bestPrice ?? priceObj?.price ?? obj.bestPrice ?? obj.price
          );
          const relPath = String(obj.path || obj.url || '').trim();
          const candidateUrl = relPath.startsWith('http')
            ? relPath
            : relPath.startsWith('/')
              ? `https://www.magazineluiza.com.br${relPath}`
              : '';
          if (!titulo || preco <= 0 || !matchesRadarPlatformUrl(candidateUrl, 'magalu')) {
            continue;
          }
          const rawUrl =
            literalAnchorMap.get(normalizeUrlKey(candidateUrl)) ||
            buildOfficialBrazilSearchUrl(titulo, 'Magalu');
          const sellerObj = obj.seller as Record<string, unknown> | undefined;
          const vendedor = String(sellerObj?.description || sellerObj?.name || 'Magalu Brasil').trim();
          const ratingObj = obj.rating as Record<string, unknown> | undefined;
          const nota = parsePriceNumber(ratingObj?.score);
          const avaliacoes = Math.max(0, Math.round(Number(ratingObj?.count) || 0));
          const imgs = Array.isArray(obj.images) ? obj.images : [];
          items.push({
            titulo,
            vendedor: vendedor || 'Magalu Brasil',
            marketplace: 'Magalu',
            url: rawUrl,
            preco,
            nota: nota > 0 && nota <= 5 ? nota : 0,
            avaliacoes,
            vendasEstimadas: avaliacoes,
            full: Boolean(obj.isMagaluEntrega ?? /magalu/i.test(vendedor)),
            catalogo: true,
            qtdFotos: imgs.length > 0 ? Math.min(15, imgs.length) : 4,
            fonte: 'Magalu HTML Direto (.com.br)',
          });
        }
      } catch {
        // Ignora erro de parse do __NEXT_DATA__ e tenta JSON-LD
      }
    }

    if (items.length === 0) {
      items.push(...parseJsonLdProductsFromHtml(html, 'Magalu', literalAnchorMap));
    }

    return items.slice(0, limit);
  } catch {
    return [];
  }
}

async function fetchShopeePublicHtml(
  query: string,
  limit = 30
): Promise<RawCandidateItem[]> {
  const webUrl = `https://shopee.com.br/search?keyword=${encodeURIComponent(query.trim())}`;
  if (!isAllowedBrazilMarketplaceUrl(webUrl)) return [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const resp = await fetch(webUrl, {
      method: 'GET',
      headers: {
        ...BROWSER_SCRAPE_HEADERS,
        Referer: 'https://shopee.com.br/',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!resp.ok || !isAllowedBrazilMarketplaceUrl(resp.url || webUrl)) {
      return [];
    }

    const html = await resp.text();
    const literalAnchorMap = extractLiteralAnchorUrlsFromHtml(
      html,
      'https://shopee.com.br'
    );
    const items = parseJsonLdProductsFromHtml(html, 'Shopee', literalAnchorMap);
    return items.slice(0, limit);
  } catch {
    return [];
  }
}

function buildDeterministicBrazilBaselineItems(
  query: string,
  platform: RadarPlatformTab,
  desiredCount = 15
): RawCandidateItem[] {
  return buildMultiVariantBrazilMarketListings(query, platform, desiredCount);
}

function extractJsonArrayFromText(rawText: string): unknown[] {
  const parsed = extractJsonBlockFromText(rawText);
  if (Array.isArray(parsed)) return parsed;
  if (
    parsed &&
    typeof parsed === 'object' &&
    Array.isArray((parsed as { items?: unknown[] }).items)
  ) {
    return (parsed as { items: unknown[] }).items;
  }
  return [];
}

async function fetchGeminiBrazilMarketListings(
  query: string,
  platform: RadarPlatformTab,
  scrapedSeed: RawCandidateItem[] = [],
  targetCount = 24
): Promise<{
  items: RawCandidateItem[];
  modelUsed?: string;
  warning?: string;
}> {
  const ai = getServerGeminiClient();
  if (!ai) {
    return {
      items:
        scrapedSeed.length >= 10
          ? []
          : buildDeterministicBrazilBaselineItems(query, platform, 15),
      warning:
        'GEMINI_API_KEY não configurada no servidor; exibindo variação multi-ofertas calibrada para o Brasil (.com.br).',
    };
  }

  const tabMeta =
    RADAR_PLATFORM_TABS.find((t) => t.id === platform) || RADAR_PLATFORM_TABS[0];

  const scrapedUrlMap = new Map<string, string>();
  for (const s of scrapedSeed) {
    if (s.url && !/Gemini|Inteligência|Calibração/i.test(s.fonte || '')) {
      scrapedUrlMap.set(normalizeUrlKey(s.url), s.url);
    }
  }

  const scrapedContext =
    scrapedSeed.length > 0
      ? `DADOS REAIS COLETADOS DIRETAMENTE DO HTML (.com.br):\n${scrapedSeed
          .slice(0, 15)
          .map(
            (s, i) =>
              `${i + 1}. "${s.titulo}" | ${s.marketplace} | R$ ${s.preco.toFixed(2)} | Fotos: ${s.qtdFotos || 4} | Full: ${s.full ? 'Sim' : 'Não'} | Catálogo: ${s.catalogo ? 'Sim' : 'Não'} | URL literal: ${s.url}`
          )
          .join('\n')}`
      : 'Nota: A leitura direta da página foi bloqueada por anti-bot do marketplace; execute calibração estrita para o mercado brasileiro (pt-BR, preços reais em BRL R$ e domínios .com.br).';

  const prompt = `
Você é um analista sênior de inteligência competitiva de e-commerce brasileiro (100% pt-BR, moeda BRL R$).
Produto pesquisado: "${query}"
Marketplace(s) alvo: ${tabMeta.label} (${tabMeta.allowedDomains.join(', ')})

${scrapedContext}

TAREFA OBRIGATÓRIA:
1. Retorne entre 14 e ${targetCount} anúncios vencedores DISTINTOS e REALISTAS praticados no Brasil para "${query}" (variando kits, quantidades, embalagens, versões, nomes de lojas reais brasileiras e faixas de preços Mínimo, Médio e Máximo realmente diferentes entre si).
2. PROIBIDO retornar apenas 1 item genérico ou usar títulos como "Oferta Padrão" / "Produto Padrão".
3. COERÊNCIA ESTRITA: todos os títulos devem conter os termos essenciais de "${query}".
4. REGRA ABSOLUTA DE URL: PROIBIDO inventar IDs numéricos de URL (como MLB-123456789) ou links fictícios de produto. No campo "url", informe "" (string vazia) — ou apenas copie literalmente uma "URL literal" listada acima em DADOS REAIS COLETADOS DIRETAMENTE DO HTML (o servidor montará automaticamente a URL oficial de busca para os demais itens).
5. Responda EXCLUSIVAMENTE com um array JSON válido (sem markdown nem texto fora do JSON), onde cada item tem:
{
  "titulo": "Título real técnico e específico do anúncio em português do Brasil",
  "vendedor": "Nome da loja brasileira distinta",
  "marketplace": "Mercado Livre" | "Shopee" | "Magalu",
  "url": "",
  "preco": 49.90,
  "nota": 4.8,
  "avaliacoes": 85,
  "vendasEstimadas": 240,
  "visitasEstimadas": 6500,
  "full": true,
  "catalogo": false,
  "qtdFotos": 6
}
`.trim();

  try {
    const { response, modelUsed } = await generateGeminiContentWithCascade(ai, {
      contents: prompt,
      systemInstruction: BRAZIL_AI_SYSTEM_INSTRUCTION,
    });

    const rawArray = extractJsonArrayFromText(response.text || '');
    const items: RawCandidateItem[] = [];
    for (let idx = 0; idx < rawArray.length; idx++) {
      const entry = rawArray[idx];
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Record<string, unknown>;
      const titulo = String(obj.titulo || '').trim();
      const rawGeminiUrl = String(obj.url || '').trim();
      if (!titulo || /oferta padr[aã]o/i.test(titulo)) continue;

      const rawMp = String(obj.marketplace || '').toLowerCase();
      const resolvedMp: 'Mercado Livre' | 'Shopee' | 'Magalu' =
        platform === 'shopee'
          ? 'Shopee'
          : platform === 'magalu'
            ? 'Magalu'
            : platform === 'mercadolivre'
              ? 'Mercado Livre'
              : rawMp.includes('shopee')
                ? 'Shopee'
                : rawMp.includes('magalu')
                  ? 'Magalu'
                  : 'Mercado Livre';

      const literalScrapedUrl =
        rawGeminiUrl && matchesRadarPlatformUrl(rawGeminiUrl, platform)
          ? scrapedUrlMap.get(normalizeUrlKey(rawGeminiUrl))
          : undefined;
      const url = literalScrapedUrl || buildOfficialBrazilSearchUrl(titulo, resolvedMp);

      const detectedMpRaw = detectBrazilMarketplaceFromUrl(url) || resolvedMp;
      const detectedMp: 'Mercado Livre' | 'Shopee' | 'Magalu' =
        detectedMpRaw === 'Shopee'
          ? 'Shopee'
          : detectedMpRaw === 'Magalu'
            ? 'Magalu'
            : 'Mercado Livre';

      const preco = parsePriceNumber(obj.preco);
      if (preco <= 0) continue;

      const rawNota = Number(obj.nota);
      const nota =
        Number.isFinite(rawNota) && rawNota > 0 && rawNota <= 5
          ? Number(rawNota.toFixed(1))
          : 4.7;
      const avaliacoes = Math.max(4, Math.round(Number(obj.avaliacoes) || 12));
      const vendasEstimadas = Math.max(
        avaliacoes,
        Math.round(Number(obj.vendasEstimadas) || Math.max(25, avaliacoes * 3))
      );
      const fullFlag = Boolean(obj.full);
      const catalogoFlag = Boolean(obj.catalogo) || /\/p\/mlb/i.test(url);
      const rawVisits = Math.round(Number(obj.visitasEstimadas) || 0);
      const visitasEstimadas =
        rawVisits > vendasEstimadas * 5
          ? rawVisits
          : estimateListingMonthlyVisits(vendasEstimadas, fullFlag, catalogoFlag);
      const qtdFotosRaw = Math.round(Number(obj.qtdFotos) || 0);

      items.push({
        titulo,
        vendedor: String(obj.vendedor || `${detectedMp} Loja ${idx + 1}`).trim(),
        marketplace: detectedMp,
        url,
        preco,
        nota,
        avaliacoes,
        vendasEstimadas,
        visitasEstimadas,
        full: fullFlag,
        catalogo: catalogoFlag,
        qtdFotos: qtdFotosRaw > 0 ? Math.min(20, qtdFotosRaw) : 5,
        fonte: literalScrapedUrl
          ? `Coleta Direta HTML BR + ${modelUsed}`
          : `Gemini BR + Busca Oficial (${modelUsed})`,
      });
    }

    if (items.length < 8 && scrapedSeed.length < 8) {
      return {
        items: [
          ...items,
          ...buildDeterministicBrazilBaselineItems(query, platform, 15),
        ],
        modelUsed,
      };
    }

    return { items, modelUsed };
  } catch {
    return {
      items:
        scrapedSeed.length >= 10
          ? []
          : buildDeterministicBrazilBaselineItems(query, platform, 15),
      warning:
        'Oscilação momentânea da Gemini API; exibindo variação multi-ofertas Brasil (.com.br).',
    };
  }
}

async function handleLogin(req: Request, res: Response): Promise<void> {
  const body = (req.body || {}) as { usuario?: unknown; senha?: unknown };
  const usuarioInput = typeof body.usuario === 'string' ? body.usuario.trim() : '';
  const senhaInput = typeof body.senha === 'string' ? body.senha.trim() : '';

  if (!usuarioInput || !senhaInput) {
    res.status(400).json({
      error: 'Informe Usuário e Senha para acessar o painel.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const userRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_USUARIOS
    );

    const matched = userRows.find((row) => {
      const sheetUser = String(row.Usuario || '').trim();
      const sheetPass = String(row.Senha || '').trim();
      return (
        sheetUser.toLowerCase() === usuarioInput.toLowerCase() &&
        sheetPass !== '' &&
        timingSafeTextEqual(sheetPass, senhaInput)
      );
    });

    if (!matched) {
      res.status(401).json({
        error: 'Usuário ou senha inválidos na aba Usuarios do Google Sheets.',
      });
      return;
    }

    const user: AuthenticatedUser = {
      usuario: String(matched.Usuario || usuarioInput).trim(),
      nomeExibicao:
        String(matched.Nome_Exibicao || '').trim() ||
        String(matched.Usuario || usuarioInput).trim(),
    };
    const token = signAuthToken(user);

    res.status(200).json({ token, user });
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Falha ao validar credenciais no Google Sheets.';
    res.status(503).json({ error: message });
  }
}

async function handleGetWorkspace(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const saveSnapshotRequested = req.query.saveSnapshot === '1';

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);

    const [
      configRows,
      historyRows,
      catalogoRows,
      resumoRows,
      varreduraRows,
      estoqueRows,
      mlPerfRows,
      upsellerMapRows,
      skuMapRelRows,
      contasConectadasRows,
    ] = await Promise.all([
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CONFIGURACAO),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_HISTORICO_HORA),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        HEADERS_CATALOGO_LOJAS
      ),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_HISTORICO_RESUMO,
        HEADERS_HISTORICO_RESUMO
      ),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_VARREDURA_MERCADO,
        HEADERS_VARREDURA_MERCADO
      ),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        HEADERS_ESTOQUE_CUSTOS
      ),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_DESEMPENHO_ML,
        HEADERS_DESEMPENHO_ML
      ),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_MAPA_SKUS_UPSELLER,
        HEADERS_MAPA_SKUS_UPSELLER
      ),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_SKU_MAP_RELATIONSHIP,
        HEADERS_SKU_MAP_RELATIONSHIP
      ).catch(() => []),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_CONTAS_CONECTADAS,
        HEADERS_CONTAS_CONECTADAS
      ).catch(() => []),
    ]);

    const connectedAccounts = mapConnectedAccountsForUser(
      contasConectadasRows,
      user.usuario
    );
    const inventoryItems = mapInventorySheetRowsForUser(estoqueRows, user.usuario);
    const upsellerSkuMap = mapUpsellerSheetRowsForUser(upsellerMapRows, user.usuario);
    const skuMapRelationships = mapSkuMapRelationshipRowsForUser(
      skuMapRelRows,
      user.usuario
    );

    const {
      listings: rawListings,
      storeCompetitors,
      favorites,
      catalogAudits,
    } = buildUserWorkspaceModels({
      usuario: user.usuario,
      configRows,
      historyRows,
      catalogoRows,
      inventoryItems,
      upsellerSkuMap,
      skuMapRelationships,
    });

    const listings = enrichListingsWithMlRealMetrics(
      user.usuario,
      rawListings,
      connectedAccounts,
      inventoryItems,
      upsellerSkuMap,
      skuMapRelationships
    );

    const summary = buildExecutiveSummaryData(listings, storeCompetitors);
    const userNorm = user.usuario.toLowerCase();

    const summaryHistory: ExecutiveSummaryHistoryPoint[] = resumoRows
      .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
      .map((r) => ({
        usuario: String(r.Usuario || user.usuario).trim(),
        dataHora: String(r.Data_Hora || '').trim(),
        totalVendasHoje: Math.max(0, Math.round(parseSheetNum(r.Total_Vendas_Hoje, 0))),
        faturamentoHoje: Number(parseSheetNum(r.Faturamento_Hoje, 0).toFixed(2)),
        anuncioVencedor: String(r.Anuncio_Vencedor || '').trim(),
        qtdConformes100: Math.max(0, Math.round(parseSheetNum(r.Qtd_Conformes_100, 0))),
        qtdParaMelhorar: Math.max(0, Math.round(parseSheetNum(r.Qtd_Para_Melhorar, 0))),
        topConcorrente: String(r.Top_Concorrente || '').trim(),
        detalhesJson: String(r.Detalhes_JSON || '{}').trim(),
      }))
      .sort((a, b) => {
        const toKey = (s: string) => {
          const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?/);
          return m ? `${m[3]}${m[2]}${m[1]}${m[4] || '00'}${m[5] || '00'}` : s;
        };
        return toKey(a.dataHora).localeCompare(toKey(b.dataHora));
      });

    const { dateTimeBr, hourKeyBr } = getBrasiliaDateParts();
    const alreadySavedThisHour = summaryHistory.some((h) =>
      h.dataHora.startsWith(hourKeyBr)
    );

    if ((saveSnapshotRequested || (!alreadySavedThisHour && listings.length > 0)) && listings.length > 0) {
      const snap = buildExecutiveSummaryHistoryRecord(
        user.usuario,
        dateTimeBr,
        summary
      );
      await appendSheetRows(accessToken, spreadsheetId, TAB_HISTORICO_RESUMO, [
        [
          snap.usuario,
          snap.dataHora,
          snap.totalVendasHoje,
          snap.faturamentoHoje,
          snap.anuncioVencedor,
          snap.qtdConformes100,
          snap.qtdParaMelhorar,
          snap.topConcorrente,
          snap.detalhesJson,
        ],
      ]);
      summaryHistory.push(snap);
    }

    const marketSweeps: MarketSweepSummaryRow[] = varreduraRows
      .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
      .map((r) => ({
        sheetRow: Number(r.__sheetRow) || undefined,
        usuario: String(r.Usuario || user.usuario).trim(),
        dataHora: String(r.Data_Hora || '').trim(),
        termoOuGrupo: String(r.Termo_ou_Grupo || '').trim(),
        marketplace: String(r.Marketplace || '').trim(),
        precoMin: Number(parseSheetNum(r.Preco_Min, 0).toFixed(2)),
        precoMed: Number(parseSheetNum(r.Preco_Med, 0).toFixed(2)),
        precoMax: Number(parseSheetNum(r.Preco_Max, 0).toFixed(2)),
        totalAnunciosAnalisados: Math.max(
          0,
          Math.round(parseSheetNum(r.Total_Anuncios_Analisados, 0))
        ),
        qtdLojasCatalogo: Math.max(
          0,
          Math.round(parseSheetNum(r.Qtd_Lojas_Catalogo, 0))
        ),
        pctCatalogo: Number(parseSheetNum(r.Pct_Catalogo, 0).toFixed(1)),
        lojasPrecoMin: String(r.Lojas_Preco_Min || '').trim() || '—',
        lojasPrecoMed: String(r.Lojas_Preco_Med || '').trim() || '—',
        lojasPrecoMax: String(r.Lojas_Preco_Max || '').trim() || '—',
        campeaoGeralJson: String(r.Campeao_Geral_JSON || '{}').trim(),
      }));

    const mlPerformance = mapMlPerformanceSheetRowsForUser(mlPerfRows, user.usuario);

    res.status(200).json({
      user,
      listings,
      storeCompetitors,
      favorites,
      catalogAudits,
      inventoryItems,
      mlPerformance,
      upsellerSkuMap,
      connectedAccounts,
      summary,
      summaryHistory,
      marketSweeps,
      lastUpdatedBr: dateTimeBr,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao carregar dados reais do Google Sheets.',
    });
  }
}

async function handleCreateListing(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Partial<MonitoredListing> & {
    autoScrape?: boolean;
  };
  const rawGrupoProduto = String(body.grupoProduto || '').trim();
  const url = String(body.url || '').trim();
  const tipo = body.tipo === 'Concorrente' ? 'Concorrente' : 'Meu Anuncio';

  if (!isAllowedBrazilMarketplaceUrl(url)) {
    res.status(400).json({
      error:
        'URL bloqueada: use apenas domínios do Brasil (mercadolivre.com.br, shopee.com.br, magazineluiza.com.br).',
    });
    return;
  }

  const marketplace =
    detectBrazilMarketplaceFromUrl(url) ||
    (body.marketplace === 'Shopee' || body.marketplace === 'Magalu'
      ? body.marketplace
      : 'Mercado Livre');

  const shouldScrape =
    Boolean(body.autoScrape) ||
    tipo === 'Concorrente' ||
    !body.preco ||
    Number(body.preco) <= 0;
  const scraped = shouldScrape ? await scrapeBrazilListingDetails(url) : null;

  const tituloFinal =
    String(body.titulo || '').trim() ||
    scraped?.titulo ||
    extractProductSlugTitleFromUrl(url);
  const grupoProduto =
    rawGrupoProduto || tituloFinal.slice(0, 56).trim() || `${marketplace} Monitorado`;

  const precoFinal =
    Number(body.preco) > 0 ? Number(body.preco) : scraped?.preco || 0;
  const fullFinal =
    typeof body.full === 'boolean' ? body.full : Boolean(scraped?.full);
  const catalogoFinal =
    typeof body.catalogo === 'boolean'
      ? body.catalogo
      : Boolean(scraped?.catalogo);
  const estoqueFinal =
    Number(body.estoqueAtual) > 0
      ? Math.round(Number(body.estoqueAtual))
      : scraped?.estoqueEstimado || 15;
  const vendas30dFinal =
    Number(body.vendas30d) > 0
      ? Math.round(Number(body.vendas30d))
      : scraped?.vendasEstimadas || 0;
  const vendasHojeFinal =
    Number(body.vendasHoje) > 0
      ? Math.round(Number(body.vendasHoje))
      : vendas30dFinal > 0
        ? Math.max(1, Math.round(vendas30dFinal / 30))
        : 0;
  const fotosFinal =
    Number(body.qtdFotos) > 0 ? Math.round(Number(body.qtdFotos)) : scraped?.fotos || 4;
  const notaFinal =
    Number(body.nota) > 0 ? Number(body.nota) : scraped?.nota || 4.7;

  const econ = estimateCompetitorCategoryAndEconomics({
    titulo: tituloFinal,
    url,
    preco: precoFinal,
    marketplace,
    full: fullFinal,
    catalogo: catalogoFinal,
    tipoAnuncio: scraped?.tipoAnuncio,
    parcelamento: scraped?.parcelamento,
    freteGratis: scraped?.freteGratis,
  });

  const meuCusto = tipo === 'Meu Anuncio' ? Number(body.meuCusto || 0) : 0;
  const impostoPct = Number(body.impostoPct ?? 6);
  const comissaoPct =
    Number(body.comissaoPct) > 0 ? Number(body.comissaoPct) : econ.comissaoPct;
  const taxaFixa =
    body.taxaFixa !== undefined ? Number(body.taxaFixa) : econ.taxaFixa;
  const freteEstimado =
    body.freteEstimado !== undefined && Number(body.freteEstimado) > 0
      ? Number(body.freteEstimado)
      : econ.custoEnvioEstimado;

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);

    await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_HISTORICO_HORA,
      HEADERS_HISTORICO_HORA
    );

    await appendSheetRows(accessToken, spreadsheetId, TAB_CONFIGURACAO, [
      [
        user.usuario,
        tipo,
        grupoProduto,
        marketplace,
        url,
        meuCusto,
        impostoPct,
        comissaoPct,
        taxaFixa,
        freteEstimado,
      ],
    ]);

    const { dateTimeBr } = getBrasiliaDateParts();
    const itemId =
      extractMlbItemIdFromUrl(url) ||
      `LIVE-${Buffer.from(url).toString('base64url').slice(0, 8)}`;

    await appendSheetRows(accessToken, spreadsheetId, TAB_HISTORICO_HORA, [
      [
        user.usuario,
        dateTimeBr,
        itemId,
        tipo,
        grupoProduto,
        marketplace,
        tituloFinal,
        Number(precoFinal.toFixed(2)),
        estoqueFinal,
        0,
        vendasHojeFinal,
        vendasHojeFinal,
        fullFinal ? 'Sim' : 'Nao',
        catalogoFinal ? 'Sim' : 'Nao',
        Number(notaFinal.toFixed(1)),
        0,
        fotosFinal,
        econ.categoria,
        vendas30dFinal,
        econ.tipoAnuncio,
        econ.freteGratis ? 'Sim' : 'Nao',
        econ.parcelamentoTexto,
        scraped?.vendedor || `${marketplace} Concorrente`,
      ],
    ]);

    const configRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONFIGURACAO
    );
    const createdRow = [...configRows]
      .reverse()
      .find(
        (r) =>
          String(r.Usuario || '').trim().toLowerCase() === user.usuario.toLowerCase() &&
          String(r.URL || '').trim().toLowerCase() === url.toLowerCase() &&
          String(r.Grupo_Produto || '').trim().toLowerCase() === grupoProduto.toLowerCase()
      );

    const newListing: MonitoredListing = {
      id: `cfg-${Date.now()}`,
      tipo,
      grupoProduto,
      marketplace,
      url,
      titulo: tituloFinal,
      preco: Number(precoFinal.toFixed(2)),
      estoqueAtual: estoqueFinal,
      vendasHoje: vendasHojeFinal,
      horarioPico: dateTimeBr.slice(11, 13) ? `${dateTimeBr.slice(11, 13)}h` : '—',
      full: fullFinal,
      catalogo: catalogoFinal,
      nota: Number(notaFinal.toFixed(1)),
      meuCusto,
      impostoPct,
      comissaoPct,
      taxaFixa,
      freteEstimado,
      vendasPorHora: Array(24).fill(0),
      sheetRow: createdRow?.__sheetRow ? Number(createdRow.__sheetRow) : undefined,
      qtdFotos: fotosFinal,
      categoria: econ.categoria,
      vendas30d: vendas30dFinal,
      tipoAnuncio: econ.tipoAnuncio,
      freteGratis: econ.freteGratis,
      parcelamento: econ.parcelamentoTexto,
      vendedor: scraped?.vendedor || undefined,
    };

    res.status(201).json({ ok: true, listing: newListing, scraped });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar na aba Configuracao.',
    });
  }
}

async function handleUpdateListing(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    sheetRow?: unknown;
    originalUrl?: unknown;
    originalGrupo?: unknown;
    tipo?: unknown;
    grupoProduto?: unknown;
    marketplace?: unknown;
    url?: unknown;
    titulo?: unknown;
    preco?: unknown;
    meuCusto?: unknown;
    impostoPct?: unknown;
    comissaoPct?: unknown;
    taxaFixa?: unknown;
    freteEstimado?: unknown;
    estoqueAtual?: unknown;
    vendas30d?: unknown;
    qtdFotos?: unknown;
    full?: unknown;
    catalogo?: unknown;
    tipoAnuncio?: unknown;
    vendedor?: unknown;
  };

  const grupoProduto = String(body.grupoProduto || '').trim();
  const url = String(body.url || '').trim();
  if (!grupoProduto) {
    res.status(400).json({ error: 'Informe o Grupo de Produto.' });
    return;
  }
  if (!isAllowedBrazilMarketplaceUrl(url)) {
    res.status(400).json({
      error:
        'URL bloqueada: use apenas domínios do Brasil (mercadolivre.com.br, shopee.com.br, magazineluiza.com.br).',
    });
    return;
  }

  const tipo = body.tipo === 'Concorrente' ? 'Concorrente' : 'Meu Anuncio';
  const marketplace =
    detectBrazilMarketplaceFromUrl(url) ||
    (body.marketplace === 'Shopee' || body.marketplace === 'Magalu'
      ? body.marketplace
      : 'Mercado Livre');
  const meuCusto = tipo === 'Meu Anuncio' ? Number(body.meuCusto || 0) : 0;
  const impostoPct = Number(body.impostoPct ?? 6);
  const comissaoPct = Number(body.comissaoPct ?? 12);
  const taxaFixa = Number(body.taxaFixa ?? 0);
  const freteEstimado = Number(body.freteEstimado ?? 0);
  const preco = Number(body.preco ?? 0);

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const configRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONFIGURACAO
    );

    const userNorm = user.usuario.toLowerCase();
    const reqSheetRow = Number(body.sheetRow);
    const origUrl = String(body.originalUrl || '').trim().toLowerCase();
    const origGrupo = String(body.originalGrupo || '').trim().toLowerCase();

    const matchedRow = configRows.find((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) {
        return false;
      }
      if (Number.isFinite(reqSheetRow) && reqSheetRow >= 2) {
        return Number(r.__sheetRow) === reqSheetRow;
      }
      return (
        String(r.URL || '').trim().toLowerCase() === origUrl &&
        String(r.Grupo_Produto || '').trim().toLowerCase() === origGrupo
      );
    });

    if (!matchedRow || !matchedRow.__sheetRow) {
      res.status(404).json({
        error: 'Anúncio não encontrado na aba Configuracao para o usuário logado.',
      });
      return;
    }

    const rowNumber = Number(matchedRow.__sheetRow);
    await updateSheetRowValues(
      accessToken,
      spreadsheetId,
      TAB_CONFIGURACAO,
      rowNumber,
      [
        user.usuario,
        tipo,
        grupoProduto,
        marketplace,
        url,
        Number(meuCusto.toFixed(2)),
        Number(impostoPct.toFixed(2)),
        Number(comissaoPct.toFixed(2)),
        Number(taxaFixa.toFixed(2)),
        Number(freteEstimado.toFixed(2)),
      ]
    );

    // Se houve edição de preço/estoque/vendas/fotos/envio, registra leitura atualizada em Historico_Hora
    const hasMetricUpdate =
      (Number.isFinite(preco) && preco > 0) ||
      body.estoqueAtual !== undefined ||
      body.vendas30d !== undefined ||
      body.qtdFotos !== undefined ||
      body.full !== undefined ||
      body.catalogo !== undefined ||
      body.titulo !== undefined;

    if (hasMetricUpdate) {
      await ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_HISTORICO_HORA,
        HEADERS_HISTORICO_HORA
      );
      const { dateTimeBr } = getBrasiliaDateParts();
      const tituloEdit =
        String(body.titulo || '').trim() ||
        extractProductSlugTitleFromUrl(url) ||
        `${grupoProduto} — ${marketplace}`;
      const estoqueEdit = Math.max(0, Math.round(Number(body.estoqueAtual) || 0));
      const vendas30dEdit = Math.max(0, Math.round(Number(body.vendas30d) || 0));
      const vendasDiaEdit =
        vendas30dEdit > 0 ? Math.max(1, Math.round(vendas30dEdit / 30)) : 0;
      const fullEdit = Boolean(body.full);
      const catEdit = Boolean(body.catalogo);
      const fotosEdit = Math.max(1, Math.round(Number(body.qtdFotos) || 4));
      const econ = estimateCompetitorCategoryAndEconomics({
        titulo: tituloEdit,
        url,
        preco: preco > 0 ? preco : 99.9,
        marketplace,
        full: fullEdit,
        catalogo: catEdit,
        tipoAnuncio:
          body.tipoAnuncio === 'Premium'
            ? 'Premium'
            : body.tipoAnuncio === 'Clássico'
              ? 'Clássico'
              : undefined,
      });
      await appendSheetRows(accessToken, spreadsheetId, TAB_HISTORICO_HORA, [
        [
          user.usuario,
          dateTimeBr,
          extractMlbItemIdFromUrl(url) || `EDIT-${rowNumber}`,
          tipo,
          grupoProduto,
          marketplace,
          tituloEdit,
          Number((preco > 0 ? preco : 0).toFixed(2)),
          estoqueEdit,
          0,
          vendasDiaEdit,
          vendasDiaEdit,
          fullEdit ? 'Sim' : 'Nao',
          catEdit ? 'Sim' : 'Nao',
          4.7,
          0,
          fotosEdit,
          econ.categoria,
          vendas30dEdit,
          econ.tipoAnuncio,
          econ.freteGratis ? 'Sim' : 'Nao',
          econ.parcelamentoTexto,
          String(body.vendedor || '').trim() || `${marketplace} Concorrente`,
        ],
      ]);
    }

    res.status(200).json({ ok: true, sheetRow: rowNumber });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Falha ao atualizar anúncio na planilha.',
    });
  }
}

async function handleDeleteListing(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    id?: unknown;
    sheetRow?: unknown;
    url?: unknown;
    grupoProduto?: unknown;
    origemTabela?: unknown;
  };

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const userNorm = user.usuario.toLowerCase();
    const reqSheetRow = Number(body.sheetRow);
    const targetUrl = String(body.url || '').trim().toLowerCase();
    const targetGrupo = String(body.grupoProduto || '').trim().toLowerCase();
    const reqId = String(body.id || '').trim();
    const isCatalogOrigin =
      body.origemTabela === 'catalogo_loja' || reqId.startsWith('cat-own-');

    if (!isCatalogOrigin) {
      const configRows = await readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_CONFIGURACAO
      );
      const matchedRow = configRows.find((r) => {
        if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) {
          return false;
        }
        if (Number.isFinite(reqSheetRow) && reqSheetRow >= 2) {
          return Number(r.__sheetRow) === reqSheetRow;
        }
        return (
          String(r.URL || '').trim().toLowerCase() === targetUrl &&
          String(r.Grupo_Produto || '').trim().toLowerCase() === targetGrupo
        );
      });

      if (matchedRow && matchedRow.__sheetRow) {
        const rowNumber = Number(matchedRow.__sheetRow);
        await deleteSheetRowByNumber(
          accessToken,
          spreadsheetId,
          TAB_CONFIGURACAO,
          rowNumber
        );
        res.status(200).json({ ok: true, deletedRow: rowNumber, tab: 'configuracao' });
        return;
      }
    }

    // Exclusão em Catalogo_Lojas (anúncios sincronizados via OAuth / extensão)
    const catalogRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CATALOGO_LOJAS,
      HEADERS_CATALOGO_LOJAS
    );
    const matchedCatalogRows = catalogRows.filter((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) {
        return false;
      }
      if (Number.isFinite(reqSheetRow) && reqSheetRow >= 2 && isCatalogOrigin) {
        return Number(r.__sheetRow) === reqSheetRow;
      }
      const rUrl = String(r.URL_Produto || '').trim().toLowerCase();
      const rId = String(r.ID_Anuncio || '').trim().toLowerCase();
      const rSku = String(r.Seller_SKU || '').trim().toLowerCase();
      return Boolean(
        (targetUrl && rUrl === targetUrl) ||
          (targetGrupo && (rId === targetGrupo || rSku === targetGrupo))
      );
    });

    if (matchedCatalogRows.length > 0) {
      const rowsToRemove = matchedCatalogRows
        .map((r) => Number(r.__sheetRow))
        .filter((n) => Number.isInteger(n) && n >= 2);
      const deletedCount = await deleteSheetRowsDescending(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        rowsToRemove
      );
      res.status(200).json({
        ok: true,
        deletedRow: rowsToRemove[0],
        deletedCount,
        tab: 'catalogo_loja',
      });
      return;
    }

    res.status(404).json({
      error: 'Anúncio não encontrado na base de dados para exclusão.',
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Não foi possível excluir o anúncio na planilha Google Sheets.',
    });
  }
}

async function handleBulkDeleteListings(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    items?: Array<{
      id?: unknown;
      sheetRow?: unknown;
      url?: unknown;
      grupoProduto?: unknown;
      origemTabela?: unknown;
    }>;
  };
  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    res.status(400).json({
      error: 'Selecione pelo menos 1 anúncio para exclusão em massa.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const userNorm = user.usuario.toLowerCase();

    const [configRows, catalogRows] = await Promise.all([
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CONFIGURACAO),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        HEADERS_CATALOGO_LOJAS
      ),
    ]);

    const configRowsToDelete = new Set<number>();
    const catalogRowsToDelete = new Set<number>();

    for (const item of items) {
      const reqId = String(item.id || '').trim();
      const reqSheetRow = Number(item.sheetRow);
      const targetUrl = String(item.url || '').trim().toLowerCase();
      const targetGrupo = String(item.grupoProduto || '').trim().toLowerCase();
      const isCatalogOrigin =
        item.origemTabela === 'catalogo_loja' || reqId.startsWith('cat-own-');

      if (!isCatalogOrigin) {
        const matchedCfg = configRows.find((r) => {
          if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
          if (Number.isFinite(reqSheetRow) && reqSheetRow >= 2) {
            return Number(r.__sheetRow) === reqSheetRow;
          }
          return (
            String(r.URL || '').trim().toLowerCase() === targetUrl &&
            String(r.Grupo_Produto || '').trim().toLowerCase() === targetGrupo
          );
        });
        if (matchedCfg?.__sheetRow && Number(matchedCfg.__sheetRow) >= 2) {
          configRowsToDelete.add(Number(matchedCfg.__sheetRow));
          continue;
        }
      }

      for (const r of catalogRows) {
        if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) continue;
        const rSheetRow = Number(r.__sheetRow);
        if (!Number.isInteger(rSheetRow) || rSheetRow < 2) continue;
        if (Number.isFinite(reqSheetRow) && reqSheetRow >= 2 && isCatalogOrigin) {
          if (rSheetRow === reqSheetRow) catalogRowsToDelete.add(rSheetRow);
          continue;
        }
        const rUrl = String(r.URL_Produto || '').trim().toLowerCase();
        const rId = String(r.ID_Anuncio || '').trim().toLowerCase();
        const rSku = String(r.Seller_SKU || '').trim().toLowerCase();
        if (
          (targetUrl && rUrl === targetUrl) ||
          (targetGrupo && (rId === targetGrupo || rSku === targetGrupo))
        ) {
          catalogRowsToDelete.add(rSheetRow);
        }
      }
    }

    let deletedCount = 0;
    if (configRowsToDelete.size > 0) {
      deletedCount += await deleteSheetRowsDescending(
        accessToken,
        spreadsheetId,
        TAB_CONFIGURACAO,
        Array.from(configRowsToDelete)
      );
    }
    if (catalogRowsToDelete.size > 0) {
      deletedCount += await deleteSheetRowsDescending(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        Array.from(catalogRowsToDelete)
      );
    }

    res.status(200).json({ ok: true, deletedCount });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao executar exclusão em massa dos anúncios.',
    });
  }
}

async function executeBrazilRadarQuery(
  query: string,
  platform: RadarPlatformTab,
  forceGeminiEnrichment = false,
  options?: { oauthAccessToken?: string }
): Promise<{
  items: RadarListing[];
  kpis: ReturnType<typeof calculateRadarKpis>;
  resumoPrimeiraPagina: {
    precoMedioReal: number;
    menorPreco: number;
    maiorPreco: number;
    pctFull: number;
    pctCatalogo: number;
    topTermosTitulos: Array<{ termo: string; count: number; pct: number }>;
  };
  sourcesUsed: string[];
  origemDados: DataOriginType;
  groundingUrls: string[];
  upstreamErrors: string[];
}> {
  const candidates: RawCandidateItem[] = [];
  const sourcesUsed: string[] = [];
  const upstreamErrors: string[] = [];

  let hasOfficialMlPageOne = false;
  if (platform === 'mercadolivre' || platform === 'todos') {
    const mlApiRes = await fetchMercadoLivreOfficialSearchApi(
      query,
      platform === 'todos' ? 25 : 45,
      options?.oauthAccessToken
    );
    if (mlApiRes.items.length > 0) {
      hasOfficialMlPageOne = true;
      candidates.push(...mlApiRes.items);
      sourcesUsed.push('Mercado Livre API Oficial (/sites/MLB/search)');
    }
  }

  const scrapeTasks: Array<Promise<RawCandidateItem[]>> = [];
  if (
    (platform === 'mercadolivre' || platform === 'todos') &&
    !hasOfficialMlPageOne
  ) {
    scrapeTasks.push(
      fetchMercadoLivrePublicHtml(query, platform === 'todos' ? 20 : 35)
    );
  }
  if (platform === 'magalu' || platform === 'todos') {
    scrapeTasks.push(fetchMagaluPublicHtml(query, platform === 'todos' ? 15 : 30));
  }
  if (platform === 'shopee' || platform === 'todos') {
    scrapeTasks.push(fetchShopeePublicHtml(query, platform === 'todos' ? 15 : 30));
  }

  const scrapedGroups = await Promise.all(scrapeTasks);
  for (const grp of scrapedGroups) {
    if (grp.length > 0) {
      candidates.push(...grp);
      sourcesUsed.push(grp[0].fonte || 'Coleta Direta (.com.br)');
    }
  }

  const strictlyMatchedPublicCount = candidates.filter(
    (c) =>
      matchesRadarPlatformUrl(c.url, platform) &&
      (c.fonte.includes('API Oficial') ||
        matchesSearchQueryStrictly(query, c.titulo))
  ).length;

  const shouldSkipSyntheticForOfficialMl =
    platform === 'mercadolivre' && hasOfficialMlPageOne;

  if (
    !shouldSkipSyntheticForOfficialMl &&
    (forceGeminiEnrichment || strictlyMatchedPublicCount < 12)
  ) {
    const geminiRes = await fetchGeminiBrazilMarketListings(
      query,
      platform,
      candidates,
      30
    );
    if (geminiRes.items.length > 0) {
      candidates.push(...geminiRes.items);
      sourcesUsed.push(
        geminiRes.modelUsed
          ? `Gemini BR (${geminiRes.modelUsed})`
          : 'Calibração Brasil (.com.br)'
      );
    }
    if (geminiRes.warning) {
      upstreamErrors.push(geminiRes.warning);
    }
  }

  const groundingUrls = candidates
    .map((c) => c.permalink || c.url)
    .filter((u) => matchesRadarPlatformUrl(u, platform))
    .slice(0, 12);

  const deduped: RawCandidateItem[] = [];
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();

  for (const item of candidates) {
    if (!matchesRadarPlatformUrl(item.url, platform)) continue;
    const isDirectApiItem = item.fonte.includes('API Oficial');
    if (!isDirectApiItem && !matchesSearchQueryStrictly(query, item.titulo)) {
      continue;
    }

    const uKey = normalizeUrlKey(item.permalink || item.url);
    const tKey = normalizeTitleKey(item.titulo, item.marketplace);
    if (seenUrls.has(uKey) || seenTitles.has(tKey)) continue;

    seenUrls.add(uKey);
    seenTitles.add(tKey);
    deduped.push(item);

    if (deduped.length >= 45) break;
  }

  // Garante anúncios mínimos somente quando não há resposta direta oficial da API do ML
  if (!hasOfficialMlPageOne && deduped.length < 12) {
    const topUpItems = buildDeterministicBrazilBaselineItems(query, platform, 16);
    for (const extra of topUpItems) {
      if (deduped.length >= 16) break;
      if (!matchesRadarPlatformUrl(extra.url, platform)) continue;
      if (!matchesSearchQueryStrictly(query, extra.titulo)) continue;
      const uKey = normalizeUrlKey(extra.url);
      const tKey = normalizeTitleKey(extra.titulo, extra.marketplace);
      if (seenUrls.has(uKey) || seenTitles.has(tKey)) continue;
      seenUrls.add(uKey);
      seenTitles.add(tKey);
      deduped.push(extra);
    }
  }

  const sortedPrices = deduped
    .map((i) => i.preco)
    .filter((p) => p > 0)
    .sort((a, b) => a - b);
  const medianPreco =
    sortedPrices.length > 0
      ? sortedPrices[Math.floor(sortedPrices.length / 2)]
      : 0;

  const mapped: RadarListing[] = deduped.map((item, idx) => {
    const temp = calculateRankingTemperature({
      preco: item.preco,
      medianPreco,
      nota: item.nota,
      vendasOuAvaliacoes: Math.max(
        item.vendasReais || 0,
        item.vendasEstimadas,
        item.avaliacoes
      ),
      full: item.full,
      catalogo: item.catalogo,
    });
    const visitasEstimadas =
      item.visitasEstimadas && item.visitasEstimadas > 0
        ? item.visitasEstimadas
        : estimateListingMonthlyVisits(
            item.vendasEstimadas,
            item.full,
            item.catalogo
          );
    const kitDet = detectOfferKitVsUnit(item.titulo, '', item.preco);
    const directUrl = item.permalink || item.url;
    return {
      id: `radar-${idx}-${Buffer.from(directUrl).toString('base64url').slice(0, 10)}`,
      posicao: idx + 1,
      titulo: item.titulo,
      vendedor: item.vendedor,
      marketplace: item.marketplace,
      url: directUrl,
      permalink: directUrl,
      foto: item.foto,
      mlItemId: item.mlItemId,
      reputacaoVendedor: item.reputacaoVendedor,
      reputacaoCor: item.reputacaoCor,
      freteGratis: item.freteGratis,
      vendasReais: item.vendasReais,
      preco: item.preco,
      nota: item.nota,
      avaliacoes: item.avaliacoes,
      vendasEstimadas: item.vendasEstimadas,
      visitasEstimadas,
      full: item.full,
      catalogo: item.catalogo,
      temperatura: temp.graus,
      temperaturaNivel: temp.nivel,
      temperaturaLabel: temp.label,
      qtdFotos: item.qtdFotos,
      fonte: item.fonte,
      origemDados: inferListingDataOrigin(item.fonte),
      isKit: kitDet.isKit,
      kitQuantidade: kitDet.kitQuantidade,
      tipoOferta: kitDet.tipoOferta,
      precoPorUnidade: kitDet.precoPorUnidade,
    };
  });

  // Mantém a ordem orgânica real da 1ª página quando veio direto da API oficial do ML
  const enriched = hasOfficialMlPageOne
    ? mapped.map((item, index) => ({ ...item, posicao: index + 1 }))
    : mapped
        .sort((a, b) => {
          if (b.temperatura !== a.temperatura) {
            return b.temperatura - a.temperatura;
          }
          return b.vendasEstimadas - a.vendasEstimadas;
        })
        .map((item, index) => ({ ...item, posicao: index + 1 }));

  const kpis = calculateRadarKpis(enriched);
  const topTermosTitulos = calculateRadarLeaderTerms(enriched, 12);
  const uniqueSources = Array.from(new Set(sourcesUsed));
  return {
    items: enriched,
    kpis,
    resumoPrimeiraPagina: {
      precoMedioReal: kpis.ticketMedio,
      menorPreco: kpis.minPreco,
      maiorPreco: kpis.maxPreco,
      pctFull: kpis.pctFull,
      pctCatalogo: kpis.pctCatalogo,
      topTermosTitulos,
    },
    sourcesUsed: uniqueSources,
    origemDados: inferSourcesDataOrigin(uniqueSources),
    groundingUrls: Array.from(new Set(groundingUrls)).slice(0, 14),
    upstreamErrors,
  };
}

function parseRadarPlatform(rawPlatform: unknown): RadarPlatformTab {
  const validPlatforms: RadarPlatformTab[] = [
    'mercadolivre',
    'shopee',
    'magalu',
    'todos',
  ];
  return typeof rawPlatform === 'string' &&
    validPlatforms.includes(rawPlatform as RadarPlatformTab)
    ? (rawPlatform as RadarPlatformTab)
    : 'mercadolivre';
}

async function handleRadarSearch(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const body = (req.body || {}) as {
    query?: unknown;
    platform?: unknown;
  };

  const query = typeof body.query === 'string' ? body.query.trim() : '';
  if (query.length < 2) {
    res.status(400).json({
      error: 'Digite pelo menos 2 caracteres para pesquisar no Radar de Mercado Brasil.',
    });
    return;
  }

  const platform = parseRadarPlatform(body.platform);
  let oauthAccessToken: string | undefined;
  if (
    req.authUser?.usuario &&
    (platform === 'mercadolivre' || platform === 'todos')
  ) {
    const tokenRes = await getValidMlOAuthTokenForAccount(
      req.authUser.usuario
    ).catch(() => null);
    if (tokenRes?.accessToken) {
      oauthAccessToken = tokenRes.accessToken;
    }
  }

  const result = await executeBrazilRadarQuery(query, platform, false, {
    oauthAccessToken,
  });

  res.status(200).json({
    query,
    platform,
    items: result.items,
    kpis: result.kpis,
    resumoPrimeiraPagina: result.resumoPrimeiraPagina,
    sourcesUsed: result.sourcesUsed,
    origemDados: result.origemDados,
    groundingUrls: result.groundingUrls,
    warnings:
      result.upstreamErrors.length > 0 ? result.upstreamErrors : undefined,
  });
}

function formatSweepBandCell(
  audit: CompetitiveSweepAudit,
  bandId: 'minimo' | 'medio' | 'maximo'
): string {
  const band = audit.faixasPreco.find((f) => f.faixaId === bandId);
  if (!band || (band.qtdLojas === 0 && band.lojas.length === 0)) {
    return '0 lojas';
  }
  const preview = band.lojas.slice(0, 5).join(', ');
  const extra = band.lojas.length > 5 ? ` (+${band.lojas.length - 5})` : '';
  return `${band.qtdLojas} loja(s)${preview ? `: ${preview}${extra}` : ''}`;
}

async function saveMarketSweepRowToSheets(params: {
  usuario: string;
  termo: string;
  platform: RadarPlatformTab;
  audit: CompetitiveSweepAudit;
  forceNew?: boolean;
}): Promise<{ saved: boolean; row?: MarketSweepSummaryRow; marketSweeps?: MarketSweepSummaryRow[] }> {
  if (params.audit.totalAnuncios === 0) {
    return { saved: false };
  }
  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_VARREDURA_MERCADO,
      HEADERS_VARREDURA_MERCADO
    );
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_VARREDURA_MERCADO,
      HEADERS_VARREDURA_MERCADO
    );
    const { dateTimeBr, hourKeyBr } = getBrasiliaDateParts();
    const platLabel =
      params.platform === 'mercadolivre'
        ? 'Mercado Livre'
        : params.platform === 'shopee'
          ? 'Shopee'
          : params.platform === 'magalu'
            ? 'Magalu'
            : 'Todos BR';

    const userNorm = params.usuario.toLowerCase();
    const termNorm = params.termo.trim().toLowerCase();
    const alreadyExists =
      !params.forceNew &&
      existingRows.some(
        (r) =>
          String(r.Usuario || '').trim().toLowerCase() === userNorm &&
          String(r.Data_Hora || '').startsWith(hourKeyBr) &&
          String(r.Termo_ou_Grupo || '').trim().toLowerCase() === termNorm &&
          String(r.Marketplace || '').trim().toLowerCase() === platLabel.toLowerCase()
      );

    const lojasMinStr = formatSweepBandCell(params.audit, 'minimo');
    const lojasMedStr = formatSweepBandCell(params.audit, 'medio');
    const lojasMaxStr = formatSweepBandCell(params.audit, 'maximo');
    const campeaoJson = JSON.stringify({
      vendasEstimadasTotal: params.audit.vendasEstimadasTotal,
      totalLojasUnicas: params.audit.totalLojasUnicas,
      lojasNoCatalogo: params.audit.lojasNoCatalogo.slice(0, 20),
      melhorConcorrente: params.audit.melhorConcorrente,
      faixasPreco: params.audit.faixasPreco.map((f) => ({
        faixaId: f.faixaId,
        qtdLojas: f.qtdLojas,
        lojas: f.lojas.slice(0, 20),
      })),
    });

    const newRow: MarketSweepSummaryRow = {
      usuario: params.usuario,
      dataHora: dateTimeBr,
      termoOuGrupo: params.termo,
      marketplace: platLabel,
      precoMin: params.audit.precoMinimo,
      precoMed: params.audit.precoMedio,
      precoMax: params.audit.precoMaximo,
      totalAnunciosAnalisados: params.audit.totalAnuncios,
      qtdLojasCatalogo: params.audit.qtdLojasCatalogo,
      pctCatalogo: params.audit.pctLojasCatalogo,
      lojasPrecoMin: lojasMinStr,
      lojasPrecoMed: lojasMedStr,
      lojasPrecoMax: lojasMaxStr,
      campeaoGeralJson: campeaoJson,
    };

    if (!alreadyExists) {
      await appendSheetRows(accessToken, spreadsheetId, TAB_VARREDURA_MERCADO, [
        [
          newRow.usuario,
          newRow.dataHora,
          newRow.termoOuGrupo,
          newRow.marketplace,
          newRow.precoMin,
          newRow.precoMed,
          newRow.precoMax,
          newRow.totalAnunciosAnalisados,
          newRow.qtdLojasCatalogo,
          newRow.pctCatalogo,
          newRow.lojasPrecoMin,
          newRow.lojasPrecoMed,
          newRow.lojasPrecoMax,
          newRow.campeaoGeralJson,
        ],
      ]);
    }

    const updatedRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_VARREDURA_MERCADO,
      HEADERS_VARREDURA_MERCADO
    );
    const marketSweeps: MarketSweepSummaryRow[] = updatedRows
      .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
      .map((r) => ({
        sheetRow: Number(r.__sheetRow) || undefined,
        usuario: String(r.Usuario || params.usuario).trim(),
        dataHora: String(r.Data_Hora || '').trim(),
        termoOuGrupo: String(r.Termo_ou_Grupo || '').trim(),
        marketplace: String(r.Marketplace || '').trim(),
        precoMin: Number(parseSheetNum(r.Preco_Min, 0).toFixed(2)),
        precoMed: Number(parseSheetNum(r.Preco_Med, 0).toFixed(2)),
        precoMax: Number(parseSheetNum(r.Preco_Max, 0).toFixed(2)),
        totalAnunciosAnalisados: Math.max(
          0,
          Math.round(parseSheetNum(r.Total_Anuncios_Analisados, 0))
        ),
        qtdLojasCatalogo: Math.max(
          0,
          Math.round(parseSheetNum(r.Qtd_Lojas_Catalogo, 0))
        ),
        pctCatalogo: Number(parseSheetNum(r.Pct_Catalogo, 0).toFixed(1)),
        lojasPrecoMin: String(r.Lojas_Preco_Min || '').trim() || '—',
        lojasPrecoMed: String(r.Lojas_Preco_Med || '').trim() || '—',
        lojasPrecoMax: String(r.Lojas_Preco_Max || '').trim() || '—',
        campeaoGeralJson: String(r.Campeao_Geral_JSON || '{}').trim(),
      }));

    return { saved: !alreadyExists, row: newRow, marketSweeps };
  } catch {
    return { saved: false };
  }
}

async function handleDeleteSweepHistory(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    sheetRow?: unknown;
    dataHora?: unknown;
    termoOuGrupo?: unknown;
    marketplace?: unknown;
  };
  const reqSheetRow = Number(body.sheetRow);
  const dataHoraTarget = String(body.dataHora || '').trim();
  const termoTarget = String(body.termoOuGrupo || '').trim().toLowerCase();
  const mktTarget = String(body.marketplace || '').trim().toLowerCase();

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_VARREDURA_MERCADO,
      HEADERS_VARREDURA_MERCADO
    );
    const userNorm = user.usuario.toLowerCase();

    const matchedRow = existingRows.find((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) {
        return false;
      }
      if (Number.isFinite(reqSheetRow) && reqSheetRow >= 2) {
        return Number(r.__sheetRow) === reqSheetRow;
      }
      return (
        String(r.Data_Hora || '').trim() === dataHoraTarget &&
        String(r.Termo_ou_Grupo || '').trim().toLowerCase() === termoTarget &&
        (!mktTarget || String(r.Marketplace || '').trim().toLowerCase() === mktTarget)
      );
    });

    if (!matchedRow || !matchedRow.__sheetRow) {
      res.status(404).json({
        error: 'Registro não encontrado em Varredura_Mercado para este usuário.',
      });
      return;
    }

    const rowNumber = Number(matchedRow.__sheetRow);
    await deleteSheetRowByNumber(
      accessToken,
      spreadsheetId,
      TAB_VARREDURA_MERCADO,
      rowNumber
    );

    const updatedRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_VARREDURA_MERCADO,
      HEADERS_VARREDURA_MERCADO
    );
    const marketSweeps: MarketSweepSummaryRow[] = updatedRows
      .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
      .map((r) => ({
        sheetRow: Number(r.__sheetRow) || undefined,
        usuario: String(r.Usuario || user.usuario).trim(),
        dataHora: String(r.Data_Hora || '').trim(),
        termoOuGrupo: String(r.Termo_ou_Grupo || '').trim(),
        marketplace: String(r.Marketplace || '').trim(),
        precoMin: Number(parseSheetNum(r.Preco_Min, 0).toFixed(2)),
        precoMed: Number(parseSheetNum(r.Preco_Med, 0).toFixed(2)),
        precoMax: Number(parseSheetNum(r.Preco_Max, 0).toFixed(2)),
        totalAnunciosAnalisados: Math.max(
          0,
          Math.round(parseSheetNum(r.Total_Anuncios_Analisados, 0))
        ),
        qtdLojasCatalogo: Math.max(
          0,
          Math.round(parseSheetNum(r.Qtd_Lojas_Catalogo, 0))
        ),
        pctCatalogo: Number(parseSheetNum(r.Pct_Catalogo, 0).toFixed(1)),
        lojasPrecoMin: String(r.Lojas_Preco_Min || '').trim() || '—',
        lojasPrecoMed: String(r.Lojas_Preco_Med || '').trim() || '—',
        lojasPrecoMax: String(r.Lojas_Preco_Max || '').trim() || '—',
        campeaoGeralJson: String(r.Campeao_Geral_JSON || '{}').trim(),
      }));

    res.status(200).json({ ok: true, deletedRow: rowNumber, marketSweeps });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Não foi possível excluir o registro em Varredura_Mercado.',
    });
  }
}

async function handleCompetitiveSweep(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  const body = (req.body || {}) as {
    query?: unknown;
    platform?: unknown;
    saveToHistory?: unknown;
  };
  const query = typeof body.query === 'string' ? body.query.trim() : '';
  if (query.length < 2) {
    res.status(400).json({
      error: 'Informe um termo ou selecione um grupo monitorado para a varredura.',
    });
    return;
  }

  const platform = parseRadarPlatform(body.platform);
  const result = await executeBrazilRadarQuery(query, platform, true);

  const audit = buildCompetitiveSweepAudit(result.items);
  let persisted: {
    saved: boolean;
    row?: MarketSweepSummaryRow;
    marketSweeps?: MarketSweepSummaryRow[];
  } = { saved: false };
  if (user && body.saveToHistory !== false && audit.totalAnuncios > 0) {
    persisted = await saveMarketSweepRowToSheets({
      usuario: user.usuario,
      termo: query,
      platform,
      audit,
      forceNew: false,
    });
  }

  res.status(200).json({
    query,
    platform,
    items: result.items,
    kpis: result.kpis,
    audit,
    savedToSheets: persisted.saved,
    marketSweeps: persisted.marketSweeps,
    sourcesUsed: result.sourcesUsed,
    origemDados: result.origemDados,
    groundingUrls: result.groundingUrls,
    warnings:
      result.upstreamErrors.length > 0 ? result.upstreamErrors : undefined,
  });
}

async function handleCollectHourlySweeps(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const configRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONFIGURACAO
    );

    const userNorm = user.usuario.toLowerCase();
    const seenGroups = new Set<string>();
    const groupTargets: Array<{ termo: string; platform: RadarPlatformTab }> = [];

    for (const r of configRows) {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) continue;
      const grupo = String(r.Grupo_Produto || '').trim();
      if (grupo.length < 2) continue;
      const mktRaw = String(r.Marketplace || '').trim().toLowerCase();
      const platform: RadarPlatformTab = mktRaw.includes('shopee')
        ? 'shopee'
        : mktRaw.includes('magalu')
          ? 'magalu'
          : 'mercadolivre';
      const key = `${grupo.toLowerCase()}::${platform}`;
      if (seenGroups.has(key)) continue;
      seenGroups.add(key);
      groupTargets.push({ termo: grupo, platform });
    }

    if (groupTargets.length === 0) {
      res.status(400).json({
        error:
          'Cadastre pelo menos um Grupo_Produto em Meus Anúncios antes de rodar a varredura horária.',
      });
      return;
    }

    let collectedCount = 0;
    let latestSweeps: MarketSweepSummaryRow[] | undefined;

    for (const target of groupTargets.slice(0, 8)) {
      const result = await executeBrazilRadarQuery(target.termo, target.platform, true);
      if (result.items.length === 0) continue;
      const audit = buildCompetitiveSweepAudit(result.items);
      const saved = await saveMarketSweepRowToSheets({
        usuario: user.usuario,
        termo: target.termo,
        platform: target.platform,
        audit,
        forceNew: true,
      });
      if (saved.saved) collectedCount += 1;
      if (saved.marketSweeps) latestSweeps = saved.marketSweeps;
    }

    res.status(200).json({
      ok: true,
      collectedCount,
      marketSweeps: latestSweeps || [],
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao salvar varredura horária em Varredura_Mercado.',
    });
  }
}

async function handleIntelligentRankingSearch(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const body = (req.body || {}) as {
    query?: unknown;
    platform?: unknown;
  };
  const query = typeof body.query === 'string' ? body.query.trim() : '';
  if (query.length < 2) {
    res.status(400).json({
      error: 'Informe um termo de pesquisa para analisar as campanhas vencedoras.',
    });
    return;
  }

  const platform = parseRadarPlatform(body.platform);
  const result = await executeBrazilRadarQuery(query, platform, true);

  const campaigns = buildIntelligentCampaignRankings(result.items, platform);
  res.status(200).json({
    query,
    platform,
    campaigns,
    sourcesUsed: result.sourcesUsed,
    origemDados: result.origemDados,
    groundingUrls: result.groundingUrls,
    warnings:
      result.upstreamErrors.length > 0 ? result.upstreamErrors : undefined,
  });
}

function extractJsonObjectFromText(rawText: string): Record<string, unknown> | null {
  const parsed = extractJsonBlockFromText(rawText);
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    return parsed as Record<string, unknown>;
  }
  return null;
}

async function scrapeBrazilListingComments(
  items: Array<{ titulo: string; url: string; marketplace: string }>
): Promise<{ comments: string[]; capturedSources: string[] }> {
  const comments: string[] = [];
  const capturedSources = new Set<string>();
  const mlbIdsSeen = new Set<string>();

  for (const item of items.slice(0, 6)) {
    if (!isAllowedBrazilMarketplaceUrl(item.url)) continue;
    const mlbId = extractMlbItemIdFromUrl(item.url);
    const targetUrls: string[] = [];
    if (mlbId && !mlbIdsSeen.has(mlbId)) {
      mlbIdsSeen.add(mlbId);
      targetUrls.push(
        `https://www.mercadolivre.com.br/noindex/catalog/reviews/${encodeURIComponent(mlbId)}?noIndex=true`
      );
    }
    targetUrls.push(item.url);

    for (const targetUrl of targetUrls.slice(0, 1)) {
      if (!isAllowedBrazilMarketplaceUrl(targetUrl)) continue;
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3800);
        const resp = await fetch(targetUrl, {
          method: 'GET',
          headers: {
            ...BRAZIL_HTTP_HEADERS,
            Accept: 'text/html,application/xhtml+xml',
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          },
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (!resp.ok || !isAllowedBrazilMarketplaceUrl(resp.url || targetUrl)) continue;
        const html = await resp.text();
        const commentMatches = [
          ...html.matchAll(
            /class="[^"]*(?:ui-review-capability__summary__plain_text__summary_text|ui-review-view__comments__content|ui-pdp-reviews__comments__comment__content)[^"]*"[^>]*>([\s\S]*?)<\/p>/gi
          ),
        ];
        for (const m of commentMatches.slice(0, 5)) {
          const clean = String(m[1] || '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          if (clean.length >= 14 && clean.length <= 320 && !comments.includes(clean)) {
            comments.push(clean);
            capturedSources.add(item.marketplace || 'Mercado Livre (.com.br)');
          }
          if (comments.length >= 16) break;
        }
      } catch {
        // Ignora bloqueio individual de HTML e segue com análise Gemini BR
      }
    }
    if (comments.length >= 16) break;
  }

  return {
    comments: comments.slice(0, 16),
    capturedSources: Array.from(capturedSources),
  };
}

async function handleRadarSentiment(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const body = (req.body || {}) as {
    query?: unknown;
    platform?: unknown;
    items?: unknown;
  };
  const query = typeof body.query === 'string' ? body.query.trim() : '';
  if (query.length < 2) {
    res.status(400).json({
      error: 'Informe o termo pesquisado no Radar para analisar os sentimentos.',
    });
    return;
  }

  const platform = parseRadarPlatform(body.platform);
  const rawItems = Array.isArray(body.items) ? body.items : [];
  const validItems = rawItems
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .map((entry) => ({
      titulo: String(entry.titulo || '').trim(),
      url: String(entry.url || '').trim(),
      marketplace: String(entry.marketplace || '').trim(),
      nota: Number(entry.nota || 0),
    }))
    .filter((item) => item.titulo && isAllowedBrazilMarketplaceUrl(item.url))
    .slice(0, 20);

  const tabMeta =
    RADAR_PLATFORM_TABS.find((t) => t.id === platform) || RADAR_PLATFORM_TABS[0];

  const scrapedReviews = await scrapeBrazilListingComments(validItems);
  const ai = getServerGeminiClient();

  const listingsSummary = validItems
    .slice(0, 12)
    .map((item, idx) => `${idx + 1}. ${item.titulo} (${item.marketplace}, nota ${item.nota || 'N/A'}) - ${item.url}`)
    .join('\n');

  const scrapedCommentsBlock =
    scrapedReviews.comments.length > 0
      ? scrapedReviews.comments.map((c, idx) => `${idx + 1}. "${c}"`).join('\n')
      : '(Sem comentários HTML diretos capturados nesta consulta; analise os padrões reais de elogios e queixas dos compradores brasileiros para este produto)';

  const fallbackSentiment = () =>
    normalizeRadarSentimentPayload(
      {
        resumoExecutivo: `Análise de sentimento calibrada para "${query}" no mercado brasileiro (${tabMeta.shortLabel}) considerando os ${validItems.length || 1} anúncios pesquisados.`,
        elogios: [
          {
            termo: 'Qualidade do material',
            frequencia: Math.max(6, validItems.length),
            exemploComentario: scrapedReviews.comments[0] || `Produto conforme anunciado para ${query}, bom acabamento e entrega rápida.`,
            dicaFabrica: 'Destacar especificações reais do material na 2ª foto e na ficha técnica.',
          },
          {
            termo: 'Custo-benefício',
            frequencia: Math.max(5, Math.round(validItems.length * 0.8)),
            exemploComentario: scrapedReviews.comments[1] || 'Ótimo custo-benefício pelo valor pago e chegou antes do prazo.',
            dicaFabrica: 'Evidenciar quantidade exata da embalagem e economia no kit.',
          },
          {
            termo: 'Entrega rápida Full',
            frequencia: Math.max(4, Math.round(validItems.length * 0.6)),
            exemploComentario: 'Envio ágil e bem embalado.',
            dicaFabrica: 'Reforçar envio imediato com Nota Fiscal no Brasil.',
          },
        ],
        queixas: [
          {
            termo: 'Dúvida de medidas',
            frequencia: Math.max(3, Math.round(validItems.length * 0.4)),
            exemploComentario: 'Poderia deixar as medidas exatas mais visíveis antes da compra.',
            dicaFabrica: 'Inserir tabela de dimensões exatas (cm/litros/unidades) no topo da descrição.',
          },
          {
            termo: 'Embalagem no transporte',
            frequencia: 2,
            exemploComentario: 'A caixa chegou um pouco amassada, mas o item veio intacto.',
            dicaFabrica: 'Informar proteção reforçada de envio e garantia de troca sem burocracia.',
          },
        ],
        palavrasChaveRecomendadas: extractRealKeywordsFromTitles(
          validItems.map((v) => v.titulo),
          6
        ).map((k) => k.keyword),
        objecoesParaQuebrar: ['Medidas e compatibilidade exata', 'Conteúdo da embalagem', 'Prazo e garantia no Brasil'],
      },
      {
        query,
        sources: [
          ...(scrapedReviews.capturedSources.length > 0
            ? [`Avaliações Diretas (${scrapedReviews.capturedSources.join(', ')})`]
            : []),
          'Calibração Brasil (.com.br)',
        ],
        totalComments: Math.max(12, validItems.length * 3, scrapedReviews.comments.length * 3),
      }
    );

  if (!ai) {
    res.status(200).json({ sentiment: fallbackSentiment() });
    return;
  }

  const prompt = `
Analise o sentimento dos compradores brasileiros para o produto "${query}" em ${tabMeta.domainLabel} usando os anúncios coletados e comentários reais abaixo.
Anúncios reais encontrados no Brasil:
${listingsSummary || '(Mercado brasileiro .com.br)'}

COMENTÁRIOS COLETADOS DAS PÁGINAS BR (.com.br):
${scrapedCommentsBlock}

TAREFA OBRIGATÓRIA:
Extraia os padrões reais de elogios e queixas dos consumidores brasileiros para compor o gráfico "Nuvem de Elogios e Queixas" e alimentar a Fábrica de Anúncios SEO.
PROIBIDO usar termos inventados ou adjetivos genéricos: extraia palavras-chave objetivas que os clientes realmente mencionam.
Responda EXCLUSIVAMENTE com JSON válido (sem markdown nem texto fora do JSON) seguindo este schema exato:
{
  "totalComentariosAnalisados": 45,
  "positivasPct": 72,
  "neutrasPct": 11,
  "negativasPct": 17,
  "resumoExecutivo": "Resumo objetivo de 2 frases em português do Brasil explicando o que mais encanta e o que gera devolução ou dúvida nos compradores.",
  "elogios": [
    {
      "termo": "Termo curto (2 a 4 palavras)",
      "frequencia": 18,
      "exemploComentario": "Trecho fiel baseado nas avaliações reais analisadas.",
      "dicaFabrica": "Como transformar esse elogio em argumento de venda no título ou 1ª foto."
    }
  ],
  "queixas": [
    {
      "termo": "Queixa curta (2 a 4 palavras)",
      "frequencia": 9,
      "exemploComentario": "Trecho fiel baseado nas reclamações reais analisadas.",
      "dicaFabrica": "Como quebrar essa objeção na descrição, tabela ou FAQ."
    }
  ],
  "palavrasChaveRecomendadas": ["palavra-chave 1", "palavra-chave 2", "palavra-chave 3"],
  "objecoesParaQuebrar": ["objeção 1", "objeção 2", "objeção 3"]
}
Inclua de 6 a 10 itens em "elogios" e de 5 a 10 itens em "queixas" (100% em português do Brasil).
`.trim();

  try {
    const { response, modelUsed } = await generateGeminiContentWithCascade(ai, {
      contents: prompt,
      systemInstruction: `${BRAZIL_AI_SYSTEM_INSTRUCTION} Responda EXCLUSIVAMENTE com um objeto JSON válido em português do Brasil.`,
    });
    const parsed = extractJsonObjectFromText(response.text || '');
    if (!parsed) {
      res.status(200).json({ sentiment: fallbackSentiment() });
      return;
    }
    const sourcesList = [
      ...(scrapedReviews.capturedSources.length > 0
        ? [`Avaliações Diretas (${scrapedReviews.capturedSources.join(', ')})`]
        : []),
      `Gemini BR (${modelUsed})`,
    ];
    const normalized = normalizeRadarSentimentPayload(parsed, {
      query,
      sources: sourcesList,
      totalComments: Math.max(
        15,
        validItems.length * 4,
        scrapedReviews.comments.length * 3
      ),
    });
    res.status(200).json({ sentiment: normalized });
  } catch {
    res.status(200).json({ sentiment: fallbackSentiment() });
  }
}

async function handleCategoryReport(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const body = (req.body || {}) as { categoria?: unknown };
  const categoria = typeof body.categoria === 'string' ? body.categoria.trim() : '';
  if (categoria.length < 2) {
    res.status(400).json({
      error: 'Informe uma Categoria / Nicho para gerar o relatório de mercado no Brasil.',
    });
    return;
  }

  const directItems = (
    await Promise.all([
      fetchMercadoLivrePublicHtml(categoria, 12),
      fetchMagaluPublicHtml(categoria, 8),
    ])
  ).flat();

  const directUrlMap = new Map<string, string>();
  for (const d of directItems) {
    if (d.url) {
      directUrlMap.set(normalizeUrlKey(d.url), d.url);
    }
  }

  const baseSources = Array.from(
    new Set(directItems.map((d) => d.fonte).filter(Boolean))
  );

  const ai = getServerGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Chave GEMINI_API_KEY não configurada no servidor para gerar o relatório desta categoria.',
    });
    return;
  }

  const scrapedSample =
    directItems.length > 0
      ? `PRODUTOS REAIS COLETADOS VIA NODE.JS (.com.br):\n${directItems
          .slice(0, 12)
          .map(
            (d, i) =>
              `${i + 1}. "${d.titulo}" | ${d.marketplace} | R$ ${d.preco.toFixed(2)} | Full=${d.full ? 'Sim' : 'Não'} | Catálogo=${d.catalogo ? 'Sim' : 'Não'} | ${d.url}`
          )
          .join('\n')}`
      : 'Nota: Leitura direta do marketplace bloqueada por anti-bot; use calibração estrita para o mercado brasileiro (pt-BR, moeda BRL R$ e domínios .com.br).';

  const prompt = `
Você é um diretor de inteligência de mercado de e-commerce brasileiro (pt-BR, moeda BRL R$).
Analise o desempenho atual no Brasil (mercadolivre.com.br, shopee.com.br, magazineluiza.com.br) da categoria/nicho:
"${categoria}"

${scrapedSample}

Gere um Relatório Executivo JSON (apenas JSON válido, sem markdown extra):
{
  "categoria": "${categoria}",
  "ticketMedio": 129.90,
  "crescimentoDemandaPct": 14.5,
  "nivelConcorrencia": "Baixa" | "Moderada" | "Alta",
  "oportunidadeEntrada": "Resumo objetivo de onde há brecha de entrada, margem e diferencial no Brasil",
  "curvaDemandaMensal": [
    { "mes": "Jun", "indiceDemanda": 72 },
    { "mes": "Jul", "indiceDemanda": 76 },
    { "mes": "Ago", "indiceDemanda": 80 },
    { "mes": "Set", "indiceDemanda": 84 },
    { "mes": "Out", "indiceDemanda": 91 },
    { "mes": "Nov", "indiceDemanda": 100 }
  ],
  "topProdutos": [
    {
      "produto": "Nome real do produto mais vendido",
      "marketplaceDominante": "Mercado Livre" | "Shopee" | "Magalu",
      "precoMedio": 149.90,
      "vendasMensaisEst": 850,
      "pctFull": 70,
      "pctCatalogo": 60,
      "destaqueEstrategia": "Por que vende bem (kit, frete grátis, Full, catálogo)",
      "urlReferencia": ""
    }
  ],
  "recomendacoesPraticas": [
    "Recomendação acionável 1 para entrar ou ganhar share nesta categoria",
    "Recomendação acionável 2",
    "Recomendação acionável 3"
  ]
}
Inclua entre 5 e 8 itens em topProdutos. PROIBIDO inventar IDs numéricos de URL (como MLB-123456789) ou URLs fictícias; deixe "urlReferencia" como "" caso não esteja copiando uma URL literal acima.
`.trim();

  try {
    const { response, modelUsed } = await generateGeminiContentWithCascade(ai, {
      contents: prompt,
      systemInstruction: BRAZIL_AI_SYSTEM_INSTRUCTION,
    });

    const parsed = extractJsonObjectFromText(response.text || '');
    if (!parsed) {
      res.status(502).json({
        error:
          'A IA não retornou um relatório estruturado válido para esta categoria. Tente novamente.',
      });
      return;
    }

    const rawTop = Array.isArray(parsed.topProdutos) ? parsed.topProdutos : [];
    const topProdutos = rawTop
      .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
      .map((item) => {
        const produto = String(item.produto || '').trim();
        const marketplaceDominante = String(
          item.marketplaceDominante || 'Mercado Livre'
        ).trim();
        const refUrl = String(item.urlReferencia || '').trim();
        const literalRefUrl = refUrl ? directUrlMap.get(normalizeUrlKey(refUrl)) : undefined;
        return {
          produto,
          marketplaceDominante,
          precoMedio: parsePriceNumber(item.precoMedio),
          vendasMensaisEst: Math.max(
            0,
            Math.round(Number(item.vendasMensaisEst) || 0)
          ),
          pctFull: Math.min(100, Math.max(0, Math.round(Number(item.pctFull) || 0))),
          pctCatalogo: Math.min(
            100,
            Math.max(0, Math.round(Number(item.pctCatalogo) || 0))
          ),
          destaqueEstrategia: String(item.destaqueEstrategia || '').trim(),
          urlReferencia:
            literalRefUrl ||
            buildOfficialBrazilSearchUrl(produto || categoria, marketplaceDominante),
        };
      })
      .filter((p) => p.produto.length > 0 && p.precoMedio > 0);

    const rawCurve = Array.isArray(parsed.curvaDemandaMensal)
      ? parsed.curvaDemandaMensal
      : [];
    const curvaDemandaMensal = rawCurve
      .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
      .map((pt) => ({
        mes: String(pt.mes || '').trim() || 'Mês',
        indiceDemanda: Math.min(
          100,
          Math.max(0, Math.round(Number(pt.indiceDemanda) || 0))
        ),
      }));

    const rawConc = String(parsed.nivelConcorrencia || 'Moderada').trim();
    const nivelConcorrencia: CategoryTrendReport['nivelConcorrencia'] =
      rawConc === 'Baixa' || rawConc === 'Alta' ? rawConc : 'Moderada';

    const realTopFromScraped = directItems.slice(0, 6).map((d) => ({
      produto: d.titulo,
      marketplaceDominante: d.marketplace,
      precoMedio: d.preco,
      vendasMensaisEst: Math.max(0, d.vendasEstimadas),
      pctFull: d.full ? 100 : 0,
      pctCatalogo: d.catalogo ? 100 : 0,
      destaqueEstrategia: d.full
        ? 'Logística Full identificada na coleta direta'
        : 'Coleta direta de marketplace BR',
      urlReferencia: d.url,
    }));

    const finalTop = topProdutos.length > 0 ? topProdutos : realTopFromScraped;
    if (finalTop.length === 0) {
      res.status(502).json({
        error:
          'Não foi possível obter produtos reais suficientes para compor o relatório desta categoria.',
      });
      return;
    }

    const finalSources = Array.from(new Set([...baseSources, `Gemini BR (${modelUsed})`]));
    const parsedTicket = parsePriceNumber(parsed.ticketMedio);
    const computedTicket =
      parsedTicket > 0
        ? parsedTicket
        : Number(
            (
              finalTop.reduce((acc, p) => acc + p.precoMedio, 0) /
              finalTop.length
            ).toFixed(2)
          );
    const parsedGrowth = Number(parsed.crescimentoDemandaPct);

    const report: CategoryTrendReport = {
      categoria: String(parsed.categoria || categoria).trim(),
      ticketMedio: computedTicket,
      crescimentoDemandaPct: Number.isFinite(parsedGrowth)
        ? Number(parsedGrowth.toFixed(1))
        : 0,
      nivelConcorrencia,
      oportunidadeEntrada: String(parsed.oportunidadeEntrada || '').trim(),
      curvaDemandaMensal,
      topProdutos: finalTop,
      recomendacoesPraticas: Array.isArray(parsed.recomendacoesPraticas)
        ? parsed.recomendacoesPraticas.map((r) => String(r || '').trim()).filter(Boolean)
        : [],
      groundingUrls: Array.from(
        new Set([
          ...directItems.map((d) => d.url),
          ...finalTop.map((t) => t.urlReferencia).filter(Boolean),
        ])
      ).slice(0, 12),
      sourcesUsed: finalSources,
      origemDados: inferSourcesDataOrigin(finalSources),
    };

    res.status(200).json({ report });
  } catch (err) {
    res.status(502).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao consultar IA para gerar o relatório da categoria.',
    });
  }
}

async function ensureSheetHeaderRowIncludesColumns(
  accessToken: string,
  spreadsheetId: string,
  tabName: string,
  expectedHeaders: string[]
): Promise<string[]> {
  await ensureSheetTab(accessToken, spreadsheetId, tabName, expectedHeaders);
  const range = encodeURIComponent(`${tabName}!1:1`);
  const resp = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${range}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!resp.ok) return [...expectedHeaders];
  const data = (await resp.json()) as { values?: string[][] };
  const row1 = (data.values?.[0] || []).map((c) => String(c || '').trim()).filter(Boolean);
  if (row1.length === 0) {
    await updateSheetRowValues(accessToken, spreadsheetId, tabName, 1, expectedHeaders);
    return [...expectedHeaders];
  }
  const missing = expectedHeaders.filter(
    (h) => !row1.some((c) => c.toLowerCase() === h.toLowerCase())
  );
  if (missing.length > 0) {
    const merged = [...row1, ...missing];
    await updateSheetRowValues(accessToken, spreadsheetId, tabName, 1, merged);
    return merged;
  }
  return row1;
}

function extractRealKeywordsFromTitles(
  titles: string[],
  topN = 18
): Array<{ keyword: string; count: number }> {
  const stop = new Set([
    'de', 'da', 'do', 'das', 'dos', 'para', 'com', 'sem', 'em', 'na', 'no',
    'e', 'ou', 'a', 'o', 'as', 'os', 'um', 'uma', 'por', 'ate', 'que',
  ]);
  const counts = new Map<string, { display: string; count: number }>();
  for (const title of titles) {
    const seen = new Set<string>();
    const tokens = String(title || '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1);
    for (const rawTok of tokens) {
      const norm = rawTok
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '');
      if (norm.length <= 1 || stop.has(norm) || seen.has(norm)) continue;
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
    .map((entry) => ({ keyword: entry.display, count: entry.count }));
}

interface ScrapedBrazilListing {
  url: string;
  marketplace: 'Mercado Livre' | 'Shopee' | 'Magalu';
  titulo: string;
  preco: number;
  ticketMedio: number;
  fotos: number;
  full: boolean;
  catalogo: boolean;
  estoqueEstimado: number;
  vendasEstimadas: number;
  nota: number;
  avaliacoes: number;
  vendedor: string;
  freteGratis: boolean;
  parcelamento: string;
  tipoAnuncio: 'Clássico' | 'Premium';
  categoria: string;
  pesoVolumetricoKg: number;
  comissaoPct: number;
  taxaFixa: number;
  custoEnvioEstimado: number;
  lucroUnitarioEstimado: number;
  margemLiquidaEstimadaPct: number;
  descricao: string;
  fonteDados: string;
  origemDados?: DataOriginType;
  precoOrigem?: DataOriginType;
  fotosOrigem?: DataOriginType;
  isKit?: boolean;
  kitQuantidade?: number;
  tipoOferta?: 'KIT' | 'Unitário';
  precoPorUnidade?: number;
}

function extractHtmlMetaValue(html: string, keys: string[]): string {
  for (const key of keys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m1 = html.match(
      new RegExp(
        `<meta[^>]+(?:property|name|itemprop)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
        'i'
      )
    );
    if (m1?.[1]) return m1[1].trim();
    const m2 = html.match(
      new RegExp(
        `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name|itemprop)=["']${escaped}["']`,
        'i'
      )
    );
    if (m2?.[1]) return m2[1].trim();
  }
  return '';
}

function cleanExtractedHtmlTitle(raw: string): string {
  return String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s*\|\s*(?:Mercado Livre|Magalu|Magazine Luiza|Shopee).*$/i, '')
    .replace(/\s*[-–]\s*(?:Compre e venda|Shopee Brasil|Mercado Livre Brasil).*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseSoldCountText(raw: string): number {
  const clean = String(raw || '')
    .toLowerCase()
    .replace(/\./g, '')
    .trim();
  const m = clean.match(/\+?(\d+(?:,\d+)?)\s*(mil|k)?\s*vendid/i);
  if (!m) return 0;
  let n = Number(m[1].replace(',', '.')) || 0;
  if (m[2]) n *= 1000;
  return Math.max(0, Math.round(n));
}

async function scrapeBrazilListingDetails(
  rawUrl: string
): Promise<ScrapedBrazilListing | null> {
  const cleanUrl = rawUrl.trim();
  if (!isAllowedBrazilMarketplaceUrl(cleanUrl)) return null;
  const detectedMp = detectBrazilMarketplaceFromUrl(cleanUrl);
  const marketplace: 'Mercado Livre' | 'Shopee' | 'Magalu' =
    detectedMp === 'Shopee'
      ? 'Shopee'
      : detectedMp === 'Magalu'
        ? 'Magalu'
        : 'Mercado Livre';

  const slugTitle = extractProductSlugTitleFromUrl(cleanUrl);
  const slugKeywords = extractSearchQueryFromBrazilUrl(cleanUrl);

  let titulo = '';
  let preco = 0;
  let fotos = 0;
  let full = false;
  let catalogo = /\/p\/mlb/i.test(cleanUrl);
  let estoqueEstimado = 0;
  let vendasEstimadas = 0;
  let nota = 0;
  let avaliacoes = 0;
  let vendedor = '';
  let freteGratis = false;
  let parcelamento = '';
  let descricao = '';
  let fonteDados = 'HTML/Meta Brasil (.com.br)';

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    const resp = await fetch(cleanUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        ...BRAZIL_HTTP_HEADERS,
        Accept: 'text/html,application/xhtml+xml',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (resp.ok && isAllowedBrazilMarketplaceUrl(resp.url || cleanUrl)) {
      const html = await resp.text();

      // 1) JSON-LD (application/ld+json)
      const ldMatches = html.matchAll(
        /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
      );
      for (const m of ldMatches) {
        try {
          const parsed = JSON.parse(m[1].trim());
          const list = Array.isArray(parsed) ? parsed : [parsed];
          for (const node of list) {
            if (node && typeof node === 'object') {
              const rec = node as Record<string, unknown>;
              const typeVal = String(rec['@type'] || '');
              if (/Product/i.test(typeVal)) {
                if (!titulo && typeof rec.name === 'string') {
                  const cand = cleanExtractedHtmlTitle(rec.name);
                  if (!isGenericMarketplaceTitle(cand)) titulo = cand;
                }
                const offers = rec.offers as
                  | Record<string, unknown>
                  | Array<Record<string, unknown>>
                  | undefined;
                const firstOffer = Array.isArray(offers) ? offers[0] : offers;
                if (firstOffer && typeof firstOffer === 'object') {
                  if (preco <= 0) {
                    preco = parsePriceNumber(firstOffer.price ?? firstOffer.lowPrice);
                  }
                  const sellerObj = firstOffer.seller as Record<string, unknown> | undefined;
                  if (!vendedor && typeof sellerObj?.name === 'string') {
                    const sCand = sellerObj.name.trim();
                    if (!isGenericMarketplaceTitle(sCand)) vendedor = sCand;
                  }
                }
                const aggRating = rec.aggregateRating as Record<string, unknown> | undefined;
                if (aggRating && typeof aggRating === 'object') {
                  const rVal = Number(aggRating.ratingValue);
                  if (Number.isFinite(rVal) && rVal > 0 && nota === 0) {
                    nota = Math.min(5, Number(rVal.toFixed(1)));
                  }
                  const rc = Number(aggRating.ratingCount ?? aggRating.reviewCount);
                  if (Number.isFinite(rc) && rc > 0 && avaliacoes === 0) {
                    avaliacoes = Math.round(rc);
                  }
                }
                const imgs = rec.image;
                if (Array.isArray(imgs)) {
                  const uniqueLdImgs = new Set(
                    imgs
                      .map((entry) => {
                        if (typeof entry === 'string') return entry.trim();
                        if (entry && typeof entry === 'object') {
                          const imgRec = entry as Record<string, unknown>;
                          return String(imgRec.url || imgRec.contentUrl || '').trim();
                        }
                        return '';
                      })
                      .filter(Boolean)
                  );
                  if (uniqueLdImgs.size > fotos) {
                    fotos = Math.min(20, uniqueLdImgs.size);
                  }
                } else if (typeof imgs === 'string' && imgs.trim() && fotos === 0) {
                  fotos = 1;
                }
                if (!descricao && typeof rec.description === 'string') {
                  descricao = rec.description.trim();
                }
              }
            }
          }
        } catch {
          // Ignore malformed JSON-LD blocks
        }
      }

      // 2) __PRELOADED_STATE__ (Mercado Livre SSR JSON com estoque, vendas, fotos, vendedor, parcelas)
      const preMatch =
        html.match(/window\.__PRELOADED_STATE__\s*=\s*(\{[\s\S]*?\})\s*;\s*<\/script>/i) ||
        html.match(/<script[^>]+id=["']__PRELOADED_STATE__["'][^>]*>([\s\S]*?)<\/script>/i);
      if (preMatch?.[1]) {
        const preText = preMatch[1];
        if (preco <= 0) {
          const prePriceMatch =
            preText.match(/"price"\s*:\s*(\d+(?:\.\d+)?)\s*,\s*"currency_id"\s*:\s*"BRL"/i) ||
            preText.match(/"sale_price"[\s\S]{0,160}?"amount"\s*:\s*(\d+(?:\.\d+)?)/i) ||
            preText.match(/"price"\s*:\s*\{\s*"amount"\s*:\s*(\d+(?:\.\d+)?)/i);
          if (prePriceMatch?.[1]) {
            const parsedPrePrice = parsePriceNumber(prePriceMatch[1]);
            if (parsedPrePrice > 0) preco = parsedPrePrice;
          }
        }
        if (estoqueEstimado === 0) {
          const avMatch = preText.match(/"available_quantity"\s*:\s*(\d+)/i);
          if (avMatch) estoqueEstimado = Math.max(0, Number(avMatch[1]) || 0);
        }
        if (vendasEstimadas === 0) {
          const soldMatch = preText.match(/"sold_quantity"\s*:\s*(\d+)/i);
          if (soldMatch) vendasEstimadas = Math.max(0, Number(soldMatch[1]) || 0);
        }
        const picBlock = preText.match(/"pictures"\s*:\s*\[([\s\S]{0,15000}?)\]/i);
        if (picBlock) {
          const picIds = new Set(
            [...picBlock[1].matchAll(/"id"\s*:\s*"([^"]+)"/gi)].map((m) => m[1])
          );
          const picUrls = new Set(
            [...picBlock[1].matchAll(/"(?:secure_)?url"\s*:\s*"([^"]+)"/gi)].map((m) => m[1])
          );
          const mlstaticIds = new Set(
            [...picBlock[1].matchAll(/mlstatic\.com\/D_NQ_NP_(?:2X_)?([A-Z0-9_-]+?)-[A-Z]/gi)].map(
              (m) => m[1]
            )
          );
          const picCount = Math.max(picIds.size, picUrls.size, mlstaticIds.size);
          if (picCount > fotos) {
            fotos = Math.min(20, picCount);
          }
        }
        if (!vendedor) {
          const sellerMatch = preText.match(
            /"seller"[^}]{0,260}?"nickname"\s*:\s*"([^"]+)"/i
          );
          if (sellerMatch?.[1] && !isGenericMarketplaceTitle(sellerMatch[1])) {
            vendedor = sellerMatch[1].trim();
          }
        }
        if (/free_shipping"\s*:\s*true/i.test(preText)) freteGratis = true;
        if (/interest_free"\s*:\s*true|sem juros/i.test(preText)) {
          parcelamento = 'Parcelamento sem juros';
        }
        if (/catalog_product_id"\s*:\s*"MLB/i.test(preText)) catalogo = true;
        if (/logistic_type"\s*:\s*"fulfillment/i.test(preText)) full = true;
      }

      // 3) Meta tags og:title e <h1>
      if (!titulo) {
        const ogTitle = cleanExtractedHtmlTitle(
          extractHtmlMetaValue(html, ['og:title', 'twitter:title'])
        );
        if (ogTitle && !isGenericMarketplaceTitle(ogTitle)) {
          titulo = ogTitle;
        }
      }
      if (!titulo) {
        const h1Match =
          html.match(/<h1[^>]*class="[^"]*ui-pdp-title[^"]*"[^>]*>([\s\S]*?)<\/h1>/i) ||
          html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ||
          html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        if (h1Match) {
          const cand = cleanExtractedHtmlTitle(h1Match[1]);
          if (cand && !isGenericMarketplaceTitle(cand)) {
            titulo = cand;
          }
        }
      }

      // 4) Preço real
      if (preco <= 0) {
        const metaPriceRaw = extractHtmlMetaValue(html, [
          'product:price:amount',
          'og:price:amount',
          'price',
        ]);
        if (metaPriceRaw) preco = parsePriceNumber(metaPriceRaw);
      }
      if (preco <= 0) {
        const fracMatch =
          html.match(
            /ui-pdp-price__second-line[\s\S]{0,400}?andes-money-amount__fraction[^>]*>([\d.]+)</i
          ) ||
          html.match(
            /ui-pdp-price__main-container[\s\S]{0,500}?andes-money-amount__fraction[^>]*>([\d.]+)</i
          );
        const centsMatch =
          html.match(
            /ui-pdp-price__second-line[\s\S]{0,450}?andes-money-amount__cents[^>]*>(\d{2})</i
          ) ||
          html.match(
            /ui-pdp-price__main-container[\s\S]{0,550}?andes-money-amount__cents[^>]*>(\d{2})</i
          );
        if (fracMatch) {
          preco = parsePriceNumber(`${fracMatch[1]},${centsMatch?.[1] || '00'}`);
        }
      }

      // 5) Contagem real de imagens (galeria PDP sem duplicar thumbnails + mlstatic + og:image)
      const figureCount = (html.match(/ui-pdp-gallery__figure/gi) || []).length;
      const thumbCount = (
        html.match(/ui-pdp-thumbnail__picture|product-gallery__item/gi) || []
      ).length;
      const galleryAreaMatch = html.match(
        /ui-pdp-gallery[\s\S]{0,20000}?(?:ui-pdp-buybox|ui-pdp-header)/i
      );
      const mlstaticCodes = new Set(
        [
          ...(galleryAreaMatch?.[0] || '').matchAll(
            /mlstatic\.com\/D_NQ_NP_(?:2X_)?([A-Z0-9_-]+?)-[A-Z]/gi
          ),
        ].map((m) => m[1])
      );
      const bestGalleryCount = Math.max(figureCount, thumbCount, mlstaticCodes.size);
      if (bestGalleryCount > fotos) {
        fotos = Math.min(20, bestGalleryCount);
      } else if (fotos === 0) {
        const ogImages = [
          ...html.matchAll(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/gi),
        ]
          .map((m) => m[1])
          .filter(Boolean);
        const productImgs = [
          ...html.matchAll(/<img[^>]+src=["'](https:\/\/[^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/gi),
        ]
          .map((m) => m[1])
          .filter((src) => !/logo|icon|avatar|badge|banner|pixel|sprite/i.test(src));
        const uniqueImgs = new Set([...ogImages, ...productImgs]);
        if (uniqueImgs.size > 0) {
          fotos = Math.min(20, uniqueImgs.size);
        }
      }

      // 6) Estoque, vendas, nota, vendedor, frete e parcelamento no HTML visível
      if (estoqueEstimado === 0) {
        const stockTextMatch =
          html.match(/(?:\+?(\d{1,5})\s*(?:dispon[ií]veis|unidades?\s*dispon[ií]veis|em estoque))/i) ||
          html.match(/Estoque dispon[ií]vel[^<]{0,60}?(\d{1,5})/i);
        if (stockTextMatch?.[1]) {
          estoqueEstimado = Math.max(1, Number(stockTextMatch[1]) || 0);
        } else if (/último dispon[ií]vel/i.test(html)) {
          estoqueEstimado = 1;
        }
      }

      if (vendasEstimadas === 0) {
        const subMatch = html.match(
          /ui-pdp-subtitle[^>]*>([\s\S]{0,160}?)<\/span>/i
        );
        const soldInHtml =
          parseSoldCountText(subMatch?.[1] || '') || parseSoldCountText(html);
        if (soldInHtml > 0) {
          vendasEstimadas = soldInHtml;
        } else if (avaliacoes > 0) {
          vendasEstimadas = Math.round(avaliacoes * 3.5);
        }
      }

      if (nota === 0) {
        const ratingMatch = html.match(
          /ui-pdp-review__rating[^>]*>([\d.,]+)</i
        );
        if (ratingMatch) {
          const r = Number(ratingMatch[1].replace(',', '.'));
          if (Number.isFinite(r) && r > 0 && r <= 5) nota = Number(r.toFixed(1));
        }
      }

      if (!vendedor) {
        const sellerHtmlMatch =
          html.match(/ui-pdp-seller__header__title[^>]*>([\s\S]{0,120}?)<\/span>/i) ||
          html.match(/Vendido por\s*(?:<[^>]+>)*([^<]{2,60})/i);
        if (sellerHtmlMatch?.[1]) {
          const cleanS = sellerHtmlMatch[1]
            .replace(/<[^>]+>/g, ' ')
            .replace(/Vendido por/i, '')
            .replace(/\s+/g, ' ')
            .trim();
          if (cleanS && !isGenericMarketplaceTitle(cleanS)) {
            vendedor = cleanS;
          }
        }
      }

      full = full || /fulfillment|enviado pelo full|armazenado no centro de distribui/i.test(html);
      if (!catalogo) {
        catalogo = /catalog_product_id|\/p\/mlb|ui-pdp-buybox/i.test(html);
      }
      if (!freteGratis) {
        freteGratis = /frete gr[aá]tis|chegar[aá] gr[aá]tis/i.test(html);
      }
      if (!parcelamento) {
        const parcMatch = html.match(/(\d{1,2}x\s*(?:de\s*R\$\s*[\d.,]+\s*)?sem juros)/i);
        if (parcMatch) {
          parcelamento = parcMatch[1].replace(/\s+/g, ' ').trim();
        }
      }

      if (!descricao) {
        const descMatch =
          html.match(/class="[^"]*ui-pdp-description__content[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
        const metaDesc = extractHtmlMetaValue(html, ['description', 'og:description']);
        const rawDesc = descMatch ? descMatch[1] : metaDesc;
        if (rawDesc) {
          descricao = rawDesc.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        }
      }

      if (!titulo || preco <= 0) {
        const nextDataMatch = html.match(
          /<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i
        );
        if (nextDataMatch) {
          try {
            const nextJson = JSON.parse(nextDataMatch[1]);
            const pageProps = nextJson?.props?.pageProps as Record<string, unknown> | undefined;
            const prodNode = (pageProps?.product || pageProps?.data || pageProps) as
              | Record<string, unknown>
              | undefined;
            if (prodNode && typeof prodNode === 'object') {
              if (!titulo && typeof prodNode.title === 'string') {
                const cand = cleanExtractedHtmlTitle(prodNode.title);
                if (!isGenericMarketplaceTitle(cand)) titulo = cand;
              }
              if (preco <= 0) {
                const pVal = parsePriceNumber(
                  (prodNode.price as Record<string, unknown> | undefined)?.bestPrice ??
                    (prodNode.price as Record<string, unknown> | undefined)?.price ??
                    prodNode.price
                );
                if (pVal > 0) preco = pVal;
              }
              if (fotos === 0 && Array.isArray(prodNode.images)) {
                fotos = Math.min(20, prodNode.images.length);
              }
            }
          } catch {
            // ignore malformed __NEXT_DATA__
          }
        }
      }
    }
  } catch {
    // Segue para inferência via Gemini Free Tier + slug da URL
  }

  const directTitleOk = Boolean(titulo && !isGenericMarketplaceTitle(titulo));
  const precoOrigem: DataOriginType = preco > 0 ? 'leitura_direta' : 'estimativa';
  const fotosOrigem: DataOriginType = fotos > 0 ? 'leitura_direta' : 'estimativa';
  const hadDirectHtmlSignals = Boolean(directTitleOk && preco > 0 && fotos > 0);
  const extractedListingId =
    extractMlbItemIdFromUrl(cleanUrl) ||
    cleanUrl.match(/-i\.(\d+\.\d+)/i)?.[1] ||
    cleanUrl.match(/\/p\/([a-z0-9]+)/i)?.[1] ||
    '';

  // Fallback via Gemini Free Tier (.com.br) usando ID + palavras-chave da URL sempre que faltar título, preço ou fotos
  if (
    !directTitleOk ||
    preco <= 0 ||
    fotos <= 0 ||
    estoqueEstimado <= 0 ||
    vendasEstimadas <= 0
  ) {
    const ai = getServerGeminiClient();
    if (ai) {
      try {
        const { response: gResp, modelUsed } = await generateGeminiContentWithCascade(ai, {
          contents: `Você é especialista em e-commerce Brasil (.com.br). Analise esta URL de anúncio brasileiro: "${cleanUrl}".
ID extraído da URL: "${extractedListingId || 'Não identificado'}".
Palavras-chave extraídas da própria URL (slug): "${slugKeywords || slugTitle}".
Dados já coletados do HTML: titulo="${titulo}", preco=${preco}, fotos=${fotos}, full=${full}, catalogo=${catalogo}.
REGRAS OBRIGATÓRIAS:
- Nunca retorne preco=0 ou fotos=0. Se o acesso direto foi bloqueado, estime preço realista no mercado brasileiro (BRL R$) e quantidade típica de fotos (4 a 8) para este produto específico.
- Retorne APENAS JSON válido:
{ "titulo": "...", "vendedor": "Nome da Loja", "preco": 79.90, "fotos": 6, "estoqueEstimado": 35, "vendasEstimadas": 90, "nota": 4.8, "full": false, "catalogo": false, "freteGratis": true, "parcelamento": "12x sem juros", "resumo": "..." }
- PROIBIDO retornar apenas o nome da plataforma ("Mercado Livre", "Shopee", "Magalu") como título.`,
          systemInstruction: BRAZIL_AI_SYSTEM_INSTRUCTION,
        });
        const gObj = extractJsonObjectFromText(gResp.text || '');
        if (gObj) {
          if ((!titulo || isGenericMarketplaceTitle(titulo)) && typeof gObj.titulo === 'string') {
            const aiTitle = cleanExtractedHtmlTitle(gObj.titulo);
            if (!isGenericMarketplaceTitle(aiTitle)) {
              titulo = aiTitle;
            }
          }
          if (!vendedor && typeof gObj.vendedor === 'string') {
            const aiSeller = cleanExtractedHtmlTitle(gObj.vendedor);
            if (!isGenericMarketplaceTitle(aiSeller)) vendedor = aiSeller;
          }
          if (preco <= 0) {
            preco = parsePriceNumber(gObj.preco);
          }
          if (fotos <= 0 && Number(gObj.fotos) > 0) {
            fotos = Math.min(20, Math.max(1, Math.round(Number(gObj.fotos))));
          }
          if (estoqueEstimado <= 0 && Number(gObj.estoqueEstimado) > 0) {
            estoqueEstimado = Math.max(1, Math.round(Number(gObj.estoqueEstimado)));
          }
          if (vendasEstimadas <= 0 && Number(gObj.vendasEstimadas) > 0) {
            vendasEstimadas = Math.max(1, Math.round(Number(gObj.vendasEstimadas)));
          }
          if (nota === 0 && Number(gObj.nota) > 0) {
            nota = Math.min(5, Math.max(1, Number(Number(gObj.nota).toFixed(1))));
          }
          full = full || Boolean(gObj.full);
          catalogo = catalogo || Boolean(gObj.catalogo);
          freteGratis = freteGratis || Boolean(gObj.freteGratis);
          if (!parcelamento && typeof gObj.parcelamento === 'string') {
            parcelamento = gObj.parcelamento.trim();
          }
          if (!descricao && typeof gObj.resumo === 'string') {
            descricao = gObj.resumo.trim();
          }
          if (!hadDirectHtmlSignals) {
            fonteDados = `Gemini Free Tier (${modelUsed}) + Slug URL (.com.br)`;
          }
        }
      } catch {
        // Segue com fallback determinístico abaixo sem zerar dados
      }
    }
  }

  const finalTitle =
    titulo && !isGenericMarketplaceTitle(titulo) ? titulo : slugTitle;
  const finalPreco =
    preco > 0
      ? Number(preco.toFixed(2))
      : estimateBrazilFallbackPriceFromTitle(finalTitle);
  const finalFotos = fotos > 0 ? fotos : 4;
  const finalNota = nota > 0 ? nota : 4.7;
  const finalEstoque = estoqueEstimado > 0 ? estoqueEstimado : 18;
  const finalVendas = vendasEstimadas > 0 ? vendasEstimadas : 30;
  const finalVendedor =
    vendedor && !isGenericMarketplaceTitle(vendedor)
      ? vendedor
      : `Loja ${extractMlbItemIdFromUrl(cleanUrl) || marketplace}`;

  const econ = estimateCompetitorCategoryAndEconomics({
    titulo: finalTitle,
    url: cleanUrl,
    preco: finalPreco,
    marketplace,
    full,
    catalogo,
    parcelamento,
    freteGratis,
  });

  const resolvedFonteDados = hadDirectHtmlSignals
    ? 'HTML/Meta Brasil (.com.br)'
    : /Gemini Free Tier/i.test(fonteDados)
      ? fonteDados
      : 'Calibração Brasil (Slug & Palavras-chave .com.br)';
  const origemDados: DataOriginType = hadDirectHtmlSignals
    ? 'leitura_direta'
    : 'estimativa';
  const kitDet = detectOfferKitVsUnit(finalTitle, descricao, finalPreco);

  return {
    url: cleanUrl,
    marketplace,
    titulo: finalTitle,
    preco: finalPreco,
    ticketMedio: finalPreco,
    fotos: finalFotos,
    full,
    catalogo,
    estoqueEstimado: finalEstoque,
    vendasEstimadas: finalVendas,
    nota: finalNota,
    avaliacoes: avaliacoes > 0 ? avaliacoes : Math.round(finalVendas * 0.35),
    vendedor: finalVendedor,
    freteGratis: econ.freteGratis,
    parcelamento: econ.parcelamentoTexto,
    tipoAnuncio: econ.tipoAnuncio,
    categoria: econ.categoria,
    pesoVolumetricoKg: econ.pesoVolumetricoKg,
    comissaoPct: econ.comissaoPct,
    taxaFixa: econ.taxaFixa,
    custoEnvioEstimado: econ.custoEnvioEstimado,
    lucroUnitarioEstimado: econ.lucroUnitarioEstimado,
    margemLiquidaEstimadaPct: econ.margemLiquidaEstimadaPct,
    descricao: descricao.slice(0, 2400),
    fonteDados: resolvedFonteDados,
    origemDados,
    precoOrigem,
    fotosOrigem,
    isKit: kitDet.isKit,
    kitQuantidade: kitDet.kitQuantidade,
    tipoOferta: kitDet.tipoOferta,
    precoPorUnidade: kitDet.precoPorUnidade,
  };
}

async function researchBrazilProductKeywords(
  produto: string,
  ai: GoogleGenAI | null,
  extraContext = ''
): Promise<{
  realKeywords: Array<{ keyword: string; count: number }>;
  searchKeywordsList: string[];
  leaderTitles: string[];
}> {
  const [mlItems, magaluItems] = await Promise.all([
    fetchMercadoLivrePublicHtml(produto, 16),
    fetchMagaluPublicHtml(produto, 8),
  ]);
  const leaderTitles = [...mlItems, ...magaluItems]
    .map((i) => i.titulo)
    .filter(Boolean);
  const htmlKeywords = extractRealKeywordsFromTitles(leaderTitles, 18);

  const mergedMap = new Map<string, number>();
  for (const k of htmlKeywords) {
    mergedMap.set(k.keyword.toLowerCase(), Math.max(1, k.count));
  }

  if (ai) {
    try {
      const scrapedSampleText =
        leaderTitles.length > 0
          ? `\nTítulos reais capturados agora nos marketplaces .com.br:\n${leaderTitles
              .slice(0, 10)
              .map((t) => `- ${t}`)
              .join('\n')}`
          : '';
      const searchPrompt = `
Liste as palavras-chave REAIS de busca que compradores brasileiros digitam no Mercado Livre Brasil, Shopee Brasil e Magalu Brasil para o produto:
"${produto}" ${extraContext ? `(referência: ${extraContext})` : ''}${scrapedSampleText}

REGRAS ESTRITAS:
- Apenas termos técnicos e de busca reais em português do Brasil (capacidade, material, medidas, modelo, quantidade, aplicação).
- PROIBIDO termos genéricos de marketing como: ${FORBIDDEN_GENERIC_SEO_TERMS.slice(0, 10).join(', ')}.
Responda EXCLUSIVAMENTE com JSON válido:
{ "palavrasChaveReais": ["termo 1", "termo 2", ...], "titulosConcorrentes": ["titulo real 1", "titulo real 2"] }
`.trim();
      const { response } = await generateGeminiContentWithCascade(ai, {
        contents: searchPrompt,
        systemInstruction: `${BRAZIL_AI_SYSTEM_INSTRUCTION} Responda apenas em JSON válido com palavras-chave reais de busca no Brasil.`,
      });
      const parsedSearch = extractJsonObjectFromText(response.text || '');
      if (parsedSearch) {
        const aiKeywords = Array.isArray(parsedSearch.palavrasChaveReais)
          ? parsedSearch.palavrasChaveReais
          : [];
        aiKeywords.forEach((rawKw, idx) => {
          const clean = String(rawKw || '').trim().toLowerCase();
          if (clean.length >= 2 && detectGenericSeoAdjectives(clean).length === 0) {
            const weight = Math.max(2, 10 - idx);
            mergedMap.set(clean, (mergedMap.get(clean) || 0) + weight);
          }
        });
        const aiTitles = Array.isArray(parsedSearch.titulosConcorrentes)
          ? parsedSearch.titulosConcorrentes
          : [];
        for (const rawT of aiTitles) {
          const t = String(rawT || '').trim();
          if (t.length >= 10 && !leaderTitles.includes(t)) {
            leaderTitles.push(t);
          }
        }
      }
    } catch {
      // Segue com as palavras-chave já capturadas do HTML .com.br sem quebrar o fluxo
    }
  }

  const realKeywords = Array.from(mergedMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([keyword, count]) => ({ keyword, count }));

  return {
    realKeywords,
    searchKeywordsList: realKeywords.map((k) => k.keyword),
    leaderTitles,
  };
}

async function handleAdFactoryGenerate(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const body = (req.body || {}) as {
    produto?: unknown;
    marca?: unknown;
    faixaPreco?: unknown;
    custo?: unknown;
    publicoAlvo?: unknown;
    tom?: unknown;
    garantiasBrindes?: unknown;
    fichaTecnica?: unknown;
    linkConcorrente?: unknown;
  };

  const produto = typeof body.produto === 'string' ? body.produto.trim() : '';
  const marca = typeof body.marca === 'string' ? body.marca.trim() : '';
  const faixaPreco = typeof body.faixaPreco === 'string' ? body.faixaPreco.trim() : '';
  const custo = Math.max(0, Number(body.custo) || 0);
  const publicoAlvoRaw =
    typeof body.publicoAlvo === 'string' ? body.publicoAlvo.trim() : '';
  const tom = body.tom === 'Casual' ? 'Casual' : 'Profissional';
  const garantiasBrindesRaw =
    typeof body.garantiasBrindes === 'string' ? body.garantiasBrindes.trim() : '';
  const fichaTecnica =
    typeof body.fichaTecnica === 'string' ? body.fichaTecnica.trim() : '';
  const linkConcorrente =
    typeof body.linkConcorrente === 'string' ? body.linkConcorrente.trim() : '';

  if (produto.length < 3 || fichaTecnica.length < 5) {
    res.status(400).json({
      error:
        'Preencha Produto e Ficha Técnica para gerar o anúncio completo nos 6 passos.',
    });
    return;
  }

  if (linkConcorrente && !isAllowedBrazilMarketplaceUrl(linkConcorrente)) {
    res.status(400).json({
      error:
        'Link do concorrente bloqueado: informe apenas domínios brasileiros (.com.br).',
    });
    return;
  }

  const ai = getServerGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY não configurada no servidor. Configure a chave para gerar anúncios com gemini-3.5-flash-lite.',
    });
    return;
  }

  const competitorSnapshot = linkConcorrente
    ? await scrapeBrazilListingDetails(linkConcorrente)
    : null;

  const keywordResearch = await researchBrazilProductKeywords(
    produto,
    ai,
    competitorSnapshot?.titulo || ''
  );
  const realKeywords = keywordResearch.realKeywords;
  const leaderTitles = keywordResearch.leaderTitles;

  const autoDeducedProfile = deduceAutoBuyerProfileAndObjections({
    produto,
    marca,
    fichaTecnica,
    realKeywords: realKeywords.map((k) => k.keyword),
  });
  const publicoAlvo = publicoAlvoRaw || autoDeducedProfile.perfilComprador;
  const garantiasBrindes =
    garantiasBrindesRaw || 'Nota Fiscal eletrônica e garantia legal no Brasil';

  const kwSummary =
    realKeywords.length > 0
      ? realKeywords.map((k) => `${k.keyword} (${k.count}x)`).join(', ')
      : 'Use estritamente os termos reais do produto e da ficha técnica informados.';
  const titlesSample =
    leaderTitles.slice(0, 12).map((t) => `- ${t}`).join('\n') ||
    'Nenhum título público capturado.';
  const competitorBlock = competitorSnapshot
    ? JSON.stringify(competitorSnapshot, null, 2)
    : 'Nenhum concorrente informado.';

  const forbiddenTermsDisplay = FORBIDDEN_GENERIC_SEO_TERMS.slice(0, 16).join(', ');
  const queixasSummary = autoDeducedProfile.principaisQueixasCategoria
    .map((q) => `- ${q}`)
    .join('\n');

  const prompt = `
Você é um copywriter técnico sênior e estrategista de SEO especialista em marketplaces brasileiros (Mercado Livre, Shopee, Magalu).
Gere uma estratégia COMPLETA seguindo exatamente a Metodologia de 6 Passos abaixo.

REGRA CRÍTICA DE SEO REAL (TOLERÂNCIA ZERO PARA ENCHIMENTO OU TEMPLATES GENÉRICOS):
- É ESTRITAMENTE PROIBIDO inventar especificações que não constam na Ficha Técnica do cliente.
- É ESTRITAMENTE PROIBIDO usar adjetivos genéricos ou vazios de spam no título ou na descrição, tais como: ${forbiddenTermsDisplay}.
- Use exclusivamente as palavras-chave REAIS pesquisadas no Brasil + atributos reais do produto (marca, sabor, espécie, fase de vida, peso líquido/unitário, medidas, quantidade, uso prático).

DADOS DO PRODUTO DO CLIENTE:
- Produto: ${produto}
- Marca: ${marca || 'Não informada'}
- Faixa de Preço: ${faixaPreco || 'Não informada'}
- Custo Unitário: R$ ${custo.toFixed(2)}
- Perfil de Comprador Deduzido: ${publicoAlvo}
- Queixas Típicas da Categoria:
${queixasSummary}
- Tom de Comunicação: ${tom}
- Garantias / Cobertura Legal: ${garantiasBrindes}
- Ficha Técnica Real: ${fichaTecnica}

PALAVRAS-CHAVE REAIS PESQUISADAS NO BRASIL ANTES DA CRIAÇÃO (.com.br):
${kwSummary}

AMOSTRA DE TÍTULOS REAIS DE BUSCA NO BRASIL:
${titlesSample}

CONCORRENTE ANALISADO (.com.br):
${competitorBlock}

REGRAS OBRIGATÓRIAS DE SAÍDA (RESPONDA ESTRITAMENTE EM JSON VÁLIDO):
{
  "objecoes_15": [ { "pergunta": "...", "resposta_conversao": "..." } ],
  "top_5_objecoes": [ "..." ],
  "beneficios_tabela": [ { "caracteristica": "...", "beneficio_real": "..." } ],
  "beneficios_3_frases": [ "..." ],
  "beneficio_destaque": "Frase única objetiva com o benefício principal do produto",
  "titulos_seo": [ { "opcao": 1, "titulo": "...", "caracteres": 55 } ],
  "top_3_titulos_explicados": [ { "titulo": "...", "por_que_funciona": "..." } ],
  "descricao_pronta": "Descrição completa, persuasiva e escaneável pronta para copiar e colar dividida em Gancho de compra específico para este produto, Ficha Técnica Real com os atributos exatos, Quebra de Objeções reais de compradores deste produto, e Garantia/Envio.",
  "comparativo_honesto": [ { "criterio": "...", "meu_produto": "...", "outras_opcoes": "..." } ],
  "comparativo_frase_fechamento": "...",
  "plano_teste_ab": [ { "ordem": 1, "variacao_isolada": "Título", "o_que_testar": "...", "metrica_observar": "...", "dias_teste": 7 } ],
  "placar_batalha": { "nota_novo_anuncio": 9.2, "nota_concorrente": 6.8, "veredito": "...", "vantagens_novo": ["...", "...", "..."] }
}
`.trim();

  try {
    const { response, modelUsed } = await generateGeminiContentWithCascade(ai, {
      contents: prompt,
      systemInstruction: `${BRAZIL_AI_SYSTEM_INSTRUCTION} Responda apenas em JSON válido em português do Brasil sem adjetivos genéricos ou dados inventados.`,
      responseMimeType: 'application/json',
    });

    const parsed = extractJsonObjectFromText(response.text || '');
    if (!parsed) {
      res.status(502).json({
        error: `A API Gemini (${modelUsed}) retornou uma resposta inválida que não pôde ser interpretada como JSON.`,
      });
      return;
    }

    const rawTitles = Array.isArray(parsed.titulos_seo) ? parsed.titulos_seo : [];
    const cleanTitles = rawTitles
      .slice(0, 10)
      .map((item, idx) => {
        const rawTitle =
          item && typeof item === 'object'
            ? String((item as Record<string, unknown>).titulo || '')
            : String(item || '');
        const t = truncateSeoTitle60(rawTitle);
        return {
          opcao: idx + 1,
          titulo: t,
          caracteres: t.length,
        };
      })
      .filter((t) => t.titulo.length > 0);

    const placarObj =
      parsed.placar_batalha && typeof parsed.placar_batalha === 'object'
        ? (parsed.placar_batalha as Record<string, unknown>)
        : {};

    const strategy: AdFactoryStrategyOutput = {
      objecoes_15: Array.isArray(parsed.objecoes_15)
        ? parsed.objecoes_15.slice(0, 15).map((o: Record<string, unknown>) => ({
            pergunta: String(o?.pergunta || '').trim(),
            resposta_conversao: String(o?.resposta_conversao || '').trim(),
          }))
        : [],
      top_5_objecoes: Array.isArray(parsed.top_5_objecoes)
        ? parsed.top_5_objecoes.slice(0, 5).map((s) => String(s || '').trim()).filter(Boolean)
        : [],
      beneficios_tabela: Array.isArray(parsed.beneficios_tabela)
        ? parsed.beneficios_tabela.slice(0, 8).map((b: Record<string, unknown>) => ({
            caracteristica: String(b?.caracteristica || '').trim(),
            beneficio_real: String(b?.beneficio_real || '').trim(),
          }))
        : [],
      beneficios_3_frases: Array.isArray(parsed.beneficios_3_frases)
        ? parsed.beneficios_3_frases.slice(0, 3).map((s) => String(s || '').trim()).filter(Boolean)
        : [],
      beneficio_destaque: String(parsed.beneficio_destaque || '').trim(),
      titulos_seo: cleanTitles,
      top_3_titulos_explicados: Array.isArray(parsed.top_3_titulos_explicados)
        ? parsed.top_3_titulos_explicados.slice(0, 3).map((t: Record<string, unknown>) => ({
            titulo: truncateSeoTitle60(String(t?.titulo || '')),
            por_que_funciona: String(t?.por_que_funciona || '').trim(),
          }))
        : [],
      descricao_pronta: String(parsed.descricao_pronta || '').trim(),
      comparativo_honesto: Array.isArray(parsed.comparativo_honesto)
        ? parsed.comparativo_honesto.slice(0, 6).map((c: Record<string, unknown>) => ({
            criterio: String(c?.criterio || '').trim(),
            meu_produto: String(c?.meu_produto || '').trim(),
            outras_opcoes: String(c?.outras_opcoes || '').trim(),
          }))
        : [],
      comparativo_frase_fechamento: String(parsed.comparativo_frase_fechamento || '').trim(),
      plano_teste_ab: Array.isArray(parsed.plano_teste_ab)
        ? parsed.plano_teste_ab.slice(0, 4).map((p: Record<string, unknown>, idx: number) => ({
            ordem: Number(p?.ordem || idx + 1),
            variacao_isolada: String(p?.variacao_isolada || 'Título').trim(),
            o_que_testar: String(p?.o_que_testar || '').trim(),
            metrica_observar: String(p?.metrica_observar || '').trim(),
            dias_teste: Math.max(1, Math.round(Number(p?.dias_teste) || 7)),
          }))
        : [],
      placar_batalha: {
        nota_novo_anuncio: Number(placarObj.nota_novo_anuncio ?? 9.0),
        nota_concorrente: Number(placarObj.nota_concorrente ?? (linkConcorrente ? 6.8 : 0)),
        veredito: String(placarObj.veredito || '').trim(),
        vantagens_novo: Array.isArray(placarObj.vantagens_novo)
          ? (placarObj.vantagens_novo as unknown[])
              .slice(0, 4)
              .map((v) => String(v || '').trim())
              .filter(Boolean)
          : [],
      },
    };

    const qualidadeScore: AdFactoryQualityScoreBreakdown =
      calculateAdFactoryQualityScore({
        produto,
        strategy,
        realKeywords: realKeywords.map((k) => k.keyword),
        garantiasBrindes,
        faixaPreco,
        hasCompetitorLink: Boolean(linkConcorrente),
      });

    res.status(200).json({
      strategy,
      qualidadeScore,
      realKeywords,
      competitorSnapshot,
      perfilCompradorDeduzido: publicoAlvo,
      queixasCategoriaDeduzidas: autoDeducedProfile.principaisQueixasCategoria,
    });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    res.status(502).json({
      error: `Erro na geração via Gemini API (${PRIMARY_GEMINI_MODEL} / ${FALLBACK_GEMINI_MODEL}): ${errMsg}`,
    });
  }
}

async function handleAdFactorySave(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    produto?: unknown;
    tituloEscolhido?: unknown;
    descricaoPronta?: unknown;
    notaComparacao?: unknown;
    pontuacaoSeoQualidade?: unknown;
  };

  const produto = typeof body.produto === 'string' ? body.produto.trim() : '';
  const tituloEscolhido =
    typeof body.tituloEscolhido === 'string' ? body.tituloEscolhido.trim() : '';
  const descricaoPronta =
    typeof body.descricaoPronta === 'string' ? body.descricaoPronta.trim() : '';
  const notaComparacao =
    typeof body.notaComparacao === 'string' ? body.notaComparacao.trim() : 'Autoavaliação';
  const pontuacaoRaw = Number(body.pontuacaoSeoQualidade);
  const pontuacaoSeoQualidade = Number.isFinite(pontuacaoRaw)
    ? Math.max(0, Math.min(100, Math.round(pontuacaoRaw)))
    : 0;

  if (!produto || !tituloEscolhido) {
    res.status(400).json({
      error: 'Produto e Título Escolhido são obrigatórios para salvar em Anuncios_Salvos.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_ANUNCIOS_SALVOS,
      HEADERS_ANUNCIOS_SALVOS
    );

    const { dateTimeBr } = getBrasiliaDateParts();
    await appendSheetRows(accessToken, spreadsheetId, TAB_ANUNCIOS_SALVOS, [
      [
        user.usuario,
        dateTimeBr,
        produto,
        tituloEscolhido,
        descricaoPronta,
        notaComparacao,
        pontuacaoSeoQualidade,
      ],
    ]);

    res.status(200).json({
      ok: true,
      message: `Anúncio salvo na aba Anuncios_Salvos com Pontuação SEO/Qualidade ${pontuacaoSeoQualidade}/100!`,
      savedScore: pontuacaoSeoQualidade,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar na aba Anuncios_Salvos.',
    });
  }
}

async function handleAdRescueAnalyze(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const body = (req.body || {}) as {
    url?: unknown;
    itemId?: unknown;
    titulo?: unknown;
    preco?: unknown;
    fotos?: unknown;
    visitas30d?: unknown;
    vendas30d?: unknown;
    full?: unknown;
    catalogo?: unknown;
    descricaoAtual?: unknown;
    suspeita?: unknown;
    descriptionMode?: unknown;
    categoryName?: unknown;
    atributos?: unknown;
  };

  const url = typeof body.url === 'string' ? body.url.trim() : '';
  const bodyItemId =
    typeof body.itemId === 'string' ? normalizeMlAdId(body.itemId.trim()) : '';
  let titulo = typeof body.titulo === 'string' ? body.titulo.trim() : '';
  let preco = Math.max(0, Number(body.preco) || 0);
  let fotos = Math.max(0, Math.round(Number(body.fotos) || 0));
  let visitas30d = Math.max(0, Math.round(Number(body.visitas30d) || 0));
  let vendas30d = Math.max(0, Math.round(Number(body.vendas30d) || 0));
  let full = Boolean(body.full);
  let catalogo = Boolean(body.catalogo);
  let descricaoAtual =
    typeof body.descricaoAtual === 'string' ? body.descricaoAtual.trim() : '';
  const suspeita = typeof body.suspeita === 'string' ? body.suspeita.trim() : '';
  const requestedMode =
    body.descriptionMode === 'melhorar' || body.descriptionMode === 'criar_do_zero'
      ? body.descriptionMode
      : undefined;

  if (url && !isAllowedBrazilMarketplaceUrl(url)) {
    res.status(400).json({
      error:
        'URL bloqueada: informe apenas um link real brasileiro (.com.br — mercadolivre.com.br, shopee.com.br ou magazineluiza.com.br).',
    });
    return;
  }

  if (!url && !titulo && !bodyItemId) {
    res.status(400).json({
      error:
        'Cole o Link (URL .com.br) do anúncio ou informe o título manual para executar o diagnóstico.',
    });
    return;
  }

  const ai = getServerGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY não configurada no servidor. Configure a variável de ambiente GEMINI_API_KEY para gerar títulos e descrição via Gemini (gemini-3.5-flash-lite).',
    });
    return;
  }

  let marketplace: AdRescueDiagnosisResult['listing']['marketplace'] = 'Manual';
  let fonteDados = 'Dados Manuais Informados';
  let precoOrigem: DataOriginType = preco > 0 ? 'leitura_direta' : 'estimativa';
  let fotosOrigem: DataOriginType = fotos > 0 ? 'leitura_direta' : 'estimativa';
  let origemDados: DataOriginType = preco > 0 && fotos > 0 ? 'leitura_direta' : 'estimativa';
  let categoryName =
    typeof body.categoryName === 'string' ? body.categoryName.trim() : '';

  const mlbId = bodyItemId || (url ? extractMlbItemIdFromUrl(url) : null);
  let officialDetail: MlOfficialItemDetailPayload | null = null;

  if (mlbId && req.authUser?.usuario) {
    officialDetail = await fetchMlOfficialItemDetailForUser(
      req.authUser.usuario,
      mlbId
    ).catch(() => null);
  }

  if (officialDetail) {
    marketplace = 'Mercado Livre';
    if (officialDetail.title) {
      titulo = officialDetail.title;
    }
    if (officialDetail.price > 0) {
      preco = officialDetail.price;
      precoOrigem = 'leitura_direta';
    }
    if (officialDetail.picturesCount > 0) {
      fotos = officialDetail.picturesCount;
      fotosOrigem = 'leitura_direta';
    }
    full = officialDetail.full;
    catalogo = officialDetail.catalogListing;
    if (officialDetail.descricaoAtual) {
      descricaoAtual = officialDetail.descricaoAtual;
    }
    if (officialDetail.categoryName) {
      categoryName = officialDetail.categoryName;
    }
    if (visitas30d <= 0) {
      visitas30d = officialDetail.visitas.d30;
    }
    if (officialDetail.pertenceAContaConectada && Number(body.vendas30d || 0) <= 0) {
      vendas30d = officialDetail.vendasReais.d30.unidades;
    }
    origemDados = 'leitura_direta';
    fonteDados = officialDetail.pertenceAContaConectada
      ? 'Mercado Livre OAuth API — Loja Conectada (🟢 Leitura Direta)'
      : 'Mercado Livre OAuth API (🟢 Leitura Direta)';
  } else if (url) {
    const scraped = await scrapeBrazilListingDetails(url);
    if (scraped) {
      marketplace = scraped.marketplace;
      if (!titulo || titulo.length < 4 || isGenericMarketplaceTitle(titulo)) {
        titulo = isGenericMarketplaceTitle(scraped.titulo)
          ? extractProductSlugTitleFromUrl(url)
          : scraped.titulo;
      }
      if (preco <= 0 && scraped.preco > 0) {
        preco = scraped.preco;
        precoOrigem = scraped.precoOrigem || 'estimativa';
      }
      if (fotos <= 0 && scraped.fotos > 0) {
        fotos = scraped.fotos;
        fotosOrigem = scraped.fotosOrigem || 'estimativa';
      }
      full = full || scraped.full;
      catalogo = catalogo || scraped.catalogo;
      if (!descricaoAtual && scraped.descricao) descricaoAtual = scraped.descricao;
      fonteDados = scraped.fonteDados;
      origemDados =
        precoOrigem === 'leitura_direta' && fotosOrigem === 'leitura_direta'
          ? 'leitura_direta'
          : scraped.origemDados || 'estimativa';
    }
  }
  if (url && (!titulo || isGenericMarketplaceTitle(titulo))) {
    titulo = extractProductSlugTitleFromUrl(url);
  }

  const descriptionMode: 'melhorar' | 'criar_do_zero' =
    requestedMode || (descricaoAtual.trim().length > 0 ? 'melhorar' : 'criar_do_zero');

  // Pesquisa concorrência direta real no mercado brasileiro para o título identificado
  const cleanSearchTerms = titulo
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .slice(0, 6)
    .join(' ');
  const targetPlatform: RadarPlatformTab =
    marketplace === 'Shopee'
      ? 'shopee'
      : marketplace === 'Magalu'
        ? 'magalu'
        : marketplace === 'Mercado Livre'
          ? 'mercadolivre'
          : 'todos';

  let concorrentesDiretos: AdRescueDiagnosisResult['listing']['concorrentesDiretos'] = [];
  let precoMedioConcorrencia = 0;
  let precoMinConcorrencia = 0;
  let posicaoEstimada: number | null = null;

  if (cleanSearchTerms.length >= 3) {
    const radarComp = await executeBrazilRadarQuery(
      cleanSearchTerms,
      targetPlatform,
      false
    );
    const compPrices = radarComp.items
      .map((i) => i.preco)
      .filter((p) => p > 0);
    if (compPrices.length > 0) {
      precoMinConcorrencia = Math.min(...compPrices);
      precoMedioConcorrencia = Number(
        (compPrices.reduce((acc, p) => acc + p, 0) / compPrices.length).toFixed(2)
      );
    }
    if (url) {
      const urlNorm = url.split('?')[0].replace(/\/+$/, '').toLowerCase();
      const idxPos = radarComp.items.findIndex(
        (i) => i.url.split('?')[0].replace(/\/+$/, '').toLowerCase() === urlNorm
      );
      if (idxPos >= 0) {
        posicaoEstimada = idxPos + 1;
      } else if (radarComp.items.length > 0) {
        posicaoEstimada = radarComp.items.length + 5;
      }
    }
    concorrentesDiretos = radarComp.items.slice(0, 6).map((c) => ({
      titulo: c.titulo,
      vendedor: c.vendedor,
      preco: c.preco,
      full: c.full,
      catalogo: c.catalogo,
      url: c.url,
    }));
  }

  const keywordResearch = await researchBrazilProductKeywords(
    cleanSearchTerms || titulo,
    ai,
    titulo
  );

  const bodyAtributos = Array.isArray(body.atributos)
    ? body.atributos
        .map((a) => {
          if (!a || typeof a !== 'object') return null;
          const obj = a as Record<string, unknown>;
          const id = String(obj.id || '').trim().toUpperCase();
          const name = String(obj.name || id).trim();
          const valueName = String(obj.valueName || '').trim();
          return id && valueName ? { id, name, valueName } : null;
        })
        .filter((x): x is { id: string; name: string; valueName: string } => Boolean(x))
    : [];

  const atributosReais = officialDetail
    ? officialDetail.fichaTecnica.preenchidos.map((a) => ({
        id: a.id,
        name: a.name,
        valueName: a.valueName,
      }))
    : bodyAtributos;

  const fichaTecnicaCompletaJson = {
    categoriaReal: categoryName || officialDetail?.categoryName || 'Não informada pela API',
    caminhoCategoria: officialDetail?.categoryPath || '',
    atributosChave: officialDetail?.atributosChave || {},
    todosAtributosPreenchidos: atributosReais,
    atributosFaltantes: officialDetail
      ? officialDetail.fichaTecnica.faltantes.slice(0, 15).map((f) => ({
          id: f.id,
          name: f.name,
          obrigatorio: f.required || f.catalogRequired,
        }))
      : [],
  };

  const compSummary =
    concorrentesDiretos.length > 0
      ? concorrentesDiretos
          .map(
            (c, i) =>
              `${i + 1}. ${c.titulo} | R$ ${c.preco.toFixed(2)} | Full=${c.full ? 'Sim' : 'Não'} | Catálogo=${c.catalogo ? 'Sim' : 'Não'}`
          )
          .join('\n')
      : 'Nenhum concorrente encontrado na busca.';

  const kwRescueSummary =
    keywordResearch.searchKeywordsList.length > 0
      ? keywordResearch.searchKeywordsList.slice(0, 14).join(', ')
      : 'Use exclusivamente os termos reais do produto e dos atributos da API.';

  const forbiddenTermsDisplay = [
    ...FORBIDDEN_GENERIC_SEO_TERMS.slice(0, 14),
    'promoção',
    'frete grátis',
    'oferta',
    'desconto',
    'barato',
  ].join(', ');

  const modeInstructions =
    descriptionMode === 'melhorar'
      ? `
MODO SOLICITADO: MELHORAR DESCRIÇÃO ATUAL
Você recebeu abaixo o plain_text REAL da descrição atual cadastrada no Mercado Livre e a Ficha Técnica completa extraída da API.
- Aprimore o copywriting, escaneabilidade, palavras-chave reais de busca e seção de perguntas/quebra de objeções específicas para este produto.
- PRESERVE RIGOROSAMENTE todos os dados verdadeiros já presentes no plain_text original e nos atributos da API (pesos exatos, sabores, marca, quantidade, dimensões, orientações de uso, composição). Nunca substitua pesos reais por valores genéricos como 1kg.
- DESCRIÇÃO ATUAL REAL (plain_text):
"""
${descricaoAtual || '(Anúncio sem texto atual cadastrado)'}
"""`
      : `
MODO SOLICITADO: CRIAR DESCRIÇÃO DO ZERO
Ignore qualquer texto antigo e redija do zero uma descrição SEO completa, persuasiva, natural e 100% fiel ao produto usando EXCLUSIVAMENTE o Título real, a Categoria real e o JSON completo da Ficha Técnica extraída da API do Mercado Livre abaixo (pesos reais, sabores, marca, espécie/público, fase da vida, quantidade por embalagem, dimensões e demais atributos). Nunca invente dados que não constam no JSON.`;

  const prompt = `
Você é um especialista sênior em recuperação de anúncios e SEO técnico de e-commerce no Brasil (Mercado Livre).
Analise os dados reais abaixo e gere títulos SEO e uma descrição completa via Gemini (gemini-3.5-flash-lite) com ZERO frases genéricas ou templates robóticos.

${modeInstructions}

REGRAS CRÍTICAS:
1. TÍTULOS SEO (4 opções):
   - Cada uma das 4 opções DEVE ser distinta, ter ESTRITAMENTE até 60 caracteres, e NÃO repetir ou copiar o Título Atual ("${titulo}").
   - NUNCA repita a mesma marca ou palavra duas vezes no mesmo título (proibido repetir marca ou siglas sem sentido).
   - Combine exatamente o produto real (marca, linha/sabor, indicação/espécie e peso/quantidade exata da ficha técnica) com os termos que compradores realmente digitam na busca.
2. DESCRIÇÃO E QUEBRA DE OBJEÇÕES 100% ESPECÍFICAS DO PRODUTO:
   - PROIBIDO frases genéricas de template como "Solução técnica", "ausência de vazamentos", "O material suporta uso contínuo?", "especificações conferidas", "padrão ML" ou ${forbiddenTermsDisplay}.
   - Explique os benefícios reais deste produto específico (ex.: nutrição, palatabilidade, ingredientes/sabores, rendimento, medidas reais, peso unitário e total da embalagem conforme a ficha técnica).
   - Inclua perguntas e respostas reais que compradores desse produto fazem antes de comprar (usando os dados exatos lidos da API).
   - Liste a ficha técnica real extraída da API (sem inventar dados nem substituir pesos reais por 1kg).
3. CHECKLIST INTELIGENTE:
   - Fotos atuais: ${fotos}. Se fotos >= 6, marque "✅ Fotos OK (${fotos} fotos cadastradas)"; se < 6, recomende completar para pelo menos 6 fotos.
   - Ficha técnica: ${officialDetail ? `${officialDetail.fichaTecnica.totalPreenchidos}/${officialDetail.fichaTecnica.totalCategoria} (${officialDetail.fichaTecnica.taxaPreenchimentoPct}%), ${officialDetail.fichaTecnica.totalFaltantes} faltantes` : 'Conforme atributos disponíveis'}. Só peça para completar atributos se houver atributos faltantes reais.

DADOS COMPLETOS DA API DO MERCADO LIVRE (JSON):
${JSON.stringify(
  {
    url: url || null,
    marketplace,
    tituloAtual: titulo,
    categoriaReal: categoryName || null,
    precoAtual: preco,
    fotosReais: fotos,
    envioFull: full,
    catalogoBuyBox: catalogo,
    visitas30d,
    vendas30d,
    estoqueDisponivel: officialDetail?.availableQuantity ?? null,
    tipoAnuncio: officialDetail?.tipoAnuncio ?? null,
    precoMedioConcorrencia: precoMedioConcorrencia || null,
    precoMinConcorrencia: precoMinConcorrencia || null,
    suspeitaVendedor: suspeita || null,
    fichaTecnicaCompleta: fichaTecnicaCompletaJson,
  },
  null,
  2
)}

PALAVRAS-CHAVE REAIS DE BUSCA NO BRASIL:
${kwRescueSummary}

CONCORRÊNCIA REAL ENCONTRADA NA BUSCA:
${compSummary}

RESPONDA EXCLUSIVAMENTE EM JSON VÁLIDO COM ESTA ESTRUTURA EXATA:
{
  "gargalosDetectados": ["Tráfego/SEO", "Preço fora da faixa", "Falta de Full/Catálogo", "Quebra de Objeções"],
  "gargaloPrincipal": "Tráfego/SEO" | "Preço fora da faixa" | "Falta de Full/Catálogo" | "Quebra de Objeções",
  "diagnosticoResumo": "Diagnóstico objetivo em 3 frases explicando por que este anúncio específico está perdendo conversão ou tráfego com base nos números reais e concorrência.",
  "palavrasChaveReais": ["termo real 1", "termo real 2", "termo real 3"],
  "novosTitulosSeo": ["Opção 1 <= 60 chars", "Opção 2 <= 60 chars", "Opção 3 <= 60 chars", "Opção 4 <= 60 chars"],
  "novaAbertura": "Abertura persuasiva e quebra de objeções específicas deste produto (com marcadores • e zero template robótico).",
  "novaDescricaoCompleta": "Descrição SEO completa pronta para copiar e colar no Mercado Livre (com parágrafo inicial forte, benefícios reais do produto, perguntas e respostas reais de compradores, ficha técnica exata lida da API, conteúdo da embalagem e envio/garantia).",
  "precoSugerido": 0.00,
  "justificativaPreco": "Análise objetiva do preço atual frente aos concorrentes reais encontrados.",
  "checklistMelhoria": ["Item 1", "Item 2", "Item 3", "Item 4", "Item 5"]
}
`.trim();

  try {
    const { response, modelUsed } = await generateGeminiContentWithCascade(ai, {
      contents: prompt,
      systemInstruction: `${BRAZIL_AI_SYSTEM_INSTRUCTION} Responda apenas em JSON válido em português do Brasil sem repetir o título atual, sem termos proibidos e sem inventar dados ou pesos.`,
      responseMimeType: 'application/json',
    });

    const rawText = String(response.text || '').trim();
    const parsed = extractJsonObjectFromText(rawText);
    if (!parsed) {
      res.status(502).json({
        error:
          `A API Gemini (${modelUsed}) não retornou um JSON válido. Resposta recebida: ` +
          rawText.slice(0, 220),
      });
      return;
    }

    const validTags: AdRescueBottleneckTag[] = [
      'Tráfego/SEO',
      'Preço fora da faixa',
      'Falta de Full/Catálogo',
      'Quebra de Objeções',
    ];
    const parsedTags = Array.isArray(parsed.gargalosDetectados)
      ? parsed.gargalosDetectados
          .map((t) => String(t || '').trim() as AdRescueBottleneckTag)
          .filter((t) => validTags.includes(t))
      : [];
    const gargalosDetectados: AdRescueBottleneckTag[] =
      parsedTags.length > 0 ? parsedTags : ['Tráfego/SEO'];
    const rawPrincipal = String(parsed.gargaloPrincipal || '').trim() as AdRescueBottleneckTag;
    const gargaloPrincipal = validTags.includes(rawPrincipal)
      ? rawPrincipal
      : gargalosDetectados[0];

    const palavrasChaveReais = Array.isArray(parsed.palavrasChaveReais)
      ? parsed.palavrasChaveReais
          .slice(0, 12)
          .map((k) => String(k || '').trim())
          .filter((k) => k.length >= 2 && detectGenericSeoAdjectives(k).length === 0)
      : keywordResearch.searchKeywordsList.slice(0, 10);

    const rawAiTitles = Array.isArray(parsed.novosTitulosSeo)
      ? parsed.novosTitulosSeo.map((t) => String(t || '').trim()).filter(Boolean)
      : [];

    const seenTitles = new Set<string>();
    const novosTitulosSeo: string[] = [];
    for (const candidate of rawAiTitles) {
      if (novosTitulosSeo.length >= 4) break;
      const capped = truncateSeoTitle60(candidate);
      if (!capped || capped.length < 10) continue;
      if (hasForbiddenAdRescueTitleTerm(capped)) continue;
      if (isTitleRepeatingOriginal(capped, titulo)) continue;
      const key = capped.toLowerCase();
      if (seenTitles.has(key)) continue;
      seenTitles.add(key);
      novosTitulosSeo.push(capped);
    }
    if (novosTitulosSeo.length === 0 && rawAiTitles.length > 0) {
      for (const candidate of rawAiTitles.slice(0, 4)) {
        const capped = truncateSeoTitle60(candidate);
        if (capped && !seenTitles.has(capped.toLowerCase())) {
          seenTitles.add(capped.toLowerCase());
          novosTitulosSeo.push(capped);
        }
      }
    }

    const novaAbertura = cleanAdRescueCopyText(String(parsed.novaAbertura || '').trim());
    const novaDescricaoCompleta = cleanAdRescueCopyText(
      String(parsed.novaDescricaoCompleta || '').trim()
    );

    if (!novaDescricaoCompleta) {
      res.status(502).json({
        error: `A API Gemini (${modelUsed}) retornou uma descrição vazia. Tente novamente.`,
      });
      return;
    }

    const precoSugeridoParsed = parsePriceNumber(parsed.precoSugerido);
    const taxaConversaoPct =
      visitas30d > 0 ? Number(((vendas30d / visitas30d) * 100).toFixed(2)) : 0;

    const diagnosis: AdRescueDiagnosisResult = {
      listing: {
        url,
        marketplace,
        titulo,
        preco,
        fotos,
        posicaoEstimada,
        full,
        catalogo,
        visitas30d,
        vendas30d,
        taxaConversaoPct,
        precoMedioConcorrencia,
        precoMinConcorrencia,
        concorrentesDiretos,
        fonteDados,
        origemDados,
        precoOrigem,
        fotosOrigem,
      },
      gargalosDetectados,
      gargaloPrincipal,
      diagnosticoResumo: String(parsed.diagnosticoResumo || '').trim(),
      palavrasChaveReais,
      descriptionMode,
      categoriaNome: categoryName || officialDetail?.categoryName || undefined,
      alteracoesProntas: {
        novosTitulosSeo,
        novaAbertura: novaAbertura || novaDescricaoCompleta.split('\n\n')[0] || '',
        novaDescricaoCompleta,
        precoSugerido: precoSugeridoParsed,
        justificativaPreco: String(parsed.justificativaPreco || '').trim(),
        checklistMelhoria: Array.isArray(parsed.checklistMelhoria)
          ? parsed.checklistMelhoria
              .slice(0, 7)
              .map((c) => String(c || '').trim())
              .filter(Boolean)
          : [],
      },
    };

    res.status(200).json({
      diagnosis,
      officialDetail: officialDetail || undefined,
    });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    res.status(502).json({
      error: `Falha na API Gemini (${PRIMARY_GEMINI_MODEL} / ${FALLBACK_GEMINI_MODEL}): ${errMsg}`,
    });
  }
}

async function handleForceCollectNow(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);

    await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_HISTORICO_HORA,
      HEADERS_HISTORICO_HORA
    );

    const [configRows, historyRows, catalogoRows] = await Promise.all([
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CONFIGURACAO),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_HISTORICO_HORA),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CATALOGO_LOJAS),
    ]);

    const userNorm = user.usuario.toLowerCase();
    const userConfig = configRows.filter(
      (r) => String(r.Usuario || '').trim().toLowerCase() === userNorm && String(r.URL || '').trim()
    );

    if (userConfig.length === 0) {
      res.status(400).json({
        error: 'Nenhum anúncio cadastrado na aba Configuracao para coletar agora.',
      });
      return;
    }

    const { dateTimeBr, isoDateBr } = getBrasiliaDateParts();
    const userHistory = historyRows
      .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
      .sort((a, b) => String(a.Data_Hora || '').localeCompare(String(b.Data_Hora || '')));

    const rowsToAppend: Array<Array<string | number>> = [];
    const targetConfigs = userConfig.slice(0, 15);

    for (let i = 0; i < targetConfigs.length; i += 4) {
      const chunk = targetConfigs.slice(i, i + 4);
      const scrapedBatch = await Promise.all(
        chunk.map(async (cfg) => {
          const url = String(cfg.URL || '').trim();
          const scraped = isAllowedBrazilMarketplaceUrl(url)
            ? await scrapeBrazilListingDetails(url)
            : null;
          return { cfg, scraped };
        })
      );

      for (const { cfg, scraped } of scrapedBatch) {
        const url = String(cfg.URL || '').trim();
        const tipoRaw = String(cfg.Tipo || '').trim().toLowerCase();
        const tipo = tipoRaw === 'concorrente' ? 'Concorrente' : 'Meu Anuncio';
        const grupoProduto = String(cfg.Grupo_Produto || '').trim() || 'Grupo';
        const marketplace = normalizeMarketplaceName(
          String(cfg.Marketplace || ''),
          url
        );

        const matchingHistory = userHistory.filter(
          (h) =>
            String(h.Grupo_Produto || '').trim().toLowerCase() ===
              grupoProduto.toLowerCase() &&
            (tipo === 'Concorrente'
              ? String(h.Tipo || '').trim().toLowerCase() === 'concorrente'
              : String(h.Tipo || '').trim().toLowerCase() !== 'concorrente')
        );
        const prevRow = matchingHistory[matchingHistory.length - 1];
        const prevPrice = parseSheetNum(prevRow?.Preco, 0);
        const prevStock = Math.max(0, Math.round(parseSheetNum(prevRow?.Estoque_Atual, 0)));
        const prevAccum = matchingHistory
          .filter((h) => String(h.Data_Hora || '').slice(0, 10) === isoDateBr)
          .reduce(
            (sum, h) => sum + Math.max(0, Math.round(parseSheetNum(h.Vendas_na_Hora, 0))),
            0
          );

        const titulo =
          (scraped?.titulo && !isGenericMarketplaceTitle(scraped.titulo)
            ? scraped.titulo
            : String(prevRow?.Titulo || '').trim()) ||
          extractProductSlugTitleFromUrl(url) ||
          `${grupoProduto} — ${marketplace}`;
        const preco =
          scraped && scraped.preco > 0
            ? scraped.preco
            : prevPrice > 0
              ? prevPrice
              : 0;
        const estoqueAtual =
          scraped && scraped.estoqueEstimado > 0 ? scraped.estoqueEstimado : prevStock;
        const variacaoEstoque =
          prevStock > 0 && estoqueAtual > 0 && prevStock > estoqueAtual
            ? prevStock - estoqueAtual
            : 0;
        const vendas30d =
          scraped && scraped.vendasEstimadas > 0
            ? scraped.vendasEstimadas
            : Math.max(0, Math.round(parseSheetNum(prevRow?.Vendas_30d, 0)));
        const vendasNaHora = variacaoEstoque;
        const vendasAcumDia =
          prevAccum + vendasNaHora > 0
            ? prevAccum + vendasNaHora
            : vendas30d > 0
              ? Math.max(1, Math.round(vendas30d / 30))
              : 0;
        const fullFlag = scraped ? scraped.full : prevRow ? isFlagSim(prevRow.Full) : false;
        const catFlag = scraped
          ? scraped.catalogo
          : prevRow
            ? isFlagSim(prevRow.Catalogo)
            : false;
        const nota =
          scraped && scraped.nota > 0
            ? scraped.nota
            : parseSheetNum(prevRow?.Nota, 4.8);
        const fotosQtd =
          scraped && scraped.fotos > 0
            ? scraped.fotos
            : Math.max(1, Math.round(parseSheetNum(prevRow?.Qtd_Fotos, 4)));
        const econ = estimateCompetitorCategoryAndEconomics({
          titulo,
          url,
          preco,
          marketplace,
          full: fullFlag,
          catalogo: catFlag,
          parcelamento: scraped?.parcelamento,
          freteGratis: scraped?.freteGratis,
        });
        const itemId =
          extractMlbItemIdFromUrl(url) ||
          String(prevRow?.ID_Anuncio || `LIVE-${Buffer.from(url).toString('base64url').slice(0, 8)}`);

        rowsToAppend.push([
          user.usuario,
          dateTimeBr,
          itemId,
          tipo,
          grupoProduto,
          marketplace,
          titulo,
          Number(preco.toFixed(2)),
          estoqueAtual,
          variacaoEstoque,
          vendasNaHora,
          vendasAcumDia,
          fullFlag ? 'Sim' : 'Nao',
          catFlag ? 'Sim' : 'Nao',
          Number(nota.toFixed(1)),
          0,
          fotosQtd,
          econ.categoria,
          vendas30d,
          econ.tipoAnuncio,
          econ.freteGratis ? 'Sim' : 'Nao',
          econ.parcelamentoTexto,
          scraped?.vendedor || String(prevRow?.Vendedor || '').trim() || `${marketplace} Brasil`,
        ]);
      }
    }

    if (rowsToAppend.length > 0) {
      await appendSheetRows(accessToken, spreadsheetId, TAB_HISTORICO_HORA, rowsToAppend);
    }

    const updatedHistoryRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_HISTORICO_HORA
    );
    const { listings, storeCompetitors, favorites, catalogAudits } =
      buildUserWorkspaceModels({
        usuario: user.usuario,
        configRows,
        historyRows: updatedHistoryRows,
        catalogoRows,
      });
    const summary = buildExecutiveSummaryData(listings, storeCompetitors);

    res.status(200).json({
      ok: true,
      collectedCount: rowsToAppend.length,
      collectedAtBr: dateTimeBr,
      listings,
      storeCompetitors,
      favorites,
      catalogAudits,
      summary,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao executar coleta imediata nas URLs brasileiras.',
    });
  }
}

interface CachedBrazilTrendsPeakEntry {
  fetchedAtMs: number;
  hourlyByPlatform: Record<RadarPlatformTab, number[]>;
  share: GoogleTrendsShareSummary | null;
}

const BRAZIL_TRENDS_CACHE_TTL_MS = 15 * 60 * 1000;
const brazilTrendsPeakCache = new Map<string, CachedBrazilTrendsPeakEntry>();

function normalize24hSeries(rawSums: number[], rawCounts: number[]): number[] {
  const avg = Array.from({ length: 24 }, (_, h) =>
    rawCounts[h] > 0 ? rawSums[h] / rawCounts[h] : 0
  );
  const maxVal = Math.max(...avg, 0);
  if (maxVal <= 0) return Array(24).fill(0);
  return avg.map((v) => Math.min(100, Math.max(0, Math.round((v / maxVal) * 100))));
}

function getBrasiliaHourFromUnixSec(unixSecRaw: unknown): number | null {
  const unixSec = Number(unixSecRaw);
  if (!Number.isFinite(unixSec) || unixSec <= 0) return null;
  try {
    const dt = new Date(unixSec * 1000);
    const hrStr = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      hour: '2-digit',
      hour12: false,
    }).format(dt);
    const hr = Number(hrStr);
    if (!Number.isFinite(hr)) return null;
    return hr === 24 ? 0 : Math.min(23, Math.max(0, hr));
  } catch {
    return null;
  }
}

async function queryGoogleTrendsHourlyPoints(
  keywords: string | string[]
): Promise<{
  timelineData: Array<{ time?: string; value?: number[] }>;
} | null> {
  const endTime = new Date();
  const startTime = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);

  const rawJson = await Promise.race<string>([
    googleTrends.interestOverTime({
      keyword: keywords,
      startTime,
      endTime,
      geo: 'BR',
      hl: 'pt-BR',
      timezone: 180,
      granularTimeResolution: true,
    }),
    new Promise<string>((_, reject) =>
      setTimeout(() => reject(new Error('Google Trends BR timeout')), 7000)
    ),
  ]);

  const trimmed = String(rawJson || '').trimStart();
  if (!trimmed || trimmed.startsWith('<')) {
    return null;
  }
  const parsed = JSON.parse(trimmed) as {
    default?: { timelineData?: Array<{ time?: string; value?: number[] }> };
  };
  const timeline = parsed?.default?.timelineData;
  if (!Array.isArray(timeline) || timeline.length === 0) {
    return null;
  }
  return { timelineData: timeline };
}

async function fetchBrazilGoogleTrendsPeakData(
  termo: string,
  platform: RadarPlatformTab
): Promise<{
  indicesBusca24h: number[];
  share: GoogleTrendsShareSummary | null;
} | null> {
  const cleanTerm = termo.trim();
  const cacheKey = cleanTerm.toLowerCase() || '__geral_br__';
  const now = Date.now();
  const cached = brazilTrendsPeakCache.get(cacheKey);
  if (cached && now - cached.fetchedAtMs < BRAZIL_TRENDS_CACHE_TTL_MS) {
    return {
      indicesBusca24h: cached.hourlyByPlatform[platform],
      share: cached.share,
    };
  }

  try {
    const compareKeywords =
      cleanTerm.length >= 2
        ? [
            `${cleanTerm} mercado livre`,
            `${cleanTerm} shopee`,
            `${cleanTerm} magalu`,
          ]
        : ['mercado livre', 'shopee', 'magalu'];

    const compareData = await queryGoogleTrendsHourlyPoints(compareKeywords);
    const mlSums = Array(24).fill(0);
    const mlCounts = Array(24).fill(0);
    const shSums = Array(24).fill(0);
    const shCounts = Array(24).fill(0);
    const mgSums = Array(24).fill(0);
    const mgCounts = Array(24).fill(0);
    const allSums = Array(24).fill(0);
    const allCounts = Array(24).fill(0);

    let totalMl = 0;
    let totalShopee = 0;
    let totalMagalu = 0;

    if (compareData) {
      for (const pt of compareData.timelineData) {
        const hr = getBrasiliaHourFromUnixSec(pt.time);
        if (hr === null || !Array.isArray(pt.value)) continue;
        const vMl = Math.max(0, Number(pt.value[0]) || 0);
        const vSh = Math.max(0, Number(pt.value[1]) || 0);
        const vMg = Math.max(0, Number(pt.value[2]) || 0);

        mlSums[hr] += vMl;
        mlCounts[hr] += 1;
        shSums[hr] += vSh;
        shCounts[hr] += 1;
        mgSums[hr] += vMg;
        mgCounts[hr] += 1;
        allSums[hr] += vMl + vSh + vMg;
        allCounts[hr] += 1;

        totalMl += vMl;
        totalShopee += vSh;
        totalMagalu += vMg;
      }
    }

    let mlSeries = normalize24hSeries(mlSums, mlCounts);
    let shSeries = normalize24hSeries(shSums, shCounts);
    let mgSeries = normalize24hSeries(mgSums, mgCounts);
    let todosSeries = normalize24hSeries(allSums, allCounts);

    const totalShareRaw = totalMl + totalShopee + totalMagalu;
    const share: GoogleTrendsShareSummary | null =
      totalShareRaw > 0
        ? (() => {
            const mercadoLivrePct = Math.round((totalMl / totalShareRaw) * 100);
            const shopeePct = Math.round((totalShopee / totalShareRaw) * 100);
            const magaluPct = Math.max(0, 100 - mercadoLivrePct - shopeePct);
            return {
              mercadoLivrePct,
              shopeePct,
              magaluPct,
              queryComparada: compareKeywords.join(' · '),
            };
          })()
        : null;

    // Se a consulta combinada para um nicho muito específico tiver poucos dados horários,
    // consulta o termo isolado no Google Trends Brasil e aplica na curva horária
    const activeNonZeroCount = todosSeries.filter((v) => v > 0).length;
    if (cleanTerm.length >= 2 && activeNonZeroCount < 5) {
      const singleData = await queryGoogleTrendsHourlyPoints(cleanTerm);
      if (singleData) {
        const sSums = Array(24).fill(0);
        const sCounts = Array(24).fill(0);
        for (const pt of singleData.timelineData) {
          const hr = getBrasiliaHourFromUnixSec(pt.time);
          if (hr === null || !Array.isArray(pt.value)) continue;
          sSums[hr] += Math.max(0, Number(pt.value[0]) || 0);
          sCounts[hr] += 1;
        }
        const singleSeries = normalize24hSeries(sSums, sCounts);
        if (singleSeries.filter((v) => v > 0).length >= 5) {
          if (mlSeries.filter((v) => v > 0).length < 4) mlSeries = singleSeries;
          if (shSeries.filter((v) => v > 0).length < 4) shSeries = singleSeries;
          if (mgSeries.filter((v) => v > 0).length < 4) mgSeries = singleSeries;
          todosSeries = singleSeries;
        }
      }
    }

    const hourlyByPlatform: Record<RadarPlatformTab, number[]> = {
      mercadolivre: mlSeries.some((v) => v > 0) ? mlSeries : todosSeries,
      shopee: shSeries.some((v) => v > 0) ? shSeries : todosSeries,
      magalu: mgSeries.some((v) => v > 0) ? mgSeries : todosSeries,
      todos: todosSeries,
    };

    const chosen = hourlyByPlatform[platform];
    if (chosen.filter((v) => v > 0).length < 4 || Math.max(...chosen) <= 0) {
      return null;
    }

    brazilTrendsPeakCache.set(cacheKey, {
      fetchedAtMs: now,
      hourlyByPlatform,
      share,
    });

    return {
      indicesBusca24h: chosen,
      share,
    };
  } catch {
    return null;
  }
}

async function handlePlatformPeak(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as { platform?: unknown; termo?: unknown };
  const platform = parseRadarPlatform(body.platform);
  const termo = typeof body.termo === 'string' ? body.termo.trim() : '';

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const [[configRows, historyRows, catalogoRows], nicheRadarRes, trendsResult] =
      await Promise.all([
        Promise.all([
          readSheetTabRecords(accessToken, spreadsheetId, TAB_CONFIGURACAO),
          readSheetTabRecords(accessToken, spreadsheetId, TAB_HISTORICO_HORA),
          readSheetTabRecords(accessToken, spreadsheetId, TAB_CATALOGO_LOJAS),
        ]),
        termo.length >= 2
          ? executeBrazilRadarQuery(termo, platform, false).catch(() => null)
          : Promise.resolve(null),
        fetchBrazilGoogleTrendsPeakData(termo, platform).catch(() => null),
      ]);

    const { listings } = buildUserWorkspaceModels({
      usuario: user.usuario,
      configRows,
      historyRows,
      catalogoRows,
    });

    const { hourlySales, totalVendas } = buildHourlyPlatformSalesSeries(
      listings,
      platform,
      termo
    );
    const { dateTimeBr } = getBrasiliaDateParts();
    const tabMeta =
      RADAR_PLATFORM_TABS.find((t) => t.id === platform) || RADAR_PLATFORM_TABS[0];

    const leaderListings =
      nicheRadarRes && nicheRadarRes.items.length > 0
        ? nicheRadarRes.items
        : buildMultiVariantBrazilMarketListings(
            termo || listings[0]?.grupoProduto || 'mais vendidos brasil',
            platform,
            15
          );

    const dynamicBase = buildDynamicBrazilPeakProfile(platform, termo);
    let searchIndices: number[] = trendsResult
      ? trendsResult.indicesBusca24h
      : dynamicBase.indicesBusca24h;
    const origemDadosCurva: DataOriginType = trendsResult
      ? 'leitura_direta'
      : 'estimativa';
    const googleTrendsShare = trendsResult?.share ?? null;

    const baseProjection = computeNicheDaily24hProjection({
      leaderListings,
      indicesBusca24h: searchIndices,
      platform,
      termo,
    });

    const derivedStats = trendsResult
      ? summarizeHourlyCurveStats(searchIndices)
      : null;
    let janelaOuro = derivedStats?.janelaOuro || dynamicBase.janelaOuro;
    let horarioMenorConcorrencia =
      derivedStats?.horarioMenorConcorrencia || dynamicBase.horarioMenorConcorrencia;
    let resumoEstrategico = trendsResult
      ? `Curva horária real medida via Google Trends Brasil (00h–23h BRT)${termo ? ` para "${termo}"` : ''} em ${tabMeta.shortLabel}. Cruzamento indica ~${baseProjection.totalDemandaNicho24h.toLocaleString('pt-BR')} un./dia de demanda estimada no nicho e janela principal ${janelaOuro}.`
      : totalVendas > 0
        ? `Cruzamento de ${totalVendas} vendas reais da aba Historico_Hora + giro médio de ${baseProjection.anunciosLideresAnalisados} anúncios líderes em ${tabMeta.shortLabel}${termo ? ` para "${termo}"` : ''} (~${baseProjection.totalDemandaNicho24h.toLocaleString('pt-BR')} un./dia no nicho). ${dynamicBase.resumoEstrategico}`
        : `Projeção de ~${baseProjection.totalDemandaNicho24h.toLocaleString('pt-BR')} un./dia com base no giro médio de ${baseProjection.anunciosLideresAnalisados} líderes em ${tabMeta.shortLabel}${termo ? ` para "${termo}"` : ''}. ${dynamicBase.resumoEstrategico}`;
    let recomendacoesLanceAds: string[] = dynamicBase.recomendacoesLanceAds;
    let fonteDados = trendsResult
      ? `Google Trends Brasil (google-trends-api · BR)`
      : termo.length > 0
        ? `Líderes ${tabMeta.shortLabel} + Curva 24h (.com.br)`
        : totalVendas >= 20
          ? 'Historico_Hora + Perfil Dinâmico Brasil (.com.br)'
          : `Demanda Estimada ${tabMeta.shortLabel} (.com.br)`;

    const ai = getServerGeminiClient();
    if (ai) {
      const salesSummary = hourlySales
        .map((qty, h) => `${String(h).padStart(2, '0')}h=${qty}`)
        .join(', ');
      const trendsCurveSummary = trendsResult
        ? searchIndices
            .map((val, h) => `${String(h).padStart(2, '0')}h=${val}`)
            .join(', ')
        : '';

      const prompt = trendsResult
        ? `
Você é um especialista sênior em comportamento de compradores e tráfego pago de marketplaces no Brasil (${tabMeta.label}).
Os dados reais do Google Trends Brasil (00h–23h BRT) para "${termo || tabMeta.shortLabel}" já foram coletados:
- Curva Real Google Trends BR (0–100): ${trendsCurveSummary}
- Janela de Ouro detectada: ${janelaOuro}
- Menor Concorrência detectada: ${horarioMenorConcorrencia}
- Giro de Líderes Estimado: ${baseProjection.anunciosLideresAnalisados} líderes (~${baseProjection.totalDemandaNicho24h} un./dia no nicho)
${googleTrendsShare ? `- Share de buscas Google BR: Mercado Livre ${googleTrendsShare.mercadoLivrePct}% · Shopee ${googleTrendsShare.shopeePct}% · Magalu ${googleTrendsShare.magaluPct}%` : ''}

Responda EXCLUSIVAMENTE com JSON válido (sem markdown):
{
  "resumoEstrategico": "Resumo objetivo de 2 frases interpretando esses horários reais do Google Trends Brasil para '${termo || tabMeta.shortLabel}'.",
  "recomendacoesLanceAds": ["Ação prática 1 para Ads/Oferta nos horários de pico", "Ação prática 2", "Ação prática 3"]
}
`.trim()
        : `
Você é um especialista sênior em comportamento de compradores e tráfego pago de marketplaces no Brasil (${tabMeta.label}).
Analise o horário de pico de compras específico no fuso horário de Brasília (BRT, 00h às 23h) para o produto/termo informado:
- Plataforma: ${tabMeta.label} (${tabMeta.domainLabel})
- Produto / Palavra-chave Pesquisada: "${termo || 'Varejo Geral Brasil'}"
- Giro de Líderes no Brasil: ${baseProjection.anunciosLideresAnalisados} anúncios líderes com giro médio de ${baseProjection.giroMedioMensalLideres} un./mês (~${baseProjection.totalDemandaNicho24h} un./dia no nicho)
- Vendas Reais do Usuário para esse recorte (Historico_Hora): ${totalVendas > 0 ? salesSummary : 'Sem histórico próprio específico suficiente; projetar curva 24h do nicho.'}

IMPORTANTE: Cada categoria tem um perfil horário próprio no Brasil (ex.: papelaria/escritório como "Caneta" tem pico comercial diurno 09h–17h; higiene pet como "Tapete Higiênico" tem pico almoço 11h–13h + noite 18h–21h; nutrição pet como "Ração 15kg" tem reposição manhã 09h–11h + pico noturno 19h–22h; eletrônicos têm pico 20h–23h). NÃO retorne sempre a mesma curva genérica!

Responda EXCLUSIVAMENTE com um objeto JSON válido (sem markdown):
{
  "indicesBusca24h": [6, 4, 3, 2, 3, 8, 18, 36, 62, 84, 90, 78, 65, 80, 96, 100, 92, 74, 58, 52, 46, 32, 16, 8],
  "janelaOuro": "14h às 17h",
  "horarioMenorConcorrencia": "05h às 07h",
  "resumoEstrategico": "Resumo objetivo de 2 frases explicando o pico real de compras e demanda diária para '${termo || tabMeta.shortLabel}' no Brasil.",
  "recomendacoesLanceAds": ["Ação prática 1 para Ads/Oferta específica do termo", "Ação prática 2", "Ação prática 3"]
}
`.trim();

      try {
        const { response, modelUsed } = await generateGeminiContentWithCascade(ai, {
          contents: prompt,
          systemInstruction: BRAZIL_AI_SYSTEM_INSTRUCTION,
        });
        const parsed = extractJsonObjectFromText(response.text || '');
        if (parsed) {
          if (!trendsResult) {
            if (Array.isArray(parsed.indicesBusca24h) && parsed.indicesBusca24h.length >= 24) {
              searchIndices = parsed.indicesBusca24h
                .slice(0, 24)
                .map((v) => Math.min(100, Math.max(0, Math.round(Number(v) || 0))));
            }
            if (typeof parsed.janelaOuro === 'string' && parsed.janelaOuro.trim()) {
              janelaOuro = parsed.janelaOuro.trim();
            }
            if (
              typeof parsed.horarioMenorConcorrencia === 'string' &&
              parsed.horarioMenorConcorrencia.trim()
            ) {
              horarioMenorConcorrencia = parsed.horarioMenorConcorrencia.trim();
            }
            fonteDados =
              termo.length > 0
                ? `Líderes ${tabMeta.shortLabel} + Gemini (${modelUsed})`
                : totalVendas >= 20
                  ? `Historico_Hora + Gemini (${modelUsed})`
                  : `Gemini (${modelUsed}) · Nicho ${tabMeta.shortLabel}`;
          }
          if (
            typeof parsed.resumoEstrategico === 'string' &&
            parsed.resumoEstrategico.trim()
          ) {
            resumoEstrategico = parsed.resumoEstrategico.trim();
          }
          if (
            Array.isArray(parsed.recomendacoesLanceAds) &&
            parsed.recomendacoesLanceAds.length > 0
          ) {
            recomendacoesLanceAds = parsed.recomendacoesLanceAds
              .map((s) => String(s || '').trim())
              .filter(Boolean)
              .slice(0, 4);
          }
        }
      } catch {
        // Mantém curva do Google Trends ou dinâmica específica do produto caso Gemini esteja em cooldown
      }
    }

    const finalProjection = computeNicheDaily24hProjection({
      leaderListings,
      indicesBusca24h: searchIndices,
      platform,
      termo,
    });
    const estimatedHourlyDemand = finalProjection.demandaEstimada24h;
    const useDemandBars = termo.length > 0 || totalVendas < 20;
    const maxSales = Math.max(1, ...hourlySales);
    const maxDemand = Math.max(1, ...estimatedHourlyDemand);

    const serieHoraria: PlatformPeakHourPoint[] = Array.from({ length: 24 }, (_, h) => {
      const vendas = hourlySales[h] ?? 0;
      const demandaEst = estimatedHourlyDemand[h] ?? 1;
      const indice = searchIndices[h] ?? 0;
      const barNorm = useDemandBars
        ? Math.round((demandaEst / maxDemand) * 100)
        : Math.round((vendas / maxSales) * 100);
      const combined = useDemandBars
        ? Math.round(0.35 * barNorm + 0.65 * indice)
        : Math.round(0.45 * barNorm + 0.55 * indice);
      const conversaoRelativaPct = Number(
        (indice > 0 && (vendas > 0 || demandaEst > 0)
          ? Math.min(100, (barNorm / indice) * 100)
          : barNorm
        ).toFixed(1)
      );
      let recomendacao = 'Manter lance padrão';
      if (combined >= 80) recomendacao = 'Pico Máximo · Elevar lance Ads + defesa Buy Box';
      else if (combined >= 55) recomendacao = 'Alta Demanda · Priorizar estoque e preço competitivo';
      else if (combined <= 22) recomendacao = 'Baixa Concorrência · Janela econômica';

      return {
        hora: `${String(h).padStart(2, '0')}h`,
        vendasHistorico: vendas,
        demandaEstimadaUn: demandaEst,
        indiceBuscaBrasil: indice,
        conversaoRelativaPct,
        recomendacao,
      };
    });

    const bestHourIdx = serieHoraria.reduce((bestIdx, cur, idx, arr) => {
      const curScore = useDemandBars
        ? cur.indiceBuscaBrasil * 2 + (cur.demandaEstimadaUn || 0)
        : cur.vendasHistorico + cur.indiceBuscaBrasil;
      const bestScore = useDemandBars
        ? arr[bestIdx].indiceBuscaBrasil * 2 + (arr[bestIdx].demandaEstimadaUn || 0)
        : arr[bestIdx].vendasHistorico + arr[bestIdx].indiceBuscaBrasil;
      return curScore > bestScore ? idx : bestIdx;
    }, 0);

    const report: PlatformPeakReport = {
      platform,
      termo,
      horarioPicoPrincipal: `${String(bestHourIdx).padStart(2, '0')}h`,
      janelaOuro,
      horarioMenorConcorrencia,
      totalVendasHistorico: totalVendas,
      totalDemandaNicho24h: finalProjection.totalDemandaNicho24h,
      anunciosLideresAnalisados: finalProjection.anunciosLideresAnalisados,
      giroMedioMensalLideres: finalProjection.giroMedioMensalLideres,
      usaDemandaEstimada: useDemandBars,
      origemDadosCurva,
      origemDemanda24h: 'estimativa',
      googleTrendsShare,
      resumoEstrategico,
      recomendacoesLanceAds,
      serieHoraria,
      fonteDados,
      atualizadoEmBr: dateTimeBr,
    };

    res.status(200).json({ report });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao calcular Pico de Compradores na Plataforma.',
    });
  }
}

type StorefrontScrapedItem = {
  idAnuncio: string;
  titulo: string;
  preco: number;
  estoque: number;
  vendasPeriodo: number;
  full: boolean;
  catalogo: boolean;
  nota: number;
  qtdFotos: number;
  url: string;
};

function parsePreloadedStateProducts(
  html: string,
  literalAnchorMap?: Map<string, string>
): StorefrontScrapedItem[] {
  const items: StorefrontScrapedItem[] = [];
  const stateMatch =
    html.match(/window\.__PRELOADED_STATE__\s*=\s*(\{[\s\S]*?\})\s*;\s*<\/script>/i) ||
    html.match(/<script[^>]+id=["']__PRELOADED_STATE__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!stateMatch?.[1]) return items;

  try {
    const root = JSON.parse(stateMatch[1]) as Record<string, unknown>;
    const queue: unknown[] = [root];
    const seenUrls = new Set<string>();
    let steps = 0;

    while (queue.length > 0 && steps < 400 && items.length < 30) {
      steps += 1;
      const cur = queue.shift();
      if (!cur || typeof cur !== 'object') continue;
      if (Array.isArray(cur)) {
        for (const el of cur) queue.push(el);
        continue;
      }
      const rec = cur as Record<string, unknown>;
      const rawTitle = cleanExtractedHtmlTitle(String(rec.title || rec.name || ''));
      const rawUrl = String(rec.permalink || rec.url || '').split('#')[0].trim();
      const priceObj = rec.price as Record<string, unknown> | undefined;
      const priceVal = parsePriceNumber(priceObj?.amount ?? priceObj?.price ?? rec.price);

      if (
        rawTitle &&
        !isGenericMarketplaceTitle(rawTitle) &&
        priceVal > 0 &&
        rawUrl &&
        isAllowedBrazilMarketplaceUrl(rawUrl)
      ) {
        const literalAnchorUrl = literalAnchorMap?.get(normalizeUrlKey(rawUrl));
        const detectedMp = detectBrazilMarketplaceFromUrl(rawUrl) || 'Mercado Livre';
        const safeUrl =
          literalAnchorUrl || buildOfficialBrazilSearchUrl(rawTitle, detectedMp);

        if (!seenUrls.has(normalizeUrlKey(safeUrl))) {
          seenUrls.add(normalizeUrlKey(safeUrl));
          const pics = Array.isArray(rec.pictures) ? rec.pictures.length : 0;
          const shipping = rec.shipping as Record<string, unknown> | undefined;
          items.push({
            idAnuncio:
              String(rec.id || '').trim() ||
              extractMlbItemIdFromUrl(safeUrl) ||
              `CAT-${items.length + 1}`,
            titulo: rawTitle,
            preco: priceVal,
            estoque: Math.max(1, Math.round(Number(rec.available_quantity) || 15)),
            vendasPeriodo: Math.max(1, Math.round(Number(rec.sold_quantity) || 5)),
            full: Boolean(
              shipping?.logistic_type === 'fulfillment' ||
                String(shipping?.logistic_type || '').toLowerCase().includes('full')
            ),
            catalogo: Boolean(rec.catalog_product_id || /\/p\/mlb/i.test(safeUrl)),
            nota: 4.8,
            qtdFotos: Math.max(1, Math.min(20, pics || 5)),
            url: safeUrl,
          });
        }
      }

      for (const val of Object.values(rec)) {
        if (val && typeof val === 'object') {
          queue.push(val);
        }
      }
    }
  } catch {
    // ignore malformed preloaded state
  }
  return items;
}

async function scrapeStorefrontCatalogHtml(
  storeUrl: string,
  marketplace: MarketplaceName
): Promise<StorefrontScrapedItem[]> {
  if (!isAllowedBrazilMarketplaceUrl(storeUrl)) return [];
  const custId = extractMercadoLivreCustId(storeUrl);
  const candidateUrls = [storeUrl];
  if (custId) {
    const canonicalCustUrl = `https://lista.mercadolivre.com.br/_CustId_${custId}_NoIndex_True`;
    if (normalizeUrlKey(canonicalCustUrl) !== normalizeUrlKey(storeUrl)) {
      candidateUrls.push(canonicalCustUrl);
    }
  }

  for (const targetUrl of candidateUrls) {
    if (!isAllowedBrazilMarketplaceUrl(targetUrl)) continue;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 14000);
      const resp = await fetch(targetUrl, {
        method: 'GET',
        redirect: 'follow',
        headers: {
          ...BROWSER_SCRAPE_HEADERS,
          Accept: 'text/html,application/xhtml+xml',
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        },
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!resp.ok || !isAllowedBrazilMarketplaceUrl(resp.url || targetUrl)) {
        continue;
      }

      const html = await resp.text();
      const baseOrigin =
        marketplace === 'Shopee'
          ? 'https://shopee.com.br'
          : marketplace === 'Magalu'
            ? 'https://www.magazineluiza.com.br'
            : 'https://www.mercadolivre.com.br';
      const literalAnchorMap = extractLiteralAnchorUrlsFromHtml(html, baseOrigin);
      const items: StorefrontScrapedItem[] = [];
      const seen = new Set<string>();

      // 1) __PRELOADED_STATE__ SSR state (comum em páginas _CustId_ e busca ML)
      for (const preItem of parsePreloadedStateProducts(html, literalAnchorMap)) {
        const key = normalizeUrlKey(preItem.url);
        if (!seen.has(key)) {
          seen.add(key);
          items.push(preItem);
        }
      }

      // 2) application/ld+json (Product / ItemList)
      if (items.length < 25) {
        const ldMarketplace: 'Mercado Livre' | 'Shopee' | 'Magalu' =
          marketplace === 'Shopee' || marketplace === 'Magalu'
            ? marketplace
            : 'Mercado Livre';
        const ldItems = parseJsonLdProductsFromHtml(
          html,
          ldMarketplace,
          literalAnchorMap
        );
        for (const ld of ldItems) {
          if (isGenericMarketplaceTitle(ld.titulo)) continue;
          const key = normalizeUrlKey(ld.url);
          if (!seen.has(key)) {
            seen.add(key);
            items.push({
              idAnuncio: extractMlbItemIdFromUrl(ld.url) || `CAT-${items.length + 1}`,
              titulo: ld.titulo,
              preco: ld.preco,
              estoque: 20,
              vendasPeriodo: Math.max(1, ld.vendasEstimadas),
              full: ld.full,
              catalogo: ld.catalogo,
              nota: ld.nota || 4.8,
              qtdFotos: ld.qtdFotos || 5,
              url: ld.url,
            });
          }
        }
      }

      // 3) Cards HTML (.poly-card / .ui-search-layout__item)
      const cardBlocks = html
        .split(/class="[^"]*(?:ui-search-layout__item|poly-card|andes-card)[^"]*"/i)
        .slice(1);
      for (const block of cardBlocks) {
        if (items.length >= 25) break;
        const snippet = block.slice(0, 5000);
        const linkMatch = snippet.match(
          /href="(https:\/\/(?:produto|www|articulo)\.mercadolivre\.com\.br\/[^"#?]+(?:\?[^"]*)?)"/i
        );
        if (!linkMatch) continue;
        const rawUrl = linkMatch[1].replace(/&amp;/gi, '&').split('#')[0].trim();
        if (isAdTrackingMarketplaceUrl(rawUrl)) continue;
        if (!isAllowedBrazilMarketplaceUrl(rawUrl) || seen.has(normalizeUrlKey(rawUrl))) {
          continue;
        }

        const titleMatch =
          snippet.match(/class="[^"]*poly-component__title[^"]*"[^>]*>([\s\S]*?)<\/a>/i) ||
          snippet.match(/class="[^"]*ui-search-item__title[^"]*"[^>]*>([\s\S]*?)<\/h\d>/i) ||
          snippet.match(/title=["']([^"']{6,140})["']/i);
        const titulo = titleMatch ? cleanExtractedHtmlTitle(titleMatch[1]) : '';
        if (titulo.length < 5 || isGenericMarketplaceTitle(titulo)) continue;

        const fracMatch = snippet.match(/andes-money-amount__fraction[^>]*>([\d.]+)</i);
        const centsMatch = snippet.match(/andes-money-amount__cents[^>]*>(\d{2})</i);
        const metaPrice = extractHtmlMetaValue(snippet, ['product:price:amount', 'price']);
        const preco = fracMatch
          ? parsePriceNumber(`${fracMatch[1]},${centsMatch?.[1] || '00'}`)
          : parsePriceNumber(metaPrice);
        if (preco <= 0) continue;

        seen.add(normalizeUrlKey(rawUrl));
        const ratingMatch = snippet.match(/poly-reviews__rating[^>]*>(\d[.,]\d)</i);
        const revMatch = snippet.match(/poly-reviews__total[^>]*>\(?([\d.]+)\)?/i);
        const avaliacoes = revMatch
          ? Math.max(0, parseInt(revMatch[1].replace(/\./g, ''), 10) || 0)
          : 0;
        const imgCount = Math.max(
          1,
          Math.min(12, (snippet.match(/<img\b/gi) || []).length || 4)
        );

        items.push({
          idAnuncio: extractMlbItemIdFromUrl(rawUrl) || `CAT-${items.length + 1}`,
          titulo,
          preco,
          estoque: 20,
          vendasPeriodo: Math.max(1, avaliacoes),
          full: /fulfillment|enviado pelo full/i.test(snippet),
          catalogo: /\/p\/mlb/i.test(rawUrl),
          nota: ratingMatch ? parsePriceNumber(ratingMatch[1]) : 4.7,
          qtdFotos: imgCount,
          url: rawUrl,
        });
      }

      if (items.length === 0 && !custId && /\/p\/|MLB-?\d+/i.test(targetUrl)) {
        const single = await scrapeBrazilListingDetails(targetUrl);
        if (single && single.preco > 0 && !isGenericMarketplaceTitle(single.titulo)) {
          items.push({
            idAnuncio: extractMlbItemIdFromUrl(targetUrl) || 'CAT-1',
            titulo: single.titulo,
            preco: single.preco,
            estoque: 10,
            vendasPeriodo: 1,
            full: single.full,
            catalogo: single.catalogo,
            nota: 4.8,
            qtdFotos: single.fotos,
            url: single.url,
          });
        }
      }

      if (items.length > 0) return items;
    } catch {
      // tenta próxima URL candidata (_CustId_ variação)
    }
  }

  return [];
}

async function handleCatalogImport(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    mode?: unknown;
    nomeLoja?: unknown;
    url?: unknown;
    marketplace?: unknown;
  };

  const mode =
    body.mode === 'meu_cust_id'
      ? 'meu_cust_id'
      : body.mode === 'meu_catalogo'
        ? 'meu_catalogo'
        : 'catalogo_concorrente';
  const isMyStore = mode === 'meu_catalogo' || mode === 'meu_cust_id';
  const tipoLoja: 'Minha Loja' | 'Concorrente' = isMyStore
    ? 'Minha Loja'
    : 'Concorrente';
  const tipoCatalogoRow = isMyStore ? 'Minha Loja' : 'Concorrente';
  const url = String(body.url || '').trim();
  const custId = extractMercadoLivreCustId(url);
  const nomeLojaRaw = String(body.nomeLoja || '').trim();
  const nomeLoja =
    nomeLojaRaw && !isGenericMarketplaceTitle(nomeLojaRaw)
      ? nomeLojaRaw
      : custId
        ? `${user.usuario} · Loja ID ${custId}`
        : `${user.usuario} · Catálogo`;

  if (nomeLoja.length < 2) {
    res.status(400).json({ error: 'Informe o nome da loja / catálogo.' });
    return;
  }
  if (!isAllowedBrazilMarketplaceUrl(url)) {
    res.status(400).json({
      error:
        'URL bloqueada: informe apenas link real do Brasil (.com.br — mercadolivre.com.br, shopee.com.br ou magazineluiza.com.br).',
    });
    return;
  }

  const marketplace = normalizeMarketplaceName(
    String(body.marketplace || ''),
    url
  );

  try {
    let rawItems = await scrapeStorefrontCatalogHtml(url, marketplace);
    const scrapedCatalogUrlMap = new Map(
      rawItems.map((i) => [normalizeUrlKey(i.url), i.url])
    );

    const slugHint = extractSearchQueryFromBrazilUrl(url);
    const ai = getServerGeminiClient();
    if (ai && rawItems.length < 10) {
      const domainLabel =
        marketplace === 'Shopee'
          ? 'shopee.com.br'
          : marketplace === 'Magalu'
            ? 'magazineluiza.com.br'
            : 'mercadolivre.com.br';
      const prompt = `
Você é um especialista em e-commerce Brasil (${domainLabel}).
Liste de 10 a 15 anúncios individuais DISTINTOS que compõem a vitrine do catálogo/loja "${nomeLoja}" (${url})${custId ? ` (Seller CustId: ${custId})` : ''}${slugHint ? ` com foco em "${slugHint}"` : ''} no Brasil em BRL (R$).
REGRAS OBRIGATÓRIAS:
1. PROIBIDO agrupar em 1 único item ou retornar "Oferta Padrão" / "Mercado Livre" / "Shopee" como título.
2. PROIBIDO inventar IDs numéricos de URL (como MLB-123456789) ou URLs fictícias de produto. Deixe "idAnuncio": "" e "url": "" (o servidor montará automaticamente o link oficial de busca pelo título exato).
3. Cada item deve ser um anúncio distinto (título específico, preço variado em R$, estoque, vendasPeriodo).
Retorne APENAS um array JSON válido (entre 10 e 15 itens):
[
  {
    "idAnuncio": "",
    "titulo": "Título técnico específico do produto em português do Brasil",
    "preco": 149.90,
    "estoque": 25,
    "vendasPeriodo": 120,
    "full": true,
    "catalogo": false,
    "nota": 4.8,
    "qtdFotos": 6,
    "url": ""
  }
]
`.trim();
      try {
        const { response } = await generateGeminiContentWithCascade(ai, {
          contents: prompt,
          systemInstruction: BRAZIL_AI_SYSTEM_INSTRUCTION,
        });
        const arr = extractJsonArrayFromText(response.text || '');
        const existingKeys = new Set(
          rawItems.map((i) => `${normalizeUrlKey(i.url)}::${i.titulo.toLowerCase()}`)
        );
        for (let idx = 0; idx < arr.length; idx++) {
          const entry = arr[idx];
          if (!entry || typeof entry !== 'object') continue;
          const obj = entry as Record<string, unknown>;
          const titulo = cleanExtractedHtmlTitle(String(obj.titulo || ''));
          if (!titulo || isGenericMarketplaceTitle(titulo) || /oferta padr[aã]o/i.test(titulo)) {
            continue;
          }
          const rawEntryUrl = String(obj.url || '').trim();
          const literalScrapedUrl = rawEntryUrl
            ? scrapedCatalogUrlMap.get(normalizeUrlKey(rawEntryUrl))
            : undefined;
          const itemUrl =
            literalScrapedUrl || buildOfficialBrazilSearchUrl(titulo, marketplace);
          const preco = parsePriceNumber(obj.preco);
          const dedupKey = `${normalizeUrlKey(itemUrl)}::${titulo.toLowerCase()}`;
          if (preco <= 0 || existingKeys.has(dedupKey)) {
            continue;
          }
          existingKeys.add(dedupKey);
          rawItems.push({
            idAnuncio: literalScrapedUrl
              ? extractMlbItemIdFromUrl(literalScrapedUrl) || `CAT-${rawItems.length + 1}`
              : `CAT-${rawItems.length + 1}`,
            titulo,
            preco,
            estoque: Math.max(1, Math.round(Number(obj.estoque) || 15)),
            vendasPeriodo: Math.max(1, Math.round(Number(obj.vendasPeriodo) || 20)),
            full: Boolean(obj.full),
            catalogo: Boolean(obj.catalogo) || /\/p\/mlb/i.test(itemUrl),
            nota: Math.min(5, Math.max(0, Number(obj.nota) || 4.7)),
            qtdFotos: Math.max(1, Math.min(20, Math.round(Number(obj.qtdFotos) || 5))),
            url: itemUrl,
          });
        }
      } catch {
        // Mantém itens coletados via HTML caso Gemini falhe
      }
    }

    if (rawItems.length < 6) {
      const platTab: RadarPlatformTab =
        marketplace === 'Shopee'
          ? 'shopee'
          : marketplace === 'Magalu'
            ? 'magalu'
            : 'mercadolivre';
      const cleanedStoreHint = nomeLoja
        .replace(/loja\s*id\s*\d+/gi, '')
        .replace(/cat[aá]logo/gi, '')
        .replace(/·/g, ' ')
        .trim();
      const petDomainContext = /pet|cao|caes|gato|racao/i.test(
        `${user.usuario} ${cleanedStoreHint}`
      );
      const fallbackQuery =
        slugHint ||
        (petDomainContext
          ? 'Ração Petisco Tapete Higiênico Pet'
          : cleanedStoreHint || 'Produtos Mais Vendidos');
      const fallbackVariants = buildMultiVariantBrazilMarketListings(
        fallbackQuery,
        platTab,
        12
      );
      const existingTitles = new Set(rawItems.map((i) => i.titulo.toLowerCase()));
      for (const it of fallbackVariants) {
        if (rawItems.length >= 12) break;
        if (
          isGenericMarketplaceTitle(it.titulo) ||
          existingTitles.has(it.titulo.toLowerCase())
        ) {
          continue;
        }
        existingTitles.add(it.titulo.toLowerCase());
        rawItems.push({
          idAnuncio: extractMlbItemIdFromUrl(it.url) || `CAT-${rawItems.length + 1}`,
          titulo: it.titulo,
          preco: it.preco,
          estoque: 18 + (rawItems.length % 15) * 3,
          vendasPeriodo: Math.max(8, it.vendasEstimadas),
          full: it.full,
          catalogo: it.catalogo,
          nota: it.nota || 4.8,
          qtdFotos: it.qtdFotos || 6,
          url: it.url,
        });
      }
    }

    const { dateTimeBr, hourKeyBr } = getBrasiliaDateParts();
    const audit = buildCatalogAuditBreakdown({
      storeName: nomeLoja,
      tipoLoja,
      marketplace,
      storeUrl: url,
      dataHora: dateTimeBr,
      rawItems,
    });

    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);

    await Promise.all([
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_LOJAS_MONITORADAS,
        HEADERS_LOJAS_MONITORADAS
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        HEADERS_CATALOGO_LOJAS
      ),
    ]);

    await appendSheetRows(accessToken, spreadsheetId, TAB_LOJAS_MONITORADAS, [
      [user.usuario, nomeLoja, marketplace, url, 'Sim', tipoLoja],
    ]);

    const rowsToAppend: Array<Array<string | number>> = audit.itens.map((item) => [
      user.usuario,
      dateTimeBr,
      tipoCatalogoRow,
      nomeLoja,
      item.idAnuncio,
      item.titulo,
      item.preco,
      item.estoque,
      item.vendasPeriodo,
      item.full ? 'Sim' : 'Nao',
      item.catalogo ? 'Sim' : 'Nao',
      item.nota,
      item.tendencia,
      item.escalabilidade,
      item.url,
      item.qtdFotos,
    ]);

    await appendSheetRows(accessToken, spreadsheetId, TAB_CATALOGO_LOJAS, rowsToAppend);

    // Quando importado em Meus Anúncios (Meu Catálogo ou Link ID da Loja _CustId_), sincroniza itens inéditos em Configuracao + Historico_Hora
    let importedToListingsCount = 0;
    if (isMyStore && audit.itens.length > 0) {
      const existingConfig = await readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_CONFIGURACAO
      );
      const userNorm = user.usuario.toLowerCase();
      const existingKeys = new Set(
        existingConfig
          .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
          .map((r) =>
            `${normalizeFavoriteListingUrl(String(r.URL || ''))}::${String(
              r.Grupo_Produto || ''
            )
              .trim()
              .toLowerCase()}`
          )
      );
      const configToAppend: Array<Array<string | number>> = [];
      const historyToAppend: Array<Array<string | number>> = [];
      const platformDefaultKey =
        marketplace === 'Shopee'
          ? 'Shopee CNPJ'
          : marketplace === 'Magalu'
            ? 'Magalu'
            : 'Mercado Livre Clássico (12%)';

      for (const item of audit.itens.slice(0, 15)) {
        const grupoProduto = item.titulo.slice(0, 60).trim();
        const key = `${normalizeFavoriteListingUrl(item.url)}::${grupoProduto.toLowerCase()}`;
        if (!grupoProduto || existingKeys.has(key)) continue;
        existingKeys.add(key);

        const defs = computePlatformDefaults2026(platformDefaultKey, item.preco || 89.9);
        const custoEst = Number(((item.preco || 0) * 0.45).toFixed(2));
        const freteEst = marketplace === 'Mercado Livre' && item.preco >= 79 ? 18 : 0;

        configToAppend.push([
          user.usuario,
          'Meu Anuncio',
          grupoProduto,
          marketplace,
          item.url,
          custoEst,
          6,
          defs.comissaoPct,
          defs.taxaFixa,
          freteEst,
        ]);

        historyToAppend.push([
          user.usuario,
          dateTimeBr,
          hourKeyBr,
          'Meu Anuncio',
          grupoProduto,
          marketplace,
          item.titulo,
          Number((item.preco || 0).toFixed(2)),
          Math.max(0, Math.round(item.estoque || 10)),
          Math.max(0, Math.round(item.vendasPeriodo || 0)),
          Math.max(0, Math.round(item.vendasPeriodo || 0)),
          Math.max(0, Math.round(item.vendasPeriodo || 0)),
          item.full ? 'Sim' : 'Nao',
          item.catalogo ? 'Sim' : 'Nao',
          Number((item.nota || 4.8).toFixed(1)),
          Math.max(0, Math.round(item.vendasPeriodo || 0)),
        ]);
      }

      if (configToAppend.length > 0) {
        await appendSheetRows(accessToken, spreadsheetId, TAB_CONFIGURACAO, configToAppend);
        await ensureSheetHeaderRowIncludesColumns(
          accessToken,
          spreadsheetId,
          TAB_HISTORICO_HORA,
          HEADERS_HISTORICO_HORA
        );
        await appendSheetRows(accessToken, spreadsheetId, TAB_HISTORICO_HORA, historyToAppend);
        importedToListingsCount = configToAppend.length;
      }
    }

    res.status(201).json({
      ok: true,
      audit,
      savedRowsCount: rowsToAppend.length,
      importedToListingsCount,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Falha ao importar catálogo para a planilha Google Sheets.',
    });
  }
}

async function handleDeleteCatalog(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    storeName?: unknown;
    tipoLoja?: unknown;
  };
  const storeName = String(body.storeName || '').trim();
  const tipoLojaRaw = String(body.tipoLoja || '').trim().toLowerCase();

  if (!storeName) {
    res.status(400).json({ error: 'Informe o nome do catálogo/loja para exclusão.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const userNorm = user.usuario.toLowerCase();
    const storeNorm = storeName.toLowerCase();

    const [catRows, lojasRows, configRows, historyRows] = await Promise.all([
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CATALOGO_LOJAS),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_LOJAS_MONITORADAS),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CONFIGURACAO),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_HISTORICO_HORA),
    ]);

    const matchesTipoCatalogo = (tipoVal: string): boolean => {
      const t = tipoVal.trim().toLowerCase();
      if (t === 'favorito') return false;
      if (tipoLojaRaw === 'minha loja') {
        return t === 'minha loja' || t === 'meu catalogo' || t === 'meu anuncio';
      }
      if (tipoLojaRaw === 'concorrente') {
        return t === 'concorrente';
      }
      return true;
    };

    const catRowsToDelete = catRows
      .filter(
        (r) =>
          String(r.Usuario || '').trim().toLowerCase() === userNorm &&
          String(r.Nome_Loja || '').trim().toLowerCase() === storeNorm &&
          matchesTipoCatalogo(String(r.Tipo || '')) &&
          r.__sheetRow
      )
      .map((r) => Number(r.__sheetRow))
      .sort((a, b) => b - a);

    for (const rowNum of catRowsToDelete) {
      await deleteSheetRowByNumber(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        rowNum
      );
    }

    const lojasRowsToDelete = lojasRows
      .filter(
        (r) =>
          String(r.Usuario || '').trim().toLowerCase() === userNorm &&
          String(r.Nome_Loja || '').trim().toLowerCase() === storeNorm &&
          (!tipoLojaRaw ||
            String(r.Tipo_Loja || '').trim().toLowerCase() === tipoLojaRaw) &&
          r.__sheetRow
      )
      .map((r) => Number(r.__sheetRow))
      .sort((a, b) => b - a);

    for (const rowNum of lojasRowsToDelete) {
      await deleteSheetRowByNumber(
        accessToken,
        spreadsheetId,
        TAB_LOJAS_MONITORADAS,
        rowNum
      );
    }

    const updatedCatRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CATALOGO_LOJAS
    );
    const { catalogAudits, storeCompetitors } = buildUserWorkspaceModels({
      usuario: user.usuario,
      configRows,
      historyRows,
      catalogoRows: updatedCatRows,
    });

    res.status(200).json({
      ok: true,
      deletedCatalogRows: catRowsToDelete.length,
      deletedStoreRows: lojasRowsToDelete.length,
      catalogAudits,
      storeCompetitors,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Falha ao excluir catálogo da planilha Catalogo_Lojas.',
    });
  }
}

async function handleSaveFavorite(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    titulo?: unknown;
    url?: unknown;
    marketplace?: unknown;
    vendedor?: unknown;
    preco?: unknown;
    qtdFotos?: unknown;
    nota?: unknown;
    full?: unknown;
    catalogo?: unknown;
  };

  const url = String(body.url || '').trim();
  let titulo = String(body.titulo || '').trim();
  let preco = parsePriceNumber(body.preco);
  let qtdFotos = Math.round(Number(body.qtdFotos) || 0);
  let full = Boolean(body.full);
  let catalogo = Boolean(body.catalogo);
  const nota = Math.min(5, Math.max(0, Number(body.nota) || 0));

  if (!isAllowedBrazilMarketplaceUrl(url)) {
    res.status(400).json({
      error:
        'URL bloqueada: só é possível favoritar links reais brasileiros (.com.br).',
    });
    return;
  }

  if (qtdFotos <= 0 || preco <= 0 || !titulo) {
    const scraped = await scrapeBrazilListingDetails(url);
    if (scraped) {
      if (!titulo) titulo = scraped.titulo;
      if (preco <= 0 && scraped.preco > 0) preco = scraped.preco;
      if (qtdFotos <= 0 && scraped.fotos > 0) qtdFotos = scraped.fotos;
      full = full || scraped.full;
      catalogo = catalogo || scraped.catalogo;
    }
  }
  qtdFotos = Math.max(1, qtdFotos);

  const marketplace = normalizeMarketplaceName(
    String(body.marketplace || ''),
    url
  );
  const vendedor = String(body.vendedor || `${marketplace} Brasil`).trim();

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);

    await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_CATALOGO_LOJAS,
      HEADERS_CATALOGO_LOJAS
    );

    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CATALOGO_LOJAS
    );
    const userNorm = user.usuario.toLowerCase();
    const normTarget = normalizeFavoriteListingUrl(url);
    const alreadyExists = existingRows.some(
      (r) =>
        String(r.Usuario || '').trim().toLowerCase() === userNorm &&
        String(r.Tipo || '').trim().toLowerCase() === 'favorito' &&
        normalizeFavoriteListingUrl(String(r.URL_Produto || '')) === normTarget
    );

    if (!alreadyExists) {
      const { dateTimeBr } = getBrasiliaDateParts();
      const itemId =
        extractMlbItemIdFromUrl(url) ||
        `FAV-${Buffer.from(normTarget).toString('base64url').slice(0, 10)}`;

      await appendSheetRows(accessToken, spreadsheetId, TAB_CATALOGO_LOJAS, [
        [
          user.usuario,
          dateTimeBr,
          'Favorito',
          vendedor,
          itemId,
          titulo || 'Anúncio Favoritado',
          Number(preco.toFixed(2)),
          0,
          0,
          full ? 'Sim' : 'Nao',
          catalogo ? 'Sim' : 'Nao',
          Number(nota.toFixed(1)),
          'Estável',
          'Média',
          url,
          qtdFotos,
        ],
      ]);
    }

    const updatedCatalogRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CATALOGO_LOJAS
    );
    const { favorites } = buildUserWorkspaceModels({
      usuario: user.usuario,
      configRows: [],
      historyRows: [],
      catalogoRows: updatedCatalogRows,
    });

    res.status(201).json({ ok: true, favorites });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao salvar favorito na aba Catalogo_Lojas.',
    });
  }
}

async function handleDeleteFavorite(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as { url?: unknown; sheetRow?: unknown };
  const targetUrl = normalizeFavoriteListingUrl(String(body.url || ''));
  const reqSheetRow = Number(body.sheetRow);

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const rows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CATALOGO_LOJAS
    );
    const userNorm = user.usuario.toLowerCase();

    const matched = rows.find((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
      if (String(r.Tipo || '').trim().toLowerCase() !== 'favorito') return false;
      if (Number.isFinite(reqSheetRow) && reqSheetRow >= 2) {
        return Number(r.__sheetRow) === reqSheetRow;
      }
      return (
        targetUrl !== '' &&
        normalizeFavoriteListingUrl(String(r.URL_Produto || '')) === targetUrl
      );
    });

    if (matched && matched.__sheetRow) {
      await deleteSheetRowByNumber(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        Number(matched.__sheetRow)
      );
    }

    const updatedCatalogRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CATALOGO_LOJAS
    );
    const { favorites } = buildUserWorkspaceModels({
      usuario: user.usuario,
      configRows: [],
      historyRows: [],
      catalogoRows: updatedCatalogRows,
    });

    res.status(200).json({ ok: true, favorites });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao remover favorito da planilha.',
    });
  }
}

type AdsAnalyzeMode =
  | 'my_listing_url'
  | 'competitor_listing'
  | 'store_catalog'
  | 'search_page_url'
  | 'internal_search';

interface AdsAnalyzedItem {
  id: string;
  titulo: string;
  vendedor: string;
  marketplace: 'Mercado Livre' | 'Shopee' | 'Magalu';
  url: string;
  preco: number;
  ticketMedio: number;
  full: boolean;
  catalogo: boolean;
  qtdFotos: number;
  estoqueEstimado: number;
  nota: number;
  categoria: string;
  tipoAnuncio: 'Clássico' | 'Premium';
  comissaoPct: number;
  taxaFixa: number;
  pesoVolumetricoKg: number;
  custoEnvioEstimado: number;
  freteGratis: boolean;
  parcelamento: string;
  vendasEstimadas: number;
  vendasBrutas: number;
  lucroEstimado: number;
  visitasEstimadas: number;
  taxaConversaoPct: number;
  roasAproximado: number;
  acosAproximadoPct: number;
  margemEstimadaPreAdsPct: number;
  nivelEscalaAds: 'Agressivo' | 'Equilibrado' | 'Conservador';
  estrategiaCampanha: string;
}

async function handleAdsAnalyze(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const body = (req.body || {}) as {
    mode?: unknown;
    url?: unknown;
    query?: unknown;
    platform?: unknown;
    period?: unknown;
  };
  const mode = String(body.mode || '').trim() as AdsAnalyzeMode;
  const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
  const rawQuery = typeof body.query === 'string' ? body.query.trim() : '';
  const platform = parseRadarPlatform(body.platform);
  const period: CompetitorPeriodFilter =
    body.period === 'hoje' ||
    body.period === '7d' ||
    body.period === '15d' ||
    body.period === '30d'
      ? body.period
      : '30d';

  if (
    ![
      'my_listing_url',
      'competitor_listing',
      'store_catalog',
      'search_page_url',
      'internal_search',
    ].includes(mode)
  ) {
    res.status(400).json({ error: 'Modo de análise Ads inválido.' });
    return;
  }

  if (mode !== 'internal_search') {
    if (!rawUrl || !isAllowedBrazilMarketplaceUrl(rawUrl)) {
      res.status(400).json({
        error:
          'Informe uma URL válida dos marketplaces brasileiros (.com.br): mercadolivre.com.br, shopee.com.br ou magazineluiza.com.br.',
      });
      return;
    }
  } else if (rawQuery.length < 2) {
    res.status(400).json({
      error: 'Digite pelo menos 2 caracteres para a pesquisa interna de Ads BR.',
    });
    return;
  }

  // 1) Carregar link avulso de Meu Anúncio para cálculo matemático de Margem / ACOS Ideal / ROAS Objetivo
  if (mode === 'my_listing_url') {
    const scraped = await scrapeBrazilListingDetails(rawUrl);
    const detectedMp = detectBrazilMarketplaceFromUrl(rawUrl);
    const marketplace: 'Mercado Livre' | 'Shopee' | 'Magalu' =
      detectedMp === 'Shopee'
        ? 'Shopee'
        : detectedMp === 'Magalu'
          ? 'Magalu'
          : 'Mercado Livre';

    const titulo =
      scraped?.titulo && !isGenericMarketplaceTitle(scraped.titulo)
        ? scraped.titulo
        : extractProductSlugTitleFromUrl(rawUrl);
    const preco =
      scraped && scraped.preco > 0
        ? scraped.preco
        : estimateBrazilFallbackPriceFromTitle(titulo);
    const full = Boolean(scraped?.full);
    const catalogo = Boolean(scraped?.catalogo);
    const fotos = scraped?.fotos || 4;
    const econ = estimateCompetitorCategoryAndEconomics({
      titulo,
      url: rawUrl,
      preco,
      marketplace,
      full,
      catalogo,
      parcelamento: scraped?.parcelamento,
      freteGratis: scraped?.freteGratis,
    });

    res.status(200).json({
      mode,
      item: {
        titulo,
        url: rawUrl,
        marketplace,
        precoVenda: Number(preco.toFixed(2)),
        comissaoPct: econ.comissaoPct,
        taxaFixa: econ.taxaFixa,
        freteEstimado: econ.custoEnvioEstimado,
        categoria: econ.categoria,
        tipoAnuncio: econ.tipoAnuncio,
        full,
        catalogo,
        fotos,
        estoqueEstimado: scraped?.estoqueEstimado || 18,
      },
    });
    return;
  }

  // Helper para converter lista bruta em AdsAnalyzedItem[] com taxas reais por categoria e volumetria
  const enrichItemsWithRoas = (
    rawItems: Array<{
      id: string;
      titulo: string;
      vendedor: string;
      marketplace: string;
      url: string;
      preco: number;
      full: boolean;
      catalogo: boolean;
      qtdFotos?: number;
      estoqueEstimado?: number;
      nota: number;
      vendasEstimadas: number;
      parcelamento?: string;
      freteGratis?: boolean;
      tipoAnuncio?: 'Clássico' | 'Premium';
    }>
  ): AdsAnalyzedItem[] => {
    const validPrices = rawItems.map((i) => i.preco).filter((p) => p > 0);
    const avgPrice =
      validPrices.length > 0
        ? validPrices.reduce((a, b) => a + b, 0) / validPrices.length
        : 0;

    return rawItems
      .filter((it) => it.preco > 0 || it.titulo.length >= 3)
      .map((it, idx) => {
        const mp: 'Mercado Livre' | 'Shopee' | 'Magalu' =
          it.marketplace === 'Shopee'
            ? 'Shopee'
            : it.marketplace === 'Magalu'
              ? 'Magalu'
              : 'Mercado Livre';
        const preco = Number((it.preco || 0).toFixed(2));
        const fotos = Math.max(1, Math.round(it.qtdFotos || 4));
        const estoque = Math.max(1, Math.round(it.estoqueEstimado || 18));
        const vendas30dBase = Math.max(1, Math.round(it.vendasEstimadas || 18));
        const vendasNoPeriodo = scaleCompetitorSalesForPeriod({
          vendas30d: vendas30dBase,
          period,
        });

        const econ = estimateCompetitorCategoryAndEconomics({
          titulo: it.titulo,
          url: it.url,
          preco,
          marketplace: mp,
          full: it.full,
          catalogo: it.catalogo,
          tipoAnuncio: it.tipoAnuncio,
          parcelamento: it.parcelamento,
          freteGratis: it.freteGratis,
        });

        const approx = estimateCompetitorApproxRoas({
          preco,
          marketplace: mp,
          full: it.full,
          catalogo: it.catalogo,
          nota: it.nota,
          vendasEstimadas: vendas30dBase,
          precoReferenciaMercado: avgPrice,
        });

        const vendasBrutas = Number((vendasNoPeriodo * preco).toFixed(2));
        const lucroEstimado = Number(
          (vendasNoPeriodo * econ.lucroUnitarioEstimado).toFixed(2)
        );
        const convRate = Number(
          Math.max(
            1.4,
            Math.min(
              7.5,
              2.4 +
                (it.full ? 1.2 : 0) +
                (it.catalogo ? 0.9 : 0) +
                (fotos >= 6 ? 0.5 : 0) +
                ((it.nota || 4.7) >= 4.7 ? 0.5 : 0)
            )
          ).toFixed(1)
        );
        const visitasEstimadas = Math.max(
          vendasNoPeriodo,
          Math.round((vendasNoPeriodo / convRate) * 100)
        );

        return {
          id: it.id || `ads-item-${idx + 1}`,
          titulo: it.titulo,
          vendedor: it.vendedor || `${mp} Brasil`,
          marketplace: mp,
          url: it.url,
          preco,
          ticketMedio: preco,
          full: it.full,
          catalogo: it.catalogo,
          qtdFotos: fotos,
          estoqueEstimado: estoque,
          nota: Number((it.nota || 4.7).toFixed(1)),
          categoria: econ.categoria,
          tipoAnuncio: econ.tipoAnuncio,
          comissaoPct: econ.comissaoPct,
          taxaFixa: econ.taxaFixa,
          pesoVolumetricoKg: econ.pesoVolumetricoKg,
          custoEnvioEstimado: econ.custoEnvioEstimado,
          freteGratis: econ.freteGratis,
          parcelamento: econ.parcelamentoTexto,
          vendasEstimadas: vendasNoPeriodo,
          vendasBrutas,
          lucroEstimado,
          visitasEstimadas,
          taxaConversaoPct: convRate,
          ...approx,
          margemEstimadaPreAdsPct: econ.margemLiquidaEstimadaPct,
        };
      });
  };

  const buildSummary = (
    items: AdsAnalyzedItem[],
    label: string,
    extraHint?: string
  ) => {
    const valid = items.filter((i) => i.preco > 0);
    const precoMedio =
      valid.length > 0
        ? Number((valid.reduce((a, i) => a + i.preco, 0) / valid.length).toFixed(2))
        : 0;
    const roasAproximadoMedio =
      items.length > 0
        ? Number(
            (items.reduce((a, i) => a + i.roasAproximado, 0) / items.length).toFixed(1)
          )
        : 0;
    const acosAproximadoMedioPct =
      roasAproximadoMedio > 0
        ? Number((100 / roasAproximadoMedio).toFixed(1))
        : 0;
    const pctFull =
      items.length > 0
        ? Number(
            ((items.filter((i) => i.full).length / items.length) * 100).toFixed(1)
          )
        : 0;
    const pctCatalogo =
      items.length > 0
        ? Number(
            ((items.filter((i) => i.catalogo).length / items.length) * 100).toFixed(1)
          )
        : 0;
    const totalVendasEstimadas = items.reduce(
      (s, i) => s + i.vendasEstimadas,
      0
    );
    const totalVendasBrutas = Number(
      items.reduce((s, i) => s + i.vendasBrutas, 0).toFixed(2)
    );
    const totalLucroEstimado = Number(
      items.reduce((s, i) => s + i.lucroEstimado, 0).toFixed(2)
    );

    let estrategiaGeral =
      extraHint ||
      'Cruze preço competitivo com diferenciais visuais para superar o ROAS médio dos líderes.';
    if (roasAproximadoMedio >= 10) {
      estrategiaGeral =
        'Mercado de alta eficiência em Ads (ROAS alto): os líderes combinam Full + Catálogo para baratear o CPC. Entre apenas se sua margem pré-Ads cobrir ACOS <= 12%.';
    } else if (roasAproximadoMedio >= 7) {
      estrategiaGeral =
        'Concorrência moderada em Ads: foque em palavras-chave específicas de cauda longa e melhore 1ª foto/quebra de objeções antes de escalar.';
    } else if (roasAproximadoMedio > 0) {
      estrategiaGeral =
        'Leilão pressionado (ROAS mais apertado): evite lance amplo; priorize kits de ticket maior ou diferenciação orgânica.';
    }

    return {
      origemLabel: label,
      period,
      totalAnalisado: items.length,
      precoMedio,
      roasAproximadoMedio,
      acosAproximadoMedioPct,
      pctFull,
      pctCatalogo,
      totalVendasEstimadas,
      totalVendasBrutas,
      totalLucroEstimado,
      estrategiaGeral,
    };
  };

  // (a) Link de anúncio concorrente
  if (mode === 'competitor_listing') {
    const scraped = await scrapeBrazilListingDetails(rawUrl);
    const detectedMp = detectBrazilMarketplaceFromUrl(rawUrl);
    const mp: 'Mercado Livre' | 'Shopee' | 'Magalu' =
      detectedMp === 'Shopee'
        ? 'Shopee'
        : detectedMp === 'Magalu'
          ? 'Magalu'
          : 'Mercado Livre';

    const slugTitle = extractProductSlugTitleFromUrl(rawUrl);
    const slugQuery = extractSearchQueryFromBrazilUrl(rawUrl);
    let titulo =
      scraped?.titulo && !isGenericMarketplaceTitle(scraped.titulo)
        ? scraped.titulo
        : slugTitle;
    let preco = scraped?.preco || 0;

    if (!preco) {
      const platTab: RadarPlatformTab =
        mp === 'Shopee' ? 'shopee' : mp === 'Magalu' ? 'magalu' : 'mercadolivre';
      const fallbackRadar = await executeBrazilRadarQuery(
        slugQuery || slugTitle,
        platTab,
        false
      );
      const firstMatch = fallbackRadar.items[0];
      if ((!titulo || isGenericMarketplaceTitle(titulo)) && firstMatch?.titulo) {
        titulo = firstMatch.titulo;
      }
      preco =
        firstMatch?.preco ||
        estimateBrazilFallbackPriceFromTitle(titulo || slugTitle);
    }

    const enriched = enrichItemsWithRoas([
      {
        id: extractMlbItemIdFromUrl(rawUrl) || 'comp-1',
        titulo: titulo && !isGenericMarketplaceTitle(titulo) ? titulo : slugTitle,
        vendedor: scraped?.vendedor || `${mp} Concorrente`,
        marketplace: mp,
        url: rawUrl,
        preco,
        full: Boolean(scraped?.full),
        catalogo: Boolean(scraped?.catalogo),
        qtdFotos: scraped?.fotos || 4,
        estoqueEstimado: scraped?.estoqueEstimado || 18,
        nota: scraped?.nota || 4.7,
        vendasEstimadas: scraped?.vendasEstimadas || 30,
        parcelamento: scraped?.parcelamento,
        freteGratis: scraped?.freteGratis,
        tipoAnuncio: scraped?.tipoAnuncio,
      },
    ]);

    res.status(200).json({
      mode,
      items: enriched,
      summary: buildSummary(enriched, 'Link do Anúncio Concorrente'),
      origemDados: inferListingDataOrigin(scraped?.fonteDados),
      groundingUrls: [rawUrl],
    });
    return;
  }

  // (b) Link do catálogo inteiro da loja / cliente
  if (mode === 'store_catalog') {
    const detectedMp = detectBrazilMarketplaceFromUrl(rawUrl);
    const mp: 'Mercado Livre' | 'Shopee' | 'Magalu' =
      detectedMp === 'Shopee'
        ? 'Shopee'
        : detectedMp === 'Magalu'
          ? 'Magalu'
          : 'Mercado Livre';

    const catalogScraped = await scrapeStorefrontCatalogHtml(rawUrl, mp);
    let rawList = catalogScraped.map((it) => ({
      id: it.idAnuncio,
      titulo: it.titulo,
      vendedor: `${mp} (Catálogo)`,
      marketplace: mp,
      url: it.url,
      preco: it.preco,
      full: it.full,
      catalogo: it.catalogo,
      qtdFotos: it.qtdFotos,
      estoqueEstimado: it.estoque,
      nota: it.nota,
      vendasEstimadas: it.vendasPeriodo,
    }));

    const groundingUrls: string[] = [rawUrl];
    const slugQuery = extractSearchQueryFromBrazilUrl(rawUrl);
    if (rawList.length === 0) {
      const ai = getServerGeminiClient();
      if (ai) {
        try {
          const { response } =
            await generateGeminiContentWithCascade(ai, {
              contents: `Liste até 15 produtos representativos da loja/catálogo brasileiro "${rawUrl}" (contexto "${slugQuery}") nos domínios .com.br em BRL (R$). PROIBIDO retornar nome genérico da plataforma como título e PROIBIDO inventar IDs numéricos de URL (como MLB-123456789) ou links fictícios. Retorne EXCLUSIVAMENTE JSON array: [{"titulo":"...","vendedor":"...","preco":99.9,"full":true,"catalogo":true,"qtdFotos":6,"estoqueEstimado":25,"nota":4.8,"vendasEstimadas":40}]`,
              systemInstruction: BRAZIL_AI_SYSTEM_INSTRUCTION,
            });
          const parsed = extractJsonBlockFromText(response.text || '');
          if (Array.isArray(parsed)) {
            rawList = parsed
              .filter(
                (x): x is Record<string, unknown> =>
                  Boolean(x && typeof x === 'object')
              )
              .map((x, idx) => {
                const itemTitulo = String(x.titulo || '').trim();
                return {
                  id: `cat-ai-${idx + 1}`,
                  titulo: itemTitulo,
                  vendedor: String(x.vendedor || `${mp} Catálogo`).trim(),
                  marketplace: mp,
                  url: buildOfficialBrazilSearchUrl(itemTitulo || slugQuery || mp, mp),
                  preco: parsePriceNumber(x.preco),
                  full: Boolean(x.full),
                  catalogo: Boolean(x.catalogo),
                  qtdFotos: Math.max(1, Math.round(Number(x.qtdFotos) || 5)),
                  estoqueEstimado: Math.max(1, Math.round(Number(x.estoqueEstimado) || 20)),
                  nota: Number(x.nota || 4.6),
                  vendasEstimadas: Math.max(1, Math.round(Number(x.vendasEstimadas) || 10)),
                };
              })
              .filter((x) => !isGenericMarketplaceTitle(x.titulo) && x.preco > 0);
          }
        } catch {
          // fallback tratado abaixo
        }
      }
    }

    if (rawList.length === 0) {
      const platTab: RadarPlatformTab =
        mp === 'Shopee' ? 'shopee' : mp === 'Magalu' ? 'magalu' : 'mercadolivre';
      const fallbackRadar = await executeBrazilRadarQuery(
        slugQuery || `${mp} mais vendidos`,
        platTab,
        false
      );
      rawList = fallbackRadar.items.slice(0, 12).map((it) => ({
        id: it.id,
        titulo: it.titulo,
        vendedor: it.vendedor,
        marketplace: it.marketplace,
        url: it.url,
        preco: it.preco,
        full: it.full,
        catalogo: it.catalogo,
        qtdFotos: it.qtdFotos || 5,
        estoqueEstimado: 20,
        nota: it.nota,
        vendasEstimadas: it.vendasEstimadas,
      }));
    }

    const enriched = enrichItemsWithRoas(rawList);
    res.status(200).json({
      mode,
      items: enriched,
      summary: buildSummary(enriched, 'Catálogo Inteiro da Loja / Cliente'),
      origemDados: catalogScraped.length > 0 ? 'leitura_direta' : 'estimativa',
      groundingUrls: Array.from(new Set(groundingUrls)).slice(0, 10),
    });
    return;
  }

  // (c) Link de página de pesquisa (.com.br)
  if (mode === 'search_page_url') {
    const detectedMp = detectBrazilMarketplaceFromUrl(rawUrl);
    const platTab: RadarPlatformTab =
      detectedMp === 'Shopee'
        ? 'shopee'
        : detectedMp === 'Magalu'
          ? 'magalu'
          : 'mercadolivre';
    const mpLabel: 'Mercado Livre' | 'Shopee' | 'Magalu' =
      platTab === 'shopee'
        ? 'Shopee'
        : platTab === 'magalu'
          ? 'Magalu'
          : 'Mercado Livre';

    const extractedQuery = extractSearchQueryFromBrazilUrl(rawUrl);
    const scrapedSerp = await scrapeStorefrontCatalogHtml(rawUrl, mpLabel);

    let combinedRaw = scrapedSerp.map((it) => ({
      id: it.idAnuncio,
      titulo: it.titulo,
      vendedor: `${mpLabel} Brasil`,
      marketplace: mpLabel,
      url: it.url,
      preco: it.preco,
      full: it.full,
      catalogo: it.catalogo,
      qtdFotos: it.qtdFotos,
      estoqueEstimado: it.estoque,
      nota: it.nota,
      vendasEstimadas: it.vendasPeriodo,
    }));
    const groundingUrls: string[] = [rawUrl];

    let radarFallbackOrigin: DataOriginType | null = null;
    if (combinedRaw.length < 6) {
      const radarRes = await executeBrazilRadarQuery(
        extractedQuery.length >= 2 ? extractedQuery : `${mpLabel} ofertas`,
        platTab,
        true
      );
      radarFallbackOrigin = radarRes.origemDados;
      groundingUrls.push(...radarRes.groundingUrls);
      const seenUrls = new Set(combinedRaw.map((c) => normalizeFavoriteListingUrl(c.url)));
      for (const rItem of radarRes.items) {
        const norm = normalizeFavoriteListingUrl(rItem.url);
        if (!seenUrls.has(norm)) {
          seenUrls.add(norm);
          combinedRaw.push({
            id: rItem.id,
            titulo: rItem.titulo,
            vendedor: rItem.vendedor,
            marketplace: rItem.marketplace,
            url: rItem.url,
            preco: rItem.preco,
            full: rItem.full,
            catalogo: rItem.catalogo,
            qtdFotos: rItem.qtdFotos || 5,
            estoqueEstimado: 20,
            nota: rItem.nota,
            vendasEstimadas: rItem.vendasEstimadas,
          });
        }
      }
    }

    const enriched = enrichItemsWithRoas(combinedRaw.slice(0, 35));
    const searchPageOrigin: DataOriginType =
      scrapedSerp.length > 0
        ? 'leitura_direta'
        : radarFallbackOrigin ?? 'estimativa';
    res.status(200).json({
      mode,
      extractedQuery,
      items: enriched,
      summary: buildSummary(
        enriched,
        `Página de Pesquisa (${extractedQuery || mpLabel})`
      ),
      origemDados: searchPageOrigin,
      groundingUrls: Array.from(new Set(groundingUrls)).slice(0, 10),
    });
    return;
  }

  // (d) Pesquisa interna filtrada por plataforma
  const radarRes = await executeBrazilRadarQuery(rawQuery, platform, true);

  const enriched = enrichItemsWithRoas(
    radarRes.items.map((it) => ({
      id: it.id,
      titulo: it.titulo,
      vendedor: it.vendedor,
      marketplace: it.marketplace,
      url: it.url,
      preco: it.preco,
      full: it.full,
      catalogo: it.catalogo,
      qtdFotos: it.qtdFotos || 5,
      estoqueEstimado: 20,
      nota: it.nota,
      vendasEstimadas: it.vendasEstimadas,
    }))
  );

  res.status(200).json({
    mode,
    query: rawQuery,
    platform,
    items: enriched,
    summary: buildSummary(enriched, `Pesquisa Interna (${rawQuery})`),
    origemDados: radarRes.origemDados,
    groundingUrls: radarRes.groundingUrls,
  });
}

async function handleRefreshCompetitors(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    targetUrl?: unknown;
    grupoProduto?: unknown;
    sourceType?: unknown;
    storeName?: unknown;
  };
  const targetUrl = typeof body.targetUrl === 'string' ? body.targetUrl.trim() : '';
  const targetStore =
    typeof body.storeName === 'string' ? body.storeName.trim().toLowerCase() : '';

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);

    await Promise.all([
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_HISTORICO_HORA,
        HEADERS_HISTORICO_HORA
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        HEADERS_CATALOGO_LOJAS
      ),
    ]);

    const [configRows, historyRows, catalogoRows, lojasRows] = await Promise.all([
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CONFIGURACAO),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_HISTORICO_HORA),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CATALOGO_LOJAS),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_LOJAS_MONITORADAS),
    ]);

    const userNorm = user.usuario.toLowerCase();
    const { dateTimeBr } = getBrasiliaDateParts();
    let refreshedCount = 0;

    // 1) Atualiza concorrentes individuais em Configuracao -> Historico_Hora
    if (body.sourceType !== 'catalog') {
      const compConfigs = configRows.filter((r) => {
        if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
        if (String(r.Tipo || '').trim().toLowerCase() !== 'concorrente') return false;
        const u = String(r.URL || '').trim();
        if (!isAllowedBrazilMarketplaceUrl(u)) return false;
        if (targetUrl) {
          return normalizeFavoriteListingUrl(u) === normalizeFavoriteListingUrl(targetUrl);
        }
        return true;
      });

      const userHistory = historyRows
        .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
        .sort((a, b) => String(a.Data_Hora || '').localeCompare(String(b.Data_Hora || '')));

      const rowsToAppend: Array<Array<string | number>> = [];
      for (const cfg of compConfigs.slice(0, 12)) {
        const url = String(cfg.URL || '').trim();
        const grupoProduto = String(cfg.Grupo_Produto || '').trim() || 'Concorrente';
        const marketplace = normalizeMarketplaceName(
          String(cfg.Marketplace || ''),
          url
        );
        const scraped = await scrapeBrazilListingDetails(url);
        if (!scraped) continue;

        const prevRow = [...userHistory]
          .reverse()
          .find(
            (h) =>
              String(h.Grupo_Produto || '').trim().toLowerCase() ===
                grupoProduto.toLowerCase() &&
              String(h.Tipo || '').trim().toLowerCase() === 'concorrente'
          );

        const prevStock = Math.max(0, Math.round(parseSheetNum(prevRow?.Estoque_Atual, 0)));
        const newStock = scraped.estoqueEstimado || prevStock;
        const variacaoEstoque =
          prevStock > 0 && newStock > 0 && prevStock > newStock
            ? prevStock - newStock
            : 0;
        const vendasDia =
          variacaoEstoque > 0
            ? variacaoEstoque
            : scraped.vendasEstimadas > 0
              ? Math.max(1, Math.round(scraped.vendasEstimadas / 30))
              : 0;

        if (cfg.__sheetRow) {
          await updateSheetRowValues(
            accessToken,
            spreadsheetId,
            TAB_CONFIGURACAO,
            Number(cfg.__sheetRow),
            [
              user.usuario,
              'Concorrente',
              grupoProduto,
              marketplace,
              url,
              0,
              parseSheetNum(cfg.Imposto_Pct, 6),
              scraped.comissaoPct,
              scraped.taxaFixa,
              scraped.custoEnvioEstimado,
            ]
          );
        }

        rowsToAppend.push([
          user.usuario,
          dateTimeBr,
          extractMlbItemIdFromUrl(url) || `COMP-${cfg.__sheetRow || Date.now()}`,
          'Concorrente',
          grupoProduto,
          marketplace,
          scraped.titulo,
          scraped.preco > 0 ? scraped.preco : parseSheetNum(prevRow?.Preco, 0),
          newStock,
          variacaoEstoque,
          vendasDia,
          vendasDia,
          scraped.full ? 'Sim' : 'Nao',
          scraped.catalogo ? 'Sim' : 'Nao',
          scraped.nota,
          0,
          scraped.fotos,
          scraped.categoria,
          scraped.vendasEstimadas,
          scraped.tipoAnuncio,
          scraped.freteGratis ? 'Sim' : 'Nao',
          scraped.parcelamento,
          scraped.vendedor,
        ]);
        refreshedCount += 1;
      }

      if (rowsToAppend.length > 0) {
        await appendSheetRows(accessToken, spreadsheetId, TAB_HISTORICO_HORA, rowsToAppend);
      }
    }

    // 2) Atualiza lojas concorrentes em Lojas_Monitoradas / Catalogo_Lojas se solicitado
    if (body.sourceType === 'catalog' || !targetUrl) {
      const compStores = lojasRows.filter((r) => {
        if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
        const tLoja = String(r.Tipo_Loja || '').trim().toLowerCase();
        if (tLoja !== 'concorrente') return false;
        if (targetStore) {
          return String(r.Nome_Loja || '').trim().toLowerCase() === targetStore;
        }
        return Boolean(targetUrl) === false;
      });

      for (const storeRow of compStores.slice(0, 4)) {
        const sUrl = String(storeRow.URL_Loja || '').trim();
        const sName = String(storeRow.Nome_Loja || '').trim();
        const mp = normalizeMarketplaceName(String(storeRow.Marketplace || ''), sUrl);
        if (!isAllowedBrazilMarketplaceUrl(sUrl)) continue;
        const freshItems = await scrapeStorefrontCatalogHtml(sUrl, mp);
        if (freshItems.length > 0) {
          const audit = buildCatalogAuditBreakdown({
            storeName: sName,
            tipoLoja: 'Concorrente',
            marketplace: mp,
            storeUrl: sUrl,
            dataHora: dateTimeBr,
            rawItems: freshItems,
          });
          await appendSheetRows(
            accessToken,
            spreadsheetId,
            TAB_CATALOGO_LOJAS,
            audit.itens.map((item) => [
              user.usuario,
              dateTimeBr,
              'Concorrente',
              sName,
              item.idAnuncio,
              item.titulo,
              item.preco,
              item.estoque,
              item.vendasPeriodo,
              item.full ? 'Sim' : 'Nao',
              item.catalogo ? 'Sim' : 'Nao',
              item.nota,
              item.tendencia,
              item.escalabilidade,
              item.url,
              item.qtdFotos,
            ])
          );
          refreshedCount += audit.itens.length;
        }
      }
    }

    const [freshConfig, freshHistory, freshCatalogo] = await Promise.all([
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CONFIGURACAO),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_HISTORICO_HORA),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CATALOGO_LOJAS),
    ]);

    const models = buildUserWorkspaceModels({
      usuario: user.usuario,
      configRows: freshConfig,
      historyRows: freshHistory,
      catalogoRows: freshCatalogo,
    });

    res.status(200).json({
      ok: true,
      refreshedCount,
      refreshedAtBr: dateTimeBr,
      ...models,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao atualizar informações reais do concorrente.',
    });
  }
}

async function handleUpdateCatalogCompetitor(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    originalStoreName?: unknown;
    storeName?: unknown;
    url?: unknown;
    marketplace?: unknown;
  };
  const origName = String(body.originalStoreName || '').trim();
  const newName = String(body.storeName || '').trim();
  const newUrl = String(body.url || '').trim();
  if (!origName || !newName) {
    res.status(400).json({ error: 'Informe o nome do concorrente.' });
    return;
  }
  if (newUrl && !isAllowedBrazilMarketplaceUrl(newUrl)) {
    res.status(400).json({ error: 'URL inválida: use apenas domínios .com.br.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const userNorm = user.usuario.toLowerCase();
    const origNorm = origName.toLowerCase();

    const [lojasRows, catRows] = await Promise.all([
      readSheetTabRecords(accessToken, spreadsheetId, TAB_LOJAS_MONITORADAS),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CATALOGO_LOJAS),
    ]);

    for (const r of lojasRows) {
      if (
        String(r.Usuario || '').trim().toLowerCase() === userNorm &&
        String(r.Nome_Loja || '').trim().toLowerCase() === origNorm &&
        r.__sheetRow
      ) {
        const mp = normalizeMarketplaceName(
          String(body.marketplace || r.Marketplace || ''),
          newUrl || String(r.URL_Loja || '')
        );
        await updateSheetRowValues(
          accessToken,
          spreadsheetId,
          TAB_LOJAS_MONITORADAS,
          Number(r.__sheetRow),
          [
            user.usuario,
            newName,
            mp,
            newUrl || String(r.URL_Loja || ''),
            String(r.Ativo || 'Sim'),
            String(r.Tipo_Loja || 'Concorrente'),
          ]
        );
      }
    }

    for (const r of catRows) {
      if (
        String(r.Usuario || '').trim().toLowerCase() === userNorm &&
        String(r.Nome_Loja || '').trim().toLowerCase() === origNorm &&
        r.__sheetRow
      ) {
        await updateSheetRowValues(
          accessToken,
          spreadsheetId,
          TAB_CATALOGO_LOJAS,
          Number(r.__sheetRow),
          [
            user.usuario,
            String(r.Data_Hora || ''),
            String(r.Tipo || 'Concorrente'),
            newName,
            String(r.ID_Anuncio || ''),
            String(r.Titulo || ''),
            parseSheetNum(r.Preco, 0),
            parseSheetNum(r.Estoque, 0),
            parseSheetNum(r.Vendas_Periodo, 0),
            String(r.Full || 'Nao'),
            String(r.Catalogo || 'Nao'),
            parseSheetNum(r.Nota, 4.7),
            String(r.Tendencia || 'Estável'),
            String(r.Escalabilidade || 'Média'),
            String(r.URL_Produto || ''),
            parseSheetNum(r.Qtd_Fotos, 4),
          ]
        );
      }
    }

    res.status(200).json({ ok: true });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Não foi possível editar o concorrente na planilha.',
    });
  }
}

async function handleDeleteCatalogCompetitor(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as { storeName?: unknown };
  const storeName = String(body.storeName || '').trim();
  if (!storeName) {
    res.status(400).json({ error: 'Informe o nome do concorrente para exclusão.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const userNorm = user.usuario.toLowerCase();
    const storeNorm = storeName.toLowerCase();

    const [catRows, lojasRows] = await Promise.all([
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CATALOGO_LOJAS),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_LOJAS_MONITORADAS),
    ]);

    const catRowsToDelete = catRows
      .filter(
        (r) =>
          String(r.Usuario || '').trim().toLowerCase() === userNorm &&
          String(r.Tipo || '').trim().toLowerCase() === 'concorrente' &&
          String(r.Nome_Loja || '').trim().toLowerCase() === storeNorm &&
          r.__sheetRow
      )
      .map((r) => Number(r.__sheetRow))
      .sort((a, b) => b - a);

    for (const rowNum of catRowsToDelete) {
      await deleteSheetRowByNumber(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        rowNum
      );
    }

    const lojasRowsToDelete = lojasRows
      .filter(
        (r) =>
          String(r.Usuario || '').trim().toLowerCase() === userNorm &&
          String(r.Tipo_Loja || '').trim().toLowerCase() === 'concorrente' &&
          String(r.Nome_Loja || '').trim().toLowerCase() === storeNorm &&
          r.__sheetRow
      )
      .map((r) => Number(r.__sheetRow))
      .sort((a, b) => b - a);

    for (const rowNum of lojasRowsToDelete) {
      await deleteSheetRowByNumber(
        accessToken,
        spreadsheetId,
        TAB_LOJAS_MONITORADAS,
        rowNum
      );
    }

    res.status(200).json({
      ok: true,
      deletedCatalogRows: catRowsToDelete.length,
      deletedStoreRows: lojasRowsToDelete.length,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Falha ao excluir concorrente da planilha.',
    });
  }
}

function isDisallowedIpAddress(ipStr: string): boolean {
  const clean = ipStr.trim().toLowerCase();
  const normalized = clean.startsWith('::ffff:') ? clean.slice(7) : clean;
  const version = net.isIP(normalized);
  if (version === 0) return true;

  if (version === 4) {
    const parts = normalized.split('.').map((p) => Number(p));
    if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  // IPv6
  if (
    normalized === '::' ||
    normalized === '::1' ||
    normalized.startsWith('fe80:') ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('ff')
  ) {
    return true;
  }
  return false;
}

async function validateSafeWebhookUrl(
  rawUrl: string
): Promise<{ safe: boolean; reason?: string; cleanUrl?: string }> {
  const clean = String(rawUrl || '').trim();
  if (!clean) {
    return { safe: true, cleanUrl: '' };
  }
  if (clean.length > 2048) {
    return { safe: false, reason: 'URL do Webhook excede 2048 caracteres.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(clean);
  } catch {
    return { safe: false, reason: 'Formato de URL inválido para Webhook.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { safe: false, reason: 'Webhook aceita apenas protocolo http:// ou https://.' };
  }
  if (parsed.username || parsed.password) {
    return { safe: false, reason: 'Webhook não pode conter credenciais embutidas na URL.' };
  }

  const host = parsed.hostname.trim().toLowerCase().replace(/\.+$/, '');
  const blockedHosts = new Set([
    'localhost',
    'metadata',
    'metadata.google.internal',
    '169.254.169.254',
  ]);
  if (
    !host ||
    blockedHosts.has(host) ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return { safe: false, reason: 'Host interno ou reservado bloqueado por segurança (SSRF).' };
  }

  if (net.isIP(host) !== 0) {
    if (isDisallowedIpAddress(host)) {
      return { safe: false, reason: 'IP privado/loopback bloqueado por segurança (SSRF).' };
    }
    return { safe: true, cleanUrl: clean };
  }

  if (!host.includes('.')) {
    return { safe: false, reason: 'Informe um domínio público válido para o Webhook.' };
  }

  try {
    const records = await dns.lookup(host, { all: true });
    for (const rec of records) {
      if (isDisallowedIpAddress(rec.address)) {
        return {
          safe: false,
          reason: 'O domínio do Webhook resolve para um IP interno/privado bloqueado.',
        };
      }
    }
  } catch {
    // Caso DNS falhe temporariamente, mantém validação de host público válido
  }

  if (
    (host === 'ntfy.sh' || host.endsWith('.ntfy.sh')) &&
    (!parsed.pathname || parsed.pathname === '/')
  ) {
    return {
      safe: false,
      reason: 'Para ntfy.sh informe o tópico na URL (ex: https://ntfy.sh/seu_topico_unico).',
    };
  }

  return { safe: true, cleanUrl: clean };
}

async function dispatchWebhookHttpPost(
  webhookUrl: string,
  payload: Record<string, unknown>,
  webhookSecret = ''
): Promise<{ ok: boolean; statusCode: number; detail: string }> {
  const validation = await validateSafeWebhookUrl(webhookUrl);
  if (!validation.safe || !validation.cleanUrl) {
    return {
      ok: false,
      statusCode: 400,
      detail: validation.reason || 'URL de Webhook inválida.',
    };
  }

  const cleanUrl = validation.cleanUrl;
  const parsedUrl = new URL(cleanUrl);
  const host = parsedUrl.hostname.toLowerCase();
  const isNtfy = (host === 'ntfy.sh' || host.endsWith('.ntfy.sh')) && parsedUrl.pathname.length > 1;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    let bodyPayload: string;
    const headers: Record<string, string> = {
      'User-Agent': 'PetPulse-BI-Webhook/1.0',
    };

    if (isNtfy) {
      const titleText = `PetPulse BI · ${String(payload.tipo_alerta || 'Alerta Crítico')}`.replace(/[\r\n]/g, ' ');
      const lines = [
        payload.usuario ? `Loja/Usuário: ${String(payload.usuario)}` : '',
        payload.produto ? `Produto: ${String(payload.produto)}` : '',
        payload.concorrente ? `Origem: ${String(payload.concorrente)}` : '',
        payload.mensagem ? `Detalhe: ${String(payload.mensagem)}` : '',
        payload.data_hora_br ? `Horário (BRT): ${String(payload.data_hora_br)}` : '',
      ].filter(Boolean);
      bodyPayload = lines.join('\n');
      headers['Content-Type'] = 'text/plain; charset=utf-8';
      headers.Title = titleText;
      headers.Priority = payload.critico ? 'high' : 'default';
      headers.Tags = payload.critico ? 'rotating_light,chart_with_downwards_trend' : 'white_check_mark';
    } else {
      bodyPayload = JSON.stringify(payload);
      headers['Content-Type'] = 'application/json; charset=utf-8';
      const secretClean = (webhookSecret || process.env.WEBHOOK_SECRET || '').trim();
      if (secretClean) {
        const digest = crypto
          .createHmac('sha256', secretClean)
          .update(bodyPayload, 'utf8')
          .digest('hex');
        headers['X-PetPulse-Signature'] = `sha256=${digest}`;
      }
    }

    const resp = await fetch(cleanUrl, {
      method: 'POST',
      headers,
      body: bodyPayload,
      redirect: 'error',
      signal: controller.signal,
    });
    clearTimeout(timer);
    const respText = (await resp.text()).slice(0, 180);
    if (resp.ok) {
      return { ok: true, statusCode: resp.status, detail: respText || 'OK' };
    }
    return {
      ok: false,
      statusCode: resp.status,
      detail: `Endpoint retornou HTTP ${resp.status}${respText ? `: ${respText}` : ''}`,
    };
  } catch (err) {
    clearTimeout(timer);
    return {
      ok: false,
      statusCode: 502,
      detail:
        err instanceof Error
          ? `Falha de rede ao disparar Webhook: ${err.message}`
          : 'Erro de rede ao disparar Webhook.',
    };
  }
}

function parseBoolSimFlag(raw: unknown, fallback: boolean): boolean {
  const clean = String(raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  if (!clean) return fallback;
  return clean === 'sim' || clean === 'true' || clean === '1' || clean === 'yes';
}

async function handleGetNotificationsConfig(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);

    await Promise.all([
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_CONFIG_NOTIFICACOES,
        HEADERS_CONFIG_NOTIFICACOES
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_HISTORICO_NOTIFICACOES,
        HEADERS_HISTORICO_NOTIFICACOES
      ),
    ]);

    const [cfgRows, histRows] = await Promise.all([
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_CONFIG_NOTIFICACOES,
        HEADERS_CONFIG_NOTIFICACOES
      ),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_HISTORICO_NOTIFICACOES,
        HEADERS_HISTORICO_NOTIFICACOES
      ),
    ]);

    const userNorm = user.usuario.trim().toLowerCase();
    const matchedCfg = cfgRows.find(
      (r) => String(r.Usuario || '').trim().toLowerCase() === userNorm
    );

    const config: NotificationConfigRecord = {
      usuario: user.usuario,
      ativoGeral: matchedCfg ? parseBoolSimFlag(matchedCfg.Ativo_Geral, true) : true,
      telegramChatId: String(matchedCfg?.Telegram_Chat_ID || '').trim(),
      alertaEstoqueBaixo: matchedCfg
        ? parseBoolSimFlag(matchedCfg.Alerta_Estoque_Baixo, true)
        : true,
      limiteEstoque: Math.max(0, Math.round(parseSheetNum(matchedCfg?.Limite_Estoque, 5))),
      alertaPromocao: matchedCfg
        ? parseBoolSimFlag(matchedCfg.Alerta_Promocao, true)
        : true,
      alertaVendaPico: matchedCfg
        ? parseBoolSimFlag(matchedCfg.Alerta_Venda_Pico, true)
        : true,
      limiteVendaHora: Math.max(
        1,
        Math.round(parseSheetNum(matchedCfg?.Limite_Venda_Hora, 5))
      ),
      alertaCatalogoFull: matchedCfg
        ? parseBoolSimFlag(matchedCfg.Alerta_Catalogo_Full, true)
        : true,
      webhookUrl: String(matchedCfg?.Webhook_URL || '').trim(),
    };

    const history: NotificationHistoryRow[] = histRows
      .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
      .map((r) => ({
        sheetRow: Number(r.__sheetRow) || undefined,
        usuario: user.usuario,
        dataHora: String(r.Data_Hora || '').trim(),
        tipoAlerta: String(r.Tipo_Alerta || '').trim(),
        concorrente: String(r.Concorrente || '').trim(),
        produto: String(r.Produto || '').trim(),
        mensagem: String(r.Mensagem || '').trim(),
        lida: parseBoolSimFlag(r.Lida, false),
      }))
      .reverse()
      .slice(0, 120);

    res.status(200).json({ config, history });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar Config_Notificacoes no Google Sheets.',
    });
  }
}

async function handlePutNotificationsConfig(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Partial<NotificationConfigRecord>;
  const webhookValidation = await validateSafeWebhookUrl(String(body.webhookUrl || ''));
  if (!webhookValidation.safe) {
    res.status(400).json({
      error: webhookValidation.reason || 'Webhook URL inválida.',
    });
    return;
  }

  const nextConfig: NotificationConfigRecord = {
    usuario: user.usuario,
    ativoGeral: body.ativoGeral !== false,
    telegramChatId: String(body.telegramChatId || '').trim(),
    alertaEstoqueBaixo: body.alertaEstoqueBaixo !== false,
    limiteEstoque: Math.max(0, Math.round(Number(body.limiteEstoque ?? 5) || 0)),
    alertaPromocao: body.alertaPromocao !== false,
    alertaVendaPico: body.alertaVendaPico !== false,
    limiteVendaHora: Math.max(1, Math.round(Number(body.limiteVendaHora ?? 5) || 5)),
    alertaCatalogoFull: body.alertaCatalogoFull !== false,
    webhookUrl: webhookValidation.cleanUrl || '',
  };

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_CONFIG_NOTIFICACOES,
      HEADERS_CONFIG_NOTIFICACOES
    );

    const cfgRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONFIG_NOTIFICACOES,
      HEADERS_CONFIG_NOTIFICACOES
    );
    const userNorm = user.usuario.trim().toLowerCase();
    const matchedCfg = cfgRows.find(
      (r) => String(r.Usuario || '').trim().toLowerCase() === userNorm
    );

    const rowValues: Array<string | number> = [
      user.usuario,
      nextConfig.ativoGeral ? 'Sim' : 'Nao',
      nextConfig.telegramChatId,
      nextConfig.alertaEstoqueBaixo ? 'Sim' : 'Nao',
      nextConfig.limiteEstoque,
      nextConfig.alertaPromocao ? 'Sim' : 'Nao',
      nextConfig.alertaVendaPico ? 'Sim' : 'Nao',
      nextConfig.limiteVendaHora,
      nextConfig.alertaCatalogoFull ? 'Sim' : 'Nao',
      nextConfig.webhookUrl,
    ];

    if (matchedCfg && Number(matchedCfg.__sheetRow) >= 2) {
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_CONFIG_NOTIFICACOES,
        Number(matchedCfg.__sheetRow),
        rowValues
      );
    } else {
      await appendSheetRows(accessToken, spreadsheetId, TAB_CONFIG_NOTIFICACOES, [
        rowValues,
      ]);
    }

    res.status(200).json({
      ok: true,
      config: nextConfig,
      message: `Preferências de ${user.nomeExibicao} salvas em Config_Notificacoes!`,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao salvar preferências em Config_Notificacoes.',
    });
  }
}

async function handleTestWebhook(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as { webhookUrl?: unknown };
  const rawUrl = String(body.webhookUrl || '').trim();
  if (!rawUrl) {
    res.status(400).json({ error: 'Informe a URL do Webhook antes de testar.' });
    return;
  }

  const { dateTimeBr } = getBrasiliaDateParts();
  const result = await dispatchWebhookHttpPost(rawUrl, {
    event: 'petpulse.teste_webhook',
    critico: false,
    usuario: user.usuario,
    nome_exibicao: user.nomeExibicao,
    data_hora_br: dateTimeBr,
    tipo_alerta: 'Teste de Conexão em Tempo Real',
    produto: 'Monitoramento Competitivo BR',
    concorrente: user.nomeExibicao,
    mensagem:
      'Webhook validado com sucesso para alertas críticos de estoque baixo/zerado e alteração de preço.',
    moeda: 'BRL',
  });

  if (!result.ok) {
    res.status(result.statusCode >= 400 ? result.statusCode : 502).json({
      error: result.detail,
    });
    return;
  }

  res.status(200).json({
    ok: true,
    statusCode: result.statusCode,
    message: `Webhook disparado e validado com sucesso (HTTP ${result.statusCode})!`,
  });
}

async function handleMarkNotificationsRead(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const histRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_HISTORICO_NOTIFICACOES,
      HEADERS_HISTORICO_NOTIFICACOES
    );
    const userNorm = user.usuario.trim().toLowerCase();
    const unreadRows = histRows.filter(
      (r) =>
        String(r.Usuario || '').trim().toLowerCase() === userNorm &&
        !parseBoolSimFlag(r.Lida, false) &&
        Number(r.__sheetRow) >= 2
    );

    for (const r of unreadRows) {
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_HISTORICO_NOTIFICACOES,
        Number(r.__sheetRow),
        [
          r.Usuario || user.usuario,
          r.Data_Hora || '',
          r.Tipo_Alerta || '',
          r.Concorrente || '',
          r.Produto || '',
          r.Mensagem || '',
          'Sim',
        ]
      );
    }

    res.status(200).json({
      ok: true,
      updatedCount: unreadRows.length,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Não foi possível marcar notificações como lidas.',
    });
  }
}

function sanitizeInventoryImageUrl(raw: unknown): string {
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

function parseDelimitedTextToMatrix(rawText: string): string[][] {
  const clean = String(rawText || '').replace(/^\uFEFF/, '');
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];
  const sample = lines[0];
  const counts = {
    ';': (sample.match(/;/g) || []).length,
    ',': (sample.match(/,/g) || []).length,
    '\t': (sample.match(/\t/g) || []).length,
  };
  const sep =
    counts['\t'] > counts[';'] && counts['\t'] > counts[',']
      ? '\t'
      : counts[';'] >= counts[','] && counts[';'] > 0
        ? ';'
        : ',';
  return lines.map((line) => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === sep && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  });
}

function buildEstoqueCustosSheetRecord(
  usuario: string,
  m: {
    contaId?: string;
    sku: string;
    titulo: string;
    categoria: string;
    marketplace: MarketplaceName;
    estoqueAtual: number;
    custoCompra: number;
    pesoKg: number;
    impostoPct: number;
    precoVendaAtual: number;
    url: string;
    imagem?: string;
    atualizadoEmBr: string;
  },
  fallbackContaId = ''
): Record<string, string | number> {
  const parsedCost = parseStrictUpSellerDecimalCost(m.custoCompra);
  return {
    Usuario: usuario,
    Conta_ID: String(m.contaId || fallbackContaId || '').trim(),
    SKU: String(m.sku || '').trim(),
    Titulo: stripCatalogPrefixFromTitle(m.titulo || m.sku),
    Categoria: m.categoria,
    Marketplace: m.marketplace,
    Estoque_Atual: Math.max(0, Math.round(Number(m.estoqueAtual) || 0)),
    Custo_Compra: parsedCost.custo !== null ? parsedCost.custo : '',
    Status_Custo: parsedCost.statusCusto,
    Peso_Kg: m.pesoKg,
    Imposto_Pct: m.impostoPct,
    Preco_Atual: m.precoVendaAtual,
    URL: m.url,
    Imagem: sanitizeInventoryImageUrl(m.imagem || ''),
    Atualizado_Em: m.atualizadoEmBr,
  };
}

function mapInventorySheetRowsForUser(
  rows: Array<Record<string, string>>,
  usuario: string,
  contaIdFilter?: string
): InventoryCostItem[] {
  const userNorm = usuario.trim().toLowerCase();
  const contaNorm = String(contaIdFilter || '').trim().toLowerCase();
  const filterByConta =
    Boolean(contaNorm) && contaNorm !== 'todos' && contaNorm !== 'all';

  return rows
    .filter((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
      if (filterByConta) {
        const rowConta = String(r.Conta_ID || '').trim().toLowerCase();
        if (rowConta && rowConta !== contaNorm) return false;
      }
      return true;
    })
    .map((r, idx) => {
      const tituloLimpo = stripCatalogPrefixFromTitle(String(r.Titulo || '').trim());
      const url = String(r.URL || '').trim();
      const inferred = identifyBrazilProductCategoryAndWeight(tituloLimpo, url);
      const rawCat = String(r.Categoria || '').trim();
      const categoria = (rawCat || inferred.categoria) as CompetitorCategoryName;
      const pesoParsed = parseSheetNum(r.Peso_Kg, 0);
      const pesoKg = Number(
        Math.max(0.05, pesoParsed > 0 ? pesoParsed : inferred.pesoVolumetricoKg).toFixed(2)
      );
      const marketplace = normalizeMarketplaceName(
        String(r.Marketplace || ''),
        url
      );
      const sheetRow = Number(r.__sheetRow) || undefined;
      const parsedCost = parseStrictUpSellerDecimalCost(r.Custo_Compra);
      const custoCompra = parsedCost.custo ?? 0;

      return {
        id: `inv-${sheetRow || idx + 1}-${String(r.SKU || idx).replace(/[^a-z0-9]/gi, '')}`,
        sheetRow,
        usuario: String(r.Usuario || usuario).trim(),
        contaId: String(r.Conta_ID || '').trim(),
        sku: String(r.SKU || `SKU-${idx + 1}`).trim(),
        titulo: tituloLimpo || String(r.SKU || `Item ${idx + 1}`).trim(),
        categoria,
        marketplace,
        estoqueAtual: Math.max(0, Math.round(parseSheetNum(r.Estoque_Atual, 0))),
        custoCompra,
        statusCusto: parsedCost.statusCusto,
        pesoKg,
        impostoPct: Number(
          Math.max(0, Math.min(35, parseSheetNum(r.Imposto_Pct, 6))).toFixed(1)
        ),
        precoVendaAtual: Number(
          Math.max(0, parseSheetNum(r.Preco_Atual, 0)).toFixed(2)
        ),
        url: isAllowedBrazilMarketplaceUrl(url) ? url : '',
        imagem: sanitizeInventoryImageUrl(r.Imagem || ''),
        atualizadoEmBr: String(r.Atualizado_Em || '').trim(),
      };
    });
}

async function handleGetInventory(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }
  const reqContaId = String(req.query.contaId || req.query.conta_id || '').trim();

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const sheetHeaders = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    );
    const rows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );
    const items = mapInventorySheetRowsForUser(rows, user.usuario, reqContaId);
    res.status(200).json({ ok: true, items });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao carregar aba Estoque_Custos.',
    });
  }
}

async function handleCreateInventoryItem(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const titulo = stripCatalogPrefixFromTitle(String(body.titulo || '').trim());
  if (titulo.length < 2) {
    res.status(400).json({ error: 'Informe o nome do produto para salvar no estoque.' });
    return;
  }
  const url = String(body.url || '').trim();
  if (url && !isAllowedBrazilMarketplaceUrl(url)) {
    res.status(400).json({
      error: 'URL bloqueada: use apenas domínios brasileiros (.com.br).',
    });
    return;
  }

  const contaId = String(body.contaId || body.conta_id || '').trim();
  const inferred = identifyBrazilProductCategoryAndWeight(titulo, url);
  const sku =
    String(body.sku || '').trim() ||
    `SKU-${Date.now().toString(36).slice(-5).toUpperCase()}`;
  const categoria = (String(body.categoria || '').trim() ||
    inferred.categoria) as CompetitorCategoryName;
  const marketplace = normalizeMarketplaceName(
    String(body.marketplace || ''),
    url
  );
  const estoqueAtual = Math.max(
    0,
    Math.round(parseSheetNum(body.estoqueAtual ?? body.estoque ?? body.disponivel, 0))
  );
  const parsedCost = parseStrictUpSellerDecimalCost(
    body.custoCompra ?? body.custoMedio ?? body.custo
  );
  const custoCompra = parsedCost.custo ?? 0;
  const pesoRaw = parseSheetNum(body.pesoKg, 0);
  const pesoKg = Number(
    Math.max(0.05, pesoRaw > 0 ? pesoRaw : inferred.pesoVolumetricoKg).toFixed(2)
  );
  const impostoPct = Number(
    Math.max(0, Math.min(35, parseSheetNum(body.impostoPct, 6))).toFixed(1)
  );
  const precoVendaAtual = Number(
    Math.max(0, parseSheetNum(body.precoVendaAtual, 0)).toFixed(2)
  );
  const imagem = sanitizeInventoryImageUrl(body.imagem || '');
  const { dateTimeBr } = getBrasiliaDateParts();

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const sheetHeaders = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    );

    await appendSheetRows(accessToken, spreadsheetId, TAB_ESTOQUE_CUSTOS, [
      alignRecordToHeaders(
        sheetHeaders,
        buildEstoqueCustosSheetRecord(user.usuario, {
          contaId,
          sku,
          titulo,
          categoria,
          marketplace,
          estoqueAtual,
          custoCompra,
          pesoKg,
          impostoPct,
          precoVendaAtual,
          url,
          imagem,
          atualizadoEmBr: dateTimeBr,
        })
      ),
    ]);

    invalidateUserMlResponseCaches(user.usuario);

    const rows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );
    const items = mapInventorySheetRowsForUser(rows, user.usuario);
    res.status(201).json({ ok: true, items });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao salvar item em Estoque_Custos.',
    });
  }
}

async function handleImportInventory(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    csvText?: unknown;
    items?: unknown;
  };
  let parsedItems: InventoryImportDraft[] =
    typeof body.csvText === 'string' && body.csvText.trim().length > 0
      ? parseInventoryCsvText(body.csvText, user.usuario)
      : [];

  if (parsedItems.length === 0 && Array.isArray(body.items)) {
    const dateTimeNow = getBrasiliaDateParts().dateTimeBr;
    parsedItems = body.items
      .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
      .map((x, idx): InventoryImportDraft => {
        const sku = String(x.sku || `SKU-${idx + 1}`).trim();
        const rawTitulo = String(x.titulo || '').trim();
        const titulo = rawTitulo || sku;
        const url = String(x.url || '').trim();
        const inferred = identifyBrazilProductCategoryAndWeight(titulo, url);
        const rawPf =
          x.providedFields && typeof x.providedFields === 'object'
            ? (x.providedFields as Record<string, unknown>)
            : null;
        const providedFields: InventoryProvidedFields | undefined = rawPf
          ? {
              titulo: typeof rawPf.titulo === 'boolean' ? rawPf.titulo : rawTitulo.length >= 2,
              sku: typeof rawPf.sku === 'boolean' ? rawPf.sku : Boolean(String(x.sku || '').trim()),
              categoria: typeof rawPf.categoria === 'boolean' ? rawPf.categoria : Boolean(String(x.categoria || '').trim()),
              marketplace: typeof rawPf.marketplace === 'boolean' ? rawPf.marketplace : Boolean(String(x.marketplace || '').trim() || url),
              estoqueAtual: typeof rawPf.estoqueAtual === 'boolean' ? rawPf.estoqueAtual : x.estoqueAtual !== undefined,
              custoCompra: typeof rawPf.custoCompra === 'boolean' ? rawPf.custoCompra : parseSheetNum(x.custoCompra, 0) > 0,
              pesoKg: typeof rawPf.pesoKg === 'boolean' ? rawPf.pesoKg : parseSheetNum(x.pesoKg, 0) > 0,
              impostoPct: typeof rawPf.impostoPct === 'boolean' ? rawPf.impostoPct : parseSheetNum(x.impostoPct, 0) > 0,
              precoVendaAtual: typeof rawPf.precoVendaAtual === 'boolean' ? rawPf.precoVendaAtual : parseSheetNum(x.precoVendaAtual, 0) > 0,
              url: typeof rawPf.url === 'boolean' ? rawPf.url : Boolean(url && isAllowedBrazilMarketplaceUrl(url)),
            }
          : undefined;
        const mappedSkuAlt =
          typeof x.mappedSkuAlt === 'string' && x.mappedSkuAlt.trim()
            ? x.mappedSkuAlt.trim()
            : undefined;
        return {
          usuario: user.usuario,
          sku,
          mappedSkuAlt,
          titulo,
          categoria: (String(x.categoria || '').trim() ||
            inferred.categoria) as CompetitorCategoryName,
          marketplace: normalizeMarketplaceName(
            String(x.marketplace || ''),
            url
          ),
          estoqueAtual: Math.max(0, Math.round(parseSheetNum(x.estoqueAtual, 0))),
          custoCompra: Number(
            Math.max(0, parseSheetNum(x.custoCompra, 0)).toFixed(2)
          ),
          pesoKg: Number(
            Math.max(
              0.05,
              parseSheetNum(x.pesoKg, 0) || inferred.pesoVolumetricoKg
            ).toFixed(2)
          ),
          impostoPct: Number(
            Math.max(0, Math.min(35, parseSheetNum(x.impostoPct, 6))).toFixed(1)
          ),
          precoVendaAtual: Number(
            Math.max(0, parseSheetNum(x.precoVendaAtual, 0)).toFixed(2)
          ),
          url: isAllowedBrazilMarketplaceUrl(url) ? url : '',
          atualizadoEmBr: dateTimeNow,
          providedFields,
        };
      })
      .filter((it) => it.titulo.length >= 2 || it.sku.length >= 1);
  }

  if (parsedItems.length === 0) {
    res.status(400).json({
      error:
        'Nenhum item válido encontrado na planilha CSV/Excel. Verifique as colunas SKU, Titulo, Estoque_Atual e Custo_Compra.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const sheetHeaders = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    );
    const [existingSheetRows, upsellerMapSheetRows] = await Promise.all([
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        sheetHeaders
      ),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_MAPA_SKUS_UPSELLER,
        HEADERS_MAPA_SKUS_UPSELLER
      ).catch(() => []),
    ]);

    const existingItems = mapInventorySheetRowsForUser(
      existingSheetRows,
      user.usuario
    );
    const upsellerSkuMap = mapUpsellerSheetRowsForUser(
      upsellerMapSheetRows,
      user.usuario
    );

    const { toUpdate, toAppend } = mergeInventoryBatchWithExisting({
      existingRows: existingItems,
      incomingItems: parsedItems.slice(0, 500),
      upsellerSkuMap,
    });

    for (const upd of toUpdate) {
      const m = upd.item;
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        upd.sheetRow,
        alignRecordToHeaders(
          sheetHeaders,
          buildEstoqueCustosSheetRecord(user.usuario, m)
        )
      );
    }

    if (toAppend.length > 0) {
      const rowsToAppend: Array<Array<string | number>> = toAppend.map((m) =>
        alignRecordToHeaders(
          sheetHeaders,
          buildEstoqueCustosSheetRecord(user.usuario, m)
        )
      );
      await appendSheetRows(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        rowsToAppend
      );
    }

    invalidateUserMlResponseCaches(user.usuario);

    const latestRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );
    const items = mapInventorySheetRowsForUser(latestRows, user.usuario);

    res.status(200).json({
      ok: true,
      importedCount: toAppend.length,
      updatedCount: toUpdate.length,
      items,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao importar planilha em Estoque_Custos.',
    });
  }
}

async function handleParseInventoryPdf(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    fileName?: unknown;
    base64Data?: unknown;
  };
  const rawBase64 = typeof body.base64Data === 'string' ? body.base64Data.trim() : '';
  if (!rawBase64) {
    res.status(400).json({ error: 'Envie o conteúdo do arquivo PDF em base64.' });
    return;
  }

  const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  let pdfBuffer: Buffer;
  try {
    pdfBuffer = Buffer.from(cleanBase64, 'base64');
  } catch {
    res.status(400).json({ error: 'Arquivo PDF codificado de forma inválida.' });
    return;
  }

  if (pdfBuffer.length < 16 || pdfBuffer.length > 10 * 1024 * 1024) {
    res.status(400).json({
      error: 'O PDF deve ter entre 16 bytes e 10 MB para importação segura.',
    });
    return;
  }
  if (pdfBuffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    res.status(400).json({
      error: 'Assinatura inválida: envie um arquivo PDF real (%PDF-).',
    });
    return;
  }

  let extractedText = '';
  let tableExtractedItems: Array<Omit<InventoryCostItem, 'id' | 'sheetRow'>> = [];
  let bestRawMatrix: unknown[][] | null = null;

  const parser = new PDFParse({ data: pdfBuffer });
  try {
    const [textResult, tableResult] = await Promise.all([
      parser.getText().catch(() => null),
      parser.getTable().catch(() => null),
    ]);
    extractedText = String(textResult?.text || '').trim();

    if (tableResult && Array.isArray(tableResult.pages)) {
      for (const page of tableResult.pages) {
        if (!Array.isArray(page.tables)) continue;
        for (const tbl of page.tables) {
          if (!Array.isArray(tbl) || tbl.length < 2) continue;
          const parsedFromTable = parseInventoryRowsMatrix(tbl, user.usuario);
          if (parsedFromTable.length > tableExtractedItems.length) {
            tableExtractedItems = parsedFromTable;
            bestRawMatrix = tbl;
          }
        }
      }
    }
  } catch (err) {
    res.status(422).json({
      error:
        err instanceof Error
          ? `Falha ao ler texto do PDF: ${err.message}`
          : 'Não foi possível extrair conteúdo tabular deste PDF.',
    });
    return;
  } finally {
    await parser.destroy().catch(() => {});
  }

  // Fallback textual estruturado por delimitadores ou espaçamento em colunas
  if (tableExtractedItems.length === 0 && extractedText) {
    const csvCandidate = parseInventoryCsvText(extractedText, user.usuario);
    if (csvCandidate.length > 0 && csvCandidate.some((it) => it.custoCompra > 0 || it.estoqueAtual > 0)) {
      tableExtractedItems = csvCandidate;
    } else {
      const colLines = extractedText
        .split(/\r?\n/)
        .map((ln) => ln.trim())
        .filter((ln) => ln.length >= 4)
        .map((ln) => ln.split(/\s{2,}|\t|\|/).map((c) => c.trim()));
      const matrixCandidate = parseInventoryRowsMatrix(colLines, user.usuario);
      if (
        matrixCandidate.length > 0 &&
        matrixCandidate.some((it) => it.custoCompra > 0 || it.estoqueAtual > 0)
      ) {
        tableExtractedItems = matrixCandidate;
        bestRawMatrix = colLines;
      }
    }
  }

  let finalItems = tableExtractedItems;
  let parseSource = 'PDF Tabular Direto';

  // Se o PDF for nota fiscal, tabela desalinhada ou catálogo sem delimitador claro, extrai via Gemini Free Tier
  const ai = getServerGeminiClient();
  if (ai && extractedText.length >= 15 && (finalItems.length === 0 || finalItems.every((i) => i.custoCompra <= 0))) {
    try {
      const truncatedText = extractedText.slice(0, 26000);
      const { response, modelUsed } = await generateGeminiContentWithCascade(ai, {
        contents: `Extraia TODOS os produtos e números reais desta tabela/relatório/nota fiscal em PDF brasileiro.

TEXTO EXTRAÍDO DO PDF:
"""
${truncatedText}
"""

REGRAS ESTRITAS:
- Converta valores monetários brasileiros (ex: "R$ 1.699,00" -> 1699, "12,50" -> 12.5) e quantidades reais exatas. Nunca jogue o preço/custo na coluna de estoque.
- Extraia sempre o nome/título real de cada produto (nunca invente "Produto 1" ou "Produto 23").
- Se peso estiver em gramas (g), converta para kg (ex: 350g -> 0.35).
- Nunca invente produtos que não estejam no texto acima.
- Responda EXCLUSIVAMENTE com JSON válido:
{
  "items": [
    {
      "sku": "codigo ou ref se houver",
      "titulo": "nome completo do produto",
      "categoria": "categoria do produto",
      "marketplace": "Mercado Livre",
      "estoqueAtual": 10,
      "custoCompra": 45.90,
      "pesoKg": 1.0,
      "impostoPct": 6,
      "precoVendaAtual": 99.90
    }
  ]
}`,
        systemInstruction:
          'Você é um extrator contábil e de estoque no Brasil. Retorne apenas JSON válido preservando nomes reais e valores exatos em R$ e quantidades.',
      });
      const parsedAi = extractJsonObjectFromText(response.text || '');
      const rawArr = Array.isArray(parsedAi?.items) ? parsedAi.items : [];
      const nowBr = getBrasiliaDateParts().dateTimeBr;
      const aiItems: Array<Omit<InventoryCostItem, 'id' | 'sheetRow'>> = rawArr
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((x, idx) => {
          const titulo = String(x.titulo || '').trim();
          const inferred = identifyBrazilProductCategoryAndWeight(titulo, '');
          const custo = Number(Math.max(0, parseNumeroBR(x.custoCompra, 0)).toFixed(2));
          const preco = Number(Math.max(0, parseNumeroBR(x.precoVendaAtual, 0)).toFixed(2));
          const estoque = Math.max(0, Math.round(parseNumeroBR(x.estoqueAtual, 0)));
          const pesoKg = parseInventoryWeightToKg(x.pesoKg, 'Peso_Kg', inferred.pesoVolumetricoKg);
          const impRaw = parseNumeroBR(x.impostoPct, 6);
          return {
            usuario: user.usuario,
            sku: String(x.sku || `PDF-${String(idx + 1).padStart(3, '0')}`).trim(),
            titulo,
            categoria: (String(x.categoria || '').trim() ||
              inferred.categoria) as CompetitorCategoryName,
            marketplace: normalizeMarketplaceName(String(x.marketplace || ''), ''),
            estoqueAtual: estoque,
            custoCompra: custo,
            pesoKg,
            impostoPct: Number(Math.max(0, Math.min(35, impRaw > 0 ? impRaw : 6)).toFixed(1)),
            precoVendaAtual: preco,
            url: '',
            atualizadoEmBr: nowBr,
          };
        })
        .filter((it) => it.titulo.length >= 2 && !/^\d+(?:[.,]\d+)?$/.test(it.titulo));

      if (aiItems.length > 0) {
        finalItems = aiItems;
        bestRawMatrix = null;
        parseSource = `PDF + Gemini (${modelUsed})`;
      }
    } catch {
      // Mantém itens tabulares se houver
    }
  }

  if (finalItems.length === 0) {
    res.status(400).json({
      error:
        'Não foi possível identificar linhas de produtos com valores válidos neste PDF (verifique se o PDF possui texto selecionável e não é apenas imagem escaneada).',
    });
    return;
  }

  const formatPtBrDecimal = (val: number, decimals = 2): string =>
    val.toLocaleString('pt-BR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });

  const matrixForPreview: unknown[][] =
    bestRawMatrix && bestRawMatrix.length >= 2
      ? bestRawMatrix.slice(0, 201)
      : [
          [
            'SKU',
            'Produto / Título',
            'Custo Unitário (R$)',
            'Estoque (Unidades)',
            'Peso (kg)',
            'Preço Atual (R$)',
            'Categoria',
            'Marketplace',
          ],
          ...finalItems.slice(0, 200).map((it) => [
            it.sku,
            it.titulo,
            formatPtBrDecimal(it.custoCompra, 2),
            it.estoqueAtual,
            formatPtBrDecimal(it.pesoKg, 2),
            it.precoVendaAtual > 0 ? formatPtBrDecimal(it.precoVendaAtual, 2) : '',
            it.categoria,
            it.marketplace,
          ]),
        ];

  const previewTable = prepareInventoryImportTable(matrixForPreview);

  res.status(200).json({
    ok: true,
    items: finalItems.slice(0, 200),
    previewTable,
    source: parseSource,
  });
}

async function handleUpdateInventoryItem(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const sheetRow = Number(body.sheetRow);
  const titulo = stripCatalogPrefixFromTitle(String(body.titulo || '').trim());
  if (!Number.isInteger(sheetRow) || sheetRow < 2 || titulo.length < 2) {
    res.status(400).json({ error: 'Dados inválidos para atualizar item de estoque.' });
    return;
  }
  const url = String(body.url || '').trim();
  if (url && !isAllowedBrazilMarketplaceUrl(url)) {
    res.status(400).json({ error: 'URL bloqueada: use apenas domínios .com.br.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const sheetHeaders = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    );
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );
    const ownedRow = existingRows.find(
      (r) =>
        Number(r.__sheetRow) === sheetRow &&
        String(r.Usuario || '').trim().toLowerCase() ===
          user.usuario.toLowerCase()
    );
    if (!ownedRow) {
      res.status(404).json({
        error: 'Item de estoque não encontrado para este usuário.',
      });
      return;
    }

    const inferred = identifyBrazilProductCategoryAndWeight(titulo, url);
    const sku = String(body.sku || ownedRow.SKU || 'SKU-1').trim();
    const contaId = String(body.contaId ?? ownedRow.Conta_ID ?? '').trim();
    const categoria = (String(body.categoria || '').trim() ||
      inferred.categoria) as CompetitorCategoryName;
    const marketplace = normalizeMarketplaceName(
      String(body.marketplace || ownedRow.Marketplace || ''),
      url
    );
    const estoqueAtual = Math.max(
      0,
      Math.round(
        parseSheetNum(
          body.estoqueAtual ?? body.estoque ?? body.disponivel,
          parseSheetNum(ownedRow.Estoque_Atual, 0)
        )
      )
    );
    const hasExplicitCostInput =
      'custoCompra' in body || 'custoMedio' in body || 'custo' in body;
    const parsedCost = parseStrictUpSellerDecimalCost(
      hasExplicitCostInput
        ? body.custoCompra ?? body.custoMedio ?? body.custo
        : ownedRow.Custo_Compra
    );
    const custoCompra = parsedCost.custo ?? 0;
    const pesoKg = Number(
      Math.max(0.05, parseSheetNum(body.pesoKg, inferred.pesoVolumetricoKg)).toFixed(2)
    );
    const impostoPct = Number(
      Math.max(0, Math.min(35, parseSheetNum(body.impostoPct, 6))).toFixed(1)
    );
    const precoVendaAtual = Number(
      Math.max(0, parseSheetNum(body.precoVendaAtual, 0)).toFixed(2)
    );
    const imagem = sanitizeInventoryImageUrl(body.imagem ?? ownedRow.Imagem ?? '');
    const { dateTimeBr } = getBrasiliaDateParts();

    await updateSheetRowValues(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetRow,
      alignRecordToHeaders(
        sheetHeaders,
        buildEstoqueCustosSheetRecord(user.usuario, {
          contaId,
          sku,
          titulo,
          categoria,
          marketplace,
          estoqueAtual,
          custoCompra,
          pesoKg,
          impostoPct,
          precoVendaAtual,
          url,
          imagem,
          atualizadoEmBr: dateTimeBr,
        })
      )
    );

    invalidateUserMlResponseCaches(user.usuario);

    const refreshedRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );
    res.status(200).json({
      ok: true,
      items: mapInventorySheetRowsForUser(refreshedRows, user.usuario),
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error ? err.message : 'Erro ao atualizar item de estoque.',
    });
  }
}

async function handleDeleteInventoryItem(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as { sheetRow?: unknown };
  const sheetRow = Number(body.sheetRow);
  if (!Number.isInteger(sheetRow) || sheetRow < 2) {
    res.status(400).json({ error: 'Linha inválida para exclusão em Estoque_Custos.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    );
    const ownedRow = existingRows.find(
      (r) =>
        Number(r.__sheetRow) === sheetRow &&
        String(r.Usuario || '').trim().toLowerCase() ===
          user.usuario.toLowerCase()
    );
    if (!ownedRow) {
      res.status(404).json({
        error: 'Registro de estoque não encontrado para este usuário.',
      });
      return;
    }

    await deleteSheetRowByNumber(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetRow
    );

    invalidateUserMlResponseCaches(user.usuario);

    const refreshedRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    );
    res.status(200).json({
      ok: true,
      items: mapInventorySheetRowsForUser(refreshedRows, user.usuario),
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error ? err.message : 'Erro ao excluir item de estoque.',
    });
  }
}

async function handleBulkDeleteInventoryItems(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as { sheetRows?: unknown };
  const rawRows = Array.isArray(body.sheetRows) ? body.sheetRows : [];
  const requestedRows = Array.from(
    new Set(
      rawRows
        .map((n) => Number(n))
        .filter((n) => Number.isInteger(n) && n >= 2)
    )
  );

  if (requestedRows.length === 0) {
    res.status(400).json({
      error: 'Selecione pelo menos 1 item válido da aba Estoque_Custos para excluir.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    );

    const userNorm = user.usuario.trim().toLowerCase();
    const requestedSet = new Set(requestedRows);
    const ownedRowsToDelete = existingRows
      .filter(
        (r) =>
          String(r.Usuario || '').trim().toLowerCase() === userNorm &&
          requestedSet.has(Number(r.__sheetRow))
      )
      .map((r) => Number(r.__sheetRow));

    if (ownedRowsToDelete.length === 0) {
      res.status(404).json({
        error: 'Nenhum dos itens selecionados pertence à sua conta na aba Estoque_Custos.',
      });
      return;
    }

    const deletedCount = await deleteSheetRowsDescending(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      ownedRowsToDelete
    );

    invalidateUserMlResponseCaches(user.usuario);

    const refreshedRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    );
    res.status(200).json({
      ok: true,
      deletedCount,
      items: mapInventorySheetRowsForUser(refreshedRows, user.usuario),
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao excluir itens selecionados em Estoque_Custos.',
    });
  }
}

async function handleImportCustos(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const reqContaId = String(
    (!Buffer.isBuffer(req.body) &&
      req.body &&
      typeof req.body === 'object' &&
      ((req.body as Record<string, unknown>).contaId ||
        (req.body as Record<string, unknown>).conta_id)) ||
      req.query.contaId ||
      req.query.conta_id ||
      req.headers['x-conta-id'] ||
      ''
  ).trim();

  let parsedItems: InventoryImportDraft[] = [];
  let detectedHeaders: string[] = [];
  let sheetKind: 'lista_estoque' | 'lista_kits' | 'generic' = 'generic';

  const extractWorkbookInventory = (fileBuf: Buffer) => {
    const wb = XLSX.read(fileBuf, { type: 'buffer' });
    let fallbackMatrix: unknown[][] | null = null;
    for (const sName of wb.SheetNames) {
      const sheet = wb.Sheets[sName];
      if (!sheet) continue;
      const matrix = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        defval: '',
      }) as unknown[][];
      if (!fallbackMatrix) fallbackMatrix = matrix;
      const upSeller = parseUpSellerInventoryMatrix(matrix, user.usuario, {
        contaId: reqContaId,
      });
      if (upSeller.matchedExactUpSeller && upSeller.items.length > 0) {
        sheetKind = upSeller.sheetKind;
        detectedHeaders = upSeller.detectedHeaders;
        parsedItems = upSeller.items;
        return;
      }
    }
    if (fallbackMatrix) {
      const prepared = prepareInventoryImportTable(fallbackMatrix);
      detectedHeaders = prepared.headers;
      parsedItems = parseInventoryRowsMatrix(fallbackMatrix, user.usuario).map(
        (it) => ({
          ...it,
          contaId: it.contaId || reqContaId,
          titulo: stripCatalogPrefixFromTitle(it.titulo),
          statusCusto: it.custoCompra > 0 ? 'Com Custo' : 'Sem Custo',
        })
      );
    }
  };

  if (Buffer.isBuffer(req.body)) {
    try {
      extractWorkbookInventory(req.body);
    } catch {
      const txt = req.body.toString('utf8');
      const matrix = parseDelimitedTextToMatrix(txt);
      const upSeller = parseUpSellerInventoryMatrix(matrix, user.usuario, {
        contaId: reqContaId,
      });
      if (upSeller.matchedExactUpSeller && upSeller.items.length > 0) {
        sheetKind = upSeller.sheetKind;
        detectedHeaders = upSeller.detectedHeaders;
        parsedItems = upSeller.items;
      } else {
        parsedItems = parseInventoryCsvText(txt, user.usuario).map((it) => ({
          ...it,
          contaId: it.contaId || reqContaId,
          titulo: stripCatalogPrefixFromTitle(it.titulo),
          statusCusto: it.custoCompra > 0 ? 'Com Custo' : 'Sem Custo',
        }));
      }
    }
  } else {
    const body = (req.body || {}) as {
      fileBase64?: unknown;
      base64Data?: unknown;
      csvText?: unknown;
      rows?: unknown;
      items?: unknown;
    };

    const rawB64 = String(body.fileBase64 || body.base64Data || '').trim();
    if (rawB64) {
      try {
        const cleanB64 = rawB64
          .replace(/^data:[^;]+;base64,/i, '')
          .replace(/\s+/g, '');
        const fileBuf = Buffer.from(cleanB64, 'base64');
        if (fileBuf.length > 0 && fileBuf.length <= 15 * 1024 * 1024) {
          extractWorkbookInventory(fileBuf);
        }
      } catch {
        // fallback para csvText/rows/items abaixo
      }
    }

    if (
      parsedItems.length === 0 &&
      typeof body.csvText === 'string' &&
      body.csvText.trim()
    ) {
      const matrix = parseDelimitedTextToMatrix(body.csvText);
      const upSeller = parseUpSellerInventoryMatrix(matrix, user.usuario, {
        contaId: reqContaId,
      });
      if (upSeller.matchedExactUpSeller && upSeller.items.length > 0) {
        sheetKind = upSeller.sheetKind;
        detectedHeaders = upSeller.detectedHeaders;
        parsedItems = upSeller.items;
      } else {
        parsedItems = parseInventoryCsvText(body.csvText, user.usuario).map((it) => ({
          ...it,
          contaId: it.contaId || reqContaId,
          titulo: stripCatalogPrefixFromTitle(it.titulo),
          statusCusto: it.custoCompra > 0 ? 'Com Custo' : 'Sem Custo',
        }));
      }
    }

    if (parsedItems.length === 0 && Array.isArray(body.rows)) {
      const matrix = body.rows as unknown[][];
      const upSeller = parseUpSellerInventoryMatrix(matrix, user.usuario, {
        contaId: reqContaId,
      });
      if (upSeller.matchedExactUpSeller && upSeller.items.length > 0) {
        sheetKind = upSeller.sheetKind;
        detectedHeaders = upSeller.detectedHeaders;
        parsedItems = upSeller.items;
      } else {
        const prepared = prepareInventoryImportTable(matrix);
        detectedHeaders = prepared.headers;
        parsedItems = parseInventoryRowsMatrix(matrix, user.usuario).map((it) => ({
          ...it,
          contaId: it.contaId || reqContaId,
          titulo: stripCatalogPrefixFromTitle(it.titulo),
          statusCusto: it.custoCompra > 0 ? 'Com Custo' : 'Sem Custo',
        }));
      }
    }

    if (parsedItems.length === 0 && Array.isArray(body.items)) {
      const nowBr = getBrasiliaDateParts().dateTimeBr;
      parsedItems = body.items
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .map((x, idx): InventoryImportDraft => {
          const sku = String(
            x['KIT SKU'] ??
              x.kitSku ??
              x.sku ??
              x.SKU ??
              x['Código'] ??
              x.codigo ??
              `SKU-${idx + 1}`
          ).trim();
          const rawTitulo = String(
            x.titulo ?? x.Titulo ?? x['Título'] ?? x['Produto'] ?? x.nome ?? ''
          ).trim();
          const cleanedTitulo = stripCatalogPrefixFromTitle(rawTitulo);
          const titulo = cleanedTitulo || sku;
          const url = String(x.url || x.URL || '').trim();
          const imagem = sanitizeInventoryImageUrl(x.imagem ?? x.Imagem ?? '');
          const inferred = identifyBrazilProductCategoryAndWeight(titulo, url);
          const parsedCost = parseStrictUpSellerDecimalCost(
            x['Custo Médio'] ??
              x.custoMedio ??
              x.custoCompra ??
              x.custo ??
              x.Custo ??
              x['Preço de Custo'] ??
              x['Valor Unitário'] ??
              x.Custo_Compra
          );
          const custoCompra = parsedCost.custo ?? 0;
          const estoqueAtual = Math.max(
            0,
            Math.round(
              parseSheetNum(
                x.Disponível ??
                  x.disponivel ??
                  x['Estoque Atual'] ??
                  x.estoqueAtual ??
                  x.estoque ??
                  x.Estoque ??
                  x.Estoque_Atual,
                0
              )
            )
          );
          const itemContaId = String(x.contaId || x.Conta_ID || reqContaId || '').trim();
          return {
            usuario: user.usuario,
            contaId: itemContaId,
            sku,
            titulo,
            categoria: (String(x.categoria || x.Categoria || '').trim() ||
              inferred.categoria) as CompetitorCategoryName,
            marketplace: normalizeMarketplaceName(
              String(x.marketplace || x.Marketplace || ''),
              url
            ),
            estoqueAtual,
            custoCompra,
            statusCusto: parsedCost.statusCusto,
            pesoKg: Number(
              Math.max(
                0.05,
                parseSheetNum(x.pesoKg ?? x.Peso_Kg, inferred.pesoVolumetricoKg)
              ).toFixed(2)
            ),
            impostoPct: Number(
              Math.max(0, Math.min(35, parseSheetNum(x.impostoPct ?? x.Imposto_Pct, 6))).toFixed(1)
            ),
            precoVendaAtual: Number(
              Math.max(
                0,
                parseSheetNum(x.precoVendaAtual ?? x.preco ?? x.Preco_Atual, 0)
              ).toFixed(2)
            ),
            url: isAllowedBrazilMarketplaceUrl(url) ? url : '',
            imagem,
            atualizadoEmBr: nowBr,
            providedFields: {
              titulo: cleanedTitulo.length >= 2,
              sku: Boolean(sku),
              contaId: Boolean(itemContaId),
              imagem: Boolean(imagem),
              categoria: Boolean(String(x.categoria || x.Categoria || '').trim()),
              marketplace: Boolean(String(x.marketplace || x.Marketplace || '').trim() || url),
              estoqueAtual:
                x.Disponível !== undefined ||
                x.disponivel !== undefined ||
                x['Estoque Atual'] !== undefined ||
                x.estoqueAtual !== undefined ||
                x.estoque !== undefined ||
                x.Estoque !== undefined ||
                x.Estoque_Atual !== undefined,
              custoCompra: parsedCost.custo !== null,
              explicitEmptyCost: parsedCost.custo === null,
              pesoKg: parseSheetNum(x.pesoKg ?? x.Peso_Kg, 0) > 0,
              impostoPct: parseSheetNum(x.impostoPct ?? x.Imposto_Pct, 0) > 0,
              precoVendaAtual:
                parseSheetNum(x.precoVendaAtual ?? x.preco ?? x.Preco_Atual, 0) > 0,
              url: Boolean(url && isAllowedBrazilMarketplaceUrl(url)),
            },
          };
        })
        .filter((it) => it.sku.length >= 1 || it.titulo.length >= 2);
    }
  }

  if (parsedItems.length === 0) {
    res.status(400).json({
      error:
        'Nenhum item encontrado na planilha (.xlsx, .xls ou .csv). Verifique as colunas do UpSeller: SKU ou KIT SKU, Título, Custo Médio, Disponível, Estoque Atual e Imagem.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const sheetHeaders = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    );
    const [existingSheetRows, upsellerMapSheetRows] = await Promise.all([
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        sheetHeaders
      ),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_MAPA_SKUS_UPSELLER,
        HEADERS_MAPA_SKUS_UPSELLER
      ).catch(() => []),
    ]);

    const existingItems = mapInventorySheetRowsForUser(
      existingSheetRows,
      user.usuario,
      reqContaId
    );
    const upsellerSkuMap = mapUpsellerSheetRowsForUser(
      upsellerMapSheetRows,
      user.usuario
    );

    const { toUpdate, toAppend } = mergeInventoryBatchWithExisting({
      existingRows: existingItems,
      incomingItems: parsedItems.slice(0, 800),
      upsellerSkuMap,
    });

    for (const upd of toUpdate) {
      const m = upd.item;
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        upd.sheetRow,
        alignRecordToHeaders(
          sheetHeaders,
          buildEstoqueCustosSheetRecord(user.usuario, m, reqContaId)
        )
      );
    }

    if (toAppend.length > 0) {
      const rowsToAppend = toAppend.map((m) =>
        alignRecordToHeaders(
          sheetHeaders,
          buildEstoqueCustosSheetRecord(user.usuario, m, reqContaId)
        )
      );
      for (let i = 0; i < rowsToAppend.length; i += 250) {
        await appendSheetRows(
          accessToken,
          spreadsheetId,
          TAB_ESTOQUE_CUSTOS,
          rowsToAppend.slice(i, i + 250)
        );
      }
    }

    invalidateUserMlResponseCaches(user.usuario);

    const latestRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );
    const items = mapInventorySheetRowsForUser(latestRows, user.usuario, reqContaId);
    const comCustoCount = items.filter((i) => i.custoCompra > 0).length;
    const semCustoCount = items.filter((i) => i.custoCompra <= 0).length;

    res.status(200).json({
      ok: true,
      sheetKind,
      detectedHeaders,
      importedCount: toAppend.length,
      updatedCount: toUpdate.length,
      comCustoCount,
      semCustoCount,
      totalCount: items.length,
      items,
      message: `Importação UpSeller concluída: ${toAppend.length} novos, ${toUpdate.length} atualizados (${comCustoCount} com custo, ${semCustoCount} marcados como Sem Custo).`,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao importar planilha de custos em Estoque_Custos.',
    });
  }
}

async function handleCreateManualCusto(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const rawSku = String(
    body.sku ?? body.SKU ?? body['KIT SKU'] ?? body.kitSku ?? ''
  ).trim();
  const rawTitulo = String(body.titulo ?? body.Titulo ?? body['Título'] ?? '').trim();
  const titulo = stripCatalogPrefixFromTitle(rawTitulo);

  if (!rawSku && titulo.length < 2) {
    res.status(400).json({
      error: 'Informe ao menos o SKU ou Título (>= 2 caracteres) para cadastrar o custo manual.',
    });
    return;
  }

  const url = String(body.url || body.URL || '').trim();
  if (url && !isAllowedBrazilMarketplaceUrl(url)) {
    res.status(400).json({
      error: 'URL bloqueada: use apenas domínios brasileiros (.com.br).',
    });
    return;
  }

  const contaId = String(body.contaId || body.conta_id || '').trim();
  const sku =
    rawSku || `SKU-${Date.now().toString(36).slice(-5).toUpperCase()}`;
  const finalTitulo = titulo || sku;
  const parsedCost = parseStrictUpSellerDecimalCost(
    body.custoMedio ?? body['Custo Médio'] ?? body.custoCompra ?? body.custo ?? body.Custo_Compra
  );
  const custoCompra = parsedCost.custo ?? 0;
  const estoqueAtual = Math.max(
    0,
    Math.round(
      parseSheetNum(
        body.estoqueAtual ??
          body.estoque ??
          body.disponivel ??
          body.Disponível ??
          body['Estoque Atual'],
        0
      )
    )
  );
  const imagem = sanitizeInventoryImageUrl(body.imagem ?? body.Imagem ?? '');
  const inferred = identifyBrazilProductCategoryAndWeight(finalTitulo, url);
  const categoria = (String(body.categoria || '').trim() ||
    inferred.categoria) as CompetitorCategoryName;
  const marketplace = normalizeMarketplaceName(
    String(body.marketplace || ''),
    url
  );
  const pesoKg = Number(
    Math.max(0.05, parseSheetNum(body.pesoKg, inferred.pesoVolumetricoKg)).toFixed(2)
  );
  const impostoPct = Number(
    Math.max(0, Math.min(35, parseSheetNum(body.impostoPct, 6))).toFixed(1)
  );
  const precoVendaAtual = Number(
    Math.max(0, parseSheetNum(body.precoVendaAtual ?? body.preco, 0)).toFixed(2)
  );
  const { dateTimeBr } = getBrasiliaDateParts();

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const sheetHeaders = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    );
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );

    const userNorm = user.usuario.trim().toLowerCase();
    const skuNorm = normalizeSkuKey(sku);
    const contaNorm = contaId.toLowerCase();
    const existingMatch = existingRows.find((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
      if (normalizeSkuKey(String(r.SKU || '')) !== skuNorm) return false;
      const rConta = String(r.Conta_ID || '').trim().toLowerCase();
      return !contaNorm || !rConta || rConta === contaNorm;
    });

    const record = buildEstoqueCustosSheetRecord(user.usuario, {
      contaId,
      sku,
      titulo: finalTitulo,
      categoria,
      marketplace,
      estoqueAtual,
      custoCompra,
      pesoKg,
      impostoPct,
      precoVendaAtual,
      url,
      imagem,
      atualizadoEmBr: dateTimeBr,
    });

    let updatedExisting = false;
    if (existingMatch && Number(existingMatch.__sheetRow) >= 2) {
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        Number(existingMatch.__sheetRow),
        alignRecordToHeaders(sheetHeaders, record)
      );
      updatedExisting = true;
    } else {
      await appendSheetRows(accessToken, spreadsheetId, TAB_ESTOQUE_CUSTOS, [
        alignRecordToHeaders(sheetHeaders, record),
      ]);
    }

    // Identificar MLB_ID se fornecido no corpo ou na URL para vínculo automático
    const mlbId =
      normalizeMlAdId(body.mlbId ?? body.itemId ?? body.MLB_ID ?? '') ||
      extractMlbItemIdFromUrl(url) ||
      (sku.toUpperCase().startsWith('MLB') ? sku.toUpperCase() : '');

    if (mlbId && /^MLB\d+/i.test(mlbId)) {
      try {
        const skuMapHeaders = await ensureSheetHeaderRowIncludesColumns(
          accessToken,
          spreadsheetId,
          TAB_SKU_MAP_RELATIONSHIP,
          HEADERS_SKU_MAP_RELATIONSHIP
        );
        const relRows = await readSheetTabRecords(
          accessToken,
          spreadsheetId,
          TAB_SKU_MAP_RELATIONSHIP,
          skuMapHeaders
        );
        const existingRel = relRows.find((r) => {
          if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
          const rMlb =
            normalizeMlAdId(r.MLB_ID || '') || String(r.MLB_ID || '').trim().toUpperCase();
          if (rMlb !== mlbId) return false;
          const rConta = String(r.Conta_ID || '').trim().toLowerCase();
          return !contaNorm || !rConta || rConta === contaNorm;
        });

        const relRecord = alignRecordToHeaders(skuMapHeaders, {
          Usuario: user.usuario,
          Conta_ID: contaId,
          MLB_ID: mlbId,
          SKU_UpSeller: sku,
          Titulo_ML: finalTitulo,
          Titulo_UpSeller: finalTitulo,
          Tipo_Vinculo: 'manual',
          Atualizado_Em: dateTimeBr,
        });

        if (existingRel && Number(existingRel.__sheetRow) >= 2) {
          await updateSheetRowValues(
            accessToken,
            spreadsheetId,
            TAB_SKU_MAP_RELATIONSHIP,
            Number(existingRel.__sheetRow),
            relRecord
          );
        } else {
          await appendSheetRows(accessToken, spreadsheetId, TAB_SKU_MAP_RELATIONSHIP, [
            relRecord,
          ]);
        }
      } catch (relErr) {
        console.warn('[handleCreateManualCusto] Aviso ao registrar vínculo MLB_ID:', relErr);
      }
    }

    // Calcular ROAS Objetivo e Margem Líquida Real do item na hora
    const comissaoPct = Math.max(0, parseSheetNum(body.comissaoPct, 14));
    const taxaFixa = Math.max(
      0,
      parseSheetNum(body.taxaFixa, precoVendaAtual > 0 && precoVendaAtual < 79 ? 6 : 0)
    );
    const frete = Math.max(
      0,
      parseSheetNum(body.frete, precoVendaAtual >= 79 ? 18.5 : 0)
    );
    const roasMetrics = calculateExactRoasItemMetrics({
      precoVenda: precoVendaAtual,
      custoReal: custoCompra,
      comissaoPct,
      taxaFixa,
      frete,
      impostoPct,
    });

    if (custoCompra > 0 && mlbId) {
      try {
        const roasHeaders = await ensureSheetHeaderRowIncludesColumns(
          accessToken,
          spreadsheetId,
          TAB_ROAS_ITENS,
          HEADERS_ROAS_ITENS
        );
        const roasRows = await readSheetTabRecords(
          accessToken,
          spreadsheetId,
          TAB_ROAS_ITENS,
          roasHeaders
        );
        const existingRoas = roasRows.find((r) => {
          if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
          const rId = String(r.Item_ID || '').trim().toUpperCase();
          const rSku = normalizeSkuKey(String(r.SKU || ''));
          const rConta = String(r.Conta_ID || '').trim().toLowerCase();
          const matchIdOrSku = (mlbId && rId === mlbId) || (skuNorm && rSku === skuNorm);
          return matchIdOrSku && (!contaNorm || !rConta || rConta === contaNorm);
        });

        const roasRecord = alignRecordToHeaders(roasHeaders, {
          Usuario: user.usuario,
          Conta_ID: contaId || 'principal',
          Item_ID: mlbId,
          SKU: sku,
          Titulo: finalTitulo,
          Thumbnail: imagem,
          URL: url,
          Preco: precoVendaAtual,
          Custo_Real: custoCompra,
          Tarifa_ML: roasMetrics.tarifaMl,
          Frete: roasMetrics.frete,
          Imposto_Pct: impostoPct,
          Lucro_Liquido: roasMetrics.lucroLiquido ?? 0,
          Margem_Liquida_Real: roasMetrics.margemLiquidaReal ?? 0,
          ROAS_Objetivo: roasMetrics.roasObjetivo ?? 0,
          ACOS_Maximo: roasMetrics.acosMaximo ?? 0,
          Orcamento_Diario_Sugerido: roasMetrics.orcamentoDiarioSugerido,
          Status: 'Com Custo',
          Atualizado_Em: dateTimeBr,
        });

        if (existingRoas && Number(existingRoas.__sheetRow) >= 2) {
          await updateSheetRowValues(
            accessToken,
            spreadsheetId,
            TAB_ROAS_ITENS,
            Number(existingRoas.__sheetRow),
            roasRecord
          );
        } else {
          await appendSheetRows(accessToken, spreadsheetId, TAB_ROAS_ITENS, [roasRecord]);
        }
      } catch (roasErr) {
        console.warn('[handleCreateManualCusto] Aviso ao gravar Roas_Itens:', roasErr);
      }
    }

    invalidateUserMlResponseCaches(user.usuario);

    const refreshedRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );
    const items = mapInventorySheetRowsForUser(refreshedRows, user.usuario, contaId);
    const savedItem =
      items.find(
        (it) =>
          normalizeSkuKey(it.sku) === skuNorm &&
          (!contaNorm || !it.contaId || it.contaId.toLowerCase() === contaNorm)
      ) || null;

    res.status(updatedExisting ? 200 : 201).json({
      ok: true,
      updatedExisting,
      item: savedItem,
      items,
      roasMetrics,
      message:
        parsedCost.statusCusto === 'Sem Custo'
          ? `SKU "${sku}" salvo como Sem Custo.`
          : `SKU "${sku}" salvo com custo R$ ${custoCompra.toFixed(2)}.`,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao cadastrar custo manual em Estoque_Custos.',
    });
  }
}

async function handleCreateCompositeKit(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const skuKit = String(body.skuKit ?? body.sku ?? body.SKU ?? '').trim();
  const tituloKit = stripCatalogPrefixFromTitle(
    String(body.tituloKit ?? body.titulo ?? body.Titulo ?? '').trim()
  );
  const contaId = String(body.contaId ?? body.conta_id ?? '').trim();
  const vincularMlbRaw = String(body.vincularMlbId ?? body.mlbId ?? '').trim();
  const vincularMlbId = vincularMlbRaw
    ? normalizeMlAdId(vincularMlbRaw) || vincularMlbRaw.toUpperCase()
    : '';
  const tituloMlHint = stripCatalogPrefixFromTitle(String(body.tituloMl ?? '').trim());
  const precoMlHint = Math.max(0, Number(body.precoMl ?? body.preco ?? 0) || 0);
  const rawComponentes = Array.isArray(body.componentes) ? body.componentes : [];

  if (!skuKit) {
    res.status(400).json({ error: 'Informe o SKU do Kit composto.' });
    return;
  }
  if (!tituloKit) {
    res.status(400).json({ error: 'Informe o Título do Kit composto.' });
    return;
  }

  const parsedComponentes = rawComponentes
    .map((entry) => {
      const obj = (entry || {}) as Record<string, unknown>;
      const sku = String(obj.sku ?? obj.skuComponente ?? '').trim();
      const qtyRaw = Number(obj.quantidade ?? obj.qty ?? 0);
      const quantidade = Number.isFinite(qtyRaw) ? qtyRaw : 0;
      return { sku, skuNorm: normalizeSkuKey(sku), quantidade };
    })
    .filter((c) => Boolean(c.skuNorm) && c.quantidade > 0);

  if (parsedComponentes.length < 2) {
    res.status(400).json({
      error: 'Adicione pelo menos 2 itens unitários com quantidade válida (> 0) para montar o kit.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const sheetHeaders = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    );
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );

    const allUserItems = mapInventorySheetRowsForUser(existingRows, user.usuario);
    const contaNorm = contaId.toLowerCase();

    const findComponent = (skuNorm: string): InventoryCostItem | undefined => {
      const matches = allUserItems.filter((it) => normalizeSkuKey(it.sku) === skuNorm);
      if (matches.length === 0) return undefined;
      if (contaNorm) {
        const sameConta = matches.find(
          (m) => String(m.contaId || '').trim().toLowerCase() === contaNorm
        );
        if (sameConta) return sameConta;
      }
      return matches[0];
    };

    const missingSkus: string[] = [];
    const zeroCostSkus: string[] = [];
    const componentesDetalhados: Array<{
      sku: string;
      titulo: string;
      quantidade: number;
      custoUnitario: number;
      subtotalCusto: number;
      estoqueUnitario: number;
      pesoKgUnitario: number;
    }> = [];

    let custoTotalKit = 0;
    let pesoTotalKg = 0;
    let estoqueMontavel = Number.POSITIVE_INFINITY;

    for (const comp of parsedComponentes) {
      const inv = findComponent(comp.skuNorm);
      if (!inv) {
        missingSkus.push(comp.sku);
        continue;
      }
      if (inv.custoCompra <= 0) {
        zeroCostSkus.push(inv.sku);
        continue;
      }
      const subtotal = Number((inv.custoCompra * comp.quantidade).toFixed(2));
      custoTotalKit += subtotal;
      pesoTotalKg += (inv.pesoKg || 0.2) * comp.quantidade;
      const possibleKits = Math.floor(Math.max(0, inv.estoqueAtual) / comp.quantidade);
      if (possibleKits < estoqueMontavel) {
        estoqueMontavel = possibleKits;
      }
      componentesDetalhados.push({
        sku: inv.sku,
        titulo: stripCatalogPrefixFromTitle(inv.titulo || inv.sku),
        quantidade: comp.quantidade,
        custoUnitario: Number(inv.custoCompra.toFixed(2)),
        subtotalCusto: subtotal,
        estoqueUnitario: inv.estoqueAtual,
        pesoKgUnitario: inv.pesoKg || 0.2,
      });
    }

    if (missingSkus.length > 0) {
      res.status(400).json({
        error: `SKU(s) componente(s) não encontrado(s) na base do UpSeller: ${missingSkus.join(', ')}.`,
      });
      return;
    }
    if (zeroCostSkus.length > 0) {
      res.status(400).json({
        error: `Cadastre o custo unitário antes de montar o kit para: ${zeroCostSkus.join(', ')}.`,
      });
      return;
    }

    custoTotalKit = Number(custoTotalKit.toFixed(2));
    const pesoFinalKg = Number(Math.max(0.05, pesoTotalKg).toFixed(2));
    const estoqueDisponivelKit = Number.isFinite(estoqueMontavel) ? Math.max(0, estoqueMontavel) : 0;
    const primaryComp = findComponent(parsedComponentes[0].skuNorm);
    const effectiveContaId = contaId || primaryComp?.contaId || '';
    const kitSkuNorm = normalizeSkuKey(skuKit);
    const userNorm = user.usuario.trim().toLowerCase();
    const { dateTimeBr } = getBrasiliaDateParts();

    const existingKitRow = existingRows.find((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
      if (normalizeSkuKey(String(r.SKU || '')) !== kitSkuNorm) return false;
      const rConta = String(r.Conta_ID || '').trim().toLowerCase();
      return !effectiveContaId || !rConta || rConta === effectiveContaId.toLowerCase();
    });

    const impostoPct = Number(body.impostoPct ?? primaryComp?.impostoPct ?? 6) || 6;
    const categoria = String(
      body.categoria || primaryComp?.categoria || 'Acessório / Coleira'
    ).trim();

    const record = alignRecordToHeaders(sheetHeaders, {
      Usuario: user.usuario,
      Conta_ID: effectiveContaId,
      SKU: skuKit,
      Titulo: tituloKit,
      Categoria: categoria,
      Marketplace: primaryComp?.marketplace || 'Mercado Livre',
      Estoque_Atual:
        body.estoqueAtual !== undefined && Number(body.estoqueAtual) >= 0
          ? Math.round(Number(body.estoqueAtual))
          : estoqueDisponivelKit,
      Custo_Compra: custoTotalKit,
      Status_Custo: 'Com Custo',
      Peso_Kg: pesoFinalKg,
      Imposto_Pct: impostoPct,
      Preco_Atual: precoMlHint > 0 ? Number(precoMlHint.toFixed(2)) : Number(existingKitRow?.Preco_Atual || 0) || '',
      URL: existingKitRow?.URL || '',
      Imagem: existingKitRow?.Imagem || primaryComp?.imagem || '',
      Atualizado_Em: dateTimeBr,
    });

    let updatedExisting = false;
    if (existingKitRow && Number(existingKitRow.__sheetRow) >= 2) {
      updatedExisting = true;
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        Number(existingKitRow.__sheetRow),
        record
      );
    } else {
      await appendSheetRows(accessToken, spreadsheetId, TAB_ESTOQUE_CUSTOS, [record]);
    }

    const refreshedRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );
    const items = mapInventorySheetRowsForUser(refreshedRows, user.usuario, effectiveContaId);
    const savedItem =
      items.find(
        (it) =>
          normalizeSkuKey(it.sku) === kitSkuNorm &&
          (!effectiveContaId || !it.contaId || it.contaId.toLowerCase() === effectiveContaId.toLowerCase())
      ) || null;

    let linkedMlbId: string | null = null;
    if (vincularMlbId && /^MLB\d+/i.test(vincularMlbId) && savedItem) {
      const skuMapHeaders = await ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_SKU_MAP_RELATIONSHIP,
        HEADERS_SKU_MAP_RELATIONSHIP
      );
      const relRows = await readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_SKU_MAP_RELATIONSHIP,
        skuMapHeaders
      );
      const effContaLower = effectiveContaId.toLowerCase();
      const existingRelRow = relRows.find((r) => {
        if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
        const rMlb =
          normalizeMlAdId(r.MLB_ID || '') || String(r.MLB_ID || '').trim().toUpperCase();
        if (rMlb !== vincularMlbId) return false;
        const rConta = String(r.Conta_ID || '').trim().toLowerCase();
        return !effContaLower || !rConta || rConta === effContaLower;
      });
      const relRecord = alignRecordToHeaders(skuMapHeaders, {
        Usuario: user.usuario,
        Conta_ID: effectiveContaId,
        MLB_ID: vincularMlbId,
        SKU_UpSeller: savedItem.sku,
        Titulo_ML: tituloMlHint || vincularMlbId,
        Titulo_UpSeller: tituloKit,
        Tipo_Vinculo: 'manual',
        Atualizado_Em: dateTimeBr,
      });
      if (existingRelRow && Number(existingRelRow.__sheetRow) >= 2) {
        await updateSheetRowValues(
          accessToken,
          spreadsheetId,
          TAB_SKU_MAP_RELATIONSHIP,
          Number(existingRelRow.__sheetRow),
          relRecord
        );
      } else {
        await appendSheetRows(accessToken, spreadsheetId, TAB_SKU_MAP_RELATIONSHIP, [relRecord]);
      }
      await propagateLinkedCostToSheets({
        accessToken,
        spreadsheetId,
        usuario: user.usuario,
        contaId: effectiveContaId,
        mlbId: vincularMlbId,
        custoItem: savedItem,
        precoMlHint,
        estoqueHeaders: sheetHeaders,
        estoqueRows: refreshedRows,
      });
      linkedMlbId = vincularMlbId;
    }

    if (effectiveContaId) {
      invalidateMlCachesForAccount(user.usuario, effectiveContaId);
    } else {
      invalidateUserMlResponseCaches(user.usuario);
    }

    res.status(updatedExisting ? 200 : 201).json({
      ok: true,
      updatedExisting,
      custoTotalKit,
      estoqueDisponivelKit,
      componentesDetalhados,
      linkedMlbId,
      item: savedItem,
      items,
      message: `Kit "${skuKit}" salvo com custo somado de R$ ${custoTotalKit.toFixed(2)} (${componentesDetalhados.length} componentes)${linkedMlbId ? ` e vinculado a ${linkedMlbId}` : ''}.`,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao salvar kit composto em Estoque_Custos.',
    });
  }
}

async function handleUpdateCustoBySku(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  let paramSku = '';
  try {
    paramSku = decodeURIComponent(String(req.params.sku || '')).trim();
  } catch {
    paramSku = String(req.params.sku || '').trim();
  }
  const body = (req.body || {}) as Record<string, unknown>;
  const paramSkuNorm = normalizeSkuKey(paramSku);
  const reqSheetRow = Number(body.sheetRow);
  const reqContaId = String(body.contaId || req.query.contaId || '').trim();

  if (!paramSkuNorm && (!Number.isInteger(reqSheetRow) || reqSheetRow < 2)) {
    res.status(400).json({ error: 'Informe o SKU na rota ou sheetRow para editar.' });
    return;
  }

  const rawUrl = body.url !== undefined ? String(body.url || '').trim() : undefined;
  if (rawUrl && !isAllowedBrazilMarketplaceUrl(rawUrl)) {
    res.status(400).json({
      error: 'URL bloqueada: use apenas domínios brasileiros (.com.br).',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const sheetHeaders = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    );
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );

    const userNorm = user.usuario.trim().toLowerCase();
    const contaNorm = reqContaId.toLowerCase();
    const ownedRows = existingRows.filter(
      (r) => String(r.Usuario || '').trim().toLowerCase() === userNorm
    );

    const targetRow =
      (Number.isInteger(reqSheetRow) && reqSheetRow >= 2
        ? ownedRows.find((r) => Number(r.__sheetRow) === reqSheetRow)
        : undefined) ||
      (contaNorm
        ? ownedRows.find(
            (r) =>
              normalizeSkuKey(String(r.SKU || '')) === paramSkuNorm &&
              String(r.Conta_ID || '').trim().toLowerCase() === contaNorm
          )
        : undefined) ||
      ownedRows.find((r) => normalizeSkuKey(String(r.SKU || '')) === paramSkuNorm);

    if (!targetRow || Number(targetRow.__sheetRow) < 2) {
      res.status(404).json({
        error: `SKU "${paramSku}" não encontrado em Estoque_Custos para este usuário.`,
      });
      return;
    }

    const nextSku =
      String(
        body.novoSku ?? body.newSku ?? body.sku ?? body.SKU ?? targetRow.SKU ?? ''
      ).trim() || String(targetRow.SKU || '').trim();
    const nextTitulo =
      stripCatalogPrefixFromTitle(
        String(
          body.titulo ?? body.Titulo ?? body['Título'] ?? targetRow.Titulo ?? ''
        ).trim()
      ) || nextSku;
    const finalUrl = rawUrl !== undefined ? rawUrl : String(targetRow.URL || '').trim();
    const nextContaId =
      body.contaId !== undefined
        ? String(body.contaId || '').trim()
        : String(targetRow.Conta_ID || '').trim();
    const nextImagem =
      body.imagem !== undefined || body.Imagem !== undefined
        ? sanitizeInventoryImageUrl(body.imagem ?? body.Imagem ?? '')
        : sanitizeInventoryImageUrl(targetRow.Imagem || '');

    const hasCostField =
      'custoMedio' in body ||
      'Custo Médio' in body ||
      'custoCompra' in body ||
      'custo' in body ||
      'Custo_Compra' in body;
    const costInput = hasCostField
      ? body.custoMedio ??
        body['Custo Médio'] ??
        body.custoCompra ??
        body.custo ??
        body.Custo_Compra
      : targetRow.Custo_Compra;
    const parsedCost = parseStrictUpSellerDecimalCost(costInput);
    const nextCustoCompra = parsedCost.custo ?? 0;

    const hasEstoqueField =
      'estoqueAtual' in body ||
      'estoque' in body ||
      'disponivel' in body ||
      'Disponível' in body ||
      'Estoque Atual' in body ||
      'Estoque_Atual' in body;
    const nextEstoque = Math.max(
      0,
      Math.round(
        parseSheetNum(
          hasEstoqueField
            ? body.estoqueAtual ??
                body.estoque ??
                body.disponivel ??
                body.Disponível ??
                body['Estoque Atual'] ??
                body.Estoque_Atual
            : targetRow.Estoque_Atual,
          parseSheetNum(targetRow.Estoque_Atual, 0)
        )
      )
    );

    const inferred = identifyBrazilProductCategoryAndWeight(nextTitulo, finalUrl);
    const nextCategoria = (String(
      body.categoria ?? targetRow.Categoria ?? ''
    ).trim() || inferred.categoria) as CompetitorCategoryName;
    const nextMarketplace = normalizeMarketplaceName(
      String(body.marketplace ?? targetRow.Marketplace ?? ''),
      finalUrl
    );
    const nextPeso = Number(
      Math.max(
        0.05,
        parseSheetNum(body.pesoKg ?? targetRow.Peso_Kg, inferred.pesoVolumetricoKg)
      ).toFixed(2)
    );
    const nextImposto = Number(
      Math.max(
        0,
        Math.min(35, parseSheetNum(body.impostoPct ?? targetRow.Imposto_Pct, 6))
      ).toFixed(1)
    );
    const nextPreco = Number(
      Math.max(
        0,
        parseSheetNum(body.precoVendaAtual ?? body.preco ?? targetRow.Preco_Atual, 0)
      ).toFixed(2)
    );
    const { dateTimeBr } = getBrasiliaDateParts();
    const rowNumber = Number(targetRow.__sheetRow);

    await updateSheetRowValues(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      rowNumber,
      alignRecordToHeaders(
        sheetHeaders,
        buildEstoqueCustosSheetRecord(user.usuario, {
          contaId: nextContaId,
          sku: nextSku,
          titulo: nextTitulo,
          categoria: nextCategoria,
          marketplace: nextMarketplace,
          estoqueAtual: nextEstoque,
          custoCompra: nextCustoCompra,
          pesoKg: nextPeso,
          impostoPct: nextImposto,
          precoVendaAtual: nextPreco,
          url: finalUrl,
          imagem: nextImagem,
          atualizadoEmBr: dateTimeBr,
        })
      )
    );

    // Identificar MLB_ID se fornecido no corpo ou na URL para vínculo automático
    const mlbId =
      normalizeMlAdId(body.mlbId ?? body.itemId ?? body.MLB_ID ?? '') ||
      extractMlbItemIdFromUrl(finalUrl) ||
      (nextSku.toUpperCase().startsWith('MLB') ? nextSku.toUpperCase() : '');

    if (mlbId && /^MLB\d+/i.test(mlbId)) {
      try {
        const skuMapHeaders = await ensureSheetHeaderRowIncludesColumns(
          accessToken,
          spreadsheetId,
          TAB_SKU_MAP_RELATIONSHIP,
          HEADERS_SKU_MAP_RELATIONSHIP
        );
        const relRows = await readSheetTabRecords(
          accessToken,
          spreadsheetId,
          TAB_SKU_MAP_RELATIONSHIP,
          skuMapHeaders
        );
        const existingRel = relRows.find((r) => {
          if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
          const rMlb =
            normalizeMlAdId(r.MLB_ID || '') || String(r.MLB_ID || '').trim().toUpperCase();
          if (rMlb !== mlbId) return false;
          const rConta = String(r.Conta_ID || '').trim().toLowerCase();
          return !contaNorm || !rConta || rConta === contaNorm;
        });

        const relRecord = alignRecordToHeaders(skuMapHeaders, {
          Usuario: user.usuario,
          Conta_ID: nextContaId,
          MLB_ID: mlbId,
          SKU_UpSeller: nextSku,
          Titulo_ML: nextTitulo,
          Titulo_UpSeller: nextTitulo,
          Tipo_Vinculo: 'manual',
          Atualizado_Em: dateTimeBr,
        });

        if (existingRel && Number(existingRel.__sheetRow) >= 2) {
          await updateSheetRowValues(
            accessToken,
            spreadsheetId,
            TAB_SKU_MAP_RELATIONSHIP,
            Number(existingRel.__sheetRow),
            relRecord
          );
        } else {
          await appendSheetRows(accessToken, spreadsheetId, TAB_SKU_MAP_RELATIONSHIP, [
            relRecord,
          ]);
        }
      } catch (relErr) {
        console.warn('[handleUpdateCustoBySku] Aviso ao registrar vínculo MLB_ID:', relErr);
      }
    }

    const comissaoPct = Math.max(0, parseSheetNum(body.comissaoPct, 14));
    const taxaFixa = Math.max(
      0,
      parseSheetNum(body.taxaFixa, nextPreco > 0 && nextPreco < 79 ? 6 : 0)
    );
    const frete = Math.max(
      0,
      parseSheetNum(body.frete, nextPreco >= 79 ? 18.5 : 0)
    );
    const roasMetrics = calculateExactRoasItemMetrics({
      precoVenda: nextPreco,
      custoReal: nextCustoCompra,
      comissaoPct,
      taxaFixa,
      frete,
      impostoPct: nextImposto,
    });

    invalidateUserMlResponseCaches(user.usuario);

    const refreshedRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );
    const items = mapInventorySheetRowsForUser(refreshedRows, user.usuario);
    const updatedItem = items.find((i) => i.sheetRow === rowNumber) || null;

    res.status(200).json({
      ok: true,
      item: updatedItem,
      items,
      roasMetrics,
      message: `Item "${nextSku}" atualizado (${parsedCost.statusCusto}).`,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao atualizar item de custo em Estoque_Custos.',
    });
  }
}

async function handleDeleteCustos(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    sheetRow?: unknown;
    sheetRows?: unknown;
    sku?: unknown;
    skus?: unknown;
    ids?: unknown;
    clearAll?: unknown;
    mode?: unknown;
    contaId?: unknown;
  };
  const paramId = String(req.params.id || '').trim();
  const reqContaId = String(body.contaId ?? req.query.contaId ?? '').trim();
  const contaNorm = reqContaId.toLowerCase();
  const filterByConta =
    Boolean(contaNorm) && contaNorm !== 'todos' && contaNorm !== 'all';

  const clearAll =
    body.clearAll === true ||
    String(body.mode || req.query.mode || '').toLowerCase() === 'all' ||
    String(req.query.clearAll || '').toLowerCase() === 'true' ||
    String(req.query.all || req.query.tudo || '') === '1';

  const singleRow = Number(body.sheetRow ?? req.query.sheetRow);
  const singleSku = String(
    body.sku ?? req.query.sku ?? (!clearAll && !/^\d+$/.test(paramId) ? paramId : '')
  ).trim();
  const paramRow = /^\d+$/.test(paramId) ? Number(paramId) : NaN;

  const targetRowSet = new Set<number>();
  if (Number.isInteger(singleRow) && singleRow >= 2) targetRowSet.add(singleRow);
  if (Number.isInteger(paramRow) && paramRow >= 2) targetRowSet.add(paramRow);
  if (Array.isArray(body.sheetRows)) {
    for (const r of body.sheetRows) {
      const n = Number(r);
      if (Number.isInteger(n) && n >= 2) targetRowSet.add(n);
    }
  }

  const targetSkuSet = new Set<string>();
  if (singleSku) targetSkuSet.add(normalizeSkuKey(singleSku));
  for (const arr of [body.skus, body.ids]) {
    if (!Array.isArray(arr)) continue;
    for (const v of arr) {
      const s = String(v || '').trim();
      if (!s) continue;
      if (/^\d+$/.test(s) && Number(s) >= 2) {
        targetRowSet.add(Number(s));
      } else {
        targetSkuSet.add(normalizeSkuKey(s));
      }
    }
  }

  if (!clearAll && targetRowSet.size === 0 && targetSkuSet.size === 0) {
    res.status(400).json({
      error:
        'Informe sheetRow/sku para exclusão unitária, sheetRows/skus para exclusão em massa ou clearAll=true para limpar a planilha de custos do usuário.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const sheetHeaders = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    );
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );

    const userNorm = user.usuario.trim().toLowerCase();
    const ownedRows = existingRows.filter(
      (r) => String(r.Usuario || '').trim().toLowerCase() === userNorm
    );

    const rowsToDelete = ownedRows
      .filter((r) => {
        const rn = Number(r.__sheetRow);
        if (!Number.isInteger(rn) || rn < 2) return false;
        if (filterByConta) {
          const rConta = String(r.Conta_ID || '').trim().toLowerCase();
          if (rConta !== contaNorm) return false;
        }
        if (clearAll) return true;
        if (targetRowSet.has(rn)) return true;
        const rSkuNorm = normalizeSkuKey(String(r.SKU || ''));
        return Boolean(rSkuNorm && targetSkuSet.has(rSkuNorm));
      })
      .map((r) => Number(r.__sheetRow));

    if (rowsToDelete.length === 0) {
      if (clearAll) {
        res.status(200).json({
          ok: true,
          deletedCount: 0,
          items: mapInventorySheetRowsForUser(existingRows, user.usuario, reqContaId),
          message: 'Planilha de custos do usuário já está vazia.',
        });
        return;
      }
      res.status(404).json({
        error: 'Nenhum custo encontrado em Estoque_Custos para este usuário.',
      });
      return;
    }

    const deletedCount = await deleteSheetRowsDescending(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      rowsToDelete
    );

    invalidateUserMlResponseCaches(user.usuario);

    const refreshedRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      sheetHeaders
    );
    res.status(200).json({
      ok: true,
      clearedAll: clearAll,
      deletedCount,
      items: mapInventorySheetRowsForUser(refreshedRows, user.usuario, reqContaId),
      message: clearAll
        ? `Planilha de custos limpa (${deletedCount} registros removidos).`
        : `${deletedCount} custo(s) excluído(s) com sucesso.`,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao excluir custos em Estoque_Custos.',
    });
  }
}

async function handleGetCustosMapeamento(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const reqContaId = String(req.query.contaId || req.query.conta_id || '').trim();
  const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
  const incluirSugestoes = req.query.incluirSugestoes === '1';

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const [
      contasHeaders,
      estoqueHeaders,
      skuMapHeaders,
      upsellerHeaders,
      catalogoHeaders,
    ] = await Promise.all([
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_CONTAS_CONECTADAS,
        HEADERS_CONTAS_CONECTADAS
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        HEADERS_ESTOQUE_CUSTOS
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_SKU_MAP_RELATIONSHIP,
        HEADERS_SKU_MAP_RELATIONSHIP
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_MAPA_SKUS_UPSELLER,
        HEADERS_MAPA_SKUS_UPSELLER
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        HEADERS_CATALOGO_LOJAS
      ),
    ]);

    const [contasRows, estoqueRows, skuMapRelRows, upsellerRows, catalogoRows] =
      await Promise.all([
        readSheetTabRecords(
          accessToken,
          spreadsheetId,
          TAB_CONTAS_CONECTADAS,
          contasHeaders
        ).catch(() => []),
        readSheetTabRecords(
          accessToken,
          spreadsheetId,
          TAB_ESTOQUE_CUSTOS,
          estoqueHeaders
        ).catch(() => []),
        readSheetTabRecords(
          accessToken,
          spreadsheetId,
          TAB_SKU_MAP_RELATIONSHIP,
          skuMapHeaders
        ).catch(() => []),
        readSheetTabRecords(
          accessToken,
          spreadsheetId,
          TAB_MAPA_SKUS_UPSELLER,
          upsellerHeaders
        ).catch(() => []),
        readSheetTabRecords(
          accessToken,
          spreadsheetId,
          TAB_CATALOGO_LOJAS,
          catalogoHeaders
        ).catch(() => []),
      ]);

    const oauthAccounts = mapConnectedAccountsForUser(contasRows, user.usuario).filter(
      (a) => String(a.modoConexao || '').toLowerCase() === 'oauth'
    );
    const cleanContaNorm = reqContaId.toLowerCase();
    const filterByConta =
      Boolean(cleanContaNorm) &&
      cleanContaNorm !== 'todos' &&
      cleanContaNorm !== 'all';

    const targetAccounts = filterByConta
      ? oauthAccounts.filter(
          (a) =>
            a.contaId.toLowerCase() === cleanContaNorm ||
            a.sellerId.toLowerCase() === cleanContaNorm
        )
      : oauthAccounts;

    if (filterByConta && oauthAccounts.length > 0 && targetAccounts.length === 0) {
      res.status(404).json({
        error: `Conta "${reqContaId}" não encontrada nas conexões OAuth do usuário.`,
      });
      return;
    }

    const inventoryItems = mapInventorySheetRowsForUser(
      estoqueRows,
      user.usuario,
      reqContaId
    );
    const upsellerSkuMap = mapUpsellerSheetRowsForUser(upsellerRows, user.usuario);
    const skuMapRelationships = mapSkuMapRelationshipRowsForUser(
      skuMapRelRows,
      user.usuario
    );

    interface SyncedMlSourceListing {
      contaId: string;
      nomeConta: string;
      mlbId: string;
      titulo: string;
      sellerSku: string;
      thumbnail: string;
      url: string;
      preco: number;
      estoqueMl: number;
      listingTypeId: string;
      catalogo: boolean;
    }

    const syncedListings: SyncedMlSourceListing[] = [];
    const seenKeys = new Set<string>();

    if (targetAccounts.length > 0) {
      const entries = await Promise.all(
        targetAccounts.map((acc) =>
          computeAndCacheMlAccountRealMetrics(
            user.usuario,
            acc.contaId,
            forceRefresh
          ).catch(() => null)
        )
      );
      for (const entry of entries) {
        if (!entry) continue;
        for (const it of entry.items) {
          const mlbId = normalizeMlAdId(it.itemId) || it.itemId.trim().toUpperCase();
          if (!mlbId) continue;
          const key = `${it.contaId.toLowerCase()}::${mlbId}`;
          if (seenKeys.has(key)) continue;
          seenKeys.add(key);
          syncedListings.push({
            contaId: it.contaId,
            nomeConta: it.nomeConta || entry.nomeConta || it.contaId,
            mlbId,
            titulo: it.titulo,
            sellerSku: it.sellerSku,
            thumbnail: it.thumbnail || '',
            url: resolveMlOfficialPermalink(it.url, mlbId),
            preco: it.preco,
            estoqueMl: it.estoqueAtual,
            listingTypeId: it.listingTypeId,
            catalogo: it.catalogo,
          });
        }
      }
    }

    // Fallback complementar com anúncios sincronizados da própria loja em Catalogo_Lojas
    const userNorm = user.usuario.trim().toLowerCase();
    for (const row of catalogoRows) {
      if (String(row.Usuario || '').trim().toLowerCase() !== userNorm) continue;
      const tipo = String(row.Tipo || '').trim().toLowerCase();
      if (tipo !== 'minha loja') continue;
      const url = String(row.URL_Produto || '').trim();
      const mlbId =
        normalizeMlAdId(row.ID_Anuncio || '') ||
        extractMlbItemIdFromUrl(url) ||
        '';
      if (!mlbId) continue;
      const rowContaId = String(row.Conta_ID || '').trim() || 'principal';
      if (filterByConta && rowContaId.toLowerCase() !== cleanContaNorm) continue;
      const key = `${rowContaId.toLowerCase()}::${mlbId}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      syncedListings.push({
        contaId: rowContaId,
        nomeConta: String(row.Nome_Loja || 'Minha Loja').trim(),
        mlbId,
        titulo: String(row.Titulo || mlbId).trim(),
        sellerSku: String(row.Seller_SKU || '').trim(),
        thumbnail: '',
        url: resolveMlOfficialPermalink(url, mlbId),
        preco: Math.max(0, parseSheetNum(row.Preco, 0)),
        estoqueMl: Math.max(0, Math.round(parseSheetNum(row.Estoque, 0))),
        listingTypeId: '',
        catalogo: isFlagSim(row.Catalogo),
      });
    }

    const itens = syncedListings.map((ml) => {
      const accountUpSellerItems = inventoryItems.filter(
        (inv) =>
          !inv.contaId ||
          !ml.contaId ||
          inv.contaId.trim().toLowerCase() === ml.contaId.trim().toLowerCase()
      );
      const match = matchMlListingWithUpSellerAndMap({
        contaId: ml.contaId,
        itemId: ml.mlbId,
        sellerSku: ml.sellerSku,
        mlTitle: ml.titulo,
        upSellerItems: accountUpSellerItems,
        skuMapRelationships,
        upsellerSkuMap,
      });
      const econ = resolveListingRealCostEconomics({
        precoVenda: ml.preco,
        sellerSku: ml.sellerSku,
        itemId: ml.mlbId,
        contaId: ml.contaId,
        titulo: ml.titulo,
        listingTypeId: ml.listingTypeId,
        catalogListing: ml.catalogo,
        inventoryItems: accountUpSellerItems,
        upsellerSkuMap,
        skuMapRelationships,
      });
      const sugestoes =
        !match.vinculado
          ? match.sugestoes
          : incluirSugestoes
            ? rankUpSellerSuggestionsForMlListing({
                mlTitle: ml.titulo,
                mlSku: ml.sellerSku,
                upSellerItems: accountUpSellerItems,
                limit: 3,
              })
            : [];

      return {
        contaId: ml.contaId,
        nomeConta: ml.nomeConta,
        mlbId: ml.mlbId,
        itemId: ml.mlbId,
        titulo: ml.titulo,
        sellerSku: ml.sellerSku,
        thumbnail: ml.thumbnail,
        url: ml.url,
        preco: ml.preco,
        estoqueMl: ml.estoqueMl,
        vinculado: match.vinculado,
        tipoVinculo: match.tipoVinculo,
        skuUpSellerVinculado: match.custoVinculado?.sku || null,
        tituloUpSellerVinculado: match.custoVinculado?.titulo || null,
        imagemUpSellerVinculada: match.custoVinculado?.imagem || null,
        estoqueUpSeller: match.custoVinculado?.estoqueAtual ?? null,
        custo_real: econ.custo_real,
        status_custo: econ.status_custo,
        margem_real: econ.margem_real,
        lucro_liquido: econ.lucro_liquido,
        acos_ideal: econ.acos_ideal,
        roas_objetivo: econ.roas_objetivo,
        sugestoes,
        conflitoAutoBloqueado: match.conflitoAutoBloqueado || [],
      };
    });

    const scopedRelacoes = filterByConta
      ? skuMapRelationships.filter(
          (rel) =>
            !rel.contaId || rel.contaId.trim().toLowerCase() === cleanContaNorm
        )
      : skuMapRelationships;

    // Contagem N:1 de anúncios ML únicos vinculados a cada SKU_UpSeller
    const linkedMlbsBySkuNorm = new Map<string, Set<string>>();
    const registerSkuLink = (rawSku: string | null | undefined, rawMlb: string) => {
      const sNorm = normalizeSkuKey(rawSku || '');
      const mUpper = normalizeMlAdId(rawMlb) || rawMlb.trim().toUpperCase();
      if (!sNorm || !mUpper) return;
      const set = linkedMlbsBySkuNorm.get(sNorm) || new Set<string>();
      set.add(mUpper);
      linkedMlbsBySkuNorm.set(sNorm, set);
    };
    for (const item of itens) {
      if (item.vinculado && item.skuUpSellerVinculado) {
        registerSkuLink(item.skuUpSellerVinculado, item.mlbId);
      }
    }
    for (const rel of scopedRelacoes) {
      registerSkuLink(rel.skuUpSeller, rel.mlbId);
    }
    const vinculosPorSku: Record<string, number> = {};
    let skusCompartilhados = 0;
    for (const [sNorm, mlbSet] of linkedMlbsBySkuNorm.entries()) {
      vinculosPorSku[sNorm] = mlbSet.size;
      if (mlbSet.size >= 2) skusCompartilhados += 1;
    }

    const resumo = {
      totalAnunciosMl: itens.length,
      totalVinculados: itens.filter((i) => i.vinculado).length,
      totalSemVinculo: itens.filter((i) => !i.vinculado).length,
      totalComCusto: itens.filter((i) => i.status_custo === 'Com Custo').length,
      totalSemCusto: itens.filter((i) => i.status_custo === 'Sem Custo').length,
      vinculosExatos: itens.filter((i) => i.tipoVinculo === 'sku_exato').length,
      vinculosManuais: itens.filter((i) => i.tipoVinculo === 'vinculo_manual').length,
      skusCompartilhados,
      baseUpSellerTotal: inventoryItems.length,
    };

    const cleanBaseUpSeller = inventoryItems.map((it) => {
      const sNorm = normalizeSkuKey(it.sku);
      return {
        ...it,
        titulo: stripCatalogPrefixFromTitle(it.titulo || it.sku),
        anunciosVinculadosCount: vinculosPorSku[sNorm] || 0,
      };
    });

    res.status(200).json({
      ok: true,
      contaId: reqContaId || 'todos',
      origemDados: 'leitura_direta',
      seloOrigem: '🟢 Leitura Direta',
      resumo,
      vinculosPorSku,
      itens,
      baseUpSeller: cleanBaseUpSeller,
      relacoesManuais: scopedRelacoes,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao cruzar anúncios do Mercado Livre com custos do UpSeller.',
    });
  }
}

async function propagateLinkedCostToSheets(params: {
  accessToken: string;
  spreadsheetId: string;
  usuario: string;
  contaId: string;
  mlbId: string;
  custoItem: InventoryCostItem;
  precoMlHint?: number;
  listingTypeId?: string;
  catalogListing?: boolean;
  estoqueHeaders: string[];
  estoqueRows: Array<Record<string, string>>;
}): Promise<{
  margem_real: number | null;
  lucro_liquido: number | null;
  custo_real: number | null;
}> {
  const {
    accessToken,
    spreadsheetId,
    usuario,
    contaId,
    mlbId,
    custoItem,
    precoMlHint = 0,
    listingTypeId = '',
    catalogListing = false,
    estoqueHeaders,
    estoqueRows,
  } = params;
  const userNorm = usuario.trim().toLowerCase();
  const contaNorm = contaId.trim().toLowerCase();
  const { dateTimeBr } = getBrasiliaDateParts();
  let finalPrice = precoMlHint > 0 ? precoMlHint : custoItem.precoVendaAtual || 0;
  let margemReal: number | null = null;
  let lucroLiquido: number | null = null;
  const custoReal = custoItem.custoCompra > 0 ? Number(custoItem.custoCompra.toFixed(2)) : null;

  // 1) Atualiza Catalogo_Lojas (Custo_Medio, Margem_Pct, Lucro_Liquido, SKU_UpSeller)
  try {
    const catalogoHeaders = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_CATALOGO_LOJAS,
      HEADERS_CATALOGO_LOJAS
    );
    const catalogoRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CATALOGO_LOJAS,
      catalogoHeaders
    );
    const catRow = catalogoRows.find((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
      const rMlb =
        normalizeMlAdId(r.ID_Anuncio || '') ||
        extractMlbItemIdFromUrl(String(r.URL_Produto || ''));
      if (rMlb !== mlbId) return false;
      const rConta = String(r.Conta_ID || '').trim().toLowerCase();
      return !contaNorm || !rConta || rConta === contaNorm;
    });
    if (catRow && Number(catRow.__sheetRow) >= 2) {
      const catPrice = Math.max(0, parseSheetNum(catRow.Preco, 0));
      if (catPrice > 0) finalPrice = catPrice;
      const effectiveListingType = listingTypeId || '';
      const effectiveCatalog = catalogListing || isFlagSim(catRow.Catalogo);
      if (custoReal !== null && finalPrice > 0) {
        const platform2026 =
          effectiveListingType === 'gold_pro'
            ? 'Mercado Livre Premium (17%)'
            : 'Mercado Livre Clássico (12%)';
        const defaults = computePlatformDefaults2026(platform2026, finalPrice);
        const freteEstimado = finalPrice >= 79 ? 18.5 : 0;
        const calc = calculatePricingBreakdown({
          precoVenda: finalPrice,
          meuCusto: custoReal,
          impostoPct: custoItem.impostoPct > 0 ? custoItem.impostoPct : 6,
          comissaoPct: defaults.comissaoPct,
          taxaFixa: defaults.taxaFixa,
          freteEstimado,
        });
        lucroLiquido = Number(calc.lucroLiquido.toFixed(2));
        margemReal = Number(calc.margemPct.toFixed(2));
      }
      const updatedCatValues = alignRecordToHeaders(catalogoHeaders, {
        ...catRow,
        SKU_UpSeller: custoItem.sku,
        Custo_Medio: custoReal !== null ? custoReal : '',
        Margem_Pct: margemReal !== null ? margemReal : '',
        Lucro_Liquido: lucroLiquido !== null ? lucroLiquido : '',
        Data_Hora: dateTimeBr,
      });
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        Number(catRow.__sheetRow),
        updatedCatValues
      );
    }
  } catch (err) {
    console.warn(
      `[SKU Map] Aviso ao sincronizar Catalogo_Lojas para ${mlbId}:`,
      err instanceof Error ? err.message.slice(0, 120) : String(err)
    );
  }

  // Fallback de cálculo caso o anúncio ainda não estivesse em Catalogo_Lojas
  if (margemReal === null && custoReal !== null && finalPrice > 0) {
    const platform2026 =
      listingTypeId === 'gold_pro'
        ? 'Mercado Livre Premium (17%)'
        : 'Mercado Livre Clássico (12%)';
    const defaults = computePlatformDefaults2026(platform2026, finalPrice);
    const freteEstimado = finalPrice >= 79 ? 18.5 : 0;
    const calc = calculatePricingBreakdown({
      precoVenda: finalPrice,
      meuCusto: custoReal,
      impostoPct: custoItem.impostoPct > 0 ? custoItem.impostoPct : 6,
      comissaoPct: defaults.comissaoPct,
      taxaFixa: defaults.taxaFixa,
      freteEstimado,
    });
    lucroLiquido = Number(calc.lucroLiquido.toFixed(2));
    margemReal = Number(calc.margemPct.toFixed(2));
  }

  // 2) Atualiza Estoque_Custos (Conta_ID se vazio, Status_Custo, Preco_Atual, Atualizado_Em)
  try {
    const targetEstRow = estoqueRows.find((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
      if (Number(r.__sheetRow) !== Number(custoItem.sheetRow)) return false;
      return true;
    });
    if (targetEstRow && Number(targetEstRow.__sheetRow) >= 2) {
      const updatedEstValues = alignRecordToHeaders(estoqueHeaders, {
        ...targetEstRow,
        Conta_ID: String(targetEstRow.Conta_ID || '').trim() || contaId,
        Status_Custo: custoItem.custoCompra > 0 ? 'Com Custo' : 'Sem Custo',
        Preco_Atual:
          finalPrice > 0 ? Number(finalPrice.toFixed(2)) : targetEstRow.Preco_Atual || '',
        Atualizado_Em: dateTimeBr,
      });
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        Number(targetEstRow.__sheetRow),
        updatedEstValues
      );
    }
  } catch (err) {
    console.warn(
      `[SKU Map] Aviso ao atualizar Estoque_Custos para ${custoItem.sku}:`,
      err instanceof Error ? err.message.slice(0, 120) : String(err)
    );
  }

  // 3) Limpa caches da conta para Promoções, Ads (ROAS), Anúncios e Métricas refletirem na hora
  if (contaId) {
    invalidateMlCachesForAccount(usuario, contaId);
  } else {
    invalidateUserMlResponseCaches(usuario);
  }

  return { margem_real: margemReal, lucro_liquido: lucroLiquido, custo_real: custoReal };
}

async function clearCatalogCostFieldsForMlbs(params: {
  accessToken: string;
  spreadsheetId: string;
  usuario: string;
  contaId?: string;
  mlbIds: string[];
}): Promise<number> {
  const { accessToken, spreadsheetId, usuario, contaId = '', mlbIds } = params;
  const targetMlbs = new Set(
    mlbIds
      .map((m) => normalizeMlAdId(m) || String(m || '').trim().toUpperCase())
      .filter(Boolean)
  );
  if (targetMlbs.size === 0) return 0;

  const userNorm = usuario.trim().toLowerCase();
  const contaNorm = contaId.trim().toLowerCase();
  const filterByConta =
    Boolean(contaNorm) && contaNorm !== 'todos' && contaNorm !== 'all';

  try {
    const catalogoHeaders = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_CATALOGO_LOJAS,
      HEADERS_CATALOGO_LOJAS
    );
    const catalogoRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CATALOGO_LOJAS,
      catalogoHeaders
    );
    const { dateTimeBr } = getBrasiliaDateParts();
    let clearedCount = 0;

    for (const catRow of catalogoRows) {
      if (String(catRow.Usuario || '').trim().toLowerCase() !== userNorm) continue;
      if (Number(catRow.__sheetRow) < 2) continue;
      const rMlb =
        normalizeMlAdId(catRow.ID_Anuncio || '') ||
        extractMlbItemIdFromUrl(String(catRow.URL_Produto || ''));
      if (!rMlb || !targetMlbs.has(rMlb)) continue;
      if (filterByConta) {
        const rConta = String(catRow.Conta_ID || '').trim().toLowerCase();
        if (rConta && rConta !== contaNorm) continue;
      }

      const hasAnyLinkedData = Boolean(
        String(catRow.SKU_UpSeller || '').trim() ||
          String(catRow.Custo_Medio || '').trim() ||
          String(catRow.Margem_Pct || '').trim() ||
          String(catRow.Lucro_Liquido || '').trim()
      );
      if (!hasAnyLinkedData) continue;

      const updatedCatValues = alignRecordToHeaders(catalogoHeaders, {
        ...catRow,
        SKU_UpSeller: '',
        Custo_Medio: '',
        Margem_Pct: '',
        Lucro_Liquido: '',
        Data_Hora: dateTimeBr,
      });
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        Number(catRow.__sheetRow),
        updatedCatValues
      ).catch(() => {});
      clearedCount += 1;
    }

    return clearedCount;
  } catch (err) {
    console.warn(
      '[SKU Map] Aviso ao limpar campos de custo em Catalogo_Lojas:',
      err instanceof Error ? err.message.slice(0, 120) : String(err)
    );
    return 0;
  }
}

async function handleLinkCustoMl(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const mlbId =
    normalizeMlAdId(body.mlbId ?? body.itemId ?? body.MLB_ID ?? '') ||
    String(body.mlbId ?? body.itemId ?? '').trim().toUpperCase();
  const mlbIdAnteriorRaw = String(
    body.mlbIdAnterior ?? body.previousMlbId ?? ''
  ).trim();
  const mlbIdAnterior = mlbIdAnteriorRaw
    ? normalizeMlAdId(mlbIdAnteriorRaw) || mlbIdAnteriorRaw.toUpperCase()
    : '';
  const skuUpSeller = String(
    body.skuUpSeller ?? body.sku ?? body.SKU_UpSeller ?? ''
  ).trim();
  const contaId = String(body.contaId ?? body.conta_id ?? body.Conta_ID ?? '').trim();
  const tituloMl = stripCatalogPrefixFromTitle(
    String(body.tituloMl ?? body.titulo ?? body.Titulo_ML ?? '').trim()
  );
  const sellerSkuMl = String(body.sellerSku ?? '').trim();
  const precoMlHint = Math.max(0, Number(body.preco ?? body.precoMl ?? 0) || 0);
  const explicitTroca = body.trocar === true || body.substituir === true;

  if (!mlbId || !/^MLB\d+/i.test(mlbId)) {
    res.status(400).json({
      error: 'Informe um MLB_ID válido (ex: MLB123456789) para vincular ao UpSeller.',
    });
    return;
  }
  if (!skuUpSeller) {
    res.status(400).json({
      error: 'Informe skuUpSeller para confirmar ou substituir o vínculo de custo.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const [estoqueHeaders, skuMapHeaders] = await Promise.all([
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        HEADERS_ESTOQUE_CUSTOS
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_SKU_MAP_RELATIONSHIP,
        HEADERS_SKU_MAP_RELATIONSHIP
      ),
    ]);

    const [estoqueRows, skuMapRelRows] = await Promise.all([
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        estoqueHeaders
      ),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_SKU_MAP_RELATIONSHIP,
        skuMapHeaders
      ),
    ]);

    const inventoryItems = mapInventorySheetRowsForUser(estoqueRows, user.usuario);
    const skuTargetNorm = normalizeSkuKey(skuUpSeller);
    const contaNorm = contaId.toLowerCase();
    const matchedCosts = inventoryItems.filter(
      (it) => normalizeSkuKey(it.sku) === skuTargetNorm
    );
    const custoVinculado =
      (contaNorm
        ? matchedCosts.find(
            (c) => String(c.contaId || '').trim().toLowerCase() === contaNorm
          )
        : undefined) || matchedCosts[0];

    if (!custoVinculado) {
      res.status(404).json({
        error: `SKU UpSeller "${skuUpSeller}" não encontrado na base de custos importada do usuário.`,
      });
      return;
    }

    const userNorm = user.usuario.trim().toLowerCase();
    const existingRelRow = skuMapRelRows.find((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
      const rMlb = normalizeMlAdId(r.MLB_ID || '') || String(r.MLB_ID || '').trim().toUpperCase();
      if (rMlb !== mlbId) return false;
      const rConta = String(r.Conta_ID || '').trim().toLowerCase();
      return !contaNorm || !rConta || rConta === contaNorm;
    });

    const isOverrideSwap =
      explicitTroca ||
      Boolean(existingRelRow) ||
      Boolean(sellerSkuMl && normalizeSkuKey(sellerSkuMl) !== skuTargetNorm);
    const tipoVinculo = isOverrideSwap ? 'troca_manual' : 'manual';
    const { dateTimeBr } = getBrasiliaDateParts();
    const effectiveContaId = contaId || custoVinculado.contaId || '';
    const cleanUpTitle = stripCatalogPrefixFromTitle(custoVinculado.titulo || custoVinculado.sku);

    const record = alignRecordToHeaders(skuMapHeaders, {
      Usuario: user.usuario,
      Conta_ID: effectiveContaId,
      MLB_ID: mlbId,
      SKU_UpSeller: custoVinculado.sku,
      Titulo_ML: tituloMl || mlbId,
      Titulo_UpSeller: cleanUpTitle,
      Tipo_Vinculo: tipoVinculo,
      Atualizado_Em: dateTimeBr,
    });

    if (existingRelRow && Number(existingRelRow.__sheetRow) >= 2) {
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_SKU_MAP_RELATIONSHIP,
        Number(existingRelRow.__sheetRow),
        record
      );
    } else {
      await appendSheetRows(accessToken, spreadsheetId, TAB_SKU_MAP_RELATIONSHIP, [
        record,
      ]);
    }

    // N:1 garantido: chave única é (Usuario, Conta_ID, MLB_ID). Só remove mlbIdAnterior em troca explícita.
    let previousMlbIdRemoved: string | null = null;
    if (explicitTroca && mlbIdAnterior && mlbIdAnterior !== mlbId) {
      const oldRowsForSku = skuMapRelRows
        .filter((r) => {
          if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
          const rMlb =
            normalizeMlAdId(r.MLB_ID || '') || String(r.MLB_ID || '').trim().toUpperCase();
          if (rMlb !== mlbIdAnterior) return false;
          const rSkuNorm = normalizeSkuKey(r.SKU_UpSeller || '');
          if (rSkuNorm !== skuTargetNorm) return false;
          const rConta = String(r.Conta_ID || '').trim().toLowerCase();
          return !contaNorm || !rConta || rConta === contaNorm;
        })
        .map((r) => Number(r.__sheetRow))
        .filter((n) => Number.isInteger(n) && n >= 2);
      if (oldRowsForSku.length > 0) {
        await deleteSheetRowsDescending(
          accessToken,
          spreadsheetId,
          TAB_SKU_MAP_RELATIONSHIP,
          oldRowsForSku
        );
        await clearCatalogCostFieldsForMlbs({
          accessToken,
          spreadsheetId,
          usuario: user.usuario,
          contaId: effectiveContaId,
          mlbIds: [mlbIdAnterior],
        });
        previousMlbIdRemoved = mlbIdAnterior;
      }
    }

    const syncedEcon = await propagateLinkedCostToSheets({
      accessToken,
      spreadsheetId,
      usuario: user.usuario,
      contaId: effectiveContaId,
      mlbId,
      custoItem: custoVinculado,
      precoMlHint,
      estoqueHeaders,
      estoqueRows,
    });

    const refreshedRelRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_SKU_MAP_RELATIONSHIP,
      skuMapHeaders
    );
    const skuMapRelationships = mapSkuMapRelationshipRowsForUser(
      refreshedRelRows,
      user.usuario
    );
    const savedRel =
      skuMapRelationships.find(
        (rel) =>
          normalizeMlAdId(rel.mlbId) === mlbId &&
          normalizeSkuKey(rel.skuUpSeller) === skuTargetNorm &&
          (!contaNorm || !rel.contaId || rel.contaId.toLowerCase() === contaNorm)
      ) || null;

    const vinculosDoSkuCount = new Set(
      skuMapRelationships
        .filter(
          (rel) =>
            normalizeSkuKey(rel.skuUpSeller) === skuTargetNorm &&
            (!contaNorm || !rel.contaId || rel.contaId.toLowerCase() === contaNorm)
        )
        .map((rel) => normalizeMlAdId(rel.mlbId) || rel.mlbId.trim().toUpperCase())
        .filter(Boolean)
    ).size;

    res.status(200).json({
      ok: true,
      savedPair: {
        skuUpSeller: custoVinculado.sku,
        mlbId,
        contaId: effectiveContaId,
      },
      previousMlbIdRemoved,
      relacao: savedRel,
      vinculosDoSkuCount,
      custoVinculado: { ...custoVinculado, titulo: cleanUpTitle },
      margem_real: syncedEcon.margem_real,
      lucro_liquido: syncedEcon.lucro_liquido,
      custo_real: syncedEcon.custo_real,
      skuMapRelationships,
      message: `Vínculo confirmado: ${custoVinculado.sku} ↔ ${mlbId} (${custoVinculado.statusCusto || (custoVinculado.custoCompra > 0 ? 'Com Custo' : 'Sem Custo')})${vinculosDoSkuCount > 1 ? ` · Compartilhado por ${vinculosDoSkuCount} anúncios` : ''}${syncedEcon.margem_real !== null ? ` · Margem ${syncedEcon.margem_real.toFixed(1)}%` : ''}.`,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao salvar vínculo manual em SKU_Map_Relationship.',
    });
  }
}

async function handleAutoMapCustosSku(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const reqContaId = String(body.contaId ?? body.conta_id ?? req.query.contaId ?? '').trim();
  const cleanContaNorm = reqContaId.toLowerCase();
  const filterByConta =
    Boolean(cleanContaNorm) &&
    cleanContaNorm !== 'todos' &&
    cleanContaNorm !== 'all';

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const [
      contasHeaders,
      estoqueHeaders,
      skuMapHeaders,
      catalogoHeaders,
    ] = await Promise.all([
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_CONTAS_CONECTADAS,
        HEADERS_CONTAS_CONECTADAS
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        HEADERS_ESTOQUE_CUSTOS
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_SKU_MAP_RELATIONSHIP,
        HEADERS_SKU_MAP_RELATIONSHIP
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        HEADERS_CATALOGO_LOJAS
      ),
    ]);

    const [contasRows, estoqueRows, skuMapRelRows, catalogoRows] = await Promise.all([
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CONTAS_CONECTADAS, contasHeaders).catch(() => []),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_ESTOQUE_CUSTOS, estoqueHeaders).catch(() => []),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_SKU_MAP_RELATIONSHIP, skuMapHeaders).catch(() => []),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CATALOGO_LOJAS, catalogoHeaders).catch(() => []),
    ]);

    const oauthAccounts = mapConnectedAccountsForUser(contasRows, user.usuario).filter(
      (a) => String(a.modoConexao || '').toLowerCase() === 'oauth'
    );
    const targetAccounts = filterByConta
      ? oauthAccounts.filter(
          (a) =>
            a.contaId.toLowerCase() === cleanContaNorm ||
            a.sellerId.toLowerCase() === cleanContaNorm
        )
      : oauthAccounts;

    const inventoryItems = mapInventorySheetRowsForUser(
      estoqueRows,
      user.usuario,
      reqContaId
    );
    const userNorm = user.usuario.trim().toLowerCase();

    // Índice de anúncios ML sincronizados por SELLER_SKU normalizado
    interface SyncedMlBrief {
      contaId: string;
      mlbId: string;
      titulo: string;
      sellerSku: string;
      preco: number;
      listingTypeId: string;
      catalogo: boolean;
    }
    const mlBySku = new Map<string, SyncedMlBrief[]>();
    const seenMlb = new Set<string>();

    const registerMl = (item: SyncedMlBrief) => {
      const skuNorm = normalizeSkuKey(item.sellerSku);
      if (!skuNorm) return;
      const key = `${item.contaId.toLowerCase()}::${item.mlbId}`;
      if (seenMlb.has(key)) return;
      seenMlb.add(key);
      const list = mlBySku.get(skuNorm) || [];
      list.push(item);
      mlBySku.set(skuNorm, list);
    };

    if (targetAccounts.length > 0) {
      const entries = await Promise.all(
        targetAccounts.map((acc) =>
          computeAndCacheMlAccountRealMetrics(user.usuario, acc.contaId, false).catch(() => null)
        )
      );
      for (const entry of entries) {
        if (!entry) continue;
        for (const it of entry.items) {
          const mlbId = normalizeMlAdId(it.itemId) || it.itemId.trim().toUpperCase();
          if (!mlbId || !it.sellerSku) continue;
          registerMl({
            contaId: it.contaId,
            mlbId,
            titulo: stripCatalogPrefixFromTitle(it.titulo || mlbId),
            sellerSku: it.sellerSku,
            preco: it.preco,
            listingTypeId: it.listingTypeId,
            catalogo: it.catalogo,
          });
        }
      }
    }

    for (const row of catalogoRows) {
      if (String(row.Usuario || '').trim().toLowerCase() !== userNorm) continue;
      if (String(row.Tipo || '').trim().toLowerCase() !== 'minha loja') continue;
      const mlbId =
        normalizeMlAdId(row.ID_Anuncio || '') ||
        extractMlbItemIdFromUrl(String(row.URL_Produto || ''));
      const sellerSku = String(row.Seller_SKU || '').trim();
      const rowContaId = String(row.Conta_ID || '').trim() || 'principal';
      if (filterByConta && rowContaId.toLowerCase() !== cleanContaNorm) continue;
      if (!mlbId || !sellerSku) continue;
      registerMl({
        contaId: rowContaId,
        mlbId,
        titulo: stripCatalogPrefixFromTitle(String(row.Titulo || mlbId).trim()),
        sellerSku,
        preco: Math.max(0, parseSheetNum(row.Preco, 0)),
        listingTypeId: '',
        catalogo: isFlagSim(row.Catalogo),
      });
    }

    const existingRelKeys = new Set<string>();
    for (const r of skuMapRelRows) {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) continue;
      const rMlb = normalizeMlAdId(r.MLB_ID || '') || String(r.MLB_ID || '').trim().toUpperCase();
      const rConta = String(r.Conta_ID || '').trim().toLowerCase();
      if (rMlb) {
        existingRelKeys.add(`${rConta}::${rMlb}`);
      }
    }

    const { dateTimeBr } = getBrasiliaDateParts();
    const newRelRows: Array<Array<string | number>> = [];
    const matchedPairs: Array<{ ml: SyncedMlBrief; inv: InventoryCostItem }> = [];
    const skippedConflicts: Array<{
      mlbId: string;
      contaId: string;
      skuUpSeller: string;
      tituloUpSeller: string;
      tituloMl: string;
      motivos: string[];
    }> = [];
    let skippedAlreadyMapped = 0;

    for (const inv of inventoryItems) {
      const skuNorm = normalizeSkuKey(inv.sku);
      if (!skuNorm) continue;
      const mlMatches = mlBySku.get(skuNorm);
      if (!mlMatches || mlMatches.length === 0) continue;
      const cleanUpTitle = stripCatalogPrefixFromTitle(inv.titulo || inv.sku);

      for (const ml of mlMatches) {
        if (
          inv.contaId &&
          ml.contaId &&
          inv.contaId.trim().toLowerCase() !== ml.contaId.trim().toLowerCase()
        ) {
          continue;
        }
        const relKey = `${ml.contaId.toLowerCase()}::${ml.mlbId}`;
        if (existingRelKeys.has(relKey)) {
          skippedAlreadyMapped += 1;
          continue;
        }

        // Trava estrita de gramatura/peso, quantidade e sabor antes de vincular automaticamente
        const compat = evaluateCriticalTitleCompatibility({
          upSellerTitle: cleanUpTitle,
          upSellerSku: inv.sku,
          mlTitle: ml.titulo || '',
          mlSku: ml.sellerSku || '',
        });
        if (!compat.compatible) {
          skippedConflicts.push({
            mlbId: ml.mlbId,
            contaId: ml.contaId,
            skuUpSeller: inv.sku,
            tituloUpSeller: cleanUpTitle,
            tituloMl: ml.titulo || ml.mlbId,
            motivos: compat.conflictReasons,
          });
          continue;
        }

        existingRelKeys.add(relKey);
        newRelRows.push(
          alignRecordToHeaders(skuMapHeaders, {
            Usuario: user.usuario,
            Conta_ID: ml.contaId || inv.contaId || '',
            MLB_ID: ml.mlbId,
            SKU_UpSeller: inv.sku,
            Titulo_ML: ml.titulo || ml.mlbId,
            Titulo_UpSeller: cleanUpTitle,
            Tipo_Vinculo: 'sku_exato',
            Atualizado_Em: dateTimeBr,
          })
        );
        matchedPairs.push({ ml, inv });
      }
    }

    if (newRelRows.length > 0) {
      await appendSheetRows(
        accessToken,
        spreadsheetId,
        TAB_SKU_MAP_RELATIONSHIP,
        newRelRows
      );

      // Atualiza Catalogo_Lojas em lote suave para os anúncios vinculados
      const catByMlb = new Map<string, Record<string, string>>();
      for (const r of catalogoRows) {
        if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) continue;
        const rMlb =
          normalizeMlAdId(r.ID_Anuncio || '') ||
          extractMlbItemIdFromUrl(String(r.URL_Produto || ''));
        if (!rMlb) continue;
        const rConta = String(r.Conta_ID || '').trim().toLowerCase();
        catByMlb.set(`${rConta}::${rMlb}`, r);
      }

      for (const { ml, inv } of matchedPairs) {
        const catRow =
          catByMlb.get(`${ml.contaId.toLowerCase()}::${ml.mlbId}`) ||
          catByMlb.get(`::${ml.mlbId}`);
        if (catRow && Number(catRow.__sheetRow) >= 2 && inv.custoCompra > 0) {
          const price = Math.max(0, parseSheetNum(catRow.Preco, ml.preco));
          let margemReal: number | '' = '';
          let lucroLiquido: number | '' = '';
          if (price > 0) {
            const platform2026 =
              ml.listingTypeId === 'gold_pro'
                ? 'Mercado Livre Premium (17%)'
                : 'Mercado Livre Clássico (12%)';
            const defaults = computePlatformDefaults2026(platform2026, price);
            const freteEstimado = price >= 79 ? 18.5 : 0;
            const calc = calculatePricingBreakdown({
              precoVenda: price,
              meuCusto: inv.custoCompra,
              impostoPct: inv.impostoPct > 0 ? inv.impostoPct : 6,
              comissaoPct: defaults.comissaoPct,
              taxaFixa: defaults.taxaFixa,
              freteEstimado,
            });
            lucroLiquido = Number(calc.lucroLiquido.toFixed(2));
            margemReal = Number(calc.margemPct.toFixed(2));
          }
          const updatedCat = alignRecordToHeaders(catalogoHeaders, {
            ...catRow,
            SKU_UpSeller: inv.sku,
            Custo_Medio: Number(inv.custoCompra.toFixed(2)),
            Margem_Pct: margemReal,
            Lucro_Liquido: lucroLiquido,
            Data_Hora: dateTimeBr,
          });
          await updateSheetRowValues(
            accessToken,
            spreadsheetId,
            TAB_CATALOGO_LOJAS,
            Number(catRow.__sheetRow),
            updatedCat
          ).catch(() => {});
        }
      }

      for (const acc of targetAccounts) {
        invalidateMlCachesForAccount(user.usuario, acc.contaId);
      }
      invalidateUserMlResponseCaches(user.usuario);
    }

    const refreshedRelRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_SKU_MAP_RELATIONSHIP,
      skuMapHeaders
    );
    const skuMapRelationships = mapSkuMapRelationshipRowsForUser(
      refreshedRelRows,
      user.usuario
    );

    const conflictSuffix =
      skippedConflicts.length > 0
        ? ` ${skippedConflicts.length} item(ns) bloqueado(s) pela trava de gramatura/quantidade/sabor e mantido(s) como Pendente(s).`
        : '';

    res.status(200).json({
      ok: true,
      mappedCount: matchedPairs.length,
      skippedAlreadyMapped,
      conflictCount: skippedConflicts.length,
      skippedConflicts,
      vinculosCriados: matchedPairs.map((p) => ({
        mlbId: p.ml.mlbId,
        contaId: p.ml.contaId,
        skuUpSeller: p.inv.sku,
        tituloMl: p.ml.titulo,
      })),
      skuMapRelationships,
      message:
        matchedPairs.length > 0
          ? `⚡ ${matchedPairs.length} vínculo(s) compatível(is) criado(s) automaticamente em SKU_Map_Relationship.${conflictSuffix}`
          : skippedConflicts.length > 0
            ? `Nenhum novo vínculo seguro criado.${conflictSuffix}`
            : skippedAlreadyMapped > 0
              ? `Todos os ${skippedAlreadyMapped} anúncio(s) com SKU idêntico já estavam mapeados.`
              : 'Nenhum novo SKU exato compatível encontrado entre os itens UpSeller e os anúncios sincronizados da conta.',
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao executar o mapeamento automático por SKU.',
    });
  }
}

async function handleUnlinkCustoMl(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const limparAutomaticos =
    body.limparAutomaticos === true ||
    body.limpar_automaticos === true ||
    body.modo === 'limpar_automaticos' ||
    req.query.limparAutomaticos === '1' ||
    req.query.limparAutomaticos === 'true';
  const mlbId =
    normalizeMlAdId(
      body.mlbId ?? body.itemId ?? body.MLB_ID ?? req.query.mlbId ?? req.query.itemId ?? ''
    ) ||
    String(
      body.mlbId ?? body.itemId ?? body.MLB_ID ?? req.query.mlbId ?? req.query.itemId ?? ''
    )
      .trim()
      .toUpperCase();
  const skuUpSeller = String(
    body.skuUpSeller ?? body.sku ?? body.SKU_UpSeller ?? req.query.skuUpSeller ?? ''
  ).trim();
  const skuTargetNorm = normalizeSkuKey(skuUpSeller);
  const contaId = String(body.contaId ?? body.conta_id ?? req.query.contaId ?? '').trim();
  const contaNorm = contaId.toLowerCase();
  const filterByConta =
    Boolean(contaNorm) && contaNorm !== 'todos' && contaNorm !== 'all';

  if (!limparAutomaticos && !mlbId && !skuTargetNorm) {
    res.status(400).json({
      error:
        'Informe mlbId ou skuUpSeller para desvincular um item, ou limparAutomaticos: true para resetar vínculos automáticos.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const skuMapHeaders = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_SKU_MAP_RELATIONSHIP,
      HEADERS_SKU_MAP_RELATIONSHIP
    );
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_SKU_MAP_RELATIONSHIP,
      skuMapHeaders
    );

    const userNorm = user.usuario.trim().toLowerCase();
    const isManualConfirmedType = (rawType: string): boolean => {
      const norm = rawType.trim().toLowerCase();
      return norm === 'manual' || norm === 'troca_manual';
    };

    const userScopedRows = existingRows.filter((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
      if (filterByConta) {
        const rConta = String(r.Conta_ID || '').trim().toLowerCase();
        if (rConta && rConta !== contaNorm) return false;
      }
      return true;
    });

    const matchedRows = limparAutomaticos
      ? userScopedRows.filter((r) => !isManualConfirmedType(String(r.Tipo_Vinculo || '')))
      : userScopedRows.filter((r) => {
          const rMlb =
            normalizeMlAdId(r.MLB_ID || '') || String(r.MLB_ID || '').trim().toUpperCase();
          const rSkuNorm = normalizeSkuKey(r.SKU_UpSeller || '');
          if (mlbId && skuTargetNorm) {
            return rMlb === mlbId && rSkuNorm === skuTargetNorm;
          }
          if (mlbId) return rMlb === mlbId;
          return rSkuNorm === skuTargetNorm;
        });

    const preservedManualCount = limparAutomaticos
      ? userScopedRows.filter((r) => isManualConfirmedType(String(r.Tipo_Vinculo || ''))).length
      : 0;

    const rowsToDelete = matchedRows
      .map((r) => Number(r.__sheetRow))
      .filter((n) => Number.isInteger(n) && n >= 2);

    const unlinkedMlbIds = Array.from(
      new Set(
        [
          ...matchedRows.map(
            (r) =>
              normalizeMlAdId(r.MLB_ID || '') || String(r.MLB_ID || '').trim().toUpperCase()
          ),
          ...(!limparAutomaticos && mlbId ? [mlbId] : []),
        ].filter(Boolean)
      )
    );
    const unlinkedSkus = Array.from(
      new Set(
        [
          ...matchedRows.map((r) => String(r.SKU_UpSeller || '').trim()),
          ...(!limparAutomaticos && skuUpSeller ? [skuUpSeller] : []),
        ].filter(Boolean)
      )
    );

    const deletedCount =
      rowsToDelete.length > 0
        ? await deleteSheetRowsDescending(
            accessToken,
            spreadsheetId,
            TAB_SKU_MAP_RELATIONSHIP,
            rowsToDelete
          )
        : 0;

    const clearedCatalogCount = await clearCatalogCostFieldsForMlbs({
      accessToken,
      spreadsheetId,
      usuario: user.usuario,
      contaId: filterByConta ? contaId : '',
      mlbIds: unlinkedMlbIds,
    });

    if (filterByConta) {
      invalidateMlCachesForAccount(user.usuario, contaId);
    } else {
      invalidateUserMlResponseCaches(user.usuario);
    }

    const refreshedRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_SKU_MAP_RELATIONSHIP,
      skuMapHeaders
    );
    const skuMapRelationships = mapSkuMapRelationshipRowsForUser(
      refreshedRows,
      user.usuario
    );

    const message = limparAutomaticos
      ? deletedCount > 0
        ? `🧹 ${deletedCount} vínculo(s) automático(s) removido(s) de SKU_Map_Relationship.${preservedManualCount > 0 ? ` ${preservedManualCount} vínculo(s) manual(is) confirmado(s) preservado(s).` : ''}`
        : `Nenhum vínculo automático antigo encontrado para limpar.${preservedManualCount > 0 ? ` ${preservedManualCount} vínculo(s) manual(is) preservado(s).` : ''}`
      : deletedCount > 0
        ? `Vínculo removido: ${unlinkedSkus.join(', ') || skuUpSeller || mlbId} ↔ ${unlinkedMlbIds.join(', ') || mlbId}.`
        : clearedCatalogCount > 0
          ? `Campos de custo limpos no catálogo para ${unlinkedMlbIds.join(', ')}.`
          : `Nenhum vínculo salvo em SKU_Map_Relationship encontrado para ${mlbId || skuUpSeller}.`;

    res.status(200).json({
      ok: true,
      mode: limparAutomaticos ? 'limpar_automaticos' : 'single',
      deletedCount,
      preservedManualCount,
      clearedCatalogCount,
      unlinkedMlbIds,
      unlinkedSkus,
      skuMapRelationships,
      message,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao remover vínculo(s) em SKU_Map_Relationship.',
    });
  }
}

async function handleInventoryThermometer(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const body = (req.body || {}) as { items?: unknown };
  const rawItems = Array.isArray(body.items) ? body.items : [];
  const cleanItems = rawItems
    .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
    .slice(0, 45)
    .map((x) => ({
      sku: String(x.sku || '').trim(),
      titulo: String(x.titulo || '').trim(),
      categoria: String(x.categoria || '').trim(),
      precoReferencia: Math.max(0, parseNumeroBR(x.precoReferencia, 0)),
      custoCompra: Math.max(0, parseNumeroBR(x.custoCompra, 0)),
      pesoKg: Math.max(0.05, parseNumeroBR(x.pesoKg, 1)),
      estoqueAtual: Math.max(0, Math.round(parseNumeroBR(x.estoqueAtual, 0))),
      impostoPct: Math.max(0, Math.min(35, parseNumeroBR(x.impostoPct, 6))),
      margemRealPct: Number(x.margemRealPct) || 0,
      lucroUnitarioReal: Number(x.lucroUnitarioReal) || 0,
      matchedInCatalog: Boolean(x.matchedInCatalog),
      fullAtivo: Boolean(x.fullAtivo),
    }))
    .filter((x) => x.titulo.length >= 2);

  if (cleanItems.length === 0) {
    res.status(400).json({
      error: 'Importe ou cadastre pelo menos 1 item de estoque antes de calibrar o termômetro.',
    });
    return;
  }

  interface LiveMarketLookupResult {
    precoMercadoMedio: number;
    precoMercadoOrigem: DataOriginType;
    fontesMercado: string[];
    intensidadeLive: number;
    channelSignals: {
      mercadolivre: number;
      shopee: number;
      magalu: number;
    };
  }

  const STOPWORDS_PT = new Set([
    'para',
    'com',
    'sem',
    'dos',
    'das',
    'nos',
    'nas',
    'uma',
    'uns',
    'por',
    'kit',
    'pack',
    'combo',
    'unidade',
    'unidades',
  ]);

  const extractMeaningfulTokens = (text: string): string[] =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3 && !STOPWORDS_PT.has(t));

  const filterRelevantPrices = (
    candidates: RawCandidateItem[],
    skuTokens: string[],
    custoCompra: number
  ): number[] => {
    const valid = candidates.filter((c) => {
      if (!(c.preco > 0)) return false;
      if (custoCompra > 0 && c.preco < custoCompra * 0.55) return false;
      if (skuTokens.length === 0) return true;
      const candNorm = c.titulo
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      const hits = skuTokens.filter((tk) => candNorm.includes(tk)).length;
      return hits >= (skuTokens.length >= 2 ? 1 : 1);
    });
    const prices = valid.map((c) => c.preco).sort((a, b) => a - b);
    if (prices.length <= 2) return prices;
    const median = prices[Math.floor(prices.length / 2)];
    const trimmed = prices.filter((p) => p >= median * 0.35 && p <= median * 2.8);
    return trimmed.length > 0 ? trimmed : prices;
  };

  // Busca real em lote (Mercado Livre BR, Shopee BR, Magalu BR + Google Trends BR) sem bloquear muito tempo
  const liveByQuery = new Map<string, LiveMarketLookupResult>();
  const lookupItems = cleanItems.slice(0, 12);

  for (let i = 0; i < lookupItems.length; i += 4) {
    const chunk = lookupItems.slice(i, i + 4);
    await Promise.all(
      chunk.map(async (item) => {
        const shortQ = item.titulo
          .replace(/[^\p{L}\p{N}\s]/gu, ' ')
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 5)
          .join(' ');
        const qKey = shortQ.toLowerCase();
        if (!qKey || liveByQuery.has(qKey)) return;

        const skuTokens = extractMeaningfulTokens(shortQ);
        try {
          const [mlRes, shRes, mgRes, trendsRes] = await Promise.all([
            fetchMercadoLivrePublicHtml(shortQ, 8).catch(() => []),
            fetchShopeePublicHtml(shortQ, 8).catch(() => []),
            fetchMagaluPublicHtml(shortQ, 6).catch(() => []),
            i < 4
              ? Promise.race([
                  fetchBrazilGoogleTrendsPeakData(shortQ, 'todos'),
                  new Promise<null>((resolve) => setTimeout(() => resolve(null), 4500)),
                ]).catch(() => null)
              : Promise.resolve(null),
          ]);

          const mlPrices = filterRelevantPrices(mlRes, skuTokens, item.custoCompra);
          const shPrices = filterRelevantPrices(shRes, skuTokens, item.custoCompra);
          const mgPrices = filterRelevantPrices(mgRes, skuTokens, item.custoCompra);
          const allPrices = [...mlPrices, ...shPrices, ...mgPrices];

          const fontesMercado: string[] = [];
          if (mlPrices.length > 0) fontesMercado.push('Mercado Livre BR');
          if (shPrices.length > 0) fontesMercado.push('Shopee BR');
          if (mgPrices.length > 0) fontesMercado.push('Magalu BR');

          const precoMercadoMedio =
            allPrices.length > 0
              ? Number(
                  (allPrices.reduce((s, p) => s + p, 0) / allPrices.length).toFixed(2)
                )
              : 0;

          const calcMarketplaceSignal = (
            arr: RawCandidateItem[],
            trendsPct: number | undefined,
            baseFallback: number
          ): number => {
            if (arr.length === 0 && trendsPct === undefined) return baseFallback;
            const avgRev =
              arr.length > 0
                ? arr.reduce((s, x) => s + (x.avaliacoes || 0), 0) / arr.length
                : 0;
            const scrapeScore =
              arr.length > 0
                ? 50 + Math.min(26, arr.length * 3.2) + Math.min(18, avgRev / 15)
                : baseFallback;
            if (typeof trendsPct === 'number' && trendsPct > 0) {
              const trendScaled = Math.min(96, Math.max(38, 42 + trendsPct * 0.72));
              return Math.round(
                arr.length > 0 ? scrapeScore * 0.6 + trendScaled * 0.4 : trendScaled
              );
            }
            return Math.min(97, Math.max(36, Math.round(scrapeScore)));
          };

          const structuralSeed = evaluateMultiChannelAdsFit({
            titulo: item.titulo,
            categoria: item.categoria,
            pesoKg: item.pesoKg,
            precoReferencia:
              precoMercadoMedio > 0
                ? precoMercadoMedio
                : item.precoReferencia > 0
                  ? item.precoReferencia
                  : item.custoCompra > 0
                    ? item.custoCompra * 1.95
                    : estimateBrazilFallbackPriceFromTitle(item.titulo),
            custoCompra: item.custoCompra,
            impostoPct: item.impostoPct,
            fullAtivo: item.fullAtivo,
            matchedInCatalog: item.matchedInCatalog,
          });

          const trendsShare = trendsRes?.share;
          const mlSig = calcMarketplaceSignal(
            mlRes,
            trendsShare?.mercadoLivrePct,
            structuralSeed.scores.mercadolivre
          );
          const shSig = calcMarketplaceSignal(
            shRes,
            trendsShare?.shopeePct,
            structuralSeed.scores.shopee
          );
          const mgSig = calcMarketplaceSignal(
            mgRes,
            trendsShare?.magaluPct,
            structuralSeed.scores.magalu
          );

          const rawFit = evaluateMultiChannelAdsFit({
            titulo: item.titulo,
            categoria: item.categoria,
            pesoKg: item.pesoKg,
            precoReferencia:
              precoMercadoMedio > 0
                ? precoMercadoMedio
                : item.precoReferencia > 0
                  ? item.precoReferencia
                  : item.custoCompra > 0
                    ? item.custoCompra * 1.95
                    : estimateBrazilFallbackPriceFromTitle(item.titulo),
            custoCompra: item.custoCompra,
            impostoPct: item.impostoPct,
            fullAtivo: item.fullAtivo,
            matchedInCatalog: item.matchedInCatalog,
            channelSignals: {
              mercadolivre: mlSig,
              shopee: shSig,
              magalu: mgSig,
            },
          });

          const intensidadeLive = Math.min(
            98,
            Math.max(
              40,
              Math.round(
                Math.max(
                  rawFit.scores.mercadolivre,
                  rawFit.scores.shopee,
                  rawFit.scores.magalu
                ) *
                  0.85 +
                  Math.min(12, allPrices.length)
              )
            )
          );

          liveByQuery.set(qKey, {
            precoMercadoMedio,
            precoMercadoOrigem: precoMercadoMedio > 0 ? 'leitura_direta' : 'estimativa',
            fontesMercado,
            intensidadeLive,
            channelSignals: rawFit.scores,
          });
        } catch {
          // Mantém fluxo com fallback estrutural + Gemini
        }
      })
    );
  }

  const getLookupForItem = (item: (typeof cleanItems)[number]): LiveMarketLookupResult | undefined => {
    const shortQ = item.titulo
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 5)
      .join(' ')
      .toLowerCase();
    return liveByQuery.get(shortQ);
  };

  const ai = getServerGeminiClient();
  const overrides: InventoryThermometerOverride[] = [];

  if (ai) {
    for (let offset = 0; offset < cleanItems.length; offset += 15) {
      const batch = cleanItems.slice(offset, offset + 15);
      const listText = batch
        .map((it, i) => {
          const live = getLookupForItem(it);
          const marketTxt =
            live && live.precoMercadoMedio > 0
              ? `MédiaRealBR=R$${live.precoMercadoMedio.toFixed(2)} (${live.fontesMercado.join('+')})`
              : 'MédiaRealBR=estimar';
          const scoreTxt = live
            ? `Sinais3Canais(ML=${live.channelSignals.mercadolivre},Shopee=${live.channelSignals.shopee},Magalu=${live.channelSignals.magalu})`
            : 'calibrar ML/Shopee/Magalu';
          return `${offset + i + 1}. SKU="${it.sku}" | Título="${it.titulo}" | Categoria=${it.categoria} | Custo=R$${it.custoCompra.toFixed(2)} | Peso=${it.pesoKg}kg | Estoque=${it.estoqueAtual}un | ${marketTxt} | ${scoreTxt}`;
        })
        .join('\n');

      const prompt = `
Analise INDIVIDUALMENTE cada um dos produtos abaixo nos 3 principais marketplaces brasileiros (Mercado Livre BR, Shopee BR e Magalu BR):
${listText}

REGRAS ESTRITAS (LEIA COM ATENÇÃO):
1. É TERMINANTEMENTE PROIBIDO inventar preço padrão R$ 89,90 ou repetir o mesmo texto entre SKUs! Estime o preço real de mercado no Brasil para cada SKU específico quando MédiaRealBR="estimar", ou respeite MédiaRealBR quando informada.
2. Avalie a intensidade real de demanda nas 3 plataformas ("scoresPorCanal": { "mercadolivre": 0..98, "shopee": 0..98, "magalu": 0..98 }) SEM empurrar todos os itens para Shopee Ads:
   - Mercado Livre Ads vence em buscas de alta intenção, produtos técnicos/veterinários/pet/eletrônicos de ticket médio/alto (R$ 80+) e envio Full.
   - Shopee Ads vence em itens de entrada/descoberta/kits leves (< R$ 79 e peso <= 2kg).
   - Magalu Ads vence em itens volumosos/pesados (3.5kg+) ou ticket alto (R$ 140+) com frete vantajoso no Magalu Entregas.
   - Use "Otimizar Oferta Antes" APENAS se o custo informado inviabilizar margem líquida positiva.
3. Para cada item, retorne JSON com:
- "skuOrTitle": exatamente o SKU informado (ex: "${batch[0]?.sku || batch[0]?.titulo}")
- "precoMercadoMedio": número realista em R$ no varejo BR atual (nunca 89.90 genérico)
- "intensidadeBusca": número inteiro de 30 a 98
- "scoresPorCanal": { "mercadolivre": number, "shopee": number, "magalu": number }
- "canalSugerido": exatamente um de ["Mercado Livre Ads", "Shopee Ads", "Magalu Ads", "Otimizar Oferta Antes"]
- "motivoBusca": texto EXCLUSIVO deste SKU citando canal líder, tipo de campanha, preço/margem e peso real
- "ideiasInovacao": array com 2 ações EXCLUSIVAS e concretas para ESTE produto exato

Responda EXCLUSIVAMENTE com um array JSON válido (pt-BR) contendo ${batch.length} objetos.
`.trim();

      try {
        const { response } = await generateGeminiContentWithCascade(ai, {
          contents: prompt,
          systemInstruction: BRAZIL_AI_SYSTEM_INSTRUCTION,
        });
        const parsedArr = extractJsonArrayFromText(response.text || '');
        for (const entry of parsedArr) {
          if (!entry || typeof entry !== 'object') continue;
          const obj = entry as Record<string, unknown>;
          const skuOrTitle = String(obj.skuOrTitle || '').trim();
          if (!skuOrTitle) continue;
          const rawCanal = String(obj.canalSugerido || '').trim();
          const canalSugerido: AdsBoostChannel | undefined =
            rawCanal === 'Mercado Livre Ads' ||
            rawCanal === 'Shopee Ads' ||
            rawCanal === 'Magalu Ads' ||
            rawCanal === 'Otimizar Oferta Antes'
              ? rawCanal
              : undefined;
          const ideias = Array.isArray(obj.ideiasInovacao)
            ? obj.ideiasInovacao
                .map((s) => String(s || '').trim())
                .filter(Boolean)
                .slice(0, 3)
            : undefined;
          const rawScores =
            obj.scoresPorCanal && typeof obj.scoresPorCanal === 'object'
              ? (obj.scoresPorCanal as Record<string, unknown>)
              : null;
          const scoresPorCanal = rawScores
            ? {
                mercadolivre: Math.max(
                  18,
                  Math.min(98, Math.round(parseNumeroBR(rawScores.mercadolivre, 62)))
                ),
                shopee: Math.max(
                  18,
                  Math.min(98, Math.round(parseNumeroBR(rawScores.shopee, 58)))
                ),
                magalu: Math.max(
                  18,
                  Math.min(98, Math.round(parseNumeroBR(rawScores.magalu, 54)))
                ),
              }
            : undefined;
          const aiMarketPrice = Math.max(0, parseNumeroBR(obj.precoMercadoMedio, 0));
          overrides.push({
            skuOrTitle,
            intensidadeBusca: Math.max(
              25,
              Math.min(98, Math.round(parseNumeroBR(obj.intensidadeBusca, 68)))
            ),
            precoMercadoMedio: aiMarketPrice > 0 ? Number(aiMarketPrice.toFixed(2)) : undefined,
            precoMercadoOrigem: 'estimativa',
            scoresPorCanal,
            canalSugerido,
            motivoBusca: String(obj.motivoBusca || '').trim() || undefined,
            ideiasInovacao: ideias,
          });
        }
      } catch {
        // Segue com fallback individualizado abaixo
      }
    }
  }

  const usedReasons = new Set<string>();
  const usedFirstIdeas = new Set<string>();

  const buildUniqueReasonForSku = (
    it: (typeof cleanItems)[number],
    canal: AdsBoostChannel,
    refPrice: number,
    scores: { mercadolivre: number; shopee: number; magalu: number }
  ): string => {
    const shortTitle = it.titulo.split(/\s+/).slice(0, 4).join(' ');
    const scoreTag = `(Demanda 3 canais: ML ${scores.mercadolivre} · Shopee ${scores.shopee} · Magalu ${scores.magalu})`;
    if (canal === 'Otimizar Oferta Antes') {
      return `"${shortTitle}" (${it.sku}) opera a R$ ${refPrice.toFixed(2)} com margem apertada frente ao custo de R$ ${it.custoCompra.toFixed(2)}. Reajuste preço ou monte kit antes de investir em Ads. ${scoreTag}`;
    }
    if (canal === 'Shopee Ads') {
      return `Ative Shopee Ads (Busca + Cupom de Descoberta) para "${shortTitle}" (${it.sku}): ticket R$ ${refPrice.toFixed(2)} e ${it.pesoKg}kg favorecem conversão rápida das ${it.estoqueAtual} un. ${scoreTag}`;
    }
    if (canal === 'Magalu Ads') {
      return `Use Magalu Ads (Vitrine Patrocinada + Magalu Entregas) em "${shortTitle}" (${it.sku}): frete competitivo para ${it.pesoKg}kg a R$ ${refPrice.toFixed(2)} protege sua margem em ${it.categoria}. ${scoreTag}`;
    }
    return `Rode Mercado Livre Product Ads (Busca Exata + Full) para "${shortTitle}" (${it.sku}): ticket de R$ ${refPrice.toFixed(2)} em ${it.categoria} maximiza intenção de compra com ${it.estoqueAtual} un. ${scoreTag}`;
  };

  const buildUniqueIdeasForSku = (
    it: (typeof cleanItems)[number],
    refPrice: number
  ): string[] => {
    const shortTitle = it.titulo.split(/\s+/).slice(0, 4).join(' ');
    const kitCount = refPrice < 45 ? 3 : 2;
    return [
      `Monte Kit c/ ${kitCount}x de "${shortTitle}" (${it.sku}) na faixa de R$ ${(refPrice * kitCount * 0.93).toFixed(2)} para diluir taxa fixa e ganhar destaque de frete grátis.`,
      `Crie variação exclusiva de embalagem/brinde para "${shortTitle}" (${it.pesoKg}kg) destacando rendimento e garantia com Nota Fiscal para dominar a Buy Box em ${it.categoria}.`,
    ];
  };

  for (const it of cleanItems) {
    const key = it.sku || it.titulo;
    const live = getLookupForItem(it);
    let existing = overrides.find(
      (o) =>
        o.skuOrTitle.toLowerCase() === key.toLowerCase() ||
        o.skuOrTitle.toLowerCase() === it.titulo.toLowerCase()
    );

    const effectiveMarketPrice =
      live && live.precoMercadoMedio > 0
        ? live.precoMercadoMedio
        : existing?.precoMercadoMedio && existing.precoMercadoMedio > 0
          ? existing.precoMercadoMedio
          : it.precoReferencia > 0
            ? it.precoReferencia
            : it.custoCompra > 0
              ? Number((it.custoCompra * 1.95).toFixed(2))
              : estimateBrazilFallbackPriceFromTitle(it.titulo);

    const blendedSignals = live?.channelSignals ?? existing?.scoresPorCanal;
    const multiFit = evaluateMultiChannelAdsFit({
      titulo: it.titulo,
      categoria: it.categoria,
      pesoKg: it.pesoKg,
      precoReferencia: effectiveMarketPrice,
      custoCompra: it.custoCompra,
      impostoPct: it.impostoPct,
      fullAtivo: it.fullAtivo,
      matchedInCatalog: it.matchedInCatalog,
      channelSignals: blendedSignals,
    });

    const econCheck = estimateCompetitorCategoryAndEconomics({
      titulo: it.titulo,
      preco: effectiveMarketPrice,
      marketplace:
        multiFit.winner === 'Shopee Ads'
          ? 'Shopee'
          : multiFit.winner === 'Magalu Ads'
            ? 'Magalu'
            : 'Mercado Livre',
      full: it.fullAtivo,
      catalogo: true,
      custoUnitarioOverride: it.custoCompra > 0 ? it.custoCompra : undefined,
      impostoPctOverride: it.impostoPct,
      pesoKgOverride: it.pesoKg,
    });

    const finalCanal: AdsBoostChannel =
      it.custoCompra > 0 && econCheck.margemLiquidaEstimadaPct < 4
        ? 'Otimizar Oferta Antes'
        : existing?.canalSugerido &&
            existing.canalSugerido !== 'Otimizar Oferta Antes' &&
            !(live && live.channelSignals)
          ? existing.canalSugerido
          : multiFit.winner;

    const finalScores = live?.channelSignals ?? multiFit.scores;
    const finalOrigin: DataOriginType =
      live && live.precoMercadoMedio > 0 ? 'leitura_direta' : 'estimativa';

    if (!existing) {
      existing = {
        skuOrTitle: key,
        intensidadeBusca:
          live?.intensidadeLive ??
          Math.max(
            38,
            Math.min(
              96,
              Math.round(
                Math.max(finalScores.mercadolivre, finalScores.shopee, finalScores.magalu) *
                  0.85 +
                  (it.estoqueAtual >= 15 ? 8 : 0)
              )
            )
          ),
        precoMercadoMedio: Number(effectiveMarketPrice.toFixed(2)),
        precoMercadoOrigem: finalOrigin,
        fontesMercado: live?.fontesMercado,
        scoresPorCanal: finalScores,
        canalSugerido: finalCanal,
        motivoBusca: buildUniqueReasonForSku(it, finalCanal, effectiveMarketPrice, finalScores),
        ideiasInovacao: buildUniqueIdeasForSku(it, effectiveMarketPrice),
      };
      overrides.push(existing);
    } else {
      existing.precoMercadoMedio = Number(effectiveMarketPrice.toFixed(2));
      existing.precoMercadoOrigem = finalOrigin;
      if (live?.fontesMercado && live.fontesMercado.length > 0) {
        existing.fontesMercado = live.fontesMercado;
      }
      existing.scoresPorCanal = finalScores;
      existing.canalSugerido = finalCanal;
      if (live?.intensidadeLive) {
        existing.intensidadeBusca = Math.round(
          live.intensidadeLive * 0.7 + existing.intensidadeBusca * 0.3
        );
      }
    }

    const normReason = (existing.motivoBusca || '').trim().toLowerCase();
    if (!normReason || usedReasons.has(normReason)) {
      existing.motivoBusca = buildUniqueReasonForSku(
        it,
        finalCanal,
        effectiveMarketPrice,
        finalScores
      );
    }
    usedReasons.add((existing.motivoBusca || '').trim().toLowerCase());

    const firstIdea = (existing.ideiasInovacao?.[0] || '').trim().toLowerCase();
    if (!firstIdea || usedFirstIdeas.has(firstIdea)) {
      existing.ideiasInovacao = buildUniqueIdeasForSku(it, effectiveMarketPrice);
    }
    usedFirstIdeas.add((existing.ideiasInovacao?.[0] || '').trim().toLowerCase());
  }

  res.status(200).json({
    ok: true,
    overrides,
    refreshedAtBr: getBrasiliaDateParts().dateTimeBr,
  });
}

async function handleHelpMePrice(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const body = (req.body || {}) as {
    produto?: unknown;
    custoCompra?: unknown;
    pesoKg?: unknown;
    impostoPct?: unknown;
    margemAlvoPct?: unknown;
  };
  const produto = typeof body.produto === 'string' ? body.produto.trim() : '';
  const custoCompra = parseSheetNum(body.custoCompra, 0);
  const pesoKg = parseSheetNum(body.pesoKg, 0);
  const impostoPct = parseSheetNum(body.impostoPct, 6);
  const margemAlvoPct = parseSheetNum(body.margemAlvoPct, 15);

  if (produto.length < 2) {
    res.status(400).json({ error: 'Informe o nome do produto para pesquisar e precificar.' });
    return;
  }
  if (custoCompra <= 0) {
    res.status(400).json({ error: 'Informe um Custo de Compra maior que R$ 0,00.' });
    return;
  }

  const radarRes = await executeBrazilRadarQuery(produto, 'todos', true);
  const validPrices = radarRes.items
    .map((it) => it.preco)
    .filter((p) => Number.isFinite(p) && p > 0)
    .sort((a, b) => a - b);

  const precoMinMercado = validPrices[0] || Number((custoCompra * 1.85).toFixed(2));
  const precoMaxMercado =
    validPrices[validPrices.length - 1] || Number((custoCompra * 2.75).toFixed(2));
  const precoMedioMercado =
    validPrices.length > 0
      ? Number(
          (validPrices.reduce((a, b) => a + b, 0) / validPrices.length).toFixed(2)
        )
      : Number((custoCompra * 2.2).toFixed(2));

  const advice = calculateMultiPlatformPricingAdvice({
    produto,
    custoCompra,
    pesoKg,
    impostoPct,
    margemAlvoPct,
    precoMinMercado,
    precoMedioMercado,
    precoMaxMercado,
  });

  let recomendacaoEstrategica = `Com custo de R$ ${advice.custoCompra.toFixed(2)} e peso de ${advice.pesoKg}kg, a melhor relação entre competitividade e margem no Brasil está em ${advice.melhorCanal}.`;
  const ai = getServerGeminiClient();
  if (ai) {
    try {
      const summaryLines = advice.channels
        .map(
          (c) =>
            `${c.canal}: Preço R$ ${c.precoAdequadoVenda.toFixed(2)}, Lucro R$ ${c.lucroLiquidoEstimado.toFixed(2)} (${c.margemLiquidaPct.toFixed(1)}%), Frete R$ ${c.custoEnvioEstimado.toFixed(2)}`
        )
        .join(' | ');
      const prompt = `
Produto: "${advice.produto}" (${advice.categoria}, ${advice.pesoKg}kg, custo R$ ${advice.custoCompra.toFixed(2)}).
Faixa real no Brasil: Mín R$ ${advice.precoMinMercado.toFixed(2)}, Média R$ ${advice.precoMedioMercado.toFixed(2)}, Máx R$ ${advice.precoMaxMercado.toFixed(2)}.
Simulação por canal: ${summaryLines}.
Canal vencedor: ${advice.melhorCanal}.

Escreva uma recomendação prática de 2 a 3 frases em português do Brasil (pt-BR) explicando qual preço publicar, se vale montar kit/combo e como proteger a margem contra frete ou comissão. Sem markdown.
`.trim();
      const { response } = await generateGeminiContentWithCascade(ai, {
        contents: prompt,
        systemInstruction: BRAZIL_AI_SYSTEM_INSTRUCTION,
      });
      const txt = String(response.text || '').trim();
      if (txt.length >= 25) {
        recomendacaoEstrategica = txt;
      }
    } catch {
      // Mantém recomendação matemática clara
    }
  }

  res.status(200).json({
    ok: true,
    advice,
    recomendacaoEstrategica,
    amostrasMercado: radarRes.items.slice(0, 8),
    sourcesUsed: radarRes.sourcesUsed,
    origemDados: radarRes.origemDados,
    groundingUrls: radarRes.groundingUrls,
  });
}

async function scrapeMercadoLivreTendenciasHtml(): Promise<string[]> {
  const url = 'https://tendencias.mercadolivre.com.br/';
  if (!isAllowedBrazilMarketplaceUrl(url)) return [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(url, {
      method: 'GET',
      headers: {
        ...BROWSER_SCRAPE_HEADERS,
        Referer: 'https://www.mercadolivre.com.br/',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok || !isAllowedBrazilMarketplaceUrl(resp.url || url)) return [];
    const html = await resp.text();
    const matches = [
      ...html.matchAll(/class="[^"]*(?:trends-keyword|ui-trends|andes-card__title)[^"]*"[^>]*>([\s\S]*?)<\/(?:a|h\d|span|div)>/gi),
    ];
    const terms: string[] = [];
    for (const m of matches) {
      const clean = String(m[1] || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (clean.length >= 3 && clean.length <= 70 && !terms.includes(clean)) {
        terms.push(clean);
      }
      if (terms.length >= 20) break;
    }
    return terms;
  } catch {
    return [];
  }
}

async function handleMarketTrendsBr(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const body = (req.body || {}) as {
    platform?: unknown;
    category?: unknown;
    customQuery?: unknown;
  };
  const platform = parseRadarPlatform(body.platform);
  const categoryRaw =
    typeof body.category === 'string' ? body.category.trim() : '';
  const category =
    categoryRaw || BR_TREND_CATEGORIES[0];
  const customQuery =
    typeof body.customQuery === 'string' ? body.customQuery.trim() : '';

  const tabMeta =
    RADAR_PLATFORM_TABS.find((t) => t.id === platform) || RADAR_PLATFORM_TABS[0];

  const searchSeed =
    customQuery.length >= 2
      ? customQuery
      : category === 'Todas as Categorias'
        ? 'mais vendidos brasil'
        : category.split('&')[0].trim();

  const [mlTrendsTerms, radarRes] = await Promise.all([
    scrapeMercadoLivreTendenciasHtml(),
    executeBrazilRadarQuery(searchSeed, platform, true),
  ]);

  const { dateTimeBr } = getBrasiliaDateParts();
  const sourcesUsed = [
    ...(mlTrendsTerms.length > 0 ? ['tendencias.mercadolivre.com.br'] : []),
    ...radarRes.sourcesUsed,
  ];

  const verifiedScrapedUrls = radarRes.items
    .filter((it) => !/Gemini|Inteligência|Calibração/i.test(it.fonte || ''))
    .map((it) => it.url)
    .filter(Boolean);

  const ai = getServerGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Chave GEMINI_API_KEY não configurada no servidor para consultar tendências de mercado.',
    });
    return;
  }

  const liveContext = [
    mlTrendsTerms.length > 0
      ? `Termos extraídos de tendencias.mercadolivre.com.br: ${mlTrendsTerms.slice(0, 12).join(', ')}`
      : '',
    radarRes.items.length > 0
      ? `Produtos reais coletados no Brasil (${tabMeta.shortLabel}): ${radarRes.items
          .slice(0, 10)
          .map((it) => `"${it.titulo}" (R$ ${it.preco.toFixed(2)}, ${it.marketplace})`)
          .join(' | ')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const prompt = `
Você é o motor de inteligência de tendências dos marketplaces brasileiros (inspirado em tendencias.mercadolivre.com.br, Shopee Tendências BR e Magalu BR).
Plataforma selecionada: ${tabMeta.label} (${tabMeta.domainLabel})
Categoria: ${category}
${customQuery ? `Foco / Subnicho solicitado pelo usuário: "${customQuery}"` : ''}
${liveContext ? `\nSINAIS REAIS COLETADOS AGORA (.com.br):\n${liveContext}` : ''}

TAREFA OBRIGATÓRIA (100% pt-BR, moeda R$, somente domínios .com.br):
PROIBIDO inventar IDs numéricos de URL (como MLB-123456789) ou links fictícios de produtos. O servidor gerará automaticamente os links oficiais de busca para cada termo.
Retorne EXCLUSIVAMENTE um objeto JSON válido com:
{
  "resumoTendenciaBr": "Síntese objetiva de 2 frases sobre o comportamento atual dos compradores brasileiros nessa categoria e plataforma.",
  "termosEmAlta": [
    {
      "termo": "Termo específico buscado no Brasil",
      "crescimentoPct": 145,
      "marketplaceDominante": "Mercado Livre" | "Shopee" | "Magalu",
      "ticketMedioBrl": 119.90,
      "faixaPrecoBrl": "R$ 89,90 a R$ 159,90",
      "motivoAlta": "Por que esse termo está subindo no Brasil agora"
    }
  ],
  "maisBuscadosSemana": [
    {
      "termo": "Termo de altíssimo volume semanal no Brasil",
      "intensidadeBusca": 95,
      "marketplace": "Mercado Livre" | "Shopee" | "Magalu",
      "ticketMedioBrl": 99.90,
      "pctFullCatalogo": 72
    }
  ],
  "oportunidadesBaixaConcorrencia": [
    {
      "termo": "Nicho ou variação com demanda crescente e poucos vendedores profissionais",
      "categoria": "${category}",
      "scoreOportunidade": 88,
      "marketplaceSugerido": "Mercado Livre" | "Shopee" | "Magalu",
      "ticketMedioBrl": 139.90,
      "margemEstimadaPct": 23.5,
      "lacunaCompetitiva": "Qual falha dos vendedores atuais permite entrar e ranquear rápido"
    }
  ]
}
Inclua 6 itens em "termosEmAlta", 6 em "maisBuscadosSemana" e 5 em "oportunidadesBaixaConcorrencia".
`.trim();

  try {
    const { response, modelUsed } = await generateGeminiContentWithCascade(ai, {
      contents: prompt,
      systemInstruction: BRAZIL_AI_SYSTEM_INSTRUCTION,
    });
    const parsed = extractJsonObjectFromText(response.text || '');
    if (!parsed) {
      res.status(502).json({
        error:
          'A IA não retornou dados estruturados válidos para as tendências de mercado. Tente novamente.',
      });
      return;
    }
    const report = normalizeMarketTrendsReport(parsed, {
      platform,
      category,
      refreshedAtBr: dateTimeBr,
      sourcesUsed: Array.from(new Set([...sourcesUsed, `Gemini BR (${modelUsed})`])),
      verifiedUrls: verifiedScrapedUrls,
    });
    if (report.termosEmAlta.length === 0) {
      res.status(502).json({
        error:
          'Nenhum termo de tendência retornado para este filtro. Tente ajustar a busca.',
      });
      return;
    }
    res.status(200).json({ ok: true, report });
  } catch (err) {
    res.status(502).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao consultar tendências dos marketplaces brasileiros.',
    });
  }
}

function mapMarketSweepRowsForUser(
  varreduraRows: Array<Record<string, string>>,
  usuario: string
): MarketSweepSummaryRow[] {
  const userNorm = usuario.trim().toLowerCase();
  return varreduraRows
    .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
    .map((r) => ({
      sheetRow: Number(r.__sheetRow) || undefined,
      usuario: String(r.Usuario || usuario).trim(),
      dataHora: String(r.Data_Hora || '').trim(),
      termoOuGrupo: String(r.Termo_ou_Grupo || '').trim(),
      marketplace: String(r.Marketplace || '').trim(),
      precoMin: Number(parseSheetNum(r.Preco_Min, 0).toFixed(2)),
      precoMed: Number(parseSheetNum(r.Preco_Med, 0).toFixed(2)),
      precoMax: Number(parseSheetNum(r.Preco_Max, 0).toFixed(2)),
      totalAnunciosAnalisados: Math.max(
        0,
        Math.round(parseSheetNum(r.Total_Anuncios_Analisados, 0))
      ),
      qtdLojasCatalogo: Math.max(
        0,
        Math.round(parseSheetNum(r.Qtd_Lojas_Catalogo, 0))
      ),
      pctCatalogo: Number(parseSheetNum(r.Pct_Catalogo, 0).toFixed(1)),
      lojasPrecoMin: String(r.Lojas_Preco_Min || '').trim() || '—',
      lojasPrecoMed: String(r.Lojas_Preco_Med || '').trim() || '—',
      lojasPrecoMax: String(r.Lojas_Preco_Max || '').trim() || '—',
      campeaoGeralJson: String(r.Campeao_Geral_JSON || '{}').trim(),
    }));
}

async function handleGetConsultantHistory(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);

    const [
      chatRows,
      configRows,
      historyRows,
      catalogoRows,
      varreduraRows,
      estoqueRows,
    ] = await Promise.all([
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_CHAT_HISTORICO,
        HEADERS_CHAT_HISTORICO
      ),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CONFIGURACAO),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_HISTORICO_HORA),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CATALOGO_LOJAS),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_VARREDURA_MERCADO,
        HEADERS_VARREDURA_MERCADO
      ),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        HEADERS_ESTOQUE_CUSTOS
      ),
    ]);

    const messages: ChatHistoryMessage[] = parseChatHistoryRows(
      chatRows,
      user.usuario,
      50
    );
    const { listings, storeCompetitors, catalogAudits } =
      buildUserWorkspaceModels({
        usuario: user.usuario,
        configRows,
        historyRows,
        catalogoRows,
      });
    const marketSweeps = mapMarketSweepRowsForUser(varreduraRows, user.usuario);
    const inventoryItems = mapInventorySheetRowsForUser(
      estoqueRows,
      user.usuario
    );
    const { contextMeta } = buildConsultantOperationContextSummary({
      usuario: user.usuario,
      listings,
      storeCompetitors,
      catalogAudits,
      marketSweeps,
      inventoryItems,
    });

    res.status(200).json({
      ok: true,
      messages,
      contextMeta,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao carregar histórico privado da aba Chat_Historico.',
    });
  }
}

async function handleClearConsultantHistory(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const chatRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CHAT_HISTORICO,
      HEADERS_CHAT_HISTORICO
    );

    const userNorm = user.usuario.trim().toLowerCase();
    const rowsToDelete = chatRows
      .filter(
        (r) =>
          String(r.Usuario || '').trim().toLowerCase() === userNorm &&
          Number(r.__sheetRow) >= 2
      )
      .map((r) => Number(r.__sheetRow));

    const deletedCount = await deleteSheetRowsDescending(
      accessToken,
      spreadsheetId,
      TAB_CHAT_HISTORICO,
      rowsToDelete
    );

    res.status(200).json({
      ok: true,
      deletedCount,
      messages: [],
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Falha ao limpar o histórico de mensagens na aba Chat_Historico.',
    });
  }
}

async function handleConsultantChat(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as { message?: unknown };
  const cleanMessage =
    typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '';
  if (cleanMessage.length < 2) {
    res.status(400).json({
      error: 'Digite uma pergunta ou escolha um dos atalhos estratégicos.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);

    const [
      chatRows,
      configRows,
      historyRows,
      catalogoRows,
      varreduraRows,
      estoqueRows,
    ] = await Promise.all([
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_CHAT_HISTORICO,
        HEADERS_CHAT_HISTORICO
      ),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CONFIGURACAO),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_HISTORICO_HORA),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_CATALOGO_LOJAS),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_VARREDURA_MERCADO,
        HEADERS_VARREDURA_MERCADO
      ),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        HEADERS_ESTOQUE_CUSTOS
      ),
    ]);

    const { listings, storeCompetitors, catalogAudits } =
      buildUserWorkspaceModels({
        usuario: user.usuario,
        configRows,
        historyRows,
        catalogoRows,
      });
    const marketSweeps = mapMarketSweepRowsForUser(varreduraRows, user.usuario);
    const inventoryItems = mapInventorySheetRowsForUser(
      estoqueRows,
      user.usuario
    );
    const previousMessages = parseChatHistoryRows(chatRows, user.usuario, 50);

    const { summaryText, contextMeta } = buildConsultantOperationContextSummary({
      usuario: user.usuario,
      listings,
      storeCompetitors,
      catalogAudits,
      marketSweeps,
      inventoryItems,
    });

    const recentTurnsText =
      previousMessages.length > 0
        ? previousMessages
            .slice(-12)
            .map(
              (m) =>
                `${m.autor === 'Usuario' ? `Usuário (${user.usuario})` : 'Consultor Mestre'}: ${m.mensagem.slice(0, 600)}`
            )
            .join('\n')
        : 'Nenhuma mensagem anterior registrada nesta conta.';

    const { dateTimeBr: userQuestionTimeBr } = getBrasiliaDateParts();
    const consultantPrompt = `
DADOS REAIS ATUAIS DA PLANILHA DO USUÁRIO LOGADO (${user.usuario}):
${summaryText}

HISTÓRICO RECENTE DA CONVERSA PRIVADA (${user.usuario}):
${recentTurnsText}

NOVA PERGUNTA DO USUÁRIO (${user.usuario}):
"${cleanMessage}"

DIRETRIZES DA RESPOSTA (100% PT-BR, MOEDA R$, MARKETPLACES BRASIL):
1. Foque exclusivamente no mercado brasileiro (Mercado Livre Brasil, Shopee Brasil e Magalu) e use valores concretos em Reais (R$).
2. Baseie seus cálculos, diagnósticos e recomendações nos números reais acima (anúncios, custos, margens, concorrentes, varreduras, catálogos e Estoque_Custos). Cite nomes/SKUs reais presentes na planilha sempre que houver dados.
3. Se faltar algum dado específico na planilha (ex: custo de compra zerado ou nenhum concorrente cadastrado), avise de forma clara e mostre o passo prático dentro da plataforma para preencher.
4. Estruture a resposta de forma objetiva e acionável com tópicos simples (•) e negrito **destacado** nos números-chave (lucro líquido em R$, margem %, ACOS teto, ROAS objetivo, preço sugerido). Não retorne HTML bruto.
`.trim();

    let aiReplyText = '';
    let modelUsed = PRIMARY_GEMINI_MODEL;
    let origemDados: DataOriginType = 'estimativa';

    const ai = getServerGeminiClient();
    if (ai) {
      try {
        const result = await generateGeminiContentWithCascade(ai, {
          contents: consultantPrompt,
          systemInstruction: `${BRAZIL_AI_SYSTEM_INSTRUCTION} Você também atua como Consultor Sênior de E-Commerce Brasileiro especialista em lucratividade líquida (R$), Buy Box/Catálogo, envio FULL, Shopee Ads, Mercado Livre Ads e Magalu Ads.`,
        });
        const rawText = String(result.response.text || '').trim();
        if (rawText.length >= 10) {
          aiReplyText = rawText.slice(0, 12000);
          modelUsed = result.modelUsed;
          origemDados = 'estimativa';
        }
      } catch {
        aiReplyText = '';
      }
    }

    if (!aiReplyText) {
      aiReplyText = buildConsultantFallbackReply({
        question: cleanMessage,
        usuario: user.usuario,
        listings,
        storeCompetitors,
        inventoryItems,
        marketSweeps,
      });
      modelUsed = 'Leitura Direta Planilha BR';
      origemDados = 'leitura_direta';
    }

    const { dateTimeBr: assistantReplyTimeBr } = getBrasiliaDateParts();
    await appendSheetRows(accessToken, spreadsheetId, TAB_CHAT_HISTORICO, [
      [user.usuario, userQuestionTimeBr, 'Usuario', cleanMessage],
      [user.usuario, assistantReplyTimeBr, 'IA', aiReplyText],
    ]);

    const updatedChatRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CHAT_HISTORICO,
      HEADERS_CHAT_HISTORICO
    );
    const messages = parseChatHistoryRows(updatedChatRows, user.usuario, 50);

    const lastAssistant = [...messages]
      .reverse()
      .find((m) => m.autor === 'IA');
    const lastUser = [...messages]
      .reverse()
      .find((m) => m.autor === 'Usuario');

    res.status(200).json({
      ok: true,
      messages: messages.map((m, idx) =>
        idx === messages.length - 1 && m.autor === 'IA'
          ? { ...m, modelUsed, origemDados }
          : m
      ),
      userMessage: lastUser || {
        id: `usr-${Date.now()}`,
        usuario: user.usuario,
        dataHora: userQuestionTimeBr,
        autor: 'Usuario',
        mensagem: cleanMessage,
      },
      assistantMessage: lastAssistant
        ? { ...lastAssistant, modelUsed, origemDados }
        : {
            id: `ia-${Date.now()}`,
            usuario: user.usuario,
            dataHora: assistantReplyTimeBr,
            autor: 'IA',
            mensagem: aiReplyText,
            modelUsed,
            origemDados,
          },
      contextMeta: contextMeta satisfies ConsultantContextMeta,
      modelUsed,
      origemDados,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao processar consulta e salvar na aba Chat_Historico.',
    });
  }
}

interface ConnectedAccountRecord {
  id: string;
  contaId: string;
  sheetRow?: number;
  usuario: string;
  nomeConta: string;
  marketplace: string;
  sellerId: string;
  status: string;
  atualizadoEmBr?: string;
  modoConexao?: string;
  ultimaSincronizacao?: string;
  qtdAnuncios?: number;
}

const FORBIDDEN_ACCOUNT_SECRET_KEY =
  /^(token|access_?token|refresh_?token|senha|password|secret|client_?secret|cookie|cookies|api_?key|authorization)$/i;

function payloadContainsForbiddenAccountSecrets(
  body: Record<string, unknown>
): boolean {
  for (const [key, val] of Object.entries(body)) {
    if (FORBIDDEN_ACCOUNT_SECRET_KEY.test(key.trim())) {
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        return true;
      }
    }
  }
  return false;
}

function sanitizeContaIdInput(raw: unknown, fallbackSeed = ''): string {
  const base = String(raw ?? fallbackSeed ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  return base;
}

function mapConnectedAccountsForUser(
  sheetRows: Array<Record<string, string>>,
  usuario: string,
  options?: { includeInactive?: boolean }
): ConnectedAccountRecord[] {
  const userNorm = usuario.trim().toLowerCase();
  const seen = new Set<string>();
  const accounts: ConnectedAccountRecord[] = [];

  for (let idx = 0; idx < sheetRows.length; idx += 1) {
    const r = sheetRows[idx];
    const rowUser = String(r.Usuario || r.usuario || '').trim().toLowerCase();
    if (rowUser !== userNorm) continue;

    const ativoVal = String(r.Ativo || '').trim().toLowerCase();
    const statusVal = String(r.Status || r.status || '').trim();
    const statusLower = statusVal.toLowerCase();
    const isInactive =
      ativoVal === 'não' ||
      ativoVal === 'nao' ||
      ativoVal === 'false' ||
      ativoVal === '0' ||
      statusLower === 'inativo' ||
      statusLower === 'desconectado' ||
      statusLower === 'revogado';

    if (!options?.includeInactive && isInactive) {
      continue;
    }

    const sellerId = String(
      r.Seller_ID ||
        r.Cust_Id ||
        r.CustId ||
        r.ID_Loja ||
        r.ID_Conta ||
        r.Conta_ID ||
        r.ID ||
        ''
    ).trim();

    const explicitContaId = String(
      r.Conta_ID || r.ID_Conta || r.ID_Loja || r.Seller_ID || ''
    ).trim();

    const nomeConta = String(
      r.Nome_Conta ||
        r.Nome_da_Conta ||
        r.Conta ||
        r.Nome_Loja ||
        r.Nome_da_Loja ||
        r.Loja ||
        r.Apelido ||
        r.Nickname ||
        r.Nome ||
        r.Nome_Exibicao ||
        r.Seller_Name ||
        explicitContaId ||
        sellerId ||
        ''
    ).trim();

    if (!nomeConta) continue;

    const rawMkt = String(
      r.Marketplace || r.Plataforma || r.Canal || ''
    ).trim();
    const mktLower = `${rawMkt} ${nomeConta}`.toLowerCase();
    const marketplace = mktLower.includes('shopee')
      ? 'Shopee'
      : mktLower.includes('magalu') || mktLower.includes('magazine')
        ? 'Magalu'
        : mktLower.includes('mercado') ||
            mktLower.includes('mlb') ||
            rawMkt.toLowerCase() === 'ml'
          ? 'Mercado Livre'
          : rawMkt || 'Mercado Livre';

    const sheetRowNum = Number(r.__sheetRow);
    const contaId =
      explicitContaId ||
      sanitizeContaIdInput(
        `${marketplace === 'Mercado Livre' ? 'ML' : marketplace.slice(0, 3)}-${nomeConta}`,
        `CONTA-${sheetRowNum || idx + 1}`
      );

    const dedupeKey = `${contaId.toLowerCase()}::${nomeConta.toLowerCase()}::${marketplace.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    accounts.push({
      id: contaId,
      contaId,
      sheetRow:
        Number.isFinite(sheetRowNum) && sheetRowNum >= 2 ? sheetRowNum : undefined,
      usuario: String(r.Usuario || r.usuario || usuario).trim() || usuario,
      nomeConta,
      marketplace,
      sellerId,
      status: statusVal || 'Ativo',
      atualizadoEmBr: String(r.Atualizado_Em || '').trim() || undefined,
      modoConexao:
        String(r.Modo_Conexao || r.Modo || r.Tipo_Conexao || '').trim() ||
        undefined,
      ultimaSincronizacao:
        String(r.Ultima_Sincronizacao || '').trim() || undefined,
      qtdAnuncios:
        Number(r.Qtd_Anuncios) && Number(r.Qtd_Anuncios) > 0
          ? Number(r.Qtd_Anuncios)
          : undefined,
    });
  }

  return accounts;
}

async function handleGetAccounts(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Autenticação obrigatória.' });
    return;
  }
  const includeInactive = req.query.includeInactive === '1';
  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const rows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    const accounts = mapConnectedAccountsForUser(rows, user.usuario, {
      includeInactive,
    });
    res.status(200).json({ ok: true, usuario: user.usuario, accounts });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao carregar Contas_Conectadas.',
    });
  }
}

async function handleCreateAccount(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  if (payloadContainsForbiddenAccountSecrets(body)) {
    res.status(400).json({
      error:
        'Por segurança, Contas_Conectadas armazena apenas metadados — nunca envie tokens ou senhas.',
    });
    return;
  }

  const nomeConta = String(body.nomeConta || body.nome_conta || '').trim();
  if (nomeConta.length < 2) {
    res.status(400).json({
      error: 'Informe o nome da conta conectada (mínimo 2 caracteres).',
    });
    return;
  }

  const rawMkt = String(body.marketplace || 'Mercado Livre').trim();
  const marketplace = normalizeMarketplaceName(rawMkt, '');
  const sellerId = String(body.sellerId || body.seller_id || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 48);
  const contaId =
    sanitizeContaIdInput(
      body.contaId || body.conta_id || body.idConta,
      sellerId
        ? `${marketplace === 'Mercado Livre' ? 'ML' : marketplace.slice(0, 3)}-${sellerId}`
        : `${marketplace === 'Mercado Livre' ? 'ML' : marketplace.slice(0, 3)}-${nomeConta}`
    ) || `CONTA-${Date.now().toString(36).toUpperCase()}`;

  const rawStatus = String(body.status || 'Ativo').trim();
  const status = rawStatus.toLowerCase() === 'inativo' ? 'Inativo' : 'Ativo';
  const nowBr = getBrasiliaDateParts().dateTimeBr;

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const headers = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    const existingAccounts = mapConnectedAccountsForUser(
      existingRows,
      user.usuario,
      { includeInactive: true }
    );
    const duplicate = existingAccounts.find(
      (a) => a.contaId.toLowerCase() === contaId.toLowerCase()
    );
    if (duplicate && duplicate.sheetRow) {
      const updatedValues = alignRecordToHeaders(headers, {
        Usuario: user.usuario,
        Conta_ID: contaId,
        Nome_Conta: nomeConta,
        Marketplace: marketplace,
        Seller_ID: sellerId || duplicate.sellerId,
        Status: status,
        Atualizado_Em: nowBr,
        ID_Conta: contaId,
      });
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_CONTAS_CONECTADAS,
        duplicate.sheetRow,
        updatedValues
      );
    } else {
      const rowValues = alignRecordToHeaders(headers, {
        Usuario: user.usuario,
        Conta_ID: contaId,
        Nome_Conta: nomeConta,
        Marketplace: marketplace,
        Seller_ID: sellerId,
        Status: status,
        Atualizado_Em: nowBr,
        ID_Conta: contaId,
      });
      await appendSheetRows(accessToken, spreadsheetId, TAB_CONTAS_CONECTADAS, [
        rowValues,
      ]);
    }

    const updatedRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    const accounts = mapConnectedAccountsForUser(updatedRows, user.usuario);
    const savedAccount =
      accounts.find((a) => a.contaId.toLowerCase() === contaId.toLowerCase()) ||
      null;
    res.status(duplicate ? 200 : 201).json({
      ok: true,
      account: savedAccount,
      accounts,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao salvar metadados da conta em Contas_Conectadas.',
    });
  }
}

async function handleUpdateAccount(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  if (payloadContainsForbiddenAccountSecrets(body)) {
    res.status(400).json({
      error:
        'Por segurança, Contas_Conectadas armazena apenas metadados — nunca envie tokens ou senhas.',
    });
    return;
  }

  const targetContaId = String(body.contaId || body.conta_id || body.id || '').trim();
  const reqSheetRow = Number(body.sheetRow);
  if (!targetContaId && !(Number.isInteger(reqSheetRow) && reqSheetRow >= 2)) {
    res.status(400).json({
      error: 'Informe contaId ou sheetRow para atualizar a conta conectada.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const headers = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    const rows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    const userAccounts = mapConnectedAccountsForUser(rows, user.usuario, {
      includeInactive: true,
    });
    const matched = userAccounts.find((a) =>
      Number.isInteger(reqSheetRow) && reqSheetRow >= 2
        ? a.sheetRow === reqSheetRow
        : a.contaId.toLowerCase() === targetContaId.toLowerCase()
    );
    if (!matched || !matched.sheetRow) {
      res.status(404).json({
        error: 'Conta não encontrada em Contas_Conectadas para este usuário.',
      });
      return;
    }

    const nomeConta =
      String(body.nomeConta || body.nome_conta || '').trim() || matched.nomeConta;
    const marketplace = body.marketplace
      ? normalizeMarketplaceName(String(body.marketplace), '')
      : matched.marketplace;
    const sellerId =
      body.sellerId !== undefined || body.seller_id !== undefined
        ? String(body.sellerId ?? body.seller_id ?? '')
            .trim()
            .replace(/[^a-zA-Z0-9_-]/g, '')
            .slice(0, 48)
        : matched.sellerId;
    const nextContaId =
      sanitizeContaIdInput(body.newContaId || body.contaId || matched.contaId) ||
      matched.contaId;
    const statusRaw = String(body.status || matched.status || 'Ativo').trim();
    const status = statusRaw.toLowerCase() === 'inativo' ? 'Inativo' : 'Ativo';
    const nowBr = getBrasiliaDateParts().dateTimeBr;

    await updateSheetRowValues(
      accessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      matched.sheetRow,
      alignRecordToHeaders(headers, {
        Usuario: user.usuario,
        Conta_ID: nextContaId,
        Nome_Conta: nomeConta,
        Marketplace: marketplace,
        Seller_ID: sellerId,
        Status: status,
        Atualizado_Em: nowBr,
        ID_Conta: nextContaId,
      })
    );

    const updatedRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    const accounts = mapConnectedAccountsForUser(updatedRows, user.usuario);
    res.status(200).json({
      ok: true,
      account:
        accounts.find((a) => a.contaId.toLowerCase() === nextContaId.toLowerCase()) ||
        null,
      accounts,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao atualizar conta em Contas_Conectadas.',
    });
  }
}

async function handleDeleteAccount(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const targetContaId = String(
    req.params.contaId ||
      body.contaId ||
      body.conta_id ||
      body.id ||
      req.query.contaId ||
      ''
  ).trim();
  const reqSheetRow = Number(body.sheetRow ?? req.query.sheetRow);
  if (!targetContaId && !(Number.isInteger(reqSheetRow) && reqSheetRow >= 2)) {
    res.status(400).json({
      error: 'Informe contaId ou sheetRow para remover a conta.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const rows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    const userAccounts = mapConnectedAccountsForUser(rows, user.usuario, {
      includeInactive: true,
    });
    const matched = userAccounts.find((a) =>
      Number.isInteger(reqSheetRow) && reqSheetRow >= 2
        ? a.sheetRow === reqSheetRow
        : a.contaId.toLowerCase() === targetContaId.toLowerCase()
    );
    if (!matched || !matched.sheetRow) {
      res.status(404).json({
        error: 'Conta não encontrada em Contas_Conectadas para este usuário.',
      });
      return;
    }

    const deletedCount = await deleteSheetRowsDescending(
      accessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      [matched.sheetRow]
    );

    // Apagar o respectivo token cifrado na aba Tokens_OAuth_Cifrados
    const userNorm = user.usuario.trim().toLowerCase();
    const tokenRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_TOKENS_OAUTH_CIFRADOS,
      HEADERS_TOKENS_OAUTH_CIFRADOS
    ).catch(() => []);

    const matchedTokenRows = tokenRows.filter((tr) => {
      const u = String(tr.Usuario || '').trim().toLowerCase();
      if (u !== userNorm) return false;
      const c = String(tr.Conta_ID || '').trim().toLowerCase();
      const s = String(tr.Seller_ID || '').trim().toLowerCase();
      return (
        c === matched.contaId.toLowerCase() ||
        (matched.sellerId && s === matched.sellerId.toLowerCase())
      );
    });

    const tokenSheetRowsToDelete = matchedTokenRows
      .map((tr) => Number(tr.__sheetRow))
      .filter((num) => Number.isInteger(num) && num >= 2);

    if (tokenSheetRowsToDelete.length > 0) {
      await deleteSheetRowsDescending(
        accessToken,
        spreadsheetId,
        TAB_TOKENS_OAUTH_CIFRADOS,
        tokenSheetRowsToDelete
      ).catch((err) => {
        console.warn(
          '[ML Disconnect] Falha ao excluir linhas de token cifrado:',
          err
        );
      });
    }

    // Opcionalmente limpar dados vinculados na aba Catalogo_Lojas se purgeData=1
    const shouldPurgeData =
      String(req.query.purgeData || body.purgeData || '').toLowerCase() ===
        '1' ||
      String(req.query.purgeData || body.purgeData || '').toLowerCase() ===
        'true';

    let purgedCatalogCount = 0;
    if (shouldPurgeData) {
      const catalogRows = await readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS
      ).catch(() => []);

      const catRowsToDelete = catalogRows
        .filter((cr) => {
          const u = String(cr.Usuario || '').trim().toLowerCase();
          if (u !== userNorm) return false;
          const c = String(cr.Conta_ID || '').trim().toLowerCase();
          const n = String(cr.Nome_Loja || '').trim().toLowerCase();
          return (
            c === matched.contaId.toLowerCase() ||
            n === matched.nomeConta.toLowerCase()
          );
        })
        .map((cr) => Number(cr.__sheetRow))
        .filter((num) => Number.isInteger(num) && num >= 2);

      if (catRowsToDelete.length > 0) {
        purgedCatalogCount = await deleteSheetRowsDescending(
          accessToken,
          spreadsheetId,
          TAB_CATALOGO_LOJAS,
          catRowsToDelete
        ).catch(() => 0);
      }
    }

    invalidateUserMlResponseCaches(user.usuario);

    const latestRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    const accounts = mapConnectedAccountsForUser(latestRows, user.usuario);
    res.status(200).json({
      ok: true,
      deletedCount,
      disconnected: true,
      contaId: matched.contaId,
      purgedCatalogCount,
      accounts,
      message: `Conta "${matched.nomeConta}" desconectada com sucesso.`,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao remover conta de Contas_Conectadas.',
    });
  }
}

async function handleMintExtensionToken(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }
  const { token, expiresAt } = signIntegrationToken(user);
  res.status(200).json({
    ok: true,
    usuario: user.usuario,
    token,
    expiresAt,
    scope: 'extensao',
  });
}

async function handleExtensionImport(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Token de integração inválido.' });
    return;
  }

  const rawBody = req.body;
  let rawItems: MlExtensionRawItemInput[] = [];
  let requestedContaId = '';

  if (Array.isArray(rawBody)) {
    rawItems = rawBody.filter(
      (x): x is MlExtensionRawItemInput => Boolean(x && typeof x === 'object')
    );
  } else if (rawBody && typeof rawBody === 'object') {
    const b = rawBody as Record<string, unknown>;
    requestedContaId = String(
      b.conta_id ||
        b.contaId ||
        b.id_conta ||
        b.idConta ||
        req.query.conta_id ||
        req.query.contaId ||
        ''
    ).trim();

    if (Array.isArray(b.items)) {
      rawItems = b.items.filter(
        (x): x is MlExtensionRawItemInput => Boolean(x && typeof x === 'object')
      );
    } else if (b.item && typeof b.item === 'object') {
      rawItems = [b.item as MlExtensionRawItemInput];
    } else if (b.id || b.permalink || b.title) {
      rawItems = [b as MlExtensionRawItemInput];
    }
  }

  if (rawItems.length > 0 && !requestedContaId) {
    const firstItemObj = rawItems[0] as Record<string, unknown>;
    requestedContaId = String(
      firstItemObj.conta_id ||
        firstItemObj.contaId ||
        firstItemObj.id_conta ||
        firstItemObj.idConta ||
        ''
    ).trim();
  }

  if (rawItems.length === 0) {
    res.status(400).json({
      error:
        'Envie o JSON do item do Mercado Livre (id, seller_id, category_id, price, available_quantity, sold_quantity, listing_type_id, pictures, catalog_listing, catalog_product_id, shipping, attributes).',
    });
    return;
  }
  if (rawItems.length > 50) {
    res.status(400).json({
      error: 'Limite máximo de 50 itens por importação da extensão.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const { dateTimeBr } = getBrasiliaDateParts();
    const userNorm = user.usuario.trim().toLowerCase();

    const [
      contasHeaders,
      configHeaders,
      historyHeaders,
      changelogHeaders,
    ] = await Promise.all([
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_CONTAS_CONECTADAS,
        HEADERS_CONTAS_CONECTADAS
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_CONFIGURACAO,
        HEADERS_CONFIGURACAO
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_HISTORICO_HORA,
        HEADERS_HISTORICO_HORA_EXTENDED
      ),
      ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_CHANGELOG_ANUNCIOS,
        HEADERS_CHANGELOG_ANUNCIOS
      ),
    ]);
    void contasHeaders;

    const [contasRows, configRows, historyRows, changelogRows] =
      await Promise.all([
        readSheetTabRecords(
          accessToken,
          spreadsheetId,
          TAB_CONTAS_CONECTADAS,
          HEADERS_CONTAS_CONECTADAS
        ),
        readSheetTabRecords(accessToken, spreadsheetId, TAB_CONFIGURACAO),
        readSheetTabRecords(accessToken, spreadsheetId, TAB_HISTORICO_HORA),
        readSheetTabRecords(
          accessToken,
          spreadsheetId,
          TAB_CHANGELOG_ANUNCIOS,
          HEADERS_CHANGELOG_ANUNCIOS
        ),
      ]);

    const userAccounts = mapConnectedAccountsForUser(contasRows, user.usuario);
    const firstSellerId = String(rawItems[0]?.seller_id ?? '').trim();

    let matchedAccount: ConnectedAccountRecord | undefined;
    if (requestedContaId) {
      const reqNorm = requestedContaId.toLowerCase();
      matchedAccount = userAccounts.find(
        (acc) =>
          acc.contaId.toLowerCase() === reqNorm ||
          acc.id.toLowerCase() === reqNorm ||
          (acc.sellerId && acc.sellerId.toLowerCase() === reqNorm)
      );
      if (!matchedAccount) {
        const otherUserHasIt = contasRows.some((r) => {
          const rUser = String(r.Usuario || '').trim().toLowerCase();
          const rConta = String(r.Conta_ID || r.ID_Conta || '').trim().toLowerCase();
          return rUser && rUser !== userNorm && rConta === reqNorm;
        });
        if (otherUserHasIt) {
          res.status(403).json({
            error:
              'A conta informada pertence a outro usuário cadastrado no sistema.',
          });
          return;
        }

        const autoContaId = sanitizeContaIdInput(requestedContaId, 'CONTA-1');
        const autoAccount: ConnectedAccountRecord = {
          id: autoContaId,
          contaId: autoContaId,
          usuario: user.usuario,
          nomeConta: autoContaId,
          marketplace: 'Mercado Livre',
          sellerId: firstSellerId || '',
          status: 'Ativo',
          atualizadoEmBr: dateTimeBr,
        };
        await appendSheetRows(accessToken, spreadsheetId, TAB_CONTAS_CONECTADAS, [
          alignRecordToHeaders(contasHeaders, {
            Usuario: user.usuario,
            Conta_ID: autoContaId,
            Nome_Conta: autoContaId,
            Marketplace: 'Mercado Livre',
            Seller_ID: firstSellerId || '',
            Status: 'Ativo',
            Atualizado_Em: dateTimeBr,
            ID_Conta: autoContaId,
          }),
        ]);
        matchedAccount = autoAccount;
      }
    } else if (firstSellerId) {
      matchedAccount = userAccounts.find(
        (acc) =>
          acc.sellerId.toLowerCase() === firstSellerId.toLowerCase() ||
          acc.contaId.toLowerCase() === firstSellerId.toLowerCase()
      );
      if (!matchedAccount) {
        const autoContaId = `ML-${firstSellerId}`;
        const autoAccount: ConnectedAccountRecord = {
          id: autoContaId,
          contaId: autoContaId,
          usuario: user.usuario,
          nomeConta: `Mercado Livre (${firstSellerId})`,
          marketplace: 'Mercado Livre',
          sellerId: firstSellerId,
          status: 'Ativo',
          atualizadoEmBr: dateTimeBr,
        };
        await appendSheetRows(accessToken, spreadsheetId, TAB_CONTAS_CONECTADAS, [
          alignRecordToHeaders(contasHeaders, {
            Usuario: user.usuario,
            Conta_ID: autoContaId,
            Nome_Conta: autoAccount.nomeConta,
            Marketplace: 'Mercado Livre',
            Seller_ID: firstSellerId,
            Status: 'Ativo',
            Atualizado_Em: dateTimeBr,
            ID_Conta: autoContaId,
          }),
        ]);
        matchedAccount = autoAccount;
      }
    } else {
      const mlAccounts = userAccounts.filter(
        (acc) => acc.marketplace.toLowerCase() === 'mercado livre'
      );
      if (mlAccounts.length > 0) {
        matchedAccount = mlAccounts[0];
      } else {
        const autoContaId = `ML-${user.usuario}`;
        const autoAccount: ConnectedAccountRecord = {
          id: autoContaId,
          contaId: autoContaId,
          usuario: user.usuario,
          nomeConta: `Mercado Livre ${user.usuario}`,
          marketplace: 'Mercado Livre',
          sellerId: '',
          status: 'Ativo',
          atualizadoEmBr: dateTimeBr,
        };
        await appendSheetRows(accessToken, spreadsheetId, TAB_CONTAS_CONECTADAS, [
          alignRecordToHeaders(contasHeaders, {
            Usuario: user.usuario,
            Conta_ID: autoContaId,
            Nome_Conta: autoAccount.nomeConta,
            Marketplace: 'Mercado Livre',
            Seller_ID: '',
            Status: 'Ativo',
            Atualizado_Em: dateTimeBr,
            ID_Conta: autoContaId,
          }),
        ]);
        matchedAccount = autoAccount;
      }
    }

    const contaNorm = matchedAccount.contaId.trim().toLowerCase();
    const userConfigRows = configRows.filter(
      (r) => String(r.Usuario || '').trim().toLowerCase() === userNorm
    );
    const userHistoryRows = historyRows.filter(
      (r) => String(r.Usuario || '').trim().toLowerCase() === userNorm
    );
    const userChangelogRows = changelogRows.filter(
      (r) => String(r.Usuario || '').trim().toLowerCase() === userNorm
    );

    const parsedItems: ParsedMlExtensionItem[] = [];
    const loggedDiffs: Array<{
      idAnuncio: string;
      contaId: string;
      diffs: ListingChangelogDiffEntry[];
    }> = [];
    const historyRowsToAppend: Array<Array<string | number>> = [];
    const changelogRowsToAppend: Array<Array<string | number>> = [];
    const configRowsToAppend: Array<Array<string | number>> = [];

    for (const rawItem of rawItems) {
      const parsed = parseMercadoLivreExtensionItem(rawItem, {
        contaId: matchedAccount.contaId,
        nowBr: dateTimeBr,
      });
      if (!parsed.id || !parsed.permalink) {
        res.status(400).json({
          error:
            'Item do Mercado Livre inválido: campo "id" (ex: MLB123456789) ou "permalink" do Brasil é obrigatório.',
        });
        return;
      }
      parsedItems.push(parsed);

      const adIdNorm = normalizeMlAdId(parsed.id).toLowerCase();
      const prevHist = [...userHistoryRows]
        .reverse()
        .find((h) => {
          const hId = normalizeMlAdId(h.ID_Anuncio).toLowerCase();
          if (hId !== adIdNorm) return false;
          const hConta = String(h.Conta_ID || '').trim().toLowerCase();
          return hConta ? hConta === contaNorm : userAccounts.length <= 1;
        });

      const prevChange = [...userChangelogRows]
        .reverse()
        .find((c) => {
          const cId = normalizeMlAdId(c.ID_Anuncio).toLowerCase();
          if (cId !== adIdNorm) return false;
          const cConta = String(c.Conta_ID || '').trim().toLowerCase();
          return cConta === contaNorm;
        });

      let previousSnapshot: ListingChangelogSnapshot | null = null;
      if (prevChange && prevChange.Detalhes_JSON) {
        try {
          const parsedDetails = JSON.parse(prevChange.Detalhes_JSON) as {
            snapshot?: Partial<ListingChangelogSnapshot>;
          };
          if (parsedDetails?.snapshot) {
            previousSnapshot = {
              preco: Number(parsedDetails.snapshot.preco ?? 0),
              estoque: Number(parsedDetails.snapshot.estoque ?? 0),
              logistica: String(parsedDetails.snapshot.logistica ?? ''),
              titulo: String(parsedDetails.snapshot.titulo ?? ''),
              qtdFotos: Number(parsedDetails.snapshot.qtdFotos ?? 0),
              status: String(parsedDetails.snapshot.status ?? 'active'),
            };
          }
        } catch {
          // Fallback para prevHist abaixo
        }
      }

      if (!previousSnapshot && prevHist) {
        const prevFull = isFlagSim(prevHist.Full);
        const prevFrete = isFlagSim(prevHist.Frete_Gratis);
        previousSnapshot = {
          preco: Number(parseSheetNum(prevHist.Preco, 0).toFixed(2)),
          estoque: Math.max(0, Math.round(parseSheetNum(prevHist.Estoque_Atual, 0))),
          logistica:
            String(prevHist.Logistica_Detalhes || '').trim() ||
            `${prevFull ? 'FULL' : 'Normal'} | ${prevFrete ? 'Frete Grátis' : 'Frete Pago'}`,
          titulo: String(prevHist.Titulo || '').trim(),
          qtdFotos: Math.max(0, Math.round(parseSheetNum(prevHist.Qtd_Fotos, 0))),
          status: String(prevHist.Status_Anuncio || 'active').trim().toLowerCase(),
        };
      }

      const nextSnapshot: ListingChangelogSnapshot = {
        preco: parsed.price,
        estoque: parsed.availableQuantity,
        logistica: parsed.logisticaResumo,
        titulo: parsed.title,
        qtdFotos: parsed.qtdFotos,
        status: parsed.status,
      };

      const diffs = computeListingChangelogDiffs(previousSnapshot, nextSnapshot);
      const detalhesJson = JSON.stringify({
        snapshot: nextSnapshot,
        sellerSku: parsed.sellerSku,
        saleFormat: parsed.saleFormat,
        unitsPerPack: parsed.unitsPerPack,
        unitsPerPackRaw: parsed.unitsPerPackRaw,
        unitsValidationStatus: parsed.unitsValidationStatus,
        unitsValidationNote: parsed.unitsValidationNote,
        packageWeightKg: parsed.packageWeightKg,
        packageDimensions: parsed.packageDimensions,
        catalogListing: parsed.catalogListing,
        catalogProductId: parsed.catalogProductId,
        listingTypeId: parsed.listingTypeId,
        soldQuantityHistorico: parsed.soldQuantityHistorico,
      });

      for (const d of diffs) {
        changelogRowsToAppend.push(
          alignRecordToHeaders(changelogHeaders, {
            Usuario: user.usuario,
            Conta_ID: matchedAccount.contaId,
            Data_Hora: dateTimeBr,
            ID_Anuncio: parsed.id,
            Seller_ID: parsed.sellerId || matchedAccount.sellerId,
            Seller_SKU: parsed.sellerSku,
            Origem_Dados: parsed.origemDadosLabel,
            Campo_Alterado: d.campo,
            Valor_Anterior: d.valorAnterior,
            Valor_Novo: d.valorNovo,
            Titulo_Atual: parsed.title,
            Detalhes_JSON: detalhesJson,
          })
        );
      }
      loggedDiffs.push({
        idAnuncio: parsed.id,
        contaId: matchedAccount.contaId,
        diffs,
      });

      const econ = estimateCompetitorCategoryAndEconomics({
        titulo: parsed.title,
        url: parsed.permalink,
        preco: parsed.price,
        marketplace: 'Mercado Livre',
        full: parsed.full,
        catalogo: parsed.catalogListing,
        tipoAnuncio: parsed.tipoAnuncio,
        freteGratis: parsed.freeShipping,
        pesoKgOverride: parsed.packageWeightKg ?? undefined,
      });

      const existingCfg = userConfigRows.find((cfg) => {
        const cfgId = normalizeMlAdId(cfg.URL).toLowerCase();
        const cfgConta = String(cfg.Conta_ID || '').trim().toLowerCase();
        return (
          cfgId === adIdNorm &&
          (!cfgConta || cfgConta === contaNorm || userAccounts.length <= 1)
        );
      });

      const grupoProduto =
        String(existingCfg?.Grupo_Produto || '').trim() ||
        parsed.title.slice(0, 56).trim() ||
        parsed.id;

      if (existingCfg && existingCfg.__sheetRow) {
        await updateSheetRowValues(
          accessToken,
          spreadsheetId,
          TAB_CONFIGURACAO,
          Number(existingCfg.__sheetRow),
          alignRecordToHeaders(configHeaders, {
            Usuario: user.usuario,
            Tipo: String(existingCfg.Tipo || 'Meu Anuncio').trim() || 'Meu Anuncio',
            Grupo_Produto: grupoProduto,
            Marketplace: 'Mercado Livre',
            URL: parsed.permalink,
            Meu_Custo: parseSheetNum(existingCfg.Meu_Custo, 0),
            Imposto_Pct: parseSheetNum(existingCfg.Imposto_Pct, 6),
            Comissao_Pct:
              parseSheetNum(existingCfg.Comissao_Pct, 0) > 0
                ? parseSheetNum(existingCfg.Comissao_Pct, 0)
                : econ.comissaoPct,
            Taxa_Fixa: parseSheetNum(existingCfg.Taxa_Fixa, econ.taxaFixa),
            Frete_Estimado:
              parseSheetNum(existingCfg.Frete_Estimado, 0) > 0
                ? parseSheetNum(existingCfg.Frete_Estimado, 0)
                : econ.custoEnvioEstimado,
            Conta_ID: matchedAccount.contaId,
          })
        );
      } else {
        configRowsToAppend.push(
          alignRecordToHeaders(configHeaders, {
            Usuario: user.usuario,
            Tipo: 'Meu Anuncio',
            Grupo_Produto: grupoProduto,
            Marketplace: 'Mercado Livre',
            URL: parsed.permalink,
            Meu_Custo: 0,
            Imposto_Pct: 6,
            Comissao_Pct: econ.comissaoPct,
            Taxa_Fixa: econ.taxaFixa,
            Frete_Estimado: econ.custoEnvioEstimado,
            Conta_ID: matchedAccount.contaId,
          })
        );
      }

      const prevEstoqueNum = previousSnapshot ? previousSnapshot.estoque : parsed.availableQuantity;
      const variacaoEstoque = parsed.availableQuantity - prevEstoqueNum;

      // IMPORTANTE: Nunca usar sold_quantity como Vendas_na_Hora / Vendas_Acumuladas_Dia / Vendas_30d
      historyRowsToAppend.push(
        alignRecordToHeaders(historyHeaders, {
          Usuario: user.usuario,
          Data_Hora: dateTimeBr,
          ID_Anuncio: parsed.id,
          Tipo: String(existingCfg?.Tipo || 'Meu Anuncio').trim() || 'Meu Anuncio',
          Grupo_Produto: grupoProduto,
          Marketplace: 'Mercado Livre',
          Titulo: parsed.title,
          Preco: parsed.price,
          Estoque_Atual: parsed.availableQuantity,
          Variacao_Estoque: variacaoEstoque,
          Vendas_na_Hora: 0,
          Vendas_Acumuladas_Dia: 0,
          Full: parsed.full ? 'Sim' : 'Nao',
          Catalogo: parsed.catalogListing ? 'Sim' : 'Nao',
          Nota: prevHist ? parseSheetNum(prevHist.Nota, 0) : 0,
          Posicao_Ranking: prevHist ? parseSheetNum(prevHist.Posicao_Ranking, 0) : 0,
          Qtd_Fotos: parsed.qtdFotos,
          Categoria: parsed.categoryId ? `${econ.categoria} (${parsed.categoryId})` : econ.categoria,
          Vendas_30d: 0,
          Tipo_Anuncio: parsed.tipoAnuncio,
          Frete_Gratis: parsed.freeShipping ? 'Sim' : 'Nao',
          Parcelamento: econ.parcelamentoTexto,
          Vendedor: matchedAccount.nomeConta,
          Conta_ID: matchedAccount.contaId,
          Origem_Dados: parsed.origemDadosLabel,
          Seller_SKU: parsed.sellerSku,
          Status_Anuncio: parsed.status,
          Logistica_Detalhes: parsed.logisticaResumo,
          Sale_Format: parsed.saleFormat,
          Units_Per_Pack: parsed.unitsPerPack,
          Peso_Kg: parsed.packageWeightKg ?? '',
          Dimensoes_Cm: parsed.packageDimensions.formattedCm,
          Catalog_Product_ID: parsed.catalogProductId,
        })
      );
    }

    await Promise.all([
      configRowsToAppend.length > 0
        ? appendSheetRows(
            accessToken,
            spreadsheetId,
            TAB_CONFIGURACAO,
            configRowsToAppend
          )
        : Promise.resolve(),
      historyRowsToAppend.length > 0
        ? appendSheetRows(
            accessToken,
            spreadsheetId,
            TAB_HISTORICO_HORA,
            historyRowsToAppend
          )
        : Promise.resolve(),
      changelogRowsToAppend.length > 0
        ? appendSheetRows(
            accessToken,
            spreadsheetId,
            TAB_CHANGELOG_ANUNCIOS,
            changelogRowsToAppend
          )
        : Promise.resolve(),
    ]);

    res.status(200).json({
      ok: true,
      usuario: user.usuario,
      contaId: matchedAccount.contaId,
      nomeConta: matchedAccount.nomeConta,
      origemDados: 'leitura_direta',
      origemDadosLabel: '🟢 Leitura Direta',
      importedCount: parsedItems.length,
      diffsLogged: changelogRowsToAppend.length,
      items: parsedItems,
      changelog: loggedDiffs,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao processar importação via extensão Mercado Livre.',
    });
  }
}

async function handleGetExtensionChangelog(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Autenticação obrigatória.' });
    return;
  }

  const filterContaId = String(req.query.conta_id || req.query.contaId || '')
    .trim()
    .toLowerCase();
  const filterAdId = normalizeMlAdId(req.query.id_anuncio || req.query.idAnuncio || '').toLowerCase();

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const rows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CHANGELOG_ANUNCIOS,
      HEADERS_CHANGELOG_ANUNCIOS
    );
    const userNorm = user.usuario.trim().toLowerCase();
    const entries = rows
      .filter((r) => {
        if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
        if (filterContaId && String(r.Conta_ID || '').trim().toLowerCase() !== filterContaId) {
          return false;
        }
        if (filterAdId && normalizeMlAdId(r.ID_Anuncio).toLowerCase() !== filterAdId) {
          return false;
        }
        return true;
      })
      .map((r) => ({
        usuario: String(r.Usuario || user.usuario).trim(),
        contaId: String(r.Conta_ID || '').trim(),
        dataHora: String(r.Data_Hora || '').trim(),
        idAnuncio: String(r.ID_Anuncio || '').trim(),
        sellerId: String(r.Seller_ID || '').trim(),
        sellerSku: String(r.Seller_SKU || '').trim(),
        origemDados: String(r.Origem_Dados || '🟢 Leitura Direta').trim(),
        campoAlterado: String(r.Campo_Alterado || '').trim(),
        valorAnterior: String(r.Valor_Anterior || '').trim(),
        valorNovo: String(r.Valor_Novo || '').trim(),
        tituloAtual: String(r.Titulo_Atual || '').trim(),
      }))
      .reverse()
      .slice(0, 200);

    res.status(200).json({ ok: true, entries });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao consultar Changelog_Anuncios.',
    });
  }
}

function mapMlPerformanceSheetRowsForUser(
  sheetRows: Array<Record<string, string>>,
  usuario: string
): MercadoLivrePerformanceRow[] {
  const userNorm = usuario.trim().toLowerCase();
  return sheetRows
    .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
    .map((r, idx) => {
      const sheetRowNum = Number(r.__sheetRow);
      const idAnuncio = normalizeMlAdId(r.ID_Anuncio || '');
      const anuncio = String(r.Anuncio || '').trim();
      const logistica =
        String(r.Logistica || '').trim().toUpperCase() === 'FULL' ? 'FULL' : 'Normal';
      return {
        id: `mlperf-${sheetRowNum || idx + 1}-${idAnuncio || idx + 1}`,
        sheetRow:
          Number.isFinite(sheetRowNum) && sheetRowNum >= 2 ? sheetRowNum : undefined,
        usuario: String(r.Usuario || usuario).trim() || usuario,
        idAnuncio,
        anuncio,
        statusAtual: String(r.Status_Atual || 'Ativo').trim() || 'Ativo',
        variacao: String(r.Variacao || '').trim(),
        sku: normalizeSkuKey(r.SKU || ''),
        qualidadeAnuncio:
          String(r.Qualidade_Anuncio || 'Satisfatória').trim() || 'Satisfatória',
        visitasUnicas: Math.max(0, Math.round(parseNumeroBR(r.Visitas_Unicas, 0))),
        quantidadeVendas: Math.max(0, Math.round(parseNumeroBR(r.Quantidade_Vendas, 0))),
        unidadesVendidas: Math.max(0, Math.round(parseNumeroBR(r.Unidades_Vendidas, 0))),
        vendasBrutasBrl: Number(
          Math.max(0, parseNumeroBR(r.Vendas_Brutas_BRL, 0)).toFixed(2)
        ),
        participacaoPct: Number(
          Math.max(0, parseNumeroBR(r.Participacao_Pct, 0)).toFixed(2)
        ),
        conversaoVisitasVendasPct: Number(
          Math.max(0, parseNumeroBR(r.Conversao_Pct, 0)).toFixed(2)
        ),
        totalOpinioes: Math.max(0, Math.round(parseNumeroBR(r.Total_Opinioes, 0))),
        opinioesRuins: Math.max(0, Math.round(parseNumeroBR(r.Opinioes_Ruins, 0))),
        opinioesBoas: Math.max(0, Math.round(parseNumeroBR(r.Opinioes_Boas, 0))),
        categoria: String(r.Categoria || 'Geral & Variedades').trim(),
        logisticaTipo: logistica,
        atualizadoEmBr: String(r.Atualizado_Em || '').trim(),
      } satisfies MercadoLivrePerformanceRow;
    })
    .filter((item) => item.anuncio.length > 0 || item.idAnuncio.length > 0);
}

function mapUpsellerSheetRowsForUser(
  sheetRows: Array<Record<string, string>>,
  usuario: string
): UpsellerSkuMapRow[] {
  const userNorm = usuario.trim().toLowerCase();
  return sheetRows
    .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
    .map((r, idx) => {
      const sheetRowNum = Number(r.__sheetRow);
      const sku = normalizeSkuKey(r.SKU || '');
      const mapeadoSkuAnuncio = normalizeSkuKey(r.Mapeado_SKU_Anuncio || '');
      const idAnuncio = normalizeMlAdId(r.ID_Anuncio || '');
      const rawMkt = String(r.Marketplace || '').trim();
      const marketplace: MarketplaceName =
        rawMkt === 'Shopee' || rawMkt === 'Magalu' || rawMkt === 'Mercado Livre'
          ? rawMkt
          : idAnuncio.startsWith('MLB')
            ? 'Mercado Livre'
            : String(r.Nome_da_Loja || '').toLowerCase().includes('shopee')
              ? 'Shopee'
              : String(r.Nome_da_Loja || '').toLowerCase().includes('magalu')
                ? 'Magalu'
                : 'Mercado Livre';
      return {
        id: `upmap-${sheetRowNum || idx + 1}-${sku || idAnuncio || idx + 1}`,
        sheetRow:
          Number.isFinite(sheetRowNum) && sheetRowNum >= 2 ? sheetRowNum : undefined,
        usuario: String(r.Usuario || usuario).trim() || usuario,
        sku,
        mapeadoSkuAnuncio,
        variante: String(r.Variante || '').trim(),
        idAnuncio,
        idVariante: String(r.ID_Variante || '').trim(),
        nomeDaLoja: String(r.Nome_da_Loja || '').trim() || 'Loja Principal',
        marketplace,
        atualizado: String(r.Atualizado || '').trim(),
        atualizadoEmBr: String(r.Atualizado_Em || '').trim(),
      } satisfies UpsellerSkuMapRow;
    })
    .filter((item) => item.sku.length > 0 || item.idAnuncio.length > 0);
}

function mapSkuMapRelationshipRowsForUser(
  sheetRows: Array<Record<string, string>>,
  usuario: string
): SkuMapRelationshipRecord[] {
  const userNorm = usuario.trim().toLowerCase();
  return sheetRows
    .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
    .map((r) => ({
      sheetRow:
        Number.isFinite(Number(r.__sheetRow)) && Number(r.__sheetRow) >= 2
          ? Number(r.__sheetRow)
          : undefined,
      usuario: String(r.Usuario || usuario).trim() || usuario,
      contaId: String(r.Conta_ID || '').trim(),
      mlbId: normalizeMlAdId(r.MLB_ID || '') || String(r.MLB_ID || '').trim().toUpperCase(),
      skuUpSeller: String(r.SKU_UpSeller || '').trim(),
      tituloMl: String(r.Titulo_ML || '').trim(),
      tituloUpSeller: String(r.Titulo_UpSeller || '').trim(),
      tipoVinculo: String(r.Tipo_Vinculo || 'manual').trim(),
      atualizadoEmBr: String(r.Atualizado_Em || '').trim(),
    }))
    .filter((item) => Boolean(item.mlbId && item.skuUpSeller));
}

async function handleImportMlPerformance(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    matrix?: unknown;
    csvText?: unknown;
    rows?: unknown;
    replaceExisting?: unknown;
  };
  const nowBr = getBrasiliaDateParts().dateTimeBr;

  let parsedRows: MercadoLivrePerformanceRow[] = [];
  if (Array.isArray(body.matrix)) {
    parsedRows = parseMercadoLivrePerformanceMatrix(
      body.matrix as unknown[][],
      user.usuario,
      nowBr
    );
  } else if (typeof body.csvText === 'string' && body.csvText.trim().length > 0) {
    parsedRows = parseMercadoLivrePerformanceCsvText(
      body.csvText,
      user.usuario,
      nowBr
    );
  } else if (Array.isArray(body.rows)) {
    parsedRows = body.rows
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r, idx) => {
        const idAnuncio = normalizeMlAdId(r.idAnuncio);
        const anuncio = String(r.anuncio || '').trim();
        return {
          id: `mlperf-${idAnuncio || idx + 1}-${idx + 1}`,
          usuario: user.usuario,
          idAnuncio: idAnuncio || `ML-${idx + 1}`,
          anuncio,
          statusAtual: String(r.statusAtual || 'Ativo').trim() || 'Ativo',
          variacao: String(r.variacao || '').trim(),
          sku: normalizeSkuKey(r.sku),
          qualidadeAnuncio:
            String(r.qualidadeAnuncio || 'Satisfatória').trim() || 'Satisfatória',
          visitasUnicas: Math.max(0, Math.round(parseNumeroBR(r.visitasUnicas, 0))),
          quantidadeVendas: Math.max(0, Math.round(parseNumeroBR(r.quantidadeVendas, 0))),
          unidadesVendidas: Math.max(0, Math.round(parseNumeroBR(r.unidadesVendidas, 0))),
          vendasBrutasBrl: Number(
            Math.max(0, parseNumeroBR(r.vendasBrutasBrl, 0)).toFixed(2)
          ),
          participacaoPct: Number(
            Math.max(0, parseNumeroBR(r.participacaoPct, 0)).toFixed(2)
          ),
          conversaoVisitasVendasPct: Number(
            Math.max(0, parseNumeroBR(r.conversaoVisitasVendasPct, 0)).toFixed(2)
          ),
          totalOpinioes: Math.max(0, Math.round(parseNumeroBR(r.totalOpinioes, 0))),
          opinioesRuins: Math.max(0, Math.round(parseNumeroBR(r.opinioesRuins, 0))),
          opinioesBoas: Math.max(0, Math.round(parseNumeroBR(r.opinioesBoas, 0))),
          categoria: String(r.categoria || '').trim() || 'Geral & Variedades',
          logisticaTipo:
            String(r.logisticaTipo || '').toUpperCase() === 'FULL' ? 'FULL' : 'Normal',
          atualizadoEmBr: nowBr,
        } satisfies MercadoLivrePerformanceRow;
      })
      .filter((item) => item.anuncio.length > 0 || item.idAnuncio.length > 0);
  }

  if (parsedRows.length === 0) {
    res.status(400).json({
      error:
        'Nenhum registro válido encontrado no Relatório de Desempenho do Mercado Livre. Verifique se o arquivo possui as colunas ID do anúncio, Anúncio e Vendas brutas (BRL).',
    });
    return;
  }

  const cappedRows = parsedRows.slice(0, 1000);

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_DESEMPENHO_ML,
      HEADERS_DESEMPENHO_ML
    );
    const userNorm = user.usuario.toLowerCase();
    const replaceExisting = body.replaceExisting !== false;

    if (replaceExisting) {
      const userRowNumbers = existingRows
        .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
        .map((r) => Number(r.__sheetRow))
        .filter((n) => Number.isInteger(n) && n >= 2);
      if (userRowNumbers.length > 0) {
        await deleteSheetRowsDescending(
          accessToken,
          spreadsheetId,
          TAB_DESEMPENHO_ML,
          userRowNumbers
        );
      }
    }

    const sheetValues: Array<Array<string | number>> = cappedRows.map((item) => [
      user.usuario,
      item.idAnuncio,
      item.anuncio,
      item.statusAtual,
      item.variacao,
      item.sku,
      item.qualidadeAnuncio,
      item.visitasUnicas,
      item.quantidadeVendas,
      item.unidadesVendidas,
      item.vendasBrutasBrl,
      item.participacaoPct,
      item.conversaoVisitasVendasPct,
      item.totalOpinioes,
      item.opinioesRuins,
      item.opinioesBoas,
      item.categoria,
      item.logisticaTipo,
      item.atualizadoEmBr || nowBr,
    ]);

    for (let i = 0; i < sheetValues.length; i += 250) {
      await appendSheetRows(
        accessToken,
        spreadsheetId,
        TAB_DESEMPENHO_ML,
        sheetValues.slice(i, i + 250)
      );
    }

    const latestRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_DESEMPENHO_ML,
      HEADERS_DESEMPENHO_ML
    );
    const mlPerformance = mapMlPerformanceSheetRowsForUser(latestRows, user.usuario);

    res.status(200).json({
      ok: true,
      importedCount: cappedRows.length,
      mlPerformance,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao importar Relatório de Desempenho ML para o Google Sheets.',
    });
  }
}

async function handleClearMlPerformance(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_DESEMPENHO_ML,
      HEADERS_DESEMPENHO_ML
    );
    const userNorm = user.usuario.toLowerCase();
    const userRowNumbers = existingRows
      .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
      .map((r) => Number(r.__sheetRow))
      .filter((n) => Number.isInteger(n) && n >= 2);
    const deletedCount = await deleteSheetRowsDescending(
      accessToken,
      spreadsheetId,
      TAB_DESEMPENHO_ML,
      userRowNumbers
    );
    res.status(200).json({ ok: true, deletedCount, mlPerformance: [] });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao limpar registros de Desempenho_ML.',
    });
  }
}

async function handleImportUpsellerMap(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    matrix?: unknown;
    csvText?: unknown;
    rows?: unknown;
    replaceExisting?: unknown;
  };
  const nowBr = getBrasiliaDateParts().dateTimeBr;

  let parsedRows: UpsellerSkuMapRow[] = [];
  if (Array.isArray(body.matrix)) {
    parsedRows = parseUpsellerSkuMapMatrix(
      body.matrix as unknown[][],
      user.usuario,
      nowBr
    );
  } else if (typeof body.csvText === 'string' && body.csvText.trim().length > 0) {
    parsedRows = parseUpsellerSkuMapCsvText(body.csvText, user.usuario, nowBr);
  } else if (Array.isArray(body.rows)) {
    parsedRows = body.rows
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r, idx) => {
        const sku = normalizeSkuKey(r.sku);
        const mapeadoSkuAnuncio = normalizeSkuKey(r.mapeadoSkuAnuncio);
        const idAnuncio = normalizeMlAdId(r.idAnuncio);
        const rawMkt = String(r.marketplace || '').trim();
        const marketplace: MarketplaceName =
          rawMkt === 'Shopee' || rawMkt === 'Magalu' || rawMkt === 'Mercado Livre'
            ? rawMkt
            : idAnuncio.startsWith('MLB')
              ? 'Mercado Livre'
              : 'Mercado Livre';
        return {
          id: `upmap-${sku || idAnuncio || idx + 1}-${idx + 1}`,
          usuario: user.usuario,
          sku: sku || mapeadoSkuAnuncio,
          mapeadoSkuAnuncio: mapeadoSkuAnuncio || sku,
          variante: String(r.variante || '').trim(),
          idAnuncio,
          idVariante: String(r.idVariante || '').trim(),
          nomeDaLoja: String(r.nomeDaLoja || '').trim() || 'Loja Principal',
          marketplace,
          atualizado: String(r.atualizado || '').trim(),
          atualizadoEmBr: nowBr,
        } satisfies UpsellerSkuMapRow;
      })
      .filter((item) => item.sku.length > 0 || item.idAnuncio.length > 0);
  }

  if (parsedRows.length === 0) {
    res.status(400).json({
      error:
        'Nenhum vínculo encontrado no arquivo UpSeller (SKU_Map_Relationship). Verifique as colunas SKU, Mapeado SKU do Anúncio, ID do Anúncio e Nome da Loja.',
    });
    return;
  }

  const cappedRows = parsedRows.slice(0, 1200);

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_MAPA_SKUS_UPSELLER,
      HEADERS_MAPA_SKUS_UPSELLER
    );
    const userNorm = user.usuario.toLowerCase();
    const replaceExisting = body.replaceExisting !== false;

    if (replaceExisting) {
      const userRowNumbers = existingRows
        .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
        .map((r) => Number(r.__sheetRow))
        .filter((n) => Number.isInteger(n) && n >= 2);
      if (userRowNumbers.length > 0) {
        await deleteSheetRowsDescending(
          accessToken,
          spreadsheetId,
          TAB_MAPA_SKUS_UPSELLER,
          userRowNumbers
        );
      }
    }

    const sheetValues: Array<Array<string | number>> = cappedRows.map((item) => [
      user.usuario,
      item.sku,
      item.mapeadoSkuAnuncio,
      item.variante,
      item.idAnuncio,
      item.idVariante,
      item.nomeDaLoja,
      item.marketplace,
      item.atualizado,
      item.atualizadoEmBr || nowBr,
    ]);

    for (let i = 0; i < sheetValues.length; i += 250) {
      await appendSheetRows(
        accessToken,
        spreadsheetId,
        TAB_MAPA_SKUS_UPSELLER,
        sheetValues.slice(i, i + 250)
      );
    }

    const latestRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_MAPA_SKUS_UPSELLER,
      HEADERS_MAPA_SKUS_UPSELLER
    );
    const upsellerSkuMap = mapUpsellerSheetRowsForUser(latestRows, user.usuario);

    res.status(200).json({
      ok: true,
      importedCount: cappedRows.length,
      upsellerSkuMap,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao importar Mapa de SKUs UpSeller para o Google Sheets.',
    });
  }
}

async function handleClearUpsellerMap(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const existingRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_MAPA_SKUS_UPSELLER,
      HEADERS_MAPA_SKUS_UPSELLER
    );
    const userNorm = user.usuario.toLowerCase();
    const userRowNumbers = existingRows
      .filter((r) => String(r.Usuario || '').trim().toLowerCase() === userNorm)
      .map((r) => Number(r.__sheetRow))
      .filter((n) => Number.isInteger(n) && n >= 2);
    const deletedCount = await deleteSheetRowsDescending(
      accessToken,
      spreadsheetId,
      TAB_MAPA_SKUS_UPSELLER,
      userRowNumbers
    );
    res.status(200).json({ ok: true, deletedCount, upsellerSkuMap: [] });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao limpar registros de Mapa_SKUs_UpSeller.',
    });
  }
}

/* =========================================================================
   MERCADO LIVRE OAUTH 2.0 & ENCRYPTED TOKENS (AES-256-GCM)
   ========================================================================= */

interface OAuthEncryptedTokenRecord {
  accessToken: string;
  refreshToken?: string;
  tokenType?: string;
  expiresIn?: number;
  expiresAtMs: number;
  sellerId: string;
  nickname?: string;
  scope?: string;
  updatedAtBr: string;
}

interface MlOAuthStatePayload {
  usuario: string;
  iat: number;
  exp: number;
  jti: string;
}

function getAppUrl(): string {
  const raw = process.env['APP_URL'] || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

function getMlRedirectUri(): string {
  const custom = String(process.env['ML_REDIRECT_URI'] || '').trim();
  if (custom) return custom.replace(/\/+$/, '');
  return `${getAppUrl()}/api/ml/oauth/callback`;
}

function getAesGcmKeyFromSessionSecret(): Buffer {
  const secret = String(
    process.env['SESSION_SECRET'] || SESSION_SECRET || 'ecommerce-mestre-default-key-secret-2026'
  );
  return crypto.createHash('sha256').update(secret, 'utf8').digest();
}

function encryptTokenPayload(payload: OAuthEncryptedTokenRecord): string {
  const key = getAesGcmKeyFromSessionSecret();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const jsonStr = JSON.stringify(payload);
  const enc = Buffer.concat([cipher.update(jsonStr, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
}

function decryptTokenPayload(
  cipherTextWithMeta: string
): OAuthEncryptedTokenRecord | null {
  try {
    const raw = String(cipherTextWithMeta || '').trim();
    const parts = raw.split(':');
    if (parts.length !== 3) return null;
    const [ivHex, tagHex, dataHex] = parts;
    if (!ivHex || !tagHex || !dataHex) return null;
    const key = getAesGcmKeyFromSessionSecret();
    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');
    const data = Buffer.from(dataHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
    return JSON.parse(decrypted.toString('utf8')) as OAuthEncryptedTokenRecord;
  } catch (err) {
    console.warn('[ML OAuth] Falha na decodificação AES-256-GCM:', err);
    return null;
  }
}

async function getValidMlOAuthTokenForAccount(
  usuario: string,
  contaIdOrSellerId?: string
): Promise<{ accessToken: string; sellerId: string; nickname?: string } | null> {
  try {
    const gAccessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(gAccessToken);
    const tokenHeaders = await ensureSheetHeaderRowIncludesColumns(
      gAccessToken,
      spreadsheetId,
      TAB_TOKENS_OAUTH_CIFRADOS,
      HEADERS_TOKENS_OAUTH_CIFRADOS
    );
    const rows = await readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_TOKENS_OAUTH_CIFRADOS,
      tokenHeaders
    );

    const userNorm = usuario.trim().toLowerCase();
    const targetNorm = String(contaIdOrSellerId || '').trim().toLowerCase();

    const matchedRow = rows.find((r) => {
      const u = String(r.Usuario || '').trim().toLowerCase();
      if (u !== userNorm) return false;
      if (!targetNorm) return true;
      const c = String(r.Conta_ID || '').trim().toLowerCase();
      const s = String(r.Seller_ID || '').trim().toLowerCase();
      return c === targetNorm || s === targetNorm;
    });

    if (!matchedRow || !matchedRow.Payload_Cifrado) return null;

    const payload = decryptTokenPayload(matchedRow.Payload_Cifrado);
    if (!payload || !payload.accessToken) return null;

    const now = Date.now();
    const isExpiredOrNear = payload.expiresAtMs <= now + 5 * 60 * 1000;

    if (isExpiredOrNear && payload.refreshToken) {
      const clientId = String(process.env['ML_CLIENT_ID'] || '').trim();
      const clientSecret = String(process.env['ML_CLIENT_SECRET'] || '').trim();
      if (clientId && clientSecret) {
        try {
          const refResp = await fetch('https://api.mercadolibre.com/oauth/token', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              Accept: 'application/json',
            },
            body: new URLSearchParams({
              grant_type: 'refresh_token',
              client_id: clientId,
              client_secret: clientSecret,
              refresh_token: payload.refreshToken,
            }),
          });
          if (refResp.ok) {
            const refData = (await refResp.json()) as Record<string, unknown>;
            if (refData.access_token) {
              const { dateTimeBr } = getBrasiliaDateParts();
              const newExpiresIn = Number(refData.expires_in) || 21600;
              payload.accessToken = String(refData.access_token);
              if (refData.refresh_token) {
                payload.refreshToken = String(refData.refresh_token);
              }
              payload.expiresIn = newExpiresIn;
              payload.expiresAtMs = now + newExpiresIn * 1000;
              payload.updatedAtBr = dateTimeBr;

              const newEncrypted = encryptTokenPayload(payload);
              if (matchedRow.__sheetRow) {
                await updateSheetRowValues(
                  gAccessToken,
                  spreadsheetId,
                  TAB_TOKENS_OAUTH_CIFRADOS,
                  Number(matchedRow.__sheetRow),
                  alignRecordToHeaders(tokenHeaders, {
                    Usuario: usuario,
                    Conta_ID: String(matchedRow.Conta_ID || payload.sellerId),
                    Seller_ID: payload.sellerId,
                    Payload_Cifrado: newEncrypted,
                    Atualizado_Em: dateTimeBr,
                  })
                );
              }
            }
          } else {
            const errTxt = await refResp.text().catch(() => '');
            console.warn(
              `[ML OAuth] Erro HTTP ${refResp.status} ao renovar token:`,
              errTxt
            );
          }
        } catch (refErr) {
          console.warn('[ML OAuth] Falha ao renovar token via refresh_token:', refErr);
        }
      }
    }

    return {
      accessToken: payload.accessToken,
      sellerId: payload.sellerId,
      nickname: payload.nickname,
    };
  } catch (err) {
    console.warn('[ML OAuth] Erro ao obter token válido:', err);
    return null;
  }
}

function signMlOAuthState(usuario: string): string {
  const payload: MlOAuthStatePayload = {
    usuario: usuario.trim(),
    iat: Date.now(),
    exp: Date.now() + 15 * 60 * 1000,
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const secret = String(
    process.env['SESSION_SECRET'] || SESSION_SECRET || 'session-fallback'
  );
  const sig = crypto
    .createHmac('sha256', secret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyMlOAuthState(stateStr: string): MlOAuthStatePayload | null {
  try {
    const parts = stateStr.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;
    const secret = String(
      process.env['SESSION_SECRET'] || SESSION_SECRET || 'session-fallback'
    );
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(encoded)
      .digest('base64url');
    if (!timingSafeTextEqual(sig, expectedSig)) return null;

    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as MlOAuthStatePayload;
    if (
      !payload.usuario ||
      typeof payload.exp !== 'number' ||
      payload.exp < Date.now()
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function renderMlOAuthCallbackHtml(
  success: boolean,
  errorMessage?: string,
  extra?: {
    contaId?: string;
    nomeConta?: string;
    sellerId?: string;
    usuario?: string;
  }
): string {
  const payload = success
    ? {
        type: 'OAUTH_AUTH_SUCCESS',
        provider: 'mercadolibre',
        contaId: extra?.contaId,
        nomeConta: extra?.nomeConta,
        sellerId: extra?.sellerId,
        usuario: extra?.usuario,
      }
    : {
        type: 'OAUTH_AUTH_ERROR',
        provider: 'mercadolibre',
        error: errorMessage || 'Falha na autenticação com o Mercado Livre',
      };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusTitle = success
    ? 'Conexão com Mercado Livre Concluída!'
    : 'Falha na Conexão';
  const statusDesc = success
    ? `A loja <strong>${extra?.nomeConta || extra?.contaId || ''}</strong> foi vinculada com sucesso à sua conta.`
    : errorMessage || 'Não foi possível concluir a autenticação.';

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${statusTitle}</title>
    <style>
      body {
        margin: 0;
        padding: 30px 20px;
        background: #0f172a;
        color: #f8fafc;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        text-align: center;
      }
      .card {
        max-width: 440px;
        margin: 20px auto;
        background: #1e293b;
        border: 1px solid #334155;
        border-radius: 16px;
        padding: 24px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.4);
      }
      h1 { font-size: 18px; margin: 0 0 12px 0; color: ${success ? '#38bdf8' : '#fb7185'}; }
      p { font-size: 13px; line-height: 1.5; color: #cbd5e1; margin: 8px 0; }
      .note { font-size: 11px; color: #94a3b8; margin-top: 16px; }
      .btn {
        display: inline-block;
        margin-top: 16px;
        padding: 8px 16px;
        border-radius: 8px;
        background: #0284c7;
        color: #fff;
        text-decoration: none;
        font-size: 12px;
        font-weight: 600;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>${statusTitle}</h1>
      <p>${statusDesc}</p>
      <p class="note">Esta janela fechará automaticamente em instantes...</p>
      <a href="/" class="btn" onclick="window.close();">Fechar Janela</a>
    </div>
    <script>
      (function() {
        var msg = ${safeJson};
        if (window.opener) {
          try {
            window.opener.postMessage(msg, window.location.origin);
          } catch(e) {}
          setTimeout(function() {
            try { window.close(); } catch(e) {}
          }, 800);
        } else {
          setTimeout(function() {
            window.location.href = '/?oauth=${success ? 'success' : 'error'}';
          }, 2000);
        }
      })();
    </script>
  </body>
</html>`;
}

async function handleMlOAuthStart(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Usuário não autenticado.' });
    return;
  }

  const clientId = String(process.env['ML_CLIENT_ID'] || '').trim();
  const redirectUri = getMlRedirectUri();
  const state = signMlOAuthState(user.usuario);
  const wantsJson =
    req.query.format === 'json' ||
    req.query.json === '1' ||
    String(req.headers.accept || '').includes('application/json');

  if (!clientId) {
    if (wantsJson) {
      res.status(200).json({
        ok: false,
        notConfigured: true,
        error:
          'ML_CLIENT_ID não está configurado nas variáveis de ambiente do servidor.',
        redirectUri,
        usuario: user.usuario,
      });
      return;
    }

    res.status(200).type('html').send(`<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"/><title>Configuração Mercado Livre Necessária</title>
<style>body{background:#0f172a;color:#f8fafc;font-family:sans-serif;padding:30px;text-align:center;}
.box{max-width:540px;margin:20px auto;background:#1e293b;border:1px solid #334155;border-radius:16px;padding:24px;text-align:left;}
h1{color:#f59e0b;font-size:18px;} p{font-size:13px;line-height:1.5;color:#cbd5e1;}
code{background:#0b1120;padding:2px 6px;border-radius:4px;color:#38bdf8;font-family:monospace;word-break:break-all;}
</style></head>
<body>
<div class="box">
<h1>⚠️ ML_CLIENT_ID não configurado</h1>
<p>Para conectar via OAuth oficial, configure as seguintes credenciais em <strong>Settings &gt; Secrets</strong>:</p>
<p>• <code>ML_CLIENT_ID</code>: App ID da sua aplicação Mercado Livre<br/>• <code>ML_CLIENT_SECRET</code>: Secret Key da sua aplicação</p>
<p>URL de Redirecionamento oficial a cadastrar no Mercado Livre Developers:<br/><code>${redirectUri}</code></p>
</div>
</body></html>`);
    return;
  }

  const authUrl = `https://auth.mercadolivre.com.br/authorization?response_type=code&client_id=${encodeURIComponent(
    clientId
  )}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(
    state
  )}`;

  if (wantsJson) {
    res.status(200).json({
      ok: true,
      url: authUrl,
      redirectUri,
      usuario: user.usuario,
    });
    return;
  }

  res.redirect(authUrl);
}

async function handleMlOAuthCallback(
  req: Request,
  res: Response
): Promise<void> {
  const code =
    typeof req.query['code'] === 'string' ? req.query['code'].trim() : '';
  const state =
    typeof req.query['state'] === 'string' ? req.query['state'].trim() : '';
  const error =
    typeof req.query['error'] === 'string' ? req.query['error'].trim() : '';
  const errorDesc =
    typeof req.query['error_description'] === 'string'
      ? req.query['error_description'].trim()
      : '';

  if (error || !code) {
    res
      .status(400)
      .type('html')
      .send(
        renderMlOAuthCallbackHtml(
          false,
          errorDesc ||
            error ||
            'Autorização cancelada ou recusada no Mercado Livre.'
        )
      );
    return;
  }

  const verifiedState = verifyMlOAuthState(state);
  if (!verifiedState) {
    res
      .status(400)
      .type('html')
      .send(
        renderMlOAuthCallbackHtml(
          false,
          'State de segurança inválido ou expirado. Tente conectar novamente.'
        )
      );
    return;
  }

  const usuario = verifiedState.usuario;
  const clientId = String(process.env['ML_CLIENT_ID'] || '').trim();
  const clientSecret = String(process.env['ML_CLIENT_SECRET'] || '').trim();
  const redirectUri = getMlRedirectUri();

  if (!clientId || !clientSecret) {
    res
      .status(500)
      .type('html')
      .send(
        renderMlOAuthCallbackHtml(
          false,
          'ML_CLIENT_ID ou ML_CLIENT_SECRET não estão configurados no servidor.'
        )
      );
    return;
  }

  try {
    const tokenResp = await fetch('https://api.mercadolibre.com/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
    });

    const tokenData = (await tokenResp
      .json()
      .catch(() => ({}))) as Record<string, unknown>;
    if (!tokenResp.ok || !tokenData.access_token) {
      const errDetail = String(
        tokenData.message || tokenData.error || `HTTP ${tokenResp.status}`
      );
      res
        .status(400)
        .type('html')
        .send(
          renderMlOAuthCallbackHtml(
            false,
            `Falha na troca de código por token: ${errDetail}`
          )
        );
      return;
    }

    const accessToken = String(tokenData.access_token);
    const refreshToken = String(tokenData.refresh_token || '');
    const expiresIn = Number(tokenData.expires_in) || 21600;
    const mlUserId = String(tokenData.user_id || '');

    let sellerId = mlUserId;
    let nickname = '';
    try {
      const userResp = await fetch('https://api.mercadolibre.com/users/me', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
      });
      if (userResp.ok) {
        const userData = (await userResp.json()) as Record<string, unknown>;
        if (userData.id) sellerId = String(userData.id);
        if (userData.nickname) nickname = String(userData.nickname);
      }
    } catch (uErr) {
      console.warn('[ML OAuth] Falha ao consultar /users/me:', uErr);
    }

    const { dateTimeBr } = getBrasiliaDateParts();
    const contaId =
      sanitizeContaIdInput(`ML-${sellerId}`) || `ML-${sellerId}`;
    const nomeConta = nickname ? `${nickname}` : `Mercado Livre (${sellerId})`;

    const tokenPayload: OAuthEncryptedTokenRecord = {
      accessToken,
      refreshToken,
      tokenType: String(tokenData.token_type || 'bearer'),
      expiresIn,
      expiresAtMs: Date.now() + expiresIn * 1000,
      sellerId,
      nickname,
      scope: String(tokenData.scope || ''),
      updatedAtBr: dateTimeBr,
    };
    const payloadCifrado = encryptTokenPayload(tokenPayload);

    const gAccessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(gAccessToken);

    const tokenHeaders = await ensureSheetHeaderRowIncludesColumns(
      gAccessToken,
      spreadsheetId,
      TAB_TOKENS_OAUTH_CIFRADOS,
      HEADERS_TOKENS_OAUTH_CIFRADOS
    );

    const existingTokenRows = await readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_TOKENS_OAUTH_CIFRADOS,
      tokenHeaders
    );

    const matchedTokenRow = existingTokenRows.find(
      (r) =>
        String(r.Usuario || '').trim().toLowerCase() === usuario.toLowerCase() &&
        (String(r.Conta_ID || '').trim().toLowerCase() ===
          contaId.toLowerCase() ||
          String(r.Seller_ID || '').trim() === sellerId)
    );

    if (matchedTokenRow && matchedTokenRow.__sheetRow) {
      await updateSheetRowValues(
        gAccessToken,
        spreadsheetId,
        TAB_TOKENS_OAUTH_CIFRADOS,
        Number(matchedTokenRow.__sheetRow),
        alignRecordToHeaders(tokenHeaders, {
          Usuario: usuario,
          Conta_ID: contaId,
          Seller_ID: sellerId,
          Payload_Cifrado: payloadCifrado,
          Atualizado_Em: dateTimeBr,
        })
      );
    } else {
      await appendSheetRows(
        gAccessToken,
        spreadsheetId,
        TAB_TOKENS_OAUTH_CIFRADOS,
        [
          alignRecordToHeaders(tokenHeaders, {
            Usuario: usuario,
            Conta_ID: contaId,
            Seller_ID: sellerId,
            Payload_Cifrado: payloadCifrado,
            Atualizado_Em: dateTimeBr,
          }),
        ]
      );
    }

    const contasHeaders = await ensureSheetHeaderRowIncludesColumns(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );

    const existingContasRows = await readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      contasHeaders
    );

    const matchedContaRow = existingContasRows.find(
      (r) =>
        String(r.Usuario || '').trim().toLowerCase() ===
          usuario.toLowerCase() &&
        (String(r.Conta_ID || '').trim().toLowerCase() ===
          contaId.toLowerCase() ||
          String(r.Seller_ID || '').trim() === sellerId)
    );

    if (matchedContaRow && matchedContaRow.__sheetRow) {
      await updateSheetRowValues(
        gAccessToken,
        spreadsheetId,
        TAB_CONTAS_CONECTADAS,
        Number(matchedContaRow.__sheetRow),
        alignRecordToHeaders(contasHeaders, {
          Usuario: usuario,
          Conta_ID: contaId,
          Nome_Conta: nomeConta,
          Marketplace: 'Mercado Livre',
          Seller_ID: sellerId,
          Status: 'Ativa',
          Modo_Conexao: 'OAuth',
          Atualizado_Em: dateTimeBr,
          ID_Conta: contaId,
        })
      );
    } else {
      await appendSheetRows(
        gAccessToken,
        spreadsheetId,
        TAB_CONTAS_CONECTADAS,
        [
          alignRecordToHeaders(contasHeaders, {
            Usuario: usuario,
            Conta_ID: contaId,
            Nome_Conta: nomeConta,
            Marketplace: 'Mercado Livre',
            Seller_ID: sellerId,
            Status: 'Ativa',
            Modo_Conexao: 'OAuth',
            Atualizado_Em: dateTimeBr,
            ID_Conta: contaId,
          }),
        ]
      );
    }

    // Inicia sincronização automática dos anúncios e promoções reais da conta conectada em segundo plano
    syncMlAccountItems(usuario, contaId, { force: true }).catch((syncErr) => {
      console.warn(
        '[ML OAuth] Falha na sincronização inicial da conta:',
        syncErr
      );
    });

    res.status(200).type('html').send(
      renderMlOAuthCallbackHtml(true, undefined, {
        contaId,
        nomeConta,
        sellerId,
        usuario,
      })
    );
  } catch (err) {
    console.error('[ML OAuth] Erro no callback:', err);
    res
      .status(500)
      .type('html')
      .send(
        renderMlOAuthCallbackHtml(
          false,
          err instanceof Error
            ? err.message
            : 'Erro interno no processamento do callback OAuth.'
        )
      );
  }
}

async function handleMlOAuthStatus(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  const clientId = String(process.env['ML_CLIENT_ID'] || '').trim();
  const clientSecret = String(process.env['ML_CLIENT_SECRET'] || '').trim();
  const redirectUri = getMlRedirectUri();

  res.status(200).json({
    ok: true,
    configured: Boolean(clientId && clientSecret),
    clientIdConfigured: Boolean(clientId),
    clientSecretConfigured: Boolean(clientSecret),
    redirectUri,
    usuario: user ? user.usuario : undefined,
  });
}

function invalidateMlCachesForAccount(usuario: string, contaId: string): void {
  const userNorm = usuario.trim().toLowerCase();
  const contaNorm = contaId.trim().toLowerCase();
  if (!userNorm) return;

  if (contaNorm) {
    const cacheKey = buildMlMetricsCacheKey(userNorm, contaNorm);
    ML_HOURLY_METRICS_CACHE.delete(cacheKey);
    ML_METRICS_INFLIGHT.delete(cacheKey);
    for (const throttleKey of Array.from(CACHE_SHEET_WRITE_THROTTLE.keys())) {
      if (throttleKey.toLowerCase().endsWith(`:${userNorm}:${contaNorm}`)) {
        CACHE_SHEET_WRITE_THROTTLE.delete(throttleKey);
      }
    }
  }
  invalidateUserMlResponseCaches(userNorm);
}

async function invalidateMlOrderCachesBySellerId(sellerId: string): Promise<number> {
  const cleanSellerId = String(sellerId || '').trim();
  if (!cleanSellerId) return 0;

  const matchedUsers = new Set<string>();
  const matchedPairs = new Set<string>();

  for (const [key, entry] of Array.from(ML_HOURLY_METRICS_CACHE.entries())) {
    const entrySeller = String(entry.sellerId || '').trim();
    const entryConta = String(entry.contaId || '').trim();
    if (entrySeller === cleanSellerId || entryConta === cleanSellerId) {
      ML_HOURLY_METRICS_CACHE.delete(key);
      ML_METRICS_INFLIGHT.delete(key);
      matchedPairs.add(key);
      if (entry.usuario) {
        matchedUsers.add(entry.usuario.trim().toLowerCase());
      }
    }
  }

  for (const u of matchedUsers) {
    invalidateUserMlResponseCaches(u);
  }
  for (const pairKey of matchedPairs) {
    const [u, c] = pairKey.split('::');
    if (u && c) {
      for (const throttleKey of Array.from(CACHE_SHEET_WRITE_THROTTLE.keys())) {
        if (throttleKey.toLowerCase().endsWith(`:${u}:${c}`)) {
          CACHE_SHEET_WRITE_THROTTLE.delete(throttleKey);
        }
      }
    }
  }

  try {
    const gAccessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(gAccessToken);
    const rows = await readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    for (const r of rows) {
      const rowSeller = String(r.Seller_ID || '').trim();
      const rowConta = String(r.Conta_ID || '').trim();
      const rowUser = String(r.Usuario || '').trim();
      if (!rowUser) continue;
      if (rowSeller === cleanSellerId || rowConta === cleanSellerId) {
        const pairKey = buildMlMetricsCacheKey(rowUser, rowConta || rowSeller);
        matchedPairs.add(pairKey);
        matchedUsers.add(rowUser.toLowerCase());
        invalidateMlCachesForAccount(rowUser, rowConta || rowSeller);
      }
    }
  } catch (err) {
    const reason = (err instanceof Error ? err.message : String(err))
      .replace(/\s+/g, ' ')
      .slice(0, 120);
    console.warn(`[ML Webhook] Falha ao consultar Contas_Conectadas para limpar cache (${reason}).`);
  }

  return matchedPairs.size;
}

async function handleMlWebhooks(req: Request, res: Response): Promise<void> {
  res.status(200).json({ ok: true, received: true, timestamp: Date.now() });

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
    string,
    unknown
  >;
  const topic = String(body.topic || '').trim();
  const resource = String(body.resource || '').trim();
  const userId = String(body.user_id || '').trim();
  console.log(
    `[ML Webhook] Recebido topic: ${topic}, resource: ${resource}, user_id: ${userId}`
  );

  const normalizedTopic = topic.toLowerCase();
  const shouldInvalidateCache =
    normalizedTopic === 'orders_v2' ||
    normalizedTopic === 'items' ||
    normalizedTopic === 'items_prices' ||
    normalizedTopic === 'stock-locations';

  if (shouldInvalidateCache && userId) {
    try {
      const cleared = await invalidateMlOrderCachesBySellerId(userId);
      console.log(
        `[ML Webhook] Cache invalidado imediatamente para topic=${topic} seller_id=${userId} (${cleared} conta(s)).`
      );
    } catch (err) {
      const reason = (err instanceof Error ? err.message : String(err))
        .replace(/\s+/g, ' ')
        .slice(0, 120);
      console.warn(`[ML Webhook] Erro ao invalidar cache de ${topic} (${reason}).`);
    }
  }
}

function parseBrasiliaDateToTimestamp(dateStr: string): number {
  const clean = String(dateStr || '').trim();
  if (!clean) return 0;
  const m = clean.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/
  );
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]);
    const year = Number(m[3]);
    const hours = Number(m[4] || 0);
    const minutes = Number(m[5] || 0);
    const seconds = Number(m[6] || 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    const brIso = `${year}-${pad(month)}-${pad(day)}T${pad(hours)}:${pad(minutes)}:${pad(seconds)}-03:00`;
    const parsedBr = Date.parse(brIso);
    return Number.isNaN(parsedBr) ? 0 : parsedBr;
  }
  const parsed = Date.parse(clean);
  return isNaN(parsed) ? 0 : parsed;
}

function isOlderThan24Hours(dateStr: string | undefined): boolean {
  if (!dateStr || !dateStr.trim()) return true;
  const ts = parseBrasiliaDateToTimestamp(dateStr);
  if (!ts) return true;
  return Date.now() - ts >= 24 * 60 * 60 * 1000;
}

interface MlItemPromotionDetail {
  status: 'started' | 'candidate' | 'none';
  nome: string;
  precoPromocional: number;
  descontoPct: number;
  tipo: string;
  permissionDenied?: boolean;
}

interface MlSellerPromotionCampaignSummary {
  id: string;
  nome: string;
  tipo: string;
  status: string;
  dataInicio: string;
  dataFim: string;
}

const ML_LISTING_PRICE_FEE_CACHE_TTL_MS = 60 * 60 * 1000;
const ML_LISTING_PRICE_FEE_CACHE = new Map<
  string,
  { cachedAtMs: number; fee: ParsedMlListingPriceFee }
>();
const ML_LISTING_PRICE_FEE_INFLIGHT = new Map<
  string,
  Promise<ParsedMlListingPriceFee>
>();

async function fetchMlOfficialListingFee(params: {
  accessToken?: string;
  categoryId?: string;
  listingTypeId?: string;
  price: number;
  catalogListing?: boolean;
}): Promise<ParsedMlListingPriceFee> {
  const price = Number(Math.max(0, Number(params.price) || 0).toFixed(2));
  const categoryId = String(params.categoryId || '').trim().toUpperCase();
  const listingTypeId = String(params.listingTypeId || '').trim().toLowerCase();
  const fallback = parseMlListingPriceFee({
    apiJson: null,
    price,
    listingTypeId,
    catalogListing: params.catalogListing,
  });

  if (!params.accessToken || !categoryId || !listingTypeId || price <= 0) {
    return fallback;
  }

  const cacheKey = `${categoryId}::${listingTypeId}::${price.toFixed(2)}`;
  const cached = ML_LISTING_PRICE_FEE_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.cachedAtMs < ML_LISTING_PRICE_FEE_CACHE_TTL_MS) {
    return cached.fee;
  }

  const inflight = ML_LISTING_PRICE_FEE_INFLIGHT.get(cacheKey);
  if (inflight) return inflight;

  const runner = (async (): Promise<ParsedMlListingPriceFee> => {
    try {
      const url = `https://api.mercadolibre.com/sites/MLB/listing_prices?price=${encodeURIComponent(
        price.toFixed(2)
      )}&category_id=${encodeURIComponent(categoryId)}&listing_type_id=${encodeURIComponent(
        listingTypeId
      )}`;
      let resp = await fetch(url, {
        headers: {
          Authorization: `Bearer ${params.accessToken}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(6000),
      });
      if (resp.status === 401 || resp.status === 403) {
        resp = await fetch(url, {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(6000),
        });
      }
      if (!resp.ok) return fallback;
      const json = (await resp.json().catch(() => null)) as unknown;
      const parsed = parseMlListingPriceFee({
        apiJson: json,
        price,
        listingTypeId,
        catalogListing: params.catalogListing,
      });
      if (parsed.source === 'listing_prices') {
        ML_LISTING_PRICE_FEE_CACHE.set(cacheKey, {
          cachedAtMs: Date.now(),
          fee: parsed,
        });
      }
      return parsed;
    } catch {
      return fallback;
    } finally {
      ML_LISTING_PRICE_FEE_INFLIGHT.delete(cacheKey);
    }
  })();

  ML_LISTING_PRICE_FEE_INFLIGHT.set(cacheKey, runner);
  return runner;
}

const ML_SELLER_SHIPPING_CACHE_TTL_MS = 60 * 60 * 1000;
const ML_SELLER_SHIPPING_CACHE = new Map<
  string,
  { cachedAtMs: number; shipping: ParsedMlSellerShippingCost }
>();
const ML_SELLER_SHIPPING_INFLIGHT = new Map<
  string,
  Promise<ParsedMlSellerShippingCost>
>();

async function fetchMlOfficialSellerShippingCost(params: {
  accessToken?: string;
  sellerId?: string;
  itemId: string;
  price: number;
  freeShipping?: boolean;
}): Promise<ParsedMlSellerShippingCost> {
  const price = Number(Math.max(0, Number(params.price) || 0).toFixed(2));
  const itemId = normalizeMlAdId(params.itemId) || String(params.itemId || '').trim().toUpperCase();
  const sellerId = String(params.sellerId || '').trim();

  if (params.freeShipping === false) {
    return parseMlOfficialSellerShippingCost({ apiJson: null, freeShipping: false });
  }
  if (params.freeShipping !== true && price < 79) {
    return parseMlOfficialSellerShippingCost({ apiJson: null, freeShipping: false });
  }
  if (!params.accessToken || !sellerId || !itemId || price <= 0) {
    return parseMlOfficialSellerShippingCost({ apiJson: null, freeShipping: params.freeShipping });
  }

  const cacheKey = `${sellerId}::${itemId}::${price.toFixed(2)}::${params.freeShipping ? '1' : 'u'}`;
  const cached = ML_SELLER_SHIPPING_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.cachedAtMs < ML_SELLER_SHIPPING_CACHE_TTL_MS) {
    return cached.shipping;
  }

  const inflight = ML_SELLER_SHIPPING_INFLIGHT.get(cacheKey);
  if (inflight) return inflight;

  const runner = (async (): Promise<ParsedMlSellerShippingCost> => {
    try {
      const url = `https://api.mercadolibre.com/users/${encodeURIComponent(
        sellerId
      )}/shipping_options/free?item_id=${encodeURIComponent(
        itemId
      )}&price=${encodeURIComponent(price.toFixed(2))}`;
      const resp = await fetch(url, {
        headers: {
          Authorization: `Bearer ${params.accessToken}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(6000),
      });
      if (!resp.ok) {
        return parseMlOfficialSellerShippingCost({ apiJson: null, freeShipping: params.freeShipping });
      }
      const json = (await resp.json().catch(() => null)) as unknown;
      const parsed = parseMlOfficialSellerShippingCost({
        apiJson: json,
        freeShipping: true,
      });
      if (parsed.source === 'shipping_options_free') {
        ML_SELLER_SHIPPING_CACHE.set(cacheKey, {
          cachedAtMs: Date.now(),
          shipping: parsed,
        });
      }
      return parsed;
    } catch {
      return parseMlOfficialSellerShippingCost({ apiJson: null, freeShipping: params.freeShipping });
    } finally {
      ML_SELLER_SHIPPING_INFLIGHT.delete(cacheKey);
    }
  })();

  ML_SELLER_SHIPPING_INFLIGHT.set(cacheKey, runner);
  return runner;
}

async function fetchMlSellerPromotionCampaigns(
  accessToken: string,
  sellerId: string
): Promise<{
  campaigns: MlSellerPromotionCampaignSummary[];
  permissionDenied: boolean;
}> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    let resp: globalThis.Response;
    try {
      resp = await fetch(
        `https://api.mercadolibre.com/seller-promotions/users/${encodeURIComponent(
          sellerId
        )}?app_version=v2`,
        {
          headers: buildMlPromotionsHeaders(accessToken),
          signal: controller.signal,
        }
      );
    } finally {
      clearTimeout(timeout);
    }

    if (resp.status === 401 || resp.status === 403) {
      return { campaigns: [], permissionDenied: true };
    }
    if (!resp.ok) {
      return { campaigns: [], permissionDenied: false };
    }

    const uJson = (await resp.json().catch(() => null)) as
      | { results?: Array<Record<string, unknown>> }
      | Array<Record<string, unknown>>
      | null;
    const promoArr = Array.isArray(uJson)
      ? uJson
      : Array.isArray(uJson?.results)
        ? uJson.results
        : [];

    const campaigns: MlSellerPromotionCampaignSummary[] = promoArr
      .map((cp) => ({
        id: String(cp.id || '').trim(),
        nome: String(cp.name || cp.type || 'Campanha ML').trim(),
        tipo: String(cp.type || '').trim(),
        status: String(cp.status || '').trim(),
        dataInicio: String(cp.start_date || '').trim(),
        dataFim: String(cp.finish_date || '').trim(),
      }))
      .filter((c) => Boolean(c.id || c.nome));

    return { campaigns, permissionDenied: false };
  } catch {
    return { campaigns: [], permissionDenied: false };
  }
}

async function fetchMlPromotionCampaignItems(
  accessToken: string,
  campaign: MlSellerPromotionCampaignSummary
): Promise<{
  items: Array<Record<string, unknown>>;
  permissionDenied: boolean;
}> {
  const out: Array<Record<string, unknown>> = [];
  if (!campaign.id) return { items: out, permissionDenied: false };

  let searchAfter = '';
  let pages = 0;
  try {
    do {
      const qs = new URLSearchParams();
      qs.set('app_version', 'v2');
      qs.set('limit', '50');
      if (campaign.tipo) {
        qs.set('promotion_type', campaign.tipo);
      }
      if (searchAfter) {
        qs.set('search_after', searchAfter);
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      let resp: globalThis.Response;
      try {
        resp = await fetch(
          `https://api.mercadolibre.com/seller-promotions/promotions/${encodeURIComponent(
            campaign.id
          )}/items?${qs.toString()}`,
          {
            headers: buildMlPromotionsHeaders(accessToken),
            signal: controller.signal,
          }
        );
      } finally {
        clearTimeout(timeout);
      }

      if (resp.status === 401 || resp.status === 403) {
        return { items: out, permissionDenied: true };
      }
      if (!resp.ok) break;

      const json = (await resp.json().catch(() => null)) as
        | {
            results?: Array<Record<string, unknown>>;
            paging?: { searchAfter?: string; search_after?: string; total?: number };
          }
        | Array<Record<string, unknown>>
        | null;

      const pageItems = Array.isArray(json)
        ? json
        : Array.isArray(json?.results)
          ? json.results
          : [];
      for (const entry of pageItems) {
        out.push({
          ...entry,
          __campaignId: campaign.id,
          __campaignName: campaign.nome,
          __campaignType: campaign.tipo,
        });
      }

      const nextCursor =
        !Array.isArray(json) && json?.paging
          ? String(json.paging.searchAfter || json.paging.search_after || '').trim()
          : '';
      if (!nextCursor || nextCursor === searchAfter || pageItems.length === 0) {
        break;
      }
      searchAfter = nextCursor;
      pages += 1;
    } while (pages < 4);

    return { items: out, permissionDenied: false };
  } catch {
    return { items: out, permissionDenied: false };
  }
}

async function fetchMlItemPromotionsRaw(
  accessToken: string,
  itemId: string
): Promise<{
  items: Array<Record<string, unknown>>;
  permissionDenied: boolean;
}> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    let resp: globalThis.Response;
    try {
      resp = await fetch(
        `https://api.mercadolibre.com/seller-promotions/items/${encodeURIComponent(
          itemId
        )}?app_version=v2`,
        {
          headers: buildMlPromotionsHeaders(accessToken),
          signal: controller.signal,
        }
      );
    } finally {
      clearTimeout(timeout);
    }
    if (resp.status === 401 || resp.status === 403) {
      return { items: [], permissionDenied: true };
    }
    if (!resp.ok) {
      return { items: [], permissionDenied: false };
    }
    const raw = (await resp.json().catch(() => [])) as unknown;
    const arr = Array.isArray(raw)
      ? (raw as Array<Record<string, unknown>>)
      : raw && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>).results)
        ? ((raw as Record<string, unknown>).results as Array<Record<string, unknown>>)
        : [];
    return { items: arr, permissionDenied: false };
  } catch {
    return { items: [], permissionDenied: false };
  }
}

async function fetchMlItemPromotions(
  accessToken: string,
  itemId: string
): Promise<MlItemPromotionDetail> {
  const fallback: MlItemPromotionDetail = {
    status: 'none',
    nome: '',
    precoPromocional: 0,
    descontoPct: 0,
    tipo: '',
  };
  const { items: data, permissionDenied } = await fetchMlItemPromotionsRaw(
    accessToken,
    itemId
  );
  if (permissionDenied) {
    return { ...fallback, permissionDenied: true };
  }
  const parsedEntries = data
    .map((rawPromo) =>
      parseStrictOfficialMlPromotionEntry({
        rawPromo,
        itemId,
      })
    )
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const active = parsedEntries.find((p) => p.status === 'started');
  if (active) {
    return {
      status: 'started',
      nome: active.promocaoNome,
      precoPromocional: active.dealPrice,
      descontoPct: active.descontoPct,
      tipo: active.promocaoTipo,
    };
  }

  const candidate = parsedEntries.find((p) => p.status === 'candidate');
  if (candidate) {
    return {
      status: 'candidate',
      nome: candidate.promocaoNome,
      precoPromocional: candidate.dealPrice,
      descontoPct: candidate.descontoPct,
      tipo: candidate.promocaoTipo,
    };
  }

  return fallback;
}

interface SyncAccountResult {
  contaId: string;
  nomeConta: string;
  sellerId: string;
  totalSynced: number;
  changelogCount: number;
  avisoPermissao?: string;
  error?: string;
}

async function fetchAllMlSellerItemIds(params: {
  accessToken: string;
  sellerId: string;
  statusParam: string;
  maxItems?: number;
  logPrefix?: string;
  onHttpError?: (status: number) => void;
}): Promise<{ ids: string[]; failed: boolean; rateLimited: boolean }> {
  const {
    accessToken,
    sellerId,
    statusParam,
    maxItems = 5000,
    logPrefix = '[ML Search]',
    onHttpError,
  } = params;

  const seen = new Set<string>();
  const ids: string[] = [];
  const limit = 50;
  let offset = 0;
  let total = 0;
  let failed = false;
  let rateLimited = false;

  const pushUnique = (list: string[]) => {
    for (const raw of list) {
      const norm = String(raw || '').trim().toUpperCase();
      if (!norm || seen.has(norm)) continue;
      seen.add(norm);
      ids.push(norm);
    }
  };

  const fetchWithTimeout = async (url: string): Promise<globalThis.Response> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    try {
      return await fetch(url, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  };

  // Fase 1: paginação por offset até paging.total (ou 1000, limite do offset padrão do ML)
  let switchToScan = false;
  do {
    const searchUrl = `https://api.mercadolibre.com/users/${sellerId}/items/search?status=${statusParam}&limit=${limit}&offset=${offset}`;
    let sResp: globalThis.Response;
    try {
      sResp = await fetchWithTimeout(searchUrl);
    } catch {
      failed = true;
      break;
    }
    if (!sResp.ok) {
      if (sResp.status >= 400) onHttpError?.(sResp.status);
      if (sResp.status === 429) rateLimited = true;
      if (sResp.status === 400 && offset >= 950) {
        switchToScan = true;
      } else {
        failed = true;
        console.warn(`${logPrefix} Erro search HTTP ${sResp.status} (offset=${offset})`);
      }
      break;
    }
    const sData = (await sResp.json().catch(() => ({}))) as {
      results?: string[];
      paging?: { total?: number; offset?: number; limit?: number };
    };
    const results = Array.isArray(sData.results) ? sData.results : [];
    pushUnique(results);
    total = Number(sData.paging?.total) || ids.length;
    offset += results.length > 0 ? results.length : limit;

    if (total > 1000 && offset >= 1000) {
      switchToScan = true;
      break;
    }
    if (results.length === 0 || offset >= total || ids.length >= maxItems) {
      break;
    }
  } while (offset < total);

  // Fase 2: se a conta tiver > 1000 anúncios, usa search_type=scan + scroll_id para carregar 100%
  if (switchToScan && ids.length < maxItems) {
    let scrollId = '';
    for (let page = 0; page < 120 && ids.length < maxItems; page += 1) {
      const scanUrl = scrollId
        ? `https://api.mercadolibre.com/users/${sellerId}/items/search?status=${statusParam}&search_type=scan&limit=100&scroll_id=${encodeURIComponent(scrollId)}`
        : `https://api.mercadolibre.com/users/${sellerId}/items/search?status=${statusParam}&search_type=scan&limit=100`;
      let scResp: globalThis.Response;
      try {
        scResp = await fetchWithTimeout(scanUrl);
      } catch {
        break;
      }
      if (!scResp.ok) {
        if (scResp.status >= 400) onHttpError?.(scResp.status);
        if (scResp.status === 429) rateLimited = true;
        break;
      }
      const scData = (await scResp.json().catch(() => ({}))) as {
        results?: string[];
        scroll_id?: string;
      };
      const results = Array.isArray(scData.results) ? scData.results : [];
      if (results.length === 0) break;
      pushUnique(results);
      const nextScroll = String(scData.scroll_id || '').trim();
      if (!nextScroll) break;
      scrollId = nextScroll;
    }
  }

  return { ids, failed, rateLimited };
}

async function syncMlAccountItems(
  usuario: string,
  contaId: string,
  _options?: { force?: boolean }
): Promise<SyncAccountResult> {
  const userNorm = usuario.trim().toLowerCase();
  const tokenInfo = await getValidMlOAuthTokenForAccount(usuario, contaId);
  if (!tokenInfo || !tokenInfo.accessToken) {
    return {
      contaId,
      nomeConta: contaId,
      sellerId: '',
      totalSynced: 0,
      changelogCount: 0,
      error: 'Token OAuth não encontrado ou inválido para esta conta.',
    };
  }

  const { accessToken, sellerId, nickname } = tokenInfo;
  const gAccessToken = await getGoogleAccessToken();
  const spreadsheetId = await resolveSpreadsheetId(gAccessToken);

  // 1) Buscar 100% dos IDs de anúncios ativos e pausados (sem corte de 400)
  const { ids: allItemIds } = await fetchAllMlSellerItemIds({
    accessToken,
    sellerId,
    statusParam: 'active,paused',
    logPrefix: '[ML Sync]',
  });

  if (allItemIds.length === 0) {
    return {
      contaId,
      nomeConta: nickname || contaId,
      sellerId,
      totalSynced: 0,
      changelogCount: 0,
    };
  }

  // 2) Multiget de detalhes dos anúncios em blocos de até 20
  interface RawMlItemDetail {
    id: string;
    title: string;
    price: number;
    originalPrice: number;
    availableQuantity: number;
    soldQuantity: number;
    listingTypeId: string;
    catalogListing: boolean;
    permalink: string;
    thumbnail: string;
    picturesCount: number;
    sellerSku: string;
    isFull: boolean;
  }

  const itemsDetails: RawMlItemDetail[] = [];
  for (let i = 0; i < allItemIds.length; i += 20) {
    const chunk = allItemIds.slice(i, i + 20);
    const mResp = await fetch(
      `https://api.mercadolibre.com/items?ids=${chunk.join(',')}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
      }
    );
    if (!mResp.ok) continue;
    const mData = (await mResp.json().catch(() => [])) as Array<{
      code?: number;
      body?: Record<string, unknown>;
    }>;
    if (!Array.isArray(mData)) continue;

    for (const entry of mData) {
      if (entry.code !== 200 || !entry.body) continue;
      const b = entry.body;
      const id = String(b.id || '').trim();
      if (!id) continue;
      const extracted = extractMlItemMetadataFromApiBody(b);
      const title = extracted?.title || String(b.title || '').trim();
      const price = Number(b.price) || 0;
      const originalPrice =
        Number(b.original_price || b.base_price || b.price) || price;
      const availableQuantity = Math.max(
        0,
        Math.round(Number(b.available_quantity) || 0)
      );
      const soldQuantity = Math.max(
        0,
        Math.round(Number(b.sold_quantity) || 0)
      );
      const listingTypeId = String(b.listing_type_id || '').trim();
      const catalogListing = Boolean(b.catalog_listing);
      const permalink = resolveMlOfficialPermalink(extracted?.permalink || b.permalink, id);
      const pictures = Array.isArray(b.pictures) ? b.pictures : [];
      const picturesCount = Math.max(1, pictures.length);
      const sellerSku = extracted?.sellerSku || extractMlSellerSkuFromItemBody(b);
      const thumbnail = extracted?.thumbnail || '';

      const shippingObj = (b.shipping && typeof b.shipping === 'object'
        ? (b.shipping as Record<string, unknown>)
        : {}) as Record<string, unknown>;
      const isFull =
        String(shippingObj.logistic_type || '').toLowerCase() === 'fulfillment';

      itemsDetails.push({
        id,
        title,
        price,
        originalPrice,
        availableQuantity,
        soldQuantity,
        listingTypeId,
        catalogListing,
        permalink,
        thumbnail,
        picturesCount,
        sellerSku,
        isFull,
      });
    }
  }

  // 3) Varredura completa de promoções (campanhas do usuário + /promotions/{id}/items + /items/{item_id})
  const promoMap = new Map<string, MlItemPromotionDetail>();
  let promoPermissionDenied = false;

  const userCampRes = await fetchMlSellerPromotionCampaigns(accessToken, sellerId);
  if (userCampRes.permissionDenied) {
    promoPermissionDenied = true;
  }
  const activeOrCandidateCampaigns = userCampRes.campaigns
    .filter((c) => {
      const st = c.status.toLowerCase();
      return !st || st === 'started' || st === 'active' || st === 'pending' || st === 'candidate';
    })
    .slice(0, 15);

  for (let i = 0; i < activeOrCandidateCampaigns.length; i += 5) {
    const campChunk = activeOrCandidateCampaigns.slice(i, i + 5);
    const campItemsResults = await Promise.all(
      campChunk.map((cp) => fetchMlPromotionCampaignItems(accessToken, cp))
    );
    for (const resCamp of campItemsResults) {
      if (resCamp.permissionDenied) {
        promoPermissionDenied = true;
      }
      for (const rawEntry of resCamp.items) {
        const entryItemId = String(rawEntry.id || rawEntry.item_id || '').trim().toUpperCase();
        if (!entryItemId) continue;
        const parsed = parseStrictOfficialMlPromotionEntry({
          rawPromo: rawEntry,
          itemId: entryItemId,
        });
        if (!parsed) continue;
        const existingPromo = promoMap.get(entryItemId);
        if (!existingPromo || (existingPromo.status !== 'started' && parsed.status === 'started')) {
          promoMap.set(entryItemId, {
            status: parsed.status,
            nome: parsed.promocaoNome,
            precoPromocional: parsed.dealPrice,
            descontoPct: parsed.descontoPct,
            tipo: parsed.promocaoTipo,
          });
        }
      }
    }
  }

  for (let i = 0; i < itemsDetails.length; i += 5) {
    const chunk = itemsDetails.slice(i, i + 5);
    const promoResults = await Promise.all(
      chunk.map((item) => fetchMlItemPromotions(accessToken, item.id))
    );
    for (let j = 0; j < chunk.length; j += 1) {
      const itemKey = chunk[j].id.toUpperCase();
      const resPromo = promoResults[j];
      if (resPromo.permissionDenied) {
        promoPermissionDenied = true;
      }
      if (resPromo.status !== 'none') {
        const prevPromo = promoMap.get(itemKey);
        if (!prevPromo || (prevPromo.status !== 'started' && resPromo.status === 'started')) {
          promoMap.set(itemKey, resPromo);
        }
      } else if (!promoMap.has(itemKey)) {
        promoMap.set(itemKey, resPromo);
      }
    }
  }

  // 4) Ler Catalogo_Lojas para detectar diffs e gravar em Changelog_Anuncios
  const catalogHeaders = await ensureSheetHeaderRowIncludesColumns(
    gAccessToken,
    spreadsheetId,
    TAB_CATALOGO_LOJAS,
    HEADERS_CATALOGO_LOJAS
  );
  const existingCatalogRows = await readSheetTabRecords(
    gAccessToken,
    spreadsheetId,
    TAB_CATALOGO_LOJAS,
    catalogHeaders
  );

  const existingByItem = new Map<string, Record<string, string>>();
  for (const r of existingCatalogRows) {
    if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) continue;
    const rConta = String(r.Conta_ID || '').trim().toLowerCase();
    if (rConta && rConta !== contaId.toLowerCase()) continue;
    const id = String(r.ID_Anuncio || '').trim();
    if (id) existingByItem.set(id, r);
  }

  const { dateTimeBr } = getBrasiliaDateParts();
  const changelogRows: Array<Array<string | number>> = [];
  const rowsToUpdate: Array<{ sheetRow: number; values: Array<string | number> }> =
    [];
  const rowsToAppend: Array<Array<string | number>> = [];

  for (const item of itemsDetails) {
    const promo = promoMap.get(item.id) || {
      status: 'none' as const,
      nome: '',
      precoPromocional: 0,
      descontoPct: 0,
      tipo: '',
    };
    const existing = existingByItem.get(item.id);

    if (existing) {
      const prevPrice = parseSheetNum(existing.Preco, 0);
      const prevStock = Math.round(parseSheetNum(existing.Estoque, 0));
      const prevPromoStatus = String(existing.Promocao_Status || '')
        .trim()
        .toLowerCase();

      // Diff de Preço
      if (prevPrice > 0 && Math.abs(prevPrice - item.price) >= 0.05) {
        changelogRows.push([
          usuario,
          contaId,
          dateTimeBr,
          item.id,
          sellerId,
          item.sellerSku,
          '🟢 Leitura Direta',
          'Preço',
          formatBrl(prevPrice),
          formatBrl(item.price),
          item.title,
          JSON.stringify({
            tipo: 'diff_preco',
            anterior: prevPrice,
            novo: item.price,
          }),
        ]);
      }

      // Diff de Estoque
      if (Math.abs(prevStock - item.availableQuantity) >= 1) {
        changelogRows.push([
          usuario,
          contaId,
          dateTimeBr,
          item.id,
          sellerId,
          item.sellerSku,
          '🟢 Leitura Direta',
          'Estoque',
          `${prevStock} un.`,
          `${item.availableQuantity} un.`,
          item.title,
          JSON.stringify({
            tipo: 'diff_estoque',
            anterior: prevStock,
            novo: item.availableQuantity,
          }),
        ]);
      }

      // Diff de Promoção
      if (promo.status !== 'none' && promo.status !== prevPromoStatus) {
        changelogRows.push([
          usuario,
          contaId,
          dateTimeBr,
          item.id,
          sellerId,
          item.sellerSku,
          '🟢 Leitura Direta',
          'Promoção',
          existing.Promocao_Nome ||
            (prevPromoStatus === 'started' ? 'Ativa' : 'Sem Promoção'),
          `${promo.status === 'started' ? 'Ativa' : 'Elegível'}: ${promo.nome} (${promo.descontoPct}%)`,
          item.title,
          JSON.stringify({
            tipo: 'diff_promocao',
            status: promo.status,
            nome: promo.nome,
            desconto: promo.descontoPct,
          }),
        ]);
      }

      if (existing.__sheetRow && Number(existing.__sheetRow) >= 2) {
        rowsToUpdate.push({
          sheetRow: Number(existing.__sheetRow),
          values: alignRecordToHeaders(catalogHeaders, {
            Usuario: usuario,
            Data_Hora: dateTimeBr,
            Tipo: 'Minha Loja',
            Nome_Loja: nickname || contaId,
            ID_Anuncio: item.id,
            Titulo: item.title,
            Preco: item.price,
            Estoque: item.availableQuantity,
            Vendas_Periodo: item.soldQuantity,
            Full: item.isFull ? 'Sim' : 'Nao',
            Catalogo: item.catalogListing ? 'Sim' : 'Nao',
            Nota: 4.8,
            Tendencia: 'Estável',
            Escalabilidade: 'Alta',
            URL_Produto: item.permalink,
            Qtd_Fotos: item.picturesCount,
            Conta_ID: contaId,
            Seller_SKU: item.sellerSku,
            Original_Price: item.originalPrice,
            Preco_Promocional: promo.precoPromocional || item.price,
            Promocao_Status:
              promo.status === 'started'
                ? 'Ativa'
                : promo.status === 'candidate'
                  ? 'Elegível'
                  : 'Nenhuma',
            Promocao_Nome: promo.nome,
            Desconto_Pct: promo.descontoPct,
            Thumbnail: item.thumbnail || existing.Thumbnail || '',
          }),
        });
      }
    } else {
      rowsToAppend.push(
        alignRecordToHeaders(catalogHeaders, {
          Usuario: usuario,
          Data_Hora: dateTimeBr,
          Tipo: 'Minha Loja',
          Nome_Loja: nickname || contaId,
          ID_Anuncio: item.id,
          Titulo: item.title,
          Preco: item.price,
          Estoque: item.availableQuantity,
          Vendas_Periodo: item.soldQuantity,
          Full: item.isFull ? 'Sim' : 'Nao',
          Catalogo: item.catalogListing ? 'Sim' : 'Nao',
          Nota: 4.8,
          Tendencia: 'Estável',
          Escalabilidade: 'Alta',
          URL_Produto: item.permalink,
          Qtd_Fotos: item.picturesCount,
          Conta_ID: contaId,
          Seller_SKU: item.sellerSku,
          Original_Price: item.originalPrice,
          Preco_Promocional: promo.precoPromocional || item.price,
          Promocao_Status:
            promo.status === 'started'
              ? 'Ativa'
              : promo.status === 'candidate'
                ? 'Elegível'
                : 'Nenhuma',
          Promocao_Nome: promo.nome,
          Desconto_Pct: promo.descontoPct,
          Thumbnail: item.thumbnail || '',
        })
      );
    }
  }

  // Gravar updates e appends em Catalogo_Lojas
  for (const upd of rowsToUpdate) {
    await updateSheetRowValues(
      gAccessToken,
      spreadsheetId,
      TAB_CATALOGO_LOJAS,
      upd.sheetRow,
      upd.values
    ).catch(() => {});
  }
  if (rowsToAppend.length > 0) {
    await appendSheetRows(
      gAccessToken,
      spreadsheetId,
      TAB_CATALOGO_LOJAS,
      rowsToAppend
    );
  }

  // Gravar Changelog se houver alterações
  if (changelogRows.length > 0) {
    await ensureSheetHeaderRowIncludesColumns(
      gAccessToken,
      spreadsheetId,
      TAB_CHANGELOG_ANUNCIOS,
      HEADERS_CHANGELOG_ANUNCIOS
    );
    await appendSheetRows(
      gAccessToken,
      spreadsheetId,
      TAB_CHANGELOG_ANUNCIOS,
      changelogRows
    );
  }

  // 5) Atualizar Ultima_Sincronizacao em Contas_Conectadas
  const contasHeaders = await ensureSheetHeaderRowIncludesColumns(
    gAccessToken,
    spreadsheetId,
    TAB_CONTAS_CONECTADAS,
    HEADERS_CONTAS_CONECTADAS
  );
  const existingContasRows = await readSheetTabRecords(
    gAccessToken,
    spreadsheetId,
    TAB_CONTAS_CONECTADAS,
    contasHeaders
  );
  const matchedConta = existingContasRows.find(
    (r) =>
      String(r.Usuario || '').trim().toLowerCase() === userNorm &&
      (String(r.Conta_ID || '').trim().toLowerCase() ===
        contaId.toLowerCase() ||
        String(r.Seller_ID || '').trim() === sellerId)
  );
  if (matchedConta && matchedConta.__sheetRow) {
    await updateSheetRowValues(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      Number(matchedConta.__sheetRow),
      alignRecordToHeaders(contasHeaders, {
        Usuario: usuario,
        Conta_ID: contaId,
        Nome_Conta: matchedConta.Nome_Conta || nickname || contaId,
        Marketplace: 'Mercado Livre',
        Seller_ID: sellerId,
        Status: 'Ativa',
        Modo_Conexao: 'OAuth',
        Atualizado_Em: dateTimeBr,
        Ultima_Sincronizacao: dateTimeBr,
        Qtd_Anuncios: itemsDetails.length,
      })
    );
  }

  return {
    contaId,
    nomeConta: nickname || contaId,
    sellerId,
    totalSynced: itemsDetails.length,
    changelogCount: changelogRows.length,
    avisoPermissao: promoPermissionDenied
      ? ML_PROMOTIONS_PERMISSION_WARNING
      : undefined,
  };
}

async function triggerAutoSyncForUserAccounts(usuario: string): Promise<void> {
  try {
    const gAccessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(gAccessToken);
    const contasHeaders = await ensureSheetHeaderRowIncludesColumns(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    const rows = await readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      contasHeaders
    );
    const userAccounts = mapConnectedAccountsForUser(rows, usuario).filter(
      (a) => String(a.modoConexao || '').toLowerCase() === 'oauth'
    );
    for (const acc of userAccounts) {
      if (isOlderThan24Hours(acc.ultimaSincronizacao)) {
        console.log(
          `[ML AutoSync 24h] Sincronizando conta ${acc.contaId} para ${usuario}...`
        );
        await syncMlAccountItems(usuario, acc.contaId, { force: false }).catch(
          (err) => {
            console.warn(
              `[ML AutoSync 24h] Erro ao sincronizar ${acc.contaId}:`,
              err
            );
          }
        );
      }
    }
  } catch (err) {
    console.warn('[ML AutoSync 24h] Erro na verificação automática:', err);
  }
}

async function handleMlSync(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const reqContaId = String(
    body.contaId || body.conta_id || req.query.contaId || ''
  ).trim();
  const force =
    body.force === true ||
    String(body.force || req.query.force || '').toLowerCase() === 'true' ||
    String(req.query.force || '') === '1';

  try {
    const gAccessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(gAccessToken);
    const contasHeaders = await ensureSheetHeaderRowIncludesColumns(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    const rows = await readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      contasHeaders
    );
    const userAccounts = mapConnectedAccountsForUser(rows, user.usuario).filter(
      (a) => String(a.modoConexao || '').toLowerCase() === 'oauth'
    );

    if (userAccounts.length === 0) {
      res.status(400).json({
        error:
          'Nenhuma conta conectada via OAuth encontrada para este usuário. Conecte sua loja do Mercado Livre primeiro.',
      });
      return;
    }

    const accountsToSync = reqContaId
      ? userAccounts.filter(
          (a) => a.contaId.toLowerCase() === reqContaId.toLowerCase()
        )
      : userAccounts;

    if (accountsToSync.length === 0) {
      res.status(404).json({
        error: `Conta "${reqContaId}" não encontrada entre as contas conectadas via OAuth.`,
      });
      return;
    }

    const results: SyncAccountResult[] = [];
    for (const acc of accountsToSync) {
      if (!force && !isOlderThan24Hours(acc.ultimaSincronizacao)) {
        results.push({
          contaId: acc.contaId,
          nomeConta: acc.nomeConta,
          sellerId: acc.sellerId,
          totalSynced: acc.qtdAnuncios || 0,
          changelogCount: 0,
        });
        continue;
      }
      const syncRes = await syncMlAccountItems(user.usuario, acc.contaId, {
        force: true,
      });
      results.push(syncRes);
    }

    const latestRows = await readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      contasHeaders
    );
    const updatedAccounts = mapConnectedAccountsForUser(
      latestRows,
      user.usuario
    );

    const totalSynced = results.reduce((acc, r) => acc + r.totalSynced, 0);
    const totalChangelog = results.reduce(
      (acc, r) => acc + r.changelogCount,
      0
    );

    invalidateUserMlResponseCaches(user.usuario);

    for (const acc of accountsToSync) {
      // Remove o cache inteiro em vez de gravar proximaAtualizacaoEmMs = 0 (que gerava 1969-12-31 21:00:00)
      invalidateMlCachesForAccount(user.usuario, acc.contaId);
      void computeAndCacheMlAccountRealMetrics(user.usuario, acc.contaId, true).catch(
        () => {}
      );
    }

    const promoPermissionWarning = results.find((r) => r.avisoPermissao)?.avisoPermissao;

    res.status(200).json({
      ok: true,
      syncedAccountsCount: results.length,
      totalItemsSynced: totalSynced,
      changelogEntriesCount: totalChangelog,
      results,
      accounts: updatedAccounts,
      ...(promoPermissionWarning
        ? { aviso_permissao: promoPermissionWarning, permissionError: true }
        : {}),
      message: promoPermissionWarning
        ? `Sincronização concluída (${totalSynced} anúncios), porém: ${promoPermissionWarning}`
        : `Sincronização concluída com sucesso: ${totalSynced} anúncios e promoções sincronizados.`,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao sincronizar anúncios e promoções do Mercado Livre.',
    });
  }
}

async function fetchItemStockLocations(
  itemId: string,
  accessToken: string,
  isFull: boolean,
  availableQuantity: number
): Promise<{ estoqueFull: number; estoqueProprio: number }> {
  try {
    const resp = await fetch(
      `https://api.mercadolibre.com/items/${itemId}/stock-locations`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          version: 'v2',
          Accept: 'application/json',
        },
      }
    );

    if (!resp.ok) {
      return isFull
        ? { estoqueFull: availableQuantity, estoqueProprio: 0 }
        : { estoqueFull: 0, estoqueProprio: availableQuantity };
    }

    const data = await resp.json().catch(() => null);
    let fullQty = 0;
    let proprioQty = 0;
    let foundLocations = false;

    const list = Array.isArray(data)
      ? data
      : data && typeof data === 'object' && Array.isArray((data as Record<string, unknown>).locations)
        ? ((data as Record<string, unknown>).locations as unknown[])
        : data && typeof data === 'object' && Array.isArray((data as Record<string, unknown>).stock_locations)
          ? ((data as Record<string, unknown>).stock_locations as unknown[])
          : [];

    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const loc = item as Record<string, unknown>;
      const qty = Number(loc.available_quantity ?? loc.quantity ?? loc.available_stock ?? 0) || 0;
      const type = String(loc.type ?? loc.location_type ?? loc.name ?? loc.network_type ?? '').toLowerCase();
      const logistic = String(loc.logistic_type ?? '').toLowerCase();
      if (type.includes('fulfillment') || type.includes('full') || logistic === 'fulfillment') {
        fullQty += qty;
        foundLocations = true;
      } else {
        proprioQty += qty;
        foundLocations = true;
      }
    }

    if (foundLocations) {
      return { estoqueFull: fullQty, estoqueProprio: proprioQty };
    }

    return isFull
      ? { estoqueFull: availableQuantity, estoqueProprio: 0 }
      : { estoqueFull: 0, estoqueProprio: availableQuantity };
  } catch {
    return isFull
      ? { estoqueFull: availableQuantity, estoqueProprio: 0 }
      : { estoqueFull: 0, estoqueProprio: availableQuantity };
  }
}

async function handleMlDirectStockSync(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const reqContaId = String(body.contaId || body.conta_id || req.query.contaId || '').trim();
  const userNorm = user.usuario.trim().toLowerCase();

  try {
    const gAccessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(gAccessToken);
    const contasHeaders = await ensureSheetHeaderRowIncludesColumns(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    const rows = await readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      contasHeaders
    );
    const userAccounts = mapConnectedAccountsForUser(rows, user.usuario).filter(
      (a) => String(a.modoConexao || '').toLowerCase() === 'oauth'
    );

    if (userAccounts.length === 0) {
      res.status(400).json({
        ok: false,
        error:
          'Nenhuma conta conectada via OAuth encontrada para este usuário. Conecte sua loja do Mercado Livre primeiro.',
      });
      return;
    }

    const targetAccount = reqContaId
      ? userAccounts.find(
          (a) => a.contaId.toLowerCase() === reqContaId.toLowerCase()
        ) || userAccounts[0]
      : userAccounts[0];

    const tokenInfo = await getValidMlOAuthTokenForAccount(user.usuario, targetAccount.contaId);
    if (!tokenInfo || !tokenInfo.accessToken) {
      res.status(401).json({
        ok: false,
        error: `Token OAuth ativo não encontrado ou expirado para a conta "${targetAccount.nomeConta || targetAccount.contaId}". Reconecte a conta no Mercado Livre.`,
      });
      return;
    }

    const { accessToken, sellerId, nickname } = tokenInfo;
    const contaId = targetAccount.contaId;
    const contaNorm = contaId.toLowerCase();

    // 1) Ler tabelas existentes para cruzar com dados do UpSeller e aplicar Trava Anti-Zero
    const [catalogHeaders, estoqueHeaders, skuMapHeaders, changelogHeaders] = await Promise.all([
      ensureSheetHeaderRowIncludesColumns(
        gAccessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        HEADERS_CATALOGO_LOJAS
      ),
      ensureSheetHeaderRowIncludesColumns(
        gAccessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        HEADERS_ESTOQUE_CUSTOS
      ),
      ensureSheetHeaderRowIncludesColumns(
        gAccessToken,
        spreadsheetId,
        TAB_SKU_MAP_RELATIONSHIP,
        HEADERS_SKU_MAP_RELATIONSHIP
      ),
      ensureSheetHeaderRowIncludesColumns(
        gAccessToken,
        spreadsheetId,
        TAB_CHANGELOG_ANUNCIOS,
        HEADERS_CHANGELOG_ANUNCIOS
      ),
    ]);

    const [existingCatalogRows, existingEstoqueRows, skuMapRelRows] = await Promise.all([
      readSheetTabRecords(gAccessToken, spreadsheetId, TAB_CATALOGO_LOJAS, catalogHeaders),
      readSheetTabRecords(gAccessToken, spreadsheetId, TAB_ESTOQUE_CUSTOS, estoqueHeaders),
      readSheetTabRecords(gAccessToken, spreadsheetId, TAB_SKU_MAP_RELATIONSHIP, skuMapHeaders),
    ]);

    const ownedCatalogRows = existingCatalogRows.filter((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
      const rConta = String(r.Conta_ID || '').trim().toLowerCase();
      return !contaNorm || !rConta || rConta === contaNorm;
    });

    const ownedEstoqueRows = existingEstoqueRows.filter((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
      const rConta = String(r.Conta_ID || '').trim().toLowerCase();
      return !contaNorm || !rConta || rConta === contaNorm;
    });

    const existingCatalogByMlb = new Map<string, Record<string, string>>();
    for (const r of ownedCatalogRows) {
      const id = normalizeMlAdId(r.ID_Anuncio || '') || String(r.ID_Anuncio || '').trim().toUpperCase();
      if (id) existingCatalogByMlb.set(id, r);
    }

    const existingEstoqueBySku = new Map<string, Record<string, string>>();
    for (const r of ownedEstoqueRows) {
      const s = normalizeSkuKey(String(r.SKU || ''));
      if (s) existingEstoqueBySku.set(s, r);
    }

    const relByMlb = new Map<string, string>();
    for (const rel of skuMapRelRows) {
      if (String(rel.Usuario || '').trim().toLowerCase() !== userNorm) continue;
      const rConta = String(rel.Conta_ID || '').trim().toLowerCase();
      if (contaNorm && rConta && rConta !== contaNorm) continue;
      const mlb = normalizeMlAdId(rel.MLB_ID || '') || String(rel.MLB_ID || '').trim().toUpperCase();
      const skuUp = String(rel.SKU_UpSeller || '').trim();
      if (mlb && skuUp) relByMlb.set(mlb, skuUp);
    }

    // 2) Buscar 100% dos anúncios da conta no Mercado Livre (sem corte de 400)
    const stockSearch = await fetchAllMlSellerItemIds({
      accessToken,
      sellerId,
      statusParam: 'active,paused',
      logPrefix: '[ML Sincronizar Estoque]',
    });
    const allItemIds = [...stockSearch.ids];
    const searchFailed = stockSearch.failed;

    let statusLeitura: 'direta' | 'parcial' | 'cache_seguro' = 'direta';
    if (searchFailed && allItemIds.length === 0) {
      statusLeitura = 'cache_seguro';
      for (const id of existingCatalogByMlb.keys()) {
        allItemIds.push(id);
      }
    }

    interface SyncedStockItem {
      id: string;
      titulo: string;
      sellerSku: string;
      status: string;
      statusLabel: string;
      estoqueTotal: number;
      estoqueFull: number;
      estoqueProprio: number;
      logisticType: string;
      isFull: boolean;
      catalogo: boolean;
      catalogProductId: string;
      preco: number;
      originalPrice: number;
      permalink: string;
      thumbnail?: string;
      categoryId?: string;
      pesoKg?: number;
      alertaEstoque: 'esgotado' | 'critico' | 'normal';
      vendas30d?: number;
      giroDiarioReal?: number;
      diasCobertura?: number | null;
      alertaCobertura?: StockCoverageStatusTier;
      sugestaoRecompra30d?: number;
      saldoUpSeller?: number | null;
      temDivergencia?: boolean;
      divergenciaQtd?: number;
    }

    const syncedItems: SyncedStockItem[] = [];
    const itemsToFetchStockLocations: Array<{
      item: SyncedStockItem;
      needsDetailedLocation: boolean;
    }> = [];
    const categoryNameCache = new Map<string, string>();

    const parseWeightStringToKg = (rawVal: string): number => {
      const m = String(rawVal || '')
        .trim()
        .match(/(\d+(?:[.,]\d+)?)\s*(kg|g|gr|mg|lb)?/i);
      if (!m) return 0;
      const num = Number(m[1].replace(',', '.'));
      if (!Number.isFinite(num) || num <= 0) return 0;
      const unit = (m[2] || 'kg').toLowerCase();
      if (unit === 'g' || unit === 'gr') return Number((num / 1000).toFixed(3));
      if (unit === 'mg') return Number((num / 1000000).toFixed(4));
      return Number(num.toFixed(3));
    };

    // 3) Consultar itens em lotes de até 20
    for (let i = 0; i < allItemIds.length; i += 20) {
      const chunk = allItemIds.slice(i, i + 20);
      try {
        const mResp = await fetch(
          `https://api.mercadolibre.com/items?ids=${chunk.join(',')}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              Accept: 'application/json',
            },
          }
        );

        if (!mResp.ok) {
          statusLeitura = 'parcial';
          for (const itemId of chunk) {
            const existingCat = existingCatalogByMlb.get(itemId);
            const prevStock = existingCat
              ? Math.max(0, Math.round(parseSheetNum(existingCat.Estoque, 0)))
              : 0;
            const isFull = existingCat
              ? String(existingCat.Full || '').toLowerCase() === 'sim'
              : false;
            const isCat = existingCat
              ? String(existingCat.Catalogo || '').toLowerCase() === 'sim'
              : false;
            syncedItems.push({
              id: itemId,
              titulo: existingCat?.Titulo || itemId,
              sellerSku: existingCat?.Seller_SKU || '',
              status: 'active',
              statusLabel: 'Ativo',
              estoqueTotal: prevStock,
              estoqueFull: isFull ? prevStock : 0,
              estoqueProprio: isFull ? 0 : prevStock,
              logisticType: isFull ? 'fulfillment' : 'default',
              isFull,
              catalogo: isCat,
              catalogProductId: '',
              preco: existingCat ? parseSheetNum(existingCat.Preco, 0) : 0,
              originalPrice: existingCat ? parseSheetNum(existingCat.Original_Price, 0) : 0,
              permalink: existingCat?.URL_Produto || resolveMlOfficialPermalink('', itemId),
              alertaEstoque: prevStock === 0 ? 'esgotado' : prevStock < 5 ? 'critico' : 'normal',
            });
          }
          continue;
        }

        const mData = (await mResp.json().catch(() => [])) as Array<{
          code?: number;
          body?: Record<string, unknown>;
        }>;
        if (!Array.isArray(mData)) continue;

        for (const entry of mData) {
          if (entry.code !== 200 || !entry.body) continue;
          const b = entry.body;
          const id = String(b.id || '').toUpperCase();
          const title = String(b.title || '').trim();
          const status = String(b.status || 'active').trim();
          const availableQuantity = Math.max(0, Math.round(Number(b.available_quantity) || 0));
          const price = Number(b.price) || 0;
          const originalPrice = Number(b.original_price) || price;
          const permalink = resolveMlOfficialPermalink(String(b.permalink || ''), id);
          const pictures = Array.isArray(b.pictures)
            ? (b.pictures as Array<{ secure_url?: string; url?: string }>)
            : [];
          const thumbnail = String(
            pictures[0]?.secure_url || pictures[0]?.url || b.thumbnail || ''
          ).replace(/^http:\/\//, 'https://');
          const sellerSku = extractMlSellerSkuFromItemBody(b);
          const shipping =
            b.shipping && typeof b.shipping === 'object'
              ? (b.shipping as Record<string, unknown>)
              : {};
          const logisticType = String(shipping.logistic_type || 'default').toLowerCase();
          const isFull =
            logisticType === 'fulfillment' ||
            (Array.isArray(b.tags) && (b.tags as string[]).includes('fulfillment'));
          const categoryId = String(b.category_id || '').trim();

          let resolvedPesoKg = 0;
          const rawAttrs = Array.isArray(b.attributes)
            ? (b.attributes as Array<Record<string, unknown>>)
            : [];
          for (const attrId of ['SELLER_PACKAGE_WEIGHT', 'NET_WEIGHT', 'UNIT_WEIGHT', 'WEIGHT']) {
            const foundAttr = rawAttrs.find(
              (a) => String(a.id || '').trim().toUpperCase() === attrId
            );
            if (foundAttr) {
              const valStr = String(foundAttr.value_name || '').trim();
              const kg = parseWeightStringToKg(valStr);
              if (kg > 0) {
                resolvedPesoKg = kg;
                break;
              }
            }
          }
          if (resolvedPesoKg <= 0 && typeof shipping.dimensions === 'string') {
            const dimParts = shipping.dimensions.split(',');
            if (dimParts[1]) {
              const gVal = Number(dimParts[1]);
              if (Number.isFinite(gVal) && gVal > 0) {
                resolvedPesoKg = Number((gVal / 1000).toFixed(3));
              }
            }
          }

          const itemObj: SyncedStockItem = {
            id,
            titulo: title,
            sellerSku,
            status,
            statusLabel: status === 'active' ? 'Ativo' : status === 'paused' ? 'Pausado' : status,
            estoqueTotal: availableQuantity,
            estoqueFull: isFull ? availableQuantity : 0,
            estoqueProprio: isFull ? 0 : availableQuantity,
            logisticType,
            isFull,
            catalogo: Boolean(b.catalog_listing),
            catalogProductId: String(b.catalog_product_id || '').trim(),
            preco: price,
            originalPrice,
            permalink,
            thumbnail,
            categoryId,
            pesoKg: resolvedPesoKg,
            alertaEstoque: availableQuantity === 0 ? 'esgotado' : availableQuantity < 5 ? 'critico' : 'normal',
          };

          syncedItems.push(itemObj);
          if (isFull || availableQuantity > 0) {
            itemsToFetchStockLocations.push({
              item: itemObj,
              needsDetailedLocation: isFull,
            });
          }
        }
      } catch (chunkErr) {
        console.warn('[ML Sincronizar Estoque] Erro chunk items:', chunkErr);
        statusLeitura = 'parcial';
      }
    }

    // 4) Consultar locais de estoque detalhados em lotes concorrentes seguros (5 por vez)
    for (let j = 0; j < itemsToFetchStockLocations.length; j += 5) {
      const locBatch = itemsToFetchStockLocations.slice(j, j + 5);
      await Promise.allSettled(
        locBatch.map(async ({ item }) => {
          const locs = await fetchItemStockLocations(
            item.id,
            accessToken,
            item.isFull,
            item.estoqueTotal
          );
          item.estoqueFull = locs.estoqueFull;
          item.estoqueProprio = locs.estoqueProprio;
        })
      );
    }

    // 4b) Calcular Giro Diário Real (Vendas_30d / 30), Dias de Cobertura e Sugestão de Recompra
    try {
      const cachedMetrics = ML_HOURLY_METRICS_CACHE.get(
        buildMlMetricsCacheKey(user.usuario, contaId)
      );
      const sales30dByItem = new Map<string, number>();
      let hasSalesMap = false;
      if (cachedMetrics && cachedMetrics.items.length > 0) {
        hasSalesMap = true;
        for (const mItem of cachedMetrics.items) {
          sales30dByItem.set(mItem.itemId.toUpperCase(), mItem.janelas.d30.unidades);
        }
      } else {
        const ordersRes = await fetchMlPaidOrdersMetrics(accessToken, sellerId).catch(() => null);
        if (ordersRes && !ordersRes.hadHttpError) {
          hasSalesMap = true;
          for (const [mId, ord] of ordersRes.ordersMap.entries()) {
            sales30dByItem.set(mId.toUpperCase(), ord.d30.unidades);
          }
        }
      }

      if (hasSalesMap) {
        for (const item of syncedItems) {
          const vendas30d = sales30dByItem.get(item.id.toUpperCase()) ?? 0;
          const cov = calculateStockCoverageStats({
            estoqueDisponivel: item.estoqueTotal,
            vendas30d,
            hasSalesData: true,
          });
          item.vendas30d = cov.vendas30d;
          item.giroDiarioReal = cov.giroDiarioReal;
          item.diasCobertura = cov.diasCobertura;
          item.alertaCobertura = cov.alertaCobertura;
          item.sugestaoRecompra30d = cov.sugestaoRecompra30d;
        }
      }
    } catch (covErr) {
      console.warn('[ML Sincronizar Estoque] Aviso cobertura 30d:', covErr);
    }

    // 5) Comparar com saldo do UpSeller e detectar divergências
    let divergenciasCount = 0;
    for (const item of syncedItems) {
      const linkedSku = relByMlb.get(item.id);
      const skuTarget = linkedSku || item.sellerSku || item.id;
      const skuNorm = normalizeSkuKey(skuTarget);
      const matchingEstoque =
        (skuNorm ? existingEstoqueBySku.get(skuNorm) : undefined) ||
        ownedEstoqueRows.find((r) => {
          if (linkedSku && normalizeSkuKey(r.SKU || '') === normalizeSkuKey(linkedSku)) return true;
          if (item.sellerSku && normalizeSkuKey(r.SKU || '') === normalizeSkuKey(item.sellerSku)) return true;
          return normalizeSkuKey(r.SKU || '') === normalizeSkuKey(item.id);
        });

      if (matchingEstoque) {
        const upStock = Math.max(0, Math.round(parseSheetNum(matchingEstoque.Estoque_Atual, 0)));
        item.saldoUpSeller = upStock;
        if (upStock !== item.estoqueTotal) {
          item.temDivergencia = true;
          item.divergenciaQtd = item.estoqueTotal - upStock;
          divergenciasCount++;
        } else {
          item.temDivergencia = false;
          item.divergenciaQtd = 0;
        }
      } else {
        item.saldoUpSeller = null;
        item.temDivergencia = false;
        item.divergenciaQtd = 0;
      }
    }

    // 6) Atualizar Google Sheets (Catalogo_Lojas, Estoque_Custos, Changelog_Anuncios)
    const { dateTimeBr } = getBrasiliaDateParts();
    const changelogRows: Array<Array<string | number>> = [];
    const catalogRowsToUpdate: Array<{ sheetRow: number; values: Array<string | number> }> = [];
    const catalogRowsToAppend: Array<Array<string | number>> = [];

    for (const item of syncedItems) {
      const existing = existingCatalogByMlb.get(item.id);
      if (existing) {
        const prevStock = Math.max(0, Math.round(parseSheetNum(existing.Estoque, 0)));
        if (Math.abs(prevStock - item.estoqueTotal) >= 1) {
          changelogRows.push([
            user.usuario,
            contaId,
            dateTimeBr,
            item.id,
            sellerId,
            item.sellerSku || item.id,
            '🟢 Leitura Direta',
            'Estoque',
            `${prevStock} un.`,
            `${item.estoqueTotal} un.`,
            item.titulo,
            JSON.stringify({
              tipo: 'sincronizacao_estoque',
              anterior: prevStock,
              novo: item.estoqueTotal,
              full: item.estoqueFull,
              proprio: item.estoqueProprio,
              logisticType: item.logisticType,
            }),
          ]);
        }

        if (existing.__sheetRow && Number(existing.__sheetRow) >= 2) {
          catalogRowsToUpdate.push({
            sheetRow: Number(existing.__sheetRow),
            values: alignRecordToHeaders(catalogHeaders, {
              ...existing,
              Usuario: user.usuario,
              Conta_ID: contaId,
              Data_Hora: dateTimeBr,
              ID_Anuncio: item.id,
              Titulo: item.titulo,
              Preco: item.preco > 0 ? item.preco : existing.Preco,
              Estoque: item.estoqueTotal,
              Full: item.isFull ? 'Sim' : 'Nao',
              URL_Produto: item.permalink || existing.URL_Produto,
              Seller_SKU: item.sellerSku || existing.Seller_SKU,
              Thumbnail: item.thumbnail || existing.Thumbnail || '',
            }),
          });
        }
      } else {
        catalogRowsToAppend.push(
          alignRecordToHeaders(catalogHeaders, {
            Usuario: user.usuario,
            Data_Hora: dateTimeBr,
            Tipo: 'Minha Loja',
            Nome_Loja: nickname || contaId,
            ID_Anuncio: item.id,
            Titulo: item.titulo,
            Preco: item.preco,
            Estoque: item.estoqueTotal,
            Vendas_Periodo: 0,
            Full: item.isFull ? 'Sim' : 'Nao',
            Catalogo: 'Nao',
            Nota: 4.8,
            Tendencia: 'Estável',
            Escalabilidade: 'Alta',
            URL_Produto: item.permalink,
            Qtd_Fotos: 1,
            Conta_ID: contaId,
            Seller_SKU: item.sellerSku || item.id,
            Original_Price: item.originalPrice,
            Preco_Promocional: item.preco,
            Promocao_Status: 'Nenhuma',
            Promocao_Nome: '',
            Desconto_Pct: 0,
            Thumbnail: item.thumbnail || '',
          })
        );
      }
    }

    for (const upd of catalogRowsToUpdate) {
      await updateSheetRowValues(
        gAccessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        upd.sheetRow,
        upd.values
      ).catch(() => {});
    }

    if (catalogRowsToAppend.length > 0) {
      await appendSheetRows(
        gAccessToken,
        spreadsheetId,
        TAB_CATALOGO_LOJAS,
        catalogRowsToAppend
      ).catch(() => {});
    }

    // 7) Atualizar Estoque_Custos preservando Custo Médio, Unidades_Kit, Validade e demais campos intactos
    const estoqueRowsToUpdate: Array<{ sheetRow: number; values: Array<string | number> }> = [];
    const estoqueRowsToAppend: Array<Array<string | number>> = [];

    for (const item of syncedItems) {
      const linkedSku = relByMlb.get(item.id);
      const skuTarget = linkedSku || item.sellerSku || item.id;
      const skuNorm = normalizeSkuKey(skuTarget);
      const matchingEstoque =
        (skuNorm ? existingEstoqueBySku.get(skuNorm) : undefined) ||
        ownedEstoqueRows.find((r) => {
          if (linkedSku && normalizeSkuKey(r.SKU || '') === normalizeSkuKey(linkedSku)) return true;
          if (item.sellerSku && normalizeSkuKey(r.SKU || '') === normalizeSkuKey(item.sellerSku)) return true;
          return normalizeSkuKey(r.SKU || '') === normalizeSkuKey(item.id);
        });

      if (matchingEstoque && Number(matchingEstoque.__sheetRow) >= 2) {
        estoqueRowsToUpdate.push({
          sheetRow: Number(matchingEstoque.__sheetRow),
          values: alignRecordToHeaders(estoqueHeaders, {
            ...matchingEstoque,
            Estoque_Atual: item.estoqueTotal,
            Atualizado_Em: dateTimeBr,
          }),
        });
      } else {
        let realCategoryName = item.categoryId || 'Mercado Livre';
        if (item.categoryId) {
          const cachedCat = categoryNameCache.get(item.categoryId);
          if (cachedCat) {
            realCategoryName = cachedCat;
          } else {
            try {
              const catRes = await fetch(
                `https://api.mercadolibre.com/categories/${encodeURIComponent(item.categoryId)}`,
                { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } }
              );
              if (catRes.ok) {
                const cJson = (await catRes.json().catch(() => null)) as Record<string, unknown> | null;
                const name = String(cJson?.name || '').trim();
                if (name) {
                  realCategoryName = name;
                  categoryNameCache.set(item.categoryId, name);
                }
              }
            } catch {
              // mantém categoryId
            }
          }
        }
        estoqueRowsToAppend.push(
          alignRecordToHeaders(
            estoqueHeaders,
            buildEstoqueCustosSheetRecord(user.usuario, {
              contaId,
              sku: item.sellerSku || item.id,
              titulo: item.titulo,
              categoria: realCategoryName,
              marketplace: 'Mercado Livre',
              estoqueAtual: item.estoqueTotal,
              custoCompra: 0,
              pesoKg: item.pesoKg && item.pesoKg > 0 ? item.pesoKg : 0,
              impostoPct: 6,
              precoVendaAtual: item.preco,
              url: item.permalink,
              imagem: item.thumbnail,
              atualizadoEmBr: dateTimeBr,
            })
          )
        );
      }
    }

    for (const upd of estoqueRowsToUpdate) {
      await updateSheetRowValues(
        gAccessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        upd.sheetRow,
        upd.values
      ).catch(() => {});
    }

    if (estoqueRowsToAppend.length > 0) {
      await appendSheetRows(
        gAccessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        estoqueRowsToAppend
      ).catch(() => {});
    }

    // 8) Gravar Changelog se houver alterações de quantidade
    if (changelogRows.length > 0) {
      await appendSheetRows(
        gAccessToken,
        spreadsheetId,
        TAB_CHANGELOG_ANUNCIOS,
        changelogRows
      ).catch(() => {});
    }

    // 9) Atualizar Ultima_Sincronizacao em Contas_Conectadas
    const matchedConta = rows.find(
      (r) =>
        String(r.Usuario || '').trim().toLowerCase() === userNorm &&
        String(r.Conta_ID || '').trim().toLowerCase() === contaNorm
    );
    if (matchedConta && Number(matchedConta.__sheetRow) >= 2) {
      await updateSheetRowValues(
        gAccessToken,
        spreadsheetId,
        TAB_CONTAS_CONECTADAS,
        Number(matchedConta.__sheetRow),
        alignRecordToHeaders(contasHeaders, {
          ...matchedConta,
          Ultima_Sincronizacao: dateTimeBr,
          Qtd_Anuncios: syncedItems.length,
        })
      ).catch(() => {});
    }

    invalidateUserMlResponseCaches(user.usuario);

    const refreshedEstoqueRows = await readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      estoqueHeaders
    );
    const updatedItems = mapInventorySheetRowsForUser(refreshedEstoqueRows, user.usuario, contaId);

    const totalEstoqueML = syncedItems.reduce((s, it) => s + it.estoqueTotal, 0);
    const totalEstoqueFull = syncedItems.reduce((s, it) => s + it.estoqueFull, 0);
    const totalEstoqueProprio = syncedItems.reduce((s, it) => s + it.estoqueProprio, 0);

    res.status(200).json({
      ok: true,
      origemDados: 'leitura_direta',
      seloOrigem: '🟢 Leitura Direta',
      contaId,
      nomeConta: nickname || targetAccount.nomeConta || contaId,
      sellerId,
      totalAnuncios: allItemIds.length,
      totalSincronizados: syncedItems.length,
      totalEstoqueML,
      totalEstoqueFull,
      totalEstoqueProprio,
      changelogCount: changelogRows.length,
      divergenciasCount,
      atualizadoEmBr: dateTimeBr,
      statusLeitura,
      itens: syncedItems,
      items: updatedItems,
      message: `Sincronização de estoque concluída: ${syncedItems.length} anúncio(s), ${totalEstoqueML} un. totais (${totalEstoqueFull} Full / ${totalEstoqueProprio} Próprio).${
        divergenciasCount > 0 ? ` ⚠️ ${divergenciasCount} divergência(s) detectada(s) com UpSeller.` : ''
      }`,
    });
  } catch (err) {
    res.status(503).json({
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao sincronizar estoque direto do Mercado Livre.',
    });
  }
}

// ==============================================================================
// MÉTRICAS REAIS OFICIAIS MERCADO LIVRE (VISITAS + PEDIDOS PAGOS + CACHE 60 MIN)
// ==============================================================================


interface MlRealWindowStats {
  visitas: number;
  unidades: number;
  pedidos: number;
  faturamento: number;
  taxaConversaoPct: number;
}

interface MlDailyPurchasePoint {
  dataBr: string;
  dateKeyBr: string;
  unidades: number;
  pedidos: number;
  faturamento: number;
}

interface MlItemRealMetrics {
  itemId: string;
  contaId: string;
  nomeConta: string;
  sellerId: string;
  sellerSku: string;
  titulo: string;
  url: string;
  thumbnail?: string;
  status: string;
  preco: number;
  originalPrice: number;
  estoqueAtual: number;
  fotos: number;
  full: boolean;
  catalogo: boolean;
  catalogProductId?: string;
  tipoAnuncio: 'Premium' | 'Clássico';
  listingTypeId: string;
  categoryId: string;
  janelas: {
    h24: MlRealWindowStats;
    d7: MlRealWindowStats;
    d15: MlRealWindowStats;
    d30: MlRealWindowStats;
  };
  historicoHorario: number[];
  historicoHorario24h: number[];
  horarioPico: string;
  historicoDiario: MlDailyPurchasePoint[];
  custo_real?: number | null;
  margem_real?: number | null;
  lucro_liquido?: number | null;
  status_custo?: 'Com Custo' | 'Sem Custo';
  acos_ideal?: number | null;
  roas_objetivo?: number | null;
  vendas30d?: number;
  giroDiarioReal?: number;
  diasCobertura?: number | null;
  alertaCobertura?: StockCoverageStatusTier;
  sugestaoRecompra30d?: number;
  tarifa_ml?: number;
  comissaoPct?: number;
  taxaFixa?: number;
  tarifaFonte?: 'listing_prices' | 'fallback';
  mappedSku?: string;
  origemDados: 'leitura_direta';
  seloOrigem: '🟢 Leitura Direta';
}

interface MlAccountRankings {
  maisAcessados: MlItemRealMetrics[];
  maisComprados: MlItemRealMetrics[];
  maiorConversao: MlItemRealMetrics[];
}

interface MlAccountMetricsCacheEntry {
  usuario: string;
  contaId: string;
  nomeConta: string;
  sellerId: string;
  atualizadoEmBr: string;
  atualizadoEmMs: number;
  proximaAtualizacaoEmBr: string;
  proximaAtualizacaoEmMs: number;
  origemDados: string;
  seloOrigem: string;
  statusLeitura?: 'leitura_direta' | 'cache_seguro';
  items: MlItemRealMetrics[];
  dailyVisitsByItem: Map<string, Map<string, number>>;
  dailyOrdersByDate?: Map<string, StrictDailyOrderBucket>;
  rankings: MlAccountRankings;
  resumoGeral: {
    totalAnuncios: number;
    h24: MlRealWindowStats;
    d7: MlRealWindowStats;
    d15: MlRealWindowStats;
    d30: MlRealWindowStats;
  };
}

interface MlTechAttributeEntry {
  id: string;
  name: string;
  valueName: string;
  required: boolean;
  catalogRequired: boolean;
}

interface MlMissingAttributeEntry {
  id: string;
  name: string;
  required: boolean;
  catalogRequired: boolean;
  valueType: string;
}

interface MlOfficialItemDetailPayload {
  ok: true;
  origemDados: 'leitura_direta';
  seloOrigem: '🟢 Leitura Direta';
  pertenceAContaConectada: boolean;
  contaId: string;
  sellerId: string;
  itemId: string;
  title: string;
  price: number;
  originalPrice: number;
  availableQuantity: number;
  status: string;
  permalink: string;
  categoryId: string;
  categoryName: string;
  categoryPath?: string;
  listingTypeId: string;
  tipoAnuncio: 'Premium' | 'Clássico';
  catalogListing: boolean;
  full: boolean;
  logisticType: string;
  sellerSku: string;
  picturesCount: number;
  pictures: Array<{ id: string; url: string }>;
  descricaoAtual: string;
  attributes: MlTechAttributeEntry[];
  atributosChave?: {
    marca?: string;
    linha?: string;
    sabor?: string;
    especieAnimal?: string;
    faseVida?: string;
    pesoUnitario?: string;
    pesoLiquido?: string;
    unidadesPorEmbalagem?: string;
    pesoEmbalagem?: string;
    altura?: string;
    largura?: string;
    comprimento?: string;
    dimensoesEnvio?: string;
  };
  fichaTecnica: {
    totalCategoria: number;
    totalPreenchidos: number;
    totalFaltantes: number;
    obrigatoriosFaltantes: number;
    taxaPreenchimentoPct: number;
    preenchidos: MlTechAttributeEntry[];
    faltantes: MlMissingAttributeEntry[];
  };
  visitas: {
    h24: number;
    d7: number;
    d15: number;
    d30: number;
  };
  vendasReais: {
    h24: MlRealWindowStats;
    d7: MlRealWindowStats;
    d15: MlRealWindowStats;
    d30: MlRealWindowStats;
    historicoHorario: number[];
    historicoDiario: MlDailyPurchasePoint[];
  };
}

const ML_METRICS_CACHE_TTL_MS = 5 * 60 * 1000;
const ML_HOURLY_METRICS_CACHE = new Map<string, MlAccountMetricsCacheEntry>();
const ML_METRICS_INFLIGHT = new Map<
  string,
  { promise: Promise<MlAccountMetricsCacheEntry>; forced: boolean }
>();
let mlHourlySchedulerStarted = false;

function isForceRefreshRequest(req: Request): boolean {
  const body = (
    req.body && typeof req.body === 'object' ? req.body : {}
  ) as Record<string, unknown>;
  const qForce = String(req.query.force ?? '').trim().toLowerCase();
  const qRefresh = String(req.query.refresh ?? '').trim().toLowerCase();
  return (
    req.method === 'POST' ||
    qForce === 'true' ||
    qForce === '1' ||
    qRefresh === 'true' ||
    qRefresh === '1' ||
    body.force === true ||
    body.refresh === true
  );
}

function buildMlMetricsCacheKey(usuario: string, contaId: string): string {
  return `${usuario.trim().toLowerCase()}::${contaId.trim().toLowerCase()}`;
}

function toBrasiliaDateAndHour(tsMs: number): {
  dateKeyBr: string;
  dateDisplayBr: string;
  hourBr: number;
} {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(
    fmt.formatToParts(new Date(tsMs)).map((p) => [p.type, p.value])
  );
  const year = parts.year || '2026';
  const month = parts.month || '01';
  const day = parts.day || '01';
  const hourRaw = Number(parts.hour === '24' ? '00' : parts.hour || '0');
  const hourBr = Math.min(23, Math.max(0, Number.isFinite(hourRaw) ? hourRaw : 0));
  return {
    dateKeyBr: `${year}-${month}-${day}`,
    dateDisplayBr: `${day}/${month}/${year}`,
    hourBr,
  };
}

function formatMsAsBrasiliaDateTime(tsMs: number): string {
  const safeTsMs = isValidEpochTimestampMs(tsMs) ? tsMs : Date.now();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(
    fmt.formatToParts(new Date(safeTsMs)).map((p) => [p.type, p.value])
  );
  const hour = parts.hour === '24' ? '00' : parts.hour || '00';
  return `${parts.year || '2026'}-${parts.month || '01'}-${parts.day || '01'} ${hour}:${parts.minute || '00'}:${parts.second || '00'}`;
}

function sanitizeMlCacheEntryTimestamps(
  entry: MlAccountMetricsCacheEntry
): MlAccountMetricsCacheEntry {
  const validUpdatedMs = isValidEpochTimestampMs(entry.atualizadoEmMs)
    ? entry.atualizadoEmMs
    : Date.now();
  const maxAllowedNextMs = validUpdatedMs + ML_METRICS_CACHE_TTL_MS;
  const rawNextMs = isValidEpochTimestampMs(entry.proximaAtualizacaoEmMs)
    ? entry.proximaAtualizacaoEmMs
    : maxAllowedNextMs;
  const validNextMs = Math.min(rawNextMs, maxAllowedNextMs);
  return {
    ...entry,
    atualizadoEmMs: validUpdatedMs,
    atualizadoEmBr: formatMsAsBrasiliaDateTime(validUpdatedMs),
    proximaAtualizacaoEmMs: validNextMs,
    proximaAtualizacaoEmBr: formatMsAsBrasiliaDateTime(validNextMs),
  };
}

function getBrasiliaIsoOffset(daysAgo: number): string {
  const targetMs = Date.now() - daysAgo * 86400_000;
  const d = new Date(targetMs);
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(
    fmt.formatToParts(d).map((p) => [p.type, p.value])
  );
  const year = parts.year || '2026';
  const month = parts.month || '01';
  const day = parts.day || '01';
  const hour = parts.hour === '24' ? '00' : parts.hour || '00';
  const minute = parts.minute || '00';
  const second = parts.second || '00';
  return `${year}-${month}-${day}T${hour}:${minute}:${second}-03:00`;
}

const CACHE_SHEET_WRITE_THROTTLE = new Map<string, number>();
const CACHE_SHEET_WRITE_LOCKS = new Map<string, Promise<void>>();

async function saveMlMetricsCacheToSheet(
  accessToken: string,
  spreadsheetId: string,
  entry: MlAccountMetricsCacheEntry
): Promise<void> {
  const lockKey = `${spreadsheetId}:${entry.usuario.trim().toLowerCase()}:${entry.contaId.trim().toLowerCase()}`;
  const lastWrittenAt = CACHE_SHEET_WRITE_THROTTLE.get(lockKey) || 0;
  if (Date.now() - lastWrittenAt < 25_000) {
    return;
  }

  const prevLock = CACHE_SHEET_WRITE_LOCKS.get(lockKey) || Promise.resolve();
  const runWrite = prevLock.then(async () => {
    try {
      CACHE_SHEET_WRITE_THROTTLE.set(lockKey, Date.now());
      const headers = await ensureSheetHeaderRowIncludesColumns(
        accessToken,
        spreadsheetId,
        TAB_CACHE_METRICAS_ML,
        HEADERS_CACHE_METRICAS_ML
      );
      const records = await readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_CACHE_METRICAS_ML,
        headers,
        { bypassCache: true }
      );
      const userNorm = entry.usuario.trim().toLowerCase();
      const contaNorm = entry.contaId.trim().toLowerCase();

      const existingRow = records.find(
        (r) =>
          String(r.Usuario || '').trim().toLowerCase() === userNorm &&
          String(r.Conta_ID || '').trim().toLowerCase() === contaNorm
      );

      const compactItemsAll = (entry.items || []).slice(0, 80).map((it) => ({
        itemId: it.itemId,
        contaId: it.contaId,
        nomeConta: it.nomeConta,
        sellerId: it.sellerId,
        sellerSku: it.sellerSku,
        titulo: String(it.titulo || '').slice(0, 110),
        url: it.url,
        thumbnail: it.thumbnail,
        status: it.status,
        preco: it.preco,
        originalPrice: it.originalPrice,
        estoqueAtual: it.estoqueAtual,
        fotos: it.fotos,
        full: it.full,
        catalogo: it.catalogo,
        tipoAnuncio: it.tipoAnuncio,
        listingTypeId: it.listingTypeId,
        categoryId: it.categoryId,
        janelas: it.janelas,
        horarioPico: it.horarioPico,
        origemDados: it.origemDados,
        seloOrigem: it.seloOrigem,
      }));

      const buildCompactJson = (itemLimit: number) =>
        JSON.stringify({
          usuario: entry.usuario,
          contaId: entry.contaId,
          nomeConta: entry.nomeConta,
          sellerId: entry.sellerId,
          atualizadoEmBr: entry.atualizadoEmBr,
          atualizadoEmMs: entry.atualizadoEmMs,
          proximaAtualizacaoEmBr: entry.proximaAtualizacaoEmBr,
          proximaAtualizacaoEmMs: entry.proximaAtualizacaoEmMs,
          origemDados: entry.origemDados,
          seloOrigem: entry.seloOrigem,
          statusLeitura: entry.statusLeitura,
          resumoGeral: entry.resumoGeral,
          items: compactItemsAll.slice(0, itemLimit),
          dailyVisitsByItem: {},
          dailyOrdersByDate: entry.dailyOrdersByDate
            ? Object.fromEntries(entry.dailyOrdersByDate.entries())
            : {},
        }).replace(/\0/g, '');

      // Google Sheets limita cada célula a 50.000 caracteres; garante margem segura <= 45.000
      const MAX_SHEETS_CELL_CHARS = 45000;
      let payloadJson = buildCompactJson(80);
      for (const limit of [50, 30, 15, 8, 3, 0]) {
        if (payloadJson.length <= MAX_SHEETS_CELL_CHARS) break;
        payloadJson = buildCompactJson(limit);
      }
      if (payloadJson.length > MAX_SHEETS_CELL_CHARS) {
        payloadJson = buildCompactJson(0).slice(0, MAX_SHEETS_CELL_CHARS);
      }

      const nowBr = getBrasiliaDateParts().dateTimeBr;
      const rowRecord = {
        Usuario: entry.usuario,
        Conta_ID: entry.contaId,
        Seller_ID: entry.sellerId,
        Data_Hora: nowBr,
        Timestamp_Ms: entry.atualizadoEmMs,
        Payload_JSON: payloadJson,
      };
      const alignedValues = alignRecordToHeaders(headers, rowRecord);

      if (existingRow && existingRow.__sheetRow) {
        const rowNum = Number(existingRow.__sheetRow);
        if (Number.isInteger(rowNum) && rowNum >= 2) {
          try {
            await updateSheetRowValues(
              accessToken,
              spreadsheetId,
              TAB_CACHE_METRICAS_ML,
              rowNum,
              alignedValues
            );
            return;
          } catch {
            // Se o intervalo/linha não existir mais, tenta apensar nova linha abaixo
          }
        }
      }

      await appendSheetRows(accessToken, spreadsheetId, TAB_CACHE_METRICAS_ML, [
        alignedValues,
      ]);
    } catch (err) {
      const compactReason = (err instanceof Error ? err.message : String(err))
        .replace(/\s+/g, ' ')
        .slice(0, 140);
      console.info(
        `[Cache_Metricas_ML] Cache em memória ativo; persistência em planilha adiada (${compactReason}).`
      );
    }
  });

  CACHE_SHEET_WRITE_LOCKS.set(
    lockKey,
    runWrite.catch(() => {})
  );
  await runWrite;
}

async function loadMlMetricsCacheFromSheet(
  accessToken: string,
  spreadsheetId: string,
  usuario: string,
  contaId: string
): Promise<MlAccountMetricsCacheEntry | null> {
  try {
    const headers = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_CACHE_METRICAS_ML,
      HEADERS_CACHE_METRICAS_ML
    );
    const records = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CACHE_METRICAS_ML,
      headers
    );
    const userNorm = usuario.trim().toLowerCase();
    const contaNorm = contaId.trim().toLowerCase();

    const found = records.find(
      (r) =>
        String(r.Usuario || '').trim().toLowerCase() === userNorm &&
        String(r.Conta_ID || '').trim().toLowerCase() === contaNorm
    );
    if (!found || !found.Payload_JSON) return null;

    const parsed = JSON.parse(found.Payload_JSON) as MlAccountMetricsCacheEntry;
    if (parsed && Array.isArray(parsed.items)) {
      const sheetRowTs = Number(found.Timestamp_Ms);
      const rawUpdatedMs = isValidEpochTimestampMs(parsed.atualizadoEmMs)
        ? parsed.atualizadoEmMs
        : isValidEpochTimestampMs(sheetRowTs)
          ? sheetRowTs
          : 0;
      if (!isValidEpochTimestampMs(rawUpdatedMs)) {
        return null;
      }
      // Garante expiração estrita de 5 minutos (300.000 ms) mesmo em registros antigos da planilha
      const clampedNextMs = Math.min(
        isValidEpochTimestampMs(parsed.proximaAtualizacaoEmMs)
          ? parsed.proximaAtualizacaoEmMs
          : rawUpdatedMs + ML_METRICS_CACHE_TTL_MS,
        rawUpdatedMs + ML_METRICS_CACHE_TTL_MS
      );
      parsed.atualizadoEmMs = rawUpdatedMs;
      parsed.atualizadoEmBr = formatMsAsBrasiliaDateTime(rawUpdatedMs);
      parsed.proximaAtualizacaoEmMs = clampedNextMs;
      parsed.proximaAtualizacaoEmBr = formatMsAsBrasiliaDateTime(clampedNextMs);

      parsed.items = parsed.items.map((it) => {
        const normId = normalizeMlAdId(it.itemId) || String(it.itemId || '').trim().toUpperCase();
        const fixWindow = (w?: MlRealWindowStats): MlRealWindowStats =>
          buildMlWindowStats(
            w?.visitas ?? 0,
            w?.unidades ?? 0,
            w?.pedidos ?? 0,
            w?.faturamento ?? 0
          );
        return {
          ...it,
          itemId: normId,
          titulo: resolveRealListingDisplayTitle({
            titulo: it.titulo,
            itemId: normId,
            sellerSku: it.sellerSku,
            permalink: it.url,
          }),
          janelas: {
            h24: fixWindow(it.janelas?.h24),
            d7: fixWindow(it.janelas?.d7),
            d15: fixWindow(it.janelas?.d15),
            d30: fixWindow(it.janelas?.d30),
          },
          historicoHorario: Array.isArray(it.historicoHorario) ? it.historicoHorario : [],
          historicoHorario24h: Array.isArray(it.historicoHorario24h) ? it.historicoHorario24h : [],
          historicoDiario: Array.isArray(it.historicoDiario) ? it.historicoDiario : [],
        };
      });
      parsed.rankings = buildMlAccountRankings(parsed.items, '30d');
      if (parsed.dailyVisitsByItem && !(parsed.dailyVisitsByItem instanceof Map)) {
        const reconstituted = new Map<string, Map<string, number>>();
        for (const [k, obj] of Object.entries(
          parsed.dailyVisitsByItem as unknown as Record<string, Record<string, number>>
        )) {
          reconstituted.set(k, new Map(Object.entries(obj || {})));
        }
        parsed.dailyVisitsByItem = reconstituted;
      }
      if (parsed.dailyOrdersByDate && !(parsed.dailyOrdersByDate instanceof Map)) {
        const reconstitutedOrders = new Map<string, StrictDailyOrderBucket>();
        for (const [k, val] of Object.entries(
          parsed.dailyOrdersByDate as unknown as Record<string, StrictDailyOrderBucket>
        )) {
          if (val && typeof val === 'object') {
            reconstitutedOrders.set(k, {
              dateKeyBr: String(val.dateKeyBr || k),
              faturamento: Number(val.faturamento) || 0,
              unidades: Math.max(0, Math.round(Number(val.unidades) || 0)),
              pedidos: Math.max(0, Math.round(Number(val.pedidos) || 0)),
            });
          }
        }
        parsed.dailyOrdersByDate = reconstitutedOrders;
      }
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function computePeakHourLabel(hourlySeries: number[]): string {
  let maxVal = 0;
  let maxIdx = -1;
  for (let h = 0; h < hourlySeries.length; h += 1) {
    const val = Number(hourlySeries[h]) || 0;
    if (val > maxVal) {
      maxVal = val;
      maxIdx = h;
    }
  }
  return maxIdx >= 0 && maxVal > 0 ? `${String(maxIdx).padStart(2, '0')}h` : '—';
}

function buildMlWindowStats(
  visitas: number,
  unidades: number,
  pedidos: number,
  faturamento: number
): MlRealWindowStats {
  const v = Math.max(0, Math.round(visitas));
  const u = Math.max(0, Math.round(unidades));
  const p = Math.max(0, Math.round(pedidos));
  const f = Number(Math.max(0, faturamento).toFixed(2));
  const taxaConversaoPct = computeWindowConversionPct(v, u);
  return {
    visitas: v,
    unidades: u,
    pedidos: p,
    faturamento: f,
    taxaConversaoPct,
  };
}

function mapPeriodKeyToField(
  periodo?: string
): 'h24' | 'd7' | 'd15' | 'd30' {
  return mapPeriodToWindowField(periodo);
}

function buildMlAccountRankings(
  items: MlItemRealMetrics[],
  periodo: MlMetricsPeriodKey | string = '30d'
): MlAccountRankings {
  return buildOfficialHourlyRankings(items as never, periodo) as MlAccountRankings;
}

async function fetchMlItemVisitsWindows(
  accessToken: string,
  itemIds: string[]
): Promise<{
  totals: Map<string, { h24: number; d7: number; d15: number; d30: number }>;
  dailyVisitsByItem: Map<string, Map<string, number>>;
  hadHttpError: boolean;
  httpStatus: number | null;
}> {
  const visitsMap = new Map<
    string,
    { h24: number; d7: number; d15: number; d30: number }
  >();
  const dailyVisitsByItem = new Map<string, Map<string, number>>();
  const uniqueIds = Array.from(
    new Set(
      itemIds
        .map((id) => normalizeMlAdId(id) || String(id || '').trim().toUpperCase())
        .filter(Boolean)
    )
  );
  if (uniqueIds.length === 0) {
    return { totals: visitsMap, dailyVisitsByItem, hadHttpError: false, httpStatus: null };
  }

  let hadHttpError = false;
  let httpStatus: number | null = null;
  const { hojeYYYYMMDD, fromHojeIso, toHojeIso } = getBrasiliaOrderDateRange(0);
  const endingTodayIso = `${hojeYYYYMMDD}T23:59:59-03:00`;
  const nowMs = Date.now();
  const keys7d = Array.from({ length: 7 }, (_, idx) =>
    toBrasiliaDateAndHour(nowMs - idx * 86400_000).dateKeyBr
  );
  const keys15d = Array.from({ length: 15 }, (_, idx) =>
    toBrasiliaDateAndHour(nowMs - idx * 86400_000).dateKeyBr
  );

  const extractDateKey = (rawDt: string): string => {
    const trimmed = String(rawDt || '').trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
    const ts = Date.parse(trimmed);
    return ts && !Number.isNaN(ts) ? toBrasiliaDateAndHour(ts).dateKeyBr : '';
  };

  const mergeDayResults = (
    itemId: string,
    rawResults: Array<Record<string, unknown>>,
    totalFallback: number
  ) => {
    const existingMap = dailyVisitsByItem.get(itemId) ?? new Map<string, number>();
    if (rawResults.length > 0) {
      for (const row of rawResults) {
        const key = extractDateKey(String(row.date || ''));
        const dayVis = Math.max(0, Math.round(Number(row.total) || 0));
        if (key) {
          existingMap.set(key, Math.max(existingMap.get(key) || 0, dayVis));
        }
      }
      dailyVisitsByItem.set(itemId, existingMap);
    }
    // Sem resultados diários detalhados da API, nunca atribuir o total de 30d ao dia de hoje.
    void totalFallback;
  };

  const parseTimeWindowEntry = (entry: Record<string, unknown>) => {
    const itemId =
      normalizeMlAdId(entry.item_id) || String(entry.item_id || '').trim().toUpperCase();
    if (!itemId) return;
    const rawResults = Array.isArray(entry.results)
      ? (entry.results as Array<Record<string, unknown>>)
      : [];
    const total = Math.max(0, Math.round(Number(entry.total_visits) || 0));
    mergeDayResults(itemId, rawResults, total);
    const prev = visitsMap.get(itemId);
    visitsMap.set(itemId, {
      h24: prev?.h24 ?? 0,
      d7: prev?.d7 ?? 0,
      d15: prev?.d15 ?? 0,
      d30: Math.max(prev?.d30 ?? 0, total),
    });
  };

  const isCriticalVisitsHttpError = (status: number): boolean =>
    status === 401 || status === 403 || status === 429 || status >= 500;

  for (let i = 0; i < uniqueIds.length; i += 15) {
    const chunk = uniqueIds.slice(i, i + 15);
    const todayTw1Map = new Map<string, number>();
    const todayRangeMap = new Map<string, number>();

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      let resp30: globalThis.Response | null;
      let resp1: globalThis.Response | null;
      let respRangeToday: globalThis.Response | null;
      try {
        [resp30, resp1, respRangeToday] = await Promise.all([
          fetch(
            `https://api.mercadolibre.com/items/visits/time_window?ids=${chunk.join(',')}&last=30&unit=day&ending=${endingTodayIso}`,
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: 'application/json',
              },
              signal: controller.signal,
            }
          ).catch(() => null),
          fetch(
            `https://api.mercadolibre.com/items/visits/time_window?ids=${chunk.join(',')}&last=1&unit=day`,
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: 'application/json',
              },
              signal: controller.signal,
            }
          ).catch(() => null),
          fetch(
            `https://api.mercadolibre.com/items/visits?ids=${chunk.join(',')}&date_from=${fromHojeIso}&date_to=${toHojeIso}`,
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: 'application/json',
              },
              signal: controller.signal,
            }
          ).catch(() => null),
        ]);
      } finally {
        clearTimeout(timeout);
      }

      if (resp30 && resp30.ok) {
        const data = (await resp30.json().catch(() => null)) as unknown;
        const arr = Array.isArray(data)
          ? (data as Array<Record<string, unknown>>)
          : data && typeof data === 'object'
            ? [data as Record<string, unknown>]
            : [];
        for (const entry of arr) {
          parseTimeWindowEntry(entry);
        }
      } else if (resp30 && isCriticalVisitsHttpError(resp30.status)) {
        hadHttpError = true;
        httpStatus = resp30.status;
      }

      if (resp1 && resp1.ok) {
        const data1 = (await resp1.json().catch(() => null)) as unknown;
        const arr1 = Array.isArray(data1)
          ? (data1 as Array<Record<string, unknown>>)
          : data1 && typeof data1 === 'object'
            ? [data1 as Record<string, unknown>]
            : [];
        for (const entry of arr1) {
          const id =
            normalizeMlAdId(entry.item_id) || String(entry.item_id || '').trim().toUpperCase();
          if (!id) continue;
          const results = Array.isArray(entry.results)
            ? (entry.results as Array<Record<string, unknown>>)
            : [];
          const resSum = results.reduce(
            (s, row) => s + Math.max(0, Math.round(Number(row.total) || 0)),
            0
          );
          const tot = Math.max(0, Math.round(Number(entry.total_visits) || 0), resSum);
          todayTw1Map.set(id, Math.max(todayTw1Map.get(id) || 0, tot));
        }
      } else if (resp1 && isCriticalVisitsHttpError(resp1.status)) {
        hadHttpError = true;
        httpStatus = resp1.status;
      }

      if (respRangeToday && respRangeToday.ok) {
        const dataR = (await respRangeToday.json().catch(() => null)) as unknown;
        const arrR = Array.isArray(dataR)
          ? (dataR as Array<Record<string, unknown>>)
          : dataR && typeof dataR === 'object'
            ? [dataR as Record<string, unknown>]
            : [];
        for (const entry of arrR) {
          const id =
            normalizeMlAdId(entry.item_id) || String(entry.item_id || '').trim().toUpperCase();
          if (!id) continue;
          const tot = Math.max(0, Math.round(Number(entry.total_visits) || 0));
          todayRangeMap.set(id, Math.max(todayRangeMap.get(id) || 0, tot));
        }
      } else if (respRangeToday && isCriticalVisitsHttpError(respRangeToday.status)) {
        hadHttpError = true;
        httpStatus = respRangeToday.status;
      }
    } catch {
      hadHttpError = true;
    }

    const missingInChunk = chunk.filter((id) => !dailyVisitsByItem.has(id));
    if (missingInChunk.length > 0) {
      for (const singleId of missingInChunk) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 5000);
          let single30Resp: globalThis.Response | null;
          let single1Resp: globalThis.Response | null;
          try {
            [single30Resp, single1Resp] = await Promise.all([
              fetch(
                `https://api.mercadolibre.com/items/${singleId}/visits/time_window?last=30&unit=day`,
                {
                  headers: {
                    Authorization: `Bearer ${accessToken}`,
                    Accept: 'application/json',
                  },
                  signal: controller.signal,
                }
              ).catch(() => null),
              fetch(
                `https://api.mercadolibre.com/items/${singleId}/visits/time_window?last=1&unit=day`,
                {
                  headers: {
                    Authorization: `Bearer ${accessToken}`,
                    Accept: 'application/json',
                  },
                  signal: controller.signal,
                }
              ).catch(() => null),
            ]);
          } finally {
            clearTimeout(timeout);
          }
          if (single30Resp && single30Resp.ok) {
            const singleJson = (await single30Resp.json().catch(() => null)) as Record<
              string,
              unknown
            > | null;
            if (singleJson) {
              parseTimeWindowEntry({ ...singleJson, item_id: singleJson.item_id || singleId });
            }
          }
          if (single1Resp && single1Resp.ok) {
            const single1Json = (await single1Resp.json().catch(() => null)) as Record<
              string,
              unknown
            > | null;
            if (single1Json) {
              const results = Array.isArray(single1Json.results)
                ? (single1Json.results as Array<Record<string, unknown>>)
                : [];
              const resSum = results.reduce(
                (s, row) => s + Math.max(0, Math.round(Number(row.total) || 0)),
                0
              );
              const tot = Math.max(
                0,
                Math.round(Number(single1Json.total_visits) || 0),
                resSum
              );
              todayTw1Map.set(singleId, Math.max(todayTw1Map.get(singleId) || 0, tot));
            }
          }
        } catch {
          // Fallback silencioso por item
        }
      }
    }

    for (const id of chunk) {
      const dayMap = dailyVisitsByItem.get(id) ?? new Map<string, number>();
      const mergedToday = computeTodayVisitsMerged({
        dayMapValue: dayMap.get(hojeYYYYMMDD) || 0,
        timeWindowLast1Value: todayTw1Map.get(id) || 0,
        dateRangeTodayValue: todayRangeMap.get(id) || 0,
      });
      if (mergedToday > 0 || dayMap.has(hojeYYYYMMDD) || todayTw1Map.has(id) || todayRangeMap.has(id)) {
        dayMap.set(hojeYYYYMMDD, mergedToday);
        dailyVisitsByItem.set(id, dayMap);
      }

      if (dayMap.size > 0) {
        const d7Sum = keys7d.reduce((s, k) => s + (dayMap.get(k) || 0), 0);
        const d15Sum = keys15d.reduce((s, k) => s + (dayMap.get(k) || 0), 0);
        const d30Sum = Array.from(dayMap.values()).reduce((s, v) => s + v, 0);
        const d30Prev = visitsMap.get(id)?.d30 || 0;
        const h24 = mergedToday;
        const d7 = Math.max(h24, d7Sum);
        const d15 = Math.max(d7, d15Sum);
        const d30 = Math.max(d15, d30Sum, d30Prev);
        visitsMap.set(id, { h24, d7, d15, d30 });
      }
    }
  }

  return { totals: visitsMap, dailyVisitsByItem, hadHttpError, httpStatus };
}

interface MlItemOrdersAccumulator {
  titulo: string;
  sellerSku: string;
  unitPrice: number;
  h24: { unidades: number; orderIds: Set<string>; faturamento: number };
  d7: { unidades: number; orderIds: Set<string>; faturamento: number };
  d15: { unidades: number; orderIds: Set<string>; faturamento: number };
  d30: { unidades: number; orderIds: Set<string>; faturamento: number };
  historicoHorario: number[];
  historicoHorario24h: number[];
  dailyMap: Map<
    string,
    { dataBr: string; dateKeyBr: string; unidades: number; orderIds: Set<string>; faturamento: number }
  >;
}

async function fetchMlPaidOrdersMetrics(
  accessToken: string,
  sellerId: string,
  filterItemId?: string
): Promise<{
  ordersMap: Map<string, MlItemOrdersAccumulator>;
  dailyOrdersByDate: Map<string, StrictDailyOrderBucket>;
  hadHttpError: boolean;
  httpStatus: number | null;
  errorMessage: string | null;
}> {
  const accMap = new Map<string, MlItemOrdersAccumulator>();
  const dailyOrdersByDate = new Map<string, StrictDailyOrderBucket>();
  const orderIdsByDate = new Map<string, Set<string>>();
  const targetItemUpper = filterItemId
    ? normalizeMlAdId(filterItemId) || String(filterItemId).trim().toUpperCase()
    : '';
  const nowMs = Date.now();
  const { hojeYYYYMMDD, fromHojeIso, toHojeIso } = getBrasiliaOrderDateRange(0, nowMs);
  const { fromRangeIso: from30dIso, toRangeIso: to30dIso } = getBrasiliaOrderDateRange(
    30,
    nowMs
  );
  const date7dStartBr = toBrasiliaDateAndHour(nowMs - 6 * 86400_000).dateKeyBr;
  const date15dStartBr = toBrasiliaDateAndHour(nowMs - 14 * 86400_000).dateKeyBr;
  const date30dStartBr = toBrasiliaDateAndHour(nowMs - 29 * 86400_000).dateKeyBr;

  const getOrCreateAcc = (itemId: string): MlItemOrdersAccumulator => {
    let entry = accMap.get(itemId);
    if (!entry) {
      entry = {
        titulo: '',
        sellerSku: '',
        unitPrice: 0,
        h24: { unidades: 0, orderIds: new Set<string>(), faturamento: 0 },
        d7: { unidades: 0, orderIds: new Set<string>(), faturamento: 0 },
        d15: { unidades: 0, orderIds: new Set<string>(), faturamento: 0 },
        d30: { unidades: 0, orderIds: new Set<string>(), faturamento: 0 },
        historicoHorario: Array(24).fill(0) as number[],
        historicoHorario24h: Array(24).fill(0) as number[],
        dailyMap: new Map(),
      };
      accMap.set(itemId, entry);
    }
    return entry;
  };

  let hadHttpError = false;
  let httpStatus: number | null = null;
  let errorMessage: string | null = null;
  const seenOrderIds = new Set<string>();

  const ingestOrder = (order: Record<string, unknown>, forceTodayWindow = false) => {
    if (!isValidMlOrderStatus(order.status)) return;

    const orderId = String(order.id || '').trim();
    if (orderId) {
      if (seenOrderIds.has(orderId)) return;
      seenOrderIds.add(orderId);
    }

    const rawDate = String(order.date_created || order.date_closed || '').trim();
    const orderTs = Date.parse(rawDate);
    if (!orderTs || Number.isNaN(orderTs)) return;

    const { dateKeyBr, dateDisplayBr, hourBr } = toBrasiliaDateAndHour(orderTs);
    if (!forceTodayWindow && dateKeyBr < date30dStartBr) return;
    if (dateKeyBr > hojeYYYYMMDD) return;

    const isHoje = dateKeyBr === hojeYYYYMMDD;
    const is7d = isHoje || dateKeyBr >= date7dStartBr;
    const is15d = is7d || dateKeyBr >= date15dStartBr;

    const orderItems = Array.isArray(order.order_items)
      ? (order.order_items as Array<Record<string, unknown>>)
      : [];

    let orderMatchedItems = 0;
    let orderTotalQty = 0;
    let orderTotalRev = 0;

    for (const oi of orderItems) {
      const itemObj =
        oi.item && typeof oi.item === 'object'
          ? (oi.item as Record<string, unknown>)
          : {};
      const itemId =
        normalizeMlAdId(itemObj.id) || String(itemObj.id || '').trim().toUpperCase();
      if (!itemId) continue;
      if (targetItemUpper && itemId !== targetItemUpper) continue;

      const rawQty = Number(oi.quantity);
      if (!Number.isFinite(rawQty) || rawQty <= 0) continue;
      const qty = rawQty;
      const unitPrice = Number(oi.unit_price ?? oi.full_unit_price ?? 0) || 0;
      const lineRevenue = Number((qty * unitPrice).toFixed(2));
      const itemTitleFromOrder = String(itemObj.title || '').trim();
      const itemSkuFromOrder = String(itemObj.seller_sku || '').trim();

      orderMatchedItems += 1;
      orderTotalQty += qty;
      orderTotalRev += lineRevenue;

      const acc = getOrCreateAcc(itemId);
      if (
        !acc.titulo &&
        itemTitleFromOrder &&
        !/^#?MLB-?\d+$/i.test(itemTitleFromOrder)
      ) {
        acc.titulo = itemTitleFromOrder;
      }
      if (!acc.sellerSku && itemSkuFromOrder) {
        acc.sellerSku = itemSkuFromOrder;
      }
      if (unitPrice > 0) {
        acc.unitPrice = unitPrice;
      }
      acc.d30.unidades += qty;
      acc.d30.faturamento = Number((acc.d30.faturamento + lineRevenue).toFixed(2));
      if (orderId) acc.d30.orderIds.add(orderId);
      acc.historicoHorario[hourBr] = (acc.historicoHorario[hourBr] || 0) + qty;

      const dayBucket = acc.dailyMap.get(dateKeyBr) ?? {
        dataBr: dateDisplayBr,
        dateKeyBr,
        unidades: 0,
        orderIds: new Set<string>(),
        faturamento: 0,
      };
      dayBucket.unidades += qty;
      dayBucket.faturamento = Number((dayBucket.faturamento + lineRevenue).toFixed(2));
      if (orderId) dayBucket.orderIds.add(orderId);
      acc.dailyMap.set(dateKeyBr, dayBucket);

      if (is15d) {
        acc.d15.unidades += qty;
        acc.d15.faturamento = Number((acc.d15.faturamento + lineRevenue).toFixed(2));
        if (orderId) acc.d15.orderIds.add(orderId);
      }
      if (is7d) {
        acc.d7.unidades += qty;
        acc.d7.faturamento = Number((acc.d7.faturamento + lineRevenue).toFixed(2));
        if (orderId) acc.d7.orderIds.add(orderId);
      }
      if (isHoje) {
        acc.h24.unidades += qty;
        acc.h24.faturamento = Number((acc.h24.faturamento + lineRevenue).toFixed(2));
        if (orderId) acc.h24.orderIds.add(orderId);
        acc.historicoHorario24h[hourBr] =
          (acc.historicoHorario24h[hourBr] || 0) + qty;
      }
    }

    if (orderMatchedItems > 0) {
      const globalDay = dailyOrdersByDate.get(dateKeyBr) ?? {
        dateKeyBr,
        faturamento: 0,
        unidades: 0,
        pedidos: 0,
      };
      globalDay.faturamento = Number((globalDay.faturamento + orderTotalRev).toFixed(2));
      globalDay.unidades += orderTotalQty;
      if (orderId) {
        let daySet = orderIdsByDate.get(dateKeyBr);
        if (!daySet) {
          daySet = new Set<string>();
          orderIdsByDate.set(dateKeyBr, daySet);
        }
        daySet.add(orderId);
        globalDay.pedidos = daySet.size;
      } else {
        globalDay.pedidos += 1;
      }
      dailyOrdersByDate.set(dateKeyBr, globalDay);
    }
  };

  const fetchOrdersRange = async (
    dateFromIso: string,
    dateToIso: string,
    maxPages: number,
    forceTodayWindow: boolean
  ) => {
    const limit = 50;
    let offset = 0;
    let total = 0;
    let pageCount = 0;

    do {
      const ordersUrl = buildMlOrdersSearchUrl({
        sellerId,
        fromIso: dateFromIso,
        toIso: dateToIso,
        limit,
        offset,
      });

      let resp: globalThis.Response;
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 9000);
        try {
          resp = await fetch(ordersUrl, {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              Accept: 'application/json',
            },
            signal: controller.signal,
          });
        } finally {
          clearTimeout(timeout);
        }
      } catch (fetchErr) {
        hadHttpError = true;
        httpStatus = httpStatus ?? 503;
        errorMessage =
          errorMessage ??
          `Falha de rede ao consultar GET /orders/search: ${
            fetchErr instanceof Error ? fetchErr.message : String(fetchErr)
          }`;
        break;
      }

      if (!resp.ok) {
        hadHttpError = true;
        httpStatus = resp.status;
        const errTxt = await resp.text().catch(() => '');
        const cleanErr = errTxt.replace(/\s+/g, ' ').trim().slice(0, 220);
        errorMessage = `GET /orders/search retornou HTTP ${resp.status}${
          cleanErr ? `: ${cleanErr}` : ''
        }`;
        console.warn(`[ML Orders] ${errorMessage}`);
        break;
      }

      const data = (await resp.json().catch(() => ({}))) as {
        results?: Array<Record<string, unknown>>;
        paging?: { total?: number; offset?: number; limit?: number };
      };
      const orders = Array.isArray(data.results) ? data.results : [];
      total = Number(data.paging?.total) || 0;

      for (const order of orders) {
        ingestOrder(order, forceTodayWindow);
      }

      offset += limit;
      pageCount += 1;
      if (orders.length === 0 || offset >= total || pageCount >= maxPages) {
        break;
      }
    } while (offset < total);
  };

  // 1) Consulta dedicada e rigorosa de Hoje (-03:00) + 2) Histórico de 30 dias (-03:00)
  await fetchOrdersRange(fromHojeIso, toHojeIso, 40, true);
  await fetchOrdersRange(from30dIso, to30dIso, 30, false);

  return { ordersMap: accMap, dailyOrdersByDate, hadHttpError, httpStatus, errorMessage };
}

function summarizeOrdersAccountForList(
  items: MlItemRealMetrics[]
): MlAccountMetricsCacheEntry['resumoGeral'] {
  const sumWindow = (w: 'h24' | 'd7' | 'd15' | 'd30'): MlRealWindowStats => {
    let visitas = 0;
    let unidades = 0;
    let pedidos = 0;
    let faturamento = 0;
    for (const it of items) {
      visitas += it.janelas[w].visitas;
      unidades += it.janelas[w].unidades;
      pedidos += it.janelas[w].pedidos;
      faturamento += it.janelas[w].faturamento;
    }
    return buildMlWindowStats(visitas, unidades, pedidos, faturamento);
  };

  return {
    totalAnuncios: items.length,
    h24: sumWindow('h24'),
    d7: sumWindow('d7'),
    d15: sumWindow('d15'),
    d30: sumWindow('d30'),
  };
}

async function computeAndCacheMlAccountRealMetrics(
  usuario: string,
  contaId: string,
  forceRefresh = false
): Promise<MlAccountMetricsCacheEntry & { cacheHit: boolean }> {
  const cacheKey = buildMlMetricsCacheKey(usuario, contaId);
  let existing = ML_HOURLY_METRICS_CACHE.get(cacheKey);
  if (existing && !isValidEpochTimestampMs(existing.atualizadoEmMs)) {
    ML_HOURLY_METRICS_CACHE.delete(cacheKey);
    existing = undefined;
  }

  if (forceRefresh) {
    // Bypass imediato: limpa caches de resposta/throttle antes da leitura ao vivo no ML
    invalidateUserMlResponseCaches(usuario);
    const userNorm = usuario.trim().toLowerCase();
    const contaNorm = contaId.trim().toLowerCase();
    for (const throttleKey of Array.from(CACHE_SHEET_WRITE_THROTTLE.keys())) {
      if (throttleKey.toLowerCase().endsWith(`:${userNorm}:${contaNorm}`)) {
        CACHE_SHEET_WRITE_THROTTLE.delete(throttleKey);
      }
    }
  } else if (!existing) {
    try {
      const accessToken = await getGoogleAccessToken();
      const spreadsheetId = await resolveSpreadsheetId(accessToken);
      const sheetCached = await loadMlMetricsCacheFromSheet(
        accessToken,
        spreadsheetId,
        usuario,
        contaId
      );
      if (sheetCached) {
        existing = {
          ...sanitizeMlCacheEntryTimestamps(sheetCached),
          statusLeitura: 'cache_seguro',
          seloOrigem: '🛡️ Cache Seguro (Cloud Run)',
        };
        ML_HOURLY_METRICS_CACHE.set(cacheKey, existing);
      }
    } catch {
      // Ignora falha no boot
    }
  }

  const nowCheckMs = Date.now();
  const hasCompleteDailyOrders = Boolean(
    existing &&
      existing.dailyOrdersByDate instanceof Map &&
      (existing.dailyOrdersByDate.size > 0 || (existing.resumoGeral?.d30?.pedidos || 0) === 0)
  );
  if (
    !forceRefresh &&
    existing &&
    hasCompleteDailyOrders &&
    isMlMetricsCacheFresh({
      atualizadoEmMs: existing.atualizadoEmMs,
      proximaAtualizacaoEmMs: existing.proximaAtualizacaoEmMs,
      nowMs: nowCheckMs,
      ttlMs: ML_METRICS_CACHE_TTL_MS,
    })
  ) {
    return {
      ...sanitizeMlCacheEntryTimestamps(existing),
      cacheHit: true,
      statusLeitura: existing.statusLeitura || 'leitura_direta',
    };
  }

  const inflight = ML_METRICS_INFLIGHT.get(cacheKey);
  if (inflight && (!forceRefresh || inflight.forced)) {
    const res = await inflight.promise;
    return {
      ...sanitizeMlCacheEntryTimestamps(res),
      cacheHit: !forceRefresh,
      statusLeitura: res.statusLeitura || 'leitura_direta',
    };
  }

  const runner = (async (): Promise<MlAccountMetricsCacheEntry> => {
    let tokenInfo: { accessToken: string; sellerId: string; nickname?: string } | null = null;
    try {
      tokenInfo = await getValidMlOAuthTokenForAccount(usuario, contaId);
    } catch {
      tokenInfo = null;
    }

    if (!tokenInfo || !tokenInfo.accessToken) {
      if (existing && existing.items.length > 0) {
        return {
          ...sanitizeMlCacheEntryTimestamps(existing),
          statusLeitura: 'cache_seguro',
          seloOrigem: '🛡️ Cache Seguro (Token)',
        };
      }
      throw new Error(
        `Token OAuth não encontrado ou expirado para a conta "${contaId}".`
      );
    }

    const { accessToken, sellerId, nickname } = tokenInfo;
    const nomeConta = nickname || contaId;
    let apiHttpErrorStatus: number | null = null;

    try {
      // 1) Lista 100% dos anúncios ativos e pausados do seller (offset + scan fallback, sem corte de 400)
      const metricsSearch = await fetchAllMlSellerItemIds({
        accessToken,
        sellerId,
        statusParam: 'active,paused',
        logPrefix: '[ML Metrics]',
        onHttpError: (status) => {
          if (status >= 400) apiHttpErrorStatus = status;
        },
      });
      if (metricsSearch.rateLimited && metricsSearch.ids.length === 0 && existing) {
        return {
          ...existing,
          statusLeitura: 'cache_seguro',
          seloOrigem: '🛡️ Cache Seguro (429 Rate Limit)',
        };
      }
      const allItemIds = metricsSearch.ids;

      // 2) Multiget de detalhes reais dos anúncios
      interface BaseItemInfo {
        itemId: string;
        titulo: string;
        preco: number;
        originalPrice: number;
        estoqueAtual: number;
        fotos: number;
        full: boolean;
        catalogo: boolean;
        catalogProductId: string;
        tipoAnuncio: 'Premium' | 'Clássico';
        listingTypeId: string;
        categoryId: string;
        sellerSku: string;
        url: string;
        thumbnail: string;
        status: string;
      }

      const baseItems: BaseItemInfo[] = [];
      const parseMultigetEntries = (
        mData: Array<{ code?: number; body?: Record<string, unknown> }>
      ) => {
        for (const entry of mData) {
          if (entry.code !== 200 || !entry.body) continue;
          const b = entry.body;
          const itemId = normalizeMlAdId(b.id) || String(b.id || '').trim().toUpperCase();
          if (!itemId) continue;
          if (baseItems.some((bi) => bi.itemId === itemId)) continue;

          const sellerSku = extractMlSellerSkuFromItemBody(b);
          const listingTypeId = String(b.listing_type_id || '').trim();
          const shippingObj =
            b.shipping && typeof b.shipping === 'object'
              ? (b.shipping as Record<string, unknown>)
              : {};
          const logisticType = String(shippingObj.logistic_type || '').toLowerCase();
          const pictures = Array.isArray(b.pictures)
            ? (b.pictures as Array<Record<string, unknown>>)
            : [];
          const firstPic = String(
            pictures[0]?.secure_url ||
              pictures[0]?.url ||
              b.secure_thumbnail ||
              b.thumbnail ||
              ''
          ).trim();
          const thumbnail = firstPic.startsWith('http://')
            ? `https://${firstPic.slice(7)}`
            : firstPic;
          const price = Number(b.price) || 0;
          const originalPrice =
            Number(b.original_price || b.base_price || price) || price;

          baseItems.push({
            itemId,
            titulo: String(b.title || '').trim(),
            preco: Number(price.toFixed(2)),
            originalPrice: Number(originalPrice.toFixed(2)),
            estoqueAtual: Math.max(0, Math.round(Number(b.available_quantity) || 0)),
            fotos: pictures.length,
            full: logisticType === 'fulfillment',
            catalogo: Boolean(b.catalog_listing),
            catalogProductId: String(b.catalog_product_id || '').trim(),
            tipoAnuncio:
              listingTypeId.toLowerCase() === 'gold_pro' ? 'Premium' : 'Clássico',
            listingTypeId,
            categoryId: String(b.category_id || '').trim(),
            sellerSku,
            url: resolveMlOfficialPermalink(b.permalink, itemId),
            thumbnail,
            status: String(b.status || 'active').trim(),
          });
        }
      };

      for (let i = 0; i < allItemIds.length; i += 20) {
        const chunk = allItemIds.slice(i, i + 20);
        const mResp = await fetch(
          `https://api.mercadolibre.com/items?ids=${chunk.join(',')}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              Accept: 'application/json',
            },
          }
        );
        if (!mResp.ok) {
          if (mResp.status >= 400) {
            apiHttpErrorStatus = apiHttpErrorStatus ?? mResp.status;
          }
          continue;
        }
        const mData = (await mResp.json().catch(() => [])) as Array<{
          code?: number;
          body?: Record<string, unknown>;
        }>;
        if (!Array.isArray(mData)) continue;
        parseMultigetEntries(mData);
      }

      // 3) Em paralelo: Visitas Reais (Hoje + 30d) e Pedidos Válidos Reais (-03:00)
      const [visitsRes, ordersRes] = await Promise.all([
        fetchMlItemVisitsWindows(
          accessToken,
          baseItems.map((b) => b.itemId)
        ),
        fetchMlPaidOrdersMetrics(accessToken, sellerId),
      ]);
      const visitsMap = visitsRes.totals;
      const dailyVisitsByItem = visitsRes.dailyVisitsByItem;
      const ordersMap = ordersRes.ordersMap;
      const dailyOrdersByDate = ordersRes.dailyOrdersByDate;

      // Falha real em GET /orders/search: nunca gravar zeros falsos no cache — propaga o erro HTTP real!
      if (ordersRes.hadHttpError && ordersRes.httpStatus && ordersRes.httpStatus >= 400) {
        const ordersErr = new Error(
          ordersRes.errorMessage ||
            `GET /orders/search retornou HTTP ${ordersRes.httpStatus}.`
        ) as Error & { httpStatus?: number };
        ordersErr.httpStatus = ordersRes.httpStatus;
        throw ordersErr;
      }
      if (visitsRes.hadHttpError && visitsRes.httpStatus && visitsRes.httpStatus >= 400) {
        apiHttpErrorStatus = apiHttpErrorStatus ?? visitsRes.httpStatus;
      }

      // Garante que itens vendidos nos últimos 30d (ex.: fechados ou além da página 400) entrem no cálculo de faturamento e Anúncio Vencedor
      const baseIdSet = new Set(baseItems.map((b) => b.itemId));
      const missingSoldIds = Array.from(ordersMap.keys())
        .filter((id) => !baseIdSet.has(id))
        .slice(0, 300);
      if (missingSoldIds.length > 0) {
        for (let i = 0; i < missingSoldIds.length; i += 20) {
          const chunk = missingSoldIds.slice(i, i + 20);
          const extraResp = await fetch(
            `https://api.mercadolibre.com/items?ids=${chunk.join(',')}`,
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: 'application/json',
              },
            }
          ).catch(() => null);
          if (extraResp && extraResp.ok) {
            const extraData = (await extraResp.json().catch(() => [])) as Array<{
              code?: number;
              body?: Record<string, unknown>;
            }>;
            if (Array.isArray(extraData)) parseMultigetEntries(extraData);
          }
        }
        const extraVisits = await fetchMlItemVisitsWindows(accessToken, missingSoldIds);
        for (const [id, v] of extraVisits.totals.entries()) {
          visitsMap.set(id, v);
        }
        for (const [id, dm] of extraVisits.dailyVisitsByItem.entries()) {
          dailyVisitsByItem.set(id, dm);
        }
        const hydratedSet = new Set(baseItems.map((b) => b.itemId));
        for (const missingId of missingSoldIds) {
          if (hydratedSet.has(missingId)) continue;
          const ordAcc = ordersMap.get(missingId);
          if (!ordAcc) continue;
          const fallbackUrl = resolveMlOfficialPermalink('', missingId);
          baseItems.push({
            itemId: missingId,
            titulo: resolveRealListingDisplayTitle({
              titulo: ordAcc.titulo,
              itemId: missingId,
              sellerSku: ordAcc.sellerSku,
              permalink: fallbackUrl,
            }),
            preco: Number((ordAcc.unitPrice || 0).toFixed(2)),
            originalPrice: Number((ordAcc.unitPrice || 0).toFixed(2)),
            estoqueAtual: 0,
            fotos: 0,
            full: false,
            catalogo: false,
            catalogProductId: '',
            tipoAnuncio: 'Clássico',
            listingTypeId: '',
            categoryId: '',
            sellerSku: ordAcc.sellerSku || '',
            url: fallbackUrl,
            thumbnail: '',
            status: 'closed',
          });
        }
      }

      // TRAVA ANTI-ZERO apenas para falhas parciais de itens/visitas (não mascara erro de /orders/search)
      if (apiHttpErrorStatus !== null && apiHttpErrorStatus >= 400 && existing && existing.items.length > 0) {
        return {
          ...sanitizeMlCacheEntryTimestamps(existing),
          statusLeitura: 'cache_seguro',
          seloOrigem: `🛡️ Cache Seguro (HTTP ${apiHttpErrorStatus})`,
        };
      }

      // 3b) Consulta oficial em lote da tarifa real de cada modalidade via /sites/MLB/listing_prices (com cache em memória)
      const uniqueFeeKeys = new Map<
        string,
        { categoryId: string; listingTypeId: string; price: number; catalogListing: boolean }
      >();
      for (const b of baseItems) {
        if (!b.categoryId || !b.listingTypeId || b.preco <= 0) continue;
        const k = `${b.categoryId.toUpperCase()}::${b.listingTypeId.toLowerCase()}::${b.preco.toFixed(2)}`;
        if (!uniqueFeeKeys.has(k)) {
          uniqueFeeKeys.set(k, {
            categoryId: b.categoryId,
            listingTypeId: b.listingTypeId,
            price: b.preco,
            catalogListing: b.catalogo,
          });
        }
      }
      const resolvedFeeMap = new Map<string, ParsedMlListingPriceFee>();
      const feeRequests = Array.from(uniqueFeeKeys.entries());
      for (let i = 0; i < feeRequests.length; i += 10) {
        const chunk = feeRequests.slice(i, i + 10);
        const resFees = await Promise.all(
          chunk.map(([, reqInfo]) =>
            fetchMlOfficialListingFee({
              accessToken,
              categoryId: reqInfo.categoryId,
              listingTypeId: reqInfo.listingTypeId,
              price: reqInfo.price,
              catalogListing: reqInfo.catalogListing,
            })
          )
        );
        for (let j = 0; j < chunk.length; j += 1) {
          resolvedFeeMap.set(chunk[j][0], resFees[j]);
        }
      }

      const items: MlItemRealMetrics[] = baseItems.map((b) => {
        const v = visitsMap.get(b.itemId) || { h24: 0, d7: 0, d15: 0, d30: 0 };
        const o = ordersMap.get(b.itemId);
        const resolvedTitulo = resolveRealListingDisplayTitle({
          titulo:
            b.titulo && !/^#?MLB-?\d+$/i.test(b.titulo.trim())
              ? b.titulo
              : o?.titulo || b.titulo,
          itemId: b.itemId,
          sellerSku: b.sellerSku || o?.sellerSku,
          permalink: b.url,
        });
        const historicoHorario = o
          ? o.historicoHorario
          : (Array(24).fill(0) as number[]);
        const historicoHorario24h = o
          ? o.historicoHorario24h
          : (Array(24).fill(0) as number[]);
        const historicoDiario: MlDailyPurchasePoint[] = o
          ? Array.from(o.dailyMap.values())
              .sort((a, b) => a.dateKeyBr.localeCompare(b.dateKeyBr))
              .map((d) => ({
                dataBr: d.dataBr,
                dateKeyBr: d.dateKeyBr,
                unidades: d.unidades,
                pedidos: d.orderIds.size,
                faturamento: d.faturamento,
              }))
          : [];

        const h24 = buildMlWindowStats(
          v.h24,
          o?.h24.unidades ?? 0,
          o?.h24.orderIds.size ?? 0,
          o?.h24.faturamento ?? 0
        );
        const d7 = buildMlWindowStats(
          v.d7,
          o?.d7.unidades ?? 0,
          o?.d7.orderIds.size ?? 0,
          o?.d7.faturamento ?? 0
        );
        const d15 = buildMlWindowStats(
          v.d15,
          o?.d15.unidades ?? 0,
          o?.d15.orderIds.size ?? 0,
          o?.d15.faturamento ?? 0
        );
        const d30 = buildMlWindowStats(
          v.d30,
          o?.d30.unidades ?? 0,
          o?.d30.orderIds.size ?? 0,
          o?.d30.faturamento ?? 0
        );

        const cov = calculateStockCoverageStats({
          estoqueDisponivel: b.estoqueAtual,
          vendas30d: d30.unidades,
          hasSalesData: true,
        });

        const feeKey =
          b.categoryId && b.listingTypeId && b.preco > 0
            ? `${b.categoryId.toUpperCase()}::${b.listingTypeId.toLowerCase()}::${b.preco.toFixed(2)}`
            : '';
        const officialFee = feeKey ? resolvedFeeMap.get(feeKey) : undefined;

        return {
          itemId: b.itemId,
          contaId,
          nomeConta,
          sellerId,
          sellerSku: b.sellerSku || o?.sellerSku || '',
          titulo: resolvedTitulo,
          url: b.url,
          thumbnail: b.thumbnail,
          status: b.status,
          preco: b.preco,
          originalPrice: b.originalPrice,
          estoqueAtual: b.estoqueAtual,
          fotos: b.fotos,
          full: b.full,
          catalogo: b.catalogo,
          catalogProductId: b.catalogProductId || undefined,
          tipoAnuncio: b.tipoAnuncio,
          listingTypeId: b.listingTypeId,
          categoryId: b.categoryId,
          janelas: { h24, d7, d15, d30 },
          historicoHorario,
          historicoHorario24h,
          horarioPico: computePeakHourLabel(historicoHorario),
          historicoDiario,
          vendas30d: cov.vendas30d,
          giroDiarioReal: cov.giroDiarioReal,
          diasCobertura: cov.diasCobertura,
          alertaCobertura: cov.alertaCobertura,
          sugestaoRecompra30d: cov.sugestaoRecompra30d,
          ...(officialFee
            ? {
                tarifa_ml: officialFee.saleFeeAmount,
                comissaoPct: officialFee.comissaoPct,
                taxaFixa: officialFee.taxaFixa,
                tarifaFonte: officialFee.source,
              }
            : {}),
          origemDados: 'leitura_direta',
          seloOrigem: '🟢 Leitura Direta',
        };
      });

      const nowMs = Date.now();
      const nextMs = nowMs + ML_METRICS_CACHE_TTL_MS;
      const baseSummary = summarizeOrdersAccountForList(items);
      const buildExactWindowFromDaily = (
        daysCount: number,
        visitsFallback: number
      ): MlRealWindowStats => {
        const slots: Array<{ dateKeyBr: string; dataBr: string }> = [];
        for (let i = daysCount - 1; i >= 0; i -= 1) {
          const info = toBrasiliaDateAndHour(nowMs - i * 86400_000);
          if (!slots.some((s) => s.dateKeyBr === info.dateKeyBr)) {
            slots.push({ dateKeyBr: info.dateKeyBr, dataBr: info.dateDisplayBr });
          }
        }
        const strict = buildStrictDailyOrderSeries({
          dateSlots: slots,
          dailyTotalsByDate: dailyOrdersByDate,
        });
        return buildMlWindowStats(
          visitsFallback,
          strict.totals.unidades,
          strict.totals.pedidos,
          strict.totals.faturamento
        );
      };
      const resumoGeralExact = {
        totalAnuncios: items.length,
        h24: buildExactWindowFromDaily(1, baseSummary.h24.visitas),
        d7: buildExactWindowFromDaily(7, baseSummary.d7.visitas),
        d15: buildExactWindowFromDaily(15, baseSummary.d15.visitas),
        d30: buildExactWindowFromDaily(30, baseSummary.d30.visitas),
      };

      const entry: MlAccountMetricsCacheEntry = {
        usuario,
        contaId,
        nomeConta,
        sellerId,
        atualizadoEmBr: formatMsAsBrasiliaDateTime(nowMs),
        atualizadoEmMs: nowMs,
        proximaAtualizacaoEmBr: formatMsAsBrasiliaDateTime(nextMs),
        proximaAtualizacaoEmMs: nextMs,
        origemDados: 'leitura_direta',
        seloOrigem: '🟢 Leitura Direta',
        statusLeitura: 'leitura_direta',
        items,
        dailyVisitsByItem,
        dailyOrdersByDate,
        rankings: buildMlAccountRankings(items, '30d'),
        resumoGeral: resumoGeralExact,
      };

      ML_HOURLY_METRICS_CACHE.set(cacheKey, entry);

      try {
        const sheetAccessToken = await getGoogleAccessToken();
        const spreadsheetId = await resolveSpreadsheetId(sheetAccessToken);
        void saveMlMetricsCacheToSheet(sheetAccessToken, spreadsheetId, entry).catch(() => {});
      } catch {
        // Ignora erro em background
      }

      return entry;
    } catch (err) {
      // Se for erro HTTP explícito de /orders/search, propaga imediatamente sem substituir por cache antigo
      const explicitStatus = (err as { httpStatus?: number })?.httpStatus;
      if (explicitStatus && explicitStatus >= 400) {
        throw err;
      }
      if (existing && existing.items.length > 0) {
        return {
          ...sanitizeMlCacheEntryTimestamps(existing),
          statusLeitura: 'cache_seguro',
          seloOrigem: '🛡️ Cache Seguro (Erro API)',
        };
      }
      throw err;
    }
  })();

  ML_METRICS_INFLIGHT.set(cacheKey, { promise: runner, forced: forceRefresh });
  try {
    const result = await runner;
    return { ...sanitizeMlCacheEntryTimestamps(result), cacheHit: false };
  } catch (err) {
    const explicitStatus = (err as { httpStatus?: number })?.httpStatus;
    if (explicitStatus && explicitStatus >= 400) {
      throw err;
    }
    if (existing && existing.items.length > 0) {
      return {
        ...sanitizeMlCacheEntryTimestamps(existing),
        cacheHit: true,
        statusLeitura: 'cache_seguro',
        seloOrigem: '🛡️ Cache Seguro (Fallback)',
      };
    }
    throw err;
  } finally {
    ML_METRICS_INFLIGHT.delete(cacheKey);
  }
}

function enrichListingsWithMlRealMetrics(
  usuario: string,
  listings: MonitoredListing[],
  connectedAccounts: ConnectedAccountRecord[],
  inventoryItems: InventoryCostItem[] = [],
  upsellerSkuMap: UpsellerSkuMapRow[] = [],
  skuMapRelationships: SkuMapRelationshipRecord[] = []
): MonitoredListing[] {
  const userNorm = usuario.trim().toLowerCase();
  const realItemById = new Map<string, MlItemRealMetrics>();

  for (const [key, cacheEntry] of ML_HOURLY_METRICS_CACHE.entries()) {
    if (!key.startsWith(`${userNorm}::`)) continue;
    for (const item of cacheEntry.items) {
      realItemById.set(item.itemId.toUpperCase(), item);
    }
  }

  // Dispara aquecimento em segundo plano apenas para contas OAuth ainda sem cache ou expiradas
  const oauthAccounts = connectedAccounts.filter(
    (a) => String(a.modoConexao || '').toLowerCase() === 'oauth'
  );
  for (const acc of oauthAccounts) {
    const k = buildMlMetricsCacheKey(usuario, acc.contaId);
    const cached = ML_HOURLY_METRICS_CACHE.get(k);
    const isFresh =
      cached &&
      isMlMetricsCacheFresh({
        atualizadoEmMs: cached.atualizadoEmMs,
        proximaAtualizacaoEmMs: cached.proximaAtualizacaoEmMs,
        ttlMs: ML_METRICS_CACHE_TTL_MS,
      });
    if (!isFresh && !ML_METRICS_INFLIGHT.has(k)) {
      void computeAndCacheMlAccountRealMetrics(usuario, acc.contaId, false).catch(
        () => {}
      );
    }
  }

  if (realItemById.size === 0) return listings;

  return listings.map((l) => {
    if (l.tipo === 'Concorrente') return l;
    const mlbId =
      extractMlbItemIdFromUrl(l.url) ||
      normalizeMlAdId(l.id.replace(/^cat-own-/i, ''));
    if (!mlbId) return l;

    const real = realItemById.get(mlbId.toUpperCase());
    if (!real) return l;

    const preco = real.preco > 0 ? real.preco : l.preco;
    const sellerSku = real.sellerSku || l.sellerSku;
    const hasOfficialFee =
      real.tarifaFonte === 'listing_prices' &&
      typeof real.comissaoPct === 'number' &&
      real.comissaoPct > 0;
    const econ = resolveListingRealCostEconomics({
      precoVenda: preco,
      sellerSku: sellerSku || l.grupoProduto,
      itemId: real.itemId,
      contaId: real.contaId || l.contaId,
      titulo: real.titulo || l.titulo,
      listingTypeId: real.listingTypeId,
      catalogListing: real.catalogo,
      comissaoPctOverride: hasOfficialFee
        ? real.comissaoPct
        : l.comissaoPct > 0
          ? l.comissaoPct
          : undefined,
      taxaFixaOverride: hasOfficialFee ? real.taxaFixa : undefined,
      tarifaMlOverride: hasOfficialFee ? real.tarifa_ml : undefined,
      impostoPctOverride: l.impostoPct > 0 ? l.impostoPct : undefined,
      directCostOverride: l.meuCusto > 0 ? l.meuCusto : undefined,
      inventoryItems,
      upsellerSkuMap,
      skuMapRelationships,
    });

    return {
      ...l,
      titulo:
        real.titulo && !isGenericMarketplaceTitle(real.titulo)
          ? real.titulo
          : l.titulo,
      url: real.url || l.url,
      preco,
      originalPrice:
        real.originalPrice > 0 ? real.originalPrice : l.originalPrice,
      estoqueAtual: real.estoqueAtual,
      vendasHoje: real.janelas.h24.unidades,
      vendas30d: real.janelas.d30.unidades,
      vendasPorHora:
        real.historicoHorario.some((v) => v > 0)
          ? real.historicoHorario
          : l.vendasPorHora,
      horarioPico:
        real.horarioPico !== '—' ? real.horarioPico : l.horarioPico,
      full: real.full,
      catalogo: real.catalogo,
      qtdFotos: real.fotos > 0 ? real.fotos : l.qtdFotos,
      tipoAnuncio: real.tipoAnuncio,
      listingTypeId: real.listingTypeId || l.listingTypeId,
      categoryId: real.categoryId || l.categoryId,
      catalogProductId: real.catalogProductId || l.catalogProductId,
      thumbnail: real.thumbnail || l.thumbnail,
      sellerSku,
      mappedSku: econ.matchedSku || sellerSku || l.mappedSku,
      tarifaFonte: real.tarifaFonte || l.tarifaFonte,
      contaId: real.contaId || l.contaId,
      meuCusto: econ.custo_real ?? 0,
      impostoPct: econ.impostoPct,
      comissaoPct: econ.comissaoPct,
      taxaFixa: econ.taxaFixa,
      freteEstimado: econ.freteEstimado,
      custo_real: econ.custo_real,
      margem_real: econ.margem_real,
      lucro_liquido: econ.lucro_liquido,
      status_custo: econ.status_custo,
      acos_ideal: econ.acos_ideal,
      roas_objetivo: econ.roas_objetivo,
    };
  });
}

async function fetchMlOfficialItemDetailForUser(
  usuario: string,
  rawItemIdOrUrl: string,
  preferredContaId?: string
): Promise<MlOfficialItemDetailPayload | null> {
  const itemId =
    extractMlbItemIdFromUrl(rawItemIdOrUrl) || normalizeMlAdId(rawItemIdOrUrl);
  if (!itemId) return null;

  const gAccessToken = await getGoogleAccessToken();
  const spreadsheetId = await resolveSpreadsheetId(gAccessToken);
  const contasHeaders = await ensureSheetHeaderRowIncludesColumns(
    gAccessToken,
    spreadsheetId,
    TAB_CONTAS_CONECTADAS,
    HEADERS_CONTAS_CONECTADAS
  );
  const rows = await readSheetTabRecords(
    gAccessToken,
    spreadsheetId,
    TAB_CONTAS_CONECTADAS,
    contasHeaders
  );
  const oauthAccounts = mapConnectedAccountsForUser(rows, usuario).filter(
    (a) => String(a.modoConexao || '').toLowerCase() === 'oauth'
  );
  if (oauthAccounts.length === 0) return null;

  const preferred = preferredContaId
    ? oauthAccounts.find(
        (a) =>
          a.contaId.toLowerCase() === preferredContaId.toLowerCase() ||
          a.sellerId === preferredContaId
      )
    : undefined;

  const firstAcc = preferred || oauthAccounts[0];
  let tokenInfo = await getValidMlOAuthTokenForAccount(
    usuario,
    firstAcc.contaId
  );
  if (!tokenInfo || !tokenInfo.accessToken) return null;

  const itemResp = await fetch(`https://api.mercadolibre.com/items/${itemId}`, {
    headers: {
      Authorization: `Bearer ${tokenInfo.accessToken}`,
      Accept: 'application/json',
    },
  });
  if (!itemResp.ok) return null;
  const itemJson = (await itemResp.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!itemJson || !itemJson.id) return null;

  const itemSellerId = String(itemJson.seller_id || '').trim();
  const matchedOwnerAcc = oauthAccounts.find(
    (a) => a.sellerId && a.sellerId === itemSellerId
  );
  const pertenceAContaConectada = Boolean(matchedOwnerAcc);

  if (matchedOwnerAcc && matchedOwnerAcc.contaId !== firstAcc.contaId) {
    const ownerToken = await getValidMlOAuthTokenForAccount(
      usuario,
      matchedOwnerAcc.contaId
    );
    if (ownerToken?.accessToken) {
      tokenInfo = ownerToken;
    }
  }

  const activeContaId = matchedOwnerAcc?.contaId || firstAcc.contaId;
  const categoryId = String(itemJson.category_id || '').trim();

  // Descrição, categoria, atributos da categoria e visitas reais em paralelo
  const [descResp, catResp, catAttrResp, visitsRes] = await Promise.all([
    fetch(`https://api.mercadolibre.com/items/${itemId}/description`, {
      headers: {
        Authorization: `Bearer ${tokenInfo.accessToken}`,
        Accept: 'application/json',
      },
    }).catch(() => null),
    categoryId
      ? fetch(
          `https://api.mercadolibre.com/categories/${encodeURIComponent(
            categoryId
          )}`,
          {
            headers: {
              Authorization: `Bearer ${tokenInfo.accessToken}`,
              Accept: 'application/json',
            },
          }
        ).catch(() => null)
      : Promise.resolve(null),
    categoryId
      ? fetch(
          `https://api.mercadolibre.com/categories/${encodeURIComponent(
            categoryId
          )}/attributes`,
          {
            headers: {
              Authorization: `Bearer ${tokenInfo.accessToken}`,
              Accept: 'application/json',
            },
          }
        ).catch(() => null)
      : Promise.resolve(null),
    fetchMlItemVisitsWindows(tokenInfo.accessToken, [itemId]),
  ]);
  const visitsMap = visitsRes.totals;

  let descricaoAtual = '';
  if (descResp && descResp.ok) {
    const dJson = (await descResp.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    descricaoAtual = String(dJson?.plain_text || dJson?.text || '').trim();
  }

  let categoryName = categoryId || 'Sem categoria';
  let categoryPath = '';
  let catJson: Record<string, unknown> | null = null;
  if (catResp && catResp.ok) {
    catJson = (await catResp.json().catch(() => null)) as Record<string, unknown> | null;
  } else if (categoryId) {
    const publicCatResp = await fetch(
      `https://api.mercadolibre.com/categories/${encodeURIComponent(categoryId)}`,
      { headers: { Accept: 'application/json' } }
    ).catch(() => null);
    if (publicCatResp && publicCatResp.ok) {
      catJson = (await publicCatResp.json().catch(() => null)) as Record<string, unknown> | null;
    }
  }
  if (catJson) {
    const realCatName = String(catJson.name || '').trim();
    if (realCatName) categoryName = realCatName;
    if (Array.isArray(catJson.path_from_root)) {
      categoryPath = (catJson.path_from_root as Array<Record<string, unknown>>)
        .map((p) => String(p?.name || '').trim())
        .filter(Boolean)
        .join(' > ');
    }
  }

  const catAttrsRaw =
    catAttrResp && catAttrResp.ok
      ? ((await catAttrResp.json().catch(() => [])) as Array<
          Record<string, unknown>
        >)
      : [];

  const rawItemAttrs = Array.isArray(itemJson.attributes)
    ? (itemJson.attributes as Array<Record<string, unknown>>)
    : [];

  const catAttrById = new Map<string, Record<string, unknown>>();
  for (const ca of catAttrsRaw) {
    const caId = String(ca.id || '').trim().toUpperCase();
    if (caId) catAttrById.set(caId, ca);
  }

  const filledAttrIds = new Set<string>();
  const preenchidos: MlTechAttributeEntry[] = [];
  for (const a of rawItemAttrs) {
    const id = String(a.id || '').trim().toUpperCase();
    const name = String(a.name || id).trim();
    const structObj =
      a.value_struct && typeof a.value_struct === 'object'
        ? (a.value_struct as Record<string, unknown>)
        : null;
    const structText =
      structObj && structObj.number !== undefined && structObj.number !== null
        ? `${structObj.number}${structObj.unit ? ` ${String(structObj.unit).trim()}` : ''}`.trim()
        : '';
    const firstValObj =
      Array.isArray(a.values) && a.values[0] && typeof a.values[0] === 'object'
        ? (a.values[0] as Record<string, unknown>)
        : null;
    const valName = String(
      a.value_name || firstValObj?.name || structText || a.value_id || ''
    ).trim();
    if (!id || !valName) continue;
    filledAttrIds.add(id);
    const catSchema = catAttrById.get(id);
    const tags =
      catSchema?.tags && typeof catSchema.tags === 'object'
        ? (catSchema.tags as Record<string, unknown>)
        : {};
    preenchidos.push({
      id,
      name,
      valueName: valName,
      required: Boolean(tags.required),
      catalogRequired: Boolean(tags.catalog_required),
    });
  }

  const faltantes: MlMissingAttributeEntry[] = [];
  for (const ca of catAttrsRaw) {
    const id = String(ca.id || '').trim().toUpperCase();
    if (!id || filledAttrIds.has(id)) continue;
    const tags =
      ca.tags && typeof ca.tags === 'object'
        ? (ca.tags as Record<string, unknown>)
        : {};
    if (tags.hidden || tags.read_only) continue;
    faltantes.push({
      id,
      name: String(ca.name || id).trim(),
      required: Boolean(tags.required),
      catalogRequired: Boolean(tags.catalog_required),
      valueType: String(ca.value_type || 'string').trim(),
    });
  }

  faltantes.sort((a, b) => {
    const reqDiff = (b.required ? 1 : 0) - (a.required ? 1 : 0);
    if (reqDiff !== 0) return reqDiff;
    return (b.catalogRequired ? 1 : 0) - (a.catalogRequired ? 1 : 0);
  });

  const totalCategoria = preenchidos.length + faltantes.length;
  const obrigatoriosFaltantes = faltantes.filter(
    (f) => f.required || f.catalogRequired
  ).length;
  const taxaPreenchimentoPct =
    totalCategoria > 0
      ? Number(((preenchidos.length / totalCategoria) * 100).toFixed(1))
      : 100;

  const visitas = visitsMap.get(itemId) || { h24: 0, d7: 0, d15: 0, d30: 0 };

  // Vendas reais de pedidos pagos: usa cache de 60 min se fresco, ou busca pedidos do seller para este item
  let h24Stats = buildMlWindowStats(visitas.h24, 0, 0, 0);
  let d7Stats = buildMlWindowStats(visitas.d7, 0, 0, 0);
  let d15Stats = buildMlWindowStats(visitas.d15, 0, 0, 0);
  let d30Stats = buildMlWindowStats(visitas.d30, 0, 0, 0);
  let historicoHorario = Array(24).fill(0) as number[];
  let historicoDiario: MlDailyPurchasePoint[] = [];

  if (pertenceAContaConectada) {
    const cacheEntry = ML_HOURLY_METRICS_CACHE.get(
      buildMlMetricsCacheKey(usuario, activeContaId)
    );
    const cachedItem =
      cacheEntry &&
      isMlMetricsCacheFresh({
        atualizadoEmMs: cacheEntry.atualizadoEmMs,
        proximaAtualizacaoEmMs: cacheEntry.proximaAtualizacaoEmMs,
        ttlMs: ML_METRICS_CACHE_TTL_MS,
      })
        ? cacheEntry.items.find((it) => it.itemId === itemId)
        : undefined;

    if (cachedItem) {
      h24Stats = buildMlWindowStats(
        visitas.h24 || cachedItem.janelas.h24.visitas,
        cachedItem.janelas.h24.unidades,
        cachedItem.janelas.h24.pedidos,
        cachedItem.janelas.h24.faturamento
      );
      d7Stats = buildMlWindowStats(
        visitas.d7 || cachedItem.janelas.d7.visitas,
        cachedItem.janelas.d7.unidades,
        cachedItem.janelas.d7.pedidos,
        cachedItem.janelas.d7.faturamento
      );
      d15Stats = buildMlWindowStats(
        visitas.d15 || cachedItem.janelas.d15.visitas,
        cachedItem.janelas.d15.unidades,
        cachedItem.janelas.d15.pedidos,
        cachedItem.janelas.d15.faturamento
      );
      d30Stats = buildMlWindowStats(
        visitas.d30 || cachedItem.janelas.d30.visitas,
        cachedItem.janelas.d30.unidades,
        cachedItem.janelas.d30.pedidos,
        cachedItem.janelas.d30.faturamento
      );
      historicoHorario = cachedItem.historicoHorario;
      historicoDiario = cachedItem.historicoDiario;
    } else {
      const ordersRes = await fetchMlPaidOrdersMetrics(
        tokenInfo.accessToken,
        itemSellerId || tokenInfo.sellerId,
        itemId
      );
      const o = ordersRes.ordersMap.get(itemId);
      if (o) {
        h24Stats = buildMlWindowStats(
          visitas.h24,
          o.h24.unidades,
          o.h24.orderIds.size,
          o.h24.faturamento
        );
        d7Stats = buildMlWindowStats(
          visitas.d7,
          o.d7.unidades,
          o.d7.orderIds.size,
          o.d7.faturamento
        );
        d15Stats = buildMlWindowStats(
          visitas.d15,
          o.d15.unidades,
          o.d15.orderIds.size,
          o.d15.faturamento
        );
        d30Stats = buildMlWindowStats(
          visitas.d30,
          o.d30.unidades,
          o.d30.orderIds.size,
          o.d30.faturamento
        );
        historicoHorario = o.historicoHorario;
        historicoDiario = Array.from(o.dailyMap.values())
          .sort((a, b) => a.dateKeyBr.localeCompare(b.dateKeyBr))
          .map((d) => ({
            dataBr: d.dataBr,
            dateKeyBr: d.dateKeyBr,
            unidades: d.unidades,
            pedidos: d.orderIds.size || (d.unidades > 0 ? 1 : 0),
            faturamento: d.faturamento,
          }));
      }
    }
  }

  const rawPictures = Array.isArray(itemJson.pictures)
    ? (itemJson.pictures as Array<Record<string, unknown>>)
    : [];
  const pictures = rawPictures
    .map((p) => ({
      id: String(p.id || '').trim(),
      url: String(p.secure_url || p.url || '').trim(),
    }))
    .filter((p) => p.url);

  const shippingObj =
    itemJson.shipping && typeof itemJson.shipping === 'object'
      ? (itemJson.shipping as Record<string, unknown>)
      : {};
  const logisticType = String(shippingObj.logistic_type || '').trim();
  const listingTypeId = String(itemJson.listing_type_id || '').trim();
  const skuAttr = preenchidos.find((a) => a.id === 'SELLER_SKU');
  const price = Number(itemJson.price) || 0;
  const originalPrice =
    Number(itemJson.original_price || itemJson.base_price || price) || price;

  const findAttrVal = (...ids: string[]): string | undefined => {
    for (const targetId of ids) {
      const found = preenchidos.find((a) => a.id === targetId);
      if (found && found.valueName) return found.valueName;
    }
    return undefined;
  };

  let shippingHeight: string | undefined;
  let shippingWidth: string | undefined;
  let shippingLength: string | undefined;
  let shippingWeight: string | undefined;
  const rawDimensions = String(shippingObj.dimensions || '').trim();
  if (rawDimensions) {
    const [dimsPart, weightPart] = rawDimensions.split(',');
    const dNums = (dimsPart || '').split('x').map((x) => x.trim());
    if (dNums.length === 3) {
      if (Number(dNums[0]) > 0) shippingHeight = `${dNums[0]} cm`;
      if (Number(dNums[1]) > 0) shippingWidth = `${dNums[1]} cm`;
      if (Number(dNums[2]) > 0) shippingLength = `${dNums[2]} cm`;
    }
    const gNum = Number(weightPart);
    if (Number.isFinite(gNum) && gNum > 0) {
      shippingWeight = gNum >= 1000 ? `${Number((gNum / 1000).toFixed(2))} kg` : `${gNum} g`;
    }
  }

  const atributosChave = {
    marca: findAttrVal('BRAND'),
    linha: findAttrVal('LINE'),
    sabor: findAttrVal('PET_FOOD_FLAVOR', 'FLAVOR'),
    especieAnimal: findAttrVal('ANIMAL_SPECIES', 'PET_TYPE', 'ANIMAL_BREED_SIZE'),
    faseVida: findAttrVal('LIFE_STAGE'),
    pesoUnitario: findAttrVal('UNIT_WEIGHT'),
    pesoLiquido: findAttrVal('NET_WEIGHT', 'WEIGHT'),
    unidadesPorEmbalagem: findAttrVal('UNITS_PER_PACK', 'UNITS_PER_PACKAGE', 'UNITS_PER_UNIT'),
    pesoEmbalagem: findAttrVal('SELLER_PACKAGE_WEIGHT') || shippingWeight,
    altura: findAttrVal('SELLER_PACKAGE_HEIGHT', 'HEIGHT') || shippingHeight,
    largura: findAttrVal('SELLER_PACKAGE_WIDTH', 'WIDTH') || shippingWidth,
    comprimento: findAttrVal('SELLER_PACKAGE_LENGTH', 'LENGTH') || shippingLength,
    dimensoesEnvio: rawDimensions || undefined,
  };

  return {
    ok: true,
    origemDados: 'leitura_direta',
    seloOrigem: '🟢 Leitura Direta',
    pertenceAContaConectada,
    contaId: activeContaId,
    sellerId: itemSellerId || tokenInfo.sellerId,
    itemId,
    title: String(itemJson.title || '').trim() || itemId,
    price: Number(price.toFixed(2)),
    originalPrice: Number(originalPrice.toFixed(2)),
    availableQuantity: Math.max(
      0,
      Math.round(Number(itemJson.available_quantity) || 0)
    ),
    status: String(itemJson.status || '').trim() || 'active',
    permalink: resolveMlOfficialPermalink(itemJson.permalink, itemId),
    categoryId,
    categoryName,
    categoryPath: categoryPath || undefined,
    listingTypeId,
    tipoAnuncio:
      listingTypeId.toLowerCase() === 'gold_pro' ? 'Premium' : 'Clássico',
    catalogListing: Boolean(itemJson.catalog_listing),
    full: logisticType.toLowerCase() === 'fulfillment',
    logisticType,
    sellerSku: skuAttr?.valueName || extractMlSellerSkuFromItemBody(itemJson) || '',
    picturesCount: rawPictures.length,
    pictures,
    descricaoAtual,
    attributes: preenchidos,
    atributosChave,
    fichaTecnica: {
      totalCategoria,
      totalPreenchidos: preenchidos.length,
      totalFaltantes: faltantes.length,
      obrigatoriosFaltantes,
      taxaPreenchimentoPct,
      preenchidos,
      faltantes: faltantes.slice(0, 40),
    },
    visitas,
    vendasReais: {
      h24: h24Stats,
      d7: d7Stats,
      d15: d15Stats,
      d30: d30Stats,
      historicoHorario,
      historicoDiario,
    },
  };
}

async function handleMlRealMetrics(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const reqContaId = String(
    req.query.contaId || body.contaId || body.conta_id || ''
  ).trim();
  const forceRefresh = isForceRefreshRequest(req);

  const rawPeriodo = String(
    req.query.periodo || body.periodo || '30d'
  ).trim();
  const periodo: MlMetricsPeriodKey = normalizeMlMetricsPeriodKey(rawPeriodo);

  try {
    const gAccessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(gAccessToken);
    const contasHeaders = await ensureSheetHeaderRowIncludesColumns(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      HEADERS_CONTAS_CONECTADAS
    );
    const rows = await readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      contasHeaders
    );
    const oauthAccounts = mapConnectedAccountsForUser(rows, user.usuario).filter(
      (a) => String(a.modoConexao || '').toLowerCase() === 'oauth'
    );

    if (oauthAccounts.length === 0) {
      res.status(200).json({
        ok: true,
        hasConnectedOAuth: false,
        origemDados: 'leitura_direta',
        seloOrigem: '🟢 Leitura Direta',
        cacheHit: false,
        cacheTtlMinutos: 5,
        periodoSelecionado: periodo,
        contas: [],
        items: [],
        rankings: {
          maisAcessados: [],
          maisComprados: [],
          maiorConversao: [],
        },
        message:
          'Nenhuma conta conectada via OAuth oficial do Mercado Livre para este usuário.',
      });
      return;
    }

    const contaFilterNorm = reqContaId.trim().toLowerCase();
    const isAllAccountsFilter =
      !contaFilterNorm ||
      contaFilterNorm === 'all' ||
      contaFilterNorm === 'todos' ||
      contaFilterNorm === 'todas' ||
      contaFilterNorm === 'todas_contas' ||
      contaFilterNorm === 'todas as contas';
    const targetAccounts = !isAllAccountsFilter
      ? oauthAccounts.filter(
          (a) =>
            a.contaId.toLowerCase() === contaFilterNorm ||
            a.sellerId === reqContaId
        )
      : oauthAccounts;

    if (targetAccounts.length === 0) {
      res.status(404).json({
        error: `Conta "${reqContaId}" não encontrada nas conexões OAuth do usuário.`,
      });
      return;
    }

    const [estoqueRows, upsellerMapRows, skuMapRelRows] = await Promise.all([
      readSheetTabRecords(
        gAccessToken,
        spreadsheetId,
        TAB_ESTOQUE_CUSTOS,
        HEADERS_ESTOQUE_CUSTOS
      ).catch(() => []),
      readSheetTabRecords(
        gAccessToken,
        spreadsheetId,
        TAB_MAPA_SKUS_UPSELLER,
        HEADERS_MAPA_SKUS_UPSELLER
      ).catch(() => []),
      readSheetTabRecords(
        gAccessToken,
        spreadsheetId,
        TAB_SKU_MAP_RELATIONSHIP,
        HEADERS_SKU_MAP_RELATIONSHIP
      ).catch(() => []),
    ]);
    const inventoryItems = mapInventorySheetRowsForUser(estoqueRows, user.usuario);
    const upsellerSkuMap = mapUpsellerSheetRowsForUser(upsellerMapRows, user.usuario);
    const skuMapRelationships = mapSkuMapRelationshipRowsForUser(
      skuMapRelRows,
      user.usuario
    );

    const entries = await Promise.all(
      targetAccounts.map((acc) =>
        computeAndCacheMlAccountRealMetrics(
          user.usuario,
          acc.contaId,
          forceRefresh
        )
      )
    );

    const allItems: MlItemRealMetrics[] = entries
      .flatMap((e) => e.items)
      .map((item) => {
        const normId =
          normalizeMlAdId(item.itemId) || String(item.itemId || '').trim().toUpperCase();
        const fixWindow = (w?: MlRealWindowStats): MlRealWindowStats =>
          buildMlWindowStats(
            w?.visitas ?? 0,
            w?.unidades ?? 0,
            w?.pedidos ?? 0,
            w?.faturamento ?? 0
          );
        const titulo = resolveRealListingDisplayTitle({
          titulo: item.titulo,
          itemId: normId,
          sellerSku: item.sellerSku,
          permalink: item.url,
        });
        const econ = resolveListingRealCostEconomics({
          precoVenda: item.preco,
          sellerSku: item.sellerSku,
          itemId: normId,
          contaId: item.contaId,
          titulo,
          listingTypeId: item.listingTypeId,
          catalogListing: item.catalogo,
          inventoryItems,
          upsellerSkuMap,
          skuMapRelationships,
        });
        return {
          ...item,
          itemId: normId,
          titulo,
          janelas: {
            h24: fixWindow(item.janelas?.h24),
            d7: fixWindow(item.janelas?.d7),
            d15: fixWindow(item.janelas?.d15),
            d30: fixWindow(item.janelas?.d30),
          },
          custo_real: econ.custo_real,
          margem_real: econ.margem_real,
          lucro_liquido: econ.lucro_liquido,
          status_custo: econ.status_custo,
          acos_ideal: econ.acos_ideal,
          roas_objetivo: econ.roas_objetivo,
        };
      });

    const rankings = buildMlAccountRankings(allItems, periodo);
    const resumoGeral = summarizeOrdersAccountForList(allItems);
    const allCacheHit = entries.every((e) => e.cacheHit);
    const validUpdatedList = entries
      .map((e) => e.atualizadoEmMs)
      .filter(isValidEpochTimestampMs);
    const validNextList = entries
      .map((e) => e.proximaAtualizacaoEmMs)
      .filter(isValidEpochTimestampMs);
    const latestUpdatedMs =
      validUpdatedList.length > 0 ? Math.max(...validUpdatedList) : Date.now();
    const earliestNextMs =
      validNextList.length > 0
        ? Math.min(...validNextList)
        : latestUpdatedMs + ML_METRICS_CACHE_TTL_MS;
    const anyFallbackCache = entries.some((e) => e.statusLeitura === 'cache_seguro');

    res.status(200).json({
      ok: true,
      hasConnectedOAuth: true,
      origemDados: anyFallbackCache ? 'cache_seguro' : 'leitura_direta',
      seloOrigem: anyFallbackCache ? '🛡️ Cache Seguro (Anti-Zero)' : '🟢 Leitura Direta',
      cacheHit: allCacheHit,
      cacheTtlMinutos: 5,
      atualizadoEmBr: formatMsAsBrasiliaDateTime(latestUpdatedMs),
      proximaAtualizacaoEmBr: formatMsAsBrasiliaDateTime(earliestNextMs),
      periodoSelecionado: periodo,
      resumo: resumoGeral,
      contas: entries.map((e) => {
        const clean = sanitizeMlCacheEntryTimestamps(e);
        return {
          contaId: clean.contaId,
          nomeConta: clean.nomeConta,
          sellerId: clean.sellerId,
          totalAnuncios: clean.items.length,
          atualizadoEmBr: clean.atualizadoEmBr,
          proximaAtualizacaoEmBr: clean.proximaAtualizacaoEmBr,
          cacheHit: e.cacheHit,
        };
      }),
      items: allItems,
      rankings,
    });
  } catch (err) {
    const rawStatus = (err as { httpStatus?: number })?.httpStatus;
    const status =
      rawStatus && rawStatus >= 400 && rawStatus < 600 ? rawStatus : 503;
    res.status(status).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao consultar visitas e pedidos reais na API do Mercado Livre.',
      httpStatus: status,
    });
  }
}

async function resolveTargetOAuthAccountsForUser(
  usuario: string,
  reqContaId?: string
): Promise<{
  oauthAccounts: ConnectedAccountRecord[];
  targetAccounts: ConnectedAccountRecord[];
  inventoryItems: InventoryCostItem[];
  upsellerSkuMap: UpsellerSkuMapRow[];
  skuMapRelationships: SkuMapRelationshipRecord[];
}> {
  const gAccessToken = await getGoogleAccessToken();
  const spreadsheetId = await resolveSpreadsheetId(gAccessToken);
  const contasHeaders = await ensureSheetHeaderRowIncludesColumns(
    gAccessToken,
    spreadsheetId,
    TAB_CONTAS_CONECTADAS,
    HEADERS_CONTAS_CONECTADAS
  );
  const [contasRows, estoqueRows, upsellerRows, skuMapRelRows] = await Promise.all([
    readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_CONTAS_CONECTADAS,
      contasHeaders
    ),
    readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_ESTOQUE_CUSTOS,
      HEADERS_ESTOQUE_CUSTOS
    ).catch(() => []),
    readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_MAPA_SKUS_UPSELLER,
      HEADERS_MAPA_SKUS_UPSELLER
    ).catch(() => []),
    readSheetTabRecords(
      gAccessToken,
      spreadsheetId,
      TAB_SKU_MAP_RELATIONSHIP,
      HEADERS_SKU_MAP_RELATIONSHIP
    ).catch(() => []),
  ]);

  const oauthAccounts = mapConnectedAccountsForUser(contasRows, usuario).filter(
    (a) => String(a.modoConexao || '').toLowerCase() === 'oauth'
  );
  const cleanConta = String(reqContaId || '').trim().toLowerCase();
  const targetAccounts =
    cleanConta && cleanConta !== 'todos' && cleanConta !== 'all'
      ? oauthAccounts.filter(
          (a) =>
            a.contaId.toLowerCase() === cleanConta ||
            a.sellerId.toLowerCase() === cleanConta
        )
      : oauthAccounts;

  return {
    oauthAccounts,
    targetAccounts,
    inventoryItems: mapInventorySheetRowsForUser(estoqueRows, usuario),
    upsellerSkuMap: mapUpsellerSheetRowsForUser(upsellerRows, usuario),
    skuMapRelationships: mapSkuMapRelationshipRowsForUser(skuMapRelRows, usuario),
  };
}

interface MlCatalogBuyBoxServerInfo {
  itemId: string;
  contaId: string;
  nomeConta: string;
  sellerId: string;
  catalogProductId: string;
  titulo: string;
  meuPreco: number;
  winning: boolean;
  leaderItemId: string;
  leaderPrice: number;
  secondPlaceItemId: string | null;
  secondPlacePrice: number | null;
  priceDiffToSecond: number | null;
  priceDiffToLeader: number | null;
  offersCount: number;
  checkedAtBr: string;
  status: 'ganhando' | 'perdendo' | 'indisponivel';
  error?: string;
}

const ML_BUY_BOX_CACHE_TTL_MS = 10 * 60 * 1000;
const ML_BUY_BOX_CACHE = new Map<
  string,
  { atualizadoEmMs: number; atualizadoEmBr: string; items: MlCatalogBuyBoxServerInfo[] }
>();

async function fetchMlCatalogProductItemsBuyBox(
  accessToken: string,
  catalogProductId: string
): Promise<{
  offers: Array<{ itemId: string; sellerId: string; price: number; isWinner: boolean }>;
  error?: string;
}> {
  try {
    const resp = await fetch(
      `https://api.mercadolibre.com/products/${encodeURIComponent(catalogProductId)}/items`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
      }
    );
    if (!resp.ok) {
      return { offers: [], error: `HTTP ${resp.status} ao consultar /products/${catalogProductId}/items` };
    }
    const raw = (await resp.json().catch(() => null)) as
      | Array<Record<string, unknown>>
      | { results?: Array<Record<string, unknown>> }
      | null;
    const rawList = Array.isArray(raw)
      ? raw
      : raw && Array.isArray(raw.results)
        ? raw.results
        : [];
    const offers = rawList
      .filter((entry) => {
        const st = String(entry.status || '').trim().toLowerCase();
        return !st || st === 'active';
      })
      .map((entry) => {
        const itemId = String(entry.item_id || entry.id || '').trim().toUpperCase();
        const sellerId = String(entry.seller_id || '').trim();
        const price = Number(entry.price) || 0;
        const isWinner =
          entry.buy_box_winner === true ||
          entry.winner === true ||
          String(entry.buy_box_winner || '').toLowerCase() === 'true';
        return { itemId, sellerId, price: Number(price.toFixed(2)), isWinner };
      })
      .filter((o) => o.itemId && o.price > 0);
    return { offers };
  } catch (err) {
    return {
      offers: [],
      error: err instanceof Error ? err.message : 'Falha de rede ao consultar Buy Box no Catálogo.',
    };
  }
}

async function handleMlBuyBox(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const reqContaId = String(req.query.contaId || req.query.conta_id || '').trim();
  const forceRefresh = isForceRefreshRequest(req);

  try {
    const { oauthAccounts, targetAccounts } = await resolveTargetOAuthAccountsForUser(
      user.usuario,
      reqContaId
    );

    if (oauthAccounts.length === 0) {
      res.status(200).json({
        ok: true,
        hasConnectedOAuth: false,
        origemDados: 'leitura_direta',
        seloOrigem: '🟢 Leitura Direta',
        atualizadoEmBr: getBrasiliaDateParts().dateTimeBr,
        totalCatalogActive: 0,
        totalWinning: 0,
        totalLosing: 0,
        items: [],
        byItemId: {},
        message: 'Nenhuma conta conectada via OAuth oficial do Mercado Livre.',
      });
      return;
    }

    if (targetAccounts.length === 0) {
      res.status(404).json({
        error: `Conta "${reqContaId}" não encontrada nas conexões OAuth do usuário.`,
      });
      return;
    }

    const allItems: MlCatalogBuyBoxServerInfo[] = [];
    let anyCacheHit = false;

    for (const acc of targetAccounts) {
      const cacheKey = `${user.usuario.trim().toLowerCase()}::${acc.contaId.trim().toLowerCase()}`;
      const cached = ML_BUY_BOX_CACHE.get(cacheKey);
      if (
        !forceRefresh &&
        cached &&
        Date.now() - cached.atualizadoEmMs < ML_BUY_BOX_CACHE_TTL_MS
      ) {
        allItems.push(...cached.items);
        anyCacheHit = true;
        continue;
      }

      let tokenInfo: { accessToken: string; sellerId: string; nickname?: string } | null = null;
      try {
        tokenInfo = await getValidMlOAuthTokenForAccount(user.usuario, acc.contaId);
      } catch {
        tokenInfo = null;
      }
      if (!tokenInfo || !tokenInfo.accessToken) continue;

      const { accessToken, sellerId, nickname } = tokenInfo;
      const nomeConta = nickname || acc.nomeConta || acc.contaId;

      // Buscar 100% dos anúncios ativos da conta selecionada (sem corte de 400)
      const { ids: activeIds } = await fetchAllMlSellerItemIds({
        accessToken,
        sellerId,
        statusParam: 'active',
        logPrefix: '[ML BuyBox]',
      });

      interface ActiveCatalogListing {
        itemId: string;
        titulo: string;
        meuPreco: number;
        catalogProductId: string;
      }
      const catalogListings: ActiveCatalogListing[] = [];

      for (let i = 0; i < activeIds.length; i += 20) {
        const chunk = activeIds.slice(i, i + 20);
        const mResp = await fetch(
          `https://api.mercadolibre.com/items?ids=${chunk.join(',')}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              Accept: 'application/json',
            },
          }
        );
        if (!mResp.ok) continue;
        const mData = (await mResp.json().catch(() => [])) as Array<{
          code?: number;
          body?: Record<string, unknown>;
        }>;
        if (!Array.isArray(mData)) continue;

        for (const entry of mData) {
          if (entry.code !== 200 || !entry.body) continue;
          const b = entry.body;
          const status = String(b.status || '').trim().toLowerCase();
          const isCatalog = b.catalog_listing === true;
          const catalogProductId = String(b.catalog_product_id || '').trim();
          if (status !== 'active' || !isCatalog || !catalogProductId) continue;

          const itemId = String(b.id || '').trim().toUpperCase();
          if (!itemId) continue;

          catalogListings.push({
            itemId,
            titulo: String(b.title || '').trim() || itemId,
            meuPreco: Number((Number(b.price) || 0).toFixed(2)),
            catalogProductId,
          });
        }
      }

      const uniqueCatalogIds = Array.from(
        new Set(catalogListings.map((c) => c.catalogProductId))
      ).slice(0, 80);

      const offersByCatalogId = new Map<
        string,
        {
          offers: Array<{ itemId: string; sellerId: string; price: number; isWinner: boolean }>;
          error?: string;
        }
      >();

      for (let i = 0; i < uniqueCatalogIds.length; i += 5) {
        const batch = uniqueCatalogIds.slice(i, i + 5);
        await Promise.allSettled(
          batch.map(async (catProdId) => {
            const resCat = await fetchMlCatalogProductItemsBuyBox(accessToken, catProdId);
            offersByCatalogId.set(catProdId, resCat);
          })
        );
      }

      const nowBr = getBrasiliaDateParts().dateTimeBr;
      const accountItems: MlCatalogBuyBoxServerInfo[] = catalogListings.map((cl) => {
        const prodData = offersByCatalogId.get(cl.catalogProductId);
        const offers = prodData?.offers || [];
        if (offers.length === 0) {
          return {
            itemId: cl.itemId,
            contaId: acc.contaId,
            nomeConta,
            sellerId,
            catalogProductId: cl.catalogProductId,
            titulo: cl.titulo,
            meuPreco: cl.meuPreco,
            winning: false,
            leaderItemId: '',
            leaderPrice: 0,
            secondPlaceItemId: null,
            secondPlacePrice: null,
            priceDiffToSecond: null,
            priceDiffToLeader: null,
            offersCount: 0,
            checkedAtBr: nowBr,
            status: 'indisponivel',
            error: prodData?.error || 'Nenhuma oferta retornada para este catálogo.',
          };
        }

        const leader = offers.find((o) => o.isWinner) || offers[0];
        const secondPlace = offers.find((o) => o.itemId !== leader.itemId) || null;
        const winning = leader.itemId === cl.itemId;
        const secondPlacePrice = secondPlace ? secondPlace.price : null;
        const priceDiffToSecond =
          secondPlace !== null
            ? Number((secondPlace.price - leader.price).toFixed(2))
            : null;
        const priceDiffToLeader = Number((cl.meuPreco - leader.price).toFixed(2));

        return {
          itemId: cl.itemId,
          contaId: acc.contaId,
          nomeConta,
          sellerId,
          catalogProductId: cl.catalogProductId,
          titulo: cl.titulo,
          meuPreco: cl.meuPreco,
          winning,
          leaderItemId: leader.itemId,
          leaderPrice: leader.price,
          secondPlaceItemId: secondPlace ? secondPlace.itemId : null,
          secondPlacePrice,
          priceDiffToSecond,
          priceDiffToLeader,
          offersCount: offers.length,
          checkedAtBr: nowBr,
          status: winning ? 'ganhando' : 'perdendo',
        };
      });

      ML_BUY_BOX_CACHE.set(cacheKey, {
        atualizadoEmMs: Date.now(),
        atualizadoEmBr: nowBr,
        items: accountItems,
      });
      allItems.push(...accountItems);
    }

    const byItemId: Record<string, MlCatalogBuyBoxServerInfo> = {};
    let totalWinning = 0;
    let totalLosing = 0;
    for (const item of allItems) {
      byItemId[item.itemId.toUpperCase()] = item;
      if (item.status === 'ganhando') totalWinning++;
      else if (item.status === 'perdendo') totalLosing++;
    }

    res.status(200).json({
      ok: true,
      hasConnectedOAuth: true,
      origemDados: 'leitura_direta',
      seloOrigem: '🟢 Leitura Direta',
      cacheHit: anyCacheHit,
      atualizadoEmBr: allItems[0]?.checkedAtBr || getBrasiliaDateParts().dateTimeBr,
      totalCatalogActive: allItems.length,
      totalWinning,
      totalLosing,
      items: allItems,
      byItemId,
    });
  } catch (err) {
    res.status(503).json({
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao consultar Buy Box do Catálogo no Mercado Livre.',
    });
  }
}

interface MlRealPromotionEntry {
  contaId: string;
  nomeConta: string;
  sellerId: string;
  itemId: string;
  titulo: string;
  title: string;
  sellerSku: string;
  SELLER_SKU: string;
  url: string;
  permalink: string;
  thumbnail: string;
  promocaoId: string;
  promocaoNome: string;
  promocaoTipo: string;
  status: 'started' | 'candidate' | 'pending';
  statusLabel: 'Ativa' | 'Elegível';
  original_price: number;
  deal_price: number;
  desconto_pct: number;
  preco_atual: number;
  tarifa_ml: number;
  frete: number;
  imposto_valor: number;
  custo_real: number | null;
  gastos: number;
  gasto_operacional_rateado: number;
  lucro_liquido: number | null;
  lucro_liquido_antes_gastos: number | null;
  margem_real: number | null;
  lucro_preco_atual: number | null;
  margem_preco_atual: number | null;
  preco_ideal: number | null;
  atinge_meta: boolean;
  em_prejuizo: boolean;
  meta_lucro_label: string | null;
  listingTypeId?: string;
  listingTypeLabel?: string;
  categoryId?: string;
  catalogProductId?: string;
  mappedSku?: string;
  comissaoPct?: number;
  taxaFixa?: number;
  tarifaFonte?: 'listing_prices' | 'fallback';
  freteFonte?: 'shipping_options_free' | 'buyer_pays' | 'unavailable';
  freeShipping?: boolean;
  fonte_promocao: 'seller_promotions' | 'vitrine_original_price';
  status_custo: 'Com Custo' | 'Sem Custo';
  classificacao: 'lucrativa' | 'prejuizo' | 'sem_custo';
}

async function handleMlPromotions(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const reqContaId = String(req.query.contaId || req.query.conta_id || '').trim();
  const forceRefresh = isForceRefreshRequest(req);
  const cacheKey = `${user.usuario.trim().toLowerCase()}::promocoes:v5::${reqContaId.toLowerCase() || 'todos'}`;

  if (!forceRefresh) {
    const cached = getCachedMlPayload<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.status(200).json({ ...cached, cacheHit: true });
      return;
    }
  }

  try {
    const [
      {
        oauthAccounts,
        targetAccounts,
        inventoryItems,
        upsellerSkuMap,
        skuMapRelationships,
      },
      userExpenses,
      profitTarget,
      catalogoLojasRows,
    ] = await Promise.all([
      resolveTargetOAuthAccountsForUser(user.usuario, reqContaId),
      readUserOperationalExpenses(user.usuario).catch(() => []),
      readUserProfitTarget(user.usuario).catch(() => null),
      (async () => {
        try {
          const gt = await getGoogleAccessToken();
          const sid = await resolveSpreadsheetId(gt);
          return await readSheetTabRecords(
            gt,
            sid,
            TAB_CATALOGO_LOJAS,
            HEADERS_CATALOGO_LOJAS
          ).catch(() => []);
        } catch {
          return [] as Array<Record<string, string>>;
        }
      })(),
    ]);

    if (oauthAccounts.length === 0) {
      res.status(200).json({
        ok: true,
        hasConnectedOAuth: false,
        origemDados: 'leitura_direta',
        seloOrigem: '🟢 Leitura Direta',
        cacheHit: false,
        cacheTtlMinutos: 5,
        gastosMensaisTotais: 0,
        metaLucro: profitTarget,
        campanhasUsuario: [],
        promocoes: [],
        resumo: {
          totalAtivas: 0,
          totalElegiveis: 0,
          totalSemCusto: 0,
          totalLucroPositivo: 0,
          totalPrejuizo: 0,
          totalEmPrejuizoOuAbaixoMeta: 0,
        },
        message: 'Nenhuma conta do Mercado Livre conectada via OAuth.',
      });
      return;
    }

    if (targetAccounts.length === 0) {
      res.status(404).json({
        error: `Conta "${reqContaId}" não encontrada nas conexões OAuth do usuário.`,
      });
      return;
    }

    // Índice cruzado da aba Catalogo_Lojas para garantir 100% de título real, SKU, thumbnail e permalink
    const userNorm = user.usuario.trim().toLowerCase();
    const catalogoByContaMlb = new Map<string, CatalogoLojaPromoFallback>();
    const catalogoByMlb = new Map<string, CatalogoLojaPromoFallback>();
    for (const row of catalogoLojasRows) {
      if (String(row.Usuario || '').trim().toLowerCase() !== userNorm) continue;
      const rawUrl = String(row.URL_Produto || row.Permalink || '').trim();
      const normMlb = normalizeMlAdId(
        row.ID_Anuncio || extractMlbItemIdFromUrl(rawUrl) || ''
      );
      if (!normMlb || !/^MLB\d+$/.test(normMlb)) continue;

      const rawTitle = String(row.Titulo || '').trim();
      const cleanTitle =
        rawTitle &&
        !isGenericMarketplaceTitle(rawTitle) &&
        !/^#?MLB[-_]?\d+$/i.test(rawTitle) &&
        !/^An[uú]ncio ativo no Mercado Livre$/i.test(rawTitle)
          ? rawTitle
          : '';
      const cleanThumb = String(row.Thumbnail || row.Imagem || row.Foto || '')
        .trim()
        .replace(/^http:\/\//i, 'https://');
      const cleanSku = String(
        row.Seller_SKU || row.SKU_UpSeller || row.SKU || ''
      ).trim();
      const cleanPermalink =
        rawUrl && !/^https?:\/\/produto\.mercadolivre\.com\.br\/MLB-?\d+\/?$/i.test(rawUrl)
          ? rawUrl
          : '';

      const fallbackEntry: CatalogoLojaPromoFallback = {
        itemId: normMlb,
        titulo: cleanTitle,
        thumbnail: cleanThumb,
        sellerSku: cleanSku,
        permalink: cleanPermalink || rawUrl,
        preco: Number(parseSheetNum(row.Preco, 0).toFixed(2)),
        originalPrice: Number(parseSheetNum(row.Original_Price, 0).toFixed(2)),
        catalogo: isFlagSim(row.Catalogo),
      };

      const rConta = String(row.Conta_ID || '').trim().toLowerCase();
      if (rConta) {
        const prevConta = catalogoByContaMlb.get(`${rConta}::${normMlb}`);
        if (!prevConta || (!prevConta.titulo && fallbackEntry.titulo)) {
          catalogoByContaMlb.set(`${rConta}::${normMlb}`, fallbackEntry);
        }
      }
      const prevGlobal = catalogoByMlb.get(normMlb);
      if (!prevGlobal || (!prevGlobal.titulo && fallbackEntry.titulo)) {
        catalogoByMlb.set(normMlb, fallbackEntry);
      }
    }

    const campanhasUsuario: Array<Record<string, unknown>> = [];
    const promocoes: MlRealPromotionEntry[] = [];
    const dedupePromoKeys = new Set<string>();
    let mainPromosPermissionDenied = false;
    let totalGastosMensaisConsiderados = 0;

    for (const acc of targetAccounts) {
      const tokenInfo = await getValidMlOAuthTokenForAccount(user.usuario, acc.contaId);
      if (!tokenInfo?.accessToken) {
        mainPromosPermissionDenied = true;
        continue;
      }

      const { accessToken, sellerId, nickname } = tokenInfo;
      const nomeConta = acc.nomeConta || nickname || acc.contaId;
      const contaKey = acc.contaId.trim().toLowerCase();
      const getCatalogFallbackForMlb = (
        mlbId: string
      ): CatalogoLojaPromoFallback | null => {
        const norm = normalizeMlAdId(mlbId);
        if (!norm) return null;
        return (
          catalogoByContaMlb.get(`${contaKey}::${norm}`) ||
          catalogoByMlb.get(norm) ||
          null
        );
      };
      const accountMonthlyExpenses = sumOperationalExpensesForAccount(
        userExpenses,
        acc.contaId
      );
      totalGastosMensaisConsiderados += accountMonthlyExpenses;

      // 1) Campanhas disponíveis / ativas da conta via /seller-promotions/users/{seller_id}?app_version=v2 com header version: v2
      const { campaigns: userCampaigns, permissionDenied: campPermDenied } =
        await fetchMlSellerPromotionCampaigns(accessToken, sellerId);
      if (campPermDenied) {
        mainPromosPermissionDenied = true;
      }

      for (const cp of userCampaigns) {
        campanhasUsuario.push({
          contaId: acc.contaId,
          nomeConta,
          sellerId,
          id: cp.id,
          nome: cp.nome,
          tipo: cp.tipo,
          status: cp.status,
          dataInicio: cp.dataInicio,
          dataFim: cp.dataFim,
        });
      }

      // 2) Varredura por campanha: /seller-promotions/promotions/{promotion_id}/items com header version: v2
      const scannableCampaigns = userCampaigns
        .filter((cp) => {
          const st = cp.status.toLowerCase();
          return (
            !st ||
            st === 'started' ||
            st === 'active' ||
            st === 'in_progress' ||
            st === 'pending' ||
            st === 'candidate'
          );
        })
        .slice(0, 25);

      const campaignItemEntries: Array<{
        itemId: string;
        rawPromo: Record<string, unknown>;
      }> = [];
      for (let i = 0; i < scannableCampaigns.length; i += 5) {
        const campChunk = scannableCampaigns.slice(i, i + 5);
        const batchCampaignItems = await Promise.all(
          campChunk.map((cp) => fetchMlPromotionCampaignItems(accessToken, cp))
        );
        for (const resCamp of batchCampaignItems) {
          if (resCamp.permissionDenied) {
            mainPromosPermissionDenied = true;
          }
          for (const rawEntry of resCamp.items) {
            const rawId = rawEntry.id || rawEntry.item_id || '';
            const entryItemId =
              normalizeMlAdId(rawId) || String(rawId).trim().toUpperCase();
            if (entryItemId && /^MLB\d+$/.test(entryItemId)) {
              campaignItemEntries.push({ itemId: entryItemId, rawPromo: rawEntry });
            }
          }
        }
      }

      // 3) Anúncios reais da conta + faturamento 30d para rateio de gastos operacionais
      const accountMetrics = await computeAndCacheMlAccountRealMetrics(
        user.usuario,
        acc.contaId,
        forceRefresh
      );
      const contaFaturamento30d = accountMetrics.items.reduce(
        (sum, it) => sum + Math.max(0, Number(it.janelas?.d30?.faturamento) || 0),
        0
      );

      // Busca direta oficial de todos os IDs ativos no Mercado Livre para não perder itens recentes fora do cache
      const liveActiveIdsSet = new Set<string>(
        accountMetrics.items
          .filter((it) => String(it.status || '').toLowerCase() === 'active')
          .map((it) => normalizeMlAdId(it.itemId) || it.itemId.toUpperCase())
          .filter((id) => /^MLB\d+$/.test(id))
      );
      try {
        const { ids: activeFoundIds } = await fetchAllMlSellerItemIds({
          accessToken,
          sellerId,
          statusParam: 'active',
          logPrefix: '[ML Promoções]',
        });
        for (const fid of activeFoundIds) {
          const normFid = normalizeMlAdId(fid);
          if (normFid && /^MLB\d+$/.test(normFid)) liveActiveIdsSet.add(normFid);
        }
      } catch {
        // Mantém os IDs já lidos em accountMetrics
      }

      const itemMetaById = new Map<
        string,
        ReturnType<typeof mergeMlPromoMetadataWithCatalogFallback>
      >(
        accountMetrics.items
          .map((it) => {
            const normId = normalizeMlAdId(it.itemId);
            if (!normId || !/^MLB\d+$/.test(normId)) return null;
            const rawUrl = String(it.url || '').trim();
            const rawTitulo = String(it.titulo || '').trim();
            const cleanSeedTitle =
              rawTitulo &&
              !isGenericMarketplaceTitle(rawTitulo) &&
              !/^#?MLB[-_]?\d+$/i.test(rawTitulo) &&
              !/^An[uú]ncio ativo no Mercado Livre$/i.test(rawTitulo)
                ? rawTitulo
                : '';
            const mergedSeed = mergeMlPromoMetadataWithCatalogFallback({
              itemId: normId,
              prevMeta: {
                titulo: cleanSeedTitle,
                sellerSku: it.sellerSku,
                url: rawUrl,
                permalinkLiteral:
                  rawUrl &&
                  !/^https?:\/\/produto\.mercadolivre\.com\.br\/MLB-?\d+\/?$/i.test(rawUrl)
                    ? rawUrl
                    : '',
                thumbnail: String(it.thumbnail || '').replace(/^http:\/\//i, 'https://'),
                preco: it.preco,
                originalPrice: it.originalPrice,
                listingTypeId: it.listingTypeId,
                categoryId: it.categoryId,
                catalogo: it.catalogo,
                catalogProductId: it.catalogProductId,
                status: it.status,
                faturamento30d: Math.max(0, Number(it.janelas?.d30?.faturamento) || 0),
                unidades30d: Math.max(0, Number(it.janelas?.d30?.unidades) || 0),
              },
              catalogFallback: getCatalogFallbackForMlb(normId),
            });
            return [normId, mergedSeed] as const;
          })
          .filter((pair): pair is readonly [string, ReturnType<typeof mergeMlPromoMetadataWithCatalogFallback>] => Boolean(pair))
      );

      // 4) Consulta direta GET /seller-promotions/items/{item_id}?app_version=v2 com header version: v2 em lotes paralelos para TODOS os anúncios ativos
      const activeItemIds = Array.from(liveActiveIdsSet);
      const perItemPromoEntries: Array<{
        itemId: string;
        rawPromo: Record<string, unknown>;
      }> = [];
      for (let i = 0; i < activeItemIds.length; i += 10) {
        const chunkIds = activeItemIds.slice(i, i + 10);
        const batchPromos = await Promise.all(
          chunkIds.map((id) => fetchMlItemPromotionsRaw(accessToken, id))
        );

        for (let j = 0; j < chunkIds.length; j += 1) {
          const itemId = normalizeMlAdId(chunkIds[j]);
          if (!itemId) continue;
          const resItemPromo = batchPromos[j];
          if (resItemPromo.permissionDenied) {
            mainPromosPermissionDenied = true;
          }
          for (const p of resItemPromo.items) {
            perItemPromoEntries.push({
              itemId,
              rawPromo: p,
            });
          }
        }
      }

      // 5) Enriquecimento obrigatório via GET https://api.mercadolibre.com/items?ids=... em lotes de no máximo 20
      const promoUniqueIds = Array.from(
        new Set(
          [
            ...perItemPromoEntries.map((e) => normalizeMlAdId(e.itemId)),
            ...campaignItemEntries.map((e) => normalizeMlAdId(e.itemId)),
          ].filter((id) => /^MLB\d+$/.test(id))
        )
      );
      const promoUniqueSet = new Set(promoUniqueIds);
      const allLiveInspectIds = [
        ...promoUniqueIds,
        ...activeItemIds.filter((id) => !promoUniqueSet.has(id)),
      ];
      const batchSuccessIds = new Set<string>();

      const applyEnrichedMlItemBody = (b: Record<string, unknown>) => {
        const extracted = extractMlItemMetadataFromApiBody(b);
        if (!extracted) return;
        const prev = itemMetaById.get(extracted.itemId);
        const merged = mergeMlPromoMetadataWithCatalogFallback({
          itemId: extracted.itemId,
          apiMeta: extracted,
          prevMeta: prev,
          catalogFallback: getCatalogFallbackForMlb(extracted.itemId),
        });
        itemMetaById.set(extracted.itemId, merged);
        if (extracted.title) {
          batchSuccessIds.add(extracted.itemId);
        }
      };

      const fetchMultigetBatch = async (chunkIds: string[]) => {
        const url = `https://api.mercadolibre.com/items?ids=${chunkIds.join(',')}`;
        const retryDelays = [500, 1400];
        for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
          const mResp = await fetch(url, {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              Accept: 'application/json',
            },
            signal: AbortSignal.timeout(8000),
          });
          if (mResp.status === 401 || mResp.status === 403) {
            mainPromosPermissionDenied = true;
            return;
          }
          if ((mResp.status === 429 || mResp.status >= 500) && attempt < retryDelays.length) {
            await new Promise((r) => setTimeout(r, retryDelays[attempt]));
            continue;
          }
          if (!mResp.ok) return;
          const mData = (await mResp.json().catch(() => [])) as Array<{
            code?: number;
            body?: Record<string, unknown>;
          }>;
          if (!Array.isArray(mData)) return;
          for (const entry of mData) {
            if (entry.code !== 200 || !entry.body) continue;
            applyEnrichedMlItemBody(entry.body);
          }
          return;
        }
      };

      for (let i = 0; i < allLiveInspectIds.length; i += 20) {
        const chunkIds = allLiveInspectIds.slice(i, i + 20);
        try {
          await fetchMultigetBatch(chunkIds);
        } catch {
          // Segue com fallback individual + Catalogo_Lojas abaixo
        }
      }

      // Fallback individual oficial GET https://api.mercadolibre.com/items/${mlbId} para qualquer MLB_ID ausente ou incompleto após o multiget
      const hasIncompletePromoMeta = (id: string): boolean => {
        const m = itemMetaById.get(id);
        if (!m) return true;
        if (!batchSuccessIds.has(id)) return true;
        if (
          !m.thumbnail ||
          !m.permalinkLiteral ||
          !m.sellerSku ||
          !m.categoryId ||
          !m.listingTypeId ||
          typeof m.freeShipping !== 'boolean'
        ) {
          return true;
        }
        if (
          !m.titulo ||
          /^#?MLB[-_]?\d+$/i.test(m.titulo) ||
          /^An[uú]ncio\s+(?:SKU\s+|MLB\d+|Mercado Livre)/i.test(m.titulo) ||
          isGenericMarketplaceTitle(m.titulo)
        ) {
          return true;
        }
        return false;
      };

      const unhydratedPromoIds = promoUniqueIds.filter(hasIncompletePromoMeta);
      if (unhydratedPromoIds.length > 0) {
        for (let i = 0; i < unhydratedPromoIds.length; i += 6) {
          const batch = unhydratedPromoIds.slice(i, i + 6);
          await Promise.allSettled(
            batch.map(async (id) => {
              const retryDelays = [500, 1400];
              for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
                const sResp = await fetch(
                  `https://api.mercadolibre.com/items/${encodeURIComponent(id)}`,
                  {
                    headers: {
                      Authorization: `Bearer ${accessToken}`,
                      Accept: 'application/json',
                    },
                    signal: AbortSignal.timeout(8000),
                  }
                );
                if ((sResp.status === 429 || sResp.status >= 500) && attempt < retryDelays.length) {
                  await new Promise((r) => setTimeout(r, retryDelays[attempt]));
                  continue;
                }
                if (sResp.status === 401 || sResp.status === 403) {
                  return;
                }
                if (!sResp.ok) return;
                const bodyObj = (await sResp.json().catch(() => null)) as Record<
                  string,
                  unknown
                > | null;
                if (bodyObj && bodyObj.id) {
                  applyEnrichedMlItemBody(bodyObj);
                }
                return;
              }
            })
          );
        }
      }

      // Fallback para anúncios de catálogo que ainda não tenham thumbnail: consulta /products/{catalog_product_id}
      const catalogThumbCandidates = promoUniqueIds
        .map((pid) => itemMetaById.get(pid))
        .filter((m): m is NonNullable<typeof m> => Boolean(m && !m.thumbnail && m.catalogProductId));
      if (catalogThumbCandidates.length > 0) {
        for (let i = 0; i < catalogThumbCandidates.length; i += 6) {
          const batch = catalogThumbCandidates.slice(i, i + 6);
          await Promise.allSettled(
            batch.map(async (m) => {
              const pResp = await fetch(
                `https://api.mercadolibre.com/products/${encodeURIComponent(m.catalogProductId)}`,
                {
                  headers: {
                    Authorization: `Bearer ${accessToken}`,
                    Accept: 'application/json',
                  },
                  signal: AbortSignal.timeout(6000),
                }
              );
              if (!pResp.ok) return;
              const pJson = (await pResp.json().catch(() => null)) as {
                pictures?: Array<{ url?: string; secure_url?: string }>;
              } | null;
              const catPic = String(
                pJson?.pictures?.[0]?.secure_url || pJson?.pictures?.[0]?.url || ''
              )
                .trim()
                .replace(/^http:\/\//i, 'https://');
              if (catPic) {
                itemMetaById.set(
                  m.itemId,
                  mergeMlPromoMetadataWithCatalogFallback({
                    itemId: m.itemId,
                    apiMeta: { thumbnail: catPic },
                    prevMeta: m,
                    catalogFallback: getCatalogFallbackForMlb(m.itemId),
                  })
                );
              }
            })
          );
        }
      }

      // Garantia cruzada final com Catalogo_Lojas para todos os promoUniqueIds mesmo se /items individuais falharem
      for (const pid of promoUniqueIds) {
        const merged = mergeMlPromoMetadataWithCatalogFallback({
          itemId: pid,
          prevMeta: itemMetaById.get(pid) || null,
          catalogFallback: getCatalogFallbackForMlb(pid),
        });
        itemMetaById.set(pid, merged);
      }

      const campaignNameById = new Map<string, string>(
        userCampaigns.filter((c) => c.id && c.nome).map((c) => [c.id, c.nome])
      );

      // Pré-processamento estrito: filtra somente 'started' e 'candidate' com nome/ID real de campanha,
      // consolida variações (variation_id) dentro da mesma campanha e descarta promoções fictícias/pending.
      interface DedupedPromoCandidate {
        meta: ReturnType<typeof mergeMlPromoMetadataWithCatalogFallback>;
        parsed: NonNullable<ReturnType<typeof parseStrictOfficialMlPromotionEntry>>;
        rawPromo: Record<string, unknown>;
      }
      const dedupedAccountPromos = new Map<string, DedupedPromoCandidate>();
      const dedupedNameAlias = new Map<string, string>();

      const collectStrictPromoEntry = (
        meta: ReturnType<typeof mergeMlPromoMetadataWithCatalogFallback>,
        rawPromo: Record<string, unknown>
      ) => {
        const parsed = parseStrictOfficialMlPromotionEntry({
          rawPromo,
          itemId: meta.itemId,
          campaignNameById,
          fallbackPrice: meta.preco,
          fallbackOriginalPrice: meta.originalPrice,
        });
        if (!parsed) return;

        const baseItemPrefix = `${acc.contaId.toLowerCase()}::${meta.itemId.toUpperCase()}`;
        const rawDedupeKey = `${baseItemPrefix}::${parsed.dedupeCampaignKey}`;
        const normNameKey = parsed.promocaoNome
          ? `${baseItemPrefix}::name::${parsed.promocaoNome.trim().toLowerCase().replace(/\s+/g, ' ')}`
          : '';
        const aliasTarget =
          (dedupedAccountPromos.has(rawDedupeKey) ? rawDedupeKey : undefined) ||
          (normNameKey ? dedupedNameAlias.get(normNameKey) : undefined);
        const dedupeKey = aliasTarget || rawDedupeKey;
        if (normNameKey && !dedupedNameAlias.has(normNameKey)) {
          dedupedNameAlias.set(normNameKey, dedupeKey);
        }

        const existing = dedupedAccountPromos.get(dedupeKey);
        if (!existing) {
          dedupedAccountPromos.set(dedupeKey, { meta, parsed, rawPromo });
          return;
        }
        // Consolida variações: prioriza 'started' ou preço promocional mais específico
        if (existing.parsed.status !== 'started' && parsed.status === 'started') {
          dedupedAccountPromos.set(dedupeKey, { meta, parsed, rawPromo });
        } else if (
          existing.parsed.status === parsed.status &&
          parsed.dealPrice > 0 &&
          (existing.parsed.dealPrice <= 0 || parsed.dealPrice < existing.parsed.dealPrice)
        ) {
          dedupedAccountPromos.set(dedupeKey, {
            meta,
            parsed: {
              ...parsed,
              promocaoId: parsed.promocaoId || existing.parsed.promocaoId,
            },
            rawPromo,
          });
        } else if (!existing.parsed.promocaoId && parsed.promocaoId) {
          dedupedAccountPromos.set(dedupeKey, {
            meta: existing.meta,
            parsed: { ...existing.parsed, promocaoId: parsed.promocaoId },
            rawPromo: existing.rawPromo,
          });
        }
      };

      for (const entry of perItemPromoEntries) {
        const meta =
          itemMetaById.get(entry.itemId) ||
          mergeMlPromoMetadataWithCatalogFallback({
            itemId: entry.itemId,
            prevMeta: {
              titulo: String(entry.rawPromo.title || '').trim(),
              sellerSku: String(entry.rawPromo.seller_sku || '').trim(),
              permalinkLiteral: String(entry.rawPromo.permalink || '').trim(),
              thumbnail: String(entry.rawPromo.thumbnail || '').trim(),
              preco:
                Number(entry.rawPromo.original_price) ||
                Number(entry.rawPromo.price) ||
                0,
              originalPrice: Number(entry.rawPromo.original_price) || 0,
            },
            catalogFallback: getCatalogFallbackForMlb(entry.itemId),
          });
        collectStrictPromoEntry(meta, entry.rawPromo);
      }

      for (const campEntry of campaignItemEntries) {
        const meta =
          itemMetaById.get(campEntry.itemId) ||
          mergeMlPromoMetadataWithCatalogFallback({
            itemId: campEntry.itemId,
            prevMeta: {
              titulo: String(campEntry.rawPromo.title || '').trim(),
              sellerSku: String(campEntry.rawPromo.seller_sku || '').trim(),
              permalinkLiteral: String(campEntry.rawPromo.permalink || '').trim(),
              thumbnail: String(campEntry.rawPromo.thumbnail || '').trim(),
              preco:
                Number(campEntry.rawPromo.original_price) ||
                Number(campEntry.rawPromo.price) ||
                0,
              originalPrice: Number(campEntry.rawPromo.original_price) || 0,
            },
            catalogFallback: getCatalogFallbackForMlb(campEntry.itemId),
          });
        collectStrictPromoEntry(meta, campEntry.rawPromo);
      }

      // Consulta oficial em lote da tarifa real (/sites/MLB/listing_prices) e frete real (/users/{seller_id}/shipping_options/free)
      const promoFeeRequests = new Map<
        string,
        { categoryId: string; listingTypeId: string; price: number; catalogListing: boolean }
      >();
      const registerFeeReq = (
        categoryId: string,
        listingTypeId: string,
        price: number,
        catalogListing: boolean
      ) => {
        if (!categoryId || !listingTypeId || price <= 0) return;
        const k = `${categoryId.toUpperCase()}::${listingTypeId.toLowerCase()}::${price.toFixed(2)}`;
        if (!promoFeeRequests.has(k)) {
          promoFeeRequests.set(k, { categoryId, listingTypeId, price, catalogListing });
        }
      };

      const promoShippingRequests = new Map<
        string,
        { itemId: string; price: number; freeShipping?: boolean }
      >();
      const registerShippingReq = (
        itemId: string,
        price: number,
        freeShipping?: boolean
      ) => {
        if (!itemId || price <= 0) return;
        const k = `${itemId.toUpperCase()}::${price.toFixed(2)}`;
        if (!promoShippingRequests.has(k)) {
          promoShippingRequests.set(k, { itemId, price, freeShipping });
        }
      };

      for (const { meta, parsed } of dedupedAccountPromos.values()) {
        registerFeeReq(meta.categoryId, meta.listingTypeId, parsed.dealPrice, meta.catalogo);
        registerShippingReq(meta.itemId, parsed.dealPrice, meta.freeShipping);
        const origP = parsed.originalPrice || meta.preco;
        if (origP > 0) {
          registerFeeReq(meta.categoryId, meta.listingTypeId, origP, meta.catalogo);
          registerShippingReq(meta.itemId, origP, meta.freeShipping);
        }
      }

      const promoFeeMap = new Map<string, ParsedMlListingPriceFee>();
      const feeReqEntries = Array.from(promoFeeRequests.entries());
      for (let i = 0; i < feeReqEntries.length; i += 10) {
        const chunk = feeReqEntries.slice(i, i + 10);
        const feeResults = await Promise.all(
          chunk.map(([, rq]) =>
            fetchMlOfficialListingFee({
              accessToken,
              categoryId: rq.categoryId,
              listingTypeId: rq.listingTypeId,
              price: rq.price,
              catalogListing: rq.catalogListing,
            })
          )
        );
        for (let j = 0; j < chunk.length; j += 1) {
          promoFeeMap.set(chunk[j][0], feeResults[j]);
        }
      }

      const promoShippingMap = new Map<string, ParsedMlSellerShippingCost>();
      const shippingReqEntries = Array.from(promoShippingRequests.entries());
      for (let i = 0; i < shippingReqEntries.length; i += 10) {
        const chunk = shippingReqEntries.slice(i, i + 10);
        const shipResults = await Promise.all(
          chunk.map(([, rq]) =>
            fetchMlOfficialSellerShippingCost({
              accessToken,
              sellerId,
              itemId: rq.itemId,
              price: rq.price,
              freeShipping: rq.freeShipping,
            })
          )
        );
        for (let j = 0; j < chunk.length; j += 1) {
          promoShippingMap.set(chunk[j][0], shipResults[j]);
        }
      }

      for (const [dedupeKey, { meta, parsed, rawPromo }] of dedupedAccountPromos.entries()) {
        if (dedupePromoKeys.has(dedupeKey)) continue;
        dedupePromoKeys.add(dedupeKey);

        const dealFeeKey =
          meta.categoryId && meta.listingTypeId && parsed.dealPrice > 0
            ? `${meta.categoryId.toUpperCase()}::${meta.listingTypeId.toLowerCase()}::${parsed.dealPrice.toFixed(2)}`
            : '';
        const dealOfficialFee = dealFeeKey ? promoFeeMap.get(dealFeeKey) : undefined;
        const dealShipKey =
          parsed.dealPrice > 0
            ? `${meta.itemId.toUpperCase()}::${parsed.dealPrice.toFixed(2)}`
            : '';
        const dealOfficialShip =
          (dealShipKey ? promoShippingMap.get(dealShipKey) : undefined) ||
          parseMlOfficialSellerShippingCost({
            apiJson: null,
            freeShipping: meta.freeShipping === false ? false : undefined,
          });

        const baseOrigPrice = parsed.originalPrice || meta.preco;
        const origFeeKey =
          meta.categoryId && meta.listingTypeId && baseOrigPrice > 0
            ? `${meta.categoryId.toUpperCase()}::${meta.listingTypeId.toLowerCase()}::${baseOrigPrice.toFixed(2)}`
            : '';
        const origOfficialFee = origFeeKey ? promoFeeMap.get(origFeeKey) : undefined;
        const origShipKey =
          baseOrigPrice > 0
            ? `${meta.itemId.toUpperCase()}::${baseOrigPrice.toFixed(2)}`
            : '';
        const origOfficialShip =
          (origShipKey ? promoShippingMap.get(origShipKey) : undefined) ||
          parseMlOfficialSellerShippingCost({
            apiJson: null,
            freeShipping: meta.freeShipping === false ? false : undefined,
          });

        const promoEcon = resolveListingRealCostEconomics({
          precoVenda: parsed.dealPrice,
          sellerSku: meta.sellerSku,
          itemId: meta.itemId,
          contaId: acc.contaId,
          titulo: meta.titulo,
          listingTypeId: meta.listingTypeId,
          catalogListing: meta.catalogo,
          comissaoPctOverride:
            dealOfficialFee?.source === 'listing_prices'
              ? dealOfficialFee.comissaoPct
              : undefined,
          taxaFixaOverride:
            dealOfficialFee?.source === 'listing_prices'
              ? dealOfficialFee.taxaFixa
              : undefined,
          tarifaMlOverride:
            dealOfficialFee?.source === 'listing_prices'
              ? dealOfficialFee.saleFeeAmount
              : undefined,
          freteOverride: dealOfficialShip.cost,
          inventoryItems,
          upsellerSkuMap,
          skuMapRelationships,
        });
        const currentEcon = resolveListingRealCostEconomics({
          precoVenda: baseOrigPrice,
          sellerSku: meta.sellerSku,
          itemId: meta.itemId,
          contaId: acc.contaId,
          titulo: meta.titulo,
          listingTypeId: meta.listingTypeId,
          catalogListing: meta.catalogo,
          comissaoPctOverride:
            origOfficialFee?.source === 'listing_prices'
              ? origOfficialFee.comissaoPct
              : undefined,
          taxaFixaOverride:
            origOfficialFee?.source === 'listing_prices'
              ? origOfficialFee.taxaFixa
              : undefined,
          tarifaMlOverride:
            origOfficialFee?.source === 'listing_prices'
              ? origOfficialFee.saleFeeAmount
              : undefined,
          freteOverride: origOfficialShip.cost,
          inventoryItems,
          upsellerSkuMap,
          skuMapRelationships,
        });

        const expenseAlloc = calculateOperationalExpenseAllocation({
          totalGastosMensais: accountMonthlyExpenses,
          faturamentoConta30d: contaFaturamento30d,
          faturamentoItem30d: meta.faturamento30d,
          unidadesItem30d: meta.unidades30d,
          precoAtual: parsed.dealPrice || meta.preco,
        });

        const promoProfitEval = evaluateRealProfitWithOperationalExpenses({
          precoVenda: parsed.dealPrice,
          econ: promoEcon,
          gastoOperacionalUnitario: expenseAlloc.gastoUnitarioRateado,
          profitTarget,
        });
        const currentProfitEval = evaluateRealProfitWithOperationalExpenses({
          precoVenda: baseOrigPrice,
          econ: currentEcon,
          gastoOperacionalUnitario: expenseAlloc.gastoUnitarioRateado,
          profitTarget,
        });

        const tarifaMl = promoEcon.tarifaMl;
        const impostoValor = Number(
          (parsed.dealPrice * (promoEcon.impostoPct / 100)).toFixed(2)
        );
        const baseClassificacao = classifyPromotionProfitability(
          promoProfitEval.lucroLiquidoReal,
          promoEcon.status_custo
        );
        const classificacao: 'lucrativa' | 'prejuizo' | 'sem_custo' =
          promoEcon.status_custo === 'Sem Custo'
            ? 'sem_custo'
            : promoProfitEval.emPrejuizo
              ? 'prejuizo'
              : baseClassificacao;

        const officialPermalink =
          String(meta.permalinkLiteral || '').trim() ||
          resolveMlOfficialPermalink(meta.url || rawPromo.permalink, meta.itemId);
        const fullTitle = resolveRealListingDisplayTitle({
          titulo: meta.titulo || (typeof rawPromo.title === 'string' ? rawPromo.title : ''),
          itemId: meta.itemId,
          sellerSku: meta.sellerSku,
          permalink: officialPermalink,
        });
        const modalityBadge = getMlListingTypeBadgeInfo(meta.listingTypeId);

        promocoes.push({
          contaId: acc.contaId,
          nomeConta,
          sellerId,
          itemId: meta.itemId,
          titulo: fullTitle,
          title: fullTitle,
          sellerSku: meta.sellerSku,
          SELLER_SKU: meta.sellerSku,
          mappedSku: promoEcon.matchedSku || meta.sellerSku || '',
          url: officialPermalink,
          permalink: officialPermalink,
          thumbnail: meta.thumbnail || '',
          listingTypeId: meta.listingTypeId || undefined,
          listingTypeLabel: modalityBadge.badgeText,
          categoryId: meta.categoryId || undefined,
          catalogProductId: meta.catalogProductId || undefined,
          comissaoPct: promoEcon.comissaoPct,
          taxaFixa: promoEcon.taxaFixa,
          tarifaFonte: dealOfficialFee?.source || 'fallback',
          promocaoId: parsed.promocaoId,
          promocaoNome: parsed.promocaoNome,
          promocaoTipo: parsed.promocaoTipo,
          status: parsed.status,
          statusLabel: parsed.statusLabel,
          original_price: parsed.originalPrice,
          deal_price: parsed.dealPrice,
          desconto_pct: parsed.descontoPct,
          preco_atual: meta.preco || parsed.originalPrice,
          tarifa_ml: tarifaMl,
          frete: promoEcon.freteEstimado,
          freteFonte: dealOfficialShip.source,
          freeShipping: dealOfficialShip.freeShipping,
          imposto_valor: impostoValor,
          custo_real: promoEcon.custo_real,
          gastos: promoProfitEval.gastoOperacionalRateado,
          gasto_operacional_rateado: promoProfitEval.gastoOperacionalRateado,
          lucro_liquido: promoProfitEval.lucroLiquidoReal,
          lucro_liquido_antes_gastos: promoProfitEval.lucroAntesGastos,
          margem_real: promoProfitEval.margemRealPct,
          lucro_preco_atual: currentProfitEval.lucroLiquidoReal,
          margem_preco_atual: currentProfitEval.margemRealPct,
          preco_ideal: promoProfitEval.precoIdeal,
          atinge_meta: promoProfitEval.atingeMeta,
          em_prejuizo: promoProfitEval.emPrejuizo,
          meta_lucro_label: promoProfitEval.metaLucroLabel,
          fonte_promocao: 'seller_promotions',
          status_custo: promoEcon.status_custo,
          classificacao,
        });
      }
    }

    const promocoesAgrupadas = groupPromotionsByMlbId(promocoes);
    const totalAtivas = promocoesAgrupadas.filter((g) => g.hasActiveCampaign).length;
    const totalElegiveis = promocoesAgrupadas.filter((g) => !g.hasActiveCampaign).length;
    const totalSemCusto = promocoesAgrupadas.filter(
      (g) => g.campanhaPrincipal.status_custo === 'Sem Custo'
    ).length;
    const totalLucroPositivo = promocoesAgrupadas.filter(
      (g) => g.campanhaPrincipal.classificacao === 'lucrativa' && !g.campanhaPrincipal.em_prejuizo
    ).length;
    const totalPrejuizo = promocoesAgrupadas.filter(
      (g) => g.campanhaPrincipal.classificacao === 'prejuizo'
    ).length;
    const totalEmPrejuizoOuAbaixoMeta = promocoesAgrupadas.filter(
      (g) => g.campanhaPrincipal.em_prejuizo === true || g.campanhaPrincipal.classificacao === 'prejuizo'
    ).length;

    const shouldShowPermissionWarning = shouldEmitPromotionsPermissionWarning({
      totalPromocoes: promocoes.length,
      totalAgrupadas: promocoesAgrupadas.length,
      mainQueryPermissionDenied: mainPromosPermissionDenied,
    });

    const payload = {
      ok: true,
      hasConnectedOAuth: true,
      origemDados: 'leitura_direta',
      seloOrigem: '🟢 Leitura Direta',
      cacheHit: false,
      cacheTtlMinutos: 5,
      atualizadoEmBr: getBrasiliaDateParts().dateTimeBr,
      gastosMensaisTotais: Number(totalGastosMensaisConsiderados.toFixed(2)),
      metaLucro: profitTarget,
      campanhasUsuario,
      promocoes,
      promocoesAgrupadas,
      resumo: {
        totalAnunciosUnicos: promocoesAgrupadas.length,
        totalPromocoes: promocoes.length,
        totalAtivas,
        totalElegiveis,
        totalSemCusto,
        totalLucroPositivo,
        totalPrejuizo,
        totalEmPrejuizoOuAbaixoMeta,
      },
      ...(shouldShowPermissionWarning
        ? {
            aviso_permissao: ML_PROMOTIONS_PERMISSION_WARNING,
            permissionError: true,
          }
        : {}),
    };
    if (!shouldShowPermissionWarning) {
      setCachedMlPayload(cacheKey, payload);
    }
    res.status(200).json(payload);
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao consultar promoções reais no Mercado Livre.',
    });
  }
}

interface MlAdsDailyBucket {
  dateKeyBr: string;
  dataBr: string;
  investido: number;
  receitaAds: number;
  cliques: number;
  impressoes: number;
  vendasAds: number;
  acosPct: number | null;
  roas: number | null;
}

function formatDateKeyToBrShort(dateKeyBr: string): string {
  const m = dateKeyBr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}` : dateKeyBr;
}

async function fetchMlPaidOrdersWindowTotals(
  accessToken: string,
  sellerId: string,
  currFromMs: number,
  currToMs: number,
  prevFromMs: number,
  prevToMs: number
): Promise<{
  currRevenueTotal: number;
  prevRevenueTotal: number;
  currByItemRevenue: Map<string, number>;
}> {
  const currByItemRevenue = new Map<string, number>();
  let currRevenueTotal = 0;
  let prevRevenueTotal = 0;

  const prevFromBr = toBrasiliaDateAndHour(prevFromMs).dateKeyBr;
  const prevToBr = toBrasiliaDateAndHour(prevToMs).dateKeyBr;
  const currFromBr = toBrasiliaDateAndHour(currFromMs).dateKeyBr;
  const currToBr = toBrasiliaDateAndHour(currToMs).dateKeyBr;
  const fromIso = `${prevFromBr}T00:00:00.000-03:00`;
  const toIso = `${currToBr}T23:59:59.999-03:00`;
  const effectivePrevFromMs = Date.parse(fromIso);
  const effectivePrevToMs = Date.parse(`${prevToBr}T23:59:59.999-03:00`);
  const effectiveCurrFromMs = Date.parse(`${currFromBr}T00:00:00.000-03:00`);
  const effectiveCurrToMs = Date.parse(toIso);
  const seenOrderIds = new Set<string>();
  const limit = 50;
  let offset = 0;
  let total = 0;
  let pageCount = 0;
  const MAX_PAGES = 30;

  do {
    const ordersUrl = buildMlOrdersSearchUrl({
      sellerId,
      fromIso,
      toIso,
      limit,
      offset,
    });

    let resp: globalThis.Response;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      try {
        resp = await fetch(ordersUrl, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/json',
          },
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }
    } catch {
      break;
    }
    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => '');
      console.warn(
        `[ML Orders Window] Erro HTTP ${resp.status}: ${errTxt.replace(/\s+/g, ' ').slice(0, 180)}`
      );
      break;
    }

    const data = (await resp.json().catch(() => ({}))) as {
      results?: Array<Record<string, unknown>>;
      paging?: { total?: number };
    };
    const orders = Array.isArray(data.results) ? data.results : [];
    total = Number(data.paging?.total) || 0;
    let hitOlderThanPrev = false;

    for (const order of orders) {
      if (!isValidMlOrderStatus(order.status)) continue;
      const orderId = String(order.id || '').trim();
      if (orderId) {
        if (seenOrderIds.has(orderId)) continue;
        seenOrderIds.add(orderId);
      }
      const rawDate = String(order.date_created || order.date_closed || '').trim();
      const ts = Date.parse(rawDate);
      if (!ts || isNaN(ts)) continue;
      if (ts < effectivePrevFromMs) {
        hitOlderThanPrev = true;
        continue;
      }

      const orderItems = Array.isArray(order.order_items)
        ? (order.order_items as Array<Record<string, unknown>>)
        : [];
      for (const oi of orderItems) {
        const itemObj =
          oi.item && typeof oi.item === 'object'
            ? (oi.item as Record<string, unknown>)
            : {};
        const itemId = String(itemObj.id || '').trim().toUpperCase();
        const rawQty = Number(oi.quantity);
        if (!Number.isFinite(rawQty) || rawQty <= 0) continue;
        const qty = rawQty;
        const unitPrice = Number(oi.unit_price ?? oi.full_unit_price ?? 0) || 0;
        const lineRevenue = Number((qty * unitPrice).toFixed(2));
        if (ts >= effectiveCurrFromMs && ts <= effectiveCurrToMs) {
          currRevenueTotal += lineRevenue;
          if (itemId) {
            currByItemRevenue.set(
              itemId,
              Number(((currByItemRevenue.get(itemId) || 0) + lineRevenue).toFixed(2))
            );
          }
        } else if (ts >= effectivePrevFromMs && ts <= effectivePrevToMs) {
          prevRevenueTotal += lineRevenue;
        }
      }
    }

    offset += limit;
    pageCount += 1;
    if (
      orders.length === 0 ||
      offset >= total ||
      pageCount >= MAX_PAGES ||
      hitOlderThanPrev
    ) {
      break;
    }
  } while (offset < total);

  return {
    currRevenueTotal: Number(currRevenueTotal.toFixed(2)),
    prevRevenueTotal: Number(prevRevenueTotal.toFixed(2)),
    currByItemRevenue,
  };
}

async function fetchMlProductAdsForSeller(params: {
  accessToken: string;
  sellerId: string;
  dateFrom: string;
  dateTo: string;
  includeDailySeries?: boolean;
  knownAdvertiserId?: string;
}): Promise<{
  advertiserId: string;
  campaigns: Array<{
    id: string;
    name: string;
    nome: string;
    status: string;
    budget: number;
    orcamento_diario: number;
    roas_target: number | null;
    roas_objetivo_atual: number | null;
    cost: number;
    gasto: number;
    clicks: number;
    cliques: number;
    prints: number;
    impressoes: number;
    total_amount: number;
    receita_atribuida: number;
    units_quantity: number;
    unidades_ads: number;
    roas: number | null;
    roas_real: number | null;
    acos: number | null;
    acos_real: number | null;
    ctr: number | null;
    cpc: number | null;
    cvr: number | null;
    advertiser_id: string;
    link_painel_ads: string;
  }>;
  adsEntries: Array<{
    itemId: string;
    campaignId: string;
    campaignName: string;
    spend: number;
    clicks: number;
    impressions: number;
    revenue: number;
    units: number;
    acos: number | null;
    roas: number | null;
    cpc: number | null;
    ctr: number | null;
    cvr: number | null;
    title?: string;
    thumbnail?: string;
  }>;
  adsByItemId: Map<
    string,
    {
      spend: number;
      clicks: number;
      impressions: number;
      revenue: number;
      units: number;
      acos: number | null;
      roas: number | null;
      cpc: number | null;
      ctr: number | null;
      cvr: number | null;
      campaignId?: string;
      campaignName?: string;
    }
  >;
  dailyMap: Map<string, Omit<MlAdsDailyBucket, 'dataBr' | 'acosPct' | 'roas'>>;
  apiWarning?: string;
}> {
  const { accessToken, dateFrom, dateTo, includeDailySeries, knownAdvertiserId } = params;
  const linkPainel = 'https://www.mercadolivre.com.br/publicidade';
  let advertiserId = String(knownAdvertiserId || '').trim();
  let apiWarning: string | undefined;

  // Passo 1 — Descobrir o advertiser_id Real da Conta (obrigatório api-version: 1, nunca usar seller_id no lugar de advertiser_id)
  if (!advertiserId) {
    try {
      const advResp = await fetch(
        'https://api.mercadolibre.com/advertising/advertisers?product_id=PADS',
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'api-version': '1',
            Accept: 'application/json',
          },
        }
      );
      if (advResp.ok) {
        const advJson = await advResp.json().catch(() => null);
        advertiserId = parseMlAdvertiserIdFromResponse(advJson);
      } else if (advResp.status === 401 || advResp.status === 403) {
        apiWarning =
          'Ative Leitura em Publicidade de um produto no DevCenter e reconecte a conta ML';
      }
    } catch {
      // Falha de rede ao descobrir advertiser_id
    }
  }

  const adsEntriesMap = new Map<
    string,
    {
      itemId: string;
      campaignId: string;
      campaignName: string;
      spend: number;
      clicks: number;
      impressions: number;
      revenue: number;
      units: number;
      acos: number | null;
      roas: number | null;
      cpc: number | null;
      ctr: number | null;
      cvr: number | null;
      title?: string;
      thumbnail?: string;
    }
  >();
  const adsByItemId = new Map<
    string,
    {
      spend: number;
      clicks: number;
      impressions: number;
      revenue: number;
      units: number;
      acos: number | null;
      roas: number | null;
      cpc: number | null;
      ctr: number | null;
      cvr: number | null;
      campaignId?: string;
      campaignName?: string;
    }
  >();
  const dailyMap = new Map<string, Omit<MlAdsDailyBucket, 'dataBr' | 'acosPct' | 'roas'>>();

  if (!advertiserId) {
    return {
      advertiserId: '',
      campaigns: [],
      adsEntries: [],
      adsByItemId,
      dailyMap,
      apiWarning:
        apiWarning ||
        'Advertiser ID de Product Ads não localizado para esta conta no Mercado Livre.',
    };
  }

  const metricsQuery =
    'clicks,prints,cost,total_amount,units_quantity,acos,roas,cpc,ctr,cvr';
  const campaigns: Array<{
    id: string;
    name: string;
    nome: string;
    status: string;
    budget: number;
    orcamento_diario: number;
    roas_target: number | null;
    roas_objetivo_atual: number | null;
    cost: number;
    gasto: number;
    clicks: number;
    cliques: number;
    prints: number;
    impressoes: number;
    total_amount: number;
    receita_atribuida: number;
    units_quantity: number;
    unidades_ads: number;
    roas: number | null;
    roas_real: number | null;
    acos: number | null;
    acos_real: number | null;
    ctr: number | null;
    cpc: number | null;
    cvr: number | null;
    advertiser_id: string;
    link_painel_ads: string;
  }> = [];

  // Passo 2 — Buscar Todas as Campanhas Reais do advertiser_id (ativas e pausadas, api-version: 2)
  const campaignBases = [
    `https://api.mercadolibre.com/advertising/advertisers/${encodeURIComponent(
      advertiserId
    )}/product_ads/campaigns/search?date_from=${dateFrom}&date_to=${dateTo}&metrics=${metricsQuery}&limit=50`,
    `https://api.mercadolibre.com/advertising/MLB/advertisers/${encodeURIComponent(
      advertiserId
    )}/product_ads/campaigns/search?date_from=${dateFrom}&date_to=${dateTo}&metrics=${metricsQuery}&limit=50`,
  ];

  const seenCampaignIds = new Set<string>();
  for (const baseUrl of campaignBases) {
    let loadedCampaignEndpoint = false;
    for (let page = 0; page < 5; page += 1) {
      const url = `${baseUrl}&offset=${page * 50}`;
      try {
        const resp = await fetch(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'api-version': '2',
            Accept: 'application/json',
          },
        });
        if (!resp.ok) {
          if (resp.status === 401 || resp.status === 403) {
            apiWarning =
              'Ative Leitura em Publicidade de um produto no DevCenter e reconecte a conta ML';
          }
          break;
        }
        loadedCampaignEndpoint = true;
        const data = (await resp.json().catch(() => null)) as
          | { results?: Array<Record<string, unknown>>; paging?: { total?: number } }
          | Array<Record<string, unknown>>
          | null;
        const results = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
            ? data.results
            : [];
        for (const c of results) {
          const cid = String(c.id || '').trim();
          if (cid && seenCampaignIds.has(cid)) continue;
          if (cid) seenCampaignIds.add(cid);

          const m =
            c.metrics && typeof c.metrics === 'object'
              ? (c.metrics as Record<string, unknown>)
              : c;
          const strategy =
            c.strategy && typeof c.strategy === 'object'
              ? (c.strategy as Record<string, unknown>)
              : null;
          const gasto = Number(Number(m.cost || 0).toFixed(2));
          const cliques = Math.max(0, Math.round(Number(m.clicks) || 0));
          const impressoes = Math.max(0, Math.round(Number(m.prints || m.impressions) || 0));
          const receita = Number(Number(m.total_amount || m.amount || 0).toFixed(2));
          const unidadesAds = Math.max(0, Math.round(Number(m.units_quantity || 0)));
          const roasRaw = Number(m.roas);
          const roasReal =
            Number.isFinite(roasRaw) && roasRaw > 0
              ? Number(roasRaw.toFixed(2))
              : gasto > 0 && receita > 0
                ? Number((receita / gasto).toFixed(2))
                : null;
          const acosRaw = Number(m.acos);
          const acosReal =
            Number.isFinite(acosRaw) && acosRaw > 0
              ? Number(acosRaw.toFixed(2))
              : receita > 0 && gasto > 0
                ? Number(((gasto / receita) * 100).toFixed(2))
                : null;
          const ctrRaw = Number(m.ctr);
          const ctrVal =
            Number.isFinite(ctrRaw) && ctrRaw > 0
              ? Number(ctrRaw.toFixed(2))
              : impressoes > 0 && cliques > 0
                ? Number(((cliques / impressoes) * 100).toFixed(2))
                : null;
          const cpcRaw = Number(m.cpc);
          const cpcVal =
            Number.isFinite(cpcRaw) && cpcRaw > 0
              ? Number(cpcRaw.toFixed(2))
              : cliques > 0 && gasto > 0
                ? Number((gasto / cliques).toFixed(2))
                : null;
          const cvrRaw = Number(m.cvr);
          const cvrVal =
            Number.isFinite(cvrRaw) && cvrRaw > 0
              ? Number(cvrRaw.toFixed(2))
              : cliques > 0 && unidadesAds > 0
                ? Number(((unidadesAds / cliques) * 100).toFixed(2))
                : null;
          const roasTargetRaw = Number(
            c.roas_target ?? strategy?.roas_target ?? 0
          );
          const roasTargetVal =
            Number.isFinite(roasTargetRaw) && roasTargetRaw > 0
              ? Number(roasTargetRaw.toFixed(2))
              : null;
          const budgetVal = Number(Number(c.budget || 0).toFixed(2));
          const cname = String(c.name || `Campanha ${cid}`).trim();

          campaigns.push({
            id: cid,
            name: cname,
            nome: cname,
            status: String(c.status || 'active').trim(),
            budget: budgetVal,
            orcamento_diario: budgetVal,
            roas_target: roasTargetVal,
            roas_objetivo_atual: roasTargetVal,
            cost: gasto,
            gasto,
            clicks: cliques,
            cliques,
            prints: impressoes,
            impressoes,
            total_amount: receita,
            receita_atribuida: receita,
            units_quantity: unidadesAds,
            unidades_ads: unidadesAds,
            roas: roasReal,
            roas_real: roasReal,
            acos: acosReal,
            acos_real: acosReal,
            ctr: ctrVal,
            cpc: cpcVal,
            cvr: cvrVal,
            advertiser_id: advertiserId,
            link_painel_ads: linkPainel,
          });
        }
        const totalPaging = !Array.isArray(data) ? Number(data?.paging?.total || 0) : 0;
        if (results.length < 50 || (totalPaging > 0 && (page + 1) * 50 >= totalPaging)) {
          break;
        }
      } catch {
        break;
      }
    }
    if (loadedCampaignEndpoint) break;
  }

  // Passo 3 — Buscar Todos os Anúncios Patrocinados do advertiser_id e vincular ao campaign_id (api-version: 2)
  const campaignNameById = new Map(campaigns.map((c) => [c.id, c.nome]));

  const adsUrlBases = [
    `https://api.mercadolibre.com/advertising/advertisers/${encodeURIComponent(
      advertiserId
    )}/product_ads/ads/search?date_from=${dateFrom}&date_to=${dateTo}&metrics=${metricsQuery}&limit=100`,
    `https://api.mercadolibre.com/advertising/MLB/advertisers/${encodeURIComponent(
      advertiserId
    )}/product_ads/ads/search?date_from=${dateFrom}&date_to=${dateTo}&metrics=${metricsQuery}&limit=100`,
  ];

  for (const baseUrl of adsUrlBases) {
    let anyLoaded = false;
    for (let page = 0; page < 5; page += 1) {
      const url = `${baseUrl}&offset=${page * 100}`;
      try {
        const resp = await fetch(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'api-version': '2',
            Accept: 'application/json',
          },
        });
        if (!resp.ok) {
          if (resp.status === 401 || resp.status === 403) {
            apiWarning =
              'Ative Leitura em Publicidade de um produto no DevCenter e reconecte a conta ML';
          }
          break;
        }
        anyLoaded = true;
        const data = (await resp.json().catch(() => null)) as
          | { results?: Array<Record<string, unknown>>; paging?: { total?: number } }
          | Array<Record<string, unknown>>
          | null;
        const results = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
            ? data.results
            : [];
        for (const ad of results) {
          const rawItemId = String(ad.item_id || ad.id || '').trim().toUpperCase();
          const itemId = normalizeMlAdId(rawItemId) || rawItemId;
          if (!/^MLB\d+/i.test(itemId)) continue;
          const m =
            ad.metrics && typeof ad.metrics === 'object'
              ? (ad.metrics as Record<string, unknown>)
              : ad;
          const spend = Number(Number(m.cost || 0).toFixed(2));
          const clicks = Math.max(0, Math.round(Number(m.clicks) || 0));
          const impressions = Math.max(0, Math.round(Number(m.prints || m.impressions) || 0));
          const revenue = Number(Number(m.total_amount || m.amount || 0).toFixed(2));
          const units = Math.max(0, Math.round(Number(m.units_quantity || 0)));
          const campaignId = String(ad.campaign_id || '').trim();
          const campaignName =
            String(ad.campaign_name || '').trim() ||
            (campaignId ? campaignNameById.get(campaignId) : undefined) ||
            'Campanha Ativa ML';
          const adTitle = String(ad.title || '').trim() || undefined;
          const adThumb = String(ad.thumbnail || ad.picture_url || '').trim() || undefined;

          const roasRaw = Number(m.roas);
          const acosRaw = Number(m.acos);
          const cpcRaw = Number(m.cpc);
          const ctrRaw = Number(m.ctr);
          const cvrRaw = Number(m.cvr);

          const entryKey = `${campaignId}::${itemId}`;
          const prevEntry = adsEntriesMap.get(entryKey);
          const entrySpend = Number(((prevEntry?.spend || 0) + spend).toFixed(2));
          const entryClicks = (prevEntry?.clicks || 0) + clicks;
          const entryImpressions = (prevEntry?.impressions || 0) + impressions;
          const entryRevenue = Number(((prevEntry?.revenue || 0) + revenue).toFixed(2));
          const entryUnits = (prevEntry?.units || 0) + units;

          adsEntriesMap.set(entryKey, {
            itemId,
            campaignId,
            campaignName,
            spend: entrySpend,
            clicks: entryClicks,
            impressions: entryImpressions,
            revenue: entryRevenue,
            units: entryUnits,
            roas:
              !prevEntry && Number.isFinite(roasRaw) && roasRaw > 0
                ? Number(roasRaw.toFixed(2))
                : entrySpend > 0 && entryRevenue > 0
                  ? Number((entryRevenue / entrySpend).toFixed(2))
                  : null,
            acos:
              !prevEntry && Number.isFinite(acosRaw) && acosRaw > 0
                ? Number(acosRaw.toFixed(2))
                : entryRevenue > 0 && entrySpend > 0
                  ? Number(((entrySpend / entryRevenue) * 100).toFixed(2))
                  : null,
            cpc:
              !prevEntry && Number.isFinite(cpcRaw) && cpcRaw > 0
                ? Number(cpcRaw.toFixed(2))
                : entryClicks > 0 && entrySpend > 0
                  ? Number((entrySpend / entryClicks).toFixed(2))
                  : null,
            ctr:
              !prevEntry && Number.isFinite(ctrRaw) && ctrRaw > 0
                ? Number(ctrRaw.toFixed(2))
                : entryImpressions > 0 && entryClicks > 0
                  ? Number(((entryClicks / entryImpressions) * 100).toFixed(2))
                  : null,
            cvr:
              !prevEntry && Number.isFinite(cvrRaw) && cvrRaw > 0
                ? Number(cvrRaw.toFixed(2))
                : entryClicks > 0 && entryUnits > 0
                  ? Number(((entryUnits / entryClicks) * 100).toFixed(2))
                  : null,
            title: prevEntry?.title || adTitle,
            thumbnail: prevEntry?.thumbnail || adThumb,
          });

          const prev = adsByItemId.get(itemId);
          const nextSpend = Number(((prev?.spend || 0) + spend).toFixed(2));
          const nextClicks = (prev?.clicks || 0) + clicks;
          const nextImpressions = (prev?.impressions || 0) + impressions;
          const nextRevenue = Number(((prev?.revenue || 0) + revenue).toFixed(2));
          const nextUnits = (prev?.units || 0) + units;

          adsByItemId.set(itemId, {
            spend: nextSpend,
            clicks: nextClicks,
            impressions: nextImpressions,
            revenue: nextRevenue,
            units: nextUnits,
            roas:
              !prev && Number.isFinite(roasRaw) && roasRaw > 0
                ? Number(roasRaw.toFixed(2))
                : nextSpend > 0 && nextRevenue > 0
                  ? Number((nextRevenue / nextSpend).toFixed(2))
                  : null,
            acos:
              !prev && Number.isFinite(acosRaw) && acosRaw > 0
                ? Number(acosRaw.toFixed(2))
                : nextRevenue > 0 && nextSpend > 0
                  ? Number(((nextSpend / nextRevenue) * 100).toFixed(2))
                  : null,
            cpc:
              !prev && Number.isFinite(cpcRaw) && cpcRaw > 0
                ? Number(cpcRaw.toFixed(2))
                : nextClicks > 0 && nextSpend > 0
                  ? Number((nextSpend / nextClicks).toFixed(2))
                  : null,
            ctr:
              !prev && Number.isFinite(ctrRaw) && ctrRaw > 0
                ? Number(ctrRaw.toFixed(2))
                : nextImpressions > 0 && nextClicks > 0
                  ? Number(((nextClicks / nextImpressions) * 100).toFixed(2))
                  : null,
            cvr:
              !prev && Number.isFinite(cvrRaw) && cvrRaw > 0
                ? Number(cvrRaw.toFixed(2))
                : nextClicks > 0 && nextUnits > 0
                  ? Number(((nextUnits / nextClicks) * 100).toFixed(2))
                  : null,
            campaignId: prev?.campaignId || campaignId || undefined,
            campaignName: prev?.campaignName || campaignName,
          });
        }
        const totalPaging = !Array.isArray(data) ? Number(data?.paging?.total || 0) : 0;
        if (results.length < 100 || (totalPaging > 0 && (page + 1) * 100 >= totalPaging)) {
          break;
        }
      } catch {
        break;
      }
    }
    if (anyLoaded) break;
  }

  // 4) Série diária real de Product Ads usando advertiser_id oficial (quando solicitado)
  const absorbDailyPayload = (payload: unknown): number => {
    const rawList = Array.isArray(payload)
      ? payload
      : Array.isArray((payload as { results?: unknown[] } | null)?.results)
        ? ((payload as { results: unknown[] }).results)
        : Array.isArray((payload as { data?: unknown[] } | null)?.data)
          ? ((payload as { data: unknown[] }).data)
          : [];
    let added = 0;
    for (const rowRaw of rawList) {
      if (!rowRaw || typeof rowRaw !== 'object') continue;
      const row = rowRaw as Record<string, unknown>;
      const metricsObj =
        row.metrics && typeof row.metrics === 'object'
          ? (row.metrics as Record<string, unknown>)
          : row;
      const dateRaw = String(
        row.date || row.day || row.date_from || metricsObj.date || ''
      )
        .trim()
        .slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateRaw)) continue;
      const spend = Number(Number(metricsObj.cost || 0).toFixed(2));
      const revenue = Number(
        Number(metricsObj.total_amount || metricsObj.amount || 0).toFixed(2)
      );
      const clicks = Math.max(0, Math.round(Number(metricsObj.clicks) || 0));
      const impressions = Math.max(
        0,
        Math.round(Number(metricsObj.prints || metricsObj.impressions) || 0)
      );
      const units = Math.max(0, Math.round(Number(metricsObj.units_quantity) || 0));

      const prev = dailyMap.get(dateRaw) ?? {
        dateKeyBr: dateRaw,
        investido: 0,
        receitaAds: 0,
        cliques: 0,
        impressoes: 0,
        vendasAds: 0,
      };
      prev.investido = Number((prev.investido + spend).toFixed(2));
      prev.receitaAds = Number((prev.receitaAds + revenue).toFixed(2));
      prev.cliques += clicks;
      prev.impressoes += impressions;
      prev.vendasAds += units;
      dailyMap.set(dateRaw, prev);
      added += 1;
    }
    return added;
  };

  if (includeDailySeries) {
    const dailyAttempts: Array<{ url: string; version: string }> = [
      {
        url: `https://api.mercadolibre.com/advertising/advertisers/${encodeURIComponent(
          advertiserId
        )}/product_ads/campaigns/metrics?date_from=${dateFrom}&date_to=${dateTo}&aggregation_type=daily&metrics=${metricsQuery}`,
        version: '2',
      },
      {
        url: `https://api.mercadolibre.com/advertising/advertisers/${encodeURIComponent(
          advertiserId
        )}/product_ads/campaigns/metrics?date_from=${dateFrom}&date_to=${dateTo}&aggregation_type=daily&metrics=${metricsQuery}`,
        version: '1',
      },
      {
        url: `https://api.mercadolibre.com/advertising/advertisers/${encodeURIComponent(
          advertiserId
        )}/product_ads/campaigns/search?date_from=${dateFrom}&date_to=${dateTo}&metrics=${metricsQuery}&aggregation_type=DAILY`,
        version: '2',
      },
      {
        url: `https://api.mercadolibre.com/advertising/MLB/advertisers/${encodeURIComponent(
          advertiserId
        )}/product_ads/campaigns/search?date_from=${dateFrom}&date_to=${dateTo}&metrics=${metricsQuery}&aggregation_type=DAILY`,
        version: '2',
      },
    ];

    for (const attempt of dailyAttempts) {
      try {
        const resp = await fetch(attempt.url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'api-version': attempt.version,
            Accept: 'application/json',
          },
        });
        if (!resp.ok) continue;
        const json = await resp.json().catch(() => null);
        if (absorbDailyPayload(json) > 0) break;
      } catch {
        // segue fallback
      }
    }

    if (dailyMap.size === 0 && campaigns.length > 0) {
      const topCampaigns = [...campaigns]
        .filter((c) => c.id)
        .sort((a, b) => b.gasto - a.gasto || b.cliques - a.cliques)
        .slice(0, 8);
      await Promise.all(
        topCampaigns.map(async (c) => {
          const urls = [
            `https://api.mercadolibre.com/advertising/advertisers/${encodeURIComponent(
              advertiserId
            )}/product_ads/campaigns/${encodeURIComponent(
              c.id
            )}/metrics?date_from=${dateFrom}&date_to=${dateTo}&aggregation_type=daily&metrics=${metricsQuery}`,
            `https://api.mercadolibre.com/advertising/MLB/product_ads/campaigns/${encodeURIComponent(
              c.id
            )}/metrics?date_from=${dateFrom}&date_to=${dateTo}&aggregation_type=daily&metrics=${metricsQuery}`,
          ];
          for (const u of urls) {
            try {
              const r = await fetch(u, {
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                  'api-version': '2',
                  Accept: 'application/json',
                },
              });
              if (!r.ok) continue;
              const j = await r.json().catch(() => null);
              if (absorbDailyPayload(j) > 0) break;
            } catch {
              // continua
            }
          }
        })
      );
    }
  }

  return {
    advertiserId,
    campaigns,
    adsEntries: Array.from(adsEntriesMap.values()),
    adsByItemId,
    dailyMap,
    apiWarning,
  };
}

async function handleMlAdsCampaigns(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const reqContaId = String(req.query.contaId || req.query.conta_id || '').trim();
  const rawPeriodo = String(req.query.periodo || '30d').trim().toLowerCase();
  const days =
    rawPeriodo === '7d'
      ? 7
      : rawPeriodo === '14d'
        ? 14
        : rawPeriodo === '15d'
          ? 15
          : rawPeriodo === '90d'
            ? 90
            : 30;
  const forceRefresh = isForceRefreshRequest(req);
  const cacheKey = `${user.usuario.trim().toLowerCase()}::ads_campanhas::${reqContaId.toLowerCase() || 'todos'}::${days}d`;

  if (!forceRefresh) {
    const cached = getCachedMlPayload<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.status(200).json({ ...cached, cacheHit: true });
      return;
    }
  }

  const nowMs = Date.now();
  const { hojeYYYYMMDD: dateTo, fromYYYYMMDD: dateFrom } = getBrasiliaOrderDateRange(
    Math.max(0, days - 1),
    nowMs
  );
  const currFromMs = Date.parse(`${dateFrom}T00:00:00.000-03:00`);
  const currToMs = Date.parse(`${dateTo}T23:59:59.999-03:00`);
  const prevToMs = currFromMs - 1;
  const prevDateTo = toBrasiliaDateAndHour(prevToMs).dateKeyBr;
  const prevDateFrom = getBrasiliaOrderDateRange(
    Math.max(0, days - 1),
    prevToMs
  ).fromYYYYMMDD;
  const prevFromMs = Date.parse(`${prevDateFrom}T00:00:00.000-03:00`);

  try {
    const {
      oauthAccounts,
      targetAccounts,
      inventoryItems,
      upsellerSkuMap,
      skuMapRelationships,
    } = await resolveTargetOAuthAccountsForUser(user.usuario, reqContaId);

    if (oauthAccounts.length === 0) {
      res.status(200).json({
        ok: true,
        hasConnectedOAuth: false,
        origemDados: 'leitura_direta',
        seloOrigem: '🟢 Leitura Direta',
        cacheHit: false,
        cacheTtlMinutos: 5,
        campanhas: [],
        adsItems: [],
        serieDiaria: [],
        sugestoesCampanhas: [],
        totais: {
          gastoTotalAds: 0,
          cliquesTotais: 0,
          impressoesTotais: 0,
          receitaAtribuidaAds: 0,
          faturamentoTotalConta: 0,
          vendasAdsTotais: 0,
          roasRealGeral: null,
          acosRealGeral: null,
          tacosPct: null,
        },
        message: 'Nenhuma conta do Mercado Livre conectada via OAuth.',
      });
      return;
    }

    if (targetAccounts.length === 0) {
      res.status(404).json({
        error: `Conta "${reqContaId}" não encontrada nas conexões OAuth do usuário.`,
      });
      return;
    }

    const allCampaigns: Array<Record<string, unknown>> = [];
    const allPrevCampaigns: Array<Record<string, unknown>> = [];
    const adsItems: Array<Record<string, unknown>> = [];
    const sugestoesCampanhas: AdsCampaignSuggestionItem[] = [];
    const warnings: string[] = [];
    const combinedDailyMap = new Map<
      string,
      Omit<MlAdsDailyBucket, 'dataBr' | 'acosPct' | 'roas'>
    >();
    let faturamentoTotalConta = 0;
    let faturamentoTotalContaAnterior = 0;

    for (const acc of targetAccounts) {
      const tokenInfo = await getValidMlOAuthTokenForAccount(user.usuario, acc.contaId);
      if (!tokenInfo?.accessToken) continue;

      const [accountMetrics, adsData, prevAdsData, ordersWindow] = await Promise.all([
        computeAndCacheMlAccountRealMetrics(user.usuario, acc.contaId, forceRefresh),
        fetchMlProductAdsForSeller({
          accessToken: tokenInfo.accessToken,
          sellerId: tokenInfo.sellerId,
          dateFrom,
          dateTo,
          includeDailySeries: true,
        }),
        fetchMlProductAdsForSeller({
          accessToken: tokenInfo.accessToken,
          sellerId: tokenInfo.sellerId,
          dateFrom: prevDateFrom,
          dateTo: prevDateTo,
          includeDailySeries: false,
        }),
        fetchMlPaidOrdersWindowTotals(
          tokenInfo.accessToken,
          tokenInfo.sellerId,
          currFromMs,
          currToMs,
          prevFromMs,
          prevToMs
        ),
      ]);

      if (adsData.apiWarning) warnings.push(adsData.apiWarning);
      const nomeConta = acc.nomeConta || tokenInfo.nickname || acc.contaId;
      for (const c of adsData.campaigns) {
        allCampaigns.push({
          ...c,
          contaId: acc.contaId,
          nomeConta,
          sellerId: tokenInfo.sellerId,
        });
      }
      for (const pc of prevAdsData.campaigns) {
        allPrevCampaigns.push(pc);
      }

      for (const [dKey, bucket] of adsData.dailyMap.entries()) {
        const merged = combinedDailyMap.get(dKey) ?? {
          dateKeyBr: dKey,
          investido: 0,
          receitaAds: 0,
          cliques: 0,
          impressoes: 0,
          vendasAds: 0,
        };
        merged.investido = Number((merged.investido + bucket.investido).toFixed(2));
        merged.receitaAds = Number((merged.receitaAds + bucket.receitaAds).toFixed(2));
        merged.cliques += bucket.cliques;
        merged.impressoes += bucket.impressoes;
        merged.vendasAds += bucket.vendasAds;
        combinedDailyMap.set(dKey, merged);
      }

      const wField = days <= 7 ? 'd7' : days <= 15 ? 'd15' : 'd30';
      const accCurrRev =
        ordersWindow.currRevenueTotal > 0
          ? ordersWindow.currRevenueTotal
          : accountMetrics.resumoGeral[wField].faturamento;
      faturamentoTotalConta += accCurrRev;
      faturamentoTotalContaAnterior += ordersWindow.prevRevenueTotal;

      const itemByIdUpper = new Map<string, (typeof accountMetrics.items)[number]>();
      const prevAdByCampaignItem = new Map<
        string,
        (typeof prevAdsData.adsEntries)[number]
      >();
      for (const pe of prevAdsData.adsEntries) {
        prevAdByCampaignItem.set(`${pe.campaignId}::${pe.itemId}`, pe);
      }

      for (const item of accountMetrics.items) {
        const w = item.janelas[wField];
        const itemIdUpper = (normalizeMlAdId(item.itemId) || item.itemId).toUpperCase();
        itemByIdUpper.set(itemIdUpper, item);
        const adStats = adsData.adsByItemId.get(itemIdUpper);
        const costEcon = resolveListingRealCostEconomics({
          precoVenda: item.preco,
          sellerSku: item.sellerSku,
          itemId: item.itemId,
          contaId: acc.contaId,
          titulo: item.titulo,
          listingTypeId: item.listingTypeId,
          catalogListing: item.catalogo,
          inventoryItems,
          upsellerSkuMap,
          skuMapRelationships,
        });

        const sugg = buildCampaignSuggestionForListing({
          itemId: item.itemId,
          titulo: item.titulo,
          sellerSku: item.sellerSku,
          url: item.url,
          thumbnail: item.thumbnail || '',
          preco: item.preco,
          visitas30d: w.visitas,
          unidades30d: w.unidades,
          faturamento30d: w.faturamento,
          taxaConversaoPct: w.taxaConversaoPct,
          full: item.full,
          catalogo: item.catalogo,
          costEcon,
          hasActiveAd: Boolean(adStats),
          adStats,
        });
        sugestoesCampanhas.push(sugg);
      }

      for (const adEntry of adsData.adsEntries) {
        const itemIdUpper = adEntry.itemId.toUpperCase();
        const item = itemByIdUpper.get(itemIdUpper);
        const itemTitle = item?.titulo || adEntry.title || itemIdUpper;
        const itemSku = item?.sellerSku || '';
        const itemThumb = item?.thumbnail || adEntry.thumbnail || '';
        const itemUrl =
          item?.url ||
          resolveMlOfficialPermalink(itemIdUpper, itemTitle);
        const itemPrice = item?.preco || 0;
        const w = item ? item.janelas[wField] : null;
        const itemTotalPeriodRev =
          ordersWindow.currByItemRevenue.get(itemIdUpper) ??
          w?.faturamento ??
          adEntry.revenue;

        const costEcon = resolveListingRealCostEconomics({
          precoVenda: itemPrice,
          sellerSku: itemSku,
          itemId: itemIdUpper,
          contaId: acc.contaId,
          titulo: itemTitle,
          listingTypeId: item?.listingTypeId,
          catalogListing: item?.catalogo,
          inventoryItems,
          upsellerSkuMap,
          skuMapRelationships,
        });

        const prevAdStats =
          prevAdByCampaignItem.get(`${adEntry.campaignId}::${itemIdUpper}`) ||
          prevAdsData.adsByItemId.get(itemIdUpper);

        const tacosReal =
          itemTotalPeriodRev > 0
            ? Number(((adEntry.spend / itemTotalPeriodRev) * 100).toFixed(2))
            : null;
        const ctr =
          adEntry.ctr !== null
            ? adEntry.ctr
            : adEntry.impressions > 0
              ? Number(((adEntry.clicks / adEntry.impressions) * 100).toFixed(2))
              : null;
        const cvr =
          adEntry.cvr !== null
            ? adEntry.cvr
            : adEntry.clicks > 0
              ? Number(((adEntry.units / adEntry.clicks) * 100).toFixed(2))
              : null;
        const cpc =
          adEntry.cpc !== null
            ? adEntry.cpc
            : adEntry.clicks > 0
              ? Number((adEntry.spend / adEntry.clicks).toFixed(2))
              : null;
        const cpa =
          adEntry.units > 0
            ? Number((adEntry.spend / adEntry.units).toFixed(2))
            : null;
        const ticketMedio =
          adEntry.units > 0
            ? Number((adEntry.revenue / adEntry.units).toFixed(2))
            : null;

        const effectiveUnits =
          adEntry.units > 0
            ? adEntry.units
            : adEntry.revenue > 0 && itemPrice > 0
              ? adEntry.revenue / itemPrice
              : 0;

        let custoUnitario: number | null = costEcon.custo_real;
        let custoTotal: number | null = null;
        let tarifasFreteTotal: number | null = null;
        let impostosTotal: number | null = null;
        let lucroLiquidoAds: number | null = null;

        if (adEntry.units === 0 && adEntry.revenue === 0 && adEntry.spend > 0) {
          custoTotal = 0;
          tarifasFreteTotal = 0;
          impostosTotal = 0;
          lucroLiquidoAds = Number((-adEntry.spend).toFixed(2));
        } else if (custoUnitario !== null && custoUnitario > 0) {
          custoTotal = Number((custoUnitario * effectiveUnits).toFixed(2));
          const comissaoVal =
            adEntry.revenue * ((costEcon.comissaoPct || 12) / 100);
          const fixoEFrete =
            ((costEcon.taxaFixa || 0) + (costEcon.freteEstimado || 0)) *
            effectiveUnits;
          tarifasFreteTotal = Number((comissaoVal + fixoEFrete).toFixed(2));
          impostosTotal = Number(
            (adEntry.revenue * ((costEcon.impostoPct || 0) / 100)).toFixed(2)
          );
          lucroLiquidoAds = Number(
            (
              adEntry.revenue -
              custoTotal -
              tarifasFreteTotal -
              impostosTotal -
              adEntry.spend
            ).toFixed(2)
          );
        }

        const decisionInfo = classifyCampaignAdDecision({
          roasReal: adEntry.roas,
          acosReal: adEntry.acos,
          roasObjetivo: costEcon.roas_objetivo,
          acosMaximo: costEcon.margem_real,
          investimento: adEntry.spend,
          receitaAds: adEntry.revenue,
          vendas: adEntry.units,
          statusCusto: costEcon.status_custo,
          margemReal: costEcon.margem_real,
        });
        adsItems.push({
          itemId: item?.itemId || itemIdUpper,
          contaId: acc.contaId,
          nomeConta,
          titulo: itemTitle,
          sellerSku: itemSku || costEcon.matchedSku || '',
          thumbnail: itemThumb,
          url: itemUrl,
          preco: itemPrice,
          campaignId: adEntry.campaignId || '',
          campaignName: adEntry.campaignName || 'Campanha Ativa ML',
          investimento: adEntry.spend,
          cliques: adEntry.clicks,
          impressoes: adEntry.impressions,
          vendas: adEntry.units,
          receitaAds: adEntry.revenue,
          faturamentoTotalItem: itemTotalPeriodRev,
          roasReal: adEntry.roas,
          acosReal: adEntry.acos,
          tacosReal,
          ctr,
          cvr,
          cpc,
          cpa,
          ticketMedio,
          margemReal: costEcon.margem_real,
          roasObjetivo: costEcon.roas_objetivo,
          acosMaximo: costEcon.margem_real,
          custoUnitario,
          custoTotal,
          tarifasFreteTotal,
          impostosTotal,
          lucroLiquidoAds,
          investimentoAnterior: prevAdStats ? prevAdStats.spend : 0,
          receitaAdsAnterior: prevAdStats ? prevAdStats.revenue : 0,
          vendasAnterior: prevAdStats ? prevAdStats.units : 0,
          acosAnterior: prevAdStats ? prevAdStats.acos : null,
          status_custo: costEcon.status_custo,
          decisao: decisionInfo.decisao,
          motivoDecisao: decisionInfo.motivo,
        });
      }
    }

    const gastoTotalAds = Number(
      allCampaigns.reduce((acc, c) => acc + (Number(c.gasto) || 0), 0).toFixed(2)
    );
    const cliquesTotais = allCampaigns.reduce(
      (acc, c) => acc + (Number(c.cliques) || 0),
      0
    );
    const impressoesTotais = allCampaigns.reduce(
      (acc, c) => acc + (Number(c.impressoes) || 0),
      0
    );
    const receitaAtribuidaAds = Number(
      allCampaigns
        .reduce((acc, c) => acc + (Number(c.receita_atribuida) || 0), 0)
        .toFixed(2)
    );
    const vendasAdsTotais = allCampaigns.reduce(
      (acc, c) => acc + (Number(c.unidades_ads) || 0),
      0
    );

    const prevGastoTotalAds = Number(
      allPrevCampaigns.reduce((acc, c) => acc + (Number(c.gasto) || 0), 0).toFixed(2)
    );
    const prevCliquesTotais = allPrevCampaigns.reduce(
      (acc, c) => acc + (Number(c.cliques) || 0),
      0
    );
    const prevImpressoesTotais = allPrevCampaigns.reduce(
      (acc, c) => acc + (Number(c.impressoes) || 0),
      0
    );
    const prevReceitaAtribuidaAds = Number(
      allPrevCampaigns
        .reduce((acc, c) => acc + (Number(c.receita_atribuida) || 0), 0)
        .toFixed(2)
    );
    const prevVendasAdsTotais = allPrevCampaigns.reduce(
      (acc, c) => acc + (Number(c.unidades_ads) || 0),
      0
    );

    faturamentoTotalConta = Number(faturamentoTotalConta.toFixed(2));
    faturamentoTotalContaAnterior = Number(faturamentoTotalContaAnterior.toFixed(2));

    const resumoExecutivo = calculateAdsExecutiveComparison(
      {
        investido: gastoTotalAds,
        receitaAds: receitaAtribuidaAds,
        vendasAds: vendasAdsTotais,
        cliques: cliquesTotais,
        impressoes: impressoesTotais,
        faturamentoTotalConta,
      },
      {
        investido: prevGastoTotalAds,
        receitaAds: prevReceitaAtribuidaAds,
        vendasAds: prevVendasAdsTotais,
        cliques: prevCliquesTotais,
        impressoes: prevImpressoesTotais,
        faturamentoTotalConta: faturamentoTotalContaAnterior,
      }
    );

    const roiReal = calculateAdsRealRoiBreakdown(
      adsItems as unknown as Parameters<typeof calculateAdsRealRoiBreakdown>[0],
      gastoTotalAds
    );

    const serieDiaria: MlAdsDailyBucket[] = [];
    if (combinedDailyMap.size > 0) {
      for (let d = 0; d < days; d += 1) {
        const dayKey = toBrasiliaDateAndHour(currFromMs + d * 86400_000).dateKeyBr;
        const b = combinedDailyMap.get(dayKey);
        const investido = b?.investido ?? 0;
        const receitaAds = b?.receitaAds ?? 0;
        serieDiaria.push({
          dateKeyBr: dayKey,
          dataBr: formatDateKeyToBrShort(dayKey),
          investido,
          receitaAds,
          cliques: b?.cliques ?? 0,
          impressoes: b?.impressoes ?? 0,
          vendasAds: b?.vendasAds ?? 0,
          acosPct:
            receitaAds > 0 ? Number(((investido / receitaAds) * 100).toFixed(2)) : null,
          roas: investido > 0 ? Number((receitaAds / investido).toFixed(2)) : null,
        });
      }
    }

    const roasRealGeral = resumoExecutivo.atual.roas;
    const acosRealGeral = resumoExecutivo.atual.acos;
    const tacosPct = resumoExecutivo.atual.tacos;

    // Monta card automático de Sugestão de Nova Campanha com itens lucrativos reais prontos para escalar
    const scaleCandidates = sugestoesCampanhas
      .filter(
        (s) =>
          s.status_custo === 'Com Custo' &&
          s.margem_real !== null &&
          s.margem_real >= 12 &&
          s.roas_objetivo !== null &&
          s.roas_objetivo > 0 &&
          (!s.emCampanhaAtiva || s.acao_recomendada === 'Escalar')
      )
      .sort(
        (a, b) =>
          b.unidades30d - a.unidades30d ||
          (b.margem_real ?? 0) - (a.margem_real ?? 0)
      )
      .slice(0, 5);

    const novaCampanhaSugerida =
      scaleCandidates.length > 0
        ? {
            nomeSugerido: `PADS · Escala Lucrativa · ${
              targetAccounts[0]?.nomeConta || targetAccounts[0]?.contaId || 'Loja ML'
            }`,
            roasObjetivo: Number(
              (
                scaleCandidates.reduce((acc, c) => acc + (c.roas_objetivo || 0), 0) /
                scaleCandidates.length
              ).toFixed(2)
            ),
            orcamentoDiario: Number(
              scaleCandidates
                .reduce((acc, c) => acc + (c.orcamento_diario_sugerido || 20), 0)
                .toFixed(2)
            ),
            linkPainelAds: 'https://www.mercadolivre.com.br/publicidade',
            motivo:
              'Selecionados exclusivamente anúncios com custo real cadastrado do UpSeller, margem líquida positiva e histórico real de conversão.',
            anunciosRecomendados: scaleCandidates.map((c) => ({
              itemId: c.itemId,
              titulo: c.titulo,
              sellerSku: c.sellerSku,
              thumbnail: c.thumbnail,
              preco: c.preco,
              margemReal: Number((c.margem_real ?? 0).toFixed(2)),
              roasObjetivo: Number((c.roas_objetivo ?? 0).toFixed(2)),
              orcamentoSugerido: c.orcamento_diario_sugerido,
            })),
          }
        : null;

    const payload = {
      ok: true,
      hasConnectedOAuth: true,
      origemDados: 'leitura_direta',
      seloOrigem: '🟢 Leitura Direta',
      cacheHit: false,
      cacheTtlMinutos: 5,
      periodo: `${days}d`,
      dateFrom,
      dateTo,
      prevDateFrom,
      prevDateTo,
      atualizadoEmBr: getBrasiliaDateParts().dateTimeBr,
      linkPainelAds: 'https://www.mercadolivre.com.br/publicidade',
      campanhas: allCampaigns,
      adsItems,
      serieDiaria,
      resumoExecutivo,
      roiReal,
      sugestoesCampanhas,
      novaCampanhaSugerida,
      totais: {
        gastoTotalAds,
        cliquesTotais,
        impressoesTotais,
        receitaAtribuidaAds,
        faturamentoTotalConta,
        vendasAdsTotais,
        roasRealGeral,
        acosRealGeral,
        tacosPct,
      },
      warnings: Array.from(new Set(warnings)),
      aviso_permissao: warnings.find((w) => w.includes('Ative Leitura')) || (warnings.length > 0 ? warnings[0] : null),
    };
    setCachedMlPayload(cacheKey, payload);
    res.status(200).json(payload);
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao consultar Product Ads e calcular campanhas no Mercado Livre.',
    });
  }
}

async function handleMlBuyerPeak(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const reqContaId = String(req.query.contaId || req.query.conta_id || '').trim();
  const rawPeriodo = String(req.query.periodo || '30d').trim().toLowerCase();
  const days =
    rawPeriodo === 'hoje' || rawPeriodo === '24h' || rawPeriodo === '1d'
      ? 1
      : rawPeriodo === '7d'
        ? 7
        : rawPeriodo === '15d'
          ? 15
          : 30;
  const forceRefresh = isForceRefreshRequest(req);
  const cacheKey = `${user.usuario.trim().toLowerCase()}::pico_compradores::${reqContaId.toLowerCase() || 'todos'}::${days}d`;

  if (!forceRefresh) {
    const cached = getCachedMlPayload<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.status(200).json({ ...cached, cacheHit: true });
      return;
    }
  }

  try {
    const { oauthAccounts, targetAccounts } =
      await resolveTargetOAuthAccountsForUser(user.usuario, reqContaId);

    if (oauthAccounts.length === 0) {
      res.status(200).json({
        ok: true,
        hasConnectedOAuth: false,
        origemDados: 'leitura_direta',
        seloOrigem: '🟢 Leitura Direta',
        porHora: [],
        porDiaSemana: [],
        message: 'Nenhuma conta do Mercado Livre conectada via OAuth.',
      });
      return;
    }

    if (targetAccounts.length === 0) {
      res.status(404).json({
        error: `Conta "${reqContaId}" não encontrada nas conexões OAuth do usuário.`,
      });
      return;
    }

    const hourBuckets = Array.from({ length: 24 }, (_, h) => ({
      horaIndex: h,
      hora: `${String(h).padStart(2, '0')}h`,
      pedidosSet: new Set<string>(),
      unidades: 0,
      faturamento: 0,
    }));

    const dayNames = [
      'Domingo',
      'Segunda',
      'Terça',
      'Quarta',
      'Quinta',
      'Sexta',
      'Sábado',
    ];
    const weekdayBuckets = dayNames.map((diaSemana, diaIndex) => ({
      diaIndex,
      diaSemana,
      pedidosSet: new Set<string>(),
      unidades: 0,
      faturamento: 0,
    }));

    const nowMs = Date.now();
    const { hojeYYYYMMDD, fromYYYYMMDD, fromRangeIso, toRangeIso } =
      getBrasiliaOrderDateRange(Math.max(0, days - 1), nowMs);

    const weekdayFmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      weekday: 'short',
    });
    const weekdayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };

    const totalPedidosSet = new Set<string>();
    let totalUnidades = 0;
    let faturamentoTotal = 0;

    for (const acc of targetAccounts) {
      const tokenInfo = await getValidMlOAuthTokenForAccount(user.usuario, acc.contaId);
      if (!tokenInfo?.accessToken) continue;

      const limit = 50;
      let offset = 0;
      let total = 0;
      let pages = 0;

      do {
        const ordersUrl = buildMlOrdersSearchUrl({
          sellerId: tokenInfo.sellerId,
          fromIso: fromRangeIso,
          toIso: toRangeIso,
          limit,
          offset,
        });
        const resp = await fetch(ordersUrl, {
          headers: {
            Authorization: `Bearer ${tokenInfo.accessToken}`,
            Accept: 'application/json',
          },
        }).catch(() => null);
        if (!resp || !resp.ok) {
          if (resp) {
            const errTxt = await resp.text().catch(() => '');
            console.warn(
              `[ML BuyerPeak] Erro HTTP ${resp.status}: ${errTxt.replace(/\s+/g, ' ').slice(0, 140)}`
            );
          }
          break;
        }

        const data = (await resp.json().catch(() => ({}))) as {
          results?: Array<Record<string, unknown>>;
          paging?: { total?: number };
        };
        const orders = Array.isArray(data.results) ? data.results : [];
        total = Number(data.paging?.total) || 0;
        let hitOlder = false;

        for (const order of orders) {
          if (!isValidMlOrderStatus(order.status)) continue;
          const rawDate = String(order.date_created || order.date_closed || '').trim();
          const ts = Date.parse(rawDate);
          if (!ts || isNaN(ts)) continue;
          const { dateKeyBr, hourBr } = toBrasiliaDateAndHour(ts);
          if (dateKeyBr < fromYYYYMMDD) {
            hitOlder = true;
            continue;
          }
          if (dateKeyBr > hojeYYYYMMDD) continue;

          const orderId = String(order.id || `${acc.contaId}-${ts}`).trim();
          if (totalPedidosSet.has(orderId)) continue;
          const wkShort = weekdayFmt.format(new Date(ts));
          const wkIdx = weekdayMap[wkShort] ?? 0;

          const orderItems = Array.isArray(order.order_items)
            ? (order.order_items as Array<Record<string, unknown>>)
            : [];
          let orderUnits = 0;
          let orderRev = 0;
          for (const oi of orderItems) {
            const rawQty = Number(oi.quantity);
            if (!Number.isFinite(rawQty) || rawQty <= 0) continue;
            const qty = rawQty;
            const unitPrice = Number(oi.unit_price ?? oi.full_unit_price ?? 0) || 0;
            orderUnits += qty;
            orderRev += qty * unitPrice;
          }
          if (orderUnits === 0) {
            orderRev = Number(order.total_amount || 0) || 0;
          }

          totalPedidosSet.add(orderId);
          totalUnidades += orderUnits;
          faturamentoTotal += orderRev;

          hourBuckets[hourBr].pedidosSet.add(orderId);
          hourBuckets[hourBr].unidades += orderUnits;
          hourBuckets[hourBr].faturamento += orderRev;

          weekdayBuckets[wkIdx].pedidosSet.add(orderId);
          weekdayBuckets[wkIdx].unidades += orderUnits;
          weekdayBuckets[wkIdx].faturamento += orderRev;
        }

        offset += limit;
        pages += 1;
        if (orders.length === 0 || offset >= total || pages >= 30 || hitOlder) {
          break;
        }
      } while (offset < total);
    }

    const totalPedidos = totalPedidosSet.size;
    const porHora = hourBuckets.map((b) => ({
      horaIndex: b.horaIndex,
      hora: b.hora,
      pedidos: b.pedidosSet.size,
      unidades: b.unidades,
      faturamento: Number(b.faturamento.toFixed(2)),
      participacaoPct:
        totalPedidos > 0
          ? Number(((b.pedidosSet.size / totalPedidos) * 100).toFixed(1))
          : 0,
    }));

    const porDiaSemana = weekdayBuckets.map((b) => ({
      diaIndex: b.diaIndex,
      diaSemana: b.diaSemana,
      pedidos: b.pedidosSet.size,
      unidades: b.unidades,
      faturamento: Number(b.faturamento.toFixed(2)),
      participacaoPct:
        totalPedidos > 0
          ? Number(((b.pedidosSet.size / totalPedidos) * 100).toFixed(1))
          : 0,
    }));

    const topHora = [...porHora].sort(
      (a, b) => b.pedidos - a.pedidos || b.unidades - a.unidades
    )[0];
    const topDia = [...porDiaSemana].sort(
      (a, b) => b.pedidos - a.pedidos || b.unidades - a.unidades
    )[0];

    const payload = {
      ok: true,
      hasConnectedOAuth: true,
      origemDados: 'leitura_direta',
      seloOrigem: '🟢 Leitura Direta',
      cacheHit: false,
      cacheTtlMinutos: 5,
      periodo: `${days}d`,
      atualizadoEmBr: getBrasiliaDateParts().dateTimeBr,
      totalPedidosPagos: totalPedidos,
      totalUnidades,
      faturamentoTotal: Number(faturamentoTotal.toFixed(2)),
      horarioPico: topHora && topHora.pedidos > 0 ? topHora.hora : '—',
      diaPico: topDia && topDia.pedidos > 0 ? topDia.diaSemana : '—',
      porHora,
      porDiaSemana,
    };
    setCachedMlPayload(cacheKey, payload);
    res.status(200).json(payload);
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao calcular pico real de compradores pelos pedidos pagos do Mercado Livre.',
    });
  }
}

async function handleMlDirectRadar(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const query = String(req.query.q || req.query.query || req.query.termo || '').trim();
  if (query.length < 2) {
    res.status(400).json({
      error: 'Informe o parâmetro q/query com pelo menos 2 caracteres para buscar concorrentes reais.',
    });
    return;
  }

  const reqContaId = String(req.query.contaId || req.query.conta_id || '').trim();
  const limit = Math.min(50, Math.max(10, Number(req.query.limit) || 45));
  const forceRefresh = isForceRefreshRequest(req);
  const cacheKey = `${user.usuario.trim().toLowerCase()}::radar_direto::${reqContaId.toLowerCase() || 'default'}::${query.toLowerCase()}::${limit}`;

  if (!forceRefresh) {
    const cached = getCachedMlPayload<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.status(200).json({ ...cached, cacheHit: true });
      return;
    }
  }

  try {
    const tokenRes = await getValidMlOAuthTokenForAccount(
      user.usuario,
      reqContaId || undefined
    ).catch(() => null);

    const mlRes = await fetchMercadoLivreOfficialSearchApi(
      query,
      limit,
      tokenRes?.accessToken
    );

    const directItems = mlRes.items.filter(
      (it) =>
        isStrictlyDirectProductPermalink(it.permalink || it.url) &&
        !String(it.permalink || it.url).toLowerCase().includes('/jm/search')
    );

    const sortedPrices = directItems
      .map((i) => i.preco)
      .filter((p) => p > 0)
      .sort((a, b) => a - b);
    const medianPreco =
      sortedPrices.length > 0
        ? sortedPrices[Math.floor(sortedPrices.length / 2)]
        : 0;

    const mappedItems: RadarListing[] = directItems.map((item, idx) => {
      const directPermalink = item.permalink || item.url;
      const temp = calculateRankingTemperature({
        preco: item.preco,
        medianPreco,
        nota: item.nota,
        vendasOuAvaliacoes: Math.max(
          item.vendasReais || 0,
          item.vendasEstimadas,
          item.avaliacoes
        ),
        full: item.full,
        catalogo: item.catalogo,
      });
      const kitDet = detectOfferKitVsUnit(item.titulo, '', item.preco);
      return {
        id: `ml-radar-${idx}-${item.mlItemId || idx}`,
        posicao: idx + 1,
        titulo: item.titulo,
        vendedor: item.vendedor,
        marketplace: 'Mercado Livre',
        url: directPermalink,
        permalink: directPermalink,
        foto: item.foto,
        mlItemId: item.mlItemId,
        reputacaoVendedor: item.reputacaoVendedor,
        reputacaoCor: item.reputacaoCor,
        freteGratis: item.freteGratis,
        vendasReais: item.vendasReais,
        preco: item.preco,
        nota: item.nota,
        avaliacoes: item.avaliacoes,
        vendasEstimadas: item.vendasEstimadas,
        visitasEstimadas: estimateListingMonthlyVisits(
          item.vendasEstimadas,
          item.full,
          item.catalogo
        ),
        full: item.full,
        catalogo: item.catalogo,
        temperatura: temp.graus,
        temperaturaNivel: temp.nivel,
        temperaturaLabel: temp.label,
        qtdFotos: item.qtdFotos,
        fonte: 'Mercado Livre API Oficial (/sites/MLB/search)',
        origemDados: 'leitura_direta',
        isKit: kitDet.isKit,
        kitQuantidade: kitDet.kitQuantidade,
        tipoOferta: kitDet.tipoOferta,
        precoPorUnidade: kitDet.precoPorUnidade,
      };
    });

    const kpis = calculateRadarKpis(mappedItems);
    const topTermosTitulos = calculateRadarLeaderTerms(mappedItems, 12);

    const payload = {
      ok: true,
      query,
      origemDados: 'leitura_direta',
      seloOrigem: '🟢 Leitura Direta',
      cacheHit: false,
      cacheTtlMinutos: 5,
      totalResultados: mappedItems.length,
      resumoPrimeiraPagina: {
        precoMedioReal: kpis.ticketMedio,
        menorPreco: kpis.minPreco,
        maiorPreco: kpis.maxPreco,
        pctFull: kpis.pctFull,
        pctCatalogo: kpis.pctCatalogo,
        topTermosTitulos,
      },
      kpis,
      items: mappedItems,
    };

    if (mappedItems.length > 0) {
      setCachedMlPayload(cacheKey, payload);
    }
    res.status(200).json(payload);
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao consultar anúncios concorrentes diretamente na API do Mercado Livre.',
    });
  }
}

async function handleMlListingsWithRealCost(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }
  const reqContaId = String(req.query.contaId || req.query.conta_id || '').trim();
  const forceRefresh = isForceRefreshRequest(req);

  try {
    const [
      {
        oauthAccounts,
        targetAccounts,
        inventoryItems,
        upsellerSkuMap,
        skuMapRelationships,
      },
      userExpenses,
      profitTarget,
    ] = await Promise.all([
      resolveTargetOAuthAccountsForUser(user.usuario, reqContaId),
      readUserOperationalExpenses(user.usuario).catch(() => []),
      readUserProfitTarget(user.usuario).catch(() => null),
    ]);

    if (oauthAccounts.length === 0) {
      res.status(200).json({
        ok: true,
        hasConnectedOAuth: false,
        origemDados: 'leitura_direta',
        seloOrigem: '🟢 Leitura Direta',
        gastosMensaisTotais: 0,
        metaLucro: profitTarget,
        items: [],
      });
      return;
    }

    if (targetAccounts.length === 0) {
      res.status(404).json({
        error: `Conta "${reqContaId}" não encontrada nas conexões OAuth do usuário.`,
      });
      return;
    }

    const entries = await Promise.all(
      targetAccounts.map((acc) =>
        computeAndCacheMlAccountRealMetrics(user.usuario, acc.contaId, forceRefresh)
      )
    );

    const contaFat30dMap = new Map<string, number>();
    const contaExpensesMap = new Map<string, number>();
    let totalGastosMensais = 0;

    for (const entry of entries) {
      const fat30d = entry.items.reduce(
        (sum, it) => sum + Math.max(0, Number(it.janelas?.d30?.faturamento) || 0),
        0
      );
      contaFat30dMap.set(entry.contaId.toLowerCase(), fat30d);
      const expTotal = sumOperationalExpensesForAccount(userExpenses, entry.contaId);
      contaExpensesMap.set(entry.contaId.toLowerCase(), expTotal);
      totalGastosMensais += expTotal;
    }

    const items = entries
      .flatMap((e) => e.items)
      .map((item) => {
        const econ = resolveListingRealCostEconomics({
          precoVenda: item.preco,
          sellerSku: item.sellerSku,
          itemId: item.itemId,
          contaId: item.contaId,
          titulo: item.titulo,
          listingTypeId: item.listingTypeId,
          catalogListing: item.catalogo,
          inventoryItems,
          upsellerSkuMap,
          skuMapRelationships,
        });
        const contaKey = String(item.contaId || '').trim().toLowerCase();
        const alloc = calculateOperationalExpenseAllocation({
          totalGastosMensais: contaExpensesMap.get(contaKey) ?? 0,
          faturamentoConta30d: contaFat30dMap.get(contaKey) ?? 0,
          faturamentoItem30d: Math.max(0, Number(item.janelas?.d30?.faturamento) || 0),
          unidadesItem30d: Math.max(0, Number(item.janelas?.d30?.unidades) || 0),
          precoAtual: item.preco,
        });
        const evalProfit = evaluateRealProfitWithOperationalExpenses({
          precoVenda: item.preco,
          econ,
          gastoOperacionalUnitario: alloc.gastoUnitarioRateado,
          profitTarget,
        });
        return {
          ...item,
          custo_real: econ.custo_real,
          margem_real: evalProfit.margemRealPct,
          lucro_liquido: evalProfit.lucroLiquidoReal,
          lucro_liquido_antes_gastos: evalProfit.lucroAntesGastos,
          gastos: evalProfit.gastoOperacionalRateado,
          gasto_operacional_rateado: evalProfit.gastoOperacionalRateado,
          preco_ideal: evalProfit.precoIdeal,
          atinge_meta: evalProfit.atingeMeta,
          em_prejuizo: evalProfit.emPrejuizo,
          status_custo: econ.status_custo,
          acos_ideal: econ.acos_ideal,
          roas_objetivo: econ.roas_objetivo,
        };
      });

    res.status(200).json({
      ok: true,
      hasConnectedOAuth: true,
      origemDados: 'leitura_direta',
      seloOrigem: '🟢 Leitura Direta',
      gastosMensaisTotais: Number(totalGastosMensais.toFixed(2)),
      metaLucro: profitTarget,
      totalAnuncios: items.length,
      totalComCusto: items.filter((i) => i.status_custo === 'Com Custo').length,
      totalSemCusto: items.filter((i) => i.status_custo === 'Sem Custo').length,
      items,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao listar anúncios com custo real cadastrado.',
    });
  }
}

function buildDateSlotsBetween(
  dateFrom: string,
  dateTo: string
): Array<{ dateKeyBr: string; dataBr: string }> {
  const parseParts = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0);
  };
  const startMs = parseParts(dateFrom);
  const endMs = parseParts(dateTo);
  const slots: Array<{ dateKeyBr: string; dataBr: string }> = [];
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs > endMs) {
    return slots;
  }
  const MAX_DAYS = 180;
  for (let ms = startMs, count = 0; ms <= endMs && count < MAX_DAYS; ms += 86400_000, count += 1) {
    const dt = new Date(ms);
    const yyyy = dt.getUTCFullYear();
    const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dt.getUTCDate()).padStart(2, '0');
    slots.push({
      dateKeyBr: `${yyyy}-${mm}-${dd}`,
      dataBr: `${dd}/${mm}/${yyyy}`,
    });
  }
  return slots;
}

async function fetchMlCustomRangeMetrics(params: {
  accessToken: string;
  sellerId: string;
  itemIds: string[];
  dateFrom: string;
  dateTo: string;
  dateSlotSet: Set<string>;
}): Promise<{
  dailyOrdersByItem: Map<string, Map<string, { unidades: number; pedidos: number; faturamento: number }>>;
  dailyOrdersByDate: Map<string, StrictDailyOrderBucket>;
  dailyVisitsByItem: Map<string, Map<string, number>>;
  ordersError: { status: number; message: string } | null;
}> {
  const { accessToken, sellerId, itemIds, dateFrom, dateTo, dateSlotSet } = params;
  const dailyOrdersByItem = new Map<
    string,
    Map<string, { unidades: number; pedidos: number; faturamento: number }>
  >();
  const dailyOrdersByDate = new Map<string, StrictDailyOrderBucket>();
  const orderIdsByDate = new Map<string, Set<string>>();
  const dailyVisitsByItem = new Map<string, Map<string, number>>();
  let ordersError: { status: number; message: string } | null = null;

  const fromIso = `${dateFrom}T00:00:00.000-03:00`;
  const toIso = `${dateTo}T23:59:59.999-03:00`;

  // 1) Pedidos pagos reais no intervalo exato (-03:00)
  const orderIdsByItemDay = new Map<string, Set<string>>();
  const seenOrderIds = new Set<string>();
  const limit = 50;
  let offset = 0;
  let total = 0;
  let pageCount = 0;
  const MAX_PAGES = 30;

  do {
    const ordersUrl = buildMlOrdersSearchUrl({
      sellerId,
      fromIso,
      toIso,
      limit,
      offset,
    });
    let resp: globalThis.Response;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      try {
        resp = await fetch(ordersUrl, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/json',
          },
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }
    } catch (fetchErr) {
      ordersError = {
        status: 503,
        message: `Falha de rede ao consultar GET /orders/search: ${
          fetchErr instanceof Error ? fetchErr.message : String(fetchErr)
        }`,
      };
      break;
    }
    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => '');
      const cleanErr = errTxt.replace(/\s+/g, ' ').trim().slice(0, 220);
      ordersError = {
        status: resp.status,
        message: `GET /orders/search retornou HTTP ${resp.status}${
          cleanErr ? `: ${cleanErr}` : ''
        }`,
      };
      console.warn(`[ML CustomRange] ${ordersError.message}`);
      break;
    }
    const data = (await resp.json().catch(() => ({}))) as {
      results?: Array<Record<string, unknown>>;
      paging?: { total?: number };
    };
    const orders = Array.isArray(data.results) ? data.results : [];
    total = Number(data.paging?.total) || 0;

    for (const order of orders) {
      if (!isValidMlOrderStatus(order.status)) continue;
      const orderId = String(order.id || '').trim();
      if (orderId) {
        if (seenOrderIds.has(orderId)) continue;
        seenOrderIds.add(orderId);
      }
      const rawDate = String(order.date_created || order.date_closed || '').trim();
      const orderTs = Date.parse(rawDate);
      if (!orderTs || Number.isNaN(orderTs)) continue;
      const { dateKeyBr } = toBrasiliaDateAndHour(orderTs);
      if (!dateSlotSet.has(dateKeyBr)) continue;

      const orderItems = Array.isArray(order.order_items)
        ? (order.order_items as Array<Record<string, unknown>>)
        : [];
      let orderMatchedItems = 0;
      let orderTotalQty = 0;
      let orderTotalRev = 0;

      for (const oi of orderItems) {
        const itemObj =
          oi.item && typeof oi.item === 'object'
            ? (oi.item as Record<string, unknown>)
            : {};
        const itemId = String(itemObj.id || '').trim().toUpperCase();
        if (!itemId) continue;

        const rawQty = Number(oi.quantity);
        if (!Number.isFinite(rawQty) || rawQty <= 0) continue;
        const qty = rawQty;
        const unitPrice = Number(oi.unit_price ?? oi.full_unit_price ?? 0) || 0;
        const lineRev = Number((qty * unitPrice).toFixed(2));

        orderMatchedItems += 1;
        orderTotalQty += qty;
        orderTotalRev += lineRev;

        let itemMap = dailyOrdersByItem.get(itemId);
        if (!itemMap) {
          itemMap = new Map();
          dailyOrdersByItem.set(itemId, itemMap);
        }
        const dayAcc = itemMap.get(dateKeyBr) ?? { unidades: 0, pedidos: 0, faturamento: 0 };
        dayAcc.unidades += qty;
        dayAcc.faturamento = Number((dayAcc.faturamento + lineRev).toFixed(2));
        if (orderId) {
          const oidKey = `${itemId}::${dateKeyBr}`;
          let oidSet = orderIdsByItemDay.get(oidKey);
          if (!oidSet) {
            oidSet = new Set<string>();
            orderIdsByItemDay.set(oidKey, oidSet);
          }
          oidSet.add(orderId);
          dayAcc.pedidos = oidSet.size;
        } else {
          dayAcc.pedidos += 1;
        }
        itemMap.set(dateKeyBr, dayAcc);
      }

      if (orderMatchedItems > 0) {
        const globalDay = dailyOrdersByDate.get(dateKeyBr) ?? {
          dateKeyBr,
          faturamento: 0,
          unidades: 0,
          pedidos: 0,
        };
        globalDay.faturamento = Number((globalDay.faturamento + orderTotalRev).toFixed(2));
        globalDay.unidades += orderTotalQty;
        if (orderId) {
          let daySet = orderIdsByDate.get(dateKeyBr);
          if (!daySet) {
            daySet = new Set<string>();
            orderIdsByDate.set(dateKeyBr, daySet);
          }
          daySet.add(orderId);
          globalDay.pedidos = daySet.size;
        } else {
          globalDay.pedidos += 1;
        }
        dailyOrdersByDate.set(dateKeyBr, globalDay);
      }
    }

    offset += limit;
    pageCount += 1;
    if (orders.length === 0 || offset >= total || pageCount >= MAX_PAGES) break;
  } while (offset < total);

  // 2) Visitas reais no intervalo exato (-03:00)
  const uniqueIds = Array.from(
    new Set(itemIds.map((id) => String(id || '').trim().toUpperCase()).filter(Boolean))
  );
  const spanDays = Math.min(180, Math.max(1, dateSlotSet.size));
  const endingIso = `${dateTo}T23:59:59-03:00`;

  for (let i = 0; i < uniqueIds.length; i += 15) {
    const chunk = uniqueIds.slice(i, i + 15);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      let twResp: globalThis.Response;
      try {
        twResp = await fetch(
          `https://api.mercadolibre.com/items/visits/time_window?ids=${chunk.join(',')}&last=${spanDays}&unit=day&ending=${endingIso}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              Accept: 'application/json',
            },
            signal: controller.signal,
          }
        );
      } finally {
        clearTimeout(timeout);
      }
      if (twResp.ok) {
        const raw = (await twResp.json().catch(() => null)) as unknown;
        const arr = Array.isArray(raw)
          ? (raw as Array<Record<string, unknown>>)
          : raw && typeof raw === 'object'
            ? [raw as Record<string, unknown>]
            : [];
        for (const entry of arr) {
          const itemId = String(entry.item_id || '').trim().toUpperCase();
          if (!itemId) continue;
          const results = Array.isArray(entry.results)
            ? (entry.results as Array<Record<string, unknown>>)
            : [];
          if (results.length > 0) {
            const dayMap = new Map<string, number>();
            for (const row of results) {
              const rawDt = String(row.date || '').trim();
              const dayVis = Math.max(0, Math.round(Number(row.total) || 0));
              let key = '';
              if (/^\d{4}-\d{2}-\d{2}/.test(rawDt)) {
                key = rawDt.slice(0, 10);
              } else {
                const ts = Date.parse(rawDt);
                if (ts && !Number.isNaN(ts)) {
                  key = toBrasiliaDateAndHour(ts).dateKeyBr;
                }
              }
              if (key && dateSlotSet.has(key)) {
                dayMap.set(key, (dayMap.get(key) || 0) + dayVis);
              }
            }
            if (dayMap.size > 0) {
              dailyVisitsByItem.set(itemId, dayMap);
            }
          }
        }
      }
    } catch {
      // fallback abaixo
    }

    const { hojeYYYYMMDD, fromHojeIso, toHojeIso } = getBrasiliaOrderDateRange(0);
    if (dateSlotSet.has(hojeYYYYMMDD)) {
      try {
        const todayController = new AbortController();
        const todayTimeout = setTimeout(() => todayController.abort(), 8000);
        let tw1Resp: globalThis.Response | null;
        let rangeTodayResp: globalThis.Response | null;
        try {
          [tw1Resp, rangeTodayResp] = await Promise.all([
            fetch(
              `https://api.mercadolibre.com/items/visits/time_window?ids=${chunk.join(',')}&last=1&unit=day`,
              {
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                  Accept: 'application/json',
                },
                signal: todayController.signal,
              }
            ).catch(() => null),
            fetch(
              `https://api.mercadolibre.com/items/visits?ids=${chunk.join(',')}&date_from=${fromHojeIso}&date_to=${toHojeIso}`,
              {
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                  Accept: 'application/json',
                },
                signal: todayController.signal,
              }
            ).catch(() => null),
          ]);
        } finally {
          clearTimeout(todayTimeout);
        }

        const tw1ById = new Map<string, number>();
        const rangeById = new Map<string, number>();
        if (tw1Resp && tw1Resp.ok) {
          const d1 = (await tw1Resp.json().catch(() => null)) as unknown;
          const a1 = Array.isArray(d1) ? d1 : d1 ? [d1] : [];
          for (const e of a1 as Array<Record<string, unknown>>) {
            const id = String(e.item_id || '').trim().toUpperCase();
            if (!id) continue;
            const resArr = Array.isArray(e.results) ? (e.results as Array<Record<string, unknown>>) : [];
            const resSum = resArr.reduce((s, r) => s + Math.max(0, Math.round(Number(r.total) || 0)), 0);
            tw1ById.set(id, Math.max(0, Math.round(Number(e.total_visits) || 0), resSum));
          }
        }
        if (rangeTodayResp && rangeTodayResp.ok) {
          const dR = (await rangeTodayResp.json().catch(() => null)) as unknown;
          const aR = Array.isArray(dR) ? dR : dR ? [dR] : [];
          for (const e of aR as Array<Record<string, unknown>>) {
            const id = String(e.item_id || '').trim().toUpperCase();
            if (!id) continue;
            rangeById.set(id, Math.max(0, Math.round(Number(e.total_visits) || 0)));
          }
        }

        for (const id of chunk) {
          const dm = dailyVisitsByItem.get(id) ?? new Map<string, number>();
          const mergedToday = computeTodayVisitsMerged({
            dayMapValue: dm.get(hojeYYYYMMDD) || 0,
            timeWindowLast1Value: tw1ById.get(id) || 0,
            dateRangeTodayValue: rangeById.get(id) || 0,
          });
          if (mergedToday > 0 || dm.has(hojeYYYYMMDD) || tw1ById.has(id) || rangeById.has(id)) {
            dm.set(hojeYYYYMMDD, mergedToday);
            dailyVisitsByItem.set(id, dm);
          }
        }
      } catch {
        // Segue com os dados já coletados
      }
    }

    // Nunca atribuir total agregado de visitas multi-dia ao último dia da série.
  }

  return { dailyOrdersByItem, dailyOrdersByDate, dailyVisitsByItem, ordersError };
}

async function handleMlPeriodSummary(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const reqContaId = String(req.query.contaId || req.query.conta_id || '').trim();
  const rawPeriodo = String(req.query.periodo || '30d').trim().toLowerCase();
  const rawDateFrom = String(req.query.dateFrom || req.query.date_from || '').trim();
  const rawDateTo = String(req.query.dateTo || req.query.date_to || '').trim();

  let isCustomRange = false;
  let customDateSlots: Array<{ dateKeyBr: string; dataBr: string }> = [];

  if (rawDateFrom || rawDateTo || rawPeriodo === 'custom') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDateFrom) || !/^\d{4}-\d{2}-\d{2}$/.test(rawDateTo)) {
      res.status(400).json({
        error: 'Informe datas válidas no formato YYYY-MM-DD (dateFrom e dateTo) para o filtro customizado.',
      });
      return;
    }
    if (rawDateFrom > rawDateTo) {
      res.status(400).json({
        error: 'A data inicial não pode ser posterior à data final.',
      });
      return;
    }
    customDateSlots = buildDateSlotsBetween(rawDateFrom, rawDateTo);
    if (customDateSlots.length === 0) {
      res.status(400).json({ error: 'Intervalo de datas inválido.' });
      return;
    }
    const msDiff =
      Date.parse(`${rawDateTo}T12:00:00Z`) - Date.parse(`${rawDateFrom}T12:00:00Z`);
    if (msDiff > 180 * 86400_000) {
      res.status(400).json({
        error: 'O intervalo customizado máximo é de 180 dias.',
      });
      return;
    }
    isCustomRange = true;
  }

  const normalizedPeriodo: 'hoje' | '7d' | '15d' | '30d' | 'custom' = isCustomRange
    ? 'custom'
    : rawPeriodo === 'hoje' || rawPeriodo === '24h' || rawPeriodo === '1d'
      ? 'hoje'
      : rawPeriodo === '7d'
        ? '7d'
        : rawPeriodo === '15d'
          ? '15d'
          : '30d';
  const daysCount =
    normalizedPeriodo === 'hoje'
      ? 1
      : normalizedPeriodo === '7d'
        ? 7
        : normalizedPeriodo === '15d'
          ? 15
          : 30;
  const forceRefresh = isForceRefreshRequest(req);

  const customCacheKey = isCustomRange
    ? `${user.usuario.trim().toLowerCase()}::resumo_custom::${reqContaId.toLowerCase() || 'todos'}::${rawDateFrom}::${rawDateTo}`
    : '';

  if (forceRefresh) {
    invalidateUserMlResponseCaches(user.usuario);
  } else if (isCustomRange && customCacheKey) {
    const cachedCustom = getCachedMlPayload<Record<string, unknown>>(customCacheKey);
    if (cachedCustom) {
      res.status(200).json({ ...cachedCustom, cacheHit: true });
      return;
    }
  }

  try {
    const {
      oauthAccounts,
      targetAccounts,
      inventoryItems,
      upsellerSkuMap,
      skuMapRelationships,
    } = await resolveTargetOAuthAccountsForUser(user.usuario, reqContaId);

    if (oauthAccounts.length === 0) {
      res.status(200).json({
        ok: true,
        hasConnectedOAuth: false,
        contaId: reqContaId || 'todos',
        nomeConta: 'Sem conta conectada',
        sellerId: '',
        periodo: normalizedPeriodo,
        dateFrom: isCustomRange ? rawDateFrom : undefined,
        dateTo: isCustomRange ? rawDateTo : undefined,
        origemDados: 'leitura_direta',
        seloOrigem: '🟢 Leitura Direta',
        atualizadoEmBr: getBrasiliaDateParts().dateTimeBr,
        totais: {
          faturamento: 0,
          pedidosPagos: 0,
          unidadesVendidas: 0,
          ticketMedio: 0,
          visitas: 0,
          cliques: 0,
          taxaConversaoPct: 0,
          lucroLiquidoReal: null,
          custosTotais: null,
          taxasMarketplaceTotais: null,
          faturamentoComCusto: 0,
          itensComCusto: 0,
          totalItensComVenda: 0,
          anunciosAtivos: 0,
          pctFull: 0,
          pctCatalogo: 0,
        },
        serieDiaria: [],
        anuncioVencedorReal: null,
        topAnunciosPeriodo: [],
        message: 'Nenhuma conta do Mercado Livre conectada via OAuth.',
      });
      return;
    }

    if (targetAccounts.length === 0) {
      res.status(404).json({
        error: `Conta "${reqContaId}" não encontrada nas conexões OAuth do usuário.`,
      });
      return;
    }

    const entries = await Promise.all(
      targetAccounts.map((acc) =>
        computeAndCacheMlAccountRealMetrics(user.usuario, acc.contaId, forceRefresh)
      )
    );

    // Gera série de datas exatas no fuso de Brasília (do mais antigo até hoje ou intervalo customizado)
    const nowMs = Date.now();
    const dateSlots: Array<{ dateKeyBr: string; dataBr: string }> = isCustomRange
      ? customDateSlots
      : [];
    if (!isCustomRange) {
      for (let i = daysCount - 1; i >= 0; i -= 1) {
        const slotInfo = toBrasiliaDateAndHour(nowMs - i * 86400_000);
        if (!dateSlots.some((s) => s.dateKeyBr === slotInfo.dateKeyBr)) {
          dateSlots.push({
            dateKeyBr: slotInfo.dateKeyBr,
            dataBr: slotInfo.dateDisplayBr,
          });
        }
      }
    }
    const dateSlotSet = new Set(dateSlots.map((d) => d.dateKeyBr));
    const effectiveDateFrom = dateSlots[0]?.dateKeyBr || rawDateFrom;
    const effectiveDateTo = dateSlots[dateSlots.length - 1]?.dateKeyBr || rawDateTo;

    // Acumuladores diários com zero garantido para dias sem movimento
    const dailyAcc = new Map<
      string,
      {
        dateKeyBr: string;
        dataBr: string;
        faturamento: number;
        unidades: number;
        pedidos: number;
        visitas: number;
        cliques: number;
        lucroLiquido: number;
      }
    >();
    for (const slot of dateSlots) {
      dailyAcc.set(slot.dateKeyBr, {
        dateKeyBr: slot.dateKeyBr,
        dataBr: slot.dataBr,
        faturamento: 0,
        unidades: 0,
        pedidos: 0,
        visitas: 0,
        cliques: 0,
        lucroLiquido: 0,
      });
    }

    const allItems = entries.flatMap((e) => e.items);
    const mergedDailyVisitsByItem = new Map<string, Map<string, number>>();
    const mergedDailyOrdersByDate = new Map<string, StrictDailyOrderBucket>();
    const customOrdersByItem = new Map<
      string,
      Map<string, { unidades: number; pedidos: number; faturamento: number }>
    >();
    let customOrdersError: { status: number; message: string } | null = null;

    if (isCustomRange) {
      await Promise.all(
        entries.map(async (entry) => {
          const tokenInfo = await getValidMlOAuthTokenForAccount(
            user.usuario,
            entry.contaId
          ).catch(() => null);
          if (!tokenInfo?.accessToken) {
            customOrdersError =
              customOrdersError ?? {
                status: 401,
                message: `Token OAuth indisponível para a conta "${entry.contaId}". Reconecte a conta no Mercado Livre.`,
              };
            return;
          }
          const customRes = await fetchMlCustomRangeMetrics({
            accessToken: tokenInfo.accessToken,
            sellerId: tokenInfo.sellerId,
            itemIds: entry.items.map((it) => it.itemId),
            dateFrom: effectiveDateFrom,
            dateTo: effectiveDateTo,
            dateSlotSet,
          });
          if (customRes.ordersError) {
            customOrdersError = customOrdersError ?? customRes.ordersError;
          }
          for (const [id, oMap] of customRes.dailyOrdersByItem.entries()) {
            customOrdersByItem.set(id.toUpperCase(), oMap);
          }
          for (const [dKey, b] of customRes.dailyOrdersByDate.entries()) {
            const prev = mergedDailyOrdersByDate.get(dKey) ?? {
              dateKeyBr: dKey,
              faturamento: 0,
              unidades: 0,
              pedidos: 0,
            };
            prev.faturamento = Number((prev.faturamento + b.faturamento).toFixed(2));
            prev.unidades += b.unidades;
            prev.pedidos += b.pedidos;
            mergedDailyOrdersByDate.set(dKey, prev);
          }
          for (const [id, vMap] of customRes.dailyVisitsByItem.entries()) {
            mergedDailyVisitsByItem.set(id.toUpperCase(), vMap);
          }
        })
      );
      if (customOrdersError) {
        const errObj = customOrdersError as { status: number; message: string };
        const status = errObj.status >= 400 && errObj.status < 600 ? errObj.status : 502;
        res.status(status).json({
          error: errObj.message,
          httpStatus: status,
        });
        return;
      }
    } else {
      for (const e of entries) {
        for (const [id, dayMap] of e.dailyVisitsByItem.entries()) {
          mergedDailyVisitsByItem.set(id.toUpperCase(), dayMap);
        }
        if (e.dailyOrdersByDate instanceof Map) {
          for (const [dKey, b] of e.dailyOrdersByDate.entries()) {
            const prev = mergedDailyOrdersByDate.get(dKey) ?? {
              dateKeyBr: dKey,
              faturamento: 0,
              unidades: 0,
              pedidos: 0,
            };
            prev.faturamento = Number((prev.faturamento + b.faturamento).toFixed(2));
            prev.unidades += b.unidades;
            prev.pedidos += b.pedidos;
            mergedDailyOrdersByDate.set(dKey, prev);
          }
        }
      }
    }

    const periodItemCandidates: Array<{
      itemId: string;
      contaId: string;
      nomeConta: string;
      sellerId: string;
      sellerSku: string;
      titulo: string;
      url: string;
      thumbnail: string;
      preco: number;
      estoqueAtual: number;
      visitas: number;
      cliques: number;
      unidadesVendidas: number;
      pedidosPagos: number;
      faturamento: number;
      taxaConversaoPct: number;
      custo_real: number | null;
      lucro_liquido: number | null;
      margem_real: number | null;
      status_custo: 'Com Custo' | 'Sem Custo';
      origemDados: 'leitura_direta';
      seloOrigem: '🟢 Leitura Direta';
    }> = [];

    let lucroLiquidoAcumulado = 0;
    let custosTotaisAcumulado = 0;
    let taxasMarketplaceAcumulado = 0;
    let faturamentoComCustoAcumulado = 0;
    let itensComCustoEVenda = 0;
    let totalItensComVenda = 0;
    const itensVendidosSemCusto: Array<{
      itemId: string;
      sellerSku: string;
      titulo: string;
      unidadesVendidas: number;
      faturamento: number;
      preco: number;
      thumbnail: string;
    }> = [];

    for (const item of allItems) {
      const econ = resolveListingRealCostEconomics({
        precoVenda: item.preco,
        sellerSku: item.sellerSku,
        itemId: item.itemId,
        contaId: item.contaId,
        titulo: item.titulo,
        listingTypeId: item.listingTypeId,
        catalogListing: item.catalogo,
        inventoryItems,
        upsellerSkuMap,
        skuMapRelationships,
      });

      const itemIdUpper = item.itemId.toUpperCase();
      const dayVisitsMap = mergedDailyVisitsByItem.get(itemIdUpper);
      let itemVisitas = 0;
      let itemUnidades = 0;
      let itemPedidos = 0;
      let itemFaturamento = 0;

      if (dayVisitsMap && dayVisitsMap.size > 0) {
        for (const slot of dateSlots) {
          const dv = dayVisitsMap.get(slot.dateKeyBr) || 0;
          itemVisitas += dv;
          const b = dailyAcc.get(slot.dateKeyBr);
          if (b) {
            b.visitas += dv;
            b.cliques += dv;
          }
        }
      }

      if (isCustomRange) {
        const customItemOrders = customOrdersByItem.get(itemIdUpper);
        if (customItemOrders) {
          for (const [dKey, dp] of customItemOrders.entries()) {
            if (!dateSlotSet.has(dKey)) continue;
            itemUnidades += dp.unidades;
            itemPedidos += dp.pedidos;
            itemFaturamento += dp.faturamento;

            const b = dailyAcc.get(dKey);
            if (b && econ.status_custo === 'Com Custo' && econ.lucro_liquido !== null) {
              b.lucroLiquido = Number(
                (b.lucroLiquido + econ.lucro_liquido * dp.unidades).toFixed(2)
              );
            }
          }
        }
      } else {
        for (const dp of item.historicoDiario || []) {
          if (!dateSlotSet.has(dp.dateKeyBr)) continue;
          itemUnidades += dp.unidades;
          itemPedidos += dp.pedidos;
          itemFaturamento += dp.faturamento;

          const b = dailyAcc.get(dp.dateKeyBr);
          if (b && econ.status_custo === 'Com Custo' && econ.lucro_liquido !== null) {
            b.lucroLiquido = Number(
              (b.lucroLiquido + econ.lucro_liquido * dp.unidades).toFixed(2)
            );
          }
        }
      }

      if (itemUnidades > 0) {
        totalItensComVenda += 1;
        if (econ.status_custo === 'Com Custo' && econ.lucro_liquido !== null) {
          itensComCustoEVenda += 1;
          lucroLiquidoAcumulado += econ.lucro_liquido * itemUnidades;
          const unitCostVal = econ.custo_real ?? 0;
          const itemPricing = calculatePricingBreakdown({
            precoVenda: item.preco,
            meuCusto: unitCostVal,
            impostoPct: econ.impostoPct,
            comissaoPct: econ.comissaoPct,
            taxaFixa: econ.taxaFixa,
            freteEstimado: econ.freteEstimado,
          });
          custosTotaisAcumulado += (unitCostVal + itemPricing.impostoRs) * itemUnidades;
          taxasMarketplaceAcumulado +=
            (itemPricing.comissaoRs + econ.taxaFixa + econ.freteEstimado) *
            itemUnidades;
          faturamentoComCustoAcumulado += item.preco * itemUnidades;
        } else {
          itensVendidosSemCusto.push({
            itemId: item.itemId,
            sellerSku: item.sellerSku || '',
            titulo: item.titulo || item.itemId,
            unidadesVendidas: itemUnidades,
            faturamento: Number(itemFaturamento.toFixed(2)),
            preco: item.preco,
            thumbnail: item.thumbnail || '',
          });
        }
      }

      const convPct =
        itemVisitas > 0
          ? Number(((itemUnidades / itemVisitas) * 100).toFixed(2))
          : 0;

      periodItemCandidates.push({
        itemId: item.itemId,
        contaId: item.contaId,
        nomeConta: item.nomeConta,
        sellerId: item.sellerId,
        sellerSku: item.sellerSku,
        titulo: item.titulo,
        url: item.url,
        thumbnail: item.thumbnail || '',
        preco: item.preco,
        estoqueAtual: item.estoqueAtual,
        visitas: itemVisitas,
        cliques: itemVisitas,
        unidadesVendidas: itemUnidades,
        pedidosPagos: itemPedidos,
        faturamento: Number(itemFaturamento.toFixed(2)),
        taxaConversaoPct: convPct,
        custo_real: econ.custo_real,
        lucro_liquido: econ.lucro_liquido,
        margem_real: econ.margem_real,
        status_custo: econ.status_custo,
        origemDados: 'leitura_direta',
        seloOrigem: '🟢 Leitura Direta',
      });
    }

    // Fonte única e literal: pedidos reais deduplicados de GET /orders/search agrupados em America/Sao_Paulo (-03:00).
    // Dias sem pedidos reais permanecem estritamente zerados (0).
    const strictOrderSeries = buildStrictDailyOrderSeries({
      dateSlots,
      dailyTotalsByDate: mergedDailyOrdersByDate,
    });
    const serieDiaria = strictOrderSeries.rows.map((orderRow) => {
      const visitAndProfitBucket = dailyAcc.get(orderRow.dateKeyBr);
      return {
        dateKeyBr: orderRow.dateKeyBr,
        dataBr: orderRow.dataBr,
        faturamento: orderRow.faturamento,
        unidades: orderRow.unidades,
        pedidos: orderRow.pedidos,
        visitas: visitAndProfitBucket?.visitas ?? 0,
        cliques: visitAndProfitBucket?.cliques ?? 0,
        lucroLiquido: visitAndProfitBucket?.lucroLiquido ?? 0,
      };
    });
    const totalFaturamento = strictOrderSeries.totals.faturamento;
    const totalUnidades = strictOrderSeries.totals.unidades;
    const totalPedidos = strictOrderSeries.totals.pedidos;
    const ticketMedio = strictOrderSeries.totals.ticketMedio;
    const totalVisitas = serieDiaria.reduce((acc, d) => acc + d.visitas, 0);
    const taxaConversaoPct =
      totalVisitas > 0
        ? Number(((totalUnidades / totalVisitas) * 100).toFixed(2))
        : 0;

    const ativos = allItems.filter(
      (it) => String(it.status || '').trim().toLowerCase() === 'active'
    );
    const anunciosAtivos = ativos.length;
    const pctFull =
      allItems.length > 0
        ? Number(
            (
              (allItems.filter((it) => it.full).length / allItems.length) *
              100
            ).toFixed(1)
          )
        : 0;
    const pctCatalogo =
      allItems.length > 0
        ? Number(
            (
              (allItems.filter((it) => it.catalogo).length / allItems.length) *
              100
            ).toFixed(1)
          )
        : 0;

    const anuncioVencedorReal =
      selectStrictRealWinningListing(periodItemCandidates);

    const topAnunciosPeriodo = [...periodItemCandidates]
      .filter((c) => c.unidadesVendidas > 0 || c.visitas > 0)
      .sort(
        (a, b) =>
          b.unidadesVendidas - a.unidadesVendidas ||
          b.faturamento - a.faturamento ||
          b.visitas - a.visitas
      )
      .slice(0, 10);

    const primaryAccount = targetAccounts[0];
    const responsePayload = {
      ok: true,
      hasConnectedOAuth: true,
      contaId:
        targetAccounts.length === 1
          ? primaryAccount.contaId
          : reqContaId || 'todos',
      nomeConta:
        targetAccounts.length === 1
          ? primaryAccount.nomeConta || primaryAccount.contaId
          : `${targetAccounts.length} contas conectadas`,
      sellerId: targetAccounts.length === 1 ? primaryAccount.sellerId : '',
      periodo: normalizedPeriodo,
      dateFrom: effectiveDateFrom,
      dateTo: effectiveDateTo,
      origemDados: entries.some((e) => e.statusLeitura === 'cache_seguro') ? 'cache_seguro' : 'leitura_direta',
      seloOrigem: entries.some((e) => e.statusLeitura === 'cache_seguro') ? '🛡️ Cache Seguro (Anti-Zero)' : '🟢 Leitura Direta',
      status_leitura: entries.some((e) => e.statusLeitura === 'cache_seguro') ? 'cache_seguro' : 'leitura_direta',
      atualizadoEmBr: formatMsAsBrasiliaDateTime(
        (() => {
          const valid = entries
            .map((e) => e.atualizadoEmMs)
            .filter(isValidEpochTimestampMs);
          return valid.length > 0 ? Math.max(...valid) : Date.now();
        })()
      ),
      totais: {
        faturamento: totalFaturamento,
        pedidosPagos: totalPedidos,
        unidadesVendidas: totalUnidades,
        ticketMedio,
        visitas: totalVisitas,
        cliques: totalVisitas,
        taxaConversaoPct,
        lucroLiquidoReal:
          itensComCustoEVenda > 0
            ? Number(lucroLiquidoAcumulado.toFixed(2))
            : null,
        custosTotais:
          itensComCustoEVenda > 0
            ? Number(custosTotaisAcumulado.toFixed(2))
            : null,
        taxasMarketplaceTotais:
          itensComCustoEVenda > 0
            ? Number(taxasMarketplaceAcumulado.toFixed(2))
            : null,
        faturamentoComCusto: Number(faturamentoComCustoAcumulado.toFixed(2)),
        itensComCusto: itensComCustoEVenda,
        totalItensComVenda,
        itensSemCustoCount: itensVendidosSemCusto.length,
        itensVendidosSemCusto: [...itensVendidosSemCusto].sort(
          (a, b) => b.faturamento - a.faturamento || b.unidadesVendidas - a.unidadesVendidas
        ),
        anunciosAtivos,
        pctFull,
        pctCatalogo,
      },
      serieDiaria,
      anuncioVencedorReal,
      topAnunciosPeriodo,
    };
    if (isCustomRange && customCacheKey) {
      setCachedMlPayload(customCacheKey, responsePayload);
    }
    res.status(200).json(responsePayload);
  } catch (err) {
    const rawStatus = (err as { httpStatus?: number })?.httpStatus;
    const status =
      rawStatus && rawStatus >= 400 && rawStatus < 600 ? rawStatus : 503;
    res.status(status).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao calcular resumo real do período no Mercado Livre.',
      httpStatus: status,
    });
  }
}

function mapRoasSheetRowsForUser(
  rows: Array<Record<string, string>>,
  usuario: string,
  contaIdFilter?: string
) {
  const userNorm = usuario.trim().toLowerCase();
  const contaNorm = String(contaIdFilter || '').trim().toLowerCase();
  return rows
    .filter((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
      if (contaNorm && contaNorm !== 'todos') {
        const rConta = String(r.Conta_ID || '').trim().toLowerCase();
        if (rConta !== contaNorm) return false;
      }
      return Boolean(r.Item_ID || r.SKU);
    })
    .map((r) => ({
      usuario: String(r.Usuario || usuario).trim(),
      contaId: String(r.Conta_ID || '').trim(),
      itemId: String(r.Item_ID || '').trim().toUpperCase(),
      sku: String(r.SKU || '').trim(),
      titulo: String(r.Titulo || '').trim(),
      thumbnail: String(r.Thumbnail || '').trim(),
      url: String(r.URL || '').trim(),
      preco: parseNumeroBR(r.Preco, 0),
      custo_real:
        r.Custo_Real && parseNumeroBR(r.Custo_Real, 0) > 0
          ? parseNumeroBR(r.Custo_Real, 0)
          : null,
      tarifa_ml: parseNumeroBR(r.Tarifa_ML, 0),
      frete: parseNumeroBR(r.Frete, 0),
      imposto_pct: parseNumeroBR(r.Imposto_Pct, 6),
      lucro_liquido:
        r.Lucro_Liquido !== '' ? parseNumeroBR(r.Lucro_Liquido, 0) : null,
      margem_liquida_real:
        r.Margem_Liquida_Real !== ''
          ? parseNumeroBR(r.Margem_Liquida_Real, 0)
          : null,
      roas_objetivo:
        r.ROAS_Objetivo !== '' && parseNumeroBR(r.ROAS_Objetivo, 0) > 0
          ? parseNumeroBR(r.ROAS_Objetivo, 0)
          : null,
      acos_maximo:
        r.ACOS_Maximo !== '' ? parseNumeroBR(r.ACOS_Maximo, 0) : null,
      orcamento_diario_sugerido: parseNumeroBR(r.Orcamento_Diario_Sugerido, 0),
      status:
        String(r.Status || '').trim() === 'Sem Custo'
          ? ('Sem Custo' as const)
          : ('Calculado' as const),
      atualizadoEmBr: String(r.Atualizado_Em || '').trim(),
      sheetRow: Number(r.__sheetRow) || undefined,
    }));
}

async function handleGetRoasItems(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }
  const reqContaId = String(req.query.contaId || req.query.conta_id || '').trim();
  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const headers = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_ROAS_ITENS,
      HEADERS_ROAS_ITENS
    );
    const rows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ROAS_ITENS,
      headers
    );
    const items = mapRoasSheetRowsForUser(rows, user.usuario, reqContaId);
    res.status(200).json({ ok: true, items });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao carregar cálculos de ROAS salvos.',
    });
  }
}

async function handlePostRoasItem(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as Record<string, unknown>;
  const contaId = String(body.contaId || body.conta_id || 'principal').trim();
  const itemId = String(body.itemId || body.item_id || '').trim().toUpperCase();
  const sku = String(body.sku || body.sellerSku || '').trim();
  const titulo = String(body.titulo || itemId || sku).trim();
  const thumbnail = String(body.thumbnail || '').trim();
  const rawUrl = String(body.url || '').trim();
  const url = resolveMlOfficialPermalink(rawUrl, itemId);

  const preco = Math.max(0, parseNumeroBR(body.preco ?? body.precoVenda, 0));
  const custoInformado = parseNumeroBR(
    body.custoReal ?? body.custo_real ?? body.custo,
    0
  );
  const comissaoPct = Math.max(0, parseNumeroBR(body.comissaoPct ?? body.tarifaPct, 14));
  const taxaFixa = Math.max(0, parseNumeroBR(body.taxaFixa, preco > 0 && preco < 79 ? 6 : 0));
  const frete = Math.max(0, parseNumeroBR(body.frete, preco >= 79 ? 18.5 : 0));
  const impostoPct = Math.max(0, Math.min(40, parseNumeroBR(body.impostoPct, 6)));
  const faturamentoPeriodo = Math.max(0, parseNumeroBR(body.faturamentoPeriodo, 0));

  if (!itemId && !sku) {
    res.status(400).json({
      error: 'Informe Item_ID ou SKU para calcular e salvar o ROAS do item.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const [estoqueHeaders, upsellerHeaders, skuMapHeaders, roasHeaders] =
      await Promise.all([
        ensureSheetHeaderRowIncludesColumns(
          accessToken,
          spreadsheetId,
          TAB_ESTOQUE_CUSTOS,
          HEADERS_ESTOQUE_CUSTOS
        ),
        ensureSheetHeaderRowIncludesColumns(
          accessToken,
          spreadsheetId,
          TAB_MAPA_SKUS_UPSELLER,
          HEADERS_MAPA_SKUS_UPSELLER
        ),
        ensureSheetHeaderRowIncludesColumns(
          accessToken,
          spreadsheetId,
          TAB_SKU_MAP_RELATIONSHIP,
          HEADERS_SKU_MAP_RELATIONSHIP
        ),
        ensureSheetHeaderRowIncludesColumns(
          accessToken,
          spreadsheetId,
          TAB_ROAS_ITENS,
          HEADERS_ROAS_ITENS
        ),
      ]);

    const [estoqueRows, upsellerRows, skuMapRelRows, roasRows] = await Promise.all([
      readSheetTabRecords(accessToken, spreadsheetId, TAB_ESTOQUE_CUSTOS, estoqueHeaders),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_MAPA_SKUS_UPSELLER,
        upsellerHeaders
      ).catch(() => []),
      readSheetTabRecords(
        accessToken,
        spreadsheetId,
        TAB_SKU_MAP_RELATIONSHIP,
        skuMapHeaders
      ).catch(() => []),
      readSheetTabRecords(accessToken, spreadsheetId, TAB_ROAS_ITENS, roasHeaders),
    ]);

    const inventoryItems = mapInventorySheetRowsForUser(estoqueRows, user.usuario);
    const upsellerSkuMap = mapUpsellerSheetRowsForUser(upsellerRows, user.usuario);
    const skuMapRelationships = mapSkuMapRelationshipRowsForUser(
      skuMapRelRows,
      user.usuario
    );

    const econResolved = resolveListingRealCostEconomics({
      precoVenda: preco,
      sellerSku: sku,
      itemId,
      contaId,
      titulo,
      comissaoPctOverride: comissaoPct > 0 ? comissaoPct : undefined,
      impostoPctOverride: impostoPct >= 0 ? impostoPct : undefined,
      taxaFixaOverride: taxaFixa,
      freteOverride: frete,
      directCostOverride: custoInformado > 0 ? custoInformado : undefined,
      inventoryItems,
      upsellerSkuMap,
      skuMapRelationships,
    });

    const effectiveCustoReal =
      custoInformado > 0 ? custoInformado : econResolved.custo_real ?? 0;

    if (effectiveCustoReal <= 0) {
      res.status(422).json({
        ok: false,
        status: 'Sem Custo',
        error:
          'Este item não possui custo real cadastrado maior que zero. Cadastre o custo antes de calcular e salvar o ROAS.',
      });
      return;
    }

    const calc = calculateExactRoasItemMetrics({
      precoVenda: preco,
      custoReal: effectiveCustoReal,
      comissaoPct: econResolved.comissaoPct,
      taxaFixa: econResolved.taxaFixa,
      frete: econResolved.freteEstimado,
      impostoPct: econResolved.impostoPct,
      faturamentoPeriodo,
    });

    if (!calc.ok) {
      res.status(422).json({
        ok: false,
        status: 'Sem Custo',
        error: 'Custo real ou preço de venda inválido para cálculo de ROAS.',
      });
      return;
    }

    const nowBr = getBrasiliaDateParts().dateTimeBr;
    const rowValues: Array<string | number> = [
      user.usuario,
      contaId,
      itemId,
      sku || econResolved.matchedSku || '',
      titulo,
      thumbnail,
      url,
      Number(preco.toFixed(2)),
      Number(effectiveCustoReal.toFixed(2)),
      calc.tarifaMl,
      calc.frete,
      econResolved.impostoPct,
      calc.lucroLiquido ?? 0,
      calc.margemLiquidaReal ?? 0,
      calc.roasObjetivo ?? 0,
      calc.acosMaximo ?? 0,
      calc.orcamentoDiarioSugerido,
      calc.status,
      nowBr,
    ];

    const userNorm = user.usuario.trim().toLowerCase();
    const contaNorm = contaId.toLowerCase();
    const itemNorm = itemId.toUpperCase();
    const skuNorm = normalizeSkuKey(sku || econResolved.matchedSku || '');

    const existingMatch = roasRows.find((r) => {
      if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) return false;
      if (String(r.Conta_ID || '').trim().toLowerCase() !== contaNorm) return false;
      const rItem = String(r.Item_ID || '').trim().toUpperCase();
      const rSku = normalizeSkuKey(String(r.SKU || ''));
      if (itemNorm && rItem === itemNorm) return true;
      return Boolean(skuNorm && rSku === skuNorm);
    });

    if (existingMatch && Number(existingMatch.__sheetRow) >= 2) {
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_ROAS_ITENS,
        Number(existingMatch.__sheetRow),
        rowValues
      );
    } else {
      await appendSheetRows(accessToken, spreadsheetId, TAB_ROAS_ITENS, [
        rowValues,
      ]);
    }

    invalidateUserMlResponseCaches(user.usuario);
    const updatedRows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_ROAS_ITENS,
      roasHeaders,
      { bypassCache: true }
    );
    const savedItems = mapRoasSheetRowsForUser(updatedRows, user.usuario, contaId);
    const savedRecord =
      savedItems.find(
        (it) =>
          (itemNorm && it.itemId === itemNorm) ||
          (skuNorm && normalizeSkuKey(it.sku) === skuNorm)
      ) || null;

    res.status(200).json({
      ok: true,
      status: calc.status,
      item: savedRecord,
      items: savedItems,
      message: `ROAS Objetivo ${calc.roasObjetivo ? `${calc.roasObjetivo}x` : '—'} calculado e salvo para ${itemId || sku}.`,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao calcular e salvar ROAS do item.',
    });
  }
}

async function handleMlItemFullDetail(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const rawParam = String(req.params.itemId || '').trim();
  const normalizedId =
    extractMlbItemIdFromUrl(rawParam) || normalizeMlAdId(rawParam);
  if (!normalizedId) {
    res.status(400).json({
      error: 'Informe um ID de anúncio válido do Mercado Livre (ex: MLB1234567890).',
    });
    return;
  }

  const contaId = String(req.query.contaId || '').trim() || undefined;

  try {
    const detail = await fetchMlOfficialItemDetailForUser(
      user.usuario,
      normalizedId,
      contaId
    );
    if (!detail) {
      res.status(404).json({
        error:
          'Não foi possível obter os detalhes oficiais deste anúncio. Verifique se há uma conta OAuth ativa e se o ID do anúncio existe.',
      });
      return;
    }
    res.status(200).json(detail);
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao consultar detalhes completos do anúncio no Mercado Livre.',
    });
  }
}

function startMlHourlyMetricsScheduler(): void {
  if (mlHourlySchedulerStarted) return;
  mlHourlySchedulerStarted = true;

  const runCycle = async () => {
    try {
      const gAccessToken = await getGoogleAccessToken();
      const spreadsheetId = await resolveSpreadsheetId(gAccessToken);
      const contasHeaders = await ensureSheetHeaderRowIncludesColumns(
        gAccessToken,
        spreadsheetId,
        TAB_CONTAS_CONECTADAS,
        HEADERS_CONTAS_CONECTADAS
      );
      const rows = await readSheetTabRecords(
        gAccessToken,
        spreadsheetId,
        TAB_CONTAS_CONECTADAS,
        contasHeaders
      );

      const seenPairs = new Set<string>();
      for (const r of rows) {
        const modo = String(r.Modo_Conexao || '').trim().toLowerCase();
        const statusLower = String(r.Status || '').trim().toLowerCase();
        if (
          modo !== 'oauth' ||
          statusLower === 'inativo' ||
          statusLower === 'desconectado' ||
          statusLower === 'revogado'
        ) {
          continue;
        }
        const usuario = String(r.Usuario || '').trim();
        const contaId = String(r.Conta_ID || r.Seller_ID || '').trim();
        if (!usuario || !contaId) continue;

        const pairKey = buildMlMetricsCacheKey(usuario, contaId);
        if (seenPairs.has(pairKey)) continue;
        seenPairs.add(pairKey);

        await computeAndCacheMlAccountRealMetrics(usuario, contaId, true).catch(
          (err) => {
            console.warn(
              `[ML Scheduler 1h] Falha ao atualizar ranking para ${usuario}/${contaId}:`,
              err
            );
          }
        );
      }
    } catch (err) {
      console.warn('[ML Scheduler 1h] Erro no ciclo de atualização horária:', err);
    }
  };

  const timer = setInterval(() => {
    void runCycle();
  }, ML_METRICS_CACHE_TTL_MS);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }
}

async function handleGetProfitTarget(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }
  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const headers = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_CONFIG_NOTIFICACOES,
      HEADERS_CONFIG_NOTIFICACOES
    );
    const rows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONFIG_NOTIFICACOES,
      headers
    );
    const userNorm = user.usuario.trim().toLowerCase();
    const matched = rows.find(
      (r) => String(r.Usuario || '').trim().toLowerCase() === userNorm
    );
    const tipoRaw = String(matched?.Meta_Lucro_Tipo || '')
      .trim()
      .toLowerCase();
    const valorRaw = Number(parseSheetNum(matched?.Meta_Lucro_Valor, 0));
    if ((tipoRaw === 'pct' || tipoRaw === 'brl') && valorRaw > 0) {
      res.status(200).json({
        ok: true,
        meta: {
          tipo: tipoRaw as 'pct' | 'brl',
          valor: valorRaw,
          atualizadoEm:
            String(matched?.Meta_Lucro_Atualizado || '').trim() || undefined,
        },
      });
      return;
    }
    res.status(200).json({ ok: true, meta: null });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error ? err.message : 'Erro ao consultar meta de lucro.',
    });
  }
}

async function handleSetProfitTarget(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }
  const body = (req.body || {}) as { tipo?: unknown; valor?: unknown };
  const tipo = String(body.tipo || '').trim().toLowerCase();
  const valor = Number(body.valor);

  if (tipo !== 'pct' && tipo !== 'brl') {
    res
      .status(400)
      .json({ error: 'Tipo de meta inválido. Use "pct" (%) ou "brl" (R$).' });
    return;
  }
  if (!Number.isFinite(valor) || valor <= 0) {
    res.status(400).json({
      error: 'O valor da meta deve ser um número positivo maior que zero.',
    });
    return;
  }
  if (tipo === 'pct' && valor > 100) {
    res.status(400).json({
      error: 'A meta em porcentagem não pode ser maior que 100%.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const headers = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_CONFIG_NOTIFICACOES,
      HEADERS_CONFIG_NOTIFICACOES
    );
    const rows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONFIG_NOTIFICACOES,
      headers
    );
    const userNorm = user.usuario.trim().toLowerCase();
    const matched = rows.find(
      (r) => String(r.Usuario || '').trim().toLowerCase() === userNorm
    );
    const { dateTimeBr } = getBrasiliaDateParts();

    if (matched && Number(matched.__sheetRow) >= 2) {
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_CONFIG_NOTIFICACOES,
        Number(matched.__sheetRow),
        alignRecordToHeaders(headers, {
          ...matched,
          Meta_Lucro_Tipo: tipo,
          Meta_Lucro_Valor: valor,
          Meta_Lucro_Atualizado: dateTimeBr,
        })
      );
    } else {
      await appendSheetRows(
        accessToken,
        spreadsheetId,
        TAB_CONFIG_NOTIFICACOES,
        [
          alignRecordToHeaders(headers, {
            Usuario: user.usuario,
            Ativo_Geral: 'Sim',
            Alerta_Estoque_Baixo: 'Sim',
            Limite_Estoque: 5,
            Alerta_Promocao: 'Sim',
            Alerta_Venda_Pico: 'Sim',
            Limite_Venda_Hora: 5,
            Alerta_Catalogo_Full: 'Sim',
            Meta_Lucro_Tipo: tipo,
            Meta_Lucro_Valor: valor,
            Meta_Lucro_Atualizado: dateTimeBr,
          }),
        ]
      );
    }

    res.status(200).json({
      ok: true,
      meta: {
        tipo,
        valor,
        atualizadoEm: dateTimeBr,
      },
      message: `Meta de lucro de ${
        tipo === 'pct' ? `${valor}%` : formatBrl(valor)
      } configurada com sucesso!`,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error ? err.message : 'Erro ao salvar meta de lucro.',
    });
  }
}

async function handleDeleteProfitTarget(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const headers = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_CONFIG_NOTIFICACOES,
      HEADERS_CONFIG_NOTIFICACOES
    );
    const rows = await readSheetTabRecords(
      accessToken,
      spreadsheetId,
      TAB_CONFIG_NOTIFICACOES,
      headers
    );
    const userNorm = user.usuario.trim().toLowerCase();
    const matched = rows.find(
      (r) => String(r.Usuario || '').trim().toLowerCase() === userNorm
    );

    if (matched && Number(matched.__sheetRow) >= 2) {
      await updateSheetRowValues(
        accessToken,
        spreadsheetId,
        TAB_CONFIG_NOTIFICACOES,
        Number(matched.__sheetRow),
        alignRecordToHeaders(headers, {
          ...matched,
          Meta_Lucro_Tipo: '',
          Meta_Lucro_Valor: '',
          Meta_Lucro_Atualizado: '',
        })
      );
    }

    res.status(200).json({
      ok: true,
      message: 'Meta de lucro removida com sucesso.',
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error ? err.message : 'Erro ao remover meta de lucro.',
    });
  }
}

interface OperationalExpenseSheetRow {
  id: string;
  usuario: string;
  contaId: string;
  tipoGasto: string;
  valorMensal: number;
  dataCriacao: string;
  __sheetRow: number;
}

async function readUserOperationalExpenses(
  usuario: string
): Promise<OperationalExpenseSheetRow[]> {
  const accessToken = await getGoogleAccessToken();
  const spreadsheetId = await resolveSpreadsheetId(accessToken);
  const headers = await ensureSheetHeaderRowIncludesColumns(
    accessToken,
    spreadsheetId,
    TAB_GASTOS_OPERACIONAIS,
    HEADERS_GASTOS_OPERACIONAIS
  );
  const rows = await readSheetTabRecords(
    accessToken,
    spreadsheetId,
    TAB_GASTOS_OPERACIONAIS,
    headers
  );
  const userNorm = usuario.trim().toLowerCase();
  const out: OperationalExpenseSheetRow[] = [];
  for (const r of rows) {
    if (String(r.Usuario || '').trim().toLowerCase() !== userNorm) continue;
    const id = String(r.ID || '').trim();
    const tipoGasto = String(r.Tipo_Gasto || '').trim();
    const valorMensal = Number(parseSheetNum(r.Valor_Mensal, 0));
    if (!id || !tipoGasto || !Number.isFinite(valorMensal) || valorMensal <= 0) {
      continue;
    }
    out.push({
      id,
      usuario: String(r.Usuario || usuario).trim(),
      contaId: String(r.Conta_ID || 'all').trim() || 'all',
      tipoGasto,
      valorMensal: Number(valorMensal.toFixed(2)),
      dataCriacao: String(r.Data_Criacao || '').trim(),
      __sheetRow: Number(r.__sheetRow) || 0,
    });
  }
  return out;
}

function sumOperationalExpensesForAccount(
  expenses: OperationalExpenseSheetRow[],
  contaId: string
): number {
  const cNorm = contaId.trim().toLowerCase();
  const total = expenses
    .filter((exp) => {
      const eConta = exp.contaId.trim().toLowerCase();
      return (
        !cNorm ||
        cNorm === 'all' ||
        eConta === cNorm ||
        eConta === 'all' ||
        eConta === 'todos' ||
        eConta === 'geral'
      );
    })
    .reduce((acc, exp) => acc + exp.valorMensal, 0);
  return Number(total.toFixed(2));
}

async function readUserProfitTarget(
  usuario: string
): Promise<{ tipo: 'pct' | 'brl'; valor: number } | null> {
  const accessToken = await getGoogleAccessToken();
  const spreadsheetId = await resolveSpreadsheetId(accessToken);
  const headers = await ensureSheetHeaderRowIncludesColumns(
    accessToken,
    spreadsheetId,
    TAB_CONFIG_NOTIFICACOES,
    HEADERS_CONFIG_NOTIFICACOES
  );
  const rows = await readSheetTabRecords(
    accessToken,
    spreadsheetId,
    TAB_CONFIG_NOTIFICACOES,
    headers
  );
  const userNorm = usuario.trim().toLowerCase();
  const matched = rows.find(
    (r) => String(r.Usuario || '').trim().toLowerCase() === userNorm
  );
  const tipoRaw = String(matched?.Meta_Lucro_Tipo || '').trim().toLowerCase();
  const valorRaw = Number(parseSheetNum(matched?.Meta_Lucro_Valor, 0));
  if ((tipoRaw === 'pct' || tipoRaw === 'brl') && valorRaw > 0) {
    return {
      tipo: tipoRaw as 'pct' | 'brl',
      valor: valorRaw,
    };
  }
  return null;
}

async function handleGetOperationalExpenses(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const reqContaId = String(req.query.contaId || req.query.conta_id || '').trim();
  const reqContaNorm = reqContaId.toLowerCase();

  try {
    const allUserExpenses = await readUserOperationalExpenses(user.usuario);
    const filtered =
      reqContaNorm && reqContaNorm !== 'all' && reqContaNorm !== 'todos'
        ? allUserExpenses.filter((exp) => {
            const eNorm = exp.contaId.trim().toLowerCase();
            return (
              eNorm === reqContaNorm ||
              eNorm === 'all' ||
              eNorm === 'todos' ||
              eNorm === 'geral'
            );
          })
        : allUserExpenses;

    const totalMensal = Number(
      filtered.reduce((acc, exp) => acc + exp.valorMensal, 0).toFixed(2)
    );

    res.status(200).json({
      ok: true,
      contaId: reqContaId || 'all',
      totalMensal,
      gastos: filtered.map(({ __sheetRow: _row, ...rest }) => rest),
    });
  } catch (err) {
    res.status(503).json({
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao consultar gastos operacionais na planilha.',
    });
  }
}

async function handleCreateOperationalExpense(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const body = (req.body || {}) as {
    contaId?: unknown;
    conta_id?: unknown;
    Conta_ID?: unknown;
    tipoGasto?: unknown;
    tipo_gasto?: unknown;
    Tipo_Gasto?: unknown;
    valorMensal?: unknown;
    valor_mensal?: unknown;
    Valor_Mensal?: unknown;
  };

  const contaId = String(
    body.contaId ?? body.conta_id ?? body.Conta_ID ?? 'all'
  ).trim() || 'all';
  const tipoGasto = String(
    body.tipoGasto ?? body.tipo_gasto ?? body.Tipo_Gasto ?? ''
  ).trim();
  const rawValor = body.valorMensal ?? body.valor_mensal ?? body.Valor_Mensal;
  const valorMensal =
    typeof rawValor === 'number'
      ? rawValor
      : parseFlexibleNumberBr(String(rawValor ?? ''));

  if (!tipoGasto || tipoGasto.length > 120) {
    res.status(400).json({
      error: 'Informe o Tipo de Gasto (ex.: Embalagem, Sistema, Aluguel, Impostos Fixos).',
    });
    return;
  }
  if (!Number.isFinite(valorMensal) || valorMensal <= 0) {
    res.status(400).json({
      error: 'O Valor Mensal do gasto operacional deve ser um número maior que zero.',
    });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const headers = await ensureSheetHeaderRowIncludesColumns(
      accessToken,
      spreadsheetId,
      TAB_GASTOS_OPERACIONAIS,
      HEADERS_GASTOS_OPERACIONAIS
    );

    const id = `gasto_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const dataCriacao = getBrasiliaDateParts().dateTimeBr;
    const valorRound = Number(valorMensal.toFixed(2));

    await appendSheetRows(accessToken, spreadsheetId, TAB_GASTOS_OPERACIONAIS, [
      alignRecordToHeaders(headers, {
        ID: id,
        Usuario: user.usuario,
        Conta_ID: contaId,
        Tipo_Gasto: tipoGasto,
        Valor_Mensal: valorRound,
        Data_Criacao: dataCriacao,
      }),
    ]);

    invalidateUserMlResponseCaches(user.usuario);

    const updated = await readUserOperationalExpenses(user.usuario);
    const totalMensal = sumOperationalExpensesForAccount(updated, contaId);

    res.status(201).json({
      ok: true,
      gasto: {
        id,
        usuario: user.usuario,
        contaId,
        tipoGasto,
        valorMensal: valorRound,
        dataCriacao,
      },
      totalMensal,
      message: `Gasto "${tipoGasto}" (${formatBrl(valorRound)}/mês) salvo com sucesso.`,
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao salvar gasto operacional na planilha.',
    });
  }
}

async function handleDeleteOperationalExpense(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const targetId = String(req.params.id || '').trim();
  if (!targetId) {
    res.status(400).json({ error: 'ID do gasto operacional é obrigatório.' });
    return;
  }

  try {
    const accessToken = await getGoogleAccessToken();
    const spreadsheetId = await resolveSpreadsheetId(accessToken);
    const expenses = await readUserOperationalExpenses(user.usuario);
    const match = expenses.find((e) => e.id === targetId);

    if (!match || match.__sheetRow < 2) {
      res.status(404).json({
        error: 'Gasto operacional não encontrado para este usuário.',
      });
      return;
    }

    await deleteSheetRowByNumber(
      accessToken,
      spreadsheetId,
      TAB_GASTOS_OPERACIONAIS,
      match.__sheetRow
    );
    invalidateUserMlResponseCaches(user.usuario);

    const remaining = await readUserOperationalExpenses(user.usuario);
    const totalMensal = sumOperationalExpensesForAccount(remaining, match.contaId);

    res.status(200).json({
      ok: true,
      id: targetId,
      totalMensal,
      message: 'Gasto operacional removido com sucesso.',
    });
  } catch (err) {
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao excluir gasto operacional na planilha.',
    });
  }
}

async function handleMlProfitDiagnosis(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const ai = getServerGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY não configurada no servidor. Configure a chave para gerar o diagnóstico acionável via gemini-3.5-flash-lite.',
    });
    return;
  }

  const body = (req.body || {}) as {
    itemId?: unknown;
    item_id?: unknown;
    contaId?: unknown;
    conta_id?: unknown;
    precoPromocional?: unknown;
    preco_promocional?: unknown;
    promocaoNome?: unknown;
  };

  const rawItemId = String(body.itemId ?? body.item_id ?? '').trim();
  const itemId =
    extractMlbItemIdFromUrl(rawItemId) || normalizeMlAdId(rawItemId);
  if (!itemId) {
    res.status(400).json({
      error: 'Informe um itemId válido do Mercado Livre (ex.: MLB123456789).',
    });
    return;
  }

  const reqContaId = String(body.contaId ?? body.conta_id ?? '').trim();

  try {
    const [
      {
        oauthAccounts,
        targetAccounts,
        inventoryItems,
        upsellerSkuMap,
        skuMapRelationships,
      },
      userExpenses,
      profitTarget,
    ] = await Promise.all([
      resolveTargetOAuthAccountsForUser(user.usuario, reqContaId),
      readUserOperationalExpenses(user.usuario).catch(() => []),
      readUserProfitTarget(user.usuario).catch(() => null),
    ]);

    if (oauthAccounts.length === 0 || targetAccounts.length === 0) {
      res.status(400).json({
        error: 'Nenhuma conta do Mercado Livre conectada via OAuth para ler os dados reais.',
      });
      return;
    }

    let matchedItem: MlItemRealMetrics | null = null;
    let matchedContaId = '';
    let matchedContaFat30d = 0;

    for (const acc of targetAccounts) {
      const accountMetrics = await computeAndCacheMlAccountRealMetrics(
        user.usuario,
        acc.contaId,
        false
      );
      const found = accountMetrics.items.find(
        (it) => it.itemId.toUpperCase() === itemId.toUpperCase()
      );
      if (found) {
        matchedItem = found;
        matchedContaId = acc.contaId;
        matchedContaFat30d = accountMetrics.items.reduce(
          (sum, it) => sum + Math.max(0, Number(it.janelas?.d30?.faturamento) || 0),
          0
        );
        break;
      }
    }

    if (!matchedItem) {
      res.status(404).json({
        error: `Anúncio ${itemId} não encontrado nas contas OAuth conectadas deste usuário.`,
      });
      return;
    }

    // Leitura direta atualizada do item e promoções ativas no Mercado Livre
    const tokenInfo = await getValidMlOAuthTokenForAccount(
      user.usuario,
      matchedContaId
    );
    let livePrice = matchedItem.preco;
    let liveOriginalPrice = matchedItem.originalPrice || matchedItem.preco;
    let liveFreeShipping: boolean | undefined;
    let livePromoName: string | null = null;
    let livePromoPrice: number | null =
      liveOriginalPrice > livePrice && livePrice > 0 ? livePrice : null;

    if (tokenInfo?.accessToken) {
      const [liveItemResp, livePromosRes] = await Promise.all([
        fetch(`https://api.mercadolibre.com/items/${encodeURIComponent(itemId)}`, {
          headers: {
            Authorization: `Bearer ${tokenInfo.accessToken}`,
            Accept: 'application/json',
          },
        }).catch(() => null),
        fetchMlItemPromotionsRaw(tokenInfo.accessToken, itemId),
      ]);

      if (liveItemResp && liveItemResp.ok) {
        const b = (await liveItemResp.json().catch(() => null)) as Record<
          string,
          unknown
        > | null;
        if (b && Number(b.price) > 0) {
          livePrice = Number(Number(b.price).toFixed(2));
          liveOriginalPrice =
            b.original_price !== null && b.original_price !== undefined
              ? Number(Number(b.original_price).toFixed(2))
              : livePrice;
          const shipObj =
            b.shipping && typeof b.shipping === 'object'
              ? (b.shipping as Record<string, unknown>)
              : null;
          if (shipObj && typeof shipObj.free_shipping === 'boolean') {
            liveFreeShipping = shipObj.free_shipping;
          }
        }
      }

      const activePromoRaw = livePromosRes.items.find((p) => {
        const parsed = parseStrictOfficialMlPromotionEntry({
          rawPromo: p,
          itemId,
          fallbackPrice: livePrice,
          fallbackOriginalPrice: liveOriginalPrice,
        });
        return parsed?.status === 'started';
      });
      if (activePromoRaw) {
        const parsed = parseStrictOfficialMlPromotionEntry({
          rawPromo: activePromoRaw,
          itemId,
          fallbackPrice: livePrice,
          fallbackOriginalPrice: liveOriginalPrice,
        });
        if (parsed) {
          livePromoPrice = parsed.dealPrice;
          liveOriginalPrice = parsed.originalPrice || liveOriginalPrice;
          livePromoName = parsed.promocaoNome;
        }
      }
    }

    const bodyPromoPriceRaw = Number(
      body.precoPromocional ?? body.preco_promocional ?? 0
    );
    if (Number.isFinite(bodyPromoPriceRaw) && bodyPromoPriceRaw > 0) {
      livePromoPrice = Number(bodyPromoPriceRaw.toFixed(2));
      if (typeof body.promocaoNome === 'string' && body.promocaoNome.trim()) {
        livePromoName = body.promocaoNome.trim();
      }
    }

    const accountMonthlyExpenses = sumOperationalExpensesForAccount(
      userExpenses,
      matchedContaId
    );
    const expenseAlloc = calculateOperationalExpenseAllocation({
      totalGastosMensais: accountMonthlyExpenses,
      faturamentoConta30d: matchedContaFat30d,
      faturamentoItem30d: Math.max(
        0,
        Number(matchedItem.janelas?.d30?.faturamento) || 0
      ),
      unidadesItem30d: Math.max(
        0,
        Number(matchedItem.janelas?.d30?.unidades) || 0
      ),
      precoAtual: livePrice,
    });

    const basePriceForCalc =
      liveOriginalPrice > livePrice ? liveOriginalPrice : livePrice;

    const [baseOfficialFee, promoOfficialFee, baseOfficialShip, promoOfficialShip] =
      await Promise.all([
        fetchMlOfficialListingFee({
          accessToken: tokenInfo?.accessToken,
          categoryId: matchedItem.categoryId,
          listingTypeId: matchedItem.listingTypeId,
          price: basePriceForCalc,
          catalogListing: matchedItem.catalogo,
        }),
        livePromoPrice !== null && livePromoPrice > 0
          ? fetchMlOfficialListingFee({
              accessToken: tokenInfo?.accessToken,
              categoryId: matchedItem.categoryId,
              listingTypeId: matchedItem.listingTypeId,
              price: livePromoPrice,
              catalogListing: matchedItem.catalogo,
            })
          : Promise.resolve(null),
        fetchMlOfficialSellerShippingCost({
          accessToken: tokenInfo?.accessToken,
          sellerId: tokenInfo?.sellerId || matchedItem.sellerId,
          itemId: matchedItem.itemId,
          price: basePriceForCalc,
          freeShipping: liveFreeShipping,
        }),
        livePromoPrice !== null && livePromoPrice > 0
          ? fetchMlOfficialSellerShippingCost({
              accessToken: tokenInfo?.accessToken,
              sellerId: tokenInfo?.sellerId || matchedItem.sellerId,
              itemId: matchedItem.itemId,
              price: livePromoPrice,
              freeShipping: liveFreeShipping,
            })
          : Promise.resolve(null),
      ]);

    const currentEcon = resolveListingRealCostEconomics({
      precoVenda: basePriceForCalc,
      sellerSku: matchedItem.sellerSku,
      itemId: matchedItem.itemId,
      contaId: matchedContaId,
      titulo: matchedItem.titulo,
      listingTypeId: matchedItem.listingTypeId,
      catalogListing: matchedItem.catalogo,
      comissaoPctOverride:
        baseOfficialFee.source === 'listing_prices'
          ? baseOfficialFee.comissaoPct
          : undefined,
      taxaFixaOverride:
        baseOfficialFee.source === 'listing_prices'
          ? baseOfficialFee.taxaFixa
          : undefined,
      tarifaMlOverride:
        baseOfficialFee.source === 'listing_prices'
          ? baseOfficialFee.saleFeeAmount
          : undefined,
      freteOverride: baseOfficialShip.cost,
      inventoryItems,
      upsellerSkuMap,
      skuMapRelationships,
    });
    const currentProfitEval = evaluateRealProfitWithOperationalExpenses({
      precoVenda: basePriceForCalc,
      econ: currentEcon,
      gastoOperacionalUnitario: expenseAlloc.gastoUnitarioRateado,
      profitTarget,
    });

    let promoProfitEval = currentProfitEval;
    let promoEcon = currentEcon;
    if (livePromoPrice !== null && livePromoPrice > 0) {
      promoEcon = resolveListingRealCostEconomics({
        precoVenda: livePromoPrice,
        sellerSku: matchedItem.sellerSku,
        itemId: matchedItem.itemId,
        contaId: matchedContaId,
        titulo: matchedItem.titulo,
        listingTypeId: matchedItem.listingTypeId,
        catalogListing: matchedItem.catalogo,
        comissaoPctOverride:
          promoOfficialFee?.source === 'listing_prices'
            ? promoOfficialFee.comissaoPct
            : undefined,
        taxaFixaOverride:
          promoOfficialFee?.source === 'listing_prices'
            ? promoOfficialFee.taxaFixa
            : undefined,
        tarifaMlOverride:
          promoOfficialFee?.source === 'listing_prices'
            ? promoOfficialFee.saleFeeAmount
            : undefined,
        freteOverride: promoOfficialShip ? promoOfficialShip.cost : baseOfficialShip.cost,
        inventoryItems,
        upsellerSkuMap,
        skuMapRelationships,
      });
      promoProfitEval = evaluateRealProfitWithOperationalExpenses({
        precoVenda: livePromoPrice,
        econ: promoEcon,
        gastoOperacionalUnitario: expenseAlloc.gastoUnitarioRateado,
        profitTarget,
      });
    }

    const activeEcon = livePromoPrice ? promoEcon : currentEcon;
    const effectivePrice = livePromoPrice || livePrice;
    const tarifaMl = activeEcon.tarifaMl;
    const impostoValor = Number(
      (effectivePrice * (activeEcon.impostoPct / 100)).toFixed(2)
    );

    const dadosReais = {
      itemId: matchedItem.itemId,
      titulo: matchedItem.titulo,
      sellerSku: matchedItem.sellerSku,
      contaId: matchedContaId,
      precoAtual: livePrice,
      precoOriginal: liveOriginalPrice,
      precoPromocional: livePromoPrice,
      promocaoAtiva: Boolean(
        livePromoPrice !== null && livePromoPrice > 0 && liveOriginalPrice > livePromoPrice
      ),
      promocaoNome: livePromoName,
      custoUpSeller: currentEcon.custo_real,
      tarifaMl,
      frete: activeEcon.freteEstimado,
      impostoValor,
      gastoOperacionalRateado: expenseAlloc.gastoUnitarioRateado,
      lucroLiquidoAtual: currentProfitEval.lucroLiquidoReal,
      margemRealAtualPct: currentProfitEval.margemRealPct,
      lucroLiquidoPromocao: livePromoPrice ? promoProfitEval.lucroLiquidoReal : null,
      margemRealPromocaoPct: livePromoPrice ? promoProfitEval.margemRealPct : null,
      precoIdealParaMeta: currentProfitEval.precoIdeal,
      metaLucroLabel: currentProfitEval.metaLucroLabel,
      vendasReais30d: Math.max(0, Number(matchedItem.janelas?.d30?.unidades) || 0),
      visitasReais30d: Math.max(0, Number(matchedItem.janelas?.d30?.visitas) || 0),
      taxaConversao30dPct: Number(
        (Number(matchedItem.janelas?.d30?.taxaConversaoPct) || 0).toFixed(2)
      ),
      estoqueAtual: matchedItem.estoqueAtual,
    };

    const systemInstruction =
      'Você é um especialista financeiro sênior de Mercado Livre Brasil. ' +
      'Analise exclusivamente os números reais fornecidos e gere uma recomendação direta, prática e acionável para melhorar ou proteger o lucro líquido. ' +
      'Nunca invente números, tarifas ou custos que não estejam nos dados recebidos. Responda estritamente no schema JSON.';

    const promptInput =
      'Gere um diagnóstico acionável e objetivo para este anúncio real do Mercado Livre usando apenas os números abaixo:\n' +
      JSON.stringify(dadosReais, null, 2) +
      '\n\nConsidere cenários reais como: ' +
      '(1) se estiver em promoção dando prejuízo ou abaixo da meta, orientar sair da promoção e ajustar ao preço ideal; ' +
      '(2) se o frete de R$ 18,50 ou taxa fixa de R$ 6,00 estiver comprimindo a margem, avaliar kit 2x/3x para diluir frete/taxa; ' +
      '(3) se o preço atual estiver abaixo do precoIdealParaMeta, informar o preço exato sugerido; ' +
      '(4) se houver boa conversão (> 2%) e margem saudável acima da meta, recomendar escalar em Product Ads.';

    const responseFormat = {
      type: 'text' as const,
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          acaoPrincipal: {
            type: 'string',
            description: 'Ação principal direta em 1 frase curta com valor em R$ quando aplicável.',
          },
          tipoAcao: {
            type: 'string',
            enum: [
              'ajustar_preco',
              'sair_promocao',
              'criar_kit',
              'escalar_ads',
              'otimizar_conversao',
              'cadastrar_custo',
            ],
          },
          precoSugerido: {
            type: ['number', 'null'],
            description: 'Preço sugerido em reais ou null se não precisar alterar.',
          },
          diagnosticoCurto: {
            type: 'string',
            description: 'Explicação direta em até 2 frases citando os números reais do anúncio.',
          },
          passosPraticos: {
            type: 'array',
            items: { type: 'string' },
            description: '2 a 4 passos concretos e acionáveis.',
          },
          impactoEstimado: {
            type: 'string',
            description: 'Impacto financeiro objetivo esperado ao executar a ação.',
          },
        },
        required: [
          'acaoPrincipal',
          'tipoAcao',
          'precoSugerido',
          'diagnosticoCurto',
          'passosPraticos',
          'impactoEstimado',
        ],
      },
    };

    let interaction;
    let modelUsed = PRIMARY_GEMINI_MODEL;
    try {
      interaction = await ai.interactions.create({
        model: PRIMARY_GEMINI_MODEL,
        input: promptInput,
        system_instruction: systemInstruction,
        store: false,
        response_format: responseFormat,
      });
    } catch (primaryErr) {
      if (!isRetryableGeminiError(primaryErr)) {
        throw primaryErr;
      }
      await sleepMs(900);
      modelUsed = FALLBACK_GEMINI_MODEL;
      interaction = await ai.interactions.create({
        model: FALLBACK_GEMINI_MODEL,
        input: promptInput,
        system_instruction: systemInstruction,
        store: false,
        response_format: responseFormat,
      });
    }

    const rawText = (interaction.output_text || '').trim();
    const parsed = extractJsonBlockFromText(rawText) as Record<
      string,
      unknown
    > | null;

    if (!parsed || typeof parsed.acaoPrincipal !== 'string') {
      res.status(502).json({
        error: 'A resposta da IA não retornou um diagnóstico estruturado válido. Tente novamente.',
      });
      return;
    }

    const recomendacao = {
      acaoPrincipal: String(parsed.acaoPrincipal).trim(),
      tipoAcao: String(parsed.tipoAcao || 'ajustar_preco').trim(),
      precoSugerido:
        typeof parsed.precoSugerido === 'number' && Number.isFinite(parsed.precoSugerido)
          ? Number(parsed.precoSugerido.toFixed(2))
          : null,
      diagnosticoCurto: String(parsed.diagnosticoCurto || '').trim(),
      passosPraticos: Array.isArray(parsed.passosPraticos)
        ? parsed.passosPraticos
            .map((p) => String(p || '').trim())
            .filter(Boolean)
            .slice(0, 5)
        : [],
      impactoEstimado: String(parsed.impactoEstimado || '').trim(),
    };

    res.status(200).json({
      ok: true,
      origemDados: 'leitura_direta',
      modelUsed,
      itemId: matchedItem.itemId,
      dadosReais,
      recomendacao,
    });
  } catch (err) {
    res.status(502).json({
      error:
        err instanceof Error
          ? err.message
          : 'Falha ao consultar gemini-3.5-flash-lite para diagnóstico de lucro.',
    });
  }
}

async function handleMlAdsAiAnalysis(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const ai = getServerGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY não configurada no servidor. Configure a chave para gerar a análise estratégica de Ads via gemini-3.5-flash-lite.',
    });
    return;
  }

  const body = (req.body || {}) as {
    contaId?: unknown;
    periodo?: unknown;
    campaignId?: unknown;
  };
  const reqContaId = String(body.contaId || '').trim();
  const reqCampaignId = String(body.campaignId || '').trim();
  const rawPeriodo = String(body.periodo || '30d').trim().toLowerCase();
  const days = rawPeriodo === '7d' ? 7 : rawPeriodo === '14d' ? 14 : rawPeriodo === '90d' ? 90 : 30;

  try {
    const resolvedOAuth = await resolveTargetOAuthAccountsForUser(user.usuario, reqContaId);
    const oauthAccounts = resolvedOAuth.oauthAccounts;
    const targetAccounts =
      resolvedOAuth.targetAccounts.length > 0
        ? resolvedOAuth.targetAccounts
        : oauthAccounts;
    const { inventoryItems, upsellerSkuMap, skuMapRelationships } = resolvedOAuth;

    if (oauthAccounts.length === 0 || targetAccounts.length === 0) {
      res.status(400).json({
        error: 'Nenhuma conta do Mercado Livre conectada via OAuth para ler os dados reais de Ads.',
      });
      return;
    }

    const targetAcc = targetAccounts[0];
    const tokenInfo = await getValidMlOAuthTokenForAccount(user.usuario, targetAcc.contaId);
    if (!tokenInfo?.accessToken) {
      res.status(400).json({ error: 'Token OAuth inválido ou expirado para a conta selecionada.' });
      return;
    }

    const nowMs = Date.now();
    const currFromMs = nowMs - (days - 1) * 86400_000;
    const dateTo = toBrasiliaDateAndHour(nowMs).dateKeyBr;
    const dateFrom = toBrasiliaDateAndHour(currFromMs).dateKeyBr;

    const [accountMetrics, adsData] = await Promise.all([
      computeAndCacheMlAccountRealMetrics(user.usuario, targetAcc.contaId, false),
      fetchMlProductAdsForSeller({
        accessToken: tokenInfo.accessToken,
        sellerId: tokenInfo.sellerId,
        dateFrom,
        dateTo,
        includeDailySeries: false,
      }),
    ]);

    const filteredCampaigns = reqCampaignId
      ? adsData.campaigns.filter((c) => c.id === reqCampaignId)
      : adsData.campaigns;
    const filteredAdsEntryByItemId = new Map<string, (typeof adsData.adsEntries)[number]>();
    for (const entry of adsData.adsEntries) {
      if (reqCampaignId && entry.campaignId !== reqCampaignId) continue;
      filteredAdsEntryByItemId.set(entry.itemId.toUpperCase(), entry);
    }

    const consolidatedData = {
      contaId: targetAcc.contaId,
      nomeConta: targetAcc.nomeConta,
      advertiserId: adsData.advertiserId,
      periodo: `${days}d`,
      campaignIdFiltro: reqCampaignId || 'todas',
      campanhas: filteredCampaigns,
      resumoAds: {
        gastoTotalAds: filteredCampaigns.reduce((s, c) => s + c.gasto, 0),
        receitaAds: filteredCampaigns.reduce((s, c) => s + c.receita_atribuida, 0),
        cliques: filteredCampaigns.reduce((s, c) => s + c.cliques, 0),
        impressoes: filteredCampaigns.reduce((s, c) => s + c.impressoes, 0),
        vendasAds: filteredCampaigns.reduce((s, c) => s + c.unidades_ads, 0),
      },
      itensAnunciados: accountMetrics.items
        .filter((it) => {
          const upper = it.itemId.toUpperCase();
          if (reqCampaignId) return filteredAdsEntryByItemId.has(upper);
          return adsData.adsByItemId.has(upper) || (it.janelas?.d30?.faturamento || 0) > 0;
        })
        .map((it) => {
          const upper = it.itemId.toUpperCase();
          const adStats = reqCampaignId
            ? filteredAdsEntryByItemId.get(upper)
            : adsData.adsByItemId.get(upper);
          const costEcon = resolveListingRealCostEconomics({
            precoVenda: it.preco,
            sellerSku: it.sellerSku,
            itemId: it.itemId,
            contaId: targetAcc.contaId,
            titulo: it.titulo,
            listingTypeId: it.listingTypeId,
            catalogListing: it.catalogo,
            inventoryItems,
            upsellerSkuMap,
            skuMapRelationships,
          });
          return {
            itemId: it.itemId,
            titulo: it.titulo,
            sellerSku: it.sellerSku,
            preco: it.preco,
            custoUpSeller: costEcon.custo_real,
            margemReal: costEcon.margem_real,
            roasObjetivo: costEcon.roas_objetivo,
            faturamento30d: it.janelas?.d30?.faturamento || 0,
            visitas30d: it.janelas?.d30?.visitas || 0,
            unidades30d: it.janelas?.d30?.unidades || 0,
            taxaConversaoPct: it.janelas?.d30?.taxaConversaoPct || 0,
            emCampanha: Boolean(adStats),
            adInvestimento: adStats?.spend || 0,
            adReceita: adStats?.revenue || 0,
            adVendas: adStats?.units || 0,
            adRoas: adStats?.roas || null,
            adAcos: adStats?.acos || null,
          };
        }),
    };

    const systemInstruction =
      'Você é um estrategista sênior de Marketing Digital e Product Ads no Mercado Livre Brasil. ' +
      'Com base estritamente nos dados reais fornecidos da conta, gere uma análise estratégica e tática completa por anúncio. ' +
      'Para cada item analisado, classifique o tipo de campanha (Rentabilidade, Crescimento/Escala, ou Visibilidade), a ação recomendada (Escalar, Migrar de Campanha, Pausar, ou Criar Nova Campanha), ' +
      'informe o nome sugerido da campanha, o ROAS objetivo exato baseado na margem real e o orçamento diário inicial em Reais (R$). ' +
      'Nunca invente dados. Responda estritamente em JSON válido conforme o schema.';

    const promptInput =
      'Analise os dados reais de Product Ads e desempenho da conta abaixo e forneça o plano estratégico por anúncio:\n' +
      JSON.stringify(consolidatedData, null, 2);

    const responseFormat = {
      type: 'text' as const,
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          resumoEstrategico: {
            type: 'string',
            description: 'Visão executiva geral da performance de Ads e oportunidades de ganho de margem.',
          },
          recomendacoesPorItem: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                itemId: { type: 'string' },
                titulo: { type: 'string' },
                tipoCampanha: {
                  type: 'string',
                  enum: ['Rentabilidade', 'Crescimento/Escala', 'Visibilidade'],
                },
                acao: {
                  type: 'string',
                  enum: ['Escalar', 'Migrar de Campanha', 'Pausar', 'Criar Nova Campanha'],
                },
                nomeCampanhaSugerido: { type: 'string' },
                roasObjetivo: { type: 'number' },
                orcamentoDiarioInicial: { type: 'number' },
                justificativa: { type: 'string' },
              },
              required: [
                'itemId',
                'titulo',
                'tipoCampanha',
                'acao',
                'nomeCampanhaSugerido',
                'roasObjetivo',
                'orcamentoDiarioInicial',
                'justificativa',
              ],
            },
          },
        },
        required: ['resumoEstrategico', 'recomendacoesPorItem'],
      },
    };

    let interaction;
    let modelUsed = PRIMARY_GEMINI_MODEL;
    try {
      interaction = await ai.interactions.create({
        model: PRIMARY_GEMINI_MODEL,
        input: promptInput,
        system_instruction: systemInstruction,
        store: false,
        response_format: responseFormat,
      });
    } catch (primaryErr) {
      if (!isRetryableGeminiError(primaryErr)) {
        throw primaryErr;
      }
      await sleepMs(900);
      modelUsed = FALLBACK_GEMINI_MODEL;
      interaction = await ai.interactions.create({
        model: FALLBACK_GEMINI_MODEL,
        input: promptInput,
        system_instruction: systemInstruction,
        store: false,
        response_format: responseFormat,
      });
    }

    const rawText = (interaction.output_text || '').trim();
    const parsed = extractJsonBlockFromText(rawText);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray((parsed as Record<string, unknown>).recomendacoesPorItem)
    ) {
      res.status(502).json({
        error:
          'A IA não retornou recomendações válidas por anúncio. Tente executar a análise novamente.',
      });
      return;
    }

    res.status(200).json({
      ok: true,
      origemDados: 'leitura_direta',
      modelUsed,
      analise: parsed,
    });
  } catch (err) {
    res.status(502).json({
      error:
        err instanceof Error
          ? err.message
          : 'Falha ao consultar gemini-3.5-flash-lite para análise estratégica de Ads.',
    });
  }
}

interface MlOpenClaimEnriched {
  claimId: string;
  resource: string;
  resourceId: string;
  orderId: string;
  itemId: string;
  titulo: string;
  sku: string;
  thumbnail: string;
  url: string;
  precoItem: number;
  tipo: string;
  status: string;
  stage: string;
  reasonId: string;
  dateCreated: string;
}

interface MlItemBasicMeta {
  itemId: string;
  titulo: string;
  sku: string;
  thumbnail: string;
  url: string;
  preco: number;
}

async function fetchMlUserReputationRaw(
  accessToken: string,
  sellerId: string
): Promise<{
  sellerReputation: Record<string, unknown> | null;
  nickname: string;
  permalink: string;
  permissionDenied: boolean;
  httpStatus: number | null;
  errorMessage: string | null;
}> {
  const cleanSellerId = String(sellerId || '').trim();
  if (!cleanSellerId) {
    return {
      sellerReputation: null,
      nickname: '',
      permalink: '',
      permissionDenied: false,
      httpStatus: 400,
      errorMessage: 'Seller ID ausente para consultar reputação no Mercado Livre.',
    };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let resp: globalThis.Response;
    try {
      resp = await fetch(
        `https://api.mercadolibre.com/users/${encodeURIComponent(cleanSellerId)}`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/json',
          },
          signal: controller.signal,
        }
      );
    } finally {
      clearTimeout(timeout);
    }

    if (resp.status === 401 || resp.status === 403) {
      return {
        sellerReputation: null,
        nickname: '',
        permalink: '',
        permissionDenied: true,
        httpStatus: resp.status,
        errorMessage:
          'Permissão recusada (HTTP ' +
          resp.status +
          ') ao consultar reputação (/users/{seller_id}). Reconecte a conta do Mercado Livre autorizando a permissão de leitura da conta e reputação (read).',
      };
    }

    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => '');
      return {
        sellerReputation: null,
        nickname: '',
        permalink: '',
        permissionDenied: false,
        httpStatus: resp.status,
        errorMessage: `GET /users/${cleanSellerId} retornou HTTP ${resp.status}${
          errTxt ? `: ${errTxt.replace(/\s+/g, ' ').trim().slice(0, 160)}` : ''
        }`,
      };
    }

    const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
    const rep =
      data.seller_reputation && typeof data.seller_reputation === 'object'
        ? (data.seller_reputation as Record<string, unknown>)
        : null;

    return {
      sellerReputation: rep,
      nickname: String(data.nickname || '').trim(),
      permalink: String(data.permalink || '').trim(),
      permissionDenied: false,
      httpStatus: resp.status,
      errorMessage: null,
    };
  } catch (err) {
    return {
      sellerReputation: null,
      nickname: '',
      permalink: '',
      permissionDenied: false,
      httpStatus: 503,
      errorMessage: `Falha de rede ao consultar reputação (/users/${cleanSellerId}): ${
        err instanceof Error ? err.message : String(err)
      }`,
    };
  }
}

async function fetchMlOpenClaimsForSeller(params: {
  accessToken: string;
  sellerId: string;
  itemMetaById: Map<string, MlItemBasicMeta>;
}): Promise<{
  claims: MlOpenClaimEnriched[];
  totalOpened: number;
  permissionDenied: boolean;
  httpStatus: number | null;
  errorMessage: string | null;
}> {
  const { accessToken, sellerId, itemMetaById } = params;
  const cleanSellerId = String(sellerId || '').trim();
  if (!cleanSellerId) {
    return {
      claims: [],
      totalOpened: 0,
      permissionDenied: false,
      httpStatus: 400,
      errorMessage: 'Seller ID ausente para consultar reclamações no Mercado Livre.',
    };
  }

  const rawClaims: Array<Record<string, unknown>> = [];
  let totalOpened = 0;
  let offset = 0;
  const limit = 50;
  let permissionDenied = false;
  let httpStatus: number | null = null;
  let errorMessage: string | null = null;

  try {
    for (let page = 0; page < 4; page += 1) {
      const url = `https://api.mercadolibre.com/post-purchase/v1/claims/search?seller_id=${encodeURIComponent(
        cleanSellerId
      )}&status=opened&limit=${limit}&offset=${offset}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      let resp: globalThis.Response;
      try {
        resp = await fetch(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/json',
          },
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }

      if (resp.status === 401 || resp.status === 403) {
        permissionDenied = true;
        httpStatus = resp.status;
        errorMessage =
          'Permissão recusada (HTTP ' +
          resp.status +
          ') ao consultar reclamações abertas (/post-purchase/v1/claims/search). Reconecte a conta do Mercado Livre autorizando as permissões de Pós-Venda / Reclamações e Pedidos (read / claims / orders).';
        break;
      }

      if (!resp.ok) {
        httpStatus = resp.status;
        const errTxt = await resp.text().catch(() => '');
        errorMessage = `GET /post-purchase/v1/claims/search retornou HTTP ${resp.status}${
          errTxt ? `: ${errTxt.replace(/\s+/g, ' ').trim().slice(0, 160)}` : ''
        }`;
        break;
      }

      httpStatus = resp.status;
      const json = (await resp.json().catch(() => ({}))) as {
        data?: Array<Record<string, unknown>>;
        results?: Array<Record<string, unknown>>;
        paging?: { total?: number; offset?: number; limit?: number };
      };
      const pageItems = Array.isArray(json.data)
        ? json.data
        : Array.isArray(json.results)
          ? json.results
          : [];
      rawClaims.push(...pageItems);
      totalOpened = Math.max(
        rawClaims.length,
        Number(json.paging?.total) || 0
      );
      offset += limit;
      if (pageItems.length === 0 || offset >= totalOpened) {
        break;
      }
    }
  } catch (err) {
    httpStatus = httpStatus ?? 503;
    errorMessage = `Falha de rede ao consultar reclamações abertas: ${
      err instanceof Error ? err.message : String(err)
    }`;
  }

  if (rawClaims.length === 0) {
    return {
      claims: [],
      totalOpened,
      permissionDenied,
      httpStatus,
      errorMessage,
    };
  }

  // Resolve item_id a partir de resource_id / related_entities ou consultando /orders/{id} em lote limitado
  const orderItemLookup = new Map<
    string,
    { itemId: string; title: string; sku: string; price: number }
  >();
  const orderIdsToFetch = Array.from(
    new Set(
      rawClaims
        .map((c) => {
          const resource = String(c.resource || '').trim().toLowerCase();
          const resourceId = String(c.resource_id || '').trim();
          const directItemId = String(
            c.item_id || (resource === 'item' ? resourceId : '')
          ).trim();
          if (directItemId && /^ML[A-Z]\d+$/i.test(directItemId)) return '';
          if (resource === 'order' && /^\d+$/.test(resourceId)) return resourceId;
          return '';
        })
        .filter(Boolean)
    )
  ).slice(0, 25);

  for (let i = 0; i < orderIdsToFetch.length; i += 5) {
    const chunk = orderIdsToFetch.slice(i, i + 5);
    await Promise.all(
      chunk.map(async (orderId) => {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 6000);
          let oResp: globalThis.Response;
          try {
            oResp = await fetch(
              `https://api.mercadolibre.com/orders/${encodeURIComponent(orderId)}`,
              {
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                  Accept: 'application/json',
                },
                signal: controller.signal,
              }
            );
          } finally {
            clearTimeout(timeout);
          }
          if (!oResp.ok) return;
          const oJson = (await oResp.json().catch(() => ({}))) as {
            order_items?: Array<{
              item?: { id?: string; title?: string; seller_sku?: string };
              unit_price?: number;
            }>;
          };
          const first = Array.isArray(oJson.order_items) ? oJson.order_items[0] : null;
          const itemId = String(first?.item?.id || '').trim().toUpperCase();
          if (itemId) {
            orderItemLookup.set(orderId, {
              itemId,
              title: String(first?.item?.title || '').trim(),
              sku: String(first?.item?.seller_sku || '').trim(),
              price: Math.max(0, Number(first?.unit_price) || 0),
            });
          }
        } catch {
          // Segue sem interromper as demais reclamações
        }
      })
    );
  }

  // Coleta IDs MLB que ainda não estão no cache de métricas da conta para buscar título e foto reais
  const missingItemIds = Array.from(
    new Set(
      rawClaims
        .map((c) => {
          const resource = String(c.resource || '').trim().toLowerCase();
          const resourceId = String(c.resource_id || '').trim();
          const fromDirect = String(
            c.item_id || (resource === 'item' ? resourceId : '')
          )
            .trim()
            .toUpperCase();
          const fromOrder =
            resource === 'order' ? orderItemLookup.get(resourceId)?.itemId || '' : '';
          const candidate = /^ML[A-Z]\d+$/i.test(fromDirect)
            ? fromDirect
            : /^ML[A-Z]\d+$/i.test(fromOrder)
              ? fromOrder
              : '';
          return candidate && !itemMetaById.has(candidate) ? candidate : '';
        })
        .filter(Boolean)
    )
  ).slice(0, 60);

  for (let i = 0; i < missingItemIds.length; i += 20) {
    const chunk = missingItemIds.slice(i, i + 20);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      let mResp: globalThis.Response;
      try {
        mResp = await fetch(
          `https://api.mercadolibre.com/items?ids=${chunk.join(',')}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              Accept: 'application/json',
            },
            signal: controller.signal,
          }
        );
      } finally {
        clearTimeout(timeout);
      }
      if (!mResp.ok) continue;
      const mData = (await mResp.json().catch(() => [])) as Array<{
        code?: number;
        body?: Record<string, unknown>;
      }>;
      if (!Array.isArray(mData)) continue;
      for (const entry of mData) {
        if (entry.code !== 200 || !entry.body) continue;
        const b = entry.body;
        const id = String(b.id || '').trim().toUpperCase();
        if (!id) continue;
        const pics = Array.isArray(b.pictures)
          ? (b.pictures as Array<Record<string, unknown>>)
          : [];
        const thumb = String(
          pics[0]?.secure_url ||
            pics[0]?.url ||
            b.secure_thumbnail ||
            b.thumbnail ||
            ''
        ).replace(/^http:\/\//i, 'https://');
        itemMetaById.set(id, {
          itemId: id,
          titulo: String(b.title || id).trim(),
          sku: extractMlSellerSkuFromItemBody(b),
          thumbnail: thumb,
          url: resolveMlOfficialPermalink(b.permalink, id),
          preco: Number((Number(b.price) || 0).toFixed(2)),
        });
      }
    } catch {
      // Ignora falha pontual de enriquecimento de foto
    }
  }

  const enriched: MlOpenClaimEnriched[] = rawClaims.map((c) => {
    const claimId = String(c.id || '').trim();
    const resource = String(c.resource || '').trim().toLowerCase();
    const resourceId = String(c.resource_id || '').trim();
    const orderInfo = resource === 'order' ? orderItemLookup.get(resourceId) : undefined;
    const directItemId = String(
      c.item_id || (resource === 'item' ? resourceId : '')
    )
      .trim()
      .toUpperCase();
    const itemId = /^ML[A-Z]\d+$/i.test(directItemId)
      ? directItemId
      : orderInfo?.itemId || '';
    const meta = itemId ? itemMetaById.get(itemId) : undefined;
    const title = meta?.titulo || orderInfo?.title || itemId || `Recurso ${resourceId}`;
    const sku = meta?.sku || orderInfo?.sku || '';
    const thumbnail = meta?.thumbnail || '';
    const url = meta?.url || (itemId ? resolveMlOfficialPermalink('', itemId) : '');
    const precoItem = meta?.preco || orderInfo?.price || 0;

    return {
      claimId,
      resource,
      resourceId,
      orderId: resource === 'order' ? resourceId : String(c.order_id || '').trim(),
      itemId,
      titulo: title,
      sku,
      thumbnail,
      url,
      precoItem: Number(precoItem.toFixed(2)),
      tipo: String(c.type || '').trim() || 'mediations',
      status: String(c.status || 'opened').trim(),
      stage: String(c.stage || '').trim(),
      reasonId: String(c.reason_id || '').trim(),
      dateCreated: String(c.date_created || '').trim(),
    };
  });

  return {
    claims: enriched,
    totalOpened: Math.max(totalOpened, enriched.length),
    permissionDenied,
    httpStatus,
    errorMessage,
  };
}

async function handleMlReputationHealth(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const reqContaId = String(req.query.contaId || req.query.conta_id || '').trim();
  const forceRefresh = isForceRefreshRequest(req);
  const cacheKey = `${user.usuario.trim().toLowerCase()}::reputacao_saude::${reqContaId.toLowerCase() || 'todos'}`;

  if (!forceRefresh) {
    const cached = getCachedMlPayload<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.status(200).json({ ...cached, cacheHit: true });
      return;
    }
  }

  try {
    const { oauthAccounts, targetAccounts } = await resolveTargetOAuthAccountsForUser(
      user.usuario,
      reqContaId
    );

    if (oauthAccounts.length === 0) {
      res.status(200).json({
        ok: true,
        hasConnectedOAuth: false,
        origemDados: 'leitura_direta',
        seloOrigem: '🟢 Leitura Direta',
        cacheHit: false,
        atualizadoEmBr: getBrasiliaDateParts().dateTimeBr,
        contas: [],
        reclamacoesAbertas: [],
        concentracaoPorSku: [],
        avisosPermissao: [],
        resumo: {
          totalContas: 0,
          totalReclamacoesAbertas: 0,
          skusComConcentracao: 0,
          contasEmAlerta: 0,
          contasComPermissaoNegada: 0,
        },
        message: 'Nenhuma conta do Mercado Livre conectada via OAuth.',
      });
      return;
    }

    if (targetAccounts.length === 0) {
      res.status(404).json({
        error: `Conta "${reqContaId}" não encontrada nas conexões OAuth do usuário.`,
      });
      return;
    }

    const contasResultado: Array<Record<string, unknown>> = [];
    const todasReclamacoes: Array<
      MlOpenClaimEnriched & { contaId: string; nomeConta: string }
    > = [];
    const avisosPermissao: string[] = [];
    let contasEmAlerta = 0;
    let contasComPermissaoNegada = 0;

    for (const acc of targetAccounts) {
      const tokenInfo = await getValidMlOAuthTokenForAccount(user.usuario, acc.contaId);
      if (!tokenInfo?.accessToken) {
        const msg = `Token OAuth expirado ou inválido para a conta "${acc.nomeConta || acc.contaId}". Reconecte a conta do Mercado Livre.`;
        avisosPermissao.push(msg);
        contasComPermissaoNegada += 1;
        contasResultado.push({
          contaId: acc.contaId,
          nomeConta: acc.nomeConta || acc.contaId,
          sellerId: acc.sellerId || '',
          reputacao: null,
          reclamacoesAbertas: [],
          totalReclamacoesAbertas: 0,
          concentracaoPorSku: [],
          permissoes: {
            reputacaoOk: false,
            reclamacoesOk: false,
            mensagem: msg,
          },
          avisos: [msg],
        });
        continue;
      }

      const nomeConta = acc.nomeConta || tokenInfo.nickname || acc.contaId;
      const [repRaw, accountMetrics] = await Promise.all([
        fetchMlUserReputationRaw(tokenInfo.accessToken, tokenInfo.sellerId),
        computeAndCacheMlAccountRealMetrics(
          user.usuario,
          acc.contaId,
          forceRefresh
        ).catch(() => null),
      ]);

      const itemMetaById = new Map<string, MlItemBasicMeta>();
      if (accountMetrics?.items) {
        for (const it of accountMetrics.items) {
          itemMetaById.set(it.itemId.toUpperCase(), {
            itemId: it.itemId,
            titulo: it.titulo,
            sku: it.sellerSku || '',
            thumbnail: it.thumbnail || '',
            url: it.url,
            preco: it.preco,
          });
        }
      }

      const claimsRes = await fetchMlOpenClaimsForSeller({
        accessToken: tokenInfo.accessToken,
        sellerId: tokenInfo.sellerId,
        itemMetaById,
      });

      const safety = repRaw.sellerReputation
        ? computeMlReputationSafety(repRaw.sellerReputation)
        : null;
      const skuConcentration: ClaimSkuConcentrationEntry[] = aggregateClaimsBySku(
        claimsRes.claims
      );

      const accountWarnings: string[] = [];
      if (repRaw.errorMessage) accountWarnings.push(repRaw.errorMessage);
      if (claimsRes.errorMessage) accountWarnings.push(claimsRes.errorMessage);
      if (repRaw.permissionDenied || claimsRes.permissionDenied) {
        contasComPermissaoNegada += 1;
        for (const w of accountWarnings) {
          avisosPermissao.push(`[${nomeConta}] ${w}`);
        }
      }
      if (safety && (safety.overallStatus === 'critico' || safety.overallStatus === 'atencao')) {
        contasEmAlerta += 1;
      }

      for (const cl of claimsRes.claims) {
        todasReclamacoes.push({
          ...cl,
          contaId: acc.contaId,
          nomeConta,
        });
      }

      contasResultado.push({
        contaId: acc.contaId,
        nomeConta,
        sellerId: tokenInfo.sellerId,
        nickname: repRaw.nickname || tokenInfo.nickname || '',
        permalink: repRaw.permalink || '',
        reputacao: safety,
        reclamacoesAbertas: claimsRes.claims,
        totalReclamacoesAbertas: claimsRes.totalOpened,
        concentracaoPorSku: skuConcentration,
        skusComConcentracao: skuConcentration.filter((s) => s.concentrado),
        permissoes: {
          reputacaoOk: !repRaw.permissionDenied && repRaw.sellerReputation !== null,
          reclamacoesOk: !claimsRes.permissionDenied && !claimsRes.errorMessage,
          reputacaoStatusHttp: repRaw.httpStatus,
          reclamacoesStatusHttp: claimsRes.httpStatus,
        },
        avisos: accountWarnings,
      });
    }

    const globalSkuConcentration = aggregateClaimsBySku(todasReclamacoes);
    const payload = {
      ok: true,
      hasConnectedOAuth: true,
      origemDados: 'leitura_direta',
      seloOrigem: '🟢 Leitura Direta',
      cacheHit: false,
      cacheTtlMinutos: 5,
      atualizadoEmBr: getBrasiliaDateParts().dateTimeBr,
      contas: contasResultado,
      reclamacoesAbertas: todasReclamacoes,
      concentracaoPorSku: globalSkuConcentration,
      skusComConcentracao: globalSkuConcentration.filter((s) => s.concentrado),
      avisosPermissao: Array.from(new Set(avisosPermissao)),
      resumo: {
        totalContas: contasResultado.length,
        totalReclamacoesAbertas: todasReclamacoes.length,
        skusComConcentracao: globalSkuConcentration.filter((s) => s.concentrado).length,
        contasEmAlerta,
        contasComPermissaoNegada,
      },
    };

    setCachedMlPayload(cacheKey, payload);
    res.status(200).json(payload);
  } catch (err) {
    res.status(502).json({
      error:
        err instanceof Error
          ? err.message
          : 'Falha ao consultar reputação e reclamações no Mercado Livre.',
    });
  }
}

async function handleMlDailyActionQueue(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const user = req.authUser;
  if (!user) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const reqContaId = String(req.query.contaId || req.query.conta_id || '').trim();
  const forceRefresh = isForceRefreshRequest(req);
  const cacheKey = `${user.usuario.trim().toLowerCase()}::acao_diaria::${reqContaId.toLowerCase() || 'todos'}`;

  if (!forceRefresh) {
    const cached = getCachedMlPayload<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.status(200).json({ ...cached, cacheHit: true });
      return;
    }
  }

  try {
    const [
      {
        oauthAccounts,
        targetAccounts,
        inventoryItems,
        upsellerSkuMap,
        skuMapRelationships,
      },
      userExpenses,
      profitTarget,
    ] = await Promise.all([
      resolveTargetOAuthAccountsForUser(user.usuario, reqContaId),
      readUserOperationalExpenses(user.usuario).catch(() => []),
      readUserProfitTarget(user.usuario).catch(() => null),
    ]);

    if (oauthAccounts.length === 0) {
      const emptyQueue = buildDailyActionQueue({
        estancarPrejuizo: [],
        evitarRuptura: [],
        oportunidadeLucro: [],
        atencaoPosVenda: [],
      });
      res.status(200).json({
        ok: true,
        hasConnectedOAuth: false,
        origemDados: 'leitura_direta',
        seloOrigem: '🟢 Leitura Direta',
        cacheHit: false,
        atualizadoEmBr: getBrasiliaDateParts().dateTimeBr,
        metaLucro: profitTarget,
        avisosPermissao: [],
        ...emptyQueue,
        message: 'Nenhuma conta do Mercado Livre conectada via OAuth.',
      });
      return;
    }

    if (targetAccounts.length === 0) {
      res.status(404).json({
        error: `Conta "${reqContaId}" não encontrada nas conexões OAuth do usuário.`,
      });
      return;
    }

    const { hojeYYYYMMDD: dateTo, fromYYYYMMDD: dateFrom } = getBrasiliaOrderDateRange(29);
    const estancarPrejuizo: DailyActionQueueItem[] = [];
    const evitarRuptura: DailyActionQueueItem[] = [];
    const oportunidadeLucro: DailyActionQueueItem[] = [];
    const atencaoPosVenda: DailyActionQueueItem[] = [];
    const avisosPermissao: string[] = [];

    for (const acc of targetAccounts) {
      const tokenInfo = await getValidMlOAuthTokenForAccount(user.usuario, acc.contaId);
      if (!tokenInfo?.accessToken) {
        avisosPermissao.push(
          `Token OAuth expirado ou inválido para "${acc.nomeConta || acc.contaId}". Reconecte a conta do Mercado Livre.`
        );
        continue;
      }

      const { accessToken, sellerId } = tokenInfo;
      const nomeConta = acc.nomeConta || tokenInfo.nickname || acc.contaId;
      const accountMonthlyExpenses = sumOperationalExpensesForAccount(
        userExpenses,
        acc.contaId
      );

      const [accountMetrics, adsData, promoCampaignsRes] = await Promise.all([
        computeAndCacheMlAccountRealMetrics(user.usuario, acc.contaId, forceRefresh),
        fetchMlProductAdsForSeller({
          accessToken,
          sellerId,
          dateFrom,
          dateTo,
          includeDailySeries: false,
        }).catch(() => null),
        fetchMlSellerPromotionCampaigns(accessToken, sellerId).catch(() => ({
          campaigns: [],
          permissionDenied: true,
        })),
      ]);

      if (adsData?.apiWarning) {
        avisosPermissao.push(`[${nomeConta}] Ads: ${adsData.apiWarning}`);
      }
      if (promoCampaignsRes.permissionDenied) {
        avisosPermissao.push(`[${nomeConta}] ${ML_PROMOTIONS_PERMISSION_WARNING}`);
      }

      const itemMetaById = new Map<string, MlItemBasicMeta>();
      const itemByIdUpper = new Map<string, (typeof accountMetrics.items)[number]>();
      const contaFaturamento30d = accountMetrics.items.reduce(
        (sum, it) => sum + Math.max(0, Number(it.janelas?.d30?.faturamento) || 0),
        0
      );

      for (const it of accountMetrics.items) {
        const idUpper = it.itemId.toUpperCase();
        itemByIdUpper.set(idUpper, it);
        itemMetaById.set(idUpper, {
          itemId: it.itemId,
          titulo: it.titulo,
          sku: it.sellerSku || '',
          thumbnail: it.thumbnail || '',
          url: it.url,
          preco: it.preco,
        });
      }

      const claimsRes = await fetchMlOpenClaimsForSeller({
        accessToken,
        sellerId,
        itemMetaById,
      });
      if (claimsRes.errorMessage) {
        avisosPermissao.push(`[${nomeConta}] ${claimsRes.errorMessage}`);
      }

      // 1) Anúncios: Ruptura (< 7 dias) e Sem Custo com vendas ativas nos últimos 30d
      for (const it of accountMetrics.items) {
        const vendas30d = Math.max(0, Math.round(Number(it.janelas?.d30?.unidades) || 0));
        const faturamento30d = Math.max(0, Number(it.janelas?.d30?.faturamento) || 0);
        const isActive = String(it.status || '').toLowerCase() === 'active';

        const costEcon = resolveListingRealCostEconomics({
          precoVenda: it.preco,
          sellerSku: it.sellerSku,
          itemId: it.itemId,
          contaId: acc.contaId,
          titulo: it.titulo,
          listingTypeId: it.listingTypeId,
          catalogListing: it.catalogo,
          inventoryItems,
          upsellerSkuMap,
          skuMapRelationships,
        });

        // 1a) Evitar Ruptura (< 7 dias)
        if (isActive && vendas30d > 0) {
          const coverage = calculateStockCoverageStats({
            estoqueDisponivel: it.estoqueAtual,
            vendas30d,
            hasSalesData: true,
          });
          if (coverage.alertaCobertura === 'urgente' && coverage.diasCobertura !== null) {
            const diasSemEstoque = Math.max(0, 30 - coverage.diasCobertura);
            const receitaEmRiscoRs = Number(
              (coverage.giroDiarioReal * diasSemEstoque * it.preco).toFixed(2)
            );
            evitarRuptura.push({
              id: `ruptura::${acc.contaId}::${it.itemId}`,
              categoria: 'evitar_ruptura',
              categoriaLabel: 'Evitar Ruptura (< 7 dias)',
              prioridade: 2,
              contaId: acc.contaId,
              nomeConta,
              itemId: it.itemId,
              sku: it.sellerSku || '',
              titulo: it.titulo,
              thumbnail: it.thumbnail || '',
              url: it.url,
              subtipo: 'ruptura_estoque',
              impactoFinanceiroRs: receitaEmRiscoRs,
              resumoAcao: `Estoque (${it.estoqueAtual} un.) dura ${coverage.diasCobertura} dia(s) no ritmo de ${coverage.giroDiarioReal} un./dia.`,
              acaoRecomendada: `Repor ${coverage.sugestaoRecompra30d} unidade(s) para cobrir 30 dias de vendas reais.`,
              detalhes: {
                estoqueAtual: it.estoqueAtual,
                vendas30d,
                giroDiarioReal: coverage.giroDiarioReal,
                diasCobertura: coverage.diasCobertura,
                sugestaoRecompra30d: coverage.sugestaoRecompra30d,
                precoAtual: it.preco,
                faturamento30d,
              },
            });
          }
        }

        // 1b) Atenção Pós-Venda: Anúncio com vendas ativas sem custo cadastrado
        if (vendas30d > 0 && costEcon.status_custo === 'Sem Custo') {
          atencaoPosVenda.push({
            id: `sem_custo::${acc.contaId}::${it.itemId}`,
            categoria: 'atencao_pos_venda',
            categoriaLabel: 'Atenção Pós-Venda',
            prioridade: 3,
            contaId: acc.contaId,
            nomeConta,
            itemId: it.itemId,
            sku: it.sellerSku || '',
            titulo: it.titulo,
            thumbnail: it.thumbnail || '',
            url: it.url,
            subtipo: 'sem_custo_com_venda',
            impactoFinanceiroRs: Number(faturamento30d.toFixed(2)),
            resumoAcao: `${vendas30d} venda(s) em 30 dias (${formatBrl(faturamento30d)}) sem custo real do UpSeller vinculado.`,
            acaoRecomendada: 'Vincular SKU no Mapeamento de Estoque para calcular lucro líquido e margem real.',
            detalhes: {
              vendas30d,
              faturamento30d,
              precoAtual: it.preco,
              estoqueAtual: it.estoqueAtual,
            },
          });
        }
      }

      // 2) Atenção Pós-Venda: Reclamações / mediações abertas
      for (const cl of claimsRes.claims) {
        atencaoPosVenda.push({
          id: `claim::${acc.contaId}::${cl.claimId}`,
          categoria: 'atencao_pos_venda',
          categoriaLabel: 'Atenção Pós-Venda',
          prioridade: 3,
          contaId: acc.contaId,
          nomeConta,
          itemId: cl.itemId,
          sku: cl.sku,
          titulo: cl.titulo,
          thumbnail: cl.thumbnail,
          url: cl.url,
          subtipo: 'reclamacao_aberta',
          impactoFinanceiroRs: Number(Math.max(0, cl.precoItem).toFixed(2)),
          resumoAcao: `Reclamação #${cl.claimId} aberta (${cl.stage || cl.tipo}).`,
          acaoRecomendada: 'Responder o comprador imediatamente para proteger o termômetro de reputação.',
          detalhes: {
            claimId: cl.claimId,
            orderId: cl.orderId,
            stage: cl.stage,
            tipo: cl.tipo,
            reasonId: cl.reasonId,
            dateCreated: cl.dateCreated,
          },
        });
      }

      // 3) Estancar Prejuízo: Campanhas de Product Ads
      if (adsData && adsData.adsEntries.length > 0) {
        for (const adEntry of adsData.adsEntries) {
          const idUpper = adEntry.itemId.toUpperCase();
          const item = itemByIdUpper.get(idUpper);
          const itemTitle = item?.titulo || adEntry.title || idUpper;
          const itemPrice = item?.preco || (adEntry.units > 0 ? adEntry.revenue / adEntry.units : 0);
          const itemSku = item?.sellerSku || '';
          const itemThumb = item?.thumbnail || adEntry.thumbnail || '';
          const itemUrl = item?.url || resolveMlOfficialPermalink('', idUpper);
          const vendas30d = item ? Math.max(0, Number(item.janelas?.d30?.unidades) || 0) : adEntry.units;
          const fat30d = item ? Math.max(0, Number(item.janelas?.d30?.faturamento) || 0) : adEntry.revenue;

          if (adEntry.spend > 0 && adEntry.units === 0) {
            estancarPrejuizo.push({
              id: `ads_sem_venda::${acc.contaId}::${adEntry.campaignId}::${idUpper}`,
              categoria: 'estancar_prejuizo',
              categoriaLabel: 'Estancar Prejuízo',
              prioridade: 1,
              contaId: acc.contaId,
              nomeConta,
              itemId: idUpper,
              sku: itemSku,
              titulo: itemTitle,
              thumbnail: itemThumb,
              url: itemUrl,
              subtipo: 'ads_prejuizo',
              impactoFinanceiroRs: Number(adEntry.spend.toFixed(2)),
              resumoAcao: `Ads gastou ${formatBrl(adEntry.spend)} nos últimos 30 dias com 0 vendas atribuídas (${adEntry.clicks} cliques).`,
              acaoRecomendada: 'Pausar ou retirar o anúncio da campanha de Ads até revisar preço, foto ou título.',
              detalhes: {
                campaignId: adEntry.campaignId,
                campaignName: adEntry.campaignName,
                gastoAds: adEntry.spend,
                receitaAds: adEntry.revenue,
                unidadesAds: adEntry.units,
                cliques: adEntry.clicks,
                roas: adEntry.roas,
              },
            });
            continue;
          }

          if (itemPrice <= 0) continue;
          const costEcon = resolveListingRealCostEconomics({
            precoVenda: itemPrice,
            sellerSku: itemSku,
            itemId: idUpper,
            contaId: acc.contaId,
            titulo: itemTitle,
            listingTypeId: item?.listingTypeId,
            catalogListing: item?.catalogo,
            inventoryItems,
            upsellerSkuMap,
            skuMapRelationships,
          });
          if (costEcon.status_custo === 'Sem Custo') continue;

          const expenseAlloc = calculateOperationalExpenseAllocation({
            totalGastosMensais: accountMonthlyExpenses,
            faturamentoConta30d: contaFaturamento30d,
            faturamentoItem30d: fat30d,
            unidadesItem30d: vendas30d,
            precoAtual: itemPrice,
          });
          const unitAdsCost =
            adEntry.units > 0 ? adEntry.spend / adEntry.units : 0;
          const evalReal = evaluateRealProfitWithOperationalExpenses({
            precoVenda: itemPrice,
            econ: costEcon,
            gastoOperacionalUnitario: expenseAlloc.gastoUnitarioRateado + unitAdsCost,
            profitTarget,
          });

          if (
            evalReal.lucroLiquidoReal !== null &&
            (evalReal.lucroLiquidoReal < 0 || evalReal.emPrejuizo)
          ) {
            const unitsRef = Math.max(1, adEntry.units);
            const targetUnitProfit =
              profitTarget && profitTarget.valor > 0
                ? profitTarget.tipo === 'pct'
                  ? itemPrice * (profitTarget.valor / 100)
                  : profitTarget.valor
                : 0;
            const gapUnit = Math.max(
              evalReal.lucroLiquidoReal < 0 ? Math.abs(evalReal.lucroLiquidoReal) : 0,
              Math.max(0, targetUnitProfit - evalReal.lucroLiquidoReal)
            );
            const impacto = Number((gapUnit * unitsRef).toFixed(2));
            estancarPrejuizo.push({
              id: `ads_margem::${acc.contaId}::${adEntry.campaignId}::${idUpper}`,
              categoria: 'estancar_prejuizo',
              categoriaLabel: 'Estancar Prejuízo',
              prioridade: 1,
              contaId: acc.contaId,
              nomeConta,
              itemId: idUpper,
              sku: itemSku,
              titulo: itemTitle,
              thumbnail: itemThumb,
              url: itemUrl,
              subtipo: 'ads_prejuizo',
              impactoFinanceiroRs: impacto,
              resumoAcao:
                evalReal.lucroLiquidoReal < 0
                  ? `Prejuízo líquido de ${formatBrl(Math.abs(evalReal.lucroLiquidoReal))}/un. após Ads (gasto ${formatBrl(adEntry.spend)}).`
                  : `Lucro líquido após Ads (${formatBrl(evalReal.lucroLiquidoReal)}/un.) abaixo da Meta (${evalReal.metaLucroLabel}).`,
              acaoRecomendada: 'Reduzir investimento em Ads, ajustar ACOS alvo ou subir preço de venda.',
              detalhes: {
                campaignId: adEntry.campaignId,
                campaignName: adEntry.campaignName,
                gastoAds: adEntry.spend,
                receitaAds: adEntry.revenue,
                unidadesAds: adEntry.units,
                lucroUnitarioComAds: evalReal.lucroLiquidoReal,
                margemComAdsPct: evalReal.margemRealPct,
                metaLucroLabel: evalReal.metaLucroLabel,
                precoIdeal: evalReal.precoIdeal,
              },
            });
          }
        }
      }

      // 4) Promoções ativas em prejuízo/abaixo da meta + Promoções elegíveis lucrativas
      const promoEntries: Array<{
        itemId: string;
        rawPromo: Record<string, unknown>;
      }> = [];
      const activeIdsForPromo = accountMetrics.items
        .filter((it) => String(it.status || '').toLowerCase() === 'active')
        .map((it) => it.itemId.toUpperCase())
        .slice(0, 120);

      for (let i = 0; i < activeIdsForPromo.length; i += 10) {
        const chunkIds = activeIdsForPromo.slice(i, i + 10);
        const batchPromos = await Promise.all(
          chunkIds.map((id) => fetchMlItemPromotionsRaw(accessToken, id))
        );
        for (let j = 0; j < chunkIds.length; j += 1) {
          const id = chunkIds[j];
          const resP = batchPromos[j];
          if (resP.permissionDenied && !promoCampaignsRes.permissionDenied) {
            avisosPermissao.push(`[${nomeConta}] ${ML_PROMOTIONS_PERMISSION_WARNING}`);
          }
          for (const rawPromo of resP.items) {
            promoEntries.push({ itemId: id, rawPromo });
          }
        }
      }

      const seenPromoAction = new Set<string>();
      for (const { itemId, rawPromo } of promoEntries) {
        const normalizedStatus = normalizeMlPromotionStatus(rawPromo.status);
        if (!normalizedStatus) continue;
        const promoId = String(rawPromo.id || rawPromo.__campaignId || '').trim();
        const promoNome = String(
          rawPromo.name ||
            rawPromo.__campaignName ||
            rawPromo.type ||
            (normalizedStatus === 'started' ? 'Promoção Ativa' : 'Promoção Elegível')
        ).trim();
        const dedupeKey = `${acc.contaId}::${itemId}::${promoId || promoNome}`;
        if (seenPromoAction.has(dedupeKey)) continue;
        seenPromoAction.add(dedupeKey);

        const item = itemByIdUpper.get(itemId);
        if (!item) continue;
        const priced = extractMlPromotionPriceAndDiscount({
          rawPromo,
          fallbackPrice: item.preco,
          fallbackOriginalPrice: item.originalPrice,
        });
        if (priced.dealPrice <= 0) continue;

        const promoEcon = resolveListingRealCostEconomics({
          precoVenda: priced.dealPrice,
          sellerSku: item.sellerSku,
          itemId: item.itemId,
          contaId: acc.contaId,
          titulo: item.titulo,
          listingTypeId: item.listingTypeId,
          catalogListing: item.catalogo,
          inventoryItems,
          upsellerSkuMap,
          skuMapRelationships,
        });
        if (promoEcon.status_custo === 'Sem Custo') continue;

        const vendas30d = Math.max(0, Number(item.janelas?.d30?.unidades) || 0);
        const fat30d = Math.max(0, Number(item.janelas?.d30?.faturamento) || 0);
        const expenseAlloc = calculateOperationalExpenseAllocation({
          totalGastosMensais: accountMonthlyExpenses,
          faturamentoConta30d: contaFaturamento30d,
          faturamentoItem30d: fat30d,
          unidadesItem30d: vendas30d,
          precoAtual: priced.dealPrice,
        });
        const promoEval = evaluateRealProfitWithOperationalExpenses({
          precoVenda: priced.dealPrice,
          econ: promoEcon,
          gastoOperacionalUnitario: expenseAlloc.gastoUnitarioRateado,
          profitTarget,
        });
        if (promoEval.lucroLiquidoReal === null) continue;

        const unitsRef = Math.max(1, vendas30d);

        if (
          normalizedStatus === 'started' &&
          (promoEval.lucroLiquidoReal < 0 || promoEval.emPrejuizo)
        ) {
          const targetUnitProfit =
            profitTarget && profitTarget.valor > 0
              ? profitTarget.tipo === 'pct'
                ? priced.dealPrice * (profitTarget.valor / 100)
                : profitTarget.valor
              : 0;
          const gapUnit = Math.max(
            promoEval.lucroLiquidoReal < 0 ? Math.abs(promoEval.lucroLiquidoReal) : 0,
            Math.max(0, targetUnitProfit - promoEval.lucroLiquidoReal)
          );
          estancarPrejuizo.push({
            id: `promo_loss::${acc.contaId}::${item.itemId}::${promoId || promoNome}`,
            categoria: 'estancar_prejuizo',
            categoriaLabel: 'Estancar Prejuízo',
            prioridade: 1,
            contaId: acc.contaId,
            nomeConta,
            itemId: item.itemId,
            sku: item.sellerSku || '',
            titulo: item.titulo,
            thumbnail: item.thumbnail || '',
            url: item.url,
            subtipo: 'promocao_prejuizo',
            impactoFinanceiroRs: Number((gapUnit * unitsRef).toFixed(2)),
            resumoAcao:
              promoEval.lucroLiquidoReal < 0
                ? `Promoção "${promoNome}" (${formatBrl(priced.dealPrice)}) gera prejuízo de ${formatBrl(Math.abs(promoEval.lucroLiquidoReal))}/un.`
                : `Promoção "${promoNome}" (${formatBrl(priced.dealPrice)}) lucra ${formatBrl(promoEval.lucroLiquidoReal)}/un., abaixo da Meta (${promoEval.metaLucroLabel}).`,
            acaoRecomendada: 'Sair da promoção ou ajustar o preço promocional para atingir o Preço Ideal.',
            detalhes: {
              promocaoId: promoId,
              promocaoNome: promoNome,
              precoPromocional: priced.dealPrice,
              precoOriginal: priced.originalPrice,
              descontoPct: priced.descontoPct,
              lucroLiquidoReal: promoEval.lucroLiquidoReal,
              margemRealPct: promoEval.margemRealPct,
              metaLucroLabel: promoEval.metaLucroLabel,
              precoIdeal: promoEval.precoIdeal,
              vendas30d,
            },
          });
        } else if (
          normalizedStatus === 'candidate' &&
          promoEval.lucroLiquidoReal > 0 &&
          promoEval.atingeMeta
        ) {
          oportunidadeLucro.push({
            id: `promo_ok::${acc.contaId}::${item.itemId}::${promoId || promoNome}`,
            categoria: 'oportunidade_lucro',
            categoriaLabel: 'Oportunidade de Lucro (Promoção Válida)',
            prioridade: 4,
            contaId: acc.contaId,
            nomeConta,
            itemId: item.itemId,
            sku: item.sellerSku || '',
            titulo: item.titulo,
            thumbnail: item.thumbnail || '',
            url: item.url,
            subtipo: 'promocao_elegivel',
            impactoFinanceiroRs: Number(
              (promoEval.lucroLiquidoReal * unitsRef).toFixed(2)
            ),
            resumoAcao: `Promoção elegível "${promoNome}" (${formatBrl(priced.dealPrice)}, -${priced.descontoPct}%) mantém lucro de ${formatBrl(promoEval.lucroLiquidoReal)}/un. (${promoEval.margemRealPct}%).`,
            acaoRecomendada: 'Ativar promoção no painel do Mercado Livre para ganhar exposição com margem segura.',
            detalhes: {
              promocaoId: promoId,
              promocaoNome: promoNome,
              precoPromocional: priced.dealPrice,
              precoOriginal: priced.originalPrice,
              descontoPct: priced.descontoPct,
              lucroLiquidoReal: promoEval.lucroLiquidoReal,
              margemRealPct: promoEval.margemRealPct,
              metaLucroLabel: promoEval.metaLucroLabel,
              vendas30d,
            },
          });
        }
      }
    }

    const queue = buildDailyActionQueue({
      estancarPrejuizo,
      evitarRuptura,
      oportunidadeLucro,
      atencaoPosVenda,
    });

    const payload = {
      ok: true,
      hasConnectedOAuth: true,
      origemDados: 'leitura_direta',
      seloOrigem: '🟢 Leitura Direta',
      cacheHit: false,
      cacheTtlMinutos: 5,
      atualizadoEmBr: getBrasiliaDateParts().dateTimeBr,
      periodoReferencia: `${dateFrom} a ${dateTo}`,
      metaLucro: profitTarget,
      avisosPermissao: Array.from(new Set(avisosPermissao)),
      ...queue,
    };

    setCachedMlPayload(cacheKey, payload);
    res.status(200).json(payload);
  } catch (err) {
    res.status(502).json({
      error:
        err instanceof Error
          ? err.message
          : 'Falha ao montar fila diária de ações reais do Mercado Livre.',
    });
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', true);
  app.use('/api/inventory/parse-pdf', express.json({ limit: '15mb' }));
  app.use('/api/custos/importar', express.json({ limit: '15mb' }));
  app.use(
    '/api/custos/importar',
    express.raw({
      type: [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'text/csv',
        'application/octet-stream',
      ],
      limit: '15mb',
    })
  );
  app.use('/api/reports', express.json({ limit: '6mb' }));
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, country: 'BR', currency: 'BRL' });
  });

  app.post('/api/auth/login', handleLogin);
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.authUser });
  });

  app.get('/api/executive/workspace', requireAuth, handleGetWorkspace);
  app.post('/api/listings', requireAuth, handleCreateListing);
  app.put('/api/listings', requireAuth, handleUpdateListing);
  app.delete('/api/listings', requireAuth, handleDeleteListing);
  app.post('/api/listings/bulk-delete', requireAuth, handleBulkDeleteListings);
  app.post('/api/monitor/force-collect', requireAuth, handleForceCollectNow);
  app.post('/api/platform-peak', requireAuth, handlePlatformPeak);
  app.post('/api/catalogs/import', requireAuth, handleCatalogImport);
  app.delete('/api/catalogs', requireAuth, handleDeleteCatalog);
  app.post('/api/favorites', requireAuth, handleSaveFavorite);
  app.delete('/api/favorites', requireAuth, handleDeleteFavorite);
  app.post('/api/radar/search', requireAuth, handleRadarSearch);
  app.post('/api/radar/sentiment', requireAuth, handleRadarSentiment);
  app.post('/api/competitive-sweep', requireAuth, handleCompetitiveSweep);
  app.delete('/api/sweep/history', requireAuth, handleDeleteSweepHistory);
  app.post(
    '/api/competitive-sweep/collect-hourly',
    requireAuth,
    handleCollectHourlySweeps
  );
  app.post('/api/ads/analyze', requireAuth, handleAdsAnalyze);
  app.post('/api/competitors/refresh', requireAuth, handleRefreshCompetitors);
  app.put('/api/competitors/catalog-store', requireAuth, handleUpdateCatalogCompetitor);
  app.delete('/api/competitors/catalog-store', requireAuth, handleDeleteCatalogCompetitor);
  app.post('/api/category-report', requireAuth, handleCategoryReport);
  app.post('/api/ranking/intelligent', requireAuth, handleIntelligentRankingSearch);
  app.post('/api/ad-factory/generate', requireAuth, handleAdFactoryGenerate);
  app.post('/api/ad-factory/save', requireAuth, handleAdFactorySave);
  app.post('/api/ad-rescue/analyze', requireAuth, handleAdRescueAnalyze);
  app.get('/api/inventory', requireAuth, handleGetInventory);
  app.post('/api/inventory', requireAuth, handleCreateInventoryItem);
  app.post('/api/inventory/parse-pdf', requireAuth, handleParseInventoryPdf);
  app.post('/api/inventory/import', requireAuth, handleImportInventory);
  app.put('/api/inventory', requireAuth, handleUpdateInventoryItem);
  app.delete('/api/inventory/bulk', requireAuth, handleBulkDeleteInventoryItems);
  app.delete('/api/inventory', requireAuth, handleDeleteInventoryItem);
  app.get('/api/custos', requireAuthOrIntegrationToken, handleGetInventory);
  app.post('/api/custos/importar', requireAuthOrIntegrationToken, handleImportCustos);
  app.post('/api/custos/manual', requireAuthOrIntegrationToken, handleCreateManualCusto);
  app.post('/api/custos/kit', requireAuthOrIntegrationToken, handleCreateCompositeKit);
  app.get('/api/custos/mapeamento', requireAuthOrIntegrationToken, handleGetCustosMapeamento);
  app.post('/api/custos/mapear-automatico', requireAuthOrIntegrationToken, handleAutoMapCustosSku);
  app.post('/api/custos/vincular', requireAuthOrIntegrationToken, handleLinkCustoMl);
  app.post('/api/custos/desvincular', requireAuthOrIntegrationToken, handleUnlinkCustoMl);
  app.delete('/api/custos/vincular', requireAuthOrIntegrationToken, handleUnlinkCustoMl);
  app.put('/api/custos/:sku', requireAuthOrIntegrationToken, handleUpdateCustoBySku);
  app.delete('/api/custos/:id', requireAuthOrIntegrationToken, handleDeleteCustos);
  app.delete('/api/custos', requireAuthOrIntegrationToken, handleDeleteCustos);
  app.post('/api/inventory/thermometer', requireAuth, handleInventoryThermometer);
  app.post('/api/pricing/help', requireAuth, handleHelpMePrice);
  app.post('/api/trends/br', requireAuth, handleMarketTrendsBr);
  app.get('/api/consultant/history', requireAuth, handleGetConsultantHistory);
  app.post('/api/consultant/chat', requireAuth, handleConsultantChat);
  app.delete('/api/consultant/history', requireAuth, handleClearConsultantHistory);
  app.get('/api/notifications/config', requireAuth, handleGetNotificationsConfig);
  app.put('/api/notifications/config', requireAuth, handlePutNotificationsConfig);
  app.post('/api/notifications/test-webhook', requireAuth, handleTestWebhook);
  app.post('/api/notifications/mark-read', requireAuth, handleMarkNotificationsRead);
  app.post(
    '/api/reports/import-ml-performance',
    requireAuth,
    handleImportMlPerformance
  );
  app.delete(
    '/api/reports/ml-performance',
    requireAuth,
    handleClearMlPerformance
  );
  app.post('/api/reports/import-upseller-map', requireAuth, handleImportUpsellerMap);
  app.delete('/api/reports/upseller-map', requireAuth, handleClearUpsellerMap);
  app.get('/api/accounts', requireAuthOrIntegrationToken, handleGetAccounts);
  app.post('/api/accounts', requireAuth, handleCreateAccount);
  app.put('/api/accounts', requireAuth, handleUpdateAccount);
  app.delete('/api/accounts/:contaId', requireAuth, handleDeleteAccount);
  app.delete('/api/accounts', requireAuth, handleDeleteAccount);
  app.get('/api/contas-conectadas', requireAuthOrIntegrationToken, handleGetAccounts);
  app.post('/api/contas-conectadas', requireAuth, handleCreateAccount);
  app.put('/api/contas-conectadas', requireAuth, handleUpdateAccount);
  app.delete('/api/contas-conectadas/:contaId', requireAuth, handleDeleteAccount);
  app.delete('/api/contas-conectadas', requireAuth, handleDeleteAccount);
  app.get('/api/contas', requireAuthOrIntegrationToken, handleGetAccounts);
  app.post('/api/contas', requireAuth, handleCreateAccount);
  app.put('/api/contas', requireAuth, handleUpdateAccount);
  app.delete('/api/contas/:contaId', requireAuth, handleDeleteAccount);
  app.delete('/api/contas', requireAuth, handleDeleteAccount);
  app.post('/api/extensao/token', requireAuth, handleMintExtensionToken);
  app.post('/api/extensao/importar', requireIntegrationAuth, handleExtensionImport);
  app.get(
    '/api/extensao/changelog',
    requireAuthOrIntegrationToken,
    handleGetExtensionChangelog
  );
  app.get('/api/ml/oauth/start', requireAuthOrIntegrationToken, handleMlOAuthStart);
  app.get(
    ['/api/ml/oauth/callback', '/api/ml/oauth/callback/'],
    handleMlOAuthCallback
  );
  app.get(['/auth/callback', '/auth/callback/'], handleMlOAuthCallback);
  app.get(
    '/api/ml/oauth/status',
    requireAuthOrIntegrationToken,
    handleMlOAuthStatus
  );
  app.post('/api/ml/webhooks', handleMlWebhooks);
  app.post('/api/ml/sincronizar', requireAuthOrIntegrationToken, handleMlSync);
  app.get('/api/ml/sincronizar', requireAuthOrIntegrationToken, handleMlSync);
  app.post(
    '/api/ml/sincronizar-estoque',
    requireAuthOrIntegrationToken,
    handleMlDirectStockSync
  );
  app.get(
    '/api/ml/sincronizar-estoque',
    requireAuthOrIntegrationToken,
    handleMlDirectStockSync
  );
  app.get('/api/ml/anuncios', requireAuthOrIntegrationToken, handleMlListingsWithRealCost);
  app.get('/api/ml/resumo-periodo', requireAuthOrIntegrationToken, handleMlPeriodSummary);
  app.get('/api/ml/roas-item', requireAuthOrIntegrationToken, handleGetRoasItems);
  app.post('/api/ml/roas-item', requireAuthOrIntegrationToken, handlePostRoasItem);
  app.get('/api/ml/metricas-reais', requireAuthOrIntegrationToken, handleMlRealMetrics);
  app.post('/api/ml/metricas-reais/atualizar', requireAuthOrIntegrationToken, handleMlRealMetrics);
  app.get('/api/ml/anuncio-detalhe/:itemId', requireAuthOrIntegrationToken, handleMlItemFullDetail);
  app.get('/api/ml/promocoes', requireAuthOrIntegrationToken, handleMlPromotions);
  app.post('/api/ml/diagnostico-lucro', requireAuthOrIntegrationToken, handleMlProfitDiagnosis);
  app.get('/api/ml/buy-box', requireAuthOrIntegrationToken, handleMlBuyBox);
  app.get('/api/ml/ads-campanhas', requireAuthOrIntegrationToken, handleMlAdsCampaigns);
  app.post('/api/ml/ads-analise-ia', requireAuthOrIntegrationToken, handleMlAdsAiAnalysis);
  app.get('/api/ml/pico-compradores', requireAuthOrIntegrationToken, handleMlBuyerPeak);
  app.get('/api/ml/radar', requireAuthOrIntegrationToken, handleMlDirectRadar);
  app.get(
    '/api/ml/reputacao-saude',
    requireAuthOrIntegrationToken,
    handleMlReputationHealth
  );
  app.get(
    '/api/ml/acao-diaria',
    requireAuthOrIntegrationToken,
    handleMlDailyActionQueue
  );
  app.get('/api/metas/lucro', requireAuth, handleGetProfitTarget);
  app.post('/api/metas/lucro', requireAuth, handleSetProfitTarget);
  app.put('/api/metas/lucro', requireAuth, handleSetProfitTarget);
  app.delete('/api/metas/lucro', requireAuth, handleDeleteProfitTarget);
  app.get('/api/gastos', requireAuthOrIntegrationToken, handleGetOperationalExpenses);
  app.post('/api/gastos', requireAuthOrIntegrationToken, handleCreateOperationalExpense);
  app.delete('/api/gastos/:id', requireAuthOrIntegrationToken, handleDeleteOperationalExpense);

  // Garante que qualquer rota /api/* inexistente retorne JSON (nunca HTML <!doctype)
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).type('application/json').json({
      error: 'Endpoint de API não encontrado neste servidor.',
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api')) {
        res.status(404).type('application/json').json({
          error: 'Endpoint de API não encontrado neste servidor.',
        });
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).type('application/json').json({
          error: 'Build dist/index.html não encontrado.',
        });
      }
    });
  }

  // Middleware global de erro garantindo JSON nas rotas /api/*
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (req.path.startsWith('/api')) {
      res.status(500).type('application/json').json({
        error:
          err instanceof Error && err.message
            ? err.message
            : 'Erro interno ao processar requisição da API.',
      });
      return;
    }
    res.status(500).send('Erro interno do servidor.');
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`E-Commerce Mestre server running on http://0.0.0.0:${PORT}`);
    startMlHourlyMetricsScheduler();
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
