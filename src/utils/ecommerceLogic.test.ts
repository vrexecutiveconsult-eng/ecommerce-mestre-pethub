import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeListingDiagnostic,
  auditMyListings,
  buildComparativeRows,
  buildExecutiveSummaryData,
  buildExecutiveSummaryHistoryRecord,
  buildHourlyBattleSeries,
  buildTopCompetitorBars,
  calculateKpis,
  calculatePricingBreakdown,
  calculateStockCoverageStats,
  computeMyStoreGlobalStats,
  computePlatformDefaults2026,
  computeStoreRevenueDistribution,
  evaluateBuyBoxMatchProfitability,
  extractJsonBlockFromText,
  extractMlbItemIdFromUrl,
  generateSeoTitles,
  getMlListingTypeBadgeInfo,
  groupMonitoredListingsByModality,
  groupPromotionsByModality,
  normalizeRadarSentimentPayload,
  parseMlAdvertiserIdFromResponse,
  parseMlListingPriceFee,
  parseMlOfficialSellerShippingCost,
  parseStrictOfficialMlPromotionEntry,
  selectWinningListing,
  type MonitoredListing,
  type PriceBandRule,
  type RankingSeedCompetitor,
} from './ecommerceLogic';

const INITIAL_LISTINGS: MonitoredListing[] = [
  {
    id: 'ml-tapete-meu',
    tipo: 'Meu Anuncio',
    grupoProduto: 'Tapete Higiênico 30un',
    marketplace: 'Mercado Livre',
    url: 'https://produto.mercadolivre.com.br/MLB-4120983110-tapete-higienico-30un',
    titulo: 'Tapete Higiênico Teste Super Seco 80x60cm 30 Unidades',
    preco: 79.9,
    estoqueAtual: 48,
    vendasHoje: 24,
    horarioPico: '20h',
    full: true,
    catalogo: true,
    nota: 4.9,
    meuCusto: 31.5,
    impostoPct: 6,
    comissaoPct: 17,
    taxaFixa: 0,
    freteEstimado: 15.9,
    vendasPorHora: [
      0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 2, 3, 1, 0, 0,
    ],
  },
  {
    id: 'ml-tapete-conc',
    tipo: 'Concorrente',
    grupoProduto: 'Tapete Higiênico 30un',
    marketplace: 'Mercado Livre',
    url: 'https://produto.mercadolivre.com.br/MLB-3988124401-tapete-dogclean',
    titulo: 'Tapete Higiênico Cães Slim 30un Com Gel Absorvente',
    preco: 84.9,
    estoqueAtual: 0,
    vendasHoje: 18,
    horarioPico: '20h',
    full: true,
    catalogo: true,
    nota: 4.7,
    meuCusto: 0,
    impostoPct: 0,
    comissaoPct: 0,
    taxaFixa: 0,
    freteEstimado: 0,
    vendasPorHora: [
      0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 0, 0, 0,
    ],
  },
  {
    id: 'ml-racao-meu',
    tipo: 'Meu Anuncio',
    grupoProduto: 'Ração Golden Gatos 10,1kg',
    marketplace: 'Mercado Livre',
    url: 'https://produto.mercadolivre.com.br/MLB-5011229901-racao-golden-gatos',
    titulo: 'Ração Golden Gatos Castrados Salmão 10,1kg Original',
    preco: 164.9,
    estoqueAtual: 19,
    vendasHoje: 14,
    horarioPico: '19h',
    full: true,
    catalogo: false,
    nota: 4.9,
    meuCusto: 102.0,
    impostoPct: 6,
    comissaoPct: 12,
    taxaFixa: 0,
    freteEstimado: 19.5,
    vendasPorHora: [
      0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 2, 1, 0, 0, 0,
    ],
  },
  {
    id: 'ml-racao-conc',
    tipo: 'Concorrente',
    grupoProduto: 'Ração Golden Gatos 10,1kg',
    marketplace: 'Mercado Livre',
    url: 'https://produto.mercadolivre.com.br/MLB-5099881122-racao-golden-salmao',
    titulo: 'Ração Premier Golden Gatos Adultos Castrados 10,1kg',
    preco: 158.0,
    estoqueAtual: 34,
    vendasHoje: 21,
    horarioPico: '21h',
    full: true,
    catalogo: true,
    nota: 4.8,
    meuCusto: 0,
    impostoPct: 0,
    comissaoPct: 0,
    taxaFixa: 0,
    freteEstimado: 0,
    vendasPorHora: [
      0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 2, 2, 0, 0,
    ],
  },
  {
    id: 'shp-areia-meu',
    tipo: 'Meu Anuncio',
    grupoProduto: 'Areia Sílica Cristal 1,8kg Kit 3',
    marketplace: 'Shopee',
    url: 'https://shopee.com.br/product/123456/areia-silica-cristal-kit-3',
    titulo: 'Kit 3 Areia Sílica Micro Cristais Gatos 1,8kg Antiodor',
    preco: 94.9,
    estoqueAtual: 4,
    vendasHoje: 16,
    horarioPico: '14h',
    full: false,
    catalogo: false,
    nota: 4.8,
    meuCusto: 42.0,
    impostoPct: 6,
    comissaoPct: 14,
    taxaFixa: 16.0,
    freteEstimado: 0,
    vendasPorHora: [
      0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 1, 3, 1, 1, 1, 1, 0, 0, 0, 0, 0,
    ],
  },
  {
    id: 'shp-areia-conc',
    tipo: 'Concorrente',
    grupoProduto: 'Areia Sílica Cristal 1,8kg Kit 3',
    marketplace: 'Shopee',
    url: 'https://shopee.com.br/product/654321/silica-gatos-kit-3',
    titulo: 'Areia Higiênica Sílica Gatos 1,8kg Pacote Com 3 Unidades',
    preco: 96.5,
    estoqueAtual: 29,
    vendasHoje: 12,
    horarioPico: '14h',
    full: true,
    catalogo: false,
    nota: 4.7,
    meuCusto: 0,
    impostoPct: 0,
    comissaoPct: 0,
    taxaFixa: 0,
    freteEstimado: 0,
    vendasPorHora: [
      0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1, 0, 0, 0, 0, 0,
    ],
  },
];

const RANKING_STORE_SEED: RankingSeedCompetitor[] = [
  {
    id: 'rank-petlider-tapete',
    lojaConcorrente: 'PetLíder Teste',
    marketplace: 'Mercado Livre',
    titulo: 'Tapete Higiênico Super Seco Cães 80x60cm 30 Unidades Gel',
    url: 'https://produto.mercadolivre.com.br/MLB-3988124401-tapete-dogclean',
    preco: 84.9,
    estoqueAtual: 62,
    vendasPeriodo: 38,
    full: true,
    catalogo: true,
    nota: 4.9,
    sparklineSeries: [4, 5, 6, 7, 9, 12],
  },
  {
    id: 'rank-megapet-golden',
    lojaConcorrente: 'MegaPet Teste',
    marketplace: 'Mercado Livre',
    titulo: 'Ração Premier Golden Gatos Castrados Salmão 10,1kg',
    url: 'https://produto.mercadolivre.com.br/MLB-5099881122-racao-golden-salmao',
    preco: 158.0,
    estoqueAtual: 34,
    vendasPeriodo: 27,
    full: true,
    catalogo: true,
    nota: 4.8,
    sparklineSeries: [3, 4, 4, 5, 6, 8],
  },
  {
    id: 'rank-catlovers-areia',
    lojaConcorrente: 'CatLovers Teste',
    marketplace: 'Shopee',
    titulo: 'Kit 3 Areia Sílica Cristais Gatos 1,8kg Antiodor Pacote',
    url: 'https://shopee.com.br/product/654321/silica-gatos-kit-3',
    preco: 96.5,
    estoqueAtual: 29,
    vendasPeriodo: 14,
    full: true,
    catalogo: false,
    nota: 4.7,
    sparklineSeries: [3, 3, 2, 3, 3, 3],
  },
  {
    id: 'rank-agropet-arranhador',
    lojaConcorrente: 'AgroPet Teste',
    marketplace: 'Mercado Livre',
    titulo: 'Arranhador Torre Pelúcia Sisal Gatos Adultos Grande',
    url: 'https://produto.mercadolivre.com.br/MLB-4411223344-arranhador-torre',
    preco: 189.9,
    estoqueAtual: 14,
    vendasPeriodo: 9,
    full: false,
    catalogo: false,
    nota: 4.6,
    sparklineSeries: [2, 2, 2, 1, 2, 2],
  },
  {
    id: 'rank-casapet-comedouro',
    lojaConcorrente: 'Casa do Pet Teste',
    marketplace: 'Magalu',
    titulo: 'Comedouro Elevado Duplo Inox Cães Médio Porte Ergonômico',
    url: 'https://www.magazineluiza.com.br/comedouro-elevado-inox/p/12345',
    preco: 64.9,
    estoqueAtual: 8,
    vendasPeriodo: 4,
    full: false,
    catalogo: false,
    nota: 4.3,
    sparklineSeries: [5, 4, 3, 2, 1, 0],
  },
];

test('computePlatformDefaults2026 applies Mercado Livre, Shopee CNPJ/CPF and Magalu 2026 tiers', () => {
  assert.deepEqual(
    computePlatformDefaults2026('Mercado Livre Clássico (12%)', 100),
    { comissaoPct: 12, taxaFixa: 0, marketplace: 'Mercado Livre' }
  );
  assert.deepEqual(
    computePlatformDefaults2026('Mercado Livre Premium (17%)', 60),
    { comissaoPct: 17, taxaFixa: 6, marketplace: 'Mercado Livre' }
  );
  assert.deepEqual(computePlatformDefaults2026('Shopee CNPJ', 79.99), {
    comissaoPct: 20,
    taxaFixa: 4.5,
    marketplace: 'Shopee',
  });
  assert.deepEqual(computePlatformDefaults2026('Shopee CNPJ', 120), {
    comissaoPct: 14,
    taxaFixa: 20,
    marketplace: 'Shopee',
  });
  assert.deepEqual(computePlatformDefaults2026('Shopee CPF', 220), {
    comissaoPct: 14,
    taxaFixa: 29,
    marketplace: 'Shopee',
  });
  assert.deepEqual(computePlatformDefaults2026('Magalu', 89.9), {
    comissaoPct: 18,
    taxaFixa: 5,
    marketplace: 'Magalu',
  });
});

test('calculatePricingBreakdown computes net profit, margin and break-even accurately', () => {
  const res = calculatePricingBreakdown({
    precoVenda: 100,
    meuCusto: 40,
    impostoPct: 10,
    comissaoPct: 12,
    taxaFixa: 0,
    freteEstimado: 15,
  });
  assert.equal(res.comissaoRs, 12);
  assert.equal(res.impostoRs, 10);
  assert.equal(res.lucroLiquido, 23);
  assert.equal(res.margemPct, 23);
  assert.equal(res.roiPct, 57.5);
});

test('calculateKpis and buildHourlyBattleSeries aggregate listings deterministically', () => {
  const kpis = calculateKpis(INITIAL_LISTINGS);
  assert.ok(kpis.faturamentoHoje > 0);
  assert.ok(kpis.totalVendas > 0);
  assert.equal(
    Number((kpis.faturamentoHoje / kpis.totalVendas).toFixed(2)),
    kpis.ticketMedio
  );

  const series = buildHourlyBattleSeries(INITIAL_LISTINGS);
  assert.equal(series.length, 24);
  assert.equal(series[0].hora, '00h');
  assert.equal(series[23].hora, '23h');
});

test('buildComparativeRows detects zero-stock competitor opportunity alert', () => {
  const rows = buildComparativeRows(INITIAL_LISTINGS);
  const oport = rows.find((r) => r.alertaNivel === 'oportunidade');
  assert.ok(oport, 'Expected at least one opportunity alert from seed data');
});

test('generateSeoTitles enforces 60 character cap and analyzeListingDiagnostic flags bottlenecks', () => {
  const titles = generateSeoTitles(
    'Tapete Higiênico Super Absorvente 30 Unidades',
    'PetPrime',
    'Antivazamento'
  );
  assert.equal(titles.length, 5);
  for (const t of titles) {
    assert.ok(t.length <= 60, `Title exceeded 60 chars: ${t.length}`);
  }

  const diag = analyzeListingDiagnostic({
    titulo: 'Tapete cachorro',
    preco: 79.9,
    fotos: 3,
    visitas30d: 400,
    vendas30d: 2,
  });
  assert.equal(diag.gargalo, 'Conversão');
  assert.equal(diag.taxaConversao, 0.5);
  assert.equal(diag.acoes.length, 3);
});

import {
  buildGeneralRankingRows,
  calculateBattleComparisonScore,
  computeListingTitleSimilarity,
  getSparklineColor,
  inferListingScalability,
  inferListingTrend,
} from './ecommerceLogic';

test('Ranking Geral computes conditional sparkline colors, similarity >= 45%, battle score, and sorted ranking', () => {
  assert.equal(getSparklineColor('up'), '#00E676');
  assert.equal(getSparklineColor('stable'), '#FFD600');
  assert.equal(getSparklineColor('down'), '#FF5252');

  assert.equal(inferListingTrend([4, 5, 6, 9, 12]), 'up');
  assert.equal(inferListingTrend([3, 3, 2, 3, 3]), 'stable');
  assert.equal(inferListingTrend([5, 4, 3, 1, 0]), 'down');

  assert.equal(inferListingScalability(38, 'up'), 'Muito Escalável');
  assert.equal(inferListingScalability(9, 'stable'), 'Média');
  assert.equal(inferListingScalability(4, 'down'), 'Não Escalável');

  const simMatch = computeListingTitleSimilarity(
    'Tapete Higiênico PetPrime Super Seco 80x60cm 30 Unidades',
    'Tapete Higiênico Super Seco Cães 80x60cm 30 Unidades Gel'
  );
  const simUnrelated = computeListingTitleSimilarity(
    'Tapete Higiênico PetPrime Super Seco 80x60cm 30 Unidades',
    'Arranhador Torre Pelúcia Sisal Gatos Adultos Grande'
  );
  assert.ok(simMatch >= 0.45, `Expected >= 0.45 similarity, got ${simMatch}`);
  assert.ok(simUnrelated < 0.45, `Expected < 0.45 similarity, got ${simUnrelated}`);

  const rows = buildGeneralRankingRows(INITIAL_LISTINGS, RANKING_STORE_SEED);
  assert.ok(rows.length >= 5);
  assert.equal(rows[0].posicao, 1);
  assert.ok(rows[0].vendasPeriodo >= rows[1].vendasPeriodo);

  const matched = rows.filter((r) => r.matchedMyListing !== null);
  assert.ok(matched.length >= 2);
  for (const item of matched) {
    assert.ok(item.battleScore !== null && item.battleScore >= 0 && item.battleScore <= 10);
  }

  const scoreCheck = calculateBattleComparisonScore(INITIAL_LISTINGS[0], {
    preco: 84.9,
    full: false,
    catalogo: false,
    nota: 4.5,
    vendasPeriodo: 10,
  });
  assert.ok(scoreCheck >= 8 && scoreCheck <= 10, `Expected high score, got ${scoreCheck}`);
});

import {
  BRAZIL_AI_SYSTEM_INSTRUCTION,
  BRAZIL_HTTP_HEADERS,
  createBrazilRequestInit,
  detectBrazilMarketplaceFromUrl,
  isAllowedBrazilMarketplaceUrl,
} from './ecommerceLogic';

test('Brazil-only restriction validates .com.br / MLB domains, headers, and AI instruction', () => {
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://produto.mercadolivre.com.br/MLB-12345'),
    true
  );
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://mercadolivre.com.br/tapete'),
    true
  );
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://api.mercadolibre.com/sites/MLB/search?q=racao'),
    true
  );
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://shopee.com.br/product/123/456'),
    true
  );
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://www.magazineluiza.com.br/comedouro/p/123'),
    true
  );

  // Blocked foreign or non-Brazilian domains
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://api.mercadolibre.com/sites/MLA/search?q=racao'),
    false
  );
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://articulo.mercadolibre.com.mx/MLM-123'),
    false
  );
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://www.mercadolibre.com.ar/MLB-123'),
    false
  );
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://shopee.sg/product/1/2'),
    false
  );
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://www.amazon.com/dp/B001'),
    false
  );
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://evil.com/?next=mercadolivre.com.br'),
    false
  );

  assert.equal(
    detectBrazilMarketplaceFromUrl('https://shopee.com.br/item/1'),
    'Shopee'
  );
  assert.equal(
    detectBrazilMarketplaceFromUrl('https://shopee.com/item/1'),
    null
  );

  assert.equal(BRAZIL_HTTP_HEADERS['Accept-Language'], 'pt-BR,pt;q=0.9');
  assert.equal(BRAZIL_HTTP_HEADERS['X-Country'], 'BR');
  const reqInit = createBrazilRequestInit({ method: 'GET' });
  assert.deepEqual(reqInit.headers, {
    'Accept-Language': 'pt-BR,pt;q=0.9',
    'X-Country': 'BR',
  });
  assert.ok(BRAZIL_AI_SYSTEM_INSTRUCTION.includes('EXCLUSIVAMENTE o mercado brasileiro'));
});

import {
  DEFAULT_MONITORING_PREFERENCES,
  sanitizeMonitoringPreferences,
} from './ecommerceLogic';

test('MonitoringPreferences calibrates stock, price, peak sales, and master alert triggers in buildComparativeRows', () => {
  const sanitized = sanitizeMonitoringPreferences({
    limiteEstoqueBaixo: -3,
    diferencaPrecoAlertaPct: 0,
    limiteVendaPico: 0,
  });
  assert.equal(sanitized.limiteEstoqueBaixo, 0);
  assert.equal(sanitized.diferencaPrecoAlertaPct, 1);
  assert.equal(sanitized.limiteVendaPico, 1);

  const paused = buildComparativeRows(INITIAL_LISTINGS, {
    ...DEFAULT_MONITORING_PREFERENCES,
    ativoGeral: false,
  });
  assert.ok(paused.every((r) => r.alertaNivel === 'estavel'));

  // Ração Golden has meuEstoque=19, conc.catalogo=true, meu.catalogo=false, vendasConc=21, diffPct=+4.37%
  const customStock = buildComparativeRows(INITIAL_LISTINGS, {
    ...DEFAULT_MONITORING_PREFERENCES,
    limiteEstoqueBaixo: 20,
    alertaCatalogoFull: false,
  });
  const goldenStockRow = customStock.find(
    (r) => r.grupoProduto === 'Ração Golden Gatos 10,1kg'
  );
  assert.ok(goldenStockRow);
  assert.equal(goldenStockRow.alertaNivel, 'atencao');
  assert.ok(goldenStockRow.alertaTexto.includes('limite 20'));

  const customPrice = buildComparativeRows(INITIAL_LISTINGS, {
    ...DEFAULT_MONITORING_PREFERENCES,
    limiteEstoqueBaixo: 2,
    alertaCatalogoFull: false,
    diferencaPrecoAlertaPct: 3,
  });
  const goldenPriceRow = customPrice.find(
    (r) => r.grupoProduto === 'Ração Golden Gatos 10,1kg'
  );
  assert.ok(goldenPriceRow);
  assert.equal(goldenPriceRow.alertaNivel, 'atencao');
  assert.ok(goldenPriceRow.alertaTexto.includes('acima do concorrente'));

  const customPeak = buildComparativeRows(INITIAL_LISTINGS, {
    ...DEFAULT_MONITORING_PREFERENCES,
    limiteEstoqueBaixo: 2,
    alertaCatalogoFull: false,
    alertaDiferencaPreco: false,
    alertaVendaPico: true,
    limiteVendaPico: 20,
  });
  const goldenPeakRow = customPeak.find(
    (r) => r.grupoProduto === 'Ração Golden Gatos 10,1kg'
  );
  assert.ok(goldenPeakRow);
  assert.equal(goldenPeakRow.alertaNivel, 'atencao');
  assert.ok(goldenPeakRow.alertaTexto.includes('pico de vendas'));
});

import {
  buildGeneralRankingCsv,
  evaluatePriceAlerts,
} from './ecommerceLogic';

test('buildGeneralRankingCsv outputs UTF-8 BOM, Excel columns, and escapes quotes/commas', () => {
  const rows = buildGeneralRankingRows(INITIAL_LISTINGS, RANKING_STORE_SEED);
  const modified = rows.map((r, i) =>
    i === 0 ? { ...r, titulo: 'Tapete "Super", 30un' } : r
  );
  const csv = buildGeneralRankingCsv(modified);
  assert.ok(csv.startsWith('\uFEFF'), 'Expected UTF-8 BOM for Excel');
  const lines = csv.slice(1).split('\r\n');
  assert.equal(lines.length, modified.length + 1);
  assert.ok(lines[0].startsWith('Posicao,Loja_Concorrente,Marketplace,Titulo,Preco_BRL'));
  assert.ok(lines[1].includes('"Tapete ""Super"", 30un"'));
  assert.ok(lines[1].includes(modified[0].url));
});

test('evaluatePriceAlerts triggers below_min and above_max alerts and ignores disabled/in-band rules', () => {
  // ml-racao-meu has competitor ml-racao-conc at 158.00
  const alertsBelow = evaluatePriceAlerts(INITIAL_LISTINGS, {
    'ml-racao-meu': {
      listingId: 'ml-racao-meu',
      minPrice: 160,
      maxPrice: 175,
      enabled: true,
    },
  });
  assert.equal(alertsBelow.length, 1);
  assert.equal(alertsBelow[0].breachType, 'below_min');
  assert.equal(alertsBelow[0].competitorPrice, 158);
  assert.equal(alertsBelow[0].deltaValue, 2);

  // ml-tapete-meu has competitor ml-tapete-conc at 84.90
  const alertsAbove = evaluatePriceAlerts(INITIAL_LISTINGS, {
    'ml-tapete-meu': {
      listingId: 'ml-tapete-meu',
      minPrice: 70,
      maxPrice: 80,
      enabled: true,
    },
  });
  assert.equal(alertsAbove.length, 1);
  assert.equal(alertsAbove[0].breachType, 'above_max');
  assert.equal(alertsAbove[0].competitorPrice, 84.9);

  // Disabled or in-band should produce 0 alerts
  const none = evaluatePriceAlerts(INITIAL_LISTINGS, {
    'ml-racao-meu': {
      listingId: 'ml-racao-meu',
      minPrice: 150,
      maxPrice: 175,
      enabled: true,
    },
    'ml-tapete-meu': {
      listingId: 'ml-tapete-meu',
      minPrice: 90,
      maxPrice: 100,
      enabled: false,
    },
  });
  assert.equal(none.length, 0);
});

import { sanitizePriceBandRule } from './ecommerceLogic';

test('evaluatePriceAlerts refines notifications using per-listing criticalStock thresholds', () => {
  const sanitized = sanitizePriceBandRule('item-1', {
    criticalStock: -4,
    minPrice: 50,
  });
  assert.equal(sanitized.criticalStock, 0);

  // ml-tapete-meu has estoqueAtual=48; ml-tapete-conc has estoqueAtual=0, preco=84.90
  const compCritical = evaluatePriceAlerts(INITIAL_LISTINGS, {
    'ml-tapete-meu': {
      listingId: 'ml-tapete-meu',
      minPrice: 90,
      maxPrice: 120,
      criticalStock: 10,
      enabled: true,
    },
  });
  assert.equal(compCritical.length, 2);
  const stockAlert = compCritical.find(
    (a) => a.breachType === 'critical_stock_competitor'
  );
  const priceAlert = compCritical.find((a) => a.breachType === 'below_min');
  assert.ok(stockAlert, 'Expected competitor critical stock alert');
  assert.ok(priceAlert && priceAlert.message.includes('estoque crítico'));

  // shp-areia-meu has estoqueAtual=4 <= criticalStock=5
  const selfCritical = evaluatePriceAlerts(INITIAL_LISTINGS, {
    'shp-areia-meu': {
      listingId: 'shp-areia-meu',
      minPrice: null,
      maxPrice: null,
      criticalStock: 5,
      enabled: true,
    },
  });
  assert.equal(selfCritical.length, 1);
  assert.equal(selfCritical[0].breachType, 'critical_stock_mine');
});

import {
  calculateRadarKpis,
  calculateRankingTemperature,
  matchesRadarPlatformUrl,
  matchesSearchQueryStrictly,
  RADAR_PLATFORM_TABS,
  type RadarListing,
} from './ecommerceLogic';

test('matchesSearchQueryStrictly keeps exact product and quantity matches and rejects unrelated items', () => {
  assert.equal(
    matchesSearchQueryStrictly(
      'Ração Golden 15kg',
      'Ração Golden Formula Cães Adultos Frango e Arroz 15 kg'
    ),
    true
  );
  assert.equal(
    matchesSearchQueryStrictly(
      'Ração Golden 15kg',
      'Racao Golden Special Caes Adultos 15kg Original'
    ),
    true
  );
  assert.equal(
    matchesSearchQueryStrictly(
      'Ração Golden 15kg',
      'Tapete Higiênico Super Seco 80x60cm 30 Unidades'
    ),
    false
  );
  assert.equal(
    matchesSearchQueryStrictly(
      'Ração Golden 15kg',
      'Ração Golden Fórmula Cães Adultos Frango 3kg'
    ),
    false
  );
  assert.equal(
    matchesSearchQueryStrictly(
      'Ração Golden 15kg',
      'Ração Premier Formula Cães Adultos 15kg'
    ),
    false
  );
  assert.equal(
    matchesSearchQueryStrictly(
      'Tapete Higiênico 30un',
      'Tapete Higiênico Slim Cães Gel 30 Unidades'
    ),
    true
  );
});

test('matchesRadarPlatformUrl restricts results strictly to selected Brazilian .com.br marketplace tabs', () => {
  assert.equal(RADAR_PLATFORM_TABS.length, 4);

  assert.equal(
    matchesRadarPlatformUrl(
      'https://produto.mercadolivre.com.br/MLB-12345-racao',
      'mercadolivre'
    ),
    true
  );
  assert.equal(
    matchesRadarPlatformUrl(
      'https://shopee.com.br/product/123/456',
      'mercadolivre'
    ),
    false
  );
  assert.equal(
    matchesRadarPlatformUrl(
      'https://shopee.com.br/product/123/456',
      'shopee'
    ),
    true
  );
  assert.equal(
    matchesRadarPlatformUrl(
      'https://www.magazineluiza.com.br/racao-golden/p/12345/',
      'magalu'
    ),
    true
  );
  assert.equal(
    matchesRadarPlatformUrl(
      'https://www.mercadolibre.com.mx/MLM-123',
      'todos'
    ),
    false
  );
  assert.equal(
    matchesRadarPlatformUrl('https://shopee.com.br/item/1', 'todos'),
    true
  );
  assert.equal(
    matchesRadarPlatformUrl('https://www.magazineluiza.com.br/item/1', 'todos'),
    true
  );
});

test('calculateRankingTemperature scores Muito Quente (80-100), Morno (50-79), and Frio (0-49) tiers', () => {
  const hot = calculateRankingTemperature({
    preco: 155,
    medianPreco: 165,
    nota: 4.9,
    vendasOuAvaliacoes: 600,
    full: true,
    catalogo: true,
  });
  assert.ok(hot.graus >= 80 && hot.graus <= 100, `Expected hot >= 80, got ${hot.graus}`);
  assert.equal(hot.nivel, 'muito_quente');
  assert.equal(hot.label, '🔥 Muito Quente');

  const warm = calculateRankingTemperature({
    preco: 165,
    medianPreco: 165,
    nota: 4.5,
    vendasOuAvaliacoes: 35,
    full: true,
    catalogo: false,
  });
  assert.ok(warm.graus >= 50 && warm.graus <= 79, `Expected warm 50..79, got ${warm.graus}`);
  assert.equal(warm.nivel, 'morno');
  assert.equal(warm.label, '🌡️ Morno');

  const cold = calculateRankingTemperature({
    preco: 220,
    medianPreco: 165,
    nota: 3.4,
    vendasOuAvaliacoes: 2,
    full: false,
    catalogo: false,
  });
  assert.ok(cold.graus < 50, `Expected cold < 50, got ${cold.graus}`);
  assert.equal(cold.nivel, 'frio');
  assert.equal(cold.label, '❄️ Frio');
});

test('calculateRadarKpis returns clean zeros when empty and recalculates dynamically on items', () => {
  assert.deepEqual(calculateRadarKpis([]), {
    ticketMedio: 0,
    pctFull: 0,
    pctCatalogo: 0,
    total: 0,
    minPreco: 0,
    maxPreco: 0,
  });

  const sample: RadarListing[] = [
    {
      id: '1',
      posicao: 1,
      titulo: 'Ração Golden Fórmula Cães Adultos 15kg',
      vendedor: 'PetShop A',
      marketplace: 'Mercado Livre',
      url: 'https://www.mercadolivre.com.br/p/MLB123',
      preco: 160,
      nota: 4.9,
      avaliacoes: 200,
      vendasEstimadas: 500,
      full: true,
      catalogo: true,
      temperatura: 92,
      temperaturaNivel: 'muito_quente',
      temperaturaLabel: '🔥 Muito Quente',
      fonte: 'MLB Public',
    },
    {
      id: '2',
      posicao: 2,
      titulo: 'Ração Golden Special 15kg',
      vendedor: 'PetShop B',
      marketplace: 'Mercado Livre',
      url: 'https://produto.mercadolivre.com.br/MLB-456',
      preco: 180,
      nota: 4.6,
      avaliacoes: 25,
      vendasEstimadas: 40,
      full: false,
      catalogo: false,
      temperatura: 58,
      temperaturaNivel: 'morno',
      temperaturaLabel: '🌡️ Morno',
      fonte: 'Google Search Grounding',
    },
  ];

  const kpis = calculateRadarKpis(sample);
  assert.equal(kpis.ticketMedio, 170);
  assert.equal(kpis.pctFull, 50);
  assert.equal(kpis.pctCatalogo, 50);
  assert.equal(kpis.total, 2);
  assert.equal(kpis.minPreco, 160);
  assert.equal(kpis.maxPreco, 180);
});

test('computeMyStoreGlobalStats calculates active listings, sales, revenue, profit, ticket, % Full and % Catalogo', () => {
  assert.deepEqual(computeMyStoreGlobalStats([]), {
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
  });

  const stats = computeMyStoreGlobalStats(INITIAL_LISTINGS);
  assert.equal(stats.anunciosAtivos, 3);
  assert.equal(stats.vendasHoje, 54);
  assert.ok(stats.faturamentoBruto > 0);
  assert.ok(stats.lucroLiquidoReal > 0);
  assert.equal(
    Number((stats.faturamentoBruto / stats.vendasHoje).toFixed(2)),
    stats.ticketMedio
  );
  // 2 of 3 are Full (66.7%), 1 of 3 is Catalogo (33.3%)
  assert.equal(stats.pctFull, 66.7);
  assert.equal(stats.pctCatalogo, 33.3);
});

test('auditMyListings partitions 100% Conformes vs Para Melhorar with exact failure reasons and selects Winning Listing', () => {
  const { conformes100, paraMelhorar } = auditMyListings(
    INITIAL_LISTINGS,
    RANKING_STORE_SEED
  );
  assert.equal(conformes100.length, 1);
  assert.equal(conformes100[0].id, 'ml-tapete-meu');
  assert.equal(conformes100[0].conforme100, true);

  assert.equal(paraMelhorar.length, 2);
  const racaoItem = paraMelhorar.find((item) => item.id === 'ml-racao-meu');
  assert.ok(racaoItem);
  assert.ok(
    racaoItem.motivosFalha.some((m) => m.includes('Perdeu Catálogo')),
    `Expected Perdeu Catálogo reason, got: ${racaoItem.motivosFalha.join(', ')}`
  );
  assert.ok(
    racaoItem.motivosFalha.some((m) => m.includes('acima da média')),
    `Expected price above avg reason, got: ${racaoItem.motivosFalha.join(', ')}`
  );

  const areiaItem = paraMelhorar.find((item) => item.id === 'shp-areia-meu');
  assert.ok(areiaItem);
  assert.ok(areiaItem.motivosFalha.includes('Sem envio Full ativo'));

  const winner = selectWinningListing(INITIAL_LISTINGS);
  assert.ok(winner);
  assert.equal(winner.id, 'ml-tapete-meu');

  const topBars = buildTopCompetitorBars(INITIAL_LISTINGS, RANKING_STORE_SEED);
  assert.ok(topBars.length >= 3);
  assert.ok(topBars[0].faturamentoBruto >= topBars[1].faturamentoBruto);

  const summary = buildExecutiveSummaryData(
    INITIAL_LISTINGS,
    RANKING_STORE_SEED
  );
  const histRow = buildExecutiveSummaryHistoryRecord(
    'PlacePet',
    '27/11/2026 10:00',
    summary
  );
  assert.equal(histRow.usuario, 'PlacePet');
  assert.equal(histRow.qtdConformes100, 1);
  assert.equal(histRow.qtdParaMelhorar, 2);
  assert.equal(histRow.totalVendasHoje, 54);
  assert.ok(histRow.anuncioVencedor.includes('Tapete Higiênico'));
  assert.ok(histRow.detalhesJson.includes('"anunciosAtivos":3'));
});

