import React, { useState } from 'react';
import { Lock, Shield, UserCheck, Users } from 'lucide-react';
import { AuthUser, UserRole } from '../types';
import { apiRequest } from '../utils/api';

interface AuthPortalProps {
  investigatorClaimRequired: boolean;
  onAuthenticated: (user: AuthUser) => void;
}

export const AuthPortal: React.FC<AuthPortalProps> = ({
  investigatorClaimRequired,
  onAuthenticated,
}) => {
  const [roleTab, setRoleTab] = useState<UserRole>('investigator');
  const [citizenMode, setCitizenMode] = useState<'register' | 'login'>('register');

  // Investigator state
  const [invLogin, setInvLogin] = useState('');
  const [invPassword, setInvPassword] = useState('');
  const [invFullName, setInvFullName] = useState('');
  const [invTitle, setInvTitle] = useState('Mas’ul tergovchi');

  // Citizen state
  const [citFullName, setCitFullName] = useState('');
  const [citPhone, setCitPhone] = useState('');
  const [citLogin, setCitLogin] = useState('');
  const [citPassword, setCitPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleInvestigatorSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (investigatorClaimRequired) {
        const res = await apiRequest<{ user: AuthUser }>('/api/auth/investigator/claim', {
          method: 'POST',
          body: JSON.stringify({
            login: invLogin,
            password: invPassword,
            fullName: invFullName,
            title: invTitle,
          }),
        });
        onAuthenticated(res.user);
      } else {
        const res = await apiRequest<{ user: AuthUser }>('/api/auth/investigator/login', {
          method: 'POST',
          body: JSON.stringify({
            login: invLogin,
            password: invPassword,
          }),
        });
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kirishda xatolik yuz berdi');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCitizenSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (citizenMode === 'register') {
        const res = await apiRequest<{ user: AuthUser }>('/api/auth/citizen/register', {
          method: 'POST',
          body: JSON.stringify({
            fullName: citFullName,
            phone: citPhone,
            login: citLogin || citPhone,
            password: citPassword,
          }),
        });
        onAuthenticated(res.user);
      } else {
        const res = await apiRequest<{ user: AuthUser }>('/api/auth/citizen/login', {
          method: 'POST',
          body: JSON.stringify({
            login: citLogin,
            password: citPassword,
          }),
        });
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kirishda xatolik yuz berdi');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="border-b border-slate-200 bg-white px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <img
              src="/assets/aistudio/8f7ce567-1e13-4aed-a056-6c2476e5abec_6ba2e04f.png"
              alt="911 Murojaat Platformasi logotipi"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200"
            />
            <span className="text-lg font-bold tracking-tight text-slate-900">
              911 Tergov va Murojaat Tizimi
            </span>
          </div>
          <div className="text-xs text-slate-500 hidden sm:block whitespace-nowrap">
            O‘zbekiston Respublikasi · Himoyalangan murojaatlar platformasi
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <section className="lg:col-span-5 flex flex-col justify-between bg-slate-900 text-slate-100 rounded-xl p-8">
            <div>
              <div className="flex items-center gap-4 mb-5">
                <img
                  src="/assets/aistudio/8f7ce567-1e13-4aed-a056-6c2476e5abec_6ba2e04f.png"
                  alt="911 Murojaat Platformasi rasmiy belgisi"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-full object-cover shrink-0 ring-2 ring-blue-400/30"
                />
                <p className="text-xs font-medium text-blue-300 tracking-wide">
                  911 Yagona Tezkor Platforma
                </p>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance mb-4">
                Fuqarolar murojaati va dastlabki huquqiy tahlil markazi
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed mb-6">
                Telegram bot va veb-ilova orqali kelib tushgan dumaloq video murojaatlar,
                ruxsat asosidagi GPS lokatsiya va O‘zbekiston qonunchiligi bo‘yicha AI
                dastlabki tahlili yagona xavfsiz muhitda jamlanadi.
              </p>
            </div>

            <div className="space-y-4 border-t border-slate-800 pt-6 text-sm">
              <div className="flex items-start gap-3">
                <Lock className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-medium text-white">Bir martalik kirish va avtomatik profil</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Login va parol faqat birinchi kirishda kiritiladi. Keyingi tashriflarda
                    shifrlangan sessiya orqali profilingiz avtomatik ochiladi.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <UserCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-medium text-white">Shaxsiy ma’lumotlar himoyasi</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Videolar, telefon raqamlar va lokatsiya ma’lumotlari faqat vakolatli
                    tergovchi hamda murojaat egasiga ko‘rsatiladi.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div
                role="tablist"
                aria-label="Kirish turini tanlash"
                className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-6"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={roleTab === 'investigator'}
                  onClick={() => {
                    setRoleTab('investigator');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    roleTab === 'investigator'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Shield className="w-4 h-4" aria-hidden="true" />
                  Tergovchi kirishi
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={roleTab === 'citizen'}
                  onClick={() => {
                    setRoleTab('citizen');
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                    roleTab === 'citizen'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-4 h-4" aria-hidden="true" />
                  Fuqaro kirishi
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800"
                >
                  {error}
                </div>
              )}

              {roleTab === 'investigator' ? (
                <form onSubmit={handleInvestigatorSubmit} className="space-y-4">
                  <div className="mb-2">
                    <h2 className="text-lg font-semibold text-slate-900">
                      {investigatorClaimRequired
                        ? "Birinchi marta sozlash: Tergovchi profilini yaratish"
                        : "Tergovchi va Administrator kirishi"}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      {investigatorClaimRequired
                        ? "Tizimda hali tergovchi paroli o'rnatilmagan. Birinchi kirish uchun login va parolingizni belgilang — keyingi safar avtomatik kirasiz."
                        : "Xizmat logini va parolingizni kiriting. Sessiya qurilmada xavfsiz saqlanadi."}
                    </p>
                  </div>

                  {investigatorClaimRequired && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="inv-fullname"
                          className="block text-xs font-medium text-slate-700 mb-1.5"
                        >
                          F.I.Sh.
                        </label>
                        <input
                          id="inv-fullname"
                          type="text"
                          required
                          value={invFullName}
                          onChange={(e) => setInvFullName(e.target.value)}
                          placeholder="Masalan: Sardor Rahimov"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="inv-title"
                          className="block text-xs font-medium text-slate-700 mb-1.5"
                        >
                          Lavozim / Bo‘lim
                        </label>
                        <input
                          id="inv-title"
                          type="text"
                          value={invTitle}
                          onChange={(e) => setInvTitle(e.target.value)}
                          placeholder="Mas’ul tergovchi"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="inv-login"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Tergovchi logini
                    </label>
                    <input
                      id="inv-login"
                      type="text"
                      required
                      value={invLogin}
                      onChange={(e) => setInvLogin(e.target.value)}
                      placeholder="Masalan: tergovchi01"
                      autoComplete="username"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inv-password"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Parol (kamida 6 belgi)
                    </label>
                    <input
                      id="inv-password"
                      type="password"
                      required
                      minLength={6}
                      value={invPassword}
                      onChange={(e) => setInvPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete={investigatorClaimRequired ? 'new-password' : 'current-password'}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
                  >
                    {submitting
                      ? "Tekshirilmoqda..."
                      : investigatorClaimRequired
                        ? "Profilni yaratish va kirish"
                        : "Tergovchi paneliga kirish"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleCitizenSubmit} className="space-y-4">
                  <div className="flex items-center justify-between gap-4 mb-2">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">
                        Fuqaro shaxsiy kabineti
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Murojaat yuborish va tergovchi javoblarini kuzatish
                      </p>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setCitizenMode('register');
                          setError(null);
                        }}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          citizenMode === 'register'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Ro‘yxatdan o‘tish
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCitizenMode('login');
                          setError(null);
                        }}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          citizenMode === 'login'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Kirish
                      </button>
                    </div>
                  </div>

                  {citizenMode === 'register' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="cit-fullname"
                          className="block text-xs font-medium text-slate-700 mb-1.5"
                        >
                          Ism va familiyangiz
                        </label>
                        <input
                          id="cit-fullname"
                          type="text"
                          required
                          value={citFullName}
                          onChange={(e) => setCitFullName(e.target.value)}
                          placeholder="Masalan: Jasur Alimov"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="cit-phone"
                          className="block text-xs font-medium text-slate-700 mb-1.5"
                        >
                          Telefon raqam
                        </label>
                        <input
                          id="cit-phone"
                          type="tel"
                          required
                          value={citPhone}
                          onChange={(e) => setCitPhone(e.target.value)}
                          placeholder="+998 90 123 45 67"
                          className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="cit-login"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      {citizenMode === 'register'
                        ? "Login (yoki telefon raqami)"
                        : "Login yoki telefon raqami"}
                    </label>
                    <input
                      id="cit-login"
                      type="text"
                      required={citizenMode === 'login'}
                      value={citLogin}
                      onChange={(e) => setCitLogin(e.target.value)}
                      placeholder="jasur_99 yoki +998901234567"
                      autoComplete="username"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cit-password"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      Parol (kamida 6 belgi)
                    </label>
                    <input
                      id="cit-password"
                      type="password"
                      required
                      minLength={6}
                      value={citPassword}
                      onChange={(e) => setCitPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete={citizenMode === 'register' ? 'new-password' : 'current-password'}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-2.5 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
                  >
                    {submitting
                      ? "Bajarilmoqda..."
                      : citizenMode === 'register'
                        ? "Ro‘yxatdan o‘tish va kirish"
                        : "Fuqaro kabinetiga kirish"}
                  </button>
                </form>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
              AI tahlil natijalari yakuniy huquqiy xulosa emas — barcha murojaatlar mas’ul
              tergovchi tomonidan ko‘rib chiqiladi.
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
