import { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  Loader2,
  PackageCheck,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Truck,
  Upload,
} from 'lucide-react';
import {
  buildStoreReportsExecutiveData,
  formatBrl,
  parseMercadoLivrePerformanceMatrix,
  parseUpsellerSkuMapMatrix,
  safeFetchJson,
  splitDelimitedTextToMatrix,
  type CatalogAuditBreakdown,
  type InventoryCostItem,
  type MercadoLivrePerformanceRow,
  type MonitoredListing,
  type StoreReportCategoryId,
  type UpsellerSkuMapRow,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import type { RescuePrefillPayload } from './ExecutiveSummaryView';

interface StoreReportsViewProps {
  authToken: string;
  usuario: string;
  mlPerformance: MercadoLivrePerformanceRow[];
  upsellerSkuMap: UpsellerSkuMapRow[];
  inventoryItems: InventoryCostItem[];
  listings: MonitoredListing[];
  catalogAudits: CatalogAuditBreakdown[];
  onMlPerformanceUpdated: (rows: MercadoLivrePerformanceRow[]) => void;
  onUpsellerSkuMapUpdated: (rows: UpsellerSkuMapRow[]) => void;
  onOptimizeListing: (payload: RescuePrefillPayload) => void;
}

const REPORT_CATEGORY_OPTIONS: Array<{
  id: StoreReportCategoryId;
  label: string;
}> = [
  { id: 'todos', label: 'Todos' },
  { id: 'negocio', label: 'Negócio' },
  { id: 'envios', label: 'Desempenho em Envios' },
  { id: 'concorrencia', label: 'Análise da Concorrência' },
  { id: 'atendimento', label: 'Atendimento & Saúde' },
];

const REPORT_DEFINITIONS: Array<{
  id:
    | 'categorias'
    | 'campeoes'
    | 'multicanal'
    | 'logistica'
    | 'saude';
  category: Exclude<StoreReportCategoryId, 'todos'>;
  title: string;
  keywords: string;
}> = [
  {
    id: 'categorias',
    category: 'negocio',
    title: 'Composição de Vendas por Categorias',
    keywords: 'categorias faturamento participacao ticket medio comportamento compra negocio',
  },
  {
    id: 'campeoes',
    category: 'negocio',
    title: 'Mais Vendidos & Campeões de Conversão',
    keywords: 'mais vendidos campeoes conversao inativo pausado ranking receita negocio',
  },
  {
    id: 'multicanal',
    category: 'concorrencia',
    title: 'Oportunidades Multicanal (UpSeller + Estoque)',
    keywords: 'multicanal upseller shopee magalu mercado livre sku concorrencia expansao',
  },
  {
    id: 'logistica',
    category: 'envios',
    title: 'Desempenho em Envios & Logística (FULL vs Normal)',
    keywords: 'envios logistica full normal atraso entrega prazo conversao',
  },
  {
    id: 'saude',
    category: 'atendimento',
    title: 'Anúncios com Problemas & Saúde',
    keywords: 'problemas saude visitas sem venda qualidade basica opinioes ruins atendimento',
  },
];

function decodeCsvArrayBuffer(buffer: ArrayBuffer): string {
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
  if (!utf8.includes('\uFFFD')) return utf8;
  try {
    return new TextDecoder('windows-1252').decode(buffer);
  } catch {
    return utf8;
  }
}

async function readSpreadsheetFileToMatrix(file: File): Promise<unknown[][]> {
  const lowerName = file.name.toLowerCase();
  const isCsv =
    lowerName.endsWith('.csv') ||
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.tsv');

  const buffer = await file.arrayBuffer();
  if (isCsv) {
    const text = decodeCsvArrayBuffer(buffer);
    return splitDelimitedTextToMatrix(text);
  }

  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const worksheet = workbook.Sheets[firstSheetName];
  return XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    raw: false,
    defval: '',
  });
}

