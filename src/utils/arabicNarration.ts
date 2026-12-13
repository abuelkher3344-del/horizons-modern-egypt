import { PluginListenerHandle, registerPlugin } from '@capacitor/core';
import { EncyclopediaSection } from '../types/encyclopedia';

export interface NativeArabicVoice {
  name: string;
  locale: string;
  quality?: number;
  networkConnectionRequired?: boolean;
}

export interface ArabicTtsPluginInterface {
  getVoices(): Promise<{
    supported: boolean;
    ready: boolean;
    arabicAvailable: boolean;
    voices: NativeArabicVoice[];
  }>;
  speak(options: {
    text: string;
    rate?: number;
    pitch?: number;
    voiceName?: string;
    utteranceId?: string;
  }): Promise<{ started: boolean; utteranceId: string }>;
  stop(): Promise<void>;
  setRate(options: { rate: number }): Promise<{ rate: number }>;
  setPitch(options: { pitch: number }): Promise<{ pitch: number }>;
  addListener(
    eventName: 'ttsStart' | 'ttsDone',
    listenerFunc: (data: { utteranceId: string }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'ttsError',
    listenerFunc: (data: { utteranceId: string; errorCode?: number; message?: string }) => void
  ): Promise<PluginListenerHandle>;
}

export const ArabicTts = registerPlugin<ArabicTtsPluginInterface>('ArabicTts');

export interface ArabicNarratorProfile {
  id: string;
  name: string;
  description: string;
  pitch: number;
  rateMultiplier: number;
  preferredLocales: string[];
}

export const ARABIC_NARRATOR_PROFILES: ArabicNarratorProfile[] = [
  {
    id: 'heritage-scholar',
    name: 'الراوي التراثي الوقور',
    description: 'نبرة فصيحة رصينة ومتأنية تناسب المخطوطات والتاريخ',
    pitch: 0.94,
    rateMultiplier: 0.96,
    preferredLocales: ['ar-sa', 'ar-eg', 'ar'],
  },
  {
    id: 'egyptian-storyteller',
    name: 'حكواتي التاريخ المصري',
    description: 'إلقاء دافئ متدفق يناسب السرد المتصل للأحداث والشخصيات',
    pitch: 1.04,
    rateMultiplier: 1.0,
    preferredLocales: ['ar-eg', 'ar-sa', 'ar'],
  },
  {
    id: 'documentary-crisp',
    name: 'الموثّق الأكاديمي الواضح',
    description: 'نطق واضح وإيقاع نشط للوثائق والتسلسل الزمني',
    pitch: 1.0,
    rateMultiplier: 1.08,
    preferredLocales: ['ar-sa', 'ar-ae', 'ar-eg', 'ar'],
  },
  {
    id: 'epic-chronicler',
    name: 'المؤرخ الملحمي العميق',
    description: 'طبقة صوتية عميقة هادئة للملاحم التاريخية الكبرى',
    pitch: 0.86,
    rateMultiplier: 0.9,
    preferredLocales: ['ar-eg', 'ar-sa', 'ar'],
  },
];

export interface DetectedArabicVoice {
  id: string;
  name: string;
  lang: string;
  label: string;
  source: 'native' | 'web';
}

export interface NarrationParagraphItem {
  globalIndex: number;
  branchId: string;
  branchIndex: number;
  branchTitle: string;
  paragraphIndex: number;
  totalInBranch: number;
  text: string;
}

export const NO_ARABIC_VOICE_WEB_NOTICE =
  'لا يتوفر صوت عربي مثبت في متصفحك أو نظام التشغيل حالياً؛ ولذلك أُوقف التشغيل تلقائياً منعاً لاستخدام أي صوت إنجليزي أو غير عربي. يمكنك تثبيت حزمة اللغة العربية (Text-to-Speech) في جهازك أو استخدام تطبيق أندرويد للاستماع الكامل.';

export const NO_ARABIC_VOICE_NATIVE_NOTICE =
  'لا يتوفر صوت عربي مفعل في محرك النطق على هذا الجهاز؛ يُرجى تفعيل حزمة اللغة العربية من إعدادات تحويل النص إلى كلام (TTS) في الجهاز. تم منع التشغيل بأي صوت غير عربي.';

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF]/;

export function hasArabicLetters(text: string): boolean {
  return ARABIC_CHAR_REGEX.test(text);
}

export function isStrictArabicLang(lang?: string | null): boolean {
  if (!lang) return false;
  const norm = lang.trim().toLowerCase().replace(/_/g, '-');
  if (!norm || norm.startsWith('en')) return false;
  return norm === 'ar' || norm.startsWith('ar-');
}

