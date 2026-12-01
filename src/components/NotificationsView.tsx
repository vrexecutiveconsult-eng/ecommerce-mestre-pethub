import { useCallback, useEffect, useState } from 'react';
import {
  BellRing,
  CheckCheck,
  Loader2,
  Save,
  Send,
  ShieldCheck,
  Webhook,
} from 'lucide-react';
import {
  safeFetchJson,
  type NotificationConfigRecord,
  type NotificationHistoryRow,
} from '../utils/ecommerceLogic';

interface NotificationsViewProps {
  authToken: string;
  usuario: string;
  nomeExibicao: string;
}

export function NotificationsView({
  authToken,
  usuario,
  nomeExibicao,
}: NotificationsViewProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [markingRead, setMarkingRead] = useState(false);

  const [config, setConfig] = useState<NotificationConfigRecord>({
    usuario,
    ativoGeral: true,
    telegramChatId: '',
    alertaEstoqueBaixo: true,
    limiteEstoque: 5,
    alertaPromocao: true,
    alertaVendaPico: true,
    limiteVendaHora: 5,
    alertaCatalogoFull: true,
    webhookUrl: '',
  });
  const [history, setHistory] = useState<NotificationHistoryRow[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [webhookFeedback, setWebhookFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    const res = await safeFetchJson<{
      config?: NotificationConfigRecord;
      history?: NotificationHistoryRow[];
      error?: string;
    }>('/api/notifications/config', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });
    setLoading(false);

    if (!res.ok || !res.data?.config) {
      setFeedback({
        ok: false,
        text:
          res.error ||
          'Não foi possível carregar preferências de Webhook na planilha.',
      });
      return;
    }

    setConfig(res.data.config);
    setHistory(Array.isArray(res.data.history) ? res.data.history : []);
  }, [authToken]);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const res = await safeFetchJson<{
      ok?: boolean;
      config?: NotificationConfigRecord;
      message?: string;
      error?: string;
    }>('/api/notifications/config', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(config),
    });

    setSaving(false);

    if (!res.ok || !res.data?.config) {
      setFeedback({
        ok: false,
        text:
          res.error ||
          'Falha ao salvar preferências na aba Config_Notificacoes.',
      });
      return;
    }

    setConfig(res.data.config);
    setFeedback({
      ok: true,
      text:
        res.data.message ||
        `Configurações de ${nomeExibicao} salvas em Config_Notificacoes!`,
    });
  };

  const handleTestWebhook = async () => {
    const cleanUrl = config.webhookUrl.trim();
    if (!cleanUrl) {
      setWebhookFeedback({
        ok: false,
        text: 'Informe uma URL de Webhook (ex: https://ntfy.sh/seu_topico) antes de testar.',
      });
      return;
    }

    setTestingWebhook(true);
    setWebhookFeedback(null);

    const res = await safeFetchJson<{
      ok?: boolean;
      message?: string;
      error?: string;
    }>('/api/notifications/test-webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ webhookUrl: cleanUrl }),
    });

    setTestingWebhook(false);

    if (!res.ok) {
      setWebhookFeedback({
        ok: false,
        text: res.error || 'Falha ao disparar teste para o Webhook informado.',
      });
      return;
    }

    setWebhookFeedback({
      ok: true,
      text:
        res.data?.message ||
        'Webhook testado e respondendo normalmente em tempo real!',
    });
  };

  const handleMarkAllRead = async () => {
    setMarkingRead(true);
    const res = await safeFetchJson<{ ok?: boolean; error?: string }>(
      '/api/notifications/mark-read',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      }
    );
    setMarkingRead(false);

    if (!res.ok) {
      setFeedback({
        ok: false,
        text: res.error || 'Erro ao marcar alertas como lidos.',
      });
      return;
    }

    setHistory((prev) => prev.map((row) => ({ ...row, lida: true })));
  };

  const unreadCount = history.filter((item) => !item.lida).length;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Coluna 1: Configuração Individual por Usuário (Config_Notificacoes) */}
      <form
        onSubmit={(e) => void handleSaveConfig(e)}
        className="glass-card space-y-5 rounded-2xl p-6 lg:col-span-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#334155]/70 pb-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
              Conta Isolada · {nomeExibicao} ({usuario})
            </span>
            <h2 className="font-display mt-1 text-lg font-semibold text-slate-100">
              Webhooks &amp; Alertas em Tempo Real
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Cada loja mantém seu próprio endpoint na coluna{' '}
              <code className="text-slate-200">Webhook_URL</code> da aba{' '}
              <code className="text-slate-200">Config_Notificacoes</code>.
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Anti-SSRF Ativo
          </span>
        </div>

        {loading ? (
          <div className="flex items-center gap-2.5 py-6 text-sm text-slate-300">
            <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
            Carregando preferências da planilha...
          </div>
        ) : (
          <>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#334155] bg-slate-900/65 px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-slate-100">
                  Ativar Monitoramento de Alertas Gerais
                </div>
                <div className="text-xs text-slate-400">
                  Quando ativo, o monitor horário dispara Webhooks críticos e grava em Historico_Notificacoes.
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.ativoGeral}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    ativoGeral: e.target.checked,
                  }))
                }
                className="h-5 w-5 rounded border-[#334155] bg-slate-900 text-sky-500"
              />
            </label>

            {/* Webhook URL Individual */}
            <div className="space-y-2.5 rounded-xl border border-sky-500/30 bg-slate-900/75 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-300">
                <Webhook className="h-4 w-4" />
                Webhook URL Individual (ntfy.sh ou Endpoint JSON)
              </div>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  id="notif-webhook-url"
                  type="url"
                  value={config.webhookUrl}
                  onChange={(e) => {
                    setConfig((prev) => ({
                      ...prev,
                      webhookUrl: e.target.value,
                    }));
                    if (webhookFeedback) setWebhookFeedback(null);
                  }}
                  placeholder={`https://ntfy.sh/${usuario.toLowerCase()}_alertas`}
                  aria-label="Webhook URL Individual"
                  className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-[#334155] bg-slate-950/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={testingWebhook}
                  onClick={() => void handleTestWebhook()}
                  data-testid="test-webhook-btn"
                  className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-60"
                >
                  {testingWebhook ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Testando...
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      Testar Webhook
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                Compatível com tópicos do <strong>ntfy.sh</strong> (push no celular/PC) ou qualquer endpoint HTTPS de automação (Make, n8n, Zapier, Discord, sistema próprio).
              </p>
              {webhookFeedback && (
                <div
                  role={webhookFeedback.ok ? 'status' : 'alert'}
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    webhookFeedback.ok
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                  }`}
                >
                  {webhookFeedback.text}
                </div>
              )}
            </div>

            {/* Telegram Chat ID Opcional */}
            <div>
              <label
                htmlFor="notif-telegram-id"
                className="mb-1.5 block text-xs font-medium text-slate-400"
              >
                Telegram Chat ID (opcional · complementar ao Webhook)
              </label>
              <input
                id="notif-telegram-id"
                type="text"
                value={config.telegramChatId}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    telegramChatId: e.target.value,
                  }))
                }
                placeholder="ex: 123456789 ou -100123456789"
                className="min-h-[40px] w-full rounded-xl border border-[#334155] bg-slate-900/80 px-3.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>

            {/* Gatilhos Críticos */}
            <div className="space-y-3 border-t border-[#334155]/70 pt-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Gatilhos Críticos Monitorados de Hora em Hora (monitor.py)
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#334155]/80 bg-slate-900/50 p-3 text-xs">
                  <span className="font-medium text-slate-200">
                    Alerta Crítico: Estoque Baixo / Zerado
                  </span>
                  <input
                    type="checkbox"
                    checked={config.alertaEstoqueBaixo}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        alertaEstoqueBaixo: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-[#334155] bg-slate-900 text-sky-500"
                  />
                </label>

                <div className="rounded-xl border border-[#334155]/80 bg-slate-900/50 p-3">
                  <label
                    htmlFor="notif-lim-estoque"
                    className="block text-[11px] text-slate-400"
                  >
                    Limite Crítico de Estoque (un.)
                  </label>
                  <input
                    id="notif-lim-estoque"
                    type="number"
                    min="0"
                    max="9999"
                    value={config.limiteEstoque}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        limiteEstoque: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="font-tabular mt-1 w-full rounded-lg border border-[#334155] bg-slate-950/80 px-2.5 py-1 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#334155]/80 bg-slate-900/50 p-3 text-xs">
                  <span className="font-medium text-slate-200">
                    Alerta Crítico: Queda / Alteração de Preço
                  </span>
                  <input
                    type="checkbox"
                    checked={config.alertaPromocao}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        alertaPromocao: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-[#334155] bg-slate-900 text-sky-500"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#334155]/80 bg-slate-900/50 p-3 text-xs">
                  <span className="font-medium text-slate-200">
                    Mudança de Full ou Catálogo (Buy Box)
                  </span>
                  <input
                    type="checkbox"
                    checked={config.alertaCatalogoFull}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        alertaCatalogoFull: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-[#334155] bg-slate-900 text-sky-500"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#334155]/80 bg-slate-900/50 p-3 text-xs">
                  <span className="font-medium text-slate-200">
                    Pico de Vendas de Concorrente
                  </span>
                  <input
                    type="checkbox"
                    checked={config.alertaVendaPico}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        alertaVendaPico: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-[#334155] bg-slate-900 text-sky-500"
                  />
                </label>

                <div className="rounded-xl border border-[#334155]/80 bg-slate-900/50 p-3">
                  <label
                    htmlFor="notif-lim-venda"
                    className="block text-[11px] text-slate-400"
                  >
                    Disparar Pico com Vendas/Hora ≥
                  </label>
                  <input
                    id="notif-lim-venda"
                    type="number"
                    min="1"
                    max="9999"
                    value={config.limiteVendaHora}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        limiteVendaHora: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="font-tabular mt-1 w-full rounded-lg border border-[#334155] bg-slate-950/80 px-2.5 py-1 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {feedback && (
              <div
                role={feedback.ok ? 'status' : 'alert'}
                className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                  feedback.ok
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              data-testid="save-notifications-btn"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando em Config_Notificacoes...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Salvar Preferências na Planilha (Config_Notificacoes)
                </>
              )}
            </button>
          </>
        )}
      </form>

      {/* Coluna 2: Feed de Alertas Disparados (Historico_Notificacoes) */}
      <section className="glass-card flex flex-col rounded-2xl p-6 lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#334155]/70 pb-4">
          <div className="flex items-center gap-2.5">
            <BellRing className="h-5 w-5 text-sky-400" />
            <div>
              <h3 className="font-display text-base font-bold text-slate-100">
                Histórico de Alertas ({history.length})
              </h3>
              <p className="font-tabular text-xs text-slate-400">
                {unreadCount} não lido(s) · Conta {nomeExibicao}
              </p>
            </div>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              disabled={markingRead}
              onClick={() => void handleMarkAllRead()}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#334155] bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-sky-400 disabled:opacity-60"
            >
              <CheckCheck className="h-3.5 w-3.5 text-emerald-400" />
              {markingRead ? 'Atualizando...' : 'Marcar Todas como Lidas'}
            </button>
          )}
        </div>

        <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {history.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#334155] p-8 text-center text-xs text-slate-400">
              Nenhum alerta registrado em <code className="text-slate-200">Historico_Notificacoes</code> para{' '}
              <strong className="text-slate-200">{nomeExibicao}</strong> ainda. Quando houver alteração crítica de preço ou estoque nas coletas horárias, ela aparecerá aqui e será enviada ao seu Webhook.
            </div>
          ) : (
            history.map((item, idx) => (
              <div
                key={`${item.dataHora}-${idx}`}
                className={`rounded-xl border p-3.5 text-xs transition ${
                  item.lida
                    ? 'border-[#334155]/60 bg-slate-900/45 text-slate-300'
                    : 'border-sky-500/40 bg-sky-500/10 text-slate-100'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-sky-300">
                    {item.tipoAlerta || 'Alerta'} · {item.concorrente}
                  </span>
                  <span className="font-tabular text-[11px] text-slate-400">
                    {item.dataHora}
                  </span>
                </div>
                {item.produto && (
                  <div className="mt-1 font-medium text-slate-200">
                    {item.produto}
                  </div>
                )}
                <p className="mt-1 leading-relaxed text-slate-300">
                  {item.mensagem}
                </p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