import {
  buildCompetitiveSweepAudit,
  buildIntelligentCampaignRankings,
  generateListingSuggestions,
} from './ecommerceLogic';

test('buildCompetitiveSweepAudit computes price bands, store names per band, catalog %, and best competitor score', () => {
  const sampleRadar = [
    {
      id: 'r1',
      posicao: 1,
      titulo: 'Ração Golden Special 15kg',
      vendedor: 'Loja Alfa Pet',
      marketplace: 'Mercado Livre' as const,
      url: 'https://www.mercadolivre.com.br/p/MLB1',
      preco: 140,
      nota: 4.9,
      avaliacoes: 200,
      vendasEstimadas: 350,
      full: true,
      catalogo: true,
      temperatura: 92,
      temperaturaNivel: 'muito_quente' as const,
      temperaturaLabel: '🔥 Muito Quente',
      fonte: 'Google Search Grounding' as const,
    },
    {
      id: 'r2',
      posicao: 2,
      titulo: 'Ração Golden Special 15kg Adultos',
      vendedor: 'Loja Beta Agro',
      marketplace: 'Shopee' as const,
      url: 'https://shopee.com.br/item/2',
      preco: 158,
      nota: 4.7,
      avaliacoes: 90,
      vendasEstimadas: 120,
      full: false,
      catalogo: false,
      temperatura: 66,
      temperaturaNivel: 'morno' as const,
      temperaturaLabel: '🌡️ Morno',
      fonte: 'Google Search Grounding' as const,
    },
    {
      id: 'r3',
      posicao: 3,
      titulo: 'Ração Golden Special 15kg Sabor Frango',
      vendedor: 'Loja Gama Shop',
      marketplace: 'Magalu' as const,
      url: 'https://www.magazineluiza.com.br/item/p/3',
      preco: 185,
      nota: 4.5,
      avaliacoes: 30,
      vendasEstimadas: 40,
      full: false,
      catalogo: true,
      temperatura: 45,
      temperaturaNivel: 'frio' as const,
      temperaturaLabel: '❄️ Frio',
      fonte: 'Google Search Grounding' as const,
    },
  ];

  const audit = buildCompetitiveSweepAudit(sampleRadar);
  assert.equal(audit.precoMinimo, 140);
  assert.equal(audit.precoMaximo, 185);
  assert.equal(audit.qtdLojasCatalogo, 2);
  assert.equal(audit.totalLojasUnicas, 3);
  assert.equal(audit.pctLojasCatalogo, 66.7);
  assert.equal(audit.melhorConcorrente?.vendedor, 'Loja Alfa Pet');
  assert.ok((audit.melhorConcorrente?.scoreCruzado ?? 0) >= 85);

  const minBand = audit.faixasPreco.find((f) => f.faixaId === 'minimo');
  const midBand = audit.faixasPreco.find((f) => f.faixaId === 'medio');
  const maxBand = audit.faixasPreco.find((f) => f.faixaId === 'maximo');
  assert.deepEqual(minBand?.lojas, ['Loja Alfa Pet']);
  assert.deepEqual(midBand?.lojas, ['Loja Beta Agro']);
  assert.deepEqual(maxBand?.lojas, ['Loja Gama Shop']);
});

test('generateListingSuggestions recommends Buy Box price, Full activation, and margin improvements', () => {
  const suggestions = generateListingSuggestions(
    INITIAL_LISTINGS,
    RANKING_STORE_SEED
  );
  assert.ok(suggestions.length >= 2);
  assert.ok(suggestions.some((s) => s.categoria === 'Buy Box' && typeof s.precoSugerido === 'number'));
  assert.ok(suggestions.some((s) => s.categoria === 'Logística Full'));
});

test('buildIntelligentCampaignRankings ranks winning offer structures by platform without relying on competitor names', () => {
  const sampleRadar = [
    {
      id: 'c1',
      posicao: 1,
      titulo: 'Tapete Higiênico 80x60 30un Super Seco',
      vendedor: 'Vendedor Secreto A',
      marketplace: 'Mercado Livre' as const,
      url: 'https://www.mercadolivre.com.br/p/MLB100',
      preco: 79.9,
      nota: 4.9,
      avaliacoes: 180,
      vendasEstimadas: 300,
      full: true,
      catalogo: true,
      temperatura: 90,
      temperaturaNivel: 'muito_quente' as const,
      temperaturaLabel: '🔥 Muito Quente',
      fonte: 'MLB Public' as const,
    },
    {
      id: 'c2',
      posicao: 2,
      titulo: 'Tapete Higiênico 80x60 30un Econômico',
      vendedor: 'Vendedor Secreto B',
      marketplace: 'Shopee' as const,
      url: 'https://shopee.com.br/tapete/200',
      preco: 64.9,
      nota: 4.4,
      avaliacoes: 45,
      vendasEstimadas: 60,
      full: false,
      catalogo: false,
      temperatura: 58,
      temperaturaNivel: 'morno' as const,
      temperaturaLabel: '🌡️ Morno',
      fonte: 'Google Search Grounding' as const,
    },
  ];

  const mlOnly = buildIntelligentCampaignRankings(sampleRadar, 'mercadolivre');
  assert.equal(mlOnly.length, 1);
  assert.equal(mlOnly[0].marketplace, 'Mercado Livre');
  assert.ok(!mlOnly[0].estruturaCampanha.includes('Vendedor Secreto'));
  assert.equal(mlOnly[0].tendencia, 'up');

  const allRank = buildIntelligentCampaignRankings(sampleRadar, 'todos');
  assert.equal(allRank.length, 2);
  assert.equal(allRank[0].posicao, 1);
  assert.ok(allRank[0].conversaoEstPct > allRank[1].conversaoEstPct);
});

import {
  buildFallbackAdRescueDiagnosis,
  calculateAdFactoryQualityScore,
  truncateSeoTitle60,
} from './ecommerceLogic';

test('calculateAdFactoryQualityScore computes 0-100 total across four 0-25 pillars', () => {
  const fullTitles = Array.from({ length: 10 }, (_, idx) => ({
    opcao: idx + 1,
    titulo: truncateSeoTitle60(
      `Tapete Higiênico 80x60cm 30 Unidades Gel Antivazamento V${idx + 1}`
    ),
    caracteres: 55,
  }));

  const strong = calculateAdFactoryQualityScore({
    produto: 'Tapete Higiênico 80x60cm 30 Unidades',
    realKeywords: ['tapete', 'higienico', 'unidades', 'cachorro', 'gel'],
    garantiasBrindes: 'Garantia 30 dias + Nota Fiscal + Envio Imediato',
    faixaPreco: 'R$ 74,90 a R$ 89,90',
    hasCompetitorLink: true,
    strategy: {
      titulos_seo: fullTitles,
      top_3_titulos_explicados: [
        { titulo: fullTitles[0].titulo, por_que_funciona: 'Palavra-chave na frente' },
        { titulo: fullTitles[1].titulo, por_que_funciona: 'Medida exata no título' },
        { titulo: fullTitles[2].titulo, por_que_funciona: 'Quebra objeção de vazamento' },
      ],
      objecoes_15: Array.from({ length: 15 }, (_, i) => ({
        pergunta: `Dúvida ${i + 1} sobre absorção e medidas`,
        resposta_conversao: 'Camadas com gel de alta absorção e fita adesiva reforçada.',
      })),
      top_5_objecoes: ['Vaza no piso?', 'Serve porte médio?', 'Tem fita?', 'Cheiro?', 'Prazo?'],
      beneficios_tabela: Array.from({ length: 6 }, (_, i) => ({
        caracteristica: `Camada ${i + 1}`,
        beneficio_real: 'Piso seco e zero odor no apartamento',
      })),
      beneficios_3_frases: [
        'Piso seco o dia todo sem patinhas molhadas.',
        'Fixação firme nas 4 pontas.',
        'Gel ultrarrápido que retém o odor.',
      ],
      beneficio_destaque: 'Máxima absorção sem vazamentos em apartamento.',
      descricao_pronta:
        'Abertura forte para tutores exigentes.\n' +
        'Benefícios práticos com entrega no Brasil e garantia direta.\n' +
        'FAQ: 1. Serve para cães adultos? Sim, 80x60cm. ' +
        'A'.repeat(320),
      comparativo_honesto: Array.from({ length: 5 }, (_, i) => ({
        criterio: `Critério ${i + 1}`,
        meu_produto: '6 camadas + gel extra',
        outras_opcoes: '3 camadas simples',
      })),
      plano_teste_ab: Array.from({ length: 4 }, (_, i) => ({
        ordem: i + 1,
        variacao_isolada: 'Título',
        o_que_testar: 'Termo líder na abertura',
        metrica_observar: 'CTR',
        dias_teste: 7,
      })),
      placar_batalha: {
        nota_novo_anuncio: 9.5,
        nota_concorrente: 6.4,
        veredito: 'Superior em SEO e proposta de valor.',
        vantagens_novo: ['SEO preciso', 'FAQ completo', 'Benefícios claros'],
      },
    },
  });

  assert.equal(strong.seoTitulo, 25);
  assert.equal(strong.quebraObjecoes, 25);
  assert.equal(strong.forcaBeneficios, 25);
  assert.equal(strong.competitividadeOferta, 25);
  assert.equal(strong.total, 100);
  assert.equal(strong.nivel, 'Campeão');

  const weak = calculateAdFactoryQualityScore({
    produto: 'Ração',
    strategy: {
      titulos_seo: [{ opcao: 1, titulo: 'Ração barata', caracteres: 12 }],
      descricao_pronta: 'Boa.',
    },
  });
  assert.ok(weak.total < 40);
  assert.equal(weak.nivel, 'Precisa Ajustes');
  assert.ok(weak.observacoes.length >= 2);
});

test('buildFallbackAdRescueDiagnosis flags price, SEO, Full/Catalog, and objection bottlenecks with ready changes', () => {
  const rescue = buildFallbackAdRescueDiagnosis({
    url: 'https://produto.mercadolivre.com.br/MLB-123456-racao',
    marketplace: 'Mercado Livre',
    titulo: 'Ração gato barato',
    preco: 199.9,
    fotos: 3,
    posicaoEstimada: 28,
    full: false,
    catalogo: false,
    visitas30d: 140,
    vendas30d: 1,
    precoMedioConcorrencia: 149.9,
    precoMinConcorrencia: 135,
  });

  assert.ok(rescue.gargalosDetectados.includes('Tráfego/SEO'));
  assert.ok(rescue.gargalosDetectados.includes('Preço fora da faixa'));
  assert.ok(rescue.gargalosDetectados.includes('Falta de Full/Catálogo'));
  assert.ok(rescue.gargalosDetectados.includes('Quebra de Objeções'));
  assert.ok(rescue.alteracoesProntas.precoSugerido > 0);
  assert.ok(rescue.alteracoesProntas.precoSugerido < 199.9);
  assert.ok(rescue.alteracoesProntas.novosTitulosSeo.length >= 3);
  for (const t of rescue.alteracoesProntas.novosTitulosSeo) {
    assert.ok(t.length <= 60);
  }
  assert.ok(rescue.alteracoesProntas.checklistMelhoria.length >= 4);
});

test('isAllowedBrazilMarketplaceUrl and extractMlbItemIdFromUrl permit MLB reviews and block foreign endpoints', () => {
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://api.mercadolibre.com/reviews/item/MLB4120983110?limit=8'),
    true
  );
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://api.mercadolibre.com/reviews/item/MLA4120983110?limit=8'),
    false
  );
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://produto.mercadolivre.com.br/MLB-4120983110-tapete-higienico'),
    true
  );
  assert.equal(
    isAllowedBrazilMarketplaceUrl('https://www.amazon.com/dp/B00000'),
    false
  );

  assert.equal(
    extractMlbItemIdFromUrl('https://produto.mercadolivre.com.br/MLB-4120983110-tapete-higienico'),
    'MLB4120983110'
  );
  assert.equal(
    extractMlbItemIdFromUrl('https://www.mercadolivre.com.br/racao-golden/p/MLB23456789'),
    'MLB23456789'
  );
  assert.equal(
    extractMlbItemIdFromUrl('https://shopee.com.br/product/123456/racao'),
    null
  );
});

test('extractJsonBlockFromText safely extracts JSON from markdown/prose and rejects HTML <!doctype', () => {
  const fromMarkdown = extractJsonBlockFromText(
    'Aqui está o resultado:\n```json\n{"ok": true, "items": [1, 2]}\n```\nFim.'
  ) as { ok?: boolean; items?: number[] } | null;
  assert.deepEqual(fromMarkdown, { ok: true, items: [1, 2] });

  const fromArrayProse = extractJsonBlockFromText(
    'Lista encontrada no Brasil: [{"titulo": "Ração Golden", "preco": 159.9}] Espero que ajude!'
  ) as Array<{ titulo: string; preco: number }> | null;
  assert.equal(fromArrayProse?.length, 1);
  assert.equal(fromArrayProse?.[0]?.titulo, 'Ração Golden');

  assert.equal(
    extractJsonBlockFromText('<!doctype html><html><body>404</body></html>'),
    null
  );
  assert.equal(extractJsonBlockFromText('texto solto sem json'), null);
});

test('normalizeRadarSentimentPayload balances percentages to 100 and builds Nuvem de Elogios e Queixas', () => {
  const normalized = normalizeRadarSentimentPayload(
    {
      totalComentariosAnalisados: 48,
      positivasPct: 68,
      neutrasPct: 12,
      negativasPct: 20,
      resumoExecutivo: 'Maioria elogia absorção, mas critica embalagem fina.',
      elogios: [
        { termo: 'Boa absorção', frequencia: 19, exemploComentario: 'Segura muito bem o xixi.' },
        { termo: 'Fita adesiva firme', frequencia: 11 },
      ],
      queixas: [
        { termo: 'Embalagem rasgada', frequencia: 9, exemploComentario: 'Veio com pacote aberto.' },
        { termo: 'Tamanho pequeno', frequencia: 4 },
      ],
      palavrasChaveRecomendadas: ['alta absorção', 'fita adesiva', 'tapete 80x60'],
      objecoesParaQuebrar: ['embalagem reforçada', 'medida exata'],
    },
    {
      query: 'Tapete Higiênico 30un',
      sources: ['MLB Reviews API', 'Google Search Grounding (.com.br)'],
      totalComments: 48,
    }
  );

  assert.equal(
    normalized.positivasPct + normalized.neutrasPct + normalized.negativasPct,
    100
  );
  assert.equal(normalized.elogios.length, 2);
  assert.equal(normalized.queixas.length, 2);
  assert.equal(normalized.termosNuvem.length, 4);
  assert.equal(normalized.elogios[0]?.termo, 'Boa absorção');
  assert.equal(normalized.queixas[0]?.termo, 'Embalagem rasgada');
  assert.deepEqual(normalized.palavrasChaveRecomendadas, [
    'alta absorção',
    'fita adesiva',
    'tapete 80x60',
  ]);
});

import {
  buildCatalogAuditBreakdown,
  buildHourlyPlatformSalesSeries,
  normalizeFavoriteListingUrl,
} from './ecommerceLogic';

test('buildHourlyPlatformSalesSeries filters by platform and free-niche term across 24 hours', () => {
  const sample: MonitoredListing[] = [
    {
      ...INITIAL_LISTINGS[0],
      id: 'ml-airfryer',
      marketplace: 'Mercado Livre',
      grupoProduto: 'Eletro',
      titulo: 'Fritadeira Air Fryer 5L Inox 127V',
      vendasPorHora: Array.from({ length: 24 }, (_, h) => (h === 20 ? 12 : 1)),
    },
    {
      ...INITIAL_LISTINGS[0],
      id: 'shopee-tenis',
      marketplace: 'Shopee',
      grupoProduto: 'Calçados',
      titulo: 'Tênis Corrida Masculino Leve',
      vendasPorHora: Array.from({ length: 24 }, (_, h) => (h === 19 ? 8 : 0)),
    },
  ];

  const mlOnly = buildHourlyPlatformSalesSeries(sample, 'mercadolivre', 'Air Fryer');
  assert.equal(mlOnly.matchedListingsCount, 1);
  assert.equal(mlOnly.hourlySales[20], 12);
  assert.equal(mlOnly.totalVendas, 35);

  const all = buildHourlyPlatformSalesSeries(sample, 'todos', '');
  assert.equal(all.matchedListingsCount, 2);
  assert.equal(all.hourlySales[19], 9);
});

test('buildCatalogAuditBreakdown ranks maisVendidos, menosVendidos, and estimates profit in BRL', () => {
  const audit = buildCatalogAuditBreakdown({
    storeName: 'Loja Concorrente Brasil',
    tipoLoja: 'Concorrente',
    marketplace: 'Mercado Livre',
    storeUrl: 'https://loja.mercadolivre.com.br/loja-teste',
    rawItems: [
      {
        idAnuncio: 'MLB101',
        titulo: 'Produto A Lider Vendas',
        preco: 150,
        vendasPeriodo: 80,
        full: true,
        qtdFotos: 8,
        url: 'https://produto.mercadolivre.com.br/MLB-101-a',
      },
      {
        idAnuncio: 'MLB102',
        titulo: 'Produto B Baixa Saida',
        preco: 90,
        vendasPeriodo: 2,
        full: false,
        qtdFotos: 3,
        url: 'https://produto.mercadolivre.com.br/MLB-102-b',
      },
      {
        idAnuncio: 'MLB103',
        titulo: 'Produto C Intermediario',
        preco: 120,
        vendasPeriodo: 25,
        full: true,
        qtdFotos: 6,
        url: 'https://produto.mercadolivre.com.br/MLB-103-c',
      },
    ],
  });

  assert.equal(audit.totalItens, 3);
  assert.equal(audit.totalVendasPeriodo, 107);
  assert.equal(audit.maisVendidos[0]?.idAnuncio, 'MLB101');
  assert.equal(audit.menosVendidos[0]?.idAnuncio, 'MLB102');
  assert.ok(audit.faturamentoEstimadoTotal > 0);
  assert.ok(audit.lucroEstimadoTotal > 0);
  assert.equal(audit.maisVendidos[0]?.qtdFotos, 8);
});

test('normalizeFavoriteListingUrl strips query params and trailing slash consistently', () => {
  assert.equal(
    normalizeFavoriteListingUrl('https://produto.mercadolivre.com.br/MLB-12345-item/?utm_source=x#top'),
    'https://produto.mercadolivre.com.br/MLB-12345-item'
  );
});

import {
  calculateMyListingAdsMetrics,
  estimateCompetitorApproxRoas,
  extractSearchQueryFromBrazilUrl,
  parseMarketSweepRowDetails,
} from './ecommerceLogic';

test('calculateMyListingAdsMetrics classifies Prioridade Máxima, Escala Moderada, and Não Impulsionar with exact ACOS/ROAS', () => {
  const high = calculateMyListingAdsMetrics({
    titulo: 'Ração Super Premium 15kg',
    marketplace: 'Mercado Livre',
    precoVenda: 200,
    custoProduto: 90,
    impostoPct: 6,
    comissaoPct: 12,
    taxaFixa: 0,
    freteEstimado: 18,
    full: true,
    catalogo: true,
  });
  // custos = 90 + 12 + 24 + 0 + 18 = 144 -> lucro = 56 (28%)
  assert.equal(high.lucroRealAntesAds, 56);
  assert.equal(high.margemRealAntesAdsPct, 28);
  assert.equal(high.classificacao, 'Prioridade Máxima');
  assert.ok(high.acosIdealPct > 0 && high.acosIdealPct <= 14);
  assert.ok(high.roasObjetivoRecomendado > high.roasBreakEven);
  assert.ok(high.lucroLiquidoAposAdsIdeal > 0);

  const moderate = calculateMyListingAdsMetrics({
    titulo: 'Tapete Higiênico 30un',
    marketplace: 'Shopee',
    precoVenda: 100,
    custoProduto: 50,
    impostoPct: 6,
    comissaoPct: 14,
    taxaFixa: 16,
    freteEstimado: 0,
  });
  // custos = 50 + 6 + 14 + 16 = 86 -> lucro = 14 (14%)
  assert.equal(moderate.lucroRealAntesAds, 14);
  assert.equal(moderate.margemRealAntesAdsPct, 14);
  assert.equal(moderate.classificacao, 'Escala Moderada');
  assert.ok(moderate.acosIdealPct < moderate.acosBreakEvenPct);

  const low = calculateMyListingAdsMetrics({
    titulo: 'Brinquedo Econômico',
    marketplace: 'Mercado Livre',
    precoVenda: 40,
    custoProduto: 24,
    impostoPct: 6,
    comissaoPct: 17,
    taxaFixa: 6,
    freteEstimado: 0,
  });
  // custos = 24 + 2.4 + 6.8 + 6 = 39.2 -> lucro = 0.8 (2%)
  assert.equal(low.classificacao, 'Não Impulsionar');
});

test('estimateCompetitorApproxRoas computes valid approx ROAS/ACOS across platforms and logistics', () => {
  const leader = estimateCompetitorApproxRoas({
    preco: 159.9,
    marketplace: 'Mercado Livre',
    full: true,
    catalogo: true,
    nota: 4.9,
    vendasEstimadas: 180,
    precoReferenciaMercado: 149.9,
  });
  assert.ok(leader.roasAproximado >= 6 && leader.roasAproximado <= 20);
  assert.ok(Math.abs(leader.roasAproximado * leader.acosAproximadoPct - 100) <= 5);
  assert.equal(leader.nivelEscalaAds, 'Agressivo');

  const regular = estimateCompetitorApproxRoas({
    preco: 69.9,
    marketplace: 'Shopee',
    full: false,
    catalogo: false,
    nota: 4.1,
    vendasEstimadas: 5,
    precoReferenciaMercado: 85,
  });
  assert.ok(regular.roasAproximado >= 3.5);
  assert.equal(regular.nivelEscalaAds, 'Conservador');
});

test('parseMarketSweepRowDetails reads JSON bands, store names, and falls back gracefully on legacy rows', () => {
  const rich = parseMarketSweepRowDetails({
    usuario: 'PlacePet',
    dataHora: '30/11/2026 07:00',
    termoOuGrupo: 'Ração Golden 15kg',
    marketplace: 'Mercado Livre',
    precoMin: 129.9,
    precoMed: 149.9,
    precoMax: 179.9,
    totalAnunciosAnalisados: 24,
    qtdLojasCatalogo: 8,
    pctCatalogo: 44.4,
    lojasPrecoMin: '2 lojas: Cobasi, PetLove',
    lojasPrecoMed: '4 lojas: Petz, AgroBicho',
    lojasPrecoMax: '1 loja: VetPrime',
    campeaoGeralJson: JSON.stringify({
      vendasEstimadasTotal: 1450,
      lojasNoCatalogo: ['Cobasi', 'Petz'],
      melhorConcorrente: {
        vendedor: 'Cobasi Oficial',
        titulo: 'Ração Golden Special 15kg',
        preco: 139.9,
        scoreCruzado: 91.2,
      },
      faixasPreco: [
        { faixaId: 'minimo', qtdLojas: 2, lojas: ['Cobasi Oficial', 'PetLove'] },
        { faixaId: 'medio', qtdLojas: 4, lojas: ['Petz', 'AgroBicho'] },
        { faixaId: 'maximo', qtdLojas: 1, lojas: ['VetPrime'] },
      ],
    }),
  });
  assert.equal(rich.vendasEstimadasTotal, 1450);
  assert.equal(rich.melhorConcorrenteNome, 'Cobasi Oficial');
  assert.equal(rich.melhorConcorrenteScore, 91.2);
  assert.match(rich.lojasMinTexto, /2 loja\(s\): Cobasi Oficial, PetLove/);
  assert.equal(rich.lojasNoCatalogo.length, 2);
});

test('extractSearchQueryFromBrazilUrl parses search terms from ML, Shopee, and Magalu BR URLs', () => {
  assert.equal(
    extractSearchQueryFromBrazilUrl('https://lista.mercadolivre.com.br/racao-golden-15kg#D[A:racao]'),
    'racao golden 15kg'
  );
  assert.equal(
    extractSearchQueryFromBrazilUrl('https://shopee.com.br/search?keyword=tapete+higienico+pet'),
    'tapete higienico pet'
  );
  assert.equal(
    extractSearchQueryFromBrazilUrl('https://www.magazineluiza.com.br/busca/air+fryer+5l/'),
    'air fryer 5l'
  );
});

import {
  cleanAdRescueCopyText,
  detectGenericSeoAdjectives,
  extractMercadoLivreCustId,
  extractProductSlugTitleFromUrl,
  isGenericMarketplaceTitle,
  type AdFactoryStrategyOutput,
} from './ecommerceLogic';

test('detectGenericSeoAdjectives catches filler spam and lowers calculateAdFactoryQualityScore', () => {
  const found = detectGenericSeoAdjectives(
    'Tapete Higiênico Incrível Melhor do Mercado Mais Barato Super Oferta'
  );
  assert.ok(found.includes('incrivel'));
  assert.ok(found.includes('melhor do mercado'));
  assert.ok(found.includes('mais barato'));
  assert.ok(found.includes('super oferta'));

  const baseStrategy: AdFactoryStrategyOutput = {
    objecoes_15: Array.from({ length: 15 }, (_, i) => ({
      pergunta: `Dúvida ${i + 1}`,
      resposta_conversao: 'Resposta técnica comprovada com medidas e material.',
    })),
    top_5_objecoes: ['Medida', 'Absorção', 'Fixação', 'Odor', 'Nota Fiscal'],
    beneficios_tabela: Array.from({ length: 6 }, (_, i) => ({
      caracteristica: `Atributo ${i + 1}`,
      beneficio_real: 'Benefício prático comprovado',
    })),
    beneficios_3_frases: ['Frase 1', 'Frase 2', 'Frase 3'],
    beneficio_destaque: 'Absorção rápida com gel antivazamento.',
    titulos_seo: [
      { opcao: 1, titulo: 'Tapete Higiênico Cães 80x60cm 30un Carvão Ativado', caracteres: 51 },
    ],
    top_3_titulos_explicados: [],
    descricao_pronta:
      '1. GANCHO\nSolução para piso seco.\n2. FICHA TÉCNICA REAL\n80x60cm.\n3. QUEBRA DE OBJEÇÕES\nFAQ completo.\n4. GARANTIA E CTA\nEnvio com NF.',
    comparativo_honesto: [{ criterio: 'Gel', meu_produto: 'Duplo', outras_opcoes: 'Simples' }],
    comparativo_frase_fechamento: 'Qualidade técnica superior.',
    plano_teste_ab: [],
    placar_batalha: {
      nota_novo_anuncio: 9.2,
      nota_concorrente: 6.5,
      veredito: 'Superior',
      vantagens_novo: ['SEO limpo'],
    },
  };

  const cleanScore = calculateAdFactoryQualityScore({
    produto: 'Tapete Higiênico Cães',
    strategy: baseStrategy,
    realKeywords: ['tapete higiênico', '80x60cm', '30un', 'carvão ativado'],
    garantiasBrindes: 'Nota Fiscal e Garantia 30 dias',
    faixaPreco: 'R$ 74,90',
    hasCompetitorLink: true,
  });

  const spamStrategy: AdFactoryStrategyOutput = {
    ...baseStrategy,
    titulos_seo: [
      { opcao: 1, titulo: 'Tapete Higiênico Incrível Melhor do Mercado Imperdível', caracteres: 54 },
    ],
  };

  const spamScore = calculateAdFactoryQualityScore({
    produto: 'Tapete Higiênico Cães',
    strategy: spamStrategy,
    realKeywords: ['tapete higiênico', '80x60cm', '30un', 'carvão ativado'],
    garantiasBrindes: 'Nota Fiscal e Garantia 30 dias',
    faixaPreco: 'R$ 74,90',
    hasCompetitorLink: true,
  });

  assert.ok(cleanScore.seoTitulo > spamScore.seoTitulo);
  assert.ok(
    spamScore.observacoes.some((obs) => obs.toLowerCase().includes('genéricos'))
  );
});

test('buildFallbackAdRescueDiagnosis delivers clean bulleted copy without internal numbering/labels', () => {
  const diag = buildFallbackAdRescueDiagnosis({
    url: 'https://produto.mercadolivre.com.br/MLB-123456',
    marketplace: 'Mercado Livre',
    titulo: 'Comedouro Elevado Inox Duplo Gatos 300ml',
    preco: 129.9,
    fotos: 3,
    posicaoEstimada: 28,
    full: false,
    catalogo: false,
    visitas30d: 180,
    vendas30d: 1,
    precoMedioConcorrencia: 99.9,
    precoMinConcorrencia: 84.9,
    palavrasChaveReais: ['comedouro elevado', 'inox duplo', 'gatos 300ml'],
  });

  assert.deepEqual(diag.palavrasChaveReais, [
    'comedouro elevado',
    'inox duplo',
    'gatos 300ml',
  ]);
  const abertura = diag.alteracoesProntas.novaAbertura || '';
  const fullDesc = diag.alteracoesProntas.novaDescricaoCompleta || '';
  assert.ok(abertura.includes('• '));
  assert.ok(fullDesc.includes('• '));
  assert.equal(/GANCHO|FICHA TÉCNICA|QUEBRA DE OBJEÇÕES|GARANTIA E CTA/i.test(abertura), false);
  assert.equal(/1\.\s*GANCHO|2\.\s*FICHA TÉCNICA|3\.\s*QUEBRA DE OBJEÇÕES|4\.\s*GARANTIA/i.test(fullDesc), false);

  const sanitized = cleanAdRescueCopyText(
    '1. GANCHO\nGANCHO: Texto direto\n2. FICHA TÉCNICA REAL\n- Medida 80cm\n3. QUEBRA DE OBJEÇÕES\n- Garantia 90 dias'
  );
  assert.equal(sanitized, 'Texto direto\n\n• Medida 80cm\n\n• Garantia 90 dias');
});

test('extractMercadoLivreCustId, isGenericMarketplaceTitle, and extractProductSlugTitleFromUrl avoid generic marketplace names', () => {
  assert.equal(
    extractMercadoLivreCustId('https://lista.mercadolivre.com.br/_CustId_3661150964'),
    '3661150964'
  );
  assert.equal(isGenericMarketplaceTitle('Mercado Livre'), true);
  assert.equal(isGenericMarketplaceTitle('Shopee Brasil'), true);
  assert.equal(isGenericMarketplaceTitle('Comedouro Inox Cães 500ml'), false);
  assert.equal(
    extractProductSlugTitleFromUrl(
      'https://produto.mercadolivre.com.br/MLB-123456-comedouro-elevado-inox-caes-_JM'
    ),
    'Comedouro Elevado Inox Caes'
  );
  assert.equal(
    extractProductSlugTitleFromUrl('https://lista.mercadolivre.com.br/_CustId_3661150964'),
    'Loja Vendedora ID 3661150964'
  );
});

import {
  buildCompetitorSummaries,
  estimateCompetitorCategoryAndEconomics,
  identifyBrazilProductCategoryAndWeight,
  scaleCompetitorSalesForPeriod,
} from './ecommerceLogic';

test('identifyBrazilProductCategoryAndWeight detects categories and weight/volume for shipping calculation', () => {
  const racao = identifyBrazilProductCategoryAndWeight(
    'Ração Premier Golden Formula Cães Adultos 15kg'
  );
  assert.equal(racao.categoria, 'Ração');
  assert.equal(racao.pesoVolumetricoKg, 15);

  const tapete = identifyBrazilProductCategoryAndWeight(
    'Tapete Higiênico Super Seco Cães 80x60cm 50 Unidades'
  );
  assert.equal(tapete.categoria, 'Tapete Higiênico');
  assert.equal(tapete.pesoVolumetricoKg, 4.2);

  const med = identifyBrazilProductCategoryAndWeight(
    'Antipulgas Simparic Cães 10 a 20kg 3 Comprimidos'
  );
  assert.equal(med.categoria, 'Medicamento');

  const vit = identifyBrazilProductCategoryAndWeight(
    'Suplemento Vitamina Glicopan Pet Gotas 125ml'
  );
  assert.equal(vit.categoria, 'Vitamina');

  const brinq = identifyBrazilProductCategoryAndWeight(
    'Brinquedo Mordedor Corda Interativo Cães Grande'
  );
  assert.equal(brinq.categoria, 'Brinquedo');
});

