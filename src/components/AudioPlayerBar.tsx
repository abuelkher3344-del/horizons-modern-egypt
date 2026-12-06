import React from 'react';
import {
  Clock,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
} from 'lucide-react';
import { TTSState } from '../hooks/useArabicTTS';

interface AudioPlayerBarProps {
  tts: TTSState;
  branchTitle: string;
  totalParagraphs: number;
  onTogglePause: () => void;
  onPrev: () => void;
  onNext: () => void;
  onStop: () => void;
  onRateChange: (rate: number) => void;
  onSleepChange: (mins: number) => void;
}

const RATES = [0.75, 1.0, 1.25, 1.5, 1.75];
const SLEEP_OPTIONS = [0, 5, 15, 30];

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  tts,
  branchTitle,
  totalParagraphs,
  onTogglePause,
  onPrev,
  onNext,
  onStop,
  onRateChange,
  onSleepChange,
}) => {
  if (!tts.isPlaying && tts.activeParagraph < 0) return null;

  const formatRemaining = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      className="w-full border-t-2 px-3 sm:px-5 py-2.5 shrink-0"
      style={{
        backgroundColor: '#065F46',
        borderColor: '#C89D3C',
        color: '#FAF6EE',
      }}
    >
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Volume2 className="w-4 h-4 text-amber-300 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold truncate">{branchTitle}</div>
            <div className="text-[11px] text-emerald-100">
              الفقرة {tts.activeParagraph + 1} من {totalParagraphs}
              {tts.sleepRemainingSec !== null && ` • مؤقت النوم: ${formatRemaining(tts.sleepRemainingSec)}`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onPrev}
            disabled={tts.activeParagraph <= 0}
            aria-label="الفقرة السابقة"
            className="p-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <button
            onClick={onTogglePause}
            aria-label={tts.isPaused ? 'استئناف' : 'إيقاف مؤقت'}
            className="p-2 rounded-lg bg-[#C89D3C] text-slate-900 font-bold cursor-pointer"
          >
            {tts.isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            onClick={onNext}
            disabled={tts.activeParagraph >= totalParagraphs - 1}
            aria-label="الفقرة التالية"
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
            className="p-1.5 rounded-lg bg-red-700 hover:bg-red-600 text-white cursor-pointer"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
