import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  ExternalLink,
  ImageOff,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  Target,
  TrendingDown,
} from 'lucide-react';
import {
  formatBrl,
  safeFetchJson,
  type ClaimSkuConcentrationEntry,
  type DailyActionCategory,
  type DailyActionQueueItem,
  type MlReputationMetricSafety,
  type MlReputationSafetyResult,
  type ModuleId,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';

interface OpenClaimViewRow {
  claimId: string;
  resource: string;
  resourceId: string;
  orderId: string;
  itemId: string;
  titulo: string;
  sku: string;
  thumbnail: string;
  url: string;
  precoItem: number;
  tipo: string;
  status: string;
  stage: string;
  reasonId: string;
  dateCreated: string;
  contaId?: string;
  nomeConta?: string;
}

interface ReputationAccountRow {
  contaId: string;
  nomeConta: string;
  sellerId: string;
  nickname?: string;
  permalink?: string;
  reputacao: MlReputationSafetyResult | null;
  reclamacoesAbertas: OpenClaimViewRow[];
  totalReclamacoesAbertas: number;
  concentracaoPorSku: ClaimSkuConcentrationEntry[];
  skusComConcentracao?: ClaimSkuConcentrationEntry[];
  permissoes?: {
    reputacaoOk: boolean;
    reclamacoesOk: boolean;
    reputacaoStatusHttp?: number | null;
    reclamacoesStatusHttp?: number | null;
    mensagem?: string;
  };
  avisos: string[];
}

interface ReputationHealthApiResponse {
  ok: boolean;
  hasConnectedOAuth: boolean;
  atualizadoEmBr?: string;
  cacheHit?: boolean;
  contas: ReputationAccountRow[];
  reclamacoesAbertas: OpenClaimViewRow[];
  concentracaoPorSku: ClaimSkuConcentrationEntry[];
  skusComConcentracao?: ClaimSkuConcentrationEntry[];
  avisosPermissao: string[];
  resumo: {
    totalContas: number;
    totalReclamacoesAbertas: number;
    skusComConcentracao: number;
    contasEmAlerta: number;
    contasComPermissaoNegada: number;
  };
  message?: string;
}

interface DailyActionApiResponse {
  ok: boolean;
  hasConnectedOAuth: boolean;
  atualizadoEmBr?: string;
  cacheHit?: boolean;
  periodoReferencia?: string;
  metaLucro?: { tipo: 'pct' | 'brl'; valor: number } | null;
  avisosPermissao: string[];
  categorias: {
    estancar_prejuizo: DailyActionQueueItem[];
    evitar_ruptura: DailyActionQueueItem[];
    oportunidade_lucro: DailyActionQueueItem[];
    atencao_pos_venda: DailyActionQueueItem[];
  };
  filaPriorizada: DailyActionQueueItem[];
  resumo: {
    totalAcoes: number;
    estancarPrejuizoCount: number;
    evitarRupturaCount: number;
    oportunidadeLucroCount: number;
    atencaoPosVendaCount: number;
    impactoTotalFinanceiroRs: number;
  };
  message?: string;
}

interface ReputationAndActionCenterProps {
  authToken?: string;
  selectedAccountId?: string;
  hasConnectedOAuth?: boolean;
  refreshSignal?: number;
  onNavigateModule?: (moduleId: ModuleId) => void;
}

type ActionFilterKey = 'todos' | DailyActionCategory;

const THERMOMETER_BARS: Array<{ id: string; color: string; label: string }> = [
  { id: '1_red', color: 'bg-rose-500', label: 'Vermelho' },
  { id: '2_orange', color: 'bg-orange-500', label: 'Laranja' },
  { id: '3_yellow', color: 'bg-amber-400', label: 'Amarelo' },
  { id: '4_light_green', color: 'bg-lime-400', label: 'Verde Claro' },
  { id: '5_green', color: 'bg-emerald-500', label: 'Verde' },
];

const POWER_SELLER_LABELS: Record<string, string> = {
  platinum: 'MercadoLíder Platinum',
  gold: 'MercadoLíder Gold',
  silver: 'MercadoLíder Silver',
};

function safeExternalUrl(raw?: string): string {
  const clean = String(raw || '').trim();
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) return clean;
  return '';
}

