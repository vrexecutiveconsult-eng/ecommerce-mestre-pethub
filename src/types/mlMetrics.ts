export type MlMetricsPeriodKey = '24h' | '7d' | '15d' | '30d';
export type MlMetricsPeriodWindowAlias = MlMetricsPeriodKey | 'h24' | 'd7' | 'd15' | 'd30';
export type MlDashboardPeriodKey = 'hoje' | '7d' | '15d' | '30d' | 'custom';

export interface MlRealWindowStats {
  visitas: number;
  unidades: number;
  pedidos: number;
  faturamento: number;
  taxaConversaoPct: number;
}

export interface MlDailyPurchasePoint {
  dataBr: string;
  dateKeyBr: string;
  unidades: number;
  pedidos: number;
  faturamento: number;
}

export interface MlItemRealMetrics {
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
  tipoAnuncio: 'Clássico' | 'Premium';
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
  lucro_liquido_antes_gastos?: number | null;
  gastos?: number;
  gasto_operacional_rateado?: number;
  preco_ideal?: number | null;
  atinge_meta?: boolean;
  em_prejuizo?: boolean;
  status_custo?: 'Com Custo' | 'Sem Custo';
  acos_ideal?: number | null;
  roas_objetivo?: number | null;
  vendas30d?: number;
  giroDiarioReal?: number;
  diasCobertura?: number | null;
  alertaCobertura?: StockCoverageStatus;
  sugestaoRecompra30d?: number;
  tarifa_ml?: number;
  comissaoPct?: number;
  taxaFixa?: number;
  tarifaFonte?: 'listing_prices' | 'fallback';
  mappedSku?: string;
  origemDados: 'leitura_direta';
  seloOrigem: '🟢 Leitura Direta';
}

export interface MlRealMetricsResponse {
  ok: boolean;
  hasConnectedOAuth: boolean;
  origemDados: 'leitura_direta';
  seloOrigem: '🟢 Leitura Direta';
  cacheHit: boolean;
  cacheTtlMinutos: number;
  atualizadoEmBr?: string;
  proximaAtualizacaoEmBr?: string;
  periodoSelecionado: MlMetricsPeriodKey;
  resumo?: {
    totalAnuncios: number;
    h24: MlRealWindowStats;
    d7: MlRealWindowStats;
    d15: MlRealWindowStats;
    d30: MlRealWindowStats;
  };
  contas: Array<{
    contaId: string;
    nomeConta: string;
    sellerId: string;
    totalAnuncios: number;
    atualizadoEmBr: string;
    proximaAtualizacaoEmBr: string;
    cacheHit: boolean;
  }>;
  items: MlItemRealMetrics[];
  rankings: {
    maisAcessados: MlItemRealMetrics[];
    maisComprados: MlItemRealMetrics[];
    maiorConversao: MlItemRealMetrics[];
  };
  message?: string;
}

export interface MlPeriodDailySeriesPoint {
  dateKeyBr: string;
  dataBr: string;
  faturamento: number;
  unidades: number;
  pedidos: number;
  visitas: number;
  cliques: number;
  lucroLiquido: number;
}

export interface MlPeriodWinningListing {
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
}

export interface MlResumoPeriodoResponse {
  ok: boolean;
  hasConnectedOAuth: boolean;
  contaId: string;
  nomeConta: string;
  sellerId: string;
  periodo: MlDashboardPeriodKey;
  dateFrom?: string;
  dateTo?: string;
  origemDados: 'leitura_direta' | 'cache_seguro';
  seloOrigem: '🟢 Leitura Direta';
  atualizadoEmBr: string;
  totais: {
    faturamento: number;
    pedidosPagos: number;
    unidadesVendidas: number;
    ticketMedio: number;
    visitas: number;
    cliques: number;
    taxaConversaoPct: number;
    lucroLiquidoReal: number | null;
    custosTotais?: number | null;
    taxasMarketplaceTotais?: number | null;
    faturamentoComCusto?: number;
    itensComCusto: number;
    totalItensComVenda: number;
    itensSemCustoCount?: number;
    itensVendidosSemCusto?: Array<{
      itemId: string;
      sellerSku: string;
      titulo: string;
      unidadesVendidas: number;
      faturamento: number;
      preco?: number;
      thumbnail?: string;
    }>;
    anunciosAtivos: number;
    pctFull: number;
    pctCatalogo: number;
  };
  serieDiaria: MlPeriodDailySeriesPoint[];
  anuncioVencedorReal: MlPeriodWinningListing | null;
  topAnunciosPeriodo: MlPeriodWinningListing[];
  message?: string;
}

