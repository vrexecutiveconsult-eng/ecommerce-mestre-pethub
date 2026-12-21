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
}: DataOriginBadgeProps) {
  const isDirect = origin === 'leitura_direta';
  const label = isDirect ? 'Leitura Direta' : 'Estimativa';
  const dotClass = isDirect ? 'bg-emerald-400' : 'bg-amber-400';
  const colorClasses = isDirect
    ? 'border-emerald-500/25 bg-emerald-500/[0.07] text-emerald-300'
    : 'border-amber-500/25 bg-amber-500/[0.07] text-amber-300';

  return (
    <span
      title={detail || (isDirect ? 'Coleta direta verificada' : 'Projeção/estimativa analítica')}
      data-origin={origin}
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${colorClasses} ${className}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
      <span>{label}</span>
      {detail ? <span className="font-normal text-slate-400">· {detail}</span> : null}
    </span>
  );
}

