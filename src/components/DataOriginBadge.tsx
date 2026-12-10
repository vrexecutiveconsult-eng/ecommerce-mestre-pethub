import type { DataOriginType } from '../utils/ecommerceLogic';

interface DataOriginBadgeProps {
  origin: DataOriginType;
  detail?: string;
  className?: string;
  pulse?: boolean;
}

export function DataOriginBadge({
  origin,
  detail,
  className = '',
  pulse = true,
}: DataOriginBadgeProps) {
  const isDirect = origin === 'leitura_direta';
  const label = isDirect ? '🟢 Leitura Direta' : '🟡 Estimativa';
  const colorClasses = isDirect
    ? `border-emerald-500/40 bg-emerald-500/10 text-emerald-300 ${pulse ? 'badge-pulse-glow' : ''}`
    : 'border-amber-500/40 bg-amber-500/10 text-amber-300';

  return (
    <span
      title={detail || (isDirect ? 'Coleta direta verificada' : 'Projeção/estimativa analítica')}
      data-origin={origin}
      className={`relative inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap transition-all duration-300 ${colorClasses} ${className}`}
    >
      {isDirect && pulse && (
        <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70"></span>
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
        </span>
      )}
      <span>{label}</span>
      {detail ? <span className="font-normal opacity-80">· {detail}</span> : null}
    </span>
  );
}