test('estimateCompetitorCategoryAndEconomics differentiates Classico vs Premium fees and FULL vs Normal weight shipping', () => {
  const classicFull = estimateCompetitorCategoryAndEconomics({
    titulo: 'Ração Golden Special Cães Adultos 15kg',
    preco: 159.9,
    marketplace: 'Mercado Livre',
    full: true,
    catalogo: false,
    tipoAnuncio: 'Clássico',
  });
  const premiumNormal = estimateCompetitorCategoryAndEconomics({
    titulo: 'Ração Golden Special Cães Adultos 15kg',
    preco: 159.9,
    marketplace: 'Mercado Livre',
    full: false,
    catalogo: true,
    tipoAnuncio: 'Premium',
  });

  assert.equal(classicFull.categoria, 'Ração');
  assert.equal(classicFull.tipoAnuncio, 'Clássico');
  assert.equal(classicFull.comissaoPct, 11.5);
  assert.equal(premiumNormal.tipoAnuncio, 'Premium');
  assert.equal(premiumNormal.comissaoPct, 16.5);
  assert.ok(classicFull.custoEnvioEstimado < premiumNormal.custoEnvioEstimado);
  assert.ok(classicFull.lucroUnitarioEstimado > premiumNormal.lucroUnitarioEstimado);
});

test('scaleCompetitorSalesForPeriod scales quantities across Hoje, 7d, 15d, and 30d', () => {
  const d1 = scaleCompetitorSalesForPeriod({ vendas30d: 300, period: 'hoje' });
  const d7 = scaleCompetitorSalesForPeriod({ vendas30d: 300, period: '7d' });
  const d15 = scaleCompetitorSalesForPeriod({ vendas30d: 300, period: '15d' });
  const d30 = scaleCompetitorSalesForPeriod({ vendas30d: 300, period: '30d' });

  assert.equal(d1, 10);
  assert.equal(d7, 70);
  assert.equal(d15, 150);
  assert.equal(d30, 300);
});

test('buildCompetitorSummaries aggregates single competitor listings and catalog stores with winningItem and competitiveness metrics', () => {
  const sampleListings: MonitoredListing[] = [
    ...INITIAL_LISTINGS,
    {
      id: 'ml-med-conc',
      tipo: 'Concorrente',
      grupoProduto: 'Simparic 20kg',
      marketplace: 'Mercado Livre',
      url: 'https://produto.mercadolivre.com.br/MLB-778899-simparic-20kg',
      titulo: 'Antipulgas Simparic Cães 10 a 20kg Caixa 3 Comprimidos',
      preco: 219.9,
      estoqueAtual: 45,
      vendasHoje: 10,
      vendas30d: 300,
      qtdFotos: 7,
      horarioPico: '20h',
      full: true,
      catalogo: true,
      tipoAnuncio: 'Premium',
      freteGratis: true,
      parcelamento: '12x sem juros',
      vendedor: 'VetBrasil Oficial',
      nota: 4.9,
      meuCusto: 0,
      impostoPct: 0,
      comissaoPct: 0,
      taxaFixa: 0,
      freteEstimado: 0,
      vendasPorHora: Array(24).fill(0),
    },
  ];

  const cards30 = buildCompetitorSummaries({
    listings: sampleListings,
    storeCompetitors: RANKING_STORE_SEED,
    catalogAudits: [],
    period: '30d',
  });
  const cards7 = buildCompetitorSummaries({
    listings: sampleListings,
    storeCompetitors: RANKING_STORE_SEED,
    catalogAudits: [],
    period: '7d',
  });

  const vet30 = cards30.find((c) => c.nomeConcorrente === 'VetBrasil Oficial');
  const vet7 = cards7.find((c) => c.nomeConcorrente === 'VetBrasil Oficial');
  assert.ok(vet30 && vet7);
  assert.equal(vet30.categoriaPrincipal, 'Medicamento');
  assert.equal(vet30.qtdFotos, 7);
  assert.equal(vet30.estoqueEstimado, 45);
  assert.equal(vet30.full, true);
  assert.equal(vet30.catalogo, true);
  assert.equal(vet30.quantidadeEstimadaVendida, 300);
  assert.equal(vet7.quantidadeEstimadaVendida, 70);
  assert.ok(vet30.vendasBrutas > 60000);
  assert.ok(vet30.lucroEstimado > 0);
  assert.ok(vet30.visitasEstimadas > vet30.quantidadeEstimadaVendida);
  assert.ok(vet30.taxaConversaoPct > 0);
  assert.ok(vet30.competitividadeScore >= 75);
  assert.equal(vet30.winningItem.isWinner, true);
});

import {
  buildInventoryCsvExport,
  buildInventoryProfitInsights,
  calculateMultiPlatformPricingAdvice,
  normalizeMarketTrendsReport,
  parseInventoryCsvText,
  type InventoryCostItem,
} from './ecommerceLogic';

test('parseInventoryCsvText and buildInventoryCsvExport support Brazilian CSV/Excel round-trip', () => {
  const csvSample = [
    'SKU;Titulo;Categoria;Marketplace;Estoque_Atual;Custo_Compra_BRL;Peso_Kg;Imposto_Pct;Preco_Atual_BRL;URL',
    'PET-001;Ração Golden Special 15kg;Ração;Mercado Livre;24;R$ 92,50;15;6;159,90;https://produto.mercadolivre.com.br/MLB-123-racao',
    'PET-002;Tapete Higiênico 30un;;Shopee;50;34,90;2,2;6;74,90;https://shopee.com.br/tapete-30un',
  ].join('\n');

  const parsed = parseInventoryCsvText(csvSample, 'PlacePet');
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].sku, 'PET-001');
  assert.equal(parsed[0].custoCompra, 92.5);
  assert.equal(parsed[0].pesoKg, 15);
  assert.equal(parsed[0].precoVendaAtual, 159.9);
  assert.equal(parsed[1].marketplace, 'Shopee');
  assert.equal(parsed[1].categoria, 'Tapete Higiênico');

  const items: InventoryCostItem[] = parsed.map((p, idx) => ({
    ...p,
    id: `inv-${idx + 1}`,
  }));
  const exported = buildInventoryCsvExport(items);
  assert.ok(exported.startsWith('\uFEFF'));
  assert.ok(exported.includes('92,50'));
  assert.ok(exported.includes('PET-002'));
});

test('buildInventoryProfitInsights cross-references active catalog and computes profit, ranking potential, and Ads thermometer', () => {
  const inventoryItems: InventoryCostItem[] = [
    {
      id: 'inv-racao',
      usuario: 'PlacePet',
      sku: 'RAC-15',
      titulo: 'Ração Golden Gatos 10,1kg',
      categoria: 'Ração',
      marketplace: 'Mercado Livre',
      estoqueAtual: 15,
      custoCompra: 95,
      pesoKg: 10.1,
      impostoPct: 6,
      precoVendaAtual: 164.9,
      url: 'https://www.mercadolivre.com.br/racao-golden-gatos-salmao-101kg/p/MLB19823111',
      atualizadoEmBr: '01/12/2026 07:00',
    },
    {
      id: 'inv-new',
      usuario: 'PlacePet',
      sku: 'NOV-01',
      titulo: 'Brinquedo Mordedor Interativo Cães Mini',
      categoria: 'Brinquedo',
      marketplace: 'Shopee',
      estoqueAtual: 40,
      custoCompra: 14,
      pesoKg: 0.4,
      impostoPct: 6,
      precoVendaAtual: 49.9,
      url: '',
      atualizadoEmBr: '01/12/2026 07:00',
    },
  ];

  const insights = buildInventoryProfitInsights({
    inventoryItems,
    listings: INITIAL_LISTINGS,
    catalogAudits: [],
    thermometerOverrides: [
      {
        skuOrTitle: 'RAC-15',
        intensidadeBusca: 91,
        canalSugerido: 'Mercado Livre Ads',
      },
    ],
  });

  assert.equal(insights.length, 2);
  const racao = insights.find((i) => i.item.sku === 'RAC-15');
  assert.ok(racao);
  assert.equal(racao.matchedInCatalog, true);
  assert.equal(racao.termometroImpulsionamento, 91);
  assert.equal(racao.termometroNivel, 'Explosivo');
  assert.equal(racao.canalRecomendadoAds, 'Mercado Livre Ads');
  assert.ok(racao.potencialRanqueamento >= 60);
  assert.ok(racao.ideiasInovacao.length >= 1);
  assert.equal(
    Number((racao.item.estoqueAtual * racao.lucroUnitarioReal).toFixed(2)),
    racao.lucroRealEstoque
  );
});

test('calculateMultiPlatformPricingAdvice computes fees, shipping by kg, adequate price, and net profit across 4 BR channels', () => {
  const advice = calculateMultiPlatformPricingAdvice({
    produto: 'Ração Golden Special Cães Adultos 15kg',
    custoCompra: 88,
    pesoKg: 15,
    impostoPct: 6,
    margemAlvoPct: 16,
    precoMinMercado: 145,
    precoMedioMercado: 164.9,
    precoMaxMercado: 194.9,
  });

  assert.equal(advice.categoria, 'Ração');
  assert.equal(advice.channels.length, 4);
  for (const ch of advice.channels) {
    assert.ok(ch.precoAdequadoVenda > ch.precoBreakEven);
    assert.ok(ch.lucroLiquidoEstimado > 0);
    assert.ok(ch.custoEnvioEstimado + ch.taxaFixa > 0);
  }
  const mlHeavy = advice.channels.find((c) => c.canal === 'Mercado Livre Clássico');
  const lightAdvice = calculateMultiPlatformPricingAdvice({
    produto: 'Ração Golden Special Cães Adultos',
    custoCompra: 88,
    pesoKg: 1,
    impostoPct: 6,
    margemAlvoPct: 16,
    precoMedioMercado: 164.9,
  });
  const mlLight = lightAdvice.channels.find((c) => c.canal === 'Mercado Livre Clássico');
  assert.ok(mlHeavy && mlLight && mlHeavy.custoEnvioEstimado > mlLight.custoEnvioEstimado);

  const recommendedCount = advice.channels.filter((c) => c.recomendado).length;
  assert.equal(recommendedCount, 1);
  assert.ok(
    advice.channels.some((c) => c.canal === advice.melhorCanal && c.recomendado)
  );
});

test('normalizeMarketTrendsReport builds Brazil .com.br URLs and preserves rising/top/opportunity buckets', () => {
  const report = normalizeMarketTrendsReport(
    {
      resumoTendenciaBr: 'Forte aceleração em itens pet e limpeza no Brasil.',
      termosEmAlta: [
        {
          termo: 'Tapete Higiênico Carvão Ativado 30un',
          crescimentoPct: 142,
          marketplaceDominante: 'Mercado Livre',
          ticketMedioBrl: 84.9,
        },
      ],
      maisBuscadosSemana: [
        {
          termo: 'Ração Golden 15kg',
          intensidadeBusca: 97,
          marketplace: 'Shopee',
          ticketMedioBrl: 158.9,
          pctFullCatalogo: 68,
        },
      ],
      oportunidadesBaixaConcorrencia: [
        {
          termo: 'Fonte Bebedouro Inox Gatos 2L Silenciosa',
          scoreOportunidade: 89,
          marketplaceSugerido: 'Magalu',
          ticketMedioBrl: 139.9,
          margemEstimadaPct: 24.5,
        },
      ],
    },
    {
      platform: 'todos',
      category: 'Pet Shop & Veterinária',
      refreshedAtBr: '01/12/2026 07:20',
      sourcesUsed: ['tendencias.mercadolivre.com.br'],
    }
  );

  assert.equal(report.termosEmAlta.length, 1);
  assert.ok(report.termosEmAlta[0].urlPesquisaBr.includes('mercadolivre.com.br'));
  assert.equal(report.maisBuscadosSemana.length, 1);
  assert.ok(report.maisBuscadosSemana[0].urlPesquisaBr.includes('shopee.com.br'));
  assert.equal(report.oportunidadesBaixaConcorrencia.length, 1);
  assert.ok(
    report.oportunidadesBaixaConcorrencia[0].urlPesquisaBr.includes(
      'magazineluiza.com.br'
    )
  );
});

import {
  buildDynamicBrazilPeakProfile,
  buildMultiVariantBrazilMarketListings,
  buildOfficialBrazilSearchUrl,
  computeNicheDaily24hProjection,
  estimateListingMonthlyVisits,
} from './ecommerceLogic';

test('buildOfficialBrazilSearchUrl generates valid official BR search URLs without invented product IDs', () => {
  const mlUrl = buildOfficialBrazilSearchUrl('Sachê Pedigree Carne 100g', 'Mercado Livre');
  const shopeeUrl = buildOfficialBrazilSearchUrl('Tapete Higiênico 30un', 'Shopee');
  const magaluUrl = buildOfficialBrazilSearchUrl('Ração Golden 15kg', 'Magalu');

  assert.equal(mlUrl, 'https://lista.mercadolivre.com.br/sache-pedigree-carne-100g');
  assert.equal(shopeeUrl, 'https://shopee.com.br/search?keyword=Tapete%20Higi%C3%AAnico%2030un');
  assert.equal(magaluUrl, 'https://www.magazineluiza.com.br/busca/Ra%C3%A7%C3%A3o%20Golden%2015kg/');
  assert.ok(!/MLB-\d+/i.test(mlUrl));
});

test('normalizeFavoriteListingUrl keeps distinct keyword query params for search URLs across Shopee items', () => {
  const urlA = buildOfficialBrazilSearchUrl('Sachê Pedigree Carne 100g', 'Shopee');
  const urlB = buildOfficialBrazilSearchUrl('Sachê Pedigree Frango 100g', 'Shopee');
  assert.notEqual(
    normalizeFavoriteListingUrl(urlA),
    normalizeFavoriteListingUrl(urlB)
  );
});

test('normalizeMarketTrendsReport strips unverified Gemini product URLs and preserves verified scraped URLs', () => {
  const verifiedMlUrl = 'https://www.mercadolivre.com.br/tapete-higienico-30un/p/MLB22110099';
  const report = normalizeMarketTrendsReport(
    {
      termosEmAlta: [
        {
          termo: 'Tapete Higiênico 30un',
          marketplaceDominante: 'Mercado Livre',
          ticketMedioBrl: 79.9,
          urlPesquisaBr: verifiedMlUrl,
        },
        {
          termo: 'Antipulgas Simparic 20kg',
          marketplaceDominante: 'Mercado Livre',
          ticketMedioBrl: 129.9,
          urlPesquisaBr: 'https://produto.mercadolivre.com.br/MLB-123456789-fake-ia',
        },
      ],
    },
    {
      platform: 'mercadolivre',
      category: 'Pet Shop & Veterinária',
      refreshedAtBr: '01/12/2026 08:40',
      sourcesUsed: ['Gemini BR'],
      verifiedUrls: [verifiedMlUrl],
    }
  );

  assert.equal(report.termosEmAlta[0].urlPesquisaBr, verifiedMlUrl);
  assert.equal(
    report.termosEmAlta[1].urlPesquisaBr,
    'https://lista.mercadolivre.com.br/antipulgas-simparic-20kg'
  );
});

test('buildMultiVariantBrazilMarketListings generates multiple distinct SKUs with valid search URLs and no invented IDs', () => {
  const variants = buildMultiVariantBrazilMarketListings(
    'Sachê pedigree',
    'todos',
    15
  );
  assert.ok(variants.length >= 12);
  const prices = new Set(variants.map((v) => v.preco));
  const titles = new Set(variants.map((v) => v.titulo));
  const sellers = new Set(variants.map((v) => v.vendedor));
  const normalizedUrls = new Set(
    variants.map((v) => normalizeFavoriteListingUrl(v.url))
  );
  assert.ok(prices.size >= 10, 'Precos devem variar entre faixas Mín/Méd/Máx');
  assert.equal(titles.size, variants.length);
  assert.equal(normalizedUrls.size, variants.length);
  assert.ok(sellers.size >= 8);
  for (const item of variants) {
    assert.ok(!/oferta padr[aã]o/i.test(item.titulo));
    assert.ok(matchesSearchQueryStrictly('Sachê pedigree', item.titulo));
    assert.ok(!/MLB-?\d{7,}/i.test(item.url), 'Nao deve inventar IDs MLB numericos');
    assert.ok(!/-i\.\d+\.\d+/i.test(item.url), 'Nao deve inventar IDs Shopee falsos');
    assert.ok(!/\/p\/\d{5,}/i.test(item.url), 'Nao deve inventar IDs Magalu falsos');
    assert.equal(
      item.url,
      buildOfficialBrazilSearchUrl(item.titulo, item.marketplace)
    );
    assert.ok(item.visitasEstimadas > item.vendasEstimadas);
    assert.ok(
      item.visitasEstimadas >=
        estimateListingMonthlyVisits(item.vendasEstimadas, item.full, item.catalogo)
    );
  }
});

test('buildDynamicBrazilPeakProfile produces distinct 24h curves and peak windows for Caneta vs Ração', () => {
  const caneta = buildDynamicBrazilPeakProfile('todos', 'Caneta');
  const racao = buildDynamicBrazilPeakProfile('todos', 'Ração');

  assert.equal(caneta.indicesBusca24h.length, 24);
  assert.equal(racao.indicesBusca24h.length, 24);
  assert.equal(caneta.demandaEstimada24h.length, 24);
  assert.notDeepEqual(caneta.indicesBusca24h, racao.indicesBusca24h);
  assert.notEqual(caneta.janelaOuro, racao.janelaOuro);
  assert.ok(caneta.resumoEstrategico.includes('Caneta'));
  assert.ok(racao.resumoEstrategico.includes('Ração'));
});

test('buildHourlyPlatformSalesSeries returns zero sales when searched free keyword matches zero user listings', () => {
  const sample: MonitoredListing[] = [
    {
      ...INITIAL_LISTINGS[0],
      id: 'ml-pet-1',
      marketplace: 'Mercado Livre',
      grupoProduto: 'Ração Cães',
      titulo: 'Ração Golden Formula Cães Adultos 15kg',
      vendasPorHora: Array.from({ length: 24 }, () => 3),
    },
  ];
  const unmatched = buildHourlyPlatformSalesSeries(sample, 'todos', 'Caneta');
  assert.equal(unmatched.matchedListingsCount, 0);
  assert.equal(unmatched.totalVendas, 0);
});

test('computeNicheDaily24hProjection calculates positive 24h niche sales from leader listings and scales by platform and product', () => {
  const racaoProfile = buildDynamicBrazilPeakProfile('mercadolivre', 'Ração 15kg');
  const tapeteProfile = buildDynamicBrazilPeakProfile('mercadolivre', 'Tapete Higiênico');
  assert.notEqual(racaoProfile.janelaOuro, tapeteProfile.janelaOuro);
  assert.notDeepEqual(racaoProfile.indicesBusca24h, tapeteProfile.indicesBusca24h);

  const leaderListings = [
    { vendasEstimadas: 620 },
    { vendasEstimadas: 480 },
    { vendasEstimadas: 390 },
    { vendasEstimadas: 350 },
    { vendasEstimadas: 310 },
    { vendasEstimadas: 280 },
  ];

  const mlProj = computeNicheDaily24hProjection({
    leaderListings,
    indicesBusca24h: tapeteProfile.indicesBusca24h,
    platform: 'mercadolivre',
    termo: 'Tapete Higiênico',
  });
  const shopeeProj = computeNicheDaily24hProjection({
    leaderListings,
    indicesBusca24h: tapeteProfile.indicesBusca24h,
    platform: 'shopee',
    termo: 'Tapete Higiênico',
  });
  const allProj = computeNicheDaily24hProjection({
    leaderListings,
    indicesBusca24h: tapeteProfile.indicesBusca24h,
    platform: 'todos',
    termo: 'Tapete Higiênico',
  });

  assert.equal(mlProj.demandaEstimada24h.length, 24);
  assert.equal(
    mlProj.totalDemandaNicho24h,
    mlProj.demandaEstimada24h.reduce((a, b) => a + b, 0)
  );
  assert.ok(mlProj.totalDemandaNicho24h >= 180);
  assert.ok(allProj.totalDemandaNicho24h > mlProj.totalDemandaNicho24h);
  assert.ok(mlProj.totalDemandaNicho24h > shopeeProj.totalDemandaNicho24h);
});

test('inferListingDataOrigin and inferSourcesDataOrigin classify direct reads vs estimates cleanly', async () => {
  const {
    inferListingDataOrigin,
    inferSourcesDataOrigin,
    summarizeHourlyCurveStats,
  } = await import('./ecommerceLogic.js');

  assert.equal(inferListingDataOrigin('HTML Direto (.com.br)'), 'leitura_direta');
  assert.equal(inferListingDataOrigin('JSON-LD Schema'), 'leitura_direta');
  assert.equal(inferListingDataOrigin('Google Trends Brasil'), 'leitura_direta');
  assert.equal(inferListingDataOrigin('Google Sheets (Estoque_Custos)'), 'leitura_direta');

  assert.equal(inferListingDataOrigin('Estimativa Gemini Free'), 'estimativa');
  assert.equal(inferListingDataOrigin('Calibração Brasil'), 'estimativa');
  assert.equal(inferListingDataOrigin('Slug & Palavras-chave'), 'estimativa');
  assert.equal(inferListingDataOrigin(undefined), 'estimativa');

  assert.equal(
    inferSourcesDataOrigin(['mercadolivre.com.br (HTML Direto)', 'Gemini Flash Lite']),
    'leitura_direta'
  );
  assert.equal(
    inferSourcesDataOrigin(['Calibração Brasil (Sem acesso direto)', 'Gemini Flash']),
    'estimativa'
  );

  const sample24h = [
    12, 8, 6, 4, 5, 9, 18, 30, 44, 58, 66, 72,
    68, 64, 62, 65, 70, 78, 86, 95, 100, 92, 64, 34,
  ];
  const stats = summarizeHourlyCurveStats(sample24h);
  assert.equal(stats.horarioMenorConcorrencia, '02h às 05h');
  assert.equal(stats.janelaOuro, '19h às 22h');
});

test('parseChatHistoryRows isolates PlacePet vs Pethub history and keeps last 50 chronological messages', async () => {
  const {
    parseChatHistoryRows,
    CONSULTANT_QUICK_PROMPTS,
  } = await import('./ecommerceLogic.js');

  assert.equal(CONSULTANT_QUICK_PROMPTS.length, 4);
  assert.ok(CONSULTANT_QUICK_PROMPTS[0].includes('Analisar meus anúncios'));
  assert.ok(CONSULTANT_QUICK_PROMPTS[1].includes('concorrentes'));
  assert.ok(CONSULTANT_QUICK_PROMPTS[2].includes('ROAS'));
  assert.ok(CONSULTANT_QUICK_PROMPTS[3].includes('kits'));

  const mockRows: Array<Record<string, string>> = [];
  for (let i = 1; i <= 60; i++) {
    mockRows.push({
      __sheetRow: String(i * 2),
      Usuario: 'PlacePet',
      Data_Hora: `2026-12-01 10:${String(i % 60).padStart(2, '0')}:00`,
      Autor: i % 2 === 1 ? 'Usuario' : 'IA',
      Mensagem: `Mensagem PlacePet #${i}`,
    });
    mockRows.push({
      __sheetRow: String(i * 2 + 1),
      Usuario: 'Pethub',
      Data_Hora: `2026-12-01 11:${String(i % 60).padStart(2, '0')}:00`,
      Autor: 'Usuario',
      Mensagem: `Segredo Pethub #${i}`,
    });
  }

  const placePetHistory = parseChatHistoryRows(mockRows, 'placepet', 50);
  assert.equal(placePetHistory.length, 50);
  assert.ok(
    placePetHistory.every((m) => m.usuario.toLowerCase() === 'placepet'),
    'Deve filtrar estritamente por PlacePet'
  );
  assert.ok(
    placePetHistory.every((m) => !m.mensagem.includes('Pethub')),
    'Nao deve vazar mensagens da Pethub'
  );
  assert.equal(placePetHistory[0].mensagem, 'Mensagem PlacePet #11');
  assert.equal(placePetHistory[49].mensagem, 'Mensagem PlacePet #60');
  assert.equal(placePetHistory[0].autor, 'Usuario');
  assert.equal(placePetHistory[1].autor, 'IA');

  const pethubHistory = parseChatHistoryRows(mockRows, 'Pethub', 50);
  assert.equal(pethubHistory.length, 50);
  assert.ok(pethubHistory.every((m) => m.mensagem.includes('Pethub')));
});

test('buildConsultantOperationContextSummary and buildConsultantFallbackReply include real BRL operation metrics', async () => {
  const {
    buildConsultantOperationContextSummary,
    buildConsultantFallbackReply,
  } = await import('./ecommerceLogic.js');

  const sampleInv: InventoryCostItem[] = [
    {
      id: 'inv-1',
      usuario: 'PlacePet',
      sku: 'PP-RAC-15',
      titulo: 'Ração Golden Fórmula 15kg',
      categoria: 'Ração',
      marketplace: 'Mercado Livre',
      estoqueAtual: 24,
      custoCompra: 88.5,
      pesoKg: 15,
      impostoPct: 6,
      precoVendaAtual: 164.9,
      url: 'https://www.mercadolivre.com.br/',
      atualizadoEmBr: '2026-12-01 09:00:00',
    },
  ];

  const ctx = buildConsultantOperationContextSummary({
    usuario: 'PlacePet',
    listings: INITIAL_LISTINGS,
    storeCompetitors: RANKING_STORE_SEED,
    catalogAudits: [],
    marketSweeps: [],
    inventoryItems: sampleInv,
  });

  assert.ok(ctx.summaryText.includes('PlacePet'));
  assert.ok(ctx.summaryText.includes('R$'));
  assert.ok(ctx.summaryText.includes('PP-RAC-15'));
  assert.ok(ctx.contextMeta.meusAnunciosCount >= 1);
  assert.ok(ctx.contextMeta.concorrentesCount >= 1);
  assert.equal(ctx.contextMeta.estoqueCount, 1);

  const fallback = buildConsultantFallbackReply({
    question: '📊 Analisar meus anúncios e apontar onde ganhar mais lucro',
    usuario: 'PlacePet',
    listings: INITIAL_LISTINGS,
    storeCompetitors: RANKING_STORE_SEED,
    inventoryItems: sampleInv,
    marketSweeps: [],
  });
  assert.ok(fallback.includes('PlacePet'));
  assert.ok(fallback.includes('R$'));
});

test('parseInventoryRowsMatrix & SheetJS xlsx round-trip map Portuguese headers, R$ currency, and grams-to-kg accurately', async () => {
  const XLSX = await import('xlsx');
  const {
    parseInventoryCsvText,
    parseInventoryRowsMatrix,
    parseInventoryWeightToKg,
    buildInventoryProfitInsights,
  } = await import('./ecommerceLogic.js');

  assert.equal(parseInventoryWeightToKg('850', 'Peso_volumetria_g', 1), 0.85);
  assert.equal(parseInventoryWeightToKg(15000, 'Peso (g)', 1), 15);
  assert.equal(parseInventoryWeightToKg('15', 'Peso_Kg', 1), 15);
  assert.equal(parseInventoryWeightToKg('350g', 'Peso Bruto', 1), 0.35);

  const csvSemicolon = [
    'Código;Descrição;Preço de Custo;Peso (g);Saldo;Preço Atual ML',
    'PET-VIT-1;Suplemento Vitamínico Cães 120ml;R$ 12,50;350;40;R$ 49,90',
    'PET-RAC-15;Ração Premier Golden 15kg Frango;R$ 95,00;15000;12;R$ 169,90',
  ].join('\n');

  const parsedCsv = parseInventoryCsvText(csvSemicolon, 'PlacePet');
  assert.equal(parsedCsv.length, 2);
  assert.equal(parsedCsv[0].sku, 'PET-VIT-1');
  assert.equal(parsedCsv[0].custoCompra, 12.5);
  assert.equal(parsedCsv[0].pesoKg, 0.35);
  assert.equal(parsedCsv[0].estoqueAtual, 40);
  assert.equal(parsedCsv[0].precoVendaAtual, 49.9);
  assert.equal(parsedCsv[1].custoCompra, 95);
  assert.equal(parsedCsv[1].pesoKg, 15);
  assert.equal(parsedCsv[1].estoqueAtual, 12);
  assert.equal(parsedCsv[1].precoVendaAtual, 169.9);

  // SheetJS .xlsx buffer round-trip with banner title row before headers
  const ws = XLSX.utils.aoa_to_sheet([
    ['Relatório de Estoque Real - PlacePet'],
    ['ID', 'Nome', 'Valor Unitário', 'Peso Líquido', 'Disponível', 'Ref. Venda'],
    ['BRQ-01', 'Mordedor Corda Dental Pet', 'R$ 8,40', 220, 30, 'R$ 34,90'],
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Estoque');
  const xlsxBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  const wbRead = XLSX.read(xlsxBuf, { type: 'buffer' });
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(
    wbRead.Sheets[wbRead.SheetNames[0]],
    { header: 1, raw: true, defval: '' }
  );
  const parsedXlsx = parseInventoryRowsMatrix(matrix, 'PlacePet');
  assert.equal(parsedXlsx.length, 1);
  assert.equal(parsedXlsx[0].sku, 'BRQ-01');
  assert.equal(parsedXlsx[0].custoCompra, 8.4);
  assert.equal(parsedXlsx[0].pesoKg, 0.22);
  assert.equal(parsedXlsx[0].estoqueAtual, 30);
  assert.equal(parsedXlsx[0].precoVendaAtual, 34.9);

  // Real capital & individualized per-SKU recommendations (no repeated boilerplate)
  const itemsWithIds = parsedCsv.map((p, idx) => ({
    ...p,
    id: `inv-${idx}`,
    sheetRow: idx + 2,
  }));
  const insights = buildInventoryProfitInsights({
    inventoryItems: itemsWithIds,
    listings: [],
    catalogAudits: [],
  });
  assert.equal(insights.length, 2);
  const capitalTotal = insights.reduce((s, r) => s + r.valorEstoqueCusto, 0);
  const unitsTotal = insights.reduce((s, r) => s + r.item.estoqueAtual, 0);
  assert.equal(capitalTotal, Number((12.5 * 40 + 95 * 12).toFixed(2)));
  assert.equal(unitsTotal, 52);
  assert.notEqual(insights[0].motivoCanalAds, insights[1].motivoCanalAds);
  assert.notDeepEqual(insights[0].ideiasInovacao, insights[1].ideiasInovacao);
});

test('detectOfferKitVsUnit distinguishes KIT offers vs single weights/dimensions and populates summary models', async () => {
  const {
    detectOfferKitVsUnit,
    buildCompetitorSummaries,
    buildCompetitiveSweepAudit,
  } = await import('./ecommerceLogic.js');

  const kit3 = detectOfferKitVsUnit('Kit 3 Areia Sílica Micro Cristais Gatos 1,8kg', '', 94.9);
  assert.equal(kit3.isKit, true);
  assert.equal(kit3.kitQuantidade, 3);
  assert.equal(kit3.tipoOferta, 'KIT');
  assert.equal(kit3.precoPorUnidade, 31.63);
  assert.equal(kit3.badgeLabel, '📦 KIT - 3 un.');

  const pack2 = detectOfferKitVsUnit('Tapete Higiênico Super Seco c/ 2 pacotes', '', 140);
  assert.equal(pack2.isKit, true);
  assert.equal(pack2.kitQuantidade, 2);
  assert.equal(pack2.precoPorUnidade, 70);

  const sache10 = detectOfferKitVsUnit('Sachê Pedigree Carne ao Molho 10 unidades', '', 39.9);
  assert.equal(sache10.isKit, true);
  assert.equal(sache10.kitQuantidade, 10);
  assert.equal(sache10.precoPorUnidade, 3.99);

  // Should NOT falsely mark weights/dimensions/ml as kits
  const unitRacao = detectOfferKitVsUnit('Ração Golden Fórmula Cães Adultos 15kg', '', 164.9);
  assert.equal(unitRacao.isKit, false);
  assert.equal(unitRacao.kitQuantidade, 1);
  assert.equal(unitRacao.tipoOferta, 'Unitário');
  assert.equal(unitRacao.precoPorUnidade, 164.9);

  const unitTapete = detectOfferKitVsUnit('Tapete Higiênico 80x60cm Slim Gel', '', 79.9);
  assert.equal(unitTapete.isKit, false);
  assert.equal(unitTapete.kitQuantidade, 1);

  const unitShampoo = detectOfferKitVsUnit('Shampoo Antipulgas Pet Clean 500ml', '', 34.9);
  assert.equal(unitShampoo.isKit, false);
  assert.equal(unitShampoo.kitQuantidade, 1);

  // Propagates into CompetitorSummaryCardModel and CompetitiveSweepAudit
  const summaries = buildCompetitorSummaries({
    listings: INITIAL_LISTINGS,
    storeCompetitors: [],
    catalogAudits: [],
    period: '30d',
  });
  const shpComp = summaries.find((s) => s.urlPrincipal.includes('654321'));
  assert.ok(shpComp);
  assert.equal(shpComp.isKit, true);
  assert.equal(shpComp.kitQuantidade, 3);
  assert.equal(shpComp.precoPorUnidade, Number((96.5 / 3).toFixed(2)));

  const audit = buildCompetitiveSweepAudit([
    {
      id: 'sw-1',
      posicao: 1,
      titulo: 'Kit 4 Antipulgas Simparic 10 a 20kg',
      vendedor: 'PetSul BR',
      marketplace: 'Mercado Livre',
      url: 'https://www.mercadolivre.com.br/',
      preco: 360,
      nota: 4.9,
      avaliacoes: 120,
      vendasEstimadas: 310,
      full: true,
      catalogo: true,
      temperatura: 92,
      temperaturaNivel: 'muito_quente',
      temperaturaLabel: '🔥 Muito Quente',
      fonte: 'HTML Direto',
    },
  ]);
  assert.ok(audit.melhorConcorrente);
  assert.equal(audit.melhorConcorrente.isKit, true);
  assert.equal(audit.melhorConcorrente.kitQuantidade, 4);
  assert.equal(audit.melhorConcorrente.precoPorUnidade, 90);
});

test('Ad Rescue fallback never leaves price, photos, or category average zeroed', async () => {
  const {
    buildFallbackAdRescueDiagnosis,
    estimateBrazilFallbackPriceFromTitle,
  } = await import('./ecommerceLogic.js');

  assert.ok(estimateBrazilFallbackPriceFromTitle('Ração Premier Golden 15kg') >= 150);
  const diag = buildFallbackAdRescueDiagnosis({
    url: 'https://produto.mercadolivre.com.br/MLB-5011229901-racao-golden-15kg',
    titulo: 'Ração Golden Fórmula Cães Adultos 15kg',
    preco: 0,
    fotos: 0,
    visitas30d: 0,
    vendas30d: 0,
  });
  assert.ok(diag.listing.preco > 0, 'Preço nunca deve ficar zerado');
  assert.ok(diag.listing.fotos >= 1, 'Quantidade de fotos nunca deve ficar zerada');
  assert.ok(diag.listing.precoMedioConcorrencia > 0, 'Média de categoria deve ser > 0');
  assert.ok(diag.listing.precoMinConcorrencia > 0);
  assert.equal(diag.listing.origemDados, 'estimativa');
  assert.equal(diag.listing.precoOrigem, 'estimativa');
  assert.equal(diag.listing.fotosOrigem, 'estimativa');
});

test('parseFlexibleNumberBr and TSV/banner inventory import preserve exact sums for units, capital, and ref sales', async () => {
  const {
    parseFlexibleNumberBr,
    parseInventoryCsvText,
    buildInventoryProfitInsights,
  } = await import('./ecommerceLogic.js');

  assert.equal(parseFlexibleNumberBr('R$ 1.250,50'), 1250.5);
  assert.equal(parseFlexibleNumberBr('1.250.000'), 1250000);
  assert.equal(parseFlexibleNumberBr('R$ 1.250'), 1250);
  assert.equal(parseFlexibleNumberBr('1,250.50'), 1250.5);
  assert.equal(parseFlexibleNumberBr('89,90'), 89.9);

  // TSV with leading banner title line (no delimiter on line 1)
  const tsvWithBanner = [
    'RELATORIO DE ESTOQUE CONTABIL PLACEPET',
    'SKU\tProduto\tQuantidade\tCusto Unitário\tPeso (g)\tPreço Venda\tTotal Custo',
    'SKU-10\tRação Golden 15kg\t10\tR$ 100,00\t15000\tR$ 165,00\tR$ 1.000,00',
    'SKU-20\tKit 2 Tapete Higiênico 30un\t5\tR$ 1.250,50\t2400\tR$ 1.800,00\tR$ 6.252,50',
  ].join('\n');

  const parsed = parseInventoryCsvText(tsvWithBanner, 'PlacePet');
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].estoqueAtual, 10);
  assert.equal(parsed[0].custoCompra, 100);
  assert.equal(parsed[0].precoVendaAtual, 165);
  assert.equal(parsed[1].estoqueAtual, 5);
  assert.equal(parsed[1].custoCompra, 1250.5);
  assert.equal(parsed[1].precoVendaAtual, 1800);

  const insights = buildInventoryProfitInsights({
    inventoryItems: parsed.map((p, i) => ({ ...p, id: `t-${i}`, sheetRow: i + 2 })),
    listings: [],
    catalogAudits: [],
  });
  const totalUnidades = insights.reduce((s, r) => s + r.item.estoqueAtual, 0);
  const capitalInvestido = insights.reduce((s, r) => s + r.valorEstoqueCusto, 0);
  const valorTotalRefVenda = insights.reduce((s, r) => s + r.faturamentoPotencialEstoque, 0);

  assert.equal(totalUnidades, 15);
  assert.equal(capitalInvestido, Number((10 * 100 + 5 * 1250.5).toFixed(2)));
  assert.equal(valorTotalRefVenda, Number((10 * 165 + 5 * 1800).toFixed(2)));
});

