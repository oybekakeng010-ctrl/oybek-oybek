import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  FileText,
  LogOut,
  Map as MapIcon,
  Menu,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { UZBEKISTAN_REGIONS } from '../data/uzbekistanRegions';
import {
  AuthUser,
  IncidentReport,
  IncidentStatus,
  LegalDocument,
  UrgencyLevel,
} from '../types';
import { apiRequest } from '../utils/api';
import {
  filterIncidents,
  formatCaseDate,
  STATUS_LABELS,
  URGENCY_LABELS,
} from '../utils/caseLogic';
import { IncidentDetailPanel } from './IncidentDetailPanel';
import { LegalKnowledgePanel } from './LegalKnowledgePanel';
import { TelegramBotPanel } from './TelegramBotPanel';
import { UzbekistanMap } from './UzbekistanMap';

interface InvestigatorDashboardProps {
  user: AuthUser;
  onLogout: () => void;
}

type NavSection = 'cases' | 'map' | 'legal' | 'bot';

export const InvestigatorDashboard: React.FC<InvestigatorDashboardProps> = ({
  user,
  onLogout,
}) => {
  const [section, setSection] = useState<NavSection>('cases');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [legalDocs, setLegalDocs] = useState<LegalDocument[]>([]);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | 'all'>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyLevel | 'all'>('all');

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    void fetchInitialData();
    const timer = setInterval(() => {
      void refreshIncidentsSilently();
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  async function refreshIncidentsSilently() {
    try {
      const incRes = await apiRequest<{ incidents: IncidentReport[] }>('/api/incidents');
      setIncidents(incRes.incidents);
    } catch {
      // silent background poll
    }
  }

  async function handleManualRefresh() {
    setRefreshing(true);
    try {
      const incRes = await apiRequest<{ incidents: IncidentReport[] }>('/api/incidents');
      setIncidents(incRes.incidents);
      if (incRes.incidents.length > 0 && !selectedIncidentId) {
        setSelectedIncidentId(incRes.incidents[0].id);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Ma'lumotlarni yangilashda xatolik.");
    } finally {
      setRefreshing(false);
    }
  }

  async function fetchInitialData() {
    setLoading(true);
    setLoadError(null);
    try {
      const [incRes, docsRes] = await Promise.all([
        apiRequest<{ incidents: IncidentReport[] }>('/api/incidents'),
        apiRequest<{ legalDocs: LegalDocument[] }>('/api/legal-docs'),
      ]);
      setIncidents(incRes.incidents);
      setLegalDocs(docsRes.legalDocs);
      if (incRes.incidents.length > 0 && !selectedIncidentId) {
        setSelectedIncidentId(incRes.incidents[0].id);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Ma'lumotlarni yuklashda xatolik.");
    } finally {
      setLoading(false);
    }
  }

  const filteredIncidents = filterIncidents(incidents, {
    search,
    regionId: regionFilter,
    status: statusFilter,
    urgency: urgencyFilter,
  });

  const selectedIncident =
    filteredIncidents.find((i) => i.id === selectedIncidentId) ||
    filteredIncidents[0] ||
    null;

  function handleIncidentUpdated(updated: IncidentReport) {
    setIncidents((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
  }

  const totalNew = incidents.filter((i) => i.status === 'new' || i.status === 'reviewed').length;
  const totalResponded = incidents.filter((i) => i.status === 'responded').length;
  const totalHigh = incidents.filter(
    (i) => i.aiAnalysis?.urgencyLevel === 'high' || i.aiAnalysis?.urgencyLevel === 'critical'
  ).length;

  const navItems: Array<{ id: NavSection; label: string; icon: React.ReactNode }> = [
    { id: 'cases', label: 'Murojaatlar va AI', icon: <FileText className="w-4 h-4" /> },
    { id: 'map', label: 'O‘zbekiston Xaritasi', icon: <MapIcon className="w-4 h-4" /> },
    { id: 'legal', label: 'Qonunchilik Bazasi', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'bot', label: 'Telegram Bot', icon: <Bot className="w-4 h-4" /> },
  ];

  const sectionTitle =
    navItems.find((n) => n.id === section)?.label || 'Murojaatlar va AI';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-slate-900 text-slate-100 shrink-0">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center gap-3">
          <img
            src="/assets/aistudio/8f7ce567-1e13-4aed-a056-6c2476e5abec_6ba2e04f.png"
            alt="911 Murojaat Platformasi logotipi"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover shrink-0"
          />
          <span className="text-base font-bold tracking-tight text-white whitespace-nowrap">
            911 Tergov Markazi
          </span>
        </div>

        <nav aria-label="Tergovchi bo'limlari" className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                section === item.id
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div>
            <p className="text-sm font-medium text-white truncate">{user.fullName}</p>
            <p className="text-xs text-slate-400 truncate">{user.titleOrPhone}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Tizimdan chiqish
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 bg-slate-900 text-slate-100 flex flex-col z-50">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/assets/aistudio/8f7ce567-1e13-4aed-a056-6c2476e5abec_6ba2e04f.png"
                  alt="911 Murojaat Platformasi logotipi"
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                />
                <span className="text-base font-bold text-white truncate">911 Tergov Markazi</span>
              </div>
              <button
                type="button"
                aria-label="Menyuni yopish"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg ${
                    section === item.id
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
            <div className="p-4 border-t border-slate-800">
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Chiqish
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Menyuni ochish"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-500">911 Platforma</span>
              <span className="text-slate-400" aria-hidden="true">/</span>
              <h1 className="font-semibold text-slate-900 truncate">{sectionTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              Yangilash
            </button>
            <button
              type="button"
              onClick={() => setSection('bot')}
              className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              Telegram Qabuli
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* Summary Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Jami murojaatlar</p>
              <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
                {incidents.length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Ko‘rib chiqilayotgan</p>
              <p className="text-2xl font-bold text-amber-700 font-mono tabular-nums mt-1">
                {totalNew}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Yuqori shoshilinchlik</p>
              <p className="text-2xl font-bold text-red-700 font-mono tabular-nums mt-1">
                {totalHigh}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Javob yuborilgan</p>
              <p className="text-2xl font-bold text-emerald-700 font-mono tabular-nums mt-1">
                {totalResponded}
              </p>
            </div>
          </section>

          {loadError && (
            <div role="alert" className="p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-800">
              {loadError}
            </div>
          )}

          {section === 'cases' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left Queue & Filters */}
              <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-slate-200 space-y-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
                    <input
                      type="search"
                      aria-label="Murojaatlarni qidirish"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Ish raqami, ism, MFY yoki modda..."
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      aria-label="Hudud bo'yicha saralash"
                      value={regionFilter}
                      onChange={(e) => setRegionFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="all">Barcha hududlar</option>
                      {UZBEKISTAN_REGIONS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Holat bo'yicha saralash"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as IncidentStatus | 'all')}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="all">Barcha holatlar</option>
                      <option value="new">Yangi murojaat</option>
                      <option value="reviewed">Ko‘rib chiqilmoqda</option>
                      <option value="responded">Javob yuborilgan</option>
                    </select>

                    <select
                      aria-label="Muhimlik darajasi bo'yicha saralash"
                      value={urgencyFilter}
                      onChange={(e) => setUrgencyFilter(e.target.value as UrgencyLevel | 'all')}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="all">Barcha darajalar</option>
                      <option value="critical">Favqulodda</option>
                      <option value="high">Yuqori</option>
                      <option value="medium">O‘rta</option>
                      <option value="low">Past</option>
                    </select>
                  </div>
                </div>

                {loading ? (
                  <div className="p-8 text-center text-sm text-slate-500">Yuklanmoqda...</div>
                ) : filteredIncidents.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    Tanlangan filtrlar bo‘yicha murojaat topilmadi.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 max-h-[680px] overflow-y-auto">
                    {filteredIncidents.map((inc) => {
                      const isSelected = selectedIncident?.id === inc.id;
                      const urg = inc.aiAnalysis?.urgencyLevel || 'medium';
                      return (
                        <button
                          key={inc.id}
                          type="button"
                          onClick={() => setSelectedIncidentId(inc.id)}
                          className={`w-full text-left p-4 transition-colors block ${
                            isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                            <span className="font-mono font-semibold text-slate-900 tabular-nums">
                              {inc.caseNumber}
                            </span>
                            <span className="font-mono tabular-nums">
                              {formatCaseDate(inc.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {inc.purpose}
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5 truncate">
                            {inc.applicantName} · {inc.location.regionName},{' '}
                            {inc.location.districtName}
                          </p>
                          <div className="flex items-center gap-2 text-xs mt-1.5 text-slate-500">
                            <span
                              className={
                                inc.status === 'responded'
                                  ? 'text-emerald-700 font-medium'
                                  : 'text-amber-700 font-medium'
                              }
                            >
                              {STATUS_LABELS[inc.status]}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{URGENCY_LABELS[urg]}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Right Selected Case Detail */}
              <section className="xl:col-span-7">
                {selectedIncident ? (
                  <IncidentDetailPanel
                    incident={selectedIncident}
                    onIncidentUpdated={handleIncidentUpdated}
                  />
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                    Ko‘rib chiqish uchun chap ro‘yxatdan murojaatni tanlang.
                  </div>
                )}
              </section>
            </div>
          )}

          {section === 'map' && (
            <div className="space-y-6">
              <UzbekistanMap
                incidents={filteredIncidents}
                selectedIncidentId={selectedIncident?.id || null}
                selectedRegionId={regionFilter}
                onSelectRegion={(regId) => setRegionFilter(regId)}
                onSelectIncident={(inc) => setSelectedIncidentId(inc.id)}
              />
              {selectedIncident && (
                <IncidentDetailPanel
                  incident={selectedIncident}
                  onIncidentUpdated={handleIncidentUpdated}
                />
              )}
            </div>
          )}

          {section === 'legal' && (
            <LegalKnowledgePanel docs={legalDocs} onDocsChanged={setLegalDocs} />
          )}

          {section === 'bot' && (
            <TelegramBotPanel
              incidents={incidents}
              onSelectIncident={(incidentId) => {
                setSelectedIncidentId(incidentId);
                setSection('cases');
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
};
