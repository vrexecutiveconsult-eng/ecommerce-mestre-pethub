import base64
import html as html_lib
import ipaddress
import json
import math
import os
import re
import socket
import time
import unicodedata
from collections import Counter
from datetime import datetime
from difflib import SequenceMatcher
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote_plus, urlparse

import gspread
import pandas as pd
import plotly.graph_objects as go
import pytz
import requests
import streamlit as st
from bs4 import BeautifulSoup
from fpdf import FPDF
from google import genai
from google.genai import types
from google.oauth2.service_account import Credentials

# ==============================================================================
# CONFIGURAÇÕES GLOBAIS E CONSTANTES
# ==============================================================================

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

HEADERS_USUARIOS = ["Usuario", "Senha", "Nome_Exibicao"]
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
HEADERS_ANUNCIOS_SALVOS = [
    "Usuario",
    "Data",
    "Produto",
    "Titulo_Escolhido",
    "Descricao_Pronta",
    "Nota_Comparacao",
    "Pontuacao_SEO_Qualidade",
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

PLATAFORMAS_2026 = [
    "Mercado Livre Clássico (12%)",
    "Mercado Livre Premium (17%)",
    "Shopee CNPJ",
    "Shopee CPF",
    "Magalu",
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

BRAZIL_AI_SYSTEM_INSTRUCTION = (
    "Pesquise e considere EXCLUSIVAMENTE o mercado brasileiro "
    "(Brasil, idioma pt-BR, moeda BRL R$, marketplaces Mercado Livre Brasil, "
    "Shopee Brasil e Magalu Brasil). Ignore totalmente resultados de outros países."
)


def is_allowed_brazil_marketplace_url(url: str) -> bool:
    """
    Bloqueia qualquer consulta fora dos domínios brasileiros permitidos:
    - mercadolivre.com.br (e subdomínios)
    - shopee.com.br (e subdomínios)
    - magazineluiza.com.br (e subdomínios)
    - endpoint público MLB (https://api.mercadolibre.com/sites/MLB...)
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
# ESTILO EXECUTIVO DARK MODE PREMIUM (GLASSMORPHISM)
# ==============================================================================


def inject_executive_css() -> None:
    """Injeta CSS Dark Mode Premium com Glassmorphism e tipografia limpa."""
    st.markdown(
        """
        <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

        html, body, [class*="css"] {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            color: #E2E8F0;
        }

        .stApp {
            background: radial-gradient(circle at 12% 10%, rgba(56, 189, 248, 0.08) 0%, transparent 38%),
                        radial-gradient(circle at 88% 18%, rgba(16, 185, 129, 0.07) 0%, transparent 35%),
                        #0B0F19;
            background-color: #0B0F19;
        }

        section[data-testid="stSidebar"] {
            background: linear-gradient(180deg, #0F172A 0%, #0B0F19 100%);
            border-right: 1px solid #1E293B;
        }

        header[data-testid="stHeader"] {
            background-color: rgba(11, 15, 25, 0.75);
            backdrop-filter: blur(10px);
        }

        .block-container {
            padding-top: 1.8rem;
            padding-bottom: 3rem;
            max-width: 1400px;
        }

        /* Cartões Glassmorphism */
        .glass-card {
            background: rgba(30, 41, 59, 0.50);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid #334155;
            border-radius: 16px;
            padding: 1.25rem 1.4rem;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.05);
            transition: transform 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;
        }

        .glass-card:hover {
            transform: translateY(-2px);
            border-color: rgba(56, 189, 248, 0.55);
            box-shadow: 0 14px 36px rgba(14, 165, 233, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.08);
        }

        .kpi-label {
            font-size: 0.78rem;
            font-weight: 600;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            color: #94A3B8;
            margin-bottom: 0.4rem;
        }

        .kpi-value {
            font-size: 1.85rem;
            font-weight: 800;
            color: #F8FAFC;
            line-height: 1.15;
            margin-bottom: 0.35rem;
        }

        .kpi-sub {
            font-size: 0.82rem;
            color: #CBD5E1;
        }

        .hero-header {
            background: rgba(30, 41, 59, 0.50);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid #334155;
            border-radius: 18px;
            padding: 1.35rem 1.65rem;
            margin-bottom: 1.4rem;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
        }

        .hero-title {
            font-size: 1.55rem;
            font-weight: 800;
            color: #F8FAFC;
            margin: 0;
            letter-spacing: -0.02em;
        }

        .hero-subtitle {
            font-size: 0.92rem;
            color: #94A3B8;
            margin-top: 0.35rem;
            margin-bottom: 0;
        }

        /* Badges de Alerta e Status */
        .badge {
            display: inline-block;
            padding: 0.24rem 0.62rem;
            border-radius: 999px;
            font-size: 0.75rem;
            font-weight: 600;
            letter-spacing: 0.01em;
            border: 1px solid transparent;
            white-space: nowrap;
        }

        .badge-success {
            background: rgba(16, 185, 129, 0.16);
            color: #34D399;
            border-color: rgba(16, 185, 129, 0.35);
        }

        .badge-warning {
            background: rgba(245, 158, 11, 0.16);
            color: #FBBF24;
            border-color: rgba(245, 158, 11, 0.35);
        }

        .badge-danger {
            background: rgba(239, 68, 68, 0.16);
            color: #F87171;
            border-color: rgba(239, 68, 68, 0.35);
        }

        .badge-info {
            background: rgba(56, 189, 248, 0.16);
            color: #38BDF8;
            border-color: rgba(56, 189, 248, 0.35);
        }

        .badge-neutral {
            background: rgba(148, 163, 184, 0.14);
            color: #CBD5E1;
            border-color: rgba(148, 163, 184, 0.25);
        }

        /* Tabela Comparativa Estilizada */
        .exec-table-wrap {
            background: rgba(30, 41, 59, 0.50);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid #334155;
            border-radius: 16px;
            padding: 0.5rem;
            overflow-x: auto;
        }

        table.exec-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.87rem;
        }

        table.exec-table th {
            text-align: left;
            padding: 0.85rem 0.9rem;
            color: #94A3B8;
            font-weight: 700;
            font-size: 0.76rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            border-bottom: 1px solid #334155;
        }

        table.exec-table td {
            padding: 0.88rem 0.9rem;
            border-bottom: 1px solid rgba(51, 65, 85, 0.55);
            color: #E2E8F0;
            vertical-align: middle;
        }

        table.exec-table tr:last-child td {
            border-bottom: none;
        }

        table.exec-table tr:hover td {
            background: rgba(51, 65, 85, 0.28);
        }

        /* Tela de Login */
        .login-box {
            background: rgba(30, 41, 59, 0.55);
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            border: 1px solid #334155;
            border-radius: 20px;
            padding: 2rem 2.2rem 1.6rem 2.2rem;
            box-shadow: 0 24px 55px rgba(0, 0, 0, 0.45);
        }

        /* Inputs e Botões */
        .stTextInput > div > div > input,
        .stNumberInput > div > div > input,
        .stSelectbox > div > div > div {
            background-color: rgba(15, 23, 42, 0.85) !important;
            border: 1px solid #334155 !important;
            color: #F8FAFC !important;
            border-radius: 10px !important;
        }

        div[data-testid="stExpander"] {
            background: rgba(30, 41, 59, 0.42);
            border: 1px solid #334155;
            border-radius: 14px;
        }

        .stButton > button, .stDownloadButton > button {
            border-radius: 10px;
            font-weight: 600;
            border: 1px solid #334155;
            transition: all 0.2s ease;
        }

        .stButton > button[kind="primary"] {
            background: linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%);
            border: none;
            color: #FFFFFF;
        }

        .stButton > button[kind="primary"]:hover {
            box-shadow: 0 6px 20px rgba(14, 165, 233, 0.35);
            transform: translateY(-1px);
        }

        /* Aba 8: Ranking Geral & Batalha */
        .ranking-card {
            background: rgba(30, 41, 59, 0.50);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid #334155;
            border-radius: 16px;
            padding: 1rem 1.25rem;
            margin-bottom: 0.45rem;
            box-shadow: 0 10px 26px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.05);
            transition: transform 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;
        }

        .ranking-card:hover {
            border-color: rgba(56, 189, 248, 0.55);
            box-shadow: 0 14px 32px rgba(14, 165, 233, 0.14);
        }

        .rank-medal {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-width: 44px;
            height: 44px;
            border-radius: 12px;
            font-weight: 800;
            font-size: 1rem;
            letter-spacing: -0.02em;
            border: 1px solid rgba(255, 255, 255, 0.12);
        }

        .rank-medal-1 {
            background: linear-gradient(135deg, rgba(250, 204, 21, 0.28), rgba(234, 179, 8, 0.12));
            color: #FDE047;
            border-color: rgba(250, 204, 21, 0.55);
        }

        .rank-medal-2 {
            background: linear-gradient(135deg, rgba(226, 232, 240, 0.24), rgba(148, 163, 184, 0.10));
            color: #F1F5F9;
            border-color: rgba(203, 213, 225, 0.50);
        }

        .rank-medal-3 {
            background: linear-gradient(135deg, rgba(251, 146, 60, 0.26), rgba(234, 88, 12, 0.12));
            color: #FDBA74;
            border-color: rgba(251, 146, 60, 0.50);
        }

        .rank-medal-n {
            background: rgba(56, 189, 248, 0.12);
            color: #38BDF8;
            border-color: rgba(56, 189, 248, 0.30);
        }

        /* Caixa Interativa de Similaridade com destaque :hover para ⚔️ Comparar */
        .match-compare-box {
            position: relative;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 0.65rem;
            background: rgba(15, 23, 42, 0.72);
            border: 1px solid rgba(56, 189, 248, 0.38);
            border-radius: 12px;
            padding: 0.55rem 0.85rem;
            margin-bottom: 0.45rem;
            overflow: hidden;
            cursor: pointer;
            transition: all 0.26s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .match-compare-box .match-score-pill {
            color: #E2E8F0;
            font-size: 0.80rem;
            font-weight: 600;
            transition: opacity 0.22s ease, transform 0.22s ease;
        }

        .match-compare-box .match-score-pill strong {
            color: #38BDF8;
            font-weight: 800;
        }

        .match-compare-box .match-hover-cta {
            display: inline-flex;
            align-items: center;
            gap: 0.3rem;
            padding: 0.22rem 0.62rem;
            border-radius: 999px;
            font-size: 0.75rem;
            font-weight: 700;
            color: #94A3B8;
            background: rgba(51, 65, 85, 0.45);
            border: 1px solid rgba(148, 163, 184, 0.28);
            transition: all 0.26s cubic-bezier(0.4, 0, 0.2, 1);
            white-space: nowrap;
        }

        .match-compare-box:hover {
            background: linear-gradient(135deg, rgba(14, 165, 233, 0.24), rgba(37, 99, 235, 0.24));
            border-color: #38BDF8;
            transform: translateY(-1px);
            box-shadow: 0 8px 22px rgba(14, 165, 233, 0.26);
        }

        .match-compare-box:hover .match-hover-cta {
            color: #FFFFFF;
            background: linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%);
            border-color: rgba(255, 255, 255, 0.45);
            transform: scale(1.06);
            box-shadow: 0 4px 14px rgba(14, 165, 233, 0.45);
        }

        /* Aba 9: Sistema de Notificações Inteligentes */
        .notif-unread-banner {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 0.75rem;
            background: linear-gradient(135deg, rgba(14, 165, 233, 0.14), rgba(30, 41, 59, 0.72));
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid rgba(56, 189, 248, 0.45);
            border-radius: 14px;
            padding: 0.7rem 1.15rem;
            margin-bottom: 1rem;
            box-shadow: 0 8px 24px rgba(14, 165, 233, 0.12);
        }

        .notif-card {
            background: rgba(30, 41, 59, 0.56);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid #334155;
            border-left-width: 4px;
            border-radius: 14px;
            padding: 1rem 1.15rem;
            margin-bottom: 0.75rem;
            box-shadow: 0 10px 24px rgba(0, 0, 0, 0.24);
            transition: transform 0.2s ease, border-color 0.2s ease;
        }

        .notif-card:hover {
            transform: translateY(-1px);
        }

        .notif-card-promo {
            border-left-color: #EF4444;
            background: linear-gradient(135deg, rgba(239, 68, 68, 0.11), rgba(30, 41, 59, 0.62));
        }

        .notif-card-stock {
            border-left-color: #10B981;
            background: linear-gradient(135deg, rgba(16, 185, 129, 0.11), rgba(30, 41, 59, 0.62));
        }

        .notif-card-peak {
            border-left-color: #38BDF8;
            background: linear-gradient(135deg, rgba(56, 189, 248, 0.11), rgba(30, 41, 59, 0.62));
        }

        .notif-card-logistics {
            border-left-color: #F59E0B;
            background: linear-gradient(135deg, rgba(245, 158, 11, 0.10), rgba(30, 41, 59, 0.62));
        }
        </style>
        """,
        unsafe_allow_html=True,
    )


# ==============================================================================
# UTILITÁRIOS DE FORMATAÇÃO E PARSING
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
    """Converte strings numéricas BR/US para float com segurança."""
    if value is None or isinstance(value, bool):
        return default
    if isinstance(value, (int, float)):
        return float(value)

    raw = str(value).strip()
    if not raw:
        return default

    cleaned = re.sub(r"[R$\s%]", "", raw, flags=re.IGNORECASE)
    cleaned = re.sub(r"[^\d.,\-]", "", cleaned)
    if not cleaned or cleaned in {"-", ".", ","}:
        return default

    if "," in cleaned and "." in cleaned:
        if cleaned.rfind(",") > cleaned.rfind("."):
            cleaned = cleaned.replace(".", "").replace(",", ".")
        else:
            cleaned = cleaned.replace(",", "")
    elif "," in cleaned:
        parts = cleaned.split(",")
        if len(parts) == 2 and len(parts[1]) <= 2:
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
    """Converte valor arbitrário para inteiro."""
    if value is None or isinstance(value, bool):
        return default
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(round(value))

    raw = str(value).strip()
    if not raw:
        return default
    match = re.search(r"-?\d+", raw.replace(".", ""))
    if not match:
        return default
    try:
        return int(match.group(0))
    except ValueError:
        return default


def format_brl(value: float) -> str:
    """Formata número float no padrão monetário brasileiro R$ 1.234,56."""
    formatted = f"{value:,.2f}"
    formatted = formatted.replace(",", "X").replace(".", ",").replace("X", ".")
    return f"R$ {formatted}"


def get_brasilia_now() -> datetime:
    """Retorna datetime atual no fuso de Brasília."""
    return datetime.now(BRASILIA_TZ)


def safe_latin1(text: Any) -> str:
    """Sanitiza texto para geração de PDF com fonte padrão fpdf2 sem erros de encoding."""
    if text is None:
        return ""
    return str(text).encode("latin-1", "replace").decode("latin-1")


# ==============================================================================
# CONEXÃO E OPERAÇÕES GOOGLE SHEETS (COM CACHE E TRY/EXCEPT)
# ==============================================================================


def _load_service_account_info() -> Dict[str, Any]:
    """Carrega credenciais via st.secrets['gcp_service_account'] ou GCP_SERVICE_ACCOUNT_JSON."""
    try:
        if "gcp_service_account" in st.secrets:
            secret_data = st.secrets["gcp_service_account"]
            if isinstance(secret_data, str):
                return json.loads(secret_data)
            return dict(secret_data)
    except Exception:
        pass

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
            raise ValueError(f"Erro ao ler GCP_SERVICE_ACCOUNT_JSON: {exc}") from exc

    raise RuntimeError(
        "Credenciais não encontradas em st.secrets['gcp_service_account'] "
        "nem em GCP_SERVICE_ACCOUNT_JSON."
    )


def _resolve_sheet_name() -> str:
    """Obtém o nome ou URL da planilha via st.secrets ou variável de ambiente."""
    try:
        if "SHEET_NAME" in st.secrets:
            val = str(st.secrets["SHEET_NAME"]).strip()
            if val:
                return val
    except Exception:
        pass

    env_name = os.environ.get("SHEET_NAME", "").strip()
    if env_name:
        return env_name

    raise RuntimeError("SHEET_NAME não configurado em st.secrets ou variável de ambiente.")


def get_gspread_spreadsheet() -> Optional[gspread.Spreadsheet]:
    """Abre conexão com a planilha Google Sheets com proteção contra exceções."""
    try:
        sa_info = _load_service_account_info()
        sheet_id = _resolve_sheet_name()
        credentials = Credentials.from_service_account_info(
            sa_info, scopes=GOOGLE_SHEETS_SCOPES
        )
        client = gspread.authorize(credentials)
        if sheet_id.startswith("https://"):
            return client.open_by_url(sheet_id)
        return client.open(sheet_id)
    except Exception as exc:
        st.error(f"Não foi possível conectar ao Google Sheets: {exc}")
        return None


def _get_or_create_tab(
    spreadsheet: gspread.Spreadsheet,
    tab_name: str,
    headers: List[str],
) -> Optional[gspread.Worksheet]:
    """Obtém aba existente ou cria com o cabeçalho oficial."""
    try:
        try:
            ws = spreadsheet.worksheet(tab_name)
        except gspread.WorksheetNotFound:
            ws = spreadsheet.add_worksheet(
                title=tab_name, rows=1000, cols=max(len(headers), 15)
            )
            ws.append_row(headers, value_input_option="RAW")
            return ws

        first_row = ws.row_values(1)
        if not first_row:
            ws.append_row(headers, value_input_option="RAW")
        else:
            existing_lower = {str(c).strip().lower() for c in first_row}
            missing = [h for h in headers if h.lower() not in existing_lower]
            if missing:
                new_headers = [str(c).strip() for c in first_row] + missing
                ws.update("1:1", [new_headers], value_input_option="RAW")
        return ws
    except Exception:
        return None


@st.cache_data(ttl=300, show_spinner=False)
def load_sheet_tab_cached(tab_name: str) -> List[Dict[str, Any]]:
    """Lê uma aba do Google Sheets com cache de 5 minutos (@st.cache_data(ttl=300))."""
    headers_map = {
        TAB_USUARIOS: HEADERS_USUARIOS,
        TAB_CONFIGURACAO: HEADERS_CONFIGURACAO,
        TAB_HISTORICO_HORA: HEADERS_HISTORICO_HORA,
        TAB_ANUNCIOS_SALVOS: HEADERS_ANUNCIOS_SALVOS,
        TAB_LOJAS_MONITORADAS: HEADERS_LOJAS_MONITORADAS,
        TAB_CATALOGO_LOJAS: HEADERS_CATALOGO_LOJAS,
        TAB_CONFIG_NOTIFICACOES: HEADERS_CONFIG_NOTIFICACOES,
        TAB_HISTORICO_NOTIFICACOES: HEADERS_HISTORICO_NOTIFICACOES,
        TAB_HISTORICO_RESUMO: HEADERS_HISTORICO_RESUMO,
        TAB_VARREDURA_MERCADO: HEADERS_VARREDURA_MERCADO,
    }
    try:
        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return []
        ws = _get_or_create_tab(
            spreadsheet, tab_name, headers_map.get(tab_name, [])
        )
        if ws is None:
            return []

        values = ws.get_all_values()
        if not values or len(values) < 2:
            return []

        headers = [str(h).strip() for h in values[0]]
        records: List[Dict[str, Any]] = []
        for sheet_row_idx, row in enumerate(values[1:], start=2):
            if not any(str(cell).strip() for cell in row):
                continue
            item: Dict[str, Any] = {"_sheet_row": sheet_row_idx}
            for idx, header in enumerate(headers):
                if not header:
                    continue
                item[header] = str(row[idx]).strip() if idx < len(row) else ""
            records.append(item)
        return records
    except Exception:
        return []


def append_config_row_to_sheets(row_data: List[Any]) -> Tuple[bool, str]:
    """Adiciona uma nova linha na aba Configuracao e limpa o cache."""
    try:
        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets."

        ws = _get_or_create_tab(spreadsheet, TAB_CONFIGURACAO, HEADERS_CONFIGURACAO)
        if ws is None:
            return False, "Não foi possível abrir a aba Configuracao."

        ws.append_row(row_data, value_input_option="RAW")
        st.cache_data.clear()
        return True, "Anúncio salvo com sucesso na aba Configuracao!"
    except Exception as exc:
        return False, f"Erro ao salvar na planilha: {exc}"


def update_config_row_in_sheets(
    usuario: str,
    row_number: Optional[int],
    orig_url: str,
    orig_grupo: str,
    row_data: List[Any],
    novo_preco: float = 0.0,
) -> Tuple[bool, str]:
    """Atualiza uma linha da aba Configuracao verificando propriedade do usuário."""
    try:
        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets."

        ws = _get_or_create_tab(spreadsheet, TAB_CONFIGURACAO, HEADERS_CONFIGURACAO)
        if ws is None:
            return False, "Não foi possível abrir a aba Configuracao."

        values = ws.get_all_values()
        if len(values) < 2:
            return False, "Aba Configuracao vazia."

        headers = [str(h).strip() for h in values[0]]
        idx_user = headers.index("Usuario") if "Usuario" in headers else 0
        idx_url = headers.index("URL") if "URL" in headers else 4
        idx_grupo = headers.index("Grupo_Produto") if "Grupo_Produto" in headers else 2
        user_norm = usuario.strip().lower()

        target_row: Optional[int] = None
        if row_number and 2 <= row_number <= len(values):
            cand = values[row_number - 1]
            cand_user = str(cand[idx_user]).strip().lower() if idx_user < len(cand) else ""
            if cand_user == user_norm:
                target_row = row_number

        if target_row is None:
            for r_idx, row in enumerate(values[1:], start=2):
                r_user = str(row[idx_user]).strip().lower() if idx_user < len(row) else ""
                r_url = str(row[idx_url]).strip().lower() if idx_url < len(row) else ""
                r_grp = str(row[idx_grupo]).strip().lower() if idx_grupo < len(row) else ""
                if (
                    r_user == user_norm
                    and r_url == orig_url.strip().lower()
                    and r_grp == orig_grupo.strip().lower()
                ):
                    target_row = r_idx
                    break

        if target_row is None:
            return False, "Anúncio não encontrado ou não pertence ao usuário logado."

        end_col = chr(ord("A") + len(HEADERS_CONFIGURACAO) - 1)
        ws.update(f"A{target_row}:{end_col}{target_row}", [row_data], value_input_option="RAW")

        if novo_preco > 0:
            ws_hist = _get_or_create_tab(
                spreadsheet, TAB_HISTORICO_HORA, HEADERS_HISTORICO_HORA
            )
            if ws_hist is not None:
                now_br = get_brasilia_now()
                ws_hist.append_row(
                    [
                        usuario,
                        now_br.strftime("%Y-%m-%d %H:%M:%S"),
                        f"EDIT-{target_row}",
                        row_data[1],
                        row_data[2],
                        row_data[3],
                        f"{row_data[2]} — {row_data[3]}",
                        round(float(novo_preco), 2),
                        0,
                        0,
                        0.0,
                        0.0,
                        "Nao",
                        "Nao",
                        0.0,
                    ],
                    value_input_option="RAW",
                )

        st.cache_data.clear()
        return True, "Anúncio atualizado na aba Configuracao!"
    except Exception as exc:
        return False, f"Erro ao atualizar anúncio: {exc}"


def delete_config_row_in_sheets(
    usuario: str,
    row_number: Optional[int],
    target_url: str,
    target_grupo: str,
) -> Tuple[bool, str]:
    """Remove uma linha da aba Configuracao verificando propriedade do usuário."""
    try:
        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets."

        ws = _get_or_create_tab(spreadsheet, TAB_CONFIGURACAO, HEADERS_CONFIGURACAO)
        if ws is None:
            return False, "Não foi possível abrir a aba Configuracao."

        values = ws.get_all_values()
        if len(values) < 2:
            return False, "Aba Configuracao vazia."

        headers = [str(h).strip() for h in values[0]]
        idx_user = headers.index("Usuario") if "Usuario" in headers else 0
        idx_url = headers.index("URL") if "URL" in headers else 4
        idx_grupo = headers.index("Grupo_Produto") if "Grupo_Produto" in headers else 2
        user_norm = usuario.strip().lower()

        target_row: Optional[int] = None
        if row_number and 2 <= row_number <= len(values):
            cand = values[row_number - 1]
            cand_user = str(cand[idx_user]).strip().lower() if idx_user < len(cand) else ""
            if cand_user == user_norm:
                target_row = row_number

        if target_row is None:
            for r_idx, row in enumerate(values[1:], start=2):
                r_user = str(row[idx_user]).strip().lower() if idx_user < len(row) else ""
                r_url = str(row[idx_url]).strip().lower() if idx_url < len(row) else ""
                r_grp = str(row[idx_grupo]).strip().lower() if idx_grupo < len(row) else ""
                if (
                    r_user == user_norm
                    and r_url == target_url.strip().lower()
                    and r_grp == target_grupo.strip().lower()
                ):
                    target_row = r_idx
                    break

        if target_row is None:
            return False, "Anúncio não encontrado para exclusão."

        ws.delete_rows(target_row)
        st.cache_data.clear()
        return True, "Anúncio excluído da planilha em tempo real!"
    except Exception as exc:
        return False, f"Erro ao excluir anúncio: {exc}"


def delete_monitored_store_row_in_sheets(
    usuario: str,
    row_number: Optional[int],
    nome_loja: str,
    url_loja: str,
) -> Tuple[bool, str]:
    """Remove uma loja da aba Lojas_Monitoradas verificando propriedade do usuário."""
    try:
        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets."

        ws = _get_or_create_tab(
            spreadsheet, TAB_LOJAS_MONITORADAS, HEADERS_LOJAS_MONITORADAS
        )
        if ws is None:
            return False, "Não foi possível abrir a aba Lojas_Monitoradas."

        values = ws.get_all_values()
        if len(values) < 2:
            return False, "Aba Lojas_Monitoradas vazia."

        headers = [str(h).strip() for h in values[0]]
        idx_user = headers.index("Usuario") if "Usuario" in headers else 0
        idx_loja = headers.index("Nome_Loja") if "Nome_Loja" in headers else 2
        idx_url = headers.index("URL_Loja") if "URL_Loja" in headers else 4
        user_norm = usuario.strip().lower()

        target_row: Optional[int] = None
        if row_number and 2 <= row_number <= len(values):
            cand = values[row_number - 1]
            cand_user = str(cand[idx_user]).strip().lower() if idx_user < len(cand) else ""
            if cand_user == user_norm:
                target_row = row_number

        if target_row is None:
            for r_idx, row in enumerate(values[1:], start=2):
                r_user = str(row[idx_user]).strip().lower() if idx_user < len(row) else ""
                r_loja = str(row[idx_loja]).strip().lower() if idx_loja < len(row) else ""
                r_url = str(row[idx_url]).strip().lower() if idx_url < len(row) else ""
                if (
                    r_user == user_norm
                    and r_loja == nome_loja.strip().lower()
                    and r_url == url_loja.strip().lower()
                ):
                    target_row = r_idx
                    break

        if target_row is None:
            return False, "Loja não encontrada para exclusão."

        ws.delete_rows(target_row)
        st.cache_data.clear()
        return True, "Loja removida da aba Lojas_Monitoradas!"
    except Exception as exc:
        return False, f"Erro ao excluir loja: {exc}"


def append_saved_ad_to_sheets(row_data: List[Any]) -> Tuple[bool, str]:
    """Grava anúncio campeão na aba Anuncios_Salvos do Google Sheets."""
    try:
        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets."

        ws = _get_or_create_tab(spreadsheet, TAB_ANUNCIOS_SALVOS, HEADERS_ANUNCIOS_SALVOS)
        if ws is None:
            return False, "Não foi possível abrir a aba Anuncios_Salvos."

        ws.append_row(row_data, value_input_option="RAW")
        st.cache_data.clear()
        return True, "Anúncio salvo com sucesso na aba Anuncios_Salvos!"
    except Exception as exc:
        return False, f"Erro ao salvar em Anuncios_Salvos: {exc}"


def append_executive_summary_to_sheets(row_data: List[Any]) -> Tuple[bool, str]:
    """Grava snapshot datado na aba Historico_Resumo do Google Sheets."""
    try:
        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets."

        ws = _get_or_create_tab(
            spreadsheet, TAB_HISTORICO_RESUMO, HEADERS_HISTORICO_RESUMO
        )
        if ws is None:
            return False, "Não foi possível abrir a aba Historico_Resumo."

        ws.append_row(row_data, value_input_option="RAW")
        st.cache_data.clear()
        return True, "Snapshot salvo na aba Historico_Resumo!"
    except Exception as exc:
        return False, f"Erro ao gravar em Historico_Resumo: {exc}"


def append_monitored_store_to_sheets(row_data: List[Any]) -> Tuple[bool, str]:
    """Salva uma loja inteira na aba Lojas_Monitoradas e limpa o cache."""
    try:
        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets."

        ws = _get_or_create_tab(
            spreadsheet, TAB_LOJAS_MONITORADAS, HEADERS_LOJAS_MONITORADAS
        )
        if ws is None:
            return False, "Não foi possível abrir a aba Lojas_Monitoradas."

        ws.append_row(row_data, value_input_option="RAW")
        st.cache_data.clear()
        return True, "Loja adicionada com sucesso à aba Lojas_Monitoradas!"
    except Exception as exc:
        return False, f"Erro ao salvar loja na planilha: {exc}"


def save_favorite_to_sheets(
    usuario: str,
    titulo: str,
    url: str,
    preco: float,
    qtd_fotos: int = 1,
    vendedor: str = "Loja Brasil",
    nota: float = 0.0,
    is_full: bool = False,
    is_catalogo: bool = False,
) -> Tuple[bool, str]:
    """Salva um anúncio favoritado na aba Catalogo_Lojas (Tipo='Favorito') com Preço e Qtd_Fotos."""
    clean_url = (url or "").strip()
    if not clean_url or not is_allowed_brazil_marketplace_url(clean_url):
        return False, "URL inválida: somente domínios .com.br são permitidos."

    try:
        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets."
        ws = _get_or_create_tab(spreadsheet, TAB_CATALOGO_LOJAS, HEADERS_CATALOGO_LOJAS)
        if ws is None:
            return False, "Não foi possível abrir a aba Catalogo_Lojas."

        values = ws.get_all_values()
        norm_user = usuario.strip().lower()
        norm_url = clean_url.split("?")[0].rstrip("/").lower()
        if len(values) >= 2:
            hdrs = [str(h).strip() for h in values[0]]
            u_idx = hdrs.index("Usuario") if "Usuario" in hdrs else 0
            t_idx = hdrs.index("Tipo") if "Tipo" in hdrs else 2
            url_idx = hdrs.index("URL_Produto") if "URL_Produto" in hdrs else 14
            for row in values[1:]:
                r_u = str(row[u_idx]).strip().lower() if u_idx < len(row) else ""
                r_t = str(row[t_idx]).strip().lower() if t_idx < len(row) else ""
                r_url = str(row[url_idx]).strip().split("?")[0].rstrip("/").lower() if url_idx < len(row) else ""
                if r_u == norm_user and r_t == "favorito" and r_url == norm_url:
                    return True, "Anúncio já está salvo em Favoritos!"

        final_fotos = max(1, int(qtd_fotos or 1))
        final_preco = round(float(preco or 0.0), 2)
        if final_fotos <= 1 or final_preco <= 0:
            scraped = scrape_competitor_listing_for_ai(clean_url)
            if scraped:
                if final_fotos <= 1:
                    final_fotos = max(1, int(scraped.get("fotos") or 1))
                if final_preco <= 0 and float(scraped.get("preco") or 0) > 0:
                    final_preco = round(float(scraped["preco"]), 2)

        now_br = get_brasilia_now().strftime("%Y-%m-%d %H:%M:%S")
        fav_id = f"FAV-{int(time.time())}"
        ws.append_row(
            [
                usuario,
                now_br,
                "Favorito",
                vendedor or "Loja Brasil",
                fav_id,
                titulo.strip() or "Anúncio Favoritado",
                final_preco,
                0,
                0,
                "Sim" if is_full else "Não",
                "Sim" if is_catalogo else "Não",
                round(float(nota or 0.0), 2),
                "Estável",
                "Média",
                clean_url,
                final_fotos,
            ],
            value_input_option="RAW",
        )
        st.cache_data.clear()
        return True, f"Anúncio favoritado! Preço R$ {final_preco:.2f} · {final_fotos} foto(s)."
    except Exception as exc:
        return False, f"Erro ao favoritar anúncio: {exc}"


def delete_favorite_from_sheets(usuario: str, target_url: str) -> Tuple[bool, str]:
    """Remove um anúncio favoritado (Tipo='Favorito') da aba Catalogo_Lojas."""
    try:
        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets."
        ws = _get_or_create_tab(spreadsheet, TAB_CATALOGO_LOJAS, HEADERS_CATALOGO_LOJAS)
        if ws is None:
            return False, "Não foi possível abrir a aba Catalogo_Lojas."

        values = ws.get_all_values()
        if len(values) < 2:
            return False, "Favorito não encontrado."

        hdrs = [str(h).strip() for h in values[0]]
        u_idx = hdrs.index("Usuario") if "Usuario" in hdrs else 0
        t_idx = hdrs.index("Tipo") if "Tipo" in hdrs else 2
        url_idx = hdrs.index("URL_Produto") if "URL_Produto" in hdrs else 14
        norm_user = usuario.strip().lower()
        norm_url = target_url.strip().split("?")[0].rstrip("/").lower()

        rows_to_delete: List[int] = []
        for idx, row in enumerate(values[1:], start=2):
            r_u = str(row[u_idx]).strip().lower() if u_idx < len(row) else ""
            r_t = str(row[t_idx]).strip().lower() if t_idx < len(row) else ""
            r_url = str(row[url_idx]).strip().split("?")[0].rstrip("/").lower() if url_idx < len(row) else ""
            if r_u == norm_user and r_t == "favorito" and r_url == norm_url:
                rows_to_delete.append(idx)

        if not rows_to_delete:
            return False, "Favorito não encontrado para remoção."

        for r_idx in reversed(rows_to_delete):
            ws.delete_rows(r_idx)
        st.cache_data.clear()
        return True, "Favorito removido da planilha!"
    except Exception as exc:
        return False, f"Erro ao remover favorito: {exc}"


def force_collect_user_history_py(usuario: str) -> Tuple[bool, str]:
    """Executa coleta imediata nos links reais (.com.br) do usuário e grava em Historico_Hora."""
    try:
        import monitor as monitor_mod

        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets."

        ws_cfg = _get_or_create_tab(spreadsheet, TAB_CONFIGURACAO, HEADERS_CONFIGURACAO)
        ws_hist = _get_or_create_tab(spreadsheet, TAB_HISTORICO_HORA, HEADERS_HISTORICO_HORA)
        if ws_cfg is None or ws_hist is None:
            return False, "Não foi possível abrir Configuracao ou Historico_Hora."

        cfg_records = [
            r
            for r in monitor_mod.read_sheet_records(ws_cfg)
            if normalize_text(r.get("Usuario")) == normalize_text(usuario)
        ]
        if not cfg_records:
            return False, "Nenhum anúncio cadastrado em Configuracao para coletar."

        hist_records = [
            r
            for r in monitor_mod.read_sheet_records(ws_hist)
            if normalize_text(r.get("Usuario")) == normalize_text(usuario)
        ]
        last_index = monitor_mod.build_last_reading_index(hist_records)
        session = monitor_mod.create_http_session()

        data_hora_br, hora_cheia_br = monitor_mod.format_timestamps_brasilia()
        rows_to_append: List[List[Any]] = []
        collected = 0
        for cfg in cfg_records:
            url = str(cfg.get("URL", "")).strip()
            grupo = str(cfg.get("Grupo_Produto", "")).strip()
            mkt = str(cfg.get("Marketplace", "")).strip() or "Mercado Livre"
            tipo = str(cfg.get("Tipo", "")).strip() or "Meu Anuncio"
            if not url or not is_allowed_brazil_marketplace_url(url):
                continue

            scraped = monitor_mod.scrape_public_listing(session, url, mkt)
            if not scraped:
                continue

            key = (normalize_text(usuario), normalize_text(tipo), normalize_text(grupo), normalize_text(mkt))
            prev = last_index.get(key)
            est_atual = max(0, parse_int(scraped.get("estoque_atual"), 0))
            est_ant = parse_int(prev.get("Estoque_Atual"), -1) if prev else -1
            vendas_hora = max(0, est_ant - est_atual) if est_ant > est_atual >= 0 else 0

            preco = round(parse_number(scraped.get("preco"), 0.0), 2)
            fat_hora = round(vendas_hora * preco, 2)
            lucro_hora = 0.0
            if normalize_text(tipo) == "meu anuncio" and vendas_hora > 0:
                lucro_unit = monitor_mod.calculate_unit_net_profit(
                    preco=preco,
                    meu_custo=parse_number(cfg.get("Meu_Custo"), 0.0),
                    imposto_pct=parse_number(cfg.get("Imposto_Pct"), 0.0),
                    comissao_pct=parse_number(cfg.get("Comissao_Pct"), 0.0),
                    taxa_fixa=parse_number(cfg.get("Taxa_Fixa"), 0.0),
                    frete_estimado=parse_number(cfg.get("Frete_Estimado"), 0.0),
                )
                lucro_hora = round(lucro_unit * vendas_hora, 2)

            rows_to_append.append(
                [
                    usuario,
                    data_hora_br,
                    hora_cheia_br,
                    tipo,
                    grupo,
                    mkt,
                    str(scraped.get("titulo") or grupo),
                    preco,
                    est_atual,
                    vendas_hora,
                    fat_hora,
                    lucro_hora,
                    str(scraped.get("full") or "Não"),
                    str(scraped.get("catalogo") or "Não"),
                    round(parse_number(scraped.get("nota"), 0.0), 2),
                ]
            )
            collected += 1

        if not rows_to_append:
            return False, "Não foi possível extrair leituras públicas dos links cadastrados agora."

        ws_hist.append_rows(rows_to_append, value_input_option="RAW")
        st.cache_data.clear()
        return True, f"Coleta imediata concluída: {collected} anúncio(s) gravado(s) em Historico_Hora ({data_hora_br})."
    except Exception as exc:
        return False, f"Falha na coleta imediata: {exc}"


def import_catalog_storefront_py(
    usuario: str,
    mode: str,
    url_loja: str,
    apelido: str,
    marketplace: str,
) -> Tuple[bool, str, Optional[Dict[str, Any]]]:
    """Importa vitrine completa ('Meu Catálogo Geral' ou 'Catálogo do Concorrente') para Lojas_Monitoradas e Catalogo_Lojas."""
    clean_url = (url_loja or "").strip()
    if not clean_url or not is_allowed_brazil_marketplace_url(clean_url):
        return False, "Informe uma URL brasileira válida (.com.br).", None

    try:
        import monitor as monitor_mod

        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets.", None

        ws_lojas = _get_or_create_tab(spreadsheet, TAB_LOJAS_MONITORADAS, HEADERS_LOJAS_MONITORADAS)
        ws_cat = _get_or_create_tab(spreadsheet, TAB_CATALOGO_LOJAS, HEADERS_CATALOGO_LOJAS)
        if ws_lojas is None or ws_cat is None:
            return False, "Não foi possível abrir Lojas_Monitoradas ou Catalogo_Lojas.", None

        session = monitor_mod.create_http_session()
        items, detected_name = monitor_mod.scrape_store_catalog_publicly(
            session, clean_url, marketplace, apelido
        )
        store_name = apelido.strip() or detected_name or f"Loja {marketplace}"

        if not items:
            ai_prompt = (
                f"Pesquise EXCLUSIVAMENTE no Brasil os principais produtos reais vendidos na loja/vitrine: {clean_url} ({store_name}). "
                "Retorne APENAS um array JSON válido de até 20 itens contendo: "
                '{"id_anuncio": "MLB...", "titulo": "...", "preco": 99.90, "estoque": 15, "sold_quantity": 40, '
                '"full": "Sim"|"Não", "catalogo": "Sim"|"Não", "nota": 4.8, "url_produto": "https://... (.com.br)", "qtd_fotos": 6}'
            )
            ai_resp = generate_gemini_content_with_cascade(
                get_gemini_client(),
                ai_prompt,
                config=types.GenerateContentConfig(
                    tools=[types.Tool(google_search=types.GoogleSearch())],
                    system_instruction=BRAZIL_AI_SYSTEM_INSTRUCTION,
                ),
            )
            for g in _extract_json_array_from_text(getattr(ai_resp, "text", "") or ""):
                u_p = str(g.get("url_produto") or clean_url).strip()
                p_val = round(parse_number(g.get("preco"), 0.0), 2)
                t_val = str(g.get("titulo") or "").strip()
                if not t_val or p_val <= 0 or not is_allowed_brazil_marketplace_url(u_p):
                    continue
                items.append(
                    {
                        "id_anuncio": str(g.get("id_anuncio") or f"CAT-{len(items)+1}").strip(),
                        "titulo": t_val,
                        "preco": p_val,
                        "estoque": max(0, parse_int(g.get("estoque"), 10)),
                        "sold_quantity": max(0, parse_int(g.get("sold_quantity"), 5)),
                        "full": "Sim" if str(g.get("full", "")).lower() in {"sim", "true"} else "Não",
                        "catalogo": "Sim" if str(g.get("catalogo", "")).lower() in {"sim", "true"} else "Não",
                        "nota": round(parse_number(g.get("nota"), 4.6), 2),
                        "url_produto": u_p,
                        "qtd_fotos": max(1, parse_int(g.get("qtd_fotos"), 5)),
                    }
                )

        if not items:
            return False, "Não foi possível extrair itens públicos dessa vitrine (.com.br).", None

        tipo_loja = "Minha Loja" if mode == "meu_catalogo" else "Concorrente"
        mkt_resolved, _ = infer_marketplace_and_store_name(clean_url, store_name)
        ws_lojas.append_row(
            [usuario, tipo_loja, store_name, marketplace or mkt_resolved, clean_url],
            value_input_option="RAW",
        )

        now_br = get_brasilia_now().strftime("%Y-%m-%d %H:%M:%S")
        rows_cat: List[List[Any]] = []
        enriched_items: List[Dict[str, Any]] = []
        for it in items:
            preco_it = round(parse_number(it.get("preco"), 0.0), 2)
            vendas_it = max(0, parse_int(it.get("sold_quantity"), 0))
            fat_it = round(preco_it * vendas_it, 2)
            lucro_est = round(fat_it * 0.22, 2)
            tend = "Em Alta" if vendas_it >= 10 else "Estável"
            esc = "Muito Escalável" if vendas_it >= 20 else ("Média" if vendas_it >= 4 else "Não Escalável")
            fotos_it = max(1, parse_int(it.get("qtd_fotos"), 1))
            rows_cat.append(
                [
                    usuario,
                    now_br,
                    tipo_loja,
                    store_name,
                    str(it.get("id_anuncio", "")),
                    str(it.get("titulo", "")),
                    preco_it,
                    max(0, parse_int(it.get("estoque"), 0)),
                    vendas_it,
                    str(it.get("full") or "Não"),
                    str(it.get("catalogo") or "Não"),
                    round(parse_number(it.get("nota"), 0.0), 2),
                    tend,
                    esc,
                    str(it.get("url_produto") or clean_url),
                    fotos_it,
                ]
            )
            enriched_items.append(
                {
                    "titulo": str(it.get("titulo", "")),
                    "preco": preco_it,
                    "vendas": vendas_it,
                    "faturamento": fat_it,
                    "lucro_estimado": lucro_est,
                    "qtd_fotos": fotos_it,
                    "url": str(it.get("url_produto") or clean_url),
                }
            )

        ws_cat.append_rows(rows_cat, value_input_option="RAW")
        st.cache_data.clear()

        mais_vendidos = sorted(enriched_items, key=lambda x: (x["vendas"], x["faturamento"]), reverse=True)
        menos_vendidos = sorted(enriched_items, key=lambda x: (x["vendas"], x["preco"]))
        audit_summary = {
            "store_name": store_name,
            "tipo_loja": tipo_loja,
            "total_itens": len(enriched_items),
            "faturamento_est": round(sum(x["faturamento"] for x in enriched_items), 2),
            "lucro_estimado": round(sum(x["lucro_estimado"] for x in enriched_items), 2),
            "mais_vendidos": mais_vendidos[:10],
            "menos_vendidos": menos_vendidos[:10],
        }
        return True, f"Catálogo '{store_name}' importado com {len(enriched_items)} anúncios!", audit_summary
    except Exception as exc:
        return False, f"Erro ao importar catálogo: {exc}", None


def _resolve_telegram_bot_token() -> str:
    """Obtém TELEGRAM_BOT_TOKEN via st.secrets ou variável de ambiente com segurança."""
    try:
        if "TELEGRAM_BOT_TOKEN" in st.secrets:
            val = str(st.secrets["TELEGRAM_BOT_TOKEN"]).strip()
            if val:
                return val
    except Exception:
        pass
    return os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()


def send_telegram_test_message(
    chat_id: str, usuario: str, nome_exibicao: str
) -> Tuple[bool, str]:
    """Dispara mensagem de teste via API oficial do Telegram."""
    clean_chat = (chat_id or "").strip()
    if not clean_chat:
        return False, "Informe o Telegram Chat ID antes de enviar o teste."

    token = _resolve_telegram_bot_token()
    if not token:
        return (
            False,
            "Token TELEGRAM_BOT_TOKEN não configurado em st.secrets ou variáveis de ambiente.",
        )

    endpoint = f"https://api.telegram.org/bot{token}/sendMessage"
    now_str = get_brasilia_now().strftime("%d/%m/%Y %H:%M:%S")
    msg_html = (
        f"🔔 <b>Radar Pet Pro · Teste de Conexão</b>\n"
        f"Olá, <b>{html_lib.escape(nome_exibicao)}</b> (<code>@{html_lib.escape(usuario)}</code>)!\n"
        f"Seu canal de alertas inteligentes do monitoramento horário está ativo e validado.\n"
        f"<i>Enviado em {html_lib.escape(now_str)} (BRT)</i>"
    )
    try:
        resp = requests.post(
            endpoint,
            headers=BRAZIL_HTTP_HEADERS,
            json={
                "chat_id": clean_chat,
                "text": msg_html,
                "parse_mode": "HTML",
                "disable_web_page_preview": True,
            },
            timeout=12,
        )
        if resp.status_code == 200:
            data = resp.json()
            if isinstance(data, dict) and data.get("ok"):
                return True, "Mensagem de teste enviada com sucesso para o Telegram!"
        return False, f"Erro retornado pelo Telegram (HTTP {resp.status_code}): {resp.text[:180]}"
    except Exception as exc:
        return False, f"Falha de comunicação com o Telegram: {exc}"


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
    """Valida Webhook URL contra SSRF (somente http/https públicos)."""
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
    if not host or host in {"localhost", "metadata", "metadata.google.internal", "169.254.169.254"}:
        return False
    if host.endswith(".localhost") or host.endswith(".local") or host.endswith(".internal"):
        return False
    try:
        ipaddress.ip_address(host)
        return not _is_disallowed_ip_address(host)
    except ValueError:
        pass
    if "." not in host:
        return False
    try:
        port = parsed.port or (443 if parsed.scheme.lower() == "https" else 80)
        for item in socket.getaddrinfo(host, port, type=socket.SOCK_STREAM):
            if _is_disallowed_ip_address(item[4][0]):
                return False
    except socket.gaierror:
        pass
    except Exception:
        return False
    return True


def send_webhook_test_message(
    webhook_url: str, usuario: str, nome_exibicao: str
) -> Tuple[bool, str]:
    """Envia payload de teste para validar Webhook de alertas críticos (ntfy.sh ou JSON)."""
    clean_url = (webhook_url or "").strip()
    if not clean_url:
        return False, "Informe a URL do Webhook antes de testar."
    if not is_safe_webhook_url(clean_url):
        return False, "URL de Webhook inválida ou bloqueada (use https:// público válido)."
    now_str = get_brasilia_now().strftime("%d/%m/%Y %H:%M:%S")
    parsed = urlparse(clean_url)
    host = (parsed.hostname or "").strip().lower()
    is_ntfy = (host == "ntfy.sh" or host.endswith(".ntfy.sh")) and len(parsed.path.strip("/")) > 0
    try:
        if is_ntfy:
            text_body = (
                f"Loja/Usuário: {nome_exibicao} ({usuario})\n"
                f"Detalhe: Webhook validado com sucesso para alertas críticos de estoque e preço.\n"
                f"Horário (BRT): {now_str}"
            ).encode("utf-8")
            resp = requests.post(
                clean_url,
                headers={
                    **BRAZIL_HTTP_HEADERS,
                    "Content-Type": "text/plain; charset=utf-8",
                    "Title": "PetPulse BI · Teste de Webhook",
                    "Priority": "default",
                    "Tags": "white_check_mark",
                },
                data=text_body,
                timeout=10,
                allow_redirects=False,
            )
        else:
            payload = {
                "event": "petpulse.teste_webhook",
                "critico": False,
                "usuario": usuario,
                "nome_exibicao": nome_exibicao,
                "data_hora_br": now_str,
                "tipo_alerta": "Teste de Conexão",
                "mensagem": "Webhook validado com sucesso para alertas críticos de estoque e preço.",
                "moeda": "BRL",
            }
            resp = requests.post(
                clean_url,
                headers={**BRAZIL_HTTP_HEADERS, "Content-Type": "application/json"},
                json=payload,
                timeout=10,
                allow_redirects=False,
            )
        if 200 <= resp.status_code < 300:
            return True, f"Webhook validado com sucesso (HTTP {resp.status_code})!"
        return False, f"Endpoint retornou HTTP {resp.status_code}: {resp.text[:160]}"
    except Exception as exc:
        return False, f"Erro ao testar Webhook: {exc}"


def save_notification_config_to_sheets(
    usuario: str,
    ativo_geral: bool,
    telegram_chat_id: str,
    alerta_estoque_baixo: bool,
    limite_estoque: int,
    alerta_promocao: bool,
    alerta_venda_pico: bool,
    limite_venda_hora: int,
    alerta_catalogo_full: bool,
    webhook_url: str = "",
) -> Tuple[bool, str]:
    """Cria ou atualiza a linha de preferências do usuário em Config_Notificacoes."""
    clean_wh = (webhook_url or "").strip()
    if clean_wh and not is_safe_webhook_url(clean_wh):
        return False, "Webhook URL bloqueada: informe um endereço http(s) público válido."
    row_values = [
        usuario,
        "Sim" if ativo_geral else "Nao",
        telegram_chat_id.strip(),
        "Sim" if alerta_estoque_baixo else "Nao",
        max(0, int(limite_estoque)),
        "Sim" if alerta_promocao else "Nao",
        "Sim" if alerta_venda_pico else "Nao",
        max(1, int(limite_venda_hora)),
        "Sim" if alerta_catalogo_full else "Nao",
        clean_wh,
    ]
    try:
        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets."

        ws = _get_or_create_tab(
            spreadsheet, TAB_CONFIG_NOTIFICACOES, HEADERS_CONFIG_NOTIFICACOES
        )
        if ws is None:
            return False, "Não foi possível abrir a aba Config_Notificacoes."

        all_vals = ws.get_all_values()
        target_row_idx: Optional[int] = None
        if len(all_vals) >= 2:
            headers = [str(h).strip() for h in all_vals[0]]
            user_col = headers.index("Usuario") if "Usuario" in headers else 0
            for idx, r_vals in enumerate(all_vals[1:], start=2):
                cell_user = str(r_vals[user_col]).strip() if user_col < len(r_vals) else ""
                if cell_user.lower() == usuario.strip().lower():
                    target_row_idx = idx
                    break

        if target_row_idx is not None:
            cells = [
                gspread.Cell(row=target_row_idx, col=col_i, value=val)
                for col_i, val in enumerate(row_values, start=1)
            ]
            ws.update_cells(cells, value_input_option="RAW")
        else:
            ws.append_row(row_values, value_input_option="RAW")

        st.cache_data.clear()
        return True, "Preferências de notificação salvas em Config_Notificacoes!"
    except Exception as exc:
        return False, f"Erro ao salvar preferências: {exc}"


def mark_all_notifications_read_in_sheets(usuario: str) -> Tuple[bool, str]:
    """Marca todas as notificações de Historico_Notificacoes do usuário como Lida = 'Sim'."""
    try:
        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets."

        ws = _get_or_create_tab(
            spreadsheet, TAB_HISTORICO_NOTIFICACOES, HEADERS_HISTORICO_NOTIFICACOES
        )
        if ws is None:
            return False, "Não foi possível abrir a aba Historico_Notificacoes."

        all_vals = ws.get_all_values()
        if len(all_vals) < 2:
            return True, "Nenhuma notificação pendente."

        headers = [str(h).strip() for h in all_vals[0]]
        user_col = headers.index("Usuario") if "Usuario" in headers else 0
        lida_col = headers.index("Lida") if "Lida" in headers else 6

        cells_to_update: List[gspread.Cell] = []
        for r_idx, r_vals in enumerate(all_vals[1:], start=2):
            row_user = str(r_vals[user_col]).strip() if user_col < len(r_vals) else ""
            row_lida = str(r_vals[lida_col]).strip() if lida_col < len(r_vals) else ""
            if (
                row_user.lower() == usuario.strip().lower()
                and normalize_text(row_lida) != "sim"
            ):
                cells_to_update.append(
                    gspread.Cell(row=r_idx, col=lida_col + 1, value="Sim")
                )

        if not cells_to_update:
            return True, "Todas as notificações já estavam marcadas como lidas."

        ws.update_cells(cells_to_update, value_input_option="RAW")
        st.cache_data.clear()
        return True, f"{len(cells_to_update)} notificação(ões) marcada(s) como lida(s)."
    except Exception as exc:
        return False, f"Erro ao atualizar notificações na planilha: {exc}"


def get_gemini_client() -> genai.Client:
    """Inicializa o cliente oficial google-genai usando GEMINI_API_KEY do ambiente ou st.secrets."""
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        try:
            if "GEMINI_API_KEY" in st.secrets:
                api_key = str(st.secrets["GEMINI_API_KEY"]).strip()
                if api_key:
                    os.environ["GEMINI_API_KEY"] = api_key
        except Exception:
            pass

    if api_key:
        return genai.Client(api_key=api_key)
    return genai.Client()


def _is_retryable_gemini_error(exc: Exception) -> bool:
    msg = str(exc or "").upper()
    return any(
        tok in msg
        for tok in ("429", "RESOURCE_EXHAUSTED", "QUOTA", "RATE LIMIT", "503", "UNAVAILABLE", "404")
    )


def generate_gemini_content_with_cascade(
    client: genai.Client,
    contents: Any,
    config: Optional[types.GenerateContentConfig] = None,
) -> Any:
    """Cascata resiliente: gemini-2.5-flash -> sleep(2s) -> gemini-2.5-flash-lite -> sleep(2s) retry."""
    models_sequence = ("gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.5-flash-lite")
    last_exc: Optional[Exception] = None
    for idx, model_name in enumerate(models_sequence):
        try:
            return client.models.generate_content(
                model=model_name,
                contents=contents,
                config=config,
            )
        except Exception as exc:
            last_exc = exc
            if idx < len(models_sequence) - 1 and _is_retryable_gemini_error(exc):
                time.sleep(2.0)
                continue
            if idx == 0:
                time.sleep(2.0)
                continue
            raise
    if last_exc:
        raise last_exc
    raise RuntimeError("Falha inesperada na cascata Gemini.")


def parse_gemini_json(raw_text: str) -> Dict[str, Any]:
    """Extrai e interpreta JSON retornado pelo Gemini com tolerância a blocos markdown."""
    text = (raw_text or "").strip()
    if not text:
        raise ValueError("Resposta vazia do modelo Gemini.")

    fence_match = re.search(r"```(?:json)?\s*(\{.*\})\s*```", text, flags=re.DOTALL)
    if fence_match:
        text = fence_match.group(1).strip()
    elif not text.startswith("{"):
        brace_match = re.search(r"(\{.*\})", text, flags=re.DOTALL)
        if brace_match:
            text = brace_match.group(1).strip()

    data = json.loads(text)
    if not isinstance(data, dict):
        raise ValueError("Formato JSON inesperado retornado pelo Gemini.")
    return data


def extract_real_seo_keywords(titles: List[str], top_n: int = 18) -> List[Tuple[str, int]]:
    """Extrai termos reais mais frequentes nos títulos dos líderes de busca (sem inventar palavras)."""
    stopwords = {
        "de", "da", "do", "das", "dos", "para", "com", "sem", "em", "na", "no",
        "nas", "nos", "e", "ou", "a", "o", "as", "os", "um", "uma", "por", "ate",
        "kit", "unidade", "unidades", "un", "c/", "p/",
    }
    counter: Counter[str] = Counter()
    for title in titles:
        tokens = re.findall(r"[A-Za-zÀ-ÿ0-9]+", str(title))
        seen_in_title = set()
        for tok in tokens:
            norm = normalize_text(tok)
            if len(norm) <= 1 or norm in stopwords:
                continue
            if norm not in seen_in_title:
                counter[tok.strip()] += 1
                seen_in_title.add(norm)
    return counter.most_common(top_n)


def scrape_competitor_listing_for_ai(url: str) -> Optional[Dict[str, Any]]:
    """Coleta publicamente título, preço e descrição do anúncio concorrente no Brasil para comparação."""
    clean_url = (url or "").strip()
    if not is_allowed_brazil_marketplace_url(clean_url):
        return None

    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        ),
        **BRAZIL_HTTP_HEADERS,
    }
    try:
        resp = requests.get(clean_url, headers=headers, timeout=18, allow_redirects=True)
        if not is_allowed_brazil_marketplace_url(resp.url or clean_url):
            return None
        if resp.status_code != 200 or not resp.text:
            return None

        soup = BeautifulSoup(resp.text, "lxml")

        # Título
        titulo = ""
        h1 = soup.select_one("h1.ui-pdp-title, #productTitle, h1")
        if h1:
            titulo = h1.get_text(" ", strip=True)
        if not titulo:
            og_title = soup.find("meta", attrs={"property": "og:title"})
            if og_title and og_title.get("content"):
                titulo = str(og_title["content"]).strip()

        # Preço
        preco = 0.0
        meta_price = soup.find("meta", attrs={"itemprop": "price"})
        if meta_price and meta_price.get("content"):
            preco = parse_number(meta_price["content"], 0.0)
        if preco <= 0:
            price_el = soup.select_one(
                ".ui-pdp-price__second-line .andes-money-amount, .a-price .a-offscreen"
            )
            if price_el:
                frac = price_el.select_one(".andes-money-amount__fraction")
                cents = price_el.select_one(".andes-money-amount__cents")
                if frac:
                    c_txt = cents.get_text(strip=True) if cents else "00"
                    preco = parse_number(f"{frac.get_text(strip=True)},{c_txt}", 0.0)
                else:
                    preco = parse_number(price_el.get_text(strip=True), 0.0)

        # Descrição
        desc_el = soup.select_one(
            ".ui-pdp-description__content, #productDescription, #feature-bullets"
        )
        descricao = desc_el.get_text("\n", strip=True) if desc_el else ""
        if not descricao:
            og_desc = soup.find("meta", attrs={"name": "description"}) or soup.find(
                "meta", attrs={"property": "og:description"}
            )
            if og_desc and og_desc.get("content"):
                descricao = str(og_desc["content"]).strip()

        # Fotos, Full e Catálogo
        thumbs = soup.select(".ui-pdp-gallery__figure, .ui-pdp-thumbnail__picture")
        fotos_count = len(thumbs) if thumbs else 4
        page_txt_lower = resp.text.lower()
        is_full = any(
            marker in page_txt_lower
            for marker in ("fulfillment", "enviado pelo full", "armazenado no centro")
        )
        is_catalogo = (
            "/p/mlb" in clean_url.lower()
            or "catalog_product_id" in page_txt_lower
            or "ui-pdp-buybox" in page_txt_lower
        )
        host = (urlparse(clean_url).hostname or "").lower()
        mkt_label = (
            "Shopee"
            if "shopee.com.br" in host
            else "Magalu"
            if "magazineluiza.com.br" in host
            else "Mercado Livre"
        )

        return {
            "url": clean_url,
            "marketplace": mkt_label,
            "titulo": titulo or "Título não identificado",
            "preco": round(preco, 2),
            "fotos": min(20, max(1, fotos_count)),
            "full": is_full,
            "catalogo": is_catalogo,
            "descricao": descricao[:2500] if descricao else "Descrição pública indisponível.",
        }
    except Exception:
        return None


# ==============================================================================
# AUTENTICAÇÃO MULTI-USUÁRIO E ISOLAMENTO DE DADOS
# ==============================================================================


def validate_user_credentials(
    username: str, password: str
) -> Optional[Dict[str, str]]:
    """Valida Usuario e Senha na aba Usuarios do Google Sheets."""
    user_input = username.strip()
    pass_input = password.strip()
    if not user_input or not pass_input:
        return None

    try:
        users = load_sheet_tab_cached(TAB_USUARIOS)
        for row in users:
            sheet_user = str(row.get("Usuario", "")).strip()
            sheet_pass = str(row.get("Senha", "")).strip()
            if sheet_user.lower() == user_input.lower() and sheet_pass == pass_input:
                return {
                    "usuario": sheet_user,
                    "nome_exibicao": str(
                        row.get("Nome_Exibicao", "") or sheet_user
                    ).strip(),
                }
        return None
    except Exception:
        return None


def filter_user_dataframe(records: List[Dict[str, Any]], usuario: str) -> pd.DataFrame:
    """Isola 100% dos registros pelo Usuario autenticado em st.session_state."""
    if not records or not usuario:
        return pd.DataFrame()
    df = pd.DataFrame(records)
    if "Usuario" not in df.columns:
        return pd.DataFrame()
    mask = df["Usuario"].astype(str).str.strip().str.lower() == usuario.strip().lower()
    return df.loc[mask].copy()


def prepare_history_dataframe(
    records: List[Dict[str, Any]], usuario: str
) -> pd.DataFrame:
    """Prepara DataFrame tipado do Historico_Hora isolado por usuário."""
    df = filter_user_dataframe(records, usuario)
    if df.empty:
        return df

    for col in ["Preco", "Faturamento_Hora", "Lucro_Liquido_Hora", "Nota"]:
        if col in df.columns:
            df[col] = df[col].apply(lambda x: parse_number(x, 0.0))
        else:
            df[col] = 0.0

    for col in ["Estoque_Atual", "Vendas_na_Hora"]:
        if col in df.columns:
            df[col] = df[col].apply(lambda x: parse_int(x, 0))
        else:
            df[col] = 0

    df["Data_Hora_dt"] = pd.to_datetime(
        df.get("Data_Hora", ""), errors="coerce"
    )
    df["Data_Dia"] = df["Data_Hora_dt"].dt.strftime("%Y-%m-%d").fillna("")
    df["Hora_Int"] = df["Data_Hora_dt"].dt.hour.fillna(0).astype(int)
    df["Tipo_Norm"] = df.get("Tipo", "").apply(normalize_text)
    return df


def render_login_screen() -> None:
    """Renderiza tela de login executiva com Glassmorphism."""
    col_l, col_c, col_r = st.columns([1.15, 1.3, 1.15])
    with col_c:
        st.markdown("<div style='height: 3.5rem;'></div>", unsafe_allow_html=True)
        st.markdown(
            """
            <div class="login-box">
                <div style="display:flex; align-items:center; gap:0.65rem; margin-bottom:0.6rem;">
                    <span style="font-size:1.7rem;">🕵️</span>
                    <div>
                        <div style="font-size:1.35rem; font-weight:800; color:#F8FAFC; line-height:1.15;">
                            Radar Pet Pro
                        </div>
                        <div style="font-size:0.82rem; color:#38BDF8; font-weight:600;">
                            Inteligência Executiva para E-commerce Pet
                        </div>
                    </div>
                </div>
                <p style="font-size:0.88rem; color:#94A3B8; margin-bottom:1.25rem;">
                    Acesse sua conta para monitorar vendas horárias, margem líquida e movimentação de concorrentes.
                </p>
            </div>
            """,
            unsafe_allow_html=True,
        )

        with st.form("login_form", clear_on_submit=False):
            usuario = st.text_input("Usuário", placeholder="ex: loja_pet_prime")
            senha = st.text_input("Senha", type="password", placeholder="••••••••")
            submitted = st.form_submit_button(
                "Entrar no Painel Executivo", type="primary", use_container_width=True
            )

            if submitted:
                if not usuario.strip() or not senha.strip():
                    st.warning("Informe usuário e senha para continuar.")
                else:
                    with st.spinner("Validando credenciais no Google Sheets..."):
                        auth_user = validate_user_credentials(usuario, senha)
                    if auth_user:
                        st.session_state["usuario"] = auth_user["usuario"]
                        st.session_state["nome_exibicao"] = auth_user["nome_exibicao"]
                        st.session_state["sidebar_nav_tab"] = "📊 Resumo Executivo"
                        st.rerun()
                    else:
                        st.error("Usuário ou senha inválidos na aba Usuarios.")


# ==============================================================================
# BARRA FIXA MINHA LOJA + ABA 1: 📊 RESUMO EXECUTIVO (PADRÃO APÓS LOGIN)
# ==============================================================================


def _compute_executive_audit_and_stats(
    df_cfg: pd.DataFrame,
    df_hist: pd.DataFrame,
    df_catalogo: pd.DataFrame,
) -> Dict[str, Any]:
    """Calcula estatísticas globais de Minha Loja, Anúncio Vencedor, Top Concorrentes e Auditoria 100%."""
    hoje_str = get_brasilia_now().strftime("%Y-%m-%d")

    meus_cfg = pd.DataFrame()
    if not df_cfg.empty and "Tipo" in df_cfg.columns:
        meus_cfg = df_cfg[df_cfg["Tipo"].apply(normalize_text) == "meu anuncio"].copy()

    df_ref = df_hist
    if not df_hist.empty and "Data_Dia" in df_hist.columns:
        today_slice = df_hist[df_hist["Data_Dia"] == hoje_str]
        if not today_slice.empty:
            df_ref = today_slice
        else:
            valid_days = sorted([d for d in df_hist["Data_Dia"].unique().tolist() if d], reverse=True)
            if valid_days:
                df_ref = df_hist[df_hist["Data_Dia"] == valid_days[0]]

    meus_hist = (
        df_ref[df_ref["Tipo_Norm"] == "meu anuncio"].copy()
        if not df_ref.empty
        else pd.DataFrame()
    )
    conc_hist = (
        df_ref[df_ref["Tipo_Norm"] != "meu anuncio"].copy()
        if not df_ref.empty
        else pd.DataFrame()
    )

    conc_prices_by_group: Dict[str, List[float]] = {}
    if not conc_hist.empty:
        for _, crow in conc_hist.iterrows():
            grp = str(crow.get("Grupo_Produto", "")).strip()
            p = parse_number(crow.get("Preco"), 0.0)
            if grp and p > 0:
                conc_prices_by_group.setdefault(grp, []).append(p)

    # Mapeia cada anúncio do usuário combinando Configuracao + Historico_Hora
    audited_items: List[Dict[str, Any]] = []
    grupos_processados: set[str] = set()

    source_rows: List[Dict[str, Any]] = []
    if not meus_cfg.empty:
        for _, r in meus_cfg.iterrows():
            source_rows.append(dict(r))
    elif not meus_hist.empty:
        for grp in meus_hist["Grupo_Produto"].dropna().unique().tolist():
            source_rows.append({"Grupo_Produto": grp, "Marketplace": "Mercado Livre", "URL": ""})

    for cfg_row in source_rows:
        grp = str(cfg_row.get("Grupo_Produto", "")).strip()
        if not grp or grp.lower() in grupos_processados:
            continue
        grupos_processados.add(grp.lower())

        grp_hist = (
            meus_hist[meus_hist["Grupo_Produto"].astype(str).str.strip() == grp]
            if not meus_hist.empty
            else pd.DataFrame()
        )
        latest = grp_hist.sort_values("Data_Hora").iloc[-1] if not grp_hist.empty else None

        titulo = (
            str(latest.get("Titulo", "")).strip()
            if latest is not None and str(latest.get("Titulo", "")).strip()
            else grp
        )
        marketplace = (
            str(latest.get("Marketplace", "")).strip()
            if latest is not None and str(latest.get("Marketplace", "")).strip()
            else str(cfg_row.get("Marketplace", "Mercado Livre")).strip()
        )
        preco = parse_number(latest.get("Preco"), 0.0) if latest is not None else 0.0
        estoque = parse_int(latest.get("Estoque_Atual"), 0) if latest is not None else 0
        nota = parse_number(latest.get("Nota"), 0.0) if latest is not None else 0.0
        is_full = str(latest.get("Full", "")).strip().lower() in {"sim", "true", "1"} if latest is not None else False
        is_cat = str(latest.get("Catalogo", "")).strip().lower() in {"sim", "true", "1"} if latest is not None else False
        vendas_hoje = int(grp_hist["Vendas_na_Hora"].sum()) if not grp_hist.empty else 0
        fat_hoje = float(grp_hist["Faturamento_Hora"].sum()) if not grp_hist.empty else 0.0
        lucro_hoje = float(grp_hist["Lucro_Liquido_Hora"].sum()) if not grp_hist.empty else 0.0

        c_prices = conc_prices_by_group.get(grp, [])
        avg_conc = (sum(c_prices) / len(c_prices)) if c_prices else 0.0
        min_conc = min(c_prices) if c_prices else 0.0

        motivos: List[str] = []
        if not is_cat:
            if min_conc > 0 and preco > min_conc:
                motivos.append(
                    f"Perdeu Catálogo — Concorrente {format_brl(preco - min_conc)} mais barato"
                )
            else:
                motivos.append("Perdeu Catálogo / Buy Box inativa")
        if avg_conc > 0 and preco > avg_conc:
            motivos.append(
                f"Preço {format_brl(preco - avg_conc)} acima da média dos concorrentes"
            )
        if not is_full:
            motivos.append("Sem envio Full ativo")
        if vendas_hoje <= 0:
            motivos.append("Sem vendas recentes")
        if estoque <= 0:
            motivos.append("Estoque zerado")

        score = (
            vendas_hoje * 4.0
            + max(0.0, lucro_hoje) * 0.25
            + (25.0 if is_cat else 0.0)
            + (15.0 if is_full else 0.0)
        )

        audited_items.append(
            {
                "grupo_produto": grp,
                "titulo": titulo,
                "marketplace": marketplace,
                "url": str(cfg_row.get("URL", "")).strip(),
                "preco": preco,
                "avg_conc": avg_conc,
                "estoque": estoque,
                "vendas_hoje": vendas_hoje,
                "faturamento_hoje": fat_hoje,
                "lucro_hoje": lucro_hoje,
                "full": is_full,
                "catalogo": is_cat,
                "nota": nota,
                "conforme_100": len(motivos) == 0,
                "motivos": motivos,
                "score": score,
            }
        )

    anuncios_ativos = len(audited_items)
    total_vendas = sum(it["vendas_hoje"] for it in audited_items)
    faturamento_bruto = round(sum(it["faturamento_hoje"] for it in audited_items), 2)
    lucro_real = round(sum(it["lucro_hoje"] for it in audited_items), 2)
    ticket_medio = round(faturamento_bruto / total_vendas, 2) if total_vendas > 0 else 0.0
    pct_full = round(sum(1 for it in audited_items if it["full"]) / anuncios_ativos * 100.0, 1) if anuncios_ativos else 0.0
    pct_cat = round(sum(1 for it in audited_items if it["catalogo"]) / anuncios_ativos * 100.0, 1) if anuncios_ativos else 0.0

    conformes = sorted(
        [it for it in audited_items if it["conforme_100"]],
        key=lambda x: (x["vendas_hoje"], x["lucro_hoje"]),
        reverse=True,
    )
    para_melhorar = sorted(
        [it for it in audited_items if not it["conforme_100"]],
        key=lambda x: (len(x["motivos"]), -x["vendas_hoje"]),
        reverse=True,
    )
    vencedor = max(audited_items, key=lambda x: (x["score"], x["vendas_hoje"])) if audited_items else None

    # Top concorrentes a partir de Catalogo_Lojas + Historico_Hora
    conc_map: Dict[str, Dict[str, Any]] = {}
    if not df_catalogo.empty and "Tipo" in df_catalogo.columns:
        cat_conc = df_catalogo[df_catalogo["Tipo"].apply(normalize_text) == "concorrente"]
        for _, row in cat_conc.iterrows():
            loja = str(row.get("Nome_Loja", "")).strip() or "Concorrente"
            vendas_c = max(0, parse_int(row.get("Vendas_Periodo"), 0))
            fat_c = vendas_c * max(0.0, parse_number(row.get("Preco"), 0.0))
            entry = conc_map.setdefault(loja, {"nome": loja, "vendas": 0, "faturamento": 0.0})
            entry["vendas"] += vendas_c
            entry["faturamento"] += fat_c
    if not conc_hist.empty:
        for _, row in conc_hist.iterrows():
            loja = f"{row.get('Marketplace', 'ML')} ({row.get('Grupo_Produto', '')})"
            vendas_c = max(0, parse_int(row.get("Vendas_na_Hora"), 0))
            fat_c = max(0.0, parse_number(row.get("Faturamento_Hora"), 0.0))
            entry = conc_map.setdefault(loja, {"nome": loja, "vendas": 0, "faturamento": 0.0})
            entry["vendas"] += vendas_c
            entry["faturamento"] += fat_c

    top_concorrentes = sorted(
        conc_map.values(),
        key=lambda x: (x["faturamento"], x["vendas"]),
        reverse=True,
    )[:8]

    return {
        "stats": {
            "anuncios_ativos": anuncios_ativos,
            "vendas_hoje": total_vendas,
            "faturamento_bruto": faturamento_bruto,
            "lucro_real": lucro_real,
            "ticket_medio": ticket_medio,
            "pct_full": pct_full,
            "pct_catalogo": pct_cat,
        },
        "vencedor": vencedor,
        "conformes": conformes,
        "para_melhorar": para_melhorar,
        "top_concorrentes": top_concorrentes,
    }


def render_minha_loja_stats_bar(nome_exibicao: str, stats: Dict[str, Any]) -> None:
    """Barra fixa executiva no topo do painel com estatísticas gerais reais de Minha Loja."""
    cor_lucro = "#34D399" if stats["lucro_real"] >= 0 else "#F87171"
    st.markdown(
        f"""
        <div class="glass-card" style="padding: 0.7rem 1.15rem; margin-bottom: 1rem; border-color: rgba(56,189,248,0.35);">
            <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem;">
                <div style="font-size:0.86rem; font-weight:800; color:#F8FAFC;">
                    🏪 Minha Loja ({html_lib.escape(nome_exibicao)}) — Estatísticas Gerais
                </div>
                <div style="display:flex; flex-wrap:wrap; gap:1.15rem; font-size:0.8rem; color:#CBD5E1;">
                    <span>Anúncios Ativos: <strong style="color:#F8FAFC;">{stats['anuncios_ativos']}</strong></span>
                    <span>Vendas Hoje: <strong style="color:#38BDF8;">{stats['vendas_hoje']} un.</strong></span>
                    <span>Faturamento Bruto: <strong style="color:#F8FAFC;">{format_brl(stats['faturamento_bruto'])}</strong></span>
                    <span>Lucro Líquido Real: <strong style="color:{cor_lucro};">{format_brl(stats['lucro_real'])}</strong></span>
                    <span>Ticket Médio: <strong style="color:#F8FAFC;">{format_brl(stats['ticket_medio'])}</strong></span>
                    <span>% no Full: <strong style="color:#34D399;">{stats['pct_full']:.1f}%</strong></span>
                    <span>% Catálogo (Buy Box): <strong style="color:#38BDF8;">{stats['pct_catalogo']:.1f}%</strong></span>
                </div>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )


def render_resumo_executivo(
    usuario: str,
    nome_exibicao: str,
    audit_data: Dict[str, Any],
    df_resumo_hist: pd.DataFrame,
    df_varredura: pd.DataFrame,
) -> None:
    """1ª Aba Principal: 📊 Resumo Executivo + Anúncio Vencedor + Gráficos + Auditoria + Historico_Resumo."""
    st.markdown(
        f"""
        <div class="hero-header">
            <h1 class="hero-title">📊 Resumo Executivo — {html_lib.escape(nome_exibicao)}</h1>
            <p class="hero-subtitle">
                Visão imediata do Anúncio Vencedor, Top Concorrentes, Evolução Histórica e Auditoria 100% Conforme (Brasil · R$).
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    stats = audit_data["stats"]
    vencedor = audit_data["vencedor"]
    conformes = audit_data["conformes"]
    para_melhorar = audit_data["para_melhorar"]
    top_concorrentes = audit_data["top_concorrentes"]

    top_conc_nome = top_concorrentes[0]["nome"] if top_concorrentes else "Nenhum concorrente"
    now_br_str = get_brasilia_now().strftime("%Y-%m-%d %H:%M:%S")
    snapshot_row = [
        usuario,
        now_br_str,
        int(stats["vendas_hoje"]),
        float(stats["faturamento_bruto"]),
        str(vencedor["titulo"]) if vencedor else "Sem anúncio ativo",
        len(conformes),
        len(para_melhorar),
        top_conc_nome,
        json.dumps(stats, ensure_ascii=False),
    ]

    # Persiste snapshot automático 1x por hora/sessão quando há anúncios reais
    session_hour_key = f"resumo_snap_{usuario}_{now_br_str[:13]}"
    if stats["anuncios_ativos"] > 0 and not st.session_state.get(session_hour_key):
        ok_snap, _ = append_executive_summary_to_sheets(snapshot_row)
        if ok_snap:
            st.session_state[session_hour_key] = True

    c_act1, c_act2 = st.columns([3.2, 1.0])
    with c_act2:
        if st.button("💾 Salvar Snapshot Agora", use_container_width=True):
            ok_manual, msg_manual = append_executive_summary_to_sheets(snapshot_row)
            if ok_manual:
                st.success(msg_manual)
                st.rerun()
            else:
                st.error(msg_manual)

    # 1. Card Destaque — 🏆 Anúncio Vencedor
    if vencedor is None:
        st.info(
            f"Nenhum anúncio encontrado para @{usuario} em Configuracao/Historico_Hora. "
            "Cadastre seus anúncios reais (.com.br) na aba ⚡ Batalha de Horário de Pico."
        )
    else:
        badges_html = ""
        if vencedor["catalogo"]:
            badges_html += '<span class="badge badge-info">Catálogo (Buy Box)</span> '
        if vencedor["full"]:
            badges_html += '<span class="badge badge-success">Envio FULL</span>'
        st.markdown(
            f"""
            <div class="glass-card" style="border-color: rgba(16,185,129,0.55); background: linear-gradient(135deg, rgba(6,78,59,0.45), rgba(15,23,42,0.88)); padding:1.25rem 1.4rem; margin-bottom:1rem;">
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem; margin-bottom:0.45rem;">
                    <span class="badge badge-success">🏆 Anúncio Vencedor</span>
                    <span class="badge badge-neutral">{html_lib.escape(vencedor['marketplace'])} · {html_lib.escape(vencedor['grupo_produto'])}</span>
                    {badges_html}
                </div>
                <div style="font-size:1.18rem; font-weight:800; color:#F8FAFC; margin-bottom:0.55rem;">
                    {html_lib.escape(vencedor['titulo'])}
                </div>
                <div style="display:flex; flex-wrap:wrap; gap:1.3rem; font-size:0.88rem; color:#CBD5E1;">
                    <span>Preço: <strong style="color:#F8FAFC;">{format_brl(vencedor['preco'])}</strong></span>
                    <span>Vendas Hoje: <strong style="color:#34D399;">{vencedor['vendas_hoje']} un.</strong></span>
                    <span>Faturamento: <strong style="color:#38BDF8;">{format_brl(vencedor['faturamento_hoje'])}</strong></span>
                    <span>Lucro Líquido Real: <strong style="color:#34D399;">{format_brl(vencedor['lucro_hoje'])}</strong></span>
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )
        b_det, b_clone, _ = st.columns([1.0, 1.0, 2.2])
        with b_det:
            with st.expander("👁️ Ver Detalhes do Vencedor"):
                st.write(f"**Grupo:** {vencedor['grupo_produto']}")
                st.write(f"**Nota média:** {vencedor['nota']:.1f} ★")
                st.write(f"**Estoque atual:** {vencedor['estoque']} un.")
                if vencedor["url"]:
                    st.markdown(f"[Abrir no marketplace (.com.br)]({vencedor['url']})")
        with b_clone:
            if st.button("🧬 Clonar Estrutura na Fábrica", use_container_width=True):
                st.session_state["fabrica_prefill"] = {
                    "produto": vencedor["titulo"],
                    "link": vencedor["url"],
                }
                st.session_state["sidebar_nav_tab"] = "🏭 Fábrica de Anúncios"
                st.rerun()

    # 2. Gráficos Executivos Interativos (Dark Mode)
    g1, g2 = st.columns(2)
    with g1:
        st.markdown("#### 🏆 Ranking Visual dos Top Concorrentes")
        if not top_concorrentes:
            st.info("Sem concorrentes coletados em Catalogo_Lojas ou Historico_Hora ainda.")
        else:
            nomes = [c["nome"][:28] for c in reversed(top_concorrentes)]
            fats = [c["faturamento"] for c in reversed(top_concorrentes)]
            vendas_l = [c["vendas"] for c in reversed(top_concorrentes)]
            fig_comp = go.Figure(
                go.Bar(
                    x=fats,
                    y=nomes,
                    orientation="h",
                    marker=dict(color="#38BDF8"),
                    text=[f"{v} un. · {format_brl(f)}" for v, f in zip(vendas_l, fats)],
                    textposition="auto",
                )
            )
            fig_comp.update_layout(
                template="plotly_dark",
                paper_bgcolor="rgba(15,23,42,0.55)",
                plot_bgcolor="rgba(15,23,42,0.35)",
                margin=dict(l=10, r=15, t=15, b=20),
                height=310,
                xaxis_title="Faturamento Bruto Est. (R$)",
            )
            st.plotly_chart(fig_comp, use_container_width=True)

    with g2:
        st.markdown("#### 📈 Curva Histórica de Evolução (Historico_Resumo)")
        if df_resumo_hist.empty:
            st.info("Sem histórico salvo em Historico_Resumo ainda.")
        else:
            df_plot = df_resumo_hist.copy()
            df_plot["Total_Vendas_Hoje"] = df_plot["Total_Vendas_Hoje"].apply(lambda x: parse_int(x, 0))
            df_plot["Qtd_Conformes_100"] = df_plot["Qtd_Conformes_100"].apply(lambda x: parse_int(x, 0))
            df_plot = df_plot.sort_values("Data_Hora").tail(20)
            fig_evo = go.Figure()
            fig_evo.add_trace(
                go.Scatter(
                    x=df_plot["Data_Hora"],
                    y=df_plot["Total_Vendas_Hoje"],
                    name="Vendas Hoje",
                    mode="lines+markers",
                    line=dict(color="#38BDF8", width=2.5),
                )
            )
            fig_evo.add_trace(
                go.Scatter(
                    x=df_plot["Data_Hora"],
                    y=df_plot["Qtd_Conformes_100"],
                    name="100% Conformes",
                    mode="lines+markers",
                    line=dict(color="#10B981", width=2.5),
                )
            )
            fig_evo.update_layout(
                template="plotly_dark",
                paper_bgcolor="rgba(15,23,42,0.55)",
                plot_bgcolor="rgba(15,23,42,0.35)",
                margin=dict(l=10, r=15, t=15, b=20),
                height=310,
                legend=dict(orientation="h", yanchor="bottom", y=1.02),
            )
            st.plotly_chart(fig_evo, use_container_width=True)

    # 3. Auditoria Automática dos Meus Anúncios
    col_ok, col_fix = st.columns(2)
    with col_ok:
        st.markdown(f"#### 🟢 Meus Anúncios 100% Conformes ({len(conformes)})")
        if not conformes:
            st.caption("Nenhum anúncio atingiu 100% de conformidade simultânea ainda.")
        for item in conformes:
            st.markdown(
                f"""
                <div class="glass-card" style="border-color: rgba(16,185,129,0.45); padding:0.95rem 1.05rem; margin-bottom:0.7rem;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
                        <strong style="color:#F8FAFC; font-size:0.92rem;">{html_lib.escape(item['titulo'])}</strong>
                        <span class="badge badge-success">100% Conforme</span>
                    </div>
                    <div style="font-size:0.78rem; color:#94A3B8; margin-top:0.3rem;">
                        {html_lib.escape(item['marketplace'])} · Preço: {format_brl(item['preco'])} · Vendas: {item['vendas_hoje']} un. · Lucro: {format_brl(item['lucro_hoje'])}
                    </div>
                </div>
                """,
                unsafe_allow_html=True,
            )

    with col_fix:
        st.markdown(f"#### 🟠 Meus Anúncios para Melhorar ({len(para_melhorar)})")
        if not para_melhorar:
            st.caption("Nenhum anúncio pendente de otimização.")
        for idx_fix, item in enumerate(para_melhorar):
            tags_html = " ".join(
                f'<span class="badge {"badge-danger" if ("Catálogo" in m or "zerado" in m) else "badge-warning"}">{html_lib.escape(m)}</span>'
                for m in item["motivos"]
            )
            st.markdown(
                f"""
                <div class="glass-card" style="border-color: rgba(245,158,11,0.45); padding:0.95rem 1.05rem; margin-bottom:0.35rem;">
                    <div style="font-weight:700; color:#F8FAFC; font-size:0.92rem; margin-bottom:0.35rem;">
                        {html_lib.escape(item['titulo'])}
                    </div>
                    <div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-bottom:0.35rem;">
                        {tags_html}
                    </div>
                    <div style="font-size:0.78rem; color:#94A3B8;">
                        {html_lib.escape(item['marketplace'])} · Meu Preço: {format_brl(item['preco'])} · Vendas: {item['vendas_hoje']} un.
                    </div>
                </div>
                """,
                unsafe_allow_html=True,
            )
            if st.button(
                "⚡ Otimizar Agora",
                key=f"opt_now_{idx_fix}_{item['grupo_produto']}",
                use_container_width=True,
            ):
                st.session_state["resgate_prefill"] = {
                    "titulo": item["titulo"],
                    "preco": item["preco"],
                    "vendas": item["vendas_hoje"],
                    "suspeita": " | ".join(item["motivos"]),
                }
                st.session_state["sidebar_nav_tab"] = "🚑 Resgate de Anúncio"
                st.rerun()

    if not df_varredura.empty:
        st.markdown("#### 🔎 Últimas Varreduras de Mercado (.com.br)")
        st.dataframe(df_varredura.tail(10), use_container_width=True, hide_index=True)


# ==============================================================================
# ABA 1: BATALHA DE HORÁRIO DE PICO + PDF + CADASTRO NA CONFIGURACAO
# ==============================================================================


def generate_executive_pdf(
    nome_exibicao: str,
    data_ref: str,
    faturamento: float,
    lucro: float,
    ticket_medio: float,
    total_vendas: int,
    df_resumo: pd.DataFrame,
) -> bytes:
    """Gera relatório executivo em PDF usando fpdf2."""
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()

    # Cabeçalho
    pdf.set_fill_color(11, 15, 25)
    pdf.rect(0, 0, 210, 34, "F")
    pdf.set_text_color(248, 250, 252)
    pdf.set_font("Helvetica", "B", 16)
    pdf.set_xy(12, 10)
    pdf.cell(0, 8, safe_latin1("Radar Pet Pro - Relatorio Executivo de Performance"), ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.set_x(12)
    now_str = get_brasilia_now().strftime("%d/%m/%Y %H:%M")
    pdf.cell(
        0,
        6,
        safe_latin1(
            f"Conta: {nome_exibicao} | Periodo: {data_ref} | Gerado em: {now_str} (BRT)"
        ),
        ln=True,
    )

    # KPIs
    pdf.set_text_color(15, 23, 42)
    pdf.ln(14)
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, safe_latin1("Indicadores Principais (Meus Anuncios)"), ln=True)
    pdf.ln(2)

    kpis = [
        ("Faturamento no Periodo", format_brl(faturamento)),
        ("Lucro Liquido Estimado", format_brl(lucro)),
        ("Ticket Medio", format_brl(ticket_medio)),
        ("Total de Vendas", f"{total_vendas} un."),
    ]
    pdf.set_font("Helvetica", "", 10)
    for label, val in kpis:
        pdf.set_fill_color(241, 245, 249)
        pdf.cell(90, 8, safe_latin1(f"  {label}"), border=1, fill=True)
        pdf.set_font("Helvetica", "B", 10)
        pdf.cell(95, 8, safe_latin1(f"  {val}"), border=1, ln=True)
        pdf.set_font("Helvetica", "", 10)

    # Tabela por Grupo de Produto
    pdf.ln(8)
    pdf.set_font("Helvetica", "B", 12)
    pdf.cell(0, 8, safe_latin1("Desempenho por Grupo de Produto"), ln=True)
    pdf.ln(2)

    if df_resumo.empty:
        pdf.set_font("Helvetica", "I", 10)
        pdf.cell(0, 8, safe_latin1("Sem registros para o periodo selecionado."), ln=True)
    else:
        pdf.set_font("Helvetica", "B", 9)
        pdf.set_fill_color(30, 41, 59)
        pdf.set_text_color(255, 255, 255)
        pdf.cell(55, 8, safe_latin1("Grupo Produto"), border=1, fill=True)
        pdf.cell(32, 8, safe_latin1("Tipo"), border=1, fill=True)
        pdf.cell(23, 8, safe_latin1("Vendas"), border=1, fill=True, align="R")
        pdf.cell(38, 8, safe_latin1("Faturamento"), border=1, fill=True, align="R")
        pdf.cell(37, 8, safe_latin1("Lucro Liq."), border=1, fill=True, align="R", ln=True)

        pdf.set_font("Helvetica", "", 8.5)
        pdf.set_text_color(15, 23, 42)
        for _, row in df_resumo.head(30).iterrows():
            pdf.cell(55, 7, safe_latin1(str(row["Grupo_Produto"])[:28]), border=1)
            pdf.cell(32, 7, safe_latin1(str(row["Tipo"])[:16]), border=1)
            pdf.cell(23, 7, safe_latin1(str(int(row["Vendas"]))), border=1, align="R")
            pdf.cell(38, 7, safe_latin1(format_brl(float(row["Faturamento"]))), border=1, align="R")
            pdf.cell(37, 7, safe_latin1(format_brl(float(row["Lucro"]))), border=1, align="R", ln=True)

    output = pdf.output(dest="S")
    if isinstance(output, str):
        return output.encode("latin-1")
    return bytes(output)


def render_add_config_expander(usuario: str) -> None:
    """Formulário expansível para cadastrar novos links/produtos direto na aba Configuracao."""
    with st.expander("➕ Adicionar Novo Link / Produto à Planilha (Configuracao)", expanded=False):
        with st.form("add_config_form", clear_on_submit=True):
            c1, c2, c3 = st.columns([1, 1.4, 1.1])
            tipo = c1.selectbox("Tipo de Anúncio", ["Meu Anuncio", "Concorrente"])
            grupo = c2.text_input(
                "Grupo do Produto",
                placeholder="ex: Tapete Higiênico 30un",
                help="Use o mesmo nome de grupo para comparar seu anúncio com seus concorrentes.",
            )
            marketplace = c3.selectbox(
                "Marketplace (Brasil)",
                ["Mercado Livre", "Shopee", "Magalu"],
            )

            url = st.text_input(
                "URL Pública do Anúncio (somente .com.br)",
                placeholder="https://produto.mercadolivre.com.br/MLB-...",
            )

            f1, f2, f3, f4, f5 = st.columns(5)
            meu_custo = f1.number_input("Meu Custo (R$)", min_value=0.0, value=0.0, step=1.0)
            imposto_pct = f2.number_input("Imposto (%)", min_value=0.0, max_value=100.0, value=6.0, step=0.5)
            comissao_pct = f3.number_input("Comissão (%)", min_value=0.0, max_value=100.0, value=12.0, step=0.5)
            taxa_fixa = f4.number_input("Taxa Fixa (R$)", min_value=0.0, value=0.0, step=0.5)
            frete_est = f5.number_input("Frete Est. (R$)", min_value=0.0, value=0.0, step=1.0)

            submitted = st.form_submit_button(
                "Salvar na aba Configuracao", type="primary", use_container_width=True
            )
            if submitted:
                if not grupo.strip():
                    st.warning("Informe o Grupo do Produto.")
                elif not is_allowed_brazil_marketplace_url(url):
                    st.error(
                        "Consulta bloqueada: informe apenas domínios do Brasil "
                        "(mercadolivre.com.br, shopee.com.br ou magazineluiza.com.br)."
                    )
                else:
                    row_to_save = [
                        usuario,
                        tipo,
                        grupo.strip(),
                        marketplace,
                        url.strip(),
                        round(float(meu_custo), 2),
                        round(float(imposto_pct), 2),
                        round(float(comissao_pct), 2),
                        round(float(taxa_fixa), 2),
                        round(float(frete_est), 2),
                    ]
                    with st.spinner("Salvando configuração no Google Sheets..."):
                        ok, msg = append_config_row_to_sheets(row_to_save)
                    if ok:
                        st.success(msg)
                        st.rerun()
                    else:
                        st.error(msg)


def render_batalha_horario_pico(
    usuario: str, nome_exibicao: str, df_hist: pd.DataFrame, df_cfg: pd.DataFrame
) -> None:
    """Aba 1: Batalha de Horário de Pico, KPIs, Área Sobreposta Plotly, PDF e Cadastro."""
    st.markdown(
        """
        <div class="hero-header">
            <h1 class="hero-title">⚡ Batalha de Horário de Pico</h1>
            <p class="hero-subtitle">
                Acompanhe faturamento, lucro líquido e o ritmo de vendas hora a hora (00h–23h) frente à concorrência.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    render_add_config_expander(usuario)

    fc1, fc2 = st.columns([3.0, 1.2], vertical_alignment="center")
    with fc1:
        st.caption("Coleta direta 100% real nos marketplaces brasileiros (.com.br) gravando direto em `Historico_Hora`.")
    with fc2:
        if st.button("🔄 Forçar Coleta Agora", type="primary", use_container_width=True, key="force_collect_batalha_btn"):
            with st.spinner("Executando varredura imediata nas URLs brasileiras (.com.br)..."):
                ok_fc, msg_fc = force_collect_user_history_py(usuario)
            if ok_fc:
                st.success(msg_fc)
                st.rerun()
            else:
                st.warning(msg_fc)

    hoje_str = get_brasilia_now().strftime("%Y-%m-%d")

    if df_hist.empty:
        st.info(
            "Ainda não existem coletas em Historico_Hora para o seu usuário. "
            "Cadastre anúncios acima e clique em '🔄 Forçar Coleta Agora' para coletar os dados em tempo real."
        )
        return

    # Filtros de período e grupo
    f_col1, f_col2, f_col3 = st.columns([1.1, 1.3, 1.0])
    available_days = sorted(
        [d for d in df_hist["Data_Dia"].unique().tolist() if d], reverse=True
    )
    periodo_opcoes = ["Hoje (" + hoje_str + ")", "Últimos 7 dias", "Todo o histórico"]
    if available_days and hoje_str not in available_days:
        periodo_opcoes.insert(1, f"Último dia com dados ({available_days[0]})")

    sel_periodo = f_col1.selectbox("Período de Análise", periodo_opcoes)
    grupos_disp = ["Todos"] + sorted(
        [g for g in df_hist["Grupo_Produto"].dropna().unique().tolist() if str(g).strip()]
    )
    sel_grupo = f_col2.selectbox("Filtrar por Grupo de Produto", grupos_disp)

    df_view = df_hist.copy()
    if sel_grupo != "Todos":
        df_view = df_view[df_view["Grupo_Produto"] == sel_grupo]

    if sel_periodo.startswith("Hoje"):
        df_kpi = df_view[df_view["Data_Dia"] == hoje_str]
        label_periodo = f"Hoje ({hoje_str})"
    elif sel_periodo.startswith("Último dia com dados"):
        last_day = available_days[0]
        df_kpi = df_view[df_view["Data_Dia"] == last_day]
        label_periodo = last_day
    elif sel_periodo == "Últimos 7 dias":
        cutoff = (get_brasilia_now() - pd.Timedelta(days=6)).strftime("%Y-%m-%d")
        df_kpi = df_view[df_view["Data_Dia"] >= cutoff]
        label_periodo = "Últimos 7 dias"
    else:
        df_kpi = df_view
        label_periodo = "Histórico Completo"

    df_meus = df_kpi[df_kpi["Tipo_Norm"] == "meu anuncio"]
    df_conc = df_kpi[df_kpi["Tipo_Norm"] != "meu anuncio"]

    faturamento_hoje = float(df_meus["Faturamento_Hora"].sum()) if not df_meus.empty else 0.0
    lucro_hoje = float(df_meus["Lucro_Liquido_Hora"].sum()) if not df_meus.empty else 0.0
    total_vendas = int(df_meus["Vendas_na_Hora"].sum()) if not df_meus.empty else 0
    ticket_medio = (faturamento_hoje / total_vendas) if total_vendas > 0 else 0.0
    margem_pct = (lucro_hoje / faturamento_hoje * 100.0) if faturamento_hoje > 0 else 0.0
    vendas_conc = int(df_conc["Vendas_na_Hora"].sum()) if not df_conc.empty else 0

    # Resumo para PDF
    df_resumo_pdf = (
        df_kpi.groupby(["Grupo_Produto", "Tipo"], as_index=False)
        .agg(
            Vendas=("Vendas_na_Hora", "sum"),
            Faturamento=("Faturamento_Hora", "sum"),
            Lucro=("Lucro_Liquido_Hora", "sum"),
        )
        .sort_values("Faturamento", ascending=False)
    )

    with f_col3:
        st.markdown("<div style='height: 1.7rem;'></div>", unsafe_allow_html=True)
        pdf_bytes = generate_executive_pdf(
            nome_exibicao=nome_exibicao,
            data_ref=label_periodo,
            faturamento=faturamento_hoje,
            lucro=lucro_hoje,
            ticket_medio=ticket_medio,
            total_vendas=total_vendas,
            df_resumo=df_resumo_pdf,
        )
        st.download_button(
            label="📄 Exportar Relatório PDF",
            data=pdf_bytes,
            file_name=f"relatorio_pet_bi_{hoje_str}.pdf",
            mime="application/pdf",
            use_container_width=True,
        )

    # 4 KPIs Executivos
    k1, k2, k3, k4 = st.columns(4)
    with k1:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">Faturamento Hoje</div>
                <div class="kpi-value">{format_brl(faturamento_hoje)}</div>
                <div class="kpi-sub">Período: <strong style="color:#38BDF8;">{label_periodo}</strong></div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with k2:
        cor_lucro = "#34D399" if lucro_hoje >= 0 else "#F87171"
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">Lucro Líquido</div>
                <div class="kpi-value" style="color:{cor_lucro};">{format_brl(lucro_hoje)}</div>
                <div class="kpi-sub">Margem líquida: <strong>{margem_pct:.1f}%</strong></div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with k3:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">Ticket Médio</div>
                <div class="kpi-value">{format_brl(ticket_medio)}</div>
                <div class="kpi-sub">Por pedido convertido</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with k4:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">Total Vendas</div>
                <div class="kpi-value">{total_vendas} un.</div>
                <div class="kpi-sub">Concorrentes: <strong>{vendas_conc} un.</strong></div>
            </div>
            """,
            unsafe_allow_html=True,
        )

    st.markdown("<div style='height: 1.2rem;'></div>", unsafe_allow_html=True)

    # Gráfico de Área Curva Sobreposta (00h - 23h)
    horas_idx = list(range(24))
    horas_labels = [f"{h:02d}h" for h in horas_idx]

    meus_por_hora = (
        df_meus.groupby("Hora_Int")["Vendas_na_Hora"].sum().reindex(horas_idx, fill_value=0)
        if not df_meus.empty
        else pd.Series(0, index=horas_idx)
    )
    conc_por_hora = (
        df_conc.groupby("Hora_Int")["Vendas_na_Hora"].sum().reindex(horas_idx, fill_value=0)
        if not df_conc.empty
        else pd.Series(0, index=horas_idx)
    )

    fig = go.Figure()
    fig.add_trace(
        go.Scatter(
            x=horas_labels,
            y=meus_por_hora.values,
            name="Meu Anúncio",
            mode="lines+markers",
            line=dict(color="#38BDF8", width=3, shape="spline", smoothing=0.85),
            marker=dict(size=6, color="#38BDF8"),
            fill="tozeroy",
            fillcolor="rgba(56, 189, 248, 0.20)",
            hovertemplate="<b>Meu Anúncio</b><br>Hora: %{x}<br>Vendas: %{y} un.<extra></extra>",
        )
    )
    fig.add_trace(
        go.Scatter(
            x=horas_labels,
            y=conc_por_hora.values,
            name="Concorrente",
            mode="lines+markers",
            line=dict(color="#F59E0B", width=3, shape="spline", smoothing=0.85),
            marker=dict(size=6, color="#F59E0B"),
            fill="tozeroy",
            fillcolor="rgba(245, 158, 11, 0.16)",
            hovertemplate="<b>Concorrente</b><br>Hora: %{x}<br>Vendas: %{y} un.<extra></extra>",
        )
    )

    fig.update_layout(
        title=dict(
            text="Batalha de Horário de Pico — Volume de Vendas por Hora (00h–23h)",
            font=dict(size=16, color="#F8FAFC", family="Inter"),
            x=0.01,
        ),
        paper_bgcolor="rgba(15, 23, 42, 0.45)",
        plot_bgcolor="rgba(0, 0, 0, 0)",
        font=dict(color="#CBD5E1", family="Inter"),
        xaxis=dict(
            title="Horário (Brasília)",
            gridcolor="rgba(51, 65, 85, 0.45)",
            zeroline=False,
        ),
        yaxis=dict(
            title="Vendas Estimadas (un.)",
            gridcolor="rgba(51, 65, 85, 0.45)",
            zeroline=False,
            rangemode="tozero",
        ),
        legend=dict(
            orientation="h",
            yanchor="bottom",
            y=1.02,
            xanchor="right",
            x=1,
            bgcolor="rgba(0,0,0,0)",
        ),
        hovermode="x unified",
        margin=dict(l=30, r=20, t=60, b=35),
        height=410,
    )

    st.plotly_chart(fig, use_container_width=True)

    # Resumo operacional
    if not df_kpi.empty:
        pico_meu = horas_labels[int(meus_por_hora.idxmax())] if meus_por_hora.max() > 0 else "—"
        pico_conc = horas_labels[int(conc_por_hora.idxmax())] if conc_por_hora.max() > 0 else "—"
        st.markdown(
            f"""
            <div class="glass-card" style="margin-top:0.5rem;">
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:1rem; align-items:center;">
                    <div>
                        <span class="badge badge-info">Horário de Pico (Meu Anúncio): {pico_meu}</span>
                        &nbsp;
                        <span class="badge badge-warning">Horário de Pico (Concorrente): {pico_conc}</span>
                    </div>
                    <div style="font-size:0.85rem; color:#94A3B8;">
                        Links ativos configurados: <strong style="color:#F8FAFC;">{len(df_cfg)}</strong>
                    </div>
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )


# ==============================================================================
# ABA 2: COMPARATIVO DIRETO & ALERTAS
# ==============================================================================


def build_comparative_rows(df_hist: pd.DataFrame) -> List[Dict[str, Any]]:
    """
    Consolida por Grupo_Produto os dados lado a lado (Meu Anúncio vs Concorrente),
    vendas hoje, horário de pico, status Full/Catálogo e alertas inteligentes.
    """
    if df_hist.empty:
        return []

    hoje_str = get_brasilia_now().strftime("%Y-%m-%d")
    df_sorted = df_hist.sort_values("Data_Hora")

    grupos = sorted(
        [g for g in df_sorted["Grupo_Produto"].dropna().unique().tolist() if str(g).strip()]
    )

    rows: List[Dict[str, Any]] = []
    for grupo in grupos:
        df_g = df_sorted[df_sorted["Grupo_Produto"] == grupo]
        df_meu = df_g[df_g["Tipo_Norm"] == "meu anuncio"]
        df_conc = df_g[df_g["Tipo_Norm"] != "meu anuncio"]

        # Última leitura
        last_meu = df_meu.iloc[-1] if not df_meu.empty else None
        # Para concorrente, pega a última leitura de cada concorrente distinto (por título) ou o principal
        if not df_conc.empty:
            latest_concs = df_conc.groupby("Titulo", as_index=False).tail(1)
            # Seleciona concorrente com menor preço ativo ou o mais recente
            active_concs = latest_concs[latest_concs["Preco"] > 0]
            ref_conc = (
                active_concs.sort_values("Preco").iloc[0]
                if not active_concs.empty
                else latest_concs.iloc[-1]
            )
            conc_estoque_total = int(latest_concs["Estoque_Atual"].sum())
            conc_any_zero = bool((latest_concs["Estoque_Atual"] == 0).any())
        else:
            ref_conc = None
            conc_estoque_total = 0
            conc_any_zero = False

        meu_preco = float(last_meu["Preco"]) if last_meu is not None else 0.0
        conc_preco = float(ref_conc["Preco"]) if ref_conc is not None else 0.0
        meu_estoque = int(last_meu["Estoque_Atual"]) if last_meu is not None else 0

        # Vendas hoje
        df_g_hoje = df_g[df_g["Data_Dia"] == hoje_str]
        if df_g_hoje.empty and not df_g.empty:
            ultimo_dia = df_g["Data_Dia"].max()
            df_g_hoje = df_g[df_g["Data_Dia"] == ultimo_dia]

        vendas_meu = int(
            df_g_hoje[df_g_hoje["Tipo_Norm"] == "meu anuncio"]["Vendas_na_Hora"].sum()
        )
        vendas_conc = int(
            df_g_hoje[df_g_hoje["Tipo_Norm"] != "meu anuncio"]["Vendas_na_Hora"].sum()
        )

        # Horário de pico (geral do grupo ou do meu anúncio)
        pico_series = df_g.groupby("Hora_Int")["Vendas_na_Hora"].sum()
        if not pico_series.empty and pico_series.max() > 0:
            horario_pico = f"{int(pico_series.idxmax()):02d}h"
        else:
            horario_pico = "—"

        meu_full = str(last_meu["Full"]) if last_meu is not None else "—"
        conc_full = str(ref_conc["Full"]) if ref_conc is not None else "—"
        meu_cat = str(last_meu["Catalogo"]) if last_meu is not None else "—"
        conc_cat = str(ref_conc["Catalogo"]) if ref_conc is not None else "—"

        # Alertas inteligentes
        alerts: List[Tuple[str, str]] = []
        if ref_conc is not None and (conc_estoque_total == 0 or conc_any_zero):
            alerts.append(
                ("Concorrente zerou estoque - oportunidade de subir preço", "success")
            )
        if last_meu is not None and meu_estoque == 0:
            alerts.append(("Seu estoque zerou - reposição urgente", "danger"))
        elif last_meu is not None and 0 < meu_estoque <= 5:
            alerts.append((f"Estoque baixo ({meu_estoque} un.)", "warning"))

        if meu_preco > 0 and conc_preco > 0:
            diff_pct = (meu_preco - conc_preco) / conc_preco * 100.0
            if diff_pct > 5.0:
                alerts.append((f"Seu preço +{diff_pct:.1f}% acima do concorrente", "warning"))
            elif diff_pct < -5.0:
                alerts.append((f"Vantagem de preço ({diff_pct:.1f}%)", "info"))

        if normalize_text(conc_full) == "sim" and normalize_text(meu_full) != "sim":
            alerts.append(("Concorrente no FULL e você fora do FULL", "danger"))

        if normalize_text(meu_cat) == "sim" or normalize_text(conc_cat) == "sim":
            alerts.append(("Anúncio em Catálogo", "info"))

        if not alerts:
            alerts.append(("Equilíbrio competitivo", "neutral"))

        rows.append(
            {
                "grupo": grupo,
                "marketplace": str(last_meu["Marketplace"]) if last_meu is not None else (str(ref_conc["Marketplace"]) if ref_conc is not None else "—"),
                "meu_preco": meu_preco,
                "conc_preco": conc_preco,
                "meu_estoque": meu_estoque,
                "conc_estoque": conc_estoque_total,
                "vendas_meu": vendas_meu,
                "vendas_conc": vendas_conc,
                "horario_pico": horario_pico,
                "meu_full": meu_full,
                "conc_full": conc_full,
                "meu_cat": meu_cat,
                "conc_cat": conc_cat,
                "alerts": alerts,
            }
        )

    return rows


def render_comparativo_alertas(df_hist: pd.DataFrame) -> None:
    """Aba 2: Comparativo Direto & Alertas por Grupo_Produto."""
    st.markdown(
        """
        <div class="hero-header">
            <h1 class="hero-title">🎯 Comparativo Direto & Alertas</h1>
            <p class="hero-subtitle">
                Visão lado a lado por Grupo de Produto entre seus anúncios e concorrentes, com alertas automáticos de estoque e preço.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    if df_hist.empty:
        st.info("Sem histórico disponível para comparar. Aguarde a primeira coleta do monitor.")
        return

    comp_rows = build_comparative_rows(df_hist)
    if not comp_rows:
        st.info("Nenhum Grupo_Produto encontrado no histórico do usuário.")
        return

    # Resumo de alertas críticos no topo
    oportunidades = sum(
        1 for r in comp_rows for msg, sev in r["alerts"] if sev == "success"
    )
    criticos = sum(
        1 for r in comp_rows for msg, sev in r["alerts"] if sev == "danger"
    )
    atencao = sum(
        1 for r in comp_rows for msg, sev in r["alerts"] if sev == "warning"
    )

    c1, c2, c3 = st.columns(3)
    with c1:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">Oportunidades de Margem</div>
                <div class="kpi-value" style="color:#34D399;">{oportunidades}</div>
                <div class="kpi-sub">Concorrentes sem estoque</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with c2:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">Alertas de Atenção</div>
                <div class="kpi-value" style="color:#FBBF24;">{atencao}</div>
                <div class="kpi-sub">Desvio de preço ou estoque baixo</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with c3:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">Alertas Críticos</div>
                <div class="kpi-value" style="color:#F87171;">{criticos}</div>
                <div class="kpi-sub">Ruptura de estoque ou desvantagem FULL</div>
            </div>
            """,
            unsafe_allow_html=True,
        )

    st.markdown("<div style='height: 1.1rem;'></div>", unsafe_allow_html=True)

    # Tabela HTML Glassmorphism
    html_rows: List[str] = []
    for r in comp_rows:
        meu_p_txt = format_brl(r["meu_preco"]) if r["meu_preco"] > 0 else "—"
        conc_p_txt = format_brl(r["conc_preco"]) if r["conc_preco"] > 0 else "—"
        if r["conc_preco"] > 0:
            roas_conc = estimate_competitor_approx_roas_py(
                preco=float(r["conc_preco"]),
                marketplace=str(r["marketplace"]),
                full=(normalize_text(r["conc_full"]) == "sim"),
                catalogo=(normalize_text(r["conc_cat"]) == "sim"),
                vendas_est=int(r["vendas_conc"]),
                preco_ref=float(r["meu_preco"]) if r["meu_preco"] > 0 else float(r["conc_preco"]),
            )
            roas_conc_html = (
                f'<strong style="color:#FBBF24;">~{roas_conc["roas_aproximado"]:.1f}x</strong><br/>'
                f'<span style="font-size:0.74rem; color:#94A3B8;">ACOS {roas_conc["acos_aproximado_pct"]:.1f}% · {roas_conc["nivel_escala_ads"]}</span>'
            )
        else:
            roas_conc_html = '<span style="color:#64748B;">—</span>'

        full_meu_badge = (
            '<span class="badge badge-success">Meu: FULL</span>'
            if normalize_text(r["meu_full"]) == "sim"
            else '<span class="badge badge-neutral">Meu: Normal</span>'
        )
        full_conc_badge = (
            '<span class="badge badge-info">Conc: FULL</span>'
            if normalize_text(r["conc_full"]) == "sim"
            else '<span class="badge badge-neutral">Conc: Normal</span>'
        )

        cat_meu_badge = (
            '<span class="badge badge-info">Meu: Catálogo</span>'
            if normalize_text(r["meu_cat"]) == "sim"
            else '<span class="badge badge-neutral">Meu: Clássico</span>'
        )
        cat_conc_badge = (
            '<span class="badge badge-warning">Conc: Catálogo</span>'
            if normalize_text(r["conc_cat"]) == "sim"
            else '<span class="badge badge-neutral">Conc: Clássico</span>'
        )

        alerts_html = "<br/>".join(
            f'<span class="badge badge-{sev}" style="margin:2px 0;">{msg}</span>'
            for msg, sev in r["alerts"]
        )

        html_rows.append(
            f"""
            <tr>
                <td>
                    <strong style="color:#F8FAFC;">{r['grupo']}</strong><br/>
                    <span style="font-size:0.78rem; color:#94A3B8;">{r['marketplace']}</span>
                </td>
                <td>
                    <strong style="color:#38BDF8;">{meu_p_txt}</strong><br/>
                    <span style="font-size:0.77rem; color:#94A3B8;">Est: {r['meu_estoque']} un.</span>
                </td>
                <td>
                    <strong style="color:#F59E0B;">{conc_p_txt}</strong><br/>
                    <span style="font-size:0.77rem; color:#94A3B8;">Est: {r['conc_estoque']} un.</span>
                </td>
                <td>{roas_conc_html}</td>
                <td>
                    <strong style="color:#34D399;">{r['vendas_meu']} un.</strong>
                    <span style="color:#64748B;">vs</span>
                    <strong style="color:#FBBF24;">{r['vendas_conc']} un.</strong>
                </td>
                <td><span class="badge badge-info">{r['horario_pico']}</span></td>
                <td>{full_meu_badge}<br/><div style="height:4px;"></div>{full_conc_badge}</td>
                <td>{cat_meu_badge}<br/><div style="height:4px;"></div>{cat_conc_badge}</td>
                <td>{alerts_html}</td>
            </tr>
            """
        )

    table_html = f"""
    <div class="exec-table-wrap">
        <table class="exec-table">
            <thead>
                <tr>
                    <th>Grupo do Produto</th>
                    <th>Meu Preço</th>
                    <th>Concorrente</th>
                    <th>ROAS Aprox. (Conc.)</th>
                    <th>Vendas Hoje (Meu vs Conc)</th>
                    <th>Horário Pico</th>
                    <th>Status FULL</th>
                    <th>Catálogo</th>
                    <th>Alertas Inteligentes</th>
                </tr>
            </thead>
            <tbody>
                {"".join(html_rows)}
            </tbody>
        </table>
    </div>
    """
    st.markdown(table_html, unsafe_allow_html=True)


# ==============================================================================
# ABA 3: RADAR NICHO PET (MINERADOR PÚBLICO MERCADO LIVRE)
# ==============================================================================


RADAR_PLATFORM_OPTIONS: List[Tuple[str, str, Tuple[str, ...]]] = [
    ("Mercado Livre Brasil (mercadolivre.com.br)", "mercadolivre", ("mercadolivre.com.br",)),
    ("Shopee Brasil (shopee.com.br)", "shopee", ("shopee.com.br",)),
    ("Magalu Brasil (magazineluiza.com.br)", "magalu", ("magazineluiza.com.br",)),
    (
        "Todos os Marketplaces BR",
        "todos",
        ("mercadolivre.com.br", "shopee.com.br", "magazineluiza.com.br"),
    ),
]

_RADAR_STOPWORDS = {
    "de",
    "da",
    "do",
    "dos",
    "das",
    "para",
    "pra",
    "com",
    "sem",
    "em",
    "no",
    "na",
    "nos",
    "nas",
    "por",
    "e",
    "o",
    "a",
    "os",
    "as",
    "um",
    "uma",
    "kit",
    "pct",
    "pacote",
}


def _normalize_radar_text(text: str) -> str:
    nfd = unicodedata.normalize("NFD", str(text or ""))
    no_accents = "".join(ch for ch in nfd if unicodedata.category(ch) != "Mn").lower()
    no_accents = re.sub(r"(\d),(\d)", r"\1.\2", no_accents)
    no_accents = re.sub(
        r"(\d+(?:\.\d+)?)\s*(kg|g|ml|l|un|unidades|unidade|cm|mm)\b",
        r"\1\2",
        no_accents,
    )
    cleaned = re.sub(r"[^a-z0-9.\s]", " ", no_accents)
    return re.sub(r"\s+", " ", cleaned).strip()


def _stem_pt_token(token: str) -> str:
    if token.endswith("oes") and len(token) > 5:
        return f"{token[:-3]}ao"
    if token.endswith("aes") and len(token) > 5:
        return f"{token[:-3]}ao"
    if token.endswith("s") and len(token) > 4 and not re.search(r"\d", token):
        return token[:-1]
    return token


def _is_quantity_token(token: str) -> bool:
    return bool(
        re.match(r"^\d+(?:\.\d+)?(?:kg|g|ml|l|un|unidades|unidade|cm|mm)$", token)
        or re.match(r"^\d+(?:\.\d+)?$", token)
    )


def matches_search_query_strictly(query: str, title: str) -> bool:
    norm_query = _normalize_radar_text(query)
    norm_title = _normalize_radar_text(title)
    if not norm_query or not norm_title:
        return False

    q_tokens = [
        t for t in norm_query.split(" ") if len(t) >= 2 and t not in _RADAR_STOPWORDS
    ]
    if not q_tokens:
        return False

    t_tokens = norm_title.split(" ")
    t_stems = {_stem_pt_token(t) for t in t_tokens}
    padded_title = f" {norm_title} "

    def _token_matches(qt: str) -> bool:
        if _is_quantity_token(qt):
            if re.search(rf"(^|\s){re.escape(qt)}(\s|$)", norm_title):
                return True
            if qt.endswith("unidades"):
                return f" {qt[:-8]}un " in padded_title
            if qt.endswith("un"):
                return f" {qt[:-2]}unidades " in padded_title
            return False
        qs = _stem_pt_token(qt)
        if qt in t_tokens or qs in t_stems:
            return True
        return any(
            len(tt) >= 4 and len(qs) >= 4 and (tt.startswith(qs) or qs.startswith(tt))
            for tt in t_tokens
        )

    matched = 0
    for qt in q_tokens:
        ok = _token_matches(qt)
        if _is_quantity_token(qt) and not ok:
            return False
        if ok:
            matched += 1

    if len(q_tokens) <= 4:
        return matched == len(q_tokens)

    core_tokens = [t for t in q_tokens if not _is_quantity_token(t)][:2]
    if not all(_token_matches(ct) for ct in core_tokens):
        return False
    return matched >= math.ceil(len(q_tokens) * 0.85)


def matches_radar_platform_url(url: str, platform_key: str) -> bool:
    if not is_allowed_brazil_marketplace_url(url):
        return False
    host = (urlparse(url).hostname or "").lower().rstrip(".")
    is_ml = host == "mercadolivre.com.br" or host.endswith(".mercadolivre.com.br")
    is_shopee = host == "shopee.com.br" or host.endswith(".shopee.com.br")
    is_magalu = host == "magazineluiza.com.br" or host.endswith(".magazineluiza.com.br")
    if platform_key == "mercadolivre":
        return is_ml
    if platform_key == "shopee":
        return is_shopee
    if platform_key == "magalu":
        return is_magalu
    return is_ml or is_shopee or is_magalu


def calculate_ranking_temperature(
    preco: float,
    median_preco: float,
    nota: float,
    vendas_ou_avaliacoes: int,
    is_full: bool,
    is_catalogo: bool,
) -> Dict[str, Any]:
    vol = max(0, int(vendas_ou_avaliacoes or 0))
    volume_score = min(38, round(math.log10(vol + 1) * 14)) if vol > 0 else 0

    clean_rating = max(0.0, min(5.0, float(nota or 0.0)))
    rating_score = (
        max(0, min(22, round(((clean_rating - 2.5) / 2.5) * 22)))
        if clean_rating > 0
        else 6
    )

    full_score = 15 if is_full else 0
    catalog_score = 10 if is_catalogo else 0

    price_score = 6
    if preco > 0 and median_preco > 0:
        ratio = preco / median_preco
        if ratio <= 0.90:
            price_score = 15
        elif ratio <= 1.00:
            price_score = 13
        elif ratio <= 1.10:
            price_score = 9
        elif ratio <= 1.25:
            price_score = 5
        else:
            price_score = 2

    graus = max(0, min(100, volume_score + rating_score + full_score + catalog_score + price_score))
    if graus >= 80:
        return {
            "graus": graus,
            "nivel": "muito_quente",
            "label": "🔥 Muito Quente",
            "desc": "Líder de algoritmo / Alta conversão",
            "color": "#34D399",
        }
    if graus >= 50:
        return {
            "graus": graus,
            "nivel": "morno",
            "label": "🌡️ Morno",
            "desc": "Bom giro / Disputável",
            "color": "#FBBF24",
        }
    return {
        "graus": graus,
        "nivel": "frio",
        "label": "❄️ Frio",
        "desc": "Baixa relevância / Pouco tráfego",
        "color": "#38BDF8",
    }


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


def _extract_json_object_from_text(raw_text: str) -> Dict[str, Any]:
    cleaned = re.sub(r"```json|```", "", str(raw_text or ""), flags=re.IGNORECASE).strip()
    if not cleaned or cleaned.lstrip().startswith("<"):
        return {}
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
    except Exception:
        pass
    matched = re.search(r"\{[\s\S]*\}|\[[\s\S]*\]", cleaned)
    if matched:
        try:
            parsed = json.loads(matched.group(0))
            if isinstance(parsed, dict):
                return parsed
        except Exception:
            pass
    return {}


@st.cache_data(ttl=300, show_spinner=False)
def search_mercadolivre_public(keyword: str, limit: int = 40) -> Tuple[List[Dict[str, Any]], str]:
    """
    Raspagem pública brasileira de https://lista.mercadolivre.com.br/ (100% .com.br,
    sem chamadas diretas para api.mercadolibre.com que retornam HTTP 403 no Cloud Run).
    """
    query = keyword.strip()
    if not query:
        return [], "Informe uma palavra-chave."

    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        ),
        **BRAZIL_HTTP_HEADERS,
    }

    try:
        slug = re.sub(r"\s+", "-", query.lower())
        web_url = f"https://lista.mercadolivre.com.br/{quote_plus(slug).replace('%2B', '-')}"
        if not is_allowed_brazil_marketplace_url(web_url):
            return [], "Domínio bloqueado fora do Brasil."
        resp = requests.get(web_url, headers=headers, timeout=18)
        if not is_allowed_brazil_marketplace_url(resp.url or web_url):
            return [], "Redirecionamento bloqueado fora do domínio brasileiro (.com.br)."
        if resp.status_code == 200 and resp.text:
            soup = BeautifulSoup(resp.text, "lxml")
            cards = soup.select("li.ui-search-layout__item, div.ui-search-result__wrapper")
            items: List[Dict[str, Any]] = []
            for card in cards:
                if len(items) >= limit:
                    break
                title_el = card.select_one(
                    "a.poly-component__title, h2.ui-search-item__title, a.ui-search-link"
                )
                title = title_el.get_text(" ", strip=True) if title_el else ""
                raw_link = str(title_el.get("href", "")).strip() if title_el else ""
                if raw_link.startswith("/"):
                    raw_link = f"https://www.mercadolivre.com.br{raw_link}"
                if not raw_link or not matches_radar_platform_url(raw_link, "mercadolivre"):
                    continue
                if not title:
                    continue

                price_box = card.select_one(".poly-price__current .andes-money-amount") or card.select_one(
                    ".ui-search-price__second-line .andes-money-amount"
                )
                price = 0.0
                if price_box:
                    frac = price_box.select_one(".andes-money-amount__fraction")
                    cents = price_box.select_one(".andes-money-amount__cents")
                    f_txt = frac.get_text(strip=True) if frac else ""
                    c_txt = cents.get_text(strip=True) if cents else "00"
                    if f_txt:
                        price = parse_number(f"{f_txt},{c_txt}", 0.0)
                if price <= 0:
                    continue

                card_html = str(card).lower()
                is_full = "fulfillment" in card_html or "poly-component__shipped-from" in card_html or "full" in normalize_text(card.get_text(" ", strip=True))
                is_catalog = "/p/mlb" in raw_link.lower()
                rating_el = card.select_one(".poly-reviews__rating, .ui-search-reviews__rating-number")
                nota = round(parse_number(rating_el.get_text(strip=True), 0.0), 1) if rating_el else 0.0
                rev_el = card.select_one(".poly-reviews__total, .ui-search-reviews__amount")
                rev_digits = re.sub(r"[^\d]", "", rev_el.get_text(strip=True)) if rev_el else ""
                avaliacoes = int(rev_digits) if rev_digits else 0
                qtd_fotos = max(1, len(card.select("img[src], img[data-src]")))

                items.append(
                    {
                        "Posicao": len(items) + 1,
                        "Titulo": title,
                        "Marketplace": "Mercado Livre",
                        "Preco": round(price, 2),
                        "Full": is_full,
                        "Catalogo": is_catalog,
                        "Nota": nota,
                        "Avaliacoes": avaliacoes,
                        "VendasEstimadas": avaliacoes,
                        "Vendedor": "Público ML BR",
                        "Link": raw_link,
                        "QtdFotos": qtd_fotos,
                    }
                )
            if items:
                return items, "lista.mercadolivre.com.br"
    except Exception as exc:
        return [], f"Falha na consulta pública: {exc}"

    return [], "Consulta HTML lista.mercadolivre.com.br indisponível; usando Google Search Grounding."


@st.cache_data(ttl=300, show_spinner=False)
def search_radar_gemini_grounding(
    keyword: str,
    platform_key: str,
    target_count: int = 35,
) -> Tuple[List[Dict[str, Any]], str]:
    """Busca anúncios reais brasileiros (.com.br) via Gemini + Google Search Grounding (com cascata)."""
    allowed_domains = next(
        (domains for _, key, domains in RADAR_PLATFORM_OPTIONS if key == platform_key),
        ("mercadolivre.com.br",),
    )
    site_filter = " OR ".join(f"site:{d}" for d in allowed_domains)
    prompt = f"""
Use o Google Search Grounding para pesquisar EXCLUSIVAMENTE no Brasil ({site_filter}) anúncios reais do produto exato:
"{keyword}"

Regras obrigatórias:
1. Retorne entre 20 e {target_count} anúncios reais para "{keyword}" exclusivamente nos domínios {", ".join(allowed_domains)}.
2. COERÊNCIA ESTRITA: só inclua anúncios que correspondam exatamente ao produto e especificações buscadas em "{keyword}" (não misture outros produtos ou pesos diferentes).
3. Nunca invente anúncios, preços ou URLs. Todos os preços devem estar em Reais (BRL).
4. Retorne APENAS um array JSON válido onde cada objeto contenha:
{{
  "titulo": "Título real completo",
  "vendedor": "Nome da loja no Brasil",
  "marketplace": "Mercado Livre" | "Shopee" | "Magalu",
  "url": "https://... (.com.br real)",
  "preco": 159.90,
  "nota": 4.8,
  "avaliacoes": 120,
  "vendasEstimadas": 350,
  "qtdFotos": 6,
  "full": true,
  "catalogo": false
}}
""".strip()

    try:
        client = get_gemini_client()
        resp = generate_gemini_content_with_cascade(
            client,
            prompt,
            config=types.GenerateContentConfig(
                tools=[types.Tool(google_search=types.GoogleSearch())],
                system_instruction=BRAZIL_AI_SYSTEM_INSTRUCTION,
            ),
        )
        raw_items = _extract_json_array_from_text(resp.text or "")
        items: List[Dict[str, Any]] = []
        for entry in raw_items:
            titulo = str(entry.get("titulo", "")).strip()
            url = str(entry.get("url", "")).strip()
            if not titulo or not url or not matches_radar_platform_url(url, platform_key):
                continue
            preco = round(parse_number(entry.get("preco"), 0.0), 2)
            if preco <= 0:
                continue
            host = (urlparse(url).hostname or "").lower()
            if "shopee.com.br" in host:
                mp = "Shopee"
            elif "magazineluiza.com.br" in host:
                mp = "Magalu"
            else:
                mp = "Mercado Livre"
            nota = min(5.0, max(0.0, round(parse_number(entry.get("nota"), 0.0), 1)))
            avaliacoes = max(0, int(parse_number(entry.get("avaliacoes"), 0)))
            vendas_est = max(avaliacoes, int(parse_number(entry.get("vendasEstimadas"), 0)))
            is_full = bool(entry.get("full"))
            is_catalog = bool(entry.get("catalogo")) or "/p/mlb" in url.lower()
            items.append(
                {
                    "Posicao": len(items) + 1,
                    "Titulo": titulo,
                    "Marketplace": mp,
                    "Preco": preco,
                    "Full": is_full,
                    "Catalogo": is_catalog,
                    "Nota": nota,
                    "Avaliacoes": avaliacoes,
                    "VendasEstimadas": vendas_est,
                    "Vendedor": str(entry.get("vendedor") or f"{mp} Brasil").strip(),
                    "Link": url,
                    "QtdFotos": max(1, parse_int(entry.get("qtdFotos"), 1)),
                }
            )
        return items, "Google Search Grounding (.com.br)"
    except Exception as exc:
        return [], f"Erro Google Search Grounding: {exc}"


def search_radar_nicho_pet(
    keyword: str,
    platform_key: str,
    target_limit: int = 40,
) -> Tuple[List[Dict[str, Any]], List[str], Optional[str]]:
    """Combina busca pública MLB + Gemini Google Search Grounding, filtra estritamente e calcula Temperatura."""
    candidates: List[Dict[str, Any]] = []
    sources: List[str] = []
    errors: List[str] = []

    if platform_key in ("mercadolivre", "todos"):
        ml_items, ml_msg = search_mercadolivre_public(keyword, limit=45)
        if ml_items:
            candidates.extend(ml_items)
            sources.append(ml_msg)
        elif ml_msg:
            errors.append(ml_msg)

    strict_public = [
        c
        for c in candidates
        if matches_radar_platform_url(c.get("Link", ""), platform_key)
        and matches_search_query_strictly(keyword, c.get("Titulo", ""))
    ]

    if platform_key != "mercadolivre" or len(strict_public) < 20 or platform_key == "todos":
        g_items, g_msg = search_radar_gemini_grounding(keyword, platform_key, target_count=35)
        if g_items:
            candidates.extend(g_items)
            sources.append(g_msg)
        elif "Erro" in g_msg:
            errors.append(g_msg)

    deduped: List[Dict[str, Any]] = []
    seen_urls = set()
    seen_titles = set()
    for c in candidates:
        url = str(c.get("Link", "")).strip()
        titulo = str(c.get("Titulo", "")).strip()
        if not matches_radar_platform_url(url, platform_key):
            continue
        if not matches_search_query_strictly(keyword, titulo):
            continue
        u_key = f"{(urlparse(url).hostname or '').lower()}{(urlparse(url).path or '').lower().rstrip('/')}"
        t_key = f"{c.get('Marketplace', '')}:{_normalize_radar_text(titulo)}"
        if u_key in seen_urls or t_key in seen_titles:
            continue
        seen_urls.add(u_key)
        seen_titles.add(t_key)
        deduped.append(c)
        if len(deduped) >= target_limit:
            break

    if not deduped:
        return [], sources, (" | ".join(errors) if errors else None)

    valid_prices = sorted(float(x["Preco"]) for x in deduped if float(x.get("Preco", 0)) > 0)
    median_preco = valid_prices[len(valid_prices) // 2] if valid_prices else 0.0

    enriched: List[Dict[str, Any]] = []
    for item in deduped:
        temp = calculate_ranking_temperature(
            preco=float(item.get("Preco", 0.0)),
            median_preco=median_preco,
            nota=float(item.get("Nota", 0.0)),
            vendas_ou_avaliacoes=max(int(item.get("VendasEstimadas", 0)), int(item.get("Avaliacoes", 0))),
            is_full=bool(item.get("Full")),
            is_catalogo=bool(item.get("Catalogo")),
        )
        enriched.append(
            {
                **item,
                "ModalidadeCatalogo": "Catálogo (Buy Box)" if item.get("Catalogo") else "Anúncio Individual (Fora de Catálogo)",
                "Logistica": "Full" if item.get("Full") else "Envio Normal",
                "TemperaturaGraus": temp["graus"],
                "TemperaturaLabel": f"{temp['label']} ({temp['graus']}°)",
                "TemperaturaDesc": temp["desc"],
                "TemperaturaCor": temp["color"],
            }
        )

    enriched.sort(
        key=lambda r: (int(r["TemperaturaGraus"]), int(r.get("VendasEstimadas", 0))),
        reverse=True,
    )
    for idx, row in enumerate(enriched, start=1):
        row["Posicao"] = idx

    return enriched, sources, None


def render_radar_nicho_pet(usuario: str = "") -> None:
    """Aba 3: Radar de Mercado BR (Nicho Livre) 100% real no Brasil com seletor de plataforma e Favoritar."""
    st.markdown(
        """
        <div class="hero-header">
            <h1 class="hero-title">🔎 Radar de Mercado BR (Nicho Livre)</h1>
            <p class="hero-subtitle">
                Pesquise qualquer produto real exclusivamente nos marketplaces brasileiros (.com.br, em R$) com indicador de Catálogo (Buy Box), Full, Temperatura e Favoritos.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    with st.form("radar_search_form"):
        s1, s2 = st.columns([3.5, 1.0])
        keyword = s1.text_input(
            "Palavra-chave do Produto (Nicho Livre · Brasil · pt-BR · R$)",
            value=st.session_state.get("radar_last_kw", ""),
            placeholder="Ex: Cafeteira Elétrica Inox, Fone Bluetooth TWS, Ração Golden 15kg...",
        )
        st.markdown("<div style='height: 1.7rem;'></div>", unsafe_allow_html=True)
        buscar = s2.form_submit_button("🔍 Pesquisar", type="primary", use_container_width=True)

    if buscar:
        if keyword.strip():
            st.session_state["radar_last_kw"] = keyword.strip()
            st.session_state["radar_has_searched"] = True
        else:
            st.warning("Digite o nome de um produto para pesquisar.")

    platform_labels = [opt[0] for opt in RADAR_PLATFORM_OPTIONS]
    selected_platform_label = st.radio(
        "Plataforma Brasileira",
        options=platform_labels,
        horizontal=True,
        key="radar_platform_selector",
    )
    platform_key = next(
        (key for lbl, key, _ in RADAR_PLATFORM_OPTIONS if lbl == selected_platform_label),
        "mercadolivre",
    )

    active_kw = st.session_state.get("radar_last_kw", "").strip()
    has_searched = bool(st.session_state.get("radar_has_searched")) and bool(active_kw)

    if not has_searched:
        m1, m2, m3, m4 = st.columns(4)
        for col, lbl, val, sub in [
            (m1, "Ticket Médio Minerado", "R$ 0,00", "Aguardando pesquisa"),
            (m2, "Penetração FULL (%)", "0.0%", "Calculado após pesquisa"),
            (m3, "Presença em Catálogo (%)", "0.0%", "Calculado após pesquisa"),
            (m4, "Anúncios Reais", "0", selected_platform_label),
        ]:
            with col:
                st.markdown(
                    f"""
                    <div class="glass-card">
                        <div class="kpi-label">{lbl}</div>
                        <div class="kpi-value">{val}</div>
                        <div class="kpi-sub">{sub}</div>
                    </div>
                    """,
                    unsafe_allow_html=True,
                )
        st.info(
            "Nenhum anúncio fictício carregado. Digite o nome exato do produto acima e clique em Pesquisar para buscar entre 20 e 40 anúncios reais do Brasil."
        )
        return

    with st.spinner(f"Minerando entre 20 e 40 anúncios reais para '{active_kw}' em {selected_platform_label}..."):
        items, sources, err_msg = search_radar_nicho_pet(active_kw, platform_key, target_limit=40)

    if err_msg and not items:
        st.error(f"Não foi possível concluir a busca real no Brasil: {err_msg}")
        return

    if not items:
        st.warning(
            f"Nenhum anúncio real encontrado estritamente compatível com '{active_kw}' em {selected_platform_label}."
        )
        return

    df_radar = pd.DataFrame(items)
    valid_prices = df_radar[df_radar["Preco"] > 0]["Preco"]
    ticket_medio = float(valid_prices.mean()) if not valid_prices.empty else 0.0
    pct_full = float(df_radar["Full"].astype(bool).mean() * 100.0)
    pct_cat = float(df_radar["Catalogo"].astype(bool).mean() * 100.0)

    m1, m2, m3, m4 = st.columns(4)
    with m1:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">Ticket Médio Minerado</div>
                <div class="kpi-value">{format_brl(ticket_medio)}</div>
                <div class="kpi-sub">Faixa: {format_brl(float(valid_prices.min()) if not valid_prices.empty else 0)} – {format_brl(float(valid_prices.max()) if not valid_prices.empty else 0)}</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with m2:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">Penetração FULL (%)</div>
                <div class="kpi-value" style="color:#34D399;">{pct_full:.1f}%</div>
                <div class="kpi-sub">Logística Fulfillment ativa</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with m3:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">Presença em Catálogo (%)</div>
                <div class="kpi-value" style="color:#38BDF8;">{pct_cat:.1f}%</div>
                <div class="kpi-sub">Anúncios em Buy Box</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with m4:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">Anúncios Reais</div>
                <div class="kpi-value">{len(df_radar)}</div>
                <div class="kpi-sub">{' + '.join(sources) if sources else selected_platform_label}</div>
            </div>
            """,
            unsafe_allow_html=True,
        )

    st.markdown("<div style='height: 1rem;'></div>", unsafe_allow_html=True)

    fig_scatter = go.Figure()
    for full_status, full_label, color in [(True, "Full", "#34D399"), (False, "Envio Normal", "#38BDF8")]:
        sub = df_radar[df_radar["Full"] == full_status]
        if sub.empty:
            continue
        symbols = ["diamond" if bool(c) else "circle" for c in sub["Catalogo"]]
        fig_scatter.add_trace(
            go.Scatter(
                x=sub["Posicao"],
                y=sub["Preco"],
                mode="markers",
                name=full_label,
                marker=dict(
                    size=13,
                    color=color,
                    symbol=symbols,
                    line=dict(width=1.5, color="#0B0F19"),
                ),
                text=sub["Titulo"],
                customdata=sub["ModalidadeCatalogo"],
                hovertemplate=(
                    "<b>#%{x} — %{text}</b><br>"
                    "Preço: R$ %{y:.2f}<br>"
                    f"Logística: {full_label} | %{{customdata}}<extra></extra>"
                ),
            )
        )

    fig_scatter.add_hline(
        y=ticket_medio,
        line_dash="dash",
        line_color="#F59E0B",
        annotation_text=f"Ticket Médio: {format_brl(ticket_medio)}",
        annotation_font_color="#FBBF24",
    )

    fig_scatter.update_layout(
        title=dict(
            text="Dispersão de Preços vs. Temperatura de Ranqueamento (Diamante = Catálogo Buy Box)",
            font=dict(size=15, color="#F8FAFC", family="Inter"),
        ),
        paper_bgcolor="rgba(15, 23, 42, 0.45)",
        plot_bgcolor="rgba(0, 0, 0, 0)",
        font=dict(color="#CBD5E1", family="Inter"),
        xaxis=dict(
            title="Posição por Temperatura",
            dtick=1,
            gridcolor="rgba(51, 65, 85, 0.45)",
        ),
        yaxis=dict(
            title="Preço (R$)",
            gridcolor="rgba(51, 65, 85, 0.45)",
        ),
        legend=dict(orientation="h", y=1.06, x=1, xanchor="right"),
        height=380,
        margin=dict(l=30, r=20, t=65, b=35),
    )
    st.plotly_chart(fig_scatter, use_container_width=True)

    df_radar["ROAS_Aprox"] = df_radar.apply(
        lambda r: f"~{estimate_competitor_approx_roas_py(float(r.get('Preco', 0.0)), str(r.get('Marketplace', 'Mercado Livre')), bool(r.get('Full')), bool(r.get('Catalogo')), float(r.get('Nota', 0.0)), int(r.get('VendasEstimadas', 0) or 0), ticket_medio)['roas_aproximado']:.1f}x",
        axis=1,
    )
    st.subheader(f"{len(df_radar)} Anúncios Reais Minerados · {selected_platform_label}")
    display_cols = [
        "Posicao",
        "Titulo",
        "Vendedor",
        "Marketplace",
        "Preco",
        "ROAS_Aprox",
        "ModalidadeCatalogo",
        "Logistica",
        "TemperaturaGraus",
        "TemperaturaLabel",
        "Nota",
        "Link",
    ]
    st.dataframe(
        df_radar[display_cols],
        use_container_width=True,
        hide_index=True,
        column_config={
            "Posicao": st.column_config.NumberColumn("#", width="small"),
            "Preco": st.column_config.NumberColumn("Preço (R$)", format="R$ %.2f"),
            "ROAS_Aprox": st.column_config.TextColumn("ROAS Aprox."),
            "ModalidadeCatalogo": st.column_config.TextColumn("Catálogo / Buy Box"),
            "Logistica": st.column_config.TextColumn("Logística"),
            "TemperaturaGraus": st.column_config.ProgressColumn(
                "Temperatura de Ranqueamento",
                help="🔥 Muito Quente (80–100°) | 🌡️ Morno (50–79°) | ❄️ Frio (0–49°)",
                format="%d°",
                min_value=0,
                max_value=100,
            ),
            "TemperaturaLabel": st.column_config.TextColumn("Nível Térmico"),
            "Link": st.column_config.LinkColumn("Abrir Anúncio", display_text="Ver anúncio"),
        },
    )

    st.markdown("#### ⭐ Salvar Anúncio nos Favoritos (`Catalogo_Lojas`)")
    if usuario:
        fav_col1, fav_col2 = st.columns([3.2, 1.0], vertical_alignment="bottom")
        fav_options = [
            f"#{r['Posicao']} · {str(r['Titulo'])[:65]} ({format_brl(float(r['Preco']))})"
            for _, r in df_radar.iterrows()
        ]
        sel_fav_idx = fav_col1.selectbox(
            "Escolha um anúncio minerado para salvar com Preço (R$), URL e Qtd_Fotos",
            options=list(range(len(fav_options))),
            format_func=lambda i: fav_options[i],
            key="radar_fav_select",
        )
        if fav_col2.button("⭐ Favoritar", use_container_width=True, key="radar_save_fav_btn"):
            row_fav = df_radar.iloc[int(sel_fav_idx)]
            ok_fav, msg_fav = save_favorite_to_sheets(
                usuario=usuario,
                titulo=str(row_fav.get("Titulo", "")),
                url=str(row_fav.get("Link", "")),
                preco=float(row_fav.get("Preco", 0.0)),
                qtd_fotos=int(row_fav.get("QtdFotos", 1) or 1),
                vendedor=str(row_fav.get("Vendedor", "")),
                nota=float(row_fav.get("Nota", 0.0)),
                is_full=bool(row_fav.get("Full")),
                is_catalogo=bool(row_fav.get("Catalogo")),
            )
            if ok_fav:
                st.success(msg_fav)
            else:
                st.error(msg_fav)

    st.markdown("<div style='height: 0.8rem;'></div>", unsafe_allow_html=True)
    if st.button(
        "💬 Analisar Sentimento & Nuvem de Elogios e Queixas",
        type="primary",
        use_container_width=True,
        key="radar_sentiment_btn",
    ):
        with st.spinner("Coletando avaliações reais (.com.br) e gerando Nuvem de Elogios e Queixas..."):
            try:
                sample_titles = "\n".join(
                    f"- {r['Titulo']} ({r['Marketplace']}) | {r['Link']}"
                    for _, r in df_radar.head(12).iterrows()
                )
                sent_prompt = (
                    f"Pesquise via Google Search Grounding os elogios e queixas reais dos compradores no Brasil (.com.br) para '{active_kw}' em '{selected_platform_label}'.\n"
                    f"Anúncios de referência:\n{sample_titles}\n\n"
                    "Retorne EXCLUSIVAMENTE JSON válido:\n"
                    '{"totalComentariosAnalisados": 40, "positivasPct": 74, "neutrasPct": 11, "negativasPct": 15, '
                    '"resumoExecutivo": "...", '
                    '"elogios": [{"termo": "...", "frequencia": 16, "exemploComentario": "...", "dicaFabrica": "..."}], '
                    '"queixas": [{"termo": "...", "frequencia": 8, "exemploComentario": "...", "dicaFabrica": "..."}], '
                    '"palavrasChaveRecomendadas": ["..."]}'
                )
                client = get_gemini_client()
                ai_sent = generate_gemini_content_with_cascade(
                    client,
                    sent_prompt,
                    config=types.GenerateContentConfig(
                        tools=[types.Tool(google_search=types.GoogleSearch())],
                        system_instruction=BRAZIL_AI_SYSTEM_INSTRUCTION,
                    ),
                )
                parsed_sent = _extract_json_object_from_text(ai_sent.text or "")
                if parsed_sent:
                    st.session_state["radar_sentiment_data"] = {
                        "kw": active_kw,
                        "url": str(df_radar.iloc[0]["Link"]),
                        "data": parsed_sent,
                    }
                else:
                    st.warning("Não foi possível extrair JSON válido da análise de sentimento.")
            except Exception as exc:
                st.error(f"Erro na análise de sentimento: {exc}")

    sent_state = st.session_state.get("radar_sentiment_data")
    if sent_state and sent_state.get("kw") == active_kw and sent_state.get("data"):
        s_data = sent_state["data"]
        elogios = [x for x in (s_data.get("elogios") or []) if isinstance(x, dict)]
        queixas = [x for x in (s_data.get("queixas") or []) if isinstance(x, dict)]
        st.markdown("#### ☁️ Nuvem de Elogios e Queixas (Mercado Brasileiro)")
        if s_data.get("resumoExecutivo"):
            st.caption(str(s_data["resumoExecutivo"]))

        bar_labels: List[str] = []
        bar_vals: List[int] = []
        bar_colors: List[str] = []
        for e in elogios[:6]:
            bar_labels.append(f"+ {str(e.get('termo', ''))[:32]}")
            bar_vals.append(max(1, parse_int(e.get("frequencia"), 1)))
            bar_colors.append("#10B981")
        for q in queixas[:6]:
            bar_labels.append(f"- {str(q.get('termo', ''))[:32]}")
            bar_vals.append(-max(1, parse_int(q.get("frequencia"), 1)))
            bar_colors.append("#F43F5E")

        if bar_labels:
            fig_sent = go.Figure(
                go.Bar(
                    x=bar_vals,
                    y=bar_labels,
                    orientation="h",
                    marker=dict(color=bar_colors),
                    hovertemplate="<b>%{y}</b><br>Menções: %{x}<extra></extra>",
                )
            )
            fig_sent.update_layout(
                title=dict(
                    text="Nuvem de Elogios (+) vs. Queixas (-)",
                    font=dict(size=15, color="#F8FAFC", family="Inter"),
                ),
                paper_bgcolor="rgba(15, 23, 42, 0.45)",
                plot_bgcolor="rgba(0, 0, 0, 0)",
                font=dict(color="#CBD5E1", family="Inter"),
                xaxis=dict(title="Frequência (+ Elogios / - Queixas)", zeroline=True, zerolinecolor="#475569"),
                yaxis=dict(autorange="reversed"),
                height=360,
                margin=dict(l=20, r=20, t=50, b=35),
            )
            st.plotly_chart(fig_sent, use_container_width=True)

        if st.button("🏭 Enviar Queixas e Insights para Fábrica de Anúncios", key="radar_sent_to_factory"):
            quei_txt = "; ".join(
                f"{q.get('termo', '')} ({q.get('dicaFabrica', '')})"
                for q in queixas[:6]
                if q.get("termo")
            )
            elog_txt = ", ".join(str(e.get("termo", "")) for e in elogios[:5] if e.get("termo"))
            kw_txt = ", ".join(str(k) for k in (s_data.get("palavrasChaveRecomendadas") or [])[:6])
            st.session_state["fabrica_prefill"] = {
                "produto": active_kw,
                "beneficio": (
                    f"QUEIXAS E OBJEÇÕES REAIS PARA QUEBRAR: {quei_txt}\n"
                    f"Elogios reais: {elog_txt}\n"
                    f"Palavras-chave reais: {kw_txt}"
                ),
                "url": sent_state.get("url", ""),
            }
            st.session_state["sidebar_nav_tab"] = "🏭 Fábrica de Anúncios"
            st.rerun()

    st.markdown("<div style='height: 0.6rem;'></div>", unsafe_allow_html=True)
    if st.button(
        "🤖 Análise Estratégica Brasil (Gemini 2.5 Flash + Google Search)",
        type="secondary",
        use_container_width=True,
        key="radar_gemini_search_btn",
    ):
        top_titles_txt = "\n".join(
            f"- #{r['Posicao']} | {r['Titulo']} | {format_brl(float(r['Preco']))} | {r['Logistica']} | {r['ModalidadeCatalogo']} | {r['TemperaturaLabel']}"
            for _, r in df_radar.head(15).iterrows()
        )
        radar_prompt = (
            f"Analise a oportunidade no mercado brasileiro para a palavra-chave '{active_kw}' "
            f"em '{selected_platform_label}' com base nos anúncios reais coletados (Ticket médio {format_brl(ticket_medio)}, "
            f"FULL {pct_full:.1f}%, Catálogo {pct_cat:.1f}%):\n{top_titles_txt}\n\n"
            "Pesquise apenas no Brasil (Mercado Livre Brasil, Shopee Brasil e Magalu Brasil, preços em R$) "
            "e entregue em tópicos objetivos: 1) Faixa de preço competitiva em R$; "
            "2) Palavras-chave reais mais fortes; 3) Estratégia recomendada para entrar e escalar."
        )
        with st.spinner("Consultando Gemini (cascata 2.5-flash -> flash-lite, mercado brasileiro)..."):
            try:
                client = get_gemini_client()
                ai_resp = generate_gemini_content_with_cascade(
                    client,
                    radar_prompt,
                    config=types.GenerateContentConfig(
                        tools=[types.Tool(google_search=types.GoogleSearch())],
                        system_instruction=BRAZIL_AI_SYSTEM_INSTRUCTION,
                    ),
                )
                st.session_state["radar_ai_insight"] = {
                    "kw": active_kw,
                    "text": ai_resp.text or "",
                }
            except Exception as exc:
                st.error(f"Erro na análise Gemini do Minerador: {exc}")

    radar_ai = st.session_state.get("radar_ai_insight")
    if radar_ai and radar_ai.get("kw") == active_kw and radar_ai.get("text"):
        st.markdown(
            f"""
            <div class="glass-card" style="margin-top:0.8rem; border-color: rgba(56, 189, 248, 0.45);">
                <div class="kpi-label">Inteligência de Mercado Brasil · {html_lib.escape(active_kw)}</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
        st.markdown(radar_ai["text"])


# ==============================================================================
# ABA 4: CALCULADORA DE PRECIFICAÇÃO 2026 (PRÉ-SELECIONADA E EDITÁVEL)
# ==============================================================================


def compute_platform_defaults_2026(
    plataforma: str, preco_venda: float
) -> Tuple[float, float, str]:
    """
    Retorna (comissao_pct, taxa_fixa, marketplace_normalizado) para 2026:
    - Mercado Livre Clássico (12%)
    - Mercado Livre Premium (17%)
    - Shopee CNPJ: 20% até R$79,99 + R$4,50; 14% >= R$80 + R$16 / R$20 / R$26
    - Shopee CPF: mesma regra CNPJ + R$3,00 na taxa fixa
    - Magalu: 18% + R$5,00
    """
    if plataforma == "Mercado Livre Clássico (12%)":
        taxa_fixa = 6.00 if 0 < preco_venda < 79.00 else 0.00
        return 12.0, taxa_fixa, "Mercado Livre"

    if plataforma == "Mercado Livre Premium (17%)":
        taxa_fixa = 6.00 if 0 < preco_venda < 79.00 else 0.00
        return 17.0, taxa_fixa, "Mercado Livre"

    if plataforma in ("Shopee CNPJ", "Shopee CPF"):
        extra_cpf = 3.00 if plataforma == "Shopee CPF" else 0.00
        if preco_venda <= 79.99:
            return 20.0, round(4.50 + extra_cpf, 2), "Shopee"
        # Faixas >= R$ 80,00: R$16 (80-99,99), R$20 (100-199,99), R$26 (>=200)
        if preco_venda < 100.00:
            base_fixa = 16.00
        elif preco_venda < 200.00:
            base_fixa = 20.00
        else:
            base_fixa = 26.00
        return 14.0, round(base_fixa + extra_cpf, 2), "Shopee"

    if plataforma == "Magalu":
        return 18.0, 5.00, "Magalu"

    return 12.0, 0.00, "Outro"


def _shopee_tier_key(preco: float) -> str:
    """Identifica a faixa de preço da Shopee para atualizar padrões apenas quando mudar de faixa."""
    if preco <= 79.99:
        return "tier_le_79"
    if preco < 100.00:
        return "tier_80_99"
    if preco < 200.00:
        return "tier_100_199"
    return "tier_ge_200"


def calculate_pricing_breakdown(
    preco_venda: float,
    meu_custo: float,
    imposto_pct: float,
    comissao_pct: float,
    taxa_fixa: float,
    frete_estimado: float,
) -> Dict[str, float]:
    """Calcula detalhamento financeiro completo de precificação."""
    comissao_rs = preco_venda * (comissao_pct / 100.0)
    imposto_rs = preco_venda * (imposto_pct / 100.0)
    descontos_totais = meu_custo + imposto_rs + comissao_rs + taxa_fixa + frete_estimado
    lucro_liquido = preco_venda - descontos_totais
    margem_pct = (lucro_liquido / preco_venda * 100.0) if preco_venda > 0 else 0.0
    roi_pct = (lucro_liquido / meu_custo * 100.0) if meu_custo > 0 else 0.0

    denom = 1.0 - (imposto_pct + comissao_pct) / 100.0
    if denom > 0:
        preco_equilibrio = (meu_custo + taxa_fixa + frete_estimado) / denom
    else:
        preco_equilibrio = 0.0

    return {
        "comissao_rs": round(comissao_rs, 2),
        "imposto_rs": round(imposto_rs, 2),
        "lucro_liquido": round(lucro_liquido, 2),
        "margem_pct": round(margem_pct, 2),
        "roi_pct": round(roi_pct, 2),
        "preco_equilibrio": round(preco_equilibrio, 2),
    }


def render_calculadora_precificacao(usuario: str) -> None:
    """Aba 4: Calculadora de Precificação 2026 com Gauge Chart Plotly e salvamento."""
    st.markdown(
        """
        <div class="hero-header">
            <h1 class="hero-title">🧮 Calculadora de Precificação 2026</h1>
            <p class="hero-subtitle">
                Taxas pré-preenchidas por plataforma e faixa de preço (100% editáveis), velocímetro de margem líquida e gravação direta em Configuracao.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    col_inputs, col_gauge = st.columns([1.25, 1.0], gap="large")

    with col_inputs:
        st.markdown('<div class="glass-card">', unsafe_allow_html=True)
        p1, p2 = st.columns([1.3, 1.0])
        plataforma = p1.selectbox(
            "Plataforma / Modalidade 2026",
            PLATAFORMAS_2026,
            key="calc_plataforma",
        )
        preco_venda = p2.number_input(
            "Preço de Venda (R$)",
            min_value=0.0,
            value=89.90,
            step=1.0,
            key="calc_preco_venda",
        )

        # Sincronização inteligente: pré-preenche automaticamente quando plataforma ou faixa muda, mantendo editável
        tier_sig = (
            f"{plataforma}|{_shopee_tier_key(preco_venda)}|{preco_venda < 79.0}"
        )
        if st.session_state.get("calc_last_sig") != tier_sig:
            def_com, def_taxa, _ = compute_platform_defaults_2026(
                plataforma, preco_venda
            )
            st.session_state["calc_comissao_pct"] = def_com
            st.session_state["calc_taxa_fixa"] = def_taxa
            st.session_state["calc_last_sig"] = tier_sig

        c1, c2, c3 = st.columns(3)
        meu_custo = c1.number_input(
            "Meu Custo (R$)",
            min_value=0.0,
            value=32.00,
            step=1.0,
            key="calc_meu_custo",
        )
        imposto_pct = c2.number_input(
            "Imposto (%)",
            min_value=0.0,
            max_value=100.0,
            value=6.0,
            step=0.5,
            key="calc_imposto_pct",
        )
        frete_estimado = c3.number_input(
            "Frete Estimado (R$)",
            min_value=0.0,
            value=14.90,
            step=0.5,
            key="calc_frete_estimado",
        )

        e1, e2, e3 = st.columns([1.0, 1.0, 0.9])
        comissao_pct = e1.number_input(
            "Comissão (%) — Editável",
            min_value=0.0,
            max_value=100.0,
            step=0.5,
            key="calc_comissao_pct",
        )
        taxa_fixa = e2.number_input(
            "Taxa Fixa (R$) — Editável",
            min_value=0.0,
            step=0.5,
            key="calc_taxa_fixa",
        )
        with e3:
            st.markdown("<div style='height: 1.7rem;'></div>", unsafe_allow_html=True)
            if st.button("↺ Restaurar Padrão", use_container_width=True):
                def_com, def_taxa, _ = compute_platform_defaults_2026(
                    plataforma, preco_venda
                )
                st.session_state["calc_comissao_pct"] = def_com
                st.session_state["calc_taxa_fixa"] = def_taxa
                st.rerun()

        if plataforma == "Shopee CNPJ":
            st.caption(
                "Regra Shopee CNPJ 2026 aplicada: 20% + R$ 4,50 até R$ 79,99 | "
                "14% + R$ 16,00 (R$80–99,99), R$ 20,00 (R$100–199,99) ou R$ 26,00 (>= R$200)."
            )
        elif plataforma == "Shopee CPF":
            st.caption(
                "Regra Shopee CPF 2026 aplicada: mesmas faixas do CNPJ acrescidas de +R$ 3,00 na taxa fixa."
            )
        elif plataforma == "Magalu":
            st.caption("Regra Magalu 2026 aplicada: 18% de comissão + R$ 5,00 de taxa fixa.")
        else:
            st.caption(
                "Regra Mercado Livre aplicada: comissão pré-selecionada e taxa fixa editável."
            )

        st.markdown("</div>", unsafe_allow_html=True)

        # Formulário para salvar direto na aba Configuracao
        st.markdown("<div style='height: 0.9rem;'></div>", unsafe_allow_html=True)
        with st.form("save_calc_config_form"):
            st.markdown("#### 💾 Enviar Precificação para Monitoramento (`Configuracao`)")
            s1, s2 = st.columns([1.1, 1.6])
            grupo_calc = s1.text_input(
                "Grupo do Produto",
                placeholder="ex: Ração Golden Gatos 10kg",
            )
            url_calc = s2.text_input(
                "URL do Meu Anúncio",
                placeholder="https://produto.mercadolivre.com.br/MLB-...",
            )
            save_btn = st.form_submit_button(
                "Salvar na aba Configuracao", type="primary", use_container_width=True
            )

            if save_btn:
                if not grupo_calc.strip():
                    st.warning("Informe o Grupo do Produto para salvar.")
                elif not is_allowed_brazil_marketplace_url(url_calc):
                    st.error(
                        "URL bloqueada: informe apenas domínios do Brasil "
                        "(mercadolivre.com.br, shopee.com.br ou magazineluiza.com.br)."
                    )
                else:
                    _, _, mkt_name = compute_platform_defaults_2026(
                        plataforma, preco_venda
                    )
                    row_to_save = [
                        usuario,
                        "Meu Anuncio",
                        grupo_calc.strip(),
                        mkt_name,
                        url_calc.strip(),
                        round(float(meu_custo), 2),
                        round(float(imposto_pct), 2),
                        round(float(comissao_pct), 2),
                        round(float(taxa_fixa), 2),
                        round(float(frete_estimado), 2),
                    ]
                    with st.spinner("Gravando em Configuracao..."):
                        ok, msg = append_config_row_to_sheets(row_to_save)
                    if ok:
                        st.success(msg)
                    else:
                        st.error(msg)

    res = calculate_pricing_breakdown(
        preco_venda=preco_venda,
        meu_custo=meu_custo,
        imposto_pct=imposto_pct,
        comissao_pct=comissao_pct,
        taxa_fixa=taxa_fixa,
        frete_estimado=frete_estimado,
    )

    with col_gauge:
        margem = res["margem_pct"]
        lucro = res["lucro_liquido"]
        gauge_color = (
            "#34D399" if margem >= 20 else ("#FBBF24" if margem >= 10 else "#F87171")
        )

        fig_gauge = go.Figure(
            go.Indicator(
                mode="gauge+number+delta",
                value=margem,
                number={"suffix": "%", "font": {"size": 38, "color": "#F8FAFC"}},
                delta={"reference": 15.0, "suffix": "% meta", "font": {"size": 14}},
                title={
                    "text": "Margem Líquida Estimada",
                    "font": {"size": 16, "color": "#CBD5E1"},
                },
                gauge={
                    "axis": {"range": [-20, 50], "tickcolor": "#94A3B8"},
                    "bar": {"color": gauge_color, "thickness": 0.32},
                    "bgcolor": "rgba(15, 23, 42, 0.8)",
                    "borderwidth": 1,
                    "bordercolor": "#334155",
                    "steps": [
                        {"range": [-20, 10], "color": "rgba(239, 68, 68, 0.22)"},
                        {"range": [10, 20], "color": "rgba(245, 158, 11, 0.22)"},
                        {"range": [20, 50], "color": "rgba(16, 185, 129, 0.22)"},
                    ],
                    "threshold": {
                        "line": {"color": "#38BDF8", "width": 3},
                        "thickness": 0.78,
                        "value": 15,
                    },
                },
            )
        )
        fig_gauge.update_layout(
            paper_bgcolor="rgba(30, 41, 59, 0.50)",
            font={"color": "#E2E8F0", "family": "Inter"},
            height=305,
            margin=dict(l=24, r=24, t=55, b=16),
        )
        st.plotly_chart(fig_gauge, use_container_width=True)

        cor_lucro_card = "#34D399" if lucro >= 0 else "#F87171"
        st.markdown(
            f"""
            <div class="glass-card">
                <div style="display:flex; justify-content:space-between; margin-bottom:0.65rem;">
                    <span style="color:#94A3B8;">Lucro Líquido por Unidade</span>
                    <strong style="color:{cor_lucro_card}; font-size:1.25rem;">{format_brl(lucro)}</strong>
                </div>
                <div style="display:flex; justify-content:space-between; margin-bottom:0.45rem; font-size:0.88rem;">
                    <span style="color:#94A3B8;">Comissão ({comissao_pct:.1f}%)</span>
                    <span>-{format_brl(res['comissao_rs'])}</span>
                </div>
                <div style="display:flex; justify-content:space-between; margin-bottom:0.45rem; font-size:0.88rem;">
                    <span style="color:#94A3B8;">Taxa Fixa</span>
                    <span>-{format_brl(taxa_fixa)}</span>
                </div>
                <div style="display:flex; justify-content:space-between; margin-bottom:0.45rem; font-size:0.88rem;">
                    <span style="color:#94A3B8;">Imposto ({imposto_pct:.1f}%)</span>
                    <span>-{format_brl(res['imposto_rs'])}</span>
                </div>
                <div style="display:flex; justify-content:space-between; margin-bottom:0.45rem; font-size:0.88rem;">
                    <span style="color:#94A3B8;">Custo + Frete</span>
                    <span>-{format_brl(meu_custo + frete_estimado)}</span>
                </div>
                <hr style="border-color:#334155; margin:0.65rem 0;"/>
                <div style="display:flex; justify-content:space-between; font-size:0.88rem;">
                    <span style="color:#94A3B8;">ROI sobre Custo / Break-even</span>
                    <strong style="color:#38BDF8;">{res['roi_pct']:.1f}% | {format_brl(res['preco_equilibrio'])}</strong>
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )


# ==============================================================================
# ABAS 5 E 6: FÁBRICA DE ANÚNCIOS (IA) E RESGATE DE ANÚNCIO (IA)
# ==============================================================================


def _truncate_seo_title(title: str, max_len: int = 60) -> str:
    """Garante limite estrito de até 60 caracteres sem cortar palavra ao meio quando possível."""
    clean = re.sub(r"\s+", " ", str(title)).strip()
    if len(clean) <= max_len:
        return clean
    clipped = clean[:max_len].rstrip()
    if " " in clipped:
        clipped = clipped.rsplit(" ", 1)[0].rstrip()
    return clipped[:max_len]


def calculate_ad_factory_quality_score_py(
    produto: str,
    strategy: Dict[str, Any],
    real_keywords: Optional[List[Tuple[str, int]]] = None,
    garantias_brindes: str = "",
    faixa_preco: str = "",
    has_competitor_link: bool = False,
) -> Dict[str, Any]:
    """Calcula Score Oficial da Fábrica de Anúncios (0 a 100) em 4 critérios de 0-25 pontos."""
    kw_list = [normalize_text(k[0]) for k in (real_keywords or []) if k and k[0]]
    prod_tokens = [
        tok for tok in normalize_text(produto).split() if len(tok) > 2
    ]
    kw_pool = list(dict.fromkeys(kw_list + prod_tokens))

    # 1. SEO do Título (0-25)
    titles_raw = strategy.get("titulos_seo_limpos") or strategy.get("titulos_seo") or []
    title_strings: List[str] = []
    for item in titles_raw:
        if isinstance(item, dict):
            title_strings.append(str(item.get("Título SEO") or item.get("titulo") or "").strip())
        else:
            title_strings.append(str(item).strip())

    valid_titles = [t for t in title_strings if 30 <= len(t) <= 60]
    front_loaded = 0
    for t in title_strings:
        head = normalize_text(t)[:26]
        if any(kw and len(kw) > 2 and kw in head for kw in kw_pool):
            front_loaded += 1

    seo_titulo = min(10, len(valid_titles))
    seo_titulo += min(9, round((front_loaded / max(1, len(title_strings) or 1)) * 9))
    top3_len = len(strategy.get("top_3_titulos_explicados") or [])
    seo_titulo += min(4, round((top3_len / 3.0) * 4))
    seo_titulo += 2 if len(kw_list) >= 5 else (1 if kw_list else 0)
    seo_titulo = max(0, min(25, int(seo_titulo)))

    # 2. Quebra de Objeções (0-25)
    obj15 = strategy.get("objecoes_15") or []
    top5 = strategy.get("top_5_objecoes") or []
    desc_text = str(strategy.get("descricao_pronta") or "").strip()
    has_faq = bool(re.search(r"faq|perguntas|d[úu]vidas", desc_text, flags=re.IGNORECASE))

    quebra_objecoes = min(12, round((len(obj15) / 15.0) * 12))
    quebra_objecoes += min(6, round((len(top5) / 5.0) * 6))
    quebra_objecoes += 5 if has_faq else (3 if len(desc_text) >= 250 else 0)
    long_answers = sum(
        1
        for o in obj15
        if isinstance(o, dict) and len(str(o.get("resposta_conversao", "")).strip()) >= 18
    )
    quebra_objecoes += 2 if long_answers >= 10 else 0
    quebra_objecoes = max(0, min(25, int(quebra_objecoes)))

    # 3. Força dos Benefícios (0-25)
    ben_tabela = strategy.get("beneficios_tabela") or []
    ben_frases = strategy.get("beneficios_3_frases") or []
    destaque = str(strategy.get("beneficio_destaque") or "").strip()

    forca_beneficios = min(10, round((len(ben_tabela) / 6.0) * 10))
    forca_beneficios += min(6, len(ben_frases) * 2)
    forca_beneficios += 4 if len(destaque) >= 20 else (2 if destaque else 0)
    forca_beneficios += 5 if len(desc_text) >= 450 else (3 if len(desc_text) >= 200 else 1)
    forca_beneficios = max(0, min(25, int(forca_beneficios)))

    # 4. Competitividade de Oferta (0-25)
    comp_list = strategy.get("comparativo_honesto") or []
    ab_plan = strategy.get("plano_teste_ab") or []
    placar = strategy.get("placar_batalha") or {}
    placar_nota = parse_number(placar.get("nota_novo_anuncio"), 0.0)

    competitividade = min(8, round((len(comp_list) / 5.0) * 8))
    competitividade += min(6, round((len(ab_plan) / 4.0) * 6))
    competitividade += (
        min(6, round((placar_nota / 10.0) * 6)) if placar_nota > 0 else 4
    )
    competitividade += 3 if len(garantias_brindes.strip()) >= 6 else 1
    competitividade += 2 if (len(faixa_preco.strip()) >= 3 or has_competitor_link) else 1
    competitividade = max(0, min(25, int(competitividade)))

    total = max(0, min(100, seo_titulo + quebra_objecoes + forca_beneficios + competitividade))
    nivel = (
        "Campeão"
        if total >= 88
        else "Forte"
        if total >= 74
        else "Competitivo"
        if total >= 58
        else "Precisa Ajustes"
    )
    return {
        "total": total,
        "seo_titulo": seo_titulo,
        "quebra_objecoes": quebra_objecoes,
        "forca_beneficios": forca_beneficios,
        "competitividade_oferta": competitividade,
        "nivel": nivel,
    }


def render_fabrica_anuncios() -> None:
    """Aba 5: Fábrica de Anúncios (Metodologia 6 Passos com SEO Real e Gemini 2.5 Flash)."""
    st.markdown(
        """
        <div class="hero-header">
            <h1 class="hero-title">🏭 Fábrica de Anúncios — Metodologia 6 Passos (SEO Real)</h1>
            <p class="hero-subtitle">
                Extração real de palavras-chave dos líderes no Mercado Livre + inteligência Gemini 2.5 Flash para criar anúncios campeões prontos para copiar e colar.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    usuario = str(st.session_state.get("usuario", ""))
    fab_prefill = st.session_state.pop("fabrica_prefill", None) or {}

    with st.form("fabrica_anuncios_form"):
        r1c1, r1c2, r1c3 = st.columns([1.6, 1.0, 1.0])
        produto = r1c1.text_input(
            "Produto *",
            value=str(fab_prefill.get("produto", "")),
            placeholder="ex: Cafeteira Elétrica Inox 30 Xícaras ou Tapete Higiênico 30un",
        )
        marca = r1c2.text_input("Marca", placeholder="ex: Marca do produto")
        faixa_preco = r1c3.text_input("Faixa de Preço", placeholder="ex: R$ 74,90 a R$ 189,90")

        r2c1, r2c2, r2c3, r2c4 = st.columns([0.8, 1.2, 0.9, 1.3])
        custo = r2c1.number_input("Custo (R$)", min_value=0.0, value=32.0, step=1.0)
        publico_alvo = r2c2.text_input(
            "Público-Alvo",
            placeholder="ex: Compradores residenciais / uso diário no Brasil",
        )
        tom = r2c3.selectbox("Tom de Comunicação", ["Casual", "Profissional"])
        garantias_brindes = r2c4.text_input(
            "Garantias / Brindes",
            placeholder="ex: Garantia 30 dias + Envio Imediato + Nota Fiscal",
        )

        ficha_tecnica = st.text_area(
            "Ficha Técnica *",
            height=110,
            placeholder=(
                "Ex: Voltagem 110V/220V ou medidas, capacidade, material principal, "
                "diferenciais práticos e itens inclusos na embalagem..."
            ),
        )

        link_concorrente = st.text_input(
            "Link do Anúncio Concorrente (Opcional — para Placar de Batalha 0 a 10)",
            value=str(fab_prefill.get("link", "")),
            placeholder="https://produto.mercadolivre.com.br/MLB-...",
        )

        gerar_btn = st.form_submit_button(
            "🚀 Gerar Anúncio Campeão", type="primary", use_container_width=True
        )

    if gerar_btn:
        if not produto.strip() or not ficha_tecnica.strip():
            st.warning("Preencha pelo menos os campos Produto e Ficha Técnica.")
        elif link_concorrente.strip() and not is_allowed_brazil_marketplace_url(
            link_concorrente.strip()
        ):
            st.error(
                "Link do concorrente bloqueado: informe apenas domínios do Brasil "
                "(mercadolivre.com.br, shopee.com.br ou magazineluiza.com.br)."
            )
        else:
            dynamic_messages = [
                "Aprimorando seu anúncio...",
                "Buscando palavras-chave reais pesquisadas pelos compradores...",
                "Quebrando objeções do cliente desconfiado...",
                "Vamos fazer esse anúncio acabar com a concorrência!",
            ]
            progress_bar = st.progress(0)
            status_box = st.empty()

            # Etapa 1 (2s): Mensagem inicial + consulta SEO real no Mercado Livre
            status_box.info(f"⏳ {dynamic_messages[0]}")
            progress_bar.progress(15)
            time.sleep(2)

            status_box.info(f"🔎 {dynamic_messages[1]}")
            progress_bar.progress(38)
            radar_items, radar_source = search_mercadolivre_public(produto.strip(), limit=20)
            leader_titles = [item["Titulo"] for item in radar_items if item.get("Titulo")]
            real_keywords = extract_real_seo_keywords(leader_titles, top_n=20)
            time.sleep(2)

            # Etapa 3 (2s): Raspagem opcional do concorrente + preparação de quebra de objeções
            status_box.info(f"🛡️ {dynamic_messages[2]}")
            progress_bar.progress(62)
            competitor_data = (
                scrape_competitor_listing_for_ai(link_concorrente.strip())
                if link_concorrente.strip()
                else None
            )
            time.sleep(2)

            # Etapa 4 (2s): Chamada ao Gemini 2.5 Flash
            status_box.info(f"🔥 {dynamic_messages[3]}")
            progress_bar.progress(82)
            time.sleep(2)

            try:
                client = get_gemini_client()
                kw_research_resp = generate_gemini_content_with_cascade(
                    client,
                    (
                        f"Pesquise no Brasil (.com.br) via Google Search Grounding as palavras-chave REAIS de busca "
                        f"que compradores digitam para '{produto.strip()}'. PROIBIDO adjetivos genéricos "
                        "(melhor do mercado, incrível, imperdível, maravilhoso, super oferta, barato). "
                        'Responda apenas JSON: {"palavrasChaveReais": ["termo 1", "termo 2", ...]}'
                    ),
                    config=types.GenerateContentConfig(
                        tools=[types.Tool(google_search=types.GoogleSearch())],
                        system_instruction=BRAZIL_AI_SYSTEM_INSTRUCTION,
                    ),
                )
                kw_parsed = _extract_json_object_from_text(kw_research_resp.text or "") or {}
                ai_kws = [
                    str(k).strip().lower()
                    for k in (kw_parsed.get("palavrasChaveReais") or [])
                    if str(k).strip()
                ]
                merged_kw = {k.lower(): c for k, c in real_keywords}
                for idx_k, k in enumerate(ai_kws[:10]):
                    merged_kw[k] = merged_kw.get(k, 0) + max(2, 8 - idx_k)
                real_keywords = sorted(merged_kw.items(), key=lambda x: x[1], reverse=True)[:20]
            except Exception:
                pass

            keywords_summary = (
                ", ".join(f"{kw} ({freq}x)" for kw, freq in real_keywords)
                if real_keywords
                else "Sem resultados públicos capturados; use apenas os termos literais do produto informado."
            )
            titles_sample_txt = (
                "\n".join(f"- {t}" for t in leader_titles[:15])
                if leader_titles
                else "Nenhum título coletado."
            )

            competitor_block = (
                json.dumps(competitor_data, ensure_ascii=False, indent=2)
                if competitor_data
                else "Nenhum link de concorrente informado."
            )

            prompt = f"""
Você é um copywriter técnico sênior e estrategista de SEO especialista em marketplaces brasileiros (Mercado Livre Brasil, Shopee Brasil e Magalu Brasil) para qualquer nicho de mercado.
Gere uma estratégia COMPLETA seguindo exatamente a Metodologia de 6 Passos abaixo.

REGRA CRÍTICA DE SEO TÉCNICO REAL:
- É ESTRITAMENTE PROIBIDO inventar especificações que não existam na Ficha Técnica do cliente.
- É ESTRITAMENTE PROIBIDO usar adjetivos genéricos/vazios (melhor do mercado, incrível, imperdível, maravilhoso, super oferta, top de linha, promoção imperdível, barato, sensacional).
- Utilize exclusivamente as palavras-chave REAIS pesquisadas no Brasil + atributos técnicos objetivos.

DADOS DO PRODUTO DO CLIENTE:
- Produto: {produto.strip()}
- Marca: {marca.strip() or 'Não informada'}
- Faixa de Preço: {faixa_preco.strip() or 'Não informada'}
- Custo Unitário: R$ {custo:.2f}
- Público-Alvo: {publico_alvo.strip() or 'Consumidores brasileiros em geral'}
- Tom de Comunicação: {tom}
- Garantias / Brindes: {garantias_brindes.strip() or 'Garantia padrão de plataforma'}
- Ficha Técnica Real: {ficha_tecnica.strip()}

PALAVRAS-CHAVE REAIS PESQUISADAS NO BRASIL ANTES DA CRIAÇÃO (.com.br):
{keywords_summary}

AMOSTRA DE TÍTULOS REAIS DOS LÍDERES DE BUSCA:
{titles_sample_txt}

ANÚNCIO CONCORRENTE COLETADO (se houver):
{competitor_block}

REGRAS OBRIGATÓRIAS DE SAÍDA (RESPONDA ESTRITAMENTE EM JSON VÁLIDO):
1. "objecoes_15": lista com EXATAMENTE 15 objetos {{"pergunta": "...", "resposta_conversao": "..."}} representando as 15 dúvidas/objeções reais que travam a compra.
2. "top_5_objecoes": lista com EXATAMENTE 5 strings indicando as 5 objeções que mais aumentam conversão ao serem quebradas.
3. "beneficios_tabela": lista com 6 a 8 objetos {{"caracteristica": "...", "beneficio_real": "..."}} respondendo "e daí, o que ganho com isso?".
4. "beneficios_3_frases": lista com EXATAMENTE 3 strings com frases técnicas prontas.
5. "beneficio_destaque": string única objetiva com o destaque técnico principal do produto.
6. "titulos_seo": lista com EXATAMENTE 10 objetos {{"opcao": 1..10, "titulo": "...", "caracteres": int}} onde TODOS os títulos têm NO MÁXIMO 60 caracteres, COMEÇAM pela palavra-chave real e NÃO contêm adjetivos genéricos.
7. "top_3_titulos_explicados": lista com EXATAMENTE 3 objetos {{"titulo": "...", "por_que_funciona": "..."}}.
8. "descricao_pronta": string única estruturada exatamente em 4 blocos claros pronta para copiar e colar:
   - 1. GANCHO (Abertura objetiva de 2 a 3 linhas conectando problema real e solução);
   - 2. FICHA TÉCNICA REAL (Especificações técnicas exatas em tópicos com hífens);
   - 3. QUEBRA DE OBJEÇÕES (FAQ respondendo as 5 perguntas principais);
   - 4. GARANTIA E CTA (Nota fiscal, garantia real, postagem no Brasil e chamada para compra).
9. "comparativo_honesto": lista com 5 a 6 objetos {{"criterio": "...", "meu_produto": "...", "outras_opcoes": "..."}} (PROIBIDO citar nomes de concorrentes).
10. "comparativo_frase_fechamento": string com a frase de fechamento do comparativo.
11. "plano_teste_ab": lista com EXATAMENTE 4 objetos {{"ordem": 1..4, "variacao_isolada": "Título"|"Abertura"|"Foto Principal"|"Ângulo de Venda", "o_que_testar": "...", "metrica_observar": "...", "dias_teste": int}}.
12. "placar_batalha": objeto {{"nota_novo_anuncio": float (0 a 10), "nota_concorrente": float (0 a 10), "veredito": "...", "vantagens_novo": ["...", "...", "..."]}} (preencha mesmo se não houver concorrente, atribuindo 0.0 à nota do concorrente nesse caso).
"""

            try:
                client = get_gemini_client()
                response = generate_gemini_content_with_cascade(
                    client,
                    prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        system_instruction=(
                            f"{BRAZIL_AI_SYSTEM_INSTRUCTION} "
                            "Retorne apenas JSON válido em português do Brasil, completo e fiel às regras de SEO real."
                        ),
                    ),
                )
                parsed = parse_gemini_json(response.text or "")

                # Garante estritamente <= 60 caracteres e recalcula contagem real em Python
                raw_titles = parsed.get("titulos_seo", [])
                clean_titles = []
                for idx, item in enumerate(raw_titles[:10], start=1):
                    t_str = _truncate_seo_title(
                        item.get("titulo", "") if isinstance(item, dict) else str(item), 60
                    )
                    clean_titles.append(
                        {
                            "Nº": idx,
                            "Título SEO": t_str,
                            "Caracteres": len(t_str),
                        }
                    )
                parsed["titulos_seo_limpos"] = clean_titles

                qualidade_score = calculate_ad_factory_quality_score_py(
                    produto=produto.strip(),
                    strategy=parsed,
                    real_keywords=real_keywords,
                    garantias_brindes=garantias_brindes,
                    faixa_preco=faixa_preco,
                    has_competitor_link=bool(link_concorrente.strip()),
                )

                st.session_state["fabrica_result"] = {
                    "produto": produto.strip(),
                    "data": parsed,
                    "qualidade_score": qualidade_score,
                    "real_keywords": real_keywords,
                    "radar_source": radar_source,
                    "competitor_data": competitor_data,
                    "has_competitor": bool(link_concorrente.strip()),
                }
                progress_bar.progress(100)
                status_box.success(
                    f"✅ Anúncio campeão gerado! Score Oficial: {qualidade_score['total']}/100 ({qualidade_score['nivel']})"
                )
            except Exception as exc:
                progress_bar.empty()
                status_box.error(f"Erro ao gerar anúncio com Gemini 2.5 Flash: {exc}")

    # Renderização persistida dos resultados
    result_state = st.session_state.get("fabrica_result")
    if not result_state:
        return

    data = result_state["data"]
    real_keywords = result_state.get("real_keywords", [])
    competitor_data = result_state.get("competitor_data")
    has_competitor = result_state.get("has_competitor", False)
    qualidade_score = result_state.get("qualidade_score") or calculate_ad_factory_quality_score_py(
        produto=result_state.get("produto", ""),
        strategy=data,
        real_keywords=real_keywords,
        has_competitor_link=has_competitor,
    )

    # Score Oficial da Fábrica de Anúncios (0 a 100 pontos)
    total_pts = int(qualidade_score.get("total", 0))
    seo_pts = int(qualidade_score.get("seo_titulo", 0))
    obj_pts = int(qualidade_score.get("quebra_objecoes", 0))
    ben_pts = int(qualidade_score.get("forca_beneficios", 0))
    ofe_pts = int(qualidade_score.get("competitividade_oferta", 0))
    nivel_str = str(qualidade_score.get("nivel", "Competitivo"))
    score_color = "#34D399" if total_pts >= 80 else "#38BDF8" if total_pts >= 65 else "#F59E0B"

    st.markdown(
        f"""
        <div class="glass-card" style="margin: 1rem 0; border-color: rgba(52, 211, 153, 0.45);">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:1rem;">
                <div>
                    <div class="kpi-label">🏅 Score Oficial da Fábrica de Anúncios</div>
                    <div style="font-size:1.05rem; font-weight:700; color:#F8FAFC;">
                        Avaliação Técnica 6 Passos · Nível {nivel_str}
                    </div>
                </div>
                <div style="font-size:2rem; font-weight:800; color:{score_color}; font-variant-numeric: tabular-nums;">
                    {total_pts}/100
                </div>
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:0.75rem; margin-top:0.9rem;">
                <div style="background:rgba(15,23,42,0.65); border:1px solid #334155; border-radius:10px; padding:0.65rem;">
                    <div style="font-size:0.75rem; color:#94A3B8;">SEO do Título</div>
                    <div style="font-size:1.1rem; font-weight:700; color:#38BDF8;">{seo_pts}/25</div>
                </div>
                <div style="background:rgba(15,23,42,0.65); border:1px solid #334155; border-radius:10px; padding:0.65rem;">
                    <div style="font-size:0.75rem; color:#94A3B8;">Quebra de Objeções</div>
                    <div style="font-size:1.1rem; font-weight:700; color:#34D399;">{obj_pts}/25</div>
                </div>
                <div style="background:rgba(15,23,42,0.65); border:1px solid #334155; border-radius:10px; padding:0.65rem;">
                    <div style="font-size:0.75rem; color:#94A3B8;">Força dos Benefícios</div>
                    <div style="font-size:1.1rem; font-weight:700; color:#F59E0B;">{ben_pts}/25</div>
                </div>
                <div style="background:rgba(15,23,42,0.65); border:1px solid #334155; border-radius:10px; padding:0.65rem;">
                    <div style="font-size:0.75rem; color:#94A3B8;">Competitividade de Oferta</div>
                    <div style="font-size:1.1rem; font-weight:700; color:#A78BFA;">{ofe_pts}/25</div>
                </div>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )

    if real_keywords:
        with st.expander("🔑 Termos Reais Extraídos dos Líderes no Mercado Livre", expanded=False):
            badges_kw = " ".join(
                f'<span class="badge badge-info" style="margin:3px;">{kw} ({freq}x)</span>'
                for kw, freq in real_keywords
            )
            st.markdown(badges_kw, unsafe_allow_html=True)

    # Placar de Batalha quando houve link de concorrente
    if has_competitor:
        placar = data.get("placar_batalha", {})
        nota_novo = parse_number(placar.get("nota_novo_anuncio"), 9.2)
        nota_conc = parse_number(placar.get("nota_concorrente"), 6.8)
        veredito = str(placar.get("veredito", "Novo anúncio superior em SEO e quebra de objeções."))
        vantagens = placar.get("vantagens_novo", [])
        vantagens_html = "".join(
            f"<li style='margin-bottom:4px;'>{v}</li>" for v in vantagens[:4]
        )
        conc_title_ref = (
            competitor_data.get("titulo", "Concorrente analisado")
            if competitor_data
            else "Link concorrente informado"
        )
        conc_price_ref = (
            format_brl(float(competitor_data.get("preco", 0.0)))
            if competitor_data and competitor_data.get("preco", 0) > 0
            else "—"
        )

        st.markdown(
            f"""
            <div class="glass-card" style="margin: 1rem 0; border-color: rgba(56, 189, 248, 0.55);">
                <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:1rem;">
                    <div>
                        <div class="kpi-label">⚔️ Placar de Batalha (0 a 10)</div>
                        <div style="font-size:1.05rem; font-weight:700; color:#F8FAFC;">
                            Seu Novo Anúncio vs. Concorrente ({conc_price_ref})
                        </div>
                        <div style="font-size:0.82rem; color:#94A3B8; margin-top:0.2rem;">
                            Ref. Concorrente: {conc_title_ref[:90]}
                        </div>
                    </div>
                    <div style="display:flex; gap:1.2rem; align-items:center;">
                        <div style="text-align:center;">
                            <div style="font-size:0.72rem; color:#94A3B8; text-transform:uppercase;">Novo Anúncio</div>
                            <div style="font-size:2rem; font-weight:800; color:#34D399;">{nota_novo:.1f}/10</div>
                        </div>
                        <div style="font-size:1.2rem; color:#64748B; font-weight:700;">VS</div>
                        <div style="text-align:center;">
                            <div style="font-size:0.72rem; color:#94A3B8; text-transform:uppercase;">Concorrente</div>
                            <div style="font-size:2rem; font-weight:800; color:#F59E0B;">{nota_conc:.1f}/10</div>
                        </div>
                    </div>
                </div>
                <p style="margin:0.8rem 0 0.4rem 0; color:#E2E8F0; font-size:0.9rem;">{veredito}</p>
                <ul style="margin:0.3rem 0 0 1.1rem; color:#CBD5E1; font-size:0.86rem;">{vantagens_html}</ul>
            </div>
            """,
            unsafe_allow_html=True,
        )

    # Abas internas dos 6 passos
    t1, t2, t3, t4, t5, t6 = st.tabs(
        [
            "1️⃣ Objeções",
            "2️⃣ Benefícios Reais",
            "3️⃣ Títulos SEO (≤60)",
            "4️⃣ Descrição Pronta",
            "5️⃣ Comparativo Honesto",
            "6️⃣ Teste A/B",
        ]
    )

    with t1:
        obj_list = data.get("objecoes_15", [])
        if obj_list:
            df_obj = pd.DataFrame(obj_list)
            st.dataframe(df_obj, use_container_width=True, hide_index=True)
        top5 = data.get("top_5_objecoes", [])
        if top5:
            st.markdown("**Top 5 Objeções que Mais Aumentam Conversão:**")
            top5_text = "\n".join(f"{i}. {q}" for i, q in enumerate(top5, start=1))
            st.code(top5_text, language="text")

    with t2:
        ben_list = data.get("beneficios_tabela", [])
        if ben_list:
            st.dataframe(pd.DataFrame(ben_list), use_container_width=True, hide_index=True)
        destaque = str(data.get("beneficio_destaque", ""))
        frases_3 = data.get("beneficios_3_frases", [])
        bloco_ben = f"DESTAQUE PRINCIPAL:\n{destaque}\n\n3 FRASES PRONTAS:\n" + "\n".join(
            f"- {f}" for f in frases_3
        )
        st.code(bloco_ben, language="text")

    with t3:
        titles_clean = data.get("titulos_seo_limpos", [])
        if titles_clean:
            st.dataframe(pd.DataFrame(titles_clean), use_container_width=True, hide_index=True)
            titles_copy = "\n".join(
                f"{row['Nº']}. {row['Título SEO']} ({row['Caracteres']} chars)"
                for row in titles_clean
            )
            st.code(titles_copy, language="text")
        top3_exp = data.get("top_3_titulos_explicados", [])
        if top3_exp:
            st.markdown("**Top 3 Títulos Explicados:**")
            for idx, item in enumerate(top3_exp[:3], start=1):
                st.markdown(
                    f"- **{idx}. {_truncate_seo_title(item.get('titulo', ''), 60)}** — {item.get('por_que_funciona', '')}"
                )

    with t4:
        desc_pronta = str(data.get("descricao_pronta", ""))
        st.markdown("Copie e cole a descrição estruturada abaixo diretamente no seu anúncio:")
        st.code(desc_pronta, language="text")

    with t5:
        comp_list = data.get("comparativo_honesto", [])
        if comp_list:
            st.dataframe(pd.DataFrame(comp_list), use_container_width=True, hide_index=True)
        fechamento = str(data.get("comparativo_frase_fechamento", ""))
        comp_copy_lines = [
            f"{r.get('criterio', '')} | Meu Produto: {r.get('meu_produto', '')} | Outras Opções: {r.get('outras_opcoes', '')}"
            for r in comp_list
        ]
        comp_copy_lines.append(f"\nFechamento: {fechamento}")
        st.code("\n".join(comp_copy_lines), language="text")

    with t6:
        ab_list = data.get("plano_teste_ab", [])
        if ab_list:
            st.dataframe(pd.DataFrame(ab_list), use_container_width=True, hide_index=True)
            ab_copy = "\n".join(
                f"Ordem {r.get('ordem', i)} | {r.get('variacao_isolada', '')} ({r.get('dias_teste', 7)} dias): "
                f"{r.get('o_que_testar', '')} -> Métrica: {r.get('metrica_observar', '')}"
                for i, r in enumerate(ab_list, start=1)
            )
            st.code(ab_copy, language="text")

    # Salvar na aba Anuncios_Salvos do Google Sheets com Pontuacao_SEO_Qualidade
    st.markdown("<div style='height: 0.9rem;'></div>", unsafe_allow_html=True)
    titles_options = [row["Título SEO"] for row in data.get("titulos_seo_limpos", [])] or [
        result_state["produto"]
    ]
    placar_obj = data.get("placar_batalha", {})
    nota_comp_str = (
        f"Novo {parse_number(placar_obj.get('nota_novo_anuncio'), 0.0):.1f}/10 vs "
        f"Conc {parse_number(placar_obj.get('nota_concorrente'), 0.0):.1f}/10"
        if has_competitor
        else f"Autoavaliação {parse_number(placar_obj.get('nota_novo_anuncio'), 9.0):.1f}/10"
    )

    with st.container():
        sc1, sc2 = st.columns([2.2, 1.0])
        titulo_escolhido = sc1.selectbox(
            f"Escolha o Título para Salvar em Anuncios_Salvos (Nota: {total_pts}/100)",
            titles_options,
            key="fabrica_titulo_escolhido",
        )
        sc2.markdown("<div style='height: 1.7rem;'></div>", unsafe_allow_html=True)
        if sc2.button(
            "💾 Salvar em Anuncios_Salvos", type="primary", use_container_width=True
        ):
            data_br = get_brasilia_now().strftime("%Y-%m-%d %H:%M:%S")
            row_save = [
                usuario,
                data_br,
                result_state["produto"],
                titulo_escolhido,
                str(data.get("descricao_pronta", "")),
                nota_comp_str,
                total_pts,
            ]
            with st.spinner("Gravando na aba Anuncios_Salvos..."):
                ok, msg = append_saved_ad_to_sheets(row_save)
            if ok:
                st.success(f"{msg} (Pontuacao_SEO_Qualidade: {total_pts}/100)")
            else:
                st.error(msg)


def render_resgate_anuncio() -> None:
    """Aba 6: Resgate de Anúncio (Diagnóstico por Link .com.br + Plano Pronto para Copiar)."""
    st.markdown(
        """
        <div class="hero-header">
            <h1 class="hero-title">🚑 Resgate de Anúncio — Diagnóstico por Link (.com.br)</h1>
            <p class="hero-subtitle">
                Cole o link real do anúncio com baixa venda no Brasil ou informe os dados manualmente. O sistema audita concorrência direta na plataforma e entrega alterações prontas para copiar e colar.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    resg_prefill = st.session_state.pop("resgate_prefill", None) or {}
    with st.form("resgate_anuncio_form"):
        link_anuncio = st.text_input(
            "🔗 Link (URL) do Anúncio Real com Baixa Venda (.com.br)",
            value=str(resg_prefill.get("url", "")),
            placeholder="https://produto.mercadolivre.com.br/MLB-...",
        )

        with st.expander("📝 Ou Preencha / Complemente os Dados Manualmente", expanded=bool(resg_prefill.get("titulo"))):
            titulo_atual = st.text_input(
                "Título Atual",
                value=str(resg_prefill.get("titulo", "")),
                placeholder="ex: Tapete para cachorro barato 30un promocao",
            )

            c1, c2, c3, c4 = st.columns(4)
            preco_atual = c1.number_input(
                "Preço (R$)",
                min_value=0.0,
                value=float(resg_prefill.get("preco", 0.0) or 0.0),
                step=1.0,
            )
            num_fotos = c2.number_input("Nº de Fotos", min_value=0, max_value=30, value=4, step=1)
            visitas_30d = c3.number_input("Visitas (30 dias)", min_value=0, value=250, step=10)
            vendas_30d = c4.number_input(
                "Vendas (30 dias)",
                min_value=0,
                value=int(resg_prefill.get("vendas", 0) or 0),
                step=1,
            )

            f1, f2 = st.columns(2)
            full_manual = f1.checkbox("Envio Full Ativo", value=False)
            cat_manual = f2.checkbox("No Catálogo / Buy Box", value=False)

            descricao_atual = st.text_area(
                "Descrição Atual (opcional)",
                height=110,
                placeholder="Cole aqui a descrição atual do anúncio com baixa performance...",
            )
            suspeita = st.text_input(
                "Suspeita do Vendedor",
                value=str(resg_prefill.get("suspeita", "")),
                placeholder="ex: Recebo cliques mas o preço ou falta de Full trava a conversão.",
            )

        resgatar_btn = st.form_submit_button(
            "🔍 Gerar Possíveis Alterações",
            type="primary",
            use_container_width=True,
        )

    if resgatar_btn:
        clean_link = link_anuncio.strip()
        if not clean_link and not titulo_atual.strip():
            st.warning("Cole o Link (URL .com.br) do anúncio ou informe o Título Atual manualmente.")
        elif clean_link and not is_allowed_brazil_marketplace_url(clean_link):
            st.error(
                "URL bloqueada: informe apenas links reais do Brasil "
                "(mercadolivre.com.br, shopee.com.br ou magazineluiza.com.br)."
            )
        else:
            with st.spinner("Coletando dados reais do anúncio no Brasil e auditando concorrência..."):
                scraped = scrape_competitor_listing_for_ai(clean_link) if clean_link else None
                final_titulo = titulo_atual.strip() or (scraped.get("titulo") if scraped else "") or "Anúncio Pet Brasil"
                final_preco = preco_atual if preco_atual > 0 else float((scraped or {}).get("preco", 0.0) or 0.0)
                final_fotos = int(num_fotos) if num_fotos > 0 else int((scraped or {}).get("fotos", 4) or 4)
                final_full = bool(full_manual or (scraped or {}).get("full", False))
                final_catalogo = bool(cat_manual or (scraped or {}).get("catalogo", False))
                final_desc = descricao_atual.strip() or str((scraped or {}).get("descricao", "") or "")
                marketplace_name = str((scraped or {}).get("marketplace") or "Mercado Livre")

                plat_key = (
                    "shopee"
                    if marketplace_name == "Shopee"
                    else "magalu"
                    if marketplace_name == "Magalu"
                    else "mercadolivre"
                )
                search_terms = " ".join(re.findall(r"[a-zA-ZÀ-ÿ0-9]+", final_titulo)[:6])
                comp_items: List[Dict[str, Any]] = []
                if len(search_terms) >= 3:
                    comp_items, _, _ = search_radar_nicho_pet(search_terms, plat_key, target_limit=20)

                comp_prices = [float(c.get("Preco", 0.0)) for c in comp_items if float(c.get("Preco", 0.0)) > 0]
                preco_medio_comp = sum(comp_prices) / len(comp_prices) if comp_prices else 0.0
                preco_min_comp = min(comp_prices) if comp_prices else 0.0
                pos_est = None
                if clean_link and comp_items:
                    norm_u = clean_link.split("?")[0].rstrip("/").lower()
                    for idx_c, c_it in enumerate(comp_items, start=1):
                        if str(c_it.get("Link", "")).split("?")[0].rstrip("/").lower() == norm_u:
                            pos_est = idx_c
                            break
                    if pos_est is None:
                        pos_est = len(comp_items) + 5

                taxa_conv = (vendas_30d / visitas_30d * 100.0) if visitas_30d > 0 else 0.0
                comp_lines = "\n".join(
                    f"- {c.get('Titulo')} | R$ {float(c.get('Preco', 0)):.2f} | Full={c.get('Full')} | Catalogo={c.get('Catalogo')}"
                    for c in comp_items[:6]
                ) or "Sem concorrentes diretos listados."

                prompt_resgate = f"""
Você é um consultor especialista em recuperação de anúncios e SEO técnico de e-commerce no Brasil.
Diagnostique por que o anúncio abaixo está vendendo pouco e entregue alterações ESTRATÉGICAS PRONTAS para copiar e colar.
PROIBIDO inventar especificações ou usar adjetivos genéricos (melhor do mercado, incrível, imperdível, maravilhoso, super oferta, barato).

DADOS DO ANÚNCIO REAL:
- URL: {clean_link or 'Modo manual'}
- Marketplace: {marketplace_name}
- Título Atual: {final_titulo}
- Preço Atual: R$ {final_preco:.2f}
- Fotos: {final_fotos}
- Posição Estimada na Busca: {pos_est or 'Fora Top 20'}
- Full: {'Sim' if final_full else 'Não'} | Catálogo/Buy Box: {'Sim' if final_catalogo else 'Não'}
- Visitas (30d): {int(visitas_30d)} | Vendas (30d): {int(vendas_30d)} (Conv: {taxa_conv:.2f}%)
- Preço Médio Concorrência Direta: R$ {preco_medio_comp:.2f} (Mín: R$ {preco_min_comp:.2f})
- Descrição Atual: {final_desc[:1200] or 'Não informada'}
- Suspeita do Vendedor: {suspeita.strip() or 'Não informada'}

CONCORRÊNCIA DIRETA NO BRASIL:
{comp_lines}

RESPONDA ESTRITAMENTE EM JSON VÁLIDO:
{{
  "gargalos_detectados": ["Tráfego/SEO", "Preço fora da faixa", "Falta de Full/Catálogo", "Quebra de Objeções"],
  "gargalo_principal": "Tráfego/SEO" | "Preço fora da faixa" | "Falta de Full/Catálogo" | "Quebra de Objeções",
  "diagnostico_resumo": "Diagnóstico direto em 3 frases explicando por que não está vendendo.",
  "palavras_chave_reais": ["termo real 1", "termo real 2", "termo real 3"],
  "novos_titulos_seo": ["Título técnico 1 <= 60 chars", "Título 2", "Título 3", "Título 4"],
  "nova_abertura": "Nova abertura estratégica de 3 a 5 linhas pronta para copiar e colar.",
  "nova_descricao_completa": "Descrição estratégica completa dividida em:\n1. GANCHO\n...\n\n2. FICHA TÉCNICA REAL\n...\n\n3. QUEBRA DE OBJEÇÕES (FAQ)\n...\n\n4. GARANTIA E CTA\n...",
  "preco_sugerido": 0.00,
  "justificativa_preco": "Explicação do preço sugerido em R$ frente aos concorrentes.",
  "checklist_melhoria": ["Item 1", "Item 2", "Item 3", "Item 4", "Item 5"]
}}
"""
                try:
                    client = get_gemini_client()
                    response = generate_gemini_content_with_cascade(
                        client,
                        prompt_resgate,
                        config=types.GenerateContentConfig(
                            response_mime_type="application/json",
                            system_instruction=(
                                f"{BRAZIL_AI_SYSTEM_INSTRUCTION} "
                                "Responda apenas em JSON válido, direto, técnico e acionável em português do Brasil sem adjetivos genéricos."
                            ),
                        ),
                    )
                    parsed_resgate = parse_gemini_json(response.text or "")
                    clean_new_titles = [
                        _truncate_seo_title(str(t), 60)
                        for t in (parsed_resgate.get("novos_titulos_seo") or [])[:5]
                        if str(t).strip()
                    ]
                    st.session_state["resgate_result"] = {
                        "listing": {
                            "url": clean_link,
                            "marketplace": marketplace_name,
                            "titulo": final_titulo,
                            "preco": final_preco,
                            "fotos": final_fotos,
                            "pos_est": pos_est,
                            "full": final_full,
                            "catalogo": final_catalogo,
                            "preco_medio_comp": preco_medio_comp,
                            "taxa_conv": round(taxa_conv, 2),
                        },
                        "gargalos": parsed_resgate.get("gargalos_detectados") or ["Tráfego/SEO"],
                        "gargalo_principal": parsed_resgate.get("gargalo_principal") or "Tráfego/SEO",
                        "diagnostico_resumo": str(parsed_resgate.get("diagnostico_resumo", "")),
                        "palavras_chave_reais": parsed_resgate.get("palavras_chave_reais") or [],
                        "novos_titulos_seo": clean_new_titles,
                        "nova_abertura": str(parsed_resgate.get("nova_abertura", "")),
                        "nova_descricao_completa": str(parsed_resgate.get("nova_descricao_completa", "")),
                        "preco_sugerido": parse_number(parsed_resgate.get("preco_sugerido"), final_preco),
                        "justificativa_preco": str(parsed_resgate.get("justificativa_preco", "")),
                        "checklist": parsed_resgate.get("checklist_melhoria") or [],
                        "concorrentes": comp_items[:6],
                    }
                except Exception as exc:
                    st.error(f"Erro ao executar diagnóstico com Gemini 2.5 Flash: {exc}")

    resgate = st.session_state.get("resgate_result")
    if not resgate:
        return

    lst = resgate.get("listing", {})
    gargalos_badges = " ".join(
        f'<span class="badge badge-warning" style="margin-right:6px;">{g}</span>'
        for g in (resgate.get("gargalos") or [])
    )
    st.markdown(
        f"""
        <div class="glass-card" style="margin: 1rem 0; border-color: rgba(245, 158, 11, 0.55);">
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.8rem; margin-bottom:0.5rem;">
                <div>
                    <div class="kpi-label" style="margin:0;">🩺 Diagnóstico do Anúncio · {lst.get('marketplace', 'Brasil')}</div>
                    <div style="font-size:1.05rem; font-weight:700; color:#F8FAFC;">{lst.get('titulo', '')}</div>
                </div>
                <span class="badge badge-info">Gargalo Principal: {resgate.get('gargalo_principal', '')}</span>
            </div>
            <div style="margin:0.4rem 0 0.7rem 0;">{gargalos_badges}</div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(130px, 1fr)); gap:0.6rem; margin-bottom:0.8rem;">
                <div><span style="color:#94A3B8;font-size:0.75rem;">Preço Atual</span><br><strong>{format_brl(float(lst.get('preco', 0.0)))}</strong></div>
                <div><span style="color:#94A3B8;font-size:0.75rem;">Média Concorrência</span><br><strong style="color:#34D399;">{format_brl(float(lst.get('preco_medio_comp', 0.0)))}</strong></div>
                <div><span style="color:#94A3B8;font-size:0.75rem;">Fotos</span><br><strong>{int(lst.get('fotos', 0))} un.</strong></div>
                <div><span style="color:#94A3B8;font-size:0.75rem;">Posição Est.</span><br><strong>#{lst.get('pos_est') or 'Fora Top 20'}</strong></div>
                <div><span style="color:#94A3B8;font-size:0.75rem;">Full / Catálogo</span><br><strong>{'Full' if lst.get('full') else 'Sem Full'} · {'Catálogo' if lst.get('catalogo') else 'Individual'}</strong></div>
            </div>
            <div style="color:#F8FAFC; font-size:0.95rem; line-height:1.55;">{resgate.get('diagnostico_resumo', '')}</div>
        </div>
        """,
        unsafe_allow_html=True,
    )

    st.markdown("### ✨ Plano de Possíveis Alterações Prontas (Copiar e Colar)")
    novos_titulos = resgate.get("novos_titulos_seo") or []
    titles_block = "\n".join(
        f"{idx}. {t} ({len(t)}/60 chars)" for idx, t in enumerate(novos_titulos, start=1)
    )
    st.markdown("**1. Novos Títulos SEO (≤ 60 caracteres):**")
    st.code(titles_block or "Sem títulos gerados.", language="text")

    st.markdown("**2. Nova Abertura da Descrição:**")
    st.code(str(resgate.get("nova_abertura", "")), language="text")

    if resgate.get("nova_descricao_completa"):
        st.markdown("**3. Nova Descrição Estratégica Completa (Gancho · Ficha Técnica Real · FAQ · Garantia/CTA):**")
        st.code(str(resgate.get("nova_descricao_completa", "")), language="text")

    preco_sug = float(resgate.get("preco_sugerido", 0.0) or 0.0)
    st.markdown(f"**4. Ajuste de Preço Sugerido: {format_brl(preco_sug)}**")
    st.info(str(resgate.get("justificativa_preco", "")))

    st.markdown("**5. Checklist de Melhoria Acionável:**")
    chk_lines = "\n".join(f"- [ ] {item}" for item in (resgate.get("checklist") or []))
    st.code(chk_lines, language="text")


# ==============================================================================
# ABA 7: RAIO-X DE LOJAS (MINHA LOJA VS. CONCORRENTES)
# ==============================================================================


def infer_marketplace_and_store_name(url_loja: str, apelido: str = "") -> Tuple[str, str]:
    """Infere Marketplace brasileiro e Nome_Loja amigável a partir da URL caso apelido esteja vazio."""
    host = (urlparse(url_loja).hostname or "").lower()
    if host == "mercadolivre.com.br" or host.endswith(".mercadolivre.com.br") or host == "api.mercadolibre.com":
        mkt = "Mercado Livre"
    elif host == "shopee.com.br" or host.endswith(".shopee.com.br"):
        mkt = "Shopee"
    elif host == "magazineluiza.com.br" or host.endswith(".magazineluiza.com.br"):
        mkt = "Magalu"
    else:
        mkt = "Outro"

    if apelido.strip():
        return mkt, apelido.strip()

    cust_match = re.search(r"_CustId_(\d+)", url_loja, flags=re.IGNORECASE)
    if cust_match:
        return mkt, f"Loja ML {cust_match.group(1)}"

    parts = [p for p in urlparse(url_loja).path.split("/") if p and not p.startswith("_")]
    if parts:
        clean_slug = re.sub(r"[-_]+", " ", parts[-1]).strip().title()
        if clean_slug:
            return mkt, clean_slug[:60]

    return mkt, f"Loja {mkt}"


def prepare_store_catalog_dataframe(
    records: List[Dict[str, Any]], usuario: str
) -> pd.DataFrame:
    """Prepara DataFrame tipado do Catalogo_Lojas isolado por Usuario."""
    df = filter_user_dataframe(records, usuario)
    if df.empty:
        return df

    for col in ["Preco", "Nota"]:
        if col in df.columns:
            df[col] = df[col].apply(lambda x: parse_number(x, 0.0))
        else:
            df[col] = 0.0

    for col in ["Estoque", "Vendas_Periodo", "Qtd_Fotos"]:
        if col in df.columns:
            df[col] = df[col].apply(lambda x: parse_int(x, 1 if col == "Qtd_Fotos" else 0))
        else:
            df[col] = 1 if col == "Qtd_Fotos" else 0

    df["Data_Hora_dt"] = pd.to_datetime(df.get("Data_Hora", ""), errors="coerce")
    df["Tipo_Norm"] = df.get("Tipo", "").apply(normalize_text)
    df["Titulo_Norm"] = df.get("Titulo", "").apply(normalize_text)
    return df


def _title_tokens(text: str) -> set[str]:
    """Extrai conjunto de tokens relevantes de um título para cruzamento entre lojas."""
    stopwords = {
        "de", "da", "do", "das", "dos", "para", "com", "sem", "em", "na", "no",
        "e", "ou", "a", "o", "as", "os", "um", "uma", "por", "kit",
    }
    return {
        tok
        for tok in re.findall(r"[a-z0-9]+", normalize_text(text))
        if len(tok) > 1 and tok not in stopwords
    }


def _find_matching_my_product(
    comp_row: Dict[str, Any], my_latest_rows: List[Dict[str, Any]]
) -> Optional[Dict[str, Any]]:
    """Encontra produto equivalente em Minha Loja por ID_Anuncio ou similaridade de título."""
    comp_id = str(comp_row.get("ID_Anuncio", "")).strip().upper()
    comp_tokens = _title_tokens(str(comp_row.get("Titulo", "")))

    best_match: Optional[Dict[str, Any]] = None
    best_score = 0.0

    for my_row in my_latest_rows:
        my_id = str(my_row.get("ID_Anuncio", "")).strip().upper()
        if comp_id and my_id and comp_id == my_id:
            return my_row

        my_tokens = _title_tokens(str(my_row.get("Titulo", "")))
        if not comp_tokens or not my_tokens:
            continue
        inter = len(comp_tokens & my_tokens)
        union = len(comp_tokens | my_tokens)
        jaccard = inter / union if union > 0 else 0.0
        if jaccard >= 0.55 and jaccard > best_score:
            best_score = jaccard
            best_match = my_row

    return best_match


def compute_store_cross_analysis(
    df_latest_all: pd.DataFrame,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    """
    Cruza os catálogos mais recentes de Concorrentes contra Minha Loja:
    1) oportunidades_ouro: produtos 'Muito Escalável' dos concorrentes que Minha Loja ainda não possui.
    2) concorrente_vendendo_mais: produtos equivalentes onde o concorrente vende mais que Minha Loja.
    """
    if df_latest_all.empty:
        return [], []

    df_meu = df_latest_all[df_latest_all["Tipo_Norm"] == "minha loja"]
    df_conc = df_latest_all[df_latest_all["Tipo_Norm"] != "minha loja"]

    my_rows = df_meu.to_dict("records")
    comp_rows = df_conc.to_dict("records")

    oportunidades_ouro: List[Dict[str, Any]] = []
    concorrente_vendendo_mais: List[Dict[str, Any]] = []

    for c_row in comp_rows:
        matched_my = _find_matching_my_product(c_row, my_rows)
        escala_norm = normalize_text(c_row.get("Escalabilidade", ""))

        if matched_my is None:
            if escala_norm == "muito escalavel":
                oportunidades_ouro.append(c_row)
        else:
            vendas_conc = parse_int(c_row.get("Vendas_Periodo"), 0)
            vendas_meu = parse_int(matched_my.get("Vendas_Periodo"), 0)
            if vendas_conc > vendas_meu:
                concorrente_vendendo_mais.append(
                    {
                        "Produto": str(matched_my.get("Titulo", "")),
                        "Concorrente": str(c_row.get("Nome_Loja", "")),
                        "Meu_Preco": float(matched_my.get("Preco", 0.0)),
                        "Conc_Preco": float(c_row.get("Preco", 0.0)),
                        "Minhas_Vendas": vendas_meu,
                        "Conc_Vendas": vendas_conc,
                        "Meu_Full": str(matched_my.get("Full", "Não")),
                        "Conc_Full": str(c_row.get("Full", "Não")),
                        "Meu_Catalogo": str(matched_my.get("Catalogo", "Não")),
                        "Conc_Catalogo": str(c_row.get("Catalogo", "Não")),
                        "URL_Concorrente": str(c_row.get("URL_Produto", "")),
                    }
                )

    oportunidades_ouro.sort(
        key=lambda r: parse_int(r.get("Vendas_Periodo"), 0), reverse=True
    )
    concorrente_vendendo_mais.sort(
        key=lambda r: r["Conc_Vendas"] - r["Minhas_Vendas"], reverse=True
    )
    return oportunidades_ouro, concorrente_vendendo_mais


def _trend_badge_html(tendencia: str) -> str:
    norm = normalize_text(tendencia)
    if norm == "em alta":
        return '<span class="badge badge-success">▲ Em Alta</span>'
    if norm == "em baixa":
        return '<span class="badge badge-danger">▼ Em Baixa</span>'
    return '<span class="badge badge-info">● Estável</span>'


def _scalability_badge_html(escalabilidade: str) -> str:
    norm = normalize_text(escalabilidade)
    if norm == "muito escalavel":
        return '<span class="badge badge-success">★ Muito Escalável</span>'
    if norm == "media":
        return '<span class="badge badge-warning">◆ Média</span>'
    return '<span class="badge badge-danger">✕ Não Escalável</span>'


def _render_single_store_xray(
    df_store_history: pd.DataFrame, store_label: str
) -> None:
    """Renderiza KPIs, tabela com badges e gráfico Plotly de Validação de Compra para uma loja."""
    if df_store_history.empty:
        st.info(
            f"Ainda não há varreduras gravadas em Catalogo_Lojas para '{store_label}'. "
            "Após o próximo ciclo do monitor.py, todo o catálogo aparecerá aqui."
        )
        return

    df_sorted = df_store_history.sort_values("Data_Hora")
    df_latest = df_sorted.groupby("ID_Anuncio", as_index=False).tail(1).copy()
    df_latest = df_latest.sort_values(
        ["Vendas_Periodo", "Preco"], ascending=[False, False]
    )

    total_anuncios = len(df_latest)
    valid_prices = df_latest[df_latest["Preco"] > 0]["Preco"]
    ticket_medio = float(valid_prices.mean()) if not valid_prices.empty else 0.0
    pct_full = float(
        (df_latest["Full"].apply(normalize_text) == "sim").mean() * 100.0
    )
    pct_catalogo = float(
        (df_latest["Catalogo"].apply(normalize_text) == "sim").mean() * 100.0
    )

    k1, k2, k3, k4 = st.columns(4)
    with k1:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">Anúncios Ativos</div>
                <div class="kpi-value">{total_anuncios}</div>
                <div class="kpi-sub">Loja: <strong>{store_label}</strong></div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with k2:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">Ticket Médio da Loja</div>
                <div class="kpi-value">{format_brl(ticket_medio)}</div>
                <div class="kpi-sub">Média dos itens ativos</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with k3:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">% no Full</div>
                <div class="kpi-value" style="color:#34D399;">{pct_full:.1f}%</div>
                <div class="kpi-sub">Operação Fulfillment</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with k4:
        st.markdown(
            f"""
            <div class="glass-card">
                <div class="kpi-label">% em Catálogo</div>
                <div class="kpi-value" style="color:#38BDF8;">{pct_catalogo:.1f}%</div>
                <div class="kpi-sub">Disputa em Buybox</div>
            </div>
            """,
            unsafe_allow_html=True,
        )

    st.markdown("<div style='height: 1rem;'></div>", unsafe_allow_html=True)

    # Tabela estilizada com badges coloridas de Tendência e Escalabilidade
    html_rows: List[str] = []
    for _, row in df_latest.iterrows():
        prod_url = str(row.get("URL_Produto", "")).strip()
        titulo_txt = str(row.get("Titulo", ""))
        titulo_cell = (
            f'<a href="{prod_url}" target="_blank" style="color:#F8FAFC; text-decoration:none; font-weight:600;">{titulo_txt[:68]}</a>'
            if prod_url.startswith("http")
            else f'<strong style="color:#F8FAFC;">{titulo_txt[:68]}</strong>'
        )
        full_badge = (
            '<span class="badge badge-success">FULL</span>'
            if normalize_text(row.get("Full")) == "sim"
            else '<span class="badge badge-neutral">Normal</span>'
        )
        cat_badge = (
            '<span class="badge badge-info">Catálogo</span>'
            if normalize_text(row.get("Catalogo")) == "sim"
            else '<span class="badge badge-neutral">Clássico</span>'
        )

        roas_row = estimate_competitor_approx_roas_py(
            preco=float(row.get("Preco", 0.0)),
            marketplace=str(row.get("URL_Produto", "")),
            full=(normalize_text(row.get("Full")) == "sim"),
            catalogo=(normalize_text(row.get("Catalogo")) == "sim"),
            nota=float(row.get("Nota", 0.0)),
            vendas_est=int(row.get("Vendas_Periodo", 0)),
            preco_ref=ticket_medio,
        )

        html_rows.append(
            f"""
            <tr>
                <td>
                    {titulo_cell}<br/>
                    <span style="font-size:0.75rem; color:#94A3B8;">ID: {row.get('ID_Anuncio', '')}</span>
                </td>
                <td style="font-weight:700; color:#38BDF8;">{format_brl(float(row.get('Preco', 0.0)))}</td>
                <td><strong style="color:#FBBF24;">~{roas_row['roas_aproximado']:.1f}x</strong><br/><span style="font-size:0.72rem; color:#94A3B8;">ACOS {roas_row['acos_aproximado_pct']:.1f}%</span></td>
                <td>{int(row.get('Estoque', 0))} un.</td>
                <td style="font-weight:700; color:#34D399;">{int(row.get('Vendas_Periodo', 0))} un.</td>
                <td>{full_badge} {cat_badge}</td>
                <td>{float(row.get('Nota', 0.0)):.1f}</td>
                <td>{_trend_badge_html(str(row.get('Tendencia', 'Estável')))}</td>
                <td>{_scalability_badge_html(str(row.get('Escalabilidade', 'Média')))}</td>
            </tr>
            """
        )

    st.markdown(
        f"""
        <div class="exec-table-wrap">
            <table class="exec-table">
                <thead>
                    <tr>
                        <th>Produto</th>
                        <th>Preço</th>
                        <th>ROAS Aprox.</th>
                        <th>Estoque</th>
                        <th>Vendas Período</th>
                        <th>Modalidade</th>
                        <th>Nota</th>
                        <th>Tendência</th>
                        <th>Escalabilidade</th>
                    </tr>
                </thead>
                <tbody>
                    {"".join(html_rows)}
                </tbody>
            </table>
        </div>
        """,
        unsafe_allow_html=True,
    )

    # Gráfico Interativo de Validação de Compra (Evolução de Vendas e Estoque)
    st.markdown("<div style='height: 1.1rem;'></div>", unsafe_allow_html=True)
    product_options = [
        f"{r['ID_Anuncio']} — {str(r['Titulo'])[:70]}"
        for _, r in df_latest.iterrows()
    ]
    selected_opt = st.selectbox(
        f"📈 Selecione um produto de '{store_label}' para Validação de Compra (Curva Histórica)",
        product_options,
        key=f"xray_select_{normalize_text(store_label)}",
    )

    if selected_opt:
        selected_id = selected_opt.split(" — ")[0].strip()
        df_item_hist = df_sorted[df_sorted["ID_Anuncio"] == selected_id]

        fig_val = go.Figure()
        fig_val.add_trace(
            go.Scatter(
                x=df_item_hist["Data_Hora"],
                y=df_item_hist["Vendas_Periodo"],
                name="Vendas no Período",
                mode="lines+markers",
                line=dict(color="#34D399", width=3, shape="spline", smoothing=0.75),
                marker=dict(size=7, color="#34D399"),
                fill="tozeroy",
                fillcolor="rgba(52, 211, 153, 0.18)",
                yaxis="y1",
            )
        )
        fig_val.add_trace(
            go.Scatter(
                x=df_item_hist["Data_Hora"],
                y=df_item_hist["Estoque"],
                name="Estoque Restante",
                mode="lines+markers",
                line=dict(color="#38BDF8", width=2, dash="dot"),
                marker=dict(size=6, color="#38BDF8"),
                yaxis="y2",
            )
        )
        fig_val.update_layout(
            title=dict(
                text=f"Validação de Compra — {selected_opt}",
                font=dict(size=15, color="#F8FAFC", family="Inter"),
            ),
            paper_bgcolor="rgba(15, 23, 42, 0.45)",
            plot_bgcolor="rgba(0, 0, 0, 0)",
            font=dict(color="#CBD5E1", family="Inter"),
            xaxis=dict(title="Leituras Recorrentes", gridcolor="rgba(51, 65, 85, 0.45)"),
            yaxis=dict(
                title="Vendas no Período (un.)",
                gridcolor="rgba(51, 65, 85, 0.45)",
                rangemode="tozero",
            ),
            yaxis2=dict(
                title="Estoque (un.)",
                overlaying="y",
                side="right",
                showgrid=False,
                rangemode="tozero",
            ),
            legend=dict(orientation="h", y=1.06, x=1, xanchor="right"),
            hovermode="x unified",
            height=360,
            margin=dict(l=30, r=40, t=65, b=35),
        )
        st.plotly_chart(fig_val, use_container_width=True)


def render_raiox_lojas(
    usuario: str, df_lojas: pd.DataFrame, df_catalogo: pd.DataFrame
) -> None:
    """Aba 7: Raio-X de Lojas (Minha Loja vs. Concorrentes)."""
    st.markdown(
        """
        <div class="hero-header">
            <h1 class="hero-title">🏪 Raio-X de Lojas (Minha Loja vs. Concorrentes)</h1>
            <p class="hero-subtitle">
                Monitoramento completo de vitrines inteiras para descobrir produtos muito escaláveis e gargalos competitivos frente à concorrência.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    # Formulário no topo para cadastrar loja inteira em Lojas_Monitoradas
    with st.form("add_store_xray_form", clear_on_submit=True):
        st.markdown("#### ➕ Cadastrar Loja para Raio-X Recorrente (`Lojas_Monitoradas`)")
        c1, c2, c3, c4 = st.columns([2.2, 1.0, 1.2, 0.9])
        url_loja = c1.text_input(
            "URL da página de 'Todos os Anúncios' *",
            placeholder="https://lista.mercadolivre.com.br/_CustId_123456789",
        )
        tipo_loja = c2.selectbox("Tipo", ["Minha Loja", "Concorrente"])
        apelido_loja = c3.text_input(
            "Apelido da Loja (opcional)",
            placeholder="ex: PetShop Líder SP",
        )
        st.markdown("<div style='height: 1.7rem;'></div>", unsafe_allow_html=True)
        salvar_loja = c4.form_submit_button(
            "Salvar Loja", type="primary", use_container_width=True
        )

        if salvar_loja:
            if not is_allowed_brazil_marketplace_url(url_loja):
                st.error(
                    "Loja bloqueada: informe apenas domínios brasileiros permitidos "
                    "(mercadolivre.com.br, shopee.com.br ou magazineluiza.com.br)."
                )
            else:
                mkt_detectado, nome_resolvido = infer_marketplace_and_store_name(
                    url_loja.strip(), apelido_loja
                )
                row_store = [
                    usuario,
                    tipo_loja,
                    nome_resolvido,
                    mkt_detectado,
                    url_loja.strip(),
                ]
                with st.spinner("Salvando loja na aba Lojas_Monitoradas..."):
                    ok, msg = append_monitored_store_to_sheets(row_store)
                if ok:
                    st.success(msg)
                    st.rerun()
                else:
                    st.error(msg)

    # Descobre todas as lojas concorrentes únicas cadastradas ou já coletadas
    concorrentes_nomes: List[str] = []
    if not df_lojas.empty and "Tipo" in df_lojas.columns:
        df_l_conc = df_lojas[df_lojas["Tipo"].apply(normalize_text) != "minha loja"]
        for nome in df_l_conc.get("Nome_Loja", pd.Series(dtype=str)).tolist():
            n_clean = str(nome).strip()
            if n_clean and n_clean not in concorrentes_nomes:
                concorrentes_nomes.append(n_clean)

    if not df_catalogo.empty:
        df_c_conc = df_catalogo[df_catalogo["Tipo_Norm"] != "minha loja"]
        for nome in df_c_conc.get("Nome_Loja", pd.Series(dtype=str)).tolist():
            n_clean = str(nome).strip()
            if n_clean and n_clean not in concorrentes_nomes:
                concorrentes_nomes.append(n_clean)

    tab_labels = ["Minha Loja"] + concorrentes_nomes + ["Cruzamento Geral (Eu vs. Todos)"]
    dynamic_tabs = st.tabs(tab_labels)

    # 1ª sub-aba: Minha Loja
    with dynamic_tabs[0]:
        df_minha = (
            df_catalogo[df_catalogo["Tipo_Norm"] == "minha loja"]
            if not df_catalogo.empty
            else pd.DataFrame()
        )
        _render_single_store_xray(df_minha, "Minha Loja")

    # Sub-abas individuais por Concorrente
    for idx, conc_name in enumerate(concorrentes_nomes, start=1):
        with dynamic_tabs[idx]:
            df_conc = (
                df_catalogo[
                    (df_catalogo["Tipo_Norm"] != "minha loja")
                    & (df_catalogo["Nome_Loja"].astype(str).str.strip() == conc_name)
                ]
                if not df_catalogo.empty
                else pd.DataFrame()
            )
            _render_single_store_xray(df_conc, conc_name)

    # Última sub-aba: Cruzamento Geral (Eu vs. Todos)
    with dynamic_tabs[-1]:
        if df_catalogo.empty:
            st.info(
                "Sem dados suficientes em Catalogo_Lojas para cruzar Minha Loja vs. Concorrentes."
            )
            return

        df_latest_all = (
            df_catalogo.sort_values("Data_Hora")
            .groupby(["Tipo_Norm", "Nome_Loja", "ID_Anuncio"], as_index=False)
            .tail(1)
        )
        oportunidades_ouro, perdendo_para_conc = compute_store_cross_analysis(df_latest_all)

        st.markdown("### 🏆 Oportunidades de Ouro (Muito Escalável nos Concorrentes e Ausente na Minha Loja)")
        if not oportunidades_ouro:
            st.info("Nenhuma oportunidade nova com selo 'Muito Escalável' detectada até o momento.")
        else:
            ouro_rows_html = []
            for item in oportunidades_ouro[:25]:
                url_p = str(item.get("URL_Produto", "")).strip()
                titulo_p = str(item.get("Titulo", ""))
                titulo_link = (
                    f'<a href="{url_p}" target="_blank" style="color:#34D399; font-weight:700; text-decoration:none;">{titulo_p[:65]}</a>'
                    if url_p.startswith("http")
                    else f'<strong style="color:#34D399;">{titulo_p[:65]}</strong>'
                )
                ouro_rows_html.append(
                    f"""
                    <tr>
                        <td><span class="badge badge-warning">{item.get('Nome_Loja', '')}</span></td>
                        <td>{titulo_link}</td>
                        <td style="font-weight:700;">{format_brl(float(item.get('Preco', 0.0)))}</td>
                        <td style="font-weight:700; color:#34D399;">{int(item.get('Vendas_Periodo', 0))} un.</td>
                        <td>{item.get('Full', 'Não')} · {item.get('Catalogo', 'Não')}</td>
                        <td>{_scalability_badge_html(str(item.get('Escalabilidade', 'Muito Escalável')))}</td>
                    </tr>
                    """
                )
            st.markdown(
                f"""
                <div class="exec-table-wrap">
                    <table class="exec-table">
                        <thead>
                            <tr>
                                <th>Concorrente</th>
                                <th>Produto Oportunidade</th>
                                <th>Preço</th>
                                <th>Vendas Período</th>
                                <th>Full · Catálogo</th>
                                <th>Selo</th>
                            </tr>
                        </thead>
                        <tbody>{"".join(ouro_rows_html)}</tbody>
                    </table>
                </div>
                """,
                unsafe_allow_html=True,
            )

        st.markdown("<div style='height: 1.4rem;'></div>", unsafe_allow_html=True)
        st.markdown("### ⚔️ Produtos Iguais Onde o Concorrente Vende Mais Que Você")
        if not perdendo_para_conc:
            st.success("Nenhum produto equivalente em desvantagem de volume frente aos concorrentes monitorados.")
        else:
            comp_rows_html = []
            for item in perdendo_para_conc[:25]:
                comp_rows_html.append(
                    f"""
                    <tr>
                        <td>
                            <strong style="color:#F8FAFC;">{item['Produto'][:60]}</strong><br/>
                            <span style="font-size:0.76rem; color:#94A3B8;">vs. {item['Concorrente']}</span>
                        </td>
                        <td>
                            <span style="color:#38BDF8; font-weight:700;">{format_brl(item['Meu_Preco'])}</span>
                            <span style="color:#64748B;">vs</span>
                            <span style="color:#F59E0B; font-weight:700;">{format_brl(item['Conc_Preco'])}</span>
                        </td>
                        <td>
                            <span style="color:#F87171; font-weight:700;">{item['Minhas_Vendas']} un.</span>
                            <span style="color:#64748B;">vs</span>
                            <span style="color:#34D399; font-weight:700;">{item['Conc_Vendas']} un.</span>
                        </td>
                        <td>Eu: {item['Meu_Full']} · Conc: {item['Conc_Full']}</td>
                        <td>Eu: {item['Meu_Catalogo']} · Conc: {item['Conc_Catalogo']}</td>
                    </tr>
                    """
                )
            st.markdown(
                f"""
                <div class="exec-table-wrap">
                    <table class="exec-table">
                        <thead>
                            <tr>
                                <th>Produto Equivalente</th>
                                <th>Meu Preço vs. Concorrente</th>
                                <th>Minhas Vendas vs. Concorrente</th>
                                <th>Status FULL</th>
                                <th>Catálogo</th>
                            </tr>
                        </thead>
                        <tbody>{"".join(comp_rows_html)}</tbody>
                    </table>
                </div>
                """,
                unsafe_allow_html=True,
            )


# ==============================================================================
# ABA 8: RANKING GERAL & BATALHA (SPARKLINES + DETECTOR DE SIMILARIDADE + MODAL)
# ==============================================================================


def compute_title_similarity(title_a: str, title_b: str) -> float:
    """
    Calcula similaridade entre dois títulos de anúncio combinando SequenceMatcher
    e sobreposição de tokens relevantes (retorna valor entre 0.0 e 1.0).
    """
    norm_a = normalize_text(title_a)
    norm_b = normalize_text(title_b)
    if not norm_a or not norm_b:
        return 0.0

    seq_ratio = SequenceMatcher(None, norm_a, norm_b).ratio()
    toks_a = _title_tokens(norm_a)
    toks_b = _title_tokens(norm_b)
    if toks_a and toks_b:
        inter = len(toks_a & toks_b)
        union = len(toks_a | toks_b)
        jaccard = inter / union if union > 0 else 0.0
        overlap_min = inter / min(len(toks_a), len(toks_b))
    else:
        jaccard = 0.0
        overlap_min = 0.0

    blended = (0.45 * jaccard) + (0.35 * overlap_min) + (0.20 * seq_ratio)
    return round(max(seq_ratio, jaccard, blended), 4)


def calculate_battle_score_0_to_10(
    my_ad: Dict[str, Any], comp_ad: Dict[str, Any]
) -> float:
    """
    Calcula Nota de Comparação de 0.0 a 10.0 para o nosso anúncio frente ao concorrente:
    - Preço competitivo (até 2.5 pts)
    - Presença no Full (até 2.0 pts)
    - Presença no Catálogo (até 1.5 pts)
    - Nota do anúncio (até 2.0 pts)
    - Volume de vendas (até 2.0 pts)
    """
    my_price = parse_number(my_ad.get("preco"), 0.0)
    comp_price = parse_number(comp_ad.get("preco"), 0.0)
    if my_price > 0 and comp_price > 0:
        if my_price <= comp_price:
            price_pts = 2.5
        else:
            ratio_diff = (my_price - comp_price) / comp_price
            price_pts = max(0.3, 2.5 * (1.0 - min(1.0, ratio_diff * 2.0)))
    elif my_price > 0:
        price_pts = 1.5
    else:
        price_pts = 1.0

    my_full = normalize_text(my_ad.get("full", "")) == "sim"
    comp_full = normalize_text(comp_ad.get("full", "")) == "sim"
    if my_full and not comp_full:
        full_pts = 2.0
    elif my_full and comp_full:
        full_pts = 1.6
    elif not my_full and not comp_full:
        full_pts = 1.0
    else:
        full_pts = 0.2

    my_cat = normalize_text(my_ad.get("catalogo", "")) == "sim"
    comp_cat = normalize_text(comp_ad.get("catalogo", "")) == "sim"
    if my_cat and not comp_cat:
        cat_pts = 1.5
    elif my_cat and comp_cat:
        cat_pts = 1.2
    elif not my_cat and not comp_cat:
        cat_pts = 0.8
    else:
        cat_pts = 0.2

    my_nota = min(5.0, max(0.0, parse_number(my_ad.get("nota"), 0.0)))
    comp_nota = min(5.0, max(0.0, parse_number(comp_ad.get("nota"), 0.0)))
    if my_nota > 0:
        nota_pts = (my_nota / 5.0) * 1.6
        if my_nota >= comp_nota:
            nota_pts += 0.4
    else:
        nota_pts = 0.8 if comp_nota == 0 else 0.5

    my_vendas = max(0, parse_int(my_ad.get("vendas_estimadas"), 0))
    comp_vendas = max(0, parse_int(comp_ad.get("vendas_estimadas"), 0))
    if my_vendas + comp_vendas > 0:
        share = my_vendas / (my_vendas + comp_vendas)
        vendas_pts = min(2.0, share * 2.6)
    else:
        vendas_pts = 1.0

    total = price_pts + full_pts + cat_pts + nota_pts + vendas_pts
    return round(min(10.0, max(0.0, total)), 1)


def _infer_trend_from_series(series: List[int]) -> str:
    """Infere tendência ('Em Alta', 'Estável' ou 'Em Baixa') a partir de uma série numérica."""
    if len(series) < 2:
        return "Em Alta" if series and series[-1] >= 3 else "Estável"
    prev = series[:-1]
    prev_avg = sum(prev) / len(prev)
    last_val = series[-1]
    if prev_avg == 0:
        return "Em Alta" if last_val > 0 else "Estável"
    if last_val >= prev_avg * 1.15 and last_val > 0:
        return "Em Alta"
    if last_val <= prev_avg * 0.80 or (last_val == 0 and prev_avg >= 1.5):
        return "Em Baixa"
    return "Estável"


def _infer_scalability_from_metrics(vendas_total: int, tendencia: str) -> str:
    """Classifica escalabilidade quando vinda apenas de Historico_Hora."""
    if (tendencia == "Em Alta" and vendas_total >= 5) or (
        vendas_total >= 12 and tendencia != "Em Baixa"
    ):
        return "Muito Escalável"
    if tendencia != "Em Baixa" and vendas_total >= 2:
        return "Média"
    return "Não Escalável"


def build_general_ranking_dataset(
    df_catalogo: pd.DataFrame, df_hist: pd.DataFrame
) -> List[Dict[str, Any]]:
    """
    Consolida todos os anúncios concorrentes de Catalogo_Lojas e Historico_Hora
    (já isolados pelo Usuario), ordena por Vendas Estimadas e Faturamento Bruto,
    gera a série de vendas para Sparklines e detecta anúncios parecidos (>= 45%)
    com a Minha Loja / Meu Anuncio calculando Nota de 0 a 10.
    """
    my_ads: List[Dict[str, Any]] = []
    competitor_items: List[Dict[str, Any]] = []
    seen_comp_keys: set[Tuple[str, str]] = set()

    # 1) Coleta Minha Loja + Concorrentes de Catalogo_Lojas
    if not df_catalogo.empty:
        rows_cat = df_catalogo.to_dict("records")
        grouped_cat: Dict[Tuple[str, str, str], List[Dict[str, Any]]] = {}
        for r in rows_cat:
            t_norm = normalize_text(r.get("Tipo_Norm") or r.get("Tipo", ""))
            loja = str(r.get("Nome_Loja", "")).strip() or "Loja Monitorada"
            aid = str(r.get("ID_Anuncio", "")).strip().upper() or normalize_text(
                r.get("Titulo", "")
            )
            grouped_cat.setdefault((t_norm, loja, aid), []).append(r)

        for (t_norm, loja, aid), grp in grouped_cat.items():
            grp_sorted = sorted(grp, key=lambda x: str(x.get("Data_Hora", "")))
            latest = grp_sorted[-1]
            series = [max(0, parse_int(x.get("Vendas_Periodo"), 0)) for x in grp_sorted[-12:]]
            vendas_est = max(
                parse_int(latest.get("Vendas_Periodo"), 0),
                sum(series[-3:]) if len(series) > 1 else (series[0] if series else 0),
            )
            preco = round(parse_number(latest.get("Preco"), 0.0), 2)
            fat_est = round(vendas_est * preco, 2)
            titulo = str(latest.get("Titulo", "")).strip() or aid

            entry = {
                "rank_key": f"cat_{normalize_text(loja)}_{aid}",
                "origem": "Catalogo_Lojas",
                "loja_concorrente": loja,
                "id_anuncio": aid,
                "titulo": titulo,
                "preco": preco,
                "estoque_atual": max(0, parse_int(latest.get("Estoque"), 0)),
                "vendas_estimadas": vendas_est,
                "faturamento_estimado": fat_est,
                "full": str(latest.get("Full", "Não")).strip() or "Não",
                "catalogo": str(latest.get("Catalogo", "Não")).strip() or "Não",
                "nota": round(parse_number(latest.get("Nota"), 0.0), 2),
                "tendencia": str(latest.get("Tendencia", "")).strip()
                or _infer_trend_from_series(series),
                "escalabilidade": str(latest.get("Escalabilidade", "")).strip()
                or _infer_scalability_from_metrics(vendas_est, _infer_trend_from_series(series)),
                "sales_series": series or [0],
                "url_produto": str(latest.get("URL_Produto", "")).strip(),
            }
            if t_norm == "minha loja":
                my_ads.append(entry)
            else:
                dedup_k = (normalize_text(loja), normalize_text(titulo))
                seen_comp_keys.add(dedup_k)
                competitor_items.append(entry)

    # 2) Complementa com Meu Anuncio + Concorrentes de Historico_Hora
    if not df_hist.empty:
        rows_hist = df_hist.to_dict("records")
        grouped_hist: Dict[Tuple[str, str, str, str], List[Dict[str, Any]]] = {}
        for r in rows_hist:
            t_norm = normalize_text(r.get("Tipo_Norm") or r.get("Tipo", ""))
            grupo = str(r.get("Grupo_Produto", "")).strip() or "Monitorado"
            mkt = str(r.get("Marketplace", "")).strip() or "Marketplace"
            titulo = str(r.get("Titulo", "")).strip() or grupo
            grouped_hist.setdefault((t_norm, grupo, mkt, titulo), []).append(r)

        for (t_norm, grupo, mkt, titulo), grp in grouped_hist.items():
            grp_sorted = sorted(grp, key=lambda x: str(x.get("Data_Hora", "")))
            latest = grp_sorted[-1]
            series = [max(0, parse_int(x.get("Vendas_na_Hora"), 0)) for x in grp_sorted[-12:]]
            vendas_sum = sum(max(0, parse_int(x.get("Vendas_na_Hora"), 0)) for x in grp_sorted)
            fat_sum = round(
                sum(parse_number(x.get("Faturamento_Hora"), 0.0) for x in grp_sorted), 2
            )
            preco = round(parse_number(latest.get("Preco"), 0.0), 2)
            if fat_sum <= 0 and vendas_sum > 0 and preco > 0:
                fat_sum = round(vendas_sum * preco, 2)

            tend = _infer_trend_from_series(series)
            loja_label = f"{mkt} · {grupo}"
            entry = {
                "rank_key": f"hist_{normalize_text(mkt)}_{normalize_text(titulo)[:28]}",
                "origem": "Historico_Hora",
                "loja_concorrente": loja_label,
                "id_anuncio": grupo[:24].upper(),
                "titulo": titulo,
                "preco": preco,
                "estoque_atual": max(0, parse_int(latest.get("Estoque_Atual"), 0)),
                "vendas_estimadas": vendas_sum,
                "faturamento_estimado": fat_sum,
                "full": str(latest.get("Full", "Não")).strip() or "Não",
                "catalogo": str(latest.get("Catalogo", "Não")).strip() or "Não",
                "nota": round(parse_number(latest.get("Nota"), 0.0), 2),
                "tendencia": tend,
                "escalabilidade": _infer_scalability_from_metrics(vendas_sum, tend),
                "sales_series": series or [0],
                "url_produto": "",
            }

            if t_norm == "meu anuncio":
                my_ads.append(entry)
            else:
                dedup_k = (normalize_text(loja_label), normalize_text(titulo))
                title_already_in_cat = any(
                    normalize_text(c["titulo"]) == normalize_text(titulo)
                    for c in competitor_items
                )
                if dedup_k not in seen_comp_keys and not title_already_in_cat:
                    seen_comp_keys.add(dedup_k)
                    competitor_items.append(entry)

    # 3) Ordenação executiva por Vendas Estimadas e Faturamento Bruto Estimado
    competitor_items.sort(
        key=lambda x: (
            x["vendas_estimadas"],
            x["faturamento_estimado"],
            x["preco"],
        ),
        reverse=True,
    )

    # 4) Detector automático de 'Anúncio Parecido com o Seu' (>= 45%) + Nota 0 a 10
    for idx, comp in enumerate(competitor_items, start=1):
        comp["posicao"] = idx
        best_my: Optional[Dict[str, Any]] = None
        best_sim = 0.0

        for my_item in my_ads:
            sim = compute_title_similarity(comp["titulo"], my_item["titulo"])
            if sim >= 0.45 and sim > best_sim:
                best_sim = sim
                best_my = my_item

        if best_my is not None:
            comp["matched_my_ad"] = best_my
            comp["similarity_pct"] = round(best_sim * 100.0, 1)
            comp["battle_score"] = calculate_battle_score_0_to_10(best_my, comp)
        else:
            comp["matched_my_ad"] = None
            comp["similarity_pct"] = 0.0
            comp["battle_score"] = None

    return competitor_items


def build_sparkline_figure(sales_series: List[int], tendencia: str) -> go.Figure:
    """
    Cria mini-gráfico de linha (Sparkline ~60px) colorido dinamicamente pela tendência:
    Verde (#00E676) em alta | Amarelo (#FFD600) estável | Vermelho (#FF5252) em queda.
    """
    norm_t = normalize_text(tendencia)
    if norm_t == "em alta":
        line_color = "#00E676"
        fill_color = "rgba(0, 230, 118, 0.16)"
    elif norm_t in ("em baixa", "em queda"):
        line_color = "#FF5252"
        fill_color = "rgba(255, 82, 82, 0.16)"
    else:
        line_color = "#FFD600"
        fill_color = "rgba(255, 214, 0, 0.14)"

    y_vals = list(sales_series) if sales_series else [0, 0]
    if len(y_vals) == 1:
        y_vals = [y_vals[0], y_vals[0]]
    x_vals = list(range(1, len(y_vals) + 1))

    fig = go.Figure(
        go.Scatter(
            x=x_vals,
            y=y_vals,
            mode="lines",
            line=dict(color=line_color, width=2.4, shape="spline", smoothing=0.8),
            fill="tozeroy",
            fillcolor=fill_color,
            hovertemplate="Leitura %{x}: <b>%{y}</b> un.<extra></extra>",
        )
    )
    fig.update_layout(
        height=62,
        margin=dict(l=2, r=2, t=4, b=4),
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        showlegend=False,
        xaxis=dict(visible=False, showgrid=False, zeroline=False),
        yaxis=dict(visible=False, showgrid=False, zeroline=False, rangemode="tozero"),
    )
    return fig


def _generate_battle_improvement_plan(
    my_ad: Dict[str, Any], comp_ad: Dict[str, Any]
) -> Dict[str, Any]:
    """Envia ambos os anúncios para gemini-2.5-flash via google-genai para gerar plano tático."""
    prompt = f"""
Você é um estrategista sênior de marketplaces brasileiros no nicho Pet.
Compare o NOSSO ANÚNCIO com o ANÚNCIO CONCORRENTE e gere um plano prático e objetivo para colocarmos o nosso anúncio acima do concorrente em conversão e vendas.

NOSSO ANÚNCIO:
- Título: {my_ad.get('titulo', '')}
- Preço: R$ {parse_number(my_ad.get('preco'), 0.0):.2f}
- Estoque Atual: {parse_int(my_ad.get('estoque_atual'), 0)}
- Vendas Estimadas no Período: {parse_int(my_ad.get('vendas_estimadas'), 0)}
- FULL: {my_ad.get('full', 'Não')}
- Catálogo: {my_ad.get('catalogo', 'Não')}
- Nota: {parse_number(my_ad.get('nota'), 0.0):.1f}

ANÚNCIO CONCORRENTE ({comp_ad.get('loja_concorrente', '')}):
- Título: {comp_ad.get('titulo', '')}
- Preço: R$ {parse_number(comp_ad.get('preco'), 0.0):.2f}
- Estoque Atual: {parse_int(comp_ad.get('estoque_atual'), 0)}
- Vendas Estimadas no Período: {parse_int(comp_ad.get('vendas_estimadas'), 0)}
- FULL: {comp_ad.get('full', 'Não')}
- Catálogo: {comp_ad.get('catalogo', 'Não')}
- Nota: {parse_number(comp_ad.get('nota'), 0.0):.1f}

RETORNE ESTRITAMENTE EM JSON VÁLIDO com as seguintes chaves:
{{
  "resumo_executivo": "Diagnóstico direto em 2 linhas de por que o concorrente performa como está e onde está nossa alavanca.",
  "titulo_seo": {{
    "novo_titulo_sugerido": "Título otimizado <= 60 caracteres focado em busca real",
    "acoes": ["ação 1", "ação 2"]
  }},
  "preco_oferta": {{
    "estrategia": "Sugestão de preço, kit, cupom ou ancoragem",
    "acoes": ["ação 1", "ação 2"]
  }},
  "logistica": {{
    "diagnostico_full_envio": "Recomendação sobre FULL, prazo e catálogo",
    "acoes": ["ação 1", "ação 2"]
  }},
  "quebra_objecoes": {{
    "pontos_criticos": ["objeção/argumento 1", "objeção/argumento 2", "objeção/argumento 3"]
  }}
}}
"""
    client = get_gemini_client()
    response = generate_gemini_content_with_cascade(
        client,
        prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            system_instruction=(
                f"{BRAZIL_AI_SYSTEM_INSTRUCTION} "
                "Responda apenas JSON válido em português do Brasil, direto ao ponto e acionável."
            ),
        ),
    )
    return parse_gemini_json(response.text or "")


@st.dialog("Auditoria de Batalha: Você vs. Concorrente", width="large")
def open_battle_audit_dialog(comp_item: Dict[str, Any]) -> None:
    """Modal de Comparação Profunda lado a lado + Plano de Melhoria com Gemini 2.5 Flash."""
    my_ad = comp_item.get("matched_my_ad") or {}
    battle_score = parse_number(comp_item.get("battle_score"), 0.0)
    sim_pct = parse_number(comp_item.get("similarity_pct"), 0.0)

    my_title_esc = html_lib.escape(str(my_ad.get("titulo", "Meu Anúncio")))
    comp_title_esc = html_lib.escape(str(comp_item.get("titulo", "Concorrente")))
    comp_loja_esc = html_lib.escape(str(comp_item.get("loja_concorrente", "")))

    st.markdown(
        f"""
        <div class="glass-card" style="margin-bottom: 1rem; border-color: rgba(56, 189, 248, 0.50);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.8rem;">
                <div>
                    <div class="kpi-label" style="margin-bottom:0.2rem;">Similaridade Detectada: {sim_pct:.1f}%</div>
                    <div style="font-size:0.95rem; font-weight:700; color:#F8FAFC;">
                        Seu Anúncio vs. #{comp_item.get('posicao', '-')} ({comp_loja_esc})
                    </div>
                </div>
                <div style="text-align:right;">
                    <span class="badge badge-info" style="font-size:0.92rem; padding:0.35rem 0.85rem;">
                        Nota da Batalha: {battle_score:.1f} / 10
                    </span>
                </div>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )

    # Tabela comparativa lado a lado
    my_preco = parse_number(my_ad.get("preco"), 0.0)
    comp_preco = parse_number(comp_item.get("preco"), 0.0)
    my_est = parse_int(my_ad.get("estoque_atual"), 0)
    comp_est = parse_int(comp_item.get("estoque_atual"), 0)
    my_vendas = parse_int(my_ad.get("vendas_estimadas"), 0)
    comp_vendas = parse_int(comp_item.get("vendas_estimadas"), 0)
    my_nota = parse_number(my_ad.get("nota"), 0.0)
    comp_nota = parse_number(comp_item.get("nota"), 0.0)

    st.markdown(
        f"""
        <div class="exec-table-wrap" style="margin-bottom: 1rem;">
            <table class="exec-table">
                <thead>
                    <tr>
                        <th>Critério</th>
                        <th>Seu Anúncio ({my_title_esc[:42]})</th>
                        <th>Concorrente ({comp_title_esc[:42]})</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>Preço</strong></td>
                        <td style="color:{'#34D399' if my_preco <= comp_preco and my_preco > 0 else '#F8FAFC'}; font-weight:700;">{format_brl(my_preco)}</td>
                        <td style="color:#38BDF8; font-weight:700;">{format_brl(comp_preco)}</td>
                    </tr>
                    <tr>
                        <td><strong>Estoque</strong></td>
                        <td>{my_est} un.</td>
                        <td>{comp_est} un.</td>
                    </tr>
                    <tr>
                        <td><strong>Vendas Estimadas</strong></td>
                        <td style="color:{'#34D399' if my_vendas >= comp_vendas else '#F87171'}; font-weight:700;">{my_vendas} un.</td>
                        <td style="color:#34D399; font-weight:700;">{comp_vendas} un.</td>
                    </tr>
                    <tr>
                        <td><strong>FULL</strong></td>
                        <td>{html_lib.escape(str(my_ad.get('full', 'Não')))}</td>
                        <td>{html_lib.escape(str(comp_item.get('full', 'Não')))}</td>
                    </tr>
                    <tr>
                        <td><strong>Catálogo</strong></td>
                        <td>{html_lib.escape(str(my_ad.get('catalogo', 'Não')))}</td>
                        <td>{html_lib.escape(str(comp_item.get('catalogo', 'Não')))}</td>
                    </tr>
                    <tr>
                        <td><strong>Nota</strong></td>
                        <td>{my_nota:.1f} ⭐</td>
                        <td>{comp_nota:.1f} ⭐</td>
                    </tr>
                </tbody>
            </table>
        </div>
        """,
        unsafe_allow_html=True,
    )

    if "ranking_ai_plans" not in st.session_state:
        st.session_state["ranking_ai_plans"] = {}

    plan_key = f"{comp_item.get('rank_key', '')}::{my_ad.get('id_anuncio', '')}"
    if st.button(
        "🚀 Gerar Plano de Melhoria com IA",
        type="primary",
        use_container_width=True,
        key=f"ai_plan_btn_{plan_key}",
    ):
        with st.spinner("Consultando Gemini 2.5 Flash para montar seu plano de ultrapassagem..."):
            try:
                ai_plan = _generate_battle_improvement_plan(my_ad, comp_item)
                st.session_state["ranking_ai_plans"][plan_key] = ai_plan
            except Exception as exc:
                st.error(f"Erro ao gerar plano com Gemini 2.5 Flash: {exc}")

    saved_plan = st.session_state["ranking_ai_plans"].get(plan_key)
    if saved_plan:
        st.markdown(
            f"""
            <div class="glass-card" style="margin-top:0.8rem; border-color: rgba(52, 211, 153, 0.45);">
                <div class="kpi-label">Diagnóstico Estratégico</div>
                <p style="margin:0; color:#F8FAFC; font-size:0.92rem;">
                    {html_lib.escape(str(saved_plan.get('resumo_executivo', '')))}
                </p>
            </div>
            """,
            unsafe_allow_html=True,
        )

        p1, p2 = st.columns(2)
        with p1:
            t_seo = saved_plan.get("titulo_seo", {})
            st.markdown("#### 🏷️ Título SEO")
            if t_seo.get("novo_titulo_sugerido"):
                st.code(
                    _truncate_seo_title(str(t_seo.get("novo_titulo_sugerido", "")), 60),
                    language="text",
                )
            for act in t_seo.get("acoes", []):
                st.markdown(f"- {act}")

            st.markdown("#### 🚚 Logística")
            log_obj = saved_plan.get("logistica", {})
            if log_obj.get("diagnostico_full_envio"):
                st.caption(str(log_obj.get("diagnostico_full_envio")))
            for act in log_obj.get("acoes", []):
                st.markdown(f"- {act}")

        with p2:
            pr_obj = saved_plan.get("preco_oferta", {})
            st.markdown("#### 💰 Preço / Oferta")
            if pr_obj.get("estrategia"):
                st.caption(str(pr_obj.get("estrategia")))
            for act in pr_obj.get("acoes", []):
                st.markdown(f"- {act}")

            st.markdown("#### 🛡️ Quebra de Objeções")
            q_obj = saved_plan.get("quebra_objecoes", {})
            for pt in q_obj.get("pontos_criticos", []):
                st.markdown(f"- {pt}")


# ==============================================================================
# VARREDURA COMPETITIVA, RELATÓRIO TOP NICHO, CRUD ANÚNCIOS & RANKING INTELIGENTE
# ==============================================================================


def build_competitive_sweep_audit_py(items: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Audita preços mínimo/médio/máximo, % de lojas em Catálogo, lojas por faixa e Melhor Concorrente."""
    if not items:
        return {
            "total_anuncios": 0,
            "total_lojas": 0,
            "preco_minimo": 0.0,
            "preco_medio": 0.0,
            "preco_mediano": 0.0,
            "preco_maximo": 0.0,
            "vendas_estimadas": 0,
            "qtd_lojas_catalogo": 0,
            "pct_lojas_catalogo": 0.0,
            "lojas_catalogo": [],
            "melhor_concorrente": None,
            "faixas": [
                {"id": "minimo", "label": "Faixa Preço Mínimo", "min": 0.0, "max": 0.0, "qtd_anuncios": 0, "qtd_lojas": 0, "lojas": []},
                {"id": "medio", "label": "Faixa Preço Médio", "min": 0.0, "max": 0.0, "qtd_anuncios": 0, "qtd_lojas": 0, "lojas": []},
                {"id": "maximo", "label": "Faixa Preço Máximo", "min": 0.0, "max": 0.0, "qtd_anuncios": 0, "qtd_lojas": 0, "lojas": []},
            ],
        }

    valid_prices = sorted(float(it["Preco"]) for it in items if float(it.get("Preco", 0)) > 0)
    preco_min = valid_prices[0] if valid_prices else 0.0
    preco_max = valid_prices[-1] if valid_prices else 0.0
    preco_med = round(sum(valid_prices) / len(valid_prices), 2) if valid_prices else 0.0
    preco_mediano = valid_prices[len(valid_prices) // 2] if valid_prices else 0.0
    vendas_total = sum(max(0, int(parse_number(it.get("VendasEstimadas"), 0))) for it in items)

    unique_stores = set()
    catalog_stores = set()
    for it in items:
        store = str(it.get("Vendedor") or f"{it.get('Marketplace', 'BR')} Brasil").strip()
        unique_stores.add(store)
        if bool(it.get("Catalogo")):
            catalog_stores.add(store)

    pct_cat = round((len(catalog_stores) / len(unique_stores)) * 100.0, 1) if unique_stores else 0.0

    spread = max(0.0, preco_max - preco_min)
    cut_low = round(preco_min + spread * 0.33, 2)
    cut_high = round(preco_min + spread * 0.67, 2)

    bands_stores = {"minimo": set(), "medio": set(), "maximo": set()}
    bands_counts = {"minimo": 0, "medio": 0, "maximo": 0}
    for it in items:
        store = str(it.get("Vendedor") or f"{it.get('Marketplace', 'BR')} Brasil").strip()
        p = float(it.get("Preco", 0))
        if spread < 0.01:
            bands_counts["medio"] += 1
            bands_stores["medio"].add(store)
        elif p <= cut_low:
            bands_counts["minimo"] += 1
            bands_stores["minimo"].add(store)
        elif p >= cut_high:
            bands_counts["maximo"] += 1
            bands_stores["maximo"].add(store)
        else:
            bands_counts["medio"] += 1
            bands_stores["medio"].add(store)

    max_vol = max(
        [max(int(parse_number(i.get("VendasEstimadas"), 0)), int(parse_number(i.get("Avaliacoes"), 0))) for i in items]
        + [1]
    )
    melhor: Optional[Dict[str, Any]] = None
    for it in items:
        p = float(it.get("Preco", 0))
        if preco_mediano > 0 and p > 0:
            ratio = p / preco_mediano
            p_score = 96 if ratio <= 0.92 else (90 if ratio <= 1.0 else (76 if ratio <= 1.08 else (58 if ratio <= 1.2 else 35)))
        else:
            p_score = 60

        nota = float(it.get("Nota", 0))
        rel_score = min(100, round((nota / 5.0) * 45 + (30 if it.get("Catalogo") else 8) + (25 if it.get("Full") else 5)))
        vol = max(int(parse_number(it.get("VendasEstimadas"), 0)), int(parse_number(it.get("Avaliacoes"), 0)))
        escala_score = min(100, round((math.log10(vol + 1) / math.log10(max_vol + 1)) * 100)) if vol > 0 else 15
        score_cruzado = round(p_score * 0.34 + rel_score * 0.36 + escala_score * 0.30, 1)

        if melhor is None or score_cruzado > melhor["score_cruzado"]:
            melhor = {
                "vendedor": str(it.get("Vendedor") or "Loja Brasil"),
                "titulo": str(it.get("Titulo") or ""),
                "marketplace": str(it.get("Marketplace") or "Mercado Livre"),
                "url": str(it.get("Link") or ""),
                "preco": p,
                "vendas": vol,
                "full": bool(it.get("Full")),
                "catalogo": bool(it.get("Catalogo")),
                "precificacao_score": p_score,
                "relevancia_score": rel_score,
                "escala_score": escala_score,
                "score_cruzado": score_cruzado,
            }

    return {
        "total_anuncios": len(items),
        "total_lojas": len(unique_stores),
        "preco_minimo": preco_min,
        "preco_medio": preco_med,
        "preco_mediano": preco_mediano,
        "preco_maximo": preco_max,
        "vendas_estimadas": vendas_total,
        "qtd_lojas_catalogo": len(catalog_stores),
        "pct_lojas_catalogo": pct_cat,
        "lojas_catalogo": sorted(catalog_stores),
        "melhor_concorrente": melhor,
        "faixas": [
            {
                "id": "minimo",
                "label": "Faixa Preço Mínimo",
                "min": preco_min,
                "max": preco_min if spread < 0.01 else cut_low,
                "qtd_anuncios": bands_counts["minimo"],
                "qtd_lojas": len(bands_stores["minimo"]),
                "lojas": sorted(bands_stores["minimo"]),
            },
            {
                "id": "medio",
                "label": "Faixa Preço Médio",
                "min": preco_min if spread < 0.01 else cut_low,
                "max": preco_max if spread < 0.01 else cut_high,
                "qtd_anuncios": bands_counts["medio"],
                "qtd_lojas": len(bands_stores["medio"]),
                "lojas": sorted(bands_stores["medio"]),
            },
            {
                "id": "maximo",
                "label": "Faixa Preço Máximo",
                "min": preco_max if spread < 0.01 else cut_high,
                "max": preco_max,
                "qtd_anuncios": bands_counts["maximo"],
                "qtd_lojas": len(bands_stores["maximo"]),
                "lojas": sorted(bands_stores["maximo"]),
            },
        ],
    }


def generate_category_report_py(categoria: str) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
    """Consulta mercado brasileiro via Gemini Search Grounding para gerar Relatório Top Nicho por Categoria."""
    prompt = f"""
Pesquise EXCLUSIVAMENTE no Brasil (site:mercadolivre.com.br OR site:shopee.com.br OR site:magazineluiza.com.br) o desempenho atual da categoria/nicho:
"{categoria}"

Retorne APENAS um objeto JSON válido com:
{{
  "categoria": "{categoria}",
  "ticketMedio": 129.90,
  "crescimentoDemandaPct": 14.2,
  "nivelConcorrencia": "Baixa" | "Moderada" | "Alta",
  "oportunidadeEntrada": "Resumo claro da brecha de entrada, margem e diferencial no Brasil",
  "curvaDemandaMensal": [
    {{"mes": "Jun", "indiceDemanda": 72}},
    {{"mes": "Jul", "indiceDemanda": 76}},
    {{"mes": "Ago", "indiceDemanda": 81}},
    {{"mes": "Set", "indiceDemanda": 85}},
    {{"mes": "Out", "indiceDemanda": 92}},
    {{"mes": "Nov", "indiceDemanda": 100}}
  ],
  "topProdutos": [
    {{
      "produto": "Nome real do produto mais vendido",
      "marketplaceDominante": "Mercado Livre" | "Shopee" | "Magalu",
      "precoMedio": 149.90,
      "vendasMensaisEst": 820,
      "pctFull": 70,
      "pctCatalogo": 60,
      "destaqueEstrategia": "Fator-chave da oferta",
      "urlReferencia": "https://... (.com.br real)"
    }}
  ],
  "recomendacoesPraticas": ["ação 1", "ação 2", "ação 3"]
}}
""".strip()
    try:
        client = get_gemini_client()
        resp = generate_gemini_content_with_cascade(
            client,
            prompt,
            config=types.GenerateContentConfig(
                tools=[types.Tool(google_search=types.GoogleSearch())],
                system_instruction=BRAZIL_AI_SYSTEM_INSTRUCTION,
            ),
        )
        parsed = parse_gemini_json(resp.text or "")
        if not parsed:
            return None, "Gemini Search Grounding não retornou JSON válido."
        top_valid = []
        for p in parsed.get("topProdutos", []) if isinstance(parsed.get("topProdutos"), list) else []:
            if not isinstance(p, dict):
                continue
            ref_url = str(p.get("urlReferencia", "")).strip()
            top_valid.append(
                {
                    "produto": str(p.get("produto", "")).strip(),
                    "marketplaceDominante": str(p.get("marketplaceDominante", "Mercado Livre")).strip(),
                    "precoMedio": round(parse_number(p.get("precoMedio"), 0.0), 2),
                    "vendasMensaisEst": max(0, int(parse_number(p.get("vendasMensaisEst"), 0))),
                    "pctFull": min(100, max(0, int(parse_number(p.get("pctFull"), 0)))),
                    "pctCatalogo": min(100, max(0, int(parse_number(p.get("pctCatalogo"), 0)))),
                    "destaqueEstrategia": str(p.get("destaqueEstrategia", "")).strip(),
                    "urlReferencia": ref_url if is_allowed_brazil_marketplace_url(ref_url) else "",
                }
            )
        parsed["topProdutos"] = [x for x in top_valid if x["produto"] and x["precoMedio"] > 0]
        return parsed, None
    except Exception as exc:
        return None, f"Erro ao gerar relatório de categoria: {exc}"


def generate_listing_suggestions_py(
    df_cfg: pd.DataFrame, df_hist: pd.DataFrame, df_catalogo: pd.DataFrame
) -> List[Dict[str, Any]]:
    """Gera sugestões automáticas de Buy Box, Full, margem e estoque para os anúncios do usuário."""
    if df_cfg.empty:
        return []
    suggestions: List[Dict[str, Any]] = []
    my_rows = df_cfg[df_cfg["Tipo"].apply(lambda x: normalize_text(x) == "meu anuncio")]
    comp_rows = df_cfg[df_cfg["Tipo"].apply(lambda x: normalize_text(x) == "concorrente")]

    for _, row in my_rows.iterrows():
        grupo = str(row.get("Grupo_Produto", "")).strip()
        mkt = str(row.get("Marketplace", "Mercado Livre")).strip()
        custo = parse_number(row.get("Meu_Custo"), 0.0)
        imp = parse_number(row.get("Imposto_Pct"), 6.0)
        com = parse_number(row.get("Comissao_Pct"), 12.0)
        taxa = parse_number(row.get("Taxa_Fixa"), 0.0)
        frete = parse_number(row.get("Frete_Estimado"), 0.0)

        hist_mine = (
            df_hist[
                (df_hist["Grupo_Produto"].astype(str).str.strip().str.lower() == grupo.lower())
                & (df_hist["Tipo"].apply(lambda x: normalize_text(x) == "meu anuncio"))
            ]
            if not df_hist.empty
            else pd.DataFrame()
        )
        latest_mine = hist_mine.iloc[-1] if not hist_mine.empty else None
        preco = parse_number(latest_mine["Preco"], 0.0) if latest_mine is not None else 0.0
        estoque = int(parse_number(latest_mine["Estoque_Atual"], 0)) if latest_mine is not None else 0
        is_full = normalize_text(latest_mine["Full"]) == "sim" if latest_mine is not None else False
        is_cat = normalize_text(latest_mine["Catalogo"]) == "sim" if latest_mine is not None else False

        comp_prices: List[float] = []
        if not df_hist.empty and not comp_rows.empty:
            hist_comp = df_hist[
                (df_hist["Grupo_Produto"].astype(str).str.strip().str.lower() == grupo.lower())
                & (df_hist["Tipo"].apply(lambda x: normalize_text(x) == "concorrente"))
            ]
            comp_prices.extend(
                [parse_number(p, 0.0) for p in hist_comp["Preco"].tolist() if parse_number(p, 0.0) > 0]
            )
        min_comp = min(comp_prices) if comp_prices else 0.0

        denom = 1.0 - (imp + com) / 100.0
        eq_price = ((custo + taxa + frete) / denom) if denom > 0 else 0.0

        if not is_cat and min_comp > 0 and preco > min_comp:
            alvo = round(max(min_comp - 0.5, eq_price), 2)
            suggestions.append(
                {
                    "grupo": grupo,
                    "mkt": mkt,
                    "categoria": "Buy Box",
                    "prioridade": "Alta",
                    "acao": f"Ajustar preço de {format_brl(preco)} para {format_brl(alvo)}",
                    "detalhe": f"Menor concorrente em {format_brl(min_comp)}; equilíbrio em {format_brl(eq_price)}.",
                }
            )
        if not is_full:
            suggestions.append(
                {
                    "grupo": grupo,
                    "mkt": mkt,
                    "categoria": "Logística Full",
                    "prioridade": "Média",
                    "acao": "Ativar envio Full no marketplace",
                    "detalhe": "Entrega expressa eleva conversão e temperatura de ranqueamento.",
                }
            )
        if preco > 0:
            lucro_u = preco - custo - preco * ((imp + com) / 100.0) - taxa - frete
            margem = (lucro_u / preco) * 100.0
            if margem < 10.0:
                suggestions.append(
                    {
                        "grupo": grupo,
                        "mkt": mkt,
                        "categoria": "Margem",
                        "prioridade": "Alta" if margem <= 0 else "Média",
                        "acao": f"Margem líquida baixa ({margem:.1f}%) — revisar custo ou preço",
                        "detalhe": f"Lucro líquido atual de {format_brl(lucro_u)}/un.",
                    }
                )
        if estoque <= 5 and latest_mine is not None:
            suggestions.append(
                {
                    "grupo": grupo,
                    "mkt": mkt,
                    "categoria": "Estoque",
                    "prioridade": "Alta",
                    "acao": f"Repor estoque ({estoque} un. restantes)",
                    "detalhe": "Estoque crítico reduz o ranqueamento orgânico.",
                }
            )

    return suggestions


def build_intelligent_campaign_rankings_py(
    items: List[Dict[str, Any]], platform_key: str
) -> List[Dict[str, Any]]:
    """Ranqueia estruturas/campanhas vencedoras sem expor nomes de concorrentes."""
    filtered = [
        it for it in items if platform_key == "todos" or matches_radar_platform_url(it.get("Link", ""), platform_key)
    ]
    if not filtered:
        return []

    prices = sorted(float(x["Preco"]) for x in filtered if float(x.get("Preco", 0)) > 0)
    median_p = prices[len(prices) // 2] if prices else 0.0

    campaigns: List[Dict[str, Any]] = []
    for it in filtered:
        p = float(it.get("Preco", 0.0))
        diff_pct = ((p - median_p) / median_p) * 100.0 if median_p > 0 else 0.0
        est_preco = (
            f"Agressiva ({abs(diff_pct):.0f}% abaixo da mediana)"
            if diff_pct <= -5
            else ("Alinhada à mediana" if diff_pct <= 5 else f"Premium (+{diff_pct:.0f}%)")
        )
        is_full = bool(it.get("Full"))
        is_cat = bool(it.get("Catalogo"))
        frete_est = (
            "Full Prioritário"
            if is_full
            else ("Frete Grátis ML (>R$79)" if p >= 79 and it.get("Marketplace") == "Mercado Livre" else "Frete Padrão / Cupom")
        )
        nota = float(it.get("Nota", 0.0))
        conv = round(min(6.8, 1.4 + (1.15 if is_full else 0) + (0.85 if is_cat else 0.2) + (0.65 if nota >= 4.7 else 0) + (0.55 if diff_pct <= 0 else 0)), 1)
        vol = max(int(parse_number(it.get("VendasEstimadas"), 0)), int(parse_number(it.get("Avaliacoes"), 0)))
        temp = int(parse_number(it.get("TemperaturaGraus"), 60))

        if temp >= 75:
            series = [max(1, round(vol * 0.68)), round(vol * 0.78), round(vol * 0.88), vol]
            tend = "Em alta"
        elif temp >= 50:
            series = [round(vol * 0.96), vol, round(vol * 0.99), vol]
            tend = "Estável"
        else:
            series = [round(vol * 1.25), round(vol * 1.12), round(vol * 1.05), vol]
            tend = "Em queda"

        campaigns.append(
            {
                "titulo_oferta": str(it.get("Titulo", "")),
                "marketplace": str(it.get("Marketplace", "Mercado Livre")),
                "url": str(it.get("Link", "")),
                "preco": p,
                "estrategia_preco": est_preco,
                "frete_estrategia": frete_est,
                "full": is_full,
                "catalogo": is_cat,
                "conversao_pct": conv,
                "vendas_est": vol,
                "faturamento_est": round(vol * p, 2),
                "score": temp,
                "tendencia": tend,
                "sales_series": series,
                "estrutura_tags": f"{'Catálogo Buy Box' if is_cat else 'Anúncio Individual'} + {'Full' if is_full else 'Normal'}",
            }
        )

    campaigns.sort(key=lambda c: (c["score"], c["vendas_est"]), reverse=True)
    for idx, c in enumerate(campaigns, start=1):
        c["posicao"] = idx
        c["estrutura_nome"] = f"Campanha #{idx} · {c['estrutura_tags']}"
    return campaigns


def calculate_my_listing_ads_metrics_py(
    preco_venda: float,
    custo_produto: float,
    imposto_pct: float = 6.0,
    comissao_pct: float = 12.0,
    taxa_fixa: float = 0.0,
    frete_estimado: float = 0.0,
    full: bool = False,
    catalogo: bool = False,
) -> Dict[str, Any]:
    """Calcula margem real pré-Ads, ACOS Ideal (baixo & seguro), ROAS Objetivo e classificação."""
    p = max(0.0, float(preco_venda or 0.0))
    custo = max(0.0, float(custo_produto or 0.0))
    imp = max(0.0, float(imposto_pct or 0.0))
    com = max(0.0, float(comissao_pct or 0.0))
    taxa = max(0.0, float(taxa_fixa or 0.0))
    frete = max(0.0, float(frete_estimado or 0.0))

    imp_val = round(p * (imp / 100.0), 2)
    com_val = round(p * (com / 100.0), 2)
    custos_totais = round(custo + imp_val + com_val + taxa + frete, 2)
    lucro_antes = round(p - custos_totais, 2)
    margem_antes = round((lucro_antes / p) * 100.0, 2) if p > 0 else 0.0

    acos_break_even = max(0.0, margem_antes)
    roas_break_even = round(100.0 / acos_break_even, 2) if acos_break_even > 0 else 0.0

    if p <= 0 or margem_antes < 10.0 or lucro_antes < 5.0:
        classificacao = "Não Impulsionar"
        acos_ideal = round(min(5.0, margem_antes * 0.25), 2) if margem_antes > 3.0 else 0.0
    elif margem_antes >= 20.0 and lucro_antes >= 12.0:
        classificacao = "Prioridade Máxima"
        acos_ideal = round(min(14.0, max(5.0, margem_antes * 0.35)), 2)
    else:
        classificacao = "Escala Moderada"
        acos_ideal = round(min(9.5, max(3.5, margem_antes * 0.32)), 2)

    roas_obj = round(100.0 / acos_ideal, 2) if acos_ideal > 0 else 0.0
    gasto_ads_ideal = round(p * (acos_ideal / 100.0), 2)
    lucro_apos = round(lucro_antes - gasto_ads_ideal, 2)
    margem_apos = round((lucro_apos / p) * 100.0, 2) if p > 0 else 0.0

    if classificacao == "Não Impulsionar":
        justificativa = (
            f"Prejuízo de {format_brl(abs(lucro_antes))}/un. antes de Ads — mídia paga amplia a perda."
            if lucro_antes <= 0
            else f"Margem real de {margem_antes:.1f}% ({format_brl(lucro_antes)}/un.) insuficiente para absorver CPC pago."
        )
        estrategia = "Ajustar preço, renegociar custo ou montar kit de maior ticket antes de ativar Ads."
    elif classificacao == "Prioridade Máxima":
        justificativa = (
            f"Margem pré-Ads sólida de {margem_antes:.1f}% ({format_brl(lucro_antes)}/un.), "
            f"deixando {format_brl(lucro_apos)}/un. livres no ACOS Ideal de {acos_ideal:.1f}%."
        )
        estrategia = (
            "Escalar em Product Ads com orçamento progressivo aproveitando Full/Catálogo."
            if (full or catalogo)
            else "Escalar lances mantendo ACOS teto rígido e ativar Full/Catálogo para reduzir CPC."
        )
    else:
        justificativa = (
            f"Margem intermediária de {margem_antes:.1f}% ({format_brl(lucro_antes)}/un.); "
            f"não ultrapassar break-even de {acos_break_even:.1f}%."
        )
        estrategia = "Rodar campanha conservadora apenas em palavras-chave fundo de funil respeitando ROAS Objetivo."

    return {
        "preco_venda": round(p, 2),
        "custos_totais_antes_ads": custos_totais,
        "lucro_real_antes_ads": lucro_antes,
        "margem_real_antes_ads_pct": margem_antes,
        "acos_break_even_pct": acos_break_even,
        "acos_ideal_pct": acos_ideal,
        "roas_break_even": roas_break_even,
        "roas_objetivo_recomendado": roas_obj,
        "lucro_liquido_apos_ads_ideal": lucro_apos,
        "margem_apos_ads_ideal_pct": margem_apos,
        "classificacao": classificacao,
        "justificativa": justificativa,
        "estrategia": estrategia,
    }


def estimate_competitor_approx_roas_py(
    preco: float,
    marketplace: str,
    full: bool = False,
    catalogo: bool = False,
    nota: float = 0.0,
    vendas_est: int = 0,
    preco_ref: float = 0.0,
) -> Dict[str, Any]:
    """Estima ROAS aproximado e estratégia de campanha de anúncios concorrentes."""
    p = max(0.0, float(preco or 0.0))
    ref = max(0.0, float(preco_ref or 0.0))
    vendas = max(0, int(vendas_est or 0))
    n = max(0.0, min(5.0, float(nota or 0.0)))

    base_margin = 22.0
    mkt_l = str(marketplace or "").lower()
    if "shopee" in mkt_l:
        base_margin -= 1.5
    elif "magalu" in mkt_l:
        base_margin -= 1.0

    if ref > 0 and p > 0:
        delta_pct = ((p - ref) / ref) * 100.0
        base_margin += max(-6.0, min(6.0, delta_pct * 0.35))
    if full:
        base_margin += 2.5
    if catalogo:
        base_margin += 1.5
    if n >= 4.6:
        base_margin += 2.0
    elif 0 < n < 4.0:
        base_margin -= 3.0

    margem_est = round(max(10.0, min(36.0, base_margin)), 1)
    acos_sust = max(4.5, min(16.0, margem_est * 0.42))
    eff = 1.0 + (0.12 if full else 0.0) + (0.08 if catalogo else 0.0) + (0.12 if vendas >= 80 else (0.05 if vendas >= 20 else -0.05))
    raw_roas = (100.0 / acos_sust) * eff
    roas_aprox = round(max(3.5, min(20.0, raw_roas)), 1)
    acos_aprox = round(100.0 / roas_aprox, 1)

    if full and (catalogo or vendas >= 50):
        nivel = "Agressivo"
        estrategia = "Ads de Alta Escala (Product Ads + Full/Buy Box reduzindo CPC)"
    elif full or vendas >= 20 or catalogo:
        nivel = "Equilibrado"
        estrategia = "Campanha de Conversão Moderada em busca direta e relevância"
    else:
        nivel = "Conservador"
        estrategia = "Defesa de Margem / Tráfego Segmentado em palavras-chave específicas"

    return {
        "roas_aproximado": roas_aprox,
        "acos_aproximado_pct": acos_aprox,
        "margem_estimada_pre_ads_pct": margem_est,
        "nivel_escala_ads": nivel,
        "estrategia_campanha": estrategia,
    }


def extract_search_query_from_brazil_url_py(raw_url: str) -> str:
    """Extrai o termo de pesquisa de URLs de busca brasileiras (.com.br)."""
    clean = (raw_url or "").strip()
    if not clean:
        return ""
    try:
        parsed = urlparse(clean)
        from urllib.parse import parse_qs, unquote
        qs = parse_qs(parsed.query)
        for key in ("keyword", "q", "query", "busca"):
            vals = qs.get(key)
            if vals and vals[0].strip():
                return re.sub(r"[+_-]+", " ", unquote(vals[0])).strip()
        segs = [unquote(s).strip() for s in parsed.path.split("/") if s.strip()]
        useful = [
            s
            for s in segs
            if not re.match(r"^(busca|search|s|p|mlb-\d+|_CustId_|_Desde_|_NoIndex_True)$", s, re.I)
            and not re.match(r"^_CustId_", s, re.I)
        ]
        target = useful[-1] if useful else (segs[0] if segs else "")
        target = re.sub(r"^MLB-?\d+-?", "", target, flags=re.I)
        return re.sub(r"[-_+]+", " ", target).strip()
    except Exception:
        return ""


def _format_band_stores_text_py(stores: List[str]) -> str:
    unique: List[str] = []
    seen = set()
    for s in stores:
        clean = str(s or "").strip()
        if clean and clean.lower() not in seen:
            seen.add(clean.lower())
            unique.append(clean)
    if not unique:
        return "0 loja(s)"
    preview = ", ".join(unique[:8])
    extra = f" (+{len(unique) - 8})" if len(unique) > 8 else ""
    return f"{len(unique)} loja(s): {preview}{extra}"


def save_market_sweep_to_sheets_py(
    usuario: str,
    termo: str,
    marketplace: str,
    audit: Dict[str, Any],
    items: List[Dict[str, Any]],
) -> Tuple[bool, str]:
    """Persiste snapshot horário da Varredura de Mercado na aba Varredura_Mercado."""
    try:
        spreadsheet = get_gspread_spreadsheet()
        if spreadsheet is None:
            return False, "Falha ao conectar ao Google Sheets."
        ws = _get_or_create_tab(
            spreadsheet, TAB_VARREDURA_MERCADO, HEADERS_VARREDURA_MERCADO
        )
        if ws is None:
            return False, "Não foi possível abrir Varredura_Mercado."

        now_br = get_brasilia_now().strftime("%Y-%m-%d %H:%M:%S")
        faixas = {f["id"]: f for f in (audit.get("faixas") or [])}
        f_min = faixas.get("minimo") or {}
        f_med = faixas.get("medio") or {}
        f_max = faixas.get("maximo") or {}

        melhor = audit.get("melhor_concorrente") or {}
        campeao_json = json.dumps(
            {
                "melhorConcorrente": {
                    "vendedor": melhor.get("vendedor", ""),
                    "marketplace": melhor.get("marketplace", ""),
                    "preco": melhor.get("preco", 0.0),
                    "scoreCruzado": melhor.get("score_cruzado", 0.0),
                    "url": melhor.get("url", ""),
                },
                "vendasEstimadasTotal": audit.get("vendas_estimadas", 0),
                "lojasNoCatalogo": audit.get("lojas_catalogo", []),
            },
            ensure_ascii=False,
        )

        row_data = [
            usuario,
            now_br,
            termo,
            marketplace,
            round(float(audit.get("preco_minimo", 0.0)), 2),
            round(float(audit.get("preco_medio", 0.0)), 2),
            round(float(audit.get("preco_maximo", 0.0)), 2),
            int(audit.get("total_anuncios", len(items))),
            int(audit.get("qtd_lojas_catalogo", 0)),
            round(float(audit.get("pct_lojas_catalogo", 0.0)), 1),
            _format_band_stores_text_py(f_min.get("lojas") or []),
            _format_band_stores_text_py(f_med.get("lojas") or []),
            _format_band_stores_text_py(f_max.get("lojas") or []),
            campeao_json,
        ]
        ws.append_row(row_data, value_input_option="RAW")
        st.cache_data.clear()
        return True, f"Varredura horária salva em Varredura_Mercado ({now_br})."
    except Exception as exc:
        return False, f"Erro ao gravar Varredura_Mercado: {exc}"


def render_varredura_e_categoria(
    usuario: str,
    df_cfg: pd.DataFrame,
    df_varredura: Optional[pd.DataFrame] = None,
) -> None:
    """Aba dedicada: Varredura Competitiva & Raio-X + Relatório Top Nicho por Categoria (100% BR)."""
    st.markdown(
        """
        <div class="hero-header">
            <h1 class="hero-title">🔍 Varredura Competitiva & Top Nicho BR</h1>
            <p class="hero-subtitle">
                Raio-X de preços (Mínimo, Médio, Máximo), Auditoria de Catálogo por loja, histórico horário em Varredura_Mercado e Relatório Executivo de Categoria 100% no Brasil (.com.br / R$).
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    tab_sweep, tab_cat = st.tabs(
        ["🔍 Raio-X de Preços & Catálogo", "📈 Relatório Top Nicho por Categoria"]
    )

    with tab_sweep:
        grupos_disp = (
            sorted([g for g in df_cfg["Grupo_Produto"].astype(str).str.strip().unique().tolist() if g])
            if not df_cfg.empty and "Grupo_Produto" in df_cfg.columns
            else []
        )
        with st.form("sweep_br_form"):
            c1, c2, c3 = st.columns([2.2, 1.3, 1.2])
            termo_livre = c1.text_input(
                "Termo ou Produto no Brasil (Nicho Livre)",
                placeholder="ex: Fritadeira Air Fryer 4L, Ração Golden 15kg, Fone Bluetooth...",
            )
            grupo_sel = c2.selectbox(
                "Ou grupo monitorado",
                ["(Usar termo digitado)"] + grupos_disp,
            )
            plat_label = c3.selectbox(
                "Plataforma BR",
                [opt[0] for opt in RADAR_PLATFORM_OPTIONS],
                index=3,
            )
            run_sweep = st.form_submit_button(
                "Executar Varredura Real & Salvar (.com.br)",
                type="primary",
                use_container_width=True,
            )

        if grupos_disp and st.button(
            "🔄 Salvar Varredura Horária de Todos os Meus Grupos",
            key="sweep_collect_all_groups_btn",
        ):
            saved_cnt = 0
            with st.spinner("Executando varredura horária dos grupos monitorados..."):
                for grp in grupos_disp[:8]:
                    g_items, _, _ = search_radar_nicho_pet(grp, "todos")
                    if g_items:
                        g_audit = build_competitive_sweep_audit_py(g_items)
                        ok_s, _ = save_market_sweep_to_sheets_py(
                            usuario, grp, "Todos BR", g_audit, g_items
                        )
                        if ok_s:
                            saved_cnt += 1
            if saved_cnt > 0:
                st.success(f"{saved_cnt} grupo(s) gravados na aba Varredura_Mercado!")
                st.rerun()
            else:
                st.warning("Nenhuma amostra pôde ser coletada agora para os grupos monitorados.")

        if run_sweep:
            termo_final = (
                grupo_sel
                if grupo_sel != "(Usar termo digitado)" and not termo_livre.strip()
                else termo_livre.strip()
            )
            if len(termo_final) < 2:
                st.warning("Informe um termo ou selecione um grupo monitorado.")
            else:
                plat_key = next(
                    (k for lbl, k, _ in RADAR_PLATFORM_OPTIONS if lbl == plat_label),
                    "todos",
                )
                with st.spinner("Consultando marketplaces brasileiros (.com.br)..."):
                    items, sources, err = search_radar_nicho_pet(termo_final, plat_key)
                if err and not items:
                    st.error(err)
                elif not items:
                    st.info("Nenhum anúncio correspondente encontrado nos domínios .com.br.")
                else:
                    audit_res = build_competitive_sweep_audit_py(items)
                    st.session_state["last_sweep_audit"] = audit_res
                    st.session_state["last_sweep_items"] = items
                    st.session_state["last_sweep_sources"] = sources
                    ok_save, msg_save = save_market_sweep_to_sheets_py(
                        usuario, termo_final, plat_label, audit_res, items
                    )
                    if ok_save:
                        st.toast(msg_save)

        audit = st.session_state.get("last_sweep_audit")
        sweep_items = st.session_state.get("last_sweep_items") or []
        if audit:
            k1, k2, k3, k4 = st.columns(4)
            k1.metric("Preço Mínimo", format_brl(audit["preco_minimo"]))
            k2.metric("Preço Médio", format_brl(audit["preco_medio"]))
            k3.metric("Preço Máximo", format_brl(audit["preco_maximo"]))
            k4.metric("Vendas Estimadas", f"{audit['vendas_estimadas']} un.")

            melhor = audit.get("melhor_concorrente")
            if melhor:
                mc1, mc2 = st.columns([3.8, 1.0], vertical_alignment="center")
                with mc1:
                    st.success(
                        f"🏆 **Melhor Concorrente do Produto:** {melhor['vendedor']} ({melhor['marketplace']}) — "
                        f"**{format_brl(melhor['preco'])}** | Score Cruzado **{melhor['score_cruzado']}/100** "
                        f"(Precificação {melhor['precificacao_score']} · Relevância {melhor['relevancia_score']} · Escala {melhor['escala_score']})"
                    )
                with mc2:
                    if st.button("⭐ Favoritar Líder", key="sweep_fav_leader_btn", use_container_width=True) and melhor.get("url"):
                        ok_f, msg_f = save_favorite_to_sheets(
                            usuario=usuario,
                            titulo=str(melhor.get("titulo", "")),
                            url=str(melhor.get("url", "")),
                            preco=float(melhor.get("preco", 0.0)),
                            qtd_fotos=1,
                            vendedor=str(melhor.get("vendedor", "")),
                            is_full=bool(melhor.get("full")),
                            is_catalogo=bool(melhor.get("catalogo")),
                        )
                        if ok_f:
                            st.success(msg_f)
                        else:
                            st.error(msg_f)

            st.subheader(
                f"Auditoria de Catálogo: {audit['qtd_lojas_catalogo']} de {audit['total_lojas']} lojas ({audit['pct_lojas_catalogo']}%)"
            )
            if audit["lojas_catalogo"]:
                st.caption("Lojas no Catálogo: " + " · ".join(audit["lojas_catalogo"]))

            cols_b = st.columns(3)
            for idx, band in enumerate(audit["faixas"]):
                with cols_b[idx]:
                    st.markdown(f"**{band['label']}**")
                    st.caption(
                        f"{format_brl(band['min'])} – {format_brl(band['max'])} | {band['qtd_lojas']} loja(s)"
                    )
                    for loja in band["lojas"][:15]:
                        st.markdown(f"- {loja}")

            if sweep_items:
                st.markdown("#### ⭐ Favoritar Amostra Coletada (.com.br)")
                sf1, sf2 = st.columns([3.3, 1.0], vertical_alignment="bottom")
                s_idx = sf1.selectbox(
                    "Selecione um anúncio da varredura para favoritar",
                    options=list(range(len(sweep_items))),
                    format_func=lambda i: f"#{i+1} · {str(sweep_items[i].get('Titulo', ''))[:65]} ({format_brl(float(sweep_items[i].get('Preco', 0.0)))})",
                    key="sweep_fav_sel",
                )
                if sf2.button("⭐ Favoritar", key="sweep_fav_item_btn", use_container_width=True):
                    chosen = sweep_items[int(s_idx)]
                    ok_f, msg_f = save_favorite_to_sheets(
                        usuario=usuario,
                        titulo=str(chosen.get("Titulo", "")),
                        url=str(chosen.get("Link", "")),
                        preco=float(chosen.get("Preco", 0.0)),
                        qtd_fotos=int(chosen.get("QtdFotos", 1) or 1),
                        vendedor=str(chosen.get("Vendedor", "")),
                        nota=float(chosen.get("Nota", 0.0)),
                        is_full=bool(chosen.get("Full")),
                        is_catalogo=bool(chosen.get("Catalogo")),
                    )
                    if ok_f:
                        st.success(msg_f)
                    else:
                        st.error(msg_f)

        if df_varredura is not None and not df_varredura.empty:
            st.markdown("#### 🕒 Histórico Horário Auditado (`Varredura_Mercado`)")
            cols_show = [
                c
                for c in [
                    "Data_Hora",
                    "Termo_ou_Grupo",
                    "Marketplace",
                    "Preco_Min",
                    "Preco_Med",
                    "Preco_Max",
                    "Qtd_Lojas_Catalogo",
                    "Pct_Catalogo",
                    "Lojas_Preco_Min",
                    "Lojas_Preco_Med",
                    "Lojas_Preco_Max",
                ]
                if c in df_varredura.columns
            ]
            st.dataframe(
                df_varredura[cols_show].tail(20).iloc[::-1],
                use_container_width=True,
                hide_index=True,
            )

    with tab_cat:
        with st.form("category_report_form"):
            cat_col1, cat_col2 = st.columns([3, 1.4])
            cat_preset = cat_col2.selectbox(
                "Sugestões",
                [
                    "(Usar campo livre)",
                    "Eletroportáteis e Cozinha",
                    "Eletrônicos e Áudio Bluetooth",
                    "Casa, Decoração e Organização",
                    "Pet Shop e Nutrição Animal",
                    "Beleza e Cuidados Pessoais",
                ],
            )
            cat_txt = cat_col1.text_input(
                "Categoria / Nicho no Brasil (Nicho Livre)",
                placeholder="ex: Fones Bluetooth TWS, Cafeteiras Elétricas, Ração Cães...",
            )
            run_cat = st.form_submit_button(
                "Gerar Relatório de Categoria",
                type="primary",
                use_container_width=True,
            )

        if run_cat:
            cat_final = (
                cat_txt.strip()
                if cat_txt.strip()
                else (cat_preset if cat_preset != "(Usar campo livre)" else "")
            )
            if len(cat_final) < 2:
                st.warning("Informe uma categoria para gerar o relatório.")
            else:
                with st.spinner("Gerando relatório via Gemini Search Grounding (Brasil)..."):
                    rep, err = generate_category_report_py(cat_final)
                if err:
                    st.error(err)
                elif rep:
                    st.session_state["last_cat_report"] = rep

        rep = st.session_state.get("last_cat_report")
        if rep:
            c1, c2, c3 = st.columns(3)
            c1.metric("Ticket Médio", format_brl(parse_number(rep.get("ticketMedio"), 0.0)))
            c2.metric("Crescimento de Demanda", f"{parse_number(rep.get('crescimentoDemandaPct'), 0.0):+.1f}%")
            c3.metric("Concorrência", str(rep.get("nivelConcorrencia", "Moderada")))
            st.info(f"**Oportunidade de Entrada:** {rep.get('oportunidadeEntrada', '')}")

            curva = rep.get("curvaDemandaMensal") or []
            if curva:
                df_curva = pd.DataFrame(curva)
                fig_curva = go.Figure(
                    go.Scatter(
                        x=df_curva["mes"],
                        y=df_curva["indiceDemanda"],
                        mode="lines+markers",
                        line=dict(color="#38BDF8", width=3),
                        fill="tozeroy",
                        fillcolor="rgba(56, 189, 248, 0.22)",
                    )
                )
                fig_curva.update_layout(
                    title="Curva de Demanda Mensal (Base 100)",
                    template="plotly_dark",
                    paper_bgcolor="rgba(15, 23, 42, 0.45)",
                    plot_bgcolor="rgba(0, 0, 0, 0)",
                    height=320,
                    margin=dict(l=20, r=20, t=45, b=30),
                )
                st.plotly_chart(fig_curva, use_container_width=True)

            if rep.get("topProdutos"):
                st.subheader("Top Produtos Mais Vendidos na Categoria")
                st.dataframe(pd.DataFrame(rep["topProdutos"]), use_container_width=True)


def render_gestao_anuncios(
    usuario: str,
    df_cfg: pd.DataFrame,
    df_hist: pd.DataFrame,
    df_catalogo: pd.DataFrame,
) -> None:
    """Aba dedicada: Gestão Completa (3 Modos + Catálogos + Favoritos + Editar/Excluir + Sugestões)."""
    st.markdown(
        """
        <div class="hero-header">
            <h1 class="hero-title">🗂️ Gestão de Anúncios, Catálogos & Favoritos</h1>
            <p class="hero-subtitle">
                Cadastre anúncios únicos, importe Meu Catálogo Geral ou Catálogo do Concorrente (ranqueando Mais Vendidos, Menos Vendidos e Lucro Estimado em R$) e gerencie seus Favoritos.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    modo_cad = st.radio(
        "Modo de Cadastro / Importação",
        ["Anúncio Único", "Meu Catálogo Geral", "Catálogo do Concorrente"],
        horizontal=True,
        key="gestao_modo_import",
    )
    if modo_cad == "Anúncio Único":
        render_add_config_expander(usuario)
    else:
        mode_key = "meu_catalogo" if modo_cad == "Meu Catálogo Geral" else "catalogo_concorrente"
        with st.form(f"import_catalog_form_{mode_key}", clear_on_submit=True):
            ic1, ic2, ic3 = st.columns([2.2, 1.2, 1.0])
            cat_url = ic1.text_input(
                "URL da Loja / Vitrine (.com.br) *",
                placeholder="https://lista.mercadolivre.com.br/_CustId_...",
            )
            cat_apelido = ic2.text_input(
                "Nome / Apelido da Loja",
                placeholder="ex: Minha Vitrine Oficial BR" if mode_key == "meu_catalogo" else "ex: Concorrente Líder SP",
            )
            cat_mkt = ic3.selectbox("Marketplace", ["Mercado Livre", "Shopee", "Magalu"])
            do_import = st.form_submit_button(
                f"📦 Varrer e Importar {modo_cad}", type="primary", use_container_width=True
            )
            if do_import:
                with st.spinner(f"Varrendo vitrine brasileira para {modo_cad}..."):
                    ok_imp, msg_imp, audit_imp = import_catalog_storefront_py(
                        usuario=usuario,
                        mode=mode_key,
                        url_loja=cat_url,
                        apelido=cat_apelido,
                        marketplace=cat_mkt,
                    )
                if ok_imp:
                    st.session_state["last_catalog_import_audit"] = audit_imp
                    st.success(msg_imp)
                    st.rerun()
                else:
                    st.error(msg_imp)

    tab_cfg, tab_cats, tab_favs = st.tabs(
        ["📋 Anúncios Monitorados", "🏬 Catálogos Importados (Mais/Menos Vendidos & Lucro)", "⭐ Favoritos Salvos"]
    )

    with tab_cfg:
        col_list, col_sug = st.columns([2.2, 1.0])
        with col_list:
            st.subheader("Anúncios Cadastrados (Configuracao)")
            if df_cfg.empty:
                st.info("Nenhum anúncio cadastrado ainda para este usuário.")
            else:
                for idx, row in df_cfg.iterrows():
                    sheet_row = row.get("_sheet_row")
                    grupo = str(row.get("Grupo_Produto", "")).strip()
                    tipo = str(row.get("Tipo", "Meu Anuncio")).strip()
                    mkt = str(row.get("Marketplace", "Mercado Livre")).strip()
                    url = str(row.get("URL", "")).strip()
                    custo = parse_number(row.get("Meu_Custo"), 0.0)
                    imp = parse_number(row.get("Imposto_Pct"), 6.0)
                    com = parse_number(row.get("Comissao_Pct"), 12.0)
                    taxa = parse_number(row.get("Taxa_Fixa"), 0.0)
                    frete = parse_number(row.get("Frete_Estimado"), 0.0)

                    with st.expander(f"{grupo} · {tipo} · {mkt}", expanded=False):
                        with st.form(f"edit_cfg_form_{idx}_{sheet_row}"):
                            ec1, ec2, ec3 = st.columns(3)
                            new_tipo = ec1.selectbox(
                                "Tipo",
                                ["Meu Anuncio", "Concorrente"],
                                index=0 if normalize_text(tipo) == "meu anuncio" else 1,
                            )
                            new_grupo = ec2.text_input("Grupo_Produto", value=grupo)
                            new_mkt = ec3.selectbox(
                                "Marketplace",
                                ["Mercado Livre", "Shopee", "Magalu"],
                                index=["Mercado Livre", "Shopee", "Magalu"].index(mkt)
                                if mkt in ["Mercado Livre", "Shopee", "Magalu"]
                                else 0,
                            )
                            new_url = st.text_input("URL (.com.br)", value=url)
                            ep1, ep2, ep3, ep4, ep5, ep6 = st.columns(6)
                            new_preco = ep1.number_input("Preço Novo (R$)", min_value=0.0, value=0.0, step=1.0)
                            new_custo = ep2.number_input("Custo (R$)", min_value=0.0, value=float(custo), step=1.0)
                            new_imp = ep3.number_input("Imposto %", min_value=0.0, value=float(imp), step=0.5)
                            new_com = ep4.number_input("Comissão %", min_value=0.0, value=float(com), step=0.5)
                            new_taxa = ep5.number_input("Taxa Fixa", min_value=0.0, value=float(taxa), step=0.5)
                            new_frete = ep6.number_input("Frete Est.", min_value=0.0, value=float(frete), step=1.0)

                            b_save, b_del = st.columns(2)
                            save_btn = b_save.form_submit_button("✏️ Salvar Edição", use_container_width=True)
                            del_btn = b_del.form_submit_button("🗑️ Excluir da Planilha", use_container_width=True)

                            if save_btn:
                                if not is_allowed_brazil_marketplace_url(new_url):
                                    st.error("Use apenas URLs válidas do Brasil (.com.br).")
                                else:
                                    ok, msg = update_config_row_in_sheets(
                                        usuario=usuario,
                                        row_number=int(sheet_row) if sheet_row else None,
                                        orig_url=url,
                                        orig_grupo=grupo,
                                        row_data=[
                                            usuario,
                                            new_tipo,
                                            new_grupo.strip(),
                                            new_mkt,
                                            new_url.strip(),
                                            round(float(new_custo), 2),
                                            round(float(new_imp), 2),
                                            round(float(new_com), 2),
                                            round(float(new_taxa), 2),
                                            round(float(new_frete), 2),
                                        ],
                                        novo_preco=float(new_preco),
                                    )
                                    if ok:
                                        st.success(msg)
                                        st.rerun()
                                    else:
                                        st.error(msg)

                            if del_btn:
                                ok, msg = delete_config_row_in_sheets(
                                    usuario=usuario,
                                    row_number=int(sheet_row) if sheet_row else None,
                                    target_url=url,
                                    target_grupo=grupo,
                                )
                                if ok:
                                    st.success(msg)
                                    st.rerun()
                                else:
                                    st.error(msg)

        with col_sug:
            st.subheader("💡 Sugestões Automáticas")
            sugestoes = generate_listing_suggestions_py(df_cfg, df_hist, df_catalogo)
            if not sugestoes:
                st.caption("Sem recomendações críticas no momento.")
            else:
                for sug in sugestoes:
                    st.markdown(
                        f"""
                        <div class="glass-card" style="margin-bottom:0.7rem; padding:0.85rem;">
                            <div style="font-size:0.75rem; color:#38BDF8; font-weight:700;">
                                {html_lib.escape(sug['categoria'])} · {html_lib.escape(sug['prioridade'])}
                            </div>
                            <div style="font-size:0.86rem; font-weight:700; color:#F8FAFC; margin-top:0.2rem;">
                                {html_lib.escape(sug['grupo'])}
                            </div>
                            <div style="font-size:0.82rem; color:#E2E8F0; margin-top:0.2rem;">
                                {html_lib.escape(sug['acao'])}
                            </div>
                            <div style="font-size:0.75rem; color:#94A3B8; margin-top:0.2rem;">
                                {html_lib.escape(sug['detalhe'])}
                            </div>
                        </div>
                        """,
                        unsafe_allow_html=True,
                    )

    with tab_cats:
        df_stores_only = (
            df_catalogo[df_catalogo["Tipo_Norm"] != "favorito"].copy()
            if not df_catalogo.empty
            else pd.DataFrame()
        )
        if df_stores_only.empty:
            st.info("Nenhum catálogo importado ainda. Selecione 'Meu Catálogo Geral' ou 'Catálogo do Concorrente' acima.")
        else:
            stores_list = sorted(df_stores_only["Nome_Loja"].astype(str).str.strip().unique().tolist())
            sel_store = st.selectbox("Selecionar Loja / Catálogo", stores_list, key="gestao_cat_store_sel")
            df_s = df_stores_only[df_stores_only["Nome_Loja"].astype(str).str.strip() == sel_store].copy()
            df_s = df_s.sort_values("Data_Hora").groupby("ID_Anuncio", as_index=False).tail(1)
            df_s["Faturamento_Est"] = df_s["Preco"] * df_s["Vendas_Periodo"]
            df_s["Lucro_Estimado"] = df_s["Faturamento_Est"] * 0.22

            cm1, cm2, cm3, cm4 = st.columns(4)
            cm1.metric("Itens no Catálogo", len(df_s))
            cm2.metric("Vendas no Período", f"{int(df_s['Vendas_Periodo'].sum())} un.")
            cm3.metric("Faturamento Est.", format_brl(float(df_s["Faturamento_Est"].sum())))
            cm4.metric("Lucro Estimado (R$)", format_brl(float(df_s["Lucro_Estimado"].sum())))

            c_best, c_worst = st.columns(2)
            with c_best:
                st.markdown("##### 🏆 Mais Vendidos")
                df_best = df_s.sort_values(["Vendas_Periodo", "Faturamento_Est"], ascending=False).head(10)
                st.dataframe(
                    df_best[["Titulo", "Preco", "Vendas_Periodo", "Lucro_Estimado", "Qtd_Fotos"]],
                    use_container_width=True,
                    hide_index=True,
                )
            with c_worst:
                st.markdown("##### 📉 Menos Vendidos")
                df_worst = df_s.sort_values(["Vendas_Periodo", "Preco"], ascending=[True, True]).head(10)
                st.dataframe(
                    df_worst[["Titulo", "Preco", "Vendas_Periodo", "Lucro_Estimado", "Qtd_Fotos"]],
                    use_container_width=True,
                    hide_index=True,
                )

    with tab_favs:
        df_favs = (
            df_catalogo[df_catalogo["Tipo_Norm"] == "favorito"].copy()
            if not df_catalogo.empty
            else pd.DataFrame()
        )
        if df_favs.empty:
            st.info("Nenhum anúncio favoritado ainda. Clique em ⭐ Favoritar no Radar, Varredura ou Ranking Geral.")
        else:
            for f_idx, frow in df_favs.iloc[::-1].iterrows():
                f_url = str(frow.get("URL_Produto", "")).strip()
                f_title = str(frow.get("Titulo", "Anúncio Favoritado")).strip()
                f_preco = float(frow.get("Preco", 0.0))
                f_fotos = max(1, int(frow.get("Qtd_Fotos", 1) or 1))
                f_loja = str(frow.get("Nome_Loja", "Loja Brasil")).strip()
                fc1, fc2 = st.columns([4.0, 1.0], vertical_alignment="center")
                with fc1:
                    st.markdown(
                        f"""
                        <div class="glass-card" style="padding:0.85rem 1rem; margin-bottom:0.55rem;">
                            <div style="font-size:0.92rem; font-weight:700; color:#F8FAFC;">
                                ⭐ {html_lib.escape(f_title[:90])}
                            </div>
                            <div style="font-size:0.8rem; color:#94A3B8; margin-top:0.25rem;">
                                Loja: <strong style="color:#E2E8F0;">{html_lib.escape(f_loja)}</strong> ·
                                Preço: <strong style="color:#34D399;">{format_brl(f_preco)}</strong> ·
                                Qtd. Fotos: <strong style="color:#38BDF8;">{f_fotos}</strong> ·
                                <a href="{html_lib.escape(f_url)}" target="_blank" style="color:#38BDF8;">Abrir URL (.com.br)</a>
                            </div>
                        </div>
                        """,
                        unsafe_allow_html=True,
                    )
                with fc2:
                    if st.button("🗑️ Remover", key=f"del_fav_{f_idx}", use_container_width=True):
                        ok_d, msg_d = delete_favorite_from_sheets(usuario, f_url)
                        if ok_d:
                            st.success(msg_d)
                            st.rerun()
                        else:
                            st.error(msg_d)


def render_ranking_geral(
    usuario: str, df_hist: pd.DataFrame, df_catalogo: pd.DataFrame
) -> None:
    """Aba 8: Ranking Geral Inteligente (Campanhas Vencedoras + Catálogo Local + Top Nicho por Categoria)."""
    st.markdown(
        """
        <div class="hero-header">
            <h1 class="hero-title">🏆 Ranking Geral Inteligente</h1>
            <p class="hero-subtitle">
                Pesquise qualquer termo por plataforma brasileira para ranquear a estrutura de campanha vencedora (sem depender de nomes de concorrentes), com ROAS aproximado, curva Verde/Amarelo/Vermelho e Top Nicho por Categoria.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    tab_intel, tab_local, tab_cat_rank = st.tabs(
        [
            "⚡ Campanhas Vencedoras (Pesquisa BR)",
            "🏆 Catálogo Monitorado Local",
            "📈 Top Nicho por Categoria",
        ]
    )

    with tab_intel:
        with st.form("intelligent_ranking_form"):
            r1, r2 = st.columns([2.5, 1.3])
            termo_rank = r1.text_input(
                "Termo de Pesquisa (Nicho Livre · Brasil)",
                placeholder="ex: Fritadeira Air Fryer, Fone Bluetooth TWS, Ração Golden 15kg...",
            )
            plat_rank = r2.selectbox(
                "Plataforma",
                [opt[0] for opt in RADAR_PLATFORM_OPTIONS],
                index=3,
            )
            btn_rank = st.form_submit_button(
                "Analisar Campanhas Vencedoras",
                type="primary",
                use_container_width=True,
            )

        if btn_rank:
            if len(termo_rank.strip()) < 2:
                st.warning("Informe um termo de pesquisa válido.")
            else:
                plat_key = next(
                    (k for lbl, k, _ in RADAR_PLATFORM_OPTIONS if lbl == plat_rank),
                    "todos",
                )
                with st.spinner("Analisando estruturas vencedoras nos marketplaces BR..."):
                    items, _, err = search_radar_nicho_pet(termo_rank.strip(), plat_key)
                if err and not items:
                    st.error(err)
                else:
                    st.session_state["last_intel_campaigns"] = build_intelligent_campaign_rankings_py(
                        items, plat_key
                    )

        campaigns = st.session_state.get("last_intel_campaigns") or []
        if campaigns:
            for camp in campaigns[:30]:
                c_roas = estimate_competitor_approx_roas_py(
                    preco=float(camp["preco"]),
                    marketplace=str(camp["marketplace"]),
                    full=bool(camp.get("full")),
                    catalogo=bool(camp.get("catalogo")),
                    vendas_est=int(camp["vendas_est"]),
                )
                c_info, c_spark = st.columns([3.2, 1.2], vertical_alignment="center")
                with c_info:
                    st.markdown(
                        f"""
                        <div class="ranking-card">
                            <div style="font-size:0.82rem; font-weight:700; color:#38BDF8;">
                                {html_lib.escape(camp['estrutura_nome'])} · {html_lib.escape(camp['marketplace'])}
                            </div>
                            <div style="font-size:0.95rem; font-weight:700; color:#F8FAFC; margin:0.25rem 0;">
                                {html_lib.escape(camp['titulo_oferta'][:85])}
                            </div>
                            <div style="font-size:0.8rem; color:#94A3B8; margin-bottom:0.35rem;">
                                Estratégia: <strong style="color:#E2E8F0;">{html_lib.escape(camp['estrategia_preco'])}</strong> ·
                                Frete: <strong style="color:#E2E8F0;">{html_lib.escape(camp['frete_estrategia'])}</strong>
                            </div>
                            <div style="display:flex; flex-wrap:wrap; gap:1rem; font-size:0.82rem; color:#CBD5E1;">
                                <span>Oferta: <strong style="color:#38BDF8;">{format_brl(camp['preco'])}</strong></span>
                                <span>Conv. Est.: <strong style="color:#34D399;">{camp['conversao_pct']:.1f}%</strong></span>
                                <span>Vendas Est.: <strong>{camp['vendas_est']} un.</strong></span>
                                <span>Fat. Est.: <strong>{format_brl(camp['faturamento_est'])}</strong></span>
                                <span>ROAS Aprox.: <strong style="color:#FBBF24;">~{c_roas['roas_aproximado']:.1f}x</strong> (ACOS {c_roas['acos_aproximado_pct']:.1f}%)</span>
                            </div>
                        </div>
                        """,
                        unsafe_allow_html=True,
                    )
                with c_spark:
                    st.plotly_chart(
                        build_sparkline_figure(camp["sales_series"], camp["tendencia"]),
                        use_container_width=True,
                        config={"displayModeBar": False},
                        key=f"intel_spark_{camp['posicao']}",
                    )
                    st.markdown(
                        f"<div style='text-align:center; margin-top:-0.55rem;'>{_trend_badge_html(camp['tendencia'])}</div>",
                        unsafe_allow_html=True,
                    )
                    if camp.get("url") and st.button("⭐ Favoritar", key=f"intel_fav_{camp['posicao']}", use_container_width=True):
                        ok_f, msg_f = save_favorite_to_sheets(
                            usuario=usuario,
                            titulo=str(camp.get("titulo_oferta", "")),
                            url=str(camp.get("url", "")),
                            preco=float(camp.get("preco", 0.0)),
                            qtd_fotos=1,
                            vendedor=str(camp.get("marketplace", "Brasil")),
                            is_full=bool(camp.get("full")),
                            is_catalogo=bool(camp.get("catalogo")),
                        )
                        if ok_f:
                            st.success(msg_f)
                        else:
                            st.error(msg_f)

    with tab_local:
        df_cat_no_fav = (
            df_catalogo[df_catalogo["Tipo_Norm"] != "favorito"].copy()
            if not df_catalogo.empty
            else df_catalogo
        )
        ranking_items = build_general_ranking_dataset(df_cat_no_fav, df_hist)
        if not ranking_items:
            st.info(
                f"Nenhum anúncio concorrente encontrado para @{usuario} em Catalogo_Lojas ou Historico_Hora."
            )
        else:
            f1, f2, f3, f4 = st.columns([1.6, 1.0, 1.0, 1.0])
            busca_txt = f1.text_input(
                "Filtrar por título ou loja concorrente",
                placeholder="ex: air fryer, bluetooth, tapete...",
                key="ranking_filter_txt",
            )
            filtro_plat = f2.selectbox(
                "Plataforma",
                ["Todas", "Mercado Livre", "Shopee", "Magalu"],
                key="ranking_filter_plat",
            )
            filtro_escala = f3.selectbox(
                "Escalabilidade",
                ["Todas", "Muito Escalável", "Média", "Não Escalável"],
                key="ranking_filter_escala",
            )
            apenas_parecidos = f4.checkbox(
                "Parecidos ≥45%",
                value=False,
                key="ranking_filter_similar",
            )

            filtered_items = ranking_items
            if filtro_plat != "Todas":
                filtered_items = [
                    it for it in filtered_items if filtro_plat.lower() in normalize_text(it.get("origem", ""))
                ]
            if busca_txt.strip():
                q_norm = normalize_text(busca_txt)
                filtered_items = [
                    it
                    for it in filtered_items
                    if q_norm in normalize_text(it["titulo"])
                    or q_norm in normalize_text(it["loja_concorrente"])
                ]
            if filtro_escala != "Todas":
                escala_target = normalize_text(filtro_escala)
                filtered_items = [
                    it
                    for it in filtered_items
                    if normalize_text(it["escalabilidade"]) == escala_target
                ]
            if apenas_parecidos:
                filtered_items = [
                    it for it in filtered_items if it.get("matched_my_ad") is not None
                ]

            total_conc = len(filtered_items)
            total_vendas_rank = sum(it["vendas_estimadas"] for it in filtered_items)
            total_fat_rank = sum(it["faturamento_estimado"] for it in filtered_items)
            total_matches = sum(1 for it in filtered_items if it.get("matched_my_ad") is not None)

            k1, k2, k3, k4 = st.columns(4)
            k1.metric("Concorrentes", total_conc)
            k2.metric("Vendas Estimadas", f"{total_vendas_rank} un.")
            k3.metric("Faturamento Bruto Est.", format_brl(total_fat_rank))
            k4.metric("Confrontos Diretos", total_matches)

            for item in filtered_items[:50]:
                pos = item["posicao"]
                medal_icon = "🥇" if pos == 1 else ("🥈" if pos == 2 else ("🥉" if pos == 3 else ""))
                medal_cls = (
                    "rank-medal-1"
                    if pos == 1
                    else ("rank-medal-2" if pos == 2 else ("rank-medal-3" if pos == 3 else "rank-medal-n"))
                )
                loja_esc = html_lib.escape(str(item["loja_concorrente"]))
                titulo_esc = html_lib.escape(str(item["titulo"]))
                url_prod = str(item.get("url_produto", "")).strip()
                titulo_html = (
                    f'<a href="{html_lib.escape(url_prod)}" target="_blank" style="color:#F8FAFC; text-decoration:none; font-weight:700;">{titulo_esc[:78]}</a>'
                    if url_prod.startswith("http")
                    else f'<strong style="color:#F8FAFC;">{titulo_esc[:78]}</strong>'
                )
                escala_badge = _scalability_badge_html(item["escalabilidade"])
                item_roas = estimate_competitor_approx_roas_py(
                    preco=float(item["preco"]),
                    marketplace=str(item.get("origem", "")),
                    full=(normalize_text(item.get("full", "")) == "sim"),
                    catalogo=(normalize_text(item.get("catalogo", "")) == "sim"),
                    nota=float(item.get("nota", 0.0)),
                    vendas_est=int(item["vendas_estimadas"]),
                )

                c_info, c_spark, c_match = st.columns([3.0, 1.35, 1.45], vertical_alignment="center")
                with c_info:
                    st.markdown(
                        f"""
                        <div class="ranking-card">
                            <div style="display:flex; align-items:flex-start; gap:0.9rem;">
                                <div class="rank-medal {medal_cls}">{medal_icon} #{pos}</div>
                                <div style="flex:1; min-width:0;">
                                    <div style="display:flex; align-items:center; flex-wrap:wrap; gap:0.45rem; margin-bottom:0.28rem;">
                                        <span class="badge badge-info">{loja_esc}</span>
                                        {escala_badge}
                                        <span class="badge badge-neutral">{html_lib.escape(item['origem'])}</span>
                                    </div>
                                    <div style="font-size:0.96rem; line-height:1.35; margin-bottom:0.45rem;">{titulo_html}</div>
                                    <div style="display:flex; flex-wrap:wrap; gap:1.1rem; font-size:0.82rem; color:#CBD5E1;">
                                        <span>Preço: <strong style="color:#38BDF8;">{format_brl(item['preco'])}</strong></span>
                                        <span>Estoque: <strong>{item['estoque_atual']} un.</strong></span>
                                        <span>Vendas Est.: <strong style="color:#34D399;">{item['vendas_estimadas']} un.</strong></span>
                                        <span>Fat. Bruto Est.: <strong style="color:#F8FAFC;">{format_brl(item['faturamento_estimado'])}</strong></span>
                                        <span>ROAS Aprox.: <strong style="color:#FBBF24;">~{item_roas['roas_aproximado']:.1f}x</strong></span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        """,
                        unsafe_allow_html=True,
                    )
                with c_spark:
                    st.plotly_chart(
                        build_sparkline_figure(item["sales_series"], item["tendencia"]),
                        use_container_width=True,
                        config={"displayModeBar": False},
                        key=f"spark_{pos}_{item['rank_key']}",
                    )
                    st.markdown(
                        f"<div style='text-align:center; margin-top:-0.55rem;'>{_trend_badge_html(item['tendencia'])}</div>",
                        unsafe_allow_html=True,
                    )
                with c_match:
                    if item.get("matched_my_ad") is not None:
                        score_val = parse_number(item.get("battle_score"), 0.0)
                        st.markdown(
                            f"""
                            <div class="match-compare-box">
                                <span class="match-score-pill">Anúncio parecido | Nota: <strong>{score_val:.1f}/10</strong></span>
                            </div>
                            """,
                            unsafe_allow_html=True,
                        )
                        if st.button("⚔️ Comparar", key=f"cmp_btn_{pos}_{item['rank_key']}", use_container_width=True):
                            open_battle_audit_dialog(item)
                    else:
                        st.markdown(
                            '<div class="glass-card" style="padding:0.62rem 0.85rem; text-align:center;"><span style="font-size:0.78rem; color:#94A3B8;">Sem equivalente ≥45%</span></div>',
                            unsafe_allow_html=True,
                        )
                    if url_prod.startswith("http") and st.button("⭐ Favoritar", key=f"local_fav_{pos}_{item['rank_key']}", use_container_width=True):
                        ok_f, msg_f = save_favorite_to_sheets(
                            usuario=usuario,
                            titulo=str(item.get("titulo", "")),
                            url=url_prod,
                            preco=float(item.get("preco", 0.0)),
                            qtd_fotos=1,
                            vendedor=str(item.get("loja_concorrente", "Brasil")),
                            nota=float(item.get("nota", 0.0)),
                            is_full=normalize_text(item.get("full", "")) == "sim",
                            is_catalogo=normalize_text(item.get("catalogo", "")) == "sim",
                        )
                        if ok_f:
                            st.success(msg_f)
                        else:
                            st.error(msg_f)

    with tab_cat_rank:
        with st.form("ranking_category_report_form"):
            rc1, rc2 = st.columns([3.0, 1.4])
            rc_preset = rc2.selectbox(
                "Sugestões BR",
                [
                    "(Usar campo livre)",
                    "Eletroportáteis e Cozinha",
                    "Eletrônicos e Áudio Bluetooth",
                    "Casa, Decoração e Organização",
                    "Pet Shop e Nutrição Animal",
                    "Calçados e Moda Esportiva",
                ],
                key="ranking_cat_preset",
            )
            rc_txt = rc1.text_input(
                "Categoria / Nicho no Brasil (Nicho Livre)",
                placeholder="ex: Fones Bluetooth TWS, Cafeteiras Elétricas, Ração Cães...",
                key="ranking_cat_txt",
            )
            run_rc = st.form_submit_button(
                "Gerar Relatório Top Nicho",
                type="primary",
                use_container_width=True,
            )

        if run_rc:
            rc_final = rc_txt.strip() if rc_txt.strip() else (rc_preset if rc_preset != "(Usar campo livre)" else "")
            if len(rc_final) < 2:
                st.warning("Informe uma categoria ou selecione um nicho acima.")
            else:
                with st.spinner("Consultando mercado brasileiro via Gemini Search Grounding..."):
                    rep_r, err_r = generate_category_report_py(rc_final)
                if err_r:
                    st.error(err_r)
                elif rep_r:
                    st.session_state["last_ranking_cat_report"] = rep_r

        rep_r = st.session_state.get("last_ranking_cat_report")
        if rep_r:
            k1, k2, k3 = st.columns(3)
            k1.metric("Ticket Médio", format_brl(parse_number(rep_r.get("ticketMedio"), 0.0)))
            k2.metric("Crescimento Demanda", f"{parse_number(rep_r.get('crescimentoDemandaPct'), 0.0):+.1f}%")
            k3.metric("Concorrência", str(rep_r.get("nivelConcorrencia", "Moderada")))
            st.info(f"**Oportunidade de Entrada:** {rep_r.get('oportunidadeEntrada', '')}")
            if rep_r.get("topProdutos"):
                df_top_r = pd.DataFrame(rep_r["topProdutos"])
                df_top_r["ROAS_Aprox"] = df_top_r.apply(
                    lambda p: f"~{estimate_competitor_approx_roas_py(parse_number(p.get('precoMedio'), 0.0), str(p.get('marketplaceDominante', 'Mercado Livre')), parse_number(p.get('pctFull'), 0) >= 50, parse_number(p.get('pctCatalogo'), 0) >= 50, 4.7, int(parse_number(p.get('vendasMensaisEst'), 0)), parse_number(rep_r.get('ticketMedio'), 0.0))['roas_aproximado']:.1f}x",
                    axis=1,
                )
                st.dataframe(df_top_r, use_container_width=True, hide_index=True)


def render_minha_loja_ads(
    usuario: str,
    df_cfg: pd.DataFrame,
    df_hist: pd.DataFrame,
    df_catalogo: pd.DataFrame,
) -> None:
    """Nova Aba: 🎯 Minha Loja & Ads (ROAS / ACOS Ideal + Auditoria de Concorrência em 4 Entradas)."""
    st.markdown(
        """
        <div class="hero-header">
            <h1 class="hero-title">🎯 Minha Loja &amp; Ads (ROAS / ACOS Ideal)</h1>
            <p class="hero-subtitle">
                Calcule matematicamente margem real pré-Ads, ACOS Ideal (baixo e seguro) e ROAS Objetivo dos seus anúncios e estime o ROAS aproximado dos concorrentes por 4 entradas (.com.br).
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    tab_meus, tab_conc = st.tabs(
        [
            "🎯 Meus Anúncios (ACOS Ideal & Prioridade)",
            "🔍 Análise de Concorrência & Ads (4 Entradas)",
        ]
    )

    # Monta catálogo do usuário a partir de Configuracao + Catalogo_Lojas (Minha Loja)
    my_sources: List[Dict[str, Any]] = []
    if not df_cfg.empty:
        my_cfg = df_cfg[df_cfg["Tipo"].apply(lambda x: normalize_text(x) == "meu anuncio")]
        for _, r in my_cfg.iterrows():
            grp = str(r.get("Grupo_Produto", "")).strip()
            mkt = str(r.get("Marketplace", "Mercado Livre")).strip()
            h_slice = (
                df_hist[
                    (df_hist["Grupo_Produto"].astype(str).str.strip().str.lower() == grp.lower())
                    & (df_hist["Tipo_Norm"] == "meu anuncio")
                ]
                if not df_hist.empty
                else pd.DataFrame()
            )
            latest = h_slice.sort_values("Data_Hora").iloc[-1] if not h_slice.empty else None
            my_sources.append(
                {
                    "origem": "Meus Anúncios (Configuracao)",
                    "titulo": str(latest.get("Titulo") or grp) if latest is not None else grp,
                    "marketplace": mkt,
                    "url": str(r.get("URL", "")).strip(),
                    "preco": parse_number(latest.get("Preco"), 0.0) if latest is not None else 0.0,
                    "custo": parse_number(r.get("Meu_Custo"), 0.0),
                    "imposto": parse_number(r.get("Imposto_Pct"), 6.0),
                    "comissao": parse_number(r.get("Comissao_Pct"), 12.0),
                    "taxa": parse_number(r.get("Taxa_Fixa"), 0.0),
                    "frete": parse_number(r.get("Frete_Estimado"), 0.0),
                    "full": (normalize_text(latest.get("Full")) == "sim") if latest is not None else False,
                    "catalogo": (normalize_text(latest.get("Catalogo")) == "sim") if latest is not None else False,
                }
            )
    if not df_catalogo.empty and "Tipo" in df_catalogo.columns:
        my_cat = df_catalogo[df_catalogo["Tipo"].apply(lambda x: normalize_text(x) == "minha loja")]
        if not my_cat.empty:
            latest_cat = my_cat.sort_values("Data_Hora").groupby("ID_Anuncio", as_index=False).tail(1)
            for _, r in latest_cat.iterrows():
                p_val = parse_number(r.get("Preco"), 0.0)
                my_sources.append(
                    {
                        "origem": f"Catálogo ({r.get('Nome_Loja', 'Minha Loja')})",
                        "titulo": str(r.get("Titulo", "")).strip(),
                        "marketplace": infer_marketplace_and_store_name(str(r.get("URL_Produto", "")))[0],
                        "url": str(r.get("URL_Produto", "")).strip(),
                        "preco": p_val,
                        "custo": round(p_val * 0.42, 2),
                        "imposto": 6.0,
                        "comissao": 12.0,
                        "taxa": 6.0 if 0 < p_val < 79 else 0.0,
                        "frete": 18.9 if p_val >= 79 else 0.0,
                        "full": normalize_text(r.get("Full")) == "sim",
                        "catalogo": normalize_text(r.get("Catalogo")) == "sim",
                    }
                )

    with tab_meus:
        modo_item = st.radio(
            "Fonte do anúncio",
            ["Selecionar de Meus Anúncios / Catálogo", "Colar Link Avulso (.com.br)"],
            horizontal=True,
            key="ads_my_source_mode",
        )

        if modo_item == "Selecionar de Meus Anúncios / Catálogo" and my_sources:
            idx_sel = st.selectbox(
                "Escolha o anúncio",
                options=list(range(len(my_sources))),
                format_func=lambda i: f"{my_sources[i]['titulo'][:70]} ({my_sources[i]['marketplace']} · {format_brl(my_sources[i]['preco'])})",
                key="ads_my_select_idx",
            )
            chosen_src = my_sources[int(idx_sel)]
            p_def = float(chosen_src["preco"]) or 99.9
            c_def = float(chosen_src["custo"]) or 35.0
            imp_def = float(chosen_src["imposto"])
            com_def = float(chosen_src["comissao"])
            tax_def = float(chosen_src["taxa"])
            fre_def = float(chosen_src["frete"])
            is_full_def = bool(chosen_src["full"])
            is_cat_def = bool(chosen_src["catalogo"])
        else:
            u_col1, u_col2 = st.columns([3.3, 1.0], vertical_alignment="bottom")
            link_avulso = u_col1.text_input(
                "URL do seu anúncio no Brasil (.com.br)",
                placeholder="https://produto.mercadolivre.com.br/MLB-...",
                key="ads_my_standalone_url",
            )
            if u_col2.button("Puxar Dados .com.br", use_container_width=True, key="ads_pull_my_url_btn"):
                if not is_allowed_brazil_marketplace_url(link_avulso):
                    st.error("URL inválida: utilize somente domínios .com.br.")
                else:
                    with st.spinner("Lendo anúncio público .com.br..."):
                        scraped = scrape_competitor_listing_for_ai(link_avulso)
                    if scraped:
                        st.session_state["ads_pulled_my_item"] = scraped
                    else:
                        st.warning("Não foi possível ler dados públicos automaticamente; preencha os valores abaixo.")
            pulled = st.session_state.get("ads_pulled_my_item") or {}
            p_def = float(pulled.get("preco") or 99.9)
            c_def = round(p_def * 0.42, 2)
            imp_def, com_def, tax_def, fre_def = 6.0, 12.0, (6.0 if p_def < 79 else 0.0), (18.9 if p_def >= 79 else 0.0)
            is_full_def = bool(pulled.get("full"))
            is_cat_def = bool(pulled.get("catalogo"))
            if pulled.get("titulo"):
                st.caption(f"Anúncio identificado: **{pulled['titulo']}** ({pulled.get('marketplace', '')})")

        a1, a2, a3, a4, a5, a6 = st.columns(6)
        p_in = a1.number_input("Preço Venda (R$)", min_value=0.0, value=float(p_def), step=1.0, key="ads_p_in")
        c_in = a2.number_input("Custo Prod. (R$)", min_value=0.0, value=float(c_def), step=1.0, key="ads_c_in")
        imp_in = a3.number_input("Imposto (%)", min_value=0.0, max_value=50.0, value=float(imp_def), step=0.5, key="ads_imp_in")
        com_in = a4.number_input("Comissão (%)", min_value=0.0, max_value=40.0, value=float(com_def), step=0.5, key="ads_com_in")
        tax_in = a5.number_input("Taxa Fixa (R$)", min_value=0.0, value=float(tax_def), step=0.5, key="ads_tax_in")
        fre_in = a6.number_input("Frete (R$)", min_value=0.0, value=float(fre_def), step=0.5, key="ads_fre_in")

        metrics = calculate_my_listing_ads_metrics_py(
            p_in, c_in, imp_in, com_in, tax_in, fre_in, is_full_def, is_cat_def
        )
        m1, m2, m3, m4 = st.columns(4)
        m1.metric("Margem Real pré-Ads", f"{metrics['margem_real_antes_ads_pct']:.1f}%", format_brl(metrics["lucro_real_antes_ads"]))
        m2.metric("ACOS Ideal (Seguro)", f"{metrics['acos_ideal_pct']:.1f}%", f"Break-even: {metrics['acos_break_even_pct']:.1f}%")
        m3.metric("ROAS Objetivo Recomendado", f"{metrics['roas_objetivo_recomendado']:.2f}x", f"Break-even: {metrics['roas_break_even']:.2f}x")
        m4.metric("Classificação", metrics["classificacao"], f"Lucro pós-Ads: {format_brl(metrics['lucro_liquido_apos_ads_ideal'])}")

        if metrics["classificacao"] == "Prioridade Máxima":
            st.success(f"**{metrics['justificativa']}** — {metrics['estrategia']}")
        elif metrics["classificacao"] == "Escala Moderada":
            st.warning(f"**{metrics['justificativa']}** — {metrics['estrategia']}")
        else:
            st.error(f"**{metrics['justificativa']}** — {metrics['estrategia']}")

        if my_sources:
            st.markdown("#### Matriz ACOS Ideal & Prioridade dos Meus Anúncios")
            matrix_rows = []
            for src in my_sources:
                if src["preco"] <= 0:
                    continue
                mm = calculate_my_listing_ads_metrics_py(
                    src["preco"], src["custo"], src["imposto"], src["comissao"], src["taxa"], src["frete"], src["full"], src["catalogo"]
                )
                matrix_rows.append(
                    {
                        "Anúncio": src["titulo"][:60],
                        "Origem": src["origem"],
                        "Preço": format_brl(src["preco"]),
                        "Margem pré-Ads": f"{mm['margem_real_antes_ads_pct']:.1f}%",
                        "ACOS Ideal": f"{mm['acos_ideal_pct']:.1f}%",
                        "ROAS Objetivo": f"{mm['roas_objetivo_recomendado']:.2f}x",
                        "Classificação": mm["classificacao"],
                    }
                )
            if matrix_rows:
                st.dataframe(pd.DataFrame(matrix_rows), use_container_width=True, hide_index=True)

    with tab_conc:
        entrada = st.radio(
            "Escolha uma das 4 entradas de análise (.com.br)",
            [
                "(a) Link de Anúncio Concorrente",
                "(b) Link do Catálogo / Loja Inteira",
                "(c) Link de Página de Pesquisa",
                "(d) Barra de Pesquisa Interna + Plataforma BR",
            ],
            key="ads_comp_entry_mode",
        )
        with st.form("ads_comp_analyze_form"):
            c_inp1, c_inp2 = st.columns([2.6, 1.2])
            if entrada.startswith("(d)"):
                comp_query = c_inp1.text_input(
                    "Termo de busca (Nicho Livre · Brasil)",
                    placeholder="ex: Air Fryer 5L, Ração Golden 15kg, Fone Bluetooth...",
                )
                comp_plat = c_inp2.selectbox("Plataforma BR", [o[0] for o in RADAR_PLATFORM_OPTIONS], index=3)
                comp_url = ""
            else:
                comp_url = c_inp1.text_input(
                    "Cole a URL brasileira (.com.br)",
                    placeholder="https://www.mercadolivre.com.br/...",
                )
                comp_plat = c_inp2.selectbox("Plataforma BR", [o[0] for o in RADAR_PLATFORM_OPTIONS], index=3)
                comp_query = ""
            run_comp_ads = st.form_submit_button("Calcular ROAS Aproximado & Estratégia", type="primary", use_container_width=True)

        if run_comp_ads:
            plat_key = next((k for lbl, k, _ in RADAR_PLATFORM_OPTIONS if lbl == comp_plat), "todos")
            results_ads: List[Dict[str, Any]] = []
            if entrada.startswith("(d)"):
                if len(comp_query.strip()) < 2:
                    st.warning("Informe um termo de pesquisa válido.")
                else:
                    with st.spinner("Buscando concorrentes no Brasil (.com.br)..."):
                        raw_items, _, err_c = search_radar_nicho_pet(comp_query.strip(), plat_key)
                    if err_c and not raw_items:
                        st.error(err_c)
                    results_ads = raw_items
            else:
                if not is_allowed_brazil_marketplace_url(comp_url):
                    st.error("URL bloqueada: informe apenas domínios brasileiros (.com.br).")
                elif entrada.startswith("(a)"):
                    with st.spinner("Lendo anúncio concorrente .com.br..."):
                        sc = scrape_competitor_listing_for_ai(comp_url)
                    if sc and float(sc.get("preco") or 0) > 0:
                        results_ads = [
                            {
                                "Titulo": sc["titulo"],
                                "Vendedor": sc.get("marketplace", "Concorrente BR"),
                                "Marketplace": sc.get("marketplace", "Mercado Livre"),
                                "Preco": float(sc["preco"]),
                                "Full": bool(sc.get("full")),
                                "Catalogo": bool(sc.get("catalogo")),
                                "Nota": 4.6,
                                "VendasEstimadas": 20,
                                "Link": comp_url,
                            }
                        ]
                elif entrada.startswith("(b)"):
                    import monitor as monitor_mod
                    with st.spinner("Varrendo vitrine pública da loja .com.br..."):
                        sess = monitor_mod.create_http_session()
                        cat_items, det_name = monitor_mod.scrape_store_catalog_publicly(sess, comp_url, plat_key, "")
                    for it in cat_items[:30]:
                        results_ads.append(
                            {
                                "Titulo": str(it.get("titulo", "")),
                                "Vendedor": det_name or "Loja Concorrente",
                                "Marketplace": infer_marketplace_and_store_name(str(it.get("url_produto") or comp_url))[0],
                                "Preco": float(parse_number(it.get("preco"), 0.0)),
                                "Full": str(it.get("full", "")).lower() == "sim",
                                "Catalogo": str(it.get("catalogo", "")).lower() == "sim",
                                "Nota": float(parse_number(it.get("nota"), 4.6)),
                                "VendasEstimadas": int(parse_number(it.get("sold_quantity"), 10)),
                                "Link": str(it.get("url_produto") or comp_url),
                            }
                        )
                else:
                    q_ext = extract_search_query_from_brazil_url_py(comp_url)
                    if len(q_ext) < 2:
                        st.error("Não foi possível extrair termo da URL de pesquisa informada.")
                    else:
                        with st.spinner(f"Consultando página de pesquisa BR para '{q_ext}'..."):
                            raw_items, _, err_c = search_radar_nicho_pet(q_ext, plat_key)
                        if err_c and not raw_items:
                            st.error(err_c)
                        results_ads = raw_items

            if results_ads:
                avg_p = sum(float(x.get("Preco", 0.0)) for x in results_ads if float(x.get("Preco", 0.0)) > 0) / max(1, len(results_ads))
                enriched_ads = []
                for x in results_ads:
                    r_info = estimate_competitor_approx_roas_py(
                        preco=float(x.get("Preco", 0.0)),
                        marketplace=str(x.get("Marketplace", "Mercado Livre")),
                        full=bool(x.get("Full")),
                        catalogo=bool(x.get("Catalogo")),
                        nota=float(x.get("Nota", 0.0)),
                        vendas_est=int(x.get("VendasEstimadas", 0) or 0),
                        preco_ref=avg_p,
                    )
                    enriched_ads.append(
                        {
                            "Anúncio": str(x.get("Titulo", ""))[:65],
                            "Loja / Canal": f"{x.get('Vendedor', '')} ({x.get('Marketplace', '')})",
                            "Preço": format_brl(float(x.get("Preco", 0.0))),
                            "ROAS Aprox.": f"~{r_info['roas_aproximado']:.1f}x",
                            "ACOS Aprox.": f"{r_info['acos_aproximado_pct']:.1f}%",
                            "Escala Ads": r_info["nivel_escala_ads"],
                            "Estratégia": r_info["estrategia_campanha"],
                        }
                    )
                st.dataframe(pd.DataFrame(enriched_ads), use_container_width=True, hide_index=True)


def render_pico_compradores_plataforma(usuario: str, df_hist: pd.DataFrame) -> None:
    """Nova Aba: Pico de Compradores na Plataforma (00h–23h BRT real + Google Search Grounding)."""
    st.markdown(
        """
        <div class="hero-header">
            <h1 class="hero-title">📈 Pico de Compradores na Plataforma (00h–23h BRT)</h1>
            <p class="hero-subtitle">
                Cruzamento entre vendas reais hora a hora registradas em Historico_Hora e a curva de demanda de compradores nos marketplaces brasileiros (.com.br).
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    c_top1, c_top2 = st.columns([3.0, 1.2], vertical_alignment="center")
    with c_top1:
        st.caption("Identifique a Janela de Ouro e horários de menor concorrência para otimizar lances de Ads e estoque.")
    with c_top2:
        if st.button("🔄 Forçar Coleta Agora", type="primary", use_container_width=True, key="force_collect_peak_btn"):
            with st.spinner("Coletando leituras atuais (.com.br)..."):
                ok_fc, msg_fc = force_collect_user_history_py(usuario)
            if ok_fc:
                st.success(msg_fc)
                st.rerun()
            else:
                st.warning(msg_fc)

    with st.form("platform_peak_form"):
        p1, p2, p3 = st.columns([2.2, 1.5, 1.0])
        termo_pico = p1.text_input(
            "Produto ou Nicho Livre (Brasil)",
            value=st.session_state.get("peak_last_term", ""),
            placeholder="ex: Fritadeira Air Fryer, Fone Bluetooth TWS, Ração Golden...",
        )
        plat_label = p2.selectbox(
            "Plataforma Brasileira",
            [opt[0] for opt in RADAR_PLATFORM_OPTIONS],
            index=0,
        )
        st.markdown("<div style='height: 1.7rem;'></div>", unsafe_allow_html=True)
        run_peak = p3.form_submit_button("📊 Analisar Pico", type="primary", use_container_width=True)

    horas_idx = list(range(24))
    hist_by_hour = (
        df_hist.groupby("Hora_Int")["Vendas_na_Hora"].sum().reindex(horas_idx, fill_value=0)
        if not df_hist.empty and "Hora_Int" in df_hist.columns
        else pd.Series(0, index=horas_idx)
    )

    if run_peak:
        plat_key = next((k for lbl, k, _ in RADAR_PLATFORM_OPTIONS if lbl == plat_label), "mercadolivre")
        clean_term = termo_pico.strip() or "e-commerce varejo Brasil"
        st.session_state["peak_last_term"] = termo_pico.strip()
        with st.spinner(f"Consultando curva de compradores no Brasil ({plat_label})..."):
            prompt_peak = f"""
Analise exclusivamente o comportamento dos compradores no Brasil (fuso horário de Brasília BRT, 00h a 23h) na plataforma "{plat_label}" para "{clean_term}".
Retorne APENAS um objeto JSON válido com:
{{
  "horarioPicoPrincipal": "20h - 22h",
  "janelaDeOuro": "19h - 22h (maior conversão + menor CPC relativo)",
  "menorConcorrencia": "06h - 09h",
  "resumo": "Resumo de 2 frases sobre quando o comprador brasileiro fecha pedidos nessa categoria.",
  "recomendacoesAds": ["dica 1", "dica 2", "dica 3"],
  "curvaHoraria": [
    {{"hora": 0, "indice": 18}}, {{"hora": 1, "indice": 11}}, {{"hora": 2, "indice": 7}},
    {{"hora": 3, "indice": 5}}, {{"hora": 4, "indice": 6}}, {{"hora": 5, "indice": 12}},
    {{"hora": 6, "indice": 22}}, {{"hora": 7, "indice": 35}}, {{"hora": 8, "indice": 48}},
    {{"hora": 9, "indice": 58}}, {{"hora": 10, "indice": 66}}, {{"hora": 11, "indice": 71}},
    {{"hora": 12, "indice": 76}}, {{"hora": 13, "indice": 74}}, {{"hora": 14, "indice": 72}},
    {{"hora": 15, "indice": 70}}, {{"hora": 16, "indice": 68}}, {{"hora": 17, "indice": 73}},
    {{"hora": 18, "indice": 82}}, {{"hora": 19, "indice": 91}}, {{"hora": 20, "indice": 98}},
    {{"hora": 21, "indice": 100}}, {{"hora": 22, "indice": 88}}, {{"hora": 23, "indice": 52}}
  ]
}}
""".strip()
            try:
                resp = generate_gemini_content_with_cascade(
                    get_gemini_client(),
                    prompt_peak,
                    config=types.GenerateContentConfig(
                        tools=[types.Tool(google_search=types.GoogleSearch())],
                        system_instruction=BRAZIL_AI_SYSTEM_INSTRUCTION,
                    ),
                )
                parsed_peak = parse_gemini_json(getattr(resp, "text", "") or "")
                st.session_state["last_platform_peak"] = {
                    "plataforma": plat_label,
                    "plat_key": plat_key,
                    "termo": clean_term,
                    "data": parsed_peak,
                }
            except Exception as exc:
                st.error(f"Falha ao consultar curva de compradores: {exc}")

    peak_state = st.session_state.get("last_platform_peak")
    curva_map = {h: 0 for h in horas_idx}
    if peak_state and isinstance(peak_state.get("data"), dict):
        d = peak_state["data"]
        for row in (d.get("curvaHoraria") or []):
            if isinstance(row, dict):
                hh = parse_int(row.get("hora"), -1)
                if 0 <= hh <= 23:
                    curva_map[hh] = max(0, min(100, parse_int(row.get("indice"), 0)))
        k1, k2, k3, k4 = st.columns(4)
        k1.metric("Horário Pico Principal", str(d.get("horarioPicoPrincipal", "20h - 22h")))
        k2.metric("Janela de Ouro", str(d.get("janelaDeOuro", "19h - 22h"))[:26])
        k3.metric("Menor Concorrência", str(d.get("menorConcorrencia", "06h - 09h")))
        k4.metric("Vendas Reais Historico_Hora", f"{int(hist_by_hour.sum())} un.")
        if d.get("resumo"):
            st.info(str(d["resumo"]))
    else:
        st.info("Informe um produto/nicho e clique em '📊 Analisar Pico' para carregar o índice de compradores brasileiros junto às suas vendas reais.")

    horas_labels = [f"{h:02d}h" for h in horas_idx]
    fig_peak = go.Figure()
    fig_peak.add_trace(
        go.Bar(
            x=horas_labels,
            y=[int(hist_by_hour.loc[h]) for h in horas_idx],
            name="Vendas Reais (Historico_Hora)",
            marker=dict(color="rgba(56, 189, 248, 0.72)"),
            yaxis="y1",
        )
    )
    if any(v > 0 for v in curva_map.values()):
        fig_peak.add_trace(
            go.Scatter(
                x=horas_labels,
                y=[curva_map[h] for h in horas_idx],
                name="Índice de Compradores BR (0–100)",
                mode="lines+markers",
                line=dict(color="#10B981", width=3, shape="spline", smoothing=0.8),
                yaxis="y2",
            )
        )
    fig_peak.update_layout(
        title="Vendas Reais vs. Índice de Compradores Ativos (00h–23h BRT)",
        template="plotly_dark",
        paper_bgcolor="rgba(15, 23, 42, 0.45)",
        plot_bgcolor="rgba(0, 0, 0, 0)",
        yaxis=dict(title="Vendas Reais (un.)", rangemode="tozero"),
        yaxis2=dict(title="Índice Compradores (0-100)", overlaying="y", side="right", range=[0, 105], showgrid=False),
        legend=dict(orientation="h", y=1.08, x=1, xanchor="right"),
        height=390,
        margin=dict(l=30, r=40, t=65, b=35),
    )
    st.plotly_chart(fig_peak, use_container_width=True)

    if peak_state and isinstance(peak_state.get("data"), dict):
        tips = peak_state["data"].get("recomendacoesAds") or []
        if tips:
            st.markdown("#### 🎯 Recomendações Práticas de Ads & Estoque")
            for tip in tips:
                st.markdown(f"- {tip}")


# ==============================================================================
# ABA 9: NOTIFICAÇÕES & ALERTAS INTELIGENTES (MULTI-USUÁRIO + TELEGRAM)
# ==============================================================================


def _count_unread_notifications(df_notif_hist: pd.DataFrame) -> int:
    """Conta notificações com Lida != 'Sim' para o usuário logado."""
    if df_notif_hist.empty or "Lida" not in df_notif_hist.columns:
        return 0
    unread_mask = df_notif_hist["Lida"].apply(lambda x: normalize_text(x) != "sim")
    return int(unread_mask.sum())


def render_top_notifications_banner(
    df_notif_hist: pd.DataFrame, active_tab: str
) -> None:
    """Exibe banner/contador sutil no topo de qualquer aba quando houver alertas não lidos."""
    unread_count = _count_unread_notifications(df_notif_hist)
    if unread_count <= 0:
        return

    plural = "alerta não lido" if unread_count == 1 else "alertas não lidos"
    col_b, col_btn = st.columns([4.6, 1.2], vertical_alignment="center")
    with col_b:
        st.markdown(
            f"""
            <div class="notif-unread-banner">
                <div style="display:flex; align-items:center; gap:0.65rem; flex-wrap:wrap;">
                    <span class="badge badge-info">🔔 {unread_count} {plural}</span>
                    <span style="font-size:0.86rem; color:#E2E8F0;">
                        Novos movimentos de concorrentes detectados no monitoramento horário.
                    </span>
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with col_btn:
        if active_tab != "🔔 Notificações & Alertas":
            if st.button(
                "🔔 Abrir Alertas",
                key="top_banner_open_notif_btn",
                use_container_width=True,
            ):
                st.session_state["jump_to_notif"] = True
                st.rerun()


def _resolve_alert_card_style(tipo_alerta: str) -> Tuple[str, str, str]:
    """Retorna (css_class, badge_class, emoji) conforme o tipo do alerta."""
    norm = normalize_text(tipo_alerta)
    if "promocao" in norm or "queda" in norm or "preco" in norm:
        return "notif-card-promo", "badge-danger", "🔴"
    if "estoque" in norm:
        return "notif-card-stock", "badge-success", "🟢"
    if "pico" in norm or "venda" in norm:
        return "notif-card-peak", "badge-info", "🔵"
    return "notif-card-logistics", "badge-warning", "🟣"


def render_notificacoes(
    usuario: str,
    nome_exibicao: str,
    df_notif_cfg: pd.DataFrame,
    df_notif_hist: pd.DataFrame,
) -> None:
    """Aba 9: Painel de Controle de Notificações (Telegram + Regras) e Feed de Alertas Recebidos."""
    st.markdown(
        """
        <div class="hero-header">
            <h1 class="hero-title">🔔 Notificações & Alertas</h1>
            <p class="hero-subtitle">
                Configure gatilhos inteligentes por usuário, valide seu canal no Telegram e acompanhe em tempo real todas as movimentações dos concorrentes.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    # Carrega preferências atuais do usuário ou padrões iniciais
    current_cfg: Dict[str, Any] = {}
    if not df_notif_cfg.empty:
        current_cfg = df_notif_cfg.iloc[-1].to_dict()

    has_saved_cfg = bool(current_cfg)
    default_ativo = (
        normalize_text(current_cfg.get("Ativo_Geral", "Sim")) == "sim"
        if has_saved_cfg
        else True
    )
    default_chat_id = str(current_cfg.get("Telegram_Chat_ID", "")).strip()
    default_est_ativo = (
        normalize_text(current_cfg.get("Alerta_Estoque_Baixo", "Sim")) == "sim"
        if has_saved_cfg
        else True
    )
    default_lim_est = max(0, parse_int(current_cfg.get("Limite_Estoque"), 5))
    default_promo = (
        normalize_text(current_cfg.get("Alerta_Promocao", "Sim")) == "sim"
        if has_saved_cfg
        else True
    )
    default_pico = (
        normalize_text(current_cfg.get("Alerta_Venda_Pico", "Sim")) == "sim"
        if has_saved_cfg
        else True
    )
    default_lim_venda = max(1, parse_int(current_cfg.get("Limite_Venda_Hora"), 5))
    default_cat_full = (
        normalize_text(current_cfg.get("Alerta_Catalogo_Full", "Sim")) == "sim"
        if has_saved_cfg
        else True
    )
    default_webhook_url = str(current_cfg.get("Webhook_URL", "")).strip()

    col_ctrl, col_feed = st.columns([1.05, 1.35], gap="large")

    # ==========================================================================
    # COLUNA 1: PAINEL DE CONTROLE CLICÁVEL (st.toggle)
    # ==========================================================================
    with col_ctrl:
        st.markdown(
            """
            <div class="glass-card" style="margin-bottom: 1rem;">
                <div class="kpi-label">Painel de Controle Clicável</div>
                <div style="font-size:1.05rem; font-weight:700; color:#F8FAFC;">
                    Preferências de Disparo Automático
                </div>
                <div style="font-size:0.82rem; color:#94A3B8; margin-top:0.2rem;">
                    Aplicado automaticamente na coleta horária do monitor.py e no histórico do painel.
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )

        ativo_geral = st.toggle(
            "Toggle Mestre: Ativar Notificações Gerais",
            value=default_ativo,
            key=f"notif_master_{usuario}",
            help="Quando desativado, nenhum alerta será gravado ou enviado ao Telegram.",
        )

        st.markdown("##### 📱 Integração Telegram")
        tg_col1, tg_col2 = st.columns([1.4, 1.0], vertical_alignment="bottom")
        with tg_col1:
            telegram_chat_id = st.text_input(
                "Telegram Chat ID",
                value=default_chat_id,
                placeholder="ex: 123456789 ou -100123456789",
                key=f"notif_chat_id_{usuario}",
            )
        with tg_col2:
            if st.button(
                "Enviar Mensagem de Teste",
                key=f"notif_test_tg_{usuario}",
                use_container_width=True,
            ):
                with st.spinner("Enviando mensagem de teste ao Telegram..."):
                    ok_tg, msg_tg = send_telegram_test_message(
                        telegram_chat_id, usuario, nome_exibicao
                    )
                if ok_tg:
                    st.success(msg_tg)
                else:
                    st.error(msg_tg)

        st.markdown("##### 🔗 Webhook em Tempo Real (Estoque & Preço Críticos)")
        wh_col1, wh_col2 = st.columns([1.4, 1.0], vertical_alignment="bottom")
        with wh_col1:
            webhook_url_input = st.text_input(
                "Webhook URL (HTTP POST JSON)",
                value=default_webhook_url,
                placeholder="https://seu-endpoint.exemplo.com.br/webhook",
                key=f"notif_webhook_url_{usuario}",
            )
        with wh_col2:
            if st.button(
                "Testar Webhook",
                key=f"notif_test_wh_{usuario}",
                use_container_width=True,
            ):
                with st.spinner("Enviando evento de teste para o Webhook..."):
                    ok_wh, msg_wh = send_webhook_test_message(
                        webhook_url_input, usuario, nome_exibicao
                    )
                if ok_wh:
                    st.success(msg_wh)
                else:
                    st.error(msg_wh)

        st.markdown("##### ⚙️ Regras Individuais de Alerta")

        alerta_estoque_baixo = st.toggle(
            "Aviso de estoque baixo / zerado do concorrente",
            value=default_est_ativo,
            key=f"notif_tog_stock_{usuario}",
        )
        limite_estoque = st.number_input(
            "Limite de unidades para estoque baixo",
            min_value=0,
            max_value=9999,
            value=int(default_lim_est),
            step=1,
            key=f"notif_lim_stock_{usuario}",
            disabled=not alerta_estoque_baixo,
        )

        alerta_promocao = st.toggle(
            "Aviso de promoção / alteração de preço do concorrente",
            value=default_promo,
            key=f"notif_tog_promo_{usuario}",
        )

        alerta_venda_pico = st.toggle(
            "Aviso de venda expressiva dos concorrentes",
            value=default_pico,
            key=f"notif_tog_peak_{usuario}",
        )
        limite_venda_hora = st.number_input(
            "Quantas vendas/hora disparam o alerta de pico",
            min_value=1,
            max_value=9999,
            value=int(default_lim_venda),
            step=1,
            key=f"notif_lim_peak_{usuario}",
            disabled=not alerta_venda_pico,
        )

        alerta_catalogo_full = st.toggle(
            "Aviso de mudança de Full ou Catálogo (Buy Box)",
            value=default_cat_full,
            key=f"notif_tog_cat_{usuario}",
        )

        st.markdown("<div style='height: 0.6rem;'></div>", unsafe_allow_html=True)
        if st.button(
            "💾 Salvar Preferências",
            type="primary",
            use_container_width=True,
            key=f"notif_save_prefs_{usuario}",
        ):
            with st.spinner("Gravando preferências na aba Config_Notificacoes..."):
                ok_save, msg_save = save_notification_config_to_sheets(
                    usuario=usuario,
                    ativo_geral=ativo_geral,
                    telegram_chat_id=telegram_chat_id,
                    alerta_estoque_baixo=alerta_estoque_baixo,
                    limite_estoque=int(limite_estoque),
                    alerta_promocao=alerta_promocao,
                    alerta_venda_pico=alerta_venda_pico,
                    limite_venda_hora=int(limite_venda_hora),
                    alerta_catalogo_full=alerta_catalogo_full,
                    webhook_url=webhook_url_input,
                )
            if ok_save:
                st.success(msg_save)
                st.rerun()
            else:
                st.error(msg_save)

    # ==========================================================================
    # COLUNA 2: FEED DE ALERTAS RECEBIDOS
    # ==========================================================================
    with col_feed:
        unread_total = _count_unread_notifications(df_notif_hist)
        total_alerts = len(df_notif_hist)

        f_head1, f_head2 = st.columns([1.45, 1.0], vertical_alignment="center")
        with f_head1:
            st.markdown(
                f"""
                <div class="glass-card" style="padding: 0.9rem 1.1rem; margin-bottom: 0.8rem;">
                    <div class="kpi-label" style="margin-bottom:0.2rem;">Feed de Alertas Recebidos</div>
                    <div style="font-size:1rem; font-weight:700; color:#F8FAFC;">
                        {total_alerts} registrado(s) · <span style="color:#38BDF8;">{unread_total} não lido(s)</span>
                    </div>
                </div>
                """,
                unsafe_allow_html=True,
            )
        with f_head2:
            if st.button(
                "✔️ Marcar todas como lidas",
                use_container_width=True,
                disabled=(unread_total == 0),
                key=f"notif_mark_all_read_{usuario}",
            ):
                with st.spinner("Atualizando Historico_Notificacoes..."):
                    ok_mark, msg_mark = mark_all_notifications_read_in_sheets(usuario)
                if ok_mark:
                    st.success(msg_mark)
                    st.rerun()
                else:
                    st.error(msg_mark)

        if df_notif_hist.empty:
            st.info(
                "Nenhum alerta registrado em Historico_Notificacoes para a sua conta ainda. "
                "Salve suas preferências ao lado e aguarde o próximo ciclo do monitor.py."
            )
            return

        filtro_feed = st.selectbox(
            "Filtrar Feed de Alertas",
            [
                "Todos os alertas",
                "Apenas não lidos",
                "Promoção / Preço",
                "Estoque Baixo / Zerado",
                "Pico de Vendas",
                "Catálogo / Full",
            ],
            key=f"notif_feed_filter_{usuario}",
        )

        df_feed = df_notif_hist.copy()
        df_feed["Data_Hora_Sort"] = pd.to_datetime(
            df_feed.get("Data_Hora", ""), errors="coerce"
        )
        df_feed = df_feed.sort_values(
            ["Data_Hora_Sort", "Data_Hora"], ascending=[False, False]
        )

        if filtro_feed == "Apenas não lidos":
            df_feed = df_feed[df_feed["Lida"].apply(lambda x: normalize_text(x) != "sim")]
        elif filtro_feed == "Promoção / Preço":
            df_feed = df_feed[
                df_feed["Tipo_Alerta"].apply(
                    lambda x: "promocao" in normalize_text(x) or "preco" in normalize_text(x)
                )
            ]
        elif filtro_feed == "Estoque Baixo / Zerado":
            df_feed = df_feed[
                df_feed["Tipo_Alerta"].apply(lambda x: "estoque" in normalize_text(x))
            ]
        elif filtro_feed == "Pico de Vendas":
            df_feed = df_feed[
                df_feed["Tipo_Alerta"].apply(
                    lambda x: "pico" in normalize_text(x) or "venda" in normalize_text(x)
                )
            ]
        elif filtro_feed == "Catálogo / Full":
            df_feed = df_feed[
                df_feed["Tipo_Alerta"].apply(
                    lambda x: "catalogo" in normalize_text(x) or "full" in normalize_text(x)
                )
            ]

        if df_feed.empty:
            st.info("Nenhum alerta corresponde ao filtro selecionado.")
            return

        for _, row in df_feed.head(60).iterrows():
            tipo_alerta = str(row.get("Tipo_Alerta", "Alerta")).strip()
            concorrente = str(row.get("Concorrente", "Concorrente")).strip()
            produto = str(row.get("Produto", "")).strip()
            mensagem = str(row.get("Mensagem", "")).strip()
            data_hora = str(row.get("Data_Hora", "")).strip()
            is_lida = normalize_text(row.get("Lida", "")) == "sim"

            card_cls, badge_cls, icon = _resolve_alert_card_style(tipo_alerta)
            status_badge = (
                '<span class="badge badge-neutral">Lida</span>'
                if is_lida
                else '<span class="badge badge-info">● Não lida</span>'
            )

            st.markdown(
                f"""
                <div class="notif-card {card_cls}">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.45rem;">
                        <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
                            <span class="badge {badge_cls}">{icon} {html_lib.escape(tipo_alerta)}</span>
                            <span style="font-size:0.80rem; font-weight:700; color:#E2E8F0;">{html_lib.escape(concorrente)}</span>
                        </div>
                        <div style="display:flex; align-items:center; gap:0.45rem;">
                            {status_badge}
                            <span style="font-size:0.75rem; color:#94A3B8;">{html_lib.escape(data_hora)}</span>
                        </div>
                    </div>
                    <div style="font-size:0.92rem; font-weight:700; color:#F8FAFC; margin-bottom:0.32rem;">
                        {html_lib.escape(produto[:120])}
                    </div>
                    <div style="font-size:0.85rem; color:#CBD5E1; line-height:1.45;">
                        {html_lib.escape(mensagem)}
                    </div>
                </div>
                """,
                unsafe_allow_html=True,
            )


# ==============================================================================
# ORQUESTRADOR PRINCIPAL
# ==============================================================================


def main() -> None:
    st.set_page_config(
        page_title="Radar Pet Pro — E-commerce Pet",
        page_icon="🐾",
        layout="wide",
        initial_sidebar_state="expanded",
    )
    inject_executive_css()

    if "usuario" not in st.session_state or not st.session_state["usuario"]:
        render_login_screen()
        return

    usuario = str(st.session_state["usuario"])
    nome_exibicao = str(st.session_state.get("nome_exibicao") or usuario)

    if st.session_state.pop("jump_to_notif", False):
        st.session_state["sidebar_nav_tab"] = "🔔 Notificações & Alertas"

    # Carregamento com cache de 5 minutos e isolamento estrito por usuário
    raw_config = load_sheet_tab_cached(TAB_CONFIGURACAO)
    raw_history = load_sheet_tab_cached(TAB_HISTORICO_HORA)
    raw_lojas = load_sheet_tab_cached(TAB_LOJAS_MONITORADAS)
    raw_catalogo_lojas = load_sheet_tab_cached(TAB_CATALOGO_LOJAS)
    raw_notif_cfg = load_sheet_tab_cached(TAB_CONFIG_NOTIFICACOES)
    raw_notif_hist = load_sheet_tab_cached(TAB_HISTORICO_NOTIFICACOES)
    raw_resumo_hist = load_sheet_tab_cached(TAB_HISTORICO_RESUMO)
    raw_varredura = load_sheet_tab_cached(TAB_VARREDURA_MERCADO)

    df_cfg = filter_user_dataframe(raw_config, usuario)
    df_hist = prepare_history_dataframe(raw_history, usuario)
    df_lojas = filter_user_dataframe(raw_lojas, usuario)
    df_catalogo_lojas = prepare_store_catalog_dataframe(raw_catalogo_lojas, usuario)
    df_notif_cfg = filter_user_dataframe(raw_notif_cfg, usuario)
    df_notif_hist = filter_user_dataframe(raw_notif_hist, usuario)
    df_resumo_hist = filter_user_dataframe(raw_resumo_hist, usuario)
    df_varredura = filter_user_dataframe(raw_varredura, usuario)

    audit_data = _compute_executive_audit_and_stats(df_cfg, df_hist, df_catalogo_lojas)

    unread_notif_count = _count_unread_notifications(df_notif_hist)
    unread_sidebar_html = (
        f'<div style="margin-top:0.45rem;"><span class="badge badge-info">🔔 {unread_notif_count} alerta(s) não lido(s)</span></div>'
        if unread_notif_count > 0
        else '<div style="margin-top:0.45rem; font-size:0.75rem; color:#64748B;">🔔 Sem alertas pendentes</div>'
    )

    with st.sidebar:
        st.markdown(
            f"""
            <div class="glass-card" style="padding: 1rem 1.1rem; margin-bottom: 1rem;">
                <div style="font-size:1.15rem; font-weight:800; color:#F8FAFC;">🕵️ Radar Pet Pro</div>
                <div style="font-size:0.8rem; color:#38BDF8; margin-top:0.15rem;">Sessão Isolada</div>
                <div style="font-size:0.9rem; color:#E2E8F0; font-weight:600; margin-top:0.55rem;">
                    👤 {html_lib.escape(nome_exibicao)}
                </div>
                <div style="font-size:0.75rem; color:#94A3B8;">@{html_lib.escape(usuario)}</div>
                {unread_sidebar_html}
            </div>
            """,
            unsafe_allow_html=True,
        )

        aba_selecionada = st.radio(
            "Navegação Executiva",
            [
                "📊 Resumo Executivo",
                "🔍 Varredura & Categoria BR",
                "🗂️ Meus Anúncios (CRUD & Sugestões)",
                "🎯 Minha Loja & Ads (ROAS / ACOS)",
                "⚡ Batalha de Horário de Pico",
                "📈 Pico de Compradores na Plataforma",
                "🎯 Comparativo Direto & Alertas",
                "🔎 Radar de Mercado BR (Nicho Livre)",
                "🧮 Calculadora de Precificação 2026",
                "🏭 Fábrica de Anúncios",
                "🚑 Resgate de Anúncio",
                "🏪 Raio-X de Lojas (Minha Loja vs. Concorrentes)",
                "🏆 Ranking Geral & Batalha",
                "🔔 Notificações & Alertas",
            ],
            key="sidebar_nav_tab",
            label_visibility="collapsed",
        )

        st.markdown("---")
        c_ref, c_out = st.columns(2)
        if c_ref.button("🔄 Atualizar", use_container_width=True, help="Limpa cache e relê a planilha"):
            st.cache_data.clear()
            st.rerun()
        if c_out.button("🚪 Sair", use_container_width=True):
            for key in ["usuario", "nome_exibicao", "sidebar_nav_tab", "resgate_prefill", "fabrica_prefill"]:
                st.session_state.pop(key, None)
            st.rerun()

    # Banner sutil no topo de qualquer aba quando houver alertas com Lida == 'Nao'
    render_top_notifications_banner(df_notif_hist, aba_selecionada)

    # Barra fixa executiva Minha Loja (Estatísticas Gerais)
    render_minha_loja_stats_bar(nome_exibicao, audit_data["stats"])

    if aba_selecionada == "📊 Resumo Executivo":
        render_resumo_executivo(
            usuario=usuario,
            nome_exibicao=nome_exibicao,
            audit_data=audit_data,
            df_resumo_hist=df_resumo_hist,
            df_varredura=df_varredura,
        )
    elif aba_selecionada == "🔍 Varredura & Categoria BR":
        render_varredura_e_categoria(usuario, df_cfg, df_varredura)
    elif aba_selecionada == "🗂️ Meus Anúncios (CRUD & Sugestões)":
        render_gestao_anuncios(usuario, df_cfg, df_hist, df_catalogo_lojas)
    elif aba_selecionada == "🎯 Minha Loja & Ads (ROAS / ACOS)":
        render_minha_loja_ads(usuario, df_cfg, df_hist, df_catalogo_lojas)
    elif aba_selecionada == "⚡ Batalha de Horário de Pico":
        render_batalha_horario_pico(usuario, nome_exibicao, df_hist, df_cfg)
    elif aba_selecionada == "📈 Pico de Compradores na Plataforma":
        render_pico_compradores_plataforma(usuario, df_hist)
    elif aba_selecionada == "🎯 Comparativo Direto & Alertas":
        render_comparativo_alertas(df_hist)
    elif aba_selecionada == "🔎 Radar de Mercado BR (Nicho Livre)":
        render_radar_nicho_pet(usuario)
    elif aba_selecionada == "🧮 Calculadora de Precificação 2026":
        render_calculadora_precificacao(usuario)
    elif aba_selecionada == "🏭 Fábrica de Anúncios":
        render_fabrica_anuncios()
    elif aba_selecionada == "🚑 Resgate de Anúncio":
        render_resgate_anuncio()
    elif aba_selecionada == "🏪 Raio-X de Lojas (Minha Loja vs. Concorrentes)":
        render_raiox_lojas(usuario, df_lojas, df_catalogo_lojas)
    elif aba_selecionada == "🏆 Ranking Geral & Batalha":
        render_ranking_geral(usuario, df_hist, df_catalogo_lojas)
    elif aba_selecionada == "🔔 Notificações & Alertas":
        render_notificacoes(usuario, nome_exibicao, df_notif_cfg, df_notif_hist)


if __name__ == "__main__":
    main()
