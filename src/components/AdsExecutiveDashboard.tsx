import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  ImageOff,
  Loader2,
  Minus,
  PieChart,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  buildAdsHighlightsAndMathConclusions,
  calculateAdsRealRoiBreakdown,
  formatBrl,
} from '../utils/ecommerceLogic';
import type {
  MlAdsCampaignDetail,
  MlAdsCampanhaItemPerformance,
  MlAdsCampanhasResponse,
  MlAdsDailyPoint,
  MlAdsPeriodKey,
  MlAdsRoiRealBreakdown,
} from '../types/mlMetrics';
import { DataOriginBadge } from './DataOriginBadge';

interface AdsExecutiveDashboardProps {
  authToken: string;
  hasConnectedOAuth: boolean;
  campaignsData: MlAdsCampanhasResponse | null;
  campaignsLoading: boolean;
  campaignsError: string;
  campaignsPeriod: MlAdsPeriodKey;
  selectedCampaignFilter: string;
  onChangePeriod: (period: MlAdsPeriodKey) => void;
  onRefresh: () => void;
  onChangeCampaignFilter: (campaignId: string) => void;
}

function ExecThumbnail({
  src,
  alt,
  sizeClass = 'h-11 w-11',
}: {
  src?: string;
  alt: string;
  sizeClass?: string;
}) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <div
        className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-xl border border-[#334155] bg-slate-900/90 text-slate-500`}
        title={alt}
      >
        <ImageOff className="h-4 w-4" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setBroken(true)}
      className={`${sizeClass} shrink-0 rounded-xl border border-[#334155] bg-slate-950 object-cover`}
    />
  );
}

function VariationDeltaBadge({
  deltaPct,
  invertPolarity = false,
  neutral = false,
}: {
  deltaPct: number | null;
  invertPolarity?: boolean;
  neutral?: boolean;
}) {
  if (deltaPct === null || !Number.isFinite(deltaPct)) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
        <Minus className="h-3 w-3" />
        Sem base ant.
      </span>
    );
  }

  const absText = `${deltaPct > 0 ? '+' : ''}${deltaPct.toFixed(1).replace('.', ',')}% vs. ant.`;

  if (deltaPct === 0 || neutral) {
    return (
      <span className="font-tabular inline-flex items-center gap-1 text-[11px] font-semibold text-slate-300">
        {deltaPct > 0 ? (
          <ArrowUpRight className="h-3.5 w-3.5 text-sky-400" />
        ) : deltaPct < 0 ? (
          <ArrowDownRight className="h-3.5 w-3.5 text-amber-300" />
        ) : (
          <Minus className="h-3 w-3 text-slate-400" />
        )}
        {absText}
      </span>
    );
  }

  const isPositiveOutcome = invertPolarity ? deltaPct < 0 : deltaPct > 0;
  return (
    <span
      className={`font-tabular inline-flex items-center gap-1 text-[11px] font-semibold ${
        isPositiveOutcome ? 'text-emerald-400' : 'text-rose-400'
      }`}
    >
      {deltaPct > 0 ? (
        <ArrowUpRight className="h-3.5 w-3.5" />
      ) : (
        <ArrowDownRight className="h-3.5 w-3.5" />
      )}
      {absText}
    </span>
  );
}

function DailySpendRevenueAcosChart({ data }: { data: MlAdsDailyPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex h-[270px] flex-col items-center justify-center rounded-xl border border-dashed border-[#334155] bg-slate-900/40 p-6 text-center">
        <BarChart3 className="h-7 w-7 text-slate-500" />
        <div className="mt-2 text-xs font-semibold text-slate-300">
          Série diária de Product Ads indisponível para este período
        </div>
        <p className="mt-1 max-w-sm text-[11px] text-slate-400">
          A API de Product Ads do Mercado Livre não retornou histórico diário agrupado para a conta selecionada. Os totais consolidados e itens permanecem 100% reais.
        </p>
      </div>
    );
  }

  const width = 760;
  const height = 270;
  const padL = 58;
  const padR = 46;
  const padT = 22;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const maxMoney = Math.max(
    10,
    ...data.map((d) => Math.max(d.receitaAds, d.investido))
  );
  const niceMaxMoney = Math.ceil(maxMoney / 10) * 10;

  const maxAcos = Math.max(
    30,
    ...data.map((d) => (d.acosPct !== null && d.acosPct > 0 ? Math.min(200, d.acosPct) : 0))
  );
  const niceMaxAcos = Math.ceil(maxAcos / 10) * 10;

  const slotW = innerW / Math.max(1, data.length);
  const barW = Math.max(3, Math.min(18, slotW * 0.36));

  const acosPoints = data
    .map((d, idx) => {
      if (d.acosPct === null) return null;
      const x = padL + idx * slotW + slotW / 2;
      const clamped = Math.min(niceMaxAcos, Math.max(0, d.acosPct));
      const y = padT + innerH - (clamped / niceMaxAcos) * innerH;
      return { x, y, idx };
    })
    .filter((pt): pt is { x: number; y: number; idx: number } => pt !== null);

  const acosPath =
    acosPoints.length > 0
      ? acosPoints
          .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
          .join(' ')
      : '';

  const labelStep = Math.max(1, Math.ceil(data.length / 8));
  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-400" />
            Receita Ads (R$)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-400" />
            Investido (R$)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-3.5 bg-sky-400" />
            ACOS (%)
          </span>
        </div>

        {activePoint ? (
          <div className="font-tabular flex flex-wrap items-center gap-2.5 text-[11px] text-slate-200">
            <span className="font-bold text-white">{activePoint.dataBr}</span>
            <span>
              Invest.: <strong className="text-amber-300">{formatBrl(activePoint.investido)}</strong>
            </span>
            <span>
              Rec.: <strong className="text-emerald-400">{formatBrl(activePoint.receitaAds)}</strong>
            </span>
            <span>
              ACOS:{' '}
              <strong className="text-sky-300">
                {activePoint.acosPct !== null ? `${activePoint.acosPct.toFixed(1)}%` : '—'}
              </strong>
            </span>
            <span>
              Vendas: <strong>{activePoint.vendasAds} un.</strong>
            </span>
          </div>
        ) : (
          <span className="text-[11px] text-slate-400">
            Passe o mouse sobre os dias para inspecionar Investido, Receita e ACOS
          </span>
        )}
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[540px]"
          role="img"
          aria-label="Gráfico diário Investimento versus Receita Ads e ACOS percentual"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padT + innerH * (1 - ratio);
            const moneyLabel = Math.round(niceMaxMoney * ratio);
            const acosLabel = Math.round(niceMaxAcos * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#334155"
                  strokeOpacity="0.45"
                  strokeDasharray="3 4"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-tabular"
                >
                  R${moneyLabel}
                </text>
                <text
                  x={width - padR + 8}
                  y={y + 4}
                  textAnchor="start"
                  className="fill-sky-400/80 text-[10px] font-tabular"
                >
                  {acosLabel}%
                </text>
              </g>
            );
          })}

          {data.map((d, idx) => {
            const cx = padL + idx * slotW + slotW / 2;
            const recH = (d.receitaAds / niceMaxMoney) * innerH;
            const invH = (d.investido / niceMaxMoney) * innerH;
            const isHover = hoveredIdx === idx;
            return (
              <g
                key={d.dateKeyBr}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={padL + idx * slotW}
                  y={padT}
                  width={slotW}
                  height={innerH}
                  fill={isHover ? 'rgba(56, 189, 248, 0.08)' : 'transparent'}
                />
                <rect
                  x={cx - barW - 1}
                  y={padT + innerH - recH}
                  width={barW}
                  height={Math.max(1, recH)}
                  rx={2}
                  fill="#10B981"
                  fillOpacity={isHover ? 1 : 0.85}
                />
                <rect
                  x={cx + 1}
                  y={padT + innerH - invH}
                  width={barW}
                  height={Math.max(1, invH)}
                  rx={2}
                  fill="#F59E0B"
                  fillOpacity={isHover ? 1 : 0.9}
                />
                {(idx % labelStep === 0 || idx === data.length - 1) && (
                  <text
                    x={cx}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px] font-tabular"
                  >
                    {d.dataBr}
                  </text>
                )}
              </g>
            );
          })}

          {acosPath && (
            <path
              d={acosPath}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {acosPoints.map((pt) => (
            <circle
              key={pt.idx}
              cx={pt.x}
              cy={pt.y}
              r={hoveredIdx === pt.idx ? 4.5 : 2.5}
              fill="#38BDF8"
              stroke="#0F172A"
              strokeWidth="1.2"
            />
          ))}
        </svg>
      </div>
    </div>
  );
}

