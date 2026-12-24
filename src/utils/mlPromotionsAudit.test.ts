import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMlListingPricesQueryParams,
  buildMlPromotionQuotePayload,
  buildMlPromotionsHeaders,
  classifyMlPromotionModality,
  classifyMlPromotionStatus,
  extractMlItemMetadataFromApiBody,
  extractMlPromotionPriceAndDiscount,
  fetchMlApiJsonWithRetry,
  formatMlPromotionDisplayName,
  normalizeMlPromotionStatus,
  paginateMlPromotionCampaignItems,
  parseMlListingPriceFee,
  parseMlNetProceeds,
  parseMlOfficialSellerShippingCost,
  parseOptionalNonNegativeFiniteNumber,
  parseStrictOfficialMlPromotionEntry,
  resolveListingRealCostEconomics,
  simulatePromoPriceMetrics,
} from './ecommerceLogic';

// =============================================================================
// SUÍTE DE AUDITORIA — PROMOÇÕES E TARIFAS OFICIAIS DO MERCADO LIVRE
// Classificação dos testes:
//   - UNITÁRIO: valida lógica pura de parsing, classificação e formatação.
//   - FIXTURE: valida estruturas documentadas pela API v2 do Mercado Livre
//     (sem credenciais reais). NÃO representa chamada real contra api.mercadolibre.com.
//   - INTEGRAÇÃO (mock HTTP): valida retry/backoff, timeout, JSON inválido,
//     HTTP 400/401/403/404/429/500 e paginação multi-página com deduplicação.
// =============================================================================

function mockJsonResponse(body: unknown, status = 200, headers?: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...(headers || {}) },
  });
}

// 1. Anúncio sem promoção (lista vazia / null)
test('[UNITÁRIO] 01 - anúncio sem promoção retorna null sem inventar campanha', () => {
  assert.equal(
    parseStrictOfficialMlPromotionEntry({ rawPromo: null, itemId: 'MLB100' }),
    null
  );
  assert.equal(
    parseStrictOfficialMlPromotionEntry({ rawPromo: undefined, itemId: 'MLB100' }),
    null
  );
});

// 2. Anúncio com promoção ativa
test('[FIXTURE] 02 - promoção ativa (started) preserva preço, status e origem', () => {
  const parsed = parseStrictOfficialMlPromotionEntry({
    itemId: 'MLB5419375949',
    rawPromo: {
      id: 'P-MLB999',
      name: 'Oferta Pet Dezembro',
      type: 'DEAL',
      status: 'started',
      original_price: 59.9,
      price: 49.9,
    },
  });
  assert.ok(parsed);
  assert.equal(parsed.status, 'started');
  assert.equal(parsed.statusLabel, 'Ativa');
  assert.equal(parsed.promocaoNome, 'Oferta Pet Dezembro');
  assert.equal(parsed.nomeInformadoPelaApi, true);
  assert.equal(parsed.originalPrice, 59.9);
  assert.equal(parsed.originalPriceSource, 'api_promotion');
  assert.equal(parsed.dealPrice, 49.9);
  assert.equal(parsed.descontoSource, 'calculado_radar');
  assert.equal(parsed.hasSuggestedPrice, false);
});

// 3, 4, 5. Promoção futura, encerrada e cancelada
test('[UNITÁRIO] 03/04/05 - separa futura (pending), encerrada (finished) e cancelada (cancelled)', () => {
  for (const [rawStatus, expectedCanonical, expectedCat] of [
    ['pending', 'pending', 'futura'],
    ['finished', 'finished', 'encerrada'],
    ['cancelled', 'cancelled', 'cancelada'],
  ] as const) {
    assert.equal(normalizeMlPromotionStatus(rawStatus), expectedCanonical);
    assert.equal(classifyMlPromotionStatus(expectedCanonical).category, expectedCat);

    // Por padrão, NÃO entra como acionável
    assert.equal(
      parseStrictOfficialMlPromotionEntry({
        itemId: 'MLB123',
        rawPromo: { id: 'P-1', type: 'DEAL', status: rawStatus, price: 20 },
      }),
      null
    );

    // Com includeNonActionable=true, é preservada com categoria exata
    const audited = parseStrictOfficialMlPromotionEntry({
      itemId: 'MLB123',
      includeNonActionable: true,
      rawPromo: { id: 'P-1', type: 'DEAL', status: rawStatus, price: 20 },
    });
    assert.ok(audited);
    assert.equal(audited.status, expectedCanonical);
    assert.equal(audited.statusCategory, expectedCat);
  }
});

// 6, 7, 8, 9. Modalidades LIGHTNING, DEAL, DOD e campanha tradicional
test('[FIXTURE] 06/07/08/09 - identifica LIGHTNING, DEAL, DOD, PRICE_DISCOUNT e SMART', () => {
  const lightning = parseStrictOfficialMlPromotionEntry({
    itemId: 'MLB5419375949',
    rawPromo: {
      id: 'L-1',
      type: 'LIGHTNING',
      status: 'candidate',
      original_price: 39.9,
      price: 38.7,
      min_discounted_price: 7.99,
      max_discounted_price: 25.09,
    },
  });
  assert.ok(lightning);
  assert.equal(lightning.modalityCode, 'LIGHTNING');
  assert.equal(lightning.precoMin, 7.99);
  assert.equal(lightning.precoMax, 25.09);
  assert.equal(lightning.dealPrice, 25.09);
  assert.equal(lightning.hasOfficialRange, true);
  assert.equal(lightning.hasSuggestedPrice, false);

  for (const code of ['DEAL', 'DOD', 'PRICE_DISCOUNT', 'MARKETPLACE_CAMPAIGN', 'SELLER_CAMPAIGN', 'SMART', 'PRE_NEGOTIATED', 'VOLUME'] as const) {
    const cls = classifyMlPromotionModality(code);
    assert.equal(cls.code, code);
    assert.equal(cls.isUnknown, false);
  }
});

// 10, 11, 12, 13. Redução de tarifa, desconto no preço, subsídio informado e ausente
test('[UNITÁRIO] 10/11/12/13 - distingue fee_discount, meli_percentage, seller_percentage e null quando ausentes', () => {
  const withSubsidy = parseStrictOfficialMlPromotionEntry({
    itemId: 'MLB500',
    rawPromo: {
      id: 'SMART-1',
      type: 'SMART',
      status: 'candidate',
      original_price: 100,
      offers: [
        {
          new_price: 80,
          discount_percentage: 20,
          fee_discount: 4.5,
          meli_percentage: 10,
          seller_percentage: 10,
          net_proceeds: 62.5,
        },
      ],
    },
  });
  assert.ok(withSubsidy);
  assert.equal(withSubsidy.feeDiscount, 4.5);
  assert.equal(withSubsidy.meliPercentage, 10);
  assert.equal(withSubsidy.sellerPercentage, 10);
  assert.equal(withSubsidy.netProceeds, 62.5);
  assert.equal(withSubsidy.descontoPct, 20);
  assert.equal(withSubsidy.descontoSource, 'api_offer');
  assert.equal(withSubsidy.hasSuggestedPrice, true);
  assert.equal(withSubsidy.suggestedPriceSource, 'offer_new_price');

  const withoutSubsidy = parseStrictOfficialMlPromotionEntry({
    itemId: 'MLB501',
    rawPromo: {
      id: 'DEAL-1',
      type: 'DEAL',
      status: 'started',
      original_price: 100,
      price: 90,
    },
  });
  assert.ok(withoutSubsidy);
  assert.equal(withoutSubsidy.feeDiscount, null);
  assert.equal(withoutSubsidy.meliPercentage, null);
  assert.equal(withoutSubsidy.sellerPercentage, null);
  assert.equal(withoutSubsidy.netProceeds, null);
});

