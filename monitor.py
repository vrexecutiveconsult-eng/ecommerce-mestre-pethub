import base64
import hashlib
import hmac
import html as html_lib
import ipaddress
import json
import logging
import os
import random
import re
import socket
import time
import unicodedata
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

import gspread
import pytz
import requests
from bs4 import BeautifulSoup
from google.oauth2.service_account import Credentials

# ==============================================================================
# CONFIGURAÇÕES E CONSTANTES
# ==============================================================================

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("pet_bi_monitor")

BRASILIA_TZ = pytz.timezone("America/Sao_Paulo")

GOOGLE_SHEETS_SCOPES = [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive",
]

TAB_USUARIOS = "Usuarios"
TAB_CONFIGURACAO = "Configuracao"
TAB_HISTORICO_HORA = "Historico_Hora"
TAB_ANUNCIOS_SALVOS = "Anuncios_Salvos"
TAB_LOJAS_MONITORADAS = "Lojas_Monitoradas"
TAB_CATALOGO_LOJAS = "Catalogo_Lojas"
TAB_CONFIG_NOTIFICACOES = "Config_Notificacoes"
TAB_HISTORICO_NOTIFICACOES = "Historico_Notificacoes"

HEADERS_CONFIGURACAO = [
    "Usuario",
    "Tipo",
    "Grupo_Produto",
    "Marketplace",
    "URL",
    "Meu_Custo",
    "Imposto_Pct",
    "Comissao_Pct",
    "Taxa_Fixa",
    "Frete_Estimado",
]

HEADERS_HISTORICO_HORA = [
    "Usuario",
    "Data_Hora",
    "Hora_Cheia",
    "Tipo",
    "Grupo_Produto",
    "Marketplace",
    "Titulo",
    "Preco",
    "Estoque_Atual",
    "Vendas_na_Hora",
    "Faturamento_Hora",
    "Lucro_Liquido_Hora",
    "Full",
    "Catalogo",
    "Nota",
]

HEADERS_LOJAS_MONITORADAS = [
    "Usuario",
    "Tipo",
    "Nome_Loja",
    "Marketplace",
    "URL_Loja",
]

HEADERS_CATALOGO_LOJAS = [
    "Usuario",
    "Data_Hora",
    "Tipo",
    "Nome_Loja",
    "ID_Anuncio",
    "Titulo",
    "Preco",
    "Estoque",
    "Vendas_Periodo",
    "Full",
    "Catalogo",
    "Nota",
    "Tendencia",
    "Escalabilidade",
    "URL_Produto",
    "Qtd_Fotos",
]

HEADERS_CONFIG_NOTIFICACOES = [
    "Usuario",
    "Ativo_Geral",
    "Telegram_Chat_ID",
    "Alerta_Estoque_Baixo",
    "Limite_Estoque",
    "Alerta_Promocao",
    "Alerta_Venda_Pico",
    "Limite_Venda_Hora",
    "Alerta_Catalogo_Full",
    "Webhook_URL",
]

HEADERS_HISTORICO_NOTIFICACOES = [
    "Usuario",
    "Data_Hora",
    "Tipo_Alerta",
    "Concorrente",
    "Produto",
    "Mensagem",
    "Lida",
]

TAB_HISTORICO_RESUMO = "Historico_Resumo"
TAB_VARREDURA_MERCADO = "Varredura_Mercado"

HEADERS_HISTORICO_RESUMO = [
    "Usuario",
    "Data_Hora",
    "Total_Vendas_Hoje",
    "Faturamento_Hoje",
    "Anuncio_Vencedor",
    "Qtd_Conformes_100",
    "Qtd_Para_Melhorar",
    "Top_Concorrente",
    "Detalhes_JSON",
]

HEADERS_VARREDURA_MERCADO = [
    "Usuario",
    "Data_Hora",
    "Termo_ou_Grupo",
    "Marketplace",
    "Preco_Min",
    "Preco_Med",
    "Preco_Max",
    "Total_Anuncios_Analisados",
    "Qtd_Lojas_Catalogo",
    "Pct_Catalogo",
    "Lojas_Preco_Min",
    "Lojas_Preco_Med",
    "Lojas_Preco_Max",
    "Campeao_Geral_JSON",
]