function RevenueSplitDonut({ roiReal }: { roiReal: MlAdsRoiRealBreakdown }) {
  const custos = Number((roiReal.custosUpSeller + roiReal.impostos).toFixed(2));
  const tarifas = roiReal.tarifasFreteMl;
  const ads = roiReal.investimentoItensComCusto;
  const lucroPositivo = Math.max(0, roiReal.lucroLiquidoReal);

  const slices = [
    { label: 'Custos (UpSeller + NF)', value: custos, color: '#6366F1', textCls: 'text-indigo-300' },
    { label: 'Tarifas & Frete ML', value: tarifas, color: '#38BDF8', textCls: 'text-sky-300' },
    { label: 'Investimento Ads', value: ads, color: '#F59E0B', textCls: 'text-amber-300' },
    { label: 'Lucro Líquido Real', value: lucroPositivo, color: '#10B981', textCls: 'text-emerald-400' },
  ];

  const totalBase = Math.max(
    0.01,
    slices.reduce((acc, s) => acc + s.value, 0)
  );

  const radius = 56;
  const strokeW = 18;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="relative mx-auto flex h-36 w-36 shrink-0 items-center justify-center sm:mx-0">
        <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90" role="img" aria-label="Para onde foi o faturamento de Ads">
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#1E293B"
            strokeWidth={strokeW}
          />
          {roiReal.receitaAnalisada > 0 &&
            slices.map((s) => {
              if (s.value <= 0) return null;
              const segLen = (s.value / totalBase) * circumference;
              const offset = -cumulative;
              cumulative += segLen;
              return (
                <circle
                  key={s.label}
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={strokeW}
                  strokeDasharray={`${segLen.toFixed(2)} ${circumference.toFixed(2)}`}
                  strokeDashoffset={offset.toFixed(2)}
                />
              );
            })}
        </svg>
        <div className="font-tabular pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-medium text-slate-400">Receita Base</span>
          <span className="text-xs font-bold text-slate-100">
            {formatBrl(roiReal.receitaAnalisada)}
          </span>
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-2 text-xs">
        {slices.map((s) => {
          const pct = roiReal.receitaAnalisada > 0 ? (s.value / totalBase) * 100 : 0;
          return (
            <div key={s.label} className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2 text-slate-300">
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: s.color }}
                />
                <span className="truncate">{s.label}</span>
              </span>
              <span className="font-tabular shrink-0 text-right">
                <strong className={s.textCls}>{formatBrl(s.value)}</strong>{' '}
                <span className="text-[11px] text-slate-400">({pct.toFixed(1)}%)</span>
              </span>
            </div>
          );
        })}

        {roiReal.lucroLiquidoReal < 0 && (
          <div className="font-tabular flex items-center justify-between border-t border-[#334155]/70 pt-1.5 text-xs font-semibold text-rose-400">
            <span>Déficit Líquido no Período</span>
            <span>{formatBrl(roiReal.lucroLiquidoReal)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdsExecutiveDashboard({
  authToken,
  hasConnectedOAuth,
  campaignsData,
  campaignsLoading,
  campaignsError,
  campaignsPeriod,
  selectedCampaignFilter,
  onChangePeriod,
  onRefresh,
  onChangeCampaignFilter,
}: AdsExecutiveDashboardProps) {
  const campanhas: MlAdsCampaignDetail[] = campaignsData?.campanhas || [];
  const allAdsItems: MlAdsCampanhaItemPerformance[] = campaignsData?.adsItems || [];

  const [aiAnalysisLoading, setAiAnalysisLoading] = useState(false);
  const [aiAnalysisModalOpen, setAiAnalysisModalOpen] = useState(false);
  const [aiAnalysisData, setAiAnalysisData] = useState<{
    resumoEstrategico?: string;
    recomendacoesPorItem?: Array<{
      itemId: string;
      titulo: string;
      tipoCampanha: string;
      acao: string;
      nomeCampanhaSugerido: string;
      roasObjetivo: number;
      orcamentoDiarioInicial: number;
      justificativa: string;
    }>;
  } | null>(null);
  const [aiAnalysisError, setAiAnalysisError] = useState('');

  const handleRunAiAnalysis = async () => {
    if (!authToken) {
      setAiAnalysisError('Sessão expirada. Faça login novamente para gerar a análise por IA.');
      return;
    }
    setAiAnalysisLoading(true);
    setAiAnalysisError('');
    try {
      const targetContaId = campaignsData?.campanhas?.[0]?.contaId;
      const resp = await fetch('/api/ml/ads-analise-ia', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          periodo: campaignsPeriod,
          contaId: targetContaId,
          campaignId: selectedCampaignFilter !== 'todas' ? selectedCampaignFilter : undefined,
        }),
      });
      const json = await resp.json().catch(() => null);
      if (!resp.ok || !json?.ok || !json?.analise) {
        setAiAnalysisError(json?.error || 'Falha ao gerar análise estratégica de Ads via IA.');
        return;
      }
      setAiAnalysisData(json.analise);
      setAiAnalysisModalOpen(true);
    } catch {
      setAiAnalysisError('Erro de rede ao consultar gemini-3.5-flash-lite.');
    } finally {
      setAiAnalysisLoading(false);
    }
  };

  const filteredAdsItems = useMemo(
    () =>
      selectedCampaignFilter === 'todas'
        ? allAdsItems
        : allAdsItems.filter(
            (it) =>
              it.campaignId === selectedCampaignFilter ||
              it.campaignName === selectedCampaignFilter
          ),
    [allAdsItems, selectedCampaignFilter]
  );

  const activeCampaignSummary = useMemo(
    () =>
      selectedCampaignFilter !== 'todas'
        ? campanhas.find((c) => c.id === selectedCampaignFilter) || null
        : null,
    [campanhas, selectedCampaignFilter]
  );

  const execComparison = campaignsData?.resumoExecutivo || null;

  // Quando uma campanha específica é selecionada, exibe os números reais da campanha; caso contrário, usa o consolidado comparativo real da conta
  const kpiCards = useMemo(() => {
    const atual = execComparison?.atual;
    const varPct = execComparison?.variacaoPct;
    const isSingleCampaign = Boolean(activeCampaignSummary);

    const inv = activeCampaignSummary
      ? activeCampaignSummary.gasto
      : atual?.investido ?? campaignsData?.totais.gastoTotalAds ?? 0;
    const rec = activeCampaignSummary
      ? activeCampaignSummary.receita_atribuida
      : atual?.receitaAds ?? campaignsData?.totais.receitaAtribuidaAds ?? 0;
    const vendas = activeCampaignSummary
      ? activeCampaignSummary.unidades_ads
      : atual?.vendasAds ?? campaignsData?.totais.vendasAdsTotais ?? 0;
    const cliques = activeCampaignSummary
      ? activeCampaignSummary.cliques
      : atual?.cliques ?? campaignsData?.totais.cliquesTotais ?? 0;
    const impressoes = activeCampaignSummary
      ? activeCampaignSummary.impressoes
      : atual?.impressoes ?? campaignsData?.totais.impressoesTotais ?? 0;
    const fatConta =
      atual?.faturamentoTotalConta ?? campaignsData?.totais.faturamentoTotalConta ?? 0;

    const roas =
      activeCampaignSummary
        ? activeCampaignSummary.roas_real
        : atual?.roas ?? campaignsData?.totais.roasRealGeral ?? null;
    const acos =
      activeCampaignSummary
        ? activeCampaignSummary.acos_real
        : atual?.acos ?? campaignsData?.totais.acosRealGeral ?? null;
    const tacos =
      fatConta > 0 ? Number(((inv / fatConta) * 100).toFixed(2)) : atual?.tacos ?? null;
    const ctr =
      impressoes > 0
        ? Number(((cliques / impressoes) * 100).toFixed(2))
        : activeCampaignSummary?.ctr ?? atual?.ctr ?? null;
    const cvr =
      cliques > 0
        ? Number(((vendas / cliques) * 100).toFixed(2))
        : activeCampaignSummary?.cvr ?? atual?.cvr ?? null;
    const cpc =
      cliques > 0
        ? Number((inv / cliques).toFixed(2))
        : activeCampaignSummary?.cpc ?? atual?.cpc ?? null;
    const cpa = vendas > 0 ? Number((inv / vendas).toFixed(2)) : atual?.cpa ?? null;
    const ticketMedio =
      vendas > 0 ? Number((rec / vendas).toFixed(2)) : atual?.ticketMedioAds ?? null;
    const partAds =
      fatConta > 0
        ? Number(((rec / fatConta) * 100).toFixed(2))
        : atual?.participacaoAdsPct ?? null;

    return [
      {
        key: 'investido',
        label: 'Investido',
        value: formatBrl(inv),
        delta: isSingleCampaign ? null : varPct?.investido ?? null,
        invertPolarity: false,
        neutral: true,
        accent: 'text-amber-300',
        sub: `${impressoes.toLocaleString('pt-BR')} impr.`,
      },
      {
        key: 'receitaAds',
        label: 'Receita Ads',
        value: formatBrl(rec),
        delta: isSingleCampaign ? null : varPct?.receitaAds ?? null,
        invertPolarity: false,
        neutral: false,
        accent: 'text-emerald-400',
        sub: `${cliques.toLocaleString('pt-BR')} cliques`,
      },
      {
        key: 'roas',
        label: 'ROAS',
        value: roas !== null ? `${roas.toFixed(2)}x` : '—',
        delta: isSingleCampaign ? null : varPct?.roas ?? null,
        invertPolarity: false,
        neutral: false,
        accent: 'text-emerald-300',
        sub: 'Receita / Investido',
      },
      {
        key: 'acos',
        label: 'ACOS',
        value: acos !== null ? `${acos.toFixed(1)}%` : '—',
        delta: isSingleCampaign ? null : varPct?.acos ?? null,
        invertPolarity: true,
        neutral: false,
        accent: 'text-sky-300',
        sub: 'Investido / Rec. Ads',
      },
      {
        key: 'tacos',
        label: 'TACOS',
        value: tacos !== null ? `${tacos.toFixed(1)}%` : '—',
        delta: isSingleCampaign ? null : varPct?.tacos ?? null,
        invertPolarity: true,
        neutral: false,
        accent: 'text-slate-100',
        sub: 'Invest. / Fat. Total',
      },
      {
        key: 'vendasAds',
        label: 'Vendas Ads',
        value: `${vendas.toLocaleString('pt-BR')} un.`,
        delta: isSingleCampaign ? null : varPct?.vendasAds ?? null,
        invertPolarity: false,
        neutral: false,
        accent: 'text-emerald-300',
        sub: 'Unidades atribuídas',
      },
      {
        key: 'ctr',
        label: 'CTR',
        value: ctr !== null ? `${ctr.toFixed(2)}%` : '—',
        delta: isSingleCampaign ? null : varPct?.ctr ?? null,
        invertPolarity: false,
        neutral: false,
        accent: 'text-sky-300',
        sub: 'Cliques / Impressões',
      },
      {
        key: 'cvr',
        label: 'CVR',
        value: cvr !== null ? `${cvr.toFixed(2)}%` : '—',
        delta: isSingleCampaign ? null : varPct?.cvr ?? null,
        invertPolarity: false,
        neutral: false,
        accent: 'text-emerald-300',
        sub: 'Vendas / Cliques',
      },
      {
        key: 'cpc',
        label: 'CPC',
        value: cpc !== null ? formatBrl(cpc) : '—',
        delta: isSingleCampaign ? null : varPct?.cpc ?? null,
        invertPolarity: true,
        neutral: false,
        accent: 'text-slate-100',
        sub: 'Custo por clique',
      },
      {
        key: 'cpa',
        label: 'CPA',
        value: cpa !== null ? formatBrl(cpa) : '—',
        delta: isSingleCampaign ? null : varPct?.cpa ?? null,
        invertPolarity: true,
        neutral: false,
        accent: 'text-slate-100',
        sub: 'Custo por venda Ads',
      },
      {
        key: 'ticketMedioAds',
        label: 'Ticket Médio Ads',
        value: ticketMedio !== null ? formatBrl(ticketMedio) : '—',
        delta: isSingleCampaign ? null : varPct?.ticketMedioAds ?? null,
        invertPolarity: false,
        neutral: false,
        accent: 'text-slate-100',
        sub: 'Rec. Ads / Vendas',
      },
      {
        key: 'participacaoAdsPct',
        label: 'Part. Ads no Fat.',
        value: partAds !== null ? `${partAds.toFixed(1)}%` : '—',
        delta: isSingleCampaign ? null : varPct?.participacaoAdsPct ?? null,
        invertPolarity: false,
        neutral: true,
        accent: 'text-sky-300',
        sub: `Total: ${formatBrl(fatConta)}`,
      },
    ];
  }, [activeCampaignSummary, campaignsData, execComparison]);

  const effectiveRoiReal = useMemo(() => {
    if (selectedCampaignFilter === 'todas' && campaignsData?.roiReal) {
      return campaignsData.roiReal;
    }
    return calculateAdsRealRoiBreakdown(
      filteredAdsItems,
      activeCampaignSummary?.gasto
    );
  }, [selectedCampaignFilter, campaignsData?.roiReal, filteredAdsItems, activeCampaignSummary]);

  const insightsSummary = useMemo(
    () =>
      buildAdsHighlightsAndMathConclusions({
        items: filteredAdsItems,
        comparison: selectedCampaignFilter === 'todas' ? execComparison : null,
      }),
    [filteredAdsItems, selectedCampaignFilter, execComparison]
  );

  const novaCamp = campaignsData?.novaCampanhaSugerida || null;

  return (
    <div className="space-y-6" data-testid="gestao-campanhas-ads-panel">
      {/* Cabeçalho + Seletor de Período (7d, 14d, 30d, 90d) */}
      <div className="glass-card rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-lg font-bold tracking-tight text-slate-100">
                Performance Executiva &amp; Product Ads
              </h2>
              <DataOriginBadge origin="leitura_direta" detail="Product Ads API + UpSeller" />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>Leitura 100% real da API do Mercado Livre + custos UpSeller</span>
              {campaignsData?.dateFrom && campaignsData?.dateTo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-tabular text-slate-300">
                    Atual: {campaignsData.dateFrom} a {campaignsData.dateTo}
                  </span>
                </>
              )}
              {campaignsData?.prevDateFrom && campaignsData?.prevDateTo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-tabular">
                    Anterior: {campaignsData.prevDateFrom} a {campaignsData.prevDateTo}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Período de comparação Product Ads"
              className="flex items-center gap-1 rounded-xl border border-[#334155] bg-slate-900/85 p-1"
            >
              {(['7d', '14d', '30d', '90d'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onChangePeriod(p)}
                  data-testid={`ads-period-${p}`}
                  className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    campaignsPeriod === p
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            {hasConnectedOAuth && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={aiAnalysisLoading}
                  onClick={handleRunAiAnalysis}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Sparkles className={`h-3.5 w-3.5 ${aiAnalysisLoading ? 'animate-pulse text-sky-300' : ''}`} />
                  {aiAnalysisLoading ? 'Consultando Gemini...' : '🤖 Análise Estratégica IA'}
                </button>
                <button
                  type="button"
                  disabled={campaignsLoading}
                  onClick={onRefresh}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${campaignsLoading ? 'animate-spin' : ''}`} />
                  {campaignsLoading ? 'Consultando Ads...' : 'Atualizar Dados Reais'}
                </button>
              </div>
            )}
          </div>
        </div>

        {!hasConnectedOAuth ? (
          <div className="rounded-xl border border-dashed border-[#334155] bg-slate-900/60 p-8 text-center">
            <BarChart3 className="mx-auto h-8 w-8 text-sky-400" />
            <h3 className="mt-2 text-sm font-bold text-slate-100">
              Conecte sua conta do Mercado Livre para abrir a leitura executiva de Product Ads
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
              Após conectar o OAuth no topo da página, os 12 KPIs reais, comparativos de 7d/14d/30d/90d, ROI sobre margem e destaques serão carregados automaticamente.
            </p>
          </div>
        ) : (
          <>
            {/* 1. Grade Executiva de 12 KPIs + Comparativo Real vs Período Anterior */}
            <div
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6"
              data-testid="ads-executive-12-kpis"
            >
              {kpiCards.map((kpi) => (
                <div
                  key={kpi.key}
                  className="stat-card-interactive flex flex-col justify-between rounded-xl border border-[#334155]/90 bg-slate-900/75 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-400">
                      {kpi.label}
                    </span>
                  </div>
                  <div className={`font-tabular mt-1.5 text-lg font-bold ${kpi.accent}`}>
                    {kpi.value}
                  </div>
                  <div className="mt-1.5 flex flex-col gap-0.5 border-t border-[#334155]/50 pt-1.5">
                    <VariationDeltaBadge
                      deltaPct={kpi.delta}
                      invertPolarity={kpi.invertPolarity}
                      neutral={kpi.neutral}
                    />
                    <span className="font-tabular truncate text-[10px] text-slate-500">
                      {kpi.sub}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Filtro por Campanha */}
            <div className="flex flex-col gap-3 border-t border-[#334155]/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <label
                  htmlFor="campaign-filter-select"
                  className="text-xs font-semibold text-slate-300"
                >
                  Filtrar por Campanha:
                </label>
                <select
                  id="campaign-filter-select"
                  value={selectedCampaignFilter}
                  onChange={(e) => onChangeCampaignFilter(e.target.value)}
                  className="min-h-[38px] min-w-[260px] rounded-xl border border-[#334155] bg-slate-900/85 px-3 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
                >
                  <option value="todas">
                    Todas as Campanhas ({campanhas.length} campanhas · {allAdsItems.length} itens)
                  </option>
                  {campanhas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome} ({c.status} · Invest: {formatBrl(c.gasto)})
                    </option>
                  ))}
                </select>
              </div>

              <a
                href={campaignsData?.linkPainelAds || 'https://www.mercadolivre.com.br/publicidade'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 whitespace-nowrap shrink-0"
              >
                Gerenciar no ML Ads
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </>
        )}

        {campaignsError && (
          <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {campaignsError}
          </div>
        )}

        {campaignsData?.aviso_permissao && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-amber-500/45 bg-amber-500/15 p-3 text-xs font-medium text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>{campaignsData.aviso_permissao}</span>
          </div>
        )}

        {aiAnalysisError && (
          <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            <span>{aiAnalysisError}</span>
            <button
              type="button"
              onClick={() => setAiAnalysisError('')}
              className="rounded-lg px-2 py-0.5 text-[11px] font-semibold hover:bg-white/10"
            >
              Fechar
            </button>
          </div>
        )}

        {campaignsData?.warnings && campaignsData.warnings.length > 0 && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
            {campaignsData.warnings.join(' · ')}
          </div>
        )}
      </div>

      {/* 2. Gráfico Investimento × Receita × ACOS + Card Retorno Real (ROI) + Rosca Para onde foi o faturamento */}
      {hasConnectedOAuth && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="glass-card rounded-2xl p-5 space-y-4 xl:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-100">
                  Investimento × Receita Ads × ACOS (%)
                </h3>
                <p className="text-xs text-slate-400">
                  Evolução diária real da conta na API de Product Ads ({campaignsPeriod})
                </p>
              </div>
              <span className="font-tabular text-xs font-semibold text-slate-300">
                {(campaignsData?.serieDiaria || []).length > 0
                  ? `${campaignsData!.serieDiaria!.length} dias`
                  : 'Consolidado'}
              </span>
            </div>

            <DailySpendRevenueAcosChart data={campaignsData?.serieDiaria || []} />
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-5 xl:col-span-5" data-testid="ads-roi-donut-card">
            <div className="space-y-2 border-b border-[#334155]/70 pb-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">
                  Retorno Real (ROI sobre Margem)
                </span>
                <span className="font-tabular text-[11px] text-slate-400">
                  Cobertura custo: {effectiveRoiReal.itensComCustoCount}/
                  {effectiveRoiReal.itensComCustoCount + effectiveRoiReal.itensSemCustoCount} itens (
                  {effectiveRoiReal.coberturaCustoPct.toFixed(0)}%)
                </span>
              </div>

              {effectiveRoiReal.retornoPorRealInvestido !== null ? (
                <div>
                  <div
                    className={`font-tabular text-2xl font-bold ${
                      effectiveRoiReal.retornoPorRealInvestido >= 0
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {effectiveRoiReal.retornoPorRealInvestido >= 0
                      ? `${formatBrl(effectiveRoiReal.retornoPorRealInvestido)} de lucro líquido para cada R$ 1,00 investido`
                      : `${formatBrl(Math.abs(effectiveRoiReal.retornoPorRealInvestido))} de prejuízo para cada R$ 1,00 investido`}
                  </div>
                  <p className="font-tabular mt-1 text-xs text-slate-400">
                    Lucro líquido após custos UpSeller, tarifas/frete ML, NF e Ads:{' '}
                    <strong
                      className={
                        effectiveRoiReal.lucroLiquidoReal >= 0
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }
                    >
                      {formatBrl(effectiveRoiReal.lucroLiquidoReal)}
                    </strong>
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                  Cadastre o custo real do UpSeller nos anúncios ou aguarde investimento ativo para calcular o ROI líquido sobre margem.
                </div>
              )}

              {effectiveRoiReal.itensSemCustoCount > 0 && (
                <div className="text-[11px] text-amber-300/90">
                  Nota: {effectiveRoiReal.itensSemCustoCount} item(ns) sem custo UpSeller cadastrado não tiveram custo estimado na rosca (regra zero-dados-fictícios).
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <PieChart className="h-4 w-4 text-sky-400" />
                Para onde foi o faturamento
              </div>
              <RevenueSplitDonut roiReal={effectiveRoiReal} />
            </div>
          </div>
        </div>
      )}

      {/* 3. Destaques do Período (4 cards c/ foto) & Conclusões Automáticas por Regras Matemáticas (Sem IA) */}
      {hasConnectedOAuth && (
        <div className="glass-card rounded-2xl p-5 space-y-5" data-testid="ads-highlights-conclusions">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-100">
                Destaques do Período &amp; Conclusões Automáticas (Regras Matemáticas)
              </h3>
              <p className="text-xs text-slate-400">
                Identificação determinística de líderes, eficiência extrema e variações frente ao período anterior (Sem IA)
              </p>
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              {filteredAdsItems.length} anúncio(s) com dados no período
            </span>
          </div>

          {insightsSummary.highlights.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#334155] p-6 text-center text-xs text-slate-400">
              Nenhum anúncio com métricas suficientes de Product Ads no período selecionado para destacar.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              {insightsSummary.highlights.map((hl) => {
                const isWorst = hl.key === 'pior_acos';
                const accentCls = isWorst
                  ? 'text-rose-400'
                  : hl.key === 'melhor_roas' || hl.key === 'maior_receita'
                    ? 'text-emerald-400'
                    : 'text-sky-300';
                return (
                  <div
                    key={hl.key}
                    className="listing-card-interactive flex flex-col justify-between gap-3 rounded-xl border border-[#334155]/90 bg-slate-900/75 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-400">
                        {hl.label}
                      </span>
                      {isWorst ? (
                        <TrendingDown className="h-4 w-4 text-rose-400" />
                      ) : (
                        <Award className="h-4 w-4 text-emerald-400" />
                      )}
                    </div>

                    <div className="flex items-start gap-3">
                      <ExecThumbnail
                        src={hl.item.thumbnail}
                        alt={hl.item.titulo}
                        sizeClass="h-12 w-12"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="line-clamp-2 text-xs font-semibold text-slate-100">
                          {hl.item.titulo}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-slate-400">
                          {hl.item.sellerSku || hl.item.itemId} · {hl.item.campaignName}
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-[#334155]/60 pt-2.5">
                      <div className={`font-tabular text-lg font-bold ${accentCls}`}>
                        {hl.metricValueText}
                      </div>
                      <div className="font-tabular text-[11px] text-slate-400">
                        {hl.secondaryText}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {insightsSummary.conclusions.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {insightsSummary.conclusions.map((c) => {
                const badgeCls =
                  c.tipo === 'positivo'
                    ? 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10'
                    : c.tipo === 'critico'
                      ? 'text-rose-300 border-rose-500/35 bg-rose-500/10'
                      : c.tipo === 'atencao'
                        ? 'text-amber-300 border-amber-500/35 bg-amber-500/10'
                        : 'text-sky-300 border-sky-500/35 bg-sky-500/10';
                const statusWord =
                  c.tipo === 'positivo'
                    ? 'Positivo'
                    : c.tipo === 'critico'
                      ? 'Crítico'
                      : c.tipo === 'atencao'
                        ? 'Atenção'
                        : 'Leitura';
                return (
                  <div
                    key={c.id}
                    className="stat-card-interactive rounded-xl border border-[#334155]/85 bg-slate-900/65 p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-100">{c.titulo}</span>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${badgeCls}`}
                      >
                        {statusWord}
                      </span>
                    </div>
                    <p className="font-tabular text-xs leading-relaxed text-slate-300">
                      {c.texto}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. Listas Lado a Lado: Seus Melhores Anúncios vs. Anúncios Sem Retorno Direto */}
      {hasConnectedOAuth && (
        <div
          className="grid grid-cols-1 gap-5 xl:grid-cols-2"
          data-testid="ads-best-vs-zero-return"
        >
          {/* Esquerda: Seus Melhores Anúncios */}
          <div className="glass-card flex flex-col overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#334155]/80 px-5 py-4">
              <div>
                <h3 className="font-display flex items-center gap-2 text-sm font-bold text-slate-100">
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                  Seus Melhores Anúncios ({insightsSummary.melhoresAnuncios.length})
                </h3>
                <p className="text-[11px] text-slate-400">
                  Ordenados pelo lucro líquido real após custo UpSeller, tarifas ML e investimento Ads
                </p>
              </div>
            </div>

            {insightsSummary.melhoresAnuncios.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Nenhum anúncio gerou vendas atribuídas neste período.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#334155] bg-slate-900/60 text-slate-400">
                      <th className="py-2.5 pl-4 pr-2 font-semibold">Anúncio</th>
                      <th className="px-2 py-2.5 text-right font-semibold">Investido</th>
                      <th className="px-2 py-2.5 text-right font-semibold">Vendas / Rec.</th>
                      <th className="py-2.5 pl-2 pr-4 text-right font-semibold">Lucro / Prejuízo</th>
                    </tr>
                  </thead>
                  <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                    {insightsSummary.melhoresAnuncios.slice(0, 12).map((ad) => {
                      const hasProfitCalc = ad.lucroLiquidoAds !== null;
                      const isProfit = (ad.lucroLiquidoAds ?? 0) > 0;
                      return (
                        <tr key={`best-${ad.campaignId}-${ad.itemId}`} className="hover:bg-slate-800/35">
                          <td className="max-w-[230px] py-2.5 pl-4 pr-2 font-sans">
                            <div className="flex items-center gap-2.5">
                              <ExecThumbnail src={ad.thumbnail} alt={ad.titulo} sizeClass="h-10 w-10" />
                              <div className="min-w-0 flex-1">
                                <div className="truncate font-semibold text-slate-100">
                                  {ad.titulo}
                                </div>
                                <div className="truncate text-[11px] text-slate-400">
                                  {ad.sellerSku || ad.itemId} · ROAS{' '}
                                  {ad.roasReal !== null ? `${ad.roasReal.toFixed(2)}x` : '—'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-2 py-2.5 text-right text-amber-300 whitespace-nowrap">
                            {formatBrl(ad.investimento)}
                          </td>
                          <td className="px-2 py-2.5 text-right whitespace-nowrap">
                            <div className="font-semibold text-slate-100">{ad.vendas} un.</div>
                            <div className="text-[11px] text-emerald-400">
                              {formatBrl(ad.receitaAds)}
                            </div>
                          </td>
                          <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                            {hasProfitCalc ? (
                              <span
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                                  isProfit
                                    ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                                    : 'border-rose-500/45 bg-rose-500/15 text-rose-300'
                                }`}
                              >
                                {isProfit ? 'Lucro' : 'Prejuízo'}{' '}
                                {isProfit ? '+' : ''}
                                {formatBrl(ad.lucroLiquidoAds!)}
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                                Sem Custo UpSeller
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Direita: Anúncios Sem Retorno Direto (Investido > 0 && Vendas === 0) */}
          <div className="glass-card flex flex-col overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#334155]/80 px-5 py-4">
              <div>
                <h3 className="font-display flex items-center gap-2 text-sm font-bold text-slate-100">
                  <ShieldAlert className="h-4 w-4 text-rose-400" />
                  Anúncios Sem Retorno Direto ({insightsSummary.semRetornoDireto.length})
                </h3>
                <p className="text-[11px] text-slate-400">
                  Itens com Investido &gt; R$ 0,00 e Vendas Ads = 0 para pausa ou ajuste imediato
                </p>
              </div>
              {insightsSummary.semRetornoDireto.length > 0 && (
                <a
                  href={campaignsData?.linkPainelAds || 'https://www.mercadolivre.com.br/publicidade'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-rose-500/45 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25 whitespace-nowrap"
                >
                  Pausar no ML
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            {insightsSummary.semRetornoDireto.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center">
                <CheckCircle2 className="h-7 w-7 text-emerald-400" />
                <div className="mt-2 text-xs font-semibold text-emerald-300">
                  Nenhum anúncio com gasto zerado em vendas neste período
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Todos os itens com investimento ativo geraram vendas atribuídas.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#334155] bg-slate-900/60 text-slate-400">
                      <th className="py-2.5 pl-4 pr-2 font-semibold">Anúncio</th>
                      <th className="px-2 py-2.5 text-right font-semibold">Investido</th>
                      <th className="px-2 py-2.5 text-right font-semibold">Cliques / Vendas</th>
                      <th className="py-2.5 pl-2 pr-4 text-right font-semibold">Impacto</th>
                    </tr>
                  </thead>
                  <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                    {insightsSummary.semRetornoDireto.slice(0, 12).map((ad) => (
                      <tr key={`zero-${ad.campaignId}-${ad.itemId}`} className="hover:bg-slate-800/35">
                        <td className="max-w-[230px] py-2.5 pl-4 pr-2 font-sans">
                          <div className="flex items-center gap-2.5">
                            <ExecThumbnail src={ad.thumbnail} alt={ad.titulo} sizeClass="h-10 w-10" />
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-semibold text-slate-100">
                                {ad.titulo}
                              </div>
                              <div className="truncate text-[11px] text-slate-400">
                                {ad.sellerSku || ad.itemId} · {ad.campaignName}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-2 py-2.5 text-right font-bold text-amber-300 whitespace-nowrap">
                          {formatBrl(ad.investimento)}
                        </td>
                        <td className="px-2 py-2.5 text-right whitespace-nowrap">
                          <div className="text-slate-200">{ad.cliques} cl.</div>
                          <div className="text-[11px] font-semibold text-rose-400">0 un.</div>
                        </td>
                        <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/45 bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-300">
                            <AlertTriangle className="h-3 w-3" />
                            Prejuízo -{formatBrl(ad.investimento)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Card Sugestão de Nova Campanha */}
      {hasConnectedOAuth && novaCamp && (
        <div
          className="glass-card rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.04] p-5 space-y-4"
          data-testid="nova-campanha-sugerida-card"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold text-emerald-300">
                Sugestão de Nova Campanha (Regras de Margem UpSeller)
              </div>
              <h3 className="font-display mt-1 text-base font-bold text-slate-100">
                {novaCamp.nomeSugerido}
              </h3>
              <p className="mt-0.5 text-xs text-slate-300">{novaCamp.motivo}</p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="font-tabular text-right text-xs">
                <div className="text-slate-400">ROAS Objetivo</div>
                <div className="text-base font-bold text-sky-300">
                  {novaCamp.roasObjetivo ? `${novaCamp.roasObjetivo.toFixed(2)}x` : '—'}
                </div>
              </div>
              <div className="font-tabular text-right text-xs">
                <div className="text-slate-400">Orçamento Diário</div>
                <div className="text-base font-bold text-amber-300">
                  {formatBrl(novaCamp.orcamentoDiario)}/dia
                </div>
              </div>
              <a
                href={novaCamp.linkPainelAds || 'https://www.mercadolivre.com.br/publicidade'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
              >
                Abrir Campanha no ML
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {novaCamp.anunciosRecomendados.map((rec) => (
              <div
                key={rec.itemId}
                className="flex items-center gap-3 rounded-xl border border-[#334155]/80 bg-slate-900/75 p-3"
              >
                <ExecThumbnail src={rec.thumbnail} alt={rec.titulo} sizeClass="h-11 w-11" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-slate-100">
                    {rec.titulo}
                  </div>
                  <div className="font-tabular mt-0.5 text-[11px] text-slate-400">
                    ROAS {rec.roasObjetivo.toFixed(2)}x · {formatBrl(rec.orcamentoSugerido)}/dia
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabela Completa de Itens em Campanhas + Decisão Automática */}
      {hasConnectedOAuth && (
        <div className="glass-card overflow-hidden rounded-2xl">
          <div className="border-b border-[#334155]/80 px-5 py-3.5">
            <h3 className="font-display text-sm font-bold text-slate-100">
              Detalhamento Completo por Anúncio em Campanha ({filteredAdsItems.length})
            </h3>
          </div>
          {campaignsLoading && filteredAdsItems.length === 0 ? (
            <div className="flex items-center justify-center gap-2 p-10 text-xs text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
              Carregando anúncios e métricas das campanhas...
            </div>
          ) : filteredAdsItems.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              Nenhum anúncio ativo encontrado dentro das campanhas selecionadas neste período.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#334155] bg-slate-900/70 text-slate-400">
                    <th className="py-3 pl-4 pr-3 font-semibold">Anúncio &amp; Campanha</th>
                    <th className="px-3 py-3 text-right font-semibold">Investimento</th>
                    <th className="px-3 py-3 text-right font-semibold">Cliques / CTR</th>
                    <th className="px-3 py-3 text-right font-semibold">Vendas / Receita</th>
                    <th className="px-3 py-3 text-right font-semibold">ROAS / ACOS</th>
                    <th className="px-3 py-3 text-right font-semibold">TACOS Real</th>
                    <th className="py-3 pl-3 pr-4 text-right font-semibold">Decisão Automática</th>
                  </tr>
                </thead>
                <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                  {filteredAdsItems.map((ad) => {
                    const decBadge =
                      ad.decisao === 'Escalar'
                        ? {
                            label: 'Escalar',
                            cls: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300',
                          }
                        : ad.decisao === 'Migrar de Campanha'
                          ? {
                              label: 'Migrar de Campanha',
                              cls: 'border-amber-500/45 bg-amber-500/15 text-amber-200',
                            }
                          : {
                              label: 'Retirar da Campanha',
                              cls: 'border-rose-500/45 bg-rose-500/15 text-rose-300',
                            };
                    return (
                      <tr key={`${ad.campaignId}-${ad.itemId}`} className="hover:bg-slate-800/35">
                        <td className="max-w-sm py-3 pl-4 pr-3 font-sans">
                          <div className="flex items-start gap-2.5">
                            <ExecThumbnail src={ad.thumbnail} alt={ad.titulo} sizeClass="h-11 w-11" />
                            <div className="min-w-0 flex-1">
                              <div className="line-clamp-2 font-semibold text-slate-100">
                                {ad.titulo}
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-400">
                                {ad.sellerSku || ad.itemId} · {ad.campaignName}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-amber-300 whitespace-nowrap">
                          {formatBrl(ad.investimento)}
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <div className="text-sky-300">{ad.cliques.toLocaleString('pt-BR')}</div>
                          <div className="text-[11px] text-slate-400">
                            CTR: {ad.ctr !== null ? `${ad.ctr.toFixed(2)}%` : '—'}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <div className="font-bold text-emerald-400">{ad.vendas} un.</div>
                          <div className="text-[11px] text-slate-400">
                            {formatBrl(ad.receitaAds)}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <div className="font-bold text-slate-100">
                            {ad.roasReal !== null ? `${ad.roasReal.toFixed(2)}x` : '—'}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            ACOS: {ad.acosReal !== null ? `${ad.acosReal.toFixed(1)}%` : '—'}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-slate-200 whitespace-nowrap">
                          {ad.tacosReal !== null ? `${ad.tacosReal.toFixed(1)}%` : '—'}
                        </td>
                        <td className="py-3 pl-3 pr-4 text-right font-sans">
                          <span
                            title={ad.motivoDecisao}
                            className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${decBadge.cls}`}
                          >
                            {decBadge.label}
                          </span>
                          <div
                            className="mt-1 ml-auto max-w-[210px] truncate text-[10px] text-slate-400"
                            title={ad.motivoDecisao}
                          >
                            {ad.motivoDecisao}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {/* Modal de Análise Estratégica IA */}
      {aiAnalysisModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto glass-card rounded-2xl border border-sky-500/40 p-6 space-y-5 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#334155] pb-4">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-6 w-6 text-sky-400" />
                <h3 className="text-lg font-bold text-slate-100 font-display">
                  Análise Estratégica de Product Ads (gemini-3.5-flash-lite)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAiAnalysisModalOpen(false)}
                className="rounded-xl border border-[#334155] bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                Fechar
              </button>
            </div>

            {aiAnalysisError && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-300">
                {aiAnalysisError}
              </div>
            )}

            {aiAnalysisData?.resumoEstrategico && (
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-sky-300">
                  Visão Executiva &amp; Recomendações Gerais
                </h4>
                <p className="mt-1 text-sm text-slate-200 leading-relaxed">
                  {aiAnalysisData.resumoEstrategico}
                </p>
              </div>
            )}

            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Plano Tático por Anúncio ({aiAnalysisData?.recomendacoesPorItem?.length || 0} itens)
              </h4>
              <div className="grid grid-cols-1 gap-3">
                {aiAnalysisData?.recomendacoesPorItem?.map((rec, i) => (
                  <div key={i} className="rounded-xl border border-[#334155] bg-slate-950/70 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-tabular font-bold text-sky-400">{rec.itemId}</span>
                        <span className="font-semibold text-slate-100 text-sm truncate max-w-md">{rec.titulo}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg border border-sky-500/30 bg-sky-500/20 px-2 py-0.5 text-[11px] font-bold text-sky-200">
                          {rec.tipoCampanha}
                        </span>
                        <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-200">
                          {rec.acao}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs text-slate-300">
                      <div>
                        <strong className="text-slate-400">Nome Sugerido:</strong> {rec.nomeCampanhaSugerido}
                      </div>
                      <div>
                        <strong className="text-slate-400">ROAS Objetivo:</strong>{' '}
                        <span className="font-tabular font-bold text-emerald-400">{rec.roasObjetivo}x</span>
                      </div>
                      <div>
                        <strong className="text-slate-400">Orçamento Diário Inicial:</strong>{' '}
                        <span className="font-tabular font-bold text-amber-400">{formatBrl(rec.orcamentoDiarioInicial)}/dia</span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 border-t border-[#334155]/60 pt-2">
                      <strong className="text-slate-400">Justificativa:</strong> {rec.justificativa}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