export interface MlRoasItemRecord {
  usuario: string;
  contaId: string;
  itemId: string;
  sku: string;
  titulo: string;
  thumbnail: string;
  url: string;
  preco: number;
  custo_real: number | null;
  tarifa_ml: number;
  frete: number;
  imposto_pct: number;
  lucro_liquido: number | null;
  margem_liquida_real: number | null;
  roas_objetivo: number | null;
  acos_maximo: number | null;
  orcamento_diario_sugerido: number;
  status: 'Calculado' | 'Sem Custo';
  atualizadoEmBr: string;
  sheetRow?: number;
}

export type MlPromotionCanonicalStatus =
  | 'started'
  | 'candidate'
  | 'pending'
  | 'paused'
  | 'finished'
  | 'cancelled'
  | 'unavailable'
  | 'unknown';

export type MlPromotionStatusCategory =
  | 'ativa'
  | 'elegivel'
  | 'futura'
  | 'pausada'
  | 'encerrada'
  | 'cancelada'
  | 'indisponivel'
  | 'desconhecido';

export type MlPromotionModalityCode =
  | 'LIGHTNING'
  | 'SMART_LIGHTNING'
  | 'DEAL'
  | 'DOD'
  | 'PRICE_DISCOUNT'
  | 'MARKETPLACE_CAMPAIGN'
  | 'SELLER_CAMPAIGN'
  | 'SMART'
  | 'PRE_NEGOTIATED'
  | 'VOLUME'
  | 'SELLER_COUPON_CAMPAIGN'
  | 'PRICE_MATCHING'
  | 'PRICE_MATCHING_MELI_ALL'
  | 'UNHEALTHY_STOCK'
  | 'UNKNOWN';

export interface MlNetProceedsDetails {
  amount: number | null;
  currencyId: string | null;
  sellingFee: number | null;
  shippingFee: number | null;
  sourceFormat: 'number' | 'object';
}

export type MlValueOrigin =
  | 'valor_oficial_api'
  | 'valor_calculado_radar'
  | 'indisponivel';

export type MlSellerShippingClassification =
  | 'custo_operacional_vendedor'
  | 'beneficio_frete_gratis'
  | 'cotacao_estimada'
  | 'pago_pelo_comprador'
  | 'indisponivel';

export interface MlPromotionsQueryError {
  endpoint: string;
  itemId?: string;
  campaignId?: string;
  httpStatus?: number | null;
  errorType:
    | 'http_400'
    | 'http_401'
    | 'http_403'
    | 'http_404'
    | 'http_429'
    | 'http_5xx'
    | 'timeout'
    | 'network_error'
    | 'invalid_json'
    | 'incomplete_response'
    | 'token_expired'
    | 'schema_mismatch';
  message: string;
  occurredAtIso: string;
}

export interface MlPromotionsCoverageSummary {
  totalCampanhasEncontradas: number;
  totalCampanhasConsultadas: number;
  totalCampanhasNaoConsultadas?: number;
  totalAnunciosAtivos: number;
  totalAnunciosConsultados: number;
  totalAnunciosProcessados?: number;
  totalAnunciosPendentes?: number;
  totalAnunciosComFalhaListingPrices?: number;
  totalPaginasConsultadas: number;
  coberturaIncompleta: boolean;
  motivosIncompletude: string[];
  anunciosComErro: number;
  errosConsulta: MlPromotionsQueryError[];
  totalRegistrosNaoAtivos: number;
  totalModalidadesNaoMapeadas: number;
}

