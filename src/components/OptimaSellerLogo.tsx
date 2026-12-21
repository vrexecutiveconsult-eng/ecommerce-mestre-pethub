import { useId } from 'react';

interface OptimaSellerLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  iconOnly?: boolean;
  className?: string;
}

export function OptimaSellerLogo({
  size = 'md',
  showSubtitle = true,
  iconOnly = false,
  className = '',
}: OptimaSellerLogoProps) {
  const gradId = useId();

  const dim =
    size === 'lg'
      ? { box: 'h-11 w-11', title: 'text-2xl', sub: 'text-xs' }
      : size === 'sm'
        ? { box: 'h-8 w-8', title: 'text-[16px]', sub: 'text-[10px]' }
        : { box: 'h-9 w-9', title: 'text-lg', sub: 'text-[11px]' };

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <div
        className={`relative flex ${dim.box} shrink-0 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-emerald-500/20 via-cyan-500/15 to-slate-900 shadow-[0_0_24px_rgba(16,185,129,0.22)]`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full p-1.5"
        >
          <defs>
            <linearGradient
              id={gradId}
              x1="4"
              y1="30"
              x2="32"
              y2="6"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#22D3EE" />
            </linearGradient>
          </defs>
          {/* Minimalist geometric upward prism / stacked commerce bars */}
          <rect
            x="5"
            y="20"
            width="6"
            height="10"
            rx="2"
            fill={`url(#${gradId})`}
            fillOpacity="0.6"
          />
          <rect
            x="15"
            y="14"
            width="6"
            height="16"
            rx="2"
            fill={`url(#${gradId})`}
            fillOpacity="0.85"
          />
          <rect
            x="25"
            y="7"
            width="6"
            height="23"
            rx="2"
            fill={`url(#${gradId})`}
          />
          <path
            d="M7 14L17 8.5L26.5 4.5"
            stroke={`url(#${gradId})`}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {!iconOnly && (
        <div className="min-w-0 leading-tight">
          <div
            className={`font-display ${dim.title} font-extrabold tracking-tight text-white whitespace-nowrap`}
          >
            Optima
            <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
              Seller
            </span>
          </div>
          {showSubtitle && (
            <p
              className={`${dim.sub} truncate font-medium tracking-wide text-slate-400`}
            >
              Inteligência & Gestão de E-commerce
            </p>
          )}
        </div>
      )}
    </div>
  );
}
