import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  DownloadCloud,
  FileCheck,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Mic,
  Minus,
  Plus,
  Users,
  Volume2,
} from 'lucide-react';
import { EncyclopediaSection } from '../types/encyclopedia';
import { TTSState } from '../hooks/useArabicTTS';
import {
  ARABIC_NARRATOR_PROFILES,
  buildSectionNarrationQueue,
  findGlobalNarrationIndex,
  NarrationParagraphItem,
  NO_ARABIC_VOICE_WEB_NOTICE,
} from '../utils/arabicNarration';
import { generateAndDownloadStoryCard } from '../utils/shareCard';
import { SectionIcon } from './SectionIcon';

interface ReaderViewProps {
  section: EncyclopediaSection;
  activeBranchId: string;
  scrollTargetToken: number;
  scrollTargetBranchId: string;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  onActiveBranchChange: (branchId: string) => void;
  onBack: () => void;
  isOfflineSaved: boolean;
  onSaveSectionOffline: (section: EncyclopediaSection) => void;
  fontSize: number;
  onChangeFontSize: (delta: number) => void;
  lineHeight: number;
  onToggleLineHeight: () => void;
  tts: TTSState;
  onStartNarrative: (sectionId: string, queue: NarrationParagraphItem[], startIdx?: number) => void;
  onSelectProfile: (profileId: string) => void;
  onSelectVoice: (voiceId: string) => void;
}