test('parseNumeroBR, prepareInventoryImportTable, and applyConfirmedInventoryMapping keep 1.699,00 in Cost, keep real titles, and protect Estoque', async () => {
  const {
    parseNumeroBR,
    prepareInventoryImportTable,
    applyConfirmedInventoryMapping,
  } = await import('./ecommerceLogic.js');

  assert.equal(parseNumeroBR('1.699,00'), 1699);
  assert.equal(parseNumeroBR('R$ 1.699,00'), 1699);
  assert.equal(parseNumeroBR('1.250.000'), 1250000);
  assert.equal(parseNumeroBR('12,50'), 12.5);
  assert.equal(parseNumeroBR('350 g'), 350);

  // Planilha com cabeçalhos ambíguos onde "Qtd" está separado de "Valor" com R$ 1.699,00
  const matrix = [
    ['Item ID', 'Descrição Comercial', 'Investimento Un.', 'Qtd Disp.', 'Peso'],
    ['23', 'Fonte Bebedouro Inox Gatos Silenciosa 2L', 'R$ 1.699,00', '12', '1200g'],
    ['24', 'Ração Premier Formula Cães Adultos 15kg', '149,90', '8', '15kg'],
  ];

  const prepared = prepareInventoryImportTable(matrix);
  assert.equal(prepared.hasDetectedHeader, true);
  assert.equal(prepared.suggestedMapping.tituloCol, 1);
  assert.equal(prepared.suggestedMapping.custoCol, 2);
  assert.equal(prepared.suggestedMapping.estoqueCol, 3);

  const items = applyConfirmedInventoryMapping({
    rows: prepared.rows,
    headers: prepared.headers,
    mapping: { ...prepared.suggestedMapping, pesoUnitMode: 'auto' },
    usuario: 'PlacePet',
  });

  assert.equal(items.length, 2);
  assert.equal(items[0].sku, '23');
  assert.equal(items[0].titulo, 'Fonte Bebedouro Inox Gatos Silenciosa 2L');
  assert.ok(!/produto\s*23/i.test(items[0].titulo));
  assert.equal(items[0].custoCompra, 1699);
  assert.equal(items[0].estoqueAtual, 12);
  assert.equal(items[0].pesoKg, 1.2);
  assert.equal(items[1].custoCompra, 149.9);
  assert.equal(items[1].estoqueAtual, 8);
  assert.equal(items[1].pesoKg, 15);
});

test('evaluateMultiChannelAdsFit and buildInventoryProfitInsights avoid 89.90 default and distribute across ML, Shopee, and Magalu', async () => {
  const {
    evaluateMultiChannelAdsFit,
    buildInventoryProfitInsights,
  } = await import('./ecommerceLogic.js');

  const mlFit = evaluateMultiChannelAdsFit({
    titulo: 'Antipulgas Simparic 10 a 20kg Caixa 3 Comprimidos',
    categoria: 'Medicamento',
    pesoKg: 0.25,
    precoReferencia: 215,
    custoCompra: 112,
    impostoPct: 6,
    fullAtivo: true,
    matchedInCatalog: true,
  });
  assert.equal(mlFit.winner, 'Mercado Livre Ads');

  const shopeeFit = evaluateMultiChannelAdsFit({
    titulo: 'Kit 3 Brinquedo Corda Mordedor Petisco Pet',
    categoria: 'Brinquedo',
    pesoKg: 0.4,
    precoReferencia: 34.9,
    custoCompra: 11,
    impostoPct: 6,
    fullAtivo: false,
    matchedInCatalog: false,
  });
  assert.equal(shopeeFit.winner, 'Shopee Ads');

  const magaluFit = evaluateMultiChannelAdsFit({
    titulo: 'Caminha Grande Casa Pet Arranhador Torre 15kg',
    categoria: 'Acessórios Pet',
    pesoKg: 8.5,
    precoReferencia: 289.9,
    custoCompra: 135,
    impostoPct: 6,
    fullAtivo: false,
    matchedInCatalog: false,
  });
  assert.equal(magaluFit.winner, 'Magalu Ads');

  // Sem precoVendaAtual: usa Média BR do override (não 89,90 fixo) com badge leitura_direta
  const unlinkedInsights = buildInventoryProfitInsights({
    inventoryItems: [
      {
        id: 'u1',
        usuario: 'PlacePet',
        sku: 'ANT-20',
        titulo: 'Antipulgas Simparic Cães 10 a 20kg 3 Comprimidos',
        categoria: 'Medicamento',
        marketplace: 'Mercado Livre',
        estoqueAtual: 14,
        custoCompra: 110,
        pesoKg: 0.2,
        impostoPct: 6,
        precoVendaAtual: 0,
        url: '',
        atualizadoEmBr: '02/12/2026 09:00',
      },
    ],
    listings: [],
    catalogAudits: [],
    thermometerOverrides: [
      {
        skuOrTitle: 'ANT-20',
        intensidadeBusca: 88,
        precoMercadoMedio: 214.5,
        precoMercadoOrigem: 'leitura_direta',
        fontesMercado: ['Mercado Livre BR', 'Magalu BR'],
        scoresPorCanal: { mercadolivre: 89, shopee: 64, magalu: 71 },
        canalSugerido: 'Mercado Livre Ads',
      },
    ],
  });

  assert.equal(unlinkedInsights[0].precoReferencia, 214.5);
  assert.equal(unlinkedInsights[0].precoReferenciaOrigem, 'leitura_direta');
  assert.equal(unlinkedInsights[0].precoMercadoMedio, 214.5);
  assert.equal(unlinkedInsights[0].canalRecomendadoAds, 'Mercado Livre Ads');
  assert.notEqual(unlinkedInsights[0].precoReferencia, 89.9);
});

test('parseMercadoLivrePerformanceMatrix skips 5 top info rows, parses BRL/percentages, and parseUpsellerSkuMapMatrix + buildStoreReportsExecutiveData compute all 5 reports', async () => {
  const {
    findMlPerformanceHeaderRowIndex,
    parseMercadoLivrePerformanceMatrix,
    parseUpsellerSkuMapMatrix,
    buildStoreReportsExecutiveData,
  } = await import('./ecommerceLogic.js');

  // Simula exportação real do Mercado Livre com 5 linhas informativas no topo
  const mlMatrix: unknown[][] = [
    ['Relatório de Desempenho de Anúncios - Mercado Livre Brasil'],
    ['Período: Últimos 30 dias'],
    ['Conta: PlacePet Oficial'],
    ['Moeda: BRL (R$)'],
    [''],
    [
      'ID do anúncio',
      'Anúncio',
      'Status atual',
      'Variação',
      'SKU',
      'Qualidade do anúncio',
      'Visitas únicas',
      'Quantidade de vendas',
      'Unidades vendidas',
      'Vendas brutas (BRL)',
      '% de participação',
      'Conversão de visitas em vendas',
      'Total de opiniões',
      'Opiniões ruins',
      'Opiniões boas',
      'Logística',
    ],
    [
      'MLB-3910001122',
      'Ração Golden Formula Cães Adultos 15kg Frango',
      'Ativo',
      '15kg',
      'PET-RAC-15',
      'Profissional',
      '1.250',
      '18',
      '22',
      'R$ 2.094,00',
      '55,2%',
      '1,44%',
      '40',
      '1',
      '39',
      'FULL',
    ],
    [
      'MLB-3910003344',
      'Kit 2 Tapete Higiênico Super Seco 30 Unidades',
      'Inativo',
      'Kit 2',
      'PET-TAP-2',
      'Profissional',
      '320',
      '14',
      '14',
      '1.699,00',
      '44,8%',
      '4,38%',
      '18',
      '0',
      '18',
      'FULL',
    ],
    [
      'MLB-3910005566',
      'Brinquedo Mordedor Corda Nylon Cães Pequenos',
      'Ativo',
      '-',
      'PET-BRQ-1',
      'Básica',
      '210',
      '0',
      '0',
      'R$ 0,00',
      '0%',
      '0%',
      '5',
      '3',
      '2',
      'Normal',
    ],
  ];

  assert.equal(findMlPerformanceHeaderRowIndex(mlMatrix), 5);

  const mlRows = parseMercadoLivrePerformanceMatrix(mlMatrix, 'PlacePet', '02/12/2026 09:00');
  assert.equal(mlRows.length, 3);
  assert.equal(mlRows[0].idAnuncio, 'MLB3910001122');
  assert.equal(mlRows[0].vendasBrutasBrl, 2094);
  assert.equal(mlRows[0].participacaoPct, 55.2);
  assert.equal(mlRows[0].conversaoVisitasVendasPct, 1.44);
  assert.equal(mlRows[0].visitasUnicas, 1250);
  assert.equal(mlRows[0].logisticaTipo, 'FULL');

  assert.equal(mlRows[1].vendasBrutasBrl, 1699);
  assert.equal(mlRows[1].statusAtual, 'Inativo');

  assert.equal(mlRows[2].qualidadeAnuncio, 'Básica');
  assert.equal(mlRows[2].opinioesRuins, 3);
  assert.equal(mlRows[2].visitasUnicas, 210);
  assert.equal(mlRows[2].unidadesVendidas, 0);

  // UpSeller SKU_Map_Relationship
  const upsellerMatrix: unknown[][] = [
    [
      'SKU',
      'Mapeado SKU do Anúncio',
      'Variante',
      'ID do Anúncio',
      'ID da Variante',
      'Nome da Loja',
      'Atualizado',
    ],
    [
      'PET-RAC-15',
      'PET-RAC-15-ML',
      '15kg Frango',
      'MLB3910001122',
      'VAR-1',
      'PlacePet Mercado Livre',
      '2026-12-01',
    ],
    [
      'PET-RAC-15',
      'PET-RAC-15-SHP',
      '15kg Frango',
      '2288991100',
      'VAR-2',
      'PlacePet Shopee Oficial',
      '2026-12-01',
    ],
    [
      'PET-TAP-2',
      'PET-TAP-2-ML',
      'Kit 2',
      'MLB3910003344',
      'VAR-3',
      'PlacePet Mercado Livre',
      '2026-12-01',
    ],
  ];

  const upsellerRows = parseUpsellerSkuMapMatrix(upsellerMatrix, 'PlacePet', '02/12/2026 09:00');
  assert.equal(upsellerRows.length, 3);
  assert.equal(upsellerRows[0].marketplace, 'Mercado Livre');
  assert.equal(upsellerRows[1].marketplace, 'Shopee');

  const execReport = buildStoreReportsExecutiveData({
    mlPerformance: mlRows,
    upsellerSkuMap: upsellerRows,
    inventoryItems: [],
    listings: [],
    catalogAudits: [],
  });

  // 1) Categorias
  assert.ok(execReport.composicaoCategorias.length >= 2);
  assert.equal(execReport.faturamentoBrutoTotalBrl, 3793);

  // 2) Campeão Inativo detectado
  assert.equal(execReport.campeoesInativosAlert.length, 1);
  assert.equal(execReport.campeoesInativosAlert[0].idAnuncio, 'MLB3910003344');
  assert.equal(execReport.maisVendidos[1].kitInfo.isKit, true);

  // 3) Oportunidades Multicanal: PET-RAC-15 vende em ML + Shopee, falta Magalu; PET-TAP-2 só ML, falta Shopee + Magalu
  const racOpp = execReport.oportunidadesMulticanal.find((o) => o.sku === 'PET-RAC-15');
  assert.ok(racOpp);
  assert.deepEqual(racOpp.canaisFaltantes, ['Magalu']);

  const tapOpp = execReport.oportunidadesMulticanal.find((o) => o.sku === 'PET-TAP-2');
  assert.ok(tapOpp);
  assert.deepEqual(tapOpp.canaisFaltantes, ['Shopee', 'Magalu']);

  // 4) Logística FULL vs Normal
  assert.equal(execReport.desempenhoEnvios.full.qtdAnuncios, 2);
  assert.equal(execReport.desempenhoEnvios.normal.qtdAnuncios, 1);
  assert.ok(execReport.desempenhoEnvios.alertasAtrasoLogistica.length >= 1);

  // 5) Anúncios com problemas & saúde
  assert.equal(execReport.anunciosProblemasSaude.visitasSemVenda.length, 1);
  assert.equal(execReport.anunciosProblemasSaude.qualidadeBasica.length, 1);
  assert.equal(execReport.anunciosProblemasSaude.opinioesRuinsList.length, 2);
  assert.equal(execReport.anunciosProblemasSaude.visitasDesperdicadas, 210);
});

test('prepareInventoryImportTable & mergeInventoryBatchWithExisting merge sequential UpSeller and Cost/Stock sheets by SKU without duplication or zeroing saved costs', async () => {
  const {
    prepareInventoryImportTable,
    applyConfirmedInventoryMapping,
    mergeInventoryBatchWithExisting,
    parseUpsellerSkuMapMatrix,
  } = await import('./ecommerceLogic.js');

  const upsellerMatrix: unknown[][] = [
    [
      'SKU',
      'Mapeado SKU do Anúncio',
      'Variante',
      'ID do Anúncio',
      'ID da Variante',
      'Nome da Loja',
      'Atualizado',
    ],
    [
      'PET-RAC-15',
      'PET-RAC-15-ML',
      '15kg Frango',
      'MLB3910001122',
      '10998877',
      'PlacePet Mercado Livre',
      '2026-12-01',
    ],
    [
      'PET-RAC-15',
      'PET-RAC-15-SHP',
      '15kg Frango',
      '2288991100',
      '99887766',
      'PlacePet Shopee Oficial',
      '2026-12-01',
    ],
  ];

  // 1) Guardas de coluna no SKU_Map_Relationship: IDs nunca viram Estoque/Custo e Nome da Loja não vira Título
  const preparedUp = prepareInventoryImportTable(upsellerMatrix);
  assert.equal(preparedUp.suggestedMapping.tituloCol, -1);
  assert.equal(preparedUp.suggestedMapping.skuCol, 0);
  assert.equal(preparedUp.suggestedMapping.estoqueCol, -1);
  assert.equal(preparedUp.suggestedMapping.custoCol, -1);
  assert.equal(preparedUp.suggestedMapping.marketplaceCol, 5);
  assert.equal(preparedUp.suggestedMapping.urlCol, 3);

  const upsellerDrafts = applyConfirmedInventoryMapping({
    rows: preparedUp.rows,
    headers: preparedUp.headers,
    mapping: preparedUp.suggestedMapping,
    usuario: 'PlacePet',
  });
  assert.equal(upsellerDrafts.length, 2);
  assert.equal(upsellerDrafts[0].providedFields?.titulo, false);
  assert.equal(upsellerDrafts[0].providedFields?.custoCompra, false);
  assert.equal(upsellerDrafts[0].providedFields?.estoqueAtual, false);
  assert.equal(
    upsellerDrafts[0].url,
    'https://produto.mercadolivre.com.br/MLB-3910001122'
  );

  // Deduplica linhas do mesmo SKU na mesma importação
  const firstStep = mergeInventoryBatchWithExisting({
    existingRows: [],
    incomingItems: upsellerDrafts,
  });
  assert.equal(firstStep.toUpdate.length, 0);
  assert.equal(firstStep.toAppend.length, 1);
  assert.equal(firstStep.toAppend[0].sku, 'PET-RAC-15');
  assert.equal(
    firstStep.toAppend[0].url,
    'https://produto.mercadolivre.com.br/MLB-3910001122'
  );

  // Simula registro salvo na planilha com sheetRow = 2 e depois upload de Custo e Saldo
  const savedAfterStep1 = [
    {
      ...firstStep.toAppend[0],
      sheetRow: 2,
    },
  ];

  const costStockMatrix: unknown[][] = [
    ['SKU', 'Produto', 'Custo Unitário (R$)', 'Saldo', 'Peso (kg)', 'Preço Venda'],
    ['PET-RAC-15', 'Ração Golden Special 15kg Frango', 'R$ 92,50', '28', '15', '159,90'],
  ];
  const preparedCost = prepareInventoryImportTable(costStockMatrix);
  const costDrafts = applyConfirmedInventoryMapping({
    rows: preparedCost.rows,
    headers: preparedCost.headers,
    mapping: preparedCost.suggestedMapping,
    usuario: 'PlacePet',
  });

  const secondStep = mergeInventoryBatchWithExisting({
    existingRows: savedAfterStep1,
    incomingItems: costDrafts,
  });
  assert.equal(secondStep.toAppend.length, 0);
  assert.equal(secondStep.toUpdate.length, 1);
  assert.equal(secondStep.toUpdate[0].sheetRow, 2);
  assert.equal(secondStep.toUpdate[0].item.titulo, 'Ração Golden Special 15kg Frango');
  assert.equal(secondStep.toUpdate[0].item.custoCompra, 92.5);
  assert.equal(secondStep.toUpdate[0].item.estoqueAtual, 28);
  assert.equal(secondStep.toUpdate[0].item.pesoKg, 15);
  assert.equal(secondStep.toUpdate[0].item.precoVendaAtual, 159.9);
  assert.equal(
    secondStep.toUpdate[0].item.url,
    'https://produto.mercadolivre.com.br/MLB-3910001122'
  );

  // 2) Ordem inversa: Custo e Saldo já salvos -> depois sobe SKU_Map_Relationship sem zerar custos/estoque/título!
  const reverseMerge = mergeInventoryBatchWithExisting({
    existingRows: [
      {
        id: 'inv-5',
        sheetRow: 5,
        usuario: 'PlacePet',
        sku: 'PET-RAC-15',
        titulo: 'Ração Golden Special 15kg Frango',
        categoria: 'Ração',
        marketplace: 'Mercado Livre',
        estoqueAtual: 28,
        custoCompra: 92.5,
        pesoKg: 15,
        impostoPct: 6,
        precoVendaAtual: 159.9,
        url: '',
        atualizadoEmBr: '02/12/2026 09:00',
      },
    ],
    incomingItems: upsellerDrafts,
  });
  assert.equal(reverseMerge.toAppend.length, 0);
  assert.equal(reverseMerge.toUpdate.length, 1);
  const mergedRev = reverseMerge.toUpdate[0].item;
  assert.equal(mergedRev.titulo, 'Ração Golden Special 15kg Frango');
  assert.equal(mergedRev.custoCompra, 92.5);
  assert.equal(mergedRev.estoqueAtual, 28);
  assert.equal(mergedRev.pesoKg, 15);
  assert.equal(mergedRev.precoVendaAtual, 159.9);
  assert.equal(
    mergedRev.url,
    'https://produto.mercadolivre.com.br/MLB-3910001122'
  );

  // 3) Cruzamento via Mapa_SKUs_UpSeller quando a planilha traz o SKU mapeado do anúncio (PET-RAC-15-ML)
  const upsellerRows = parseUpsellerSkuMapMatrix(
    upsellerMatrix,
    'PlacePet',
    '02/12/2026 09:30'
  );
  const mappedAliasMerge = mergeInventoryBatchWithExisting({
    existingRows: [
      {
        ...mergedRev,
        sheetRow: 5,
        custoCompra: 92.5,
        estoqueAtual: 28,
      },
    ],
    incomingItems: [
      {
        usuario: 'PlacePet',
        sku: 'PET-RAC-15-ML',
        titulo: 'PET-RAC-15-ML',
        categoria: 'Ração',
        marketplace: 'Mercado Livre',
        estoqueAtual: 42,
        custoCompra: 0,
        pesoKg: 1.5,
        impostoPct: 6,
        precoVendaAtual: 164.9,
        url: '',
        atualizadoEmBr: '02/12/2026 09:40',
        providedFields: {
          titulo: false,
          sku: true,
          estoqueAtual: true,
          custoCompra: false,
          pesoKg: false,
          precoVendaAtual: true,
        },
      },
    ],
    upsellerSkuMap: upsellerRows,
  });

  assert.equal(mappedAliasMerge.toAppend.length, 0);
  assert.equal(mappedAliasMerge.toUpdate.length, 1);
  assert.equal(mappedAliasMerge.toUpdate[0].item.sku, 'PET-RAC-15');
  assert.equal(
    mappedAliasMerge.toUpdate[0].item.titulo,
    'Ração Golden Special 15kg Frango'
  );
  assert.equal(mappedAliasMerge.toUpdate[0].item.custoCompra, 92.5);
  assert.equal(mappedAliasMerge.toUpdate[0].item.estoqueAtual, 42);
  assert.equal(mappedAliasMerge.toUpdate[0].item.pesoKg, 15);
  assert.equal(mappedAliasMerge.toUpdate[0].item.precoVendaAtual, 164.9);
});

test('parseMercadoLivreExtensionItem extracts ML attributes, validates UNITS_PER_PACK against title, tags Leitura Direta, and never uses sold_quantity for 7d/30d', async () => {
  const {
    parseMercadoLivreExtensionItem,
    computeListingChangelogDiffs,
  } = await import('./ecommerceLogic.js');

  // 1) Kit real onde UNITS_PER_PACK=1 no ML mas título informa "Kit 3 Unidades", além de sold_quantity alto (vitalício)
  const kitParsed = parseMercadoLivreExtensionItem(
    {
      id: 'MLB3910008899',
      title: 'Kit 3 Tapetes Higiênicos Super Premium 80x60cm',
      permalink: 'https://produto.mercadolivre.com.br/MLB-3910008899-kit-3-tapetes',
      status: 'active',
      seller_id: 3661150964,
      category_id: 'MLB1234',
      price: 189.9,
      available_quantity: 42,
      sold_quantity: 4820,
      listing_type_id: 'gold_pro',
      pictures: [
        { id: '1', secure_url: 'https://http2.mlstatic.com/1.jpg' },
        { id: '2', secure_url: 'https://http2.mlstatic.com/2.jpg' },
        { id: '3', secure_url: 'https://http2.mlstatic.com/3.jpg' },
      ],
      catalog_listing: true,
      catalog_product_id: 'MLBCP9988',
      shipping: {
        mode: 'me2',
        logistic_type: 'fulfillment',
        free_shipping: true,
        dimensions: null,
      },
      attributes: [
        { id: 'SELLER_SKU', value_name: 'PET-TAP-KIT3' },
        { id: 'SALE_FORMAT', value_name: 'Kit' },
        { id: 'UNITS_PER_PACK', value_name: '1' },
        { id: 'SELLER_PACKAGE_WEIGHT', value_struct: { number: 2450, unit: 'g' } },
        { id: 'SELLER_PACKAGE_HEIGHT', value_struct: { number: 18, unit: 'cm' } },
        { id: 'SELLER_PACKAGE_WIDTH', value_struct: { number: 32, unit: 'cm' } },
        { id: 'SELLER_PACKAGE_LENGTH', value_struct: { number: 40, unit: 'cm' } },
      ],
    },
    { contaId: 'ML-PLACEPET-01', nowBr: '2026-12-10 13:30:00' }
  );

  assert.equal(kitParsed.id, 'MLB3910008899');
  assert.equal(kitParsed.contaId, 'ML-PLACEPET-01');
  assert.equal(kitParsed.sellerId, '3661150964');
  assert.equal(kitParsed.categoryId, 'MLB1234');
  assert.equal(kitParsed.sellerSku, 'PET-TAP-KIT3');
  assert.equal(kitParsed.saleFormat, 'Kit');
  assert.equal(kitParsed.unitsPerPack, 3);
  assert.equal(kitParsed.unitsValidationStatus, 'ajustado_pelo_titulo');
  assert.equal(kitParsed.packageWeightKg, 2.45);
  assert.equal(kitParsed.packageDimensions.formattedCm, '18x32x40 cm');
  assert.equal(kitParsed.qtdFotos, 3);
  assert.equal(kitParsed.full, true);
  assert.equal(kitParsed.freeShipping, true);
  assert.equal(kitParsed.catalogListing, true);
  assert.equal(kitParsed.catalogProductId, 'MLBCP9988');
  assert.equal(kitParsed.tipoAnuncio, 'Premium');
  assert.equal(kitParsed.origemDados, 'leitura_direta');
  assert.equal(kitParsed.origemDadosLabel, '🟢 Leitura Direta');
  // Regra crítica: sold_quantity NUNCA vira venda de 7d ou 30d
  assert.equal(kitParsed.soldQuantityHistorico, 4820);
  assert.equal(kitParsed.vendas7d, 0);
  assert.equal(kitParsed.vendas30d, 0);

  // 2) Produto unitário 15kg com UNITS_PER_PACK incorreto = 15 no ML -> corrigido para 1 unidade
  const singleUnitParsed = parseMercadoLivreExtensionItem({
    id: 'MLB44556677',
    title: 'Ração Golden Formula Cães Adultos Frango 15kg',
    price: 169.9,
    available_quantity: 12,
    sold_quantity: 950,
    listing_type_id: 'gold_special',
    pictures: [{ url: 'https://http2.mlstatic.com/racao.jpg' }],
    shipping: {
      mode: 'me2',
      logistic_type: 'xd_drop_off',
      free_shipping: true,
      dimensions: '20x40x60,15200',
    },
    attributes: [
      { id: 'SELLER_SKU', value_name: 'PET-RAC-15' },
      { id: 'SALE_FORMAT', value_name: 'Unidade' },
      { id: 'UNITS_PER_PACK', value_name: '15' },
    ],
  });

  assert.equal(singleUnitParsed.unitsPerPack, 1);
  assert.equal(singleUnitParsed.unitsValidationStatus, 'corrigido_para_unitario');
  assert.equal(singleUnitParsed.packageWeightKg, 15.2);
  assert.equal(singleUnitParsed.packageDimensions.formattedCm, '20x40x60 cm');
  assert.equal(singleUnitParsed.vendas7d, 0);
  assert.equal(singleUnitParsed.vendas30d, 0);

  // 3) Diffs de preço, estoque, logística, título, fotos e status para Changelog_Anuncios
  const initDiff = computeListingChangelogDiffs(null, {
    preco: 189.9,
    estoque: 42,
    logistica: 'FULL | Frete Grátis (me2)',
    titulo: 'Kit 3 Tapetes Higiênicos',
    qtdFotos: 3,
    status: 'active',
  });
  assert.equal(initDiff.length, 1);
  assert.equal(initDiff[0].campo, 'Importacao_Inicial');

  const noDiff = computeListingChangelogDiffs(
    {
      preco: 189.9,
      estoque: 42,
      logistica: 'FULL | Frete Grátis (me2)',
      titulo: 'Kit 3 Tapetes Higiênicos',
      qtdFotos: 3,
      status: 'active',
    },
    {
      preco: 189.9,
      estoque: 42,
      logistica: 'FULL | Frete Grátis (me2)',
      titulo: 'Kit 3 Tapetes Higiênicos',
      qtdFotos: 3,
      status: 'active',
    }
  );
  assert.equal(noDiff.length, 0);

  const fullDiffs = computeListingChangelogDiffs(
    {
      preco: 189.9,
      estoque: 42,
      logistica: 'FULL | Frete Grátis (me2)',
      titulo: 'Kit 3 Tapetes Higiênicos',
      qtdFotos: 3,
      status: 'active',
    },
    {
      preco: 179.9,
      estoque: 35,
      logistica: 'xd_drop_off | Frete Pago (me2)',
      titulo: 'Kit 3 Tapetes Higiênicos Super Premium 80x60cm',
      qtdFotos: 6,
      status: 'paused',
    }
  );
  assert.deepEqual(
    fullDiffs.map((d) => d.campo),
    ['Preco', 'Estoque', 'Logistica', 'Titulo', 'Qtd_Fotos', 'Status']
  );
});

import {
  buildDistinctSeoTitles60,
  buildStructuredSeoDescription,
  calculateRadarLeaderTerms,
  hasForbiddenAdRescueTitleTerm,
  isDirectMarketplaceListingUrl,
  isTitleRepeatingOriginal,
} from './ecommerceLogic';