// 14, 15, 16, 17, 18, 19, 20. Campos ausentes permanecem null / sem nomes inventados / desconhecido preservado
test('[UNITÁRIO] 14-20 - preserva ausências como null, não inventa nome nem original_price e preserva modalidade desconhecida', () => {
  const missingFields = parseStrictOfficialMlPromotionEntry({
    itemId: 'MLB777',
    fallbackPrice: 199.9,
    fallbackOriginalPrice: 249.9,
    rawPromo: {
      id: 'P-NONAME',
      type: 'BRAND_NEW_EXPERIMENTAL_TYPE',
      status: 'candidate',
      max_discounted_price: 150,
    },
  });
  assert.ok(missingFields);
  assert.equal(missingFields.promocaoNome, '');
  assert.equal(missingFields.nomeInformadoPelaApi, false);
  assert.equal(formatMlPromotionDisplayName(missingFields.promocaoNome), 'Nome não informado pela API');
  assert.equal(missingFields.originalPrice, null);
  assert.equal(missingFields.originalPriceSource, null);
  assert.equal(missingFields.descontoPct, null);
  assert.equal(missingFields.descontoSource, 'indisponivel');
  assert.equal(missingFields.hasSuggestedPrice, false);
  assert.equal(missingFields.precoSugerido, null);
  assert.equal(missingFields.feeDiscount, null);
  assert.equal(missingFields.meliPercentage, null);
  assert.equal(missingFields.netProceeds, null);
  assert.equal(missingFields.isUnknownType, true);
  assert.equal(missingFields.modalityCode, 'UNKNOWN');
  assert.ok(missingFields.rawPayloadSnapshot);
});

// 21-27. Tratamento de erros HTTP 401/403/404/429/500, timeout e JSON inválido
test('[INTEGRAÇÃO mock HTTP] 21-27 - fetchMlApiJsonWithRetry trata 401, 403, 404, 429, 500, timeout e JSON inválido', async () => {
  const headers = buildMlPromotionsHeaders('tok-test');

  const r401 = await fetchMlApiJsonWithRetry({
    url: 'https://api.mercadolibre.com/seller-promotions/items/MLB1?app_version=v2',
    headers,
    maxRetries: 0,
    fetchImpl: async () => new Response('unauth', { status: 401 }),
  });
  assert.equal(r401.ok, false);
  assert.equal(r401.permissionDenied, true);
  assert.equal(r401.error?.errorType, 'http_401');

  const r403 = await fetchMlApiJsonWithRetry({
    url: 'https://api.mercadolibre.com/seller-promotions/items/MLB1?app_version=v2',
    headers,
    maxRetries: 0,
    fetchImpl: async () => new Response('forbidden', { status: 403 }),
  });
  assert.equal(r403.ok, false);
  assert.equal(r403.permissionDenied, true);
  assert.equal(r403.error?.errorType, 'http_403');

  const r404 = await fetchMlApiJsonWithRetry({
    url: 'https://api.mercadolibre.com/seller-promotions/items/MLB1?app_version=v2',
    headers,
    maxRetries: 0,
    fetchImpl: async () => new Response('not found', { status: 404 }),
  });
  assert.equal(r404.ok, false);
  assert.equal(r404.permissionDenied, false);
  assert.equal(r404.error?.errorType, 'http_404');

  let calls429 = 0;
  const r429 = await fetchMlApiJsonWithRetry({
    url: 'https://api.mercadolibre.com/seller-promotions/items/MLB1?app_version=v2',
    headers,
    maxRetries: 1,
    retryBaseDelayMs: 10,
    fetchImpl: async () => {
      calls429 += 1;
      if (calls429 === 1) return new Response('rate limit', { status: 429 });
      return mockJsonResponse([{ id: 'P-1', status: 'started', price: 10 }]);
    },
  });
  assert.equal(calls429, 2);
  assert.equal(r429.ok, true);

  const r500 = await fetchMlApiJsonWithRetry({
    url: 'https://api.mercadolibre.com/seller-promotions/items/MLB1?app_version=v2',
    headers,
    maxRetries: 1,
    retryBaseDelayMs: 10,
    fetchImpl: async () => new Response('server err', { status: 500 }),
  });
  assert.equal(r500.ok, false);
  assert.equal(r500.error?.errorType, 'http_5xx');
  assert.equal(r500.attempts, 2);

  const rTimeout = await fetchMlApiJsonWithRetry({
    url: 'https://api.mercadolibre.com/seller-promotions/items/MLB1?app_version=v2',
    headers,
    maxRetries: 0,
    timeoutMs: 500,
    fetchImpl: async () => {
      const err = new Error('The operation was aborted.');
      err.name = 'AbortError';
      throw err;
    },
  });
  assert.equal(rTimeout.ok, false);
  assert.equal(rTimeout.error?.errorType, 'timeout');

  const rInvalidJson = await fetchMlApiJsonWithRetry({
    url: 'https://api.mercadolibre.com/seller-promotions/items/MLB1?app_version=v2',
    headers,
    maxRetries: 0,
    fetchImpl: async () => new Response('{invalid json', { status: 200 }),
  });
  assert.equal(rInvalidJson.ok, false);
  assert.equal(rInvalidJson.error?.errorType, 'invalid_json');
});

// 28, 29, 32. Paginação com múltiplas páginas, deduplicação e falha parcial
test('[INTEGRAÇÃO mock HTTP] 28/29/32 - paginateMlPromotionCampaignItems pagina search_after, deduplica e sinaliza incompletude em erro', async () => {
  const headers = buildMlPromotionsHeaders('tok-test');
  let pageCalls = 0;
  const okPaginated = await paginateMlPromotionCampaignItems({
    campaignId: 'P-MLB-BIG',
    campaignName: 'Black Pet',
    campaignType: 'DEAL',
    headers,
    limit: 2,
    maxPages: 10,
    retryBaseDelayMs: 10,
    fetchImpl: async () => {
      pageCalls += 1;
      if (pageCalls === 1) {
        return mockJsonResponse({
          results: [
            { id: 'MLB1', status: 'started', price: 50 },
            { id: 'MLB2', status: 'started', price: 60 },
          ],
          paging: { searchAfter: 'CURSOR_2', total: 3 },
        });
      }
      return mockJsonResponse({
        results: [
          { id: 'MLB2', status: 'started', price: 60 }, // duplicado proposital
          { id: 'MLB3', status: 'candidate', max_discounted_price: 70 },
        ],
        paging: { searchAfter: '', total: 3 },
      });
    },
  });
  assert.equal(okPaginated.pagesFetched, 2);
  assert.equal(okPaginated.incomplete, false);
  assert.equal(okPaginated.items.length, 3); // deduplicou MLB2

  let partialCalls = 0;
  const partial = await paginateMlPromotionCampaignItems({
    campaignId: 'P-MLB-FAIL',
    campaignName: null,
    campaignType: 'DEAL',
    headers,
    maxRetries: 0,
    maxPages: 5,
    fetchImpl: async () => {
      partialCalls += 1;
      if (partialCalls === 1) {
        return mockJsonResponse({
          results: [{ id: 'MLB1', status: 'started', price: 50 }],
          paging: { searchAfter: 'CURSOR_2', total: 2 },
        });
      }
      return new Response('err', { status: 503 });
    },
  });
  assert.equal(partial.incomplete, true);
  assert.equal(partial.items.length, 1);
  assert.equal(partial.errors.length, 1);
  assert.equal(partial.errors[0].httpStatus, 503);
});

