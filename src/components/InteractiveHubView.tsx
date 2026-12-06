import React, { useState } from 'react';
import { FileCheck, GitCompare, Image as ImageIcon, Layers, Search } from 'lucide-react';
import {
  DOCUMENTS_VAULT,
  ERA_COMPARISONS,
  ERA_INTERSECTIONS,
} from '../data/interactiveData';
import { generateAndDownloadStoryCard } from '../utils/shareCard';

interface InteractiveHubViewProps {
  initialTab: 'vault' | 'intersections' | 'compare';
  onOpenSection: (sectionId: string) => void;
}

export const InteractiveHubView: React.FC<InteractiveHubViewProps> = ({
  initialTab,
  onOpenSection,
}) => {
  const [tab, setTab] = useState<'vault' | 'intersections' | 'compare'>(initialTab);
  const [docFilter, setDocFilter] = useState('');
  const [leftEraId, setLeftEraId] = useState(ERA_COMPARISONS[2].id);
  const [rightEraId, setRightEraId] = useState(ERA_COMPARISONS[4].id);

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const filteredDocs = DOCUMENTS_VAULT.filter((d) => {
    if (!docFilter.trim()) return true;
    const q = docFilter.trim().toLowerCase();
    return `${d.title} ${d.date} ${d.summary} ${d.quote} ${d.tags.join(' ')}`
      .toLowerCase()
      .includes(q);
  });

  const leftEra = ERA_COMPARISONS.find((e) => e.id === leftEraId) || ERA_COMPARISONS[0];
  const rightEra = ERA_COMPARISONS.find((e) => e.id === rightEraId) || ERA_COMPARISONS[1];

  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 pb-10">
      {/* Mode Switcher */}
      <div className="card-gold rounded-2xl p-3 flex flex-wrap gap-2">
        <button
          onClick={() => setTab('vault')}
          className="flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          style={{
            backgroundColor: tab === 'vault' ? '#065F46' : 'var(--bg-app)',
            color: tab === 'vault' ? '#FFFFFF' : 'var(--text-secondary)',
          }}
        >
          <FileCheck className="w-4 h-4" />
          <span>خزينة الوثائق والمواثيق</span>
        </button>

        <button
          onClick={() => setTab('intersections')}
          className="flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          style={{
            backgroundColor: tab === 'intersections' ? '#065F46' : 'var(--bg-app)',
            color: tab === 'intersections' ? '#FFFFFF' : 'var(--text-secondary)',
          }}
        >
          <Layers className="w-4 h-4" />
          <span>تقاطع العصور</span>
        </button>

        <button
          onClick={() => setTab('compare')}
          className="flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          style={{
            backgroundColor: tab === 'compare' ? '#065F46' : 'var(--bg-app)',
            color: tab === 'compare' ? '#FFFFFF' : 'var(--text-secondary)',
          }}
        >
          <GitCompare className="w-4 h-4" />
          <span>مقارنة العصور والفترات</span>
        </button>
      </div>

      {/* TAB 1: Documents Vault */}
      {tab === 'vault' && (
        <div className="space-y-4">
          <div className="card-surface rounded-2xl p-3.5 flex items-center gap-2.5">
            <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={docFilter}
              onChange={(e) => setDocFilter(e.target.value)}
              placeholder="ابحث داخل خزينة الوثائق (دار المحكمة، دستور 1923، طابا، تأميم القناة، الأهلي، الزمالك، غرناطة...)"
              className="w-full bg-transparent outline-none text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDocs.map((doc) => (
              <article
                key={doc.id}
                className="card-surface border-r-4 border-r-[#C89D3C] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold" style={{ color: 'var(--accent-gold)' }}>
                      {doc.date}
                    </span>
                    <button
                      onClick={() => onOpenSection(doc.sectionId)}
                      className="text-[11px] font-bold px-2 py-0.5 rounded-lg cursor-pointer"
                      style={{
                        backgroundColor: 'var(--accent-lapis-soft)',
                        color: 'var(--accent-lapis)',
                      }}
                    >
                      {doc.sectionTitle} ←
                    </button>
                  </div>
                  <h2 className="font-extrabold text-base">{doc.title}</h2>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {doc.summary}
                  </p>
                  <blockquote
                    className="reading-prose text-base p-3 rounded-xl border-r-2 border-r-[#065F46] subtle-surface"
                  >
                    {doc.quote}
                  </blockquote>
                </div>

                <div className="pt-2 border-t flex items-center justify-between gap-2 text-xs" style={{ borderColor: 'var(--border-soft)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{doc.source}</span>
                  <button
                    onClick={() =>
                      generateAndDownloadStoryCard({
                        title: doc.title,
                        sectionTitle: 'خزينة الوثائق والمواثيق',
                        period: doc.date,
                        excerpt: doc.quote,
                        source: doc.source,
                      })
                    }
                    className="inline-flex items-center gap-1 font-bold px-2.5 py-1 rounded-lg shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-gold-soft)',
                      color: 'var(--accent-gold)',
                    }}
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>بطاقة</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: Era Intersections */}
      {tab === 'intersections' && (
        <div className="space-y-4">
          {ERA_INTERSECTIONS.map((inter) => (
            <section key={inter.id} className="card-surface rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-extrabold text-base sm:text-lg">{inter.title}</h2>
                <span
                  className="text-xs font-extrabold px-3 py-1 rounded-full"
                  style={{
                    backgroundColor: 'var(--accent-gold-soft)',
                    color: 'var(--accent-gold)',
                  }}
                >
                  {inter.periodLabel}
                </span>
              </div>
              <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                {inter.description}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {inter.events.map((ev, idx) => (
                  <button
                    key={idx}
                    onClick={() => onOpenSection(ev.sectionId)}
                    className="text-right rounded-xl p-3 subtle-surface border border-transparent hover:border-[#C89D3C] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span style={{ color: 'var(--accent-emerald)' }}>{ev.region}</span>
                      <span style={{ color: 'var(--accent-gold)' }}>{ev.year}</span>
                    </div>
                    <p className="text-xs sm:text-sm mt-1 leading-relaxed">{ev.event}</p>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* TAB 3: Era Comparison */}
      {tab === 'compare' && (
        <div className="space-y-4">
          <div className="card-surface rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--accent-emerald)' }}>
                العصر / الحضارة الأولى
              </label>
              <select
                value={leftEraId}
                onChange={(e) => setLeftEraId(e.target.value)}
                className="w-full p-2.5 rounded-xl text-sm font-bold subtle-surface border outline-none cursor-pointer"
                style={{ borderColor: 'var(--border-soft)' }}
              >
                {ERA_COMPARISONS.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title} ({e.period})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: 'var(--accent-lapis)' }}>
                العصر / الحضارة الثانية
              </label>
              <select
                value={rightEraId}
                onChange={(e) => setRightEraId(e.target.value)}
                className="w-full p-2.5 rounded-xl text-sm font-bold subtle-surface border outline-none cursor-pointer"
                style={{ borderColor: 'var(--border-soft)' }}
              >
                {ERA_COMPARISONS.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title} ({e.period})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="card-surface rounded-2xl overflow-hidden">
            {[
              { label: 'الفترة الزمنية', a: leftEra.period, b: rightEra.period },
              { label: 'النطاق الجغرافي', a: leftEra.region, b: rightEra.region },
              { label: 'نظام الحكم والإدارة', a: leftEra.governance, b: rightEra.governance },
              { label: 'الاقتصاد والموارد', a: leftEra.economy, b: rightEra.economy },
              { label: 'العلم والثقافة والعمارة', a: leftEra.scienceAndCulture, b: rightEra.scienceAndCulture },
              { label: 'نقطة التحول الكبرى', a: leftEra.turningPoint, b: rightEra.turningPoint },
              { label: 'الأثر التاريخي الباقي', a: leftEra.legacy, b: rightEra.legacy },
            ].map((row, idx) => (
              <div
                key={row.label}
                className="grid grid-cols-1 md:grid-cols-12 border-b last:border-b-0"
                style={{
                  borderColor: 'var(--border-soft)',
                  backgroundColor: idx % 2 === 0 ? 'transparent' : 'var(--bg-app)',
                }}
              >
                <div
                  className="md:col-span-3 p-3 font-extrabold text-xs sm:text-sm"
                  style={{ color: 'var(--accent-gold)' }}
                >
                  {row.label}
                </div>
                <div className="md:col-span-4 p-3 text-xs sm:text-sm leading-relaxed border-t md:border-t-0 md:border-r" style={{ borderColor: 'var(--border-soft)' }}>
                  <span className="md:hidden font-bold block text-[11px] mb-0.5" style={{ color: 'var(--accent-emerald)' }}>
                    {leftEra.title}:
                  </span>
                  {row.a}
                </div>
                <div className="md:col-span-5 p-3 text-xs sm:text-sm leading-relaxed border-t md:border-t-0 md:border-r" style={{ borderColor: 'var(--border-soft)' }}>
                  <span className="md:hidden font-bold block text-[11px] mb-0.5" style={{ color: 'var(--accent-lapis)' }}>
                    {rightEra.title}:
                  </span>
                  {row.b}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