test('buildDistinctSeoTitles60 generates 4 unique <=60 char titles without repeating original or using forbidden terms', () => {
  const original = 'Ração Golden Formula Cães Adultos Frango e Arroz 15kg';
  const titles = buildDistinctSeoTitles60({
    currentTitle: original,
    aiCandidates: [
      original, // must be rejected (exact repeat)
      'Ração Golden Formula Promoção Frete Grátis 15kg', // must be rejected (forbidden words)
      'Alimento Seco Cães Adultos Golden Frango Arroz 15kg', // valid!
    ],
    palavrasChaveReais: ['ração premium', 'cães porte médio', 'nutrição completa'],
    atributosReais: [
      { id: 'BRAND', name: 'Marca', valueName: 'Golden' },
      { id: 'NET_WEIGHT', name: 'Peso líquido', valueName: '15kg' },
      { id: 'FLAVOR', name: 'Sabor', valueName: 'Frango e Arroz' },
      { id: 'PET_TYPE', name: 'Espécie', valueName: 'Cães Adultos' },
    ],
    concorrentesTitulos: [
      'Ração Cachorro Adulto Golden Carne 15kg Saco Lacrado',
    ],
  });

  assert.equal(titles.length, 4);
  const seen = new Set<string>();
  for (const t of titles) {
    assert.ok(t.length >= 14 && t.length <= 60, `Title length out of range: ${t}`);
    assert.equal(isTitleRepeatingOriginal(t, original), false, `Title repeated original: ${t}`);
    assert.equal(hasForbiddenAdRescueTitleTerm(t), false, `Title had forbidden term: ${t}`);
    assert.equal(seen.has(t.toLowerCase()), false, `Duplicate title: ${t}`);
    seen.add(t.toLowerCase());
  }
});

test('buildStructuredSeoDescription includes benefits, real technical specs, packaging, and warranty/shipping', () => {
  const desc = buildStructuredSeoDescription({
    titulo: 'Comedouro Elevado Inox Duplo Gatos 300ml',
    full: true,
    atributosReais: [
      { id: 'BRAND', name: 'Marca', valueName: 'PetConfort' },
      { id: 'MATERIAL', name: 'Material', valueName: 'Aço Inox e MDF' },
      { id: 'VOLUME_CAPACITY', name: 'Capacidade', valueName: '300 ml por tigela' },
    ],
    palavrasChaveReais: ['ergonômico', 'antiformiga'],
  });

  assert.ok(desc.includes('PRINCIPAIS BENEFÍCIOS:'));
  assert.ok(desc.includes('ESPECIFICAÇÕES TÉCNICAS:'));
  assert.ok(desc.includes('CONTEÚDO DA EMBALAGEM:'));
  assert.ok(desc.includes('GARANTIA E ENVIO:'));
  assert.ok(desc.includes('Marca: PetConfort'));
  assert.ok(desc.includes('Material: Aço Inox e MDF'));
  assert.ok(desc.includes('Envio Full'));
});

test('isDirectMarketplaceListingUrl accepts real item permalinks and blocks generic search URLs, while calculateRadarLeaderTerms counts frequent title terms', () => {
  assert.equal(
    isDirectMarketplaceListingUrl('https://produto.mercadolivre.com.br/MLB-4120983110-tapete-higienico-_JM'),
    true
  );
  assert.equal(
    isDirectMarketplaceListingUrl('https://www.mercadolivre.com.br/racao-golden/p/MLB23456789'),
    true
  );
  assert.equal(
    isDirectMarketplaceListingUrl('https://lista.mercadolivre.com.br/racao-golden-15kg'),
    false
  );

  const terms = calculateRadarLeaderTerms(
    [
      {
        id: '1',
        posicao: 1,
        titulo: 'Ração Golden Formula Cães Adultos 15kg',
        vendedor: 'Loja A',
        marketplace: 'Mercado Livre',
        url: 'https://produto.mercadolivre.com.br/MLB-1111111',
        preco: 150,
        nota: 4.9,
        avaliacoes: 50,
        vendasEstimadas: 100,
        full: true,
        catalogo: true,
        temperatura: 90,
        temperaturaNivel: 'muito_quente',
        temperaturaLabel: '🔥 Muito Quente',
        fonte: 'Mercado Livre API Oficial (/sites/MLB/search)',
      },
      {
        id: '2',
        posicao: 2,
        titulo: 'Ração Golden Special Cães Adultos 15kg',
        vendedor: 'Loja B',
        marketplace: 'Mercado Livre',
        url: 'https://produto.mercadolivre.com.br/MLB-2222222',
        preco: 145,
        nota: 4.8,
        avaliacoes: 40,
        vendasEstimadas: 80,
        full: true,
        catalogo: false,
        temperatura: 85,
        temperaturaNivel: 'muito_quente',
        temperaturaLabel: '🔥 Muito Quente',
        fonte: 'Mercado Livre API Oficial (/sites/MLB/search)',
      },
    ],
    5
  );
  assert.ok(terms.some((t) => t.termo.includes('golden') && t.count === 2));
  assert.ok(terms.some((t) => t.termo.includes('15kg') && t.count === 2));
});

import * as XLSX from 'xlsx';
import {
  buildCampaignSuggestionForListing,
  isStrictlyDirectProductPermalink,
  prepareInventoryImportTable,
  resolveListingRealCostEconomics,
} from './ecommerceLogic';

test('resolveListingRealCostEconomics never fabricates margin/ACOS without cost and matches SKU, MLB, and Mapa UpSeller', () => {
  const inventoryItems: InventoryCostItem[] = [
    {
      id: 'inv-1',
      usuario: 'LojaTeste',
      sku: 'PET-TAP-30',
      titulo: 'Tapete Higiênico 30un',
      categoria: 'Tapete Higiênico',
      marketplace: 'Mercado Livre',
      estoqueAtual: 40,
      custoCompra: 32,
      pesoKg: 1.5,
      impostoPct: 6,
      precoVendaAtual: 79.9,
      url: 'https://produto.mercadolivre.com.br/MLB-4120983110-tapete',
      atualizadoEmBr: '17/12/2026 10:00',
    },
    {
      id: 'inv-2',
      usuario: 'LojaTeste',
      sku: 'PET-ZER-00',
      titulo: 'Brinquedo Sem Custo',
      categoria: 'Brinquedo',
      marketplace: 'Mercado Livre',
      estoqueAtual: 10,
      custoCompra: 0,
      pesoKg: 0.4,
      impostoPct: 6,
      precoVendaAtual: 49.9,
      url: '',
      atualizadoEmBr: '17/12/2026 10:00',
    },
  ];

  // Missing cost -> null margin/profit/ACOS/ROAS & status_custo 'Sem Custo'
  const missing = resolveListingRealCostEconomics({
    precoVenda: 120,
    sellerSku: 'SKU-INEXISTENTE',
    itemId: 'MLB99999999',
    inventoryItems,
  });
  assert.equal(missing.status_custo, 'Sem Custo');
  assert.equal(missing.custo_real, null);
  assert.equal(missing.margem_real, null);
  assert.equal(missing.lucro_liquido, null);
  assert.equal(missing.acos_ideal, null);
  assert.equal(missing.roas_objetivo, null);

  // Explicit zero cost -> still Sem Custo
  const zeroCost = resolveListingRealCostEconomics({
    precoVenda: 49.9,
    sellerSku: 'PET-ZER-00',
    inventoryItems,
  });
  assert.equal(zeroCost.status_custo, 'Sem Custo');
  assert.equal(zeroCost.margem_real, null);

  // Direct SELLER_SKU match -> Com Custo + real margin + ROAS objetivo = 1 / margem_decimal
  const bySku = resolveListingRealCostEconomics({
    precoVenda: 100,
    sellerSku: 'PET-TAP-30',
    listingTypeId: 'gold_special',
    inventoryItems,
  });
  assert.equal(bySku.status_custo, 'Com Custo');
  assert.equal(bySku.custo_real, 32);
  assert.ok(bySku.margem_real !== null && bySku.margem_real > 0);
  assert.ok(bySku.lucro_liquido !== null && bySku.lucro_liquido > 0);
  assert.ok(bySku.roas_objetivo !== null);
  assert.equal(
    bySku.roas_objetivo,
    Number((1 / ((bySku.margem_real as number) / 100)).toFixed(2))
  );

  // Match via Mapa_SKUs_UpSeller
  const byUpsellerMap = resolveListingRealCostEconomics({
    precoVenda: 100,
    sellerSku: 'ML-ALIAS-30',
    itemId: 'MLB88887777',
    inventoryItems,
    upsellerSkuMap: [
      {
        id: 'map-1',
        usuario: 'LojaTeste',
        sku: 'PET-TAP-30',
        mapeadoSkuAnuncio: 'ML-ALIAS-30',
        variante: '',
        idAnuncio: 'MLB88887777',
        idVariante: '',
        nomeDaLoja: 'LojaTeste',
        marketplace: 'Mercado Livre',
        atualizado: '17/12/2026 10:00',
        atualizadoEmBr: '17/12/2026 10:00',
      },
    ],
  });
  assert.equal(byUpsellerMap.status_custo, 'Com Custo');
  assert.equal(byUpsellerMap.custo_real, 32);
});

test('calculateKpis and computeMyStoreGlobalStats exclude zero-cost own listings from net profit/margin calculations', () => {
  const onlyMissingCostOwn: MonitoredListing[] = [
    {
      ...INITIAL_LISTINGS[0],
      id: 'own-no-cost',
      tipo: 'Meu Anuncio',
      preco: 100,
      vendasHoje: 5,
      meuCusto: 0,
      impostoPct: 6,
      comissaoPct: 12,
      taxaFixa: 0,
      freteEstimado: 15,
    },
  ];

  const kpis = calculateKpis(onlyMissingCostOwn);
  assert.equal(kpis.faturamentoHoje, 500);
  assert.equal(kpis.lucroLiquido, 0);
  assert.equal(kpis.margemMediaPct, 0);

  const stats = computeMyStoreGlobalStats(onlyMissingCostOwn);
  assert.equal(stats.faturamentoBruto, 500);
  assert.equal(stats.lucroLiquidoReal, 0);
});

test('buildCampaignSuggestionForListing computes roas_objetivo = 1 / Margem_Liquida_Maxima and classifies actions', () => {
  const inv: InventoryCostItem[] = [
    {
      id: 'inv-high',
      usuario: 'LojaTeste',
      sku: 'SKU-HIGH',
      titulo: 'Ração Premium 15kg',
      categoria: 'Ração',
      marketplace: 'Mercado Livre',
      estoqueAtual: 20,
      custoCompra: 80,
      pesoKg: 15,
      impostoPct: 6,
      precoVendaAtual: 200,
      url: 'https://produto.mercadolivre.com.br/MLB-123456',
      atualizadoEmBr: '17/12/2026 10:00',
    },
  ];
  const econWithoutOverride = resolveListingRealCostEconomics({
    precoVenda: 200,
    sellerSku: 'SKU-HIGH',
    listingTypeId: 'gold_special',
    freteOverride: 20,
    inventoryItems: inv,
  });
  // Sem comissaoPctOverride vindo da API listing_prices, não inventa 12% fixo
  assert.equal(econWithoutOverride.comissaoPct, 0);

  const econHigh = resolveListingRealCostEconomics({
    precoVenda: 200,
    sellerSku: 'SKU-HIGH',
    listingTypeId: 'gold_special',
    comissaoPctOverride: 12,
    freteOverride: 20,
    inventoryItems: inv,
  });
  // custos = 80 + 12 (6%) + 24 (12%) + 20 = 136 -> lucro = 64 -> margem = 32% -> roas_objetivo = 1 / 0.32 = 3.13
  assert.equal(econHigh.margem_real, 32);
  assert.equal(econHigh.roas_objetivo, 3.13);

  const scale = buildCampaignSuggestionForListing({
    itemId: 'MLB123456',
    titulo: 'Ração Premium 15kg',
    sellerSku: 'SKU-HIGH',
    url: 'https://produto.mercadolivre.com.br/MLB-123456',
    preco: 200,
    visitas30d: 400,
    unidades30d: 12,
    faturamento30d: 2400,
    taxaConversaoPct: 3,
    costEcon: econHigh,
    hasActiveAd: true,
    adStats: { spend: 100, clicks: 80, impressions: 2500, revenue: 600, acos: 16.67, roas: 6.0 },
  });
  assert.equal(scale.acao_recomendada, 'Escalar');
  assert.equal(scale.roas_objetivo, 3.13);
  assert.ok(scale.orcamento_diario_sugerido >= 25);
  assert.equal(scale.link_painel_ads, 'https://www.mercadolivre.com.br/publicidade');

  const migrate = buildCampaignSuggestionForListing({
    itemId: 'MLB123456',
    titulo: 'Ração Premium 15kg',
    sellerSku: 'SKU-HIGH',
    url: 'https://produto.mercadolivre.com.br/MLB-123456',
    preco: 200,
    visitas30d: 400,
    unidades30d: 8,
    faturamento30d: 1600,
    taxaConversaoPct: 2,
    costEcon: econHigh,
    hasActiveAd: true,
    adStats: { spend: 220, clicks: 150, impressions: 4000, revenue: 500, acos: 44, roas: 2.27 },
  });
  assert.equal(migrate.acao_recomendada, 'Migrar de Campanha');

  const pauseNoRev = buildCampaignSuggestionForListing({
    itemId: 'MLB123456',
    titulo: 'Ração Premium 15kg',
    sellerSku: 'SKU-HIGH',
    url: 'https://produto.mercadolivre.com.br/MLB-123456',
    preco: 200,
    visitas30d: 150,
    unidades30d: 0,
    faturamento30d: 0,
    taxaConversaoPct: 0,
    costEcon: econHigh,
    hasActiveAd: true,
    adStats: { spend: 45, clicks: 50, impressions: 900, revenue: 0, acos: null, roas: null },
  });
  assert.equal(pauseNoRev.acao_recomendada, 'Pausar/Retirar');

  const econMissing = resolveListingRealCostEconomics({
    precoVenda: 200,
    sellerSku: 'NAO-EXISTE',
    inventoryItems: inv,
  });
  const pauseNoCost = buildCampaignSuggestionForListing({
    itemId: 'MLB777777',
    titulo: 'Produto Sem Custo',
    sellerSku: 'NAO-EXISTE',
    url: 'https://produto.mercadolivre.com.br/MLB-777777',
    preco: 200,
    visitas30d: 50,
    unidades30d: 1,
    faturamento30d: 200,
    taxaConversaoPct: 2,
    costEcon: econMissing,
    hasActiveAd: false,
  });
  assert.equal(pauseNoCost.status_custo, 'Sem Custo');
  assert.equal(pauseNoCost.roas_objetivo, null);
  assert.equal(pauseNoCost.acao_recomendada, 'Pausar/Retirar');
});

test('isStrictlyDirectProductPermalink blocks /jm/search, /mclics/, and listing search pages while allowing direct item URLs', () => {
  assert.equal(
    isStrictlyDirectProductPermalink('https://produto.mercadolivre.com.br/MLB-4120983110-tapete-higienico-_JM'),
    true
  );
  assert.equal(
    isStrictlyDirectProductPermalink('https://www.mercadolivre.com.br/racao-golden/p/MLB23456789'),
    true
  );
  assert.equal(
    isStrictlyDirectProductPermalink('https://www.mercadolivre.com.br/jm/search?as_word=racao'),
    false
  );
  assert.equal(
    isStrictlyDirectProductPermalink('https://lista.mercadolivre.com.br/racao-golden'),
    false
  );
  assert.equal(
    isStrictlyDirectProductPermalink('https://click1.mercadolivre.com.br/mclics/clicks/external/MLB'),
    false
  );
});

test('XLSX workbook + prepareInventoryImportTable detects dynamic SKU, Código, Custo, Preço de Custo, Valor Unitário and Estoque headers', () => {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    ['Código', 'Nome do Produto', 'Valor Unitário', 'Estoque'],
    ['UP-SKU-10', 'Tapete Higiênico UpSeller 30un', 'R$ 34,50', 28],
    ['UP-SKU-20', 'Areia Sílica 1,8kg', '41.90', 14],
  ]);
  XLSX.utils.book_append_sheet(wb, ws, 'Custos');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;

  const parsedWb = XLSX.read(buf, { type: 'buffer' });
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(
    parsedWb.Sheets[parsedWb.SheetNames[0]],
    { header: 1, defval: '' }
  );
  const table = prepareInventoryImportTable(matrix);

  assert.equal(table.hasDetectedHeader, true);
  assert.equal(table.suggestedMapping.skuCol, 0);
  assert.equal(table.suggestedMapping.tituloCol, 1);
  assert.equal(table.suggestedMapping.custoCol, 2);
  assert.equal(table.suggestedMapping.estoqueCol, 3);
  assert.equal(table.rows.length, 2);
  assert.equal(table.rows[0][0], 'UP-SKU-10');

  const matrixAlt = [
    ['SKU', 'Produto', 'Preço de Custo', 'Estoque'],
    ['PET-01', 'Comedouro Inox', '29,90', '12'],
  ];
  const tableAlt = prepareInventoryImportTable(matrixAlt);
  assert.equal(tableAlt.suggestedMapping.skuCol, 0);
  assert.equal(tableAlt.suggestedMapping.custoCol, 2);
  assert.equal(tableAlt.suggestedMapping.estoqueCol, 3);
});

import {
  ML_PROMOTIONS_PERMISSION_WARNING,
  buildMlPromotionsHeaders,
  calculateExactRoasItemMetrics,
  classifyCampaignAdDecision,
  classifyPromotionProfitability,
  deduceAutoBuyerProfileAndObjections,
  extractMlPromotionPriceAndDiscount,
  normalizeMlPromotionStatus,
  selectStrictRealWinningListing,
} from './ecommerceLogic';

test('classifyPromotionProfitability separates lucrativa, prejuizo, and sem_custo strictly', () => {
  assert.equal(classifyPromotionProfitability(12.5, 'Com Custo'), 'lucrativa');
  assert.equal(classifyPromotionProfitability(0, 'Com Custo'), 'prejuizo');
  assert.equal(classifyPromotionProfitability(-4.2, 'Com Custo'), 'prejuizo');
  assert.equal(classifyPromotionProfitability(15, 'Sem Custo'), 'sem_custo');
  assert.equal(classifyPromotionProfitability(null, 'Com Custo'), 'sem_custo');
});

test('buildMlPromotionsHeaders includes mandatory version: v2 header and Bearer token', () => {
  const headers = buildMlPromotionsHeaders('tok-test-123');
  assert.equal(headers.Authorization, 'Bearer tok-test-123');
  assert.equal(headers.version, 'v2');
  assert.equal(headers.Accept, 'application/json');
  assert.equal(
    ML_PROMOTIONS_PERMISSION_WARNING,
    'Reconecte a conta do Mercado Livre para autorizar leitura de promoções'
  );
});

test('normalizeMlPromotionStatus maps active/started, candidate, pending, finished, and unknown', () => {
  assert.equal(normalizeMlPromotionStatus('started'), 'started');
  assert.equal(normalizeMlPromotionStatus('ACTIVE'), 'started');
  assert.equal(normalizeMlPromotionStatus('candidate'), 'candidate');
  assert.equal(normalizeMlPromotionStatus('pending'), 'pending');
  assert.equal(normalizeMlPromotionStatus('finished'), 'finished');
  assert.equal(normalizeMlPromotionStatus(''), 'unknown');
});

test('extractMlPromotionPriceAndDiscount preserves null when price is missing and never invents percentage fallback or R$ 0,00', () => {
  const direct = extractMlPromotionPriceAndDiscount({
    rawPromo: { original_price: 200, price: 160 },
    fallbackPrice: 199,
  });
  assert.equal(direct.originalPrice, 200);
  assert.equal(direct.dealPrice, 160);
  assert.equal(direct.descontoPct, 20);

  const suggested = extractMlPromotionPriceAndDiscount({
    rawPromo: { suggested_discounted_price: 85, discount_percentage: 15 },
    fallbackPrice: 100,
  });
  assert.equal(suggested.originalPrice, 100);
  assert.equal(suggested.dealPrice, 85);
  assert.equal(suggested.descontoPct, 15);

  // Sem preço numérico explícito na API, preserva null (nunca 0 nem estimativa por discount_percentage)
  const pctOnly = extractMlPromotionPriceAndDiscount({
    rawPromo: { original_price: 120, discount_percentage: 25 },
    fallbackPrice: 120,
  });
  assert.equal(pctOnly.dealPrice, null);
  assert.equal(pctOnly.precoMin, null);
  assert.equal(pctOnly.precoMax, null);
  assert.equal(pctOnly.descontoPct, null);
  assert.equal(pctOnly.hasOfficialRange, false);

  // Zero literal explícito na API permanece 0 (distinto de null/ausente)
  const explicitZero = extractMlPromotionPriceAndDiscount({
    rawPromo: { status: 'started', original_price: 120, price: 0 },
    fallbackPrice: 120,
  });
  assert.equal(explicitZero.dealPrice, 0);
  assert.equal(explicitZero.descontoPct, 100);
});