export function isStrictArabicVoice(voice: { lang?: string | null; name?: string | null }): boolean {
  if (!voice) return false;
  if (!isStrictArabicLang(voice.lang)) return false;
  const nameLower = (voice.name || '').toLowerCase();
  // Guard against mislabeled English-only voices
  if (/\benglish\b/.test(nameLower) && !/arab|عرب/.test(nameLower)) {
    return false;
  }
  return true;
}

export function filterStrictArabicWebVoices(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  return voices.filter((v) => isStrictArabicVoice({ lang: v.lang, name: v.name }));
}

export function formatArabicVoiceLabel(name: string, lang: string): string {
  const norm = lang.toLowerCase().replace(/_/g, '-');
  let region = 'عربي';
  if (norm.startsWith('ar-eg')) region = 'مصر (ar-EG)';
  else if (norm.startsWith('ar-sa')) region = 'السعودية (ar-SA)';
  else if (norm.startsWith('ar-ae')) region = 'الإمارات (ar-AE)';
  else if (norm.startsWith('ar-jo')) region = 'الأردن (ar-JO)';
  else if (norm.startsWith('ar-ma')) region = 'المغرب (ar-MA)';
  else if (norm.startsWith('ar-lb')) region = 'لبنان (ar-LB)';
  else region = `عربي (${lang})`;

  const shortName = name
    .replace(/Microsoft\s+/i, '')
    .replace(/Google\s+/i, '')
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .trim();

  return shortName ? `${shortName} — ${region}` : region;
}

export function pickStrictArabicWebVoice(
  voices: SpeechSynthesisVoice[],
  preferredVoiceId?: string | null,
  preferredLocales: string[] = ['ar-eg', 'ar-sa', 'ar']
): SpeechSynthesisVoice | null {
  const arabicVoices = filterStrictArabicWebVoices(voices);
  if (arabicVoices.length === 0) return null;

  if (preferredVoiceId) {
    const exact = arabicVoices.find(
      (v) => v.voiceURI === preferredVoiceId || v.name === preferredVoiceId
    );
    if (exact) return exact;
  }

  for (const loc of preferredLocales) {
    const target = loc.toLowerCase();
    const match = arabicVoices.find((v) =>
      v.lang.toLowerCase().replace(/_/g, '-').startsWith(target)
    );
    if (match) return match;
  }

  return arabicVoices[0];
}

export function chunkArabicText(text: string, maxChars = 200): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxChars) return [cleaned];

  // Split first on sentence/clause Arabic punctuation while preserving punctuation
  const rawSegments = cleaned
    .split(/(?<=[.!؟؛،:\n۔—])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let buffer = '';

  const flushBuffer = () => {
    if (buffer.trim()) {
      chunks.push(buffer.trim());
      buffer = '';
    }
  };

  for (const seg of rawSegments) {
    if (seg.length > maxChars) {
      flushBuffer();
      const words = seg.split(/\s+/);
      let wordBuf = '';
      for (const word of words) {
        const candidate = wordBuf ? `${wordBuf} ${word}` : word;
        if (candidate.length <= maxChars) {
          wordBuf = candidate;
        } else {
          if (wordBuf) chunks.push(wordBuf);
          wordBuf = word;
        }
      }
      if (wordBuf) chunks.push(wordBuf);
      continue;
    }

    const candidate = buffer ? `${buffer} ${seg}` : seg;
    if (candidate.length <= maxChars) {
      buffer = candidate;
    } else {
      flushBuffer();
      buffer = seg;
    }
  }

  flushBuffer();
  return chunks.length > 0 ? chunks : [cleaned];
}

export function buildSectionNarrationQueue(section: EncyclopediaSection): NarrationParagraphItem[] {
  const queue: NarrationParagraphItem[] = [];
  let globalIndex = 0;

  section.branches.forEach((branch, branchIndex) => {
    const totalInBranch = branch.paragraphs.length;
    branch.paragraphs.forEach((text, paragraphIndex) => {
      queue.push({
        globalIndex,
        branchId: branch.id,
        branchIndex,
        branchTitle: branch.title,
        paragraphIndex,
        totalInBranch,
        text,
      });
      globalIndex += 1;
    });
  });

  return queue;
}

export function findGlobalNarrationIndex(
  queue: NarrationParagraphItem[],
  branchId: string,
  paragraphIndex: number
): number {
  const exact = queue.findIndex(
    (item) => item.branchId === branchId && item.paragraphIndex === paragraphIndex
  );
  if (exact >= 0) return exact;
  const branchStart = queue.findIndex((item) => item.branchId === branchId);
  return branchStart >= 0 ? branchStart : 0;
}