// 31, 33, 34, 35. Resposta parcial, valor monetário inválido, ausência de valor líquido, encerrada na atualização
test('[UNITÁRIO] 31/33/34/35 - valida strings monetárias inválidas, listing_prices parcial e zero explícito vs null', () => {
  assert.equal(parseOptionalNonNegativeFiniteNumber('abc'), null);
  assert.equal(parseOptionalNonNegativeFiniteNumber(''), null);
  assert.equal(parseOptionalNonNegativeFiniteNumber(null), null);
  assert.equal(parseOptionalNonNegativeFiniteNumber(-5), null);
  assert.equal(parseOptionalNonNegativeFiniteNumber('0'), 0);
  assert.equal(parseOptionalNonNegativeFiniteNumber(0), 0);
  assert.equal(parseOptionalNonNegativeFiniteNumber('19,90'), 19.9);

  const partialListingPrice = parseMlListingPriceFee({
    apiJson: { listing_type_id: 'gold_special', sale_fee_details: { percentage_fee: 0 } },
    price: 100,
    listingTypeId: 'gold_special',
  });
  assert.equal(partialListingPrice.tarifaIndisponivel, false);
  assert.equal(partialListingPrice.officialPercentageFee, 0);
  assert.equal(partialListingPrice.officialSaleFeeAmount, null);
  assert.equal(partialListingPrice.officialGrossAmount, null);
  assert.equal(partialListingPrice.officialFixedFee, null);

  // Promoção encerrada durante atualização NÃO aparece como ativa
  const endedDuringRefresh = parseStrictOfficialMlPromotionEntry({
    itemId: 'MLB900',
    rawPromo: { id: 'P-900', name: 'Campanha Encerrada', status: 'finished', price: 40 },
  });
  assert.equal(endedDuringRefresh, null);
});

// 36. Novas modalidades oficiais: PRICE_MATCHING, PRICE_MATCHING_MELI_ALL e UNHEALTHY_STOCK
test('[FIXTURE] 36 - identifica PRICE_MATCHING, PRICE_MATCHING_MELI_ALL e UNHEALTHY_STOCK com metadados corretos', () => {
  const pm = classifyMlPromotionModality('PRICE_MATCHING');
  assert.equal(pm.code, 'PRICE_MATCHING');
  assert.equal(pm.isUnknown, false);
  assert.equal(pm.coFunded, true);
  assert.equal(pm.meliFullFunded, false);

  const pmAll = classifyMlPromotionModality('PRICE_MATCHING_MELI_ALL');
  assert.equal(pmAll.code, 'PRICE_MATCHING_MELI_ALL');
  assert.equal(pmAll.isUnknown, false);
  assert.equal(pmAll.meliFullFunded, true);
  assert.equal(pmAll.coFunded, false);

  const unhealthy = classifyMlPromotionModality('UNHEALTHY_STOCK');
  assert.equal(unhealthy.code, 'UNHEALTHY_STOCK');
  assert.equal(unhealthy.isUnknown, false);
  assert.equal(unhealthy.fulfillmentLiquidation, true);

  const parsedPmAll = parseStrictOfficialMlPromotionEntry({
    itemId: 'MLB888111',
    rawPromo: {
      id: 'P-PM-ALL',
      name: 'Competitivo ML',
      type: 'PRICE_MATCHING_MELI_ALL',
      status: 'started',
      original_price: 100,
      price: 85,
      meli_percentage: 15,
      seller_percentage: 0,
    },
  });
  assert.ok(parsedPmAll);
  assert.equal(parsedPmAll.modalityCode, 'PRICE_MATCHING_MELI_ALL');
  assert.equal(parsedPmAll.meliFullFunded, true);
  assert.equal(parsedPmAll.meliPercentage, 15);
  assert.equal(parsedPmAll.sellerPercentage, 0);
});

// 37. net_proceeds estruturado (objeto CBT/Global Selling vs número BRL) sem contaminar moeda BRL
test('[UNITÁRIO] 37 - parseMlNetProceeds preserva objeto CBT sem converter USD como BRL e mantém campos brutos', () => {
  const usdObj = parseMlNetProceeds({
    amount: 42.5,
    currency_id: 'USD',
    selling_fee: 8.5,
    shipping_fee: 5.0,
  });
  assert.equal(usdObj.numeric, null); // NÃO mistura USD em cálculos BRL
  assert.deepEqual(usdObj.details, {
    amount: 42.5,
    currencyId: 'USD',
    sellingFee: 8.5,
    shippingFee: 5.0,
    sourceFormat: 'object',
  });

  const brlObj = parseMlNetProceeds({
    amount: 65.0,
    currency_id: 'BRL',
    selling_fee: 14.0,
    shipping_fee: 11.0,
  });
  assert.equal(brlObj.numeric, 65.0);
  assert.equal(brlObj.details?.sourceFormat, 'object');
  assert.equal(brlObj.details?.currencyId, 'BRL');

  const scalar = parseMlNetProceeds(72.3);
  assert.equal(scalar.numeric, 72.3);
  assert.equal(scalar.details?.sourceFormat, 'number');

  const entryWithUsdNet = parseStrictOfficialMlPromotionEntry({
    itemId: 'MLB404999',
    rawPromo: {
      id: 'P-CBT',
      name: 'CBT Promo',
      type: 'SMART',
      status: 'started',
      original_price: 100,
      price: 90,
      net_proceeds: { amount: 12.5, currency_id: 'USD', selling_fee: 2.0, shipping_fee: 1.5 },
    },
  });
  assert.ok(entryWithUsdNet);
  assert.equal(entryWithUsdNet.netProceeds, null); // moeda USD não vira valor BRL
  assert.equal(entryWithUsdNet.netProceedsDetails?.currencyId, 'USD');
  assert.equal(entryWithUsdNet.netProceedsDetails?.amount, 12.5);
});

// 38. listing_prices: sem dupla contagem de fixed_fee e sinalização de parâmetros essenciais ausentes
test('[UNITÁRIO] 38 - parseMlListingPriceFee não soma fixed_fee duas vezes e registra missingFeeParams', () => {
  const parsed = parseMlListingPriceFee({
    apiJson: [
      {
        listing_type_id: 'gold_special',
        sale_fee_amount: 14.65,
        sale_fee_details: {
          percentage_fee: 12,
          fixed_fee: 6.85,
          gross_amount: 14.65,
          financing_add_on_fee: 0,
        },
      },
    ],
    price: 65,
    listingTypeId: 'gold_special',
    categoryId: 'MLB108704',
    logisticType: '',
    shippingMode: '',
    billableWeight: null,
  });
  assert.equal(parsed.tarifaIndisponivel, false);
  assert.equal(parsed.fixedFeeAlreadyIncludedInSaleFee, true);
  assert.equal(parsed.officialFixedFee, 6.85);
  assert.equal(parsed.officialSaleFeeAmount, 14.65);
  assert.equal(parsed.officialFinancingAddOnFee, 0);
  // taxaFixa fica 0 e saleFeeAmount fica apenas 12% de 65 = 7.80 (sem somar 6.85 com shipping API)
  assert.equal(parsed.taxaFixa, 0);
  assert.equal(parsed.saleFeeAmount, 7.8);
  assert.deepEqual(parsed.missingFeeParams, [
    'logistic_type',
    'shipping_mode',
    'billable_weight',
  ]);
});