export interface MlPromocaoRealItem {
  contaId: string;
  nomeConta: string;
  sellerId: string;
  itemId: string;
  titulo: string;
  title?: string;
  sellerSku: string;
  SELLER_SKU?: string;
  url: string;
  permalink?: string;
  thumbnail: string;
  promocaoId: string;
  promocaoIdOrigem?: 'api_ml' | 'interno' | 'ausente';
  promocaoNome: string;
  nomeInformadoPelaApi?: boolean;
  promocaoTipo: string;
  modalidadeCodigo?: MlPromotionModalityCode;
  modalidadeLabel?: string;
  isModalidadeDesconhecida?: boolean;
  modalidadeCoFunded?: boolean;
  modalidadeMeliFullFunded?: boolean;
  modalidadeFullLiquidation?: boolean;
  status: MlPromotionCanonicalStatus;
  rawStatus?: string;
  statusCategoria?: MlPromotionStatusCategory;
  statusLabel:
    | 'Ativa'
    | 'Elegível'
    | 'Futura'
    | 'Pausada'
    | 'Encerrada'
    | 'Cancelada'
    | 'Indisponível'
    | 'Desconhecido';
  dataInicio?: string | null;
  dataFim?: string | null;
  original_price: number | null;
  originalPriceSource?: 'api_promotion' | 'api_offer' | null;
  deal_price: number;
  desconto_pct: number | null;
  descontoSource?: 'api_offer' | 'calculado_radar' | 'indisponivel';
  preco_atual: number;
  precoMin?: number;
  precoMax?: number;
  precoSugerido?: number | null;
  hasSuggestedPrice?: boolean;
  suggestedPriceSource?:
    | 'suggested_discounted_price'
    | 'offer_suggested_discounted_price'
    | 'offer_new_price'
    | null;
  lucroMin?: number | null;
  lucroMax?: number | null;
  margemMin?: number | null;
  margemMax?: number | null;
  hasOfficialRange?: boolean;
  tarifa_ml: number;
  frete: number;
  imposto_valor: number;
  impostoPct?: number;
  custo_real: number | null;
  gastos?: number;
  gasto_operacional_rateado?: number;
  lucro_liquido: number | null;
  lucro_liquido_antes_gastos?: number | null;
  margem_real: number | null;
  lucro_preco_atual: number | null;
  margem_preco_atual: number | null;
  preco_ideal?: number | null;
  atinge_meta?: boolean;
  em_prejuizo?: boolean;
  meta_lucro_label?: string | null;
  listingTypeId?: string;
  listingTypeLabel?: string;
  categoryId?: string;
  catalogProductId?: string;
  mappedSku?: string;
  comissaoPct?: number;
  taxaFixa?: number;
  officialSaleFeeAmount?: number | null;
  officialGrossAmount?: number | null;
  officialFixedFee?: number | null;
  officialPercentageFee?: number | null;
  officialFinancingAddOnFee?: number | null;
  missingFeeParams?: string[];
  tarifaFonte?:
    | 'promotion_net_proceeds'
    | 'order_sale_fee'
    | 'user_listing_prices'
    | 'listing_prices'
    | 'fallback';
  tarifaOrigem?: MlValueOrigin;
  freteOrigem?: MlValueOrigin;
  voceRecebeMlOrigem?: MlValueOrigin;
  tarifaIndisponivel?: boolean;
  freteIndisponivel?: boolean;
  voceRecebeMl?: number | null;
  netProceeds?: number | null;
  netProceedsDetails?: MlNetProceedsDetails | null;
  reducaoTarifaMl?: number | null;
  reducaoTarifaOrigem?: MlValueOrigin;
  reducaoTarifaIndisponivelMotivo?: string | null;
  feeDiscount?: number | null;
  meliPercentage?: number | null;
  sellerPercentage?: number | null;
  logisticType?: string;
  shippingMode?: string;
  billableWeight?: number | null;
  freteFonte?: 'shipping_options_free' | 'buyer_pays' | 'unavailable';
  freteEndpointSource?: 'users_shipping_options_free' | 'items_shipping_options_quote' | 'none';
  freteClassificacao?: MlSellerShippingClassification;
  freteListCost?: number | null;
  freteBuyerCost?: number | null;
  freteDiscountAmount?: number | null;
  freteCotacaoEstimada?: boolean;
  freteMotivo?: string | null;
  freeShipping?: boolean;
  fonte_promocao?: 'seller_promotions' | 'vitrine_original_price';
  status_custo: 'Com Custo' | 'Sem Custo';
  classificacao: 'lucrativa' | 'prejuizo' | 'sem_custo';
  dataConsultaIso?: string;
  rawPayloadSnapshot?: Record<string, unknown>;
}

