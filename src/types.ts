export interface UserProfile {
  name: string;
  email: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced / Hafiz';
  dailyGoalAyat: number;
  preferredReciterId: string;
  targetSurahNumber: number;
}

export interface MemorizedAyahRecord {
  surahNumber: number;
  ayahNumber: number;
  dateMemorized: string;
  reviewCount: number;
  lastReviewedDate?: string;
  retentionScore?: number; // 0-100
}

export interface QuranOpinionVerse {
  surahName: string;
  surahNumber: number;
  ayahNumber: string;
  arabicText: string;
  translation: string;
}

export interface QuranOpinionResponse {
  isOffTopic: boolean;
  hasSufficientInfo: boolean;
  directAnswer: string;
  verses: QuranOpinionVerse[];
  tafseerReference: {
    sourceName: string;
    explanation: string;
    specificContext?: string;
  };
  suggestedFollowUps?: string[];
  disclaimer?: string;
}

export interface QuranOpinionChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  query?: string;
  data?: QuranOpinionResponse;
  plainText?: string;
  rawText?: string;
  isLoading?: boolean;
}

export interface SpiritualGuidanceResponse {
  empathy: string;
  quranVerse: {
    surahName: string;
    surahNumber: number;
    ayahNumber: string;
    arabicText: string;
    transliteration?: string;
    translation: string;
    reflection: string;
  };
  masnoonDua: {
    title?: string;
    arabicText: string;
    transliteration?: string;
    translation: string;
    reference: string;
    whenToRecite?: string;
  };
  sunnahActions: string[];
  suggestedDhikr?: {
    arabic: string;
    transliteration?: string;
    translation: string;
    count?: number;
  };
  gentleEncouragement?: string;
}