USER_AGENTS = [
    (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"
    ),
    (
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
]

BRAZIL_ALLOWED_DOMAINS = (
    "mercadolivre.com.br",
    "shopee.com.br",
    "magazineluiza.com.br",
)

BRAZIL_HTTP_HEADERS: Dict[str, str] = {
    "Accept-Language": "pt-BR,pt;q=0.9",
    "X-Country": "BR",
}


def is_allowed_brazil_marketplace_url(url: str) -> bool:
    """
    Bloqueia qualquer consulta fora dos domínios brasileiros permitidos:
    - mercadolivre.com.br (e subdomínios)
    - shopee.com.br (e subdomínios)
    - magazineluiza.com.br (e subdomínios)
    - endpoint público oficial MLB (https://api.mercadolibre.com/sites/MLB...)
    """
    clean = (url or "").strip()
    if not clean:
        return False
    try:
        parsed = urlparse(clean)
    except Exception:
        return False

    if parsed.scheme.lower() not in ("http", "https"):
        return False

    host = (parsed.hostname or "").lower().rstrip(".")
    if not host:
        return False

    if host == "api.mercadolibre.com":
        upper_path = parsed.path.upper()
        return (
            upper_path.startswith("/SITES/MLB")
            or upper_path.startswith("/REVIEWS/ITEM/MLB")
        )

    for domain in BRAZIL_ALLOWED_DOMAINS:
        if host == domain or host.endswith(f".{domain}"):
            return True

    return False


# ==============================================================================
# UTILITÁRIOS DE TEXTO, NÚMEROS E TEMPO
# ==============================================================================


def normalize_text(value: Any) -> str:
    """Normaliza string para comparação segura (sem acentos, minúscula e sem espaços extras)."""
    if value is None:
        return ""
    text = str(value).strip().lower()
    text = unicodedata.normalize("NFKD", text)
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    return re.sub(r"\s+", " ", text)


def parse_number(value: Any, default: float = 0.0) -> float:
    """Converte strings numéricas nos formatos BR (1.299,90 / 12%) ou US (1299.90) para float."""
    if value is None or isinstance(value, bool):
        return default
    if isinstance(value, (int, float)):
        return float(value)

    raw = str(value).strip()
    if not raw:
        return default

    # Remove símbolos de moeda, porcentagem e espaços
    cleaned = re.sub(r"[R$\s%]", "", raw, flags=re.IGNORECASE)
    cleaned = re.sub(r"[^\d.,\-]", "", cleaned)
    if not cleaned or cleaned in {"-", ".", ","}:
        return default

    # Trata presença simultânea de ponto e vírgula
    if "," in cleaned and "." in cleaned:
        if cleaned.rfind(",") > cleaned.rfind("."):
            # Formato brasileiro: 1.234,56
            cleaned = cleaned.replace(".", "").replace(",", ".")
        else:
            # Formato americano: 1,234.56
            cleaned = cleaned.replace(",", "")
    elif "," in cleaned:
        # Ex: 129,90 ou 1,234
        parts = cleaned.split(",")
        if len(parts) == 2 and len(parts[1]) <= 2:
            cleaned = cleaned.replace(",", ".")
        elif len(parts) == 2 and len(parts[1]) == 3 and len(parts[0]) <= 3:
            # Ambiguidade rara; assume decimal se houver apenas uma vírgula com zeros depois
            cleaned = cleaned.replace(",", ".")
        else:
            cleaned = cleaned.replace(",", "")
    elif cleaned.count(".") > 1:
        cleaned = cleaned.replace(".", "")

    try:
        return float(cleaned)
    except ValueError:
        return default


def parse_int(value: Any, default: int = 0) -> int:
    """Converte valor arbitrário para inteiro não-negativo quando aplicável."""
    if value is None or isinstance(value, bool):
        return default
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(round(value))

    raw = str(value).strip()
    if not raw:
        return default

    digits = re.search(r"-?\d+", raw.replace(".", ""))
    if not digits:
        return default
    try:
        return int(digits.group(0))
    except ValueError:
        return default


def get_brasilia_now() -> datetime:
    """Retorna o datetime atual com fuso horário de Brasília (America/Sao_Paulo)."""
    return datetime.now(BRASILIA_TZ)


def format_timestamps_brasilia(dt: Optional[datetime] = None) -> Tuple[str, str]:
    """Retorna (Data_Hora, Hora_Cheia) formatados no horário de Brasília."""
    now_br = dt.astimezone(BRASILIA_TZ) if dt else get_brasilia_now()
    data_hora = now_br.strftime("%Y-%m-%d %H:%M:%S")
    hora_cheia = now_br.strftime("%Y-%m-%d %H:00:00")
    return data_hora, hora_cheia


# ==============================================================================
# AUTENTICAÇÃO E INTEGRAÇÃO GOOGLE SHEETS
# ==============================================================================


def _load_service_account_info() -> Dict[str, Any]:
    """
    Carrega credenciais da Service Account do Google via:
    1) Variável de ambiente GCP_SERVICE_ACCOUNT_JSON (GitHub Actions / servidor)
    2) st.secrets['gcp_service_account'] (Streamlit Cloud)
    """
    env_json = os.environ.get("GCP_SERVICE_ACCOUNT_JSON", "").strip()
    if env_json:
        try:
            if env_json.startswith("{"):
                return json.loads(env_json)
            if os.path.isfile(env_json):
                with open(env_json, "r", encoding="utf-8") as fh:
                    return json.load(fh)
            decoded = base64.b64decode(env_json).decode("utf-8")
            return json.loads(decoded)
        except Exception as exc:
            raise ValueError(
                f"Falha ao interpretar GCP_SERVICE_ACCOUNT_JSON: {exc}"
            ) from exc

    try:
        import streamlit as st  # Importação tardia para evitar dependência de contexto web

        if "gcp_service_account" in st.secrets:
            secret_data = st.secrets["gcp_service_account"]
            if isinstance(secret_data, str):
                return json.loads(secret_data)
            return dict(secret_data)
    except Exception as exc:
        logger.debug("st.secrets indisponível ou não configurado: %s", exc)

    raise RuntimeError(
        "Credenciais do Google não encontradas em GCP_SERVICE_ACCOUNT_JSON "
        "nem em st.secrets['gcp_service_account']."
    )


def _resolve_sheet_name() -> str:
    """Obtém o nome ou URL da planilha a partir de env var ou st.secrets."""
    sheet_name = os.environ.get("SHEET_NAME", "").strip()
    if sheet_name:
        return sheet_name

    try:
        import streamlit as st

        if "SHEET_NAME" in st.secrets:
            return str(st.secrets["SHEET_NAME"]).strip()
    except Exception:
        pass

    raise RuntimeError(
        "Variável SHEET_NAME não definida no ambiente nem em st.secrets."
    )


def connect_google_sheets() -> Optional[gspread.Spreadsheet]:
    """Conecta à planilha do Google Sheets com tratamento seguro de erros."""
    try:
        sa_info = _load_service_account_info()
        sheet_identifier = _resolve_sheet_name()
        credentials = Credentials.from_service_account_info(
            sa_info, scopes=GOOGLE_SHEETS_SCOPES
        )
        client = gspread.authorize(credentials)

        if sheet_identifier.startswith("https://"):
            spreadsheet = client.open_by_url(sheet_identifier)
        else:
            spreadsheet = client.open(sheet_identifier)

        logger.info("Conectado com sucesso à planilha '%s'.", spreadsheet.title)
        return spreadsheet
    except Exception as exc:
        logger.error("Erro ao conectar ao Google Sheets: %s", exc)
        return None


def get_or_create_worksheet(
    spreadsheet: gspread.Spreadsheet,
    title: str,
    expected_headers: List[str],
) -> Optional[gspread.Worksheet]:
    """Obtém uma aba existente ou cria com o cabeçalho esperado."""
    try:
        try:
            ws = spreadsheet.worksheet(title)
        except gspread.WorksheetNotFound:
            logger.warning("Aba '%s' não encontrada. Criando automaticamente...", title)
            ws = spreadsheet.add_worksheet(
                title=title, rows=1000, cols=max(len(expected_headers), 15)
            )
            ws.append_row(expected_headers, value_input_option="RAW")
            return ws

        existing_first_row = ws.row_values(1)
        if not existing_first_row:
            ws.append_row(expected_headers, value_input_option="RAW")
        else:
            existing_lower = {str(h).strip().lower() for h in existing_first_row}
            missing = [h for h in expected_headers if h.lower() not in existing_lower]
            if missing:
                updated_headers = [str(h).strip() for h in existing_first_row] + missing
                ws.update("1:1", [updated_headers], value_input_option="RAW")
        return ws
    except Exception as exc:
        logger.error("Erro ao acessar/criar aba '%s': %s", title, exc)
        return None


def read_sheet_records(worksheet: Optional[gspread.Worksheet]) -> List[Dict[str, Any]]:
    """Lê todos os registros da aba de forma resiliente, sem quebrar com cabeçalhos parciais."""
    if worksheet is None:
        return []
    try:
        values = worksheet.get_all_values()
        if not values or len(values) < 2:
            return []

        headers = [h.strip() for h in values[0]]
        records: List[Dict[str, Any]] = []
        for row in values[1:]:
            if not any(str(cell).strip() for cell in row):
                continue
            item: Dict[str, Any] = {}
            for idx, header in enumerate(headers):
                if not header:
                    continue
                item[header] = row[idx].strip() if idx < len(row) else ""
            records.append(item)
        return records
    except Exception as exc:
        logger.error("Erro ao ler registros da aba '%s': %s", worksheet.title, exc)
        return []


# ==============================================================================
# WEB SCRAPING PÚBLICO E RESILIENTE (SEM API PRIVADA)
# ==============================================================================


def create_http_session() -> requests.Session:
    """Cria sessão HTTP com headers estritos do Brasil (pt-BR e X-Country: BR)."""
    session = requests.Session()
    session.headers.update(
        {
            "User-Agent": random.choice(USER_AGENTS),
            "Accept": (
                "text/html,application/xhtml+xml,application/xml;q=0.9,"
                "image/avif,image/webp,*/*;q=0.8"
            ),
            **BRAZIL_HTTP_HEADERS,
            "Cache-Control": "no-cache",
            "Pragma": "no-cache",
            "Upgrade-Insecure-Requests": "1",
        }
    )
    return session


def fetch_html_resilient(
    session: requests.Session, url: str, max_attempts: int = 3, timeout: int = 20
) -> Tuple[Optional[str], str]:
    """Faz download do HTML público no Brasil (.com.br / MLB) com retries e headers pt-BR/BR."""
    if not is_allowed_brazil_marketplace_url(url):
        logger.warning(
            "URL bloqueada (fora dos domínios .com.br / MLB permitidos): %s", url
        )
        return None, url

    for attempt in range(1, max_attempts + 1):
        try:
            session.headers["User-Agent"] = random.choice(USER_AGENTS)
            session.headers.update(BRAZIL_HTTP_HEADERS)
            response = session.get(
                url,
                headers=BRAZIL_HTTP_HEADERS,
                timeout=timeout,
                allow_redirects=True,
            )
            final_url = response.url or url
            if not is_allowed_brazil_marketplace_url(final_url):
                logger.warning(
                    "Redirecionamento bloqueado fora dos domínios .com.br permitidos: %s -> %s",
                    url,
                    final_url,
                )
                return None, final_url
            if response.status_code == 200 and response.text:
                return response.text, final_url

            if response.status_code in {429, 500, 502, 503, 504}:
                wait_seconds = attempt * 2.0 + random.uniform(0.3, 1.2)
                logger.warning(
                    "HTTP %s em %s (tentativa %d/%d). Aguardando %.1fs...",
                    response.status_code,
                    url,
                    attempt,
                    max_attempts,
                    wait_seconds,
                )
                time.sleep(wait_seconds)
                continue

            logger.warning(
                "Status HTTP inesperado %s para %s.", response.status_code, url
            )
            return (response.text if response.text else None), final_url
        except requests.RequestException as exc:
            wait_seconds = attempt * 1.5
            logger.warning(
                "Erro de rede ao acessar %s (tentativa %d/%d): %s",
                url,
                attempt,
                max_attempts,
                exc,
            )
            if attempt < max_attempts:
                time.sleep(wait_seconds)
        except Exception as exc:
            logger.error("Erro inesperado no fetch de %s: %s", url, exc)
            return None, url

    return None, url


def _extract_json_ld_products(soup: BeautifulSoup) -> List[Dict[str, Any]]:
    """Extrai objetos Product de tags <script type='application/ld+json'>."""
    products: List[Dict[str, Any]] = []
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        raw = script.string or script.get_text() or ""
        raw = raw.strip()
        if not raw:
            continue
        try:
            data = json.loads(raw)
        except Exception:
            continue

        candidates = data if isinstance(data, list) else [data]
        for item in candidates:
            if not isinstance(item, dict):
                continue
            if "@graph" in item and isinstance(item["@graph"], list):
                for node in item["@graph"]:
                    if isinstance(node, dict) and "Product" in str(
                        node.get("@type", "")
                    ):
                        products.append(node)
            elif "Product" in str(item.get("@type", "")):
                products.append(item)
    return products


def _deep_find_first(data: Any, target_keys: Tuple[str, ...]) -> Any:
    """Busca recursivamente a primeira ocorrência não-nula de qualquer chave em JSON."""
    if isinstance(data, dict):
        for key in target_keys:
            if key in data and data[key] is not None and data[key] != "":
                return data[key]
        for val in data.values():
            found = _deep_find_first(val, target_keys)
            if found is not None:
                return found
    elif isinstance(data, list):
        for item in data:
            found = _deep_find_first(item, target_keys)
            if found is not None:
                return found
    return None


def _extract_embedded_state_jsons(soup: BeautifulSoup, html: str) -> List[Dict[str, Any]]:
    """Extrai blocos JSON públicos embutidos no HTML (__PRELOADED_STATE__, __NEXT_DATA__, etc.)."""
    parsed_blobs: List[Dict[str, Any]] = []

    for script_id in ("__PRELOADED_STATE__", "__NEXT_DATA__", "__INITIAL_STATE__"):
        tag = soup.find("script", id=script_id)
        if tag:
            text = (tag.string or tag.get_text() or "").strip()
            if text.startswith("{"):
                try:
                    parsed_blobs.append(json.loads(text))
                except Exception:
                    pass

    patterns = [
        r"window\.__PRELOADED_STATE__\s*=\s*(\{.*?\});?\s*</script>",
        r"window\.__INITIAL_STATE__\s*=\s*(\{.*?\});?\s*</script>",
        r"__PRELOADED_STATE__\s*=\s*(\{.*?\});",
    ]
    for pattern in patterns:
        match = re.search(pattern, html, flags=re.DOTALL)
        if match:
            try:
                parsed_blobs.append(json.loads(match.group(1)))
            except Exception:
                continue

    return parsed_blobs


def _detect_marketplace(url: str, declared_marketplace: str) -> str:
    """Identifica o marketplace brasileiro permitido pela URL ou pelo campo declarado na Configuracao."""
    host = (urlparse(url).hostname or "").lower().rstrip(".")
    if (
        host == "mercadolivre.com.br"
        or host.endswith(".mercadolivre.com.br")
        or host == "api.mercadolibre.com"
    ):
        return "mercadolivre"
    if host == "shopee.com.br" or host.endswith(".shopee.com.br"):
        return "shopee"
    if host == "magazineluiza.com.br" or host.endswith(".magazineluiza.com.br"):
        return "magalu"
    return normalize_text(declared_marketplace) or "generico"


def _scrape_mercadolivre(
    soup: BeautifulSoup, html: str, url: str
) -> Dict[str, Any]:
    """Extrator especializado para páginas públicas do Mercado Livre."""
    json_lds = _extract_json_ld_products(soup)
    embedded_jsons = _extract_embedded_state_jsons(soup, html)

    # 1. Título
    titulo = ""
    h1 = soup.select_one("h1.ui-pdp-title") or soup.find("h1")
    if h1:
        titulo = h1.get_text(" ", strip=True)
    if not titulo and json_lds:
        titulo = str(json_lds[0].get("name", "")).strip()
    if not titulo:
        og_title = soup.find("meta", attrs={"property": "og:title"})
        if og_title and og_title.get("content"):
            titulo = str(og_title["content"]).strip()

    # 2. Preço
    preco = 0.0
    if json_lds:
        offers = json_lds[0].get("offers")
        if isinstance(offers, list) and offers:
            offers = offers[0]
        if isinstance(offers, dict) and offers.get("price") is not None:
            preco = parse_number(offers.get("price"), 0.0)

    if preco <= 0:
        meta_price = soup.find("meta", attrs={"itemprop": "price"})
        if meta_price and meta_price.get("content"):
            preco = parse_number(meta_price["content"], 0.0)

    if preco <= 0:
        price_container = soup.select_one(
            ".ui-pdp-price__second-line .andes-money-amount"
        ) or soup.select_one(".ui-pdp-price__main-container .andes-money-amount")
        if price_container:
            frac = price_container.select_one(".andes-money-amount__fraction")
            cents = price_container.select_one(".andes-money-amount__cents")
            frac_txt = frac.get_text(strip=True) if frac else ""
            cents_txt = cents.get_text(strip=True) if cents else "00"
            if frac_txt:
                preco = parse_number(f"{frac_txt},{cents_txt}", 0.0)

    if preco <= 0:
        price_match = re.search(
            r'"price"\s*:\s*(\d+(?:\.\d+)?)', html
        )
        if price_match:
            preco = parse_number(price_match.group(1), 0.0)

    # 3. Estoque disponível (JSON público + HTML público)
    estoque: Optional[int] = None

    for blob in embedded_jsons:
        # Prioriza caminho principal da PDP no __PRELOADED_STATE__
        pdp_scope = (
            blob.get("initialState", {}).get("components", {}).get("available_quantity")
            if isinstance(blob.get("initialState"), dict)
            else None
        )
        if pdp_scope is not None:
            val = _deep_find_first(
                pdp_scope,
                ("available_quantity", "availableQuantity", "value", "max_quantity"),
            )
            parsed_val = parse_int(val, -1)
            if parsed_val >= 0:
                estoque = parsed_val
                break

        val = _deep_find_first(
            blob,
            (
                "available_quantity",
                "availableQuantity",
                "remaining_stock",
                "stock_quantity",
            ),
        )
        if val is not None:
            parsed_val = parse_int(val, -1)
            if parsed_val >= 0:
                estoque = parsed_val
                break

    if estoque is None:
        json_stock_patterns = [
            r'"available_quantity"\s*:\s*(\d+)',
            r'"availableQuantity"\s*:\s*(\d+)',
            r'"quantity_available"\s*:\s*(\d+)',
            r'"stock"\s*:\s*\{\s*"available"\s*:\s*(\d+)',
        ]
        for pattern in json_stock_patterns:
            match = re.search(pattern, html)
            if match:
                estoque = int(match.group(1))
                break

    if estoque is None:
        qty_el = soup.select_one(".ui-pdp-buybox__quantity__available") or soup.select_one(
            ".ui-pdp-stock-information__title"
        )
        qty_text = qty_el.get_text(" ", strip=True) if qty_el else ""
        if qty_text:
            num_match = re.search(r"(\d+)", qty_text.replace(".", ""))
            if num_match:
                estoque = int(num_match.group(1))
            elif "ultimo" in normalize_text(qty_text) or "ultima" in normalize_text(qty_text):
                estoque = 1
            elif "disponivel" in normalize_text(qty_text):
                estoque = 1

    if estoque is None:
        page_text_norm = normalize_text(soup.get_text(" ", strip=True))
        if "produto pausado" in page_text_norm or "sem estoque" in page_text_norm:
            estoque = 0
        else:
            estoque = 0

    # 4. Selo FULL
    is_full = False
    full_selectors = [
        "svg.ui-pdp-icon--full",
        ".ui-pdp-icon--full",
        "[aria-label*='Full' i]",
        "use[href*='full']",
    ]
    for sel in full_selectors:
        if soup.select_one(sel):
            is_full = True
            break

    if not is_full:
        if re.search(
            r'"logistic_type"\s*:\s*"fulfillment"|"is_full"\s*:\s*true|"full_icon"\s*:\s*true',
            html,
        ):
            is_full = True
        else:
            shipping_block = soup.select_one(".ui-pdp-media__title") or soup.select_one(
                ".ui-pdp-color--GREEN"
            )
            if shipping_block and "full" in normalize_text(shipping_block.get_text(" ", strip=True)):
                is_full = True

    # 5. Catálogo
    is_catalog = False
    canonical = soup.find("link", rel="canonical")
    canonical_href = str(canonical.get("href", "")) if canonical else ""
    if "/p/MLB" in url.upper() or "/P/MLB" in canonical_href.upper():
        is_catalog = True
    elif re.search(r'"catalog_listing"\s*:\s*true', html):
        is_catalog = True
    elif soup.select_one(".ui-pdp-products__list") or soup.select_one(
        "a[href*='/p/MLB']"
    ):
        is_catalog = True
    else:
        html_norm = normalize_text(
            " ".join(
                el.get_text(" ", strip=True)
                for el in soup.select(".ui-pdp-other-sellers, .ui-pdp-action-modal")
            )
        )
        if "opcoes de compra" in html_norm or "outros vendedores" in html_norm:
            is_catalog = True

    # 6. Nota (Avaliação)
    nota = 0.0
    if json_lds:
        agg = json_lds[0].get("aggregateRating")
        if isinstance(agg, dict) and agg.get("ratingValue") is not None:
            nota = parse_number(agg.get("ratingValue"), 0.0)

    if nota <= 0:
        rating_el = soup.select_one(".ui-pdp-review__rating") or soup.select_one(
            ".ui-review-capability__rating__average"
        )
        if rating_el:
            nota = parse_number(rating_el.get_text(strip=True), 0.0)

    if nota <= 0:
        rating_match = re.search(r'"rating_average"\s*:\s*([\d.]+)', html)
        if rating_match:
            nota = parse_number(rating_match.group(1), 0.0)

    return {
        "titulo": titulo or "Título não identificado",
        "preco": round(preco, 2),
        "estoque_atual": max(0, int(estoque)),
        "full": "Sim" if is_full else "Não",
        "catalogo": "Sim" if is_catalog else "Não",
        "nota": round(nota, 2),
    }


def _scrape_amazon(soup: BeautifulSoup, html: str) -> Dict[str, Any]:
    """Extrator especializado para páginas públicas da Amazon BR."""
    json_lds = _extract_json_ld_products(soup)

    # 1. Título
    titulo = ""
    title_el = soup.select_one("#productTitle") or soup.select_one("#title")
    if title_el:
        titulo = title_el.get_text(" ", strip=True)
    if not titulo and json_lds:
        titulo = str(json_lds[0].get("name", "")).strip()
    if not titulo:
        og_title = soup.find("meta", attrs={"property": "og:title"})
        if og_title and og_title.get("content"):
            titulo = str(og_title["content"]).strip()

    # 2. Preço
    preco = 0.0
    price_el = (
        soup.select_one("#corePriceDisplay_desktop_feature_div .a-price .a-offscreen")
        or soup.select_one("#corePrice_feature_div .a-price .a-offscreen")
        or soup.select_one(".a-price .a-offscreen")
    )
    if price_el:
        preco = parse_number(price_el.get_text(strip=True), 0.0)

    if preco <= 0:
        whole = soup.select_one(".a-price-whole")
        frac = soup.select_one(".a-price-fraction")
        if whole:
            whole_txt = re.sub(r"[^\d]", "", whole.get_text(strip=True))
            frac_txt = re.sub(r"[^\d]", "", frac.get_text(strip=True)) if frac else "00"
            if whole_txt:
                preco = parse_number(f"{whole_txt},{frac_txt}", 0.0)

    if preco <= 0:
        price_match = re.search(r'"priceAmount"\s*:\s*([\d.]+)', html)
        if price_match:
            preco = parse_number(price_match.group(1), 0.0)

    # 3. Estoque disponível
    estoque = 0
    avail_el = soup.select_one("#availability")
    avail_text = normalize_text(avail_el.get_text(" ", strip=True) if avail_el else "")
    qty_options = soup.select("#quantity option")

    stock_match = re.search(r"restam\s+(?:apenas\s+)?(\d+)", avail_text)
    if stock_match:
        estoque = int(stock_match.group(1))
    elif qty_options:
        numeric_opts = [
            parse_int(opt.get("value") or opt.get_text(strip=True), 0)
            for opt in qty_options
        ]
        max_opt = max(numeric_opts) if numeric_opts else 0
        estoque = max(0, max_opt)
    elif "em estoque" in avail_text:
        estoque = 1
    elif "indisponivel" in avail_text or "esgotado" in avail_text:
        estoque = 0
    else:
        json_qty = re.search(r'"maxOrderQuantity"\s*:\s*(\d+)', html)
        if json_qty:
            estoque = int(json_qty.group(1))

    # 4. Selo FULL (FBA / Prime / Enviado pela Amazon)
    fulfillment_text = normalize_text(
        " ".join(
            el.get_text(" ", strip=True)
            for el in soup.select(
                "#tabular-buybox, #merchant-info, #fulfilledByAmazon, .prime-logo"
            )
        )
    )
    is_full = bool(
        soup.select_one("i.a-icon-prime")
        or "enviado pela amazon" in fulfillment_text
        or "enviado por amazon" in fulfillment_text
        or "full" in fulfillment_text
    )

    # 5. Catálogo (Múltiplos vendedores na Buybox)
    is_catalog = bool(
        soup.select_one("#olp_feature_div")
        or soup.select_one("#aod-ingress-link")
        or "mais opcoes de compra" in normalize_text(html[:200000])
    )

    # 6. Nota
    nota = 0.0
    rating_el = (
        soup.select_one("#acrPopover .a-icon-alt")
        or soup.select_one("span[data-hook='rating-out-of-text']")
        or soup.select_one(".a-icon-star .a-icon-alt")
    )
    if rating_el:
        match_nota = re.search(r"(\d+[.,]\d+|\d+)", rating_el.get_text(strip=True))
        if match_nota:
            nota = parse_number(match_nota.group(1), 0.0)

    return {
        "titulo": titulo or "Título não identificado",
        "preco": round(preco, 2),
        "estoque_atual": max(0, int(estoque)),
        "full": "Sim" if is_full else "Não",
        "catalogo": "Sim" if is_catalog else "Não",
        "nota": round(nota, 2),
    }


def _scrape_generic(soup: BeautifulSoup, html: str) -> Dict[str, Any]:
    """Extrator genérico resiliente via JSON-LD, OpenGraph, Meta tags e __NEXT_DATA__."""
    json_lds = _extract_json_ld_products(soup)
    embedded_jsons = _extract_embedded_state_jsons(soup, html)

    # 1. Título
    titulo = ""
    if json_lds:
        titulo = str(json_lds[0].get("name", "")).strip()
    if not titulo:
        og_title = soup.find("meta", attrs={"property": "og:title"})
        if og_title and og_title.get("content"):
            titulo = str(og_title["content"]).strip()
    if not titulo:
        h1 = soup.find("h1")
        if h1:
            titulo = h1.get_text(" ", strip=True)
    if not titulo and soup.title:
        titulo = soup.title.get_text(" ", strip=True)

    # 2. Preço
    preco = 0.0
    if json_lds:
        offers = json_lds[0].get("offers")
        if isinstance(offers, list) and offers:
            offers = offers[0]
        if isinstance(offers, dict):
            preco = parse_number(
                offers.get("price") or offers.get("lowPrice"), 0.0
            )

    if preco <= 0:
        for attr in (
            {"property": "product:price:amount"},
            {"property": "og:price:amount"},
            {"itemprop": "price"},
        ):
            meta = soup.find("meta", attrs=attr)
            if meta and meta.get("content"):
                preco = parse_number(meta["content"], 0.0)
                if preco > 0:
                    break

    if preco <= 0:
        for blob in embedded_jsons:
            val = _deep_find_first(
                blob, ("salePrice", "bestPrice", "price", "spotPrice", "sellingPrice")
            )
            parsed_price = parse_number(val, 0.0)
            if parsed_price > 0:
                preco = parsed_price
                break

    if preco <= 0:
        price_match = re.search(
            r'"(?:price|sellingPrice|bestPrice|priceAmount)"\s*:\s*"?(\d+(?:[.,]\d+)?)"?',
            html,
        )
        if price_match:
            preco = parse_number(price_match.group(1), 0.0)

    # 3. Estoque disponível
    estoque: Optional[int] = None
    for blob in embedded_jsons:
        val = _deep_find_first(
            blob,
            (
                "available_quantity",
                "availableQuantity",
                "stock",
                "stockQuantity",
                "quantity",
                "inventory",
            ),
        )
        if val is not None and not isinstance(val, dict):
            parsed_qty = parse_int(val, -1)
            if parsed_qty >= 0:
                estoque = parsed_qty
                break

    if estoque is None:
        stock_match = re.search(
            r'"(?:available_quantity|availableQuantity|stockQuantity|stock|quantity)"\s*:\s*(\d+)',
            html,
        )
        if stock_match:
            estoque = int(stock_match.group(1))

    if estoque is None and json_lds:
        offers = json_lds[0].get("offers")
        if isinstance(offers, list) and offers:
            offers = offers[0]
        if isinstance(offers, dict):
            avail = str(offers.get("availability", ""))
            if "InStock" in avail:
                estoque = 1
            elif "OutOfStock" in avail:
                estoque = 0

    if estoque is None:
        estoque = 0

    # 4. Selo FULL
    html_lower = html.lower()
    is_full = bool(
        re.search(
            r'"fulfillment"\s*:\s*true|"is_full"\s*:\s*true|"logistic_type"\s*:\s*"fulfillment"',
            html_lower,
        )
    )

    # 5. Catálogo
    is_catalog = bool(
        re.search(
            r'"catalog_listing"\s*:\s*true|"is_catalog"\s*:\s*true|"sellers_count"\s*:\s*[2-9]',
            html_lower,
        )
    )

    # 6. Nota
    nota = 0.0
    if json_lds:
        agg = json_lds[0].get("aggregateRating")
        if isinstance(agg, dict) and agg.get("ratingValue") is not None:
            nota = parse_number(agg.get("ratingValue"), 0.0)

    if nota <= 0:
        for blob in embedded_jsons:
            val = _deep_find_first(
                blob, ("ratingValue", "rating_average", "averageRating", "rating")
            )
            parsed_rating = parse_number(val, 0.0)
            if 0 < parsed_rating <= 5.0:
                nota = parsed_rating
                break

    return {
        "titulo": titulo or "Título não identificado",
        "preco": round(preco, 2),
        "estoque_atual": max(0, int(estoque)),
        "full": "Sim" if is_full else "Não",
        "catalogo": "Sim" if is_catalog else "Não",
        "nota": round(nota, 2),
    }


def extract_product_data_from_html(
    html: str, url: str, declared_marketplace: str = ""
) -> Dict[str, Any]:
    """Faz o parsing completo do HTML/JSON público de acordo com o marketplace."""
    soup = BeautifulSoup(html, "lxml")
    marketplace_key = _detect_marketplace(url, declared_marketplace)

    if marketplace_key == "mercadolivre":
        return _scrape_mercadolivre(soup, html, url)
    if marketplace_key == "amazon":
        return _scrape_amazon(soup, html)
    return _scrape_generic(soup, html)


def scrape_listing_publicly(
    session: requests.Session, url: str, declared_marketplace: str = ""
) -> Optional[Dict[str, Any]]:
    """Executa a coleta pública completa no Brasil com proteção total contra falhas."""
    try:
        if not is_allowed_brazil_marketplace_url(url):
            logger.warning("Anúncio ignorado (fora dos domínios .com.br / MLB): %s", url)
            return None
        html, final_url = fetch_html_resilient(session, url)
        if not html or not is_allowed_brazil_marketplace_url(final_url):
            return None
        return extract_product_data_from_html(html, final_url, declared_marketplace)
    except Exception as exc:
        logger.error("Falha ao processar HTML de %s: %s", url, exc)
        return None


# ==============================================================================
# LÓGICA DE HISTÓRICO, VENDAS, FATURAMENTO E LUCRO LÍQUIDO
# ==============================================================================


def build_previous_readings_index(
    historico_records: List[Dict[str, Any]],
    config_records: List[Dict[str, Any]],
) -> Tuple[Dict[Tuple[str, str, str, str, str], Dict[str, Any]], Dict[Tuple[str, str, str, str], Dict[str, Any]], Dict[Tuple[str, str, str, str], int]]:
    """
    Indexa a leitura mais recente de Historico_Hora para comparação segura.
    Retorna:
    - exact_index: chave (usuario, tipo, grupo_produto, marketplace, titulo) -> registro
    - group_index: chave (usuario, tipo, grupo_produto, marketplace) -> último registro
    - group_counts: quantidade de URLs configuradas por (usuario, tipo, grupo_produto, marketplace)
    """
    exact_index: Dict[Tuple[str, str, str, str, str], Dict[str, Any]] = {}
    group_index: Dict[Tuple[str, str, str, str], Dict[str, Any]] = {}
    group_counts: Dict[Tuple[str, str, str, str], int] = {}

    for cfg in config_records:
        key_4 = (
            normalize_text(cfg.get("Usuario")),
            normalize_text(cfg.get("Tipo")),
            normalize_text(cfg.get("Grupo_Produto")),
            normalize_text(cfg.get("Marketplace")),
        )
        group_counts[key_4] = group_counts.get(key_4, 0) + 1

    # Garante ordem cronológica caso a planilha não esteja estritamente ordenada
    sorted_history = sorted(
        historico_records,
        key=lambda row: str(row.get("Data_Hora", "")),
    )

    for row in sorted_history:
        usuario = normalize_text(row.get("Usuario"))
        tipo = normalize_text(row.get("Tipo"))
        grupo = normalize_text(row.get("Grupo_Produto"))
        mkt = normalize_text(row.get("Marketplace"))
        titulo = normalize_text(row.get("Titulo"))

        if not usuario:
            continue

        key_5 = (usuario, tipo, grupo, mkt, titulo)
        key_4 = (usuario, tipo, grupo, mkt)
        exact_index[key_5] = row
        group_index[key_4] = row

    return exact_index, group_index, group_counts


def find_previous_reading(
    cfg: Dict[str, Any],
    scraped_title: str,
    exact_index: Dict[Tuple[str, str, str, str, str], Dict[str, Any]],
    group_index: Dict[Tuple[str, str, str, str], Dict[str, Any]],
    group_counts: Dict[Tuple[str, str, str, str], int],
) -> Optional[Dict[str, Any]]:
    """
    Busca a última leitura do mesmo Usuario e anúncio em Historico_Hora.
    Usa chave exata com título e fallback por grupo quando houver apenas 1 URL naquele grupo/tipo.
    """
    usuario = normalize_text(cfg.get("Usuario"))
    tipo = normalize_text(cfg.get("Tipo"))
    grupo = normalize_text(cfg.get("Grupo_Produto"))
    mkt = normalize_text(cfg.get("Marketplace"))
    titulo = normalize_text(scraped_title)

    key_5 = (usuario, tipo, grupo, mkt, titulo)
    if key_5 in exact_index:
        return exact_index[key_5]

    key_4 = (usuario, tipo, grupo, mkt)
    if group_counts.get(key_4, 0) <= 1 and key_4 in group_index:
        return group_index[key_4]

    return None


def calculate_hourly_metrics(
    cfg: Dict[str, Any],
    preco_atual: float,
    estoque_atual: int,
    previous_reading: Optional[Dict[str, Any]],
) -> Tuple[int, float, float]:
    """
    Calcula:
    - Vendas_na_Hora: redução positiva de estoque em relação à leitura anterior
    - Faturamento_Hora: Vendas_na_Hora * Preco
    - Lucro_Liquido_Hora: se Tipo == 'Meu Anuncio', desconta custo, imposto %, comissão %, taxa fixa e frete estimado
    """
    vendas_na_hora = 0
    if previous_reading is not None:
        estoque_anterior = parse_int(previous_reading.get("Estoque_Atual"), -1)
        if estoque_anterior >= 0 and estoque_atual < estoque_anterior:
            vendas_na_hora = estoque_anterior - estoque_atual

    faturamento_hora = round(vendas_na_hora * preco_atual, 2)

    tipo_norm = normalize_text(cfg.get("Tipo"))
    if tipo_norm == "meu anuncio" and vendas_na_hora > 0:
        meu_custo = parse_number(cfg.get("Meu_Custo"), 0.0)
        imposto_pct = parse_number(cfg.get("Imposto_Pct"), 0.0)
        comissao_pct = parse_number(cfg.get("Comissao_Pct"), 0.0)
        taxa_fixa = parse_number(cfg.get("Taxa_Fixa"), 0.0)
        frete_estimado = parse_number(cfg.get("Frete_Estimado"), 0.0)

        imposto_unit = preco_atual * (imposto_pct / 100.0)
        comissao_unit = preco_atual * (comissao_pct / 100.0)
        lucro_unitario = (
            preco_atual
            - meu_custo
            - imposto_unit
            - comissao_unit
            - taxa_fixa
            - frete_estimado
        )
        lucro_liquido_hora = round(vendas_na_hora * lucro_unitario, 2)
    else:
        lucro_liquido_hora = 0.0

    return vendas_na_hora, faturamento_hora, lucro_liquido_hora


# ==============================================================================
# RAIO-X DE LOJAS INTEIRAS (Lojas_Monitoradas -> Catalogo_Lojas)
# ==============================================================================


def extract_store_name_from_url_or_html(
    url_loja: str, soup: Optional[BeautifulSoup] = None
) -> str:
    """Extrai automaticamente o nome da loja a partir da página pública ou da URL."""
    if soup is not None:
        for selector in (
            "h1.ui-search-breadcrumb__title",
            "h1.store-header__title",
            "h1",
        ):
            el = soup.select_one(selector)
            if el:
                txt = el.get_text(" ", strip=True)
                if txt and len(txt) <= 80:
                    return txt

        og_title = soup.find("meta", attrs={"property": "og:title"})
        if og_title and og_title.get("content"):
            raw = str(og_title["content"]).split("|")[0].split("-")[0].strip()
            if raw:
                return raw[:80]

    parsed = urlparse(url_loja)
    path_parts = [p for p in parsed.path.split("/") if p and not p.startswith("_")]
    if path_parts:
        candidate = re.sub(r"[-_]+", " ", path_parts[-1]).strip()
        if candidate and not candidate.lower().startswith("custid"):
            return candidate.title()[:80]
    return parsed.netloc.replace("www.", "") or "Loja Monitorada"


def _extract_ml_seller_id(url_loja: str, html: str = "") -> Optional[str]:
    """Identifica o seller_id numérico de uma loja do Mercado Livre via URL ou HTML público."""
    url_match = re.search(r"_CustId_(\d+)", url_loja, flags=re.IGNORECASE)
    if url_match:
        return url_match.group(1)

    for pattern in (
        r'"seller_id"\s*:\s*(\d+)',
        r'"seller"\s*:\s*\{\s*"id"\s*:\s*(\d+)',
        r"_CustId_(\d+)",
    ):
        m = re.search(pattern, html, flags=re.IGNORECASE)
        if m:
            return m.group(1)
    return None


def _is_retryable_gemini_error(exc: Exception) -> bool:
    msg = str(exc or "").upper()
    return any(
        tok in msg
        for tok in ("429", "RESOURCE_EXHAUSTED", "QUOTA", "RATE LIMIT", "503", "UNAVAILABLE", "404")
    )


def _extract_json_array_from_text(raw_text: str) -> List[Dict[str, Any]]:
    cleaned = re.sub(r"```json|```", "", str(raw_text or ""), flags=re.IGNORECASE).strip()
    if not cleaned or cleaned.lstrip().startswith("<"):
        return []
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, list):
            return [x for x in parsed if isinstance(x, dict)]
    except Exception:
        pass
    matched = re.search(r"\{[\s\S]*\}|\[[\s\S]*\]", cleaned)
    if matched:
        try:
            parsed = json.loads(matched.group(0))
            if isinstance(parsed, list):
                return [x for x in parsed if isinstance(x, dict)]
            if isinstance(parsed, dict) and isinstance(parsed.get("items"), list):
                return [x for x in parsed["items"] if isinstance(x, dict)]
        except Exception:
            pass
    return []


