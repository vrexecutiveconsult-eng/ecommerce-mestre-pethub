import { useState } from 'react';
import {
  Activity,
  BarChart3,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  ShieldCheck,
  TrendingUp,
  User,
} from 'lucide-react';
import { safeFetchJson } from '../utils/ecommerceLogic';
import { OptimaSellerLogo } from './OptimaSellerLogo';

export interface AuthUserSession {
  token: string;
  user: {
    usuario: string;
    nomeExibicao: string;
  };
}

interface LoginViewProps {
  onLoginSuccess: (session: AuthUserSession) => void;
}

const VALUE_PILLARS = [
  {
    icon: Activity,
    title: 'Leitura Direta Oficial',
    description:
      'Indicadores de vendas, visitas, pedidos e reputação sincronizados diretamente dos canais oficiais.',
  },
  {
    icon: BarChart3,
    title: 'Lucro Líquido Real por SKU',
    description:
      'Apuração exata descontando custo médio, tarifas, fretes, impostos e despesas operacionais.',
  },
  {
    icon: TrendingUp,
    title: 'Inteligência de Ads & Promoções',
    description:
      'Priorize automaticamente onde estancar perdas, evitar rupturas e escalar campanhas rentáveis.',
  },
];

export function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = usuario.trim();
    const cleanPass = senha.trim();
    if (!cleanUser || !cleanPass) {
      setErrorMsg('Informe Usuário e Senha para acessar.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await safeFetchJson<{
        token?: string;
        user?: { usuario: string; nomeExibicao: string };
        error?: string;
      }>('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({ usuario: cleanUser, senha: cleanPass }),
      });

      const payload = res.data || {};
      if (!res.ok || !payload.token || !payload.user) {
        setErrorMsg(
          res.error || 'Usuário ou senha incorretos. Verifique suas credenciais.'
        );
        return;
      }

      onLoginSuccess({
        token: payload.token,
        user: payload.user,
      });
    } catch {
      setErrorMsg(
        'Não foi possível conectar ao servidor de autenticação. Tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#090D16] text-slate-200">
      {/* Iluminação radial sutil esmeralda/ciano */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 15% 20%, rgba(16, 185, 129, 0.14) 0%, transparent 42%), radial-gradient(circle at 82% 18%, rgba(6, 182, 212, 0.12) 0%, transparent 40%), radial-gradient(circle at 50% 95%, rgba(16, 185, 129, 0.08) 0%, transparent 45%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148, 163, 184, 0.28) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl items-center px-5 py-10 sm:px-8 lg:px-10">
        <div className="grid w-full items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Coluna Esquerda: Marca, Headline e 3 Pilares Executivos */}
          <div className="space-y-8 lg:col-span-7">
            <OptimaSellerLogo size="lg" showSubtitle />

            <div className="space-y-4">
              <h1 className="font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-[42px]">
                Decisões de margem, estoque e escala baseadas em{' '}
                <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                  leitura direta.
                </span>
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-slate-400 sm:text-[15px]">
                Uma visão executiva única para acompanhar rentabilidade real, saúde da
                reputação, cobertura de estoque e retorno das suas campanhas em tempo real.
              </p>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-3">
              {VALUE_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 backdrop-blur-xl transition hover:border-emerald-400/30 hover:bg-white/[0.05]"
                  >
                    <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/25 bg-gradient-to-br from-emerald-500/15 to-cyan-500/10 text-emerald-300">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h2 className="font-display text-xs font-bold leading-snug text-white">
                      {pillar.title}
                    </h2>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Coluna Direita: Card de Acesso */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/10 bg-[#0D1322]/80 p-7 shadow-[0_24px_64px_rgba(0,0,0,0.45)] backdrop-blur-2xl sm:p-8">
              <div className="mb-6 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Acesso Seguro
                </div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                  Entrar na conta
                </h2>
                <p className="text-xs leading-relaxed text-slate-400">
                  Informe suas credenciais para acessar o painel executivo da sua operação.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-usuario"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Usuário
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="login-usuario"
                      type="text"
                      autoComplete="username"
                      value={usuario}
                      onChange={(e) => setUsuario(e.target.value)}
                      placeholder="Digite seu usuário"
                      className="min-h-[46px] w-full rounded-xl border border-white/10 bg-slate-950/60 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 transition focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-senha"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Senha
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="login-senha"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      placeholder="••••••••"
                      className="min-h-[46px] w-full rounded-xl border border-white/10 bg-slate-950/60 pl-10 pr-11 text-sm text-white placeholder:text-slate-500 transition focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-white/5 hover:text-white"
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200"
                  >
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_8px_24px_rgba(16,185,129,0.28)] transition hover:from-emerald-400 hover:to-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4" />
                  {loading ? 'Acessando painel...' : 'Acessar Painel'}
                </button>
              </form>

              <div className="mt-6 border-t border-white/10 pt-4 text-center text-[11px] font-medium text-slate-400">
                Ambiente protegido • Sessão isolada por conta
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
