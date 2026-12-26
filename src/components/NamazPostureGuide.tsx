import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Volume2, VolumeX, Info } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { NAMAZ_POSTURES, NamazPostureId, getLocalizedText } from '../data/namazPosturesData.ts';

export const NamazPostureGuide: React.FC = () => {
  const { language, t, isRTL } = useLanguage();
  const [activeFilter, setActiveFilter] = useState<'all' | NamazPostureId>('all');
  const [activeStep, setActiveStep] = useState(0);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);

  const visiblePostures = activeFilter === 'all'
    ? NAMAZ_POSTURES
    : NAMAZ_POSTURES.filter((posture) => posture.id === activeFilter);

  const activePostures = activeFilter === 'all'
    ? visiblePostures
    : visiblePostures;
  const activePosture = activePostures[activeStep] || activePostures[0];

  const selectFilter = (filter: 'all' | NamazPostureId) => {
    setActiveFilter(filter);
    setActiveStep(0);
  };

  const speakArabic = (text: string, key: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingKey === key) {
      window.speechSynthesis.cancel();
      setSpeakingKey(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ar-SA';
    utterance.rate = 0.85;
    const voice = window.speechSynthesis.getVoices().find((item) => item.lang === 'ar-SA')
      || window.speechSynthesis.getVoices().find((item) => item.lang.startsWith('ar'));
    if (voice) utterance.voice = voice;
    utterance.onend = () => setSpeakingKey(null);
    utterance.onerror = () => setSpeakingKey(null);
    setSpeakingKey(key);
    window.speechSynthesis.speak(utterance);
  };

  const stepIndex = activePostures.findIndex((posture) => posture.id === activePosture.id);

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-5">
      <div className="rounded-2xl border border-emerald-500/30 bg-stone-900 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white">{t('Namaz ka Tariqa — Correct vs Wrong')}</h2>
            <p className="mt-1 text-xs text-stone-400">{t('Visual step-by-step posture guide')}</p>
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {([
              ['all', 'All Steps'],
              ['qiyam', 'Qiyam'],
              ['ruku', 'Ruku'],
              ['sujood', 'Sujood'],
            ] as const).map(([filter, label]) => (
              <button
                key={filter}
                onClick={() => selectFilter(filter)}
                className={`whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                  activeFilter === filter
                    ? 'border-emerald-400 bg-emerald-600 text-white'
                    : 'border-stone-700 bg-stone-950 text-stone-300 hover:border-stone-600'
                }`}
              >
                {filter === 'all'
                  ? t('All Steps')
                  : getLocalizedText(activePostures.find((posture) => posture.id === filter)?.label || NAMAZ_POSTURES.find((posture) => posture.id === filter)!.label, language)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-3xl border-2 border-amber-500/50 bg-stone-900 p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-400" />
            <h3 className="font-black text-amber-200">
              {t('Wrong / Galat Posture')}
            </h3>
          </div>
          <div className="flex min-h-56 items-center justify-center overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 p-3">
            <img
              src={activePosture.wrongImage}
              alt={`Incorrect ${activePosture.id} posture`}
              className="block h-auto w-full object-contain"
            />
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-stone-200">
            {activePosture.wrongMistakes.map((mistake, index) => (
              <li key={index} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                <span>{getLocalizedText(mistake, language)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-3xl border-2 border-emerald-500/50 bg-stone-900 p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <h3 className="font-black text-emerald-200">
              {t('Correct / Sahih Posture')}
            </h3>
          </div>
          <div className="flex min-h-56 items-center justify-center overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 p-3">
            <img
              src={activePosture.correctImage}
              alt={`Correct ${activePosture.id} posture`}
              className="block h-auto w-full object-contain"
            />
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-stone-200">
            {activePosture.correctChecklist.map((item, index) => (
              <li key={index} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{getLocalizedText(item, language)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="rounded-2xl border border-amber-500/30 bg-stone-950 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase text-amber-400">
              {t('Tasbih / Dua')}
            </p>
            <p dir="rtl" className="mt-2 text-right font-quran text-xl sm:text-2xl leading-relaxed text-amber-100">
              {activePosture.arabic}
            </p>
          </div>
          <button
            type="button"
            onClick={() => speakArabic(activePosture.arabic, activePosture.id)}
            className={`shrink-0 rounded-xl border p-3 transition-all ${
              speakingKey === activePosture.id
                ? 'border-amber-400 bg-amber-500 text-stone-950'
                : 'border-amber-500/40 bg-stone-900 text-amber-300 hover:text-amber-100'
            }`}
            title={t('Listen with browser speech synthesis')}
          >
            {speakingKey === activePosture.id ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
        <p className="mt-3 text-sm italic text-stone-300">{getLocalizedText(activePosture.transliteration, language)}</p>
        <p className={language === 'ur' || language === 'roman' ? 'mt-2 text-right text-sm font-urdu text-stone-200' : 'mt-2 text-sm text-stone-200'}>
          {getLocalizedText(activePosture.meaning, language)}
        </p>
        <p className="mt-2 text-[11px] text-stone-500">{activePosture.reference}</p>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-stone-800 bg-stone-900 p-3">
        <button
          type="button"
          disabled={stepIndex <= 0}
          onClick={() => setActiveStep((current) => Math.max(0, current - 1))}
          className="flex items-center gap-1 rounded-xl border border-stone-700 bg-stone-950 px-3 py-2 text-xs font-bold text-stone-200 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
          {t('Previous')}
        </button>
        <span className="text-xs font-bold text-stone-400">
          {stepIndex + 1} / {activePostures.length}
        </span>
        <button
          type="button"
          disabled={stepIndex >= activePostures.length - 1}
          onClick={() => setActiveStep((current) => Math.min(activePostures.length - 1, current + 1))}
          className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t('Next')}
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-stone-700 bg-stone-900/70 p-4 text-xs leading-relaxed text-stone-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
        {t('Posture scholarly note')}
      </div>
    </div>
  );
};