test('calculateExactRoasItemMetrics blocks missing/zero cost and computes exact ROAS and daily budget when cost > 0', () => {
  const blocked = calculateExactRoasItemMetrics({
    precoVenda: 120,
    custoReal: 0,
    comissaoPct: 12,
    taxaFixa: 0,
    frete: 18,
    impostoPct: 6,
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.status, 'Sem Custo');
  assert.equal(blocked.roasObjetivo, null);

  const valid = calculateExactRoasItemMetrics({
    precoVenda: 200,
    custoReal: 80,
    comissaoPct: 12,
    taxaFixa: 0,
    frete: 20,
    impostoPct: 6,
    faturamentoPeriodo: 6000,
  });
  // custos = 80 + 12 (6%) + 24 (12%) + 20 = 136 -> lucro = 64 -> margem = 32% -> roasObjetivo = 3.13
  assert.equal(valid.ok, true);
  assert.equal(valid.status, 'Calculado');
  assert.equal(valid.lucroLiquido, 64);
  assert.equal(valid.margemLiquidaReal, 32);
  assert.equal(valid.roasObjetivo, 3.13);
  assert.equal(valid.acosMaximo, 32);
  assert.ok(valid.orcamentoDiarioSugerido >= 15);
});

test('selectStrictRealWinningListing never selects zero-sales items and prefers real period sales + conversion + visits', () => {
  const none = selectStrictRealWinningListing([
    { visitas: 500, unidadesVendidas: 0, taxaConversaoPct: 0, faturamento: 0 },
  ]);
  assert.equal(none, null);

  const winner = selectStrictRealWinningListing([
    { visitas: 1000, unidadesVendidas: 0, taxaConversaoPct: 0, faturamento: 0 },
    { visitas: 200, unidadesVendidas: 6, taxaConversaoPct: 3.0, faturamento: 600 },
    { visitas: 120, unidadesVendidas: 8, taxaConversaoPct: 6.67, faturamento: 800 },
  ]);
  assert.equal(winner?.unidadesVendidas, 8);
});

test('classifyCampaignAdDecision assigns Escalar, Migrar de Campanha, and Retirar da Campanha accurately', () => {
  const scale = classifyCampaignAdDecision({
    roasReal: 6.2,
    acosReal: 16.1,
    roasObjetivo: 3.5,
    acosMaximo: 28.5,
    investimento: 120,
    receitaAds: 744,
    vendas: 5,
    statusCusto: 'Com Custo',
    margemReal: 28.5,
  });
  assert.equal(scale.decisao, 'Escalar');

  const withdraw = classifyCampaignAdDecision({
    roasReal: 1.5,
    acosReal: 66.7,
    roasObjetivo: 3.5,
    acosMaximo: 28.5,
    investimento: 100,
    receitaAds: 150,
    vendas: 1,
    statusCusto: 'Com Custo',
    margemReal: 28.5,
  });
  assert.equal(withdraw.decisao, 'Retirar da Campanha');

  const migrate = classifyCampaignAdDecision({
    roasReal: 3.3,
    acosReal: 30.3,
    roasObjetivo: 3.5,
    acosMaximo: 28.5,
    investimento: 90,
    receitaAds: 297,
    vendas: 2,
    statusCusto: 'Com Custo',
    margemReal: 28.5,
  });
  assert.equal(migrate.decisao, 'Migrar de Campanha');
});

test('deduceAutoBuyerProfileAndObjections automatically infers buyer profile and category complaints', () => {
  const petRes = deduceAutoBuyerProfileAndObjections({
    produto: 'Tapete Higiênico Cães 80x60cm 30un',
    marca: 'PlacePet',
    fichaTecnica: 'Gel absorvente com fita adesiva reforçada',
    realKeywords: ['tapete higienico 80x60'],
  });
  assert.match(petRes.perfilComprador, /Tutores de cães e gatos/i);
  assert.ok(petRes.principaisQueixasCategoria.length >= 3);
});

import {
  extractMlSellerSkuFromItemBody,
  isSyntheticMlItemUrl,
  resolveMlOfficialPermalink,
} from './ecommerceLogic';

test('resolveMlOfficialPermalink preserves literal ML permalinks and never emits unhyphenated MLB URLs', () => {
  const official = 'https://produto.mercadolivre.com.br/MLB-4120983110-tapete-higienico-30un-_JM';
  assert.equal(resolveMlOfficialPermalink(official, 'MLB4120983110'), official);

  const catalogOfficial = 'https://www.mercadolivre.com.br/tapete-higienico-caes/p/MLB22113344';
  assert.equal(resolveMlOfficialPermalink(catalogOfficial, 'MLB4120983110'), catalogOfficial);

  // Rejects unhyphenated synthetic URL and produces hyphenated fallback
  assert.equal(
    resolveMlOfficialPermalink('https://produto.mercadolivre.com.br/MLB4120983110', 'MLB4120983110'),
    'https://produto.mercadolivre.com.br/MLB-4120983110'
  );

  // Empty permalink uses hyphenated fallback
  assert.equal(
    resolveMlOfficialPermalink('', 'MLB5099881122'),
    'https://produto.mercadolivre.com.br/MLB-5099881122'
  );

  // Unsafe javascript: link falls back safely to hyphenated ML URL
  assert.equal(
    resolveMlOfficialPermalink('javascript:alert(1)', 'MLB5099881122'),
    'https://produto.mercadolivre.com.br/MLB-5099881122'
  );

  assert.equal(isSyntheticMlItemUrl('https://produto.mercadolivre.com.br/MLB-4120983110'), true);
  assert.equal(isSyntheticMlItemUrl('https://produto.mercadolivre.com.br/MLB4120983110'), true);
  assert.equal(isSyntheticMlItemUrl(official), false);
});

test('extractMlSellerSkuFromItemBody extracts SELLER_SKU from attributes, seller_custom_field, or variations', () => {
  assert.equal(
    extractMlSellerSkuFromItemBody({
      attributes: [{ id: 'SELLER_SKU', value_name: 'SKU-PET-01' }],
    }),
    'SKU-PET-01'
  );
  assert.equal(
    extractMlSellerSkuFromItemBody({
      attributes: [],
      seller_custom_field: 'CUSTOM-SKU-99',
    }),
    'CUSTOM-SKU-99'
  );
  assert.equal(
    extractMlSellerSkuFromItemBody({
      attributes: [],
      variations: [{ attributes: [{ id: 'SELLER_SKU', value_name: 'VAR-SKU-77' }] }],
    }),
    'VAR-SKU-77'
  );
  assert.equal(extractMlSellerSkuFromItemBody({ attributes: [] }), '');
});

import {
  matchMlListingWithUpSellerAndMap,
  matchesMultiWordNormalizedSearch,
  parseStrictUpSellerDecimalCost,
  parseUpSellerInventoryMatrix,
  rankUpSellerSuggestionsForMlListing,
  stripCatalogPrefixFromTitle,
  type SkuMapRelationshipRecord,
} from './ecommerceLogic';

test('parseStrictUpSellerDecimalCost and stripCatalogPrefixFromTitle handle empty/NaN/zero as Sem Custo and clean catalog prefix', () => {
  assert.equal(
    stripCatalogPrefixFromTitle('catalog: P54 Carne Molho 100g'),
    'P54 Carne Molho 100g'
  );
  assert.equal(
    stripCatalogPrefixFromTitle('  CATALOG :  Tapete Higiênico 30un '),
    'Tapete Higiênico 30un'
  );

  assert.deepEqual(parseStrictUpSellerDecimalCost('R$ 84,95'), {
    custo: 84.95,
    statusCusto: 'Com Custo',
  });
  assert.deepEqual(parseStrictUpSellerDecimalCost(42.5), {
    custo: 42.5,
    statusCusto: 'Com Custo',
  });
  assert.deepEqual(parseStrictUpSellerDecimalCost(''), {
    custo: null,
    statusCusto: 'Sem Custo',
  });
  assert.deepEqual(parseStrictUpSellerDecimalCost('NaN'), {
    custo: null,
    statusCusto: 'Sem Custo',
  });
  assert.deepEqual(parseStrictUpSellerDecimalCost(0), {
    custo: null,
    statusCusto: 'Sem Custo',
  });
  assert.deepEqual(parseStrictUpSellerDecimalCost('-12.50'), {
    custo: null,
    statusCusto: 'Sem Custo',
  });
});

test('parseUpSellerInventoryMatrix parses Lista de Estoque and Lista de Estoque de Kits without multiplying Custo Médio by kit units', () => {
  const listaEstoque = [
    ['Relatório UpSeller - Lista de Estoque'],
    ['Imagem', 'SKU', 'Título', 'Disponível', 'Estoque Atual', 'Custo Médio'],
    [
      'https://http2.mlstatic.com/D_NQ_NP_12345.jpg',
      '  P54-Carne-100g  ',
      'catalog: P54 Carne Molho 100g',
      '42',
      '45',
      'R$ 78,40',
    ],
    [
      'https://http2.mlstatic.com/D_NQ_NP_99999.jpg',
      'SEM-CUSTO-01',
      'catalog: Brinquedo Mordedor Corda',
      '10',
      '10',
      '',
    ],
    ['', 'ZERO-02', 'Tapete 30un', '0', '0', '0'],
  ];

  const estoqueRes = parseUpSellerInventoryMatrix(listaEstoque, 'PlacePet', {
    contaId: 'conta-ml-1',
  });
  assert.equal(estoqueRes.matchedExactUpSeller, true);
  assert.equal(estoqueRes.sheetKind, 'lista_estoque');
  assert.equal(estoqueRes.items.length, 3);
  assert.equal(estoqueRes.items[0].sku, 'P54-Carne-100g');
  assert.equal(estoqueRes.items[0].titulo, 'P54 Carne Molho 100g');
  assert.equal(estoqueRes.items[0].custoCompra, 78.4);
  assert.equal(estoqueRes.items[0].statusCusto, 'Com Custo');
  assert.equal(estoqueRes.items[0].estoqueAtual, 42);
  assert.equal(estoqueRes.items[0].imagem, 'https://http2.mlstatic.com/D_NQ_NP_12345.jpg');
  assert.equal(estoqueRes.items[0].contaId, 'conta-ml-1');

  assert.equal(estoqueRes.items[1].custoCompra, 0);
  assert.equal(estoqueRes.items[1].statusCusto, 'Sem Custo');
  assert.equal(estoqueRes.items[2].custoCompra, 0);
  assert.equal(estoqueRes.items[2].statusCusto, 'Sem Custo');

  // Lista de Estoque de Kits: Custo Médio já é fechado (nunca multiplicar por Unidades_Kit!)
  const listaKits = [
    ['Imagem', 'KIT SKU', 'Título', 'Unidades_Kit', 'Disponível', 'Estoque Atual', 'Custo Médio'],
    [
      'http://http2.mlstatic.com/D_NQ_NP_54545.jpg',
      'KIT-54-CARNE',
      'catalog: Kit 54 Sachês Carne Molho 100g',
      '54',
      '18',
      '20',
      '91,80',
    ],
  ];
  const kitRes = parseUpSellerInventoryMatrix(listaKits, 'PlacePet', {
    contaId: 'conta-ml-1',
  });
  assert.equal(kitRes.matchedExactUpSeller, true);
  assert.equal(kitRes.sheetKind, 'lista_kits');
  assert.equal(kitRes.items.length, 1);
  assert.equal(kitRes.items[0].sku, 'KIT-54-CARNE');
  assert.equal(kitRes.items[0].titulo, 'Kit 54 Sachês Carne Molho 100g');
  assert.equal(kitRes.items[0].custoCompra, 91.8);
  assert.equal(kitRes.items[0].imagem, 'https://http2.mlstatic.com/D_NQ_NP_54545.jpg');
});

test('rankUpSellerSuggestionsForMlListing ranks matching quantities, weights, and flavor keywords (54 sachês -> P54 Carne Molho)', () => {
  const upSellerItems: InventoryCostItem[] = [
    {
      id: 'inv-1',
      usuario: 'PlacePet',
      contaId: 'conta-ml-1',
      sku: 'P24-FRANGO',
      titulo: 'catalog: P24 Frango Molho 100g',
      categoria: 'Ração',
      marketplace: 'Mercado Livre',
      estoqueAtual: 15,
      custoCompra: 42.5,
      statusCusto: 'Com Custo',
      pesoKg: 2.4,
      impostoPct: 6,
      precoVendaAtual: 0,
      url: '',
      imagem: '',
      atualizadoEmBr: '18/12/2026 10:00',
    },
    {
      id: 'inv-2',
      usuario: 'PlacePet',
      contaId: 'conta-ml-1',
      sku: 'P54-CARNE',
      titulo: 'catalog: P54 Carne Molho 100g',
      categoria: 'Ração',
      marketplace: 'Mercado Livre',
      estoqueAtual: 28,
      custoCompra: 92.3,
      statusCusto: 'Com Custo',
      pesoKg: 5.4,
      impostoPct: 6,
      precoVendaAtual: 0,
      url: '',
      imagem: 'https://http2.mlstatic.com/D_NQ_NP_54.jpg',
      atualizadoEmBr: '18/12/2026 10:00',
    },
    {
      id: 'inv-3',
      usuario: 'PlacePet',
      contaId: 'conta-ml-1',
      sku: 'P54-CORDEIRO',
      titulo: 'catalog: P54 Cordeiro Molho 100g',
      categoria: 'Ração',
      marketplace: 'Mercado Livre',
      estoqueAtual: 12,
      custoCompra: 94.0,
      statusCusto: 'Com Custo',
      pesoKg: 5.4,
      impostoPct: 6,
      precoVendaAtual: 0,
      url: '',
      imagem: '',
      atualizadoEmBr: '18/12/2026 10:00',
    },
    {
      id: 'inv-4',
      usuario: 'PlacePet',
      contaId: 'conta-ml-1',
      sku: 'TAP-30',
      titulo: 'Tapete Higiênico Super Seco 80x60cm 30un',
      categoria: 'Tapete Higiênico',
      marketplace: 'Mercado Livre',
      estoqueAtual: 20,
      custoCompra: 36.0,
      statusCusto: 'Com Custo',
      pesoKg: 2.2,
      impostoPct: 6,
      precoVendaAtual: 0,
      url: '',
      imagem: '',
      atualizadoEmBr: '18/12/2026 10:00',
    },
  ];

  const suggestions = rankUpSellerSuggestionsForMlListing({
    mlTitle: 'Kit 54 Sachês Ração Carne ao Molho Cães Adultos 100g',
    upSellerItems,
    limit: 3,
  });

  // Trava estrita: P24-FRANGO (qtd 24 != 54 e sabor) e P54-CORDEIRO (sabor cordeiro != carne) são bloqueados
  assert.equal(suggestions.length, 1);
  assert.equal(suggestions[0].sku, 'P54-CARNE');
  assert.equal(suggestions[0].titulo, 'P54 Carne Molho 100g');
});

test('matchMlListingWithUpSellerAndMap and resolveListingRealCostEconomics follow exact SKU -> SKU_Map_Relationship -> troca_manual -> top 3 suggestions', () => {
  const upSellerItems: InventoryCostItem[] = [
    {
      id: 'inv-a',
      usuario: 'PlacePet',
      contaId: 'conta-ml-1',
      sku: 'SKU-EXATO-01',
      titulo: 'Tapete Higiênico 30un',
      categoria: 'Tapete Higiênico',
      marketplace: 'Mercado Livre',
      estoqueAtual: 30,
      custoCompra: 35.0,
      statusCusto: 'Com Custo',
      pesoKg: 2.0,
      impostoPct: 6,
      precoVendaAtual: 0,
      url: '',
      imagem: '',
      atualizadoEmBr: '18/12/2026 10:00',
    },
    {
      id: 'inv-b',
      usuario: 'PlacePet',
      contaId: 'conta-ml-1',
      sku: 'P54-CARNE',
      titulo: 'P54 Carne Molho 100g',
      categoria: 'Ração',
      marketplace: 'Mercado Livre',
      estoqueAtual: 14,
      custoCompra: 89.9,
      statusCusto: 'Com Custo',
      pesoKg: 5.4,
      impostoPct: 6,
      precoVendaAtual: 0,
      url: '',
      imagem: '',
      atualizadoEmBr: '18/12/2026 10:00',
    },
  ];

  // 1) Exact SKU match (case-insensitive & whitespace trimmed)
  const exactRes = matchMlListingWithUpSellerAndMap({
    contaId: 'conta-ml-1',
    itemId: 'MLB111222333',
    sellerSku: '  sku-exato-01 ',
    mlTitle: 'Tapete Higiênico Cães 30 Unidades',
    upSellerItems,
    skuMapRelationships: [],
  });
  assert.equal(exactRes.vinculado, true);
  assert.equal(exactRes.tipoVinculo, 'sku_exato');
  assert.equal(exactRes.custoVinculado?.custoCompra, 35.0);

  // 2) Unlinked ML listing gets top suggestions & Sem Custo
  const unlinkedRes = matchMlListingWithUpSellerAndMap({
    contaId: 'conta-ml-1',
    itemId: 'MLB999888777',
    sellerSku: '',
    mlTitle: 'Kit 54 Sachês Ração Carne ao Molho 100g',
    upSellerItems,
    skuMapRelationships: [],
  });
  assert.equal(unlinkedRes.vinculado, false);
  assert.equal(unlinkedRes.tipoVinculo, 'sem_vinculo');
  assert.equal(unlinkedRes.sugestoes[0]?.sku, 'P54-CARNE');

  const unlinkedEcon = resolveListingRealCostEconomics({
    precoVenda: 159.9,
    sellerSku: '',
    itemId: 'MLB999888777',
    contaId: 'conta-ml-1',
    titulo: 'Kit 54 Sachês Ração Carne ao Molho 100g',
    inventoryItems: upSellerItems,
    skuMapRelationships: [],
  });
  assert.equal(unlinkedEcon.status_custo, 'Sem Custo');
  assert.equal(unlinkedEcon.custo_real, null);

  // 3) Manual relationship confirms the link
  const manualRels: SkuMapRelationshipRecord[] = [
    {
      usuario: 'PlacePet',
      contaId: 'conta-ml-1',
      mlbId: 'MLB999888777',
      skuUpSeller: 'P54-CARNE',
      tipoVinculo: 'manual',
    },
    {
      usuario: 'PlacePet',
      contaId: 'conta-ml-1',
      mlbId: 'MLB111222333',
      skuUpSeller: 'P54-CARNE',
      tipoVinculo: 'troca_manual',
    },
  ];
  const linkedRes = matchMlListingWithUpSellerAndMap({
    contaId: 'conta-ml-1',
    itemId: 'MLB999888777',
    sellerSku: '',
    mlTitle: 'Kit 54 Sachês Ração Carne ao Molho 100g',
    upSellerItems,
    skuMapRelationships: manualRels,
  });
  assert.equal(linkedRes.vinculado, true);
  assert.equal(linkedRes.tipoVinculo, 'vinculo_manual');
  assert.equal(linkedRes.custoVinculado?.sku, 'P54-CARNE');

  // 4) Explicit troca_manual overrides exact SKU match
  const swappedEcon = resolveListingRealCostEconomics({
    precoVenda: 159.9,
    sellerSku: 'SKU-EXATO-01',
    itemId: 'MLB111222333',
    contaId: 'conta-ml-1',
    titulo: 'Tapete Higiênico Cães 30 Unidades',
    inventoryItems: upSellerItems,
    skuMapRelationships: manualRels,
  });
  assert.equal(swappedEcon.status_custo, 'Com Custo');
  assert.equal(swappedEcon.custo_real, 89.9);
  assert.equal(swappedEcon.matchedSku, 'P54-CARNE');
});

test('calculateStockCoverageStats classifica corretamente urgente, atenção, saudável, parado e sem_dados', () => {
  // < 7 dias -> urgente + sugestão p/ 30 dias
  const urgent = calculateStockCoverageStats({
    estoqueDisponivel: 5,
    vendas30d: 30,
    hasSalesData: true,
  });
  assert.equal(urgent.giroDiarioReal, 1);
  assert.equal(urgent.diasCobertura, 5);
  assert.equal(urgent.alertaCobertura, 'urgente');
  assert.equal(urgent.sugestaoRecompra30d, 25);

  // 7 a 15 dias -> atencao
  const attention = calculateStockCoverageStats({
    estoqueDisponivel: 12,
    vendas30d: 30,
    hasSalesData: true,
  });
  assert.equal(attention.diasCobertura, 12);
  assert.equal(attention.alertaCobertura, 'atencao');
  assert.equal(attention.sugestaoRecompra30d, 18);

  // 16 a 45 dias -> saudavel
  const healthy = calculateStockCoverageStats({
    estoqueDisponivel: 30,
    vendas30d: 30,
    hasSalesData: true,
  });
  assert.equal(healthy.diasCobertura, 30);
  assert.equal(healthy.alertaCobertura, 'saudavel');
  assert.equal(healthy.sugestaoRecompra30d, 0);

  // > 45 dias -> parado
  const slow = calculateStockCoverageStats({
    estoqueDisponivel: 60,
    vendas30d: 30,
    hasSalesData: true,
  });
  assert.equal(slow.diasCobertura, 60);
  assert.equal(slow.alertaCobertura, 'parado');

  // 0 vendas em 30d com estoque > 0 (dados reais conectados) -> parado
  const zeroSalesWithStock = calculateStockCoverageStats({
    estoqueDisponivel: 10,
    vendas30d: 0,
    hasSalesData: true,
  });
  assert.equal(zeroSalesWithStock.alertaCobertura, 'parado');
  assert.equal(zeroSalesWithStock.diasCobertura, null);

  // Sem dados reais OAuth -> sem_dados
  const noData = calculateStockCoverageStats({
    estoqueDisponivel: 10,
    vendas30d: 0,
    hasSalesData: false,
  });
  assert.equal(noData.alertaCobertura, 'sem_dados');
});

test('evaluateBuyBoxMatchProfitability valida lucro líquido positivo e Meta de Lucro ao cobrir líder', () => {
  // Cenário 1: >= 79 reais, lucro positivo e acima da meta de 15%
  const aboveTarget = evaluateBuyBoxMatchProfitability({
    leaderPrice: 150,
    meuCusto: 60,
    impostoPct: 6,
    comissaoPct: 12,
    taxaFixaAtual: 0,
    freteEstimadoAtual: 18.5,
    profitTarget: { tipo: 'pct', valor: 15 },
  });
  assert.equal(aboveTarget.hasCost, true);
  assert.equal(aboveTarget.lucroPositivo, true);
  assert.equal(aboveTarget.atingeMeta, true);
  assert.ok(aboveTarget.margemPct >= 15);

  // Cenário 2: < 79 reais (ativa taxa fixa 6 e zera frete >= 15), positivo porém abaixo da meta em R$
  const belowTarget = evaluateBuyBoxMatchProfitability({
    leaderPrice: 65,
    meuCusto: 40,
    impostoPct: 6,
    comissaoPct: 12,
    taxaFixaAtual: 0,
    freteEstimadoAtual: 18.5,
    profitTarget: { tipo: 'brl', valor: 15 },
  });
  assert.equal(belowTarget.hasCost, true);
  assert.equal(belowTarget.lucroPositivo, true);
  assert.equal(belowTarget.atingeMeta, false);

  // Cenário 3: Preço do líder gera prejuízo
  const loss = evaluateBuyBoxMatchProfitability({
    leaderPrice: 50,
    meuCusto: 45,
    impostoPct: 6,
    comissaoPct: 12,
    profitTarget: { tipo: 'pct', valor: 10 },
  });
  assert.equal(loss.lucroPositivo, false);
  assert.equal(loss.atingeMeta, false);

  // Cenário 4: Sem custo cadastrado
  const noCost = evaluateBuyBoxMatchProfitability({
    leaderPrice: 100,
    meuCusto: 0,
    impostoPct: 6,
    comissaoPct: 12,
  });
  assert.equal(noCost.hasCost, false);
  assert.equal(noCost.lucroPositivo, false);
});

test('buildComparativeRows aplica limites personalizados por anúncio e alerta de margem mínima', () => {
  const customListings: MonitoredListing[] = [
    {
      ...INITIAL_LISTINGS[0],
      id: 'MLB-CUSTOM-1',
      grupoProduto: 'Grupo Teste Custom',
      preco: 100,
      estoqueAtual: 20,
      meuCusto: 60,
      impostoPct: 6,
      comissaoPct: 12,
      taxaFixa: 0,
      freteEstimado: 18.5,
    },
    {
      ...INITIAL_LISTINGS[1],
      id: 'MLB-COMP-1',
      grupoProduto: 'Grupo Teste Custom',
      preco: 89,
      estoqueAtual: 25,
    },
  ];

  const rules: Record<string, PriceBandRule> = {
    'MLB-CUSTOM-1': {
      listingId: 'MLB-CUSTOM-1',
      minPrice: 95,
      maxPrice: 120,
      criticalStock: 10,
      enabled: true,
    },
  };

  const rowsWithRule = buildComparativeRows(
    customListings,
    DEFAULT_MONITORING_PREFERENCES,
    rules
  );
  assert.equal(rowsWithRule.length, 1);
  assert.equal(rowsWithRule[0].hasCustomRule, true);
  assert.equal(rowsWithRule[0].customMinPrice, 95);
  assert.equal(rowsWithRule[0].customMaxPrice, 120);
  assert.equal(rowsWithRule[0].customCriticalStock, 10);
  assert.equal(rowsWithRule[0].alertaNivel, 'critico');
  assert.match(rowsWithRule[0].alertaTexto, /abaixo do seu limite mín/i);

  // Teste alerta de margem mínima sem regra de preço personalizada
  const marginRows = buildComparativeRows(customListings, {
    ...DEFAULT_MONITORING_PREFERENCES,
    alertaDiferencaPreco: false,
    alertaCatalogoFull: false,
    alertaMargemMinima: true,
    margemMinimaAlertaPct: 20,
  });
  assert.equal(marginRows[0].alertaNivel, 'atencao');
  assert.match(marginRows[0].alertaTexto, /Margem atual/i);
});

import {
  buildAdsHighlightsAndMathConclusions,
  calculateAdsExecutiveComparison,
  calculateAdsRealRoiBreakdown,
} from './ecommerceLogic';
import type { MlAdsCampanhaItemPerformance } from '../types/mlMetrics';

function makeAdsTestItem(
  overrides: Partial<MlAdsCampanhaItemPerformance>
): MlAdsCampanhaItemPerformance {
  return {
    itemId: 'MLB0',
    contaId: 'acc1',
    nomeConta: 'Conta Principal',
    titulo: 'Produto Teste',
    sellerSku: 'SKU-0',
    thumbnail: '',
    url: 'https://produto.mercadolivre.com.br/MLB-0',
    preco: 100,
    campaignId: 'C1',
    campaignName: 'Campanha Principal',
    investimento: 0,
    cliques: 0,
    impressoes: 0,
    vendas: 0,
    receitaAds: 0,
    faturamentoTotalItem: 0,
    roasReal: null,
    acosReal: null,
    tacosReal: null,
    ctr: null,
    cvr: null,
    cpc: null,
    cpa: null,
    ticketMedio: null,
    margemReal: null,
    roasObjetivo: 4,
    acosMaximo: 25,
    custoUnitario: null,
    custoTotal: null,
    tarifasFreteTotal: null,
    impostosTotal: null,
    lucroLiquidoAds: null,
    status_custo: 'Sem Custo',
    decisao: 'Escalar',
    motivoDecisao: 'Teste',
    ...overrides,
  };
}

test('calculateAdsExecutiveComparison calcula todos os 12 KPIs e variações % vs período anterior', () => {
  const exec = calculateAdsExecutiveComparison(
    {
      investido: 1000,
      receitaAds: 5000,
      faturamentoTotalConta: 10000,
      vendasAds: 50,
      cliques: 1000,
      impressoes: 50000,
    },
    {
      investido: 800,
      receitaAds: 4000,
      faturamentoTotalConta: 10000,
      vendasAds: 40,
      cliques: 1000,
      impressoes: 40000,
    }
  );

  // Valores atuais
  assert.equal(exec.atual.investido, 1000);
  assert.equal(exec.atual.receitaAds, 5000);
  assert.equal(exec.atual.roas, 5);
  assert.equal(exec.atual.acos, 20);
  assert.equal(exec.atual.tacos, 10);
  assert.equal(exec.atual.vendasAds, 50);
  assert.equal(exec.atual.ctr, 2); // 1000 / 50000 * 100
  assert.equal(exec.atual.cvr, 5); // 50 / 1000 * 100
  assert.equal(exec.atual.cpc, 1); // 1000 / 1000
  assert.equal(exec.atual.cpa, 20); // 1000 / 50
  assert.equal(exec.atual.ticketMedioAds, 100); // 5000 / 50
  assert.equal(exec.atual.participacaoAdsPct, 50); // 5000 / 10000 * 100

  // Variações % vs anterior
  assert.equal(exec.variacaoPct.investido, 25); // (1000 - 800) / 800 * 100
  assert.equal(exec.variacaoPct.receitaAds, 25);
  assert.equal(exec.variacaoPct.roas, 0);
  assert.equal(exec.variacaoPct.acos, 0);
  assert.equal(exec.variacaoPct.tacos, 25); // 10% vs 8%
  assert.equal(exec.variacaoPct.vendasAds, 25);
  assert.equal(exec.variacaoPct.ctr, -20); // 2% vs 2.5%
  assert.equal(exec.variacaoPct.cvr, 25); // 5% vs 4%
  assert.equal(exec.variacaoPct.cpc, 25); // 1.00 vs 0.80
  assert.equal(exec.variacaoPct.cpa, 0); // 20 vs 20
  assert.equal(exec.variacaoPct.ticketMedioAds, 0); // 100 vs 100
  assert.equal(exec.variacaoPct.participacaoAdsPct, 25); // 50% vs 40%

  // Base anterior zerada retorna null
  const noBase = calculateAdsExecutiveComparison(
    {
      investido: 200,
      receitaAds: 800,
      faturamentoTotalConta: 1000,
      vendasAds: 10,
      cliques: 100,
      impressoes: 5000,
    },
    {
      investido: 0,
      receitaAds: 0,
      faturamentoTotalConta: 0,
      vendasAds: 0,
      cliques: 0,
      impressoes: 0,
    }
  );
  assert.equal(noBase.variacaoPct.investido, null);
  assert.equal(noBase.variacaoPct.roas, null);
});

test('calculateAdsRealRoiBreakdown soma custos UpSeller, tarifas ML, impostos, Ads e lucro líquido', () => {
  const items: MlAdsCampanhaItemPerformance[] = [
    makeAdsTestItem({
      itemId: 'MLB1',
      titulo: 'Ração Premium 15kg',
      investimento: 200,
      cliques: 400,
      impressoes: 10000,
      vendas: 10,
      receitaAds: 1000,
      faturamentoTotalItem: 1500,
      roasReal: 5,
      acosReal: 20,
      tacosReal: 13.3,
      margemReal: 35,
      custoUnitario: 45,
      custoTotal: 450,
      tarifasFreteTotal: 180,
      impostosTotal: 60,
      lucroLiquidoAds: 110, // 1000 - 450 - 180 - 60 - 200
      status_custo: 'Com Custo',
      decisao: 'Escalar',
      motivoDecisao: 'ROAS acima do objetivo',
    }),
    makeAdsTestItem({
      itemId: 'MLB2',
      titulo: 'Coleira Antipulgas',
      investimento: 100,
      cliques: 150,
      impressoes: 4000,
      vendas: 0,
      receitaAds: 0,
      faturamentoTotalItem: 0,
      roasReal: 0,
      acosReal: null,
      tacosReal: null,
      decisao: 'Retirar da Campanha',
      motivoDecisao: 'Sem retorno',
      status_custo: 'Sem Custo',
      // Sem custo cadastrado, mas gasto > 0 e receita === 0 -> deduz -100 no investimentoBaseRoi
    }),
  ];

  const roi = calculateAdsRealRoiBreakdown(items, 300);
  assert.equal(roi.itensComCustoCount, 1);
  assert.equal(roi.itensSemCustoCount, 1);
  assert.equal(roi.receitaAnalisada, 1000);
  assert.equal(roi.custosUpSeller, 450);
  assert.equal(roi.impostos, 60);
  assert.equal(roi.tarifasFreteMl, 180);
  assert.equal(roi.investimentoTotalAds, 300);
  assert.equal(roi.lucroLiquidoReal, 10); // 1000 - 450 - 60 - 180 - 300 = 10
  // Retorno por R$ 1,00 = 10 / 300 = 0.03
  assert.equal(roi.retornoPorRealInvestido, 0.03);
  assert.equal(roi.coberturaCustoPct, 50);
});

test('buildAdsHighlightsAndMathConclusions gera destaques reais, conclusões matemáticas e listas lucro vs sem retorno', () => {
  const sampleItems: MlAdsCampanhaItemPerformance[] = [
    makeAdsTestItem({
      itemId: 'MLB10',
      titulo: 'Tapete Higiênico 30un',
      campaignId: 'C1',
      campaignName: 'Escala',
      investimento: 200,
      cliques: 500,
      impressoes: 12000,
      vendas: 30,
      receitaAds: 2400,
      faturamentoTotalItem: 3000,
      roasReal: 12,
      acosReal: 8.33,
      tacosReal: 6.67,
      cvr: 6,
      custoUnitario: 30,
      custoTotal: 900,
      tarifasFreteTotal: 400,
      impostosTotal: 144,
      lucroLiquidoAds: 756,
      status_custo: 'Com Custo',
      receitaAdsAnterior: 1500,
      acosAnterior: 12,
    }),
    makeAdsTestItem({
      itemId: 'MLB20',
      titulo: 'Areia Sílica 4kg',
      campaignId: 'C1',
      campaignName: 'Escala',
      investimento: 150,
      cliques: 150,
      impressoes: 5000,
      vendas: 15,
      receitaAds: 900,
      faturamentoTotalItem: 1200,
      roasReal: 6,
      acosReal: 16.67,
      tacosReal: 12.5,
      cvr: 10,
      custoUnitario: 23.33,
      custoTotal: 350,
      tarifasFreteTotal: 160,
      impostosTotal: 54,
      lucroLiquidoAds: 186,
      status_custo: 'Com Custo',
      receitaAdsAnterior: 1200,
      acosAnterior: 14,
    }),
    makeAdsTestItem({
      itemId: 'MLB30',
      titulo: 'Brinquedo Mordedor',
      campaignId: 'C2',
      campaignName: 'Descoberta',
      investimento: 250,
      cliques: 200,
      impressoes: 7000,
      vendas: 4,
      receitaAds: 300,
      faturamentoTotalItem: 400,
      roasReal: 1.2,
      acosReal: 83.33,
      tacosReal: 62.5,
      cvr: 2,
      custoUnitario: 30,
      custoTotal: 120,
      tarifasFreteTotal: 60,
      impostosTotal: 18,
      lucroLiquidoAds: -148,
      status_custo: 'Com Custo',
      decisao: 'Retirar da Campanha',
      receitaAdsAnterior: 350,
      acosAnterior: 50,
    }),
    makeAdsTestItem({
      itemId: 'MLB40',
      titulo: 'Comedouro Inox Sem Venda',
      campaignId: 'C2',
      campaignName: 'Descoberta',
      investimento: 85,
      cliques: 95,
      impressoes: 3000,
      vendas: 0,
      receitaAds: 0,
      faturamentoTotalItem: 0,
      roasReal: 0,
      acosReal: null,
      tacosReal: null,
      cvr: 0,
      lucroLiquidoAds: -85,
      decisao: 'Retirar da Campanha',
    }),
  ];

  const exec = calculateAdsExecutiveComparison(
    {
      investido: 685,
      receitaAds: 3600,
      faturamentoTotalConta: 4600,
      vendasAds: 49,
      cliques: 945,
      impressoes: 27000,
    },
    {
      investido: 620,
      receitaAds: 3050,
      faturamentoTotalConta: 4200,
      vendasAds: 40,
      cliques: 850,
      impressoes: 24000,
    }
  );

  const insights = buildAdsHighlightsAndMathConclusions({
    items: sampleItems,
    comparison: exec,
  });

  const byKey = new Map(insights.highlights.map((h) => [h.key, h]));
  assert.equal(byKey.get('maior_receita')?.item.itemId, 'MLB10');
  assert.equal(byKey.get('melhor_roas')?.item.itemId, 'MLB10');
  assert.equal(byKey.get('melhor_conversao')?.item.itemId, 'MLB20');
  assert.equal(byKey.get('pior_acos')?.item.itemId, 'MLB30');

  // Listas lado a lado
  assert.equal(insights.melhoresAnuncios.length, 3);
  assert.equal(insights.melhoresAnuncios[0].itemId, 'MLB10');
  assert.equal(insights.semRetornoDireto.length, 1);
  assert.equal(insights.semRetornoDireto[0].itemId, 'MLB40');

  // Conclusões matemáticas presentes
  assert.ok(insights.conclusions.some((c) => c.id === 'concentracao_top3'));
  assert.ok(insights.conclusions.some((c) => c.id === 'maior_crescimento'));
  assert.ok(insights.conclusions.some((c) => c.id === 'maior_queda'));
  assert.ok(insights.conclusions.some((c) => c.id === 'variacao_acos'));
  assert.ok(insights.conclusions.some((c) => c.id === 'desperdicio_sem_retorno'));
});

import {
  calculateIdealPriceWithOperationalExpenses,
  calculateOperationalExpenseAllocation,
  evaluateRealProfitWithOperationalExpenses,
} from './ecommerceLogic';

test('calculateOperationalExpenseAllocation rateia gastos mensais proporcionalmente ao faturamento 30d real', () => {
  // Conta fatura R$ 10.000/30d e tem R$ 500/mês de gastos (5%)
  // Anúncio faturou R$ 2.000 em 20 unidades -> R$ 100 rateado / 20 = R$ 5,00/un.
  const alloc = calculateOperationalExpenseAllocation({
    totalGastosMensais: 500,
    faturamentoConta30d: 10000,
    faturamentoItem30d: 2000,
    unidadesItem30d: 20,
    precoAtual: 100,
  });
  assert.equal(alloc.semFaturamentoBase, false);
  assert.equal(alloc.percentualSobreFaturamento, 5);
  assert.equal(alloc.gastoTotalItem30d, 100);
  assert.equal(alloc.gastoUnitarioRateado, 5);

  // Item sem vendas no período usa proporção sobre preço atual
  const zeroItemAlloc = calculateOperationalExpenseAllocation({
    totalGastosMensais: 500,
    faturamentoConta30d: 10000,
    faturamentoItem30d: 0,
    unidadesItem30d: 0,
    precoAtual: 80,
  });
  assert.equal(zeroItemAlloc.gastoUnitarioRateado, 4); // 5% de R$ 80
  assert.equal(zeroItemAlloc.gastoTotalItem30d, 0);

  // Conta sem faturamento base protege contra divisão por zero
  const noRev = calculateOperationalExpenseAllocation({
    totalGastosMensais: 500,
    faturamentoConta30d: 0,
    faturamentoItem30d: 0,
    unidadesItem30d: 0,
    precoAtual: 100,
  });
  assert.equal(noRev.semFaturamentoBase, true);
  assert.equal(noRev.gastoUnitarioRateado, 0);
});

test('calculateIdealPriceWithOperationalExpenses calcula Preço Ideal cobrindo custo, tarifa ML, frete, imposto, gasto e Meta de Lucro', () => {
  // Abaixo de R$ 79 (taxa fixa R$ 6, frete 0): custo 25, comissao 12%, imp 6%, gasto 3, meta 20%
  // denom = 1 - 0.12 - 0.06 - 0.20 = 0.62 -> (25 + 6 + 3) / 0.62 = 54.84
  const below79 = calculateIdealPriceWithOperationalExpenses({
    custoReal: 25,
    comissaoPct: 12,
    impostoPct: 6,
    gastoOperacionalUnitario: 3,
    profitTarget: { tipo: 'pct', valor: 20 },
  });
  assert.equal(below79.taxaFixaAplicada, 6);
  assert.equal(below79.freteAplicado, 0);
  assert.ok(below79.precoIdeal !== null && below79.precoIdeal < 79);
  assert.ok((below79.margemNoPrecoIdealPct ?? 0) >= 20);

  // Acima de R$ 79 (frete R$ 18.50, taxa fixa 0): custo 60, comissao 12%, imp 6%, gasto 5, meta R$ 25/un.
  // denom = 1 - 0.12 - 0.06 = 0.82 -> (60 + 18.5 + 5 + 25) / 0.82 = 132.32
  const above79Brl = calculateIdealPriceWithOperationalExpenses({
    custoReal: 60,
    comissaoPct: 12,
    impostoPct: 6,
    gastoOperacionalUnitario: 5,
    profitTarget: { tipo: 'brl', valor: 25 },
  });
  assert.equal(above79Brl.taxaFixaAplicada, 0);
  assert.equal(above79Brl.freteAplicado, 18.5);
  assert.ok((above79Brl.precoIdeal ?? 0) >= 132);
  assert.ok((above79Brl.lucroNoPrecoIdeal ?? 0) >= 25);

  // Sem custo retorna null
  const noCost = calculateIdealPriceWithOperationalExpenses({
    custoReal: 0,
    comissaoPct: 12,
    impostoPct: 6,
    gastoOperacionalUnitario: 4,
  });
  assert.equal(noCost.precoIdeal, null);
});

test('evaluateRealProfitWithOperationalExpenses deduz gastos rateados e marca em_prejuizo quando negativo ou abaixo da Meta', () => {
  // Preço 100, lucro antes dos gastos = 18 (18%), gasto rateado = 6 -> lucro líquido real = 12 (12%)
  // Meta é 15%: embora lucro seja positivo (12), está abaixo da meta -> emPrejuizo = true, atingeMeta = false
  const belowMeta = evaluateRealProfitWithOperationalExpenses({
    precoVenda: 100,
    econ: {
      custo_real: 50,
      status_custo: 'Com Custo',
      comissaoPct: 12,
      impostoPct: 6,
      taxaFixa: 0,
      tarifaMl: 12,
      freteEstimado: 14,
      lucro_liquido: 18,
      margem_real: 18,
      acos_ideal: 9,
      roas_objetivo: 11.11,
    },
    gastoOperacionalUnitario: 6,
    profitTarget: { tipo: 'pct', valor: 15 },
  });
  assert.equal(belowMeta.lucroAntesGastos, 18);
  assert.equal(belowMeta.gastoOperacionalRateado, 6);
  assert.equal(belowMeta.lucroLiquidoReal, 12);
  assert.equal(belowMeta.margemRealPct, 12);
  assert.equal(belowMeta.atingeMeta, false);
  assert.equal(belowMeta.emPrejuizo, true);
  assert.ok((belowMeta.precoIdeal ?? 0) > 100);

  // Quando atinge meta de R$ 10/un., emPrejuizo = false
  const hitsBrlTarget = evaluateRealProfitWithOperationalExpenses({
    precoVenda: 100,
    econ: {
      custo_real: 50,
      status_custo: 'Com Custo',
      comissaoPct: 12,
      impostoPct: 6,
      taxaFixa: 0,
      tarifaMl: 12,
      freteEstimado: 14,
      lucro_liquido: 18,
      margem_real: 18,
      acos_ideal: 9,
      roas_objetivo: 11.11,
    },
    gastoOperacionalUnitario: 6,
    profitTarget: { tipo: 'brl', valor: 10 },
  });
  assert.equal(hitsBrlTarget.atingeMeta, true);
  assert.equal(hitsBrlTarget.emPrejuizo, false);
});

test('normalizeMlPromotionStatus e extractMlPromotionPriceAndDiscount reconhecem in_progress e offers v2', () => {
  assert.equal(normalizeMlPromotionStatus('in_progress'), 'started');
  assert.equal(normalizeMlPromotionStatus('started'), 'started');
  assert.equal(normalizeMlPromotionStatus('candidate'), 'candidate');

  const extracted = extractMlPromotionPriceAndDiscount({
    rawPromo: {
      status: 'in_progress',
      offers: [
        {
          original_price: 120,
          new_price: 96,
          discount_percentage: 20,
        },
      ],
    },
    fallbackPrice: 120,
  });
  assert.equal(extracted.originalPrice, 120);
  assert.equal(extracted.dealPrice, 96);
  assert.equal(extracted.descontoPct, 20);
});

test('computeStoreRevenueDistribution e computeMyStoreGlobalStats detalham custos, taxas do marketplace e lucro líquido em %', () => {
  const globalStats = computeMyStoreGlobalStats(INITIAL_LISTINGS);
  assert.ok((globalStats.custosTotais ?? 0) > 0);
  assert.ok((globalStats.taxasMarketplaceTotais ?? 0) > 0);
  assert.ok((globalStats.faturamentoComCusto ?? 0) > 0);

  const dist = computeStoreRevenueDistribution({
    faturamentoComCusto: globalStats.faturamentoComCusto,
    custosTotais: globalStats.custosTotais,
    taxasMarketplaceTotais: globalStats.taxasMarketplaceTotais,
    lucroLiquidoReal: globalStats.lucroLiquidoReal,
  });
  assert.equal(dist.hasData, true);
  assert.equal(dist.isNegativeProfit, false);
  const sumPct = Number((dist.custosPct + dist.taxasMarketplacePct + dist.lucroLiquidoPct).toFixed(1));
  assert.equal(sumPct, 100);

  const emptyDist = computeStoreRevenueDistribution({
    faturamentoComCusto: 0,
    custosTotais: null,
    taxasMarketplaceTotais: null,
    lucroLiquidoReal: null,
  });
  assert.equal(emptyDist.hasData, false);

  const lossDist = computeStoreRevenueDistribution({
    faturamentoComCusto: 100,
    custosTotais: 80,
    taxasMarketplaceTotais: 35,
    lucroLiquidoReal: -15,
  });
  assert.equal(lossDist.hasData, true);
  assert.equal(lossDist.isNegativeProfit, true);
  assert.equal(lossDist.lucroLiquidoPct, 0);
  assert.equal(Number((lossDist.custosPct + lossDist.taxasMarketplacePct).toFixed(1)), 100);
});

test('parseMlAdvertiserIdFromResponse extrai advertiser_id real preferindo MLB e nunca usa fallback fictício', () => {
  assert.equal(
    parseMlAdvertiserIdFromResponse({
      advertisers: [
        { advertiser_id: 111111, site_id: 'MLA', advertiser_name: 'OUTRA' },
        { advertiser_id: 3565599, site_id: 'MLB', advertiser_name: 'PETPLACEBR' },
      ],
    }),
    '3565599'
  );
  assert.equal(parseMlAdvertiserIdFromResponse([{ id: 987654, site_id: 'MLB' }]), '987654');
  assert.equal(parseMlAdvertiserIdFromResponse({ advertisers: [] }), '');
  assert.equal(parseMlAdvertiserIdFromResponse(null), '');
});

import {
  buildMlOrdersSearchUrl,
  computeTodayVisitsMerged,
  getBrasiliaOrderDateRange,
  isValidMlOrderStatus,
} from './ecommerceLogic';

test('buildMlOrdersSearchUrl mantém datas ISO -03:00 literais sem codificar dois-pontos como %3A', () => {
  const url = buildMlOrdersSearchUrl({
    sellerId: '123456789',
    fromIso: '2026-12-20T00:00:00.000-03:00',
    toIso: '2026-12-20T23:59:59.999-03:00',
    limit: 50,
    offset: 0,
  });
  assert.ok(
    url.includes('order.date_created.from=2026-12-20T00:00:00.000-03:00'),
    `URL deveria manter fromIso literal: ${url}`
  );
  assert.ok(
    url.includes('order.date_created.to=2026-12-20T23:59:59.999-03:00'),
    `URL deveria manter toIso literal: ${url}`
  );
  assert.equal(url.includes('%3A'), false);
  assert.equal(url.includes('seller=123456789'), true);
  assert.equal(url.includes('limit=50&offset=0'), true);
});

test('isValidMlOrderStatus aceita paid e confirmed e exclui cancelled e invalid', () => {
  assert.equal(isValidMlOrderStatus('paid'), true);
  assert.equal(isValidMlOrderStatus('confirmed'), true);
  assert.equal(isValidMlOrderStatus('payment_in_process'), true);
  assert.equal(isValidMlOrderStatus('payment_required'), true);
  assert.equal(isValidMlOrderStatus('partially_paid'), true);
  assert.equal(isValidMlOrderStatus('cancelled'), false);
  assert.equal(isValidMlOrderStatus('CANCELLED'), false);
  assert.equal(isValidMlOrderStatus('invalid'), false);
  assert.equal(isValidMlOrderStatus(''), false);
  assert.equal(isValidMlOrderStatus(null), false);
});

test('getBrasiliaOrderDateRange calcula exatamente -03:00 mesmo na virada de dia UTC', () => {
  // 2026-12-21T01:30:00Z = 2026-12-20 22:30:00 em America/Sao_Paulo (-03:00)
  const lateBrMs = Date.parse('2026-12-21T01:30:00Z');
  const rangeToday = getBrasiliaOrderDateRange(0, lateBrMs);
  assert.equal(rangeToday.hojeYYYYMMDD, '2026-12-20');
  assert.equal(rangeToday.fromHojeIso, '2026-12-20T00:00:00.000-03:00');
  assert.equal(rangeToday.toHojeIso, '2026-12-20T23:59:59.999-03:00');

  const range30d = getBrasiliaOrderDateRange(30, lateBrMs);
  assert.equal(range30d.fromYYYYMMDD, '2026-11-20');
  assert.equal(range30d.fromRangeIso, '2026-11-20T00:00:00.000-03:00');
  assert.equal(range30d.toRangeIso, '2026-12-20T23:59:59.999-03:00');
});

test('computeTodayVisitsMerged preserva maior contagem real de hoje entre time_window e /items/visits', () => {
  assert.equal(
    computeTodayVisitsMerged({
      dayMapValue: 0,
      timeWindowLast1Value: 18,
      dateRangeTodayValue: 24,
    }),
    24
  );
  assert.equal(
    computeTodayVisitsMerged({
      dayMapValue: 31,
      timeWindowLast1Value: 12,
      dateRangeTodayValue: 0,
    }),
    31
  );
});

test('isMlMetricsCacheFresh e sanitizeBrasiliaTimestampLabel bloqueiam epoch 0 (1969-12-31) e TTL expirado (>5min)', async () => {
  const {
    isValidEpochTimestampMs,
    isMlMetricsCacheFresh,
    sanitizeBrasiliaTimestampLabel,
  } = await import('./ecommerceLogic.js');

  assert.equal(isValidEpochTimestampMs(0), false);
  assert.equal(isValidEpochTimestampMs(NaN), false);
  assert.equal(isValidEpochTimestampMs(undefined), false);
  assert.equal(isValidEpochTimestampMs(1_766_200_000_000), true);

  const now = 1_766_200_000_000;
  assert.equal(
    isMlMetricsCacheFresh({
      atualizadoEmMs: now - 60_000,
      proximaAtualizacaoEmMs: now + 240_000,
      nowMs: now,
      ttlMs: 300_000,
    }),
    true
  );
  // Exatamente > 5 min (300.001 ms) expira mesmo com proximaAtualizacao no futuro
  assert.equal(
    isMlMetricsCacheFresh({
      atualizadoEmMs: now - 300_001,
      proximaAtualizacaoEmMs: now + 3_600_000,
      nowMs: now,
      ttlMs: 300_000,
    }),
    false
  );
  // proximaAtualizacaoEmMs = 0 (bug antigo do handleMlSync) invalida cache
  assert.equal(
    isMlMetricsCacheFresh({
      atualizadoEmMs: now - 10_000,
      proximaAtualizacaoEmMs: 0,
      nowMs: now,
      ttlMs: 300_000,
    }),
    false
  );
  // Timestamp futuro inválido (relógio dessincronizado)
  assert.equal(
    isMlMetricsCacheFresh({
      atualizadoEmMs: now + 60_000,
      proximaAtualizacaoEmMs: now + 360_000,
      nowMs: now,
      ttlMs: 300_000,
    }),
    false
  );

  assert.equal(sanitizeBrasiliaTimestampLabel('1969-12-31 21:00:00'), '');
  assert.equal(sanitizeBrasiliaTimestampLabel('1970-01-01 00:00:00'), '');
  assert.equal(
    sanitizeBrasiliaTimestampLabel('2026-12-20 14:35:00'),
    '2026-12-20 14:35:00'
  );
});

test('rankMlSuggestionsForUpSellerItem prioriza SKU exato e semelhança de título, peso e quantidade (Top 3)', async () => {
  const { rankMlSuggestionsForUpSellerItem } = await import('./ecommerceLogic.js');

  const suggestions = rankMlSuggestionsForUpSellerItem({
    upSellerSku: 'KIT-WHISKAS-P54',
    upSellerTitle: 'catalog: Kit 54 Sachês Whiskas Gatos Carne Molho 85g',
    mlListings: [
      {
        mlbId: 'MLB1001',
        contaId: 'c1',
        titulo: 'Ração Golden Cães Adultos 15kg',
        sellerSku: 'GOLDEN-15',
        preco: 159.9,
      },
      {
        mlbId: 'MLB1002',
        contaId: 'c1',
        titulo: 'Kit 54 Sachês Whiskas Carne ao Molho 85g Gatos Adultos',
        sellerSku: 'WHISKAS-OUTRO',
        preco: 119.9,
      },
      {
        mlbId: 'MLB1003',
        contaId: 'c1',
        titulo: 'Sachê Whiskas Frango Molho 85g',
        sellerSku: 'WHISKAS-FR',
        preco: 29.9,
      },
      {
        mlbId: 'MLB1004',
        contaId: 'c1',
        titulo: 'Kit Whiskas Carne',
        sellerSku: 'KIT-WHISKAS-P54',
        preco: 118.0,
      },
    ],
    limit: 3,
  });

  // Trava estrita: MLB1003 (Frango != Carne) e MLB1001 (15kg != 85g) são excluídos
  assert.equal(suggestions.length, 2);
  assert.equal(suggestions[0].mlbId, 'MLB1004');
  assert.equal(suggestions[0].score, 99);
  assert.equal(suggestions[1].mlbId, 'MLB1002');
  assert.ok(suggestions[0].score >= suggestions[1].score);
});

test('evaluateCriticalTitleCompatibility bloqueia divergências de gramatura (110g/45g/180g), quantidade (10/7/24) e sabor', async () => {
  const {
    evaluateCriticalTitleCompatibility,
    rankMlSuggestionsForUpSellerItem,
    matchMlListingWithUpSellerAndMap,
  } = await import('./ecommerceLogic.js');

  // 110g != 45g != 180g
  const diffWeight1 = evaluateCriticalTitleCompatibility({
    upSellerTitle: 'Biscoito Natural Dog 110g',
    mlTitle: 'Biscoito Natural Dog 45g',
  });
  assert.equal(diffWeight1.compatible, false);
  assert.equal(diffWeight1.weightStatus, 'conflict');

  const diffWeight2 = evaluateCriticalTitleCompatibility({
    upSellerTitle: 'Biscoito Natural Dog 110g',
    mlTitle: 'Biscoito Natural Dog 180g',
  });
  assert.equal(diffWeight2.compatible, false);
  assert.equal(diffWeight2.weightStatus, 'conflict');

  // 1,5kg === 1500g
  const sameWeightEquiv = evaluateCriticalTitleCompatibility({
    upSellerTitle: 'Ração Golden 1,5kg Carne',
    mlTitle: 'Ração Golden Carne 1500g',
  });
  assert.equal(sameWeightEquiv.compatible, true);
  assert.equal(sameWeightEquiv.weightStatus, 'exact');
  assert.equal(sameWeightEquiv.flavorStatus, 'exact');

  // "Kit 110g" NÃO deve extrair quantidade 110
  const kitWeightNoFalseQty = evaluateCriticalTitleCompatibility({
    upSellerTitle: 'Kit 110g Biscoito Carne',
    mlTitle: 'Biscoito Carne 110g',
  });
  assert.equal(kitWeightNoFalseQty.compatible, true);
  assert.deepEqual(kitWeightNoFalseQty.upQuantities, []);

  // 10 != 7 != 24
  const diffQty1 = evaluateCriticalTitleCompatibility({
    upSellerTitle: 'Kit 10 Ossinhos Bovino 110g',
    mlTitle: 'Kit 7 Ossinhos Bovino 110g',
  });
  assert.equal(diffQty1.compatible, false);
  assert.equal(diffQty1.quantityStatus, 'conflict');

  const diffQty2 = evaluateCriticalTitleCompatibility({
    upSellerTitle: 'Kit 10 Ossinhos Bovino 110g',
    mlTitle: 'Kit 24 Ossinhos Bovino 110g',
  });
  assert.equal(diffQty2.compatible, false);
  assert.equal(diffQty2.quantityStatus, 'conflict');

  // Sabor divergente
  const diffFlavor = evaluateCriticalTitleCompatibility({
    upSellerTitle: 'Petisco Palito Carne 110g',
    mlTitle: 'Petisco Palito Frango 110g',
  });
  assert.equal(diffFlavor.compatible, false);
  assert.equal(diffFlavor.flavorStatus, 'conflict');

  // Sugestões e auto-vínculo por SKU exato bloqueiam gramatura divergente
  const ranked = rankMlSuggestionsForUpSellerItem({
    upSellerSku: 'BISC-110',
    upSellerTitle: 'Biscoito Dog Carne 110g Kit 10',
    mlListings: [
      { mlbId: 'MLB-45G', contaId: 'c1', titulo: 'Biscoito Dog Carne 45g Kit 10', sellerSku: 'BISC-110' },
      { mlbId: 'MLB-180G', contaId: 'c1', titulo: 'Biscoito Dog Carne 180g Kit 10', sellerSku: 'OUTRO' },
      { mlbId: 'MLB-7UN', contaId: 'c1', titulo: 'Biscoito Dog Carne 110g Kit 7', sellerSku: 'OUTRO2' },
      { mlbId: 'MLB-FRANGO', contaId: 'c1', titulo: 'Biscoito Dog Frango 110g Kit 10', sellerSku: 'OUTRO3' },
      { mlbId: 'MLB-OK', contaId: 'c1', titulo: 'Biscoito Dog Carne 110g 10 unidades', sellerSku: 'OUTRO4' },
    ],
    limit: 3,
  });
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].mlbId, 'MLB-OK');

  const blockedExactSku = matchMlListingWithUpSellerAndMap({
    contaId: 'c1',
    itemId: 'MLB-45G',
    sellerSku: 'BISC-110',
    mlTitle: 'Biscoito Dog Carne 45g Kit 10',
    upSellerItems: [
      {
        id: '1',
        usuario: 'PlacePet',
        contaId: 'c1',
        sku: 'BISC-110',
        titulo: 'Biscoito Dog Carne 110g Kit 10',
        categoria: 'Ração',
        marketplace: 'Mercado Livre',
        estoqueAtual: 20,
        custoCompra: 19.9,
        statusCusto: 'Com Custo',
        pesoKg: 0.11,
        impostoPct: 6,
        precoVendaAtual: 0,
        url: '',
        imagem: '',
        atualizadoEmBr: '21/12/2026 06:00',
      },
    ],
    skuMapRelationships: [],
  });
  assert.equal(blockedExactSku.vinculado, false);
  assert.equal(blockedExactSku.tipoVinculo, 'sem_vinculo');
  assert.ok((blockedExactSku.conflitoAutoBloqueado || []).length > 0);
});

