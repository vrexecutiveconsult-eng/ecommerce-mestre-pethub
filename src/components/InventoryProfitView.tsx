import { useMemo, useRef, useState } from 'react';
import {
  Boxes,
  CheckCircle2,
  Download,
  ExternalLink,
  Flame,
  Lightbulb,
  Link2,
  Loader2,
  Megaphone,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Thermometer,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import {
  buildInventoryCsvExport,
  buildInventoryProfitInsights,
  buildOfficialBrazilSearchUrl,
  formatBrl,
  isAllowedBrazilMarketplaceUrl,
  parseInventoryCsvText,
  safeFetchJson,
  type AdsBoostChannel,
  type CatalogAuditBreakdown,
  type InventoryCostItem,
  type InventoryProfitInsight,
  type InventoryThermometerOverride,
  type MarketplaceName,
  type MonitoredListing,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';

export interface InventoryToPricePrefill {
  itemId: string;
  sku: string;
  produto: string;
  custoCompra: number;
  pesoKg: number;
  impostoPct: number;
}

interface InventoryProfitViewProps {
  authToken: string;
  usuario: string;
  inventoryItems: InventoryCostItem[];
  listings: MonitoredListing[];
  catalogAudits: CatalogAuditBreakdown[];
  onInventoryUpdated: (items: InventoryCostItem[]) => void;
  onSendToPricing: (prefill: InventoryToPricePrefill) => void;
}

function getChannelBadgeClasses(canal: AdsBoostChannel): string {
  if (canal === 'Mercado Livre Ads') {
    return 'border-amber-400/40 bg-amber-400/15 text-amber-300';
  }
  if (canal === 'Shopee Ads') {
    return 'border-orange-500/40 bg-orange-500/15 text-orange-300';
  }
  if (canal === 'Magalu Ads') {
    return 'border-sky-400/40 bg-sky-400/15 text-sky-300';
  }
  return 'border-rose-500/40 bg-rose-500/15 text-rose-300';
}

function getThermometerStyle(nivel: InventoryProfitInsight['termometroNivel']): {
  barClass: string;
  textClass: string;
  badgeClass: string;
} {
  if (nivel === 'Explosivo') {
    return {
      barClass: 'from-amber-400 via-orange-500 to-rose-500',
      textClass: 'text-rose-300',
      badgeClass: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
    };
  }
  if (nivel === 'Forte') {
    return {
      barClass: 'from-emerald-400 to-amber-400',
      textClass: 'text-emerald-300',
      badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    };
  }
  if (nivel === 'Moderado') {
    return {
      barClass: 'from-sky-400 to-cyan-300',
      textClass: 'text-sky-300',
      badgeClass: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
    };
  }
  return {
    barClass: 'from-slate-500 to-slate-400',
    textClass: 'text-slate-400',
    badgeClass: 'border-slate-600/60 bg-slate-800/70 text-slate-300',
  };
}

export function InventoryProfitView({
  authToken,
  usuario,
  inventoryItems,
  listings,
  catalogAudits,
  onInventoryUpdated,
  onSendToPricing,
}: InventoryProfitViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<
    'todos' | 'vinculados' | 'sem_vinculo'
  >('todos');
  const [adsFilter, setAdsFilter] = useState<'todos' | AdsBoostChannel>('todos');

  const [thermometerOverrides, setThermometerOverrides] = useState<
    InventoryThermometerOverride[]
  >([]);
  const [thermometerUpdatedBr, setThermometerUpdatedBr] = useState('');
  const [calibrating, setCalibrating] = useState(false);

  const [importingCsv, setImportingCsv] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [csvPasteText, setCsvPasteText] = useState('');

  // Modal adicionar / editar item manual
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingSheetRow, setEditingSheetRow] = useState<number | null>(null);
  const [formSku, setFormSku] = useState('');
  const [formTitulo, setFormTitulo] = useState('');
  const [formCategoria, setFormCategoria] = useState('Outros');
  const [formMarketplace, setFormMarketplace] =
    useState<MarketplaceName>('Mercado Livre');
  const [formEstoque, setFormEstoque] = useState('20');
  const [formCusto, setFormCusto] = useState('45');
  const [formPeso, setFormPeso] = useState('1.5');
  const [formImposto, setFormImposto] = useState('6');
  const [formPrecoAtual, setFormPrecoAtual] = useState('119.9');
  const [formUrl, setFormUrl] = useState('');
  const [savingItem, setSavingItem] = useState(false);
  const [deletingRow, setDeletingRow] = useState<number | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const insights = useMemo(
    () =>
      buildInventoryProfitInsights({
        inventoryItems,
        listings,
        catalogAudits,
        thermometerOverrides,
      }),
    [inventoryItems, listings, catalogAudits, thermometerOverrides]
  );

  const filteredInsights = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return insights.filter((row) => {
      if (catalogFilter === 'vinculados' && !row.matchedInCatalog) return false;
      if (catalogFilter === 'sem_vinculo' && row.matchedInCatalog) return false;
      if (adsFilter !== 'todos' && row.canalRecomendadoAds !== adsFilter) {
        return false;
      }
      if (!q) return true;
      return (
        row.item.titulo.toLowerCase().includes(q) ||
        row.item.sku.toLowerCase().includes(q) ||
        row.item.categoria.toLowerCase().includes(q) ||
        row.canalRecomendadoAds.toLowerCase().includes(q)
      );
    });
  }, [insights, searchTerm, catalogFilter, adsFilter]);

  const kpis = useMemo(() => {
    const totalCustoEstoque = insights.reduce(
      (s, r) => s + r.valorEstoqueCusto,
      0
    );
    const totalLucroReal = insights.reduce((s, r) => s + r.lucroRealEstoque, 0);
    const totalFaturamentoPotencial = insights.reduce(
      (s, r) => s + r.faturamentoPotencialEstoque,
      0
    );
    const vinculados = insights.filter((r) => r.matchedInCatalog).length;

    const channelCounts: Record<string, number> = {};
    for (const r of insights) {
      channelCounts[r.canalRecomendadoAds] =
        (channelCounts[r.canalRecomendadoAds] || 0) + 1;
    }
    const topChannelEntry = Object.entries(channelCounts).sort(
      (a, b) => b[1] - a[1]
    )[0];

    return {
      totalItens: insights.length,
      totalUnidades: insights.reduce((s, r) => s + r.item.estoqueAtual, 0),
      totalCustoEstoque,
      totalLucroReal,
      totalFaturamentoPotencial,
      vinculados,
      canalLider: topChannelEntry ? topChannelEntry[0] : 'Mercado Livre Ads',
      canalLiderQtd: topChannelEntry ? topChannelEntry[1] : 0,
    };
  }, [insights]);

  const handleDownloadCsv = (onlyTemplate = false) => {
    const sourceItems: InventoryCostItem[] = onlyTemplate
      ? [
          {
            id: 'tpl-1',
            usuario,
            sku: 'PET-RAC-15KG',
            titulo: 'Ração Golden Special Cães Adultos 15kg Frango',
            categoria: 'Ração',
            marketplace: 'Mercado Livre',
            estoqueAtual: 28,
            custoCompra: 92.5,
            pesoKg: 15,
            impostoPct: 6,
            precoVendaAtual: 159.9,
            url: buildOfficialBrazilSearchUrl(
              'Ração Golden Special Cães Adultos 15kg Frango',
              'Mercado Livre'
            ),
            atualizadoEmBr: '',
          },
          {
            id: 'tpl-2',
            usuario,
            sku: 'PET-TAP-30UN',
            titulo: 'Tapete Higiênico Super Seco Cães 80x60cm 30 Unidades',
            categoria: 'Tapete Higiênico',
            marketplace: 'Shopee',
            estoqueAtual: 65,
            custoCompra: 34.9,
            pesoKg: 2.2,
            impostoPct: 6,
            precoVendaAtual: 74.9,
            url: buildOfficialBrazilSearchUrl(
              'Tapete Higiênico Super Seco Cães 80x60cm 30 Unidades',
              'Shopee'
            ),
            atualizadoEmBr: '',
          },
        ]
      : inventoryItems;

    const csv = buildInventoryCsvExport(sourceItems);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = onlyTemplate
      ? 'Modelo_Estoque_Custos.csv'
      : `Estoque_Custos_${usuario}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const runCsvImport = async (rawText: string) => {
    const previewParsed = parseInventoryCsvText(rawText, usuario);
    if (previewParsed.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Não foi possível identificar produtos válidos no CSV/Planilha. Use o modelo de colunas SKU, Titulo, Estoque_Atual e Custo_Compra.',
      });
      return;
    }

    setImportingCsv(true);
    setFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        importedCount?: number;
        updatedCount?: number;
        items?: InventoryCostItem[];
        error?: string;
      }>('/api/inventory/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({ csvText: rawText }),
      });

      const data = res.data || {};
      if (!res.ok || !Array.isArray(data.items)) {
        setFeedback({
          type: 'error',
          text:
            res.error ||
            'Falha ao importar planilha para a aba Estoque_Custos no Google Sheets.',
        });
        return;
      }

      onInventoryUpdated(data.items);
      setPasteModalOpen(false);
      setCsvPasteText('');
      setFeedback({
        type: 'ok',
        text: `Planilha sincronizada com Estoque_Custos: ${data.importedCount ?? 0} novo(s) e ${data.updatedCount ?? 0} atualizado(s).`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de conexão ao enviar planilha para o servidor.',
      });
    } finally {
      setImportingCsv(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      void runCsvImport(text);
    };
    reader.readAsText(file, 'utf-8');
  };

  const openCreateModal = () => {
    setEditingSheetRow(null);
    setFormSku('');
    setFormTitulo('');
    setFormCategoria('Ração');
    setFormMarketplace('Mercado Livre');
    setFormEstoque('20');
    setFormCusto('49.90');
    setFormPeso('2.0');
    setFormImposto('6');
    setFormPrecoAtual('119.90');
    setFormUrl('');
    setItemModalOpen(true);
  };

  const openEditModal = (item: InventoryCostItem) => {
    setEditingSheetRow(item.sheetRow ?? null);
    setFormSku(item.sku);
    setFormTitulo(item.titulo);
    setFormCategoria(item.categoria);
    setFormMarketplace(item.marketplace);
    setFormEstoque(String(item.estoqueAtual));
    setFormCusto(String(item.custoCompra));
    setFormPeso(String(item.pesoKg));
    setFormImposto(String(item.impostoPct));
    setFormPrecoAtual(String(item.precoVendaAtual));
    setFormUrl(item.url);
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = formTitulo.trim();
    if (cleanTitle.length < 2) {
      setFeedback({
        type: 'error',
        text: 'Informe o nome completo do produto.',
      });
      return;
    }
    const cleanUrl = formUrl.trim();
    if (cleanUrl && !isAllowedBrazilMarketplaceUrl(cleanUrl)) {
      setFeedback({
        type: 'error',
        text: 'URL bloqueada: informe apenas domínios brasileiros (.com.br).',
      });
      return;
    }

    setSavingItem(true);
    setFeedback(null);
    try {
      const isEdit = editingSheetRow !== null && editingSheetRow >= 2;
      const res = await safeFetchJson<{
        ok?: boolean;
        items?: InventoryCostItem[];
        error?: string;
      }>('/api/inventory', {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          sheetRow: editingSheetRow ?? undefined,
          sku: formSku.trim(),
          titulo: cleanTitle,
          categoria: formCategoria,
          marketplace: formMarketplace,
          estoqueAtual: Number(formEstoque.replace(',', '.')) || 0,
          custoCompra: Number(formCusto.replace(',', '.')) || 0,
          pesoKg: Number(formPeso.replace(',', '.')) || 1,
          impostoPct: Number(formImposto.replace(',', '.')) || 6,
          precoVendaAtual: Number(formPrecoAtual.replace(',', '.')) || 0,
          url: cleanUrl,
        }),
      });
      const data = res.data || {};
      if (!res.ok || !Array.isArray(data.items)) {
        setFeedback({
          type: 'error',
          text: res.error || 'Falha ao salvar item em Estoque_Custos.',
        });
        return;
      }
      onInventoryUpdated(data.items);
      setItemModalOpen(false);
      setFeedback({
        type: 'ok',
        text: isEdit
          ? 'Item atualizado na aba Estoque_Custos.'
          : 'Novo item salvo na aba Estoque_Custos.',
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de comunicação ao salvar item de estoque.',
      });
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async (item: InventoryCostItem) => {
    if (!item.sheetRow || item.sheetRow < 2) return;
    setDeletingRow(item.sheetRow);
    setFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        items?: InventoryCostItem[];
        error?: string;
      }>('/api/inventory', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({ sheetRow: item.sheetRow }),
      });
      const data = res.data || {};
      if (!res.ok || !Array.isArray(data.items)) {
        setFeedback({
          type: 'error',
          text: res.error || 'Não foi possível excluir o item da planilha.',
        });
        return;
      }
      onInventoryUpdated(data.items);
      setFeedback({
        type: 'ok',
        text: `"${item.titulo}" removido da aba Estoque_Custos.`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de comunicação ao excluir item de estoque.',
      });
    } finally {
      setDeletingRow(null);
    }
  };

  const handleCalibrateThermometer = async () => {
    if (insights.length === 0 || calibrating) return;
    setCalibrating(true);
    setFeedback(null);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        overrides?: InventoryThermometerOverride[];
        refreshedAtBr?: string;
        error?: string;
      }>('/api/inventory/thermometer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          items: insights.slice(0, 20).map((row) => ({
            sku: row.item.sku,
            titulo: row.item.titulo,
            categoria: row.item.categoria,
            precoReferencia: row.precoReferencia,
            pesoKg: row.item.pesoKg,
            margemRealPct: row.margemRealPct,
          })),
        }),
      });
      const data = res.data || {};
      if (!res.ok || !Array.isArray(data.overrides)) {
        setFeedback({
          type: 'error',
          text:
            res.error ||
            'Não foi possível calibrar o termômetro de buscas agora.',
        });
        return;
      }
      setThermometerOverrides(data.overrides);
      setThermometerUpdatedBr(data.refreshedAtBr || '');
      setFeedback({
        type: 'ok',
        text: `Termômetro de Impulsionamento calibrado com buscas atuais no Brasil (${data.overrides.length} itens analisados).`,
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Erro de rede ao consultar intensidade de buscas nos marketplaces BR.',
      });
    } finally {
      setCalibrating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Barra de Ações: Importação / Exportação + Calibração de Termômetro */}
      <section className="glass-card rounded-2xl p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-100">
              Gestão de Estoque_Custos & Cruzamento com Catálogo Ativo
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Importe sua planilha CSV/Excel de compras e saldo. O sistema cruza
              com seus anúncios ativos para calcular Lucro Real, Potencial de
              Ranqueamento e onde impulsionar cada item (ML, Shopee ou Magalu Ads).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={importingCsv}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap"
            >
              {importingCsv ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              Importar CSV / Excel
            </button>

            <button
              type="button"
              onClick={() => setPasteModalOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/80 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-sky-400 whitespace-nowrap"
            >
              Colar Planilha
            </button>

            <button
              type="button"
              onClick={() => handleDownloadCsv(false)}
              disabled={inventoryItems.length === 0}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar Estoque (.CSV)
            </button>

            <button
              type="button"
              onClick={() => handleDownloadCsv(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-sky-400 hover:text-white whitespace-nowrap"
            >
              Baixar Modelo
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar Item
            </button>

            <button
              type="button"
              onClick={() => void handleCalibrateThermometer()}
              disabled={calibrating || insights.length === 0}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/25 disabled:opacity-50 whitespace-nowrap"
            >
              {calibrating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Thermometer className="h-3.5 w-3.5" />
              )}
              {calibrating
                ? 'Medindo Buscas BR...'
                : 'Atualizar Termômetro de Pesquisas'}
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </section>

      {/* 4 KPIs Consolidados */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
            <span>Capital em Estoque (Custo)</span>
            <DataOriginBadge origin="leitura_direta" detail="Estoque_Custos" />
          </div>
          <div className="font-tabular mt-2 flex items-center justify-between text-2xl font-bold text-slate-50">
            <span>{formatBrl(kpis.totalCustoEstoque)}</span>
            <Boxes className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {kpis.totalItens} SKUs · {kpis.totalUnidades} unidades físicas
          </p>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
            <span>Lucro Real do Estoque</span>
            <DataOriginBadge origin="estimativa" detail="Margem Liquida" />
          </div>
          <div
            className={`font-tabular mt-2 flex items-center justify-between text-2xl font-bold ${
              kpis.totalLucroReal >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            <span>{formatBrl(kpis.totalLucroReal)}</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Potencial bruto: {formatBrl(kpis.totalFaturamentoPotencial)}
          </p>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
            <span>Cruzados c/ Catálogo Ativo</span>
            <DataOriginBadge origin="leitura_direta" detail="Catalogo_Lojas" />
          </div>
          <div className="font-tabular mt-2 flex items-center justify-between text-2xl font-bold text-slate-50">
            <span>
              {kpis.vinculados} / {kpis.totalItens}
            </span>
            <Link2 className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {kpis.totalItens - kpis.vinculados} item(ns) aguardando anúncio ativo
          </p>
        </div>

        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-400">
            <span>Canal Líder de Impulsionamento</span>
            <DataOriginBadge origin="estimativa" detail="Termômetro BR" />
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-lg font-bold text-amber-300">
            <span className="truncate">{kpis.canalLider}</span>
            <Megaphone className="h-4 w-4 shrink-0 text-amber-400" />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {kpis.canalLiderQtd} SKU(s) prioritário(s)
            {thermometerUpdatedBr ? ` · Calibrado ${thermometerUpdatedBr}` : ''}
          </p>
        </div>
      </section>

      {/* Filtros */}
      <section className="glass-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filtrar por SKU, produto, categoria ou canal Ads..."
            className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/80 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={catalogFilter}
            onChange={(e) =>
              setCatalogFilter(
                e.target.value as 'todos' | 'vinculados' | 'sem_vinculo'
              )
            }
            className="min-h-[38px] rounded-xl border border-[#334155] bg-slate-900/80 px-3 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="todos">Todos os Itens</option>
            <option value="vinculados">Cruzados c/ Catálogo Ativo</option>
            <option value="sem_vinculo">Sem Vínculo Ativo</option>
          </select>

          <select
            value={adsFilter}
            onChange={(e) =>
              setAdsFilter(e.target.value as 'todos' | AdsBoostChannel)
            }
            className="min-h-[38px] rounded-xl border border-[#334155] bg-slate-900/80 px-3 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="todos">Todos os Canais Ads</option>
            <option value="Mercado Livre Ads">Mercado Livre Ads</option>
            <option value="Shopee Ads">Shopee Ads</option>
            <option value="Magalu Ads">Magalu Ads</option>
            <option value="Otimizar Oferta Antes">Otimizar Oferta Antes</option>
          </select>
        </div>
      </section>

      {/* Lista de Cards Analíticos por SKU */}
      {filteredInsights.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center">
          <Boxes className="mx-auto h-10 w-10 text-slate-500" />
          <h3 className="font-display mt-3 text-base font-semibold text-slate-200">
            {inventoryItems.length === 0
              ? 'Nenhum item na aba Estoque_Custos'
              : 'Nenhum item corresponde aos filtros atuais'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
            {inventoryItems.length === 0
              ? 'Baixe o modelo CSV, importe sua planilha de custos/estoque ou cadastre seu primeiro SKU para cruzar com o catálogo ativo e medir o termômetro de Ads.'
              : 'Limpe a busca ou altere o filtro de catálogo/canal Ads.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredInsights.map((row) => {
            const { item } = row;
            const therm = getThermometerStyle(row.termometroNivel);
            return (
              <article
                key={item.id}
                className="glass-card rounded-2xl p-5 transition hover:border-sky-500/40"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  {/* Cabeçalho SKU + Vínculo Catálogo */}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-tabular rounded-md border border-[#334155] bg-slate-900/90 px-2 py-0.5 font-semibold text-slate-300">
                        {item.sku}
                      </span>
                      <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-slate-300">
                        {item.categoria}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold ${
                          row.matchedInCatalog
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                            : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {row.matchedInCatalog
                          ? 'Catálogo Ativo Vinculado'
                          : 'Sem Vínculo no Catálogo'}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-100">
                      {item.titulo}
                    </h3>

                    {row.matchedListingTitle && (
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="truncate">
                          Anúncio ativo: {row.matchedListingTitle}
                        </span>
                        {row.matchedListingUrl && (
                          <a
                            href={row.matchedListingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
                          >
                            Ver anúncio <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Ações */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onSendToPricing({
                          itemId: item.id,
                          sku: item.sku,
                          produto: item.titulo,
                          custoCompra: item.custoCompra,
                          pesoKg: item.pesoKg,
                          impostoPct: item.impostoPct,
                        })
                      }
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 border border-emerald-500/40 transition hover:bg-emerald-500/25 whitespace-nowrap"
                    >
                      Precificar Multi-Canal
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      aria-label={`Editar ${item.titulo}`}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/75 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-400"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </button>

                    {item.sheetRow && item.sheetRow >= 2 && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteItem(item)}
                        disabled={deletingRow === item.sheetRow}
                        aria-label={`Excluir ${item.titulo}`}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        {deletingRow === item.sheetRow ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        Excluir
                      </button>
                    )}
                  </div>
                </div>

                {/* Grade Métricas Financeiras + Ranqueamento + Termômetro */}
                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#334155]/70 pt-4 md:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-[#334155]/70 bg-slate-900/60 p-3">
                    <div className="text-[11px] font-medium text-slate-400">
                      Custo, Peso & Saldo
                    </div>
                    <div className="font-tabular mt-1 text-sm font-bold text-slate-100">
                      {formatBrl(item.custoCompra)} · {item.pesoKg} kg
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      Estoque: {item.estoqueAtual} un. · Ref. venda:{' '}
                      {formatBrl(row.precoReferencia)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#334155]/70 bg-slate-900/60 p-3">
                    <div className="text-[11px] font-medium text-slate-400">
                      Lucro Real do Estoque
                    </div>
                    <div
                      className={`font-tabular mt-1 text-sm font-bold ${
                        row.lucroRealEstoque >= 0
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {formatBrl(row.lucroRealEstoque)}
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      Unitário: {formatBrl(row.lucroUnitarioReal)} (
                      {row.margemRealPct.toFixed(1)}% margem)
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#334155]/70 bg-slate-900/60 p-3">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                      <span>Potencial de Ranqueamento</span>
                      <span className="font-tabular font-bold text-sky-300">
                        {row.potencialRanqueamento}/100 ({row.potencialRanqueamentoNivel})
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400"
                        style={{ width: `${row.potencialRanqueamento}%` }}
                      />
                    </div>
                    <div className="mt-1.5 text-[11px] text-slate-400">
                      Comissão {row.comissaoPct}% + Frete est.{' '}
                      {formatBrl(row.freteEstimado)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#334155]/70 bg-slate-900/60 p-3">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Flame className="h-3.5 w-3.5 text-amber-400" />
                        Termômetro de Impulsionamento
                      </span>
                      <span
                        className={`font-tabular font-bold ${therm.textClass}`}
                      >
                        {row.termometroImpulsionamento}/100 · {row.termometroNivel}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${therm.barClass}`}
                        style={{
                          width: `${row.termometroImpulsionamento}%`,
                        }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold ${getChannelBadgeClasses(
                          row.canalRecomendadoAds
                        )}`}
                      >
                        {row.canalRecomendadoAds}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Recomendação de Ads + Ideias de Inovação */}
                <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
                  <div className="rounded-xl border border-[#334155]/60 bg-slate-950/45 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Onde Impulsionar ({row.canalRecomendadoAds})
                    </div>
                    <p className="mt-1 text-slate-300">{row.motivoCanalAds}</p>
                  </div>

                  <div className="rounded-xl border border-[#334155]/60 bg-slate-950/45 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-sky-300">
                      <Lightbulb className="h-3.5 w-3.5" />
                      Ideias de Inovação de Anúncio
                    </div>
                    <ul className="mt-1 space-y-1 text-slate-300">
                      {row.ideiasInovacao.map((idea, idx) => (
                        <li key={idx}>• {idea}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Colar CSV / Planilha */}
      {pasteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Colar CSV de Estoque e Custos"
        >
          <div className="glass-card w-full max-w-xl rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-100">
                Colar Planilha CSV / Excel (Estoque_Custos)
              </h3>
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                aria-label="Fechar"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Aceita separadores ponto e vírgula (;), vírgula (,) ou tabulação do
              Excel/Google Sheets com colunas: SKU, Titulo, Categoria,
              Marketplace, Estoque_Atual, Custo_Compra, Peso_Kg, Imposto_Pct,
              Preco_Atual, URL.
            </p>
            <textarea
              rows={8}
              value={csvPasteText}
              onChange={(e) => setCsvPasteText(e.target.value)}
              placeholder={
                'SKU;Titulo;Estoque_Atual;Custo_Compra;Peso_Kg;Preco_Atual\nPET-01;Ração Golden 15kg;24;92,50;15;159,90'
              }
              className="mt-3 w-full rounded-xl border border-[#334155] bg-slate-900/90 p-3 font-mono text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="min-h-[38px] rounded-xl border border-[#334155] px-4 text-xs font-medium text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={importingCsv || !csvPasteText.trim()}
                onClick={() => void runCsvImport(csvPasteText)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sky-500 px-4 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
              >
                {importingCsv && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Importar para Estoque_Custos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Adicionar / Editar Item de Estoque */}
      {itemModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Cadastro de Item de Estoque"
        >
          <div className="glass-card max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-100">
                {editingSheetRow ? 'Editar Item em Estoque_Custos' : 'Novo Item em Estoque_Custos'}
              </h3>
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                aria-label="Fechar"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">SKU</label>
                  <input
                    type="text"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    placeholder="PET-001"
                    className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-slate-400">
                    Produto / Título
                  </label>
                  <input
                    type="text"
                    required
                    value={formTitulo}
                    onChange={(e) => setFormTitulo(e.target.value)}
                    placeholder="Ex: Ração Golden Special 15kg"
                    className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Categoria
                  </label>
                  <select
                    value={formCategoria}
                    onChange={(e) => setFormCategoria(e.target.value)}
                    className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  >
                    <option value="Ração">Ração</option>
                    <option value="Brinquedo">Brinquedo</option>
                    <option value="Medicamento">Medicamento</option>
                    <option value="Vitamina">Vitamina</option>
                    <option value="Tapete Higiênico">Tapete Higiênico</option>
                    <option value="Areia & Higiene">Areia & Higiene</option>
                    <option value="Acessórios Pet">Acessórios Pet</option>
                    <option value="Outros">Outros</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Marketplace Principal
                  </label>
                  <select
                    value={formMarketplace}
                    onChange={(e) =>
                      setFormMarketplace(e.target.value as MarketplaceName)
                    }
                    className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  >
                    <option value="Mercado Livre">Mercado Livre</option>
                    <option value="Shopee">Shopee</option>
                    <option value="Magalu">Magalu</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Estoque (un.)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formEstoque}
                    onChange={(e) => setFormEstoque(e.target.value)}
                    className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Custo Compra (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formCusto}
                    onChange={(e) => setFormCusto(e.target.value)}
                    className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Peso/Vol. (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={formPeso}
                    onChange={(e) => setFormPeso(e.target.value)}
                    className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Imposto (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="35"
                    value={formImposto}
                    onChange={(e) => setFormImposto(e.target.value)}
                    className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Preço Atual / Ref. (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formPrecoAtual}
                    onChange={(e) => setFormPrecoAtual(e.target.value)}
                    className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    URL do Anúncio (.com.br opcional)
                  </label>
                  <input
                    type="url"
                    value={formUrl}
                    onChange={(e) => setFormUrl(e.target.value)}
                    placeholder="https://produto.mercadolivre.com.br/..."
                    className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="min-h-[38px] rounded-xl border border-[#334155] px-4 text-xs font-medium text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingItem}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sky-500 px-4 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
                >
                  {savingItem && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Salvar na Planilha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