// 39. Paginação encaminha promotion_type normalizado em maiúsculas na query string
test('[INTEGRAÇÃO mock HTTP] 39 - paginateMlPromotionCampaignItems envia promotion_type em maiúsculas e app_version=v2', async () => {
  const capturedUrls: string[] = [];
  await paginateMlPromotionCampaignItems({
    campaignId: 'P-MLB-SMART',
    campaignName: 'Campanha Smart',
    campaignType: 'smart',
    headers: buildMlPromotionsHeaders('tok-test'),
    fetchImpl: async (input) => {
      capturedUrls.push(String(input));
      return mockJsonResponse({ results: [], paging: { total: 0 } });
    },
  });
  assert.equal(capturedUrls.length, 1);
  const url = new URL(capturedUrls[0]);
  assert.equal(url.searchParams.get('app_version'), 'v2');
  assert.equal(url.searchParams.get('promotion_type'), 'SMART');
});

// 40. extractMlItemMetadataFromApiBody extrai shippingMode e billableWeight sem estimar ausentes
test('[UNITÁRIO] 40 - extractMlItemMetadataFromApiBody extrai shippingMode e billableWeight literais', () => {
  const withFields = extractMlItemMetadataFromApiBody({
    id: 'MLB123456789',
    title: 'Ração Teste 10kg',
    price: 150,
    listing_type_id: 'gold_special',
    category_id: 'MLB108704',
    shipping: {
      free_shipping: true,
      logistic_type: 'fulfillment',
      mode: 'me2',
      billable_weight: 10500,
    },
  });
  assert.ok(withFields);
  assert.equal(withFields.logisticType, 'fulfillment');
  assert.equal(withFields.shippingMode, 'me2');
  assert.equal(withFields.billableWeight, 10500);

  const withoutOptional = extractMlItemMetadataFromApiBody({
    id: 'MLB123456789',
    title: 'Ração Teste 10kg',
    price: 150,
    shipping: { free_shipping: false },
  });
  assert.ok(withoutOptional);
  assert.equal(withoutOptional.shippingMode, '');
  assert.equal(withoutOptional.billableWeight, null);
});

// 41. Nulabilidade estrita: preço ausente -> null vs zero explícito -> 0
test('[UNITÁRIO] 41 - extractMlPromotionPriceAndDiscount diferencia preço ausente (null) de zero explícito (0)', () => {
  const missing = extractMlPromotionPriceAndDiscount({
    rawPromo: { id: 'P-MISSING', type: 'DEAL', status: 'candidate', original_price: 150, discount_percentage: 20 },
    fallbackPrice: 150,
  });
  assert.equal(missing.originalPrice, 150);
  assert.equal(missing.dealPrice, null);
  assert.equal(missing.precoMin, null);
  assert.equal(missing.precoMax, null);
  assert.equal(missing.descontoPct, null);
  assert.equal(missing.hasSuggestedPrice, false);

  const explicitZero = extractMlPromotionPriceAndDiscount({
    rawPromo: { id: 'P-ZERO', type: 'DEAL', status: 'started', original_price: 150, price: 0 },
    fallbackPrice: 150,
  });
  assert.equal(explicitZero.dealPrice, 0);
  assert.equal(explicitZero.descontoPct, 100);
});

// 42. Matriz semântica de frete: vendedor, benefício frete grátis, subsídio, cotação CEP e indisponível
test('[FIXTURE] 42 - parseMlOfficialSellerShippingCost separa list_cost, buyerCost, discountAmount, cotação CEP e null quando indisponível', () => {
  const benefitWithSubsidy = parseMlOfficialSellerShippingCost({
    apiJson: {
      coverage: {
        all_country: {
          list_cost: 28.9,
          discount: { promoted_amount: 14.45 },
        },
      },
    },
    freeShipping: true,
    endpointSource: 'users_shipping_options_free',
  });
  assert.equal(benefitWithSubsidy.classification, 'beneficio_frete_gratis');
  assert.equal(benefitWithSubsidy.cost, 28.9);
  assert.equal(benefitWithSubsidy.listCost, 28.9);
  assert.equal(benefitWithSubsidy.buyerCost, 0);
  assert.equal(benefitWithSubsidy.discountAmount, 14.45);
  assert.equal(benefitWithSubsidy.isEstimatedQuote, false);

  const cepQuote = parseMlOfficialSellerShippingCost({
    apiJson: {
      options: [
        {
          list_cost: 24.9,
          cost: 0,
          cost_type: 'free',
          discount: { promoted_amount: 12.45 },
        },
      ],
    },
    freeShipping: true,
    endpointSource: 'items_shipping_options_quote',
  });
  assert.equal(cepQuote.endpointSource, 'items_shipping_options_quote');
  assert.equal(cepQuote.classification, 'cotacao_estimada');
  assert.equal(cepQuote.isEstimatedQuote, true);
  assert.equal(cepQuote.listCost, 24.9);
  assert.equal(cepQuote.buyerCost, 0);
  assert.equal(cepQuote.discountAmount, 12.45);

  const unavailableFalseFreeShip = parseMlOfficialSellerShippingCost({
    apiJson: null,
    freeShipping: false,
    price: 49.9,
  });
  assert.equal(unavailableFalseFreeShip.source, 'unavailable');
  assert.equal(unavailableFalseFreeShip.classification, 'indisponivel');
  assert.equal(unavailableFalseFreeShip.cost, null);
});

// 43. Integridade financeira quando tarifa ou frete está indisponível (nunca gera lucro artificial)
test('[UNITÁRIO] 43 - simulatePromoPriceMetrics bloqueia lucro e repasse líquido quando frete ou tarifa estão indisponíveis', () => {
  const blocked = simulatePromoPriceMetrics({
    simulatedPrice: 89.9,
    originalPrice: 109.9,
    custoReal: 35,
    comissaoPct: 16,
    frete: 0,
    impostoPct: 6,
    gastosUnitario: 2,
    freteIndisponivel: true,
  });
  assert.equal(blocked.voceRecebeMl, null);
  assert.equal(blocked.lucroLiquido, null);
  assert.equal(blocked.margemPct, null);
  assert.equal(blocked.breakEvenPrice, null);
  assert.equal(blocked.tier, 'indisponivel');
});

