import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Save, Search, SlidersHorizontal, Wand2 } from 'lucide-react';
import {
  DEFAULT_MONITORING_PREFERENCES,
  formatBrl,
  MonitoredListing,
  MonitoringPreferences,
  PriceAlertNotification,
  PriceBandRule,
  sanitizeMonitoringPreferences,
  saveMonitoringPreferences,
  savePriceBandRules,
} from '../utils/ecommerceLogic';

interface DraftListingRule {
  criticalStock: string;
  minPrice: string;
  maxPrice: string;
  enabled: boolean;
}

interface MonitoringPreferencesCardProps {
  listings: MonitoredListing[];
  preferences: MonitoringPreferences;
  onChangePreferences: (next: MonitoringPreferences) => void;
  priceBandRules: Record<string, PriceBandRule>;
  onSavePriceBandRules: (next: Record<string, PriceBandRule>) => void;
  activeComparativeAlertsCount: number;
  activePriceAlerts: PriceAlertNotification[];
}

function buildDraftRules(
  listings: MonitoredListing[],
  rules: Record<string, PriceBandRule>
): Record<string, DraftListingRule> {
  const init: Record<string, DraftListingRule> = {};
  for (const item of listings) {
    const rule = rules[item.id];
    init[item.id] = {
      criticalStock:
        rule?.criticalStock != null ? String(rule.criticalStock) : '',
      minPrice: rule?.minPrice != null ? String(rule.minPrice) : '',
      maxPrice: rule?.maxPrice != null ? String(rule.maxPrice) : '',
      enabled: rule?.enabled ?? true,
    };
  }
  return init;
}

