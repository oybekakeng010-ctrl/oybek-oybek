import React, { useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  MapPin,
  RefreshCw,
  Scale,
  Send,
  ShieldAlert,
  Video,
} from 'lucide-react';
import { IncidentReport } from '../types';
import { apiRequest } from '../utils/api';
import {
  formatCaseDate,
  maskPhoneNumber,
  STATUS_LABELS,
  URGENCY_LABELS,
} from '../utils/caseLogic';

interface IncidentDetailPanelProps {
  incident: IncidentReport;
  onIncidentUpdated: (updated: IncidentReport) => void;
}

export const IncidentDetailPanel: React.FC<IncidentDetailPanelProps> = ({
  incident,
  onIncidentUpdated,
}) => {
  const [showPhone, setShowPhone] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const urgency = incident.aiAnalysis?.urgencyLevel || 'medium';
  const urgencyColor =
    urgency === 'critical' || urgency === 'high'
      ? 'text-red-700'
      : urgency === 'medium'
        ? 'text-amber-700'
        : 'text-emerald-700';

  async function handleRunAiAnalysis() {
    setAnalyzeError(null);
    setAnalyzing(true);
    try {
      const res = await apiRequest<{ incident: IncidentReport }>(
        `/api/incidents/${incident.id}/analyze`,
        { method: 'POST' }
      );
      onIncidentUpdated(res.incident);
    } catch (err) {
      setAnalyzeError(
        err instanceof Error ? err.message : "AI tahlilini ishga tushirishda xatolik."
      );
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyText.trim()) return;
    setReplyError(null);
    setSendingReply(true);
    try {
      const res = await apiRequest<{ incident: IncidentReport }>(
        `/api/incidents/${incident.id}/reply`,
        {
          method: 'POST',
          body: JSON.stringify({ message: replyText }),
        }
      );
      onIncidentUpdated(res.incident);
      setReplyText('');
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : 'Javob yuborishda xatolik.');
    } finally {
      setSendingReply(false);
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
      {/* Header Summary */}
      <div className="p-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {incident.caseNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {incident.source === 'telegram_bot' ? 'Telegram Bot' : 'Veb-portal'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatCaseDate(incident.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-slate-800">{STATUS_LABELS[incident.status]}</span>
          </div>
          <h2 className="text-xl font-semibold text-slate-900">{incident.purpose}</h2>
          <p className="text-sm text-slate-600 mt-1">{incident.description}</p>
        </div>

        <div className="sm:text-right shrink-0">
          <p className="text-xs text-slate-500">Shoshilinchlik darajasi</p>
          <p className={`text-sm font-semibold mt-0.5 ${urgencyColor}`}>
            {URGENCY_LABELS[urgency]}
          </p>
        </div>
      </div>

      {/* Circular Video Evidence + Citizen & GPS Metadata */}
      <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 flex flex-col items-center">
          {incident.videoFilename && incident.videoMimeType?.startsWith('image/') ? (
            <div className="w-44 h-44 rounded-xl overflow-hidden border-2 border-slate-300 bg-slate-100 flex items-center justify-center">
              <img
                src={`/api/videos/${incident.videoFilename}`}
                alt="Murojaat ilova rasmi"
                className="w-full h-full object-cover"
              />
            </div>
          ) : incident.videoFilename && incident.videoMimeType?.startsWith('audio/') ? (
            <div className="w-full max-w-[220px] p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center gap-3">
              <Video className="w-6 h-6 text-blue-700" aria-hidden="true" />
              <p className="text-xs font-medium text-slate-800">Ovozli murojaat</p>
              <audio src={`/api/videos/${incident.videoFilename}`} controls className="w-full" />
            </div>
          ) : (
            <div className="w-44 h-44 rounded-full overflow-hidden border-4 border-slate-900 bg-slate-900 flex items-center justify-center">
              {incident.videoFilename ? (
                <video
                  src={`/api/videos/${incident.videoFilename}`}
                  controls
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center px-4 text-slate-300">
                  <Video className="w-7 h-7 mx-auto mb-2 text-blue-400" aria-hidden="true" />
                  <p className="text-xs font-medium text-white">
                    {incident.source === 'telegram_bot' ? 'Telegram Murojaati' : 'Dumaloq Video Murojaat'}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Matn va AI bayoni ilova qilingan
                  </p>
                </div>
              )}
            </div>
          )}
          <span className="text-xs text-slate-500 mt-2.5">
            {incident.videoMimeType?.startsWith('image/')
              ? 'Telegram foto dalil'
              : incident.videoMimeType?.startsWith('audio/')
                ? 'Telegram ovozli xabar'
                : incident.isCircularVideo
                  ? 'Telegram dumaloq video formati'
                  : 'Murojaat materiali'}
          </span>
        </div>

        <div className="md:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Arizachi F.I.Sh.</p>
              <p className="font-medium text-slate-900 mt-0.5">{incident.applicantName}</p>
              {incident.telegramUsername && (
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  @{incident.telegramUsername}
                </p>
              )}
            </div>

            <div>
              <p className="text-xs text-slate-500">Telefon raqam (himoyalangan)</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-mono text-sm text-slate-900 tabular-nums">
                  {showPhone ? incident.phoneNumber : maskPhoneNumber(incident.phoneNumber)}
                </span>
                <button
                  type="button"
                  onClick={() => setShowPhone((v) => !v)}
                  aria-label={showPhone ? 'Telefon raqamni yashirish' : 'Telefon raqamni ko‘rsatish'}
                  className="p-1 text-slate-500 hover:text-slate-900 rounded"
                >
                  {showPhone ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs text-slate-500">Hududiy manzil (O‘zbekiston)</p>
              <p className="font-medium text-slate-900 mt-0.5">
                {incident.location.regionName}, {incident.location.districtName}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">{incident.location.mfyName}</p>
            </div>

            <div>
              <p className="text-xs text-slate-500">GPS Lokatsiya (ruxsat asosida)</p>
              <p className="font-mono text-sm text-slate-900 tabular-nums mt-0.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                {incident.location.lat.toFixed(5)}, {incident.location.lng.toFixed(5)}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {incident.location.permissionGranted
                  ? 'Fuqaro ruxsati bilan tasdiqlangan'
                  : 'Hududiy tuman markazi koordinatasi'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* AI Legal Analyst Report (6 Mandatory Points) */}
      <div className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900">
              AI Dastlabki Huquqiy Tahlili
            </h3>
          </div>
          <button
            type="button"
            onClick={handleRunAiAnalysis}
            disabled={analyzing}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${analyzing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {analyzing ? 'Tahlil qilinmoqda...' : 'AI tahlilini yangilash'}
          </button>
        </div>

        <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong>Diqqat:</strong>{' '}
            {incident.aiAnalysis?.disclaimer ||
              "Ushbu AI tahlili yakuniy huquqiy xulosa emas, balki mas'ul tergovchi ko'rib chiqishi uchun dastlabki ma'lumotdir."}
          </p>
        </div>

        {(analyzeError || incident.aiError) && (
          <div role="alert" className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{analyzeError || incident.aiError}</span>
          </div>
        )}

        {incident.aiAnalysis ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
              <div>
                <h4 className="text-xs font-semibold text-slate-600 mb-1">
                  1. Video nima haqida ekani
                </h4>
                <p className="text-slate-800 leading-relaxed">{incident.aiAnalysis.videoSummary}</p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-600 mb-1">
                  2. Arizachi kimligi
                </h4>
                <p className="text-slate-800 leading-relaxed">
                  {incident.aiAnalysis.applicantProfile}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-600 mb-1">
                  3. Ariza yuborishdan maqsad
                </h4>
                <p className="text-slate-800 leading-relaxed">
                  {incident.aiAnalysis.applicationPurpose}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-600 mb-1">
                  4. Videoda nimalar ko‘rsatilgani
                </h4>
                <p className="text-slate-800 leading-relaxed">
                  {incident.aiAnalysis.visualDetails}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-600 mb-1">
                  5. Ehtimoliy huquqbuzarlik yoki jinoyat turi
                </h4>
                <p className="text-slate-900 font-medium leading-relaxed">
                  {incident.aiAnalysis.potentialOffense}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-slate-600 mb-1">
                  6. Qonunchilikdagi javobgarlik va jazo
                </h4>
                <p className="text-slate-900 leading-relaxed">
                  {incident.aiAnalysis.legalLiability}
                </p>
              </div>
            </div>

            {incident.aiAnalysis.citedArticles.length > 0 && (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-medium text-slate-700">Asos qilingan manbalar:</span>
                {incident.aiAnalysis.citedArticles.map((art, i) => (
                  <React.Fragment key={art}>
                    {i > 0 && <span aria-hidden="true">·</span>}
                    <span className="font-mono text-blue-800">{art}</span>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            Hozircha AI tahlili mavjud emas. Yuqoridagi tugma orqali tahlilni ishga tushiring.
          </p>
        )}
      </div>

      {/* Official Investigator Response Composer */}
      <div className="p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900">
          Murojaatchiga Rasmiy Javob Yuborish
        </h3>

        {incident.replies.length > 0 && (
          <div className="space-y-3">
            {incident.replies.map((rep) => (
              <div key={rep.id} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                  <span className="font-medium text-slate-800">{rep.investigatorName}</span>
                  <span className="font-mono tabular-nums">{formatCaseDate(rep.sentAt)}</span>
                </div>
                <p className="text-slate-800 leading-relaxed">{rep.message}</p>
                {rep.telegramStatusNote && (
                  <p className="text-xs text-emerald-700 mt-2">{rep.telegramStatusNote}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {replyError && (
          <div role="alert" className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800">
            {replyError}
          </div>
        )}

        <form onSubmit={handleSendReply} className="space-y-3">
          <div>
            <label htmlFor="investigator-reply-input" className="sr-only">
              Murojaatchiga rasmiy javob matni
            </label>
            <textarea
              id="investigator-reply-input"
              rows={3}
              required
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Fuqaroning Telegram akkauntiga va shaxsiy kabinetiga yuboriladigan rasmiy javobni yozing..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500">
              Javob platformada saqlanadi va Telegram bot ulangan bo‘lsa to‘g‘ridan-to‘g‘ri
              murojaatchiga boradi.
            </span>
            <button
              type="submit"
              disabled={sendingReply || !replyText.trim()}
              className="flex items-center gap-2 px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              {sendingReply ? 'Yuborilmoqda...' : 'Javobni yuborish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
