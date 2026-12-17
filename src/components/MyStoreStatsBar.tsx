import { formatBrl, type MyStoreGlobalStats } from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';

interface MyStoreStatsBarProps {
  storeName: string;
  stats: MyStoreGlobalStats;
  loading?: boolean;
  hasConnectedOAuth?: boolean;
  realVisits24h?: number;
  realConversion30dPct?: number;
}

export function MyStoreStatsBar({
  storeName,
  stats,
  loading = false,
  hasConnectedOAuth = false,
  realVisits24h,
  realConversion30dPct,
}: MyStoreStatsBarProps) {
  const profitClass =
    stats.lucroLiquidoReal >= 0 ? 'text-emerald-400' : 'text-rose-400';

  return (
    <section
      aria-label="Minha Loja Estatísticas Gerais"
      data-testid="minha-loja-stats-bar"
      className="border-b border-[#334155] bg-[#0F172A]/85 px-5 py-2.5 backdrop-blur-md lg:px-8"
    >
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold tracking-tight text-slate-100 whitespace-nowrap">
          <span>🏪 Minha Loja (Estatísticas Gerais) · {storeName}</span>
          {hasConnectedOAuth && (
            <DataOriginBadge origin="leitura_direta" detail="OAuth ML" />
          )}
          {loading && (
            <span className="text-[11px] font-normal text-sky-300">
              · Sincronizando...
            </span>
          )}
        </div>

        <div className="font-tabular flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-slate-400">Anúncios Ativos:</span>
            <strong
              data-testid="store-stat-anuncios"
              className="text-slate-100"
            >
              {stats.anunciosAtivos}
            </strong>
          </div>

          {typeof realVisits24h === 'number' && hasConnectedOAuth && (
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">Visitas (24h):</span>
              <strong
                data-testid="store-stat-visitas-24h"
                className="text-sky-300"
              >
                {realVisits24h.toLocaleString('pt-BR')}
              </strong>
            </div>
          )}

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-slate-400">Vendas (24h):</span>
            <strong data-testid="store-stat-vendas" className="text-emerald-300">
              {stats.vendasHoje} un.
            </strong>
          </div>

          {typeof realConversion30dPct === 'number' && hasConnectedOAuth && (
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">Conversão (30d):</span>
              <strong
                data-testid="store-stat-conversao-30d"
                className="text-amber-300"
              >
                {realConversion30dPct.toFixed(2)}%
              </strong>
            </div>
          )}

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-slate-400">Faturamento Bruto:</span>
            <strong
              data-testid="store-stat-faturamento"
              className="text-slate-100"
            >
              {formatBrl(stats.faturamentoBruto)}
            </strong>
          </div>

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-slate-400">Lucro Líquido Real:</span>
            <strong data-testid="store-stat-lucro" className={profitClass}>
              {formatBrl(stats.lucroLiquidoReal)}
            </strong>
          </div>

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-slate-400">Ticket Médio:</span>
            <strong data-testid="store-stat-ticket" className="text-slate-100">
              {formatBrl(stats.ticketMedio)}
            </strong>
          </div>

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-slate-400">% no Full:</span>
            <strong data-testid="store-stat-full" className="text-emerald-300">
              {stats.pctFull.toFixed(1)}%
            </strong>
          </div>

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-slate-400">% Catálogo (Buy Box):</span>
            <strong
              data-testid="store-stat-catalogo"
              className="text-sky-300"
            >
              {stats.pctCatalogo.toFixed(1)}%
            </strong>
          </div>
        </div>
      </div>
    </section>
  );
}
