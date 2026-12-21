import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatBrl,
  matchesMultiWordNormalizedSearch,
  normalizeSkuKey,
  safeFetchJson,
  stripCatalogPrefixFromTitle,
  type InventoryCostItem,
} from '../utils/ecommerceLogic';
import type { MlItemRealMetrics } from '../types/mlMetrics';

interface KitComponentDraft {
  id: string;
  sku: string;
  quantidade: string;
  search: string;
}

interface CompositeKitBuilderModalProps {
  open: boolean;
  authToken: string;
  selectedAccountId?: string;
  inventoryItems: InventoryCostItem[];
  mlItems?: MlItemRealMetrics[];
  onClose: () => void;
  onKitSaved: (payload: {
    items: InventoryCostItem[];
    message: string;
    linkedMlbId?: string | null;
  }) => void;
}

let draftSeq = 1;
function nextDraftRow(): KitComponentDraft {
  draftSeq += 1;
  return {
    id: `kit-row-${draftSeq}`,
    sku: '',
    quantidade: '1',
    search: '',
  };
}

export function CompositeKitBuilderModal({
  open,
  authToken,
  selectedAccountId,
  inventoryItems,
  mlItems = [],
  onClose,
  onKitSaved,
}: CompositeKitBuilderModalProps) {
  const [skuKit, setSkuKit] = useState('');
  const [tituloKit, setTituloKit] = useState('');
  const [selectedMlbId, setSelectedMlbId] = useState('');
  const [mlSearch, setMlSearch] = useState('');
  const [rows, setRows] = useState<KitComponentDraft[]>([
    nextDraftRow(),
    nextDraftRow(),
  ]);
  const [activeDropdownRowId, setActiveDropdownRowId] = useState<string | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setSkuKit('');
    setTituloKit('');
    setSelectedMlbId('');
    setMlSearch('');
    setRows([nextDraftRow(), nextDraftRow()]);
    setActiveDropdownRowId(null);
    setError('');
  }, [open]);

  const itemBySkuNorm = useMemo(() => {
    const map = new Map<string, InventoryCostItem>();
    for (const it of inventoryItems) {
      const k = normalizeSkuKey(it.sku);
      if (k && !map.has(k)) map.set(k, it);
    }
    return map;
  }, [inventoryItems]);

  const selectedMlObj = useMemo(
    () =>
      selectedMlbId
        ? mlItems.find(
            (m) => m.itemId.toUpperCase() === selectedMlbId.toUpperCase()
          ) || null
        : null,
    [selectedMlbId, mlItems]
  );

  const filteredMlOptions = useMemo(() => {
    const q = mlSearch.trim();
    if (!q) return mlItems.slice(0, 80);
    return mlItems
      .filter((m) =>
        matchesMultiWordNormalizedSearch(
          `${m.itemId} ${m.titulo} ${m.sellerSku}`,
          q
        )
      )
      .slice(0, 80);
  }, [mlItems, mlSearch]);

  const summary = useMemo(() => {
    let totalCost = 0;
    let validCount = 0;
    let missingCostCount = 0;
    let maxKits = Number.POSITIVE_INFINITY;

    const details = rows.map((row) => {
      const inv = row.sku ? itemBySkuNorm.get(normalizeSkuKey(row.sku)) : null;
      const qtyNum = Number(String(row.quantidade).replace(',', '.'));
      const validQty = Number.isFinite(qtyNum) && qtyNum > 0 ? qtyNum : 0;
      const unitCost = inv?.custoCompra ?? 0;
      const subtotal = inv && validQty > 0 ? unitCost * validQty : 0;

      if (inv && validQty > 0) {
        validCount += 1;
        if (unitCost <= 0) {
          missingCostCount += 1;
        } else {
          totalCost += subtotal;
        }
        const possible = Math.floor(Math.max(0, inv.estoqueAtual) / validQty);
        if (possible < maxKits) maxKits = possible;
      }

      return { rowId: row.id, inv, validQty, unitCost, subtotal };
    });

    return {
      details,
      validCount,
      missingCostCount,
      totalCost: Number(totalCost.toFixed(2)),
      estoqueMontavel:
        validCount > 0 && Number.isFinite(maxKits) ? Math.max(0, maxKits) : 0,
    };
  }, [rows, itemBySkuNorm]);

  const updateRow = (id: string, patch: Partial<KitComponentDraft>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError('');

    const cleanSku = skuKit.trim();
    const cleanTitle = tituloKit.trim();
    if (!cleanSku || !cleanTitle) {
      setError('Informe o SKU do Kit e o Título do Kit.');
      return;
    }

    const componentes = summary.details
      .filter((d) => d.inv && d.validQty > 0)
      .map((d) => ({
        sku: d.inv!.sku,
        quantidade: d.validQty,
      }));

    if (componentes.length < 2) {
      setError(
        'Adicione pelo menos 2 itens unitários existentes com quantidade maior que zero.'
      );
      return;
    }
    if (summary.missingCostCount > 0) {
      setError(
        'Um ou mais itens selecionados estão sem custo cadastrado. Atualize o custo unitário antes de montar o kit.'
      );
      return;
    }

    setSaving(true);
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        items?: InventoryCostItem[];
        linkedMlbId?: string | null;
        message?: string;
        error?: string;
      }>('/api/custos/kit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          contaId:
            selectedAccountId && selectedAccountId !== 'all'
              ? selectedAccountId
              : undefined,
          skuKit: cleanSku,
          tituloKit: cleanTitle,
          componentes,
          vincularMlbId: selectedMlObj?.itemId || undefined,
          tituloMl: selectedMlObj?.titulo || undefined,
          precoMl: selectedMlObj?.preco || undefined,
        }),
      });

      if (!res.ok || !res.data?.ok) {
        setError(
          res.data?.error ||
            res.error ||
            'Não foi possível salvar o kit composto.'
        );
        return;
      }

      onKitSaved({
        items: Array.isArray(res.data.items) ? res.data.items : inventoryItems,
        message:
          res.data.message ||
          `Kit "${cleanSku}" salvo com custo total de ${formatBrl(summary.totalCost)}.`,
        linkedMlbId: res.data.linkedMlbId || null,
      });
      onClose();
    } catch {
      setError('Erro de comunicação ao salvar o kit composto.');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Montar Kit Composto e Somar Custos"
      data-testid="kit-builder-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#334155] bg-[#0F172A] shadow-2xl"
      >
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-3 border-b border-[#334155] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <PackagePlus className="h-4 w-4 shrink-0 text-emerald-400" />
              <h2 className="font-display text-base font-bold text-slate-50">
                🧩 Montar Kit Composto (Somar Custos)
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Combine 2 ou mais itens unitários da base do UpSeller com suas
              quantidades. O sistema soma automaticamente o custo exato e já
              permite vincular ao anúncio do Mercado Livre.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Fechar montador de kit"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Corpo rolável */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label
                htmlFor="kit-sku-input"
                className="text-[11px] font-semibold text-slate-300"
              >
                SKU do Kit *
              </label>
              <input
                id="kit-sku-input"
                type="text"
                required
                value={skuKit}
                onChange={(e) => setSkuKit(e.target.value)}
                placeholder="Ex.: KIT-40-SACHE-MIX"
                data-testid="kit-builder-sku-input"
                className="font-mono min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-950 px-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label
                htmlFor="kit-title-input"
                className="text-[11px] font-semibold text-slate-300"
              >
                Título do Kit *
              </label>
              <input
                id="kit-title-input"
                type="text"
                required
                value={tituloKit}
                onChange={(e) => setTituloKit(e.target.value)}
                placeholder="Ex.: Kit 40 Sachês (20 Carne + 20 Frango)"
                data-testid="kit-builder-title-input"
                className="min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-950 px-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Lista de componentes */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Componentes do Kit ({rows.length})
              </h3>
              <button
                type="button"
                onClick={() => setRows((prev) => [...prev, nextDraftRow()])}
                data-testid="kit-builder-add-row-btn"
                className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-300 transition hover:bg-sky-500/25"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Item
              </button>
            </div>

            <div className="space-y-2.5">
              {rows.map((row, idx) => {
                const detail = summary.details[idx];
                const matchingItems = inventoryItems
                  .filter((it) =>
                    row.search.trim()
                      ? matchesMultiWordNormalizedSearch(
                          `${it.sku} ${it.titulo}`,
                          row.search
                        )
                      : true
                  )
                  .slice(0, 60);

                return (
                  <div
                    key={row.id}
                    className="rounded-xl border border-[#334155] bg-slate-900/70 p-3"
                  >
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-center">
                      <div className="relative sm:col-span-7">
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Item #{idx + 1} (UpSeller)
                        </label>
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                          <input
                            type="text"
                            value={row.search}
                            onFocus={() => setActiveDropdownRowId(row.id)}
                            onChange={(e) => {
                              updateRow(row.id, {
                                search: e.target.value,
                                sku: '',
                              });
                              setActiveDropdownRowId(row.id);
                            }}
                            placeholder="Buscar SKU ou título (ignora acentos, /, -, *)..."
                            data-testid={`kit-row-search-${idx}`}
                            className="min-h-[36px] w-full rounded-lg border border-[#334155] bg-slate-950 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                          />
                        </div>

                        {activeDropdownRowId === row.id && (
                          <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-52 overflow-y-auto rounded-xl border border-[#334155] bg-[#0B1120] p-1 shadow-2xl">
                            {matchingItems.length === 0 ? (
                              <div className="px-3 py-2 text-[11px] text-slate-400">
                                Nenhum item encontrado na base do UpSeller.
                              </div>
                            ) : (
                              matchingItems.map((opt) => (
                                <button
                                  key={`${opt.contaId || 'all'}-${opt.sku}`}
                                  type="button"
                                  onClick={() => {
                                    updateRow(row.id, {
                                      sku: opt.sku,
                                      search: `${opt.sku} — ${stripCatalogPrefixFromTitle(opt.titulo)}`,
                                    });
                                    setActiveDropdownRowId(null);
                                  }}
                                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-slate-800/90"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="font-mono text-[11px] font-bold text-sky-300">
                                      {opt.sku}
                                    </div>
                                    <div className="truncate text-[11px] text-slate-200">
                                      {stripCatalogPrefixFromTitle(opt.titulo)}
                                    </div>
                                  </div>
                                  <div className="font-tabular shrink-0 text-right text-[11px]">
                                    <div
                                      className={
                                        opt.custoCompra > 0
                                          ? 'font-bold text-emerald-300'
                                          : 'font-semibold text-amber-300'
                                      }
                                    >
                                      {opt.custoCompra > 0
                                        ? formatBrl(opt.custoCompra)
                                        : 'Sem Custo'}
                                    </div>
                                    <div className="text-[10px] text-slate-400">
                                      Estq: {opt.estoqueAtual}
                                    </div>
                                  </div>
                                </button>
                              ))
                            )}
                            <button
                              type="button"
                              onClick={() => setActiveDropdownRowId(null)}
                              className="mt-1 w-full rounded-lg border border-[#334155] py-1 text-[10px] font-semibold text-slate-400 hover:text-white"
                            >
                              Fechar lista
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Quantidade
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={row.quantidade}
                          onChange={(e) =>
                            updateRow(row.id, { quantidade: e.target.value })
                          }
                          data-testid={`kit-row-qty-${idx}`}
                          className="font-tabular min-h-[36px] w-full rounded-lg border border-[#334155] bg-slate-950 px-2.5 text-xs font-bold text-slate-100 focus:border-emerald-400 focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Subtotal
                        </div>
                        <div className="font-tabular text-xs font-bold text-emerald-300">
                          {detail.inv
                            ? detail.unitCost > 0
                              ? formatBrl(detail.subtotal)
                              : 'Sem Custo'
                            : '—'}
                        </div>
                        {detail.inv && detail.unitCost > 0 && (
                          <div className="font-tabular text-[10px] text-slate-400">
                            {formatBrl(detail.unitCost)}/un.
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end sm:col-span-1">
                        {rows.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              setRows((prev) =>
                                prev.filter((item) => item.id !== row.id)
                              )
                            }
                            aria-label={`Remover componente ${idx + 1}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-300 transition hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Vínculo opcional direto com anúncio ML */}
          {mlItems.length > 0 && (
            <div className="space-y-2 rounded-xl border border-[#334155] bg-slate-900/50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-200">
                  Vincular ao anúncio do Mercado Livre (opcional)
                </label>
                {selectedMlbId && (
                  <button
                    type="button"
                    onClick={() => setSelectedMlbId('')}
                    className="text-[11px] font-semibold text-rose-300 hover:underline"
                  >
                    Remover seleção
                  </button>
                )}
              </div>
              <input
                type="search"
                value={mlSearch}
                onChange={(e) => setMlSearch(e.target.value)}
                placeholder="Filtrar anúncio ML por MLB, título ou SELLER_SKU..."
                className="min-h-[34px] w-full rounded-lg border border-[#334155] bg-slate-950 px-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <select
                value={selectedMlbId}
                onChange={(e) => setSelectedMlbId(e.target.value)}
                data-testid="kit-builder-ml-select"
                className="min-h-[36px] w-full rounded-lg border border-[#334155] bg-slate-950 px-3 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                <option value="">
                  Apenas salvar na base de custos (vincular depois)
                </option>
                {filteredMlOptions.map((m) => (
                  <option key={m.itemId} value={m.itemId}>
                    {m.itemId} — {stripCatalogPrefixFromTitle(m.titulo).slice(0, 75)}{' '}
                    ({formatBrl(m.preco)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              {error}
            </div>
          )}
        </div>

        {/* Rodapé com soma exata */}
        <div className="flex flex-col gap-3 border-t border-[#334155] bg-slate-950/95 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="font-tabular flex flex-wrap items-center gap-x-5 gap-y-1">
            <div>
              <div className="font-sans text-[10px] uppercase tracking-wider text-slate-400">
                Custo Total do Kit
              </div>
              <div
                data-testid="kit-builder-total-cost"
                className="text-lg font-bold text-emerald-300"
              >
                {formatBrl(summary.totalCost)}
              </div>
            </div>
            <div>
              <div className="font-sans text-[10px] uppercase tracking-wider text-slate-400">
                Estoque Montável
              </div>
              <div className="text-sm font-bold text-slate-100">
                {summary.estoqueMontavel} kits
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-[#334155] bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:text-white disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || summary.validCount < 2}
              data-testid="kit-builder-submit-btn"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              {selectedMlObj ? 'Salvar Kit e Vincular ao ML' : 'Salvar Kit na Base'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