def generate_gemini_content_with_cascade(
    prompt: str,
    *,
    use_google_search: bool = False,
    system_instruction: str = "",
) -> str:
    """Executa chamada Gemini com cascata: gemini-2.5-flash -> sleep 2s -> gemini-2.5-flash-lite -> sleep 2s retry."""
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        return ""
    try:
        from google import genai
        from google.genai import types
    except Exception:
        return ""

    client = genai.Client(api_key=api_key)
    config_kwargs: Dict[str, Any] = {}
    if use_google_search:
        config_kwargs["tools"] = [types.Tool(google_search=types.GoogleSearch())]
    if system_instruction:
        config_kwargs["system_instruction"] = system_instruction

    models_sequence = ("gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.5-flash-lite")
    last_exc: Optional[Exception] = None
    for idx, model_name in enumerate(models_sequence):
        try:
            resp = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(**config_kwargs) if config_kwargs else None,
            )
            return str(getattr(resp, "text", "") or "")
        except Exception as exc:
            last_exc = exc
            if idx < len(models_sequence) - 1 and _is_retryable_gemini_error(exc):
                time.sleep(2.0)
                continue
            if idx == 0:
                time.sleep(2.0)
                continue
            break
    if last_exc:
        logger.debug("Gemini cascade fallback falhou: %s", last_exc)
    return ""