// 44. Evidência real de cotação: 88,71 - 12,42 (14%) - 13,53 = 62,76 (voceRecebeMl é CALCULADO, nunca oficial ML)
test('[FIXTURE] 44 - buildMlPromotionQuotePayload preserva origem real da evidência 88.71/14%/12.42/13.53/62.76', () => {
  const feeResult = parseMlListingPriceFee({
    apiJson: [
      {
        listing_type_id: 'gold_special',
        sale_fee_amount: 12.42,
        sale_fee_details: {
          percentage_fee: 14,
          fixed_fee: 0,
          gross_amount: 12.42,
          financing_add_on_fee: 0,
        },
      },
    ],
    price: 88.71,
    listingTypeId: 'gold_special',
    categoryId: 'MLB108704',
    logisticType: 'fulfillment',
    shippingMode: 'me2',
    billableWeight: 500,
  });

  const shipResult = parseMlOfficialSellerShippingCost({
    apiJson: {
      coverage: {
        all_country: {
          list_cost: 13.53,
        },
      },
    },
    freeShipping: true,
    price: 88.71,
    endpointSource: 'users_shipping_options_free',
  });

  const quote = buildMlPromotionQuotePayload({
    price: 88.71,
    feeResult,
    shipResult,
    currencyId: 'BRL',
  });

  assert.equal(quote.currencyId, 'BRL');
  assert.equal(quote.price, 88.71);
  assert.equal(quote.comissaoPct, 14);
  assert.equal(quote.comissao, 12.42);
  assert.equal(quote.comissaoCalculoOrigem, 'valor_calculado_radar');
  assert.equal(quote.tarifaOrigem, 'valor_oficial_api');
  assert.equal(quote.tarifaFonte, 'listing_prices');
  assert.equal(quote.officialSaleFeeAmount, 12.42);
  assert.equal(quote.officialPercentageFee, 14);
  assert.equal(quote.frete, 13.53);
  assert.equal(quote.freteIndisponivel, false);
  assert.equal(quote.freteOrigem, 'valor_oficial_api');
  assert.equal(quote.freteFonte, 'shipping_options_free');
  assert.equal(quote.freteEndpointSource, 'users_shipping_options_free');
  assert.equal(quote.freteListCost, 13.53);
  assert.equal(quote.freteBuyerCost, 0);
  assert.equal(quote.freteDiscountAmount, null);
  assert.equal(quote.freteCotacaoEstimada, false);
  assert.equal(quote.voceRecebeMl, 62.76);
  // Regra central: endpoint de cotação NÃO retorna net_proceeds oficial
  assert.equal(quote.voceRecebeMlOrigem, 'valor_calculado_radar');
  assert.equal(quote.netProceeds, null);
  assert.equal(quote.netProceedsDetails, null);
  assert.equal(
    Number((quote.price - quote.comissao - (quote.frete as number)).toFixed(2)),
    quote.voceRecebeMl
  );
  assert.deepEqual(quote.missingFeeParams, []);
  assert.equal(quote.billableWeightNota, null);
});

// 45. Frete indisponível ≠ 0 e tarifa indisponível sem fallback silencioso
test('[UNITÁRIO] 45 - buildMlPromotionQuotePayload nunca transforma frete/tarifa ausente em zero nem inventa repasse', () => {
  const unavailableFee = parseMlListingPriceFee({
    apiJson: null,
    price: 88.71,
    listingTypeId: 'gold_special',
  });
  const unavailableShip = parseMlOfficialSellerShippingCost({
    apiJson: null,
    freeShipping: false,
    price: 88.71,
  });

  const q1 = buildMlPromotionQuotePayload({
    price: 88.71,
    feeResult: unavailableFee,
    shipResult: unavailableShip,
  });
  assert.equal(q1.tarifaIndisponivel, true);
  assert.equal(q1.tarifaOrigem, 'indisponivel');
  assert.equal(q1.comissaoCalculoOrigem, 'indisponivel');
  assert.equal(q1.freteIndisponivel, true);
  assert.equal(q1.frete, null);
  assert.equal(q1.freteOrigem, 'indisponivel');
  assert.equal(q1.voceRecebeMl, null);
  assert.equal(q1.voceRecebeMlOrigem, 'indisponivel');
  assert.equal(q1.netProceeds, null);
});

// 46. Cotação por CEP estimada não é rotulada como oficial do vendedor
test('[FIXTURE] 46 - cotação por CEP marca freteOrigem=valor_calculado_radar e freteCotacaoEstimada=true', () => {
  const feeResult = parseMlListingPriceFee({
    apiJson: [
      {
        listing_type_id: 'gold_special',
        sale_fee_amount: 12.42,
        sale_fee_details: { percentage_fee: 14, fixed_fee: 0 },
      },
    ],
    price: 88.71,
    listingTypeId: 'gold_special',
  });
  const cepShip = parseMlOfficialSellerShippingCost({
    apiJson: { options: [{ list_cost: 19.9, cost: 0 }] },
    freeShipping: true,
    price: 88.71,
    endpointSource: 'items_shipping_options_quote',
  });

  const quote = buildMlPromotionQuotePayload({
    price: 88.71,
    feeResult,
    shipResult: cepShip,
  });
  assert.equal(quote.frete, 19.9);
  assert.equal(quote.freteCotacaoEstimada, true);
  assert.equal(quote.freteOrigem, 'valor_calculado_radar');
  assert.equal(quote.voceRecebeMlOrigem, 'valor_calculado_radar');
});

// 47. SMART_LIGHTNING mapeada separadamente de LIGHTNING; tipo desconhecido permanece UNKNOWN
test('[UNITÁRIO] 47 - classifica SMART_LIGHTNING como modalidade compartilhada distinta de LIGHTNING', () => {
  const smart = classifyMlPromotionModality('SMART_LIGHTNING');
  assert.equal(smart.code, 'SMART_LIGHTNING');
  assert.equal(smart.isUnknown, false);
  assert.equal(smart.coFunded, true);

  const plain = classifyMlPromotionModality('LIGHTNING');
  assert.equal(plain.code, 'LIGHTNING');
  assert.notEqual(smart.code, plain.code);
  assert.equal(plain.coFunded, false);

  const unknown = classifyMlPromotionModality('NEW_ML_PROMO_XYZ');
  assert.equal(unknown.code, 'UNKNOWN');
  assert.equal(unknown.isUnknown, true);
  assert.match(unknown.label, /NEW_ML_PROMO_XYZ/);

  const parsedSmart = parseStrictOfficialMlPromotionEntry({
    itemId: 'MLB1000',
    rawPromo: {
      id: 'LGH-MLB1000',
      type: 'SMART_LIGHTNING',
      status: 'started',
      original_price: 100,
      price: 88.71,
    },
  });
  assert.ok(parsedSmart);
  assert.equal(parsedSmart.modalityCode, 'SMART_LIGHTNING');
  assert.equal(parsedSmart.promocaoTipo, 'SMART_LIGHTNING');
  assert.equal(parsedSmart.coFunded, true);
});

// 48. ID LGH-MLB1000 vindo da API sem name preserva promocaoNome="" e nomeInformadoPelaApi=false
test('[FIXTURE] 48 - preserva ID LGH-MLB1000 da API sem inventar nome ausente', () => {
  const parsed = parseStrictOfficialMlPromotionEntry({
    itemId: 'MLB1000',
    rawPromo: {
      id: 'LGH-MLB1000',
      type: 'SMART_LIGHTNING',
      status: 'started',
      price: 88.71,
    },
  });
  assert.ok(parsed);
  assert.equal(parsed.promocaoId, 'LGH-MLB1000');
  assert.equal(parsed.promocaoNome, '');
  assert.equal(parsed.nomeInformadoPelaApi, false);
  assert.equal(formatMlPromotionDisplayName(parsed.promocaoNome), 'Nome não informado pela API');
});

