import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  DownloadCloud,
  FileCheck,
  HelpCircle,
  Image as ImageIcon,
  Minus,
  Plus,
  Users,
  Volume2,
} from 'lucide-react';
import { EncyclopediaSection, SubBranch } from '../types/encyclopedia';
import { TTSState } from '../hooks/useArabicTTS';
import { generateAndDownloadStoryCard } from '../utils/shareCard';
import { SectionIcon } from './SectionIcon';

interface ReaderViewProps {
  section: EncyclopediaSection;
  activeBranchId: string;
  onSelectBranch: (branchId: string) => void;
  onBack: () => void;
  isOfflineSaved: boolean;
  onSaveSectionOffline: (section: EncyclopediaSection) => void;
  fontSize: number;
  onChangeFontSize: (delta: number) => void;
  lineHeight: number;
  onToggleLineHeight: () => void;
  tts: TTSState;
  onStartTTS: (branchId: string, paragraphs: string[], startIdx?: number) => void;
}

export const ReaderView: React.FC<ReaderViewProps> = ({
  section,
  activeBranchId,
  onSelectBranch,
  onBack,
  isOfflineSaved,
  onSaveSectionOffline,
  fontSize,
  onChangeFontSize,
  lineHeight,
  onToggleLineHeight,
  tts,
  onStartTTS,
}) => {
  const branch: SubBranch =
    section.branches.find((b) => b.id === activeBranchId) || section.branches[0];

  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const paragraphRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    setQuizAnswers({});
  }, [section.id]);

  // Smooth scroll to active TTS paragraph
  useEffect(() => {
    if (tts.isPlaying && tts.branchId === branch.id && tts.activeParagraph >= 0) {
      const el = paragraphRefs.current[tts.activeParagraph];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [tts.activeParagraph, tts.isPlaying, tts.branchId, branch.id]);

  const isReadingThisBranch = tts.isPlaying && tts.branchId === branch.id;

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 pb-10">
      {/* Top Section Header Card */}
      <div className="card-gold rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3 py-1.5 rounded-xl subtle-surface cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للموسوعة</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Font Controls */}
            <div className="inline-flex items-center gap-1 px-2 py-1 rounded-xl subtle-surface text-xs font-bold">
              <button
                onClick={() => onChangeFontSize(-2)}
                aria-label="تصغير الخط"
                className="p-1 rounded hover:opacity-80 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-1">{fontSize}px</span>
              <button
                onClick={() => onChangeFontSize(2)}
                aria-label="تكبير الخط"
                className="p-1 rounded hover:opacity-80 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={onToggleLineHeight}
              className="px-2.5 py-1.5 rounded-xl subtle-surface text-xs font-bold cursor-pointer"
              title="ضبط المسافة بين السطور"
            >
              تباعد: {lineHeight === 1.8 ? 'عادي' : lineHeight === 2.1 ? 'مريح' : 'واسع'}
            </button>

            <button
              onClick={() => onSaveSectionOffline(section)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: isOfflineSaved
                  ? 'var(--accent-emerald-soft)'
                  : 'var(--accent-gold-soft)',
                color: isOfflineSaved ? 'var(--accent-emerald)' : 'var(--accent-gold)',
              }}
            >
              {isOfflineSaved ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>محفوظ أوفلاين</span>
                </>
              ) : (
                <>
                  <DownloadCloud className="w-3.5 h-3.5" />
                  <span>حفظ أوفلاين</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--accent-emerald-soft)',
              color: 'var(--accent-emerald)',
            }}
          >
            <SectionIcon name={section.iconName} className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-extrabold" style={{ color: 'var(--accent-gold)' }}>
              القسم {section.number} • {section.period}
            </div>
            <h1 className="text-lg sm:text-2xl font-extrabold leading-snug">{section.title}</h1>
            <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              {section.overview}
            </p>
          </div>
        </div>

        {/* Branch Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t" style={{ borderColor: 'var(--border-soft)' }}>
          {section.branches.map((b, idx) => {
            const active = b.id === branch.id;
            return (
              <button
                key={b.id}
                onClick={() => onSelectBranch(b.id)}
                className="px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? '#065F46' : 'var(--bg-app)',
                  color: active ? '#FFFFFF' : 'var(--text-secondary)',
                  borderColor: active ? '#065F46' : 'var(--border-soft)',
                }}
              >
                {idx + 1}. {b.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Branch Reading Card */}
      <article className="card-surface rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--border-soft)' }}>
          <div>
            <span
              className="inline-block text-xs font-bold px-2.5 py-0.5 rounded-full mb-1.5"
              style={{
                backgroundColor: 'var(--accent-lapis-soft)',
                color: 'var(--accent-lapis)',
              }}
            >
              {branch.period}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold leading-snug">{branch.title}</h2>
            <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              {branch.summary}
            </p>
          </div>

          <button
            onClick={() => onStartTTS(branch.id, branch.paragraphs, 0)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white shrink-0 cursor-pointer"
            style={{ backgroundColor: isReadingThisBranch ? '#1E3A8A' : '#065F46' }}
          >
            <Volume2 className="w-4 h-4" />
            <span>{isReadingThisBranch ? 'جارٍ السرد الصوتي...' : 'استمع للسرد الصوتي'}</span>
          </button>
        </div>

        {/* Key Figures */}
        {branch.keyFigures.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-bold ml-1" style={{ color: 'var(--accent-gold)' }}>
              <Users className="w-3.5 h-3.5" />
              أبرز الشخصيات والرموز:
            </span>
            {branch.keyFigures.map((fig) => (
              <span
                key={fig}
                className="text-xs font-semibold px-2.5 py-1 rounded-lg subtle-surface"
              >
                {fig}
              </span>
            ))}
          </div>
        )}

        {/* Narrative Paragraphs (Amiri font + Follow-Along highlight + Share Card) */}
        <div className="space-y-4">
          {branch.paragraphs.map((para, idx) => {
            const isHighlighted = isReadingThisBranch && tts.activeParagraph === idx;
            return (
              <div
                key={idx}
                ref={(el) => {
                  paragraphRefs.current[idx] = el;
                }}
                className="rounded-xl p-3.5 sm:p-4 transition-colors border"
                style={{
                  backgroundColor: isHighlighted ? 'var(--highlight-tts)' : 'transparent',
                  borderColor: isHighlighted ? 'var(--border-gold)' : 'transparent',
                }}
              >
                <p
                  className="reading-prose text-justify"
                  style={{ fontSize: `${fontSize}px`, lineHeight }}
                >
                  {para}
                </p>
                <div className="mt-2.5 flex items-center justify-end gap-2">
                  <button
                    onClick={() => onStartTTS(branch.id, branch.paragraphs, idx)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg subtle-surface hover:opacity-80 cursor-pointer"
                    style={{ color: 'var(--accent-emerald)' }}
                  >
                    <Volume2 className="w-3 h-3" />
                    <span>اقرأ من هنا</span>
                  </button>
                  <button
                    onClick={() =>
                      generateAndDownloadStoryCard({
                        title: branch.title,
                        sectionTitle: section.shortTitle,
                        period: branch.period,
                        excerpt: para,
                        source: branch.sources[0] || 'موسوعة آفاق التاريخ ومصر الحديثة',
                      })
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg subtle-surface hover:opacity-80 cursor-pointer"
                    style={{ color: 'var(--accent-gold)' }}
                  >
                    <ImageIcon className="w-3 h-3" />
                    <span>بطاقة مشاركة</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Visual Timeline */}
        {branch.timeline && branch.timeline.length > 0 && (
          <div className="pt-4 border-t space-y-3" style={{ borderColor: 'var(--border-soft)' }}>
            <h3 className="font-extrabold text-sm sm:text-base flex items-center gap-2" style={{ color: 'var(--accent-lapis)' }}>
              <BookOpen className="w-4 h-4" />
              <span>التسلسل الزمني لأبرز المحطات</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {branch.timeline.map((ev, i) => (
                <div
                  key={i}
                  className="rounded-xl p-3 border-r-4 border-r-[#C89D3C] subtle-surface"
                >
                  <div className="text-xs font-extrabold" style={{ color: 'var(--accent-gold)' }}>
                    {ev.year}
                  </div>
                  <div className="font-bold text-sm mt-0.5">{ev.title}</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {ev.detail}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Evidence & Sources Box */}
        <div
          className="rounded-xl p-4 border space-y-2"
          style={{
            backgroundColor: 'var(--accent-gold-soft)',
            borderColor: 'var(--border-gold)',
          }}
        >
          <div className="flex items-center gap-2 font-extrabold text-sm" style={{ color: 'var(--accent-gold)' }}>
            <FileCheck className="w-4 h-4" />
            <span>التوثيق والأدلة والمراجع المعتبرة</span>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
            {branch.evidenceNote}
          </p>
          <ul className="list-disc pr-5 text-xs space-y-1" style={{ color: 'var(--text-secondary)' }}>
            {branch.sources.map((src) => (
              <li key={src}>{src}</li>
            ))}
          </ul>
        </div>
      </article>

      {/* Quick Chapter Quiz */}
      {section.quiz.length > 0 && (
        <section className="card-surface rounded-2xl p-4 sm:p-5 space-y-4">
          <h3 className="font-extrabold text-base flex items-center gap-2" style={{ color: 'var(--accent-emerald)' }}>
            <HelpCircle className="w-5 h-5" />
            <span>اختبار سريع في نهاية القسم</span>
          </h3>
          <div className="space-y-4">
            {section.quiz.map((q, qIdx) => {
              const selected = quizAnswers[qIdx];
              const answered = selected !== undefined;
              return (
                <div key={qIdx} className="rounded-xl p-3.5 subtle-surface space-y-2.5">
                  <div className="font-bold text-sm">
                    {qIdx + 1}. {q.question}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const isCorrect = oIdx === q.correctIndex;
                      const isPicked = selected === oIdx;
                      let bg = 'var(--bg-surface)';
                      let border = 'var(--border-soft)';
                      if (answered) {
                        if (isCorrect) {
                          bg = 'var(--accent-emerald-soft)';
                          border = '#065F46';
                        } else if (isPicked && !isCorrect) {
                          bg = '#FEE2E2';
                          border = '#DC2626';
                        }
                      }
                      return (
                        <button
                          key={oIdx}
                          onClick={() =>
                            setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                          }
                          className="p-2.5 rounded-xl text-right text-xs sm:text-sm font-semibold border cursor-pointer transition-colors"
                          style={{ backgroundColor: bg, borderColor: border }}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <div className="text-xs font-semibold pt-1" style={{ color: 'var(--accent-emerald)' }}>
                      {selected === q.correctIndex ? '✓ إجابة صحيحة! ' : '✗ الإجابة الصحيحة موضّحة بالأخضر. '}
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
