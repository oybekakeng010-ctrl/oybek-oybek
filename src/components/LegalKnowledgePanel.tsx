import React, { useState } from 'react';
import { BookOpen, FileUp, Plus, Search, Trash2 } from 'lucide-react';
import { LegalDocument } from '../types';
import { apiRequest } from '../utils/api';

interface LegalKnowledgePanelProps {
  docs: LegalDocument[];
  onDocsChanged: (docs: LegalDocument[]) => void;
}

const CODE_TYPES: LegalDocument['codeType'][] = [
  'Konstitutsiya',
  'Jinoyat kodeksi',
  'MJtK',
  'Fuqarolik kodeksi',
  'Boshqa adabiyot',
];

export const LegalKnowledgePanel: React.FC<LegalKnowledgePanelProps> = ({
  docs,
  onDocsChanged,
}) => {
  const [search, setSearch] = useState('');
  const [codeFilter, setCodeFilter] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState<number>(24);

  const [title, setTitle] = useState('');
  const [codeType, setCodeType] = useState<LegalDocument['codeType']>('Jinoyat kodeksi');
  const [articleRef, setArticleRef] = useState('');
  const [keywords, setKeywords] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = docs.filter((d) => {
    if (codeFilter !== 'all' && d.codeType !== codeFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.title.toLowerCase().includes(q) ||
      d.articleRef.toLowerCase().includes(q) ||
      d.content.toLowerCase().includes(q) ||
      d.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });

  function handleUploadTextFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
        setContent(reader.result.slice(0, 12000));
      }
    };
    reader.readAsText(file);
  }

  async function handleAddDoc(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await apiRequest<{ doc: LegalDocument }>('/api/legal-docs', {
        method: 'POST',
        body: JSON.stringify({
          title,
          codeType,
          articleRef,
          content,
          keywords,
        }),
      });
      onDocsChanged([res.doc, ...docs]);
      setTitle('');
      setArticleRef('');
      setKeywords('');
      setContent('');
    } catch (err) {
      setError(err instanceof Error ? err.message : "Hujjatni saqlashda xatolik.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteDoc(id: string) {
    try {
      await apiRequest(`/api/legal-docs/${id}`, { method: 'DELETE' });
      onDocsChanged(docs.filter((d) => d.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "O'chirishda xatolik.");
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Add Legal Document / Literature Form */}
      <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Qonunchilik Adabiyoti Qo‘shish
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              AI tahlilchi murojaatlarni baholashda ushbu manbalarga tayanadi
            </p>
          </div>
          <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap">
            <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
            TXT yuklash
            <input
              type="file"
              accept=".txt,.md,.csv"
              onChange={handleUploadTextFile}
              className="sr-only"
            />
          </label>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleAddDoc} className="space-y-3.5">
          <div>
            <label htmlFor="kb-title" className="block text-xs font-medium text-slate-700 mb-1">
              Manba yoki qonun nomi
            </label>
            <input
              id="kb-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Masalan: O'zbekiston Respublikasi Mehnat kodeksi"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="kb-type" className="block text-xs font-medium text-slate-700 mb-1">
                Hujjat turi
              </label>
              <select
                id="kb-type"
                value={codeType}
                onChange={(e) => setCodeType(e.target.value as LegalDocument['codeType'])}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {CODE_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {ct}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="kb-ref" className="block text-xs font-medium text-slate-700 mb-1">
                Modda / Bob
              </label>
              <input
                id="kb-ref"
                type="text"
                required
                value={articleRef}
                onChange={(e) => setArticleRef(e.target.value)}
                placeholder="JK 169-modda"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="kb-keywords" className="block text-xs font-medium text-slate-700 mb-1">
              Kalit so‘zlar (vergul bilan)
            </label>
            <input
              id="kb-keywords"
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="o'g'irlik, mulk, talon-taroj"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label htmlFor="kb-content" className="block text-xs font-medium text-slate-700 mb-1">
              Normativ matn va jazo choralari
            </label>
            <textarea
              id="kb-content"
              rows={5}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Modda matni, javobgarlik va izohlarni kiriting..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Saqlanmoqda...' : 'Bazaga qo‘shish'}
          </button>
        </form>
      </section>

      {/* Existing Legal Documents List */}
      <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">
                O‘zbekiston Qonunchilik Bazasi ({docs.length})
              </h2>
            </div>

            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
              <input
                type="search"
                aria-label="Qonunchilik hujjatlarini qidirish"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleCount(24);
                }}
                placeholder="Modda yoki kalit so‘z..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setCodeFilter('all');
                setVisibleCount(24);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                codeFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Barchasi
            </button>
            {CODE_TYPES.map((ct) => (
              <button
                key={ct}
                type="button"
                onClick={() => {
                  setCodeFilter(ct);
                  setVisibleCount(24);
                }}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  codeFilter === ct
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ct}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Qidiruv bo‘yicha qonunchilik hujjati topilmadi.
            </div>
          ) : (
            filtered.slice(0, visibleCount).map((doc) => (
              <article key={doc.id} className="p-5 hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-medium text-blue-800">{doc.codeType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-700">{doc.articleRef}</span>
                      <span aria-hidden="true">·</span>
                      <span>{doc.addedBy}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">{doc.title}</h3>
                  </div>

                  <button
                    type="button"
                    aria-label={`${doc.title} hujjatini o'chirish`}
                    onClick={() => handleDeleteDoc(doc.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{doc.content}</p>
              </article>
            ))
          )}
        </div>

        {filtered.length > visibleCount && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              Ko‘rsatilmoqda: {Math.min(visibleCount, filtered.length)} / {filtered.length} ta hujjat
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 30)}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                Yana 30 ta yuklash
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filtered.length)}
                className="px-3 py-1.5 text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition-colors whitespace-nowrap"
              >
                Barchasini ko‘rsatish ({filtered.length})
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
