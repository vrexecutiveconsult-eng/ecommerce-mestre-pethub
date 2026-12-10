'use strict';

const STORAGE_KEYS = {
  serverUrl: 'ecm_server_url',
  integrationToken: 'ecm_integration_token',
  selectedContaId: 'ecm_selected_conta_id',
};

function normalizeBaseServerUrl(raw) {
  const trimmed = String(raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return '';
  }
  const proto = parsed.protocol.toLowerCase();
  const host = parsed.hostname.toLowerCase();
  if (proto === 'https:') {
    return `${parsed.origin}${parsed.pathname === '/' ? '' : parsed.pathname}`.replace(/\/+$/, '');
  }
  if (
    proto === 'http:' &&
    (host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0')
  ) {
    return `${parsed.origin}${parsed.pathname === '/' ? '' : parsed.pathname}`.replace(/\/+$/, '');
  }
  return `${parsed.origin}${parsed.pathname === '/' ? '' : parsed.pathname}`.replace(/\/+$/, '');
}

function isMercadoLivreBrazilUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''));
    const host = parsed.hostname.toLowerCase();
    return (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      (host === 'mercadolivre.com.br' ||
        host.endsWith('.mercadolivre.com.br') ||
        host === 'mercadolibre.com' ||
        host.endsWith('.mercadolibre.com'))
    );
  } catch {
    return false;
  }
}

function extractMlbIdFromText(raw) {
  const upper = String(raw || '').toUpperCase();
  const m1 = upper.match(/MLB-?(\d{6,14})/);
  if (m1) return `MLB${m1[1]}`;
  const m2 = upper.match(/\b(MLB\d{6,14})\b/);
  if (m2) return m2[1];
  return '';
}

function setStatus(type, text) {
  const box = document.getElementById('statusBox');
  if (!box) return;
  box.className = `status visible ${type}`;
  box.textContent = text;
}

function clearSelectOptions(selectEl, placeholderText) {
  while (selectEl.firstChild) {
    selectEl.removeChild(selectEl.firstChild);
  }
  const placeholderOpt = document.createElement('option');
  placeholderOpt.value = '';
  placeholderOpt.textContent = placeholderText;
  selectEl.appendChild(placeholderOpt);
}

function populateAccountsSelect(accounts, savedContaId) {
  const selectEl = document.getElementById('accountSelect');
  if (!selectEl) return;
  clearSelectOptions(
    selectEl,
    accounts.length > 0
      ? 'Selecione a conta conectada'
      : 'Nenhuma conta encontrada em Contas_Conectadas'
  );
  for (const acc of accounts) {
    const opt = document.createElement('option');
    const contaId = String(acc.contaId || acc.id || '').trim();
    if (!contaId) continue;
    opt.value = contaId;
    const mkt = acc.marketplace ? ` (${acc.marketplace})` : '';
    opt.textContent = `${acc.nomeConta || contaId}${mkt} — ${contaId}`;
    if (savedContaId && savedContaId === contaId) {
      opt.selected = true;
    }
    selectEl.appendChild(opt);
  }
}

async function readStorage(keys) {
  return new Promise((resolve) => {
    chrome.storage.local.get(keys, (items) => resolve(items || {}));
  });
}

async function writeStorage(obj) {
  return new Promise((resolve) => {
    chrome.storage.local.set(obj, () => resolve());
  });
}

async function getActiveTab() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      resolve(Array.isArray(tabs) && tabs.length > 0 ? tabs[0] : null);
    });
  });
}

/**
 * Injetado na aba ativa: extrai exclusivamente dados públicos do anúncio ou documento JSON.
 * Zero leitura de senhas, formulários protegidos, cookies ou credenciais.
 */
