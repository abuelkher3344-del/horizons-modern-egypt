import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  FileCheck,
  FolderOpen,
  Home,
  Moon,
  ScrollText,
  Search,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { ENCYCLOPEDIA_SECTIONS, getSectionById } from './data/encyclopedia';
import { ReadingPosition, ThemeMode } from './types/encyclopedia';
import {
  getOfflineSectionIds,
  loadReadingPosition,
  saveAllSectionsOffline,
  saveReadingPosition,
  saveSectionOffline,
} from './utils/offlineDb';
import { useArabicTTS } from './hooks/useArabicTTS';
import { HomeView } from './components/HomeView';
import { IndexView } from './components/IndexView';
import { ReaderView } from './components/ReaderView';
import { InteractiveHubView } from './components/InteractiveHubView';
import { SearchView } from './components/SearchView';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { SectionIcon } from './components/SectionIcon';
import { useAdMobAds } from './hooks/useAdMobAds';

type ActiveView = 'home' | 'index' | 'reader' | 'search' | 'hub';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('horizons_theme') as ThemeMode | null;
    return saved || 'heritage';
  });
  const [view, setView] = useState<ActiveView>('home');
  const [hubTab, setHubTab] = useState<'vault' | 'intersections' | 'compare'>('vault');
  const [activeSectionId, setActiveSectionId] = useState<string>(ENCYCLOPEDIA_SECTIONS[0].id);
  const [activeBranchId, setActiveBranchId] = useState<string>(
    ENCYCLOPEDIA_SECTIONS[0].branches[0].id
  );
  const [scrollTargetBranchId, setScrollTargetBranchId] = useState<string>(
    ENCYCLOPEDIA_SECTIONS[0].branches[0].id
  );
  const [scrollTargetToken, setScrollTargetToken] = useState<number>(0);

  const [offlineIds, setOfflineIds] = useState<string[]>([]);
  const [savingAllOffline, setSavingAllOffline] = useState(false);
  const [lastPosition, setLastPosition] = useState<ReadingPosition | null>(null);
  const [fontSize, setFontSize] = useState<number>(() => {
    const saved = Number(localStorage.getItem('horizons_font_size'));
    return saved >= 16 && saved <= 28 ? saved : 20;
  });
  const [lineHeight, setLineHeight] = useState<number>(2.1);

  const mainScrollRef = React.useRef<HTMLDivElement | null>(null);
  const tts = useArabicTTS();
  const ads = useAdMobAds(view === 'home');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('horizons_theme', theme);
  }, [theme]);

  useEffect(() => {
    getOfflineSectionIds().then(setOfflineIds);
    loadReadingPosition().then(setLastPosition);
  }, []);

  const cycleTheme = () => {
    setTheme((prev) => (prev === 'heritage' ? 'sepia' : prev === 'sepia' ? 'night' : 'heritage'));
  };

  const themeLabel =
    theme === 'heritage' ? 'التراثي المشرق' : theme === 'sepia' ? 'ورق المخطوطات' : 'الليلي الهادئ';

  const openSection = (sectionId: string, branchId?: string) => {
    const sec = getSectionById(sectionId) || ENCYCLOPEDIA_SECTIONS[0];
    const targetBranch = branchId || sec.branches[0].id;
    if (sec.id !== activeSectionId || targetBranch !== activeBranchId) {
      ads.recordContentTransition();
    }
    if (sec.id !== activeSectionId && tts.state.isPlaying) {
      tts.stop();
    }
    setActiveSectionId(sec.id);
    setActiveBranchId(targetBranch);
    setScrollTargetBranchId(targetBranch);
    setScrollTargetToken((t) => t + (branchId ? 1 : 0));
    setView('reader');
    const pos: ReadingPosition = {
      sectionId: sec.id,
      branchId: targetBranch,
      paragraphIndex: 0,
      updatedAt: Date.now(),
    };
    setLastPosition(pos);
    saveReadingPosition(pos);
    if (!branchId) {
      mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleActiveBranchChange = useCallback(
    (branchId: string) => {
      setActiveBranchId(branchId);
      const pos: ReadingPosition = {
        sectionId: activeSectionId,
        branchId,
        paragraphIndex: 0,
        updatedAt: Date.now(),
      };
      setLastPosition(pos);
      void saveReadingPosition(pos);
    },
    [activeSectionId]
  );

  const handleSaveSectionOffline = async (sec: (typeof ENCYCLOPEDIA_SECTIONS)[number]) => {
    await saveSectionOffline(sec);
    setOfflineIds((prev) => (prev.includes(sec.id) ? prev : [...prev, sec.id]));
  };

  const handleSaveAllOffline = async () => {
    setSavingAllOffline(true);
    await saveAllSectionsOffline(ENCYCLOPEDIA_SECTIONS);
    setOfflineIds(ENCYCLOPEDIA_SECTIONS.map((s) => s.id));
    setSavingAllOffline(false);
  };

  const handleChangeFontSize = (delta: number) => {
    setFontSize((prev) => {
      const next = Math.min(28, Math.max(16, prev + delta));
      localStorage.setItem('horizons_font_size', String(next));
      return next;
    });
  };

  const handleToggleLineHeight = () => {
    setLineHeight((prev) => (prev === 1.8 ? 2.1 : prev === 2.1 ? 2.4 : 1.8));
  };

  const activeSection = getSectionById(activeSectionId) || ENCYCLOPEDIA_SECTIONS[0];

  const navItems = [
    { id: 'home', label: 'الرئيسية', icon: Home },
    { id: 'index', label: 'الفهرس', icon: FolderOpen },
    { id: 'search', label: 'البحث', icon: Search },
    { id: 'hub', label: 'الوثائق والأدوات', icon: FileCheck },
  ] as const;

  return (
    <div
      className="w-full h-[100dvh] flex overflow-hidden app-bg"
      style={{ paddingBottom: ads.bannerVisible ? '50px' : undefined }}
    >
      {/* Desktop / Tablet Sidebar */}
      <aside
        className="hidden md:flex md:flex-col w-72 shrink-0 border-l h-full overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-soft)',
        }}
      >
        {/* Brand */}
        <div
          className="p-4 border-b flex items-center gap-3 shrink-0"
          style={{ borderColor: 'var(--border-soft)', backgroundColor: '#065F46', color: '#FAF6EE' }}
        >
          <div className="w-10 h-10 rounded-xl bg-[#1E3A8A] border border-[#C89D3C] flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5 text-amber-300" />
          </div>
          <div className="min-w-0">
            <div className="font-extrabold text-sm truncate">آفاق التاريخ ومصر الحديثة</div>
            <div className="text-[11px] text-emerald-100 truncate">الحضارات، الدول، والوثائق</div>
          </div>
        </div>

        {/* Primary Nav */}
        <div className="p-2.5 space-y-1 border-b shrink-0" style={{ borderColor: 'var(--border-soft)' }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setView(item.id);
                  mainScrollRef.current?.scrollTo({ top: 0 });
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--accent-emerald-soft)' : 'transparent',
                  color: active ? 'var(--accent-emerald)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Sections Quick List */}
        <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
          <div className="px-2 py-1 text-[11px] font-extrabold" style={{ color: 'var(--accent-gold)' }}>
            أقسام الموسوعة (12 قسماً)
          </div>
          {ENCYCLOPEDIA_SECTIONS.map((sec) => {
            const active = view === 'reader' && activeSectionId === sec.id;
            return (
              <button
                key={sec.id}
                onClick={() => openSection(sec.id)}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-right text-xs font-bold transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? '#065F46' : 'transparent',
                  color: active ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                <SectionIcon name={sec.iconName} className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {sec.number}. {sec.shortTitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Theme Switcher Footer */}
        <div className="p-3 border-t shrink-0" style={{ borderColor: 'var(--border-soft)' }}>
          <button
            onClick={cycleTheme}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold subtle-surface cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {theme === 'heritage' ? (
                <Sun className="w-4 h-4 text-[#B45309]" />
              ) : theme === 'sepia' ? (
                <ScrollText className="w-4 h-4 text-[#9A4A0B]" />
              ) : (
                <Moon className="w-4 h-4 text-[#60A5FA]" />
              )}
              <span>المظهر: {themeLabel}</span>
            </span>
            <span style={{ color: 'var(--accent-emerald)' }}>تبديل</span>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Top Mobile/Tablet Bar */}
        <header
          className="h-14 shrink-0 border-b px-3 sm:px-5 flex items-center justify-between gap-2"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-soft)',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="md:hidden w-8 h-8 rounded-lg bg-[#065F46] border border-[#C89D3C] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4 text-amber-300" />
            </div>
            <div className="font-extrabold text-sm sm:text-base truncate">
              {view === 'home' && 'موسوعة آفاق التاريخ ومصر الحديثة'}
              {view === 'index' && 'الفهرس الشيّق والكامل'}
              {view === 'search' && 'البحث الشامل في الموسوعة'}
              {view === 'hub' && 'خزينة الوثائق وتقاطع ومقارنة العصور'}
              {view === 'reader' && `${activeSection.number}. ${activeSection.shortTitle}`}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {ads.isNative && ads.privacyOptionsRequired && (
              <button
                onClick={ads.showPrivacyOptions}
                aria-label="خيارات الخصوصية والإعلانات"
                title="خيارات الخصوصية والإعلانات"
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-xs font-bold subtle-surface cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span className="hidden sm:inline">الخصوصية</span>
              </button>
            )}
            <button
              onClick={cycleTheme}
              aria-label="تبديل المظهر"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold subtle-surface cursor-pointer"
            >
              {theme === 'heritage' ? (
                <Sun className="w-4 h-4 text-[#B45309]" />
              ) : theme === 'sepia' ? (
                <ScrollText className="w-4 h-4 text-[#9A4A0B]" />
              ) : (
                <Moon className="w-4 h-4 text-[#60A5FA]" />
              )}
              <span className="hidden sm:inline">{themeLabel}</span>
            </button>
          </div>
        </header>

        {/* Scrollable View Body */}
        <main ref={mainScrollRef} className="flex-1 overflow-y-auto w-full">
          {view === 'home' && (
            <HomeView
              offlineIds={offlineIds}
              lastPosition={lastPosition}
              onOpenSection={openSection}
              onSaveAllOffline={handleSaveAllOffline}
              savingAllOffline={savingAllOffline}
              onOpenTab={(t) => {
                if (t === 'search') {
                  setView('search');
                } else {
                  setHubTab(t);
                  setView('hub');
                }
                mainScrollRef.current?.scrollTo({ top: 0 });
              }}
            />
          )}

          {view === 'index' && (
            <IndexView
              offlineIds={offlineIds}
              onOpenSection={openSection}
              onOpenVault={() => {
                setHubTab('vault');
                setView('hub');
                mainScrollRef.current?.scrollTo({ top: 0 });
              }}
            />
          )}

          {view === 'search' && (
            <SearchView
              onOpenSection={openSection}
              onOpenVault={() => {
                setHubTab('vault');
                setView('hub');
                mainScrollRef.current?.scrollTo({ top: 0 });
              }}
            />
          )}

          {view === 'hub' && (
            <InteractiveHubView initialTab={hubTab} onOpenSection={(id) => openSection(id)} />
          )}

          {view === 'reader' && (
            <ReaderView
              section={activeSection}
              activeBranchId={activeBranchId}
              scrollTargetToken={scrollTargetToken}
              scrollTargetBranchId={scrollTargetBranchId}
              scrollContainerRef={mainScrollRef}
              onActiveBranchChange={handleActiveBranchChange}
              onBack={() => setView('home')}
              isOfflineSaved={offlineIds.includes(activeSection.id)}
              onSaveSectionOffline={handleSaveSectionOffline}
              fontSize={fontSize}
              onChangeFontSize={handleChangeFontSize}
              lineHeight={lineHeight}
              onToggleLineHeight={handleToggleLineHeight}
              tts={tts.state}
              onStartNarrative={tts.startNarrative}
              onSelectProfile={tts.selectProfile}
              onSelectVoice={tts.selectVoice}
            />
          )}
        </main>

        {/* Multi-Voice Full-Story Follow-Along Audio Control Bar */}
        <AudioPlayerBar
          tts={tts.state}
          onRestart={tts.restart}
          onTogglePause={tts.togglePause}
          onPrev={tts.prevParagraph}
          onNext={tts.nextParagraph}
          onStop={tts.stop}
          onRateChange={tts.updateRate}
          onSleepChange={tts.setSleepTimer}
          onProfileChange={tts.selectProfile}
          onVoiceChange={tts.selectVoice}
          onClearNotice={tts.clearNotice}
        />

        {/* Mobile Bottom Navigation Bar */}
        <nav
          className="md:hidden h-16 shrink-0 border-t grid grid-cols-4 px-1"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-soft)',
          }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setView(item.id);
                  mainScrollRef.current?.scrollTo({ top: 0 });
                }}
                className="flex flex-col items-center justify-center gap-1 text-[11px] font-bold cursor-pointer"
                style={{
                  color: active ? 'var(--accent-emerald)' : 'var(--text-muted)',
                }}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