export interface MlGroupedPromotionItem {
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
  listingTypeId?: string;
  listingTypeLabel?: string;
  categoryId?: string;
  catalogProductId?: string;
  mappedSku?: string;
  statusPrincipal: MlPromotionCanonicalStatus;
  statusPrincipalLabel: '✅ Você já ativou' | '🔥 Promoção Válida - Ativar';
  hasActiveCampaign: boolean;
  hasEligibleCampaign: boolean;
  campanhaPrincipal: MlPromocaoRealItem;
  opcoesCampanha: MlPromocaoRealItem[];
  totalCampanhas: number;
  melhorLucroLiquido: number | null;
}

export type MlListingModalityKey = 'classic' | 'premium' | 'other';

export interface MlModalityVariantEntry<T> {
  modality: MlListingModalityKey;
  modalityLabel: string;
  itemId: string;
  listingTypeId: string;
  data: T;
}

export interface MlProductModalityGroup<T> {
  groupKey: string;
  productTitle: string;
  thumbnail: string;
  mappedSku: string;
  catalogProductId: string;
  contaId: string;
  nomeConta: string;
  variants: MlModalityVariantEntry<T>[];
}

export interface MlPromocoesResponse {
  ok: boolean;
  hasConnectedOAuth: boolean;
  origemDados: 'leitura_direta';
  seloOrigem: '🟢 Leitura Direta';
  cacheHit: boolean;
  cacheTtlMinutos: number;
  atualizadoEmBr?: string;
  dataConsultaIso?: string;
  cacheExpiresAtIso?: string;
  dadosDesatualizados?: boolean;
  isStale?: boolean;
  avisoErroAtualizacao?: string | null;
  consultaStatus?: 'ok' | 'parcial' | 'erro' | 'desatualizado' | 'sem_conexao';
  gastosMensaisTotais?: number;
  metaLucro?: { tipo: 'pct' | 'brl'; valor: number } | null;
  campanhasUsuario: Array<{
    contaId: string;
    nomeConta: string;
    sellerId: string;
    id: string;
    nome: string | null;
    nomeInformadoPelaApi?: boolean;
    tipo: string;
    status: string;
    dataInicio: string;
    dataFim: string;
  }>;
  promocoes: MlPromocaoRealItem[];
  promocoesNaoAtivas?: Array<{
    contaId: string;
    itemId: string;
    promocaoId: string;
    promocaoNome: string | null;
    promocaoTipo: string;
    status: MlPromotionCanonicalStatus;
    rawStatus: string;
    statusCategoria: MlPromotionStatusCategory;
    dataInicio: string | null;
    dataFim: string | null;
    isModalidadeDesconhecida: boolean;
    rawPayloadSnapshot?: Record<string, unknown>;
  }>;
  modalidadesNaoMapeadas?: Array<{
    contaId: string;
    itemId: string;
    promocaoId: string;
    rawType: string;
    rawStatus: string;
    rawPayloadSnapshot: Record<string, unknown>;
  }>;
  promocoesAgrupadas?: MlGroupedPromotionItem[];
  cobertura?: MlPromotionsCoverageSummary;
  resumo: {
    totalAnunciosUnicos?: number;
    totalPromocoes?: number;
    totalAtivas: number;
    totalElegiveis: number;
    totalSemCusto: number;
    totalLucroPositivo: number;
    totalPrejuizo?: number;
    totalEmPrejuizoOuAbaixoMeta?: number;
    totalNaoAtivas?: number;
    totalModalidadesNaoMapeadas?: number;
  };
  aviso_permissao?: string | null;
  permissionError?: boolean;
  message?: string;
}

