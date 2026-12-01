import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, MapPin, Phone, Send, StopCircle, Upload, Video } from 'lucide-react';
import { APPEAL_PURPOSES, UZBEKISTAN_REGIONS } from '../data/uzbekistanRegions';
import { AuthUser, BotLanguage, IncidentReport } from '../types';
import { apiRequest } from '../utils/api';
import { findDistrictCoordinates } from '../utils/caseLogic';

interface BotAppealWizardProps {
  currentUser: AuthUser;
  sourceMode: 'web_portal' | 'telegram_bot';
  onSubmitted: (incident: IncidentReport) => void;
}

export const BotAppealWizard: React.FC<BotAppealWizardProps> = ({
  currentUser,
  sourceMode,
  onSubmitted,
}) => {
  const defaultRegion =
    UZBEKISTAN_REGIONS.find((r) => r.id === 'toshkent_sh') || UZBEKISTAN_REGIONS[0];
  const [step, setStep] = useState<number>(1);
  const [language, setLanguage] = useState<BotLanguage>('uz');
  const [regionId, setRegionId] = useState<string>(defaultRegion.id);
  const [districtName, setDistrictName] = useState<string>(defaultRegion.districts[0].name);
  const [mfyName, setMfyName] = useState<string>(defaultRegion.districts[0].mfys[0]);
  const [customMfy, setCustomMfy] = useState<string>('');

  const [permissionGranted, setPermissionGranted] = useState<boolean>(false);
  const [lat, setLat] = useState<number>(41.275);
  const [lng, setLng] = useState<number>(69.2036);
  const [locLoading, setLocLoading] = useState<boolean>(false);

  const [applicantName, setApplicantName] = useState<string>(currentUser.fullName);
  const [phoneNumber, setPhoneNumber] = useState<string>(
    currentUser.role === 'citizen' ? currentUser.titleOrPhone : '+998 90 000 00 00'
  );
  const [telegramUsername, setTelegramUsername] = useState<string>('');
  const [purpose, setPurpose] = useState<string>(APPEAL_PURPOSES[0].label.uz);
  const [description, setDescription] = useState<string>('');

  // Video capture state
  const [recording, setRecording] = useState<boolean>(false);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoBase64, setVideoBase64] = useState<string | undefined>(undefined);
  const [videoMimeType, setVideoMimeType] = useState<string>('video/webm');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const activeRegion = UZBEKISTAN_REGIONS.find((r) => r.id === regionId) || UZBEKISTAN_REGIONS[0];
  const activeDistrict =
    activeRegion.districts.find((d) => d.name === districtName) || activeRegion.districts[0];

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
      }
    };
  }, [videoPreviewUrl]);

  function handleRegionChange(newRegionId: string) {
    setRegionId(newRegionId);
    const reg = UZBEKISTAN_REGIONS.find((r) => r.id === newRegionId);
    if (reg && reg.districts.length > 0) {
      const firstDist = reg.districts[0];
      setDistrictName(firstDist.name);
      setMfyName(firstDist.mfys[0] || '');
      setLat(firstDist.lat);
      setLng(firstDist.lng);
    }
  }

  function handleDistrictChange(newDistrictName: string) {
    setDistrictName(newDistrictName);
    const dist = activeRegion.districts.find((d) => d.name === newDistrictName);
    if (dist) {
      setMfyName(dist.mfys[0] || '');
      setLat(dist.lat);
      setLng(dist.lng);
    }
  }

  function handleRequestGps() {
    setLocLoading(true);
    if (!navigator.geolocation) {
      const coords = findDistrictCoordinates(regionId, districtName);
      if (coords) {
        setLat(coords.lat);
        setLng(coords.lng);
      }
      setPermissionGranted(true);
      setLocLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Math.round(pos.coords.latitude * 100000) / 100000);
        setLng(Math.round(pos.coords.longitude * 100000) / 100000);
        setPermissionGranted(true);
        setLocLoading(false);
      },
      () => {
        const coords = findDistrictCoordinates(regionId, districtName);
        if (coords) {
          setLat(coords.lat);
          setLng(coords.lng);
        }
        setPermissionGranted(true);
        setLocLoading(false);
      },
      { timeout: 6000 }
    );
  }

  async function startCircularRecording() {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 480, height: 480, facingMode: 'user' },
        audio: true,
      });
      streamRef.current = stream;
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
      }
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        setVideoPreviewUrl(url);
        setVideoMimeType(blob.type || 'video/webm');

        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            setVideoBase64(reader.result);
          }
        };
        reader.readAsDataURL(blob);

        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };

      recorder.start();
      setRecording(true);
    } catch {
      setCameraError(
        "Kamera yoki mikrofon ruxsati olinmadi. Quyidagi tugma orqali tayyor video faylni yuklashingiz mumkin."
      );
    }
  }

  function stopCircularRecording() {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError(null);
    const url = URL.createObjectURL(file);
    setVideoPreviewUrl(url);
    setVideoMimeType(file.type || 'video/mp4');

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setVideoBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmitAppeal(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);

    try {
      const finalMfy = customMfy.trim() || mfyName || 'Markaziy MFY';
      const res = await apiRequest<{ incident: IncidentReport }>('/api/incidents/submit', {
        method: 'POST',
        body: JSON.stringify({
          applicantName,
          phoneNumber,
          language,
          regionId,
          districtName,
          mfyName: finalMfy,
          lat,
          lng,
          permissionGranted,
          purpose,
          description,
          videoBase64,
          videoMimeType,
          isCircularVideo: true,
          source: sourceMode,
          telegramUsername: telegramUsername || undefined,
        }),
      });
      onSubmitted(res.incident);
      setStep(1);
      setDescription('');
      setVideoBase64(undefined);
      setVideoPreviewUrl(null);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Murojaat yuborishda xatolik');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 mb-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            {sourceMode === 'telegram_bot'
              ? "/start — Telegram Bot Murojaat Simulyatori"
              : "Yangi Dumaloq Video Murojaat Yuborish"}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Til · Viloyat · Shahar/Tuman · MFY · Lokatsiya va Kontakt · Dumaloq Video
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums text-slate-600">
          <span>Qadam</span>
          <span className="font-semibold text-blue-700">{step} / 4</span>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="grid grid-cols-4 gap-2 mb-6">
        {[
          { num: 1, label: 'Til va Hudud' },
          { num: 2, label: 'Lokatsiya va Kontakt' },
          { num: 3, label: 'Maqsad va Tavsif' },
          { num: 4, label: 'Dumaloq Video' },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            onClick={() => setStep(item.num)}
            className={`py-2 px-2.5 text-xs font-medium rounded-lg border text-left transition-colors truncate ${
              step === item.num
                ? 'border-blue-600 bg-blue-50 text-blue-800'
                : item.num < step
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            {item.num}. {item.label}
          </button>
        ))}
      </div>

      {submitError && (
        <div role="alert" className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800">
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmitAppeal} className="space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                1. Gaplashadigan tilingizni tanlang
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'uz', label: "O'zbekcha" },
                    { id: 'ru', label: 'Русский' },
                    { id: 'kaa', label: 'Қарақалпақша' },
                  ] as const
                ).map((langOpt) => (
                  <button
                    key={langOpt.id}
                    type="button"
                    onClick={() => {
                      setLanguage(langOpt.id);
                      const foundPurp = APPEAL_PURPOSES.find(
                        (p) => Object.values(p.label).includes(purpose)
                      );
                      if (foundPurp) setPurpose(foundPurp.label[langOpt.id]);
                    }}
                    className={`py-2 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      language === langOpt.id
                        ? 'border-blue-600 bg-blue-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {langOpt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="wiz-region"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Viloyat / Respublika
                </label>
                <select
                  id="wiz-region"
                  value={regionId}
                  onChange={(e) => handleRegionChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {UZBEKISTAN_REGIONS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wiz-district"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Shahar / Tuman
                </label>
                <select
                  id="wiz-district"
                  value={districtName}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {activeRegion.districts.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wiz-mfy"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  MFY nomi
                </label>
                <select
                  id="wiz-mfy"
                  value={mfyName}
                  onChange={(e) => setMfyName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {activeDistrict.mfys.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="wiz-custom-mfy"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Boshqa MFY nomi (agar ro‘yxatda bo‘lmasa kiriting)
              </label>
              <input
                id="wiz-custom-mfy"
                type="text"
                value={customMfy}
                onChange={(e) => setCustomMfy(e.target.value)}
                placeholder="Ixtiyoriy: masalan, Yangi Hayot MFY"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
              >
                Keyingi qadam
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="p-4 border border-slate-200 rounded-lg bg-slate-50 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-700" aria-hidden="true" />
                  Turgan joyingiz lokatsiyasini ulashish ruxsati
                </p>
                <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                  Koordinatalar: {lat.toFixed(5)}, {lng.toFixed(5)} ·{' '}
                  {permissionGranted ? 'Ruxsat tasdiqlandi' : 'Hududiy markaz'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRequestGps}
                disabled={locLoading}
                className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
              >
                {locLoading
                  ? 'Aniqlanmoqda...'
                  : permissionGranted
                    ? 'Lokatsiya yangilandi'
                    : 'Lokatsiyaga ruxsat berish'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="wiz-name"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Arizachi F.I.Sh.
                </label>
                <input
                  id="wiz-name"
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label
                  htmlFor="wiz-phone"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Telefon kontakt (ruxsat asosida)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
                  <input
                    id="wiz-phone"
                    type="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            </div>

            {sourceMode === 'telegram_bot' && (
              <div>
                <label
                  htmlFor="wiz-tg-user"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Telegram foydalanuvchi nomi (ixtiyoriy)
                </label>
                <input
                  id="wiz-tg-user"
                  type="text"
                  value={telegramUsername}
                  onChange={(e) => setTelegramUsername(e.target.value)}
                  placeholder="masalan: fuqaro_uz"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Orqaga
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
              >
                Keyingi qadam
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="wiz-purpose"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Murojaat yuborishdan maqsadingiz
              </label>
              <select
                id="wiz-purpose"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {APPEAL_PURPOSES.map((p) => (
                  <option key={p.id} value={p.label[language]}>
                    {p.label[language]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="wiz-desc"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Hodisa tafsilotlari (AI tahlili va tergovchi uchun izoh)
              </label>
              <textarea
                id="wiz-desc"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Qayerda, qachon va nima sodir bo'lganini qisqacha bayon qiling..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Orqaga
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
              >
                Keyingi qadam
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="flex flex-col items-center justify-center p-6 border border-slate-200 rounded-xl bg-slate-50">
              <div className="w-48 h-48 rounded-full overflow-hidden border-4 border-blue-700 bg-slate-900 flex items-center justify-center mb-4">
                {recording ? (
                  <video
                    ref={liveVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : videoPreviewUrl ? (
                  <video
                    src={videoPreviewUrl}
                    controls
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center px-4 text-slate-300">
                    <Video className="w-8 h-8 mx-auto mb-2 text-blue-400" aria-hidden="true" />
                    <p className="text-xs">Dumaloq video oynasi</p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {!recording ? (
                  <button
                    type="button"
                    onClick={startCircularRecording}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    Kamera bilan dumaloq video yozish
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCircularRecording}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
                  >
                    <StopCircle className="w-4 h-4" aria-hidden="true" />
                    Yozishni to‘xtatish
                  </button>
                )}

                <label className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-medium rounded-lg cursor-pointer transition-colors whitespace-nowrap">
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  Video fayl yuklash
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              {cameraError && (
                <p className="text-xs text-amber-700 mt-3 text-center max-w-md">{cameraError}</p>
              )}

              {videoBase64 && (
                <p className="text-xs text-emerald-700 mt-3 flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  Dumaloq video murojaat yuborishga tayyor
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Orqaga
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                {submitting ? 'Yuborilmoqda...' : 'Murojaatni yuborish'}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