export function MonitoringPreferencesCard({
  listings,
  preferences,
  onChangePreferences,
  priceBandRules,
  onSavePriceBandRules,
  activeComparativeAlertsCount,
  activePriceAlerts,
}: MonitoringPreferencesCardProps) {
  const [draftRules, setDraftRules] = useState<
    Record<string, DraftListingRule>
  >(() => buildDraftRules(listings, priceBandRules));
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [ruleSearch, setRuleSearch] = useState('');
  const [bulkPctBand, setBulkPctBand] = useState('5');
  const [bulkCriticalStock, setBulkCriticalStock] = useState('5');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setDraftRules((prev) => {
      if (!hasUnsavedChanges) {
        return buildDraftRules(listings, priceBandRules);
      }
      const next = { ...prev };
      for (const item of listings) {
        if (!next[item.id]) {
          const rule = priceBandRules[item.id];
          next[item.id] = {
            criticalStock:
              rule?.criticalStock != null ? String(rule.criticalStock) : '',
            minPrice: rule?.minPrice != null ? String(rule.minPrice) : '',
            maxPrice: rule?.maxPrice != null ? String(rule.maxPrice) : '',
            enabled: rule?.enabled ?? true,
          };
        }
      }
      return next;
    });
  }, [listings, priceBandRules, hasUnsavedChanges]);

  const filteredRuleListings = useMemo(() => {
    const q = ruleSearch.trim().toLowerCase();
    if (!q) return listings;
    return listings.filter(
      (item) =>
        item.titulo.toLowerCase().includes(q) ||
        item.grupoProduto.toLowerCase().includes(q) ||
        String(item.sellerSku || '').toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
    );
  }, [listings, ruleSearch]);

  const handleApplyBulkCustomLimits = () => {
    const pct = Number(bulkPctBand);
    const stock = Number(bulkCriticalStock);
    if (!Number.isFinite(pct) || pct <= 0 || pct >= 90) {
      setFeedback({
        type: 'error',
        text: 'Informe um percentual válido entre 1% e 89% para gerar faixas personalizadas.',
      });
      return;
    }
    if (!Number.isFinite(stock) || stock < 0) {
      setFeedback({
        type: 'error',
        text: 'Informe um limite de estoque crítico válido (0 ou maior).',
      });
      return;
    }
    const targetItems =
      filteredRuleListings.length > 0 ? filteredRuleListings : listings;
    setDraftRules((prev) => {
      const next = { ...prev };
      for (const item of targetItems) {
        if (item.preco <= 0) continue;
        const minP = Number((item.preco * (1 - pct / 100)).toFixed(2));
        const maxP = Number((item.preco * (1 + pct / 100)).toFixed(2));
        next[item.id] = {
          criticalStock: String(Math.round(stock)),
          minPrice: String(minP),
          maxPrice: String(maxP),
          enabled: true,
        };
      }
      return next;
    });
    setHasUnsavedChanges(true);
    setFeedback({
      type: 'success',
      text: `Limites personalizados (±${pct}% do preço atual e estoque crítico ≤ ${Math.round(stock)} un.) aplicados em ${targetItems.length} anúncio(s). Clique em Salvar Preferências para confirmar.`,
    });
  };

  const updatePreference = <K extends keyof MonitoringPreferences>(
    key: K,
    value: MonitoringPreferences[K]
  ) => {
    onChangePreferences({ ...preferences, [key]: value });
    setHasUnsavedChanges(true);
    setFeedback(null);
  };

  const updateListingRule = (
    listingId: string,
    patch: Partial<DraftListingRule>
  ) => {
    setDraftRules((prev) => {
      const current = prev[listingId] ?? {
        criticalStock: '',
        minPrice: '',
        maxPrice: '',
        enabled: true,
      };
      return {
        ...prev,
        [listingId]: { ...current, ...patch },
      };
    });
    setHasUnsavedChanges(true);
    setFeedback(null);
  };

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    const nextRules: Record<string, PriceBandRule> = {};

    for (const item of listings) {
      const draft = draftRules[item.id];
      if (!draft) continue;

      const stockNum = draft.criticalStock.trim()
        ? Number(draft.criticalStock)
        : null;
      const minNum = draft.minPrice.trim() ? Number(draft.minPrice) : null;
      const maxNum = draft.maxPrice.trim() ? Number(draft.maxPrice) : null;

      if (stockNum !== null && (!Number.isFinite(stockNum) || stockNum < 0)) {
        setFeedback({
          type: 'error',
          text: `Estoque crítico inválido em "${item.titulo}".`,
        });
        return;
      }
      if (minNum !== null && (!Number.isFinite(minNum) || minNum <= 0)) {
        setFeedback({
          type: 'error',
          text: `Preço ideal mínimo inválido em "${item.titulo}".`,
        });
        return;
      }
      if (maxNum !== null && (!Number.isFinite(maxNum) || maxNum <= 0)) {
        setFeedback({
          type: 'error',
          text: `Preço ideal máximo inválido em "${item.titulo}".`,
        });
        return;
      }
      if (minNum !== null && maxNum !== null && minNum > maxNum) {
        setFeedback({
          type: 'error',
          text: `Em "${item.titulo}", o preço ideal mínimo não pode ultrapassar o máximo.`,
        });
        return;
      }

      if (stockNum !== null || minNum !== null || maxNum !== null) {
        nextRules[item.id] = {
          listingId: item.id,
          criticalStock: stockNum !== null ? Math.round(stockNum) : null,
          minPrice: minNum !== null ? Number(minNum.toFixed(2)) : null,
          maxPrice: maxNum !== null ? Number(maxNum.toFixed(2)) : null,
          enabled: draft.enabled,
        };
      }
    }

    const persistedPrefs = saveMonitoringPreferences(preferences);
    const persistedRules = savePriceBandRules(nextRules);

    onChangePreferences(persistedPrefs);
    onSavePriceBandRules(persistedRules);
    setHasUnsavedChanges(false);
    setFeedback({
      type: 'success',
      text: 'Preferências de monitoramento, estoque crítico e faixas de preço salvas no localStorage.',
    });
  };

  const handleReset = () => {
    const resetPrefs = saveMonitoringPreferences({
      ...DEFAULT_MONITORING_PREFERENCES,
    });
    const resetRules = savePriceBandRules({});
    onChangePreferences(resetPrefs);
    onSavePriceBandRules(resetRules);
    setDraftRules(buildDraftRules(listings, resetRules));
    setHasUnsavedChanges(false);
    setFeedback({
      type: 'success',
      text: 'Preferências restauradas para o padrão e salvas no localStorage.',
    });
  };

  const sanitizedPreview = sanitizeMonitoringPreferences(preferences);

  const getRuleStatusLabel = (
    item: MonitoredListing,
    draft: DraftListingRule
  ): { text: string; className: string } => {
    const itemAlerts = activePriceAlerts.filter((a) => a.listingId === item.id);
    if (itemAlerts.length > 0) {
      const first = itemAlerts[0];
      if (first.breachType === 'below_min') {
        return { text: 'Abaixo do mínimo!', className: 'text-rose-400' };
      }
      if (first.breachType === 'above_max') {
        return { text: 'Acima do máximo!', className: 'text-emerald-400' };
      }
      return { text: 'Estoque crítico!', className: 'text-amber-300' };
    }
    if (
      draft.criticalStock.trim() ||
      draft.minPrice.trim() ||
      draft.maxPrice.trim()
    ) {
      return { text: 'Dentro da faixa', className: 'text-slate-300' };
    }
    return { text: 'Sem regra definida', className: 'text-slate-500' };
  };

  return (
    <form
      onSubmit={handleSaveAll}
      aria-labelledby="pref-mon-title"
      className="glass-card rounded-2xl p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#334155]/70 pb-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#334155] bg-slate-900/85 text-sky-400">
            <SlidersHorizontal className="h-4 w-4" />
          </div>
          <div>
            <h2
              id="pref-mon-title"
              className="font-display text-base font-semibold text-slate-100"
            >
              Preferências de Monitoramento
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Configure parâmetros globais e defina Estoque Crítico e Faixa de
              Preço Ideal para cada anúncio monitorado com persistência no
              navegador.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="font-tabular text-xs font-medium text-sky-300">
            {activeComparativeAlertsCount}{' '}
            {activeComparativeAlertsCount === 1
              ? 'alerta comparativo'
              : 'alertas comparativos'}
          </span>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-200">
            <input
              id="pref-ativo-geral"
              type="checkbox"
              checked={preferences.ativoGeral}
              onChange={(e) => updatePreference('ativoGeral', e.target.checked)}
              className="h-4 w-4 rounded border-[#334155] bg-slate-900 accent-sky-400"
            />
            Disparos ativos
          </label>
        </div>
      </div>

      {/* Parâmetros Globais de Concorrência */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="pref-limite-estoque"
            className="mb-1.5 block text-xs font-medium text-slate-400"
          >
            Limite de estoque baixo (un.)
          </label>
          <input
            id="pref-limite-estoque"
            type="number"
            min={0}
            step={1}
            value={preferences.limiteEstoqueBaixo}
            onChange={(e) =>
              updatePreference(
                'limiteEstoqueBaixo',
                Math.max(0, Number(e.target.value))
              )
            }
            className="font-tabular min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="pref-diff-preco"
            className="mb-1.5 block text-xs font-medium text-slate-400"
          >
            Tolerância de preço vs. concorrente (%)
          </label>
          <input
            id="pref-diff-preco"
            type="number"
            min={1}
            step={0.5}
            value={preferences.diferencaPrecoAlertaPct}
            onChange={(e) =>
              updatePreference(
                'diferencaPrecoAlertaPct',
                Math.max(1, Number(e.target.value))
              )
            }
            className="font-tabular min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="pref-limite-pico"
            className="mb-1.5 block text-xs font-medium text-slate-400"
          >
            Gatilho de pico de vendas (un./dia)
          </label>
          <input
            id="pref-limite-pico"
            type="number"
            min={1}
            step={1}
            value={preferences.limiteVendaPico}
            onChange={(e) =>
              updatePreference(
                'limiteVendaPico',
                Math.max(1, Number(e.target.value))
              )
            }
            className="font-tabular min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="pref-margem-minima"
            className="mb-1.5 block text-xs font-medium text-slate-400"
          >
            Margem mínima de alerta (%)
          </label>
          <input
            id="pref-margem-minima"
            type="number"
            min={0}
            step={0.5}
            value={preferences.margemMinimaAlertaPct ?? 12}
            onChange={(e) =>
              updatePreference(
                'margemMinimaAlertaPct',
                Math.max(0, Number(e.target.value))
              )
            }
            className="font-tabular min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
          />
        </div>
      </div>

      <fieldset
        disabled={!preferences.ativoGeral}
        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 disabled:opacity-50"
      >
        <legend className="sr-only">Gatilhos de disparo de alerta</legend>
        <label className="flex min-h-[42px] cursor-pointer items-center gap-2.5 rounded-xl border border-[#334155] bg-slate-900/60 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-sky-400/50">
          <input
            id="pref-alerta-estoque"
            type="checkbox"
            checked={preferences.alertaEstoqueBaixo}
            onChange={(e) =>
              updatePreference('alertaEstoqueBaixo', e.target.checked)
            }
            className="h-4 w-4 rounded border-[#334155] bg-slate-900 accent-sky-400"
          />
          <span>
            Estoque baixo / zerado (&le; {sanitizedPreview.limiteEstoqueBaixo}{' '}
            un.)
          </span>
        </label>

        <label className="flex min-h-[42px] cursor-pointer items-center gap-2.5 rounded-xl border border-[#334155] bg-slate-900/60 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-sky-400/50">
          <input
            id="pref-alerta-preco"
            type="checkbox"
            checked={preferences.alertaDiferencaPreco}
            onChange={(e) =>
              updatePreference('alertaDiferencaPreco', e.target.checked)
            }
            className="h-4 w-4 rounded border-[#334155] bg-slate-900 accent-sky-400"
          />
          <span>
            Variação de preço (&plusmn;
            {sanitizedPreview.diferencaPrecoAlertaPct}%)
          </span>
        </label>

        <label className="flex min-h-[42px] cursor-pointer items-center gap-2.5 rounded-xl border border-[#334155] bg-slate-900/60 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-sky-400/50">
          <input
            id="pref-alerta-pico"
            type="checkbox"
            checked={preferences.alertaVendaPico}
            onChange={(e) =>
              updatePreference('alertaVendaPico', e.target.checked)
            }
            className="h-4 w-4 rounded border-[#334155] bg-slate-900 accent-sky-400"
          />
          <span>
            Pico concorrente (&ge; {sanitizedPreview.limiteVendaPico} un.)
          </span>
        </label>

        <label className="flex min-h-[42px] cursor-pointer items-center gap-2.5 rounded-xl border border-[#334155] bg-slate-900/60 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-sky-400/50">
          <input
            id="pref-alerta-full"
            type="checkbox"
            checked={preferences.alertaCatalogoFull}
            onChange={(e) =>
              updatePreference('alertaCatalogoFull', e.target.checked)
            }
            className="h-4 w-4 rounded border-[#334155] bg-slate-900 accent-sky-400"
          />
          <span>Desvantagem FULL / Catálogo</span>
        </label>

        <label className="flex min-h-[42px] cursor-pointer items-center gap-2.5 rounded-xl border border-[#334155] bg-slate-900/60 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-sky-400/50">
          <input
            id="pref-alerta-margem"
            type="checkbox"
            checked={Boolean(preferences.alertaMargemMinima)}
            onChange={(e) =>
              updatePreference('alertaMargemMinima', e.target.checked)
            }
            className="h-4 w-4 rounded border-[#334155] bg-slate-900 accent-sky-400"
          />
          <span>
            Margem abaixo de {(sanitizedPreview.margemMinimaAlertaPct ?? 12).toFixed(1)}%
          </span>
        </label>
      </fieldset>

      {/* Regras Individuais por Anúncio: Estoque Crítico e Faixa de Preço Ideal */}
      <div className="mt-6 border-t border-[#334155]/70 pt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-100">
              Limites Personalizados: Estoque Crítico e Faixa de Preço Ideal por Anúncio
            </h3>
            <p className="text-xs text-slate-400">
              Defina limites individuais (ou aplique uma faixa personalizada em lote) para
              refinar alertas de preço, margem e ruptura.
            </p>
          </div>
          <span className="font-tabular text-xs font-medium text-amber-300">
            {activePriceAlerts.length}{' '}
            {activePriceAlerts.length === 1
              ? 'notificação refinada'
              : 'notificações refinadas'}
          </span>
        </div>

        {listings.length > 0 && (
          <div className="mb-4 flex flex-col gap-3 rounded-xl border border-[#334155]/70 bg-slate-950/50 p-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={ruleSearch}
                onChange={(e) => setRuleSearch(e.target.value)}
                placeholder="Filtrar anúncio por título, SKU ou grupo..."
                className="min-h-[36px] w-full rounded-lg border border-[#334155] bg-slate-900/80 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400 font-medium">Aplicar lote:</span>
              <label className="inline-flex items-center gap-1.5 text-slate-300">
                <span>Faixa &plusmn;</span>
                <input
                  type="number"
                  min={1}
                  max={89}
                  step={0.5}
                  value={bulkPctBand}
                  onChange={(e) => setBulkPctBand(e.target.value)}
                  className="font-tabular w-16 rounded-lg border border-[#334155] bg-slate-900 px-2 py-1 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                />
                <span>%</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-slate-300">
                <span>Est. crítico:</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={bulkCriticalStock}
                  onChange={(e) => setBulkCriticalStock(e.target.value)}
                  className="font-tabular w-16 rounded-lg border border-[#334155] bg-slate-900 px-2 py-1 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                />
                <span>un.</span>
              </label>
              <button
                type="button"
                onClick={handleApplyBulkCustomLimits}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25 whitespace-nowrap"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Aplicar nos Visíveis ({filteredRuleListings.length})
              </button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {filteredRuleListings.map((item) => {
            const draft = draftRules[item.id] ?? {
              criticalStock:
                priceBandRules[item.id]?.criticalStock != null
                  ? String(priceBandRules[item.id].criticalStock)
                  : '',
              minPrice:
                priceBandRules[item.id]?.minPrice != null
                  ? String(priceBandRules[item.id].minPrice)
                  : '',
              maxPrice:
                priceBandRules[item.id]?.maxPrice != null
                  ? String(priceBandRules[item.id].maxPrice)
                  : '',
              enabled: priceBandRules[item.id]?.enabled ?? true,
            };

            const compRef =
              item.tipo === 'Meu Anuncio'
                ? listings.find(
                    (o) =>
                      o.tipo === 'Concorrente' &&
                      o.grupoProduto === item.grupoProduto
                  )
                : item;
            const status = getRuleStatusLabel(item, draft);

            return (
              <div
                key={item.id}
                className="grid grid-cols-1 items-center gap-3 rounded-xl border border-[#334155]/80 bg-slate-900/55 p-4 lg:grid-cols-[minmax(0,1.4fr)_128px_128px_128px_76px_132px]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="font-semibold text-sky-300">
                      {item.tipo}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.marketplace}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-tabular text-slate-300">
                      Atual: {formatBrl(item.preco)} ({item.estoqueAtual} un.)
                    </span>
                    {compRef && item.tipo === 'Meu Anuncio' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-tabular text-amber-300">
                          Conc.: {formatBrl(compRef.preco)} ({compRef.estoqueAtual}{' '}
                          un.)
                        </span>
                      </>
                    )}
                  </div>
                  <div className="mt-1 truncate text-sm font-medium text-slate-100">
                    {item.titulo}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={`pref-critical-stock-${item.id}`}
                    className="mb-1 block text-[11px] font-medium text-slate-400"
                  >
                    Estoque Crítico (un.)
                  </label>
                  <input
                    id={`pref-critical-stock-${item.id}`}
                    type="number"
                    min={0}
                    step={1}
                    placeholder="Ex: 5"
                    value={draft.criticalStock}
                    onChange={(e) =>
                      updateListingRule(item.id, {
                        criticalStock: e.target.value,
                      })
                    }
                    className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-950/80 px-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`band-min-${item.id}`}
                    className="mb-1 block text-[11px] font-medium text-slate-400"
                  >
                    Faixa de Preço Ideal · Mín. (R$)
                  </label>
                  <input
                    id={`band-min-${item.id}`}
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="Ex: 160"
                    value={draft.minPrice}
                    onChange={(e) =>
                      updateListingRule(item.id, { minPrice: e.target.value })
                    }
                    className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-950/80 px-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`band-max-${item.id}`}
                    className="mb-1 block text-[11px] font-medium text-slate-400"
                  >
                    Faixa de Preço Ideal · Máx. (R$)
                  </label>
                  <input
                    id={`band-max-${item.id}`}
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="Ex: 185"
                    value={draft.maxPrice}
                    onChange={(e) =>
                      updateListingRule(item.id, { maxPrice: e.target.value })
                    }
                    className="font-tabular min-h-[38px] w-full rounded-xl border border-[#334155] bg-slate-950/80 px-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <label className="flex min-h-[38px] cursor-pointer items-center gap-2 pt-4 text-xs font-medium text-slate-200 lg:justify-center">
                  <input
                    id={`band-enabled-${item.id}`}
                    type="checkbox"
                    checked={draft.enabled}
                    onChange={(e) =>
                      updateListingRule(item.id, { enabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-[#334155] bg-slate-900 accent-sky-400"
                  />
                  Ativo
                </label>

                <div className="text-xs font-medium lg:text-right">
                  <span className={status.className}>{status.text}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#334155]/70 pt-4">
        <div className="min-h-[20px] text-xs">
          {feedback ? (
            <span
              className={`font-medium ${
                feedback.type === 'error' ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {feedback.text}
            </span>
          ) : hasUnsavedChanges ? (
            <span className="text-amber-300">
              Alterações pendentes — clique em Salvar Preferências para gravar
              no localStorage e recalcular os disparos.
            </span>
          ) : (
            <span className="text-slate-400">
              Preferências sincronizadas no localStorage com{' '}
              <code className="text-sky-300">evaluatePriceAlerts</code>.
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/70 px-3.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar Padrão
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            Salvar Preferências
          </button>
        </div>
      </div>
    </form>
  );
}