export interface OperationalExpenseRecord {
  id: string;
  usuario: string;
  contaId: string;
  tipoGasto: string;
  valorMensal: number;
  dataCriacao: string;
}

export interface OperationalExpensesResponse {
  ok: boolean;
  contaId: string;
  totalMensal: number;
  gastos: OperationalExpenseRecord[];
  message?: string;
  error?: string;
}

export interface MlProfitDiagnosisRecommendation {
  acaoPrincipal: string;
  tipoAcao:
    | 'ajustar_preco'
    | 'sair_promocao'
    | 'criar_kit'
    | 'escalar_ads'
    | 'otimizar_conversao'
    | 'cadastrar_custo';
  precoSugerido: number | null;
  diagnosticoCurto: string;
  passosPraticos: string[];
  impactoEstimado: string;
}

export interface MlProfitDiagnosisResponse {
  ok: boolean;
  origemDados: 'leitura_direta';
  modelUsed: string;
  itemId: string;
  dadosReais: {
    itemId: string;
    titulo: string;
    sellerSku: string;
    contaId: string;
    precoAtual: number;
    precoOriginal: number;
    precoPromocional: number | null;
    promocaoAtiva: boolean;
    promocaoNome: string | null;
    custoUpSeller: number | null;
    tarifaMl: number;
    frete: number;
    impostoValor: number;
    gastoOperacionalRateado: number;
    lucroLiquidoAtual: number | null;
    margemRealAtualPct: number | null;
    lucroLiquidoPromocao: number | null;
    margemRealPromocaoPct: number | null;
    precoIdealParaMeta: number | null;
    metaLucroLabel: string;
    vendasReais30d: number;
    visitasReais30d: number;
    taxaConversao30dPct: number;
    estoqueAtual: number;
  };
  recomendacao: MlProfitDiagnosisRecommendation;
  error?: string;
}

export type MlAdsPeriodKey = '7d' | '14d' | '30d' | '90d';

export interface MlAdsCampaignDetail {
  id: string;
  nome: string;
  name?: string;
  status: string;
  orcamento_diario: number;
  budget?: number;
  roas_objetivo_atual: number | null;
  roas_target?: number | null;
  gasto: number;
  cost?: number;
  cliques: number;
  clicks?: number;
  impressoes: number;
  prints?: number;
  receita_atribuida: number;
  total_amount?: number;
  unidades_ads: number;
  units_quantity?: number;
  roas_real: number | null;
  roas?: number | null;
  acos_real: number | null;
  acos?: number | null;
  ctr: number | null;
  cpc: number | null;
  cvr?: number | null;
  advertiser_id?: string;
  link_painel_ads: string;
  contaId?: string;
  nomeConta?: string;
  sellerId?: string;
}

export interface MlAdsCampanhaItemPerformance {
  itemId: string;
  contaId: string;
  nomeConta: string;
  titulo: string;
  sellerSku: string;
  thumbnail: string;
  url: string;
  preco: number;
  campaignId: string;
  campaignName: string;
  investimento: number;
  cliques: number;
  impressoes: number;
  vendas: number;
  receitaAds: number;
  faturamentoTotalItem: number;
  roasReal: number | null;
  acosReal: number | null;
  tacosReal: number | null;
  ctr: number | null;
  cvr: number | null;
  cpc: number | null;
  cpa: number | null;
  ticketMedio: number | null;
  margemReal: number | null;
  roasObjetivo: number | null;
  acosMaximo: number | null;
  custoUnitario: number | null;
  custoTotal: number | null;
  tarifasFreteTotal: number | null;
  impostosTotal: number | null;
  lucroLiquidoAds: number | null;
  investimentoAnterior?: number;
  receitaAdsAnterior?: number;
  vendasAnterior?: number;
  acosAnterior?: number | null;
  status_custo: 'Com Custo' | 'Sem Custo';
  decisao: 'Escalar' | 'Migrar de Campanha' | 'Retirar da Campanha';
  motivoDecisao: string;
}

