import React, { useState } from 'react';
import { MASNOON_DUAS, MasnoonDua, NAMAZ_E_JANAZA_STEPS, getLocalizedDuaTitle, getLocalizedDuaTranslation, getLocalizedDuaOccasion } from '../data/masnoonDuain.ts';
import { NamazPostureGuide } from './NamazPostureGuide.tsx';
import { useQuran } from '../context/QuranContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import {
  Search,
  Sparkles,
  Heart,
  Volume2,
  VolumeX,
  RotateCcw,
  BookOpen,
  CheckCircle,
  Share2,
  Copy,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Users,
  UserCheck,
  Baby,
  ArrowRight,
  ArrowLeft,
  ShieldCheck
} from 'lucide-react';

export const Phase4MasnoonDuain: React.FC = () => {
  const { favoriteDuas, toggleFavoriteDua, isDuaFavorite, favoritesLoading, favoritesError } = useQuran();
  const { t, isRTL, language } = useLanguage();
  const [activePhaseTab, setActivePhaseTab] = useState<'duas' | 'postures' | 'janaza'>('duas');

  const [selectedCategory, setSelectedCategory] = useState<
    'all' | 'janaza' | 'namaz' | 'after_namaz' | 'morning_evening' | 'sleep_wake' | 'daily' | 'quranic' | 'favorites'
  >('all');

  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Digital Tasbeeh Counter state per Dua ID
  const [duaCounters, setDuaCounters] = useState<Record<string, number>>({});

  // Active audio reading (using browser SpeechSynthesis for Arabic/English pronunciation)
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);

  // Namaz-e-Janaza Interactive Stepper state
  const [activeJanazaStep, setActiveJanazaStep] = useState<number>(1);
  const [janazaDeceasedType, setJanazaDeceasedType] = useState<'adult' | 'boy' | 'girl'>('adult');

  const categories = [
    { id: 'all' as const, label: 'All Duas', urdu: 'تمام دعائیں' },
    { id: 'janaza' as const, label: 'Namaz-e-Janaza (4 Takbeers)', urdu: 'نمازِ جنازہ کا طریقہ و دعائیں' },
    { id: 'favorites' as const, label: 'Favorites', urdu: 'پسندیدہ' },
    { id: 'namaz' as const, label: 'Namaz Essentials', urdu: 'نماز کی ضروری پڑھائی' },
    { id: 'after_namaz' as const, label: 'After Salah Azkar', urdu: 'نماز کے بعد کے اذکار' },
    { id: 'morning_evening' as const, label: 'Morning & Evening', urdu: 'صبح و شام کے اذکار' },
    { id: 'sleep_wake' as const, label: 'Sleep & Wake', urdu: 'سونے اور جاگنے کی' },
    { id: 'daily' as const, label: 'Daily Life (Safar, Food)', urdu: 'روزمرہ زندگی و سفر' },
    { id: 'quranic' as const, label: 'Quranic Surahs & Ayat', urdu: 'قرآنی سورتیں و آیات' },
  ];

  const filteredDuas = MASNOON_DUAS.filter((dua) => {
    // Category match
    if (selectedCategory === 'favorites') {
      if (!isDuaFavorite(dua.id)) return false;
    } else if (selectedCategory !== 'all') {
      if (dua.category !== selectedCategory) return false;
    }

    // Search query match
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      dua.title.toLowerCase().includes(q) ||
      dua.urduTitle.includes(q) ||
      (dua.romanTitle || '').toLowerCase().includes(q) ||
      dua.arabicText.includes(q) ||
      dua.englishTranslation.toLowerCase().includes(q) ||
      dua.urduTranslation.includes(q) ||
      (dua.romanTranslation || '').toLowerCase().includes(q) ||
      dua.reference.toLowerCase().includes(q)
    );
  });

  // Handle Tasbeeh counter click
  const incrementCounter = (dua: MasnoonDua) => {
    setDuaCounters((prev) => {
      const current = prev[dua.id] || 0;
      const next = current + 1;
      return { ...prev, [dua.id]: next };
    });
  };

  const resetCounter = (duaId: string) => {
    setDuaCounters((prev) => ({ ...prev, [duaId]: 0 }));
  };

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

  // Pronounce exact Arabic text via Web Speech API (window.speechSynthesis)
  const toggleSpeech = (dua: MasnoonDua | null | undefined) => {
    if (!dua || !dua.arabicText) return;

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      console.warn('Web Speech API (speechSynthesis) is not available in this browser environment.');
      return;
    }

    // If currently speaking this Dua, toggle off
    if (activeSpeechId === dua.id) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        console.warn('Error cancelling speech:', e);
      }
      setActiveSpeechId(null);
      return;
    }

    try {
      // 1. Cancel previous utterance to avoid audio overlap
      window.speechSynthesis.cancel();

      // 2. Resume if browser paused speech synthesis
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      // 3. Get exact Arabic text of that specific Dua
      const textToRead = dua.arabicText.trim();
      if (!textToRead) return;

      // 4. Use window.speechSynthesis with SpeechSynthesisUtterance
      const utterance = new SpeechSynthesisUtterance(textToRead);

      // 5. Strictly set the language to Arabic
      utterance.lang = 'ar-SA';
      utterance.rate = 0.85; // Measured, clear pace for Dua recitation
      utterance.pitch = 1.0;

      // Find authentic Arabic voice if available in browser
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

      // 6. Handle lifecycle events
      utterance.onstart = () => {
        setActiveSpeechId(dua.id);
      };

      utterance.onend = () => {
        setActiveSpeechId(null);
      };

      utterance.onerror = (e) => {
        // Interrupted/canceled errors happen normally on stop/switch
        if (e.error !== 'interrupted' && e.error !== 'canceled') {
          console.warn('Speech synthesis error:', e);
        }
        setActiveSpeechId(null);
      };

      // Set active ID immediately for responsive UI
      setActiveSpeechId(dua.id);

      // 7. Small timeout ensures cancel queue clears completely before speaking
      setTimeout(() => {
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          window.speechSynthesis.speak(utterance);
        } catch (speakErr) {
          console.warn('Failed to speak Arabic text:', speakErr);
          setActiveSpeechId(null);
        }
      }, 25);
    } catch (err) {
      console.warn('Web Speech API execution error:', err);
      setActiveSpeechId(null);
    }
  };

  const copyToClipboard = (dua: MasnoonDua) => {
    const text = `${dua.title} (${dua.urduTitle})\n\n${dua.arabicText}\n\nUrdu: ${dua.urduTranslation}\n\nEnglish: ${dua.englishTranslation}\n\nReference: ${dua.reference}`;
    navigator.clipboard.writeText(text);
    setCopiedId(dua.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getJanazaDuaForStep = (step: number, deceasedType: 'adult' | 'boy' | 'girl') => {
    if (step === 1) return MASNOON_DUAS.find((d) => d.id === 'janaza-sana');
    if (step === 2) return MASNOON_DUAS.find((d) => d.id === 'janaza-durood');
    if (step === 3) {
      if (deceasedType === 'boy') return MASNOON_DUAS.find((d) => d.id === 'janaza-dua-boy');
      if (deceasedType === 'girl') return MASNOON_DUAS.find((d) => d.id === 'janaza-dua-girl');
      return MASNOON_DUAS.find((d) => d.id === 'janaza-dua-adult');
    }
    if (step === 4) return MASNOON_DUAS.find((d) => d.id === 'tasleem');
    return null;
  };

  const activeJanazaDua = getJanazaDuaForStep(activeJanazaStep, janazaDeceasedType);

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="max-w-5xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-teal-950/60 via-stone-900 to-amber-950/60 border border-teal-500/30 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-semibold mb-2 border border-teal-500/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('Phase 4 — Masnoon Duain & Namaz-e-Janaza Module')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {t('Authentic Masnoon Duas & Namaz-e-Janaza Guide')}
            </h1>
            <p className="text-sm text-stone-300 mt-1 max-w-2xl font-urdu leading-relaxed">
              نمازِ جنازہ کا مکمل مسنون طریقہ (4 تکبیریں، بغیر رکوع و سجدہ)، بالغ و نابالغ کے لیے الگ مسنون دعائیں، اور روزمرہ کے مستند اذکار مع اعراب و حوالہ جات۔
            </p>
          </div>

          <div className="flex flex-wrap md:flex-col gap-2 w-full md:w-auto">
            <button
              onClick={() => setActivePhaseTab('janaza')}
              className="bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5"
            >
              <span>{t('Namaz-e-Janaza Guide')}</span>
            </button>
            <div className="bg-stone-950/80 border border-stone-800 rounded-xl p-2.5 text-xs">
              <span className="text-stone-400 block mb-0.5">{t('Bookmarked')}:</span>
              <div className="font-extrabold text-base text-emerald-400">
                {favoritesLoading || favoritesError ? '—' : `${favoriteDuas.length} ${t('Saved')}`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Phase 4 internal navigation */}
      <nav className="sticky top-2 z-20 rounded-2xl border border-stone-800 bg-stone-950/95 p-2 shadow-xl backdrop-blur-md" aria-label={t('Phase 4 sections')}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setActivePhaseTab('duas')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition-all ${
              activePhaseTab === 'duas'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'border border-stone-800 bg-stone-900 text-stone-300 hover:text-white'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            {t('Masnoon Duain')}
          </button>
          <button
            type="button"
            onClick={() => setActivePhaseTab('postures')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition-all ${
              activePhaseTab === 'postures'
                ? 'bg-amber-500 text-stone-950 shadow-md'
                : 'border border-amber-500/30 bg-amber-950/30 text-amber-200 hover:border-amber-400/60'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            {t('Namaz ka Tariqa (Correct vs Wrong)')}
          </button>
          <button
            type="button"
            onClick={() => setActivePhaseTab('janaza')}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition-all ${
              activePhaseTab === 'janaza'
                ? 'bg-amber-600 text-stone-950 shadow-md'
                : 'border border-stone-800 bg-stone-900 text-stone-300 hover:text-white'
            }`}
          >
            <Users className="h-4 w-4" />
            {t('Namaz-e-Janaza')}
          </button>
        </div>
      </nav>

      {activePhaseTab === 'postures' && <NamazPostureGuide />}

      {activePhaseTab === 'duas' && (
        <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder={t('Search duas by title, meaning, Urdu, Arabic or Hadith reference...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-950 border border-stone-700 text-white text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Categories Bar */}
        <div className="flex items-center space-x-1 sm:space-x-2 overflow-x-auto pb-1 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                if (cat.id === 'janaza') {
                  setActivePhaseTab('janaza');
                } else {
                  setSelectedCategory(cat.id);
                }
              }}
              className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat.id
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/40'
                  : 'bg-stone-950 text-stone-400 hover:text-stone-200 border border-stone-800'
              }`}
            >
              <div>{t(cat.label)}</div>
            </button>
          ))}
        </div>
      </div>
      )}

      {/* Interactive Namaz-e-Janaza Section */}
      {activePhaseTab === 'janaza' && (
        <div className="bg-gradient-to-b from-stone-900 via-stone-900/95 to-stone-950 border-2 border-amber-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          {/* Header & Strict Sunnah Rules Banner */}
          <div className="space-y-3 border-b border-stone-800 pb-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold inline-flex items-center space-x-1 mb-2">
                  <span>{t('Authentic Sunnah Funeral Method')}</span>
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-amber-100 flex items-center space-x-2">
                  <span>{t('Namaz-e-Janaza Step-by-Step')}</span>
                </h2>
              </div>
              <div className="text-right font-urdu text-sm text-stone-400">
                فرضِ کفایہ (۴ تکبیرات)
              </div>
            </div>

            {/* Strict Rules Highlight Box */}
            <div className="bg-amber-950/40 border border-amber-500/50 rounded-2xl p-4 flex items-start space-x-3 text-amber-200 text-xs sm:text-sm">
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold text-amber-300">
                  {t('STRICT SUNNAH RULE: 4 Takbeers • NO Ruku • NO Sujood')}
                </div>
                <p className="leading-relaxed text-amber-100/90 font-sans">
                  {t('Namaz-e-Janaza consists of 4 Takbeers with no Ruku and no Sujood.')}
                </p>
                <p className="font-urdu text-stone-300 text-xs pt-1">
                  اہم اصول: نمازِ جنازہ میں صرف 4 تکبیریں ہوتی ہیں، اس میں کوئی رکوع اور کوئی سجدہ نہیں ہوتا۔
                </p>
              </div>
            </div>
          </div>

          {/* 4 Takbeer Step Nav Buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {NAMAZ_E_JANAZA_STEPS.map((step) => {
              const isActive = activeJanazaStep === step.takbeer;
              return (
                <button
                  key={step.takbeer}
                  onClick={() => setActiveJanazaStep(step.takbeer)}
                  className={`p-3 rounded-2xl text-left border transition-all relative ${
                    isActive
                      ? 'bg-amber-500/20 border-amber-500 text-white shadow-lg shadow-amber-950/40'
                      : 'bg-stone-950/80 border-stone-800 text-stone-400 hover:border-stone-700 hover:text-stone-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isActive
                          ? 'bg-amber-500 text-stone-950'
                          : 'bg-stone-800 text-stone-400'
                      }`}
                    >
                      Takbeer {step.takbeer}
                    </span>
                    {isActive && <CheckCircle className="w-3.5 h-3.5 text-amber-400" />}
                  </div>
                  <div className="font-bold text-xs truncate text-stone-100">
                    {step.takbeer === 1 && t('1st: Sana')}
                    {step.takbeer === 2 && t('2nd: Durood')}
                    {step.takbeer === 3 && t('3rd: Mayyit Dua')}
                    {step.takbeer === 4 && t('4th: Salam')}
                  </div>
                  <div className="font-urdu text-[11px] text-amber-300/80 truncate mt-0.5">
                    {step.urduTitle}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Special Deceased Category Distinction Switcher (Crucial for 3rd Takbeer and general Janaza) */}
          <div className="bg-stone-950/90 border border-stone-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-emerald-400" />
                <span className="text-xs sm:text-sm font-bold text-stone-200">
                  {t('Select Deceased Category')}
                </span>
              </div>
              <span className="text-[11px] text-stone-400">
                {t('Different specific Duas apply in 3rd Takbeer')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
              <button
                onClick={() => {
                  setJanazaDeceasedType('adult');
                  if (activeJanazaStep !== 3) setActiveJanazaStep(3);
                }}
                className={`flex items-center space-x-3 p-3 rounded-xl border text-left transition-all ${
                  janazaDeceasedType === 'adult'
                    ? 'bg-emerald-950/60 border-emerald-500 text-emerald-100 shadow-md'
                    : 'bg-stone-900/60 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700'
                }`}
              >
                <UserCheck className={`w-5 h-5 shrink-0 ${janazaDeceasedType === 'adult' ? 'text-emerald-400' : 'text-stone-500'}`} />
                <div>
                  <div className="font-bold text-xs">{t('Adult (Baligh)')}</div>
                  <div className="font-urdu text-[11px] text-stone-300">بالغ (مرد یا عورت)</div>
                </div>
              </button>

              <button
                onClick={() => {
                  setJanazaDeceasedType('boy');
                  if (activeJanazaStep !== 3) setActiveJanazaStep(3);
                }}
                className={`flex items-center space-x-3 p-3 rounded-xl border text-left transition-all ${
                  janazaDeceasedType === 'boy'
                    ? 'bg-emerald-950/60 border-emerald-500 text-emerald-100 shadow-md'
                    : 'bg-stone-900/60 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700'
                }`}
              >
                <Baby className={`w-5 h-5 shrink-0 ${janazaDeceasedType === 'boy' ? 'text-emerald-400' : 'text-stone-500'}`} />
                <div>
                  <div className="font-bold text-xs">{t('Minor Boy (Na-baligh Larka)')}</div>
                  <div className="font-urdu text-[11px] text-stone-300">نابالغ لڑکا</div>
                </div>
              </button>

              <button
                onClick={() => {
                  setJanazaDeceasedType('girl');
                  if (activeJanazaStep !== 3) setActiveJanazaStep(3);
                }}
                className={`flex items-center space-x-3 p-3 rounded-xl border text-left transition-all ${
                  janazaDeceasedType === 'girl'
                    ? 'bg-emerald-950/60 border-emerald-500 text-emerald-100 shadow-md'
                    : 'bg-stone-900/60 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700'
                }`}
              >
                <Baby className={`w-5 h-5 shrink-0 ${janazaDeceasedType === 'girl' ? 'text-pink-400' : 'text-stone-500'}`} />
                <div>
                  <div className="font-bold text-xs">{t('Minor Girl (Na-baligh Larki)')}</div>
                  <div className="font-urdu text-[11px] text-stone-300">نابالغ لڑکی</div>
                </div>
              </button>
            </div>
          </div>

          {/* Active Step Viewer Card */}
          {activeJanazaDua && (
            <div className="bg-stone-950/90 border border-amber-500/30 rounded-2xl p-6 sm:p-7 space-y-5 shadow-xl">
              {/* Step Action Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-800 pb-4">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40">
                      {t('Step')} {activeJanazaStep} {t('of')} 4 {t('Takbeers')}
                    </span>
                    <h3 className="text-lg font-bold text-white">
                      {getLocalizedDuaTitle(activeJanazaDua, language)}
                    </h3>
                  </div>
                  <div className="font-urdu text-sm text-amber-300 mt-1">
                    {activeJanazaDua.urduTitle}
                  </div>
                  <p className="text-xs text-stone-300 mt-1.5 leading-relaxed bg-stone-900/70 p-2.5 rounded-xl border border-stone-800">
                    <strong className="text-amber-200">{t('Required Action')}:</strong> {NAMAZ_E_JANAZA_STEPS[activeJanazaStep - 1]?.action}
                  </p>
                </div>

                <div className="flex items-center space-x-2 self-end sm:self-auto shrink-0">
                  {/* Audio */}
                  <button
                    onClick={() => toggleSpeech(activeJanazaDua)}
                    className={`p-2.5 rounded-xl border transition-all ${
                      activeSpeechId === activeJanazaDua.id
                        ? 'bg-amber-500 text-stone-950 border-amber-400 animate-pulse'
                        : 'bg-stone-900 text-stone-300 hover:text-white border-stone-700'
                    }`}
                    title={t('Audio Recitation')}
                  >
                    {activeSpeechId === activeJanazaDua.id ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>

                  {/* Copy */}
                  <button
                    onClick={() => copyToClipboard(activeJanazaDua)}
                    className="p-2.5 rounded-xl bg-stone-900 text-stone-300 hover:text-white border border-stone-700 transition-all"
                    title={t('Copy Text')}
                  >
                    <Copy className="w-4 h-4" />
                  </button>

                  {/* Bookmark */}
                  <button
                    type="button"
                    disabled={favoritesLoading}
                    onClick={() => toggleFavoriteDua(activeJanazaDua.id)}
                    className={`p-2.5 rounded-xl border transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      isDuaFavorite(activeJanazaDua.id)
                        ? 'bg-rose-950/60 text-rose-400 border-rose-500/40'
                        : 'bg-stone-900 text-stone-400 hover:text-stone-200 border-stone-700'
                    }`}
                    title={t('Save to Favorites')}
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isDuaFavorite(activeJanazaDua.id)
                          ? 'fill-rose-500 text-rose-500'
                          : ''
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Arabic Text with Harakat & Direct Audio Speaker */}
              <div className="relative group">
                <div
                  dir="rtl"
                  className="p-6 pr-14 sm:pr-16 rounded-2xl bg-stone-900 border border-stone-800 text-center font-quran text-2xl sm:text-3xl leading-[2.6] text-amber-100 select-text shadow-inner"
                >
                  {activeJanazaDua.arabicText}
                </div>
                <button
                  onClick={() => toggleSpeech(activeJanazaDua)}
                  aria-label={t('Listen to Arabic recitation')}
                  className={`absolute top-3.5 right-3.5 p-2.5 rounded-xl border transition-all shadow-md ${
                    activeSpeechId === activeJanazaDua.id
                      ? 'bg-amber-500 text-stone-950 border-amber-400 ring-2 ring-amber-400 animate-pulse'
                      : 'bg-stone-800/90 hover:bg-stone-750 text-amber-300 border-stone-700 hover:text-amber-200'
                  }`}
                  title={activeSpeechId === activeJanazaDua.id ? t('Stop audio') : t('Listen to Arabic pronunciation')}
                >
                  {activeSpeechId === activeJanazaDua.id ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Transliteration */}
              <div className="text-xs sm:text-sm text-stone-400 text-center italic bg-stone-900/40 p-3 rounded-xl border border-stone-800/60">
                {activeJanazaDua.transliteration}
              </div>

              {/* Translations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-stone-900/60 p-4 rounded-xl border border-stone-800 text-xs sm:text-sm">
                {/* Urdu */}
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-emerald-400 block uppercase">
                    {t('Urdu Translation')}:
                  </span>
                  <p className="font-urdu text-stone-200 leading-relaxed text-sm">
                    {language === 'roman' ? getLocalizedDuaTranslation(activeJanazaDua, 'roman') : language === 'en' ? activeJanazaDua.englishTranslation : activeJanazaDua.urduTranslation}
                  </p>
                </div>

                {/* English */}
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-stone-400 block uppercase">
                    {t('English Translation')}:
                  </span>
                  <p className="text-stone-300 leading-relaxed">
                    "{getLocalizedDuaTranslation(activeJanazaDua, language)}"
                  </p>
                </div>
              </div>

              {/* Reference & Prev/Next Nav Controls */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-3 border-t border-stone-800 text-xs">
                <div className="text-stone-400">
                  <span className="font-semibold text-amber-300">{t('Authentic Reference')}:</span>{' '}
                  {activeJanazaDua.reference}
                </div>

                <div className="flex items-center space-x-2 self-end sm:self-auto">
                  <button
                    disabled={activeJanazaStep <= 1}
                    onClick={() => setActiveJanazaStep((prev) => Math.max(1, prev - 1))}
                    className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed border border-stone-700 text-stone-200 flex items-center space-x-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{t('Previous')}</span>
                  </button>

                  <button
                    disabled={activeJanazaStep >= 4}
                    onClick={() => setActiveJanazaStep((prev) => Math.min(4, prev + 1))}
                    className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed text-stone-950 font-bold flex items-center space-x-1"
                  >
                    <span>{t('Next Takbeer')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Duas List */}
      {activePhaseTab === 'duas' && (
      <div className="space-y-5">
        {favoritesError ? (
          <p role="alert" className="rounded-2xl border border-rose-900/60 bg-rose-950/30 p-6 text-center text-sm text-rose-200">
            {favoritesError}
          </p>
        ) : selectedCategory === 'favorites' && favoritesLoading ? (
          <p className="rounded-2xl border border-stone-800 bg-stone-900 p-6 text-center text-sm text-stone-400">
            {t('Loading favorites...')}
          </p>
        ) : filteredDuas.length === 0 ? (
          <div className="bg-stone-900 border border-stone-800 rounded-2xl p-12 text-center text-stone-400 space-y-2">
            <BookOpen className="w-8 h-8 text-stone-500 mx-auto" />
            <h4 className="text-sm font-bold text-stone-300">
              {selectedCategory === 'favorites' ? t('No favorite duas yet.') : t('No Duas Found')}
            </h4>
            <p className="text-xs">
              {selectedCategory === 'favorites'
                ? t('Save a dua with the bookmark button and it will appear here.')
                : t('Try adjusting your search query or selecting another category.')}
            </p>
          </div>
        ) : (
          filteredDuas.map((dua) => {
            const isFav = isDuaFavorite(dua.id);
            const count = duaCounters[dua.id] || 0;
            const isTargetReached = count >= dua.targetCount;
            const isSpeaking = activeSpeechId === dua.id;

            return (
              <div
                key={dua.id}
                className="bg-stone-900 border border-stone-800 rounded-2xl p-6 sm:p-7 shadow-xl space-y-5 hover:border-stone-700 transition-all"
              >
                {/* Header: Title, Category, and Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-800 pb-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="text-base sm:text-lg font-bold text-white">{getLocalizedDuaTitle(dua, language)}</h3>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 font-semibold">
                        {dua.targetCount}x
                      </span>
                    </div>
                    <div className={language === 'en' ? 'text-sm text-emerald-400 mt-0.5' : 'font-urdu text-sm text-emerald-400 mt-0.5'}>{language === 'ur' ? dua.urduTitle : getLocalizedDuaTitle(dua, language)}</div>
                  </div>

                  <div className="flex items-center space-x-2 self-end sm:self-auto">
                    {/* Audio pronunciation */}
                    <button
                      onClick={() => toggleSpeech(dua)}
                      className={`p-2 rounded-xl border transition-all ${
                        isSpeaking
                          ? 'bg-emerald-600 text-white border-emerald-400 animate-pulse'
                          : 'bg-stone-950 text-stone-400 hover:text-white border-stone-800'
                      }`}
                      title={t('Audio Pronunciation')}
                    >
                      {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>

                    {/* Copy button */}
                    <button
                      onClick={() => copyToClipboard(dua)}
                      className="p-2 rounded-xl bg-stone-950 text-stone-400 hover:text-white border border-stone-800 transition-all"
                      title={t('Copy Dua & Translation')}
                    >
                      <Copy className="w-4 h-4" />
                    </button>

                    {/* Favorite toggle */}
                    <button
                      type="button"
                      disabled={favoritesLoading}
                      onClick={() => toggleFavoriteDua(dua.id)}
                      className={`p-2 rounded-xl border transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                        isFav
                          ? 'bg-rose-950/60 text-rose-400 border-rose-500/40'
                          : 'bg-stone-950 text-stone-400 hover:text-stone-200 border-stone-800'
                      }`}
                      title={isFav ? t('Remove from favorites') : t('Add to favorites')}
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Arabic Text with Harakat & Direct Audio Speaker */}
                <div className="relative group">
                  <div
                    dir="rtl"
                    className="p-6 pr-14 sm:pr-16 rounded-2xl bg-stone-950/80 border border-stone-800/80 text-center font-quran text-2xl sm:text-3xl leading-[2.6] text-amber-100 select-text shadow-inner"
                  >
                    {dua.arabicText}
                  </div>
                  <button
                    onClick={() => toggleSpeech(dua)}
                    aria-label={`${t('Listen to')} ${getLocalizedDuaTitle(dua, language)} ${t('Arabic recitation')}`}
                    className={`absolute top-3.5 right-3.5 p-2.5 rounded-xl border transition-all shadow-md ${
                      isSpeaking
                        ? 'bg-emerald-500 text-stone-950 border-emerald-400 ring-2 ring-emerald-400 animate-pulse'
                        : 'bg-stone-900/90 hover:bg-stone-850 text-emerald-400 hover:text-emerald-300 border-emerald-500/30'
                    }`}
                    title={isSpeaking ? t('Stop audio') : t('Listen to Arabic pronunciation')}
                  >
                    {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                </div>

                {/* Transliteration */}
                <div className="text-xs sm:text-sm text-stone-400 text-center italic">
                  {dua.transliteration}
                </div>

                {/* Translations */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-stone-950/50 p-4 rounded-xl border border-stone-800/60 text-xs sm:text-sm">
                  {/* Urdu Translation */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-emerald-400 block uppercase">
                      {t('Urdu Translation')}:
                    </span>
                    <p className="font-urdu text-stone-200 leading-relaxed text-sm">
                      {language === 'roman' ? getLocalizedDuaTranslation(dua, 'roman') : language === 'ur' ? dua.urduTranslation : dua.urduTranslation}
                    </p>
                  </div>

                  {/* English Translation */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-stone-400 block uppercase">
                      {t('English Translation')}:
                    </span>
                    <p className="text-stone-300 leading-relaxed">
                      "{getLocalizedDuaTranslation(dua, language)}"
                    </p>
                  </div>
                </div>

                {/* Footer: Tasbeeh Counter & Hadith Reference */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2 border-t border-stone-800 text-xs">
                  {/* Reference */}
                  <div className="text-stone-400">
                    <span className="font-semibold text-stone-300">{t('Reference')}:</span> {dua.reference}
                  </div>

                  {/* Digital Tasbeeh Counter */}
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => incrementCounter(dua)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-2 transition-all active:scale-95 shadow-md ${
                        isTargetReached
                          ? 'bg-emerald-600 text-white shadow-emerald-950/50'
                          : 'bg-stone-800 hover:bg-stone-750 text-stone-200 border border-stone-700'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        {t('Count')}: {count} / {dua.targetCount}
                      </span>
                      {isTargetReached && <span>✓ {t('Done')}</span>}
                    </button>

                    {count > 0 && (
                      <button
                        onClick={() => resetCounter(dua.id)}
                        className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-stone-200"
                        title={t('Reset counter')}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
      )}
    </div>
  );
};