// 49. missingFeeParams contendo billable_weight é preservado e explicado sem bloquear MLB
test('[FIXTURE] 49 - missingFeeParams=[billable_weight] é propagado com nota MLB/MLA sem bloquear cotação', () => {
  const feeWithoutWeight = parseMlListingPriceFee({
    apiJson: [
      {
        listing_type_id: 'gold_special',
        sale_fee_amount: 12.42,
        sale_fee_details: { percentage_fee: 14, fixed_fee: 0 },
      },
    ],
    price: 88.71,
    listingTypeId: 'gold_special',
    categoryId: 'MLB108704',
    logisticType: 'fulfillment',
    shippingMode: 'me2',
    billableWeight: null,
  });
  const shipResult = parseMlOfficialSellerShippingCost({
    apiJson: { coverage: { all_country: { list_cost: 13.53 } } },
    freeShipping: true,
    price: 88.71,
    endpointSource: 'users_shipping_options_free',
  });
  const quote = buildMlPromotionQuotePayload({
    price: 88.71,
    feeResult: feeWithoutWeight,
    shipResult,
  });
  assert.deepEqual(quote.missingFeeParams, ['billable_weight']);
  assert.ok(quote.billableWeightNota && /MLB/i.test(quote.billableWeightNota) && /MLA/i.test(quote.billableWeightNota));
  assert.equal(quote.tarifaIndisponivel, false);
  assert.equal(quote.voceRecebeMl, 62.76);
  assert.equal(quote.voceRecebeMlOrigem, 'valor_calculado_radar');
});

// 50. Nova cotação real: 345.01 / 14% / 48.30 / gross_amount 48.30 / fixed_fee 0 / frete 24.68 / 272.03
test('[FIXTURE] 50 - valida cotação real 345.01 com fixed_fee=0, billable_weight ausente sem erro e cotação ≠ cobrança efetiva', () => {
  const feeResult = parseMlListingPriceFee({
    apiJson: [
      {
        listing_type_id: 'gold_special',
        sale_fee_amount: 48.3,
        sale_fee_details: {
          percentage_fee: 14,
          fixed_fee: 0,
          gross_amount: 48.3,
          financing_add_on_fee: 0,
        },
      },
    ],
    price: 345.01,
    listingTypeId: 'gold_special',
    categoryId: 'MLB108704',
    logisticType: 'fulfillment',
    shippingMode: 'me2',
    billableWeight: null,
  });

  const shipResult = parseMlOfficialSellerShippingCost({
    apiJson: { coverage: { all_country: { list_cost: 24.68 } } },
    freeShipping: true,
    price: 345.01,
    endpointSource: 'users_shipping_options_free',
  });

  const quote = buildMlPromotionQuotePayload({
    price: 345.01,
    feeResult,
    shipResult,
    currencyId: 'BRL',
  });

  assert.equal(quote.price, 345.01);
  assert.equal(quote.officialPercentageFee, 14);
  assert.equal(quote.officialSaleFeeAmount, 48.3);
  assert.equal(quote.officialGrossAmount, 48.3);
  assert.equal(quote.officialFixedFee, 0);
  assert.equal(quote.fixedFeeAlreadyIncludedInSaleFee, false);
  assert.match(quote.fixedFeeNota, /fixed_fee = 0/i);
  assert.equal(quote.comissao, 48.3);
  assert.equal(quote.hasFeeAmountDivergence, false);
  assert.equal(quote.feeAmountDiffFromPercentage, 0);
  assert.equal(quote.feeAmountDivergenceNota, null);
  assert.equal(quote.freteListCost, 24.68);
  assert.equal(quote.frete, 24.68);
  assert.equal(quote.freteClassificacao, 'custo_operacional_vendedor');
  assert.equal(quote.freteCotacaoEstimada, false);
  assert.match(quote.freteCobrancaEfetivaNota, /não comprova cobrança efetiva/i);
  assert.equal(quote.voceRecebeMl, 272.03);
  assert.equal(quote.voceRecebeMlOrigem, 'valor_calculado_radar');
  assert.equal(quote.netProceeds, null);
  assert.deepEqual(quote.missingFeeParams, ['billable_weight']);
  assert.equal(quote.tarifaIndisponivel, false);
});

// 51. sale_fee_amount já incluindo fixed_fee positivo (sem dupla contagem) + gross_amount literal
test('[UNITÁRIO] 51 - fixed_fee positivo já incluído em sale_fee_amount não gera dupla contagem e preserva gross_amount', () => {
  const parsed = parseMlListingPriceFee({
    apiJson: [
      {
        listing_type_id: 'gold_special',
        sale_fee_amount: 14.65,
        sale_fee_details: {
          percentage_fee: 12,
          fixed_fee: 6.85,
          gross_amount: 18.2,
          financing_add_on_fee: 0,
        },
      },
    ],
    price: 65,
    listingTypeId: 'gold_special',
  });
  assert.equal(parsed.fixedFeeAlreadyIncludedInSaleFee, true);
  assert.equal(parsed.officialFixedFee, 6.85);
  assert.equal(parsed.officialSaleFeeAmount, 14.65);
  assert.equal(parsed.officialGrossAmount, 18.2);
  assert.equal(parsed.taxaFixa, 0); // nunca soma fixed_fee novamente
  assert.equal(parsed.saleFeeAmount, 7.8); // apenas parcela percentual (12% de 65)
  assert.equal(parsed.feeAmountDiffFromPercentage, 0);
  assert.equal(parsed.hasFeeAmountDivergence, false);
});

// 52. Divergência entre sale_fee_amount oficial e percentual+fixa+financiamento é sinalizada, não corrigida silenciosamente
test('[UNITÁRIO] 52 - sinaliza divergência entre sale_fee_amount e cálculo percentual sem alterar valores oficiais', () => {
  const parsed = parseMlListingPriceFee({
    apiJson: [
      {
        listing_type_id: 'gold_special',
        sale_fee_amount: 51.0,
        sale_fee_details: {
          percentage_fee: 14,
          fixed_fee: 0,
          gross_amount: 51.0,
          financing_add_on_fee: 0,
        },
      },
    ],
    price: 345.01,
    listingTypeId: 'gold_special',
  });
  assert.equal(parsed.officialSaleFeeAmount, 51.0);
  assert.equal(parsed.officialPercentageFee, 14);
  assert.equal(parsed.officialGrossAmount, 51.0);
  assert.equal(parsed.saleFeeAmount, 48.3);
  assert.equal(parsed.hasFeeAmountDivergence, true);
  assert.equal(parsed.feeAmountDiffFromPercentage, 2.7);
  assert.ok(parsed.feeAmountDivergenceNota && /51\.00/.test(parsed.feeAmountDivergenceNota));
});

// 53. Quando percentage_fee não vem na API, officialPercentageFee permanece null (não mistura derivado com oficial)
test('[UNITÁRIO] 53 - preserva officialPercentageFee=null quando percentage_fee é omitido pela API', () => {
  const parsed = parseMlListingPriceFee({
    apiJson: [
      {
        listing_type_id: 'gold_special',
        sale_fee_amount: 48.3,
        sale_fee_details: {
          fixed_fee: 0,
          gross_amount: 48.3,
        },
      },
    ],
    price: 345.01,
    listingTypeId: 'gold_special',
  });
  assert.equal(parsed.officialPercentageFee, null);
  assert.equal(parsed.comissaoPct, 14); // derivado usado apenas no cálculo
  assert.equal(parsed.officialSaleFeeAmount, 48.3);
});