function extractPageDataInTab() {
  const rawBodyText =
    document.body && document.body.innerText ? document.body.innerText.trim() : '';
  const contentType = String(document.contentType || '').toLowerCase();
  const isJsonMime =
    contentType.includes('application/json') || contentType.includes('text/json');

  // 1. Aba visualizando JSON diretamente (ex: endpoint da API do ML ou dump raw)
  if (isJsonMime || rawBodyText.startsWith('{') || rawBodyText.startsWith('[')) {
    try {
      const parsed = JSON.parse(rawBodyText);
      if (parsed && typeof parsed === 'object') {
        return {
          type: 'raw_json',
          data: parsed,
          url: window.location.href,
        };
      }
    } catch {
      // Continua para extração DOM
    }
  }

  // 2. Extração pública de página de produto do Mercado Livre
  const result = {
    type: 'ml_page',
    mlbId: '',
    url: window.location.href,
    title: '',
    price: 0,
    available_quantity: null,
    sold_quantity: 0,
    seller_id: '',
    category_id: '',
    listing_type_id: '',
    status: 'active',
    catalog_listing: false,
    catalog_product_id: '',
    pictures: [],
    shipping: {
      mode: 'me2',
      logistic_type: '',
      free_shipping: false,
      dimensions: null,
    },
    attributes: [],
  };

  const urlUpper = String(window.location.href || '').toUpperCase();
  const mUrl = urlUpper.match(/MLB-?(\d{6,14})/);
  if (mUrl) {
    result.mlbId = `MLB${mUrl[1]}`;
  }

  if (!result.mlbId) {
    const canonical = document.querySelector('link[rel="canonical"]');
    const canonHref = canonical ? canonical.getAttribute('href') || '' : '';
    const mCanon = canonHref.toUpperCase().match(/MLB-?(\d{6,14})/);
    if (mCanon) {
      result.mlbId = `MLB${mCanon[1]}`;
    }
  }

  if (!result.mlbId) {
    const itemInput = document.querySelector('input[name="item_id"], [data-item-id]');
    const rawAttr = itemInput
      ? itemInput.getAttribute('value') || itemInput.getAttribute('data-item-id') || ''
      : '';
    const mAttr = rawAttr.toUpperCase().match(/MLB-?(\d{6,14})/);
    if (mAttr) {
      result.mlbId = `MLB${mAttr[1]}`;
    }
  }

  // Extração de metadados Schema.org JSON-LD públicos
  const ldScripts = Array.from(
    document.querySelectorAll('script[type="application/ld+json"]')
  );
  for (const script of ldScripts) {
    try {
      const parsed = JSON.parse(script.textContent || '{}');
      const entries = Array.isArray(parsed) ? parsed : [parsed];
      for (const entry of entries) {
        if (!entry || typeof entry !== 'object') continue;
        if (entry['@type'] === 'Product' || entry.offers) {
          if (!result.title && typeof entry.name === 'string') {
            result.title = entry.name.trim();
          }
          const offers = Array.isArray(entry.offers) ? entry.offers[0] : entry.offers;
          if (offers && offers.price !== undefined && !result.price) {
            const p = Number(offers.price);
            if (Number.isFinite(p) && p > 0) result.price = p;
          }
          if (!result.mlbId && typeof entry.sku === 'string') {
            const mSku = entry.sku.toUpperCase().match(/MLB-?(\d{6,14})/);
            if (mSku) result.mlbId = `MLB${mSku[1]}`;
          }
          if (result.pictures.length === 0 && entry.image) {
            const imgs = Array.isArray(entry.image) ? entry.image : [entry.image];
            result.pictures = imgs
              .filter((u) => typeof u === 'string' && u.startsWith('http'))
              .map((u) => ({ url: u, secure_url: u }));
          }
        }
      }
    } catch {
      // Ignora JSON-LD malformado
    }
  }

  if (!result.title) {
    const h1 = document.querySelector('h1.ui-pdp-title, h1');
    if (h1 && h1.textContent) {
      result.title = h1.textContent.trim();
    }
  }

  if (!result.price) {
    const fracEl = document.querySelector(
      '.ui-pdp-price__second-line .andes-money-amount__fraction, .andes-money-amount__fraction'
    );
    const centsEl = document.querySelector(
      '.ui-pdp-price__second-line .andes-money-amount__cents, .andes-money-amount__cents'
    );
    if (fracEl && fracEl.textContent) {
      const cleanFrac = fracEl.textContent.replace(/\D/g, '');
      const cleanCents = centsEl ? centsEl.textContent.replace(/\D/g, '') : '00';
      const parsedPrice = parseFloat(`${cleanFrac}.${cleanCents}`);
      if (Number.isFinite(parsedPrice) && parsedPrice > 0) {
        result.price = parsedPrice;
      }
    }
  }

  if (result.pictures.length === 0) {
    const imgs = Array.from(
      document.querySelectorAll('img.ui-pdp-image.ui-pdp-gallery__figure__image')
    );
    const seen = new Set();
    for (const img of imgs) {
      const src = img.getAttribute('data-zoom') || img.getAttribute('src') || '';
      if (src.startsWith('http') && !seen.has(src)) {
        seen.add(src);
        result.pictures.push({ url: src, secure_url: src });
      }
    }
  }

  const pageText = (document.body && document.body.innerText) || '';
  if (/full/i.test(pageText.slice(0, 4000)) && document.querySelector('[class*="full"]')) {
    result.shipping.logistic_type = 'fulfillment';
  }
  if (/frete gr[aá]tis/i.test(pageText.slice(0, 4000))) {
    result.shipping.free_shipping = true;
  }

  return result;
}

