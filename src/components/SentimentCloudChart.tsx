import { useMemo, useState } from 'react';
import {
  ArrowRight,
  MessageSquareQuote,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import {
  inferSourcesDataOrigin,
  type RadarSentimentAnalysis,
  type RadarSentimentTerm,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import type { FactoryPrefillPayload } from './ExecutiveSummaryView';

interface SentimentCloudChartProps {
  sentiment: RadarSentimentAnalysis | null;
  loading: boolean;
  errorMsg: string | null;
  firstListingUrl?: string;
  onRetry: () => void;
  onSendInsightsToFactory?: (payload: FactoryPrefillPayload) => void;
}

type CloudFilter = 'todos' | 'elogio' | 'queixa';

export function SentimentCloudChart({
  sentiment,
  loading,
  errorMsg,
  firstListingUrl = '',
  onRetry,
  onSendInsightsToFactory,
}: SentimentCloudChartProps) {
  const [filter, setFilter] = useState<CloudFilter>('todos');
  const [selectedTermKey, setSelectedTermKey] = useState<string | null>(null);

  const cloudTerms = useMemo(() => {
    if (!sentiment) return [];
    if (filter === 'elogio') return sentiment.elogios;
    if (filter === 'queixa') return sentiment.queixas;
    return sentiment.termosNuvem;
  }, [sentiment, filter]);

  const maxFrequency = useMemo(() => {
    if (cloudTerms.length === 0) return 1;
    return Math.max(...cloudTerms.map((t) => t.frequencia), 1);
  }, [cloudTerms]);

  const activeTerm: RadarSentimentTerm | null = useMemo(() => {
    if (!sentiment || cloudTerms.length === 0) return null;
    if (selectedTermKey) {
      const found = cloudTerms.find(
        (t) => `${t.tipo}:${t.termo}` === selectedTermKey
      );
      if (found) return found;
    }
    return cloudTerms[0] ?? null;
  }, [sentiment, cloudTerms, selectedTermKey]);

  const handleSendToFactory = () => {
    if (!sentiment || !onSendInsightsToFactory) return;
    const queixasList = sentiment.queixas
      .slice(0, 6)
      .map((q) => `${q.termo} (${q.frequencia}x — ${q.dicaFabrica})`)
      .join('; ');
    const objecoesList = sentiment.objecoesParaQuebrar.slice(0, 5).join(', ');
    const elogiosList = sentiment.elogios
      .slice(0, 5)
      .map((e) => `${e.termo} (${e.frequencia}x)`)
      .join(', ');
    const keywords = sentiment.palavrasChaveRecomendadas.slice(0, 6).join(', ');

    const beneficioText = [
      `QUEIXAS E OBJEÇÕES REAIS PARA QUEBRAR: ${queixasList || objecoesList || 'Dúvidas de medida e compatibilidade'}.`,
      `Pontos elogiados pelos compradores no Brasil: ${elogiosList || 'Material e entrega rápida'}.`,
      keywords ? `Palavras-chave reais de busca no Brasil: ${keywords}.` : '',
    ]
      .filter(Boolean)
      .join('\n');

    onSendInsightsToFactory({
      produto: sentiment.termoPesquisado,
      beneficio: beneficioText,
      url: firstListingUrl,
    });
  };

  if (loading) {
    return (
      <section
        aria-label="Análise de Sentimento — Nuvem de Elogios e Queixas"
        data-testid="sentiment-loading-card"
        className="glass-card rounded-2xl p-6"
      >
        <div className="flex items-center gap-3 text-sm text-sky-200">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-sky-400 border-t-transparent" />
          <span>
            Analisando comentários reais no Brasil e gerando a Nuvem de Elogios e Queixas...
          </span>
        </div>
      </section>
    );
  }

  if (errorMsg && !sentiment) {
    return (
      <section
        aria-label="Análise de Sentimento — Nuvem de Elogios e Queixas"
        className="glass-card rounded-2xl border border-rose-500/35 bg-rose-500/10 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-rose-100">
              Nuvem de Elogios e Queixas indisponível no momento
            </h3>
            <p className="mt-1 text-xs text-rose-200/90">{errorMsg}</p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-rose-400/40 bg-slate-900/70 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Tentar novamente
          </button>
        </div>
      </section>
    );
  }

  if (!sentiment) return null;

  const topElogios = sentiment.elogios.slice(0, 6);
  const topQueixas = sentiment.queixas.slice(0, 6);
  const maxBarFreq = Math.max(
    ...topElogios.map((e) => e.frequencia),
    ...topQueixas.map((q) => q.frequencia),
    1
  );

  return (
    <section
      aria-label="Análise de Sentimento — Nuvem de Elogios e Queixas"
      data-testid="sentiment-cloud-section"
      className="glass-card rounded-2xl p-6"
    >
      {/* Cabeçalho com metadados limpos e ação direta para Fábrica */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#334155]/70 pb-5">
        <div>
          <h3 className="font-display text-lg font-bold tracking-tight text-slate-50">
            Nuvem de Elogios e Queixas
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <DataOriginBadge
              origin={
                sentiment.origemDados ??
                inferSourcesDataOrigin(sentiment.fontesComentarios)
              }
            />
            <span className="font-tabular font-medium text-slate-200">
              {sentiment.totalComentariosAnalisados} avaliações reais analisadas
            </span>
            <span aria-hidden="true">·</span>
            <span>Mercado brasileiro (.com.br)</span>
            {sentiment.fontesComentarios.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{sentiment.fontesComentarios.join(' + ')}</span>
              </>
            )}
          </div>
          <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-slate-300">
            {sentiment.resumoExecutivo}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#334155] bg-slate-900/75 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Atualizar Comentários
          </button>
          {onSendInsightsToFactory && (
            <button
              type="button"
              onClick={handleSendToFactory}
              data-testid="sentiment-send-factory-btn"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 focus-visible:outline-2 focus-visible:outline-sky-300"
            >
              Enviar Queixas para Fábrica
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          )}
        </div>
      </div>

      {/* Termômetro de Sentimento Geral */}
      <div className="mt-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-tabular inline-flex items-center gap-1.5 font-semibold text-emerald-300">
              <ThumbsUp className="h-3.5 w-3.5" />
              Positivos: {sentiment.positivasPct}%
            </span>
            <span className="font-tabular font-medium text-slate-300">
              Neutros: {sentiment.neutrasPct}%
            </span>
            <span className="font-tabular inline-flex items-center gap-1.5 font-semibold text-rose-300">
              <ThumbsDown className="h-3.5 w-3.5" />
              Queixas: {sentiment.negativasPct}%
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Filtrar termos da nuvem"
            className="inline-flex items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/80 p-1"
          >
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'elogio', label: 'Somente Elogios' },
                { id: 'queixa', label: 'Somente Queixas' },
              ] as const
            ).map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(opt.id)}
                  className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition ${
                    active
                      ? 'bg-slate-700/80 text-slate-50 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-800"
          role="img"
          aria-label={`Sentimento: ${sentiment.positivasPct}% positivos, ${sentiment.neutrasPct}% neutros, ${sentiment.negativasPct}% queixas`}
        >
          <div
            className="h-full bg-emerald-500 transition-all"
            style={{ width: `${sentiment.positivasPct}%` }}
          />
          <div
            className="h-full bg-slate-500 transition-all"
            style={{ width: `${sentiment.neutrasPct}%` }}
          />
          <div
            className="h-full bg-rose-500 transition-all"
            style={{ width: `${sentiment.negativasPct}%` }}
          />
        </div>
      </div>

      {/* Grid: Nuvem Ponderada + Comparativo de Frequência */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Nuvem Interativa */}
        <div className="lg:col-span-7">
          <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-200">
              Mapa de Termos por Frequência (clique para ler o comentário real)
            </span>
            <span>Verde = Elogio · Vermelho = Queixa</span>
          </div>

          {cloudTerms.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Nenhum termo encontrado neste filtro.
            </div>
          ) : (
            <div
              data-testid="sentiment-word-cloud"
              className="flex flex-wrap items-baseline gap-x-4 gap-y-3 py-3"
            >
              {cloudTerms.map((term) => {
                const ratio = term.frequencia / maxFrequency;
                const fontSizePx = Math.round(13 + ratio * 12);
                const key = `${term.tipo}:${term.termo}`;
                const isSelected =
                  activeTerm &&
                  activeTerm.tipo === term.tipo &&
                  activeTerm.termo === term.termo;
                const isElogio = term.tipo === 'elogio';

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedTermKey(key)}
                    style={{ fontSize: `${fontSizePx}px` }}
                    className={`group inline-flex min-h-[36px] items-baseline gap-1.5 rounded-lg px-2 py-1 text-left font-semibold leading-snug transition focus-visible:outline-2 focus-visible:outline-sky-400 ${
                      isSelected
                        ? isElogio
                          ? 'bg-emerald-500/20 text-emerald-200 underline decoration-emerald-400 underline-offset-4'
                          : 'bg-rose-500/20 text-rose-200 underline decoration-rose-400 underline-offset-4'
                        : isElogio
                          ? 'text-emerald-300/90 hover:bg-emerald-500/10 hover:text-emerald-200'
                          : 'text-rose-300/90 hover:bg-rose-500/10 hover:text-rose-200'
                    }`}
                  >
                    <span>{term.termo}</span>
                    <span className="font-tabular text-[11px] font-normal text-slate-400">
                      {term.frequencia}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Gráfico Horizontal de Barras (Elogios x Queixas) */}
        <div className="lg:col-span-5 lg:border-l lg:border-[#334155]/60 lg:pl-7">
          <div className="mb-3 text-xs font-semibold text-slate-200">
            Principais Drivers de Compra vs. Atritos
          </div>

          <div className="space-y-4">
            {topElogios.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-medium text-emerald-300">
                  Top Elogios dos Clientes
                </div>
                {topElogios.map((item) => {
                  const pct = Math.max(8, Math.round((item.frequencia / maxBarFreq) * 100));
                  const key = `${item.tipo}:${item.termo}`;
                  const isSelected =
                    activeTerm?.tipo === item.tipo && activeTerm?.termo === item.termo;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedTermKey(key)}
                      className={`block w-full rounded-lg px-1.5 py-1 text-left transition ${
                        isSelected ? 'bg-slate-800/70' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate text-slate-200">{item.termo}</span>
                        <span className="font-tabular shrink-0 font-semibold text-emerald-300">
                          +{item.frequencia}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-emerald-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {topQueixas.length > 0 && (
              <div className="space-y-2 border-t border-[#334155]/60 pt-3">
                <div className="text-[11px] font-medium text-rose-300">
                  Top Queixas &amp; Objeções Recorrentes
                </div>
                {topQueixas.map((item) => {
                  const pct = Math.max(8, Math.round((item.frequencia / maxBarFreq) * 100));
                  const key = `${item.tipo}:${item.termo}`;
                  const isSelected =
                    activeTerm?.tipo === item.tipo && activeTerm?.termo === item.termo;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedTermKey(key)}
                      className={`block w-full rounded-lg px-1.5 py-1 text-left transition ${
                        isSelected ? 'bg-slate-800/70' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate text-slate-200">{item.termo}</span>
                        <span className="font-tabular shrink-0 font-semibold text-rose-300">
                          -{item.frequencia}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-rose-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Evidência de Comentário Real e Aplicação Prática */}
      {activeTerm && (
        <div
          data-testid="sentiment-active-detail"
          className="mt-6 border-t border-[#334155]/70 pt-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <MessageSquareQuote className="h-4 w-4 text-sky-300" />
                <span
                  className={`font-semibold ${
                    activeTerm.tipo === 'elogio'
                      ? 'text-emerald-300'
                      : 'text-rose-300'
                  }`}
                >
                  {activeTerm.tipo === 'elogio' ? 'Elogio recorrente' : 'Queixa recorrente'}
                </span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="font-semibold text-slate-100">
                  {activeTerm.termo}
                </span>
                <span aria-hidden="true" className="text-slate-500">
                  ·
                </span>
                <span className="font-tabular text-slate-400">
                  {activeTerm.frequencia} menções na amostra
                </span>
              </div>
              <p className="text-sm italic text-slate-300">
                &ldquo;{activeTerm.exemploComentario}&rdquo;
              </p>
              <p className="text-xs text-sky-200">
                <strong className="font-semibold">Ação na Fábrica de Anúncios:</strong>{' '}
                {activeTerm.dicaFabrica}
              </p>
            </div>

            {(sentiment.palavrasChaveRecomendadas.length > 0 ||
              sentiment.objecoesParaQuebrar.length > 0) && (
              <div className="w-full space-y-1.5 text-xs text-slate-400 lg:w-80">
                {sentiment.palavrasChaveRecomendadas.length > 0 && (
                  <div>
                    <span className="font-semibold text-slate-200">
                      Vocabulário dos compradores:{' '}
                    </span>
                    <span>{sentiment.palavrasChaveRecomendadas.join(' · ')}</span>
                  </div>
                )}
                {sentiment.objecoesParaQuebrar.length > 0 && (
                  <div>
                    <span className="font-semibold text-slate-200">
                      Objeções a quebrar:{' '}
                    </span>
                    <span>{sentiment.objecoesParaQuebrar.join(' · ')}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
