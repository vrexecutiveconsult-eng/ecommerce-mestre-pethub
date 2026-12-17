import { useState } from 'react';
import { Eye, EyeOff, Lock, LogIn, ShieldCheck, User } from 'lucide-react';
import { safeFetchJson } from '../utils/ecommerceLogic';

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
    <div className="app-canvas flex min-h-screen items-center justify-center bg-[#0B0F19] px-4 py-10 text-slate-200">
      <div className="glass-card w-full max-w-md rounded-2xl border border-[#334155] p-7 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/40 bg-sky-500/15 text-sky-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-extrabold tracking-tight text-slate-50">
              Radar Pet Pro
            </h1>
            <p className="text-xs font-medium text-sky-300">
              Inteligência & Gestão de E-commerce
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-400">
          Entre com suas credenciais para acessar o painel da sua operação.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
                placeholder="Seu usuário"
                className="min-h-[44px] w-full rounded-xl border border-[#334155] bg-slate-900/80 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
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
                className="min-h-[44px] w-full rounded-xl border border-[#334155] bg-slate-900/80 pl-10 pr-11 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-200"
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
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300"
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {loading ? 'Acessando painel...' : 'Entrar no Painel'}
          </button>
        </form>

        <div className="mt-5 border-t border-[#334155]/80 pt-3.5 text-center text-xs text-slate-500">
          Ambiente protegido • Sessão isolada por conta
        </div>
      </div>
    </div>
  );
}
