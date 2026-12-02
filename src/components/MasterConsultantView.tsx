import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  CONSULTANT_QUICK_PROMPTS,
  safeFetchJson,
  type ChatHistoryMessage,
  type ConsultantContextMeta,
  type DataOriginType,
} from '../utils/ecommerceLogic';
import { DataOriginBadge } from './DataOriginBadge';

interface MasterConsultantViewProps {
  authToken: string;
  usuario: string;
  nomeExibicao: string;
  listingsCount: number;
  competitorsCount: number;
  catalogsCount: number;
  sweepsCount: number;
  inventoryCount: number;
  drawerMode?: boolean;
  onCloseDrawer?: () => void;
}

function renderInlineBoldSegments(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedConsultantText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-200">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }
        const isBullet =
          trimmed.startsWith('•') ||
          trimmed.startsWith('- ') ||
          trimmed.startsWith('* ');
        if (isBullet) {
          const cleanLine = trimmed.replace(/^[•*-]\s*/, '');
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-0.5 text-sky-400">•</span>
              <span className="flex-1">{renderInlineBoldSegments(cleanLine)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBoldSegments(trimmed)}</p>;
      })}
    </div>
  );
}

export function MasterConsultantView({
  authToken,
  usuario,
  nomeExibicao,
  listingsCount,
  competitorsCount,
  catalogsCount,
  sweepsCount,
  inventoryCount,
  drawerMode = false,
  onCloseDrawer,
}: MasterConsultantViewProps) {
  const [messages, setMessages] = useState<ChatHistoryMessage[]>([]);
  const [contextMeta, setContextMeta] = useState<ConsultantContextMeta>({
    meusAnunciosCount: listingsCount,
    concorrentesCount: competitorsCount,
    catalogosCount: catalogsCount,
    varredurasCount: sweepsCount,
    estoqueCount: inventoryCount,
  });
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [inputText, setInputText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastModelLabel, setLastModelLabel] = useState(
    'gemini-2.5-flash-lite (Grátis)'
  );
  const [lastOrigin, setLastOrigin] = useState<DataOriginType>('estimativa');

  const feedEndRef = useRef<HTMLDivElement | null>(null);

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    setErrorMsg('');
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        messages?: ChatHistoryMessage[];
        contextMeta?: ConsultantContextMeta;
        error?: string;
      }>('/api/consultant/history', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
      });
      const data = res.data || {};
      if (!res.ok) {
        setErrorMsg(
          res.error ||
            'Não foi possível carregar o histórico privado da aba Chat_Historico.'
        );
        return;
      }
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      if (data.contextMeta) {
        setContextMeta(data.contextMeta);
      }
    } catch {
      setErrorMsg(
        'Erro de conexão ao consultar histórico na aba Chat_Historico.'
      );
    } finally {
      setLoadingHistory(false);
    }
  }, [authToken]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const sendQuestion = async (rawQuestion: string) => {
    const clean = rawQuestion.trim();
    if (clean.length < 2 || sending) return;

    setErrorMsg('');
    setInfoMsg('');
    setSending(true);

    const optimisticUserMsg: ChatHistoryMessage = {
      id: `pending-user-${Date.now()}`,
      usuario,
      dataHora: 'Enviando agora...',
      autor: 'Usuario',
      mensagem: clean,
    };
    setMessages((prev) => [...prev, optimisticUserMsg].slice(-50));
    if (rawQuestion === inputText) {
      setInputText('');
    }

    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        messages?: ChatHistoryMessage[];
        contextMeta?: ConsultantContextMeta;
        modelUsed?: string;
        origemDados?: DataOriginType;
        error?: string;
      }>('/api/consultant/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'Accept-Language': 'pt-BR,pt;q=0.9',
        },
        body: JSON.stringify({ message: clean }),
      });

      const data = res.data || {};
      if (!res.ok || !Array.isArray(data.messages)) {
        setMessages((prev) =>
          prev.filter((m) => m.id !== optimisticUserMsg.id)
        );
        setErrorMsg(
          res.error ||
            'Falha ao consultar o Consultor Mestre e salvar em Chat_Historico.'
        );
        return;
      }

      setMessages(data.messages);
      if (data.contextMeta) {
        setContextMeta(data.contextMeta);
      }
      if (data.modelUsed) {
        setLastModelLabel(`${data.modelUsed} (Grátis)`);
      }
      if (data.origemDados) {
        setLastOrigin(data.origemDados);
      }
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
      setErrorMsg('Erro de comunicação com o servidor do Consultor Mestre.');
    } finally {
      setSending(false);
    }
  };

  const handleClearHistory = async () => {
    if (clearing) return;
    setClearing(true);
    setErrorMsg('');
    setInfoMsg('');
    try {
      const res = await safeFetchJson<{
        ok?: boolean;
        deletedCount?: number;
        error?: string;
      }>('/api/consultant/history', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = res.data || {};
      if (!res.ok) {
        setErrorMsg(
          res.error || 'Não foi possível limpar o histórico da planilha.'
        );
        return;
      }
      setMessages([]);
      setConfirmClear(false);
      setInfoMsg(
        data.deletedCount && data.deletedCount > 0
          ? `${data.deletedCount} mensagens removidas da aba Chat_Historico para @${usuario}.`
          : `Histórico privado de @${usuario} limpo com sucesso.`
      );
    } catch {
      setErrorMsg('Erro de conexão ao limpar histórico da aba Chat_Historico.');
    } finally {
      setClearing(false);
    }
  };

  const handleCopyMessage = async (msg: ChatHistoryMessage) => {
    try {
      await navigator.clipboard.writeText(msg.mensagem);
      setCopiedId(msg.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === msg.id ? null : prev));
      }, 2000);
    } catch {
      // Sem permissão de clipboard no navegador
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(inputText);
  };

  return (
    <div
      className={
        drawerMode
          ? 'flex h-full min-h-0 flex-col bg-[#0B0F19]'
          : 'space-y-4'
      }
    >
      {/* Painel Superior de Contexto Real + Proveniência + Limpeza */}
      <section
        className={
          drawerMode
            ? 'shrink-0 border-b border-[#334155] bg-slate-950/85 px-4 py-3.5'
            : 'glass-card rounded-2xl p-5'
        }
      >
        <div
          className={
            drawerMode
              ? 'flex items-start justify-between gap-3'
              : 'flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'
          }
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-bold text-slate-100">
                <Bot className="h-5 w-5 shrink-0 text-sky-400" />
                <span className="truncate">
                  Consultor IA · {nomeExibicao}
                </span>
              </h2>
              {!drawerMode && (
                <DataOriginBadge
                  origin="leitura_direta"
                  detail="Planilha + Chat_Historico"
                />
              )}
              <DataOriginBadge origin={lastOrigin} detail={lastModelLabel} />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Conectado aos dados privados de{' '}
              <strong className="text-slate-200">@{usuario}</strong> · últimas 50
              mensagens salvas em Chat_Historico (BRL R$).
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                disabled={clearing || loadingHistory || messages.length === 0}
                data-testid="clear-chat-history-btn"
                title="Limpar histórico privado"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className={drawerMode ? 'hidden sm:inline' : ''}>
                  Limpar Histórico
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-950/50 px-2.5 py-1">
                <span className="text-[11px] font-medium text-rose-200">
                  Apagar?
                </span>
                <button
                  type="button"
                  onClick={() => void handleClearHistory()}
                  disabled={clearing}
                  data-testid="confirm-clear-chat-btn"
                  className="rounded bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-slate-950 hover:bg-rose-400 disabled:opacity-50"
                >
                  {clearing ? '...' : 'Sim'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  disabled={clearing}
                  className="rounded border border-slate-600 px-2 py-0.5 text-[11px] font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Não
                </button>
              </div>
            )}

            {drawerMode && onCloseDrawer && (
              <button
                type="button"
                onClick={onCloseDrawer}
                aria-label="Fechar Consultor IA"
                data-testid="close-consultant-drawer-btn"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#334155] text-slate-400 transition hover:border-slate-500 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Resumo do Contexto Operacional Injetado */}
        <div
          className={
            drawerMode
              ? 'mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400'
              : 'mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-5'
          }
        >
          {drawerMode ? (
            <>
              <span>
                Anúncios:{' '}
                <strong className="font-tabular text-sky-300">
                  {contextMeta.meusAnunciosCount}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Concorrentes:{' '}
                <strong className="font-tabular text-amber-300">
                  {contextMeta.concorrentesCount}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Catálogos:{' '}
                <strong className="font-tabular text-indigo-300">
                  {contextMeta.catalogosCount}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Varreduras:{' '}
                <strong className="font-tabular text-emerald-300">
                  {contextMeta.varredurasCount}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Estoque:{' '}
                <strong className="font-tabular text-slate-100">
                  {contextMeta.estoqueCount} SKUs
                </strong>
              </span>
            </>
          ) : (
            <>
              <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 px-3 py-2">
                <div className="text-[11px] text-slate-400">Meus Anúncios</div>
                <div className="font-tabular mt-0.5 text-sm font-bold text-sky-300">
                  {contextMeta.meusAnunciosCount}
                </div>
              </div>
              <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 px-3 py-2">
                <div className="text-[11px] text-slate-400">Concorrentes</div>
                <div className="font-tabular mt-0.5 text-sm font-bold text-amber-300">
                  {contextMeta.concorrentesCount}
                </div>
              </div>
              <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 px-3 py-2">
                <div className="text-[11px] text-slate-400">Catálogos</div>
                <div className="font-tabular mt-0.5 text-sm font-bold text-indigo-300">
                  {contextMeta.catalogosCount}
                </div>
              </div>
              <div className="rounded-xl border border-[#334155]/80 bg-slate-900/75 px-3 py-2">
                <div className="text-[11px] text-slate-400">Varreduras</div>
                <div className="font-tabular mt-0.5 text-sm font-bold text-emerald-300">
                  {contextMeta.varredurasCount}
                </div>
              </div>
              <div className="col-span-2 rounded-xl border border-[#334155]/80 bg-slate-900/75 px-3 py-2 sm:col-span-1">
                <div className="text-[11px] text-slate-400">Estoque_Custos</div>
                <div className="font-tabular mt-0.5 text-sm font-bold text-slate-100">
                  {contextMeta.estoqueCount} SKUs
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className={
            drawerMode
              ? 'mx-4 mt-3 shrink-0 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200'
              : 'rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200'
          }
        >
          {errorMsg}
        </div>
      )}

      {infoMsg && (
        <div
          role="status"
          className={
            drawerMode
              ? 'mx-4 mt-3 shrink-0 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200'
              : 'rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-200'
          }
        >
          {infoMsg}
        </div>
      )}

      {/* Área Principal do Chat + Atalhos + Input */}
      <section
        className={
          drawerMode
            ? 'flex min-h-0 flex-1 flex-col overflow-hidden'
            : 'glass-card flex flex-col overflow-hidden rounded-2xl'
        }
      >
        <div
          data-testid="consultant-messages-feed"
          className={
            drawerMode
              ? 'min-h-0 flex-1 space-y-4 overflow-y-auto p-4'
              : 'h-[440px] space-y-4 overflow-y-auto p-5'
          }
        >
          {loadingHistory ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
              <span>
                Carregando últimas 50 mensagens de @{usuario} na aba
                Chat_Historico...
              </span>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-4 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-500/30 bg-sky-500/10 text-sky-400">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="font-display text-sm font-bold text-slate-100">
                Seu Consultor Mestre está pronto, {nomeExibicao}!
              </h3>
              <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-slate-400">
                Todas as perguntas e respostas ficam salvas na sua memória
                privada da planilha (<strong className="text-slate-300">Chat_Historico</strong>
                ). Clique em um dos 4 atalhos rápidos abaixo ou faça uma
                pergunta sobre lucros em R$, preços, ROAS ou concorrentes.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.autor === 'Usuario';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl border px-4 py-3 sm:max-w-[80%] ${
                      isUser
                        ? 'border-sky-500/40 bg-sky-500/15 text-slate-100'
                        : 'border-[#334155] bg-slate-900/90 text-slate-200'
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-4 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold ${
                          isUser ? 'text-sky-300' : 'text-emerald-300'
                        }`}
                      >
                        {isUser ? (
                          <User className="h-3.5 w-3.5" />
                        ) : (
                          <Bot className="h-3.5 w-3.5" />
                        )}
                        {isUser ? `@${usuario}` : '🤖 Consultor Mestre'}
                      </span>

                      <div className="flex items-center gap-2 text-slate-400">
                        <span className="font-tabular">{msg.dataHora}</span>
                        {!isUser && (
                          <button
                            type="button"
                            onClick={() => void handleCopyMessage(msg)}
                            title="Copiar recomendação"
                            className="inline-flex items-center gap-1 rounded-md border border-[#334155] bg-slate-800/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-300 hover:border-sky-400 hover:text-white"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-400" />
                                Copiado
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copiar
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {isUser ? (
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-100">
                        {msg.mensagem}
                      </p>
                    ) : (
                      <FormattedConsultantText text={msg.mensagem} />
                    )}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2.5 rounded-2xl border border-[#334155] bg-slate-900/90 px-4 py-3 text-xs text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                <span>
                  Lendo sua planilha (@{usuario}) e calculando recomendações em
                  R$...
                </span>
              </div>
            </div>
          )}

          <div ref={feedEndRef} />
        </div>

        {/* 4 Botões de Sugestão Rápida + Campo de Pergunta */}
        <div
          className={`shrink-0 border-t border-[#334155]/80 bg-slate-950/85 ${
            drawerMode ? 'p-3.5' : 'p-4'
          }`}
        >
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {CONSULTANT_QUICK_PROMPTS.map((promptText, idx) => (
              <button
                key={promptText}
                type="button"
                disabled={sending || loadingHistory}
                data-testid={`quick-prompt-${idx}`}
                onClick={() => void sendQuestion(promptText)}
                className="inline-flex min-h-[32px] items-center rounded-lg border border-[#334155] bg-slate-900/85 px-2.5 py-1 text-left text-[11px] font-medium text-slate-200 transition hover:border-sky-400 hover:bg-slate-800 hover:text-sky-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {promptText}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
            <textarea
              rows={2}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendQuestion(inputText);
                }
              }}
              maxLength={2000}
              disabled={sending}
              placeholder="Pergunte sobre lucros em R$, margem de anúncios, concorrentes, ROAS ou novos kits..."
              aria-label="Mensagem para o Consultor Mestre"
              className="min-h-[48px] flex-1 resize-none rounded-xl border border-[#334155] bg-slate-900/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-400 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || inputText.trim().length < 2}
              data-testid="send-consultant-btn"
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Perguntar
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
