import { useMemo, useState } from 'react';
import { BookOpen, RefreshCw } from 'lucide-react';
import { getDailyMessageByOffset } from '../utils/dailyMessages';

interface DailyMessageBannerProps {
  variant: 'card' | 'bar';
  className?: string;
}

export function DailyMessageBanner({
  variant,
  className = '',
}: DailyMessageBannerProps) {
  const [offset, setOffset] = useState(0);
  const entry = useMemo(() => getDailyMessageByOffset(offset), [offset]);

  const handleNext = () => {
    setOffset((prev) => prev + 1);
  };

  if (variant === 'card') {
    return (
      <div
        data-testid="login-daily-message-card"
        className={`relative overflow-hidden rounded-2xl border border-emerald-400/20 bg-white/[0.03] p-4 backdrop-blur-xl ${className}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-emerald-400 to-cyan-400"
        />
        <div className="flex items-start justify-between gap-3 pl-2">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                Palavra & Mentalidade do Dia
              </span>
              <span className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300">
                {entry.referencia}
              </span>
            </div>
            <p className="text-xs italic leading-relaxed text-slate-200">
              “{entry.palavra}”
            </p>
            <p className="text-[11px] font-semibold text-emerald-200/90">
              {entry.mentalidade}
            </p>
          </div>
          <button
            type="button"
            onClick={handleNext}
            title="Ver outra frase"
            aria-label="Ver outra frase"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 transition hover:border-emerald-400/40 hover:bg-white/[0.06] hover:text-emerald-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="panel-daily-message-bar"
      className={`border-b border-white/[0.06] bg-[#0B101C]/70 px-5 py-1.5 lg:px-8 ${className}`}
    >
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-[11px]">
          <BookOpen className="h-3 w-3 shrink-0 text-emerald-400/90" />
          <span className="shrink-0 font-semibold text-cyan-300/90">
            {entry.referencia}
          </span>
          <span className="truncate italic text-slate-300">“{entry.palavra}”</span>
          <span className="hidden text-slate-600 xl:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden truncate text-emerald-300/80 xl:inline">
            {entry.mentalidade}
          </span>
        </div>
        <button
          type="button"
          onClick={handleNext}
          title="Ver outra frase"
          aria-label="Ver outra frase"
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-400 transition hover:bg-white/[0.05] hover:text-emerald-200"
        >
          <RefreshCw className="h-3 w-3" />
          <span className="hidden sm:inline">Trocar</span>
        </button>
      </div>
    </div>
  );
}
