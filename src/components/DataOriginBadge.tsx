import type { DataOriginType } from '../utils/ecommerceLogic';

interface DataOriginBadgeProps {
  origin: DataOriginType;
  detail?: string;
  className?: string;
}

export function DataOriginBadge({
  origin,
  detail,
  className = '',
}: DataOriginBadgeProps) {
  const isDirect = origin === 'leitura_direta';
  const label = isDirect ? '🟢 Leitura Direta' : '🟡 Estimativa';
  const colorClasses = isDirect
    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
    : 'border-amber-500/40 bg-amber-500/10 text-amber-300';

  return (
    <span
      title={detail || (isDirect ? 'Coleta direta verificada' : 'Projeção/estimativa analítica')}
      data-origin={origin}
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${colorClasses} ${className}`}
    >
      <span>{label}</span>
      {detail ? <span className="font-normal opacity-80">· {detail}</span> : null}
    </span>
  );
}
