import React, { useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  DownloadCloud,
  FileCheck,
  GitCompare,
  Layers,
  PlayCircle,
  Search,
} from 'lucide-react';
import { ENCYCLOPEDIA_SECTIONS, getTotalBranchesCount } from '../data/encyclopedia';
import { DOCUMENTS_VAULT } from '../data/interactiveData';
import { EncyclopediaSection, ReadingPosition, SectionCategory } from '../types/encyclopedia';
import { SectionIcon } from './SectionIcon';

interface HomeViewProps {
  offlineIds: string[];
  lastPosition: ReadingPosition | null;
  onOpenSection: (sectionId: string, branchId?: string) => void;
  onSaveAllOffline: () => void;
  savingAllOffline: boolean;
  onOpenTab: (tab: 'search' | 'vault' | 'intersections' | 'compare') => void;
}

const CATEGORY_FILTERS: { id: 'all' | SectionCategory; label: string }[] = [
  { id: 'all', label: 'جميع الأقسام (12)' },
  { id: 'egypt', label: 'تاريخ مصر الحديث' },
  { id: 'world', label: 'حضارات العالم' },
  { id: 'modern', label: 'العصر الحديث والمعاصر' },
  { id: 'sports', label: 'الأهلي والزمالك' },
  { id: 'documents', label: 'الوثائق والمواثيق' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  offlineIds,
  lastPosition,
  onOpenSection,
  onSaveAllOffline,
  savingAllOffline,
  onOpenTab,
}) => {
  const [filter, setFilter] = useState<'all' | SectionCategory>('all');

  const filteredSections: EncyclopediaSection[] =
    filter === 'all'
      ? ENCYCLOPEDIA_SECTIONS
      : ENCYCLOPEDIA_SECTIONS.filter((s) => s.category === filter);

  const lastSection = lastPosition
    ? ENCYCLOPEDIA_SECTIONS.find((s) => s.id === lastPosition.sectionId)
    : null;
  const lastBranch =
    lastSection && lastPosition
      ? lastSection.branches.find((b) => b.id === lastPosition.branchId)
      : null;

  const allSaved = offlineIds.length >= ENCYCLOPEDIA_SECTIONS.length;

  const getAccentBorder = (accent: EncyclopediaSection['accentColor']) => {
    if (accent === 'emerald') return 'border-r-4 border-r-[#065F46]';
    if (accent === 'lapis') return 'border-r-4 border-r-[#1E3A8A]';
    return 'border-r-4 border-r-[#B45309]';
  };

  const getAccentBadge = (accent: EncyclopediaSection['accentColor']) => {
    if (accent === 'emerald')
      return { backgroundColor: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)' };
    if (accent === 'lapis')
      return { backgroundColor: 'var(--accent-lapis-soft)', color: 'var(--accent-lapis)' };
    return { backgroundColor: 'var(--accent-gold-soft)', color: 'var(--accent-gold)' };
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
      {/* Hero Banner */}
      <section
        className="rounded-2xl p-5 sm:p-7 border-2 relative overflow-hidden"
        style={{
          backgroundColor: '#065F46',
          borderColor: '#C89D3C',
          color: '#FAF6EE',
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#1E3A8A] text-amber-200 border border-[#C89D3C]">
              <BookMarked className="w-3.5 h-3.5" />
              <span>موسوعة مقروءة ومسموعة وأوفلاين • إصدار موثّق</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-snug text-white">
              موسوعة آفاق التاريخ ومصر الحديثة
            </h1>
            <p className="text-sm sm:text-base text-emerald-50 leading-relaxed">
              الحضارات، الدول، والوثائق — من الأندلس والصين والهند والأمريكتين وإفريقيا وأوروبا، إلى تاريخ مصر الحديث كاملاً حتى 2011م، وفصل تاريخ الأهلي والزمالك وخزينة الوثائق والمواثيق.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-900/80 border border-emerald-700 text-amber-200">
                12 قسماً رئيسياً
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-900/80 border border-emerald-700 text-amber-200">
                {getTotalBranchesCount()} فرعاً تفصيلياً
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-900/80 border border-emerald-700 text-amber-200">
                {DOCUMENTS_VAULT.length} وثيقة وميثاقاً
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-900/80 border border-emerald-700 text-amber-200">
                قارئ صوتي عربي متزامن
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <button
              onClick={onSaveAllOffline}
              disabled={savingAllOffline}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer"
              style={{
                backgroundColor: allSaved ? '#1E3A8A' : '#C89D3C',
                color: allSaved ? '#FFFFFF' : '#0F172A',
              }}
            >
              {allSaved ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>الموسوعة محفوظة أوفلاين بالكامل</span>
                </>
              ) : (
                <>
                  <DownloadCloud className="w-4 h-4" />
                  <span>{savingAllOffline ? 'جارٍ الحفظ...' : 'حفظ الموسوعة بالكامل أوفلاين'}</span>
                </>
              )}
            </button>

            <button
              onClick={() => onOpenTab('search')}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm bg-white text-slate-900 hover:bg-amber-50 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4 text-[#065F46]" />
              <span>البحث الشامل في الموسوعة</span>
            </button>
          </div>
        </div>
      </section>

      {/* Resume Reading Banner */}
      {lastSection && lastBranch && (
        <div className="card-gold rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--accent-gold-soft)', color: 'var(--accent-gold)' }}
            >
              <PlayCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold" style={{ color: 'var(--accent-gold)' }}>
                استكمل القراءة من آخر موضع محفوظ
              </div>
              <div className="font-bold text-sm sm:text-base">{lastBranch.title}</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {lastSection.shortTitle} • {lastBranch.period}
              </div>
            </div>
          </div>
          <button
            onClick={() => onOpenSection(lastSection.id, lastBranch.id)}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer shrink-0"
            style={{ backgroundColor: '#065F46' }}
          >
            متابعة القراءة
          </button>
        </div>
      )}

      {/* Interactive Shortcuts Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          onClick={() => onOpenTab('vault')}
          className="card-surface rounded-xl p-3.5 text-right flex items-center gap-3 hover:border-[#C89D3C] transition-colors cursor-pointer"
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-gold-soft)', color: 'var(--accent-gold)' }}
          >
            <FileCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm">خزينة الوثائق والمواثيق</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {DOCUMENTS_VAULT.length} فرماناً ودستوراً ومعاهدة موثّقة
            </div>
          </div>
        </button>

        <button
          onClick={() => onOpenTab('intersections')}
          className="card-surface rounded-xl p-3.5 text-right flex items-center gap-3 hover:border-[#C89D3C] transition-colors cursor-pointer"
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)' }}
          >
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm">تقاطع العصور</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              الأحداث المتزامنة في العالم ومصر
            </div>
          </div>
        </button>

        <button
          onClick={() => onOpenTab('compare')}
          className="card-surface rounded-xl p-3.5 text-right flex items-center gap-3 hover:border-[#C89D3C] transition-colors cursor-pointer"
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-lapis-soft)', color: 'var(--accent-lapis)' }}
          >
            <GitCompare className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-sm">مقارنة العصور والفترات</div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              مقارنة تفاعلية بين الحضارات والعصور
            </div>
          </div>
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORY_FILTERS.map((cat) => {
          const active = filter === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setFilter(cat.id)}
              className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer border"
              style={{
                backgroundColor: active ? '#065F46' : 'var(--bg-surface)',
                color: active ? '#FFFFFF' : 'var(--text-secondary)',
                borderColor: active ? '#065F46' : 'var(--border-soft)',
              }}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Sections Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-6">
        {filteredSections.map((section) => {
          const isSaved = offlineIds.includes(section.id);
          return (
            <article
              key={section.id}
              onClick={() => onOpenSection(section.id)}
              className={`card-surface ${getAccentBorder(section.accentColor)} rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-[#C89D3C] transition-colors cursor-pointer`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={getAccentBadge(section.accentColor)}
                    >
                      <SectionIcon name={section.iconName} className="w-5 h-5" />
                    </div>
                    <div>
                      <span
                        className="text-xs font-extrabold block"
                        style={{ color: 'var(--accent-gold)' }}
                      >
                        القسم {section.number} • {section.period}
                      </span>
                      <h2 className="font-extrabold text-base leading-snug">{section.shortTitle}</h2>
                    </div>
                  </div>
                  {isSaved && (
                    <span
                      title="محفوظ أوفلاين"
                      className="text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: 'var(--accent-emerald-soft)',
                        color: 'var(--accent-emerald)',
                      }}
                    >
                      أوفلاين ✓
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {section.subtitle}
                </p>
              </div>

              <div
                className="pt-3 border-t flex items-center justify-between text-xs font-bold"
                style={{ borderColor: 'var(--border-soft)' }}
              >
                <span style={{ color: 'var(--text-muted)' }}>
                  {section.branches.length} {section.branches.length > 2 ? 'فروع' : 'فرعان'} • اختبار سريع
                </span>
                <span style={{ color: 'var(--accent-emerald)' }}>افتح القسم ←</span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