def _fetch_ml_seller_api_items(
    session: requests.Session, seller_id: str, max_items: int = 50
) -> Tuple[List[Dict[str, Any]], Optional[str]]:
    """Varre a vitrine pública brasileira (.com.br) via _CustId_ sem chamar api.mercadolibre.com (evita HTTP 403)."""
    try:
        store_url = f"https://lista.mercadolivre.com.br/_CustId_{seller_id}"
        if not is_allowed_brazil_marketplace_url(store_url):
            return [], None
        html_str, final_url = fetch_html_resilient(session, store_url)
        if html_str and is_allowed_brazil_marketplace_url(final_url):
            items, detected_name = _scrape_ml_storefront_html(
                html_str, final_url, max_items=max_items
            )
            if items:
                return items, detected_name
        return [], None
    except Exception as exc:
        logger.debug("Fallback vitrine .com.br para seller_id %s: %s", seller_id, exc)
        return [], None


def _scrape_ml_storefront_html(
    html: str, url_loja: str, max_items: int = 50
) -> Tuple[List[Dict[str, Any]], str]:
    """Extrai catálogo ativo da vitrine pública HTML do Mercado Livre caso API pública falhe."""
    soup = BeautifulSoup(html, "lxml")
    detected_name = extract_store_name_from_url_or_html(url_loja, soup)
    cards = soup.select("li.ui-search-layout__item, div.ui-search-result__wrapper")

    items: List[Dict[str, Any]] = []
    seen_ids: set[str] = set()
    for card in cards:
        if len(items) >= max_items:
            break
        title_el = card.select_one(
            "a.poly-component__title, h2.ui-search-item__title, a.ui-search-link"
        )
        if not title_el:
            continue
        titulo = title_el.get_text(" ", strip=True)
        url_prod = str(title_el.get("href", "")).strip()
        if not titulo or not url_prod:
            continue

        id_match = re.search(r"(MLB-?\d+)", url_prod, flags=re.IGNORECASE)
        id_anuncio = (
            id_match.group(1).replace("-", "").upper()
            if id_match
            else f"ML-{abs(hash(url_prod)) % 10**9}"
        )
        if id_anuncio in seen_ids:
            continue
        seen_ids.add(id_anuncio)

        price_box = card.select_one(".poly-price__current .andes-money-amount") or card.select_one(
            ".ui-search-price__second-line .andes-money-amount"
        )
        preco = 0.0
        if price_box:
            frac = price_box.select_one(".andes-money-amount__fraction")
            cents = price_box.select_one(".andes-money-amount__cents")
            f_txt = frac.get_text(strip=True) if frac else ""
            c_txt = cents.get_text(strip=True) if cents else "00"
            if f_txt:
                preco = parse_number(f"{f_txt},{c_txt}", 0.0)

        card_html = str(card).lower()
        is_full = (
            "fulfillment" in card_html
            or "poly-component__shipped-from" in card_html
            or "full" in normalize_text(card.get_text(" ", strip=True))
        )
        is_catalog = "/p/mlb" in url_prod.lower()

        rating_el = card.select_one(".poly-reviews__rating, .ui-search-reviews__rating-number")
        nota = parse_number(rating_el.get_text(strip=True), 0.0) if rating_el else 0.0
        qtd_fotos = max(1, len(card.select("img[src], img[data-src]")))

        items.append(
            {
                "id_anuncio": id_anuncio,
                "titulo": titulo,
                "preco": round(preco, 2),
                "estoque": 0,
                "sold_quantity": 0,
                "full": "Sim" if is_full else "Não",
                "catalogo": "Sim" if is_catalog else "Não",
                "nota": round(nota, 2),
                "url_produto": url_prod,
                "qtd_fotos": qtd_fotos,
            }
        )

    return items, detected_name


def _scrape_generic_storefront(
    html: str, url_loja: str, max_items: int = 50
) -> Tuple[List[Dict[str, Any]], str]:
    """Extrator público genérico de vitrine de loja (Shopee, Magalu e afins) via JSON-LD/HTML."""
    soup = BeautifulSoup(html, "lxml")
    detected_name = extract_store_name_from_url_or_html(url_loja, soup)
    embedded_jsons = _extract_embedded_state_jsons(soup, html)

    items: List[Dict[str, Any]] = []
    seen_ids: set[str] = set()

    # Tenta extrair lista de produtos do JSON embutido (__NEXT_DATA__ / __INITIAL_STATE__)
    for blob in embedded_jsons:
        def _walk_products(node: Any) -> None:
            if len(items) >= max_items:
                return
            if isinstance(node, list):
                for entry in node:
                    _walk_products(entry)
            elif isinstance(node, dict):
                title = node.get("title") or node.get("name")
                price = node.get("price") or node.get("salePrice") or node.get("bestPrice")
                pid = node.get("id") or node.get("itemid") or node.get("sku")
                if title and price is not None and pid is not None:
                    id_str = str(pid).strip()
                    if id_str and id_str not in seen_ids:
                        seen_ids.add(id_str)
                        raw_url = str(node.get("permalink") or node.get("url") or url_loja)
                        pics = node.get("pictures") or node.get("images")
                        qtd_fotos = len(pics) if isinstance(pics, list) and pics else max(1, parse_int(node.get("photos_count"), 1))
                        items.append(
                            {
                                "id_anuncio": id_str,
                                "titulo": str(title).strip(),
                                "preco": round(parse_number(price, 0.0), 2),
                                "estoque": max(0, parse_int(node.get("stock") or node.get("available_quantity"), 0)),
                                "sold_quantity": max(0, parse_int(node.get("sold") or node.get("historical_sold"), 0)),
                                "full": "Sim" if node.get("is_full") or node.get("fulfillment") else "Não",
                                "catalogo": "Sim" if node.get("catalog_listing") else "Não",
                                "nota": round(parse_number(node.get("rating") or node.get("rating_average"), 0.0), 2),
                                "url_produto": raw_url,
                                "qtd_fotos": qtd_fotos,
                            }
                        )
                for val in node.values():
                    if isinstance(val, (dict, list)):
                        _walk_products(val)

        _walk_products(blob)

    # Fallback via JSON-LD ItemList
    if not items:
        for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
            try:
                data = json.loads((script.string or "").strip())
            except Exception:
                continue
            nodes = data if isinstance(data, list) else [data]
            for node in nodes:
                if not isinstance(node, dict):
                    continue
                for elem in node.get("itemListElement", []) if isinstance(node.get("itemListElement"), list) else []:
                    prod = elem.get("item", elem) if isinstance(elem, dict) else {}
                    if not isinstance(prod, dict):
                        continue
                    title = str(prod.get("name", "")).strip()
                    prod_url = str(prod.get("url", url_loja)).strip()
                    if not title:
                        continue
                    id_str = str(prod.get("sku") or f"ITEM-{abs(hash(prod_url + title)) % 10**9}")
                    if id_str in seen_ids:
                        continue
                    seen_ids.add(id_str)
                    offers = prod.get("offers") if isinstance(prod.get("offers"), dict) else {}
                    items.append(
                        {
                            "id_anuncio": id_str,
                            "titulo": title,
                            "preco": round(parse_number(offers.get("price"), 0.0), 2),
                            "estoque": 0,
                            "sold_quantity": 0,
                            "full": "Não",
                            "catalogo": "Não",
                            "nota": round(parse_number((prod.get("aggregateRating") or {}).get("ratingValue"), 0.0), 2),
                            "url_produto": prod_url,
                            "qtd_fotos": 1,
                        }
                    )

    return items[:max_items], detected_name


def scrape_store_catalog_publicly(
    session: requests.Session,
    url_loja: str,
    declared_marketplace: str = "",
    declared_name: str = "",
) -> Tuple[List[Dict[str, Any]], str]:
    """
    Varre todos os anúncios ativos de uma URL_Loja brasileira (.com.br / MLB) e extrai
    Nome_Loja automaticamente quando não informado. Protegido contra falhas de rede.
    """
    try:
        if not is_allowed_brazil_marketplace_url(url_loja):
            logger.warning("Loja ignorada (fora dos domínios .com.br / MLB): %s", url_loja)
            return [], (declared_name.strip() or extract_store_name_from_url_or_html(url_loja))

        mkt = _detect_marketplace(url_loja, declared_marketplace)
        html, final_url = fetch_html_resilient(session, url_loja)
        if not is_allowed_brazil_marketplace_url(final_url):
            return [], (declared_name.strip() or extract_store_name_from_url_or_html(url_loja))
        html_str = html or ""

        if mkt == "mercadolivre":
            seller_id = _extract_ml_seller_id(final_url, html_str)
            if seller_id:
                api_items, api_seller_name = _fetch_ml_seller_api_items(session, seller_id)
                if api_items:
                    resolved_name = (
                        declared_name.strip()
                        or api_seller_name
                        or extract_store_name_from_url_or_html(final_url)
                    )
                    return api_items, resolved_name

            if html_str:
                html_items, html_name = _scrape_ml_storefront_html(html_str, final_url)
                return html_items, (declared_name.strip() or html_name)

        if html_str:
            gen_items, gen_name = _scrape_generic_storefront(html_str, final_url)
            return gen_items, (declared_name.strip() or gen_name)

        return [], (declared_name.strip() or extract_store_name_from_url_or_html(url_loja))
    except Exception as exc:
        logger.error("Erro ao varrer loja '%s': %s", url_loja, exc)
        return [], (declared_name.strip() or extract_store_name_from_url_or_html(url_loja))


def compute_store_item_trend_and_scalability(
    previous_sales_history: List[int], current_vendas: int
) -> Tuple[str, str]:
    """
    Calcula:
    - Tendencia: 'Em Alta', 'Estável' ou 'Em Baixa' comparando o ritmo recente com a média anterior.
    - Escalabilidade: 'Muito Escalável', 'Média' ou 'Não Escalável'.
    """
    if not previous_sales_history:
        tendencia = "Em Alta" if current_vendas >= 3 else "Estável"
        if current_vendas >= 5:
            escalabilidade = "Muito Escalável"
        elif current_vendas >= 1:
            escalabilidade = "Média"
        else:
            escalabilidade = "Não Escalável"
        return tendencia, escalabilidade

    prev_avg = sum(previous_sales_history) / len(previous_sales_history)
    recent_window = previous_sales_history[-2:] + [current_vendas]
    recent_avg = sum(recent_window) / len(recent_window)

    if prev_avg == 0:
        tendencia = "Em Alta" if current_vendas > 0 else "Estável"
    elif recent_avg >= prev_avg * 1.15 and current_vendas > 0:
        tendencia = "Em Alta"
    elif recent_avg <= prev_avg * 0.80 or (current_vendas == 0 and prev_avg >= 1.5):
        tendencia = "Em Baixa"
    else:
        tendencia = "Estável"

    total_recent = sum(recent_window)
    active_periods = sum(1 for v in recent_window if v > 0)

    if (
        (tendencia == "Em Alta" and recent_avg >= 3.0)
        or (total_recent >= 10 and active_periods >= 2 and tendencia != "Em Baixa")
        or (current_vendas >= 5 and tendencia != "Em Baixa")
    ):
        escalabilidade = "Muito Escalável"
    elif tendencia != "Em Baixa" and (total_recent >= 2 or current_vendas >= 1):
        escalabilidade = "Média"
    else:
        escalabilidade = "Não Escalável"

    return tendencia, escalabilidade


