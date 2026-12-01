import { useEffect, useState } from 'react';
import {
  BadgeDollarSign,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Package,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  formatBrl,
  inferListingDataOrigin,
  inferSourcesDataOrigin,
  safeFetchJson,
  type DataOriginType,
  type HelpMePriceAdviceResult,
  type InventoryCostItem,
  type RadarListing,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import type { InventoryToPricePrefill } from './InventoryProfitView';

interface HelpMePriceViewProps {
  authToken: string;
  inventoryItems: InventoryCostItem[];
  prefill?: InventoryToPricePrefill | null;
}

export function HelpMePriceView({
  authToken,
  inventoryItems,
  prefill,
}: HelpMePriceViewProps) {
  const [sourceMode, setSourceMode] = useState<'estoque' | 'manual'>(
    inventoryItems.length > 0 ? 'estoque' : 'manual'
  );
  const [selectedInventoryId, setSelectedInventoryId] = useState<string>(
    inventoryItems[0]?.id || ''
  );

  const [produto, setProduto] = useState('');
  const [custoCompra, setCustoCompra] = useState('45');
  const [pesoKg, setPesoKg] = useState('1.5');
  const [impostoPct, setImpostoPct] = useState('6');
  const [margemAlvoPct, setMargemAlvoPct] = useState('15');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [advice, setAdvice] = useState<HelpMePriceAdviceResult | null>(null);
  const [recomendacaoEstrategica, setRecomendacaoEstrategica] = useState('');
  const [amostrasMercado, setAmostrasMercado] = useState<RadarListing[]>([]);
  const [sourcesUsed, setSourcesUsed] = useState<string[]>([]);
  const [origemDados, setOrigemDados] = useState<DataOriginType>('estimativa');

  // Sincroniza quando um item é enviado a partir da aba Estoque_Custos
  useEffect(() => {
    if (!prefill) return;
    setSourceMode('estoque');
    setSelectedInventoryId(prefill.itemId);
    setProduto(prefill.produto);
    setCustoCompra(String(prefill.custoCompra));
    setPesoKg(String(prefill.pesoKg));
    setImpostoPct(String(prefill.impostoPct));
  }, [prefill]);

  const handleSelectInventoryItem = (itemId: string) => {
    setSelectedInventoryId(itemId);
    const found = inventoryItems.find((i) => i.id === itemId);
    if (!found) return;
    setProduto(found.titulo);
    setCustoCompra(String(found.custoCompra));
    setPesoKg(String(found.pesoKg));
    setImpostoPct(String(found.impostoPct));
  };

  // Preenche o primeiro item disponível ao alternar para modo estoque se produto estiver vazio
  useEffect(() => {
    if (
      sourceMode === 'estoque' &&
      !produto &&
      inventoryItems.length > 0
    ) {
      const target =
        inventoryItems.find((i) => i.id === selectedInventoryId) ||
        inventoryItems[0];
      if (target) {
        setSelectedInventoryId(target.id);
        setProduto(target.titulo);
        setCustoCompra(String(target.custoCompra));
        setPesoKg(String(target.pesoKg));
        setImpostoPct(String(target.impostoPct));
      }
    }
  }, [sourceMode, inventoryItems, selectedInventoryId, produto]);

  const handleCalculatePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanProd = produto.trim();
    const costNum = Number(custoCompra.replace(',', '.')) || 0;
    if (cleanProd.length < 2) {
      setErrorMsg('Informe o produto para pesquisar os preços reais no Brasil.');
      return;
    }
    if (costNum <= 0) {
      setErrorMsg('Informe um Custo de Compra maior que R$ 0,00.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        advice?: HelpMePriceAdviceResult;
        recomendacaoEstrategica?: string;
        amostrasMercado?: RadarListing[];
        sourcesUsed?: string[];
        origemDados?: DataOriginType;
        error?: string;
      }>('/api/pricing/help', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({
          produto: cleanProd,
          custoCompra: costNum,
          pesoKg: Number(pesoKg.replace(',', '.')) || 1,
          impostoPct: Number(impostoPct.replace(',', '.')) || 6,
          margemAlvoPct: Number(margemAlvoPct.replace(',', '.')) || 15,
        }),
      });
      const data = res.data || {};
      if (!res.ok || !data.advice) {
        setErrorMsg(
          res.error || 'Não foi possível pesquisar o mercado brasileiro agora.'
        );
        return;
      }
      setAdvice(data.advice);
      setRecomendacaoEstrategica(data.recomendacaoEstrategica || '');
      setAmostrasMercado(
        Array.isArray(data.amostrasMercado) ? data.amostrasMercado : []
      );
      const nextSources = Array.isArray(data.sourcesUsed) ? data.sourcesUsed : [];
      setSourcesUsed(nextSources);
      setOrigemDados(data.origemDados ?? inferSourcesDataOrigin(nextSources));
    } catch {
      setErrorMsg('Erro de comunicação ao pesquisar preços e calcular taxas.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Formulário de Entrada: Estoque_Custos ou Manual */}
      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-100">
              Assistente de Precificação Multi-Plataforma (Brasil BRL)
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Puxe um item da aba Estoque_Custos (com custo e peso/volumetria)
              ou informe um custo manual para pesquisar o mercado e descobrir o
              preço ideal e lucro líquido em cada marketplace.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Origem dos dados de custo"
            className="inline-flex rounded-xl border border-[#334155] bg-slate-900/80 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={sourceMode === 'estoque'}
              onClick={() => setSourceMode('estoque')}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap ${
                sourceMode === 'estoque'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Puxar de Estoque_Custos ({inventoryItems.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceMode === 'manual'}
              onClick={() => setSourceMode('manual')}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition whitespace-nowrap ${
                sourceMode === 'manual'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Custo Manual
            </button>
          </div>
        </div>

        <form onSubmit={handleCalculatePricing} className="mt-5 space-y-4">
          {sourceMode === 'estoque' && (
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-300">
                <Package className="h-3.5 w-3.5 text-sky-400" />
                Selecionar Produto Importado de Estoque_Custos
              </label>
              {inventoryItems.length === 0 ? (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                  Nenhum item cadastrado em Estoque_Custos ainda. Importe uma
                  planilha na aba Estoque, Lucro & Termômetro ou alterne para
                  &quot;Custo Manual&quot;.
                </div>
              ) : (
                <select
                  value={selectedInventoryId}
                  onChange={(e) => handleSelectInventoryItem(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  {inventoryItems.map((it) => (
                    <option key={it.id} value={it.id}>
                      [{it.sku}] {it.titulo} — Custo {formatBrl(it.custoCompra)} ·{' '}
                      {it.pesoKg}kg ({it.estoqueAtual} un.)
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="md:col-span-5">
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Nome / Termo Real do Produto (para pesquisa no Brasil)
              </label>
              <input
                type="text"
                value={produto}
                onChange={(e) => setProduto(e.target.value)}
                placeholder="Ex: Ração Golden Special Cães Adultos 15kg"
                className="min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Custo Compra (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={custoCompra}
                onChange={(e) => setCustoCompra(e.target.value)}
                className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Peso / Vol. (kg)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={pesoKg}
                onChange={(e) => setPesoKg(e.target.value)}
                className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="md:col-span-1">
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Imp. (%)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="35"
                value={impostoPct}
                onChange={(e) => setImpostoPct(e.target.value)}
                className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-2.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Margem Alvo (%)
              </label>
              <input
                type="number"
                step="1"
                min="5"
                max="45"
                value={margemAlvoPct}
                onChange={(e) => setMargemAlvoPct(e.target.value)}
                className="font-tabular min-h-[42px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-rose-400">{errorMsg}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-slate-400">
              Calcula comissão da categoria + frete por volumetria em Mercado
              Livre (Clássico e Premium), Shopee e Magalu.
            </span>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              {loading
                ? 'Pesquisando Mercado BR...'
                : 'Pesquisar Mercado & Calcular Preço'}
            </button>
          </div>
        </form>
      </section>

      {/* Resultado da Precificação Multi-Plataforma */}
      {advice && (
        <>
          {/* Benchmark do Mercado Brasileiro + Recomendação Estratégica */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="glass-card rounded-2xl p-5 lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-400">
                <div className="flex flex-wrap items-center gap-2">
                  <span>Preços Reais Praticados no Brasil</span>
                  <DataOriginBadge origin={origemDados} />
                </div>
                <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-slate-200">
                  {advice.categoria} · {advice.pesoKg} kg
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#334155]/70 bg-slate-900/65 p-3">
                  <div className="text-[11px] text-slate-400">Mínimo BR</div>
                  <div className="font-tabular mt-1 text-base font-bold text-slate-100">
                    {formatBrl(advice.precoMinMercado)}
                  </div>
                </div>
                <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 p-3">
                  <div className="text-[11px] text-sky-300">Média BR</div>
                  <div className="font-tabular mt-1 text-base font-bold text-sky-300">
                    {formatBrl(advice.precoMedioMercado)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#334155]/70 bg-slate-900/65 p-3">
                  <div className="text-[11px] text-slate-400">Máximo BR</div>
                  <div className="font-tabular mt-1 text-base font-bold text-slate-100">
                    {formatBrl(advice.precoMaxMercado)}
                  </div>
                </div>
              </div>

              {sourcesUsed.length > 0 && (
                <div className="mt-3 text-[11px] text-slate-400">
                  Fontes consultadas: {sourcesUsed.join(' · ')}
                </div>
              )}
            </div>

            <div className="glass-card rounded-2xl border-emerald-500/30 p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  <Sparkles className="h-4 w-4" />
                  Canal Vencedor Recomendado: {advice.melhorCanal}
                </div>
                <DataOriginBadge origin="estimativa" detail="Taxas 2026 + Frete" />
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                {recomendacaoEstrategica}
              </p>
            </div>
          </section>

          {/* 4 Cards Comparativos por Canal */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {advice.channels.map((ch) => (
              <article
                key={ch.canal}
                className={`glass-card flex flex-col justify-between rounded-2xl p-5 ${
                  ch.recomendado
                    ? 'border-emerald-500/60 bg-emerald-950/15 ring-1 ring-emerald-500/30'
                    : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-slate-100">
                      {ch.canal}
                    </h3>
                    {ch.recomendado && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300 whitespace-nowrap">
                        <CheckCircle2 className="h-3 w-3" />
                        Melhor Lucro
                      </span>
                    )}
                  </div>

                  <div className="mt-4 rounded-xl border border-[#334155]/70 bg-slate-900/75 p-3">
                    <div className="text-[11px] font-medium text-slate-400">
                      Preço Adequado de Venda
                    </div>
                    <div className="font-tabular mt-1 text-2xl font-extrabold text-sky-300">
                      {formatBrl(ch.precoAdequadoVenda)}
                    </div>
                    <div className="mt-1 text-[11px] font-medium text-slate-300">
                      {ch.posicaoVsMercado}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl border border-[#334155]/60 bg-slate-900/50 p-2.5">
                      <div className="text-[11px] text-slate-400">
                        Lucro Líquido
                      </div>
                      <div
                        className={`font-tabular mt-0.5 text-sm font-bold ${
                          ch.lucroLiquidoEstimado >= 0
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {formatBrl(ch.lucroLiquidoEstimado)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#334155]/60 bg-slate-900/50 p-2.5">
                      <div className="text-[11px] text-slate-400">Margem</div>
                      <div className="font-tabular mt-0.5 text-sm font-bold text-slate-100">
                        {ch.margemLiquidaPct.toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  <dl className="mt-3 space-y-1.5 border-t border-[#334155]/60 pt-3 text-xs">
                    <div className="flex justify-between">
                      <dt className="text-slate-400">Comissão:</dt>
                      <dd className="font-tabular font-semibold text-slate-200">
                        {ch.comissaoPct}%
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400">Taxa Fixa:</dt>
                      <dd className="font-tabular font-semibold text-slate-200">
                        {formatBrl(ch.taxaFixa)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400">Frete Est. ({advice.pesoKg}kg):</dt>
                      <dd className="font-tabular font-semibold text-slate-200">
                        {formatBrl(ch.custoEnvioEstimado)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400">Ponto de Equilíbrio:</dt>
                      <dd className="font-tabular font-semibold text-amber-300">
                        {formatBrl(ch.precoBreakEven)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400">ROI s/ Compra:</dt>
                      <dd className="font-tabular font-semibold text-emerald-300">
                        {ch.roiSobreCustoPct.toFixed(1)}%
                      </dd>
                    </div>
                  </dl>
                </div>

                <p className="mt-3 border-t border-[#334155]/60 pt-2.5 text-[11px] leading-relaxed text-slate-400">
                  {ch.observacao}
                </p>
              </article>
            ))}
          </section>

          {/* Amostras Reais Coletadas no Brasil */}
          {amostrasMercado.length > 0 && (
            <section className="glass-card rounded-2xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display flex items-center gap-2 text-sm font-bold text-slate-100">
                  <TrendingUp className="h-4 w-4 text-sky-400" />
                  Amostras Reais Coletadas no Mercado Brasileiro (.com.br)
                </h3>
                <span className="text-xs text-slate-400">
                  {amostrasMercado.length} anúncios de referência
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {amostrasMercado.map((sample) => (
                  <div
                    key={sample.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#334155]/70 bg-slate-900/60 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-slate-100">
                        {sample.titulo}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                        <span>
                          {sample.marketplace} · {sample.vendedor}
                          {sample.full ? ' · Full' : ''}
                        </span>
                        <DataOriginBadge
                          origin={
                            sample.origemDados ??
                            inferListingDataOrigin(sample.fonte)
                          }
                        />
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-tabular font-bold text-emerald-300">
                        {formatBrl(sample.preco)}
                      </span>
                      {sample.url && (
                        <a
                          href={sample.url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Abrir ${sample.titulo}`}
                          className="rounded-lg border border-[#334155] p-1.5 text-slate-300 hover:border-sky-400 hover:text-sky-300"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {!advice && !loading && (
        <div className="glass-card rounded-2xl p-10 text-center">
          <BadgeDollarSign className="mx-auto h-10 w-10 text-sky-400/75" />
          <h3 className="font-display mt-3 text-base font-semibold text-slate-200">
            Descubra o Preço Adequado em Cada Marketplace do Brasil
          </h3>
          <p className="mx-auto mt-1 max-w-lg text-xs text-slate-400">
            Selecione um produto da sua planilha Estoque_Custos ou digite o
            custo manual acima e clique em &quot;Pesquisar Mercado &amp; Calcular
            Preço&quot;.
          </p>
        </div>
      )}
    </div>
  );
}