function SafeProductThumb({
  src,
  alt,
  sizeClass = 'h-12 w-12',
}: {
  src?: string;
  alt: string;
  sizeClass?: string;
}) {
  const [failed, setFailed] = useState(false);
  const safeSrc = safeExternalUrl(src);
  if (!safeSrc || failed) {
    return (
      <div
        className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-xl border border-[#334155] bg-slate-900/90 text-slate-500`}
        aria-hidden="true"
      >
        <ImageOff className="h-4 w-4" />
      </div>
    );
  }
  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} shrink-0 rounded-xl border border-[#334155] bg-white/95 object-contain p-0.5`}
    />
  );
}

function MetricMarginCard({ metric }: { metric: MlReputationMetricSafety }) {
  const tone =
    metric.status === 'critico'
      ? {
          border: 'border-rose-500/40',
          bg: 'bg-rose-500/10',
          valueText: 'text-rose-300',
          badge: 'text-rose-200 bg-rose-500/20',
        }
      : metric.status === 'atencao'
        ? {
            border: 'border-amber-500/40',
            bg: 'bg-amber-500/10',
            valueText: 'text-amber-300',
            badge: 'text-amber-200 bg-amber-500/20',
          }
        : metric.status === 'sem_dados'
          ? {
              border: 'border-[#334155]',
              bg: 'bg-slate-900/50',
              valueText: 'text-slate-300',
              badge: 'text-slate-300 bg-slate-700/60',
            }
          : {
              border: 'border-emerald-500/35',
              bg: 'bg-emerald-500/10',
              valueText: 'text-emerald-300',
              badge: 'text-emerald-200 bg-emerald-500/20',
            };

  return (
    <div className={`rounded-xl border ${tone.border} ${tone.bg} p-3.5`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-300">
          {metric.label}
        </span>
        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${tone.badge}`}>
          Limite ≤ {metric.limiteVerdePct.toFixed(1)}%
        </span>
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className={`font-tabular text-2xl font-bold ${tone.valueText}`}>
          {metric.ratePct.toFixed(2)}%
        </span>
        <span className="font-tabular text-xs text-slate-400">
          {metric.value} ocorr.{metric.salesBase > 0 ? ` / ${metric.salesBase}` : ''}
        </span>
      </div>
      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
        {metric.faltamParaAlertaVerde === null ? (
          'Sem vendas na janela para calcular margem de segurança.'
        ) : metric.emAlertaVerde ? (
          <strong className="text-rose-300">
            Em alerta: limite da reputação verde ultrapassado.
          </strong>
        ) : (
          <>
            Faltam{' '}
            <strong className="font-tabular text-white">
              {metric.faltamParaAlertaVerde} ocorrência
              {metric.faltamParaAlertaVerde === 1 ? '' : 's'}
            </strong>{' '}
            para sair do verde
            {metric.period ? ` (${metric.period})` : ''}.
          </>
        )}
      </p>
    </div>
  );
}

function getCategoryStyle(categoria: DailyActionCategory) {
  switch (categoria) {
    case 'estancar_prejuizo':
      return {
        badge: 'border-rose-500/40 bg-rose-500/15 text-rose-200',
        impact: 'text-rose-300',
        label: 'Estancar Prejuízo',
        icon: TrendingDown,
      };
    case 'evitar_ruptura':
      return {
        badge: 'border-orange-500/40 bg-orange-500/15 text-orange-200',
        impact: 'text-orange-300',
        label: 'Evitar Ruptura (< 7d)',
        icon: Boxes,
      };
    case 'oportunidade_lucro':
      return {
        badge: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
        impact: 'text-emerald-300',
        label: 'Promoção Válida',
        icon: Tag,
      };
    default:
      return {
        badge: 'border-sky-500/40 bg-sky-500/15 text-sky-200',
        impact: 'text-sky-300',
        label: 'Atenção Pós-Venda',
        icon: ShieldAlert,
      };
  }
}

function getTargetModuleForAction(item: DailyActionQueueItem): {
  moduleId: ModuleId;
  label: string;
} {
  switch (item.subtipo) {
    case 'ads_prejuizo':
      return { moduleId: 'ads', label: 'Abrir Ads' };
    case 'ruptura_estoque':
      return { moduleId: 'estoque_lucro', label: 'Ver Estoque' };
    case 'sem_custo_com_venda':
      return { moduleId: 'mapeamento_estoque', label: 'Mapear SKU' };
    case 'promocao_prejuizo':
    case 'promocao_elegivel':
      return { moduleId: 'gestao', label: 'Ver Promoções' };
    default:
      return { moduleId: 'gestao', label: 'Ver Anúncio' };
  }
}

export function ReputationAndActionCenter({
  authToken = '',
  selectedAccountId = 'all',
  hasConnectedOAuth = false,
  refreshSignal = 0,
  onNavigateModule,
}: ReputationAndActionCenterProps) {
  const [repData, setRepData] = useState<ReputationHealthApiResponse | null>(null);
  const [repLoading, setRepLoading] = useState(false);
  const [repError, setRepError] = useState('');

  const [actionData, setActionData] = useState<DailyActionApiResponse | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionFilter, setActionFilter] = useState<ActionFilterKey>('todos');

  const fetchBoth = useCallback(
    async (force = false) => {
      if (!authToken || !hasConnectedOAuth) {
        setRepData(null);
        setActionData(null);
        setRepError('');
        setActionError('');
        return;
      }

      const params = new URLSearchParams();
      if (selectedAccountId && selectedAccountId !== 'all') {
        params.set('contaId', selectedAccountId);
      }
      if (force) {
        params.set('force', 'true');
      }
      const qs = params.toString() ? `?${params.toString()}` : '';
      const headers = {
        Authorization: `Bearer ${authToken}`,
        'Accept-Language': 'pt-BR,pt;q=0.9',
      };

      setRepLoading(true);
      setActionLoading(true);
      setRepError('');
      setActionError('');

      const [repRes, actionRes] = await Promise.all([
        safeFetchJson<ReputationHealthApiResponse>(`/api/ml/reputacao-saude${qs}`, {
          method: 'GET',
          headers,
        }).catch((err) => ({
          ok: false,
          status: 0,
          data: null as ReputationHealthApiResponse | null,
          error: err instanceof Error ? err.message : 'Erro de rede',
        })),
        safeFetchJson<DailyActionApiResponse>(`/api/ml/acao-diaria${qs}`, {
          method: 'GET',
          headers,
        }).catch((err) => ({
          ok: false,
          status: 0,
          data: null as DailyActionApiResponse | null,
          error: err instanceof Error ? err.message : 'Erro de rede',
        })),
      ]);

      if (repRes.ok && repRes.data?.ok) {
        setRepData(repRes.data);
      } else {
        const tag = repRes.status > 0 ? `HTTP ${repRes.status}: ` : '';
        setRepError(
          `${tag}${repRes.error || 'Falha ao consultar reputação e reclamações no Mercado Livre.'}`
        );
      }

      if (actionRes.ok && actionRes.data?.ok) {
        setActionData(actionRes.data);
      } else {
        const tag = actionRes.status > 0 ? `HTTP ${actionRes.status}: ` : '';
        setActionError(
          `${tag}${actionRes.error || 'Falha ao montar fila O Que Fazer Hoje.'}`
        );
      }

      setRepLoading(false);
      setActionLoading(false);
    },
    [authToken, hasConnectedOAuth, selectedAccountId]
  );

  useEffect(() => {
    void fetchBoth(refreshSignal > 0);
  }, [fetchBoth, refreshSignal]);

  const primaryAccount = repData?.contas?.[0] || null;
  const primaryRep = primaryAccount?.reputacao || null;
  const openClaims = repData?.reclamacoesAbertas || [];
  const skuAlertMap = useMemo(() => {
    const map = new Map<string, ClaimSkuConcentrationEntry>();
    for (const row of repData?.concentracaoPorSku || []) {
      if (row.concentrado) {
        map.set(row.sku.trim().toLowerCase(), row);
      }
    }
    return map;
  }, [repData?.concentracaoPorSku]);

  const filteredActions = useMemo(() => {
    if (!actionData) return [];
    if (actionFilter === 'todos') return actionData.filaPriorizada;
    return actionData.categorias[actionFilter] || [];
  }, [actionData, actionFilter]);

  if (!hasConnectedOAuth) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* 1) Card de Saúde da Reputação & Termômetro */}
      <section
        aria-label="Saúde da Reputação e Termômetro Mercado Livre"
        data-testid="exec-reputacao-saude-card"
        className="glass-card rounded-2xl border border-[#334155] p-5"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <h2 className="font-display text-base font-bold text-slate-100">
                Saúde da Reputação & Termômetro
              </h2>
              <DataOriginBadge
                origin="leitura_direta"
                detail="/users + /post-purchase/v1/claims"
              />
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {primaryAccount
                ? `${primaryAccount.nomeConta} · ${primaryRep?.transactionsCompleted || 0} vendas concluídas`
                : 'Leitura direta do termômetro oficial e reclamações abertas no Mercado Livre.'}
              {repData?.atualizadoEmBr ? ` · Atualizado: ${repData.atualizadoEmBr}` : ''}
            </p>
          </div>

          <button
            type="button"
            disabled={repLoading || actionLoading}
            onClick={() => void fetchBoth(true)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${repLoading || actionLoading ? 'animate-spin' : ''}`}
            />
            Atualizar
          </button>
        </div>

        {repError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
            <span>{repError}</span>
          </div>
        )}

        {repData?.avisosPermissao && repData.avisosPermissao.length > 0 && (
          <div className="mb-4 space-y-1 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            {repData.avisosPermissao.map((msg, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>{msg}</span>
              </div>
            ))}
          </div>
        )}

        {repLoading && !repData ? (
          <div className="flex h-28 items-center justify-center gap-2 rounded-xl border border-[#334155] bg-slate-900/40 text-xs text-slate-300">
            <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
            Consultando termômetro oficial e reclamações abertas...
          </div>
        ) : (
          <div className="space-y-4">
            {/* Nível atual + Barra do Termômetro */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#334155] bg-slate-900/60 p-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-white">
                    {primaryRep?.levelLabel || 'Termômetro indisponível'}
                  </span>
                  {primaryRep?.powerSellerStatus && (
                    <span className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                      {POWER_SELLER_LABELS[primaryRep.powerSellerStatus.toLowerCase()] ||
                        `MercadoLíder (${primaryRep.powerSellerStatus})`}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">
                  {primaryRep?.menorMargem ? (
                    primaryRep.menorMargem.emAlertaVerde ? (
                      <span className="text-rose-300">
                        Atenção: indicador <strong>{primaryRep.menorMargem.label}</strong> ultrapassou o limite verde.
                      </span>
                    ) : (
                      <>
                        Menor margem atual:{' '}
                        <strong className="text-slate-200">
                          {primaryRep.menorMargem.label}
                        </strong>{' '}
                        (faltam{' '}
                        <strong className="font-tabular text-white">
                          {primaryRep.menorMargem.faltamParaAlertaVerde}
                        </strong>{' '}
                        para sair do verde).
                      </>
                    )
                  ) : (
                    'Sem volume suficiente na janela para calcular margem de segurança.'
                  )}
                </p>
              </div>

              <div className="flex items-center gap-1.5" aria-label="Nível do Termômetro">
                {THERMOMETER_BARS.map((bar) => {
                  const isActive = primaryRep?.levelId === bar.id;
                  return (
                    <div
                      key={bar.id}
                      title={bar.label}
                      className={`h-3 w-8 rounded-sm transition ${bar.color} ${
                        isActive
                          ? 'scale-y-125 ring-2 ring-white/90'
                          : 'opacity-30'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* 3 Taxas Oficiais em Tempo Real */}
            {primaryRep && (
              <div className="grid gap-3 md:grid-cols-3">
                <MetricMarginCard metric={primaryRep.metrics.claims} />
                <MetricMarginCard metric={primaryRep.metrics.delayed_handling_time} />
                <MetricMarginCard metric={primaryRep.metrics.cancellations} />
              </div>
            )}

            {/* Reclamações / Mediações Abertas */}
            <div className="rounded-xl border border-[#334155] bg-slate-900/40 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-200">
                  Reclamações & Mediações Abertas ({openClaims.length})
                </h3>
                {(repData?.resumo.skusComConcentracao || 0) > 0 && (
                  <span className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-200">
                    {repData?.resumo.skusComConcentracao} SKU(s) com concentração
                  </span>
                )}
              </div>

              {openClaims.length === 0 ? (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/5 px-3 py-2.5 text-xs text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  Nenhuma reclamação ou mediação aberta no momento.
                </div>
              ) : (
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {openClaims.map((cl) => {
                    const skuKey = (cl.sku || cl.itemId).trim().toLowerCase();
                    const conc = skuAlertMap.get(skuKey);
                    const linkUrl = safeExternalUrl(cl.url);
                    return (
                      <div
                        key={`${cl.contaId || 'c'}-${cl.claimId}`}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#334155] bg-slate-900/80 p-3"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <SafeProductThumb
                            src={cl.thumbnail}
                            alt={cl.titulo}
                            sizeClass="h-11 w-11"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-xs font-semibold text-slate-100">
                                {cl.titulo}
                              </span>
                              {conc && (
                                <span className="rounded-md border border-rose-500/40 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-200">
                                  {conc.totalReclamacoes}x neste SKU
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              Reclamação #{cl.claimId}
                              {cl.stage ? ` · ${cl.stage}` : cl.tipo ? ` · ${cl.tipo}` : ''}
                              {cl.sku ? ` · SKU: ${cl.sku}` : cl.itemId ? ` · ${cl.itemId}` : ''}
                              {cl.nomeConta && selectedAccountId === 'all'
                                ? ` · ${cl.nomeConta}`
                                : ''}
                            </p>
                          </div>
                        </div>

                        {linkUrl && (
                          <a
                            href={linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#334155] bg-slate-800/80 px-2.5 py-1.5 text-[11px] font-semibold text-sky-300 transition hover:border-sky-400/50 hover:text-sky-200"
                          >
                            Ver no ML
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 2) Bloco Central 'O Que Fazer Hoje' */}
      <section
        aria-label="Fila Única O Que Fazer Hoje"
        data-testid="exec-acao-diaria-card"
        className="glass-card rounded-2xl border border-[#334155] p-5"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Target className="h-4 w-4 text-sky-400" />
              <h2 className="font-display text-base font-bold text-slate-100">
                O Que Fazer Hoje
              </h2>
              <DataOriginBadge
                origin="leitura_direta"
                detail="Priorizado por impacto em R$"
              />
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {actionData
                ? `${actionData.resumo.totalAcoes} ação(ões) real(is) mapeada(s) · Impacto financeiro estimado: `
                : 'Cruzamento real de anúncios, pedidos 30d, promoções, Ads, reclamações e custos do UpSeller.'}
              {actionData && (
                <strong className="font-tabular text-slate-100">
                  {formatBrl(actionData.resumo.impactoTotalFinanceiroRs)}
                </strong>
              )}
            </p>
          </div>

          {actionData?.metaLucro && actionData.metaLucro.valor > 0 && (
            <span className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-200">
              Meta de Lucro:{' '}
              {actionData.metaLucro.tipo === 'pct'
                ? `${actionData.metaLucro.valor}%`
                : formatBrl(actionData.metaLucro.valor)}
            </span>
          )}
        </div>

        {/* Filtros Rápidos */}
        <div className="mb-4 flex flex-wrap gap-2">
          {(
            [
              {
                key: 'todos',
                label: 'Todos',
                count: actionData?.resumo.totalAcoes || 0,
              },
              {
                key: 'estancar_prejuizo',
                label: 'Estancar Prejuízo',
                count: actionData?.resumo.estancarPrejuizoCount || 0,
              },
              {
                key: 'evitar_ruptura',
                label: 'Evitar Ruptura',
                count: actionData?.resumo.evitarRupturaCount || 0,
              },
              {
                key: 'oportunidade_lucro',
                label: 'Promoções Válidas',
                count: actionData?.resumo.oportunidadeLucroCount || 0,
              },
              {
                key: 'atencao_pos_venda',
                label: 'Pós-Venda',
                count: actionData?.resumo.atencaoPosVendaCount || 0,
              },
            ] as Array<{ key: ActionFilterKey; label: string; count: number }>
          ).map((f) => {
            const active = actionFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setActionFilter(f.key)}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-sky-400 bg-sky-500 text-slate-950'
                    : 'border-[#334155] bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`font-tabular rounded-md px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {f.count}
                </span>
              </button>
            );
          })}
        </div>

        {actionError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
            <span>{actionError}</span>
          </div>
        )}

        {actionData?.avisosPermissao && actionData.avisosPermissao.length > 0 && (
          <div className="mb-4 space-y-1 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            {actionData.avisosPermissao.map((msg, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>{msg}</span>
              </div>
            ))}
          </div>
        )}

        {actionLoading && !actionData ? (
          <div className="flex h-32 items-center justify-center gap-2 rounded-xl border border-[#334155] bg-slate-900/40 text-xs text-slate-300">
            <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
            Priorizando ações reais por impacto financeiro...
          </div>
        ) : filteredActions.length === 0 ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#334155] bg-slate-900/30 p-6 text-xs text-slate-300">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            Nenhuma ação pendente nesta categoria com os dados reais atuais.
          </div>
        ) : (
          <div className="max-h-[520px] space-y-2.5 overflow-y-auto pr-1">
            {filteredActions.map((item) => {
              const style = getCategoryStyle(item.categoria);
              const Icon = style.icon;
              const target = getTargetModuleForAction(item);
              const linkUrl = safeExternalUrl(item.url);

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#334155] bg-slate-900/75 p-3.5 transition hover:border-slate-500/80 md:flex-row md:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <SafeProductThumb
                      src={item.thumbnail}
                      alt={item.titulo}
                      sizeClass="h-14 w-14"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${style.badge}`}
                        >
                          <Icon className="h-3 w-3" />
                          {style.label}
                        </span>
                        {item.sku && (
                          <span className="rounded-md border border-[#334155] bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                            {item.sku}
                          </span>
                        )}
                        {item.itemId && (
                          <span className="font-mono text-[10px] text-slate-500">
                            {item.itemId}
                          </span>
                        )}
                      </div>

                      <h3 className="text-xs font-bold leading-snug text-slate-100">
                        {item.titulo}
                      </h3>

                      <p className="text-[11px] leading-relaxed text-slate-300">
                        {item.resumoAcao}
                      </p>

                      <p className="text-[11px] font-medium text-sky-300/95">
                        Ação recomendada: {item.acaoRecomendada}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-row items-center justify-between gap-3 border-t border-[#334155]/70 pt-2.5 md:flex-col md:items-end md:border-t-0 md:pt-0">
                    <div className="text-left md:text-right">
                      <span className="block text-[10px] uppercase tracking-wide text-slate-400">
                        Impacto
                      </span>
                      <span className={`font-tabular text-sm font-bold ${style.impact}`}>
                        {formatBrl(item.impactoFinanceiroRs)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {linkUrl && (
                        <a
                          href={linkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#334155] bg-slate-800/80 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-sky-400/50 hover:text-white"
                        >
                          ML
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {onNavigateModule && (
                        <button
                          type="button"
                          onClick={() => onNavigateModule(target.moduleId)}
                          className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-sky-500/90 px-2.5 py-1 text-[11px] font-semibold text-slate-950 transition hover:bg-sky-400"
                        >
                          {target.label}
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
