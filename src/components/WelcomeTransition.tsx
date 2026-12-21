import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, BookOpen } from 'lucide-react';
import {
  getDailyGreeting,
  getDailyMessageByOffset,
} from '../utils/dailyMessages';
import { OptimaSellerLogo } from './OptimaSellerLogo';

interface WelcomeTransitionProps {
  onComplete: () => void;
  durationMs?: number;
}

export function WelcomeTransition({
  onComplete,
  durationMs = 2600,
}: WelcomeTransitionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [progress, setProgress] = useState(0);

  const greeting = useMemo(() => getDailyGreeting(), []);
  const message = useMemo(() => getDailyMessageByOffset(0), []);

  useEffect(() => {
    const start = Date.now();
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setProgress(pct);
    }, 30);

    const timer = window.setTimeout(() => {
      onComplete();
    }, durationMs);

    return () => {
      window.clearInterval(tick);
      window.clearTimeout(timer);
    };
  }, [durationMs, onComplete]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onComplete}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          onComplete();
        }
      }}
      data-testid="welcome-transition-screen"
      aria-label="Tela de boas-vindas OptimaSeller. Clique para entrar agora."
      className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center overflow-hidden bg-[#090D16] px-6 py-10 text-slate-100 focus:outline-none"
    >
      {/* Iluminação radial esmeralda/ciano */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 22% 24%, rgba(16, 185, 129, 0.18) 0%, transparent 44%), radial-gradient(circle at 78% 74%, rgba(6, 182, 212, 0.16) 0%, transparent 44%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148, 163, 184, 0.3) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <motion.div
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-2xl text-center"
      >
        <div className="mb-8 flex justify-center">
          <OptimaSellerLogo size="lg" showSubtitle />
        </div>

        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[44px]">
          {greeting}
        </h1>

        <div className="mx-auto mt-7 max-w-xl rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-left shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-2xl sm:p-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              <BookOpen className="h-3.5 w-3.5" />
              Palavra & Mentalidade do Dia
            </span>
            <span className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
              {message.referencia}
            </span>
          </div>

          <p className="text-base italic leading-relaxed text-slate-100 sm:text-lg">
            “{message.palavra}”
          </p>

          <p className="mt-4 border-t border-white/10 pt-3.5 text-sm font-semibold text-emerald-300">
            {message.mentalidade}
          </p>
        </div>

        <div className="mx-auto mt-8 max-w-sm space-y-3">
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-cyan-400 transition-[width] duration-75 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onComplete();
            }}
            data-testid="welcome-skip-btn"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-emerald-400/40 hover:bg-white/[0.07] hover:text-white"
          >
            Entrar agora
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
