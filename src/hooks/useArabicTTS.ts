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
  const timerRef = useRef<number | null>(null);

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

  const stop = useCallback(() => {
    isStoppedRef.current = true;
    if (supported) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsPaused(false);
    setActiveParagraph(-1);
    setBranchId(null);
    clearSleepTimer();
  }, [supported, clearSleepTimer]);

  const pickArabicVoice = useCallback((): SpeechSynthesisVoice | null => {
    if (!supported) return null;
    const voices = window.speechSynthesis.getVoices();
    return (
      voices.find((v) => v.lang.toLowerCase().startsWith('ar-eg')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('ar-sa')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('ar')) ||
      null
    );
  }, [supported]);

  const speakIndex = useCallback(
    (index: number) => {
      if (!supported) return;
      const list = paragraphsRef.current;
      if (index < 0 || index >= list.length) {
        stop();
        return;
      }

      window.speechSynthesis.cancel();
      isStoppedRef.current = false;
      setActiveParagraph(index);
      setIsPlaying(true);
      setIsPaused(false);

      const utter = new SpeechSynthesisUtterance(list[index]);
      utter.lang = 'ar-EG';
      utter.rate = rateRef.current;
      const voice = pickArabicVoice();
      if (voice) utter.voice = voice;

      utter.onend = () => {
        if (!isStoppedRef.current) {
          if (index + 1 < paragraphsRef.current.length) {
            speakIndex(index + 1);
          } else {
            stop();
          }
        }
      };

      utter.onerror = () => {
        if (!isStoppedRef.current) {
          setIsPlaying(false);
          setIsPaused(false);
        }
      };

      window.speechSynthesis.speak(utter);
    },
    [supported, pickArabicVoice, stop]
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
    if (!supported || !isPlaying) return;
    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }, [supported, isPlaying, isPaused]);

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
      if (supported) window.speechSynthesis.cancel();
      clearSleepTimer();
    };
  }, [supported, clearSleepTimer]);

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