async function fetchPublicMlItemById(mlbId) {
  if (!mlbId) return null;
  try {
    const resp = await fetch(
      `https://api.mercadolibre.com/items/${encodeURIComponent(mlbId)}?include_attributes=all`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
      }
    );
    if (!resp.ok) return null;
    const data = await resp.json();
    if (!data || typeof data !== 'object' || !data.id) return null;
    return data;
  } catch {
    return null;
  }
}

async function loadConnectedAccounts(serverUrl, token, savedContaId) {
  const resp = await fetch(`${serverUrl}/api/accounts`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Integration-Token': token,
      Accept: 'application/json',
    },
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.error || `Erro HTTP ${resp.status} ao carregar contas.`);
  }
  const accounts = Array.isArray(data.accounts)
    ? data.accounts
    : Array.isArray(data.contas)
      ? data.contas
      : [];
  populateAccountsSelect(accounts, savedContaId);
  return accounts;
}

async function resolveTabItemJson(tab) {
  if (!tab || !tab.id) {
    throw new Error('Nenhuma aba ativa encontrada.');
  }

  let inTabResult;
  try {
    const execResults = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractPageDataInTab,
    });
    inTabResult =
      Array.isArray(execResults) && execResults[0] ? execResults[0].result : null;
  } catch {
    // Abas internas chrome:// ou sem permissão
    const fallbackId = extractMlbIdFromText(tab.url || '');
    if (!fallbackId) {
      throw new Error(
        'Não foi possível ler a aba atual. Abra um anúncio do Mercado Livre ou documento JSON.'
      );
    }
    inTabResult = { type: 'ml_page', mlbId: fallbackId, url: tab.url };
  }

  if (!inTabResult) {
    throw new Error('Não foi possível extrair dados da página ativa.');
  }

  // Se a aba for um documento JSON direto
  if (inTabResult.type === 'raw_json') {
    const raw = inTabResult.data;
    if (raw && typeof raw === 'object') {
      if (raw.body && typeof raw.body === 'object' && raw.body.id) {
        return raw.body;
      }
      return raw;
    }
  }

  // Página de anúncio do Mercado Livre
  const domData = inTabResult;
  const mlbId = domData.mlbId || extractMlbIdFromText(tab.url || '');
  if (!mlbId) {
    throw new Error('Código MLB do anúncio não identificado nesta aba.');
  }

  // Tenta enriquecer com a Ficha Técnica Oficial pública
  const apiItem = await fetchPublicMlItemById(mlbId);
  if (apiItem) {
    return apiItem;
  }

  // Fallback estruturado com o DOM extraído
  return {
    id: mlbId,
    title: domData.title || tab.title || mlbId,
    permalink: domData.url || tab.url,
    status: domData.status || 'active',
    seller_id: domData.seller_id || '',
    category_id: domData.category_id || '',
    price: Number(domData.price) || 0,
    available_quantity:
      typeof domData.available_quantity === 'number'
        ? domData.available_quantity
        : 0,
    sold_quantity: Number(domData.sold_quantity) || 0,
    listing_type_id: domData.listing_type_id || 'gold_special',
    pictures: Array.isArray(domData.pictures) ? domData.pictures : [],
    catalog_listing: Boolean(domData.catalog_listing),
    catalog_product_id: domData.catalog_product_id || null,
    shipping: domData.shipping || {
      mode: 'me2',
      logistic_type: '',
      free_shipping: false,
    },
    attributes: Array.isArray(domData.attributes) ? domData.attributes : [],
  };
}