// 54 & 55. buildMlListingPricesQueryParams envia logísticos quando disponíveis e omite quando ausentes
test('[UNITÁRIO] 54/55 - buildMlListingPricesQueryParams envia logistic_type e shipping_mode presentes e não inventa ausentes', () => {
  const fullQs = buildMlListingPricesQueryParams({
    price: 345.01,
    categoryId: 'MLB108704',
    listingTypeId: 'gold_special',
    logisticType: 'fulfillment',
    shippingMode: 'me2',
    billableWeight: 1200,
    currencyId: 'BRL',
  });
  assert.equal(fullQs.get('price'), '345.01');
  assert.equal(fullQs.get('category_id'), 'MLB108704');
  assert.equal(fullQs.get('listing_type_id'), 'gold_special');
  assert.equal(fullQs.get('currency_id'), 'BRL');
  assert.equal(fullQs.get('logistic_type'), 'fulfillment');
  assert.equal(fullQs.get('shipping_mode'), 'me2');
  assert.equal(fullQs.get('billable_weight'), '1200');

  const minimalQs = buildMlListingPricesQueryParams({
    price: 345.01,
    categoryId: 'MLB108704',
    listingTypeId: 'gold_special',
    logisticType: '',
    shippingMode: '',
    billableWeight: null,
    currencyId: 'BRL',
  });
  assert.equal(minimalQs.get('price'), '345.01');
  assert.equal(minimalQs.get('category_id'), 'MLB108704');
  assert.equal(minimalQs.get('listing_type_id'), 'gold_special');
  assert.equal(minimalQs.get('currency_id'), 'BRL');
  assert.equal(minimalQs.has('logistic_type'), false);
  assert.equal(minimalQs.has('shipping_mode'), false);
  assert.equal(minimalQs.has('billable_weight'), false);
});

// 56. Ausência de dupla cobrança de taxa fixa independente da flag fixedFeeAlreadyIncludedInSaleFee
test('[UNITÁRIO] 56 - fixedFeeAlreadyIncludedInSaleFee nunca aciona segunda cobrança nem altera valores originais', () => {
  const withPositiveFixed = parseMlListingPriceFee({
    apiJson: [
      {
        listing_type_id: 'gold_special',
        sale_fee_amount: 14.65,
        sale_fee_details: {
          percentage_fee: 12,
          fixed_fee: 6.85,
          gross_amount: 14.65,
        },
      },
    ],
    price: 65,
    listingTypeId: 'gold_special',
  });
  const withZeroFixed = parseMlListingPriceFee({
    apiJson: [
      {
        listing_type_id: 'gold_special',
        sale_fee_amount: 48.3,
        sale_fee_details: {
          percentage_fee: 14,
          fixed_fee: 0,
          gross_amount: 48.3,
        },
      },
    ],
    price: 345.01,
    listingTypeId: 'gold_special',
  });

  // Em ambos os casos taxaFixa é 0 (nunca soma fixed_fee novamente) e os valores oficiais ficam intactos
  assert.equal(withPositiveFixed.fixedFeeAlreadyIncludedInSaleFee, true);
  assert.equal(withPositiveFixed.officialSaleFeeAmount, 14.65);
  assert.equal(withPositiveFixed.officialFixedFee, 6.85);
  assert.equal(withPositiveFixed.taxaFixa, 0);

  assert.equal(withZeroFixed.fixedFeeAlreadyIncludedInSaleFee, false);
  assert.equal(withZeroFixed.officialSaleFeeAmount, 48.3);
  assert.equal(withZeroFixed.officialFixedFee, 0);
  assert.equal(withZeroFixed.taxaFixa, 0);
});

// 57. Consistência entre diagnóstico de lucro e cotação usando os mesmos retornos oficiais
test('[FIXTURE] 57 - diagnóstico de lucro (resolveListingRealCostEconomics) e cotação produzem tarifa e frete consistentes sem dupla taxa fixa', () => {
  const feeResult = parseMlListingPriceFee({
    apiJson: [
      {
        listing_type_id: 'gold_special',
        sale_fee_amount: 14.65,
        sale_fee_details: {
          percentage_fee: 12,
          fixed_fee: 6.85,
          gross_amount: 14.65,
        },
      },
    ],
    price: 65,
    listingTypeId: 'gold_special',
    logisticType: 'fulfillment',
    shippingMode: 'me2',
  });
  const shipResult = parseMlOfficialSellerShippingCost({
    apiJson: { coverage: { all_country: { list_cost: 6.85 } } },
    freeShipping: false,
    price: 65,
    endpointSource: 'users_shipping_options_free',
  });

  const quote = buildMlPromotionQuotePayload({
    price: 65,
    feeResult,
    shipResult,
    currencyId: 'BRL',
  });

  const diagEcon = resolveListingRealCostEconomics({
    precoVenda: 65,
    sellerSku: 'SKU-TEST',
    itemId: 'MLB999',
    listingTypeId: 'gold_special',
    comissaoPctOverride: feeResult.comissaoPct,
    taxaFixaOverride: feeResult.taxaFixa,
    tarifaMlOverride: feeResult.saleFeeAmount,
    freteOverride: shipResult.cost ?? undefined,
    freteIndisponivel: false,
    inventoryItems: [],
  });

  assert.equal(diagEcon.comissaoPct, quote.comissaoPct);
  assert.equal(diagEcon.taxaFixa, 0);
  assert.equal(diagEcon.tarifaMl, quote.comissao);
  assert.equal(diagEcon.freteEstimado, quote.frete);
  assert.equal(
    Number((65 - diagEcon.tarifaMl - diagEcon.freteEstimado).toFixed(2)),
    quote.voceRecebeMl
  );
});

// 58. Preservação/omissão segura de logistic_type e shipping_mode vindos do item
test('[UNITÁRIO] 58 - parâmetros logísticos do item são preservados na URL quando presentes e omitidos quando ausentes', () => {
  const presentMeta = extractMlItemMetadataFromApiBody({
    id: 'MLB777',
    shipping: { logistic_type: 'fulfillment', mode: 'me2', free_shipping: true },
  });
  assert.ok(presentMeta);
  const presentQs = buildMlListingPricesQueryParams({
    price: 345.01,
    categoryId: 'MLB108704',
    listingTypeId: 'gold_special',
    logisticType: presentMeta.logisticType || undefined,
    shippingMode: presentMeta.shippingMode || undefined,
    currencyId: 'BRL',
  });
  assert.equal(presentQs.get('logistic_type'), 'fulfillment');
  assert.equal(presentQs.get('shipping_mode'), 'me2');

  const absentMeta = extractMlItemMetadataFromApiBody({
    id: 'MLB778',
    shipping: { free_shipping: true },
  });
  assert.ok(absentMeta);
  const absentQs = buildMlListingPricesQueryParams({
    price: 345.01,
    categoryId: 'MLB108704',
    listingTypeId: 'gold_special',
    logisticType: absentMeta.logisticType || undefined,
    shippingMode: absentMeta.shippingMode || undefined,
    currencyId: 'BRL',
  });
  assert.equal(absentQs.has('logistic_type'), false);
  assert.equal(absentQs.has('shipping_mode'), false);
  assert.equal(absentQs.has('billable_weight'), false);
});

const DIAG_TEST_INVENTORY = [
  {
    id: 'inv-diag-1',
    usuario: 'teste',
    contaId: 'c1',
    sku: 'SKU-DIAG',
    titulo: 'Produto Teste',
    categoria: 'Ração' as const,
    marketplace: 'Mercado Livre' as const,
    estoqueAtual: 10,
    custoCompra: 120,
    statusCusto: 'Com Custo' as const,
    pesoKg: 1,
    impostoPct: 0,
    precoVendaAtual: 345.01,
    url: 'https://www.mercadolivre.com.br',
    atualizadoEmBr: '24/12/2026',
  },
];