export interface MlAdsDailyPoint {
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

export interface MlAdsPeriodAggregateMetrics {
  investido: number;
  receitaAds: number;
  roas: number | null;
  acos: number | null;
  tacos: number | null;
  vendasAds: number;
  cliques: number;
  impressoes: number;
  faturamentoTotalConta: number;
  ctr: number | null;
  cvr: number | null;
  cpc: number | null;
  cpa: number | null;
  ticketMedioAds: number | null;
  participacaoAdsPct: number | null;
}

export interface MlAdsExecutiveComparison {
  atual: MlAdsPeriodAggregateMetrics;
  anterior: MlAdsPeriodAggregateMetrics;
  variacaoPct: {
    investido: number | null;
    receitaAds: number | null;
    roas: number | null;
    acos: number | null;
    tacos: number | null;
    vendasAds: number | null;
    ctr: number | null;
    cvr: number | null;
    cpc: number | null;
    cpa: number | null;
    ticketMedioAds: number | null;
    participacaoAdsPct: number | null;
  };
}

export interface MlAdsRoiRealBreakdown {
  receitaAnalisada: number;
  receitaTotalAds: number;
  investimentoTotalAds: number;
  investimentoItensComCusto: number;
  custosUpSeller: number;
  impostos: number;
  tarifasFreteMl: number;
  lucroLiquidoReal: number;
  retornoPorRealInvestido: number | null;
  itensComCustoCount: number;
  itensSemCustoCount: number;
  coberturaCustoPct: number;
}

export interface MlAdsCampanhasResponse {
  ok: boolean;
  hasConnectedOAuth: boolean;
  origemDados: 'leitura_direta';
  seloOrigem: '🟢 Leitura Direta';
  cacheHit: boolean;
  cacheTtlMinutos: number;
  periodo?: string;
  dateFrom?: string;
  dateTo?: string;
  prevDateFrom?: string;
  prevDateTo?: string;
  atualizadoEmBr?: string;
  linkPainelAds?: string;
  campanhas: MlAdsCampaignDetail[];
  adsItems?: MlAdsCampanhaItemPerformance[];
  serieDiaria?: MlAdsDailyPoint[];
  resumoExecutivo?: MlAdsExecutiveComparison;
  roiReal?: MlAdsRoiRealBreakdown;
  sugestoesCampanhas: Array<Record<string, unknown>>;
  novaCampanhaSugerida?: {
    nomeSugerido: string;
    roasObjetivo: number | null;
    orcamentoDiario: number;
    linkPainelAds: string;
    motivo: string;
    anunciosRecomendados: Array<{
      itemId: string;
      titulo: string;
      sellerSku: string;
      thumbnail: string;
      preco: number;
      margemReal: number;
      roasObjetivo: number;
      orcamentoSugerido: number;
    }>;
  } | null;
  totais: {
    gastoTotalAds: number;
    cliquesTotais: number;
    impressoesTotais: number;
    receitaAtribuidaAds: number;
    faturamentoTotalConta: number;
    vendasAdsTotais?: number;
    roasRealGeral: number | null;
    acosRealGeral: number | null;
    tacosPct: number | null;
  };
  warnings?: string[];
  aviso_permissao?: string | null;
  message?: string;
}

export interface MlBuyerPeakResponse {
  ok: boolean;
  hasConnectedOAuth: boolean;
  origemDados: 'leitura_direta';
  seloOrigem: '🟢 Leitura Direta';
  cacheHit: boolean;
  cacheTtlMinutos: number;
  periodo?: string;
  atualizadoEmBr?: string;
  totalPedidosPagos: number;
  totalUnidades: number;
  faturamentoTotal: number;
  horarioPico: string;
  diaPico: string;
  porHora: Array<{
    horaIndex: number;
    hora: string;
    pedidos: number;
    unidades: number;
    faturamento: number;
    participacaoPct: number;
  }>;
  porDiaSemana: Array<{
    diaIndex: number;
    diaSemana: string;
    pedidos: number;
    unidades: number;
    faturamento: number;
    participacaoPct: number;
  }>;
  message?: string;
}

export interface MlTechAttributeEntry {
  id: string;
  name: string;
  valueName: string;
  required: boolean;
  catalogRequired: boolean;
}

export interface MlMissingAttributeEntry {
  id: string;
  name: string;
  required: boolean;
  catalogRequired: boolean;
  valueType: string;
}

export interface MlOfficialItemDetailPayload {
  ok: boolean;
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
  categoryName?: string;
  categoryPath?: string;
  listingTypeId: string;
  tipoAnuncio: 'Clássico' | 'Premium';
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

export function extractMlbIdFromText(raw: string): string | null {
  const m = String(raw || '').toUpperCase().match(/\bMLB-?(\d{6,14})\b/);
  return m ? `MLB${m[1]}` : null;
}

export function normalizeMlMetricsPeriodKey(
  periodo?: MlDashboardPeriodKey | MlMetricsPeriodWindowAlias | string | null
): MlMetricsPeriodKey {
  const norm = String(periodo || '')
    .trim()
    .toLowerCase();
  if (norm === '24h' || norm === 'h24' || norm === '1d' || norm === 'hoje') {
    return '24h';
  }
  if (norm === '7d' || norm === 'd7') return '7d';
  if (norm === '15d' || norm === 'd15') return '15d';
  return '30d';
}

export function mapPeriodToWindowField(
  periodo?: MlMetricsPeriodWindowAlias | string | null
): 'h24' | 'd7' | 'd15' | 'd30' {
  const normalized = normalizeMlMetricsPeriodKey(periodo);
  if (normalized === '24h') return 'h24';
  if (normalized === '7d') return 'd7';
  if (normalized === '15d') return 'd15';
  return 'd30';
}

export function mapDashboardPeriodToMetricsKey(
  periodo: MlDashboardPeriodKey | MlMetricsPeriodWindowAlias | string
): MlMetricsPeriodKey {
  return normalizeMlMetricsPeriodKey(periodo);
}

export type StockCoverageStatus =
  | 'urgente'
  | 'atencao'
  | 'saudavel'
  | 'parado'
  | 'sem_dados';

export interface MlCatalogBuyBoxInfo {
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

export interface MlCatalogBuyBoxResponse {
  ok: boolean;
  hasConnectedOAuth: boolean;
  origemDados: 'leitura_direta';
  seloOrigem: '🟢 Leitura Direta';
  cacheHit?: boolean;
  atualizadoEmBr: string;
  totalCatalogActive: number;
  totalWinning: number;
  totalLosing: number;
  items: MlCatalogBuyBoxInfo[];
  byItemId: Record<string, MlCatalogBuyBoxInfo>;
  message?: string;
  error?: string;
}

export interface MlStockSyncItem {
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
  catalogo?: boolean;
  catalogProductId?: string;
  preco: number;
  permalink: string;
  thumbnail?: string;
  alertaEstoque: 'esgotado' | 'critico' | 'normal';
  vendas30d?: number;
  giroDiarioReal?: number;
  diasCobertura?: number | null;
  alertaCobertura?: StockCoverageStatus;
  sugestaoRecompra30d?: number;
  saldoUpSeller?: number | null;
  temDivergencia?: boolean;
  divergenciaQtd?: number;
}

export interface MlStockSyncResponse {
  ok: boolean;
  origemDados: 'leitura_direta';
  seloOrigem: '🟢 Leitura Direta';
  contaId: string;
  nomeConta: string;
  sellerId: string;
  totalAnuncios: number;
  totalSincronizados: number;
  totalEstoqueML: number;
  totalEstoqueFull: number;
  totalEstoqueProprio: number;
  changelogCount: number;
  divergenciasCount?: number;
  atualizadoEmBr: string;
  statusLeitura: 'direta' | 'parcial' | 'cache_seguro';
  itens: MlStockSyncItem[];
  items?: unknown[];
  message?: string;
  error?: string;
}

