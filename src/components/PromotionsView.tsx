import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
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
  getMlListingTypeBadgeInfo,
  groupPromotionsByMlbId,
  groupPromotionsByModality,
  resolveRealListingDisplayTitle,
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
  const [broken, setBroken] = useState(false);
  const safeSrc = useMemo(() => {
    const clean = String(src || '').trim();
    if (!clean) return '';
    if (clean.startsWith('//')) return `https:${clean}`;
    return clean.startsWith('http://') ? `https://${clean.slice(7)}` : clean;
  }, [src]);

  const fallbackInitials = useMemo(() => {
    const words = String(alt || 'ML')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : String(alt || 'ML').slice(0, 2).toUpperCase();
  }, [alt]);

  if (!safeSrc || broken) {
    return (
      <div
        className="flex w-12 h-12 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-slate-900/90 text-[11px] font-bold tracking-wider text-slate-400"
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
      onError={() => setBroken(true)}
      className="w-12 h-12 shrink-0 rounded-lg object-cover border border-white/10 bg-slate-950"
    />
  );
}

function getCampaignOptionKey(opt: MlPromocaoRealItem): string {
  return `${opt.promocaoId}::${opt.promocaoNome}::${opt.deal_price.toFixed(2)}::${opt.status}`;
}

export function PromotionsView({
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

        {promosError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {promosError}
          </div>
        )}
      </div>

      {hasConnectedOAuth && (
        <div className="glass-card overflow-hidden rounded-2xl">
          {promosLoading && groupedPromos.length === 0 ? (
            <div className="flex items-center justify-center gap-2 p-10 text-xs text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
              Consultando promoções reais em /seller-promotions no Mercado Livre...
            </div>
          ) : visibleRows.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              {groupedPromos.length === 0
                ? 'Nenhuma promoção ativa ou elegível retornada para esta conta no momento.'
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
                                  {activeOption.promocaoNome}
                                </span>
                              </div>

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
                                      const optProfit =
                                        opt.status_custo === 'Com Custo' &&
                                        opt.lucro_liquido !== null
                                          ? formatBrl(opt.lucro_liquido)
                                          : 'Sem custo';
                                      const optProfitTone =
                                        opt.status_custo !== 'Com Custo'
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
                                            {opt.promocaoNome}
                                          </span>
                                          {opt.status === 'started' && (
                                            <span className="font-sans rounded bg-emerald-500/20 px-1 py-0.2 text-[9px] font-bold text-emerald-300">
                                              Ativa
                                            </span>
                                          )}
                                          <span className="font-semibold text-amber-300">
                                            -{opt.desconto_pct.toFixed(1)}%
                                          </span>
                                          <span className="text-slate-400">·</span>
                                          <span className={`font-bold ${optProfitTone}`}>
                                            {optProfit}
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
                          <div className="text-[11px] text-slate-400 line-through">
                            {formatBrl(activeOption.original_price)}
                          </div>
                          <div className="text-sm font-bold text-amber-300">
                            {formatBrl(activeOption.deal_price)}
                          </div>
                          {activeOption.desconto_pct > 0 && (
                            <span className="text-[10px] font-semibold text-emerald-300">
                              -{activeOption.desconto_pct.toFixed(1)}% OFF
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-3.5 text-right whitespace-nowrap text-slate-300">
                          <div className="font-medium text-slate-200">
                            Tarifa ML: {formatBrl(activeOption.tarifa_ml)}
                          </div>
                          {typeof activeOption.comissaoPct === 'number' &&
                            activeOption.comissaoPct > 0 && (
                              <div className="text-[10px] text-slate-400">
                                Comissão {activeOption.comissaoPct.toFixed(1)}% + Taxa Fixa{' '}
                                {formatBrl(activeOption.taxaFixa ?? 0)}
                              </div>
                            )}
                          <div className="text-[11px] text-slate-300">
                            Frete Oficial ML: {formatBrl(activeOption.frete)}
                            {activeOption.frete === 0 &&
                              (activeOption.freteFonte === 'buyer_pays' ||
                                activeOption.freeShipping === false) && (
                                <span className="ml-1 text-[10px] text-slate-400">
                                  (Comprador)
                                </span>
                              )}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Imposto: {formatBrl(activeOption.imposto_valor)}
                            {typeof activeOption.gastos === 'number' &&
                              activeOption.gastos > 0 && (
                                <span className="ml-1.5 text-amber-300">
                                  · Gastos: {formatBrl(activeOption.gastos)}/un.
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
                          {activeOption.status_custo === 'Com Custo' &&
                          activeOption.lucro_liquido !== null ? (
                            <div>
                              <div
                                className={`text-sm font-bold ${
                                  activeOption.lucro_liquido > 0 && !activeOption.em_prejuizo
                                    ? 'text-emerald-400'
                                    : activeOption.lucro_liquido > 0
                                      ? 'text-amber-300'
                                      : 'text-rose-400'
                                }`}
                              >
                                {formatBrl(activeOption.lucro_liquido)}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                Margem: {(activeOption.margem_real ?? 0).toFixed(1)}%
                              </div>
                              {typeof activeOption.preco_ideal === 'number' &&
                                activeOption.preco_ideal > 0 && (
                                  <div className="text-[11px] font-semibold text-sky-300">
                                    Ideal: {formatBrl(activeOption.preco_ideal)}
                                  </div>
                                )}
                            </div>
                          ) : (
                            <span className="font-sans text-[11px] text-slate-500">
                              Aguardando custo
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
                                activeOption.status_custo === 'Sem Custo'
                                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                                  : activeOption.lucro_liquido !== null &&
                                      activeOption.lucro_liquido <= 0
                                    ? 'border-rose-500/45 bg-rose-500/15 text-rose-300'
                                    : activeOption.em_prejuizo
                                      ? 'border-amber-500/45 bg-amber-500/15 text-amber-200'
                                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              }`}
                            >
                              {activeOption.status_custo === 'Sem Custo'
                                ? '⚠️ Cadastrar Custo'
                                : activeOption.lucro_liquido !== null &&
                                    activeOption.lucro_liquido <= 0
                                  ? '🔴 Em Prejuízo'
                                  : activeOption.em_prejuizo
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
                                  precoPromocional: activeOption.deal_price,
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