def build_store_catalog_history_index(
    catalogo_records: List[Dict[str, Any]],
) -> Dict[Tuple[str, str, str], List[Dict[str, Any]]]:
    """Agrupa leituras históricas de Catalogo_Lojas em ordem cronológica por (Usuario, Nome_Loja, ID_Anuncio)."""
    sorted_rows = sorted(
        catalogo_records, key=lambda r: str(r.get("Data_Hora", ""))
    )
    index: Dict[Tuple[str, str, str], List[Dict[str, Any]]] = {}
    for row in sorted_rows:
        key = (
            normalize_text(row.get("Usuario")),
            normalize_text(row.get("Nome_Loja")),
            str(row.get("ID_Anuncio", "")).strip().upper(),
        )
        if not key[0] or not key[2]:
            continue
        index.setdefault(key, []).append(row)
    return index


def _is_flag_sim(value: Any) -> bool:
    """Retorna True se o valor textual representar 'Sim' (case-insensitive)."""
    return normalize_text(value) == "sim"


def _resolve_telegram_bot_token() -> str:
    """Obtém TELEGRAM_BOT_TOKEN da variável de ambiente ou de st.secrets com segurança."""
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    if token:
        return token
    try:
        import streamlit as st

        if "TELEGRAM_BOT_TOKEN" in st.secrets:
            return str(st.secrets["TELEGRAM_BOT_TOKEN"]).strip()
    except Exception:
        pass
    return ""


def send_telegram_notification(
    chat_id: str, bot_token: str, message_html: str, timeout: int = 12
) -> bool:
    """Envia alerta formatado via API oficial do Telegram com proteção try/except."""
    clean_chat = str(chat_id or "").strip()
    clean_token = str(bot_token or "").strip()
    if not clean_chat or not clean_token:
        return False

    endpoint = f"https://api.telegram.org/bot{clean_token}/sendMessage"
    payload = {
        "chat_id": clean_chat,
        "text": message_html,
        "parse_mode": "HTML",
        "disable_web_page_preview": True,
    }
    try:
        resp = requests.post(
            endpoint,
            headers=BRAZIL_HTTP_HEADERS,
            json=payload,
            timeout=timeout,
        )
        if resp.status_code == 200:
            data = resp.json()
            if isinstance(data, dict) and data.get("ok"):
                return True
        logger.warning(
            "Falha no envio Telegram (HTTP %s): %s",
            resp.status_code,
            resp.text[:250] if resp.text else "",
        )
        return False
    except Exception as exc:
        logger.error("Erro de rede ao enviar mensagem Telegram: %s", exc)
        return False


def _is_disallowed_ip_address(ip_str: str) -> bool:
    try:
        ip_obj = ipaddress.ip_address(ip_str)
    except ValueError:
        return True
    return bool(
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    )


def is_safe_webhook_url(url: str) -> bool:
    """
    Valida URL de Webhook contra ataques SSRF:
    - Aceita apenas http:// ou https:// com hostname válido.
    - Bloqueia localhost, domínios internos (.local/.internal/metadata) e IPs privados/loopback/link-local.
    """
    clean = str(url or "").strip()
    if not clean or len(clean) > 2048:
        return False
    try:
        parsed = urlparse(clean)
    except Exception:
        return False

    if parsed.scheme.lower() not in ("http", "https"):
        return False
    if parsed.username or parsed.password:
        return False

    host = (parsed.hostname or "").strip().lower().rstrip(".")
    if not host:
        return False

    blocked_hosts = {
        "localhost",
        "metadata",
        "metadata.google.internal",
        "169.254.169.254",
    }
    if (
        host in blocked_hosts
        or host.endswith(".localhost")
        or host.endswith(".local")
        or host.endswith(".internal")
    ):
        return False

    try:
        # Se for IP literal, valida diretamente
        ipaddress.ip_address(host)
        return not _is_disallowed_ip_address(host)
    except ValueError:
        pass

    # Precisa parecer hostname público com pelo menos um ponto
    if "." not in host:
        return False

    # Se o DNS resolver localmente, garante que nenhum IP resolvido é privado/interno
    try:
        port = parsed.port or (443 if parsed.scheme.lower() == "https" else 80)
        addr_info = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
        for item in addr_info:
            resolved_ip = item[4][0]
            if _is_disallowed_ip_address(resolved_ip):
                return False
    except socket.gaierror:
        # DNS pode estar indisponível em testes unitários offline; formato público já validado
        pass
    except Exception:
        return False

    return True


def is_critical_alert(tipo_alerta: str) -> bool:
    """Retorna True para alertas críticos de estoque ou variação de preço."""
    norm = normalize_text(tipo_alerta)
    return any(
        token in norm
        for token in (
            "estoque zerado",
            "estoque baixo",
            "promocao",
            "queda de preco",
            "alteracao de preco",
            "preco fora",
        )
    )


def send_webhook_notification(
    webhook_url: str,
    payload: Dict[str, Any],
    webhook_secret: str = "",
    timeout: int = 10,
) -> bool:
    """Dispara notificação em tempo real para o Webhook validado (suporta ntfy.sh e JSON assinado)."""
    clean_url = str(webhook_url or "").strip()
    if not is_safe_webhook_url(clean_url):
        logger.warning("Webhook bloqueado por URL inválida ou insegura.")
        return False

    parsed = urlparse(clean_url)
    host = (parsed.hostname or "").strip().lower()
    is_ntfy = (host == "ntfy.sh" or host.endswith(".ntfy.sh")) and len(parsed.path.strip("/")) > 0

    headers: Dict[str, str] = {
        **BRAZIL_HTTP_HEADERS,
        "User-Agent": "PetPulse-BI-Webhook/1.0",
    }

    if is_ntfy:
        tipo_txt = str(payload.get("tipo_alerta", "Alerta Crítico")).replace("\r", " ").replace("\n", " ")
        lines = [
            f"Loja/Usuário: {payload.get('usuario')}" if payload.get("usuario") else "",
            f"Produto: {payload.get('produto')}" if payload.get("produto") else "",
            f"Origem: {payload.get('concorrente')}" if payload.get("concorrente") else "",
            f"Detalhe: {payload.get('mensagem')}" if payload.get("mensagem") else "",
            f"Horário (BRT): {payload.get('data_hora_br')}" if payload.get("data_hora_br") else "",
        ]
        body_bytes = "\n".join(line for line in lines if line).encode("utf-8")
        headers["Content-Type"] = "text/plain; charset=utf-8"
        headers["Title"] = f"PetPulse BI · {tipo_txt}"
        headers["Priority"] = "high" if payload.get("critico") else "default"
        headers["Tags"] = "rotating_light,chart_with_downwards_trend" if payload.get("critico") else "white_check_mark"
    else:
        body_bytes = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json; charset=utf-8"
        secret_clean = str(webhook_secret or os.getenv("WEBHOOK_SECRET", "")).strip()
        if secret_clean:
            digest = hmac.new(
                secret_clean.encode("utf-8"), body_bytes, hashlib.sha256
            ).hexdigest()
            headers["X-PetPulse-Signature"] = f"sha256={digest}"

    try:
        resp = requests.post(
            clean_url,
            data=body_bytes,
            headers=headers,
            timeout=timeout,
            allow_redirects=False,
        )
        if 200 <= resp.status_code < 300:
            logger.info(
                "Webhook disparado com sucesso (HTTP %s) para alerta '%s'.",
                resp.status_code,
                payload.get("tipo_alerta", ""),
            )
            return True
        logger.warning(
            "Webhook retornou HTTP %s: %s",
            resp.status_code,
            resp.text[:200] if resp.text else "",
        )
        return False
    except Exception as exc:
        logger.error("Erro de rede ao disparar webhook em tempo real: %s", exc)
        return False


def build_notification_config_index(
    config_notif_records: List[Dict[str, Any]],
) -> Dict[str, Dict[str, Any]]:
    """Indexa preferências da aba Config_Notificacoes por Usuario normalizado."""
    index: Dict[str, Dict[str, Any]] = {}
    for row in config_notif_records:
        user_key = normalize_text(row.get("Usuario"))
        if user_key:
            index[user_key] = row
    return index


def evaluate_competitor_alerts(
    user_notif_cfg: Optional[Dict[str, Any]],
    competitor_name: str,
    product_title: str,
    current_price: float,
    current_stock: int,
    vendas_na_hora: int,
    current_full: str,
    current_catalog: str,
    previous_reading: Optional[Dict[str, Any]],
    prev_stock_key: str = "Estoque_Atual",
) -> List[Dict[str, str]]:
    """
    Compara leitura atual do concorrente com a imediatamente anterior e retorna
    a lista de alertas habilitados para o usuário conforme Config_Notificacoes:
    1) Estoque Baixo / Zerado
    2) Promoção / Alteração de Preço
    3) Venda Expressiva / Pico
    4) Catálogo / Full
    """
    if not user_notif_cfg or not _is_flag_sim(user_notif_cfg.get("Ativo_Geral")):
        return []

    alerts: List[Dict[str, str]] = []
    comp_label = (competitor_name or "").strip() or "Concorrente"
    prod_label = (product_title or "").strip() or "Produto monitorado"

    # 1. Estoque Baixo / Zerado
    if _is_flag_sim(user_notif_cfg.get("Alerta_Estoque_Baixo")) and previous_reading is not None:
        est_ant = parse_int(previous_reading.get(prev_stock_key), -1)
        est_atual = max(0, parse_int(current_stock, 0))
        limite_est = max(0, parse_int(user_notif_cfg.get("Limite_Estoque"), 5))

        if est_ant > 0 and est_atual == 0:
            alerts.append(
                {
                    "tipo_alerta": "Estoque Zerado",
                    "concorrente": comp_label,
                    "produto": prod_label,
                    "mensagem": (
                        f"Estoque ZERADO! Caiu de {est_ant} un. para 0 un. — "
                        "oportunidade imediata de capturar demanda ou otimizar margem."
                    ),
                }
            )
        elif est_ant > limite_est and 0 < est_atual <= limite_est:
            alerts.append(
                {
                    "tipo_alerta": "Estoque Baixo",
                    "concorrente": comp_label,
                    "produto": prod_label,
                    "mensagem": (
                        f"Estoque baixo detectado: caiu de {est_ant} un. para {est_atual} un. "
                        f"(limite configurado: {limite_est} un.)."
                    ),
                }
            )

    # 2. Promoção / Alteração de Preço
    if _is_flag_sim(user_notif_cfg.get("Alerta_Promocao")) and previous_reading is not None:
        preco_ant = round(parse_number(previous_reading.get("Preco"), 0.0), 2)
        preco_atual = round(parse_number(current_price, 0.0), 2)
        if preco_ant > 0 and preco_atual > 0 and abs(preco_atual - preco_ant) >= 0.01:
            var_pct = ((preco_atual - preco_ant) / preco_ant) * 100.0
            if preco_atual < preco_ant:
                alerts.append(
                    {
                        "tipo_alerta": "Promoção / Queda de Preço",
                        "concorrente": comp_label,
                        "produto": prod_label,
                        "mensagem": (
                            f"Promoção do concorrente! Preço caiu de R$ {preco_ant:.2f} "
                            f"para R$ {preco_atual:.2f} ({var_pct:+.2f}%)."
                        ),
                    }
                )
            else:
                alerts.append(
                    {
                        "tipo_alerta": "Alteração de Preço",
                        "concorrente": comp_label,
                        "produto": prod_label,
                        "mensagem": (
                            f"Aumento de preço do concorrente: subiu de R$ {preco_ant:.2f} "
                            f"para R$ {preco_atual:.2f} ({var_pct:+.2f}%)."
                        ),
                    }
                )

    # 3. Venda Expressiva / Pico
    if _is_flag_sim(user_notif_cfg.get("Alerta_Venda_Pico")):
        limite_vendas = max(1, parse_int(user_notif_cfg.get("Limite_Venda_Hora"), 5))
        vendas_int = max(0, parse_int(vendas_na_hora, 0))
        if vendas_int >= limite_vendas:
            alerts.append(
                {
                    "tipo_alerta": "Pico de Vendas",
                    "concorrente": comp_label,
                    "produto": prod_label,
                    "mensagem": (
                        f"Venda expressiva detectada: {vendas_int} un. vendidas na última leitura "
                        f"(limite: {limite_vendas} un./h) a R$ {parse_number(current_price, 0.0):.2f}."
                    ),
                }
            )

    # 4. Catálogo / Full
    if _is_flag_sim(user_notif_cfg.get("Alerta_Catalogo_Full")) and previous_reading is not None:
        prev_full = "Sim" if _is_flag_sim(previous_reading.get("Full")) else "Não"
        curr_full = "Sim" if _is_flag_sim(current_full) else "Não"
        prev_cat = "Sim" if _is_flag_sim(previous_reading.get("Catalogo")) else "Não"
        curr_cat = "Sim" if _is_flag_sim(current_catalog) else "Não"

        changes: List[str] = []
        if prev_full != curr_full:
            changes.append(f"FULL: {prev_full} → {curr_full}")
        if prev_cat != curr_cat:
            changes.append(f"Catálogo (Buy Box): {prev_cat} → {curr_cat}")

        if changes:
            alerts.append(
                {
                    "tipo_alerta": "Catálogo / Full",
                    "concorrente": comp_label,
                    "produto": prod_label,
                    "mensagem": f"Mudança competitiva detectada: {' | '.join(changes)}.",
                }
            )

    return alerts