test('buildStrictDailyOrderSeries mantém zero estrito em dias sem pedidos reais e soma literal sem estimativas', async () => {
  const { buildStrictDailyOrderSeries } = await import('./ecommerceLogic');
  const map = new Map([
    [
      '2026-12-19',
      { dateKeyBr: '2026-12-19', faturamento: 250.5, unidades: 3, pedidos: 2 },
    ],
    [
      '2026-12-20',
      { dateKeyBr: '2026-12-20', faturamento: 149.5, unidades: 1, pedidos: 1 },
    ],
  ]);

  const result = buildStrictDailyOrderSeries({
    dateSlots: [
      { dateKeyBr: '2026-12-18', dataBr: '18/12' },
      { dateKeyBr: '2026-12-19', dataBr: '19/12' },
      { dateKeyBr: '2026-12-20', dataBr: '20/12' },
      { dateKeyBr: '2026-12-21', dataBr: '21/12' },
    ],
    dailyTotalsByDate: map,
  });

  // Dias sem pedidos (18/12 e 21/12) devem ser estritamente 0
  assert.deepEqual(result.rows[0], {
    dateKeyBr: '2026-12-18',
    dataBr: '18/12',
    faturamento: 0,
    unidades: 0,
    pedidos: 0,
  });
  assert.deepEqual(result.rows[3], {
    dateKeyBr: '2026-12-21',
    dataBr: '21/12',
    faturamento: 0,
    unidades: 0,
    pedidos: 0,
  });

  // Soma literal exata e ticket médio por pedidos pagos
  assert.equal(result.totals.faturamento, 400);
  assert.equal(result.totals.unidades, 4);
  assert.equal(result.totals.pedidos, 3);
  assert.equal(result.totals.ticketMedio, 133.33);

  // Período totalmente vazio deve ter ticketMedio = 0
  const emptyResult = buildStrictDailyOrderSeries({
    dateSlots: [{ dateKeyBr: '2026-12-21', dataBr: '21/12' }],
    dailyTotalsByDate: new Map(),
  });
  assert.equal(emptyResult.totals.faturamento, 0);
  assert.equal(emptyResult.totals.unidades, 0);
  assert.equal(emptyResult.totals.pedidos, 0);
  assert.equal(emptyResult.totals.ticketMedio, 0);
});

test('rankUpSellerSuggestionsForMlListing bloqueia medicamento para cobertor e matchesMultiWordNormalizedSearch ignora acentos e ordem', async () => {
  const {
    matchesMultiWordNormalizedSearch,
    rankUpSellerSuggestionsForMlListing,
  } = await import('./ecommerceLogic.js');

  const suggestions = rankUpSellerSuggestionsForMlListing({
    mlTitle: 'Cobertor Manta Soft Pet Cães e Gatos 100g 1 unidade',
    upSellerItems: [
      {
        id: 'med-1',
        usuario: 'PlacePet',
        contaId: 'c1',
        sku: 'MED-ANTIPULGAS',
        titulo: 'Medicamento Antipulgas Cães e Gatos 100g 1 unidade',
        categoria: 'Tapete Higiênico',
        marketplace: 'Mercado Livre',
        estoqueAtual: 10,
        custoCompra: 89.9,
        statusCusto: 'Com Custo',
        pesoKg: 0.1,
        impostoPct: 6,
        precoVendaAtual: 0,
        url: '',
        imagem: '',
        atualizadoEmBr: '21/12/2026 06:55',
      },
      {
        id: 'manta-1',
        usuario: 'PlacePet',
        contaId: 'c1',
        sku: 'MANTA-SOFT-AZ',
        titulo: 'Manta Microfibra Pet Cães e Gatos Azul 100g 1 unidade',
        categoria: 'Tapete Higiênico',
        marketplace: 'Mercado Livre',
        estoqueAtual: 25,
        custoCompra: 24.5,
        statusCusto: 'Com Custo',
        pesoKg: 0.1,
        impostoPct: 6,
        precoVendaAtual: 0,
        url: '',
        imagem: '',
        atualizadoEmBr: '21/12/2026 06:55',
      },
    ],
    limit: 3,
  });

  // Medicamento compartilha apenas "caes", "gatos", "pet", "100g", "1 unidade" -> deve ser bloqueado!
  assert.equal(suggestions.length, 1);
  assert.equal(suggestions[0].sku, 'MANTA-SOFT-AZ');

  // Busca sem acentos, case-insensitive e fora de ordem
  assert.equal(
    matchesMultiWordNormalizedSearch('Ração Golden Cães Carne 15kg', 'racao carne'),
    true
  );
  assert.equal(
    matchesMultiWordNormalizedSearch('Cobertor Manta Soft Pet Azul', 'manta'),
    true
  );
  assert.equal(
    matchesMultiWordNormalizedSearch('Cobertor Manta Soft Pet Azul', 'azul cobertor'),
    true
  );
  assert.equal(
    matchesMultiWordNormalizedSearch('Medicamento Antipulgas Cães', 'cobertor'),
    false
  );
});

test('computeMlReputationSafety calcula margem de segurança exata do termômetro verde e aggregateClaimsBySku identifica concentração', async () => {
  const { computeMlReputationSafety, aggregateClaimsBySku } = await import(
    './ecommerceLogic'
  );

  const result = computeMlReputationSafety({
    level_id: '5_green',
    power_seller_status: 'platinum',
    transactions: { completed: 1200 },
    metrics: {
      sales: { period: '60 days', completed: 500 },
      claims: { period: '60 days', rate: 0.014, value: 7 },
      delayed_handling_time: { period: '60 days', rate: 0.04, value: 20 },
      cancellations: { period: '60 days', rate: 0.006, value: 3 },
    },
  });

  assert.equal(result.levelId, '5_green');
  assert.equal(result.powerSellerStatus, 'platinum');
  assert.equal(result.salesWindowCompleted, 500);
  // 500 * 2% = 10 reclamações máx no verde; 10 - 7 = 3 restantes
  assert.equal(result.metrics.claims.limiteMaximoVerde, 10);
  assert.equal(result.metrics.claims.faltamParaAlertaVerde, 3);
  assert.equal(result.metrics.claims.emAlertaVerde, false);
  // 500 * 10% = 50 atrasos máx no verde; 50 - 20 = 30 restantes
  assert.equal(result.metrics.delayed_handling_time.limiteMaximoVerde, 50);
  assert.equal(result.metrics.delayed_handling_time.faltamParaAlertaVerde, 30);
  // 500 * 1.5% = 7 cancelamentos máx no verde; 7 - 3 = 4 restantes
  assert.equal(result.metrics.cancellations.limiteMaximoVerde, 7);
  assert.equal(result.metrics.cancellations.faltamParaAlertaVerde, 4);
  assert.equal(result.menorMargem?.key, 'claims');
  assert.equal(result.menorMargem?.faltamParaAlertaVerde, 3);

  // Sem vendas na janela: não inventa margem fictícia
  const emptyRep = computeMlReputationSafety({
    level_id: null,
    transactions: { completed: 0 },
    metrics: { sales: { completed: 0 } },
  });
  assert.equal(emptyRep.overallStatus, 'sem_dados');
  assert.equal(emptyRep.metrics.claims.faltamParaAlertaVerde, null);

  // Concentração por SKU
  const grouped = aggregateClaimsBySku([
    { claimId: '1', itemId: 'MLB100', sku: 'SKU-A', titulo: 'Produto A' },
    { claimId: '2', itemId: 'MLB100', sku: 'sku-a', titulo: 'Produto A' },
    { claimId: '3', itemId: 'MLB200', sku: 'SKU-B', titulo: 'Produto B' },
  ]);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].sku, 'SKU-A');
  assert.equal(grouped[0].totalReclamacoes, 2);
  assert.equal(grouped[0].concentrado, true);
  assert.equal(grouped[1].concentrado, false);
});

test('buildDailyActionQueue ordena as 4 categorias e filaPriorizada por impacto financeiro real decrescente', async () => {
  const { buildDailyActionQueue } = await import('./ecommerceLogic');

  const queue = buildDailyActionQueue({
    estancarPrejuizo: [
      {
        id: 'loss-1',
        categoria: 'estancar_prejuizo',
        categoriaLabel: 'Estancar Prejuízo',
        prioridade: 1,
        contaId: 'c1',
        nomeConta: 'Loja A',
        itemId: 'MLB1',
        sku: 'SKU-1',
        titulo: 'Item Prejuízo Ads',
        thumbnail: '',
        url: '',
        subtipo: 'ads_prejuizo',
        impactoFinanceiroRs: 420.5,
        resumoAcao: 'Gasto sem venda',
        acaoRecomendada: 'Pausar',
        detalhes: {},
      },
    ],
    evitarRuptura: [
      {
        id: 'rup-1',
        categoria: 'evitar_ruptura',
        categoriaLabel: 'Evitar Ruptura (< 7 dias)',
        prioridade: 2,
        contaId: 'c1',
        nomeConta: 'Loja A',
        itemId: 'MLB2',
        sku: 'SKU-2',
        titulo: 'Item Ruptura',
        thumbnail: '',
        url: '',
        subtipo: 'ruptura_estoque',
        impactoFinanceiroRs: 890,
        resumoAcao: 'Acaba em 3 dias',
        acaoRecomendada: 'Repor 60 un.',
        detalhes: { sugestaoRecompra30d: 60 },
      },
    ],
    oportunidadeLucro: [
      {
        id: 'opp-1',
        categoria: 'oportunidade_lucro',
        categoriaLabel: 'Oportunidade de Lucro (Promoção Válida)',
        prioridade: 4,
        contaId: 'c1',
        nomeConta: 'Loja A',
        itemId: 'MLB3',
        sku: 'SKU-3',
        titulo: 'Item Promoção Elegível',
        thumbnail: '',
        url: '',
        subtipo: 'promocao_elegivel',
        impactoFinanceiroRs: 180.25,
        resumoAcao: 'Lucro acima da meta',
        acaoRecomendada: 'Ativar promoção',
        detalhes: {},
      },
    ],
    atencaoPosVenda: [
      {
        id: 'pv-1',
        categoria: 'atencao_pos_venda',
        categoriaLabel: 'Atenção Pós-Venda',
        prioridade: 3,
        contaId: 'c1',
        nomeConta: 'Loja A',
        itemId: 'MLB4',
        sku: 'SKU-4',
        titulo: 'Item Reclamação',
        thumbnail: '',
        url: '',
        subtipo: 'reclamacao_aberta',
        impactoFinanceiroRs: 120,
        resumoAcao: 'Reclamação aberta',
        acaoRecomendada: 'Responder comprador',
        detalhes: {},
      },
    ],
  });

  assert.equal(queue.resumo.totalAcoes, 4);
  assert.equal(queue.resumo.estancarPrejuizoCount, 1);
  assert.equal(queue.resumo.evitarRupturaCount, 1);
  assert.equal(queue.resumo.oportunidadeLucroCount, 1);
  assert.equal(queue.resumo.atencaoPosVendaCount, 1);
  assert.equal(queue.resumo.impactoTotalFinanceiroRs, 1610.75);
  assert.deepEqual(
    queue.filaPriorizada.map((i) => i.id),
    ['rup-1', 'loss-1', 'opp-1', 'pv-1']
  );
});

test('dailyMessages possui 40+ frases curadas e rotaciona por America/Sao_Paulo com offset seguro', async () => {
  const {
    DAILY_MESSAGES,
    EXECUTIVE_GREETINGS,
    getBrasiliaDayOfYear,
    getDailyGreeting,
    getDailyMessageByOffset,
  } = await import('./dailyMessages');

  assert.ok(DAILY_MESSAGES.length >= 40);
  assert.ok(EXECUTIVE_GREETINGS.includes('Bem-vindo, Mestre.'));
  assert.ok(
    EXECUTIVE_GREETINGS.includes('Pronto para dominar os números, Mestre.')
  );
  const refs = new Set(DAILY_MESSAGES.map((m) => m.referencia));
  for (const requiredRef of [
    'Salmos 1:3',
    'Salmos 20:4',
    'Salmos 37:5',
    'Salmos 90:17',
    'Salmos 118:25',
    'Provérbios 16:3',
    'Josué 1:9',
  ]) {
    assert.ok(refs.has(requiredRef), `Referência obrigatória ausente: ${requiredRef}`);
  }
  assert.ok(
    DAILY_MESSAGES.some((m) =>
      m.mentalidade.includes('Seja implacável nos resultados e imparável nos ganhos.')
    )
  );

  // Virada de ano em UTC (2027-01-01T01:00:00Z ainda é 2026-12-31 22:00 em Brasília -> dia 365)
  const brNewYearEve = new Date('2027-01-01T01:00:00Z');
  assert.equal(getBrasiliaDayOfYear(brNewYearEve), 365);

  const g = getDailyGreeting(brNewYearEve);
  assert.ok(EXECUTIVE_GREETINGS.includes(g));

  const d1 = getDailyMessageByOffset(0, brNewYearEve);
  const d2 = getDailyMessageByOffset(1, brNewYearEve);
  const wrapped = getDailyMessageByOffset(DAILY_MESSAGES.length, brNewYearEve);
  assert.notEqual(d1.id, d2.id);
  assert.equal(d1.id, wrapped.id);
});

test('N:1 stock mapping: múltiplos MLB_IDs compartilham um único SKU_UpSeller e desvinculação remove apenas o alvo', () => {
  const sharedSku: InventoryCostItem = {
    id: 'inv-shared',
    usuario: 'PlacePet',
    contaId: 'conta-ml-1',
    sku: 'MANTA-SOFT-AZ',
    titulo: 'Manta Soft Azul Pet 90x70',
    categoria: 'Acessório / Coleira',
    marketplace: 'Mercado Livre',
    estoqueAtual: 42,
    custoCompra: 18.5,
    statusCusto: 'Com Custo',
    pesoKg: 0.4,
    impostoPct: 6,
    precoVendaAtual: 0,
    url: '',
    imagem: '',
    atualizadoEmBr: '21/12/2026 08:00',
  };

  const rels: SkuMapRelationshipRecord[] = [
    {
      usuario: 'PlacePet',
      contaId: 'conta-ml-1',
      mlbId: 'MLB1001',
      skuUpSeller: 'MANTA-SOFT-AZ',
      tituloMl: 'Manta Cobertor Soft Azul Cães',
      tituloUpSeller: sharedSku.titulo,
      tipoVinculo: 'manual',
      atualizadoEmBr: '21/12/2026 08:01',
    },
    {
      usuario: 'PlacePet',
      contaId: 'conta-ml-1',
      mlbId: 'MLB1002',
      skuUpSeller: 'MANTA-SOFT-AZ',
      tituloMl: 'Cobertor Pet Soft Azul 90x70 Promo',
      tituloUpSeller: sharedSku.titulo,
      tipoVinculo: 'manual',
      atualizadoEmBr: '21/12/2026 08:02',
    },
    {
      usuario: 'PlacePet',
      contaId: 'conta-ml-1',
      mlbId: 'MLB1003',
      skuUpSeller: 'MANTA-SOFT-AZ',
      tituloMl: 'Manta Quentinha Azul Gatos e Cães',
      tituloUpSeller: sharedSku.titulo,
      tipoVinculo: 'troca_manual',
      atualizadoEmBr: '21/12/2026 08:03',
    },
  ];

  // Todos os 3 MLB_IDs herdam exatamente o mesmo custo e estoque físico
  for (const mlbId of ['MLB1001', 'MLB1002', 'MLB1003']) {
    const match = matchMlListingWithUpSellerAndMap({
      contaId: 'conta-ml-1',
      itemId: mlbId,
      sellerSku: '',
      mlTitle: `Anúncio ${mlbId}`,
      upSellerItems: [sharedSku],
      skuMapRelationships: rels,
    });
    assert.equal(match.vinculado, true);
    assert.equal(match.custoVinculado?.sku, 'MANTA-SOFT-AZ');
    assert.equal(match.custoVinculado?.estoqueAtual, 42);

    const econ = resolveListingRealCostEconomics({
      precoVenda: 49.9,
      sellerSku: '',
      itemId: mlbId,
      contaId: 'conta-ml-1',
      titulo: `Anúncio ${mlbId}`,
      inventoryItems: [sharedSku],
      skuMapRelationships: rels,
    });
    assert.equal(econ.custo_real, 18.5);
    assert.equal(econ.status_custo, 'Com Custo');
  }

  // Simula desvincular apenas MLB1002 (chave única Usuario, Conta_ID, MLB_ID)
  const afterUnlink = rels.filter((r) => !(r.contaId === 'conta-ml-1' && r.mlbId === 'MLB1002'));
  assert.equal(afterUnlink.length, 2);

  const removedCheck = matchMlListingWithUpSellerAndMap({
    contaId: 'conta-ml-1',
    itemId: 'MLB1002',
    sellerSku: '',
    mlTitle: 'Cobertor Pet Soft Azul 90x70 Promo',
    upSellerItems: [sharedSku],
    skuMapRelationships: afterUnlink,
  });
  assert.equal(removedCheck.vinculado, false);

  for (const survivingMlb of ['MLB1001', 'MLB1003']) {
    const alive = matchMlListingWithUpSellerAndMap({
      contaId: 'conta-ml-1',
      itemId: survivingMlb,
      sellerSku: '',
      mlTitle: `Anúncio ${survivingMlb}`,
      upSellerItems: [sharedSku],
      skuMapRelationships: afterUnlink,
    });
    assert.equal(alive.vinculado, true);
    assert.equal(alive.custoVinculado?.sku, 'MANTA-SOFT-AZ');
    assert.equal(alive.custoVinculado?.custoCompra, 18.5);
  }
});

test('matchesMultiWordNormalizedSearch ignora acentos, caixa, /, -, * e casa códigos compactos', () => {
  const sample = 'KIT-20*SACHÊ/CARNE Ração Úmida Cães 100g';
  assert.equal(matchesMultiWordNormalizedSearch(sample, 'kit 20 sache carne'), true);
  assert.equal(matchesMultiWordNormalizedSearch(sample, 'SACHE-CARNE/100g'), true);
  assert.equal(matchesMultiWordNormalizedSearch(sample, 'kit20sache'), true);
  assert.equal(matchesMultiWordNormalizedSearch(sample, 'racao umida'), true);
  assert.equal(matchesMultiWordNormalizedSearch(sample, 'frango*100g'), false);
});

