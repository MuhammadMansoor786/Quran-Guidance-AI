import React, { useState, useRef, useEffect } from 'react';
import { useQuran } from '../context/QuranContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { apiFetch } from '../utils/api.ts';
import { QuranOpinionChatMessage, QuranOpinionResponse } from '../types.ts';
import { ArabicAIAvatar } from './ArabicAIAvatar.tsx';
import {
  MessageSquareQuote,
  Sparkles,
  ShieldCheck,
  BookOpen,
  Volume2,
  VolumeX,
  Mic,
  Copy,
  Check,
  Send,
  RotateCcw,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  Globe,
  Share2,
  BookmarkCheck,
  Flame
} from 'lucide-react';
import { AnswerMarkdownRenderer } from './AnswerMarkdownRenderer.tsx';

const SUGGESTED_QUERIES = [
  {
    title: 'Calculate Wealth Zakat (Gold, Cash & Debts)',
    query: 'Calculate my Zakat: I have 10 Tola gold, PKR 500,000 cash savings, and PKR 100,000 in immediate debts. Please switch to Zakat Calculator Mode and show step-by-step calculation.',
    category: 'Zakat Mode',
    lang: 'English'
  },
  {
    title: 'Calculate Ushr on Crops (فصل کا عشر)',
    query: 'Calculate Ushr on my wheat harvest: I harvested 150 Maunds of wheat with artificial tube-well irrigation. Please calculate step-by-step.',
    category: 'Ushr Mode',
    lang: 'English'
  },
  {
    title: 'Ruku (Bowing) Posture Comparison',
    query: 'Explain the physical posture of Ruku in Namaz with visual side-by-side comparison of correct (Sahi) vs incorrect (Ghalat) body alignment.',
    category: 'Namaz Postures',
    lang: 'English'
  },
  {
    title: 'Sujood (Prostration) Comparison',
    query: 'Explain the physical posture of Sujood in Namaz with visual side-by-side comparison of correct (Sahi) vs incorrect (Ghalat) body alignment.',
    category: 'Namaz Postures',
    lang: 'English'
  },
  {
    title: 'Qiyam (Standing) Comparison',
    query: 'Explain the physical posture of Qiyam in Namaz with visual side-by-side comparison of correct (Sahi) vs incorrect (Ghalat) body alignment.',
    category: 'Namaz Postures',
    lang: 'English'
  },
  {
    title: 'Patience in Hardship (Sabr)',
    query: 'What does the Quran and Tafseer Ibn Kathir say about patience (Sabr) during times of hardship and trials?',
    category: 'Spiritual',
    lang: 'English'
  },
  {
    title: 'Virtue of Ayat-ul-Kursi',
    query: 'What is the meaning, explanation, and significance of Ayat-ul-Kursi according to authentic Tafseer?',
    category: 'Quranic Knowledge',
    lang: 'English'
  },
  {
    title: 'Rights of Parents (والدین)',
    query: 'What are the rights of parents and how should Muslims treat them according to Surah Al-Isra?',
    category: 'Ethics & Family',
    lang: 'English'
  },
];