function normalizeSearchTerm(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function StoreReportsView({
  authToken,
  usuario,
  mlPerformance,
  upsellerSkuMap,
  inventoryItems,
  listings,
  catalogAudits,
  onMlPerformanceUpdated,
  onUpsellerSkuMapUpdated,
  onOptimizeListing,
}: StoreReportsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<StoreReportCategoryId>('todos');
  const [championTab, setChampionTab] = useState<'vendidos' | 'conversao'>(
    'vendidos'
  );
  const [problemTab, setProblemTab] = useState<
    'sem_venda' | 'qualidade' | 'opinioes'
  >('sem_venda');
  const [hoveredCatIndex, setHoveredCatIndex] = useState<number | null>(null);
  const [hoveredChampionIdx, setHoveredChampionIdx] = useState<number | null>(
    null
  );

  const [uploadingMl, setUploadingMl] = useState(false);
  const [uploadingUpseller, setUploadingUpseller] = useState(false);
  const [clearingMl, setClearingMl] = useState(false);
  const [clearingUpseller, setClearingUpseller] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const mlInputRef = useRef<HTMLInputElement | null>(null);
  const upsellerInputRef = useRef<HTMLInputElement | null>(null);

  const reports = useMemo(
    () =>
      buildStoreReportsExecutiveData({
        mlPerformance,
        upsellerSkuMap,
        inventoryItems,
        listings,
        catalogAudits,
      }),
    [mlPerformance, upsellerSkuMap, inventoryItems, listings, catalogAudits]
  );

  const normQuery = useMemo(() => normalizeSearchTerm(searchQuery), [searchQuery]);

  const matchesItemQuery = (fields: Array<string | undefined>): boolean => {
    if (!normQuery) return true;
    return fields.some((f) =>
      normalizeSearchTerm(String(f || '')).includes(normQuery)
    );
  };

  const isReportVisible = (
    reportId: (typeof REPORT_DEFINITIONS)[number]['id']
  ): boolean => {
    const def = REPORT_DEFINITIONS.find((r) => r.id === reportId);
    if (!def) return false;
    if (selectedCategory !== 'todos' && def.category !== selectedCategory) {
      return false;
    }
    if (!normQuery) return true;

    const metaMatches = normalizeSearchTerm(`${def.title} ${def.keywords}`).includes(
      normQuery
    );
    if (metaMatches) return true;

    if (reportId === 'categorias') {
      return reports.composicaoCategorias.some((c) =>
        matchesItemQuery([c.categoria, c.comportamentoCompra])
      );
    }
    if (reportId === 'campeoes') {
      return (
        reports.maisVendidos.some((c) =>
          matchesItemQuery([c.anuncio, c.sku, c.idAnuncio, c.statusAtual])
        ) ||
        reports.campeoesConversao.some((c) =>
          matchesItemQuery([c.anuncio, c.sku, c.idAnuncio])
        )
      );
    }
    if (reportId === 'multicanal') {
      return reports.oportunidadesMulticanal.some((o) =>
        matchesItemQuery([
          o.sku,
          o.mapeadoSkuAnuncio,
          o.idAnuncio,
          o.titulo,
          o.categoria,
          ...o.lojasPresentes,
          ...o.canaisFaltantes,
        ])
      );
    }
    if (reportId === 'logistica') {
      return reports.desempenhoEnvios.alertasAtrasoLogistica.some((a) =>
        matchesItemQuery([a.anuncio, a.sku, a.idAnuncio, a.motivoAlerta])
      );
    }
    if (reportId === 'saude') {
      return reports.anunciosProblemasSaude.todosComProblemas.some((p) =>
        matchesItemQuery([
          p.anuncio,
          p.sku,
          p.idAnuncio,
          p.qualidadeAnuncio,
          p.acaoRecomendada,
        ])
      );
    }
    return true;
  };

  const handleUploadMlPerformance = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setFeedback(null);
    setUploadingMl(true);
    try {
      const matrix = await readSpreadsheetFileToMatrix(file);
      const previewParsed = parseMercadoLivrePerformanceMatrix(matrix, usuario);
      if (previewParsed.length === 0) {
        setFeedback({
          ok: false,
          text: 'Não foi possível identificar as colunas do Relatório de Desempenho do Mercado Livre neste arquivo (.xlsx ou .csv).',
        });
        return;
      }

      const res = await safeFetchJson<{
        ok?: boolean;
        importedCount?: number;
        mlPerformance?: MercadoLivrePerformanceRow[];
        error?: string;
      }>('/api/reports/import-ml-performance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          rows: previewParsed,
          replaceExisting: true,
        }),
      });

      if (!res.ok || !res.data?.mlPerformance) {
        setFeedback({
          ok: false,
          text:
            res.error ||
            'Falha ao gravar o Relatório de Desempenho ML no Google Sheets.',
        });
        return;
      }

      onMlPerformanceUpdated(res.data.mlPerformance);
      setFeedback({
        ok: true,
        text: `Relatório ML importado com sucesso: ${res.data.importedCount ?? previewParsed.length} anúncios salvos na aba Desempenho_ML.`,
      });
    } catch {
      setFeedback({
        ok: false,
        text: 'Erro ao ler a planilha do Mercado Livre. Confirme se o arquivo está em formato .xlsx, .xls ou .csv válido.',
      });
    } finally {
      setUploadingMl(false);
    }
  };

  const handleUploadUpsellerMap = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setFeedback(null);
    setUploadingUpseller(true);
    try {
      const matrix = await readSpreadsheetFileToMatrix(file);
      const previewParsed = parseUpsellerSkuMapMatrix(matrix, usuario);
      if (previewParsed.length === 0) {
        setFeedback({
          ok: false,
          text: 'Não foi possível reconhecer as colunas do Mapa de SKUs UpSeller (SKU, Mapeado SKU do Anúncio, ID do Anúncio, Nome da Loja).',
        });
        return;
      }

      const res = await safeFetchJson<{
        ok?: boolean;
        importedCount?: number;
        upsellerSkuMap?: UpsellerSkuMapRow[];
        error?: string;
      }>('/api/reports/import-upseller-map', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          rows: previewParsed,
          replaceExisting: true,
        }),
      });

      if (!res.ok || !res.data?.upsellerSkuMap) {
        setFeedback({
          ok: false,
          text:
            res.error ||
            'Falha ao gravar o Mapa de SKUs UpSeller no Google Sheets.',
        });
        return;
      }

      onUpsellerSkuMapUpdated(res.data.upsellerSkuMap);
      setFeedback({
        ok: true,
        text: `Mapa de SKUs UpSeller importado com sucesso: ${res.data.importedCount ?? previewParsed.length} vínculos salvos na aba Mapa_SKUs_UpSeller.`,
      });
    } catch {
      setFeedback({
        ok: false,
        text: 'Erro ao ler o arquivo UpSeller (.xlsx, .xls ou .csv).',
      });
    } finally {
      setUploadingUpseller(false);
    }
  };

  const handleClearMl = async () => {
    setClearingMl(true);
    setFeedback(null);
    try {
      const res = await safeFetchJson<{ ok?: boolean; error?: string }>(
        '/api/reports/ml-performance',
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );
      if (!res.ok) {
        setFeedback({ ok: false, text: res.error || 'Erro ao limpar dados ML.' });
        return;
      }
      onMlPerformanceUpdated([]);
      setFeedback({ ok: true, text: 'Dados de Desempenho_ML removidos da sua conta.' });
    } finally {
      setClearingMl(false);
    }
  };

  const handleClearUpseller = async () => {
    setClearingUpseller(true);
    setFeedback(null);
    try {
      const res = await safeFetchJson<{ ok?: boolean; error?: string }>(
        '/api/reports/upseller-map',
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        }
      );
      if (!res.ok) {
        setFeedback({
          ok: false,
          text: res.error || 'Erro ao limpar Mapa UpSeller.',
        });
        return;
      }
      onUpsellerSkuMapUpdated([]);
      setFeedback({
        ok: true,
        text: 'Vínculos de Mapa_SKUs_UpSeller removidos da sua conta.',
      });
    } finally {
      setClearingUpseller(false);
    }
  };

  const filteredCategories = useMemo(
    () =>
      reports.composicaoCategorias.filter(
        (c) =>
          !normQuery ||
          normalizeSearchTerm('categorias negocio faturamento').includes(normQuery) ||
          matchesItemQuery([c.categoria, c.comportamentoCompra])
      ),
    [reports.composicaoCategorias, normQuery]
  );

  const activeChampionList = useMemo(() => {
    const base =
      championTab === 'vendidos'
        ? reports.maisVendidos
        : reports.campeoesConversao;
    return base.filter(
      (c) =>
        !normQuery ||
        normalizeSearchTerm('mais vendidos campeoes conversao').includes(normQuery) ||
        matchesItemQuery([c.anuncio, c.sku, c.idAnuncio, c.statusAtual])
    );
  }, [championTab, reports.maisVendidos, reports.campeoesConversao, normQuery]);

  const filteredOpportunities = useMemo(
    () =>
      reports.oportunidadesMulticanal.filter(
        (o) =>
          !normQuery ||
          normalizeSearchTerm('multicanal upseller concorrencia').includes(normQuery) ||
          matchesItemQuery([
            o.sku,
            o.mapeadoSkuAnuncio,
            o.idAnuncio,
            o.titulo,
            o.categoria,
            ...o.lojasPresentes,
            ...o.canaisFaltantes,
          ])
      ),
    [reports.oportunidadesMulticanal, normQuery]
  );

  const activeProblemList = useMemo(() => {
    const base =
      problemTab === 'sem_venda'
        ? reports.anunciosProblemasSaude.visitasSemVenda
        : problemTab === 'qualidade'
          ? reports.anunciosProblemasSaude.qualidadeBasica
          : reports.anunciosProblemasSaude.opinioesRuinsList;
    return base.filter(
      (p) =>
        !normQuery ||
        normalizeSearchTerm('problemas saude visitas basica opinioes').includes(
          normQuery
        ) ||
        matchesItemQuery([p.anuncio, p.sku, p.idAnuncio, p.qualidadeAnuncio])
    );
  }, [problemTab, reports.anunciosProblemasSaude, normQuery]);

  const visibleCount = REPORT_DEFINITIONS.filter((d) => isReportVisible(d.id)).length;
  const maxCategoryRevenue = Math.max(
    1,
    ...filteredCategories.map((c) => c.vendasBrutasBrl)
  );
  const maxChannelSkus = Math.max(
    1,
    ...reports.coberturaCanais.map((c) => c.skusMapeados)
  );
  const maxLogisticsRevenue = Math.max(
    1,
    reports.desempenhoEnvios.full.vendasBrutasBrl,
    reports.desempenhoEnvios.normal.vendasBrutasBrl
  );

  const catColors = ['#38BDF8', '#10B981', '#F59E0B', '#A855F7', '#FB7185', '#22D3EE'];

  return (
    <div className="space-y-6" data-testid="store-reports-view">
      {/* Cabeçalho de Importação Nativa (ML Desempenho + UpSeller SKU Map) */}
      <section className="glass-card rounded-2xl p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-lg font-semibold text-slate-100">
                Central de Relatórios Executivos da Loja
              </h2>
              <DataOriginBadge
                origin={reports.origemDados}
                detail={
                  reports.totalAnunciosMl > 0
                    ? `Desempenho_ML (${reports.totalAnunciosMl}) · UpSeller (${reports.totalMapeamentosUpseller})`
                    : 'Base Anúncios Monitorados + Estoque'
                }
              />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Importe o Relatório de Desempenho do Mercado Livre (com auto-detecção das linhas de cabeçalho) e o Mapa de SKUs UpSeller (SKU_Map_Relationship) para cruzar receita, conversão, envios FULL e expansão multicanal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={mlInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.tsv"
              className="hidden"
              onChange={(e) => void handleUploadMlPerformance(e)}
              data-testid="input-ml-performance-file"
            />
            <button
              type="button"
              disabled={uploadingMl}
              onClick={() => mlInputRef.current?.click()}
              data-testid="btn-upload-ml-performance"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60 whitespace-nowrap"
            >
              {uploadingMl ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              <span>Importar Desempenho ML (.xlsx/.csv)</span>
            </button>

            <input
              ref={upsellerInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.tsv"
              className="hidden"
              onChange={(e) => void handleUploadUpsellerMap(e)}
              data-testid="input-upseller-map-file"
            />
            <button
              type="button"
              disabled={uploadingUpseller}
              onClick={() => upsellerInputRef.current?.click()}
              data-testid="btn-upload-upseller-map"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-60 whitespace-nowrap"
            >
              {uploadingUpseller ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-4 w-4" />
              )}
              <span>Importar Mapa UpSeller (.xlsx/.csv)</span>
            </button>

            {mlPerformance.length > 0 && (
              <button
                type="button"
                disabled={clearingMl}
                onClick={() => void handleClearMl()}
                title="Limpar dados de Desempenho_ML deste usuário"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Limpar ML</span>
              </button>
            )}

            {upsellerSkuMap.length > 0 && (
              <button
                type="button"
                disabled={clearingUpseller}
                onClick={() => void handleClearUpseller()}
                title="Limpar vínculos de Mapa_SKUs_UpSeller deste usuário"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Limpar UpSeller</span>
              </button>
            )}
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs ${
              feedback.ok
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* KPIs Executivos Consolidados */}
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3.5">
            <div className="text-[11px] font-medium text-slate-400">
              Vendas Brutas Analisadas
            </div>
            <div className="font-tabular mt-1 text-xl font-bold text-slate-50">
              {formatBrl(reports.faturamentoBrutoTotalBrl)}
            </div>
            <div className="font-tabular mt-0.5 text-[11px] text-slate-400">
              {reports.unidadesVendidasTotais.toLocaleString('pt-BR')} un. vendidas
            </div>
          </div>

          <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3.5">
            <div className="text-[11px] font-medium text-slate-400">
              Conversão Visitas → Vendas
            </div>
            <div className="font-tabular mt-1 text-xl font-bold text-sky-300">
              {reports.conversaoMediaGeralPct.toFixed(2)}%
            </div>
            <div className="font-tabular mt-0.5 text-[11px] text-slate-400">
              {reports.visitasTotais.toLocaleString('pt-BR')} visitas únicas
            </div>
          </div>

          <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3.5">
            <div className="text-[11px] font-medium text-slate-400">
              SKUs Multicanal Mapeados
            </div>
            <div className="font-tabular mt-1 text-xl font-bold text-emerald-300">
              {upsellerSkuMap.length}
            </div>
            <div className="font-tabular mt-0.5 text-[11px] text-slate-400">
              {reports.oportunidadesMulticanal.length} oportunidades de expansão
            </div>
          </div>

          <div className="rounded-xl border border-[#334155] bg-slate-900/60 p-3.5">
            <div className="text-[11px] font-medium text-slate-400">
              Índice de Saúde dos Anúncios
            </div>
            <div
              className={`font-tabular mt-1 text-xl font-bold ${
                reports.anunciosProblemasSaude.saudeGeralPct >= 75
                  ? 'text-emerald-300'
                  : reports.anunciosProblemasSaude.saudeGeralPct >= 50
                    ? 'text-amber-300'
                    : 'text-rose-300'
              }`}
            >
              {reports.anunciosProblemasSaude.saudeGeralPct.toFixed(1)}%
            </div>
            <div className="font-tabular mt-0.5 text-[11px] text-slate-400">
              {reports.anunciosProblemasSaude.todosComProblemas.length} anúncio(s) com alerta
            </div>
          </div>
        </div>
      </section>

      {/* Barra de Pesquisa + Botões de Categoria */}
      <section className="glass-card rounded-2xl p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="🔍 Buscar por relatório, SKU, MLB ou categoria..."
              aria-label="Buscar por relatório"
              data-testid="input-search-reports"
              className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Filtrar relatórios por categoria"
            className="flex flex-wrap items-center gap-1.5"
          >
            {REPORT_CATEGORY_OPTIONS.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  aria-pressed={active}
                  data-testid={`filter-report-${cat.id}`}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                    active
                      ? 'border-sky-400 bg-sky-500 text-slate-950'
                      : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {visibleCount === 0 && (
        <div className="glass-card rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-slate-200">
            Nenhum relatório encontrado para "{searchQuery}" nesta categoria.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('todos');
            }}
            className="mt-3 min-h-[40px] rounded-xl border border-[#334155] px-4 py-2 text-xs font-semibold text-sky-300 hover:border-sky-400"
          >
            Limpar filtros
          </button>
        </div>
      )}

      {/* RELATÓRIO 1: Composição de Vendas por Categorias */}
      {isReportVisible('categorias') && (
        <section
          className="glass-card rounded-2xl p-6"
          data-testid="report-card-categorias"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
                <BarChart3 className="h-4 w-4" />
                <span>Negócio · Composição por Categorias</span>
              </div>
              <h3 className="font-display mt-1 text-lg font-semibold text-slate-50">
                Composição de Vendas por Categorias
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Faturamento bruto (R$), participação percentual e comportamento de compra por categoria
              </p>
            </div>
            {hoveredCatIndex !== null && filteredCategories[hoveredCatIndex] && (
              <div className="text-right text-xs">
                <span className="font-semibold text-slate-100">
                  {filteredCategories[hoveredCatIndex].categoria}
                </span>
                <span className="font-tabular ml-2 text-sky-300">
                  {formatBrl(filteredCategories[hoveredCatIndex].vendasBrutasBrl)} ·{' '}
                  {filteredCategories[hoveredCatIndex].participacaoPct.toFixed(1)}%
                </span>
              </div>
            )}
          </div>

          {filteredCategories.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">
              Importe o Relatório de Desempenho do Mercado Livre ou cadastre anúncios próprios para visualizar a composição por categorias.
            </p>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Gráfico SVG Interativo */}
              <div className="lg:col-span-6">
                <svg
                  viewBox="0 0 560 250"
                  role="img"
                  aria-label="Gráfico de composição de vendas por categorias"
                  className="h-auto w-full overflow-visible"
                >
                  {filteredCategories.slice(0, 6).map((cat, idx) => {
                    const y = 16 + idx * 38;
                    const barW = Math.max(
                      12,
                      Math.round((cat.vendasBrutasBrl / maxCategoryRevenue) * 290)
                    );
                    const color = catColors[idx % catColors.length];
                    const isHover = hoveredCatIndex === idx;
                    return (
                      <g
                        key={cat.categoria}
                        onMouseEnter={() => setHoveredCatIndex(idx)}
                        onMouseLeave={() => setHoveredCatIndex(null)}
                        className="cursor-pointer"
                      >
                        <text
                          x={0}
                          y={y + 15}
                          fill={isHover ? '#F8FAFC' : '#CBD5E1'}
                          fontSize="11"
                          fontWeight={isHover ? '700' : '500'}
                        >
                          {cat.categoria.length > 22
                            ? `${cat.categoria.slice(0, 21)}…`
                            : cat.categoria}
                        </text>
                        <rect
                          x={168}
                          y={y + 2}
                          width={290}
                          height={20}
                          rx={5}
                          fill="#0F172A"
                          stroke="#1E293B"
                        />
                        <rect
                          x={168}
                          y={y + 2}
                          width={barW}
                          height={20}
                          rx={5}
                          fill={color}
                          fillOpacity={isHover ? 1 : 0.85}
                        />
                        <text
                          x={468}
                          y={y + 16}
                          fill="#E2E8F0"
                          fontSize="11"
                          className="font-tabular"
                        >
                          {cat.participacaoPct.toFixed(1)}%
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Tabela Detalhada */}
              <div className="overflow-x-auto lg:col-span-6">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#334155] text-slate-400">
                      <th className="pb-2 pr-3 font-semibold">Categoria</th>
                      <th className="pb-2 pr-3 font-semibold text-right">
                        Vendas Brutas
                      </th>
                      <th className="pb-2 pr-3 font-semibold text-right">
                        Share
                      </th>
                      <th className="pb-2 font-semibold">Comportamento</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#334155]/60">
                    {filteredCategories.slice(0, 8).map((cat, idx) => (
                      <tr
                        key={cat.categoria}
                        onMouseEnter={() => setHoveredCatIndex(idx)}
                        onMouseLeave={() => setHoveredCatIndex(null)}
                        className="hover:bg-slate-900/50"
                      >
                        <td className="py-2.5 pr-3 font-medium text-slate-100">
                          <div>{cat.categoria}</div>
                          <div className="font-tabular text-[11px] text-slate-400">
                            {cat.qtdAnuncios} anúncios · Ticket {formatBrl(cat.ticketMedioBrl)}
                          </div>
                        </td>
                        <td className="font-tabular py-2.5 pr-3 text-right font-semibold text-emerald-300 whitespace-nowrap">
                          {formatBrl(cat.vendasBrutasBrl)}
                        </td>
                        <td className="font-tabular py-2.5 pr-3 text-right text-sky-300">
                          {cat.participacaoPct.toFixed(1)}%
                        </td>
                        <td className="py-2.5 text-[11px] text-slate-300">
                          {cat.comportamentoCompra}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* RELATÓRIO 2: Mais Vendidos & Campeões de Conversão */}
      {isReportVisible('campeoes') && (
        <section
          className="glass-card rounded-2xl p-6"
          data-testid="report-card-campeoes"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <TrendingUp className="h-4 w-4" />
                <span>Negócio · Ranking de Receita & Conversão</span>
              </div>
              <h3 className="font-display mt-1 text-lg font-semibold text-slate-50">
                Mais Vendidos & Campeões de Conversão
              </h3>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setChampionTab('vendidos')}
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  championTab === 'vendidos'
                    ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                    : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:text-white'
                }`}
              >
                Mais Vendidos (R$)
              </button>
              <button
                type="button"
                onClick={() => setChampionTab('conversao')}
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  championTab === 'conversao'
                    ? 'border-sky-400 bg-sky-500 text-slate-950'
                    : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:text-white'
                }`}
              >
                Campeões de Conversão (%)
              </button>
            </div>
          </div>

          {/* Alerta Crítico se algum Campeão estiver Inativo */}
          {reports.campeoesInativosAlert.length > 0 && (
            <div
              role="alert"
              data-testid="inactive-champions-alert"
              className="mt-4 rounded-xl border border-rose-500/50 bg-rose-500/10 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    ALERTA DE RUPTURA: {reports.campeoesInativosAlert.length}{' '}
                    anúncio(s) campeão(ões) com Status Inativo / Pausado!
                  </span>
                </div>
                <span className="font-tabular text-xs font-semibold text-rose-200">
                  Receita em risco:{' '}
                  {formatBrl(
                    reports.campeoesInativosAlert.reduce(
                      (acc, c) => acc + c.vendasBrutasBrl,
                      0
                    )
                  )}
                </span>
              </div>
              <div className="mt-2.5 space-y-2">
                {reports.campeoesInativosAlert.slice(0, 4).map((item) => (
                  <div
                    key={`${item.idAnuncio}-${item.sku}`}
                    className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-500/20 pt-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-slate-100">
                        {item.anuncio}
                      </span>
                      <span className="font-tabular ml-2 text-[11px] text-rose-300">
                        {item.idAnuncio} · {item.statusAtual} ·{' '}
                        {item.unidadesVendidas} un. ({formatBrl(item.vendasBrutasBrl)}) · Conv.{' '}
                        {item.conversaoVisitasVendasPct.toFixed(1)}%
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOptimizeListing({
                          titulo: item.anuncio,
                          preco:
                            item.unidadesVendidas > 0
                              ? Number(
                                  (item.vendasBrutasBrl / item.unidadesVendidas).toFixed(2)
                                )
                              : 0,
                          vendas: item.unidadesVendidas,
                          motivoPrincipal: `Campeão de vendas (${formatBrl(
                            item.vendasBrutasBrl
                          )}) marcado como ${item.statusAtual} no Mercado Livre`,
                        })
                      }
                      className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-rose-400/50 bg-rose-500/20 px-3 py-1 text-[11px] font-semibold text-rose-100 hover:bg-rose-500/30"
                    >
                      <span>Reativar & Otimizar</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeChampionList.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">
              Nenhum anúncio com vendas registradas neste filtro.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {/* Gráfico SVG de Barras: Top 6 */}
              <div className="rounded-xl border border-[#334155]/80 bg-slate-900/45 p-3.5">
                <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    Top {Math.min(6, activeChampionList.length)} por{' '}
                    {championTab === 'vendidos'
                      ? 'Vendas Brutas (R$)'
                      : 'Conversão de Visitas em Vendas (%)'}
                  </span>
                  {hoveredChampionIdx !== null && activeChampionList[hoveredChampionIdx] && (
                    <span className="font-tabular font-semibold text-slate-100">
                      {activeChampionList[hoveredChampionIdx].idAnuncio} ·{' '}
                      {formatBrl(activeChampionList[hoveredChampionIdx].vendasBrutasBrl)} ·{' '}
                      {activeChampionList[hoveredChampionIdx].conversaoVisitasVendasPct.toFixed(1)}%
                    </span>
                  )}
                </div>
                <svg
                  viewBox="0 0 680 175"
                  role="img"
                  aria-label="Gráfico comparativo de campeões de vendas e conversão"
                  className="h-auto w-full"
                >
                  {(() => {
                    const top = activeChampionList.slice(0, 6);
                    const maxVal = Math.max(
                      1,
                      ...top.map((t) =>
                        championTab === 'vendidos'
                          ? t.vendasBrutasBrl
                          : t.conversaoVisitasVendasPct
                      )
                    );
                    return top.map((c, idx) => {
                      const val =
                        championTab === 'vendidos'
                          ? c.vendasBrutasBrl
                          : c.conversaoVisitasVendasPct;
                      const w = Math.max(10, Math.round((val / maxVal) * 350));
                      const y = 10 + idx * 27;
                      const fill = c.isInativo
                        ? '#FB7185'
                        : championTab === 'vendidos'
                          ? '#10B981'
                          : '#38BDF8';
                      return (
                        <g
                          key={`${c.idAnuncio}-${idx}`}
                          onMouseEnter={() => setHoveredChampionIdx(idx)}
                          onMouseLeave={() => setHoveredChampionIdx(null)}
                        >
                          <text x={0} y={y + 14} fill="#CBD5E1" fontSize="10.5">
                            {c.anuncio.length > 34
                              ? `${c.anuncio.slice(0, 33)}…`
                              : c.anuncio}
                          </text>
                          <rect
                            x={230}
                            y={y + 2}
                            width={350}
                            height={16}
                            rx={4}
                            fill="#0B0F19"
                          />
                          <rect
                            x={230}
                            y={y + 2}
                            width={w}
                            height={16}
                            rx={4}
                            fill={fill}
                          />
                          <text
                            x={590}
                            y={y + 14}
                            fill="#F1F5F9"
                            fontSize="10.5"
                            className="font-tabular"
                          >
                            {championTab === 'vendidos'
                              ? formatBrl(c.vendasBrutasBrl)
                              : `${c.conversaoVisitasVendasPct.toFixed(1)}%`}
                          </text>
                        </g>
                      );
                    });
                  })()}
                </svg>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#334155] text-slate-400">
                      <th className="pb-2 pr-3 font-semibold">Anúncio / ID / SKU</th>
                      <th className="pb-2 pr-3 font-semibold">Status</th>
                      <th className="pb-2 pr-3 font-semibold text-right">
                        Visitas
                      </th>
                      <th className="pb-2 pr-3 font-semibold text-right">Un.</th>
                      <th className="pb-2 pr-3 font-semibold text-right">
                        Conversão
                      </th>
                      <th className="pb-2 font-semibold text-right">
                        Vendas Brutas
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#334155]/60">
                    {activeChampionList.map((c, idx) => (
                      <tr
                        key={`${c.idAnuncio}-${c.sku}-${idx}`}
                        className="hover:bg-slate-900/50"
                      >
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-slate-100">
                            {c.anuncio}
                          </div>
                          <div className="font-tabular text-[11px] text-slate-400">
                            {c.idAnuncio}
                            {c.sku ? ` · SKU ${c.sku}` : ''}
                            {` · ${c.kitInfo.badgeLabel}`}
                            {` · ${c.logisticaTipo}`}
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              c.isInativo ? 'text-rose-400' : 'text-emerald-300'
                            }`}
                          >
                            {c.statusAtual}
                          </span>
                        </td>
                        <td className="font-tabular py-2.5 pr-3 text-right text-slate-300">
                          {c.visitasUnicas.toLocaleString('pt-BR')}
                        </td>
                        <td className="font-tabular py-2.5 pr-3 text-right font-semibold text-slate-100">
                          {c.unidadesVendidas}
                        </td>
                        <td className="font-tabular py-2.5 pr-3 text-right font-semibold text-sky-300">
                          {c.conversaoVisitasVendasPct.toFixed(1)}%
                        </td>
                        <td className="font-tabular py-2.5 text-right font-bold text-emerald-300 whitespace-nowrap">
                          {formatBrl(c.vendasBrutasBrl)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* RELATÓRIO 3: Oportunidades Multicanal (UpSeller + Estoque) */}
      {isReportVisible('multicanal') && (
        <section
          className="glass-card rounded-2xl p-6"
          data-testid="report-card-multicanal"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Layers className="h-4 w-4" />
                <span>Análise da Concorrência · Cruzamento UpSeller + Estoque</span>
              </div>
              <h3 className="font-display mt-1 text-lg font-semibold text-slate-50">
                Oportunidades Multicanal
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                SKUs já validados em uma loja/canal que ainda não estão publicados nos demais marketplaces brasileiros
              </p>
            </div>
          </div>

          {/* Cobertura por Marketplace (SVG Bars) */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {reports.coberturaCanais.map((canal) => {
              const pct = Math.round((canal.skusMapeados / maxChannelSkus) * 100);
              return (
                <div
                  key={canal.marketplace}
                  className="rounded-xl border border-[#334155] bg-slate-900/55 p-3.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-100">
                      {canal.marketplace}
                    </span>
                    <span className="font-tabular font-bold text-sky-300">
                      {canal.skusMapeados} SKUs
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-sky-400 transition-all"
                      style={{ width: `${Math.max(canal.skusMapeados > 0 ? 8 : 0, pct)}%` }}
                    />
                  </div>
                  <div className="font-tabular mt-1.5 text-[11px] text-slate-400">
                    {canal.lojasCount} loja(s) identificada(s)
                  </div>
                </div>
              );
            })}
          </div>

          {filteredOpportunities.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">
              Importe o Mapa de SKUs UpSeller (SKU_Map_Relationship) ou cadastre SKUs no Estoque para detectar lacunas entre Mercado Livre, Shopee e Magalu.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#334155] text-slate-400">
                    <th className="pb-2 pr-3 font-semibold">SKU / Produto</th>
                    <th className="pb-2 pr-3 font-semibold">Onde Já Vende</th>
                    <th className="pb-2 pr-3 font-semibold">Canais Faltantes</th>
                    <th className="pb-2 pr-3 font-semibold text-right">
                      Potencial Mensal Est.
                    </th>
                    <th className="pb-2 font-semibold text-right">Prioridade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#334155]/60">
                  {filteredOpportunities.slice(0, 15).map((op) => (
                    <tr
                      key={`${op.sku}-${op.idAnuncio}`}
                      className="hover:bg-slate-900/50"
                    >
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-100">
                          {op.titulo}
                        </div>
                        <div className="font-tabular text-[11px] text-slate-400">
                          SKU {op.sku}
                          {op.idAnuncio ? ` · ${op.idAnuncio}` : ''} · {op.categoria}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-[11px] text-slate-300">
                        <div>
                          {op.canaisPresentes.length > 0
                            ? op.canaisPresentes.join(', ')
                            : 'Somente Estoque'}
                        </div>
                        {op.lojasPresentes.length > 0 && (
                          <div className="text-slate-400">
                            {op.lojasPresentes.join(' · ')}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-amber-300">
                        {op.canaisFaltantes.join(' · ')}
                      </td>
                      <td className="font-tabular py-2.5 pr-3 text-right font-bold text-emerald-300 whitespace-nowrap">
                        +{formatBrl(op.potencialMensalBrl)}
                      </td>
                      <td className="py-2.5 text-right font-semibold whitespace-nowrap">
                        <span
                          className={
                            op.prioridade === 'Alta'
                              ? 'text-emerald-300'
                              : op.prioridade === 'Média'
                                ? 'text-sky-300'
                                : 'text-slate-400'
                          }
                        >
                          {op.prioridade}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* RELATÓRIO 4: Desempenho em Envios & Logística (FULL vs Normal) */}
      {isReportVisible('logistica') && (
        <section
          className="glass-card rounded-2xl p-6"
          data-testid="report-card-logistica"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
                <Truck className="h-4 w-4" />
                <span>Desempenho em Envios · FULL vs Normal</span>
              </div>
              <h3 className="font-display mt-1 text-lg font-semibold text-slate-50">
                Desempenho em Envios & Logística
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Comparativo de receita e conversão entre envios FULL e Normal com alertas de atraso na entrega
              </p>
            </div>
            <div className="font-tabular text-xs font-semibold text-slate-300">
              Diferencial de conversão FULL vs Normal:{' '}
              <span
                className={
                  reports.desempenhoEnvios.diferencaConversaoPp >= 0
                    ? 'text-emerald-300'
                    : 'text-amber-300'
                }
              >
                {reports.desempenhoEnvios.diferencaConversaoPp >= 0 ? '+' : ''}
                {reports.desempenhoEnvios.diferencaConversaoPp.toFixed(2)} p.p.
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              reports.desempenhoEnvios.full,
              reports.desempenhoEnvios.normal,
            ].map((bucket) => {
              const barPct = Math.round(
                (bucket.vendasBrutasBrl / maxLogisticsRevenue) * 100
              );
              const isFull = bucket.tipo === 'FULL';
              return (
                <div
                  key={bucket.tipo}
                  className="rounded-xl border border-[#334155] bg-slate-900/55 p-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <PackageCheck
                        className={`h-4 w-4 ${
                          isFull ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      />
                      <span className="font-display text-sm font-semibold text-slate-100">
                        Envio {bucket.tipo}
                      </span>
                    </div>
                    <span className="font-tabular text-xs font-semibold text-slate-300">
                      {bucket.qtdAnuncios} anúncios · {bucket.participacaoReceitaPct.toFixed(1)}% da receita
                    </span>
                  </div>

                  <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        isFull ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      style={{
                        width: `${Math.max(bucket.vendasBrutasBrl > 0 ? 6 : 0, barPct)}%`,
                      }}
                    />
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <div className="text-[11px] text-slate-400">Faturamento</div>
                      <div className="font-tabular font-bold text-slate-100">
                        {formatBrl(bucket.vendasBrutasBrl)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Conversão</div>
                      <div
                        className={`font-tabular font-bold ${
                          isFull ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {bucket.conversaoMediaPct.toFixed(2)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Unidades</div>
                      <div className="font-tabular font-bold text-slate-100">
                        {bucket.unidadesVendidas.toLocaleString('pt-BR')}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Alertas de Atraso / Gargalo Logístico */}
          {reports.desempenhoEnvios.alertasAtrasoLogistica.length > 0 ? (
            <div className="mt-4 space-y-2">
              <div className="text-xs font-semibold text-amber-300">
                Alertas de Gargalo & Atraso Logístico ({reports.desempenhoEnvios.alertasAtrasoLogistica.length})
              </div>
              <div className="divide-y divide-[#334155]/60 rounded-xl border border-[#334155] bg-slate-900/45">
                {reports.desempenhoEnvios.alertasAtrasoLogistica
                  .slice(0, 6)
                  .map((al) => (
                    <div key={`${al.idAnuncio}-${al.sku}`} className="p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-100">
                          {al.anuncio}
                        </span>
                        <span className="font-tabular text-[11px] text-slate-400">
                          {al.idAnuncio} · {al.visitasUnicas} visitas · Conv.{' '}
                          {al.conversaoPct.toFixed(1)}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-amber-200">
                        {al.motivoAlerta}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-300">
                        Ação: {al.acaoRecomendada}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <p className="mt-4 flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Nenhum gargalo logístico crítico detectado nos anúncios avaliados.
              </span>
            </p>
          )}
        </section>
      )}

      {/* RELATÓRIO 5: Anúncios com Problemas & Saúde */}
      {isReportVisible('saude') && (
        <section
          className="glass-card rounded-2xl p-6"
          data-testid="report-card-saude"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
                <ShieldAlert className="h-4 w-4" />
                <span>Atendimento & Saúde · Auditoria Automática</span>
              </div>
              <h3 className="font-display mt-1 text-lg font-semibold text-slate-50">
                Anúncios com Problemas & Saúde
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Visitas sem venda ({reports.anunciosProblemasSaude.visitasDesperdicadas.toLocaleString('pt-BR')} cliques perdidos), qualidade Básica e avaliações negativas
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setProblemTab('sem_venda')}
                data-testid="tab-problem-sem-venda"
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  problemTab === 'sem_venda'
                    ? 'border-amber-400 bg-amber-400 text-slate-950'
                    : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:text-white'
                }`}
              >
                Visitas sem Venda ({reports.anunciosProblemasSaude.visitasSemVenda.length})
              </button>
              <button
                type="button"
                onClick={() => setProblemTab('qualidade')}
                data-testid="tab-problem-qualidade"
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  problemTab === 'qualidade'
                    ? 'border-sky-400 bg-sky-500 text-slate-950'
                    : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:text-white'
                }`}
              >
                Qualidade Básica ({reports.anunciosProblemasSaude.qualidadeBasica.length})
              </button>
              <button
                type="button"
                onClick={() => setProblemTab('opinioes')}
                data-testid="tab-problem-opinioes"
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  problemTab === 'opinioes'
                    ? 'border-rose-400 bg-rose-500 text-slate-950'
                    : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:text-white'
                }`}
              >
                Opiniões Ruins ({reports.anunciosProblemasSaude.opinioesRuinsList.length})
              </button>
            </div>
          </div>

          {activeProblemList.length === 0 ? (
            <div className="mt-4 flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Nenhum anúncio enquadrado neste critério de problema no momento.
              </span>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#334155]/60 rounded-xl border border-[#334155] bg-slate-900/45">
              {activeProblemList.slice(0, 15).map((p) => (
                <div
                  key={`${p.idAnuncio}-${p.sku}-${problemTab}`}
                  className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-100">
                      {p.anuncio}
                    </div>
                    <div className="font-tabular mt-0.5 text-[11px] text-slate-400">
                      {p.idAnuncio}
                      {p.sku ? ` · SKU ${p.sku}` : ''} · Status: {p.statusAtual} · Qualidade:{' '}
                      <span
                        className={
                          /b[aá]sic/i.test(p.qualidadeAnuncio)
                            ? 'font-semibold text-amber-300'
                            : 'text-slate-300'
                        }
                      >
                        {p.qualidadeAnuncio}
                      </span>{' '}
                      · Visitas: {p.visitasUnicas.toLocaleString('pt-BR')} · Vendas:{' '}
                      {p.unidadesVendidas}
                      {p.opinioesRuins > 0
                        ? ` · Opiniões ruins: ${p.opinioesRuins}/${p.totalOpinioes} (${p.taxaReclamacaoPct.toFixed(1)}%)`
                        : ''}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-300">
                      {p.acaoRecomendada}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onOptimizeListing({
                        titulo: p.anuncio,
                        preco:
                          p.unidadesVendidas > 0
                            ? Number((p.vendasBrutasBrl / p.unidadesVendidas).toFixed(2))
                            : 0,
                        vendas: p.unidadesVendidas,
                        motivoPrincipal: p.acaoRecomendada,
                      })
                    }
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 whitespace-nowrap"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Resgatar Anúncio</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
