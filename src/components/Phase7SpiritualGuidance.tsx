import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { apiFetch } from '../utils/api.ts';
import {
  Heart,
  Sparkles,
  BookOpen,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Send,
  RefreshCw,
  Compass,
  Smile,
  ShieldAlert,
  Feather,
  Info,
  ChevronRight,
  HandHeart,
  Flower2
} from 'lucide-react';
import {
  SPIRITUAL_GUIDANCE_PRESETS,
  SpiritualGuidanceItem,
  findSpiritualGuidance,
  getLocalizedSpiritualTitle,
  getLocalizedSpiritualEmpathy,
  getLocalizedSpiritualSunnah
} from '../data/spiritualGuidanceData.ts';

export const Phase7SpiritualGuidance: React.FC = () => {
  const { t, isRTL, language } = useLanguage();
  const [selectedPresetId, setSelectedPresetId] = useState<string>('sadness-grief');
  const [userFeelingInput, setUserFeelingInput] = useState<string>('');
  const [userLanguage, setUserLanguage] = useState<'English' | 'Urdu'>('English');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  // Current active guidance data
  const [activeGuidance, setActiveGuidance] = useState<{
    title: string;
    empathy: string;
    quranVerse: {
      surahName: string;
      surahNumber: number;
      ayahNumber: string;
      arabicText: string;
      transliteration?: string;
      translation: string;
      urduTranslation?: string;
      reflection: string;
    };
    masnoonDua: {
      title: string;
      arabicText: string;
      transliteration?: string;
      translation: string;
      urduTranslation?: string;
      reference: string;
      howToRecite: string;
    };
    sunnahActions: string[];
    comfortingReminder: string;
  }>(() => {
    const item = SPIRITUAL_GUIDANCE_PRESETS[0];
    return {
      title: item.title,
      empathy: item.empathyOpening,
      quranVerse: item.quranVerse,
      masnoonDua: item.masnoonDua,
      sunnahActions: item.sunnahPractices,
      comfortingReminder: item.comfortingReminder,
    };
  });

  // Interactive dhikr state
  const [dhikrCount, setDhikrCount] = useState<number>(0);
  const [selectedDhikrIndex, setSelectedDhikrIndex] = useState<number>(0);
  const [activeSpeechType, setActiveSpeechType] = useState<'quran' | 'dua' | null>(null);

  // Pre-load available synthesis voices on mount
  React.useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.getVoices();
        const onVoicesChanged = () => {
          window.speechSynthesis.getVoices();
        };
        window.speechSynthesis.onvoiceschanged = onVoicesChanged;
      } catch (err) {
        console.warn('Voices preload warning:', err);
      }
      return () => {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.onvoiceschanged = null;
          window.speechSynthesis.cancel();
        }
      };
    }
  }, []);

  // Web Speech API for Arabic Quran verse & Masnoon Dua
  const handleSpeakArabic = (arabicText: string, type: 'quran' | 'dua') => {
    if (!arabicText) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      console.warn('SpeechSynthesis is not supported in this browser environment.');
      return;
    }

    if (activeSpeechType === type) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        console.warn('Error cancelling speech:', e);
      }
      setActiveSpeechType(null);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      const textToRead = arabicText.trim();
      if (!textToRead) return;

      const utterance = new SpeechSynthesisUtterance(textToRead);
      utterance.lang = 'ar-SA';
      utterance.rate = 0.85;
      utterance.pitch = 1.0;

      try {
        const voices = window.speechSynthesis.getVoices();
        const arabicVoice =
          voices.find((v) => v.lang === 'ar-SA') ||
          voices.find((v) => v.lang.startsWith('ar') || v.lang.toLowerCase().includes('arabic'));
        if (arabicVoice) {
          utterance.voice = arabicVoice;
        }
      } catch (vErr) {
        console.warn('Voice lookup error:', vErr);
      }

      utterance.onstart = () => {
        setActiveSpeechType(type);
      };

      utterance.onend = () => {
        setActiveSpeechType(null);
      };

      utterance.onerror = (e) => {
        if (e.error !== 'interrupted' && e.error !== 'canceled') {
          console.warn('Speech synthesis error:', e);
        }
        setActiveSpeechType(null);
      };

      setActiveSpeechType(type);

      setTimeout(() => {
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          window.speechSynthesis.speak(utterance);
        } catch (speakErr) {
          console.warn('Failed to speak Arabic text:', speakErr);
          setActiveSpeechType(null);
        }
      }, 25);
    } catch (err) {
      console.warn('Web Speech API execution error:', err);
      setActiveSpeechType(null);
    }
  };

  const DHIKR_REMEDIES = [
    {
      arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
      transliteration: "Hasbunallahu wa ni'mal wakeel",
      meaning: 'Allah alone is sufficient for us, and He is the best Disposer of affairs.',
      target: 7,
    },
    {
      arabic: 'لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
      transliteration: "La ilaha illa Anta subhanaka inni kuntu minaz-zalimin",
      meaning: 'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
      target: 33,
    },
    {
      arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ',
      transliteration: "Ya Hayyu Ya Qayyum, bi-rahmatika astagheeth",
      meaning: 'O Ever-Living, O Sustainer! In Your mercy I seek relief.',
      target: 10,
    },
    {
      arabic: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
      transliteration: "Astaghfirullaha wa atubu ilayh",
      meaning: 'I seek forgiveness from Allah and turn to Him in sincere repentance.',
      target: 100,
    },
  ];

  const handleSelectPreset = (preset: SpiritualGuidanceItem) => {
    setSelectedPresetId(preset.id);
    setUserFeelingInput('');
    setActiveGuidance({
      title: preset.title,
      empathy: getLocalizedSpiritualEmpathy(preset, language),
      quranVerse: preset.quranVerse,
      masnoonDua: preset.masnoonDua,
      sunnahActions: getLocalizedSpiritualSunnah(preset, language),
      comfortingReminder: preset.comfortingReminder,
    });
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userFeelingInput.trim()) return;

    setIsLoading(true);
    setSelectedPresetId('');

    try {
      const response = await apiFetch(
        '/api/spiritual-guidance',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            feeling: userFeelingInput,
            userLanguage,
            language,
          }),
        },
        language
      );

      if (!response.ok) {
        throw new Error('Server request failed');
      }

      const json = await response.json();
      if (json.guidance) {
        setActiveGuidance({
          title: `Guidance for: "${userFeelingInput.slice(0, 40)}${userFeelingInput.length > 40 ? '...' : ''}"`,
          empathy: json.guidance.empathy,
          quranVerse: json.guidance.quranVerse,
          masnoonDua: json.guidance.masnoonDua,
          sunnahActions: json.guidance.sunnahActions || [],
          comfortingReminder: json.guidance.gentleEncouragement || 'Indeed, with hardship comes ease.',
        });
      } else {
        throw new Error('Invalid format');
      }
    } catch (err) {
      // Local graceful fallback
      const localFallback = findSpiritualGuidance(userFeelingInput);
      setActiveGuidance({
        title: `Spiritual Solace: ${localFallback.title}`,
        empathy: localFallback.empathyOpening,
        quranVerse: localFallback.quranVerse,
        masnoonDua: localFallback.masnoonDua,
        sunnahActions: localFallback.sunnahPractices,
        comfortingReminder: localFallback.comfortingReminder,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyText = (text: string, sectionId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionId);
    setTimeout(() => setCopiedSection(null), 2500);
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Serene Spiritual Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-stone-900 via-stone-900 to-emerald-950/40 border border-emerald-500/20 p-6 sm:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
              <HandHeart className="w-3.5 h-3.5" />
              <span>{t('Phase 7: Situation-Based Spiritual Guidance')}</span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white flex items-center gap-3">
              <span>{t('Spiritual Sanctuary & Solace')}</span>
              <span className="text-emerald-400 font-arabic text-xl sm:text-2xl font-normal hidden sm:inline">
                رَوْحٌ وَرَيْحَانٌ وَسَكِينَةٌ
              </span>
            </h1>

            <p className="text-sm sm:text-base text-stone-300 max-w-2xl leading-relaxed">
              {t('Spiritual guidance intro')}
            </p>
          </div>

          {/* Language Toggle & Fast Stats */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <div className="flex items-center bg-stone-950/80 p-1 rounded-2xl border border-stone-800 text-xs">
              <button
                type="button"
                onClick={() => setUserLanguage('English')}
                className={`px-3 py-1.5 rounded-xl font-medium transition-all ${
                  userLanguage === 'English'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setUserLanguage('Urdu')}
                className={`px-3 py-1.5 rounded-xl font-medium font-urdu transition-all ${
                  userLanguage === 'Urdu'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                اردو (Urdu)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Emotion & Situation Selector */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-400 flex items-center gap-2">
            <Flower2 className="w-4 h-4 text-emerald-400" />
            <span>{t('Select Your Current Emotional State or Life Situation')}</span>
          </h2>
          <span className="text-xs text-stone-500 font-urdu hidden sm:inline">اپنی موجودہ کیفیت کا انتخاب کریں</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {SPIRITUAL_GUIDANCE_PRESETS.map((preset) => {
            const isSelected = selectedPresetId === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => handleSelectPreset(preset)}
                className={`flex flex-col items-start p-3 sm:p-3.5 rounded-2xl border text-left transition-all duration-200 group relative ${
                  isSelected
                    ? 'bg-emerald-950/50 border-emerald-500/70 shadow-lg shadow-emerald-950/40 text-white'
                    : 'bg-stone-900/80 border-stone-800 text-stone-300 hover:bg-stone-800/80 hover:border-stone-700'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1.5">
                  <span className="text-2xl group-hover:scale-110 transition-transform">
                    {preset.emoji}
                  </span>
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                </div>

                <div className="font-medium text-xs sm:text-sm text-stone-100 group-hover:text-emerald-300 line-clamp-1">
                  {getLocalizedSpiritualTitle(preset, language).split('(')[0].trim()}
                </div>

                <div className="text-[11px] font-urdu text-stone-400 mt-0.5 line-clamp-1">
                  {preset.urduTitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Freeform Express-Your-Heart Box */}
      <div className="bg-stone-900/90 border border-stone-800 rounded-3xl p-5 sm:p-6 shadow-xl">
        <form onSubmit={handleCustomSubmit} className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs sm:text-sm font-semibold text-stone-200 flex items-center gap-2">
              <Feather className="w-4 h-4 text-emerald-400" />
              <span>{t("Or Describe Your Heart's Burden in Your Own Words")}</span>
            </label>
            <span className="text-[11px] text-stone-400 font-urdu">اپنے احساسات اور دعا کے لیے لکھیں</span>
          </div>

          <div className="relative">
            <textarea
              value={userFeelingInput}
              onChange={(e) => setUserFeelingInput(e.target.value)}
              placeholder={t('Spiritual custom input placeholder')}
              rows={3}
              className="w-full px-4 py-3 rounded-2xl bg-stone-950/80 border border-stone-700/80 text-white placeholder-stone-500 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all resize-none"
            />

            <button
              type="submit"
              disabled={isLoading || !userFeelingInput.trim()}
              className="absolute right-3 bottom-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:hover:bg-emerald-600 text-white text-xs font-semibold shadow-lg shadow-emerald-950/40 transition-all"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>{t('Seeking Solace...')}</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>{t('Receive Guidance')}</span>
                </>
              )}
            </button>
          </div>

          {/* Quick Prompts */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs text-stone-400">
            <span className="text-stone-500">{t('Quick prompts')}:</span>
            {[
              'I feel sad and want to cry',
              'Exams anxiety and fear of failure',
              'Overwhelmed with heavy work stress',
              'Feeling lonely and abandoned',
              'Seeking job and career success',
              'Severe headache and physical pain',
            ].map((prompt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setUserFeelingInput(prompt);
                }}
                className="px-2.5 py-1 rounded-lg bg-stone-800/80 hover:bg-stone-700/80 text-stone-300 text-[11px] border border-stone-700/60 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        </form>
      </div>

      {/* Spiritual Guidance Output Showcase */}
      <div className="space-y-6">
        {/* Card 1: Deep Empathy & Heartfelt Comfort */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-stone-900 via-stone-900 to-teal-950/40 border border-teal-500/20 p-6 sm:p-7 shadow-xl">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 shrink-0">
                <Heart className="w-5 h-5 fill-teal-400/20" />
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-teal-400 font-semibold">
                  {t('1. Empathy First')}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-white">
                  {t('A Gentle Embrace for Your Heart')}
                </h3>
              </div>
            </div>

            <button
              onClick={() => handleCopyText(activeGuidance.empathy, 'empathy')}
              className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
              title={t('Copy comfort message')}
            >
              {copiedSection === 'empathy' ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="mt-4 text-sm sm:text-base text-stone-200 leading-relaxed bg-stone-950/40 border border-stone-800/60 p-4 rounded-2xl">
            "{activeGuidance.empathy}"
          </div>
        </div>

        {/* Card 2: The Quranic Verse of Peace (Sakeenah) */}
        <div className="rounded-3xl bg-stone-900 border border-emerald-500/30 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 space-y-5">
            <div className="flex items-center justify-between border-b border-stone-800/80 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-emerald-400 font-semibold">
                    {t('2. Quranic Tranquility (Sakeenah)')}
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    <span>{t('Surah')} {activeGuidance.quranVerse.surahName}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-mono">
                      {t('Ayah')} {activeGuidance.quranVerse.ayahNumber}
                    </span>
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleSpeakArabic(activeGuidance.quranVerse.arabicText, 'quran')}
                  className={`p-2 rounded-xl border transition-all ${
                    activeSpeechType === 'quran'
                      ? 'bg-emerald-600 text-white border-emerald-400 animate-pulse'
                      : 'bg-stone-850 text-stone-300 hover:text-white border-stone-700'
                  }`}
                  title={activeSpeechType === 'quran' ? 'Stop audio' : 'Listen to Arabic recitation'}
                >
                  {activeSpeechType === 'quran' ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                <button
                  onClick={() =>
                    handleCopyText(
                      `${activeGuidance.quranVerse.arabicText}\n\nTranslation: ${activeGuidance.quranVerse.translation}\n(Surah ${activeGuidance.quranVerse.surahName} ${activeGuidance.quranVerse.ayahNumber})`,
                      'quran'
                    )
                  }
                  className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
                  title="Copy verse"
                >
                  {copiedSection === 'quran' ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Arabic Script Display with Harakat & Speaker */}
            <div className="bg-stone-950/80 border border-emerald-900/40 rounded-2xl p-6 sm:p-8 text-center relative group">
              <p
                dir="rtl"
                className="text-xl sm:text-2xl lg:text-3xl font-arabic text-emerald-100 leading-[2.2] tracking-wide select-all pr-12"
              >
                {activeGuidance.quranVerse.arabicText}
              </p>
              <button
                onClick={() => handleSpeakArabic(activeGuidance.quranVerse.arabicText, 'quran')}
                aria-label="Listen to Quranic Ayah in Arabic"
                className={`absolute top-3.5 right-3.5 p-2.5 rounded-xl border transition-all shadow-md ${
                  activeSpeechType === 'quran'
                    ? 'bg-emerald-500 text-stone-950 border-emerald-400 ring-2 ring-emerald-400 animate-pulse'
                    : 'bg-stone-900/90 hover:bg-stone-850 text-emerald-400 hover:text-emerald-300 border-emerald-500/30'
                }`}
                title={activeSpeechType === 'quran' ? 'Stop audio' : 'Listen to Arabic recitation'}
              >
                {activeSpeechType === 'quran' ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {activeGuidance.quranVerse.transliteration && (
                <p className="text-xs text-stone-400 italic mt-4 font-serif">
                  "{activeGuidance.quranVerse.transliteration}"
                </p>
              )}
            </div>

            {/* Translation in User's Preferred Language */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-stone-950/40 border border-stone-800">
                <span className="text-[10px] font-semibold tracking-wider uppercase text-emerald-400 block mb-1">
                  English Translation
                </span>
                <p className="text-sm text-stone-200 leading-relaxed font-sans">
                  "{activeGuidance.quranVerse.translation}"
                </p>
              </div>

              {activeGuidance.quranVerse.urduTranslation && (
                <div className="p-4 rounded-2xl bg-stone-950/40 border border-stone-800" dir="rtl">
                  <span className="text-[10px] font-semibold tracking-wider uppercase text-emerald-400 block mb-1 font-sans text-left" dir="ltr">
                    Urdu Translation • اردو ترجمہ
                  </span>
                  <p className="text-sm text-stone-200 leading-relaxed font-urdu">
                    "{activeGuidance.quranVerse.urduTranslation}"
                  </p>
                </div>
              )}
            </div>

            {/* Tafseer / Reflection */}
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 text-xs sm:text-sm text-emerald-200/90">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-emerald-300 font-medium">Contemplation & Peace: </strong>
                {activeGuidance.quranVerse.reflection}
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: The Prophetic Masnoon Dua */}
        <div className="rounded-3xl bg-stone-900 border border-amber-500/30 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-stone-800/80 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold">
                    3. Authentic Masnoon Dua • مسنون دعا و اذکار
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    {activeGuidance.masnoonDua.title}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleSpeakArabic(activeGuidance.masnoonDua.arabicText, 'dua')}
                  className={`p-2 rounded-xl border transition-all ${
                    activeSpeechType === 'dua'
                      ? 'bg-amber-500 text-stone-950 border-amber-400 animate-pulse'
                      : 'bg-stone-850 text-stone-300 hover:text-white border-stone-700'
                  }`}
                  title={activeSpeechType === 'dua' ? 'Stop audio' : 'Listen to Arabic Dua'}
                >
                  {activeSpeechType === 'dua' ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                <button
                  onClick={() =>
                    handleCopyText(
                      `${activeGuidance.masnoonDua.arabicText}\n\nTranslation: ${activeGuidance.masnoonDua.translation}\nReference: ${activeGuidance.masnoonDua.reference}`,
                      'dua'
                    )
                  }
                  className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
                  title="Copy Dua"
                >
                  {copiedSection === 'dua' ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Arabic Script Display with Harakat & Speaker */}
            <div className="bg-stone-950/80 border border-amber-900/40 rounded-2xl p-6 sm:p-8 text-center relative group">
              <p
                dir="rtl"
                className="text-xl sm:text-2xl lg:text-3xl font-arabic text-amber-100 leading-[2.2] tracking-wide select-all pr-12"
              >
                {activeGuidance.masnoonDua.arabicText}
              </p>
              <button
                onClick={() => handleSpeakArabic(activeGuidance.masnoonDua.arabicText, 'dua')}
                aria-label="Listen to Masnoon Dua in Arabic"
                className={`absolute top-3.5 right-3.5 p-2.5 rounded-xl border transition-all shadow-md ${
                  activeSpeechType === 'dua'
                    ? 'bg-amber-500 text-stone-950 border-amber-400 ring-2 ring-amber-400 animate-pulse'
                    : 'bg-stone-900/90 hover:bg-stone-850 text-amber-300 hover:text-amber-200 border-amber-500/30'
                }`}
                title={activeSpeechType === 'dua' ? 'Stop audio' : 'Listen to Arabic pronunciation'}
              >
                {activeSpeechType === 'dua' ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              {activeGuidance.masnoonDua.transliteration && (
                <p className="text-xs text-stone-400 italic mt-4 font-serif">
                  "{activeGuidance.masnoonDua.transliteration}"
                </p>
              )}
            </div>

            {/* Dua Translations */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-stone-950/40 border border-stone-800">
                <span className="text-[10px] font-semibold tracking-wider uppercase text-amber-400 block mb-1">
                  Translation
                </span>
                <p className="text-sm text-stone-200 leading-relaxed font-sans">
                  "{activeGuidance.masnoonDua.translation}"
                </p>
              </div>

              {activeGuidance.masnoonDua.urduTranslation && (
                <div className="p-4 rounded-2xl bg-stone-950/40 border border-stone-800" dir="rtl">
                  <span className="text-[10px] font-semibold tracking-wider uppercase text-amber-400 block mb-1 font-sans text-left" dir="ltr">
                    اردو ترجمہ (Urdu)
                  </span>
                  <p className="text-sm text-stone-200 leading-relaxed font-urdu">
                    "{activeGuidance.masnoonDua.urduTranslation}"
                  </p>
                </div>
              )}
            </div>

            {/* Authentic Hadith Reference & How to Recite */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-stone-950/60 border border-stone-800 text-xs">
              <div className="flex items-center gap-2 text-amber-300">
                <Info className="w-4 h-4 shrink-0" />
                <span>
                  <strong>Authentic Reference: </strong> {activeGuidance.masnoonDua.reference}
                </span>
              </div>

              <div className="text-stone-400 italic">
                {activeGuidance.masnoonDua.howToRecite}
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Practical Sunnah Remedies & Steps */}
        {activeGuidance.sunnahActions.length > 0 && (
          <div className="rounded-3xl bg-stone-900 border border-stone-800 p-6 sm:p-7 shadow-xl">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-stone-400 mb-4 flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-400" />
              <span>{t('4. Practical Sunnah Steps for Immediate Relief')}</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeGuidance.sunnahActions.map((action, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-stone-950/60 border border-stone-800/80 text-xs sm:text-sm text-stone-300 leading-relaxed"
                >
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{action}</span>
                </div>
              ))}
            </div>

            {/* Comforting Closing Sentence */}
            <div className="mt-5 p-4 rounded-2xl bg-gradient-to-r from-emerald-950/30 to-teal-950/30 border border-emerald-500/20 text-center">
              <p className="text-sm font-medium text-emerald-300 italic">
                🤍 "{activeGuidance.comfortingReminder}"
              </p>
            </div>
          </div>
        )}

        {/* Card 5: Immediate Interactive Tasbeeh / Heart-Soother Counter */}
        <div className="rounded-3xl bg-gradient-to-br from-stone-900 via-stone-950 to-stone-900 border border-stone-800 p-6 sm:p-8 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-semibold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t('Instant Heart-Soother Dhikr (Remembrance)')}</span>
              </div>
              <h3 className="text-lg font-bold text-white mt-1">
                Calm Your Heart Right Now
              </h3>
            </div>

            {/* Select Dhikr */}
            <div className="flex flex-wrap gap-1.5">
              {DHIKR_REMEDIES.map((d, index) => (
                <button
                  key={index}
                  onClick={() => {
                    setSelectedDhikrIndex(index);
                    setDhikrCount(0);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                    selectedDhikrIndex === index
                      ? 'bg-emerald-600 text-white'
                      : 'bg-stone-800 text-stone-400 hover:text-white'
                  }`}
                >
                  Dhikr {index + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Active Dhikr Display */}
          <div className="bg-stone-900/60 border border-stone-800 rounded-2xl p-6 text-center space-y-3">
            <p
              dir="rtl"
              className="text-2xl sm:text-3xl font-arabic text-emerald-300 font-medium"
            >
              {DHIKR_REMEDIES[selectedDhikrIndex].arabic}
            </p>

            <p className="text-xs text-stone-400 italic font-serif">
              "{DHIKR_REMEDIES[selectedDhikrIndex].transliteration}"
            </p>

            <p className="text-xs sm:text-sm text-stone-300 max-w-lg mx-auto">
              {DHIKR_REMEDIES[selectedDhikrIndex].meaning}
            </p>

            {/* Counter Interactive Button */}
            <div className="pt-4 flex flex-col items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDhikrCount(prev => prev + 1)}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 active:scale-95 text-white font-bold text-3xl sm:text-4xl shadow-xl shadow-emerald-950/60 border-4 border-emerald-400/40 flex flex-col items-center justify-center transition-all cursor-pointer select-none"
                aria-label="Tap to count Dhikr"
              >
                <span>{dhikrCount}</span>
                <span className="text-[10px] uppercase tracking-wider opacity-80 font-normal">
                  / {DHIKR_REMEDIES[selectedDhikrIndex].target}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDhikrCount(0)}
                className="text-xs text-stone-500 hover:text-stone-300 flex items-center gap-1 transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                <span>{t('Reset Count')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
