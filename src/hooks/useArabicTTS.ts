import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import {
  ARABIC_NARRATOR_PROFILES,
  ArabicTts,
  chunkArabicText,
  DetectedArabicVoice,
  filterStrictArabicWebVoices,
  formatArabicVoiceLabel,
  hasArabicLetters,
  isStrictArabicVoice,
  NarrationParagraphItem,
  NO_ARABIC_VOICE_NATIVE_NOTICE,
  NO_ARABIC_VOICE_WEB_NOTICE,
  pickStrictArabicWebVoice,
} from '../utils/arabicNarration';

export interface TTSState {
  supported: boolean;
  isNative: boolean;
  hasArabicVoice: boolean;
  voiceNotice: string | null;
  isPlaying: boolean;
  isPaused: boolean;
  sectionId: string | null;
  branchId: string | null;
  branchTitle: string;
  activeParagraph: number;
  totalInBranch: number;
  activeGlobalIndex: number;
  totalGlobalParagraphs: number;
  chunkIndex: number;
  totalChunks: number;
  progressPercent: number;
  rate: number;
  sleepMinutes: number;
  sleepRemainingSec: number | null;
  profileId: string;
  selectedVoiceId: string;
  detectedVoices: DetectedArabicVoice[];
}

export function useArabicTTS() {
  const isNative = Capacitor.isNativePlatform();
  const webSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const supported = isNative || webSupported;

  const [hasArabicVoice, setHasArabicVoice] = useState<boolean>(isNative);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [detectedVoices, setDetectedVoices] = useState<DetectedArabicVoice[]>([]);
  const [profileId, setProfileId] = useState<string>(
    () => localStorage.getItem('horizons_tts_profile') || ARABIC_NARRATOR_PROFILES[0].id
  );
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(
    () => localStorage.getItem('horizons_tts_voice') || ''
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [branchId, setBranchId] = useState<string | null>(null);
  const [branchTitle, setBranchTitle] = useState('');
  const [activeParagraph, setActiveParagraph] = useState(-1);
  const [totalInBranch, setTotalInBranch] = useState(0);
  const [activeGlobalIndex, setActiveGlobalIndex] = useState(-1);
  const [totalGlobalParagraphs, setTotalGlobalParagraphs] = useState(0);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [totalChunks, setTotalChunks] = useState(0);
  const [rate, setRate] = useState(1.0);
  const [sleepMinutes, setSleepMinutes] = useState(0);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);

  const queueRef = useRef<NarrationParagraphItem[]>([]);
  const chunksRef = useRef<string[]>([]);
  const globalIdxRef = useRef(-1);
  const chunkIdxRef = useRef(0);
  const rateRef = useRef(1.0);
  const profileIdRef = useRef(profileId);
  const selectedVoiceIdRef = useRef(selectedVoiceId);
  const isStoppedRef = useRef(true);
  const isPausedRef = useRef(false);
  const sleepIntervalRef = useRef<number | null>(null);
  const activeUtteranceIdRef = useRef('');
  const webUtteranceCounterRef = useRef(0);
  const speakChunkRef = useRef<(globalIdx: number, chunkIdx: number) => void>(() => {});

  useEffect(() => {
    rateRef.current = rate;
  }, [rate]);

  useEffect(() => {
    profileIdRef.current = profileId;
    localStorage.setItem('horizons_tts_profile', profileId);
  }, [profileId]);

  useEffect(() => {
    selectedVoiceIdRef.current = selectedVoiceId;
    localStorage.setItem('horizons_tts_voice', selectedVoiceId);
  }, [selectedVoiceId]);

  const clearSleepTimer = useCallback(() => {
    if (sleepIntervalRef.current !== null) {
      window.clearInterval(sleepIntervalRef.current);
      sleepIntervalRef.current = null;
    }
    setSleepRemainingSec(null);
  }, []);

  const refreshVoices = useCallback(async (): Promise<DetectedArabicVoice[]> => {
    if (isNative) {
      try {
        const res = await ArabicTts.getVoices();
        const strictNative = (res.voices || [])
          .filter((v) => isStrictArabicVoice({ lang: v.locale, name: v.name }))
          .map<DetectedArabicVoice>((v) => ({
            id: v.name,
            name: v.name,
            lang: v.locale,
            label: formatArabicVoiceLabel(v.name, v.locale),
            source: 'native',
          }));
        setDetectedVoices(strictNative);
        const available = Boolean(res.arabicAvailable || strictNative.length > 0);
        setHasArabicVoice(available);
        if (strictNative.length > 0 && selectedVoiceIdRef.current) {
          const stillValid = strictNative.some((v) => v.id === selectedVoiceIdRef.current);
          if (!stillValid) setSelectedVoiceId('');
        }
        return strictNative;
      } catch {
        setDetectedVoices([]);
        setHasArabicVoice(false);
        return [];
      }
    }

    if (!webSupported) {
      setDetectedVoices([]);
      setHasArabicVoice(false);
      return [];
    }

    try {
      const rawVoices = window.speechSynthesis.getVoices() || [];
      const strictWeb = filterStrictArabicWebVoices(rawVoices).map<DetectedArabicVoice>((v) => ({
        id: v.voiceURI || v.name,
        name: v.name,
        lang: v.lang,
        label: formatArabicVoiceLabel(v.name, v.lang),
        source: 'web',
      }));
      setDetectedVoices(strictWeb);
      setHasArabicVoice(strictWeb.length > 0);
      if (strictWeb.length > 0) {
        setVoiceNotice((prev) => (prev === NO_ARABIC_VOICE_WEB_NOTICE ? null : prev));
        if (selectedVoiceIdRef.current && !strictWeb.some((v) => v.id === selectedVoiceIdRef.current)) {
          setSelectedVoiceId('');
        }
      }
      return strictWeb;
    } catch {
      setDetectedVoices([]);
      setHasArabicVoice(false);
      return [];
    }
  }, [isNative, webSupported]);

  useEffect(() => {
    void refreshVoices();
    if (!isNative && webSupported) {
      const handler = () => {
        void refreshVoices();
      };
      window.speechSynthesis.addEventListener?.('voiceschanged', handler);
      return () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', handler);
      };
    }
    return undefined;
  }, [isNative, webSupported, refreshVoices]);

  const stopEngineOnly = useCallback(() => {
    activeUtteranceIdRef.current = '';
    if (isNative) {
      void ArabicTts.stop().catch(() => {});
    } else if (webSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }, [isNative, webSupported]);

  const stop = useCallback(() => {
    isStoppedRef.current = true;
    isPausedRef.current = false;
    globalIdxRef.current = -1;
    chunkIdxRef.current = 0;
    chunksRef.current = [];
    stopEngineOnly();
    setIsPlaying(false);
    setIsPaused(false);
    setActiveParagraph(-1);
    setActiveGlobalIndex(-1);
    setChunkIndex(0);
    setTotalChunks(0);
    setBranchId(null);
    setBranchTitle('');
    setTotalInBranch(0);
    clearSleepTimer();
  }, [stopEngineOnly, clearSleepTimer]);

  const advanceAfterChunk = useCallback(() => {
    if (isStoppedRef.current || isPausedRef.current) return;
    const gIdx = globalIdxRef.current;
    const cIdx = chunkIdxRef.current;
    if (gIdx < 0 || gIdx >= queueRef.current.length) {
      stop();
      return;
    }
    if (cIdx + 1 < chunksRef.current.length) {
      speakChunkRef.current(gIdx, cIdx + 1);
    } else if (gIdx + 1 < queueRef.current.length) {
      speakChunkRef.current(gIdx + 1, 0);
    } else {
      stop();
    }
  }, [stop]);

  useEffect(() => {
    if (!isNative) return undefined;
    const handles: PluginListenerHandle[] = [];
    let active = true;

    const attach = async () => {
      try {
        const startHandle = await ArabicTts.addListener('ttsStart', () => {});
        const doneHandle = await ArabicTts.addListener('ttsDone', (data) => {
          if (!active) return;
          if (data.utteranceId && data.utteranceId === activeUtteranceIdRef.current) {
            advanceAfterChunk();
          }
        });
        const errHandle = await ArabicTts.addListener('ttsError', (data) => {
          if (!active) return;
          if (!data.utteranceId || data.utteranceId === activeUtteranceIdRef.current) {
            setVoiceNotice(data.message || NO_ARABIC_VOICE_NATIVE_NOTICE);
            stop();
          }
        });
        handles.push(startHandle, doneHandle, errHandle);
      } catch {
        // ignore if plugin unavailable in web preview
      }
    };

    void attach();
    return () => {
      active = false;
      handles.forEach((h) => void h.remove().catch(() => {}));
    };
  }, [isNative, advanceAfterChunk, stop]);

  const getActiveProfile = useCallback(() => {
    return (
      ARABIC_NARRATOR_PROFILES.find((p) => p.id === profileIdRef.current) ||
      ARABIC_NARRATOR_PROFILES[0]
    );
  }, []);

  const speakChunk = useCallback(
    async (gIdx: number, cIdx: number) => {
      const queue = queueRef.current;
      if (gIdx < 0 || gIdx >= queue.length) {
        stop();
        return;
      }

      const item = queue[gIdx];
      const chunks =
        globalIdxRef.current === gIdx && chunksRef.current.length > 0
          ? chunksRef.current
          : chunkArabicText(item.text, 200);

      if (chunks.length === 0 || cIdx >= chunks.length) {
        if (gIdx + 1 < queue.length) {
          void speakChunk(gIdx + 1, 0);
        } else {
          stop();
        }
        return;
      }

      const chunkText = chunks[cIdx];
      if (!hasArabicLetters(chunkText)) {
        // Strict Arabic guard: refuse non-Arabic content playback
        setVoiceNotice('تم تجاوز مقطع غير عربي لأن القارئ الصوتي مخصص للنصوص العربية فقط.');
        if (cIdx + 1 < chunks.length) {
          void speakChunk(gIdx, cIdx + 1);
        } else if (gIdx + 1 < queue.length) {
          void speakChunk(gIdx + 1, 0);
        } else {
          stop();
        }
        return;
      }

      chunksRef.current = chunks;
      globalIdxRef.current = gIdx;
      chunkIdxRef.current = cIdx;
      isStoppedRef.current = false;
      isPausedRef.current = false;

      setBranchId(item.branchId);
      setBranchTitle(item.branchTitle);
      setActiveParagraph(item.paragraphIndex);
      setTotalInBranch(item.totalInBranch);
      setActiveGlobalIndex(gIdx);
      setTotalGlobalParagraphs(queue.length);
      setChunkIndex(cIdx);
      setTotalChunks(chunks.length);
      setIsPlaying(true);
      setIsPaused(false);

      const profile = getActiveProfile();
      const effectiveRate = Math.min(2.2, Math.max(0.5, rateRef.current * profile.rateMultiplier));
      const effectivePitch = profile.pitch;

      if (isNative) {
        stopEngineOnly();
        const uttId = `h-${Date.now()}-${gIdx}-${cIdx}`;
        activeUtteranceIdRef.current = uttId;

        try {
          const voiceList = await refreshVoices();
          let chosenVoiceName = selectedVoiceIdRef.current;
          if (chosenVoiceName) {
            const valid = voiceList.find((v) => v.id === chosenVoiceName);
            if (!valid) chosenVoiceName = '';
          }
          if (!chosenVoiceName && voiceList.length > 0) {
            for (const loc of profile.preferredLocales) {
              const match = voiceList.find((v) =>
                v.lang.toLowerCase().replace(/_/g, '-').startsWith(loc)
              );
              if (match) {
                chosenVoiceName = match.id;
                break;
              }
            }
          }

          setVoiceNotice(null);
          await ArabicTts.speak({
            text: chunkText,
            rate: effectiveRate,
            pitch: effectivePitch,
            voiceName: chosenVoiceName || undefined,
            utteranceId: uttId,
          });
        } catch (err) {
          const msg =
            err instanceof Error && err.message
              ? err.message
              : NO_ARABIC_VOICE_NATIVE_NOTICE;
          setVoiceNotice(msg);
          stop();
        }
        return;
      }

      // Web SpeechSynthesis strict Arabic mode (NEVER falls back to voices[0] or en*)
      if (!webSupported) {
        setVoiceNotice(NO_ARABIC_VOICE_WEB_NOTICE);
        stop();
        return;
      }

      const rawVoices = window.speechSynthesis.getVoices() || [];
      const strictArabicVoice = pickStrictArabicWebVoice(
        rawVoices,
        selectedVoiceIdRef.current || null,
        profile.preferredLocales
      );

      if (!strictArabicVoice) {
        setHasArabicVoice(false);
        setVoiceNotice(NO_ARABIC_VOICE_WEB_NOTICE);
        stop();
        return;
      }

      setHasArabicVoice(true);
      setVoiceNotice(null);

      try {
        window.speechSynthesis.cancel();
        webUtteranceCounterRef.current += 1;
        const token = `web-${webUtteranceCounterRef.current}`;
        activeUtteranceIdRef.current = token;

        const utter = new SpeechSynthesisUtterance(chunkText);
        utter.voice = strictArabicVoice;
        utter.lang = strictArabicVoice.lang || 'ar-SA';
        utter.rate = effectiveRate;
        utter.pitch = effectivePitch;

        utter.onend = () => {
          if (
            activeUtteranceIdRef.current === token &&
            !isStoppedRef.current &&
            !isPausedRef.current
          ) {
            advanceAfterChunk();
          }
        };

        utter.onerror = () => {
          if (
            activeUtteranceIdRef.current === token &&
            !isStoppedRef.current &&
            !isPausedRef.current
          ) {
            setVoiceNotice(
              'تعذر تشغيل الصوت العربي عبر المتصفح. تأكد من تثبيت حزمة الصوت العربية في نظام التشغيل.'
            );
            stop();
          }
        };

        window.speechSynthesis.speak(utter);
      } catch {
        setVoiceNotice(NO_ARABIC_VOICE_WEB_NOTICE);
        stop();
      }
    },
    [
      isNative,
      webSupported,
      getActiveProfile,
      refreshVoices,
      stopEngineOnly,
      stop,
      advanceAfterChunk,
    ]
  );

  useEffect(() => {
    speakChunkRef.current = (gIdx: number, cIdx: number) => {
      void speakChunk(gIdx, cIdx);
    };
  }, [speakChunk]);

  const startNarrative = useCallback(
    (targetSectionId: string, queue: NarrationParagraphItem[], startGlobalIndex = 0) => {
      if (queue.length === 0) return;
      queueRef.current = queue;
      chunksRef.current = [];
      setSectionId(targetSectionId);
      setTotalGlobalParagraphs(queue.length);
      const boundedStart = Math.max(0, Math.min(queue.length - 1, startGlobalIndex));
      void speakChunk(boundedStart, 0);
    },
    [speakChunk]
  );

  const restart = useCallback(() => {
    if (queueRef.current.length === 0) return;
    chunksRef.current = [];
    void speakChunk(0, 0);
  }, [speakChunk]);

  const togglePause = useCallback(() => {
    if (!isPlaying) return;
    if (isPaused) {
      isPausedRef.current = false;
      setIsPaused(false);
      if (globalIdxRef.current >= 0) {
        void speakChunk(globalIdxRef.current, chunkIdxRef.current);
      }
    } else {
      isPausedRef.current = true;
      setIsPaused(true);
      stopEngineOnly();
    }
  }, [isPlaying, isPaused, speakChunk, stopEngineOnly]);

  const nextParagraph = useCallback(() => {
    if (globalIdxRef.current + 1 < queueRef.current.length) {
      chunksRef.current = [];
      void speakChunk(globalIdxRef.current + 1, 0);
    }
  }, [speakChunk]);

  const prevParagraph = useCallback(() => {
    if (globalIdxRef.current > 0) {
      chunksRef.current = [];
      void speakChunk(globalIdxRef.current - 1, 0);
    }
  }, [speakChunk]);

  const updateRate = useCallback(
    (newRate: number) => {
      setRate(newRate);
      rateRef.current = newRate;
      if (isPlaying && !isPaused && globalIdxRef.current >= 0) {
        void speakChunk(globalIdxRef.current, chunkIdxRef.current);
      }
    },
    [isPlaying, isPaused, speakChunk]
  );

  const selectProfile = useCallback(
    (newProfileId: string) => {
      setProfileId(newProfileId);
      profileIdRef.current = newProfileId;
      if (isPlaying && !isPaused && globalIdxRef.current >= 0) {
        void speakChunk(globalIdxRef.current, chunkIdxRef.current);
      }
    },
    [isPlaying, isPaused, speakChunk]
  );

  const selectVoice = useCallback(
    (newVoiceId: string) => {
      if (newVoiceId) {
        const valid = detectedVoices.find((v) => v.id === newVoiceId);
        if (!valid) {
          setVoiceNotice('تم رفض الصوت المحدد لأنه غير عربي.');
          return;
        }
      }
      setSelectedVoiceId(newVoiceId);
      selectedVoiceIdRef.current = newVoiceId;
      if (isPlaying && !isPaused && globalIdxRef.current >= 0) {
        void speakChunk(globalIdxRef.current, chunkIdxRef.current);
      }
    },
    [detectedVoices, isPlaying, isPaused, speakChunk]
  );

  const setSleepTimer = useCallback(
    (minutes: number) => {
      clearSleepTimer();
      setSleepMinutes(minutes);
      if (minutes <= 0) return;
      let remaining = minutes * 60;
      setSleepRemainingSec(remaining);
      sleepIntervalRef.current = window.setInterval(() => {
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

  const clearNotice = useCallback(() => {
    setVoiceNotice(null);
  }, []);

  useEffect(() => {
    return () => {
      isStoppedRef.current = true;
      stopEngineOnly();
      clearSleepTimer();
    };
  }, [stopEngineOnly, clearSleepTimer]);

  const progressPercent =
    totalGlobalParagraphs > 0 && activeGlobalIndex >= 0
      ? Math.min(
          100,
          Math.round(
            ((activeGlobalIndex + (totalChunks > 0 ? (chunkIndex + 1) / totalChunks : 1)) /
              totalGlobalParagraphs) *
              100
          )
        )
      : 0;

  return {
    state: {
      supported,
      isNative,
      hasArabicVoice,
      voiceNotice,
      isPlaying,
      isPaused,
      sectionId,
      branchId,
      branchTitle,
      activeParagraph,
      totalInBranch,
      activeGlobalIndex,
      totalGlobalParagraphs,
      chunkIndex,
      totalChunks,
      progressPercent,
      rate,
      sleepMinutes,
      sleepRemainingSec,
      profileId,
      selectedVoiceId,
      detectedVoices,
    } as TTSState,
    startNarrative,
    restart,
    togglePause,
    stop,
    nextParagraph,
    prevParagraph,
    updateRate,
    selectProfile,
    selectVoice,
    setSleepTimer,
    clearNotice,
    refreshVoices,
  };
}
