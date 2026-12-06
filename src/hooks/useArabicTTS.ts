import { useCallback, useEffect, useRef, useState } from 'react';

export interface TTSState {
  supported: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  activeParagraph: number;
  rate: number;
  sleepMinutes: number;
  sleepRemainingSec: number | null;
  branchId: string | null;
}

export function useArabicTTS() {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeParagraph, setActiveParagraph] = useState(-1);
  const [rate, setRate] = useState(1.0);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);
  const [branchId, setBranchId] = useState<string | null>(null);

  const paragraphsRef = useRef<string[]>([]);
  const rateRef = useRef(1.0);
  const isStoppedRef = useRef(true);
  const isPausedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const activeIdxRef = useRef(-1);

  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  const clearSleepTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setSleepRemainingSec(null);
  }, []);

  const clearFallbackTimer = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    isStoppedRef.current = true;
    isPausedRef.current = false;
    activeIdxRef.current = -1;
    clearFallbackTimer();
    if (supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setIsPlaying(false);
    setIsPaused(false);
    setActiveParagraph(-1);
    setBranchId(null);
    clearSleepTimer();
  }, [supported, clearSleepTimer, clearFallbackTimer]);

  const pickArabicVoice = useCallback((): SpeechSynthesisVoice | null => {
    if (!supported) return null;
    try {
      const voices = window.speechSynthesis.getVoices();
      return (
        voices.find((v) => v.lang.toLowerCase().startsWith('ar-eg')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('ar-sa')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('ar')) ||
        null
      );
    } catch {
      return null;
    }
  }, [supported]);

  const speakIndex = useCallback(
    (index: number) => {
      const list = paragraphsRef.current;
      if (index < 0 || index >= list.length) {
        stop();
        return;
      }

      clearFallbackTimer();
      isStoppedRef.current = false;
      isPausedRef.current = false;
      activeIdxRef.current = index;
      setActiveParagraph(index);
      setIsPlaying(true);
      setIsPaused(false);

      const scheduleFallbackAdvance = () => {
        if (isStoppedRef.current || isPausedRef.current) return;
        const wordCount = Math.max(12, list[index].split(/\s+/).length);
        const ms = Math.round(((wordCount / 2.6) * 1000) / rateRef.current);
        clearFallbackTimer();
        fallbackTimerRef.current = window.setTimeout(() => {
          if (!isStoppedRef.current && !isPausedRef.current) {
            if (index + 1 < paragraphsRef.current.length) {
              speakIndex(index + 1);
            } else {
              stop();
            }
          }
        }, Math.max(3500, ms));
      };

      if (!supported) {
        scheduleFallbackAdvance();
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(list[index]);
        utter.lang = 'ar-EG';
        utter.rate = rateRef.current;
        const voice = pickArabicVoice();
        if (voice) utter.voice = voice;

        let finished = false;
        utter.onend = () => {
          finished = true;
          if (!isStoppedRef.current && !isPausedRef.current && activeIdxRef.current === index) {
            if (index + 1 < paragraphsRef.current.length) {
              speakIndex(index + 1);
            } else {
              stop();
            }
          }
        };

        utter.onerror = () => {
          if (!finished && !isStoppedRef.current && !isPausedRef.current && activeIdxRef.current === index) {
            // Gracefully stay in Follow-Along visual reading cadence
            scheduleFallbackAdvance();
          }
        };

        window.speechSynthesis.speak(utter);
      } catch {
        scheduleFallbackAdvance();
      }
    },
    [supported, pickArabicVoice, stop, clearFallbackTimer]
  );

  const startBranch = useCallback(
    (targetBranchId: string, paragraphs: string[], startIdx = 0) => {
      paragraphsRef.current = paragraphs;
      setBranchId(targetBranchId);
      speakIndex(startIdx);
    },
    [speakIndex]
  );

  const togglePause = useCallback(() => {
    if (!isPlaying) return;
    if (isPaused) {
      isPausedRef.current = false;
      setIsPaused(false);
      if (supported) {
        try {
          window.speechSynthesis.resume();
        } catch {
          // ignore
        }
      }
      if (activeIdxRef.current >= 0) {
        speakIndex(activeIdxRef.current);
      }
    } else {
      isPausedRef.current = true;
      setIsPaused(true);
      clearFallbackTimer();
      if (supported) {
        try {
          window.speechSynthesis.pause();
        } catch {
          // ignore
        }
      }
    }
  }, [supported, isPlaying, isPaused, clearFallbackTimer, speakIndex]);

  const nextParagraph = useCallback(() => {
    if (activeParagraph + 1 < paragraphsRef.current.length) {
      speakIndex(activeParagraph + 1);
    }
  }, [activeParagraph, speakIndex]);

  const prevParagraph = useCallback(() => {
    if (activeParagraph > 0) {
      speakIndex(activeParagraph - 1);
    }
  }, [activeParagraph, speakIndex]);

  const updateRate = useCallback(
    (newRate: number) => {
      setRate(newRate);
      rateRef.current = newRate;
      if (isPlaying && !isPaused && activeParagraph >= 0) {
        speakIndex(activeParagraph);
      }
    },
    [isPlaying, isPaused, activeParagraph, speakIndex]
  );

  const setSleepTimer = useCallback(
    (minutes: number) => {
      clearSleepTimer();
      setSleepMinutes(minutes);
      if (minutes <= 0) return;
      let remaining = minutes * 60;
      setSleepRemainingSec(remaining);
      timerRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          stop();
        } else {
          setSleepRemainingSec(remaining);
        }
      }, 1000);
    },
    [clearSleepTimer, stop]
  );

  useEffect(() => {
    return () => {
      isStoppedRef.current = true;
      clearFallbackTimer();
      if (supported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
      clearSleepTimer();
    };
  }, [supported, clearSleepTimer, clearFallbackTimer]);

  return {
    state: {
      supported,
      isPlaying,
      isPaused,
      activeParagraph,
      rate,
      sleepMinutes,
      sleepRemainingSec,
      branchId,
    } as TTSState,
    startBranch,
    togglePause,
    stop,
    nextParagraph,
    prevParagraph,
    updateRate,
    setSleepTimer,
  };
}