import {
  buildOfficialHourlyRankings,
  computeWindowConversionPct,
  resolveRealListingDisplayTitle,
} from './ecommerceLogic';
import {
  mapDashboardPeriodToMetricsKey,
  mapPeriodToWindowField,
  normalizeMlMetricsPeriodKey,
  type MlItemRealMetrics,
} from '../types/mlMetrics';

test('alinhamento de chaves de período aceita 24h/h24, 7d/d7, 15d/d15 e 30d/d30', () => {
  assert.equal(normalizeMlMetricsPeriodKey('24h'), '24h');
  assert.equal(normalizeMlMetricsPeriodKey('h24'), '24h');
  assert.equal(normalizeMlMetricsPeriodKey('hoje'), '24h');
  assert.equal(normalizeMlMetricsPeriodKey('7d'), '7d');
  assert.equal(normalizeMlMetricsPeriodKey('d7'), '7d');
  assert.equal(normalizeMlMetricsPeriodKey('15d'), '15d');
  assert.equal(normalizeMlMetricsPeriodKey('d15'), '15d');
  assert.equal(normalizeMlMetricsPeriodKey('30d'), '30d');
  assert.equal(normalizeMlMetricsPeriodKey('d30'), '30d');

  assert.equal(mapPeriodToWindowField('24h'), 'h24');
  assert.equal(mapPeriodToWindowField('h24'), 'h24');
  assert.equal(mapPeriodToWindowField('7d'), 'd7');
  assert.equal(mapPeriodToWindowField('d7'), 'd7');
  assert.equal(mapPeriodToWindowField('15d'), 'd15');
  assert.equal(mapPeriodToWindowField('d15'), 'd15');
  assert.equal(mapPeriodToWindowField('30d'), 'd30');
  assert.equal(mapPeriodToWindowField('d30'), 'd30');

  assert.equal(mapDashboardPeriodToMetricsKey('h24'), '24h');
  assert.equal(mapDashboardPeriodToMetricsKey('d15'), '15d');
});

test('resolveRealListingDisplayTitle nunca retorna apenas código MLB quando há título ou permalink real', () => {
  assert.equal(
    resolveRealListingDisplayTitle({
      titulo: 'Tapete Higiênico Super Seco Cães 30 Unidades',
      itemId: 'MLB4455667788',
      sellerSku: 'TAP-30',
      permalink: 'https://produto.mercadolivre.com.br/MLB-4455667788-tapete-higienico-_JM',
    }),
    'Tapete Higiênico Super Seco Cães 30 Unidades'
  );
  assert.equal(
    resolveRealListingDisplayTitle({
      titulo: 'MLB4455667788',
      itemId: 'MLB4455667788',
      sellerSku: 'TAP-30',
      permalink: 'https://produto.mercadolivre.com.br/MLB-4455667788-tapete-higienico-caes-30un-_JM',
    }),
    'Tapete Higienico Caes 30un'
  );
  assert.equal(
    resolveRealListingDisplayTitle({
      titulo: 'MLB-4455667788',
      itemId: 'MLB4455667788',
      sellerSku: 'SKU-PET-99',
      permalink: 'https://produto.mercadolivre.com.br/MLB-4455667788',
    }),
    'Anúncio SKU SKU-PET-99'
  );
});

test('buildOfficialHourlyRankings filtra e ordena rigorosamente por período (24h/h24, 7d/d7, 15d/d15, 30d/d30) em múltiplas contas', () => {
  const makeItem = (params: {
    itemId: string;
    contaId: string;
    nomeConta: string;
    titulo: string;
    h24: [number, number, number]; // [visitas, unidades, faturamento]
    d7: [number, number, number];
    d15: [number, number, number];
    d30: [number, number, number];
  }): MlItemRealMetrics => ({
    itemId: params.itemId,
    contaId: params.contaId,
    nomeConta: params.nomeConta,
    sellerId: params.contaId,
    sellerSku: `SKU-${params.itemId}`,
    titulo: params.titulo,
    url: `https://produto.mercadolivre.com.br/MLB-${params.itemId.replace(/^MLB/, '')}`,
    thumbnail: 'https://http2.mlstatic.com/D_NQ_NP_sample.jpg',
    status: 'active',
    preco: 100,
    originalPrice: 120,
    estoqueAtual: 20,
    fotos: 6,
    full: true,
    catalogo: false,
    tipoAnuncio: 'Premium',
    listingTypeId: 'gold_pro',
    categoryId: 'MLB1071',
    janelas: {
      h24: {
        visitas: params.h24[0],
        unidades: params.h24[1],
        pedidos: params.h24[1],
        faturamento: params.h24[2],
        taxaConversaoPct: computeWindowConversionPct(params.h24[0], params.h24[1]),
      },
      d7: {
        visitas: params.d7[0],
        unidades: params.d7[1],
        pedidos: params.d7[1],
        faturamento: params.d7[2],
        taxaConversaoPct: computeWindowConversionPct(params.d7[0], params.d7[1]),
      },
      d15: {
        visitas: params.d15[0],
        unidades: params.d15[1],
        pedidos: params.d15[1],
        faturamento: params.d15[2],
        taxaConversaoPct: computeWindowConversionPct(params.d15[0], params.d15[1]),
      },
      d30: {
        visitas: params.d30[0],
        unidades: params.d30[1],
        pedidos: params.d30[1],
        faturamento: params.d30[2],
        taxaConversaoPct: computeWindowConversionPct(params.d30[0], params.d30[1]),
      },
    },
    historicoHorario: Array(24).fill(0),
    historicoHorario24h: Array(24).fill(0),
    horarioPico: '14h',
    historicoDiario: [],
    origemDados: 'leitura_direta',
    seloOrigem: '🟢 Leitura Direta',
  });

  const items: MlItemRealMetrics[] = [
    makeItem({
      itemId: 'MLB101',
      contaId: 'conta-1',
      nomeConta: 'PlacePet',
      titulo: 'Ração Golden Adultos 15kg',
      h24: [5, 2, 320], // 40% conv em 24h (<10 visitas, deve vencer conversão em 24h!)
      d7: [200, 10, 1600],
      d15: [350, 18, 2880],
      d30: [800, 30, 4800],
    }),
    makeItem({
      itemId: 'MLB102',
      contaId: 'conta-2',
      nomeConta: 'PetPrime',
      titulo: 'Areia Higiênica Sílica 4kg',
      h24: [40, 4, 240], // 10% conv, mais acessado & mais comprado em 24h
      d7: [90, 15, 900],
      d15: [120, 22, 1320],
      d30: [180, 45, 2700],
    }),
    makeItem({
      itemId: 'MLB103',
      contaId: 'conta-1',
      nomeConta: 'PlacePet',
      titulo: 'Comedouro Inox Antiderrapante 500ml',
      h24: [0, 0, 0], // Zerado em 24h (não deve entrar nos rankings de 24h!)
      d7: [25, 0, 0],
      d15: [500, 5, 250],
      d30: [1200, 12, 600],
    }),
  ];

  const r24 = buildOfficialHourlyRankings(items, 'h24');
  assert.deepEqual(
    r24.maisAcessados.map((i) => i.itemId),
    ['MLB102', 'MLB101']
  );
  assert.deepEqual(
    r24.maisComprados.map((i) => i.itemId),
    ['MLB102', 'MLB101']
  );
  assert.deepEqual(
    r24.maiorConversao.map((i) => i.itemId),
    ['MLB101', 'MLB102']
  );

  const r7 = buildOfficialHourlyRankings(items, 'd7');
  assert.deepEqual(
    r7.maisAcessados.map((i) => i.itemId),
    ['MLB101', 'MLB102', 'MLB103']
  );
  assert.deepEqual(
    r7.maisComprados.map((i) => i.itemId),
    ['MLB102', 'MLB101']
  );
  assert.deepEqual(
    r7.maiorConversao.map((i) => i.itemId),
    ['MLB102', 'MLB101', 'MLB103']
  );

  const r30 = buildOfficialHourlyRankings(items, '30d');
  assert.equal(r30.maisAcessados[0].itemId, 'MLB103');
  assert.equal(r30.maisComprados[0].itemId, 'MLB102');
  assert.equal(r30.maiorConversao[0].itemId, 'MLB102'); // 45/180 = 25% > 30/800 = 3.75%
});

import {
  extractMlItemMetadataFromApiBody,
  groupPromotionsByMlbId,
  mergeMlPromoMetadataWithCatalogFallback,
  shouldEmitPromotionsPermissionWarning,
} from './ecommerceLogic';
import type { MlPromocaoRealItem } from '../types/mlMetrics';

test('groupPromotionsByMlbId agrupa múltiplas campanhas pelo MLB_ID sem duplicar o anúncio e preserva permalink literal', () => {
  const basePromo = (overrides: Partial<MlPromocaoRealItem>): MlPromocaoRealItem => ({
    contaId: 'conta-ml-1',
    nomeConta: 'PlacePet',
    sellerId: '123456',
    itemId: 'MLB-4455667788',
    titulo: 'Ração Golden Formula Cães Adultos Carne e Arroz 15kg',
    title: 'Ração Golden Formula Cães Adultos Carne e Arroz 15kg',
    sellerSku: 'RAC-GOLD-15',
    SELLER_SKU: 'RAC-GOLD-15',
    url: 'https://produto.mercadolivre.com.br/MLB-4455667788-racao-golden-formula-15kg-_JM',
    permalink: 'https://produto.mercadolivre.com.br/MLB-4455667788-racao-golden-formula-15kg-_JM',
    thumbnail: 'http://http2.mlstatic.com/D_NQ_NP_gold.jpg',
    promocaoId: 'CAMP-1',
    promocaoNome: 'Oferta do Dia 10%',
    promocaoTipo: 'DEAL',
    status: 'candidate',
    statusLabel: 'Elegível',
    original_price: 180,
    deal_price: 162,
    desconto_pct: 10,
    preco_atual: 180,
    tarifa_ml: 20,
    frete: 18,
    imposto_valor: 9.72,
    custo_real: 95,
    gastos: 2,
    gasto_operacional_rateado: 2,
    lucro_liquido: 17.28,
    lucro_liquido_antes_gastos: 19.28,
    margem_real: 10.67,
    lucro_preco_atual: 31,
    margem_preco_atual: 17.2,
    preco_ideal: 165,
    atinge_meta: true,
    em_prejuizo: false,
    meta_lucro_label: '10%',
    fonte_promocao: 'seller_promotions',
    status_custo: 'Com Custo',
    classificacao: 'lucrativa',
    ...overrides,
  });

  const grouped = groupPromotionsByMlbId([
    basePromo({
      promocaoId: 'CAMP-20PCT',
      promocaoNome: 'Mega Liquidação 20%',
      status: 'candidate',
      deal_price: 144,
      desconto_pct: 20,
      lucro_liquido: 1.5,
    }),
    basePromo({
      promocaoId: 'CAMP-12PCT',
      promocaoNome: 'Vitrine Ativa 12%',
      status: 'started',
      statusLabel: 'Ativa',
      deal_price: 158.4,
      desconto_pct: 12,
      lucro_liquido: 14.1,
    }),
    basePromo({
      promocaoId: 'CAMP-8PCT',
      promocaoNome: 'Campanha Leve 8%',
      status: 'candidate',
      deal_price: 165.6,
      desconto_pct: 8,
      lucro_liquido: 20.4,
    }),
  ]);

  assert.equal(grouped.length, 1);
  const g = grouped[0];
  assert.equal(g.itemId, 'MLB4455667788');
  assert.equal(g.statusPrincipalLabel, '✅ Você já ativou');
  assert.equal(g.hasActiveCampaign, true);
  assert.equal(g.hasEligibleCampaign, true);
  assert.equal(g.opcoesCampanha.length, 3);
  assert.equal(g.campanhaPrincipal.promocaoId, 'CAMP-12PCT'); // ativa primeiro
  assert.equal(g.opcoesCampanha[1].promocaoId, 'CAMP-8PCT'); // maior lucro entre elegíveis
  assert.equal(g.opcoesCampanha[2].promocaoId, 'CAMP-20PCT');
  assert.equal(
    g.permalink,
    'https://produto.mercadolivre.com.br/MLB-4455667788-racao-golden-formula-15kg-_JM'
  );
  assert.equal(g.thumbnail, 'https://http2.mlstatic.com/D_NQ_NP_gold.jpg');
});

test('extractMlItemMetadataFromApiBody e mergeMlPromoMetadataWithCatalogFallback extraem foto HTTPS, título real, SELLER_SKU e permalink sem texto genérico', () => {
  const extracted = extractMlItemMetadataFromApiBody({
    id: 'MLB-5649528745',
    title: 'Bebedouro Fonte Automática Para Gatos Inox 2L Silenciosa',
    pictures: [{ url: 'http://http2.mlstatic.com/D_pic.jpg', secure_url: 'https://http2.mlstatic.com/D_pic_sec.jpg' }],
    secure_thumbnail: 'https://http2.mlstatic.com/D_thumb_sec.jpg',
    thumbnail: 'http://http2.mlstatic.com/D_thumb.jpg',
    attributes: [{ id: 'SELLER_SKU', value_name: 'BEB-INOX-2L' }],
    permalink: 'https://produto.mercadolivre.com.br/MLB-5649528745-bebedouro-fonte-inox-_JM',
    price: 129.9,
    original_price: 149.9,
    listing_type_id: 'gold_pro',
    catalog_listing: false,
    status: 'active',
  });
  assert.ok(extracted);
  assert.equal(extracted.itemId, 'MLB5649528745');
  assert.equal(extracted.title, 'Bebedouro Fonte Automática Para Gatos Inox 2L Silenciosa');
  assert.equal(extracted.thumbnail, 'https://http2.mlstatic.com/D_pic_sec.jpg');
  assert.equal(extracted.sellerSku, 'BEB-INOX-2L');
  assert.equal(
    extracted.permalink,
    'https://produto.mercadolivre.com.br/MLB-5649528745-bebedouro-fonte-inox-_JM'
  );

  // Fallback para thumbnail / thumbnail_id / protocol-relative (forçando https://) quando pictures estiver vazio
  const extractedThumbFallback = extractMlItemMetadataFromApiBody({
    id: 'MLB5649528746',
    title: 'Arranhador Torre 3 Andares Pelúcia Cinza',
    thumbnail: '//http2.mlstatic.com/D_NQ_NP_torre.jpg',
    seller_custom_field: 'ARR-3AND',
    permalink: 'https://produto.mercadolivre.com.br/MLB-5649528746-arranhador-torre-_JM',
    price: 199,
  });
  assert.equal(extractedThumbFallback?.thumbnail, 'https://http2.mlstatic.com/D_NQ_NP_torre.jpg');
  assert.equal(extractedThumbFallback?.sellerSku, 'ARR-3AND');

  const extractedThumbIdFallback = extractMlItemMetadataFromApiBody({
    id: 'MLB5649528749',
    title: 'Cama Nuvem Pet Redonda Pelúcia 60cm',
    thumbnail_id: '912345-MLB777888_012025',
    permalink: 'https://produto.mercadolivre.com.br/MLB-5649528749-cama-nuvem-pet-_JM',
    price: 119,
  });
  assert.equal(
    extractedThumbIdFallback?.thumbnail,
    'https://http2.mlstatic.com/D_912345-MLB777888_012025-I.jpg'
  );

  // Cruzamento com Catalogo_Lojas quando lote/individual falhar ou vier com título antigo genérico
  const merged = mergeMlPromoMetadataWithCatalogFallback({
    itemId: 'MLB-5649528747',
    prevMeta: {
      titulo: 'Anúncio ativo no Mercado Livre',
      thumbnail: '',
      sellerSku: '',
      permalinkLiteral: '',
    },
    catalogFallback: {
      itemId: 'MLB5649528747',
      titulo: 'Kit 4 Tapetes Higiênicos Laváveis Pet Grande',
      thumbnail: 'http://http2.mlstatic.com/D_tapete_lavavel.jpg',
      sellerSku: 'TAP-LAV-4',
      permalink: 'https://produto.mercadolivre.com.br/MLB-5649528747-kit-4-tapetes-lavaveis-_JM',
      preco: 89.9,
      originalPrice: 109.9,
      catalogo: false,
    },
  });
  assert.equal(merged.titulo, 'Kit 4 Tapetes Higiênicos Laváveis Pet Grande');
  assert.equal(merged.thumbnail, 'https://http2.mlstatic.com/D_tapete_lavavel.jpg');
  assert.equal(merged.sellerSku, 'TAP-LAV-4');
  assert.equal(
    merged.permalinkLiteral,
    'https://produto.mercadolivre.com.br/MLB-5649528747-kit-4-tapetes-lavaveis-_JM'
  );

  // Nunca retorna "Anúncio ativo no Mercado Livre" mesmo sem título/SKU/slug
  const emptyTitleResolved = resolveRealListingDisplayTitle({
    titulo: 'Anúncio ativo no Mercado Livre',
    itemId: 'MLB5649528748',
    sellerSku: '',
    permalink: 'https://produto.mercadolivre.com.br/MLB-5649528748',
  });
  assert.notEqual(emptyTitleResolved, 'Anúncio ativo no Mercado Livre');
  assert.equal(emptyTitleResolved, 'Anúncio MLB5649528748');
});

test('shouldEmitPromotionsPermissionWarning só exibe aviso de reconexão quando 0 promoções carregadas E erro 401/403', () => {
  assert.equal(
    shouldEmitPromotionsPermissionWarning({
      totalPromocoes: 12,
      totalAgrupadas: 6,
      mainQueryPermissionDenied: true,
    }),
    false
  );
  assert.equal(
    shouldEmitPromotionsPermissionWarning({
      totalPromocoes: 1,
      totalAgrupadas: 1,
      mainQueryPermissionDenied: true,
    }),
    false
  );
  assert.equal(
    shouldEmitPromotionsPermissionWarning({
      totalPromocoes: 0,
      totalAgrupadas: 0,
      mainQueryPermissionDenied: false,
    }),
    false
  );
  assert.equal(
    shouldEmitPromotionsPermissionWarning({
      totalPromocoes: 0,
      totalAgrupadas: 0,
      mainQueryPermissionDenied: true,
    }),
    true
  );
});

test('getMlListingTypeBadgeInfo identifica gold_pro como Premium e gold_special como Clássico', () => {
  const premium = getMlListingTypeBadgeInfo('gold_pro');
  assert.equal(premium.modality, 'premium');
  assert.equal(premium.badgeText, '💎 Premium');
  assert.equal(premium.isPremium, true);

  const classic = getMlListingTypeBadgeInfo('gold_special');
  assert.equal(classic.modality, 'classic');
  assert.equal(classic.badgeText, '🏷️ Clássico');
  assert.equal(classic.isClassic, true);
});

test('parseMlListingPriceFee extrai tarifa oficial exata de /sites/MLB/listing_prices e retorna tarifaIndisponivel quando ausente', () => {
  const officialObj = parseMlListingPriceFee({
    apiJson: {
      listing_type_id: 'gold_pro',
      sale_fee_amount: 16.5,
      sale_fee_details: {
        percentage_fee: 17.5,
        fixed_fee: 6.25,
        gross_amount: 16.5,
      },
    },
    price: 58.57,
    listingTypeId: 'gold_pro',
  });
  assert.equal(officialObj.source, 'listing_prices');
  assert.equal(officialObj.officialSaleFeeAmount, 16.5);
  assert.equal(officialObj.officialGrossAmount, 16.5);
  assert.equal(officialObj.officialFixedFee, 6.25);
  assert.equal(officialObj.comissaoPct, 17.5);
  assert.equal(officialObj.taxaFixa, 0);
  assert.equal(officialObj.tarifaIndisponivel, false);

  const officialArr = parseMlListingPriceFee({
    apiJson: [
      {
        listing_type_id: 'gold_special',
        sale_fee_amount: 21.6,
        sale_fee_details: { percentage_fee: 12, fixed_fee: 0 },
      },
      {
        listing_type_id: 'gold_pro',
        sale_fee_amount: 30.6,
        sale_fee_details: { percentage_fee: 17, fixed_fee: 0 },
      },
    ],
    price: 180,
    listingTypeId: 'gold_special',
  });
  assert.equal(officialArr.source, 'listing_prices');
  assert.equal(officialArr.saleFeeAmount, 21.6);
  assert.equal(officialArr.officialSaleFeeAmount, 21.6);
  assert.equal(officialArr.comissaoPct, 12);

  const unavailableFee = parseMlListingPriceFee({
    apiJson: null,
    price: 60,
    listingTypeId: 'gold_pro',
  });
  assert.equal(unavailableFee.source, 'fallback');
  assert.equal(unavailableFee.tarifaIndisponivel, true);
  assert.equal(unavailableFee.comissaoPct, 0);
  assert.equal(unavailableFee.officialSaleFeeAmount, null);
  assert.equal(unavailableFee.officialFixedFee, null);
});

test('parseStrictOfficialMlPromotionEntry filtra estritamente started/candidate com campanha real e rejeita pending/sintéticas', () => {
  const validStarted = parseStrictOfficialMlPromotionEntry({
    rawPromo: {
      id: 'P-MLB991',
      name: 'Natal Pet 2026',
      type: 'DEAL',
      status: 'started',
      original_price: 120,
      price: 96,
      variation_id: 112233,
    },
    itemId: 'MLB5649528745',
    fallbackPrice: 120,
  });
  assert.ok(validStarted);
  assert.equal(validStarted.status, 'started');
  assert.equal(validStarted.promocaoNome, 'Natal Pet 2026');
  assert.equal(validStarted.dealPrice, 96);
  assert.equal(validStarted.dedupeCampaignKey, 'p-mlb991');

  const validCandidateWithNestedCampaign = parseStrictOfficialMlPromotionEntry({
    rawPromo: {
      status: 'candidate',
      campaign: { id: 'CAMP-ANITTACO', name: 'Anittaço' },
      offers: [{ original_price: 100, new_price: 85, discount_percentage: 15 }],
    },
    itemId: 'MLB5649528745',
    fallbackPrice: 100,
  });
  assert.ok(validCandidateWithNestedCampaign);
  assert.equal(validCandidateWithNestedCampaign.status, 'candidate');
  assert.equal(validCandidateWithNestedCampaign.promocaoNome, 'Anittaço');
  assert.equal(validCandidateWithNestedCampaign.dealPrice, 85);

  const rejectedPending = parseStrictOfficialMlPromotionEntry({
    rawPromo: {
      id: 'P-PEND',
      name: 'Campanha Pendente',
      status: 'pending',
      original_price: 100,
      price: 80,
    },
    itemId: 'MLB5649528745',
  });
  assert.equal(rejectedPending, null);

  const rejectedNoCampaignNameOrId = parseStrictOfficialMlPromotionEntry({
    rawPromo: {
      id: 'MLB5649528745',
      type: 'PRICE_DISCOUNT',
      status: 'started',
      original_price: 100,
      price: 80,
    },
    itemId: 'MLB5649528745',
  });
  assert.equal(rejectedNoCampaignNameOrId, null);

  const rejectedVitrine = parseStrictOfficialMlPromotionEntry({
    rawPromo: {
      id: 'VITRINE_MLB5649528745',
      name: 'Promoção Ativa na Vitrine',
      status: 'started',
      original_price: 100,
      price: 80,
    },
    itemId: 'MLB5649528745',
  });
  assert.equal(rejectedVitrine, null);

  const rejectedNoLiteralPrice = parseStrictOfficialMlPromotionEntry({
    rawPromo: {
      id: 'P-EMPTY',
      name: 'Sem Preço Real',
      status: 'candidate',
    },
    itemId: 'MLB5649528745',
    fallbackPrice: 100,
  });
  assert.equal(rejectedNoLiteralPrice, null);
});

test('groupPromotionsByModality e groupMonitoredListingsByModality agrupam Clássico e Premium pelo mesmo SKU ou catalog_product_id', () => {
  const mkPromo = (
    itemId: string,
    listingTypeId: string,
    mappedSku: string,
    catalogProductId: string,
    dealPrice: number
  ) => ({
    contaId: 'loja-1',
    nomeConta: 'Pet Prime',
    sellerId: '123',
    itemId,
    titulo: 'Ração Golden Gatos 10kg',
    title: 'Ração Golden Gatos 10kg',
    sellerSku: mappedSku,
    SELLER_SKU: mappedSku,
    mappedSku,
    catalogProductId,
    listingTypeId,
    listingTypeLabel: listingTypeId === 'gold_pro' ? '💎 Premium' : '🏷️ Clássico',
    url: `https://produto.mercadolivre.com.br/${itemId}-racao`,
    permalink: `https://produto.mercadolivre.com.br/${itemId}-racao`,
    thumbnail: 'https://http2.mlstatic.com/D_NQ_NP_123-I.jpg',
    promocaoId: 'CAMP-1',
    promocaoNome: 'Natal',
    promocaoTipo: 'DEAL',
    status: 'started' as const,
    statusLabel: 'Ativa' as const,
    original_price: 160,
    deal_price: dealPrice,
    desconto_pct: 10,
    preco_atual: 160,
    tarifa_ml: 20,
    frete: 18,
    imposto_valor: 8,
    custo_real: 90,
    lucro_liquido: 10,
    margem_real: 7,
    lucro_preco_atual: 18,
    margem_preco_atual: 11,
    status_custo: 'Com Custo' as const,
    classificacao: 'lucrativa' as const,
  });

  const groupedByMlb = groupPromotionsByMlbId([
    mkPromo('MLB200', 'gold_pro', 'SKU-GOLD-10', 'MLBU123', 148),
    mkPromo('MLB100', 'gold_special', 'SKU-GOLD-10', 'MLBU123', 140),
    mkPromo('MLB300', 'gold_special', '', '', 95),
  ]);

  const cardGroups = groupPromotionsByModality(groupedByMlb);
  assert.equal(cardGroups.length, 2);
  const sharedCard = cardGroups.find((c) => c.variants.length === 2);
  assert.ok(sharedCard);
  assert.equal(sharedCard.variants[0].modality, 'classic');
  assert.equal(sharedCard.variants[0].itemId, 'MLB100');
  assert.equal(sharedCard.variants[1].modality, 'premium');
  assert.equal(sharedCard.variants[1].itemId, 'MLB200');

  const baseListing = INITIAL_LISTINGS[0];
  const listingCards = groupMonitoredListingsByModality([
    {
      ...baseListing,
      id: 'MLB500',
      contaId: 'loja-1',
      url: 'https://produto.mercadolivre.com.br/MLB-500-tapete',
      sellerSku: '',
      catalogProductId: 'MLBU999',
      listingTypeId: 'gold_pro',
      tipoAnuncio: 'Premium',
    },
    {
      ...baseListing,
      id: 'MLB400',
      contaId: 'loja-1',
      url: 'https://produto.mercadolivre.com.br/MLB-400-tapete',
      sellerSku: '',
      catalogProductId: 'MLBU999',
      listingTypeId: 'gold_special',
      tipoAnuncio: 'Clássico',
    },
  ]);
  assert.equal(listingCards.length, 1);
  assert.equal(listingCards[0].variants.length, 2);
  assert.equal(listingCards[0].variants[0].modalityLabel, '🏷️ Clássico');
  assert.equal(listingCards[0].variants[1].modalityLabel, '💎 Premium');
});

test('parseMlOfficialSellerShippingCost extrai list_cost oficial, diferencia cotação CEP e retorna unavailable/null quando API não responde', () => {
  const officialFreeShip = parseMlOfficialSellerShippingCost({
    apiJson: {
      coverage: {
        all_country: {
          list_cost: 21.45,
          currency_id: 'BRL',
        },
      },
    },
    freeShipping: true,
    endpointSource: 'users_shipping_options_free',
  });
  assert.equal(officialFreeShip.source, 'shipping_options_free');
  assert.equal(officialFreeShip.cost, 21.45);
  assert.equal(officialFreeShip.listCost, 21.45);
  assert.equal(officialFreeShip.freeShipping, true);
  assert.equal(officialFreeShip.isEstimatedQuote, false);

  // Item < R$ 79 com free_shipping=false ainda cobra custo fixo operacional retornado em list_cost
  const fixedOperationalUnder79 = parseMlOfficialSellerShippingCost({
    apiJson: {
      coverage: {
        all_country: {
          list_cost: 7.9,
        },
      },
    },
    freeShipping: false,
    price: 49.9,
    endpointSource: 'users_shipping_options_free',
  });
  assert.equal(fixedOperationalUnder79.source, 'shipping_options_free');
  assert.equal(fixedOperationalUnder79.classification, 'custo_operacional_vendedor');
  assert.equal(fixedOperationalUnder79.cost, 7.9);
  assert.equal(fixedOperationalUnder79.freeShipping, false);

  const buyerPaysZeroListCost = parseMlOfficialSellerShippingCost({
    apiJson: {
      coverage: {
        all_country: {
          list_cost: 0,
        },
      },
    },
    freeShipping: false,
    endpointSource: 'users_shipping_options_free',
  });
  assert.equal(buyerPaysZeroListCost.source, 'buyer_pays');
  assert.equal(buyerPaysZeroListCost.classification, 'pago_pelo_comprador');
  assert.equal(buyerPaysZeroListCost.cost, 0);
  assert.equal(buyerPaysZeroListCost.freeShipping, false);

  // Sem retorno da API, mesmo com free_shipping=false, NÃO assume custo zero ao vendedor!
  const missingApiWithFreeShipFalse = parseMlOfficialSellerShippingCost({
    apiJson: null,
    freeShipping: false,
  });
  assert.equal(missingApiWithFreeShipFalse.source, 'unavailable');
  assert.equal(missingApiWithFreeShipFalse.classification, 'indisponivel');
  assert.equal(missingApiWithFreeShipFalse.cost, null);

  const unavailableNoFixedEstimate = parseMlOfficialSellerShippingCost({
    apiJson: null,
    freeShipping: true,
  });
  assert.equal(unavailableNoFixedEstimate.source, 'unavailable');
  assert.equal(unavailableNoFixedEstimate.classification, 'indisponivel');
  assert.equal(unavailableNoFixedEstimate.cost, null);
});

test('groupPromotionsByMlbId consolida duplicatas de variação pelo mesmo nome/ID de campanha e prioriza started', () => {
  const basePromo = {
    contaId: 'loja-1',
    nomeConta: 'Pet Prime',
    sellerId: '123',
    itemId: 'MLB777888999',
    titulo: 'Ração Golden Fórmula 15kg',
    title: 'Ração Golden Fórmula 15kg',
    sellerSku: 'GOLD-15',
    SELLER_SKU: 'GOLD-15',
    url: 'https://produto.mercadolivre.com.br/MLB-777888999-racao-golden',
    permalink: 'https://produto.mercadolivre.com.br/MLB-777888999-racao-golden',
    thumbnail: 'https://http2.mlstatic.com/D_NQ_NP_777-I.jpg',
    promocaoTipo: 'DEAL',
    original_price: 200,
    deal_price: 170,
    desconto_pct: 15,
    preco_atual: 200,
    tarifa_ml: 23.8,
    frete: 22.9,
    imposto_valor: 10.2,
    custo_real: 100,
    lucro_liquido: 13.1,
    margem_real: 7.7,
    lucro_preco_atual: 25,
    margem_preco_atual: 12.5,
    status_custo: 'Com Custo' as const,
    classificacao: 'lucrativa' as const,
  };

  const grouped = groupPromotionsByMlbId([
    {
      ...basePromo,
      promocaoId: '',
      promocaoNome: 'Natal',
      status: 'candidate',
      statusLabel: 'Elegível',
      deal_price: 165,
      lucro_liquido: 9.5,
    },
    {
      ...basePromo,
      promocaoId: 'P-NATAL-2026',
      promocaoNome: 'Natal',
      status: 'started',
      statusLabel: 'Ativa',
      deal_price: 170,
      lucro_liquido: 13.1,
    },
    {
      ...basePromo,
      promocaoId: 'P-REBAJAS-2026',
      promocaoNome: 'Ofertas Relâmpago',
      status: 'candidate',
      statusLabel: 'Elegível',
      deal_price: 155,
      desconto_pct: 22.5,
      lucro_liquido: 2.0,
    },
  ]);

  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].opcoesCampanha.length, 2);
  assert.equal(grouped[0].hasActiveCampaign, true);
  assert.equal(grouped[0].statusPrincipalLabel, '✅ Você já ativou');
  assert.equal(grouped[0].campanhaPrincipal.status, 'started');
  assert.equal(grouped[0].campanhaPrincipal.promocaoNome, 'Natal');
  assert.equal(grouped[0].campanhaPrincipal.promocaoId, 'P-NATAL-2026');
  assert.equal(grouped[0].opcoesCampanha[1].status, 'candidate');
  assert.equal(grouped[0].opcoesCampanha[1].promocaoNome, 'Ofertas Relâmpago');
});