async function initPopup() {
  const activeTabInfo = document.getElementById('activeTabInfo');
  const serverUrlInput = document.getElementById('serverUrlInput');
  const tokenInput = document.getElementById('tokenInput');
  const toggleTokenBtn = document.getElementById('toggleTokenBtn');
  const accountSelect = document.getElementById('accountSelect');
  const manualContaIdInput = document.getElementById('manualContaIdInput');
  const loadAccountsBtn = document.getElementById('loadAccountsBtn');
  const sendTabBtn = document.getElementById('sendTabBtn');
  const jsonPreviewArea = document.getElementById('jsonPreviewArea');
  const refreshPreviewBtn = document.getElementById('refreshPreviewBtn');
  const copyJsonBtn = document.getElementById('copyJsonBtn');
  const jsonPreviewDetails = document.getElementById('jsonPreviewDetails');

  let cachedItemJson = null;

  // Alterna visibilidade do token
  toggleTokenBtn.addEventListener('click', () => {
    tokenInput.type = tokenInput.type === 'password' ? 'text' : 'password';
  });

  const saved = await readStorage([
    STORAGE_KEYS.serverUrl,
    STORAGE_KEYS.integrationToken,
    STORAGE_KEYS.selectedContaId,
  ]);

  const defaultUrl = saved[STORAGE_KEYS.serverUrl] || 'http://localhost:3000';
  serverUrlInput.value = defaultUrl;
  tokenInput.value = saved[STORAGE_KEYS.integrationToken] || '';
  const savedContaId = String(saved[STORAGE_KEYS.selectedContaId] || '').trim();
  if (savedContaId) {
    manualContaIdInput.value = savedContaId;
  }

  const activeTab = await getActiveTab();
  const tabUrl = activeTab && activeTab.url ? activeTab.url : '';
  const isMlTab = isMercadoLivreBrazilUrl(tabUrl);
  const detectedMlb = extractMlbIdFromText(tabUrl);

  if (activeTabInfo) {
    if (isMlTab) {
      activeTabInfo.innerHTML = `<strong>Aba ML detectada:</strong> ${detectedMlb ? detectedMlb + ' — ' : ''}${activeTab.title || tabUrl}`;
    } else if (tabUrl.endsWith('.json') || tabUrl.includes('/items/')) {
      activeTabInfo.innerHTML = `<strong>Documento JSON detectado:</strong> ${activeTab.title || tabUrl}`;
    } else {
      activeTabInfo.innerHTML = `Abra um anúncio em <strong>mercadolivre.com.br</strong> ou aba com JSON para enviar.`;
    }
  }

  // Função para carregar prévia do JSON
  async function updateJsonPreview() {
    try {
      jsonPreviewArea.value = 'Capturando JSON da aba...';
      const item = await resolveTabItemJson(activeTab);
      cachedItemJson = item;
      jsonPreviewArea.value = JSON.stringify(item, null, 2);
    } catch (err) {
      jsonPreviewArea.value = `Não foi possível carregar a prévia:\n${err instanceof Error ? err.message : String(err)}`;
    }
  }

  if (refreshPreviewBtn) {
    refreshPreviewBtn.addEventListener('click', () => {
      void updateJsonPreview();
    });
  }

  if (jsonPreviewDetails) {
    jsonPreviewDetails.addEventListener('toggle', () => {
      if (jsonPreviewDetails.open && !cachedItemJson) {
        void updateJsonPreview();
      }
    });
  }

  if (copyJsonBtn) {
    copyJsonBtn.addEventListener('click', async () => {
      if (jsonPreviewArea.value) {
        await navigator.clipboard.writeText(jsonPreviewArea.value);
        const originalText = copyJsonBtn.textContent;
        copyJsonBtn.textContent = '✅ Copiado!';
        setTimeout(() => {
          copyJsonBtn.textContent = originalText;
        }, 1500);
      }
    });
  }

  // Tenta carregar contas salvas automaticamente se houver URL e token
  if (normalizeBaseServerUrl(defaultUrl) && tokenInput.value.trim()) {
    try {
      await loadConnectedAccounts(
        normalizeBaseServerUrl(defaultUrl),
        tokenInput.value.trim(),
        savedContaId
      );
    } catch {
      // Usuário pode buscar manualmente pelo botão
    }
  }

  // Buscar Contas
  loadAccountsBtn.addEventListener('click', async () => {
    const baseUrl = normalizeBaseServerUrl(serverUrlInput.value);
    const token = tokenInput.value.trim();
    if (!baseUrl) {
      setStatus('err', 'Informe uma URL de servidor válida (ex: http://localhost:3000 ou https://...).');
      return;
    }
    if (!token) {
      setStatus('err', 'Informe o Token de Integração do usuário antes de buscar contas.');
      return;
    }

    loadAccountsBtn.disabled = true;
    setStatus('info', 'Consultando Contas_Conectadas...');
    try {
      await writeStorage({
        [STORAGE_KEYS.serverUrl]: baseUrl,
        [STORAGE_KEYS.integrationToken]: token,
      });
      const accounts = await loadConnectedAccounts(baseUrl, token, savedContaId);
      setStatus(
        'ok',
        accounts.length > 0
          ? `${accounts.length} conta(s) carregada(s) de Contas_Conectadas para este usuário.`
          : 'Nenhuma conta encontrada em Contas_Conectadas para este usuário.'
      );
    } catch (err) {
      setStatus('err', err instanceof Error ? err.message : 'Falha ao carregar contas conectadas.');
    } finally {
      loadAccountsBtn.disabled = false;
    }
  });

  accountSelect.addEventListener('change', () => {
    if (accountSelect.value) {
      manualContaIdInput.value = accountSelect.value;
    }
  });

  // Enviar JSON da Aba Atual
  sendTabBtn.addEventListener('click', async () => {
    const baseUrl = normalizeBaseServerUrl(serverUrlInput.value);
    const token = tokenInput.value.trim();
    const contaId = (
      accountSelect.value || manualContaIdInput.value
    ).trim();

    if (!baseUrl) {
      setStatus('err', 'Informe a URL do Servidor (ex: http://localhost:3000 ou https://...).');
      return;
    }
    if (!token) {
      setStatus('err', 'Informe o Token de Integração do usuário.');
      return;
    }
    if (!contaId) {
      setStatus('err', 'Escolha uma Conta Conectada ou digite o conta_id.');
      return;
    }

    sendTabBtn.disabled = true;
    setStatus('info', 'Extraindo JSON do anúncio da aba atual...');

    try {
      await writeStorage({
        [STORAGE_KEYS.serverUrl]: baseUrl,
        [STORAGE_KEYS.integrationToken]: token,
        [STORAGE_KEYS.selectedContaId]: contaId,
      });

      const itemPayload = cachedItemJson || (await resolveTabItemJson(activeTab));
      cachedItemJson = itemPayload;
      jsonPreviewArea.value = JSON.stringify(itemPayload, null, 2);

      const mlbId = String(itemPayload.id || '').trim();
      setStatus('info', `Enviando ${mlbId || 'item'} para conta ${contaId} em ${baseUrl}...`);

      const resp = await fetch(`${baseUrl}/api/extensao/importar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'X-Integration-Token': token,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          conta_id: contaId,
          integration_token: token,
          item: itemPayload,
        }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data.error || `Erro HTTP ${resp.status} ao importar anúncio.`);
      }

      const firstItem = Array.isArray(data.items) ? data.items[0] : null;
      const skuText = firstItem && firstItem.sellerSku ? `SKU: ${firstItem.sellerSku}` : '';
      const kitText =
        firstItem && firstItem.unitsPerPack
          ? `Pacote: ${firstItem.unitsPerPack} un.`
          : '';
      const metaLine = [skuText, kitText].filter(Boolean).join(' | ');
      const diffs = Number(data.diffsLogged || 0);

      setStatus(
        'ok',
        `🟢 Leitura Direta salva com sucesso!\n• Anúncio: ${mlbId} -> Conta: ${contaId}\n${metaLine ? '• ' + metaLine + '\n' : ''}• Alterações registradas no Changelog_Anuncios: ${diffs}`
      );
    } catch (err) {
      setStatus('err', err instanceof Error ? err.message : 'Falha ao enviar JSON da aba.');
    } finally {
      sendTabBtn.disabled = false;
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  void initPopup();
});