def dispatch_alerts_to_telegram_and_rows(
    usuario: str,
    data_hora_br: str,
    alerts: List[Dict[str, str]],
    user_notif_cfg: Optional[Dict[str, Any]],
    telegram_bot_token: str,
    preco_atual: Optional[float] = None,
    estoque_atual: Optional[int] = None,
    url_produto: str = "",
    webhook_secret: str = "",
) -> List[List[Any]]:
    """
    Formata e dispara alertas em tempo real:
    - Telegram (quando configurado)
    - Webhook HTTP POST (para alertas críticos de estoque ou preço)
    - Linhas estruturadas para Historico_Notificacoes
    """
    if not alerts:
        return []

    chat_id = str((user_notif_cfg or {}).get("Telegram_Chat_ID", "")).strip()
    webhook_url = (
        str((user_notif_cfg or {}).get("Webhook_URL", "")).strip()
        or str(os.getenv("WEBHOOK_URL", "")).strip()
    )
    icon_map = {
        "Estoque Zerado": "🟢",
        "Estoque Baixo": "🟡",
        "Promoção / Queda de Preço": "🔴",
        "Alteração de Preço": "🟠",
        "Pico de Vendas": "🔵",
        "Catálogo / Full": "🟣",
    }

    rows: List[List[Any]] = []
    for alert in alerts:
        tipo_alerta = alert["tipo_alerta"]
        concorrente = alert["concorrente"]
        produto = alert["produto"]
        mensagem = alert["mensagem"]

        rows.append(
            [
                usuario,
                data_hora_br,
                tipo_alerta,
                concorrente,
                produto,
                mensagem,
                "Nao",
            ]
        )

        if chat_id and telegram_bot_token:
            icon = icon_map.get(tipo_alerta, "🔔")
            tg_msg = (
                f"{icon} <b>PetPulse BI · {html_lib.escape(tipo_alerta)}</b>\n"
                f"<b>Concorrente:</b> {html_lib.escape(concorrente)}\n"
                f"<b>Produto:</b> {html_lib.escape(produto[:140])}\n"
                f"<b>Detalhe:</b> {html_lib.escape(mensagem)}\n"
                f"<i>Horário (BRT): {html_lib.escape(data_hora_br)}</i>"
            )
            send_telegram_notification(chat_id, telegram_bot_token, tg_msg)

        if webhook_url and is_critical_alert(tipo_alerta):
            webhook_payload: Dict[str, Any] = {
                "event": "petpulse.alerta_critico",
                "critico": True,
                "usuario": usuario,
                "data_hora_br": data_hora_br,
                "tipo_alerta": tipo_alerta,
                "concorrente": concorrente,
                "produto": produto,
                "mensagem": mensagem,
                "preco": round(float(preco_atual), 2) if preco_atual is not None else None,
                "estoque": int(estoque_atual) if estoque_atual is not None else None,
                "url_produto": url_produto or None,
                "marketplace": "BR",
                "moeda": "BRL",
            }
            send_webhook_notification(
                webhook_url=webhook_url,
                payload=webhook_payload,
                webhook_secret=webhook_secret,
            )

    return rows


