import React, { useState, useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { ApiError, apiFetch, apiPost } from '../utils/api.ts';
import {
  Scale,
  DollarSign,
  Users,
  BookOpen,
  Calculator,
  HelpCircle,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  Info,
  ChevronDown,
  ChevronUp,
  FileText,
  UserCheck,
  Send,
  Loader2,
  AlertTriangle
} from 'lucide-react';
import {
  calculateIslamicInheritance,
  HeirInput,
  checkMissingInheritanceDetails,
  MISSING_INFO_PROMPT_URDU,
  QURANIC_INHERITANCE_VERSES
} from '../utils/inheritanceCalculator.ts';

const PRESET_SCENARIOS = [
  {
    name: 'Common Family: Wife, 2 Sons, 3 Daughters, Mother',
    urdu: 'عام خاندانی مثال: بیوی، 2 بیٹے، 3 بیٹیاں، والدہ',
    estate: 12000000,
    funeral: 200000,
    debt: 1800000,
    gender: 'male' as const,
    wives: 1,
    sons: 2,
    daughters: 3,
    father: false,
    mother: true,
  },
  {
    name: 'Deceased Mother: Husband, 1 Son, 1 Daughter',
    urdu: 'مرحومہ والدہ: شوہر، 1 بیٹا، 1 بیٹی',
    estate: 6000000,
    funeral: 150000,
    debt: 350000,
    gender: 'female' as const,
    husband: true,
    sons: 1,
    daughters: 1,
    father: false,
    mother: false,
  },
  {
    name: 'Deceased Father: Wife, 2 Daughters, Father (Asaba)',
    urdu: 'مرحوم والد: بیوی، 2 بیٹیاں، دادا/والد (بطور عصبہ)',
    estate: 8000000,
    funeral: 200000,
    debt: 600000,
    gender: 'male' as const,
    wives: 1,
    sons: 0,
    daughters: 2,
    father: true,
    mother: false,
  },
  {
    name: 'Full Family: Wife, 1 Son, Father, Mother',
    urdu: 'مکمل خاندان: بیوی، 1 بیٹا، والد اور والدہ',
    estate: 15000000,
    funeral: 300000,
    debt: 1700000,
    gender: 'male' as const,
    wives: 1,
    sons: 1,
    daughters: 0,
    father: true,
    mother: true,
  },
];

interface WirasatApiResult {
  net_estate: number;
  heirs: Array<{
    heir_group: string;
    count: number;
    share_fraction: string;
    percentage: number;
    amount_per_person: number;
    total_amount: number;
    share_type: string;
  }>;
  total_distributed: number;
  undistributed_amount: number;
  awl_applied: boolean;
  radd_applied: boolean;
}

const parseNonNegativeAmount = (raw: string): number => {
  const cleaned = raw.replace(/,/g, '').trim();
  if (!cleaned || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(cleaned)) return 0;
  const value = Number(cleaned);
  return Number.isFinite(value) && value >= 0 ? value : 0;
};

const parseNonNegativeInteger = (raw: string, max?: number): number => {
  const cleaned = raw.trim();
  if (!/^\d+$/.test(cleaned)) return 0;
  const value = Number.parseInt(cleaned, 10);
  if (!Number.isSafeInteger(value) || value < 0) return 0;
  return max === undefined ? value : Math.min(value, max);
};

const getLocalizedHeirName = (heirId: string, relationEnglish: string, language: 'en' | 'ur' | 'roman'): string => {
  const names: Record<'en' | 'ur' | 'roman', Record<string, string>> = {
    en: { wife: 'Wife', wives: 'Wives', husband: 'Husband', mother: 'Mother', father: 'Father', sons: 'Sons', daughters: 'Daughters' },
    ur: { wife: 'بیوی', wives: 'بیویاں', husband: 'شوہر', mother: 'والدہ', father: 'والد', sons: 'بیٹے', daughters: 'بیٹیاں' },
    roman: { wife: 'Biwi', wives: 'Biwiyaan', husband: 'Shohar', mother: 'Walida', father: 'Walid', sons: 'Betay', daughters: 'Betiyan' },
  };
  return names[language][heirId] || relationEnglish;
};

export const Phase8InheritanceCalculator: React.FC = () => {
  const { logout } = useAuth();
  const { t, isRTL, language } = useLanguage();
  const [activeSubTab, setActiveSubTab] = useState<'form' | 'ai'>('form');
  const [currency, setCurrency] = useState('PKR');

  // Form State
  const [deceasedGender, setDeceasedGender] = useState<'male' | 'female'>('male');
  const [totalEstate, setTotalEstate] = useState<number>(10000000);
  const [funeralExpenses, setFuneralExpenses] = useState<number>(200000);
  const [debtAmount, setDebtAmount] = useState<number>(800000);
  const [wasiyyatAmount, setWasiyyatAmount] = useState<number>(0);
  const [wivesCount, setWivesCount] = useState<number>(1);
  const [husbandAlive, setHusbandAlive] = useState<boolean>(true);
  const [sonsCount, setSonsCount] = useState<number>(2);
  const [daughtersCount, setDaughtersCount] = useState<number>(2);
  const [fatherAlive, setFatherAlive] = useState<boolean>(false);
  const [motherAlive, setMotherAlive] = useState<boolean>(true);
  const [fullBrothersCount, setFullBrothersCount] = useState<number>(0);
  const [fullSistersCount, setFullSistersCount] = useState<number>(0);

  const [copied, setCopied] = useState(false);
  const [showTafseer, setShowTafseer] = useState(false);
  const [wirasatLoading, setWirasatLoading] = useState(false);
  const [wirasatError, setWirasatError] = useState<string | null>(null);
  const [savedWirasatResult, setSavedWirasatResult] = useState<{ signature: string; data: WirasatApiResult } | null>(null);

  // AI Assistant State
  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<{
    directAnswer: string;
    hasSufficientInfo: boolean;
    missingInfoPrompt?: string;
    verses?: any[];
    tafseerReference?: any;
  } | null>(null);

  // Calculate Shariah inheritance from form values
  const calculation = useMemo(() => {
    const input: HeirInput = {
      deceasedGender,
      totalEstate,
      funeralExpenses,
      debtAmount,
      wasiyyatAmount,
      wivesCount: deceasedGender === 'male' ? wivesCount : 0,
      husbandAlive: deceasedGender === 'female' ? husbandAlive : false,
      sonsCount,
      daughtersCount,
      fatherAlive,
      motherAlive,
      currency,
    };
    return calculateIslamicInheritance(input);
  }, [
    deceasedGender,
    totalEstate,
    funeralExpenses,
    debtAmount,
    wasiyyatAmount,
    wivesCount,
    husbandAlive,
    sonsCount,
    daughtersCount,
    fatherAlive,
    motherAlive,
    currency,
  ]);
  const wirasatPayload = {
    net_estate: calculation.netDistributableEstate,
    husband: deceasedGender === 'female' && husbandAlive ? 1 : 0,
    wives: deceasedGender === 'male' ? wivesCount : 0,
    sons: sonsCount,
    daughters: daughtersCount,
    father: fatherAlive ? 1 : 0,
    mother: motherAlive ? 1 : 0,
    full_brothers: fullBrothersCount,
    full_sisters: fullSistersCount,
  };
  const wirasatSignature = `${currency}:${JSON.stringify(wirasatPayload)}`;
  const wirasatResult = savedWirasatResult?.signature === wirasatSignature
    ? savedWirasatResult.data
    : null;

  const handleCalculateWirasat = async () => {
    const heirCounts = [
      wirasatPayload.husband,
      wirasatPayload.wives,
      wirasatPayload.sons,
      wirasatPayload.daughters,
      wirasatPayload.father,
      wirasatPayload.mother,
      wirasatPayload.full_brothers,
      wirasatPayload.full_sisters,
    ];
    if (
      !Number.isFinite(wirasatPayload.net_estate) ||
      wirasatPayload.net_estate < 0 ||
      heirCounts.some((count) => !Number.isInteger(count) || count < 0)
    ) {
      setWirasatError(t('Enter a valid net estate and non-negative whole-number heir counts.'));
      return;
    }

    setWirasatLoading(true);
    setWirasatError(null);
    try {
      const data = await apiPost<WirasatApiResult>('/api/wirasat', wirasatPayload);
      setSavedWirasatResult({ signature: wirasatSignature, data });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        logout('Your session expired. Please sign in again.');
        return;
      }
      setWirasatError(error instanceof Error ? error.message : 'Unable to calculate inheritance shares.');
    } finally {
      setWirasatLoading(false);
    }
  };

  const loadScenario = (sc: typeof PRESET_SCENARIOS[0]) => {
    setDeceasedGender(sc.gender);
    setTotalEstate(sc.estate);
    setFuneralExpenses(sc.funeral);
    setDebtAmount(sc.debt);
    setWasiyyatAmount(0);
    if (sc.gender === 'male') {
      setWivesCount(sc.wives);
    } else {
      setHusbandAlive(Boolean((sc as any).husband));
    }
    setSonsCount(sc.sons);
    setDaughtersCount(sc.daughters);
    setFatherAlive(sc.father);
    setMotherAlive(sc.mother);
  };

  const handleCopySummary = () => {
    if (wirasatResult) {
      const serverLines = [
        'ISLAMIC INHERITANCE (WIRASAT) DISTRIBUTION',
        `Net estate: ${currency} ${wirasatResult.net_estate.toLocaleString()}`,
        ...wirasatResult.heirs.map(
          (heir) =>
            `${heir.heir_group}: ${heir.share_fraction} (${heir.percentage.toFixed(2)}%) = ${currency} ${heir.total_amount.toLocaleString()} (per person: ${currency} ${heir.amount_per_person.toLocaleString()}) [${heir.share_type}]`
        ),
        `Total distributed: ${currency} ${wirasatResult.total_distributed.toLocaleString()}`,
        `Undistributed: ${currency} ${wirasatResult.undistributed_amount.toLocaleString()}`,
      ];
      navigator.clipboard.writeText(serverLines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      return;
    }
    if (!calculation.heirs.length) return;
    const lines = [
      `🕋 ISLAMIC INHERITANCE (WIRASAT) BREAKDOWN`,
      `According to the Holy Quran (Surah An-Nisa 4:11-12)`,
      `---------------------------------------------`,
      `Total Gross Estate: ${calculation.currency} ${calculation.grossEstate.toLocaleString()}`,
      `Funeral Expenses (Kafan Dafan): - ${calculation.currency} ${calculation.funeralExpenses.toLocaleString()}`,
      `Debts (Qarz): - ${calculation.currency} ${calculation.debts.toLocaleString()}`,
      `Valid Wasiyyat: - ${calculation.currency} ${calculation.wasiyyat.toLocaleString()}`,
      `Net Distributable Estate (خالص ترکہ): ${calculation.currency} ${calculation.netDistributableEstate.toLocaleString()}`,
      `---------------------------------------------`,
      `DISTRIBUTION AMONG HEIRS:`,
      ...calculation.heirs.map(
        h =>
          `• ${h.relationEnglish} (${h.relationUrdu}): ${h.shareFraction} (${h.percentage.toFixed(2)}%) = ${calculation.currency} ${Math.round(h.totalAmount).toLocaleString()} (Per Person: ${calculation.currency} ${Math.round(h.amountPerPerson).toLocaleString()})`
      ),
      `---------------------------------------------`,
      `Total Reconciled: ${calculation.totalDistributedPercentage.toFixed(2)}%`,
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleAskAI = async (queryText?: string) => {
    const textToAsk = queryText || aiQuery;
    if (!textToAsk.trim()) return;

    setAiLoading(true);
    setAiResponse(null);

    // First, client-side check if essential details are missing
    const missingCheck = checkMissingInheritanceDetails(textToAsk);
    if (missingCheck.isInheritanceQuery && missingCheck.isMissingDetails) {
      setTimeout(() => {
        setAiResponse({
          hasSufficientInfo: false,
          missingInfoPrompt: MISSING_INFO_PROMPT_URDU,
          directAnswer: `⚠️ **معلومات نامکمل ہیں (Incomplete Details)**\n\n${MISSING_INFO_PROMPT_URDU}\n\n*English Translation:* ${'Who are the surviving heirs of the deceased? (For example: Parents, Husband/Wife, and how many Sons/Daughters?). And what is the total property or cash amount?'}`,
          verses: [
            {
              surahName: 'An-Nisa',
              surahNumber: 4,
              ayahNumber: '11-12',
              arabicText: 'يُوصِيكُمُ اللَّهُ فِي أَوْلَادِكُمْ ۖ لِلذَّكَرِ مِثْلُ حَظِّ الْأُنثَيَيْنِ...',
              translation: 'Allah instructs you concerning your inheritance: for the male, what is equal to the share of two females...',
            },
          ],
          tafseerReference: {
            sourceName: 'Tafseer Ibn Kathir',
            explanation: 'In Islamic Shariah, inheritance distribution requires exact knowledge of all living first-degree heirs (Zawil-Furoodh and Asaba) and the total net estate after funeral costs and debts.',
          },
        });
        setAiLoading(false);
      }, 350);
      return;
    }

    try {
      const res = await apiFetch(
        '/api/quran-opinion',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: textToAsk, language }),
        },
        language
      );
      const data = await res.json();
      if (data?.data) {
        setAiResponse(data.data);
      } else {
        throw new Error('Invalid response structure');
      }
    } catch (err: any) {
      // Local fallback calculation if server request fails
      setAiResponse({
        hasSufficientInfo: true,
        directAnswer: `### 🕋 Islamic Inheritance (Wirasat) Distribution\n\nAccording to Surah An-Nisa (4:11-12):\n\n1. **Funeral & Debt Deductions:** All funeral expenses (Kafan Dafan) and outstanding debts (Qarz) must be cleared first before any distribution.\n2. **Spouse Share:** Wife receives 1/8 (if children exist) or 1/4 (if no children). Husband receives 1/4 (if children exist) or 1/2 (if no children).\n3. **Parents' Share:** Father and Mother each receive 1/6 when children exist.\n4. **Children's Residue (Asaba):** After fixed Qur'anic shares, remaining estate is divided among children where each son receives double the share of a daughter (2:1 ratio).`,
        verses: [
          {
            surahName: 'An-Nisa',
            surahNumber: 4,
            ayahNumber: '11',
            arabicText: 'يُوصِيكُمُ اللَّهُ فِي أَوْلَادِكُمْ ۖ لِلذَّكَرِ مِثْلُ حَظِّ الْأُنثَيَيْنِ',
            translation: 'Allah instructs you concerning your children: for the male, what is equal to the share of two females.',
          },
        ],
        tafseerReference: {
          sourceName: 'Tafseer Ibn Kathir',
          explanation: 'Surah An-Nisa Ayat 11-12 establish the divine, immutable shares of inheritance decreed by Allah Almighty.',
        },
      });
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6">
      {/* Top Hero Banner */}
      <div className="bg-gradient-to-r from-stone-900 via-stone-900 to-amber-950/40 border border-stone-800 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-12 -mt-12 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold tracking-wide">
              <Scale className="w-3.5 h-3.5" />
              <span>{t('Phase 8 • Wirasat & Taraka')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {t('Islamic Inheritance Calculator')}
            </h1>
            <p className="text-stone-300 text-sm leading-relaxed">
              Step-by-step Shariah estate calculation strictly adhering to the Holy Quran (Surah An-Nisa 4:11–12) and authentic Sunnah.
              Calculates funeral costs &amp; debt deductions, fixed Qur'anic shares (Zawil-Furoodh), and residuary distribution (Asaba, 2:1 son:daughter ratio).
            </p>
            <p className="text-stone-400 text-xs font-urdu">
              تقسیمِ ترکہ و وراثت بطریقِ شرعی بمطابق سورۃ النساء آیات ۱۱ و ۱۲ — کفن دفن، قرض کی ادائیگی، اصحاب الفروض اور عصبہ کے قطعی حصص۔
            </p>
          </div>

          {/* Sub-tab Switcher */}
          <div className="flex bg-stone-950/80 p-1.5 rounded-2xl border border-stone-800 self-start md:self-center">
            <button
              onClick={() => setActiveSubTab('form')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeSubTab === 'form'
                  ? 'bg-amber-600 text-white shadow-lg shadow-amber-950/50'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <Calculator className="w-4 h-4" />
              <span>{t('Interactive Form')}</span>
            </button>
            <button
              onClick={() => setActiveSubTab('ai')}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                activeSubTab === 'ai'
                  ? 'bg-amber-600 text-white shadow-lg shadow-amber-950/50'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>{t('AI Inheritance Assistant')}</span>
            </button>
          </div>
        </div>
      </div>

      {activeSubTab === 'form' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Form Inputs & Presets (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Quick Presets */}
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 shadow-lg">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  {t('Quick Scenario Presets')}
                </span>
                <span className="text-[11px] text-stone-500">Tap to load</span>
              </div>
              <div className="space-y-2">
                {PRESET_SCENARIOS.map((sc, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => loadScenario(sc)}
                    className="w-full text-left p-2.5 rounded-xl bg-stone-950/60 hover:bg-stone-800/80 border border-stone-800/80 hover:border-amber-500/40 transition-all text-xs group"
                  >
                    <div className="font-semibold text-stone-200 group-hover:text-amber-300">
                      {sc.name}
                    </div>
                    <div className="text-[11px] text-stone-400 font-urdu mt-0.5">
                      {sc.urdu}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Estate Details Card */}
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 shadow-lg space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-amber-400" />
                  {t('Estate & Initial Deductions')}
                </h3>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="bg-stone-950 border border-stone-700 text-amber-400 rounded-lg text-xs font-semibold px-2 py-1 focus:outline-none"
                >
                  <option value="PKR">PKR (Rs)</option>
                  <option value="USD">USD ($)</option>
                  <option value="SAR">SAR (ر.س)</option>
                  <option value="AED">AED (د.إ)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="CAD">CAD ($)</option>
                  <option value="INR">INR (₹)</option>
                </select>
              </div>

              {/* Total Estate */}
              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">
                  {t('Total Gross Estate')}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={totalEstate}
                    onChange={(e) => setTotalEstate(parseNonNegativeAmount(e.target.value))}
                    onWheel={(e) => e.currentTarget.blur()}
                    dir="ltr"
                    className="amount-input w-full pl-3 pr-16 py-2.5 bg-stone-950 border border-stone-700 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500 font-mono"
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-stone-500 font-bold">
                    {currency}
                  </span>
                </div>
              </div>

              {/* Funeral Expenses */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-stone-300">1. Funeral Expenses (تجہیز و تکفین / Kafan Dafan)</span>
                  <span className="text-stone-400">Deducted 1st</span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={funeralExpenses}
                    onChange={(e) => setFuneralExpenses(parseNonNegativeAmount(e.target.value))}
                    onWheel={(e) => e.currentTarget.blur()}
                    dir="ltr"
                    className="amount-input w-full pl-3 pr-16 py-2 bg-stone-950 border border-stone-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500 font-mono"
                  />
                  <span className="absolute right-3 top-2 text-xs text-stone-500">{currency}</span>
                </div>
              </div>

              {/* Outstanding Debts */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-stone-300">2. Outstanding Debts &amp; Liabilities (قرض کی ادائیگی / Qarz)</span>
                  <span className="text-stone-400">Deducted 2nd</span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={debtAmount}
                    onChange={(e) => setDebtAmount(parseNonNegativeAmount(e.target.value))}
                    onWheel={(e) => e.currentTarget.blur()}
                    dir="ltr"
                    className="amount-input w-full pl-3 pr-16 py-2 bg-stone-950 border border-stone-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500 font-mono"
                  />
                  <span className="absolute right-3 top-2 text-xs text-stone-500">{currency}</span>
                </div>
              </div>

              {/* Wasiyyat */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-stone-300">3. Valid Non-Heir Bequest (وصیت / Wasiyyat)</span>
                  <span className="text-stone-500 text-[11px]">Max 1/3 allowed</span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={wasiyyatAmount}
                    onChange={(e) => setWasiyyatAmount(parseNonNegativeAmount(e.target.value))}
                    onWheel={(e) => e.currentTarget.blur()}
                    dir="ltr"
                    className="amount-input w-full pl-3 pr-16 py-2 bg-stone-950 border border-stone-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500 font-mono"
                  />
                  <span className="absolute right-3 top-2 text-xs text-stone-500">{currency}</span>
                </div>
              </div>

              {/* Net Distributable Estate Display */}
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-amber-300">
                    Net Distributable Estate (خالص ترکہ)
                  </div>
                  <div className="text-[11px] text-stone-400">
                    Estate remaining for heirs after deductions
                  </div>
                </div>
                <div className="text-base font-bold text-amber-400 font-mono">
                  {currency} {calculation.netDistributableEstate.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Heirs Configuration Card */}
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 shadow-lg space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-400" />
                  Deceased &amp; Surviving Heirs (ورثاء کی تفصیل)
                </h3>
              </div>

              {/* Deceased Gender */}
              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1.5">
                  Gender of Deceased (مرحوم / مرحومہ)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeceasedGender('male')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                      deceasedGender === 'male'
                        ? 'bg-amber-600 border-amber-400 text-white'
                        : 'bg-stone-950 border-stone-800 text-stone-300 hover:bg-stone-800'
                    }`}
                  >
                    Male (Marhoom Husband/Father)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeceasedGender('female')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                      deceasedGender === 'female'
                        ? 'bg-amber-600 border-amber-400 text-white'
                        : 'bg-stone-950 border-stone-800 text-stone-300 hover:bg-stone-800'
                    }`}
                  >
                    Female (Marhooma Wife/Mother)
                  </button>
                </div>
              </div>

              {/* Surviving Spouse */}
              {deceasedGender === 'male' ? (
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Surviving Wives (بیوی / ازواج)
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[0, 1, 2, 3, 4].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setWivesCount(num)}
                        className={`py-1.5 rounded-lg text-xs font-bold border transition-all ${
                          wivesCount === num
                            ? 'bg-emerald-600 text-white border-emerald-400'
                            : 'bg-stone-950 text-stone-300 border-stone-800 hover:bg-stone-800'
                        }`}
                      >
                        {num === 0 ? 'None' : `${num} ${num === 1 ? 'Wife' : 'Wives'}`}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Surviving Husband (شوہر)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setHusbandAlive(true)}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        husbandAlive
                          ? 'bg-emerald-600 text-white border-emerald-400'
                          : 'bg-stone-950 text-stone-300 border-stone-800 hover:bg-stone-800'
                      }`}
                    >
                      Husband Alive (جی ہاں)
                    </button>
                    <button
                      type="button"
                      onClick={() => setHusbandAlive(false)}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        !husbandAlive
                          ? 'bg-stone-700 text-white border-stone-600'
                          : 'bg-stone-950 text-stone-400 border-stone-800 hover:bg-stone-800'
                      }`}
                    >
                      Pre-deceased / None
                    </button>
                  </div>
                </div>
              )}

              {/* Sons & Daughters */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Sons (بیٹے)
                  </label>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setSonsCount((c) => Math.max(0, c - 1))}
                      className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 text-white font-bold text-sm"
                    >
                      -
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={sonsCount}
                      onChange={(e) => setSonsCount(parseNonNegativeInteger(e.target.value, 15))}
                      onWheel={(e) => e.currentTarget.blur()}
                      dir="ltr"
                      className="amount-input w-full text-center py-1.5 bg-stone-950 border border-stone-800 rounded-lg text-white font-bold text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setSonsCount((c) => Math.min(15, c + 1))}
                      className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 text-white font-bold text-sm"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Daughters (بیٹیاں)
                  </label>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setDaughtersCount((c) => Math.max(0, c - 1))}
                      className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 text-white font-bold text-sm"
                    >
                      -
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={daughtersCount}
                      onChange={(e) => setDaughtersCount(parseNonNegativeInteger(e.target.value, 15))}
                      onWheel={(e) => e.currentTarget.blur()}
                      dir="ltr"
                      className="amount-input w-full text-center py-1.5 bg-stone-950 border border-stone-800 rounded-lg text-white font-bold text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setDaughtersCount((c) => Math.min(15, c + 1))}
                      className="w-8 h-8 rounded-lg bg-stone-800 hover:bg-stone-700 text-white font-bold text-sm"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Parents Alive */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Father Alive? (والد)
                  </label>
                  <button
                    type="button"
                    onClick={() => setFatherAlive(!fatherAlive)}
                    className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                      fatherAlive
                        ? 'bg-emerald-600 text-white border-emerald-400'
                        : 'bg-stone-950 text-stone-400 border-stone-800'
                    }`}
                  >
                    {fatherAlive ? '✓ Alive' : '✗ Deceased'}
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Mother Alive? (والدہ)
                  </label>
                  <button
                    type="button"
                    onClick={() => setMotherAlive(!motherAlive)}
                    className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                      motherAlive
                        ? 'bg-emerald-600 text-white border-emerald-400'
                        : 'bg-stone-950 text-stone-400 border-stone-800'
                    }`}
                  >
                    {motherAlive ? '✓ Alive' : '✗ Deceased'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-stone-800 pt-3">
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Full Brothers (أخ شقيق)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={fullBrothersCount}
                    onChange={(e) => setFullBrothersCount(parseNonNegativeInteger(e.target.value))}
                    onWheel={(e) => e.currentTarget.blur()}
                    dir="ltr"
                    className="amount-input w-full text-center py-1.5 bg-stone-950 border border-stone-800 rounded-lg text-white font-bold text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Full Sisters (أخت شقيقة)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={fullSistersCount}
                    onChange={(e) => setFullSistersCount(parseNonNegativeInteger(e.target.value))}
                    onWheel={(e) => e.currentTarget.blur()}
                    dir="ltr"
                    className="amount-input w-full text-center py-1.5 bg-stone-950 border border-stone-800 rounded-lg text-white font-bold text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Step-by-Step Mathematical Calculation & Table (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Action Bar */}
            <div className="flex items-center justify-between bg-stone-900 border border-stone-800 rounded-2xl p-4">
              <div>
                <span className="text-xs text-stone-400 uppercase tracking-wide">
                  Calculated Status
                </span>
                <div className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" />
                  <span>
                    {wirasatResult
                      ? `${wirasatResult.heirs.length} Heir Groups Returned by Server`
                      : `${calculation.heirs.length} Local Heir Categories`}
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleCalculateWirasat}
                  disabled={wirasatLoading}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition-all"
                >
                  {wirasatLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Calculator className="w-3.5 h-3.5" />}
                  {wirasatLoading ? 'Calculating...' : 'Calculate with Server'}
                </button>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  disabled={!calculation.heirs.length && !wirasatResult?.heirs.length}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium transition-all"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Breakdown</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            {wirasatError && <p role="alert" className="text-xs text-rose-300">{wirasatError}</p>}

            {/* If Debt Exceeds Warning */}
            {calculation.isDebtExceeding && (
              <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-200 text-xs flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-rose-300">Debts Exceed Estate (قرض ترکے سے زائد ہے)</div>
                  <p className="mt-1 leading-relaxed">
                    Under Islamic Law, debts take absolute priority over inheritance. Since debts and funeral expenses equal or exceed the total assets, all funds must go toward settling debts. No remaining wealth is left to distribute to heirs.
                  </p>
                </div>
              </div>
            )}

            {/* Distribution Summary Table */}
            <div className="bg-stone-900 border border-stone-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="px-5 py-4 border-b border-stone-800 bg-stone-900/90 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Summary Breakdown of Heirs (تفصیلِ تقسیمِ وراثت)
                  </h3>
                  <p className="text-xs text-stone-400">
                    Net Distributable Estate: {currency} {(wirasatResult?.net_estate ?? calculation.netDistributableEstate).toLocaleString()}
                  </p>
                </div>
                <div className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold font-mono">
                  {wirasatResult
                    ? `${(wirasatResult.net_estate > 0 ? wirasatResult.total_distributed / wirasatResult.net_estate * 100 : 0).toFixed(2)}% Distributed`
                    : 'Local estimate'}
                </div>
              </div>

              {wirasatResult ? (
                <div className="overflow-x-auto">
                  {(wirasatResult.awl_applied || wirasatResult.radd_applied) && (
                    <div className="flex flex-wrap gap-2 px-4 pt-4">
                      {wirasatResult.awl_applied && (
                        <span className="rounded-full border border-amber-500/30 bg-amber-950/30 px-2.5 py-1 text-[11px] text-amber-300">
                          Awl applied: fixed shares scaled proportionally
                        </span>
                      )}
                      {wirasatResult.radd_applied && (
                        <span className="rounded-full border border-emerald-500/30 bg-emerald-950/30 px-2.5 py-1 text-[11px] text-emerald-300">
                          Radd applied: remainder returned to eligible non-spouse heirs
                        </span>
                      )}
                    </div>
                  )}
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-950/60 text-stone-400 border-b border-stone-800 font-semibold">
                      <tr>
                        <th className="py-3 px-4">{t('Heir group')}</th>
                        <th className="py-3 px-3">{t('Count')}</th>
                        <th className="py-3 px-3">{t('Share fraction')}</th>
                        <th className="py-3 px-3">{t('Share %')}</th>
                        <th className="py-3 px-4 text-right">{t('Per person')}</th>
                        <th className="py-3 px-4 text-right">{t('Total amount')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-800/60">
                      {wirasatResult.heirs.map((heir) => (
                        <tr key={heir.heir_group} className="hover:bg-stone-800/30 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-white">{heir.heir_group}</div>
                            <div className="text-[11px] text-stone-400">{t(heir.share_type)}</div>
                          </td>
                          <td className="py-3.5 px-3 text-stone-300">{heir.count}</td>
                          <td className="py-3.5 px-3 font-mono text-amber-300">{heir.share_fraction}</td>
                          <td className="py-3.5 px-3 font-mono text-stone-300">{heir.percentage.toFixed(2)}%</td>
                          <td className="py-3.5 px-4 text-right font-mono text-stone-200">
                            {currency} {heir.amount_per_person.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-amber-400">
                            {currency} {heir.total_amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-stone-950/80 border-t border-stone-700 font-bold text-stone-200">
                      <tr>
                        <td colSpan={3} className="py-3 px-4">{t('Total distributed')}</td>
                        <td className="py-3 px-3 font-mono text-emerald-400">
                          {wirasatResult.net_estate > 0
                            ? `${(wirasatResult.total_distributed / wirasatResult.net_estate * 100).toFixed(2)}%`
                            : '0.00%'}
                        </td>
                        <td className="py-3 px-4 text-right text-stone-400">-</td>
                        <td className="py-3 px-4 text-right font-mono text-amber-400">
                          {currency} {wirasatResult.total_distributed.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                  {wirasatResult.undistributed_amount > 0 && (
                    <p className="px-4 py-3 text-xs text-stone-400">
                      Undistributed estate (no eligible residuary or Radd heir): {currency} {wirasatResult.undistributed_amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </p>
                  )}
                </div>
              ) : calculation.heirs.length === 0 ? (
                <div className="p-8 text-center text-stone-400 text-xs">
                  Please add surviving heirs in the left panel to calculate the Shariah distribution.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-stone-950/60 text-stone-400 border-b border-stone-800 font-semibold">
                      <tr>
                        <th className="py-3 px-4">{t('Heir (Waris)')}</th>
                        <th className="py-3 px-3">{t('Class')}</th>
                        <th className="py-3 px-3">{t('Share fraction')}</th>
                        <th className="py-3 px-3">{t('Share %')}</th>
                        <th className="py-3 px-4 text-right">{t('Per person')}</th>
                        <th className="py-3 px-4 text-right">{t('Total amount')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-800/60">
                      {calculation.heirs.map((heir) => (
                        <tr key={heir.id} className="hover:bg-stone-800/30 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-white">{language === 'ur' ? heir.relationUrdu : language === 'roman' ? (heir.relationRoman || heir.relationEnglish) : heir.relationEnglish}</div>
                          </td>
                          <td className="py-3.5 px-3">
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                                heir.roleType.includes('Zawil')
                                  ? 'bg-blue-500/10 text-blue-300 border border-blue-500/20'
                                  : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                              }`}
                            >
                              {heir.roleType.split(' ')[0]}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 font-mono font-medium text-amber-300">
                            {heir.shareFraction}
                          </td>
                          <td className="py-3.5 px-3 font-mono text-stone-300">
                            {heir.percentage.toFixed(2)}%
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-stone-200">
                            {currency} {Math.round(heir.amountPerPerson).toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-extrabold text-amber-400">
                            {currency} {Math.round(heir.totalAmount).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-stone-950/80 border-t border-stone-700 font-bold text-stone-200">
                      <tr>
                        <td colSpan={3} className="py-3 px-4">Total Reconciled</td>
                        <td className="py-3 px-3 font-mono text-emerald-400">
                          {calculation.totalDistributedPercentage.toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right text-stone-400">-</td>
                        <td className="py-3 px-4 text-right font-mono text-amber-400">
                          {currency} {Math.round(calculation.totalDistributedAmount).toLocaleString()}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>

            {/* Step-by-Step Mathematical Explanation Cards */}
            {!wirasatResult && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-stone-300 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-amber-400" />
                  Step-by-Step Shariah Reasoning (مراحل تقسیم)
                </h4>

                {calculation.steps.map((st) => (
                  <div
                    key={st.stepNumber}
                    className="bg-stone-900 border border-stone-800/90 rounded-2xl p-4 shadow-sm space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-400">{st.titleEnglish}</span>
                      <span className="text-[11px] font-urdu text-stone-400">{st.titleUrdu}</span>
                    </div>
                    <p className="text-xs text-stone-300 leading-relaxed">
                      {st.explanationEnglish}
                    </p>
                    <p className="text-xs text-stone-400 font-urdu leading-relaxed">
                      {st.explanationUrdu}
                    </p>
                    {st.mathFormula && (
                      <div className="mt-2 p-2 rounded-lg bg-stone-950 border border-stone-800 text-[11px] font-mono text-amber-300/90">
                        {st.mathFormula}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Quranic References Accordion */}
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 shadow-lg space-y-3">
              <button
                type="button"
                onClick={() => setShowTafseer(!showTafseer)}
                className="w-full flex items-center justify-between text-left"
              >
                <div className="flex items-center space-x-2">
                  <BookOpen className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold text-white uppercase tracking-wide">
                    Qur'anic Evidences (Surah An-Nisa 4:11-12) &amp; Tafseer Ibn Kathir
                  </span>
                </div>
                {showTafseer ? (
                  <ChevronUp className="w-4 h-4 text-stone-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-stone-400" />
                )}
              </button>

              {showTafseer && (
                <div className="pt-3 border-t border-stone-800 space-y-4">
                  {QURANIC_INHERITANCE_VERSES.map((v, i) => (
                    <div key={i} className="p-3.5 rounded-xl bg-stone-950 border border-stone-800/80 space-y-2">
                      <div className="flex items-center justify-between text-xs text-amber-400 font-semibold">
                        <span>Surah {v.surahName} ({v.surahNumber}:{v.ayahNumber})</span>
                        <span>سورة النساء</span>
                      </div>
                      <p className="text-sm font-arabic text-stone-100 text-right leading-loose">
                        {v.arabicText}
                      </p>
                      <p className="text-xs text-stone-300 italic">
                        "{v.englishTranslation}"
                      </p>
                      <p className="text-xs text-stone-400 font-urdu text-right">
                        {v.urduTranslation}
                      </p>
                      <div className="pt-2 text-[11px] text-stone-400 border-t border-stone-800/60">
                        <span className="text-amber-400 font-semibold">Tafseer Ibn Kathir: </span>
                        {v.tafseerSummary}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* AI Assistant Tab */
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                AI Wirasat Q&amp;A (علم الفرائض والوراثة)
              </h2>
              <p className="text-xs text-stone-400 mt-1">
                Ask any complex inheritance query in Urdu or English.
                If required family or asset details are missing, the assistant strictly prompts:
                <em className="text-amber-300 ml-1">
                  "{MISSING_INFO_PROMPT_URDU}"
                </em>
              </p>
            </div>

            {/* Quick Test Chips */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
                Quick Test Queries:
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAiQuery('ایک شخص فوت ہو گیا، وراثت کیسے تقسیم ہوگی؟');
                    handleAskAI('ایک شخص فوت ہو گیا، وراثت کیسے تقسیم ہوگی؟');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs transition-all"
                >
                  ⚠️ Test Missing Info Prompt (نامکمل تفصیلات)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const q = 'مرحوم شوہر کا انتقال ہوا، پیچھے بیوہ، 2 بیٹے، 1 بیٹی چھوڑی، ترکہ 80 لاکھ روپے ہے اور 5 لاکھ قرض ہے۔ تقسیم بتائیں۔';
                    setAiQuery(q);
                    handleAskAI(q);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-xs transition-all"
                >
                  ✓ Complete: Wife, 2 Sons, 1 Daughter, Rs 80 Lakhs
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const q = 'A woman passed away leaving husband, 2 daughters, and both parents. Estate is 6 million PKR. Calculate shares.';
                    setAiQuery(q);
                    handleAskAI(q);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-xs transition-all"
                >
                  ✓ Complete: Husband, 2 Daughters, Parents
                </button>
              </div>
            </div>

            {/* Query Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskAI();
              }}
              className="space-y-3"
            >
              <div className="relative">
                <textarea
                  rows={3}
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  placeholder="e.g. ایک شخص کا انتقال ہوا، پیچھے بیوی، دو بیٹے اور ایک بیٹی چھوڑی، ترکہ 50 لاکھ ہے۔ وراثت تقسیم کریں۔"
                  className="w-full px-4 py-3 rounded-2xl bg-stone-950 border border-stone-700 text-white placeholder-stone-500 text-sm focus:outline-none focus:border-amber-500 font-sans"
                />
                <button
                  type="submit"
                  disabled={aiLoading || !aiQuery.trim()}
                  className="absolute right-3 bottom-3.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center space-x-1.5 shadow-lg shadow-amber-950/40 transition-all"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Calculating...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Calculate Wirasat</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* AI Response Card */}
            {aiResponse && (
              <div className="p-6 rounded-2xl bg-stone-950 border border-stone-800 space-y-4 animate-in fade-in duration-300">
                {!aiResponse.hasSufficientInfo ? (
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                    <div className="flex items-center space-x-2 text-amber-400 font-bold text-sm">
                      <HelpCircle className="w-4 h-4 flex-shrink-0" />
                      <span>Missing Details Required (تفصیلات درکار ہیں)</span>
                    </div>
                    <p className="text-sm font-semibold text-amber-200 font-urdu leading-relaxed">
                      "{aiResponse.missingInfoPrompt || MISSING_INFO_PROMPT_URDU}"
                    </p>
                    <p className="text-xs text-stone-300 leading-relaxed">
                      To calculate Shariah inheritance accurately without assumption or error, Islamic law requires:
                      1) Total assets value, 2) Debts and funeral expenses, 3) Exactly who among parents, spouse, sons, and daughters are currently alive.
                    </p>
                  </div>
                ) : (
                  <div className="prose prose-invert max-w-none text-xs sm:text-sm text-stone-200 leading-relaxed whitespace-pre-wrap">
                    {aiResponse.directAnswer}
                  </div>
                )}

                {/* Verses attached */}
                {aiResponse.verses && aiResponse.verses.length > 0 && (
                  <div className="pt-3 border-t border-stone-800 space-y-2">
                    <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wide">
                      Quranic Citations:
                    </span>
                    {aiResponse.verses.map((v, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-stone-900 border border-stone-800 text-xs space-y-1">
                        <div className="font-semibold text-amber-300">
                          Surah {v.surahName} ({v.ayahNumber})
                        </div>
                        {v.arabicText && (
                          <div className="font-arabic text-sm text-right text-stone-100">
                            {v.arabicText}
                          </div>
                        )}
                        <div className="text-stone-300 italic">{v.translation}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Tafseer Reference */}
                {aiResponse.tafseerReference && (
                  <div className="p-3 rounded-xl bg-stone-900 border border-stone-800 text-xs text-stone-400">
                    <span className="text-amber-400 font-semibold">Tafseer Reference: </span>
                    {aiResponse.tafseerReference.sourceName} — {aiResponse.tafseerReference.explanation}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
