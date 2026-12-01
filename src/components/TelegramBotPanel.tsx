import React, { useEffect, useState } from 'react';
import { ArrowRight, Bot, Info, MapPin, RefreshCw, Video } from 'lucide-react';
import { BotStatusInfo, IncidentReport } from '../types';
import { apiRequest } from '../utils/api';
import { formatCaseDate, STATUS_LABELS } from '../utils/caseLogic';

interface TelegramBotPanelProps {
  incidents: IncidentReport[];
  onSelectIncident: (incidentId: string) => void;
}

export const TelegramBotPanel: React.FC<TelegramBotPanelProps> = ({
  incidents,
  onSelectIncident,
}) => {
  const [status, setStatus] = useState<BotStatusInfo | null>(null);
  const [checking, setChecking] = useState(false);

  const telegramIncidents = incidents.filter((inc) => inc.source === 'telegram_bot');

  async function refreshStatus() {
    setChecking(true);
    try {
      const res = await apiRequest<{ bot: BotStatusInfo }>('/api/bot/status');
      setStatus(res.bot);
    } catch {
      // ignore
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    void refreshStatus();
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Bot className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Telegram Bot Qabul Markazi
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Fuqarolardan kelgan murojaatlar, video va lokatsiyalarni avtomatik qabul qilish
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={refreshStatus}
            disabled={checking}
            aria-label="Bot holatini yangilash"
            className="p-1.5 text-slate-500 hover:text-slate-900 bg-slate-100 rounded-lg transition-colors shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500">Bot holati</span>
            <span
              className={`text-xs font-medium ${
                status?.pollingActive ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {status?.pollingActive
                ? `Faol (@${status.botUsername || 'bot'})`
                : 'Ulanish tekshirilmoqda'}
            </span>
          </div>
          {status?.pollingActive && status.botUsername && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">Telegram havolasi</span>
              <a
                href={`https://t.me/${status.botUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-blue-700 hover:underline"
              >
                t.me/{status.botUsername}
              </a>
            </div>
          )}
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">Qabul qilingan bot murojaatlari</span>
            <span className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
              {telegramIncidents.length} ta
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">O‘zbekiston hududlari</span>
            <span className="text-xs font-mono text-slate-800">14 hudud · 200+ tuman/shahar</span>
          </div>
          {status?.lastError && (
            <div className="pt-2 border-t border-slate-200 text-xs text-red-700">
              Oxirgi xatolik: {status.lastError}
            </div>
          )}
        </div>

        {status && !status.configured && (
          <div className="p-3.5 rounded-lg border border-blue-200 bg-blue-50 flex items-start gap-2.5 text-xs text-blue-900">
            <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              Jonli Telegram botni ulash uchun <strong>Settings &gt; Secrets</strong> bo‘limida{' '}
              <code className="font-mono">TELEGRAM_BOT_TOKEN</code> o‘zgaruvchisini kiriting.
            </p>
          </div>
        )}

        <div className="space-y-2.5 text-xs text-slate-600">
          <h3 className="text-xs font-semibold text-slate-900">
            Fuqarodan murojaat qabul qilish tartibi
          </h3>
          <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
            <li>Fuqaro Telegram botga /start bosadi yoki to‘g‘ridan-to‘g‘ri video, rasm, matn yuboradi.</li>
            <li>Viloyat, tuman/shahar, MFY va ruxsat asosida GPS lokatsiya biriktiriladi.</li>
            <li>Server murojaatni darhol saqlaydi va Gemini AI dastlabki huquqiy tahlilini bajaradi.</li>
            <li>Siz murojaatni ko‘rib, rasmiy javob yozsangiz, javob to‘g‘ridan-to‘g‘ri fuqaro Telegramiga boradi.</li>
          </ol>
        </div>
      </section>

      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Telegram Bot orqali kelgan murojaatlar
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Faqat ko‘rish va qabul qilish rejimi · har 5 soniyada avtomatik yangilanadi
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
            Jami: {telegramIncidents.length}
          </span>
        </div>

        {telegramIncidents.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Hozircha Telegram bot orqali yangi murojaat kelib tushmagan.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 max-h-[620px] overflow-y-auto">
            {telegramIncidents.map((inc) => (
              <div
                key={inc.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {inc.caseNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatCaseDate(inc.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        inc.status === 'responded'
                          ? 'text-emerald-700 font-medium'
                          : 'text-amber-700 font-medium'
                      }
                    >
                      {STATUS_LABELS[inc.status]}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {inc.applicantName}
                    {inc.telegramUsername ? ` (@${inc.telegramUsername})` : ''} — {inc.purpose}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                      {inc.location.regionName}, {inc.location.districtName} ({inc.location.lat.toFixed(4)}, {inc.location.lng.toFixed(4)})
                    </span>
                    {inc.videoFilename && (
                      <span className="flex items-center gap-1 text-slate-700">
                        <Video className="w-3.5 h-3.5" aria-hidden="true" />
                        {inc.isCircularVideo ? 'Dumaloq video' : 'Media ilova'}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectIncident(inc.id)}
                  className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Ko‘rish
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

