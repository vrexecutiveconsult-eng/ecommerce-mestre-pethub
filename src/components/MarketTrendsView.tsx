import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Compass,
  ExternalLink,
  Flame,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  BR_TREND_CATEGORIES,
  formatBrl,
  inferSourcesDataOrigin,
  RADAR_PLATFORM_TABS,
  safeFetchJson,
  type MarketTrendsReport,
  type RadarPlatformTab,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import type { FactoryPrefillPayload } from './ExecutiveSummaryView';

interface MarketTrendsViewProps {
  authToken: string;
  onSendToFactory: (payload: FactoryPrefillPayload) => void;
}

export function MarketTrendsView({
  authToken,
  onSendToFactory,
}: MarketTrendsViewProps) {
  const [platform, setPlatform] = useState<RadarPlatformTab>('mercadolivre');
  const [category, setCategory] = useState<string>(BR_TREND_CATEGORIES[1]);
  const [customQuery, setCustomQuery] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [report, setReport] = useState<MarketTrendsReport | null>(null);

  const fetchTrends = useCallback(
    async (
      targetPlatform: RadarPlatformTab,
      targetCategory: string,
      targetCustomQuery: string
    ) => {
      setLoading(true);
      setErrorMsg('');
      try {
        const res = await safeFetchJson<{
          ok?: boolean;
          report?: MarketTrendsReport;
          error?: string;
        }>('/api/trends/br', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
          body: JSON.stringify({
            platform: targetPlatform,
            category: targetCategory,
            customQuery: targetCustomQuery.trim(),
          }),
        });
        const data = res.data || {};
        if (!res.ok || !data.report) {
          setErrorMsg(
            res.error ||
              'Não foi possível carregar as tendências de mercado do Brasil.'
          );
          return;
        }
        setReport(data.report);
      } catch {
        setErrorMsg(
          'Erro de comunicação ao buscar tendências dos marketplaces brasileiros.'
        );
      } finally {
        setLoading(false);
      }
    },
    [authToken]
  );

  useEffect(() => {
    void fetchTrends(platform, category, '');
    // Carrega panorama inicial uma vez com plataforma/categoria padrão
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchTrends(platform, category, customQuery);
  };

  return (
    <div className="space-y-6">
      {/* Controles de Plataforma, Categoria e Subnicho BR */}
      <section className="glass-card rounded-2xl p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-slate-100">
              <Flame className="h-4 w-4 text-orange-400" />
              Radar de Tendências Brasil (Mercado Livre, Shopee & Magalu)
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Inspirado em tendencias.mercadolivre.com.br: monitore termos em
              disparada semanal, buscas líderes e nichos com baixa concorrência
              profissional no Brasil.
            </p>
          </div>

          <a
            href="https://tendencias.mercadolivre.com.br/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#334155] bg-slate-900/75 px-3 text-xs font-semibold text-sky-300 hover:border-sky-400 whitespace-nowrap"
          >
            tendencias.mercadolivre.com.br
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Abas de Plataforma */}
        <div
          role="tablist"
          aria-label="Filtrar tendências por plataforma BR"
          className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-[#334155] bg-slate-900/80 p-1 sm:grid-cols-4"
        >
          {RADAR_PLATFORM_TABS.map((tab) => {
            const active = platform === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setPlatform(tab.id);
                  void fetchTrends(tab.id, category, customQuery);
                }}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  active
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12"
        >
          <div className="md:col-span-5">
            <label className="mb-1 block text-xs font-medium text-slate-400">
              Categoria do Marketplace BR
            </label>
            <select
              value={category}
              onChange={(e) => {
                const nextCat = e.target.value;
                setCategory(nextCat);
                void fetchTrends(platform, nextCat, customQuery);
              }}
              className="min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
            >
              {BR_TREND_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5">
            <label className="mb-1 block text-xs font-medium text-slate-400">
              Subnicho ou Palavra-Chave (opcional)
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={customQuery}
                onChange={(e) => setCustomQuery(e.target.value)}
                placeholder="Ex: tapete higiênico, fonte bebedouro, air fryer..."
                className="min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/85 pl-8 pr-3 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60 whitespace-nowrap"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              {loading ? 'Buscando...' : 'Atualizar'}
            </button>
          </div>
        </form>

        {errorMsg && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}
      </section>

      {loading && !report && (
        <div className="glass-card rounded-2xl p-10 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-sky-400" />
          <p className="mt-3 text-sm text-slate-300">
            Consultando sinais públicos e tendências de busca no Brasil...
          </p>
        </div>
      )}

      {report && (
        <>
          {/* Síntese Executiva das Tendências BR */}
          <section className="glass-card rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-sky-300">
                  Panorama Brasil · {report.category}
                </span>
                <DataOriginBadge
                  origin={
                    report.origemDados ??
                    inferSourcesDataOrigin(report.sourcesUsed)
                  }
                />
              </div>
              <span>
                Atualizado: {report.refreshedAtBr}
                {report.sourcesUsed.length > 0
                  ? ` · Fontes: ${report.sourcesUsed.join(' · ')}`
                  : ''}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              {report.resumoTendenciaBr}
            </p>
          </section>

          {/* Colunas 1 e 2: Termos em Alta & Mais Buscados da Semana */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Termos em Alta (Maior Crescimento) */}
            <div className="glass-card rounded-2xl p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display flex items-center gap-2 text-sm font-bold text-slate-100">
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                  Termos em Alta (Maior Crescimento)
                </h3>
                <span className="text-[11px] text-slate-400">
                  Crescimento semanal %
                </span>
              </div>

              <div className="space-y-3">
                {report.termosEmAlta.map((item) => (
                  <article
                    key={`${item.posicao}-${item.termo}`}
                    className="rounded-xl border border-[#334155]/75 bg-slate-900/65 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-tabular rounded-md bg-slate-800 px-1.5 py-0.5 text-[11px] font-bold text-slate-300">
                            #{item.posicao}
                          </span>
                          <span className="text-sm font-bold text-slate-100">
                            {item.termo}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span>{item.marketplaceDominante}</span>
                          <span>•</span>
                          <span className="font-tabular text-slate-200">
                            Ticket Médio {formatBrl(item.ticketMedioBrl)}
                          </span>
                          <span>•</span>
                          <span>{item.faixaPrecoBrl}</span>
                        </div>
                      </div>

                      <span className="font-tabular inline-flex shrink-0 items-center gap-0.5 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-300">
                        <ArrowUpRight className="h-3.5 w-3.5" />+
                        {item.crescimentoPct}%
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-300">
                      {item.motivoAlta}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center justify-end gap-2">
                      <a
                        href={item.urlPesquisaBr}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#334155] px-2.5 text-[11px] font-medium text-slate-300 hover:border-sky-400 hover:text-sky-300"
                      >
                        Ver no .com.br <ExternalLink className="h-3 w-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          onSendToFactory({
                            produto: item.termo,
                            beneficio: `${item.motivoAlta} (Faixa: ${item.faixaPrecoBrl})`,
                            url: item.urlPesquisaBr,
                          })
                        }
                        className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-sky-500/15 px-2.5 text-[11px] font-semibold text-sky-300 border border-sky-500/35 hover:bg-sky-500/25"
                      >
                        <Sparkles className="h-3 w-3" />
                        Criar na Fábrica SEO
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Mais Buscados da Semana */}
            <div className="glass-card rounded-2xl p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display flex items-center gap-2 text-sm font-bold text-slate-100">
                  <Compass className="h-4 w-4 text-sky-400" />
                  Mais Buscados da Semana (Brasil)
                </h3>
                <span className="text-[11px] text-slate-400">
                  Intensidade de busca
                </span>
              </div>

              <div className="space-y-3">
                {report.maisBuscadosSemana.map((item) => (
                  <article
                    key={`${item.posicao}-${item.termo}`}
                    className="rounded-xl border border-[#334155]/75 bg-slate-900/65 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-tabular rounded-md bg-slate-800 px-1.5 py-0.5 text-[11px] font-bold text-slate-300">
                            {item.posicao}º
                          </span>
                          <span className="truncate text-sm font-bold text-slate-100">
                            {item.termo}
                          </span>
                        </div>
                      </div>
                      <span className="font-tabular text-xs font-bold text-sky-300">
                        {item.intensidadeBusca}/100
                      </span>
                    </div>

                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300"
                        style={{ width: `${item.intensidadeBusca}%` }}
                      />
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{item.marketplace}</span>
                        <span>•</span>
                        <span className="font-tabular text-slate-200">
                          Ticket {formatBrl(item.ticketMedioBrl)}
                        </span>
                        <span>•</span>
                        <span className="font-tabular">
                          {item.pctFullCatalogo}% Full/Catálogo
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={item.urlPesquisaBr}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300"
                        >
                          Explorar <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* Seção 3: Oportunidades de Baixa Concorrência */}
          <section className="glass-card rounded-2xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display flex items-center gap-2 text-sm font-bold text-slate-100">
                  <Target className="h-4 w-4 text-amber-400" />
                  Oportunidades de Baixa Concorrência no Brasil
                </h3>
                <DataOriginBadge origin="estimativa" detail="Projeção semanal" />
              </div>
              <span className="text-xs text-slate-400">
                Nichos com demanda ativa e lacuna de profissionalização
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {report.oportunidadesBaixaConcorrencia.map((opp, idx) => (
                <article
                  key={`${opp.termo}-${idx}`}
                  className="flex flex-col justify-between rounded-2xl border border-amber-500/30 bg-slate-900/70 p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                        {opp.marketplaceSugerido}
                      </span>
                      <span className="font-tabular rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                        Score {opp.scoreOportunidade}/100
                      </span>
                    </div>

                    <h4 className="mt-2.5 text-sm font-bold text-slate-100">
                      {opp.termo}
                    </h4>

                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg border border-[#334155]/60 bg-slate-950/50 p-2">
                        <div className="text-[10px] text-slate-400">
                          Ticket Médio
                        </div>
                        <div className="font-tabular font-bold text-slate-100">
                          {formatBrl(opp.ticketMedioBrl)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-[#334155]/60 bg-slate-950/50 p-2">
                        <div className="text-[10px] text-slate-400">
                          Margem Est.
                        </div>
                        <div className="font-tabular font-bold text-emerald-400">
                          {opp.margemEstimadaPct.toFixed(1)}%
                        </div>
                      </div>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                      {opp.lacunaCompetitiva}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#334155]/60 pt-3">
                    <a
                      href={opp.urlPesquisaBr}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300"
                    >
                      Pesquisar BR <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        onSendToFactory({
                          produto: opp.termo,
                          beneficio: `${opp.lacunaCompetitiva} (Ticket médio ${formatBrl(opp.ticketMedioBrl)})`,
                          url: opp.urlPesquisaBr,
                        })
                      }
                      className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 text-[11px] font-semibold text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25"
                    >
                      <Sparkles className="h-3 w-3" />
                      Lançar Anúncio
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
