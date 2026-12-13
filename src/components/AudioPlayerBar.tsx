import React from 'react';
import {
  AlertTriangle,
  Clock,
  Mic,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { TTSState } from '../hooks/useArabicTTS';
import { ARABIC_NARRATOR_PROFILES } from '../utils/arabicNarration';

interface AudioPlayerBarProps {
  tts: TTSState;
  onRestart: () => void;
  onTogglePause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onStop: () => void;
  onRateChange: (rate: number) => void;
  onSleepChange: (mins: number) => void;
  onProfileChange: (profileId: string) => void;
  onVoiceChange: (voiceId: string) => void;
  onClearNotice: () => void;
}

const RATES = [0.75, 1.0, 1.25, 1.5, 1.75];
const SLEEP_OPTIONS = [0, 5, 15, 30];

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  tts,
  onRestart,
  onTogglePause,
  onPrev,
  onNext,
  onStop,
  onRateChange,
  onSleepChange,
  onProfileChange,
  onVoiceChange,
  onClearNotice,
}) => {
  const showPlayer = tts.isPlaying || tts.activeGlobalIndex >= 0;
  if (!showPlayer && !tts.voiceNotice) return null;

  const formatRemaining = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      className="w-full border-t-2 shrink-0"
      style={{
        backgroundColor: '#065F46',
        borderColor: '#C89D3C',
        color: '#FAF6EE',
      }}
    >
      {/* Continuous full-story narration progress bar */}
      {showPlayer && (
        <div className="w-full h-1.5 bg-emerald-950/70">
          <div
            className="h-full bg-[#C89D3C] transition-all duration-300"
            style={{ width: `${tts.progressPercent}%` }}
          />
        </div>
      )}

      {/* Strict-Arabic voice notice */}
      {tts.voiceNotice && (
        <div className="bg-amber-950/90 border-b border-amber-500/40 px-3 sm:px-5 py-2 flex items-start justify-between gap-2 text-xs text-amber-100">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{tts.voiceNotice}</span>
          </div>
          <button
            onClick={onClearNotice}
            aria-label="إغلاق التنبيه"
            className="p-1 rounded hover:bg-amber-900 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {showPlayer && (
        <div className="max-w-6xl mx-auto px-3 sm:px-5 py-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <Volume2 className="w-4 h-4 text-amber-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">{tts.branchTitle}</div>
                <div className="text-[11px] text-emerald-100 flex flex-wrap items-center gap-x-2">
                  <span>
                    الفصل: فقرة {tts.activeParagraph + 1} من {tts.totalInBranch}
                  </span>
                  <span>
                    • السرد الكامل: {tts.activeGlobalIndex + 1}/{tts.totalGlobalParagraphs} ({tts.progressPercent}%)
                  </span>
                  {tts.sleepRemainingSec !== null && (
                    <span>• النوم: {formatRemaining(tts.sleepRemainingSec)}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={onRestart}
                aria-label="إعادة من البداية"
                title="إعادة من البداية"
                className="p-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                onClick={onPrev}
                disabled={tts.activeGlobalIndex <= 0}
                aria-label="الفقرة السابقة"
                title="الفقرة السابقة"
                className="p-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              <button
                onClick={onTogglePause}
                aria-label={tts.isPaused ? 'استئناف' : 'إيقاف مؤقت'}
                title={tts.isPaused ? 'استئناف' : 'إيقاف مؤقت'}
                className="p-2 rounded-lg bg-[#C89D3C] text-slate-900 font-bold cursor-pointer"
              >
                {tts.isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>

              <button
                onClick={onNext}
                disabled={tts.activeGlobalIndex >= tts.totalGlobalParagraphs - 1}
                aria-label="الفقرة التالية"
                title="الفقرة التالية"
                className="p-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <select
                aria-label="سرعة القراءة"
                value={tts.rate}
                onChange={(e) => onRateChange(Number(e.target.value))}
                className="px-2 py-1 rounded-lg text-xs font-bold bg-emerald-900 text-amber-200 border border-emerald-700 cursor-pointer"
              >
                {RATES.map((r) => (
                  <option key={r} value={r}>
                    {r}x
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 bg-emerald-900 border border-emerald-700 rounded-lg px-2 py-1">
                <Clock className="w-3.5 h-3.5 text-amber-300" />
                <select
                  aria-label="مؤقت النوم"
                  value={tts.sleepMinutes}
                  onChange={(e) => onSleepChange(Number(e.target.value))}
                  className="text-xs font-bold bg-transparent text-amber-200 cursor-pointer outline-none"
                >
                  {SLEEP_OPTIONS.map((m) => (
                    <option key={m} value={m} className="bg-emerald-900 text-white">
                      {m === 0 ? 'مؤقت: لا' : `${m} د`}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={onStop}
                aria-label="إيقاف القراءة"
                title="إيقاف القراءة"
                className="p-1.5 rounded-lg bg-red-700 hover:bg-red-600 text-white cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Narrator Profile + Strict Arabic System Voice Row */}
          <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-emerald-800/80 text-[11px]">
            <div className="flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="text-emerald-100 font-bold">أسلوب الراوي:</span>
              <select
                aria-label="أسلوب الراوي العربي"
                value={tts.profileId}
                onChange={(e) => onProfileChange(e.target.value)}
                className="px-2 py-1 rounded-lg bg-emerald-900 text-amber-100 border border-emerald-700 font-semibold cursor-pointer outline-none"
              >
                {ARABIC_NARRATOR_PROFILES.map((p) => (
                  <option key={p.id} value={p.id} className="bg-emerald-900 text-white">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-emerald-100 font-bold">الصوت العربي:</span>
              {tts.detectedVoices.length > 0 ? (
                <select
                  aria-label="اختيار الصوت العربي من الجهاز"
                  value={tts.selectedVoiceId}
                  onChange={(e) => onVoiceChange(e.target.value)}
                  className="px-2 py-1 rounded-lg bg-emerald-900 text-amber-100 border border-emerald-700 font-semibold cursor-pointer outline-none max-w-[230px]"
                >
                  <option value="" className="bg-emerald-900 text-white">
                    تلقائي (أفضل صوت عربي)
                  </option>
                  {tts.detectedVoices.map((v) => (
                    <option key={v.id} value={v.id} className="bg-emerald-900 text-white">
                      {v.label}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="px-2 py-0.5 rounded bg-amber-900/70 text-amber-200 font-semibold">
                  {tts.isNative ? 'جاري التحقق من أصوات الجهاز العربية' : 'لا يوجد صوت عربي بالمتصفح'}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