export const PhaseQuranOpinionAI: React.FC = () => {
  const { user: authUser, logout } = useAuth();
  const { t, isRTL, language } = useLanguage();
  const { startRecitationTarget, setActiveTab } = useQuran();

  const [inputQuery, setInputQuery] = useState('');
  const [preferredLang, setPreferredLang] = useState<'auto' | 'en' | 'ur' | 'ar'>('auto');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingArabicKey, setSpeakingArabicKey] = useState<string | null>(null);

  const handleSpeakArabic = (text: string, key: string) => {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (speakingArabicKey === key) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        console.warn('Error cancelling speech:', e);
      }
      setSpeakingArabicKey(null);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }

      const utterance = new SpeechSynthesisUtterance(text.trim());
      utterance.lang = 'ar-SA';
      utterance.rate = 0.85;

      try {
        const voices = window.speechSynthesis.getVoices();
        const arabicVoice =
          voices.find((v) => v.lang === 'ar-SA') ||
          voices.find((v) => v.lang.startsWith('ar') || v.lang.toLowerCase().includes('arabic'));
        if (arabicVoice) utterance.voice = arabicVoice;
      } catch (vErr) {
        console.warn('Voice lookup error:', vErr);
      }

      utterance.onstart = () => setSpeakingArabicKey(key);
      utterance.onend = () => setSpeakingArabicKey(null);
      utterance.onerror = (e) => {
        if (e.error !== 'interrupted' && e.error !== 'canceled') {
          console.warn('Speech error:', e);
        }
        setSpeakingArabicKey(null);
      };

      setSpeakingArabicKey(key);

      setTimeout(() => {
        try {
          if (window.speechSynthesis.paused) window.speechSynthesis.resume();
          window.speechSynthesis.speak(utterance);
        } catch {
          setSpeakingArabicKey(null);
        }
      }, 25);
    } catch {
      setSpeakingArabicKey(null);
    }
  };

  const [messages, setMessages] = useState<QuranOpinionChatMessage[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    let isCurrent = true;
    const loadHistory = async () => {
      setHistoryLoading(true);
      setHistoryError(null);
      try {
        const response = await apiFetch(`/history/${authUser?.id}`);
        if (response.status === 401) {
          logout(t('Your session expired. Please sign in again.'));
          return;
        }
        if (!response.ok) {
          throw new Error(`${t('Unable to load saved chat history')} (${response.status}).`);
        }
        const records = await response.json() as Array<{
          id: number;
          user_prompt: string;
          ai_response: string;
          timestamp: string;
        }>;
        if (!Array.isArray(records) || records.some((record) =>
          typeof record.id !== 'number' ||
          typeof record.user_prompt !== 'string' ||
          typeof record.ai_response !== 'string' ||
          typeof record.timestamp !== 'string'
        )) {
          throw new Error(t('The server returned an invalid chat history.'));
        }
        if (isCurrent) {
          setMessages(records.flatMap((record) => [
            {
              id: `history-user-${record.id}`,
              sender: 'user' as const,
              timestamp: record.timestamp,
              query: record.user_prompt,
            },
            {
              id: `history-assistant-${record.id}`,
              sender: 'assistant' as const,
              timestamp: record.timestamp,
              plainText: record.ai_response,
            },
          ]));
        }
      } catch (error) {
        if (isCurrent) {
          setHistoryError(error instanceof Error ? error.message : t('Unable to load saved chat history'));
        }
      } finally {
        if (isCurrent) setHistoryLoading(false);
      }
    };
    if (authUser?.id) void loadHistory();
    return () => {
      isCurrent = false;
    };
  }, [authUser?.id, logout]);

  const handleAsk = async (queryText?: string) => {
    const textToSubmit = queryText || inputQuery;
    if (!textToSubmit || !textToSubmit.trim() || isLoading || historyLoading) return;

    const query = textToSubmit.trim();
    setInputQuery('');

    const userMessage: QuranOpinionChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      query,
    };

    const loadingId = `assist-${Date.now()}`;
    const placeholderAssistant: QuranOpinionChatMessage = {
      id: loadingId,
      sender: 'assistant',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isLoading: true,
    };

    setMessages((prev) => [...prev, userMessage, placeholderAssistant]);
    setIsLoading(true);

    try {
      const res = await apiFetch('/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: query,
          user_id: authUser?.id ?? null,
          language,
        }),
      }, language);

      const json = await res.json();

      if (res.status === 401) {
        logout(t('Your session expired. Please sign in again.'));
        return;
      }

      if (res.ok && json.ai_response) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === loadingId
              ? {
                  ...msg,
                  isLoading: false,
                  plainText: json.ai_response,
                }
              : msg
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === loadingId
              ? {
                  ...msg,
                  isLoading: false,
                  rawText: json.error || t('Failed to retrieve authentic answer. Please try again.'),
                }
              : msg
          )
        );
      }
    } catch (err: any) {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === loadingId
            ? {
                ...msg,
                isLoading: false,
                rawText: t('Connection error. Please check your network and try again.'),
              }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleClearHistory = () => {
    if (confirm(t('Clear conversation confirm'))) {
      setMessages([]);
    }
  };

  const handlePracticeAyah = (surahNumber: number, ayahNumberStr: string) => {
    // parse first ayah number if range like 155-156
    const parsedAyah = parseInt(ayahNumberStr.split('-')[0], 10) || 1;
    startRecitationTarget(surahNumber, parsedAyah, parsedAyah);
  };

  const handleListenAyah = (surahNumber: number) => {
    setActiveTab('listen');
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 max-w-5xl mx-auto">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950/80 via-stone-900 to-stone-950 border border-emerald-500/30 p-6 sm:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold tracking-wide uppercase">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{t('Strict Zero-Hallucination Standard')}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex flex-wrap items-center gap-3">
              <ArabicAIAvatar className="w-10 h-10 sm:w-12 sm:h-12" />
              <span>{t('Quran Guidance AI')}</span>
              <span dir="rtl" lang="ar" className="text-sm font-normal text-stone-400 font-arabic hidden sm:inline">
                (قرآنی رہنمائی و تفاسیر)
              </span>
            </h1>

            <p className="text-stone-300 text-sm leading-relaxed">
              {t('Quran Guidance AI subtitle')}
            </p>

            <div className="pt-1 text-xs text-stone-400 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="flex items-center gap-1.5 text-emerald-400/90">
                <Check className="w-3.5 h-3.5 shrink-0" /> {t('No Speculation or Invented Rulings')}
              </span>
              <span className="flex items-center gap-1.5 text-emerald-400/90">
                <Check className="w-3.5 h-3.5 shrink-0" /> {t('Exact Ayah & Tafseer Citations')}
              </span>
              <span className="flex items-center gap-1.5 text-amber-300/90">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {t('Not a Mufti (No Personal Fatwas)')}
              </span>
            </div>
          </div>

          <div className={`flex md:flex-col items-center md:items-end justify-between gap-3 border-t md:border-t-0 ${isRTL ? 'md:border-r md:pr-6' : 'md:border-l md:pl-6'} border-stone-800/80 pt-4 md:pt-0`}>
            <div className={isRTL ? 'text-left' : 'text-right'}>
              <div className="text-xs text-stone-400">{t('Primary Tafseer Source')}</div>
              <div className="text-sm font-bold text-emerald-300 font-serif">
                <span dir="rtl" lang="ar">تفسير ابن كثير</span> <span dir="ltr">(Tafseer Ibn Kathir)</span>
              </div>
            </div>

            <button
              onClick={handleClearHistory}
              className="px-3 py-1.5 rounded-xl bg-stone-800/80 hover:bg-stone-700/80 text-stone-400 hover:text-stone-200 border border-stone-700/60 text-xs flex items-center space-x-1.5 transition-colors"
              title={t('Reset conversation')}
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>{t('Reset Chat')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Suggested Quick Exploration Pills */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-stone-400 px-1">
          <span className="font-semibold uppercase tracking-wider flex items-center gap-1.5 text-stone-300">
            <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            {t('Explore Authentic Quranic Topics')}
          </span>
          <span className="hidden sm:inline text-stone-500">{t('Click any prompt to ask immediately')}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {SUGGESTED_QUERIES.map((item, idx) => (
            <button
              key={idx}
              onClick={() => handleAsk(item.query)}
              disabled={isLoading || historyLoading}
              className={`${isRTL ? 'text-right' : 'text-left'} p-3 rounded-2xl bg-stone-900/90 hover:bg-stone-850 border border-stone-800 hover:border-emerald-500/50 transition-all duration-200 group relative flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between w-full mb-1">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                  item.lang === 'Urdu' ? 'bg-amber-950/60 text-amber-300 border border-amber-800/40' : 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/40'
                }`}>
                  {t(item.category)}
                </span>
                <ArrowRight className={`w-3.5 h-3.5 text-stone-500 group-hover:text-emerald-400 transition-transform ${isRTL ? 'rotate-180 group-hover:-translate-x-0.5' : 'group-hover:translate-x-0.5'}`} />
              </div>
              <div className={`text-xs font-medium text-stone-200 group-hover:text-white line-clamp-2 ${item.lang === 'Urdu' ? 'font-urdu' : ''}`}>
                {t(item.title)}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages Log */}
      <div className="space-y-6 min-h-[350px]">
        {historyLoading && (
          <div className="py-12 text-center text-sm text-stone-400">{t('Loading chat history...')}</div>
        )}
        {historyError && (
          <p role="alert" className="rounded-xl border border-rose-900/60 bg-rose-950/30 p-4 text-sm text-rose-200">
            {historyError}
          </p>
        )}
        {!historyLoading && !historyError && messages.length === 0 && (
          <div className="rounded-2xl border border-stone-800 bg-stone-900/70 p-10 text-center">
            <p className="text-sm font-semibold text-stone-200">{t('No chat messages yet.')}</p>
            <p className="mt-2 text-xs text-stone-400">{t('Start a conversation by asking your first question.')}</p>
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className="space-y-3">
            {/* User message */}
            {msg.sender === 'user' && (
              <div className="flex justify-end">
                <div className="max-w-2xl bg-emerald-600 text-white rounded-3xl rounded-tr-sm px-5 py-3.5 shadow-lg shadow-emerald-950/30">
                  <p dir="auto" className="text-sm leading-relaxed whitespace-pre-wrap break-words">{msg.query}</p>
                  <div dir="ltr" className="text-[10px] text-emerald-200/80 text-right mt-1.5 font-mono">
                    {msg.timestamp}
                  </div>
                </div>
              </div>
            )}

            {/* Assistant message */}
            {msg.sender === 'assistant' && (
              <div className="flex justify-start">
                <div className="max-w-3xl w-full bg-stone-900 border border-stone-800 rounded-3xl rounded-tl-sm p-5 sm:p-6 shadow-xl space-y-5">
                  {/* Assistant header */}
                  <div className="flex items-center justify-between border-b border-stone-800/80 pb-3">
                    <div className="flex items-center space-x-2.5">
                      <ArabicAIAvatar className="w-8 h-8" />
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-2">
                          {t('Quran Guidance AI')}
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/30">
                            {t('Verified Source')}
                          </span>
                        </div>
                        <div dir="ltr" className="text-[10px] text-stone-400 font-mono">{msg.timestamp}</div>
                      </div>
                    </div>

                    {msg.data && (
                      <button
                        onClick={() => handleCopy(msg.id, `${msg.data?.directAnswer}\n\nReferences:\n${msg.data?.verses.map(v => `${v.surahName} [${v.surahNumber}:${v.ayahNumber}] - ${v.translation}`).join('\n')}\n\nTafseer: ${msg.data?.tafseerReference.sourceName} - ${msg.data?.tafseerReference.explanation}`)}
                        className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white text-xs flex items-center space-x-1.5 transition-colors border border-stone-700/50"
                        title={t('Copy answer and references')}
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span className="text-emerald-400">{t('Copied')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{t('Copy')}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Loading state */}
                  {msg.isLoading && (
                    <div className="py-8 flex flex-col items-center justify-center space-y-3 text-stone-400">
                      <div className="w-7 h-7 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                      <div className="text-xs font-medium animate-pulse">
                        {t('Consulting Holy Quran & Tafseer Ibn Kathir...')}
                      </div>
                    </div>
                  )}

                  {/* Raw text error or offline notice */}
                  {msg.rawText && (
                    <div dir="auto" className="p-4 rounded-2xl bg-amber-950/30 border border-amber-800/40 text-amber-200 text-sm">
                      {msg.rawText}
                    </div>
                  )}
                  {msg.plainText && (
                    <div dir="auto" className="text-sm leading-relaxed text-stone-200">
                      <AnswerMarkdownRenderer content={msg.plainText} />
                    </div>
                  )}

                  {/* Structured response */}
                  {msg.data && (
                    <div className="space-y-5">
                      {/* Direct Answer with Markdown & Posture Visual Table Rendering */}
                      <AnswerMarkdownRenderer content={msg.data.directAnswer} />

                      {/* Quranic Verses Block */}
                      {msg.data.verses && msg.data.verses.length > 0 && (
                        <div className="space-y-3 pt-2">
                          <div className="flex items-center space-x-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                            <BookOpen className="w-4 h-4 shrink-0" />
                            <span>{t('Quranic Reference Verses')} <span dir="ltr">({msg.data.verses.length})</span></span>
                          </div>

                          {msg.data.verses.map((verse, vIdx) => (
                            <div
                              key={vIdx}
                              className="rounded-2xl bg-stone-950/80 border border-emerald-900/30 p-4 sm:p-5 space-y-3 relative overflow-hidden"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-800/80 pb-2">
                                <div className="flex items-center space-x-2">
                                  <span dir="ltr" className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold">
                                    {t('Surah')} {verse.surahName} [{verse.surahNumber}:{verse.ayahNumber}]
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    onClick={() => handlePracticeAyah(verse.surahNumber, verse.ayahNumber)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-500/30 text-xs flex items-center space-x-1.5 transition-colors"
                                    title={t('Practice reciting this Ayah')}
                                  >
                                    <Mic className="w-3.5 h-3.5 shrink-0" />
                                    <span>{t('Recite')}</span>
                                  </button>
                                  <button
                                    onClick={() => handleSpeakArabic(verse.arabicText, `verse-${msg.id}-${vIdx}`)}
                                    className={`px-2.5 py-1 rounded-lg border text-xs flex items-center space-x-1.5 transition-colors ${
                                      speakingArabicKey === `verse-${msg.id}-${vIdx}`
                                        ? 'bg-emerald-600 text-white border-emerald-400 animate-pulse'
                                        : 'bg-stone-800 hover:bg-stone-750 text-emerald-300 border-stone-700'
                                    }`}
                                    title={speakingArabicKey === `verse-${msg.id}-${vIdx}` ? t('Stop audio') : t('Listen to Arabic recitation')}
                                  >
                                    {speakingArabicKey === `verse-${msg.id}-${vIdx}` ? (
                                      <VolumeX className="w-3.5 h-3.5 shrink-0" />
                                    ) : (
                                      <Volume2 className="w-3.5 h-3.5 shrink-0" />
                                    )}
                                    <span>{speakingArabicKey === `verse-${msg.id}-${vIdx}` ? t('Stop audio') : t('Pronounce')}</span>
                                  </button>
                                  <button
                                    onClick={() => handleListenAyah(verse.surahNumber)}
                                    className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs flex items-center space-x-1.5 transition-colors"
                                    title={t('Listen to this full Surah')}
                                  >
                                    <Volume2 className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                                    <span>{t('Full Surah')}</span>
                                  </button>
                                </div>
                              </div>

                              {/* Arabic Text */}
                              <div
                                dir="rtl"
                                lang="ar"
                                className="text-xl sm:text-2xl font-quran text-right text-emerald-100 leading-loose py-2 select-text"
                              >
                                {verse.arabicText}
                              </div>

                              {/* Translation */}
                              <div dir="auto" className="text-xs sm:text-sm text-stone-300 italic bg-stone-900/60 rounded-xl p-3 border border-stone-800/60 leading-relaxed">
                                "{verse.translation}"
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Tafseer Reference Block */}
                      {msg.data.tafseerReference && (
                        <div className="rounded-2xl bg-stone-950/60 border border-stone-800 p-4 sm:p-5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5 shrink-0" />
                              {t('Tafseer Citation:')} <span dir="auto">{msg.data.tafseerReference.sourceName}</span>
                            </span>
                            {msg.data.tafseerReference.specificContext && (
                              <span dir="auto" className="text-[11px] text-stone-400 bg-stone-800/80 px-2 py-0.5 rounded">
                                {msg.data.tafseerReference.specificContext}
                              </span>
                            )}
                          </div>

                          <p dir="auto" className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                            {msg.data.tafseerReference.explanation}
                          </p>
                        </div>
                      )}

                      {/* Follow-up Question Suggestions */}
                      {msg.data.suggestedFollowUps && msg.data.suggestedFollowUps.length > 0 && (
                        <div className="pt-2 border-t border-stone-800/80 space-y-2">
                          <div className="text-xs text-stone-400 font-medium">{t('Related Authentic Inquiries:')}</div>
                          <div className="flex flex-wrap gap-2">
                            {msg.data.suggestedFollowUps.map((followUp, fIdx) => (
                              <button
                                key={fIdx}
                                onClick={() => handleAsk(followUp)}
                                disabled={isLoading}
                                className={`text-xs px-3 py-1.5 rounded-xl bg-stone-800/80 hover:bg-stone-750 text-stone-300 hover:text-white border border-stone-700/60 transition-colors ${isRTL ? 'text-right' : 'text-left'} flex items-center gap-1.5`}
                              >
                                <span dir="auto">{followUp}</span>
                                <ArrowRight className={`w-3 h-3 text-stone-500 shrink-0 ${isRTL ? 'rotate-180' : ''}`} />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Scholar & Fatwa Disclaimer */}
                      {msg.data.disclaimer && (
                        <div className="text-[11px] text-stone-500 bg-stone-950/40 rounded-xl p-2.5 border border-stone-800/50 flex items-start gap-2">
                          <AlertCircle className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                          <span>{t('AI disclaimer notice')}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        <div ref={chatBottomRef} />
      </div>

      {/* Sticky Question Input Form */}
      <div className="sticky bottom-4 z-30 pt-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk();
          }}
          className="bg-stone-900/95 backdrop-blur-md border border-stone-700/80 rounded-2xl p-2.5 sm:p-3 shadow-2xl space-y-2"
        >
          <div className="flex items-center justify-between px-2 text-xs text-stone-400">
            <span className="flex items-center gap-1.5 font-medium text-stone-300">
              <MessageSquareQuote className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              {t('Ask Quran Guidance AI')}
            </span>

            {/* Language preference selector */}
            <div className="flex items-center space-x-1.5">
              <Globe className="w-3.5 h-3.5 text-stone-400 shrink-0" />
              <span className="text-[11px] text-stone-400">{t('Language:')}</span>
              <select
                value={preferredLang}
                onChange={(e) => setPreferredLang(e.target.value as any)}
                className="bg-stone-800 border border-stone-700 text-stone-200 text-xs rounded-lg px-2 py-0.5 focus:outline-none focus:border-emerald-500"
              >
                <option value="auto">{t('Auto-Detect')}</option>
                <option value="en">{t('English')}</option>
                <option value="ur">{t('Urdu Option Label')}</option>
                <option value="ar">{t('Arabic Option Label')}</option>
              </select>
            </div>
          </div>

          <div className="flex items-end gap-2">
            <textarea
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleAsk();
                }
              }}
              placeholder={t('Quran question input placeholder')}
              rows={2}
              className="flex-1 bg-stone-950 border border-stone-800 focus:border-emerald-500 text-stone-100 placeholder-stone-500 text-xs sm:text-sm rounded-xl p-3 resize-none focus:outline-none transition-colors"
            />

            <button
              type="submit"
              disabled={isLoading || historyLoading || !inputQuery.trim()}
              className="h-11 sm:h-12 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs sm:text-sm flex items-center justify-center space-x-2 transition-all shadow-lg shadow-emerald-950/40"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">{t('Ask')}</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-2 text-[11px] text-stone-500">
            <span>{t('Press Enter to submit, Shift+Enter for newline')}</span>
            <span>{t('Zero Hallucination Guaranteed')}</span>
          </div>
        </form>
      </div>
    </div>
  );
};
