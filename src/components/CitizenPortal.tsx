import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, LogOut, MapPin, Video } from 'lucide-react';
import { AuthUser, IncidentReport } from '../types';
import { apiRequest } from '../utils/api';
import { formatCaseDate, STATUS_LABELS } from '../utils/caseLogic';
import { BotAppealWizard } from './BotAppealWizard';

interface CitizenPortalProps {
  user: AuthUser;
  onLogout: () => void;
}

export const CitizenPortal: React.FC<CitizenPortalProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<'new' | 'history'>('new');
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastSubmitted, setLastSubmitted] = useState<IncidentReport | null>(null);

  useEffect(() => {
    void loadMyIncidents();
  }, []);

  async function loadMyIncidents() {
    setLoading(true);
    try {
      const res = await apiRequest<{ incidents: IncidentReport[] }>('/api/my/incidents');
      setIncidents(res.incidents);
    } catch {
      // handled cleanly
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 sm:gap-6">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <img
              src="/assets/aistudio/8f7ce567-1e13-4aed-a056-6c2476e5abec_6ba2e04f.png"
              alt="911 Murojaat Platformasi logotipi"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200"
            />
            <span className="text-sm sm:text-base font-bold text-slate-900">911 Fuqaro Kabineti</span>
          </div>

          <nav className="order-3 sm:order-2 w-full sm:w-auto flex items-center gap-5 text-sm font-medium border-t sm:border-t-0 border-slate-100 pt-2 sm:pt-0">
            <button
              type="button"
              onClick={() => setActiveTab('new')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'new'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Yangi murojaat
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'history'
                  ? 'border-blue-700 text-slate-900'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Murojaatlarim ({incidents.length})
            </button>
          </nav>

          <button
            type="button"
            onClick={onLogout}
            className="order-2 sm:order-3 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Chiqish
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Xush kelibsiz, {user.fullName}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              {user.titleOrPhone} · Avtomatik himoyalangan sessiya faol
            </p>
          </div>
        </div>

        {lastSubmitted && activeTab === 'history' && (
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 flex items-start gap-3 text-sm text-emerald-900">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                Murojaatingiz qabul qilindi: {lastSubmitted.caseNumber}
              </p>
              <p className="text-xs mt-1">
                Mas’ul tergovchi ko‘rib chiqqach, rasmiy javob shu yerda va Telegram bot orqali
                yetkaziladi.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'new' ? (
          <BotAppealWizard
            currentUser={user}
            sourceMode="web_portal"
            onSubmitted={(inc) => {
              setIncidents((prev) => [inc, ...prev.filter((i) => i.id !== inc.id)]);
              setLastSubmitted(inc);
              setActiveTab('history');
            }}
          />
        ) : (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Yuborilgan murojaatlarim va rasmiy javoblar
              </h2>
            </div>

            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">Yuklanmoqda...</div>
            ) : incidents.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  Hozircha yuborilgan murojaatlar mavjud emas.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('new')}
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
                >
                  Birinchi murojaatni yuborish
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {incidents.map((inc) => (
                  <article key={inc.id} className="p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {inc.caseNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatCaseDate(inc.createdAt)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-blue-800">
                            {STATUS_LABELS[inc.status]}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-slate-900">{inc.purpose}</h3>
                        <p className="text-sm text-slate-600 mt-1">{inc.description}</p>
                      </div>

                      {inc.videoFilename && (
                        <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-slate-300 bg-slate-900 shrink-0">
                          <video
                            src={`/api/videos/${inc.videoFilename}`}
                            controls
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        {inc.location.regionName}, {inc.location.districtName},{' '}
                        {inc.location.mfyName}
                      </span>
                      <span className="flex items-center gap-1">
                        <Video className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        {inc.isCircularVideo ? 'Dumaloq video' : 'Video'}
                      </span>
                    </div>

                    {inc.replies.length > 0 ? (
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        <p className="text-xs font-semibold text-slate-700">
                          Tergovchi javobi:
                        </p>
                        {inc.replies.map((rep) => (
                          <div
                            key={rep.id}
                            className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-950"
                          >
                            <div className="flex items-center justify-between text-xs text-emerald-800 mb-1">
                              <span className="font-medium">{rep.investigatorName}</span>
                              <span className="font-mono tabular-nums">
                                {formatCaseDate(rep.sentAt)}
                              </span>
                            </div>
                            <p>{rep.message}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-slate-500 pt-2 border-t border-slate-100">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Mas’ul tergovchi ko‘rib chiqmoqda</span>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