// 59. Diagnóstico com listing_prices disponível segue cálculo normalmente (sem regressão em comissão, taxa fixa e frete)
test('[FIXTURE] 59 - currentEcon e promoEcon calculam lucro normalmente quando listing_prices está disponível', () => {
  const baseFee = parseMlListingPriceFee({
    apiJson: [
      {
        listing_type_id: 'gold_special',
        sale_fee_amount: 48.3,
        sale_fee_details: { percentage_fee: 14, fixed_fee: 0, gross_amount: 48.3 },
      },
    ],
    price: 345.01,
    listingTypeId: 'gold_special',
    logisticType: 'fulfillment',
    shippingMode: 'me2',
    billableWeight: 1200,
  });
  const isBaseOfficial =
    !baseFee.tarifaIndisponivel &&
    (baseFee.source === 'user_listing_prices' || baseFee.source === 'listing_prices');
  const currentEcon = resolveListingRealCostEconomics({
    precoVenda: 345.01,
    sellerSku: 'SKU-DIAG',
    itemId: 'MLB345',
    listingTypeId: 'gold_special',
    comissaoPctOverride: isBaseOfficial ? baseFee.comissaoPct : undefined,
    taxaFixaOverride: isBaseOfficial ? baseFee.taxaFixa : undefined,
    tarifaMlOverride: isBaseOfficial ? baseFee.saleFeeAmount : undefined,
    freteOverride: 24.68,
    tarifaIndisponivel: !isBaseOfficial,
    freteIndisponivel: false,
    inventoryItems: DIAG_TEST_INVENTORY,
  });
  assert.equal(currentEcon.tarifaIndisponivel, false);
  assert.equal(currentEcon.freteIndisponivel, false);
  assert.equal(currentEcon.tarifaMl, 48.3);
  assert.equal(currentEcon.taxaFixa, 0);
  assert.equal(currentEcon.freteEstimado, 24.68);
  assert.equal(currentEcon.lucro_liquido, Number((345.01 - 120 - 48.3 - 24.68).toFixed(2)));
});

// 60. Diagnóstico com listing_prices indisponível: currentEcon recebe tarifaIndisponivel=true e bloqueia lucro
test('[UNITÁRIO] 60 - currentEcon recebe tarifaIndisponivel=true quando listing_prices falha e não inventa lucro', () => {
  const unavailableFee = parseMlListingPriceFee({
    apiJson: null,
    price: 345.01,
    listingTypeId: 'gold_special',
  });
  const isBaseOfficial =
    !unavailableFee.tarifaIndisponivel &&
    (unavailableFee.source === 'user_listing_prices' ||
      unavailableFee.source === 'listing_prices');
  const currentEcon = resolveListingRealCostEconomics({
    precoVenda: 345.01,
    sellerSku: 'SKU-DIAG',
    itemId: 'MLB345',
    listingTypeId: 'gold_special',
    comissaoPctOverride: isBaseOfficial ? unavailableFee.comissaoPct : undefined,
    taxaFixaOverride: isBaseOfficial ? unavailableFee.taxaFixa : undefined,
    tarifaMlOverride: isBaseOfficial ? unavailableFee.saleFeeAmount : undefined,
    freteOverride: 24.68,
    tarifaIndisponivel: !isBaseOfficial,
    freteIndisponivel: false,
    inventoryItems: DIAG_TEST_INVENTORY,
  });
  assert.equal(currentEcon.tarifaIndisponivel, true);
  assert.equal(currentEcon.lucro_liquido, null);
  assert.equal(currentEcon.margem_real, null);
  assert.equal(currentEcon.freteEstimado, 24.68); // preserva dados disponíveis
});

// 61. Diagnóstico promocional com listing_prices indisponível: promoEcon recebe tarifaIndisponivel=true e bloqueia lucro
test('[UNITÁRIO] 61 - promoEcon recebe tarifaIndisponivel=true quando listing_prices promocional falha', () => {
  const promoFee = parseMlListingPriceFee({
    apiJson: null,
    price: 299.9,
    listingTypeId: 'gold_pro',
  });
  const isPromoOfficial =
    !promoFee.tarifaIndisponivel &&
    (promoFee.source === 'user_listing_prices' || promoFee.source === 'listing_prices');
  const promoEcon = resolveListingRealCostEconomics({
    precoVenda: 299.9,
    sellerSku: 'SKU-DIAG',
    itemId: 'MLB345',
    listingTypeId: 'gold_pro',
    comissaoPctOverride: isPromoOfficial ? promoFee.comissaoPct : undefined,
    taxaFixaOverride: isPromoOfficial ? promoFee.taxaFixa : undefined,
    tarifaMlOverride: isPromoOfficial ? promoFee.saleFeeAmount : undefined,
    freteOverride: 22.5,
    tarifaIndisponivel: !isPromoOfficial,
    freteIndisponivel: false,
    inventoryItems: DIAG_TEST_INVENTORY,
  });
  assert.equal(promoEcon.tarifaIndisponivel, true);
  assert.equal(promoEcon.lucro_liquido, null);
  assert.equal(promoEcon.margem_real, null);
  assert.equal(promoEcon.freteEstimado, 22.5);
});

// 62. billable_weight presente é extraído fielmente (sem confundir com peso físico) e encaminhado à URL
test('[UNITÁRIO] 62 - extractMlItemMetadataFromApiBody extrai billable_weight sem confundir com weight físico', () => {
  const metaWithBillable = extractMlItemMetadataFromApiBody({
    id: 'MLB555',
    weight: 999,
    shipping: {
      logistic_type: 'fulfillment',
      mode: 'me2',
      billable_weight: 1450,
    },
  });
  assert.ok(metaWithBillable);
  assert.equal(metaWithBillable.billableWeight, 1450);

  const qs = buildMlListingPricesQueryParams({
    price: 345.01,
    categoryId: 'MLB108704',
    listingTypeId: 'gold_special',
    logisticType: metaWithBillable.logisticType || undefined,
    shippingMode: metaWithBillable.shippingMode || undefined,
    billableWeight: metaWithBillable.billableWeight,
    currencyId: 'BRL',
  });
  assert.equal(qs.get('billable_weight'), '1450');
  assert.equal(qs.get('logistic_type'), 'fulfillment');
  assert.equal(qs.get('shipping_mode'), 'me2');
});

// 63. billable_weight ausente (mesmo com weight físico presente) permanece null e é omitido da URL
test('[UNITÁRIO] 63 - ausência de billable_weight não usa weight físico nem zero e é omitida da URL', () => {
  const metaWithoutBillable = extractMlItemMetadataFromApiBody({
    id: 'MLB556',
    weight: 850,
    shipping: { logistic_type: 'drop_off', mode: 'me2' },
  });
  assert.ok(metaWithoutBillable);
  assert.equal(metaWithoutBillable.billableWeight, null);

  const qs = buildMlListingPricesQueryParams({
    price: 345.01,
    categoryId: 'MLB108704',
    listingTypeId: 'gold_special',
    logisticType: metaWithoutBillable.logisticType || undefined,
    shippingMode: metaWithoutBillable.shippingMode || undefined,
    billableWeight: metaWithoutBillable.billableWeight,
    currencyId: 'BRL',
  });
  assert.equal(qs.has('billable_weight'), false);
  assert.equal(qs.get('logistic_type'), 'drop_off');
  assert.equal(qs.get('shipping_mode'), 'me2');
});
