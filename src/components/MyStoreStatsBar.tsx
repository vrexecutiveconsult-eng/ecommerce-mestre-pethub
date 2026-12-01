import { formatBrl, type MyStoreGlobalStats } from '../utils/ecommerceLogic';

interface MyStoreStatsBarProps {
  storeName: string;
  stats: MyStoreGlobalStats;
  loading?: boolean;
}

export function MyStoreStatsBar({
  storeName,
  stats,
  loading = false,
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
        <div className="flex items-center gap-2 text-xs font-bold tracking-tight text-slate-100 whitespace-nowrap">
          <span>🏪 Minha Loja (Estatísticas Gerais) · {storeName}</span>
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

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-slate-400">Vendas Hoje:</span>
            <strong data-testid="store-stat-vendas" className="text-sky-300">
              {stats.vendasHoje} un.
            </strong>
          </div>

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