def run_store_xray_monitor(
    spreadsheet: gspread.Spreadsheet,
    session: requests.Session,
    notif_config_index: Optional[Dict[str, Dict[str, Any]]] = None,
    telegram_bot_token: str = "",
    notification_rows_out: Optional[List[List[Any]]] = None,
) -> int:
    """Executa varredura recorrente das lojas cadastradas em Lojas_Monitoradas e grava em Catalogo_Lojas."""
    ws_lojas = get_or_create_worksheet(
        spreadsheet, TAB_LOJAS_MONITORADAS, HEADERS_LOJAS_MONITORADAS
    )
    ws_catalogo = get_or_create_worksheet(
        spreadsheet, TAB_CATALOGO_LOJAS, HEADERS_CATALOGO_LOJAS
    )
    if ws_lojas is None or ws_catalogo is None:
        logger.error("Não foi possível acessar Lojas_Monitoradas ou Catalogo_Lojas.")
        return 1

    lojas_records = read_sheet_records(ws_lojas)
    if not lojas_records:
        logger.info("Nenhuma loja cadastrada em Lojas_Monitoradas.")
        return 0

    lojas_row_lookup: Dict[Tuple[str, str], int] = {}
    try:
        raw_lojas_vals = ws_lojas.get_all_values()
        if len(raw_lojas_vals) >= 2:
            hdrs = [h.strip() for h in raw_lojas_vals[0]]
            u_idx = hdrs.index("Usuario") if "Usuario" in hdrs else 0
            url_idx = hdrs.index("URL_Loja") if "URL_Loja" in hdrs else 4
            for r_num, r_vals in enumerate(raw_lojas_vals[1:], start=2):
                r_user = normalize_text(r_vals[u_idx] if u_idx < len(r_vals) else "")
                r_url = str(r_vals[url_idx] if url_idx < len(r_vals) else "").strip()
                if r_user and r_url:
                    lojas_row_lookup[(r_user, r_url)] = r_num
    except Exception:
        pass

    catalogo_records = read_sheet_records(ws_catalogo)
    history_index = build_store_catalog_history_index(catalogo_records)

    rows_to_append: List[List[Any]] = []
    for idx, loja in enumerate(lojas_records, start=1):
        usuario = str(loja.get("Usuario", "")).strip()
        tipo = str(loja.get("Tipo", "")).strip() or "Concorrente"
        nome_loja_cfg = str(loja.get("Nome_Loja", "")).strip()
        marketplace = str(loja.get("Marketplace", "")).strip()
        url_loja = str(loja.get("URL_Loja", "")).strip()

        if not usuario or not url_loja:
            continue

        logger.info(
            "[Raio-X %d/%d] Varrendo loja (%s | %s): %s",
            idx,
            len(lojas_records),
            usuario,
            tipo,
            url_loja,
        )

        items, resolved_store_name = scrape_store_catalog_publicly(
            session, url_loja, marketplace, nome_loja_cfg
        )

        # Atualiza Nome_Loja na planilha se o usuário deixou vazio
        if not nome_loja_cfg and resolved_store_name:
            try:
                target_row = lojas_row_lookup.get((normalize_text(usuario), url_loja))
                if target_row:
                    ws_lojas.update_cell(target_row, 3, resolved_store_name)
            except Exception:
                pass

        if not items:
            logger.warning("Nenhum anúncio extraído para a loja '%s'.", resolved_store_name)
            continue

        user_notif_cfg = (notif_config_index or {}).get(normalize_text(usuario))
        data_hora_br, _ = format_timestamps_brasilia()
        for item in items:
            id_anuncio = str(item["id_anuncio"]).strip().upper()
            hist_key = (
                normalize_text(usuario),
                normalize_text(resolved_store_name),
                id_anuncio,
            )
            past_rows = history_index.get(hist_key, [])
            last_row = past_rows[-1] if past_rows else None

            vendas_periodo = 0
            if last_row is not None:
                est_ant = parse_int(last_row.get("Estoque"), -1)
                est_atual = parse_int(item.get("estoque"), 0)
                if est_ant > est_atual >= 0:
                    vendas_periodo = est_ant - est_atual
            elif parse_int(item.get("sold_quantity"), 0) > 0:
                # Primeira leitura quando a API expõe histórico acumulado: usa giro inicial conservador
                vendas_periodo = min(5, max(1, parse_int(item.get("sold_quantity"), 0) // 20))

            prev_sales_series = [
                parse_int(r.get("Vendas_Periodo"), 0) for r in past_rows
            ]
            tendencia, escalabilidade = compute_store_item_trend_and_scalability(
                prev_sales_series, vendas_periodo
            )

            rows_to_append.append(
                [
                    usuario,
                    data_hora_br,
                    tipo,
                    resolved_store_name,
                    id_anuncio,
                    item["titulo"],
                    item["preco"],
                    item["estoque"],
                    vendas_periodo,
                    item["full"],
                    item["catalogo"],
                    item["nota"],
                    tendencia,
                    escalabilidade,
                    item["url_produto"],
                    max(1, parse_int(item.get("qtd_fotos"), 1)),
                ]
            )

            # Detecção de notificações inteligentes para lojas concorrentes
            if (
                notification_rows_out is not None
                and normalize_text(tipo) == "concorrente"
                and user_notif_cfg is not None
            ):
                alerts = evaluate_competitor_alerts(
                    user_notif_cfg=user_notif_cfg,
                    competitor_name=resolved_store_name,
                    product_title=item["titulo"],
                    current_price=item["preco"],
                    current_stock=item["estoque"],
                    vendas_na_hora=vendas_periodo,
                    current_full=item["full"],
                    current_catalog=item["catalogo"],
                    previous_reading=last_row,
                    prev_stock_key="Estoque",
                )
                if alerts:
                    notification_rows_out.extend(
                        dispatch_alerts_to_telegram_and_rows(
                            usuario=usuario,
                            data_hora_br=data_hora_br,
                            alerts=alerts,
                            user_notif_cfg=user_notif_cfg,
                            telegram_bot_token=telegram_bot_token,
                            preco_atual=item.get("preco"),
                            estoque_atual=item.get("estoque"),
                            url_produto=str(item.get("url_produto", "")).strip(),
                        )
                    )

        time.sleep(random.uniform(1.0, 2.0))

    if rows_to_append:
        try:
            ws_catalogo.append_rows(rows_to_append, value_input_option="RAW")
            logger.info(
                "Raio-X gravou %d linhas em '%s'.",
                len(rows_to_append),
                TAB_CATALOGO_LOJAS,
            )
        except Exception as exc:
            logger.error("Erro ao gravar em '%s': %s", TAB_CATALOGO_LOJAS, exc)
            return 1
    return 0


# ==============================================================================
# PIPELINE PRINCIPAL
# ==============================================================================


def run_monitor() -> int:
    """Executa o ciclo completo de coleta horária, alertas inteligentes e Raio-X de lojas."""
    logger.info("Iniciando monitoramento horário (horário de Brasília)...")
    spreadsheet = connect_google_sheets()
    if spreadsheet is None:
        logger.error("Encerrando execução por falha de conexão com Google Sheets.")
        return 1

    ws_config = get_or_create_worksheet(
        spreadsheet, TAB_CONFIGURACAO, HEADERS_CONFIGURACAO
    )
    ws_historico = get_or_create_worksheet(
        spreadsheet, TAB_HISTORICO_HORA, HEADERS_HISTORICO_HORA
    )
    ws_notif_cfg = get_or_create_worksheet(
        spreadsheet, TAB_CONFIG_NOTIFICACOES, HEADERS_CONFIG_NOTIFICACOES
    )
    ws_notif_hist = get_or_create_worksheet(
        spreadsheet, TAB_HISTORICO_NOTIFICACOES, HEADERS_HISTORICO_NOTIFICACOES
    )

    if ws_config is None or ws_historico is None:
        logger.error("Não foi possível acessar as abas necessárias na planilha.")
        return 1

    notif_config_records = read_sheet_records(ws_notif_cfg)
    notif_config_index = build_notification_config_index(notif_config_records)
    telegram_bot_token = _resolve_telegram_bot_token()
    notification_rows_to_append: List[List[Any]] = []

    session = create_http_session()
    config_records = read_sheet_records(ws_config)
    if not config_records:
        logger.info("Nenhum anúncio cadastrado na aba Configuracao.")
    else:
        historico_records = read_sheet_records(ws_historico)
        exact_index, group_index, group_counts = build_previous_readings_index(
            historico_records, config_records
        )

        rows_to_append: List[List[Any]] = []
        processed_urls_per_user: set[Tuple[str, str]] = set()

        for idx, cfg in enumerate(config_records, start=1):
            usuario = str(cfg.get("Usuario", "")).strip()
            tipo = str(cfg.get("Tipo", "")).strip()
            grupo_produto = str(cfg.get("Grupo_Produto", "")).strip()
            marketplace = str(cfg.get("Marketplace", "")).strip()
            url = str(cfg.get("URL", "")).strip()

            if not usuario or not url:
                logger.warning(
                    "Linha %d de Configuracao ignorada (Usuario ou URL ausente).", idx + 1
                )
                continue

            dedup_key = (normalize_text(usuario), url)
            if dedup_key in processed_urls_per_user:
                logger.info("URL duplicada ignorada para usuário '%s': %s", usuario, url)
                continue
            processed_urls_per_user.add(dedup_key)

            logger.info(
                "[%d/%d] Coletando (%s | %s | %s): %s",
                idx,
                len(config_records),
                usuario,
                tipo,
                marketplace,
                url,
            )

            scraped = scrape_listing_publicly(session, url, marketplace)
            if scraped is None:
                logger.warning(
                    "Coleta falhou para '%s' (%s). Pulando para o próximo anúncio.",
                    url,
                    usuario,
                )
                continue

            previous_reading = find_previous_reading(
                cfg,
                scraped["titulo"],
                exact_index,
                group_index,
                group_counts,
            )

            vendas_na_hora, faturamento_hora, lucro_liquido_hora = calculate_hourly_metrics(
                cfg=cfg,
                preco_atual=scraped["preco"],
                estoque_atual=scraped["estoque_atual"],
                previous_reading=previous_reading,
            )

            data_hora_br, hora_cheia_br = format_timestamps_brasilia()

            row = [
                usuario,
                data_hora_br,
                hora_cheia_br,
                tipo,
                grupo_produto,
                marketplace,
                scraped["titulo"],
                scraped["preco"],
                scraped["estoque_atual"],
                vendas_na_hora,
                faturamento_hora,
                lucro_liquido_hora,
                scraped["full"],
                scraped["catalogo"],
                scraped["nota"],
            ]
            rows_to_append.append(row)

            # Detecção de alertas inteligentes para anúncios de concorrentes e estoque crítico próprio
            user_notif_cfg = notif_config_index.get(normalize_text(usuario))
            if normalize_text(tipo) == "concorrente":
                competitor_label = f"{marketplace} ({grupo_produto})" if grupo_produto else marketplace
                alerts = evaluate_competitor_alerts(
                    user_notif_cfg=user_notif_cfg,
                    competitor_name=competitor_label,
                    product_title=scraped["titulo"],
                    current_price=scraped["preco"],
                    current_stock=scraped["estoque_atual"],
                    vendas_na_hora=vendas_na_hora,
                    current_full=scraped["full"],
                    current_catalog=scraped["catalogo"],
                    previous_reading=previous_reading,
                    prev_stock_key="Estoque_Atual",
                )
                if alerts:
                    notification_rows_to_append.extend(
                        dispatch_alerts_to_telegram_and_rows(
                            usuario=usuario,
                            data_hora_br=data_hora_br,
                            alerts=alerts,
                            user_notif_cfg=user_notif_cfg,
                            telegram_bot_token=telegram_bot_token,
                            preco_atual=scraped.get("preco"),
                            estoque_atual=scraped.get("estoque_atual"),
                            url_produto=url,
                        )
                    )
            elif (
                user_notif_cfg is not None
                and _is_flag_sim(user_notif_cfg.get("Ativo_Geral"))
                and _is_flag_sim(user_notif_cfg.get("Alerta_Estoque_Baixo"))
                and previous_reading is not None
            ):
                est_ant_meu = parse_int(previous_reading.get("Estoque_Atual"), -1)
                est_atual_meu = max(0, parse_int(scraped.get("estoque_atual"), 0))
                lim_est_meu = max(0, parse_int(user_notif_cfg.get("Limite_Estoque"), 5))
                own_alerts: List[Dict[str, str]] = []
                if est_ant_meu > 0 and est_atual_meu == 0:
                    own_alerts.append(
                        {
                            "tipo_alerta": "Estoque Zerado",
                            "concorrente": f"Minha Loja ({marketplace})",
                            "produto": scraped["titulo"],
                            "mensagem": (
                                f"SEU anúncio ZEROU o estoque (de {est_ant_meu} un. para 0 un.). "
                                "Reponha imediatamente para não perder relevância."
                            ),
                        }
                    )
                elif est_ant_meu > lim_est_meu and 0 < est_atual_meu <= lim_est_meu:
                    own_alerts.append(
                        {
                            "tipo_alerta": "Estoque Baixo",
                            "concorrente": f"Minha Loja ({marketplace})",
                            "produto": scraped["titulo"],
                            "mensagem": (
                                f"SEU estoque entrou em nível crítico: {est_atual_meu} un. "
                                f"(limite configurado: {lim_est_meu} un.)."
                            ),
                        }
                    )
                if own_alerts:
                    notification_rows_to_append.extend(
                        dispatch_alerts_to_telegram_and_rows(
                            usuario=usuario,
                            data_hora_br=data_hora_br,
                            alerts=own_alerts,
                            user_notif_cfg=user_notif_cfg,
                            telegram_bot_token=telegram_bot_token,
                            preco_atual=scraped.get("preco"),
                            estoque_atual=scraped.get("estoque_atual"),
                            url_produto=url,
                        )
                    )

            logger.info(
                "OK -> Título: '%s' | Preço: R$ %.2f | Estoque: %d | Vendas/h: %d | "
                "Fat/h: R$ %.2f | Lucro/h: R$ %.2f | Full: %s | Catálogo: %s | Nota: %.2f",
                scraped["titulo"][:50],
                scraped["preco"],
                scraped["estoque_atual"],
                vendas_na_hora,
                faturamento_hora,
                lucro_liquido_hora,
                scraped["full"],
                scraped["catalogo"],
                scraped["nota"],
            )

            if idx < len(config_records):
                time.sleep(random.uniform(1.0, 2.2))

        if rows_to_append:
            try:
                ws_historico.append_rows(rows_to_append, value_input_option="RAW")
                logger.info(
                    "Gravadas %d novas linhas em '%s' com sucesso.",
                    len(rows_to_append),
                    TAB_HISTORICO_HORA,
                )
            except Exception as exc:
                logger.error(
                    "Erro ao gravar linhas em '%s': %s", TAB_HISTORICO_HORA, exc
                )
                return 1
        else:
            logger.warning("Nenhuma leitura válida coletada nesta execução.")

    # Executa varredura recorrente do Raio-X de Lojas
    xray_status = run_store_xray_monitor(
        spreadsheet=spreadsheet,
        session=session,
        notif_config_index=notif_config_index,
        telegram_bot_token=telegram_bot_token,
        notification_rows_out=notification_rows_to_append,
    )

    # Executa varredura real hora a hora de mercado por Grupo_Produto (Varredura_Mercado)
    sweep_status = run_market_sweep_monitor(
        spreadsheet=spreadsheet,
        session=session,
        config_records=config_records,
    )

    # Salva snapshot executivo datado na aba Historico_Resumo por usuário
    summary_status = append_executive_summary_snapshots(
        spreadsheet=spreadsheet,
        config_records=config_records,
    )

    if notification_rows_to_append and ws_notif_hist is not None:
        try:
            ws_notif_hist.append_rows(
                notification_rows_to_append, value_input_option="RAW"
            )
            logger.info(
                "Gravadas %d notificações em '%s'.",
                len(notification_rows_to_append),
                TAB_HISTORICO_NOTIFICACOES,
            )
        except Exception as exc:
            logger.error(
                "Erro ao gravar notificações em '%s': %s",
                TAB_HISTORICO_NOTIFICACOES,
                exc,
            )

    if xray_status != 0:
        return xray_status
    if sweep_status != 0:
        return sweep_status
    return summary_status


# ==============================================================================
# VARREDURA REAL DE MERCADO (.com.br) & RESUMO EXECUTIVO (Historico_Resumo)
# ==============================================================================


def _tokens_match_group(termo: str, title: str) -> bool:
    """Verifica aderência mínima dos tokens numéricos/textuais do Grupo_Produto no título."""
    norm_q = normalize_text(termo)
    norm_t = normalize_text(title)
    if not norm_q or not norm_t:
        return False
    q_tokens = [
        tok
        for tok in re.findall(r"[a-z0-9]+", norm_q)
        if len(tok) >= 2 and tok not in {"de", "da", "do", "para", "com", "em", "kit"}
    ]
    if not q_tokens:
        return True
    matched = sum(1 for tok in q_tokens if tok in norm_t)
    required = max(1, int(len(q_tokens) * 0.6 + 0.999))
    return matched >= required


def scan_brazil_market_for_term(
    session: requests.Session,
    termo: str,
    marketplace: str = "Mercado Livre",
    max_items: int = 35,
) -> List[Dict[str, Any]]:
    """
    Executa busca real pública nos marketplaces brasileiros (.com.br / sites/MLB)
    para um Termo_ou_Grupo monitorado, respeitando BRAZIL_HTTP_HEADERS.
    """
    clean_term = (termo or "").strip()
    if len(clean_term) < 2:
        return []

    mkt_norm = normalize_text(marketplace)
    items: List[Dict[str, Any]] = []
    seen_urls: set[str] = set()
    session.headers.update(BRAZIL_HTTP_HEADERS)

    # 1. Mercado Livre Brasil (somente HTML público .com.br, sem api.mercadolibre.com)
    if not mkt_norm or "mercado" in mkt_norm or mkt_norm == "todos":
        slug = re.sub(r"\s+", "-", clean_term.lower())
        ml_web = f"https://lista.mercadolivre.com.br/{requests.utils.quote(slug)}"
        if is_allowed_brazil_marketplace_url(ml_web):
            html_str, final_url = fetch_html_resilient(session, ml_web)
            if html_str and is_allowed_brazil_marketplace_url(final_url):
                scraped_ml, _ = _scrape_ml_storefront_html(
                    html_str, final_url, max_items=max_items
                )
                for s_it in scraped_ml:
                    u = str(s_it.get("url_produto", "")).strip()
                    p = round(parse_number(s_it.get("preco"), 0.0), 2)
                    if (
                        not u
                        or p <= 0
                        or not is_allowed_brazil_marketplace_url(u)
                        or u in seen_urls
                    ):
                        continue
                    seen_urls.add(u)
                    items.append(
                        {
                            "titulo": str(s_it.get("titulo", "")).strip(),
                            "loja": "Mercado Livre Brasil",
                            "marketplace": "Mercado Livre",
                            "preco": p,
                            "catalogo": _is_flag_sim(s_it.get("catalogo")),
                            "full": _is_flag_sim(s_it.get("full")),
                            "vendas_est": parse_int(s_it.get("sold_quantity"), 0),
                            "url": u,
                            "qtd_fotos": max(1, parse_int(s_it.get("qtd_fotos"), 1)),
                        }
                    )

    # 2. Magalu Brasil (magazineluiza.com.br) quando selecionado
    if "magalu" in mkt_norm or "magazine" in mkt_norm:
        magalu_url = f"https://www.magazineluiza.com.br/busca/{requests.utils.quote(clean_term)}/"
        if is_allowed_brazil_marketplace_url(magalu_url):
            html_str, final_url = fetch_html_resilient(session, magalu_url)
            if html_str and is_allowed_brazil_marketplace_url(final_url):
                scraped_mg, _ = _scrape_generic_storefront(
                    html_str, final_url, max_items=max_items
                )
                for g_it in scraped_mg:
                    u = str(g_it.get("url_produto", "")).strip()
                    p = round(parse_number(g_it.get("preco"), 0.0), 2)
                    if (
                        not u
                        or p <= 0
                        or not is_allowed_brazil_marketplace_url(u)
                        or u in seen_urls
                    ):
                        continue
                    seen_urls.add(u)
                    items.append(
                        {
                            "titulo": str(g_it.get("titulo", "")).strip(),
                            "loja": "Magalu Brasil",
                            "marketplace": "Magalu",
                            "preco": p,
                            "catalogo": _is_flag_sim(g_it.get("catalogo")),
                            "full": _is_flag_sim(g_it.get("full")),
                            "vendas_est": parse_int(g_it.get("sold_quantity"), 0),
                            "url": u,
                            "qtd_fotos": max(1, parse_int(g_it.get("qtd_fotos"), 1)),
                        }
                    )

    # 3. Fallback Gemini Search Grounding (.com.br) quando scraping público retornar < 8 itens
    if len(items) < 8 and os.environ.get("GEMINI_API_KEY", "").strip():
        site_filter = "site:mercadolivre.com.br OR site:shopee.com.br OR site:magazineluiza.com.br"
        if "shopee" in mkt_norm:
            site_filter = "site:shopee.com.br"
        elif "magalu" in mkt_norm or "magazine" in mkt_norm:
            site_filter = "site:magazineluiza.com.br"
        elif "mercado" in mkt_norm:
            site_filter = "site:mercadolivre.com.br"

        ai_prompt = (
            f"Pesquise EXCLUSIVAMENTE no Brasil ({site_filter}) até 20 anúncios reais para '{clean_term}' em Reais (BRL). "
            "Retorne APENAS um array JSON válido com objetos contendo: "
            '{"titulo": "...", "loja": "...", "marketplace": "Mercado Livre"|"Shopee"|"Magalu", '
            '"preco": 99.90, "catalogo": false, "full": true, "vendas_est": 120, "url": "https://... (.com.br)", "qtd_fotos": 6}'
        )
        raw_ai = generate_gemini_content_with_cascade(
            ai_prompt,
            use_google_search=True,
            system_instruction="Responda exclusivamente em português do Brasil (pt-BR), moeda BRL (R$) e domínios .com.br.",
        )
        for g_entry in _extract_json_array_from_text(raw_ai):
            u = str(g_entry.get("url", "")).strip()
            t = str(g_entry.get("titulo", "")).strip()
            p = round(parse_number(g_entry.get("preco"), 0.0), 2)
            if not u or not t or p <= 0 or not is_allowed_brazil_marketplace_url(u) or u in seen_urls:
                continue
            seen_urls.add(u)
            items.append(
                {
                    "titulo": t,
                    "loja": str(g_entry.get("loja") or "Loja Brasil").strip(),
                    "marketplace": str(g_entry.get("marketplace") or marketplace or "Mercado Livre").strip(),
                    "preco": p,
                    "catalogo": bool(g_entry.get("catalogo")),
                    "full": bool(g_entry.get("full")),
                    "vendas_est": max(0, parse_int(g_entry.get("vendas_est"), 0)),
                    "url": u,
                    "qtd_fotos": max(1, parse_int(g_entry.get("qtd_fotos"), 1)),
                }
            )

    strict = [it for it in items if _tokens_match_group(clean_term, it["titulo"])]
    return (strict if strict else items)[:max_items]


def _format_band_stores_cell(stores: List[str]) -> str:
    if not stores:
        return "0 lojas"
    preview = ", ".join(stores[:5])
    extra = f" (+{len(stores) - 5})" if len(stores) > 5 else ""
    return f"{len(stores)} loja(s): {preview}{extra}"


def build_market_sweep_row(
    usuario: str,
    data_hora_br: str,
    termo: str,
    marketplace: str,
    market_items: List[Dict[str, Any]],
    store_catalog_items: List[Dict[str, Any]],
) -> List[Any]:
    """Calcula estatísticas exatas da linha para a aba Varredura_Mercado."""
    valid_items = [
        it for it in market_items if parse_number(it.get("preco"), 0.0) > 0
    ]
    prices = sorted(round(parse_number(it.get("preco"), 0.0), 2) for it in valid_items)
    preco_min = round(prices[0], 2) if prices else 0.0
    preco_max = round(prices[-1], 2) if prices else 0.0
    preco_med = round(sum(prices) / len(prices), 2) if prices else 0.0
    preco_mediano = prices[len(prices) // 2] if prices else 0.0

    total_analisados = len(market_items)
    vendas_estimadas_total = sum(
        max(0, parse_int(it.get("vendas_est"), 0)) for it in market_items
    )

    unique_stores: List[str] = []
    catalog_stores: List[str] = []
    seen_stores: set[str] = set()
    seen_cat_stores: set[str] = set()

    for it in market_items:
        loja_nome = str(it.get("loja", "")).strip() or f"{marketplace or 'Mercado Livre'} Brasil"
        if loja_nome not in seen_stores:
            seen_stores.add(loja_nome)
            unique_stores.append(loja_nome)
        if bool(it.get("catalogo")) and loja_nome not in seen_cat_stores:
            seen_cat_stores.add(loja_nome)
            catalog_stores.append(loja_nome)

    qtd_catalogo = len(catalog_stores)
    total_lojas_unicas = len(unique_stores)
    pct_catalogo = (
        round((qtd_catalogo / total_lojas_unicas) * 100.0, 1)
        if total_lojas_unicas > 0
        else 0.0
    )

    # Faixas Mínimo / Médio / Máximo com contagem e nomes das lojas
    spread = max(0.0, preco_max - preco_min)
    cut_low = round(preco_min + spread * 0.33, 2)
    cut_high = round(preco_min + spread * 0.67, 2)

    min_stores: List[str] = []
    med_stores: List[str] = []
    max_stores: List[str] = []
    for it in valid_items:
        p = round(parse_number(it.get("preco"), 0.0), 2)
        loja_nome = str(it.get("loja", "")).strip() or f"{marketplace or 'Mercado Livre'} Brasil"
        if spread < 0.01:
            if loja_nome not in med_stores:
                med_stores.append(loja_nome)
        elif p <= cut_low:
            if loja_nome not in min_stores:
                min_stores.append(loja_nome)
        elif p >= cut_high:
            if loja_nome not in max_stores:
                max_stores.append(loja_nome)
        else:
            if loja_nome not in med_stores:
                med_stores.append(loja_nome)

    # Fallback para lojas do catálogo local se varredura externa não trouxer lojas suficientes
    if not valid_items and store_catalog_items:
        for s in store_catalog_items:
            if _tokens_match_group(termo, str(s.get("Titulo", ""))):
                loja_nome = str(s.get("Nome_Loja", "")).strip() or "Loja Catálogo"
                if loja_nome not in med_stores:
                    med_stores.append(loja_nome)

    # Melhor Concorrente cruzando Precificação + Relevância + Escala
    max_sales = max(
        [max(0, parse_int(i.get("vendas_est"), 0)) for i in market_items] + [1]
    )
    champion_obj: Dict[str, Any] = {}
    best_cross_score = -1.0
    for it in market_items:
        p = parse_number(it.get("preco"), 0.0)
        precificacao_score = 60
        if preco_mediano > 0 and p > 0:
            ratio = p / preco_mediano
            if ratio <= 0.92:
                precificacao_score = 96
            elif ratio <= 1.0:
                precificacao_score = 90
            elif ratio <= 1.08:
                precificacao_score = 76
            elif ratio <= 1.2:
                precificacao_score = 58
            else:
                precificacao_score = 35
        nota_val = parse_number(it.get("nota"), 4.6)
        rating_part = (nota_val / 5.0) * 45.0 if nota_val > 0 else 22.0
        cat_part = 30.0 if it.get("catalogo") else 8.0
        full_part = 25.0 if it.get("full") else 5.0
        relevancia_score = min(100, round(rating_part + cat_part + full_part))
        vol = max(0, parse_int(it.get("vendas_est"), 0))
        escala_score = (
            min(100, round((math.log10(vol + 1) / math.log10(max_sales + 1)) * 100))
            if vol > 0
            else 15
        )
        score_cruzado = round(
            precificacao_score * 0.34 + relevancia_score * 0.36 + escala_score * 0.30,
            1,
        )
        if score_cruzado > best_cross_score:
            best_cross_score = score_cruzado
            champion_obj = {
                "titulo": it.get("titulo", ""),
                "vendedor": it.get("loja", "") or f"{marketplace or 'Mercado Livre'} Brasil",
                "loja": it.get("loja", "") or f"{marketplace or 'Mercado Livre'} Brasil",
                "marketplace": it.get("marketplace", marketplace),
                "preco": round(p, 2),
                "vendas_est": vol,
                "catalogo": bool(it.get("catalogo")),
                "full": bool(it.get("full")),
                "url": it.get("url", ""),
                "precificacaoScore": precificacao_score,
                "relevanciaScore": relevancia_score,
                "escalaScore": escala_score,
                "scoreCruzado": score_cruzado,
            }

    payload_json = {
        "vendasEstimadasTotal": vendas_estimadas_total,
        "totalLojasUnicas": total_lojas_unicas,
        "lojasNoCatalogo": catalog_stores[:20],
        "melhorConcorrente": champion_obj,
        "faixasPreco": [
            {"faixaId": "minimo", "qtdLojas": len(min_stores), "lojas": min_stores[:20]},
            {"faixaId": "medio", "qtdLojas": len(med_stores), "lojas": med_stores[:20]},
            {"faixaId": "maximo", "qtdLojas": len(max_stores), "lojas": max_stores[:20]},
        ],
    }

    return [
        usuario,
        data_hora_br,
        termo,
        marketplace or "Mercado Livre",
        preco_min,
        preco_med,
        preco_max,
        total_analisados,
        qtd_catalogo,
        pct_catalogo,
        _format_band_stores_cell(min_stores),
        _format_band_stores_cell(med_stores),
        _format_band_stores_cell(max_stores),
        json.dumps(payload_json, ensure_ascii=False),
    ]


def run_market_sweep_monitor(
    spreadsheet: gspread.Spreadsheet,
    session: requests.Session,
    config_records: List[Dict[str, Any]],
) -> int:
    """
    Lê Grupo_Produto da Configuracao e Lojas_Monitoradas/Catalogo_Lojas, realiza varredura
    real do mercado brasileiro (.com.br) e grava em Varredura_Mercado.
    """
    ws_sweep = get_or_create_worksheet(
        spreadsheet, TAB_VARREDURA_MERCADO, HEADERS_VARREDURA_MERCADO
    )
    if ws_sweep is None:
        logger.error("Não foi possível acessar a aba '%s'.", TAB_VARREDURA_MERCADO)
        return 1

    ws_catalogo = get_or_create_worksheet(
        spreadsheet, TAB_CATALOGO_LOJAS, HEADERS_CATALOGO_LOJAS
    )
    catalogo_records = read_sheet_records(ws_catalogo) if ws_catalogo else []

    seen_groups: set[Tuple[str, str, str]] = set()
    rows_to_append: List[List[Any]] = []
    data_hora_br, _ = format_timestamps_brasilia()

    for cfg in config_records:
        usuario = str(cfg.get("Usuario", "")).strip()
        grupo = str(cfg.get("Grupo_Produto", "")).strip()
        marketplace = str(cfg.get("Marketplace", "")).strip() or "Mercado Livre"
        if not usuario or not grupo:
            continue

        key = (normalize_text(usuario), normalize_text(grupo), normalize_text(marketplace))
        if key in seen_groups:
            continue
        seen_groups.add(key)

        user_store_items = [
            r
            for r in catalogo_records
            if normalize_text(r.get("Usuario")) == normalize_text(usuario)
        ]

        market_items = scan_brazil_market_for_term(session, grupo, marketplace)
        rows_to_append.append(
            build_market_sweep_row(
                usuario=usuario,
                data_hora_br=data_hora_br,
                termo=grupo,
                marketplace=marketplace,
                market_items=market_items,
                store_catalog_items=user_store_items,
            )
        )
        time.sleep(random.uniform(0.6, 1.2))

    if rows_to_append:
        try:
            ws_sweep.append_rows(rows_to_append, value_input_option="RAW")
            logger.info(
                "Gravadas %d linhas na aba '%s'.",
                len(rows_to_append),
                TAB_VARREDURA_MERCADO,
            )
        except Exception as exc:
            logger.error("Erro ao gravar em '%s': %s", TAB_VARREDURA_MERCADO, exc)
            return 1
    return 0


def compute_executive_summary_snapshot(
    usuario: str,
    data_hora_br: str,
    user_history_rows: List[Dict[str, Any]],
    user_catalog_rows: List[Dict[str, Any]],
) -> List[Any]:
    """Calcula a linha consolidada do Resumo Executivo para Historico_Resumo."""
    today_prefix = data_hora_br[:10]
    today_rows = [
        r for r in user_history_rows if str(r.get("Data_Hora", "")).startswith(today_prefix)
    ]
    ref_rows = today_rows if today_rows else user_history_rows

    meus_rows = [
        r for r in ref_rows if normalize_text(r.get("Tipo")) == "meu anuncio"
    ]
    conc_rows = [
        r for r in ref_rows if normalize_text(r.get("Tipo")) != "meu anuncio"
    ]

    total_vendas_hoje = sum(max(0, parse_int(r.get("Vendas_na_Hora"), 0)) for r in meus_rows)
    faturamento_hoje = round(
        sum(max(0.0, parse_number(r.get("Faturamento_Hora"), 0.0)) for r in meus_rows),
        2,
    )

    # Consolida último estado por Grupo_Produto dos anúncios do usuário
    latest_by_group: Dict[str, Dict[str, Any]] = {}
    sales_by_group: Dict[str, int] = {}
    profit_by_group: Dict[str, float] = {}
    for r in sorted(meus_rows, key=lambda x: str(x.get("Data_Hora", ""))):
        grp = str(r.get("Grupo_Produto", "")).strip() or str(r.get("Titulo", "")).strip()
        if not grp:
            continue
        latest_by_group[grp] = r
        sales_by_group[grp] = sales_by_group.get(grp, 0) + max(
            0, parse_int(r.get("Vendas_na_Hora"), 0)
        )
        profit_by_group[grp] = profit_by_group.get(grp, 0.0) + parse_number(
            r.get("Lucro_Liquido_Hora"), 0.0
        )

    conc_avg_by_group: Dict[str, float] = {}
    conc_prices_acc: Dict[str, List[float]] = {}
    for r in conc_rows:
        grp = str(r.get("Grupo_Produto", "")).strip()
        p = parse_number(r.get("Preco"), 0.0)
        if grp and p > 0:
            conc_prices_acc.setdefault(grp, []).append(p)
    for grp, plist in conc_prices_acc.items():
        conc_avg_by_group[grp] = sum(plist) / len(plist)

    qtd_conformes = 0
    qtd_para_melhorar = 0
    best_title = "Sem anúncio ativo"
    best_score = -1.0

    for grp, row in latest_by_group.items():
        is_cat = _is_flag_sim(row.get("Catalogo"))
        is_full = _is_flag_sim(row.get("Full"))
        preco = parse_number(row.get("Preco"), 0.0)
        vendas_g = sales_by_group.get(grp, 0)
        lucro_g = profit_by_group.get(grp, 0.0)
        avg_c = conc_avg_by_group.get(grp, 0.0)
        price_ok = avg_c <= 0 or preco <= avg_c

        if is_cat and is_full and price_ok and vendas_g > 0:
            qtd_conformes += 1
        else:
            qtd_para_melhorar += 1

        score = (
            vendas_g * 4.0
            + max(0.0, lucro_g) * 0.25
            + (25.0 if is_cat else 0.0)
            + (15.0 if is_full else 0.0)
        )
        if score > best_score:
            best_score = score
            best_title = str(row.get("Titulo", "")).strip() or grp

    top_conc = "Nenhum concorrente"
    top_conc_rev = -1.0
    store_revs: Dict[str, float] = {}
    for r in user_catalog_rows:
        if normalize_text(r.get("Tipo")) != "concorrente":
            continue
        loja = str(r.get("Nome_Loja", "")).strip() or "Concorrente"
        rev = parse_number(r.get("Preco"), 0.0) * max(
            0, parse_int(r.get("Vendas_Periodo"), 0)
        )
        store_revs[loja] = store_revs.get(loja, 0.0) + rev
    for loja, rev in store_revs.items():
        if rev > top_conc_rev:
            top_conc_rev = rev
            top_conc = loja

    details_json = json.dumps(
        {
            "anunciosAtivos": len(latest_by_group),
            "lucroLiquidoHoje": round(sum(profit_by_group.values()), 2),
        },
        ensure_ascii=False,
    )

    return [
        usuario,
        data_hora_br,
        total_vendas_hoje,
        faturamento_hoje,
        best_title,
        qtd_conformes,
        qtd_para_melhorar,
        top_conc,
        details_json,
    ]


def append_executive_summary_snapshots(
    spreadsheet: gspread.Spreadsheet,
    config_records: List[Dict[str, Any]],
) -> int:
    """Grava snapshot executivo datado na aba Historico_Resumo para cada usuário ativo."""
    ws_resumo = get_or_create_worksheet(
        spreadsheet, TAB_HISTORICO_RESUMO, HEADERS_HISTORICO_RESUMO
    )
    ws_historico = get_or_create_worksheet(
        spreadsheet, TAB_HISTORICO_HORA, HEADERS_HISTORICO_HORA
    )
    ws_catalogo = get_or_create_worksheet(
        spreadsheet, TAB_CATALOGO_LOJAS, HEADERS_CATALOGO_LOJAS
    )
    if ws_resumo is None or ws_historico is None:
        return 1

    historico_records = read_sheet_records(ws_historico)
    catalogo_records = read_sheet_records(ws_catalogo) if ws_catalogo else []

    usuarios: List[str] = []
    seen_u: set[str] = set()
    for cfg in config_records:
        u = str(cfg.get("Usuario", "")).strip()
        if u and normalize_text(u) not in seen_u:
            seen_u.add(normalize_text(u))
            usuarios.append(u)

    if not usuarios:
        return 0

    data_hora_br, _ = format_timestamps_brasilia()
    rows_to_append: List[List[Any]] = []
    for usuario in usuarios:
        u_norm = normalize_text(usuario)
        u_hist = [r for r in historico_records if normalize_text(r.get("Usuario")) == u_norm]
        u_cat = [r for r in catalogo_records if normalize_text(r.get("Usuario")) == u_norm]
        rows_to_append.append(
            compute_executive_summary_snapshot(
                usuario=usuario,
                data_hora_br=data_hora_br,
                user_history_rows=u_hist,
                user_catalog_rows=u_cat,
            )
        )

    try:
        ws_resumo.append_rows(rows_to_append, value_input_option="RAW")
        logger.info(
            "Gravados %d snapshots executivos em '%s'.",
            len(rows_to_append),
            TAB_HISTORICO_RESUMO,
        )
    except Exception as exc:
        logger.error("Erro ao gravar em '%s': %s", TAB_HISTORICO_RESUMO, exc)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(run_monitor())
