import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  ImageOff,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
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
      ? { valueText: 'text-rose-400', statusLabel: 'Crítico', statusCls: 'text-rose-300' }
      : metric.status === 'atencao'
        ? { valueText: 'text-amber-300', statusLabel: 'Atenção', statusCls: 'text-amber-300' }
        : metric.status === 'sem_dados'
          ? { valueText: 'text-slate-300', statusLabel: 'Sem dados', statusCls: 'text-slate-400' }
          : { valueText: 'text-emerald-300', statusLabel: 'Nominal', statusCls: 'text-emerald-400' };

  return (
    <div className="py-2 md:px-4 first:md:pl-0 last:md:pr-0">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {metric.label}
        </span>
        <span className="font-tabular text-[11px] text-slate-500">
          Limite ≤ {metric.limiteVerdePct.toFixed(1)}%
        </span>
      </div>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className={`font-tabular text-xl font-bold ${tone.valueText}`}>
          {metric.ratePct.toFixed(2)}%
        </span>
        <span className="font-tabular text-xs text-slate-400">
          {metric.value} ocorr.{metric.salesBase > 0 ? ` / ${metric.salesBase}` : ''}
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-snug text-slate-400">
        {metric.faltamParaAlertaVerde === null ? (
          'Sem vendas suficientes na janela.'
        ) : metric.emAlertaVerde ? (
          <strong className="text-rose-300">
            Limite da reputação verde ultrapassado.
          </strong>
        ) : (
          <>
            Faltam{' '}
            <strong className="font-tabular text-slate-200">
              {metric.faltamParaAlertaVerde} ocorrência
              {metric.faltamParaAlertaVerde === 1 ? '' : 's'}
            </strong>{' '}
            para sair do verde.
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
        dot: 'bg-rose-400',
        labelText: 'text-rose-300',
        impact: 'text-rose-300',
        label: 'Estancar Prejuízo',
      };
    case 'evitar_ruptura':
      return {
        dot: 'bg-orange-400',
        labelText: 'text-orange-300',
        impact: 'text-orange-300',
        label: 'Evitar Ruptura (< 7d)',
      };
    case 'oportunidade_lucro':
      return {
        dot: 'bg-emerald-400',
        labelText: 'text-emerald-300',
        impact: 'text-emerald-300',
        label: 'Promoção Válida',
      };
    default:
      return {
        dot: 'bg-cyan-400',
        labelText: 'text-cyan-300',
        impact: 'text-cyan-300',
        label: 'Atenção Pós-Venda',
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
  const [showAllActions, setShowAllActions] = useState(false);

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

  const visibleActions = useMemo(
    () => (showAllActions ? filteredActions : filteredActions.slice(0, 5)),
    [filteredActions, showAllActions]
  );

  if (!hasConnectedOAuth) {
    return null;
  }

  return (
    <div className="space-y-5">
      {/* 1) Card de Saúde da Reputação & Termômetro */}
      <section
        aria-label="Saúde da Reputação e Termômetro Mercado Livre"
        data-testid="exec-reputacao-saude-card"
        className="glass-card rounded-2xl border border-white/[0.08] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] pb-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <h2 className="font-display text-sm font-bold text-slate-100">
                Saúde da Reputação & Termômetro
              </h2>
            </div>
            <span className="hidden text-slate-600 sm:inline" aria-hidden="true">·</span>
            <span className="text-xs text-slate-400">
              {primaryAccount
                ? `${primaryAccount.nomeConta} · ${(primaryRep?.transactionsCompleted || 0).toLocaleString('pt-BR')} vendas`
                : 'Termômetro oficial e reclamações abertas'}
              {primaryRep?.powerSellerStatus
                ? ` · ${POWER_SELLER_LABELS[primaryRep.powerSellerStatus.toLowerCase()] || primaryRep.powerSellerStatus}`
                : ''}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1" aria-label="Nível do Termômetro">
              {THERMOMETER_BARS.map((bar) => {
                const isActive = primaryRep?.levelId === bar.id;
                return (
                  <div
                    key={bar.id}
                    title={bar.label}
                    className={`h-2.5 w-6 rounded-sm transition ${bar.color} ${
                      isActive ? 'scale-y-125 ring-1 ring-white/90' : 'opacity-25'
                    }`}
                  />
                );
              })}
              {primaryRep?.levelLabel && (
                <span className="ml-1.5 text-xs font-semibold text-slate-200">
                  {primaryRep.levelLabel}
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={repLoading || actionLoading}
              onClick={() => void fetchBoth(true)}
              aria-label="Atualizar reputação e ações"
              title="Atualizar leitura oficial"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-200 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${repLoading || actionLoading ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {repError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
            <span>{repError}</span>
          </div>
        )}

        {repData?.avisosPermissao && repData.avisosPermissao.length > 0 && (
          <div className="mt-3 space-y-1 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
            {repData.avisosPermissao.map((msg, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>{msg}</span>
              </div>
            ))}
          </div>
        )}

        {repLoading && !repData ? (
          <div className="mt-4 flex h-20 items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
            Consultando termômetro oficial e reclamações abertas...
          </div>
        ) : (
          <div className="mt-3.5 space-y-3.5">
            {primaryRep && (
              <div className="grid gap-3 divide-y divide-white/[0.06] md:grid-cols-3 md:divide-x md:divide-y-0">
                <MetricMarginCard metric={primaryRep.metrics.claims} />
                <MetricMarginCard metric={primaryRep.metrics.delayed_handling_time} />
                <MetricMarginCard metric={primaryRep.metrics.cancellations} />
              </div>
            )}

            <div className="border-t border-white/[0.07] pt-3">
              {openClaims.length === 0 ? (
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="inline-flex items-center gap-2 text-emerald-300/90">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    Nenhuma reclamação ou mediação aberta no momento.
                  </span>
                  {primaryRep?.menorMargem && !primaryRep.menorMargem.emAlertaVerde && (
                    <span className="hidden text-[11px] text-slate-400 sm:inline">
                      Menor margem:{' '}
                      <strong className="text-slate-200">{primaryRep.menorMargem.label}</strong> (
                      <strong className="font-tabular text-slate-200">
                        {primaryRep.menorMargem.faltamParaAlertaVerde}
                      </strong>{' '}
                      para sair do verde)
                    </span>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                      Reclamações & Mediações Abertas ({openClaims.length})
                    </span>
                    {(repData?.resumo.skusComConcentracao || 0) > 0 && (
                      <span className="text-[11px] font-semibold text-rose-300">
                        {repData?.resumo.skusComConcentracao} SKU(s) com concentração
                      </span>
                    )}
                  </div>
                  <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                    {openClaims.map((cl) => {
                      const skuKey = (cl.sku || cl.itemId).trim().toLowerCase();
                      const conc = skuAlertMap.get(skuKey);
                      const linkUrl = safeExternalUrl(cl.url);
                      return (
                        <div
                          key={`${cl.contaId || 'c'}-${cl.claimId}`}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-slate-950/50 p-2.5"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <SafeProductThumb
                              src={cl.thumbnail}
                              alt={cl.titulo}
                              sizeClass="h-10 w-10"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate text-xs font-semibold text-slate-100">
                                  {cl.titulo}
                                </span>
                                {conc && (
                                  <span className="text-[10px] font-semibold text-rose-300">
                                    · {conc.totalReclamacoes}x neste SKU
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-[11px] text-slate-400">
                                #{cl.claimId}
                                {cl.stage ? ` · ${cl.stage}` : cl.tipo ? ` · ${cl.tipo}` : ''}
                                {cl.sku ? ` · SKU ${cl.sku}` : cl.itemId ? ` · ${cl.itemId}` : ''}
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
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-cyan-300 transition hover:border-cyan-400/50"
                            >
                              Ver no ML
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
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
        className="glass-card rounded-2xl border border-white/[0.08] p-5"
      >
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Target className="h-4 w-4 text-emerald-400" />
              <h2 className="font-display text-sm font-bold text-slate-100">
                O Que Fazer Hoje
              </h2>
              {actionData && (
                <span className="font-tabular text-xs text-slate-400">
                  · {actionData.resumo.totalAcoes} prioridades · Impacto estimado:{' '}
                  <strong className="text-emerald-300">
                    {formatBrl(actionData.resumo.impactoTotalFinanceiroRs)}
                  </strong>
                </span>
              )}
            </div>
          </div>

          {actionData?.metaLucro && actionData.metaLucro.valor > 0 && (
            <span className="font-tabular text-[11px] font-medium text-emerald-300">
              Meta de Lucro:{' '}
              {actionData.metaLucro.tipo === 'pct'
                ? `${actionData.metaLucro.valor}%`
                : formatBrl(actionData.metaLucro.valor)}
            </span>
          )}
        </div>

        {/* Filtros Rápidos em barra segmentada limpa */}
        <div className="mb-3.5 flex flex-wrap items-center gap-1 border-b border-white/[0.07] pb-2.5">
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
                onClick={() => {
                  setActionFilter(f.key);
                  setShowAllActions(false);
                }}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-100'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`font-tabular text-[11px] ${
                    active ? 'text-slate-900/80' : 'text-slate-500'
                  }`}
                >
                  {f.count}
                </span>
              </button>
            );
          })}
        </div>

        {actionError && (
          <div className="mb-3 flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-300" />
            <span>{actionError}</span>
          </div>
        )}

        {actionData?.avisosPermissao && actionData.avisosPermissao.length > 0 && (
          <div className="mb-3 space-y-1 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
            {actionData.avisosPermissao.map((msg, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>{msg}</span>
              </div>
            ))}
          </div>
        )}

        {actionLoading && !actionData ? (
          <div className="flex h-24 items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
            Priorizando ações reais por impacto financeiro...
          </div>
        ) : filteredActions.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-400">
            <Sparkles className="h-4 w-4 text-emerald-400" />
            Nenhuma ação pendente nesta categoria com os dados reais atuais.
          </div>
        ) : (
          <div className="space-y-2">
            <div className="divide-y divide-white/[0.06]">
              {visibleActions.map((item) => {
                const style = getCategoryStyle(item.categoria);
                const target = getTargetModuleForAction(item);
                const linkUrl = safeExternalUrl(item.url);

                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 py-3 first:pt-1 last:pb-1 md:flex-row md:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <SafeProductThumb
                        src={item.thumbnail}
                        alt={item.titulo}
                        sizeClass="h-12 w-12"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                          <span className={`inline-flex items-center gap-1.5 font-semibold ${style.labelText}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
                            {style.label}
                          </span>
                          {item.sku && (
                            <span className="font-mono text-slate-400">
                              · SKU {item.sku}
                            </span>
                          )}
                          {item.itemId && (
                            <span className="font-mono text-slate-500">
                              · {item.itemId}
                            </span>
                          )}
                        </div>

                        <h3 className="truncate text-xs font-bold text-slate-100">
                          {item.titulo}
                        </h3>

                        <p className="text-[11px] leading-snug text-slate-300">
                          {item.resumoAcao}
                        </p>

                        <p className="text-[11px] font-medium text-cyan-300/90">
                          {item.acaoRecomendada}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-row items-center justify-between gap-3 md:flex-col md:items-end">
                      <div className="text-left md:text-right">
                        <span className="block text-[10px] uppercase tracking-wider text-slate-500">
                          Impacto
                        </span>
                        <span className={`font-tabular text-sm font-bold ${style.impact}`}>
                          {formatBrl(item.impactoFinanceiroRs)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {linkUrl && (
                          <a
                            href={linkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 text-[11px] font-medium text-slate-300 transition hover:border-white/25 hover:text-white"
                          >
                            ML
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {onNavigateModule && (
                          <button
                            type="button"
                            onClick={() => onNavigateModule(target.moduleId)}
                            className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-500/90 px-2.5 text-[11px] font-semibold text-slate-950 transition hover:bg-emerald-400"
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

            {filteredActions.length > 5 && (
              <div className="border-t border-white/[0.06] pt-2.5 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllActions((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200"
                >
                  {showAllActions
                    ? 'Mostrar apenas top 5 prioridades'
                    : `Ver todas as ${filteredActions.length} prioridades`}
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
