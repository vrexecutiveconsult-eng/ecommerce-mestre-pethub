import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  Copy,
  Flame,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  formatBrl,
  formatMlPromotionDisplayName,
  getMlListingTypeBadgeInfo,
  groupPromotionsByMlbId,
  groupPromotionsByModality,
  resolveRealListingDisplayTitle,
  simulatePromoPriceMetrics,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';
import type {
  MlGroupedPromotionItem,
  MlProductModalityGroup,
  MlPromocaoRealItem,
  MlPromocoesResponse,
} from '../types/mlMetrics';

export type PromoStatusFilter =
  | 'todas'
  | 'lucrativa'
  | 'prejuizo'
  | 'ativas'
  | 'elegiveis'
  | 'sem_custo';

interface PromotionsViewProps {
  authToken?: string;
  hasConnectedOAuth: boolean;
  promosData: MlPromocoesResponse | null;
  promosLoading: boolean;
  promosError: string;
  promoStatusFilter: PromoStatusFilter;
  onChangeStatusFilter: (next: PromoStatusFilter) => void;
  promoSearch: string;
  onChangePromoSearch: (value: string) => void;
  onRefresh: () => void;
  editingPromoCostId: string | null;
  promoInlineCostValue: string;
  promoInlineCostSavingId: string | null;
  onStartEditCost: (promo: MlPromocaoRealItem) => void;
  onCancelEditCost: () => void;
  onChangeInlineCostValue: (val: string) => void;
  onSaveInlineCost: (promo: MlPromocaoRealItem) => void;
  onRunProfitDiagnosis: (params: {
    itemId: string;
    contaId?: string;
    precoPromocional?: number | null;
    promocaoNome?: string | null;
  }) => void;
}