export const ReaderView: React.FC<ReaderViewProps> = ({
  section,
  activeBranchId,
  scrollTargetToken,
  scrollTargetBranchId,
  scrollContainerRef,
  onActiveBranchChange,
  onBack,
  isOfflineSaved,
  onSaveSectionOffline,
  fontSize,
  onChangeFontSize,
  lineHeight,
  onToggleLineHeight,
  tts,
  onStartNarrative,
  onSelectProfile,
  onSelectVoice,
}) => {
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [scrollProgress, setScrollProgress] = useState(0);

  const chapterRefs = useRef<Record<string, HTMLElement | null>>({});
  const paragraphRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const pillRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const narrationQueue = useMemo(() => buildSectionNarrationQueue(section), [section]);
  const totalNarrativeParagraphs = narrationQueue.length;

  useEffect(() => {
    setQuizAnswers({});
  }, [section.id]);

  // Scroll to requested chapter when opened from Index / Search / Resume Reading / Pill click
  useEffect(() => {
    if (!scrollTargetBranchId) return;
    const isFirstBranch = section.branches[0]?.id === scrollTargetBranchId;
    if (scrollTargetToken === 0 && isFirstBranch) {
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      const targetEl = chapterRefs.current[scrollTargetBranchId];
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [section.id, section.branches, scrollTargetBranchId, scrollTargetToken, scrollContainerRef]);

  // Track continuous scroll progress & active chapter inside main scroll container
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return undefined;

    const handleScroll = () => {
      const maxScroll = Math.max(1, container.scrollHeight - container.clientHeight);
      const pct = Math.min(100, Math.max(0, Math.round((container.scrollTop / maxScroll) * 100)));
      setScrollProgress(pct);

      const containerTop = container.getBoundingClientRect().top;
      let currentId = section.branches[0]?.id;
      for (const b of section.branches) {
        const el = chapterRefs.current[b.id];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top - containerTop <= 160) {
          currentId = b.id;
        }
      }
      if (currentId && currentId !== activeBranchId) {
        onActiveBranchChange(currentId);
      }
    };

    handleScroll();
    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', handleScroll);
    };
  }, [section.id, section.branches, activeBranchId, onActiveBranchChange, scrollContainerRef]);

  // Auto-keep active chapter pill visible inside horizontal pill bar
  useEffect(() => {
    const pill = pillRefs.current[activeBranchId];
    if (pill) {
      pill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [activeBranchId]);

  // Smooth scroll to active TTS paragraph across all chapters
  useEffect(() => {
    if (tts.isPlaying && tts.sectionId === section.id && tts.branchId && tts.activeParagraph >= 0) {
      const key = `${tts.branchId}::${tts.activeParagraph}`;
      const el = paragraphRefs.current[key];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if (tts.branchId !== activeBranchId) {
        onActiveBranchChange(tts.branchId);
      }
    }
  }, [
    tts.isPlaying,
    tts.sectionId,
    tts.branchId,
    tts.activeParagraph,
    section.id,
    activeBranchId,
    onActiveBranchChange,
  ]);

  const isReadingThisSection = tts.isPlaying && tts.sectionId === section.id;

  const jumpToChapter = (branchId: string) => {
    onActiveBranchChange(branchId);
    const el = chapterRefs.current[branchId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handlePlayFrom = (branchId: string, paragraphIndex = 0) => {
    const globalIdx = findGlobalNarrationIndex(narrationQueue, branchId, paragraphIndex);
    onStartNarrative(section.id, narrationQueue, globalIdx);
  };

  const displayProgress = isReadingThisSection ? tts.progressPercent : scrollProgress;

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 pb-12 space-y-4">
      {/* Top Section Overview Card */}
      <div className="card-gold rounded-2xl p-4 sm:p-5 mt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold px-3 py-1.5 rounded-xl subtle-surface cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للموسوعة</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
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
          <div className="min-w-0 flex-1">
            <div className="text-xs font-extrabold flex flex-wrap items-center gap-2" style={{ color: 'var(--accent-gold)' }}>
              <span>
                القسم {section.number} • {section.period}
              </span>
              <span className="px-2 py-0.5 rounded-full subtle-surface text-[11px]">
                {section.branches.length} فصول متصلة • {totalNarrativeParagraphs} فقرة موثّقة
              </span>
            </div>
            <h1 className="text-lg sm:text-2xl font-extrabold leading-snug mt-0.5">{section.title}</h1>
            <p className="text-xs sm:text-sm mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {section.overview}
            </p>
          </div>
        </div>

        {/* Full-Story Audio Narrator Launcher */}
        <div
          className="pt-3 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
          style={{ borderColor: 'var(--border-soft)' }}
        >
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl subtle-surface">
              <Mic className="w-3.5 h-3.5" style={{ color: 'var(--accent-emerald)' }} />
              <select
                aria-label="اختيار الراوي العربي"
                value={tts.profileId}
                onChange={(e) => onSelectProfile(e.target.value)}
                className="bg-transparent font-bold outline-none cursor-pointer"
              >
                {ARABIC_NARRATOR_PROFILES.map((p) => (
                  <option key={p.id} value={p.id} style={{ color: '#0F172A' }}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {tts.detectedVoices.length > 0 && (
              <select
                aria-label="اختيار صوت النظام العربي"
                value={tts.selectedVoiceId}
                onChange={(e) => onSelectVoice(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl subtle-surface text-xs font-bold outline-none cursor-pointer max-w-[220px]"
              >
                <option value="" style={{ color: '#0F172A' }}>
                  صوت عربي تلقائي
                </option>
                {tts.detectedVoices.map((v) => (
                  <option key={v.id} value={v.id} style={{ color: '#0F172A' }}>
                    {v.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <button
            onClick={() => handlePlayFrom(section.branches[0].id, 0)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white shrink-0 cursor-pointer"
            style={{ backgroundColor: isReadingThisSection ? '#1E3A8A' : '#065F46' }}
          >
            <Volume2 className="w-4 h-4" />
            <span>
              {isReadingThisSection
                ? 'جارٍ سرد الملحمة كاملة...'
                : 'استمع للسرد الكامل من البداية'}
            </span>
          </button>
        </div>

        {/* Clear Arabic voice notice on Web if no Arabic system voice is installed */}
        {!tts.isNative && !tts.hasArabicVoice && (
          <div
            className="rounded-xl p-3 border text-xs flex items-start gap-2 leading-relaxed"
            style={{
              backgroundColor: 'var(--accent-gold-soft)',
              borderColor: 'var(--border-gold)',
              color: 'var(--text-primary)',
            }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-gold)' }} />
            <span>{NO_ARABIC_VOICE_WEB_NOTICE}</span>
          </div>
        )}
      </div>

      {/* Sticky Chapter/Stage Pills & Continuous Narrative Progress Bar */}
      <div
        className="sticky top-0 z-20 rounded-2xl border shadow-sm px-3 py-2.5 space-y-2"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-gold)',
        }}
      >
        <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold">
          <span className="flex items-center gap-1.5" style={{ color: 'var(--accent-emerald)' }}>
            <Layers className="w-3.5 h-3.5" />
            <span>فصول السرد المتصل ({section.branches.length})</span>
          </span>
          <span style={{ color: 'var(--accent-gold)' }}>
            {isReadingThisSection
              ? `تقدّم السرد الصوتي: ${displayProgress}%`
              : `تقدّم القراءة المتصلة: ${displayProgress}%`}
          </span>
        </div>

        <div className="w-full h-1.5 rounded-full overflow-hidden subtle-surface">
          <div
            className="h-full transition-all duration-200 rounded-full"
            style={{
              width: `${displayProgress}%`,
              backgroundColor: isReadingThisSection ? '#1E3A8A' : '#065F46',
            }}
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {section.branches.map((b, idx) => {
            const active = b.id === activeBranchId;
            return (
              <button
                key={b.id}
                ref={(el) => {
                  pillRefs.current[b.id] = el;
                }}
                onClick={() => jumpToChapter(b.id)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer shrink-0"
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

      {/* Seamless Continuous Multi-Chapter Narrative */}
      <div className="space-y-6">
        {section.branches.map((branch, branchIdx) => {
          const isReadingThisBranch = isReadingThisSection && tts.branchId === branch.id;
          return (
            <article
              key={branch.id}
              ref={(el) => {
                chapterRefs.current[branch.id] = el;
              }}
              className="card-surface rounded-2xl p-4 sm:p-6 space-y-5 scroll-mt-32"
            >
              {/* Chapter Header */}
              <div
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4"
                style={{ borderColor: 'var(--border-soft)' }}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span
                      className="inline-block text-xs font-extrabold px-2.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: 'var(--accent-emerald-soft)',
                        color: 'var(--accent-emerald)',
                      }}
                    >
                      الفصل {branchIdx + 1} من {section.branches.length}
                    </span>
                    <span
                      className="inline-block text-xs font-bold px-2.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: 'var(--accent-lapis-soft)',
                        color: 'var(--accent-lapis)',
                      }}
                    >
                      {branch.period}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold leading-snug">{branch.title}</h2>
                  <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                    {branch.summary}
                  </p>
                </div>

                <button
                  onClick={() => handlePlayFrom(branch.id, 0)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white shrink-0 cursor-pointer"
                  style={{ backgroundColor: isReadingThisBranch ? '#1E3A8A' : '#065F46' }}
                >
                  <Volume2 className="w-4 h-4" />
                  <span>
                    {isReadingThisBranch ? 'جارٍ قراءة هذا الفصل...' : 'استمع من هذا الفصل'}
                  </span>
                </button>
              </div>

              {/* Key Figures */}
              {branch.keyFigures.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="inline-flex items-center gap-1 text-xs font-bold ml-1"
                    style={{ color: 'var(--accent-gold)' }}
                  >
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

              {/* Narrative Paragraphs */}
              <div className="space-y-4">
                {branch.paragraphs.map((para, pIdx) => {
                  const isHighlighted = isReadingThisBranch && tts.activeParagraph === pIdx;
                  const refKey = `${branch.id}::${pIdx}`;
                  return (
                    <div
                      key={refKey}
                      ref={(el) => {
                        paragraphRefs.current[refKey] = el;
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
                          onClick={() => handlePlayFrom(branch.id, pIdx)}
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
                  <h3
                    className="font-extrabold text-sm sm:text-base flex items-center gap-2"
                    style={{ color: 'var(--accent-lapis)' }}
                  >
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
                <div
                  className="flex items-center gap-2 font-extrabold text-sm"
                  style={{ color: 'var(--accent-gold)' }}
                >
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
          );
        })}
      </div>

      {/* Quick Chapter Quiz at End of Continuous Narrative */}
      {section.quiz.length > 0 && (
        <section className="card-surface rounded-2xl p-4 sm:p-5 space-y-4">
          <h3
            className="font-extrabold text-base flex items-center gap-2"
            style={{ color: 'var(--accent-emerald)' }}
          >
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
                    <div
                      className="text-xs font-semibold pt-1"
                      style={{ color: 'var(--accent-emerald)' }}
                    >
                      {selected === q.correctIndex
                        ? '✓ إجابة صحيحة! '
                        : '✗ الإجابة الصحيحة موضّحة بالأخضر. '}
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
