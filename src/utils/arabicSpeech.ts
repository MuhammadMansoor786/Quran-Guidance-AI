/**
 * Utility to reliably play Arabic text via the Web Speech API (window.speechSynthesis).
 * Strictly sets utterance.lang = 'ar-SA' and handles browser-specific pause/cancel quirks.
 */

let cachedVoices: SpeechSynthesisVoice[] = [];

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const loadVoices = () => {
    try {
      cachedVoices = window.speechSynthesis.getVoices();
    } catch {
      cachedVoices = [];
    }
  };

  loadVoices();
  if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
}

export interface PlayArabicSpeechOptions {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
  rate?: number;
  pitch?: number;
}

/**
 * Reads exact Arabic text using window.speechSynthesis with utterance.lang = 'ar-SA'
 */
export function playArabicSpeech(
  arabicText: string,
  options?: PlayArabicSpeechOptions
): SpeechSynthesisUtterance | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    console.warn('Web Speech API (speechSynthesis) is not available in this browser.');
    options?.onError?.(new Error('SpeechSynthesis not supported'));
    return null;
  }

  try {
    // 1. Cancel previous utterance to avoid collision
    window.speechSynthesis.cancel();

    // 2. Unpause if browser audio engine was suspended
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }

    const cleanText = arabicText.trim();
    if (!cleanText) {
      options?.onEnd?.();
      return null;
    }

    // 3. Create utterance with exact Arabic text
    const utterance = new SpeechSynthesisUtterance(cleanText);

    // 4. Strictly set language to Arabic
    utterance.lang = 'ar-SA';
    utterance.rate = options?.rate ?? 0.85;
    utterance.pitch = options?.pitch ?? 1.0;

    // 5. Select Arabic voice if available
    if (!cachedVoices || cachedVoices.length === 0) {
      try {
        cachedVoices = window.speechSynthesis.getVoices();
      } catch {
        cachedVoices = [];
      }
    }

    const arabicVoice =
      cachedVoices.find((v) => v.lang === 'ar-SA') ||
      cachedVoices.find((v) => v.lang.startsWith('ar') || v.lang.includes('ar'));

    if (arabicVoice) {
      utterance.voice = arabicVoice;
    }

    // 6. Event listeners
    utterance.onstart = () => {
      options?.onStart?.();
    };

    utterance.onend = () => {
      options?.onEnd?.();
    };

    utterance.onerror = (event) => {
      if (event.error !== 'interrupted' && event.error !== 'canceled') {
        console.warn('SpeechSynthesis error:', event.error);
      }
      options?.onError?.(event);
      options?.onEnd?.();
    };

    // 7. Short delay ensures cancel queue flush in Chromium
    setTimeout(() => {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn('Failed to speak Arabic text:', err);
        options?.onError?.(err);
      }
    }, 20);

    return utterance;
  } catch (err) {
    console.warn('Unexpected error starting speech:', err);
    options?.onError?.(err);
    return null;
  }
}

export function stopArabicSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (e) {
      console.warn('Failed to stop speech:', e);
    }
  }
}