function PromoThumbnail({ src, alt }: { src?: string; alt: string }) {
  const [hasError, setHasError] = useState(false);
  const safeSrc = useMemo(() => {
    const clean = String(src || '').trim();
    if (!clean) return '';
    if (clean.startsWith('//')) return `https:${clean}`;
    return clean.startsWith('http://') ? `https://${clean.slice(7)}` : clean;
  }, [src]);

  useEffect(() => {
    setHasError(false);
  }, [safeSrc]);

  const fallbackInitials = useMemo(() => {
    const words = String(alt || 'ML')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : String(alt || 'ML').slice(0, 2).toUpperCase();
  }, [alt]);

  if (!safeSrc || hasError) {
    return (
      <div
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-slate-900/90 text-[11px] font-bold tracking-wider text-slate-400"
        title={alt}
      >
        {fallbackInitials}
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className="h-12 w-12 shrink-0 rounded-lg border border-white/10 bg-slate-950 object-cover"
    />
  );
}

interface ProfitBreakdownTooltipProps {
  precoPromocao: number;
  comissaoValor: number;
  comissaoPct: number;
  taxaFixa: number;
  reducaoTarifaMl?: number | null;
  reducaoTarifaIndisponivelMotivo?: string | null;
  frete: number;
  voceRecebeMl: number;
  impostoValor: number;
  custoReal: number;
  gastosUnitario: number;
  breakEvenPrice: number | null;
  lucroLiquido: number;
  margemPct: number;
  tier: 'favoravel' | 'atencao' | 'prejuizo' | 'sem_custo' | 'indisponivel';
  voceRecebeMlOrigem?: 'valor_oficial_api' | 'valor_calculado_radar' | 'indisponivel';
  tarifaOrigem?: 'valor_oficial_api' | 'valor_calculado_radar' | 'indisponivel';
  freteOrigem?: 'valor_oficial_api' | 'valor_calculado_radar' | 'indisponivel';
  freteCotacaoEstimada?: boolean;
  missingFeeParams?: string[];
}

function ProfitBreakdownTooltip({
  precoPromocao,
  comissaoValor,
  comissaoPct,
  taxaFixa,
  reducaoTarifaMl = null,
  reducaoTarifaIndisponivelMotivo = null,
  frete,
  voceRecebeMl,
  impostoValor,
  custoReal,
  gastosUnitario,
  breakEvenPrice,
  lucroLiquido,
  margemPct,
  tier,
  voceRecebeMlOrigem,
  tarifaOrigem,
  freteOrigem,
  freteCotacaoEstimada,
  missingFeeParams,
}: ProfitBreakdownTooltipProps) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; placeAbove: boolean } | null>(
    null
  );
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const updatePosition = () => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tooltipWidth = 300;
    const estimatedHeight = 250;
    const placeAbove =
      rect.bottom + estimatedHeight > window.innerHeight - 12 &&
      rect.top > estimatedHeight;
    const rawLeft = rect.right - tooltipWidth;
    const left = Math.max(12, Math.min(rawLeft, window.innerWidth - tooltipWidth - 12));
    const top = placeAbove ? Math.max(12, rect.top - 8) : rect.bottom + 8;
    setCoords({ top, left, placeAbove });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const handleScrollOrResize = () => updatePosition();
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (
        btnRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setPinned(false);
      setOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPinned(false);
        setOpen(false);
      }
    };
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const lucroColor =
    tier === 'favoravel'
      ? 'text-emerald-400'
      : tier === 'atencao'
        ? 'text-amber-300'
        : 'text-rose-400';

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-label="Ver memória de cálculo do lucro"
        aria-expanded={open}
        onMouseEnter={() => {
          updatePosition();
          setOpen(true);
        }}
        onMouseLeave={() => {
          if (!pinned) setOpen(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          updatePosition();
          if (pinned) {
            setPinned(false);
            setOpen(false);
          } else {
            setPinned(true);
            setOpen(true);
          }
        }}
        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] font-extrabold leading-none transition focus:outline-none focus:ring-2 focus:ring-sky-400/60 ${
          open
            ? 'border-sky-400 bg-sky-500/25 text-sky-200'
            : 'border-slate-500/70 bg-slate-800/90 text-slate-300 hover:border-sky-400 hover:text-sky-200'
        }`}
      >
        !
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={panelRef}
            role="tooltip"
            onMouseEnter={() => setOpen(true)}
            onMouseLeave={() => {
              if (!pinned) setOpen(false);
            }}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 300,
              transform: coords.placeAbove ? 'translateY(-100%)' : 'none',
            }}
            className="z-[9999] rounded-xl border border-slate-600/80 bg-slate-950/98 p-3 text-left font-sans text-[11px] text-slate-200 shadow-2xl shadow-black/60 backdrop-blur-md"
          >
            <div className="mb-2 flex items-center justify-between border-b border-slate-700/80 pb-1.5">
              <span className="font-bold text-slate-100">Memória de Cálculo do Lucro</span>
              {pinned && (
                <button
                  type="button"
                  aria-label="Fechar"
                  onClick={() => {
                    setPinned(false);
                    setOpen(false);
                  }}
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="font-tabular space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-slate-300">Preço Simulado:</span>
                <span className="font-semibold text-amber-300">{formatBrl(precoPromocao)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-slate-400">
                  (-) Comissão ML ({comissaoPct.toFixed(1)}%){tarifaOrigem === 'valor_oficial_api' ? ' [Oficial ML]' : tarifaOrigem === 'valor_calculado_radar' ? ' [Calculado]' : ''}:
                </span>
                <span className="text-rose-300">- {formatBrl(comissaoValor)}</span>
              </div>
              {taxaFixa > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-slate-400">(-) Taxa Fixa ML:</span>
                  <span className="text-rose-300">- {formatBrl(taxaFixa)}</span>
                </div>
              )}
              {typeof reducaoTarifaMl === 'number' && reducaoTarifaMl > 0 ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-emerald-300">
                    🎁 Redução de tarifa ML [Oficial ML]:
                  </span>
                  <span className="font-semibold text-emerald-300">
                    +{formatBrl(reducaoTarifaMl)}
                  </span>
                </div>
              ) : reducaoTarifaIndisponivelMotivo &&
                /net_proceeds/i.test(reducaoTarifaIndisponivelMotivo) ? (
                <div className="rounded bg-slate-900/90 px-1.5 py-1 font-sans text-[10px] leading-snug text-slate-400">
                  Redução de tarifa ML: indisponível (API não comprova desconto sobre tarifa padrão).
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-slate-400">
                  (-) {precoPromocao < 79 && frete > 0 ? 'Custo Fixo / Shipping API' : 'Frete Oficial ML (API)'}
                  {freteCotacaoEstimada
                    ? ' [Cotação CEP]'
                    : freteOrigem === 'valor_oficial_api'
                      ? ' [Oficial ML]'
                      : freteOrigem === 'valor_calculado_radar'
                        ? ' [Estimado]'
                        : ''}:
                </span>
                <span className="text-rose-300">- {formatBrl(frete)}</span>
              </div>
              <div className="my-1 flex items-center justify-between gap-2 border-y border-slate-700/70 py-1">
                <span className="font-sans font-semibold text-sky-300">
                  (=) Você recebe no ML{voceRecebeMlOrigem === 'valor_oficial_api' ? ' [Oficial ML]' : voceRecebeMlOrigem === 'valor_calculado_radar' ? ' [Calculado]' : ''}:
                </span>
                <span className="font-bold text-sky-300">{formatBrl(voceRecebeMl)}</span>
              </div>
              {Array.isArray(missingFeeParams) && missingFeeParams.length > 0 && (
                <div className="rounded bg-slate-900/90 px-1.5 py-1 font-sans text-[10px] leading-snug text-slate-400">
                  Parâmetros opcionais ausentes em listing_prices: {missingFeeParams.join(', ')}
                  {missingFeeParams.includes('billable_weight')
                    ? ' (opcional no MLB; obrigatório no MLA).'
                    : '.'}
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-slate-400">(-) Imposto cadastrado:</span>
                <span className="text-rose-300">- {formatBrl(impostoValor)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-slate-400">(-) Custo do Produto (UpSeller):</span>
                <span className="text-rose-300">- {formatBrl(custoReal)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-slate-400">
                  (-) Gastos Operacionais rateados:
                </span>
                <span className="text-rose-300">- {formatBrl(gastosUnitario)}</span>
              </div>
              {breakEvenPrice !== null && (
                <div className="flex items-center justify-between gap-2 border-t border-slate-700/60 pt-1">
                  <span className="font-sans text-slate-300">Preço-Piso (Break-Even):</span>
                  <span className="font-semibold text-amber-300">{formatBrl(breakEvenPrice)}</span>
                </div>
              )}
              <div className="mt-1 flex items-center justify-between gap-2 border-t border-slate-600/80 pt-1.5">
                <span className="font-sans font-bold text-slate-100">
                  (=) Lucro Líquido Final:
                </span>
                <span className={`font-bold ${lucroColor}`}>
                  {formatBrl(lucroLiquido)} ({margemPct.toFixed(1)}%)
                </span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

function getCampaignOptionKey(opt: MlPromocaoRealItem): string {
  return `${opt.promocaoId}::${opt.promocaoNome}::${opt.deal_price.toFixed(2)}::${opt.status}`;
}

interface PromoLiveQuote {
  price: number;
  currencyId?: string;
  comissaoPct: number;
  comissao: number;
  comissaoCalculoOrigem?: 'valor_calculado_radar' | 'indisponivel';
  frete: number | null;
  voceRecebeMl: number | null;
  tarifaIndisponivel?: boolean;
  freteIndisponivel?: boolean;
  tarifaFonte?: 'listing_prices' | 'user_listing_prices' | 'fallback';
  tarifaOrigem?: 'valor_oficial_api' | 'indisponivel';
  missingFeeParams?: string[];
  freteFonte?: 'shipping_options_free' | 'buyer_pays' | 'unavailable';
  freteEndpointSource?: 'users_shipping_options_free' | 'items_shipping_options_quote' | 'none';
  freteClassificacao?:
    | 'custo_operacional_vendedor'
    | 'beneficio_frete_gratis'
    | 'cotacao_estimada'
    | 'pago_pelo_comprador'
    | 'indisponivel';
  freteOrigem?: 'valor_oficial_api' | 'valor_calculado_radar' | 'indisponivel';
  freteCotacaoEstimada?: boolean;
  freteMotivo?: string | null;
  voceRecebeMlOrigem?: 'valor_calculado_radar' | 'indisponivel';
  voceRecebeMlMotivo?: string;
}

export function PromotionsView({
  authToken,
  hasConnectedOAuth,
  promosData,
  promosLoading,
  promosError,
  promoStatusFilter,
  onChangeStatusFilter,
  promoSearch,
  onChangePromoSearch,
  onRefresh,
  editingPromoCostId,
  promoInlineCostValue,
  promoInlineCostSavingId,
  onStartEditCost,
  onCancelEditCost,
  onChangeInlineCostValue,
  onSaveInlineCost,
  onRunProfitDiagnosis,
}: PromotionsViewProps) {
  const [selectedOptionByRowKey, setSelectedOptionByRowKey] = useState<
    Record<string, string>
  >({});
  const [selectedVariantByCardKey, setSelectedVariantByCardKey] = useState<
    Record<string, string>
  >({});
  const [simulatedPriceByOptKey, setSimulatedPriceByOptKey] = useState<
    Record<string, number>
  >({});
  const [copiedPriceKey, setCopiedPriceKey] = useState<string | null>(null);
  const [liveQuoteByKey, setLiveQuoteByKey] = useState<Record<string, PromoLiveQuote>>({});
  const [quoteLoadingBySimKey, setQuoteLoadingBySimKey] = useState<Record<string, boolean>>({});
  const quoteCacheRef = useRef<Record<string, PromoLiveQuote>>({});
  const quoteTimersRef = useRef<Record<string, number>>({});
  const latestQuotePriceRef = useRef<Record<string, number>>({});

  useEffect(() => {
    return () => {
      Object.values(quoteTimersRef.current).forEach((timerId) => {
        window.clearTimeout(timerId);
      });
    };
  }, []);

  const scheduleLiveQuote = (
    simKey: string,
    opt: MlPromocaoRealItem,
    nextPrice: number,
    immediate = false
  ) => {
    if (!authToken || !opt.itemId || !Number.isFinite(nextPrice) || nextPrice <= 0) {
      return;
    }
    const roundedPrice = Number(nextPrice.toFixed(2));
    const quoteKey = `${opt.itemId.toUpperCase()}::${roundedPrice.toFixed(2)}`;
    latestQuotePriceRef.current[simKey] = roundedPrice;

    const prevTimer = quoteTimersRef.current[simKey];
    if (prevTimer) {
      window.clearTimeout(prevTimer);
      delete quoteTimersRef.current[simKey];
    }

    const cached = quoteCacheRef.current[quoteKey];
    if (cached) {
      setLiveQuoteByKey((prev) =>
        prev[quoteKey] ? prev : { ...prev, [quoteKey]: cached }
      );
      setQuoteLoadingBySimKey((prev) =>
        prev[simKey] ? { ...prev, [simKey]: false } : prev
      );
      return;
    }

    const runFetch = async () => {
      setQuoteLoadingBySimKey((prev) => ({ ...prev, [simKey]: true }));
      try {
        const qs = new URLSearchParams();
        if (opt.contaId) qs.set('contaId', opt.contaId);
        qs.set('itemId', opt.itemId);
        if (opt.categoryId) qs.set('categoryId', opt.categoryId);
        if (opt.listingTypeId) qs.set('listingTypeId', opt.listingTypeId);
        if (opt.logisticType) qs.set('logisticType', opt.logisticType);
        if (opt.shippingMode) qs.set('shippingMode', opt.shippingMode);
        if (typeof opt.billableWeight === 'number' && opt.billableWeight > 0) {
          qs.set('billableWeight', String(Math.round(opt.billableWeight)));
        }
        qs.set('price', roundedPrice.toFixed(2));
        if (typeof opt.freeShipping === 'boolean') {
          qs.set('freeShipping', String(opt.freeShipping));
        }

        const resp = await fetch(`/api/ml/promocoes/cotacao?${qs.toString()}`, {
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Accept-Language': 'pt-BR,pt;q=0.9',
          },
        });
        if (!resp.ok) return;
        const json = (await resp.json().catch(() => null)) as Partial<PromoLiveQuote> | null;
        if (
          !json ||
          typeof json.comissaoPct !== 'number' ||
          typeof json.comissao !== 'number' ||
          (json.frete !== null && typeof json.frete !== 'number') ||
          (json.voceRecebeMl !== null && typeof json.voceRecebeMl !== 'number')
        ) {
          return;
        }
        const quote: PromoLiveQuote = {
          price: roundedPrice,
          currencyId: json.currencyId,
          comissaoPct: json.comissaoPct,
          comissao: json.comissao,
          comissaoCalculoOrigem: json.comissaoCalculoOrigem,
          frete: json.frete ?? null,
          voceRecebeMl: json.voceRecebeMl ?? null,
          tarifaIndisponivel: Boolean(json.tarifaIndisponivel),
          freteIndisponivel: Boolean(json.freteIndisponivel || json.frete === null),
          tarifaFonte: json.tarifaFonte,
          tarifaOrigem: json.tarifaOrigem,
          missingFeeParams: Array.isArray(json.missingFeeParams) ? json.missingFeeParams : undefined,
          freteFonte: json.freteFonte,
          freteEndpointSource: json.freteEndpointSource,
          freteClassificacao: json.freteClassificacao,
          freteOrigem: json.freteOrigem,
          freteCotacaoEstimada: json.freteCotacaoEstimada,
          freteMotivo: json.freteMotivo ?? null,
          voceRecebeMlOrigem: json.voceRecebeMlOrigem,
          voceRecebeMlMotivo: json.voceRecebeMlMotivo,
        };
        quoteCacheRef.current[quoteKey] = quote;
        setLiveQuoteByKey((prev) => ({ ...prev, [quoteKey]: quote }));
      } catch {
        // Mantém os últimos valores conhecidos em caso de erro de rede transitório
      } finally {
        if (latestQuotePriceRef.current[simKey] === roundedPrice) {
          setQuoteLoadingBySimKey((prev) => ({ ...prev, [simKey]: false }));
        }
      }
    };

    if (immediate) {
      void runFetch();
    } else {
      quoteTimersRef.current[simKey] = window.setTimeout(() => {
        delete quoteTimersRef.current[simKey];
        void runFetch();
      }, 350);
    }
  };

  const handleCopySimulatedPrice = (simKey: string, price: number) => {
    const formatted = price.toFixed(2).replace('.', ',');
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(formatted).catch(() => {});
    }
    setCopiedPriceKey(simKey);
    window.setTimeout(() => {
      setCopiedPriceKey((curr) => (curr === simKey ? null : curr));
    }, 1800);
  };

  const groupedPromos: MlGroupedPromotionItem[] = useMemo(() => {
    if (promosData?.promocoesAgrupadas && promosData.promocoesAgrupadas.length > 0) {
      return promosData.promocoesAgrupadas;
    }
    return groupPromotionsByMlbId(promosData?.promocoes || []);
  }, [promosData]);

  const modalityCards: Array<MlProductModalityGroup<MlGroupedPromotionItem>> = useMemo(
    () => groupPromotionsByModality(groupedPromos),
    [groupedPromos]
  );

  const totalAnuncios = groupedPromos.length;
  const totalProdutosAgrupados = modalityCards.length;
  const totalAtivas = groupedPromos.filter((g) => g.hasActiveCampaign).length;
  const totalElegiveis = groupedPromos.filter((g) => !g.hasActiveCampaign).length;

  const getActiveOptionForGroup = (group: MlGroupedPromotionItem) => {
    const rowKey = `${group.contaId}::${group.itemId}`;
    const chosenKey = selectedOptionByRowKey[rowKey];
    return (
      group.opcoesCampanha.find((opt) => getCampaignOptionKey(opt) === chosenKey) ||
      group.campanhaPrincipal
    );
  };

  const totalLucroPos = groupedPromos.filter((g) => {
    const activeOption = getActiveOptionForGroup(g);
    return activeOption.classificacao === 'lucrativa' && !activeOption.em_prejuizo;
  }).length;
  const totalPrejuizo = groupedPromos.filter((g) => {
    const activeOption = getActiveOptionForGroup(g);
    return Boolean(activeOption.em_prejuizo) || activeOption.classificacao === 'prejuizo';
  }).length;
  const totalSemCusto = groupedPromos.filter((g) => {
    const activeOption = getActiveOptionForGroup(g);
    return activeOption.status_custo === 'Sem Custo';
  }).length;

  const qPromo = promoSearch.trim().toLowerCase();

  const matchesGroupFilter = (group: MlGroupedPromotionItem): boolean => {
    const activeOption = getActiveOptionForGroup(group);
    const isPrejuizoOuAbaixo =
      Boolean(activeOption.em_prejuizo) || activeOption.classificacao === 'prejuizo';
    if (
      promoStatusFilter === 'lucrativa' &&
      (activeOption.classificacao !== 'lucrativa' || activeOption.em_prejuizo)
    ) {
      return false;
    }
    if (promoStatusFilter === 'prejuizo' && !isPrejuizoOuAbaixo) return false;
    if (promoStatusFilter === 'ativas' && !group.hasActiveCampaign) return false;
    if (promoStatusFilter === 'elegiveis' && group.hasActiveCampaign) return false;
    if (promoStatusFilter === 'sem_custo' && activeOption.status_custo !== 'Sem Custo') {
      return false;
    }
    if (!qPromo) return true;
    const searchableTitle = String(
      activeOption.title || activeOption.titulo || group.title || group.titulo || ''
    ).toLowerCase();
    const searchableSku = String(
      activeOption.mappedSku ||
        activeOption.SELLER_SKU ||
        activeOption.sellerSku ||
        group.mappedSku ||
        group.SELLER_SKU ||
        group.sellerSku ||
        ''
    ).toLowerCase();
    return (
      searchableTitle.includes(qPromo) ||
      searchableSku.includes(qPromo) ||
      group.itemId.toLowerCase().includes(qPromo) ||
      group.opcoesCampanha.some((c) => c.promocaoNome.toLowerCase().includes(qPromo))
    );
  };

  const visibleRows = useMemo(() => {
    return modalityCards
      .map((card) => {
        const matchingVariants = card.variants.filter((v) => matchesGroupFilter(v.data));
        if (matchingVariants.length === 0) return null;
        const selectedId = selectedVariantByCardKey[card.groupKey];
        const activeVariant =
          matchingVariants.find((v) => v.itemId === selectedId) ||
          card.variants.find((v) => v.itemId === selectedId && matchesGroupFilter(v.data)) ||
          matchingVariants[0];
        const group = activeVariant.data;
        const rowKey = `${group.contaId}::${group.itemId}`;
        const activeOption = getActiveOptionForGroup(group);
        return {
          card,
          activeVariant,
          rowKey,
          group,
          activeOption,
        };
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));
  }, [modalityCards, selectedVariantByCardKey, selectedOptionByRowKey, promoStatusFilter, qPromo]);

  return (
    <div className="space-y-4" data-testid="promocoes-reais-panel">
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-slate-100">
                Central de Promoções Reais — Mercado Livre
              </h2>
              <DataOriginBadge
                origin="leitura_direta"
                detail="API /seller-promotions + /items"
              />
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Agrupamento inteligente de Clássico &amp; Premium por SKU/Catálogo ({totalProdutosAgrupados} {totalProdutosAgrupados === 1 ? 'produto' : 'produtos'} · {totalAnuncios} {totalAnuncios === 1 ? 'anúncio' : 'anúncios'}) com tarifa exata (listing_prices), frete oficial do vendedor (shipping_options/free) e lucro líquido real
              {typeof promosData?.gastosMensaisTotais === 'number' &&
              promosData.gastosMensaisTotais > 0
                ? ` (${formatBrl(promosData.gastosMensaisTotais)}/mês em gastos)`
                : ''}
              .
            </p>
          </div>

          {hasConnectedOAuth && (
            <button
              type="button"
              disabled={promosLoading}
              onClick={onRefresh}
              data-testid="refresh-promocoes-btn"
              className="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {promosLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              {promosLoading ? 'Consultando ML...' : '🔄 Atualizar Promoções Reais'}
            </button>
          )}
        </div>

        {!hasConnectedOAuth ? (
          <div className="rounded-xl border border-dashed border-[#334155] bg-slate-900/60 p-8 text-center">
            <Flame className="mx-auto h-8 w-8 text-amber-400" />
            <h3 className="mt-2 text-sm font-bold text-slate-100">
              Conecte sua conta do Mercado Livre para ler promoções oficiais
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-400">
              Assim que sua loja estiver conectada via OAuth no topo da tela, listaremos automaticamente todos os anúncios em promoções ativas e elegíveis com margem e lucro líquido real.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <div className="rounded-xl border border-[#334155] bg-slate-900/75 p-3">
                <div className="text-[11px] text-slate-400">Produtos / Anúncios</div>
                <div className="font-tabular mt-1 text-lg font-bold text-slate-100">
                  {totalProdutosAgrupados}{' '}
                  <span className="text-xs font-normal text-slate-400">({totalAnuncios})</span>
                </div>
              </div>
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3">
                <div className="text-[11px] text-emerald-300">✅ Já Ativadas</div>
                <div className="font-tabular mt-1 text-lg font-bold text-emerald-300">
                  {totalAtivas}
                </div>
              </div>
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3">
                <div className="text-[11px] text-amber-300">🔥 Disponíveis p/ Ativar</div>
                <div className="font-tabular mt-1 text-lg font-bold text-amber-300">
                  {totalElegiveis}
                </div>
              </div>
              <div className="rounded-xl border border-emerald-500/35 bg-slate-900/75 p-3">
                <div className="text-[11px] text-emerald-300">🟢 Válidas com Lucro</div>
                <div className="font-tabular mt-1 text-lg font-bold text-emerald-400">
                  {totalLucroPos}
                </div>
              </div>
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3">
                <div className="text-[11px] text-rose-300">🔴 Risco Prejuízo / Sem Custo</div>
                <div className="font-tabular mt-1 text-lg font-bold text-rose-300">
                  {totalPrejuizo} / {totalSemCusto}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['todas', `Todas (${totalAnuncios})`],
                    ['lucrativa', `🟢 Válidas c/ Lucro (${totalLucroPos})`],
                    ['prejuizo', `🔴 Risco Prejuízo (${totalPrejuizo})`],
                    ['ativas', `✅ Já Ativadas (${totalAtivas})`],
                    ['elegiveis', `🔥 Disponíveis (${totalElegiveis})`],
                    ['sem_custo', `⚠️ Sem Custo (${totalSemCusto})`],
                  ] as const
                ).map(([fId, fLabel]) => (
                  <button
                    key={fId}
                    type="button"
                    onClick={() => onChangeStatusFilter(fId)}
                    className={`min-h-[32px] rounded-xl px-3 py-1 text-xs font-semibold transition whitespace-nowrap ${
                      promoStatusFilter === fId
                        ? 'bg-sky-500 text-slate-950'
                        : 'border border-[#334155] bg-slate-900/75 text-slate-300 hover:border-sky-400'
                    }`}
                  >
                    {fLabel}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[230px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={promoSearch}
                  onChange={(e) => onChangePromoSearch(e.target.value)}
                  placeholder="Filtrar promoção, SKU ou anúncio..."
                  className="min-h-[36px] w-full rounded-xl border border-[#334155] bg-slate-900/85 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>
          </>
        )}

        {promosData?.aviso_permissao &&
          totalAnuncios === 0 &&
          (promosData.promocoes?.length ?? 0) === 0 && (
          <div
            role="alert"
            data-testid="promocoes-permission-warning"
            className="flex items-start gap-2.5 rounded-xl border border-amber-500/50 bg-amber-500/15 p-3.5 text-xs text-amber-100"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <div className="font-bold text-amber-200">
                {promosData.aviso_permissao}
              </div>
              <p className="mt-0.5 text-[11px] text-amber-200/80">
                O Mercado Livre retornou erro de autorização (401/403) ao consultar as campanhas promocionais. Reconecte sua conta no topo da tela para liberar a leitura direta.
              </p>
            </div>
          </div>
        )}

        {(promosData?.dadosDesatualizados || promosData?.isStale) && (
          <div
            role="status"
            data-testid="promocoes-stale-warning"
            className="flex items-start gap-2.5 rounded-xl border border-amber-500/45 bg-amber-500/10 p-3 text-xs text-amber-100"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <div className="font-bold text-amber-200">
                Dados desatualizados{promosData.atualizadoEmBr ? ` — última consulta válida em ${promosData.atualizadoEmBr}` : ''}
              </div>
              {promosData.avisoErroAtualizacao && (
                <p className="mt-0.5 text-[11px] text-amber-200/85">
                  {promosData.avisoErroAtualizacao}
                </p>
              )}
            </div>
          </div>
        )}

        {promosData?.cobertura?.coberturaIncompleta && (
          <div
            role="status"
            data-testid="promocoes-incomplete-warning"
            className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-100"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <div className="font-bold text-amber-200">
                Resposta incompleta ({promosData.cobertura.totalCampanhasConsultadas}/{promosData.cobertura.totalCampanhasEncontradas} campanhas · {promosData.cobertura.totalAnunciosConsultados}/{promosData.cobertura.totalAnunciosAtivos} anúncios)
              </div>
              {promosData.cobertura.motivosIncompletude.length > 0 && (
                <p className="mt-0.5 text-[11px] text-amber-200/85">
                  {promosData.cobertura.motivosIncompletude.join(' ')}
                </p>
              )}
            </div>
          </div>
        )}

        {promosError && (
          <div
            role="alert"
            data-testid="promocoes-error-warning"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
          >
            <span className="font-bold">Falha na consulta: </span>
            {promosError}
          </div>
        )}
      </div>

      {hasConnectedOAuth && (
        <div className="glass-card overflow-hidden rounded-2xl">
          {promosLoading && groupedPromos.length === 0 ? (
            <div className="flex items-center justify-center gap-2 p-10 text-xs text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
              Consulta em andamento em /seller-promotions no Mercado Livre...
            </div>
          ) : visibleRows.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              {promosError && groupedPromos.length === 0
                ? 'Falha na consulta ao Mercado Livre. Não é possível confirmar ausência de promoções.'
                : promosData?.cobertura?.coberturaIncompleta && groupedPromos.length === 0
                  ? 'Resposta incompleta da API do Mercado Livre. Tente atualizar novamente.'
                  : groupedPromos.length === 0
                    ? 'Nenhuma promoção encontrada para esta conta na última consulta concluída.'
                    : 'Nenhuma promoção encontrada com o filtro selecionado.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#334155] bg-slate-900/70 text-slate-400">
                    <th className="py-3 pl-4 pr-3 font-semibold">
                      Anúncio &amp; Campanhas Agrupadas
                    </th>
                    <th className="px-3 py-3 text-right font-semibold">
                      Preço Cheio → Promo
                    </th>
                    <th className="px-3 py-3 text-right font-semibold">
                      Tarifa ML + Frete Oficial
                    </th>
                    <th className="px-3 py-3 text-right font-semibold">
                      Custo UpSeller
                    </th>
                    <th className="px-3 py-3 text-right font-semibold">
                      Lucro Líquido Real
                    </th>
                    <th className="px-3 py-3 font-semibold">
                      Status &amp; Viabilidade
                    </th>
                    <th className="py-3 pl-3 pr-4 text-right font-semibold">Ação</th>
                  </tr>
                </thead>
                <tbody className="font-tabular divide-y divide-[#334155]/60 text-slate-200">
                  {visibleRows.map(({ card, activeVariant, rowKey, group, activeOption }) => {
                    const literalPermalink = String(
                      activeOption.permalink || group.permalink || ''
                    ).trim();
                    const thumbSrc = String(
                      activeOption.thumbnail || group.thumbnail || card.thumbnail || ''
                    ).trim();
                    const displayTitle = resolveRealListingDisplayTitle({
                      titulo:
                        activeOption.title ||
                        activeOption.titulo ||
                        group.title ||
                        group.titulo ||
                        card.productTitle,
                      itemId: group.itemId,
                      sellerSku:
                        activeOption.SELLER_SKU ||
                        activeOption.sellerSku ||
                        group.SELLER_SKU ||
                        group.sellerSku ||
                        card.mappedSku,
                      permalink: literalPermalink || group.url,
                    });
                    const displaySku = String(
                      activeOption.mappedSku ||
                        activeOption.SELLER_SKU ||
                        activeOption.sellerSku ||
                        group.mappedSku ||
                        group.SELLER_SKU ||
                        group.sellerSku ||
                        card.mappedSku ||
                        ''
                    ).trim();
                    const modalityInfo = getMlListingTypeBadgeInfo(
                      activeOption.listingTypeId || group.listingTypeId
                    );
                    const isStarted = activeOption.status === 'started';
                    const activeKey = getCampaignOptionKey(activeOption);
                    const simKey = `${rowKey}::${activeKey}`;

                    const precoMin = Number(
                      activeOption.precoMin || activeOption.deal_price || 0
                    );
                    const precoMax = Number(
                      activeOption.precoMax || activeOption.deal_price || 0
                    );
                    const hasRange = precoMin > 0 && precoMax > precoMin;

                    const inferredImpostoPct =
                      typeof activeOption.impostoPct === 'number' &&
                      activeOption.impostoPct >= 0
                        ? activeOption.impostoPct
                        : activeOption.deal_price > 0 && activeOption.imposto_valor > 0
                          ? (activeOption.imposto_valor / activeOption.deal_price) * 100
                          : 0;

                    const defaultSimPrice =
                      activeOption.deal_price > 0
                        ? Math.min(precoMax, Math.max(precoMin, activeOption.deal_price))
                        : precoMax;
                    const effectiveSimPrice = hasRange
                      ? Math.min(
                          precoMax,
                          Math.max(
                            precoMin,
                            simulatedPriceByOptKey[simKey] ?? defaultSimPrice
                          )
                        )
                      : Number(activeOption.deal_price || 0);

                    const quoteKey = `${activeOption.itemId.toUpperCase()}::${effectiveSimPrice.toFixed(2)}`;
                    const liveQuote = liveQuoteByKey[quoteKey];
                    const isQuoteLoading = Boolean(quoteLoadingBySimKey[simKey]);
                    const hasQuoteData = Boolean(liveQuote);

                    const isTarifaIndisponivel = hasQuoteData
                      ? Boolean(liveQuote?.tarifaIndisponivel)
                      : Boolean(
                          activeOption.tarifaIndisponivel ||
                            activeOption.tarifaFonte === 'fallback'
                        );
                    const isFreteIndisponivel = hasQuoteData
                      ? Boolean(liveQuote?.freteIndisponivel)
                      : Boolean(
                          activeOption.freteIndisponivel ||
                            activeOption.freteFonte === 'unavailable'
                        );
                    const isDadosMlIndisponiveis =
                      isTarifaIndisponivel || isFreteIndisponivel;

                    const baseGastos = Number(activeOption.gastos ?? 0);
                    const liveGastos =
                      baseGastos > 0 && activeOption.deal_price > 0
                        ? Number(
                            (
                              baseGastos *
                              (effectiveSimPrice / activeOption.deal_price)
                            ).toFixed(2)
                          )
                        : baseGastos;

                    const activeComissaoPct = hasQuoteData
                      ? liveQuote!.comissaoPct
                      : Number(activeOption.comissaoPct ?? 0);
                    const activeFrete = hasQuoteData
                      ? Number(liveQuote!.frete ?? 0)
                      : Number(activeOption.frete ?? 0);

                    const liveSim = hasRange
                      ? simulatePromoPriceMetrics({
                          simulatedPrice: effectiveSimPrice,
                          originalPrice: activeOption.original_price ?? 0,
                          custoReal:
                            activeOption.status_custo === 'Com Custo'
                              ? activeOption.custo_real
                              : null,
                          comissaoPct: activeComissaoPct,
                          frete: activeFrete,
                          impostoPct: inferredImpostoPct,
                          gastosUnitario: liveGastos,
                          taxaFixaOverride: hasQuoteData
                            ? 0
                            : Number(activeOption.taxaFixa ?? 0),
                          baseDealPrice: hasQuoteData
                            ? effectiveSimPrice
                            : Number(activeOption.deal_price ?? 0),
                          baseTarifaMl: hasQuoteData
                            ? liveQuote!.comissao
                            : Number(activeOption.tarifa_ml ?? 0),
                          tarifaIndisponivel: isTarifaIndisponivel,
                          freteIndisponivel: isFreteIndisponivel,
                          profitTarget: promosData?.metaLucro ?? null,
                        })
                      : null;

                    const minRangeSim = hasRange
                      ? simulatePromoPriceMetrics({
                          simulatedPrice: precoMin,
                          originalPrice: activeOption.original_price ?? 0,
                          custoReal:
                            activeOption.status_custo === 'Com Custo'
                              ? activeOption.custo_real
                              : null,
                          comissaoPct: Number(activeOption.comissaoPct ?? 0),
                          frete: Number(activeOption.frete ?? 0),
                          impostoPct: inferredImpostoPct,
                          gastosUnitario:
                            baseGastos > 0 && activeOption.deal_price > 0
                              ? Number(
                                  (
                                    baseGastos *
                                    (precoMin / activeOption.deal_price)
                                  ).toFixed(2)
                                )
                              : baseGastos,
                          taxaFixaOverride: Number(activeOption.taxaFixa ?? 0),
                          baseDealPrice: Number(activeOption.deal_price ?? 0),
                          baseTarifaMl: Number(activeOption.tarifa_ml ?? 0),
                          tarifaIndisponivel: isTarifaIndisponivel,
                          freteIndisponivel: isFreteIndisponivel,
                          profitTarget: promosData?.metaLucro ?? null,
                        })
                      : null;

                    const maxRangeSim = hasRange
                      ? simulatePromoPriceMetrics({
                          simulatedPrice: precoMax,
                          originalPrice: activeOption.original_price ?? 0,
                          custoReal:
                            activeOption.status_custo === 'Com Custo'
                              ? activeOption.custo_real
                              : null,
                          comissaoPct: Number(activeOption.comissaoPct ?? 0),
                          frete: Number(activeOption.frete ?? 0),
                          impostoPct: inferredImpostoPct,
                          gastosUnitario:
                            baseGastos > 0 && activeOption.deal_price > 0
                              ? Number(
                                  (
                                    baseGastos *
                                    (precoMax / activeOption.deal_price)
                                  ).toFixed(2)
                                )
                              : baseGastos,
                          taxaFixaOverride: Number(activeOption.taxaFixa ?? 0),
                          baseDealPrice: Number(activeOption.deal_price ?? 0),
                          baseTarifaMl: Number(activeOption.tarifa_ml ?? 0),
                          tarifaIndisponivel: isTarifaIndisponivel,
                          freteIndisponivel: isFreteIndisponivel,
                          profitTarget: promosData?.metaLucro ?? null,
                        })
                      : null;

                    const displayDealPrice = effectiveSimPrice;
                    const displayDescontoPct: number | null = liveSim
                      ? (activeOption.original_price !== null ? liveSim.descontoPct : null)
                      : activeOption.desconto_pct;
                    const displayComissaoPct = activeComissaoPct;
                    const displayTaxaFixa = hasQuoteData
                      ? 0
                      : Number(activeOption.taxaFixa ?? 0);
                    const custoShippingApi = activeFrete;
                    const displayComissaoValor = !isTarifaIndisponivel
                      ? hasQuoteData
                        ? liveQuote!.comissao
                        : Number((displayDealPrice * (displayComissaoPct / 100)).toFixed(2))
                      : 0;
                    const displayTarifaMl = !isTarifaIndisponivel
                      ? Number((displayComissaoValor + displayTaxaFixa).toFixed(2))
                      : 0;
                    const hasConfirmedApiNetProceeds =
                      typeof activeOption.netProceeds === 'number' &&
                      Number.isFinite(activeOption.netProceeds) &&
                      activeOption.netProceeds > 0 &&
                      activeOption.netProceeds < activeOption.deal_price;
                    const isAtBaseDealPrice =
                      Math.abs(effectiveSimPrice - Number(activeOption.deal_price || 0)) < 0.01;
                    const displayReducaoTarifaMl =
                      typeof activeOption.reducaoTarifaMl === 'number' &&
                      Number.isFinite(activeOption.reducaoTarifaMl) &&
                      activeOption.reducaoTarifaMl > 0 &&
                      activeOption.reducaoTarifaOrigem === 'valor_oficial_api' &&
                      isAtBaseDealPrice
                        ? Number(activeOption.reducaoTarifaMl)
                        : null;
                    const displayVoceRecebeMl =
                      hasConfirmedApiNetProceeds && isAtBaseDealPrice && !hasQuoteData
                        ? Number((activeOption.netProceeds as number).toFixed(2))
                        : !isDadosMlIndisponiveis
                          ? hasQuoteData
                            ? liveQuote!.voceRecebeMl
                            : Number(
                                (
                                  displayDealPrice -
                                  displayComissaoValor -
                                  displayTaxaFixa -
                                  custoShippingApi
                                ).toFixed(2)
                              )
                          : null;
                    const displayTarifaOrigem: 'valor_oficial_api' | 'valor_calculado_radar' | 'indisponivel' =
                      isTarifaIndisponivel
                        ? 'indisponivel'
                        : hasQuoteData
                          ? liveQuote?.tarifaOrigem ?? 'valor_oficial_api'
                          : activeOption.tarifaOrigem ?? 'valor_oficial_api';
                    const displayFreteOrigem: 'valor_oficial_api' | 'valor_calculado_radar' | 'indisponivel' =
                      isFreteIndisponivel
                        ? 'indisponivel'
                        : hasQuoteData
                          ? liveQuote?.freteOrigem ??
                            (liveQuote?.freteCotacaoEstimada
                              ? 'valor_calculado_radar'
                              : 'valor_oficial_api')
                          : activeOption.freteOrigem ??
                            (activeOption.freteCotacaoEstimada
                              ? 'valor_calculado_radar'
                              : 'valor_oficial_api');
                    const displayFreteCotacaoEstimada = Boolean(
                      hasQuoteData
                        ? liveQuote?.freteCotacaoEstimada
                        : activeOption.freteCotacaoEstimada
                    );
                    const displayVoceRecebeMlOrigem: 'valor_oficial_api' | 'valor_calculado_radar' | 'indisponivel' =
                      isDadosMlIndisponiveis || displayVoceRecebeMl === null
                        ? 'indisponivel'
                        : hasConfirmedApiNetProceeds && isAtBaseDealPrice && !hasQuoteData
                          ? 'valor_oficial_api'
                          : hasQuoteData
                            ? liveQuote?.voceRecebeMlOrigem ?? 'valor_calculado_radar'
                            : activeOption.voceRecebeMlOrigem === 'valor_oficial_api' &&
                                isAtBaseDealPrice &&
                                hasConfirmedApiNetProceeds
                              ? 'valor_oficial_api'
                              : 'valor_calculado_radar';
                    const displayMissingFeeParams = hasQuoteData
                      ? liveQuote?.missingFeeParams ?? activeOption.missingFeeParams ?? []
                      : activeOption.missingFeeParams ?? [];
                    const displayImpostoValor =
                      inferredImpostoPct > 0
                        ? Number((displayDealPrice * (inferredImpostoPct / 100)).toFixed(2))
                        : Number(activeOption.imposto_valor || 0);
                    const liveCustoReal =
                      activeOption.status_custo === 'Com Custo' &&
                      activeOption.custo_real !== null
                        ? Number(activeOption.custo_real)
                        : null;
                    const breakEvenDenom =
                      1 - (displayComissaoPct + inferredImpostoPct) / 100;
                    const displayBreakEvenPrice =
                      liveCustoReal !== null &&
                      liveCustoReal > 0 &&
                      !isDadosMlIndisponiveis &&
                      breakEvenDenom > 0
                        ? Number(
                            (
                              (liveCustoReal +
                                custoShippingApi +
                                displayTaxaFixa +
                                liveGastos) /
                              breakEvenDenom
                            ).toFixed(2)
                          )
                        : null;
                    const displayLucroLiquido =
                      isDadosMlIndisponiveis ||
                      liveCustoReal === null ||
                      displayVoceRecebeMl === null
                        ? null
                        : Number(
                            (
                              displayVoceRecebeMl -
                              liveCustoReal -
                              displayImpostoValor -
                              liveGastos
                            ).toFixed(2)
                          );
                    const displayMargemPct =
                      isDadosMlIndisponiveis || displayLucroLiquido === null
                        ? null
                        : displayDealPrice > 0
                          ? Number(((displayLucroLiquido / displayDealPrice) * 100).toFixed(2))
                          : 0;
                    const displayEmPrejuizo = isDadosMlIndisponiveis
                      ? false
                      : liveSim
                        ? liveSim.tier === 'prejuizo' || liveSim.tier === 'atencao'
                        : Boolean(activeOption.em_prejuizo);
                    const displayTier:
                      | 'favoravel'
                      | 'atencao'
                      | 'prejuizo'
                      | 'sem_custo'
                      | 'indisponivel' = isDadosMlIndisponiveis
                      ? 'indisponivel'
                      : liveSim
                        ? liveSim.tier
                        : activeOption.status_custo === 'Sem Custo'
                          ? 'sem_custo'
                          : activeOption.lucro_liquido !== null &&
                              activeOption.lucro_liquido <= 0
                            ? 'prejuizo'
                            : activeOption.em_prejuizo
                              ? 'atencao'
                              : 'favoravel';

                    const rangeLucroMin = isDadosMlIndisponiveis
                      ? null
                      : typeof activeOption.lucroMin === 'number'
                        ? activeOption.lucroMin
                        : minRangeSim?.lucroLiquido ?? null;
                    const rangeLucroMax = isDadosMlIndisponiveis
                      ? null
                      : typeof activeOption.lucroMax === 'number'
                        ? activeOption.lucroMax
                        : maxRangeSim?.lucroLiquido ?? null;
                    const sliderAccentClass =
                      displayTier === 'favoravel'
                        ? 'accent-emerald-400'
                        : displayTier === 'atencao' || displayTier === 'indisponivel'
                          ? 'accent-amber-400'
                          : displayTier === 'prejuizo'
                            ? 'accent-rose-400'
                            : 'accent-sky-400';

                    return (
                      <tr
                        key={card.groupKey}
                        data-testid={`grouped-promo-row-${group.itemId}`}
                        className="align-top transition hover:bg-slate-800/35"
                      >
                        <td className="min-w-[360px] max-w-lg py-3.5 pl-4 pr-3 font-sans">
                          <div className="flex items-start gap-3">
                            <PromoThumbnail
                              key={`${group.itemId}::${thumbSrc || 'none'}`}
                              src={thumbSrc}
                              alt={displayTitle}
                            />
                            <div className="min-w-0 flex-1 space-y-1.5">
                              {literalPermalink ? (
                                <a
                                  href={literalPermalink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={displayTitle}
                                  className="block font-semibold leading-snug text-slate-100 hover:text-sky-300 hover:underline"
                                >
                                  {displayTitle}
                                </a>
                              ) : (
                                <div
                                  title={displayTitle}
                                  className="font-semibold leading-snug text-slate-100"
                                >
                                  {displayTitle}
                                </div>
                              )}

                              {card.variants.length > 1 && (
                                <div
                                  role="tablist"
                                  aria-label="Alternar modalidade Clássico ou Premium"
                                  className="flex flex-wrap items-center gap-1.5 pt-0.5"
                                  data-testid={`promo-modality-tabs-${card.groupKey}`}
                                >
                                  {card.variants.map((variant) => {
                                    const isActiveTab = variant.itemId === activeVariant.itemId;
                                    const isPremium = variant.modality === 'premium';
                                    return (
                                      <button
                                        key={variant.itemId}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActiveTab}
                                        onClick={() =>
                                          setSelectedVariantByCardKey((prev) => ({
                                            ...prev,
                                            [card.groupKey]: variant.itemId,
                                          }))
                                        }
                                        data-testid={`promo-modality-tab-${variant.itemId}`}
                                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold transition ${
                                          isActiveTab
                                            ? isPremium
                                              ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                                              : 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                                            : 'border-white/10 bg-slate-900/70 text-slate-400 hover:border-white/25 hover:text-slate-200'
                                        }`}
                                      >
                                        <span>{variant.modalityLabel}</span>
                                        <span className="font-mono text-[10px] opacity-80">
                                          ({variant.itemId})
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}

                              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-400">
                                <span
                                  className={`inline-flex items-center rounded border px-1.5 py-0.2 text-[10px] font-semibold ${
                                    modalityInfo.isPremium
                                      ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                                      : 'border-slate-500/40 bg-slate-800/80 text-slate-200'
                                  }`}
                                >
                                  {modalityInfo.badgeText}
                                </span>
                                <span className="font-mono text-slate-300">
                                  {group.itemId}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono text-sky-300">
                                  SKU: {displaySku || 'Não informado'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{group.nomeConta}</span>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-300">
                                  {formatMlPromotionDisplayName(activeOption.promocaoNome)}
                                </span>
                                {activeOption.isModalidadeDesconhecida && (
                                  <span className="rounded border border-amber-500/40 bg-amber-500/10 px-1 py-0.2 text-[9px] font-semibold text-amber-200">
                                    Modalidade não identificada
                                  </span>
                                )}
                              </div>

                              {hasRange && (
                                <div
                                  className="mt-1.5 space-y-2 rounded-xl border border-sky-500/25 bg-slate-950/75 p-2.5"
                                  data-testid={`promo-slider-${group.itemId}`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                    <span className="font-semibold text-slate-200">
                                      Faixa Oficial da Campanha:{' '}
                                      <span className="font-tabular text-sky-300">
                                        {formatBrl(precoMin)} ~ {formatBrl(precoMax)}
                                      </span>
                                      {activeOption.status_custo === 'Com Custo' &&
                                        rangeLucroMin !== null &&
                                        rangeLucroMax !== null && (
                                          <>
                                            <span className="mx-1 text-slate-500">•</span>
                                            <span className="text-slate-400">Lucro:</span>{' '}
                                            <span
                                              className={`font-tabular font-bold ${
                                                rangeLucroMax <= 0
                                                  ? 'text-rose-400'
                                                  : rangeLucroMin <= 0
                                                    ? 'text-amber-300'
                                                    : 'text-emerald-400'
                                              }`}
                                            >
                                              {formatBrl(rangeLucroMin)} a{' '}
                                              {formatBrl(rangeLucroMax)}
                                            </span>
                                          </>
                                        )}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      {isQuoteLoading && (
                                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-sky-300">
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                          Atualizando tarifa/frete...
                                        </span>
                                      )}
                                      <span
                                        className={`font-tabular rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                                          displayTier === 'favoravel'
                                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                            : displayTier === 'atencao'
                                              ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                                              : displayTier === 'prejuizo'
                                                ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                                                : 'border-slate-600 bg-slate-900 text-slate-300'
                                        }`}
                                      >
                                        Simulado: {formatBrl(effectiveSimPrice)}
                                      </span>
                                    </div>
                                  </div>

                                  <input
                                    type="range"
                                    min={precoMin}
                                    max={precoMax}
                                    step={0.01}
                                    value={effectiveSimPrice}
                                    aria-label={`Simular preço promocional para ${displayTitle}`}
                                    onChange={(e) => {
                                      const nextVal = Number(e.target.value);
                                      if (Number.isFinite(nextVal)) {
                                        setSimulatedPriceByOptKey((prev) => ({
                                          ...prev,
                                          [simKey]: nextVal,
                                        }));
                                        scheduleLiveQuote(simKey, activeOption, nextVal);
                                      }
                                    }}
                                    onPointerUp={(e) => {
                                      const nextVal = Number((e.target as HTMLInputElement).value);
                                      if (Number.isFinite(nextVal)) {
                                        scheduleLiveQuote(simKey, activeOption, nextVal, true);
                                      }
                                    }}
                                    className={`h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 ${sliderAccentClass}`}
                                  />

                                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSimulatedPriceByOptKey((prev) => ({
                                            ...prev,
                                            [simKey]: precoMin,
                                          }));
                                          scheduleLiveQuote(simKey, activeOption, precoMin, true);
                                        }}
                                        className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold transition ${
                                          Math.abs(effectiveSimPrice - precoMin) < 0.02
                                            ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                                            : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                                        }`}
                                      >
                                        Mínimo ({formatBrl(precoMin)})
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSimulatedPriceByOptKey((prev) => ({
                                            ...prev,
                                            [simKey]: precoMax,
                                          }));
                                          scheduleLiveQuote(simKey, activeOption, precoMax, true);
                                        }}
                                        className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold transition ${
                                          Math.abs(effectiveSimPrice - precoMax) < 0.02
                                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                            : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                                        }`}
                                      >
                                        Máximo ({formatBrl(precoMax)})
                                      </button>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleCopySimulatedPrice(
                                          simKey,
                                          effectiveSimPrice
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200 transition hover:bg-amber-500/25"
                                    >
                                      {copiedPriceKey === simKey ? (
                                        <>
                                          <Check className="h-3 w-3 text-emerald-300" />
                                          <span className="text-emerald-300">Copiado!</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="h-3 w-3" />
                                          Copiar Preço
                                        </>
                                      )}
                                    </button>
                                  </div>
                                </div>
                              )}

                              {group.hasActiveCampaign && activeOption.status !== 'started' && (
                                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2 py-1 text-[11px] text-emerald-200">
                                  <span>
                                    ✅ Você já ativou:{' '}
                                    <strong>{group.campanhaPrincipal.promocaoNome}</strong>{' '}
                                    · Simulando proposta elegível
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedOptionByRowKey((prev) => ({
                                        ...prev,
                                        [rowKey]: getCampaignOptionKey(group.campanhaPrincipal),
                                      }))
                                    }
                                    className="font-semibold text-emerald-300 underline hover:text-emerald-200"
                                  >
                                    Voltar para ativa
                                  </button>
                                </div>
                              )}

                              {/* Opções selecionáveis quando o anúncio participa/é elegível a múltiplas campanhas */}
                              {group.opcoesCampanha.length > 1 && (
                                <div
                                  className="mt-1.5 space-y-1 rounded-lg border border-white/[0.08] bg-slate-950/60 p-2"
                                  data-testid={`promo-options-${group.itemId}`}
                                >
                                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                    {group.hasActiveCampaign
                                      ? `Ativa no anúncio + Propostas elegíveis para simulação (${group.opcoesCampanha.length}):`
                                      : `Propostas elegíveis para este anúncio (${group.opcoesCampanha.length}):`}
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {group.opcoesCampanha.map((opt) => {
                                      const optKey = getCampaignOptionKey(opt);
                                      const isSelected = optKey === activeKey;
                                      const optIndisponivel = Boolean(
                                        opt.tarifaIndisponivel ||
                                          opt.tarifaFonte === 'fallback' ||
                                          opt.freteIndisponivel ||
                                          opt.freteFonte === 'unavailable'
                                      );
                                      const optProfit =
                                        opt.status_custo !== 'Com Custo'
                                          ? 'Sem Custo'
                                          : optIndisponivel
                                            ? 'Aguardando API ML'
                                            : opt.lucro_liquido !== null
                                              ? formatBrl(opt.lucro_liquido)
                                              : 'Sem Custo';
                                      const optProfitTone =
                                        opt.status_custo !== 'Com Custo' || optIndisponivel
                                          ? 'text-amber-300'
                                          : (opt.lucro_liquido ?? 0) > 0 && !opt.em_prejuizo
                                            ? 'text-emerald-300'
                                            : (opt.lucro_liquido ?? 0) > 0
                                              ? 'text-amber-300'
                                              : 'text-rose-300';

                                      return (
                                        <button
                                          key={optKey}
                                          type="button"
                                          onClick={() =>
                                            setSelectedOptionByRowKey((prev) => ({
                                              ...prev,
                                              [rowKey]: optKey,
                                            }))
                                          }
                                          data-testid={`promo-option-${group.itemId}-${opt.promocaoId || opt.desconto_pct}`}
                                          className={`font-tabular flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] transition ${
                                            isSelected
                                              ? opt.status === 'started'
                                                ? 'border-emerald-400 bg-emerald-500/15 text-slate-100'
                                                : 'border-sky-400 bg-sky-500/15 text-slate-100'
                                              : 'border-[#334155] bg-slate-900/75 text-slate-300 hover:border-slate-500'
                                          }`}
                                        >
                                          <span>{opt.status === 'started' ? '✅' : '🔥'}</span>
                                          <span className="font-sans max-w-[140px] truncate font-medium">
                                            {formatMlPromotionDisplayName(opt.promocaoNome)}
                                          </span>
                                          {opt.status === 'started' && (
                                            <span className="font-sans rounded bg-emerald-500/20 px-1 py-0.2 text-[9px] font-bold text-emerald-300">
                                              Ativa
                                            </span>
                                          )}
                                          <span className="text-slate-500">•</span>
                                          <span className="font-semibold text-amber-300">
                                            {typeof opt.deal_price === 'number' &&
                                            Number.isFinite(opt.deal_price) &&
                                            opt.deal_price > 0
                                              ? formatBrl(opt.deal_price)
                                              : 'Preço indisponível'}
                                          </span>
                                          <span className={`font-bold ${optProfitTone}`}>
                                            {opt.status_custo === 'Com Custo' &&
                                            !optIndisponivel &&
                                            opt.lucro_liquido !== null
                                              ? `(Lucro ${optProfit})`
                                              : `(${optProfit})`}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-3.5 text-right whitespace-nowrap">
                          {activeOption.original_price !== null &&
                          activeOption.original_price > 0 ? (
                            <div className="text-[11px] text-slate-400 line-through">
                              {formatBrl(activeOption.original_price)}
                            </div>
                          ) : (
                            <div className="font-sans text-[10px] text-slate-500">
                              Original não informado pela API
                            </div>
                          )}
                          <div className="text-sm font-bold text-amber-300">
                            {Number.isFinite(displayDealPrice) && displayDealPrice > 0
                              ? formatBrl(displayDealPrice)
                              : 'Preço indisponível'}
                          </div>
                          {displayDescontoPct !== null && displayDescontoPct > 0 && (
                            <span className="text-[10px] font-semibold text-emerald-300">
                              -{displayDescontoPct.toFixed(1)}% OFF
                            </span>
                          )}
                          {hasRange && (
                            <div className="mt-0.5 text-[10px] text-sky-300/90">
                              Faixa: {formatBrl(precoMin)}–{formatBrl(precoMax)}
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-3.5 text-right whitespace-nowrap text-slate-300">
                          {isTarifaIndisponivel ? (
                            <div className="font-sans text-[11px] font-medium text-amber-300">
                              Comissão ML: Aguardando retorno da API ML
                            </div>
                          ) : displayTaxaFixa > 0 ? (
                            <>
                              <div className="font-medium text-slate-200">
                                Tarifa ML: {formatBrl(displayTarifaMl)}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                Comissão {displayComissaoPct.toFixed(1)}% ({formatBrl(displayComissaoValor)}) + Taxa Fixa{' '}
                                {formatBrl(displayTaxaFixa)}
                              </div>
                            </>
                          ) : (
                            <div className="font-medium text-slate-200">
                              Comissão ML ({displayComissaoPct.toFixed(1)}%): {formatBrl(displayComissaoValor)}
                            </div>
                          )}
                          {!isTarifaIndisponivel &&
                            typeof displayReducaoTarifaMl === 'number' &&
                            displayReducaoTarifaMl > 0 && (
                            <div className="mt-0.5 inline-flex items-center rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-emerald-300">
                              🎁 Redução de tarifa ML: +{formatBrl(displayReducaoTarifaMl)}
                            </div>
                          )}
                          {isFreteIndisponivel ? (
                            <div className="font-sans text-[11px] font-medium text-amber-300">
                              Frete Oficial ML: Aguardando retorno da API ML
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-300">
                              {displayDealPrice < 79 && custoShippingApi > 0
                                ? 'Custo Fixo / Shipping API: '
                                : 'Frete Oficial ML: '}
                              {formatBrl(custoShippingApi)}
                              {custoShippingApi === 0 &&
                                (activeOption.freteFonte === 'buyer_pays' ||
                                  activeOption.freteClassificacao === 'pago_pelo_comprador') && (
                                  <span className="ml-1 text-[10px] text-slate-400">
                                    (Comprador)
                                  </span>
                                )}
                              {(hasQuoteData
                                ? liveQuote?.freteCotacaoEstimada
                                : activeOption.freteCotacaoEstimada) && (
                                <span
                                  className="ml-1 text-[10px] text-amber-300/90"
                                  title={
                                    (hasQuoteData
                                      ? liveQuote?.freteMotivo
                                      : activeOption.freteMotivo) ||
                                    'Cotação por CEP (pode divergir da cobrança final do vendedor).'
                                  }
                                >
                                  (Cotação CEP)
                                </span>
                              )}
                            </div>
                          )}
                          {isDadosMlIndisponiveis || displayVoceRecebeMl === null ? (
                            <div className="mt-1 rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-sans text-[11px] font-semibold text-amber-200">
                              Você recebe (ML): Aguardando retorno da API ML
                            </div>
                          ) : (
                            <div
                              className="mt-1 rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-sky-300"
                              title={
                                displayVoceRecebeMlOrigem === 'valor_oficial_api'
                                  ? 'Repasse oficial (net_proceeds) retornado pela API do Mercado Livre.'
                                  : hasQuoteData && liveQuote?.voceRecebeMlMotivo
                                    ? liveQuote.voceRecebeMlMotivo
                                    : 'Calculado pelo Radar (preço - comissão - frete); não é repasse líquido oficial (net_proceeds) da API ML.'
                              }
                            >
                              Você recebe (ML): {formatBrl(displayVoceRecebeMl)}
                              <span
                                className={`ml-1 font-sans text-[9px] font-medium ${
                                  displayVoceRecebeMlOrigem === 'valor_oficial_api'
                                    ? 'text-emerald-300/90'
                                    : 'text-slate-300/90'
                                }`}
                              >
                                {displayVoceRecebeMlOrigem === 'valor_oficial_api'
                                  ? '[Oficial ML]'
                                  : '[Calculado]'}
                              </span>
                            </div>
                          )}
                          <div className="mt-0.5 text-[10px] text-slate-400">
                            Imposto: {formatBrl(displayImpostoValor)}
                            {liveGastos > 0 && (
                              <span className="ml-1.5 text-amber-300">
                                · Gastos: {formatBrl(liveGastos)}/un.
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-3 py-3.5 text-right whitespace-nowrap">
                          {editingPromoCostId === activeOption.itemId ? (
                            <div className="inline-flex items-center gap-1">
                              <span className="text-xs text-slate-400">R$</span>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                autoFocus
                                value={promoInlineCostValue}
                                onChange={(e) => onChangeInlineCostValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    onSaveInlineCost(activeOption);
                                  } else if (e.key === 'Escape') {
                                    onCancelEditCost();
                                  }
                                }}
                                className="w-20 rounded border border-sky-400 bg-slate-900 px-1.5 py-0.5 text-xs text-white focus:outline-none"
                                placeholder="0,00"
                              />
                              <button
                                type="button"
                                onClick={() => onSaveInlineCost(activeOption)}
                                disabled={promoInlineCostSavingId === activeOption.itemId}
                                title="Confirmar (Enter)"
                                className="rounded bg-emerald-500 p-1 text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                              >
                                {promoInlineCostSavingId === activeOption.itemId ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Check className="h-3 w-3" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={onCancelEditCost}
                                disabled={promoInlineCostSavingId === activeOption.itemId}
                                title="Cancelar (Esc)"
                                className="rounded border border-slate-600 p-1 text-slate-400 hover:text-white"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              {activeOption.status_custo === 'Com Custo' &&
                              activeOption.custo_real !== null ? (
                                <span className="font-semibold text-slate-100">
                                  {formatBrl(activeOption.custo_real)}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onStartEditCost(activeOption)}
                                  className="inline-flex items-center rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 font-sans text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/25"
                                >
                                  Cadastrar Custo
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onStartEditCost(activeOption)}
                                title="Editar Custo Direto"
                                className="rounded p-0.5 text-slate-400 transition hover:bg-slate-800 hover:text-sky-300"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-3.5 text-right whitespace-nowrap">
                          {activeOption.status_custo !== 'Com Custo' ? (
                            <span className="font-sans text-[11px] font-medium text-amber-300">
                              Sem Custo
                            </span>
                          ) : isDadosMlIndisponiveis ? (
                            <span className="font-sans text-[11px] font-medium text-amber-200">
                              Aguardando retorno da API ML
                            </span>
                          ) : displayLucroLiquido !== null ? (
                            <div>
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <span
                                  className={`text-sm font-bold ${
                                    displayTier === 'favoravel'
                                      ? 'text-emerald-400'
                                      : displayTier === 'atencao'
                                        ? 'text-amber-300'
                                        : 'text-rose-400'
                                  }`}
                                >
                                  {formatBrl(displayLucroLiquido)}
                                </span>
                                <ProfitBreakdownTooltip
                                  precoPromocao={displayDealPrice}
                                  comissaoValor={displayComissaoValor}
                                  comissaoPct={displayComissaoPct}
                                  taxaFixa={displayTaxaFixa}
                                  reducaoTarifaMl={displayReducaoTarifaMl}
                                  reducaoTarifaIndisponivelMotivo={activeOption.reducaoTarifaIndisponivelMotivo ?? null}
                                  frete={custoShippingApi}
                                  voceRecebeMl={displayVoceRecebeMl ?? 0}
                                  impostoValor={displayImpostoValor}
                                  custoReal={activeOption.custo_real ?? 0}
                                  gastosUnitario={liveGastos}
                                  breakEvenPrice={displayBreakEvenPrice}
                                  lucroLiquido={displayLucroLiquido}
                                  margemPct={displayMargemPct ?? 0}
                                  tier={displayTier}
                                  voceRecebeMlOrigem={displayVoceRecebeMlOrigem}
                                  tarifaOrigem={displayTarifaOrigem}
                                  freteOrigem={displayFreteOrigem}
                                  freteCotacaoEstimada={displayFreteCotacaoEstimada}
                                  missingFeeParams={displayMissingFeeParams}
                                />
                              </div>
                              <div
                                className={`text-[11px] ${
                                  displayTier === 'favoravel'
                                    ? 'text-emerald-300/90'
                                    : displayTier === 'atencao'
                                      ? 'text-amber-200/90'
                                      : 'text-rose-300/90'
                                }`}
                              >
                                Margem: {(displayMargemPct ?? 0).toFixed(1)}%
                              </div>
                              {displayBreakEvenPrice !== null && (
                                <div className="text-[10px] font-semibold text-amber-300/90">
                                  Preço-Piso: {formatBrl(displayBreakEvenPrice)}
                                </div>
                              )}
                              {typeof activeOption.preco_ideal === 'number' &&
                                activeOption.preco_ideal > 0 && (
                                  <div className="text-[11px] font-semibold text-sky-300">
                                    Ideal: {formatBrl(activeOption.preco_ideal)}
                                  </div>
                                )}
                            </div>
                          ) : (
                            <span className="font-sans text-[11px] text-amber-200">
                              Aguardando retorno da API ML
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-3.5 font-sans">
                          <div className="flex flex-col items-start gap-1.5">
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                                isStarted
                                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                                  : 'border-amber-500/45 bg-amber-500/15 text-amber-200'
                              }`}
                            >
                              {isStarted
                                ? '✅ Você já ativou'
                                : '🔥 Promoção Válida - Ativar'}
                            </span>

                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                                displayTier === 'indisponivel'
                                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                                  : displayTier === 'sem_custo'
                                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                                    : displayTier === 'prejuizo'
                                      ? 'border-rose-500/45 bg-rose-500/15 text-rose-300'
                                      : displayTier === 'atencao' || displayEmPrejuizo
                                        ? 'border-amber-500/45 bg-amber-500/15 text-amber-200'
                                        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              }`}
                            >
                              {displayTier === 'indisponivel'
                                ? '⏳ Aguardando retorno da API ML'
                                : displayTier === 'sem_custo'
                                  ? '⚠️ Sem Custo'
                                  : displayTier === 'prejuizo'
                                    ? '🔴 Em Prejuízo'
                                    : displayTier === 'atencao' || displayEmPrejuizo
                                      ? `🟠 Abaixo da Meta${
                                          activeOption.meta_lucro_label
                                            ? ` (${activeOption.meta_lucro_label})`
                                            : ''
                                        }`
                                      : '🟢 Válida com Lucro'}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 pl-3 pr-4 text-right font-sans whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onRunProfitDiagnosis({
                                  itemId: activeOption.itemId,
                                  contaId: activeOption.contaId,
                                  precoPromocional: displayDealPrice,
                                  promocaoNome: activeOption.promocaoNome,
                                })
                              }
                              data-testid={`promo-ai-diagnosis-${group.itemId}`}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-amber-400/45 bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
                              title="Gerar diagnóstico acionável de lucro"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              Diagnóstico IA
                            </button>
                            {literalPermalink ? (
                              <a
                                href={literalPermalink}
                                target="_blank"
                                rel="noopener noreferrer"
                                data-testid={`promo-open-listing-${group.itemId}`}
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20"
                              >
                                Abrir Anúncio ↗
                              </a>
                            ) : (
                              <span
                                title="Permalink oficial indisponível para este item"
                                className="inline-flex min-h-[34px] cursor-not-allowed items-center rounded-xl border border-slate-700 bg-slate-900/50 px-3 py-1.5 text-xs text-slate-500"
                              >
                                Sem Link
                              </span>
                            )}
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
    </div>
  );
}
