import React, { useEffect, useMemo, useState } from 'react';
import { useQuran } from '../context/QuranContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { apiFetch, ApiError, apiPost } from '../utils/api.ts';
import {
  Coins,
  Wheat,
  Calculator,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Copy,
  Check,
  RotateCcw,
  BookOpen,
  ArrowRight,
  TrendingDown,
  Info,
  DollarSign,
  Droplets,
  CloudRain,
  MessageSquareQuote,
  Loader2
} from 'lucide-react';

type ZakatTab = 'wealth' | 'ushr';
type WeightUnit = 'tola' | 'gram';
type IrrigationType = 'natural' | 'artificial';

interface ZakatApiResult {
  total_assets: number;
  liabilities: number;
  net_wealth: number;
  nisab_standard: 'silver' | 'gold';
  nisab_threshold: number;
  nisab_reached: boolean;
  zakat_due: number;
  asset_breakdown: Record<string, number>;
}

interface UshrApiResult {
  crop_value: number | null;
  crop_weight: number | null;
  crop_unit: string | null;
  irrigation_type: 'rain_fed' | 'irrigated';
  ushr_rate: number;
  ushr_due_value: number | null;
  ushr_due_weight: number | null;
}

interface MetalRatesResult {
  gold_per_gram_pkr: number;
  gold_per_tola_pkr: number;
  silver_per_gram_pkr: number;
  silver_per_tola_pkr: number;
  gold_nisab_pkr: number;
  silver_nisab_pkr: number;
  usd_to_pkr: number;
  source: 'international_spot';
  cached: boolean;
  stale: boolean;
  updated_at: string;
}

export const parseFlexibleAmount = (raw: string): { value: number; error: string | null } => {
  const trimmed = raw.trim();
  if (!trimmed) return { value: 0, error: null };

  const cleaned = trimmed
    .replace(/^(?:rs\.?|pkr|\$)\s*/i, '')
    .replace(/,/g, '')
    .replace(/\s/g, '');

  if (!cleaned || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(cleaned)) {
    return { value: 0, error: 'Please enter a valid number' };
  }

  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) {
    return { value: 0, error: 'Please enter a valid number' };
  }
  return { value, error: null };
};

export const Phase5ZakatUshrCalculator: React.FC = () => {
  const { setActiveTab } = useQuran();
  const { logout } = useAuth();
  const { t, isRTL } = useLanguage();

  const [activeSubTab, setActiveSubTab] = useState<ZakatTab>('wealth');
  const [currency, setCurrency] = useState('PKR');
  const [nisabStandard, setNisabStandard] = useState<'silver' | 'gold'>('silver');

  // --- WEALTH ZAKAT STATES ---
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('tola');
  
  // Metal Rates (Default approximations in PKR, customizable)
  const [goldRatePerUnit, setGoldRatePerUnit] = useState<string>('240000');
  const [silverRatePerUnit, setSilverRatePerUnit] = useState<string>('2800');
  const [goldInputMode, setGoldInputMode] = useState<'quantity' | 'value'>('quantity');
  const [silverInputMode, setSilverInputMode] = useState<'quantity' | 'value'>('quantity');
  const [goldDirectValue, setGoldDirectValue] = useState<string>('');
  const [silverDirectValue, setSilverDirectValue] = useState<string>('');
  const [useDirectNisab, setUseDirectNisab] = useState(false);
  const [directNisabThreshold, setDirectNisabThreshold] = useState<string>('');
  const [zakatFieldErrors, setZakatFieldErrors] = useState<Record<string, string>>({});
  const [marketRates, setMarketRates] = useState<MetalRatesResult | null>(null);
  const [marketRatesLoading, setMarketRatesLoading] = useState(false);
  const [marketRatesNotice, setMarketRatesNotice] = useState<string | null>(null);
  const [goldRateManuallyEdited, setGoldRateManuallyEdited] = useState(false);
  const [silverRateManuallyEdited, setSilverRateManuallyEdited] = useState(false);

  // Asset inputs
  const [goldWeight, setGoldWeight] = useState<string>('');
  const [silverWeight, setSilverWeight] = useState<string>('');
  const [cashInHand, setCashInHand] = useState<string>('');
  const [cashInBank, setCashInBank] = useState<string>('');
  const [businessInventory, setBusinessInventory] = useState<string>('');
  const [loansReceivable, setLoansReceivable] = useState<string>('');
  const [otherInvestments, setOtherInvestments] = useState<string>('');

  // Liability / Deductions inputs
  const [immediateDebts, setImmediateDebts] = useState<string>('');
  const [billsDue, setBillsDue] = useState<string>('');

  // --- USHR (AGRICULTURAL ZAKAT) STATES ---
  const [cropName, setCropName] = useState<string>('Wheat (گندم)');
  const [harvestQuantity, setHarvestQuantity] = useState<string>('');
  const [quantityUnit, setQuantityUnit] = useState<'mann' | 'kg' | 'ton'>('mann');
  const [pricePerUnit, setPricePerUnit] = useState<string>('');
  const [irrigationType, setIrrigationType] = useState<IrrigationType | ''>('');
  const [agriculturalDebts, setAgriculturalDebts] = useState<string>('');

  const [copied, setCopied] = useState(false);
  const [zakatLoading, setZakatLoading] = useState(false);
  const [ushrLoading, setUshrLoading] = useState(false);
  const [zakatError, setZakatError] = useState<string | null>(null);
  const [ushrError, setUshrError] = useState<string | null>(null);
  const [ushrFieldErrors, setUshrFieldErrors] = useState<Record<string, string>>({});
  const [zakatChecked, setZakatChecked] = useState(false);
  const [savedZakatResult, setSavedZakatResult] = useState<{ signature: string; data: ZakatApiResult } | null>(null);
  const [savedUshrResult, setSavedUshrResult] = useState<{ signature: string; data: UshrApiResult } | null>(null);

  // Constants
  const GOLD_NISAB_TOLA = 7.5;
  const GOLD_NISAB_GRAMS = 87.48;
  const SILVER_NISAB_TOLA = 52.5;
  const SILVER_NISAB_GRAMS = 612.36;

  // Rate per gram based on tola (1 Tola ≈ 11.6638 grams)
  const TOLA_TO_GRAMS = 11.664;
  const fetchLiveMetalRates = async () => {
    setMarketRatesLoading(true);
    setMarketRatesNotice(null);
    try {
      const response = await apiFetch('/api/metal-rates');
      const payload = await response.json().catch(() => null) as
        | MetalRatesResult
        | { detail?: string }
        | null;

      if (!response.ok || !payload || !('gold_per_gram_pkr' in payload)) {
        const detail = payload && 'detail' in payload ? payload.detail : null;
        setMarketRatesNotice(detail || t('Offline: please enter market rates manually'));
        return;
      }

      setMarketRates(payload);
      setCurrency('PKR');
      if (payload.stale) {
        setMarketRatesNotice(t('Offline: please enter market rates manually'));
      }
      if (!goldRateManuallyEdited) {
        setGoldRatePerUnit(
          weightUnit === 'tola'
            ? String(payload.gold_per_tola_pkr)
            : String(payload.gold_per_gram_pkr)
        );
      }
      if (!silverRateManuallyEdited) {
        setSilverRatePerUnit(
          weightUnit === 'tola'
            ? String(payload.silver_per_tola_pkr)
            : String(payload.silver_per_gram_pkr)
        );
      }
    } catch {
      setMarketRatesNotice(t('Offline: please enter market rates manually'));
    } finally {
      setMarketRatesLoading(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === 'wealth') {
      void fetchLiveMetalRates();
    }
  }, [activeSubTab]);

  const goldRateParsed = parseFlexibleAmount(goldRatePerUnit).value;
  const silverRateParsed = parseFlexibleAmount(silverRatePerUnit).value;
  const goldRatePerGram = weightUnit === 'tola' ? goldRateParsed / TOLA_TO_GRAMS : goldRateParsed;
  const silverRatePerGram = weightUnit === 'tola' ? silverRateParsed / TOLA_TO_GRAMS : silverRateParsed;

  // Nisab threshold values in currency
  const silverNisabValue = useMemo(() => {
    return SILVER_NISAB_GRAMS * silverRatePerGram;
  }, [silverRatePerGram]);

  const goldNisabValue = useMemo(() => {
    return GOLD_NISAB_GRAMS * goldRatePerGram;
  }, [goldRatePerGram]);
  const directNisabValue = parseFlexibleAmount(directNisabThreshold).value;
  const currentNisabValue = useDirectNisab
    ? directNisabValue
    : nisabStandard === 'silver'
      ? silverNisabValue
      : goldNisabValue;

  // Calculations for Wealth Zakat
  const wealthCalculations = useMemo(() => {
    const goldQuantity = parseFlexibleAmount(goldWeight).value;
    const silverQuantity = parseFlexibleAmount(silverWeight).value;
    const goldVal = goldInputMode === 'value'
      ? parseFlexibleAmount(goldDirectValue).value
      : goldQuantity * (weightUnit === 'tola' ? goldRateParsed : goldRatePerGram);
    const silverVal = silverInputMode === 'value'
      ? parseFlexibleAmount(silverDirectValue).value
      : silverQuantity * (weightUnit === 'tola' ? silverRateParsed : silverRatePerGram);

    const cashHandVal = parseFlexibleAmount(cashInHand).value;
    const cashBankVal = parseFlexibleAmount(cashInBank).value;
    const inventoryVal = parseFlexibleAmount(businessInventory).value;
    const loansVal = parseFlexibleAmount(loansReceivable).value;
    const investmentsVal = parseFlexibleAmount(otherInvestments).value;

    const totalGross = goldVal + silverVal + cashHandVal + cashBankVal + inventoryVal + loansVal + investmentsVal;

    const debtsVal = parseFlexibleAmount(immediateDebts).value;
    const billsVal = parseFlexibleAmount(billsDue).value;
    const totalDeductions = debtsVal + billsVal;

    const netEligibleWealth = totalGross - totalDeductions;
    const isNisabReached = netEligibleWealth >= currentNisabValue && netEligibleWealth > 0;
    const zakatDue = isNisabReached ? netEligibleWealth * 0.025 : 0;
    const nisabShortfall = isNisabReached ? 0 : Math.max(0, currentNisabValue - netEligibleWealth);

    return {
      goldVal,
      silverVal,
      cashHandVal,
      cashBankVal,
      inventoryVal,
      loansVal,
      investmentsVal,
      totalGross,
      totalDeductions,
      netEligibleWealth,
      isNisabReached,
      zakatDue,
      nisabShortfall,
      monthlyBreakdown: zakatDue / 12,
    };
  }, [
    weightUnit,
    goldRateParsed,
    silverRateParsed,
    goldInputMode,
    silverInputMode,
    goldDirectValue,
    silverDirectValue,
    goldWeight,
    silverWeight,
    goldRatePerGram,
    silverRatePerGram,
    cashInHand,
    cashInBank,
    businessInventory,
    loansReceivable,
    otherInvestments,
    immediateDebts,
    billsDue,
    currentNisabValue,
  ]);

  // Calculations for Ushr
  const ushrCalculations = useMemo(() => {
    const qty = parseFlexibleAmount(harvestQuantity).value;
    const unitPrice = parseFlexibleAmount(pricePerUnit).value;
    const totalProduceValue = qty * unitPrice;
    const deductibleExpense = parseFlexibleAmount(agriculturalDebts).value;
    const netHarvestValue = Math.max(0, totalProduceValue - deductibleExpense);

    let rate = 0;
    let rateLabel = '';

    if (irrigationType === 'natural') {
      rate = 0.10; // 10%
      rateLabel = '10% (Natural Irrigation: Rain / River / Springs)';
    } else if (irrigationType === 'artificial') {
      rate = 0.05; // 5%
      rateLabel = '5% (Artificial Irrigation: Tube-well / Motor / Purchased water)';
    }

    const ushrDueInQuantity = qty * rate;
    const ushrDueInValue = netHarvestValue * rate;

    return {
      qty,
      unitPrice,
      totalProduceValue,
      deductibleExpense,
      netHarvestValue,
      rate,
      rateLabel,
      ushrDueInQuantity,
      ushrDueInValue,
    };
  }, [harvestQuantity, pricePerUnit, irrigationType, agriculturalDebts]);

  const zakatPayload = {
    mode: 'zakat' as const,
    cash: wealthCalculations.cashHandVal + wealthCalculations.cashBankVal,
    gold_value: wealthCalculations.goldVal,
    silver_value: wealthCalculations.silverVal,
    business_inventory: wealthCalculations.inventoryVal,
    investments: wealthCalculations.loansVal + wealthCalculations.investmentsVal,
    liabilities: wealthCalculations.totalDeductions,
    nisab_standard: nisabStandard,
    current_nisab_threshold: currentNisabValue,
  };
  const zakatSignature = `${currency}:${JSON.stringify(zakatPayload)}`;
  const zakatResult = savedZakatResult?.signature === zakatSignature ? savedZakatResult.data : null;

  const ushrPayload = {
    mode: 'ushr' as const,
    crop_name: cropName.trim() || null,
    crop_value: ushrCalculations.totalProduceValue,
    crop_weight: ushrCalculations.qty,
    crop_unit: quantityUnit,
    irrigation_type: irrigationType === 'natural' ? 'rain_fed' as const : 'irrigated' as const,
  };
  const ushrSignature = `${currency}:${JSON.stringify(ushrPayload)}`;
  const ushrResult = savedUshrResult?.signature === ushrSignature ? savedUshrResult.data : null;

  const updateZakatField = (
    field: string,
    rawValue: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    setter(rawValue);
    const parsed = parseFlexibleAmount(rawValue);
    setZakatFieldErrors((current) => {
      const next = { ...current };
      if (parsed.error) next[field] = parsed.error;
      else delete next[field];
      return next;
    });
  };

  const updateUshrField = (
    field: string,
    rawValue: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) => {
    setter(rawValue);
    const parsed = parseFlexibleAmount(rawValue);
    setUshrFieldErrors((current) => {
      const next = { ...current };
      if (parsed.error) next[field] = parsed.error;
      else delete next[field];
      return next;
    });
  };

  const validateZakatFields = (): boolean => {
    const fields: Array<[string, string]> = [
      ['goldRate', goldRatePerUnit],
      ['silverRate', silverRatePerUnit],
      ['goldWeight', goldWeight],
      ['goldValue', goldDirectValue],
      ['silverWeight', silverWeight],
      ['silverValue', silverDirectValue],
      ['cashInHand', cashInHand],
      ['cashInBank', cashInBank],
      ['businessInventory', businessInventory],
      ['loansReceivable', loansReceivable],
      ['otherInvestments', otherInvestments],
      ['immediateDebts', immediateDebts],
      ['billsDue', billsDue],
      ['directNisab', directNisabThreshold],
    ];
    const nextErrors: Record<string, string> = {};
    fields.forEach(([field, raw]) => {
      if (field === 'directNisab' && !useDirectNisab) return;
      if (field === 'goldWeight' && goldInputMode === 'value') return;
      if (field === 'silverWeight' && silverInputMode === 'value') return;
      if (field === 'goldValue' && goldInputMode !== 'value') return;
      if (field === 'silverValue' && silverInputMode !== 'value') return;
      const parsed = parseFlexibleAmount(raw);
      if (parsed.error) nextErrors[field] = parsed.error;
    });
    if (useDirectNisab && directNisabValue <= 0) {
      nextErrors.directNisab = t('Please enter a valid Nisab threshold');
    }
    if (!useDirectNisab && (
      !Number.isFinite(goldRateParsed) || !Number.isFinite(silverRateParsed) ||
      (nisabStandard === 'gold' && goldRateParsed <= 0) ||
      (nisabStandard === 'silver' && silverRateParsed <= 0)
    )) {
      nextErrors[nisabStandard === 'gold' ? 'goldRate' : 'silverRate'] =
        t('Please enter a valid positive Nisab rate');
    }
    setZakatFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleCalculateZakat = async () => {
    if (!validateZakatFields()) {
      setZakatError('Please correct the highlighted fields.');
      return;
    }
    const values = Object.values(zakatPayload).filter((value): value is number => typeof value === 'number');
    if (values.some((value) => !Number.isFinite(value) || value < 0) || currentNisabValue <= 0) {
      setZakatError('Enter valid non-negative asset and liability amounts and a positive Nisab threshold.');
      return;
    }

    setZakatLoading(true);
    setZakatError(null);
    setZakatChecked(true);
    try {
      const data = await apiPost<ZakatApiResult>('/api/zakat-ushr', zakatPayload);
      setSavedZakatResult({ signature: zakatSignature, data });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        logout('Your session expired. Please sign in again.');
        return;
      }
      setZakatError(error instanceof Error
        ? `Server unavailable; showing local calculation. ${error.message}`
        : 'Server unavailable; showing local calculation.');
    } finally {
      setZakatLoading(false);
    }
  };

  const handleCalculateUshr = async () => {
    const nextErrors: Record<string, string> = {};
    const quantityParsed = parseFlexibleAmount(harvestQuantity);
    const priceParsed = parseFlexibleAmount(pricePerUnit);
    const debtParsed = parseFlexibleAmount(agriculturalDebts);
    if (quantityParsed.error) nextErrors.harvestQuantity = quantityParsed.error;
    if (priceParsed.error) nextErrors.pricePerUnit = priceParsed.error;
    if (debtParsed.error) nextErrors.agriculturalDebts = debtParsed.error;
    setUshrFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setUshrError('Please correct the highlighted fields.');
      return;
    }
    if (
      !Number.isFinite(ushrCalculations.qty) ||
      ushrCalculations.qty <= 0 ||
      !Number.isFinite(ushrCalculations.unitPrice) ||
      ushrCalculations.unitPrice <= 0 ||
      (irrigationType !== 'natural' && irrigationType !== 'artificial')
    ) {
      setUshrError('Enter a positive crop quantity and price, then select rain-fed or irrigated.');
      return;
    }

    setUshrLoading(true);
    setUshrError(null);
    try {
      const data = await apiPost<UshrApiResult>('/api/zakat-ushr', ushrPayload);
      setSavedUshrResult({ signature: ushrSignature, data });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        logout('Your session expired. Please sign in again.');
        return;
      }
      setUshrError(error instanceof Error ? error.message : 'Unable to calculate Ushr.');
    } finally {
      setUshrLoading(false);
    }
  };

  const handleResetWealth = () => {
    setGoldWeight('');
    setSilverWeight('');
    setCashInHand('');
    setCashInBank('');
    setBusinessInventory('');
    setLoansReceivable('');
    setOtherInvestments('');
    setImmediateDebts('');
    setBillsDue('');
    setZakatChecked(false);
    setZakatFieldErrors({});
    setGoldRateManuallyEdited(false);
    setSilverRateManuallyEdited(false);
  };

  const handleResetUshr = () => {
    setHarvestQuantity('');
    setPricePerUnit('');
    setIrrigationType('');
    setAgriculturalDebts('');
    setUshrFieldErrors({});
  };

  const handleCopyReceipt = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const formatNumber = (num: number) => {
    return Math.round(num).toLocaleString();
  };

  const formatExact = (num: number) => num.toLocaleString(undefined, { maximumFractionDigits: 4 });

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-stone-900 to-stone-950 border border-emerald-500/30 p-6 sm:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold tracking-wide uppercase">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{t('Phase 5: Islamic Jurisprudential Standards')}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
              {t('Zakat & Ushr Calculator')}
              <span className="text-sm font-normal text-stone-400 font-arabic hidden sm:inline">
                (حسابِ زکوٰۃ و عشر)
              </span>
            </h1>

            <p className="text-stone-300 text-sm leading-relaxed">
              {t('Zakat and Ushr intro')}
            </p>

            <div className="pt-1 text-xs text-stone-400 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> 2.5% Wealth Rate
              </span>
              <span className="flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> 7.5 Tola Gold / 52.5 Tola Silver Nisab
              </span>
              <span className="flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> 10% / 5% Agricultural Ushr
              </span>
            </div>
          </div>

          {/* Quick Ask AI button */}
          <div className="flex flex-col items-start md:items-end justify-between gap-3 border-t md:border-t-0 md:border-l border-stone-800/80 pt-4 md:pt-0 md:pl-6 shrink-0">
            <button
              onClick={() => setActiveTab('opinion')}
              className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs flex items-center space-x-2 transition-all shadow-lg shadow-emerald-950/40"
            >
              <MessageSquareQuote className="w-4 h-4" />
              <span>Ask Quran Guidance AI</span>
            </button>
            <span className="text-[11px] text-stone-400">Consult classical Tafseer &amp; Hadith</span>
          </div>
        </div>
      </div>

      {/* Mode Navigation Tabs */}
      <div className="flex rounded-2xl bg-stone-900 p-1.5 border border-stone-800">
        <button
          onClick={() => setActiveSubTab('wealth')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center space-x-2 transition-all ${
            activeSubTab === 'wealth'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/50'
              : 'text-stone-400 hover:text-white hover:bg-stone-800/60'
          }`}
        >
          <Coins className="w-4 h-4" />
          <span>{t('1. Wealth Zakat (Gold, Silver, Cash & Assets)')}</span>
          <span className="text-[10px] bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-500/30 hidden sm:inline">
            2.5% Rate
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('ushr')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center space-x-2 transition-all ${
            activeSubTab === 'ushr'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/50'
              : 'text-stone-400 hover:text-white hover:bg-stone-800/60'
          }`}
        >
          <Wheat className="w-4 h-4" />
          <span>{t('2. Agricultural Zakat (Ushr on Crops)')}</span>
          <span className="text-[10px] bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-500/30 hidden sm:inline">
            10% or 5%
          </span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 1. WEALTH ZAKAT SECTION */}
      {/* ========================================================================= */}
      {activeSubTab === 'wealth' && (
        <div className="space-y-6">
          {/* Nisab Reference Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Gold Nisab Card */}
            <div className="rounded-2xl bg-amber-950/20 border border-amber-500/30 p-4 space-y-1">
              <div className="flex items-center justify-between text-amber-400 text-xs font-bold uppercase">
                <span>{t('Gold Nisab Standard')}</span>
                <Coins className="w-4 h-4" />
              </div>
              <div className="text-xl font-extrabold text-white">
                {GOLD_NISAB_TOLA} Tola <span className="text-xs font-normal text-stone-400">({GOLD_NISAB_GRAMS}g)</span>
              </div>
              <div className="text-[11px] text-amber-200/80">
                Threshold: ~{currency} {formatNumber(goldNisabValue)}
              </div>
            </div>

            {/* Silver Nisab Card */}
            <div className="rounded-2xl bg-slate-900/60 border border-slate-500/30 p-4 space-y-1">
              <div className="flex items-center justify-between text-slate-300 text-xs font-bold uppercase">
                <span>{t('Silver Nisab Standard')}</span>
                <Coins className="w-4 h-4" />
              </div>
              <div className="text-xl font-extrabold text-white">
                {SILVER_NISAB_TOLA} Tola <span className="text-xs font-normal text-stone-400">({SILVER_NISAB_GRAMS}g)</span>
              </div>
              <div className="text-[11px] text-slate-300">
                Threshold: ~{currency} {formatNumber(silverNisabValue)}
              </div>
            </div>

            {/* Cash & Savings Rule Card */}
            <div className="rounded-2xl bg-emerald-950/20 border border-emerald-500/30 p-4 space-y-1">
              <div className="flex items-center justify-between text-emerald-400 text-xs font-bold uppercase">
                <span>{t('Cash & Savings Rule')}</span>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className="text-sm font-bold text-white">
                Evaluated on {nisabStandard === 'silver' ? 'Silver' : 'Gold'} Nisab
              </div>
              <div className="text-[11px] text-stone-300">
                Current selected threshold: {currency} {formatNumber(currentNisabValue)}.
              </div>
            </div>
          </div>

          {/* Metal Price & Preferences Control */}
          <div className="rounded-2xl bg-stone-900 border border-stone-800 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-stone-800 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-300 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-emerald-400" />
                Live Rates &amp; Currency Settings
              </span>
              <span className="text-[11px] text-stone-400">Adjust to match your local market today</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-400 mb-1">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  dir="ltr"
                  className="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-white text-xs font-medium focus:outline-none focus:border-emerald-500"
                >
                  <option value="PKR">PKR (Pakistani Rupee ₨)</option>
                  <option value="USD">USD (US Dollar $)</option>
                  <option value="SAR">SAR (Saudi Riyal ﷼)</option>
                  <option value="AED">AED (UAE Dirham د.إ)</option>
                  <option value="INR">INR (Indian Rupee ₹)</option>
                  <option value="GBP">GBP (British Pound £)</option>
                  <option value="EUR">EUR (Euro €)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-400 mb-1">Weight Unit</label>
                <div className="flex rounded-xl bg-stone-950 border border-stone-700 p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setWeightUnit('tola');
                      if (marketRates && !goldRateManuallyEdited) {
                        setGoldRatePerUnit(String(marketRates.gold_per_tola_pkr));
                      }
                      if (marketRates && !silverRateManuallyEdited) {
                        setSilverRatePerUnit(String(marketRates.silver_per_tola_pkr));
                      }
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      weightUnit === 'tola' ? 'bg-emerald-600 text-white' : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    Tola
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWeightUnit('gram');
                      if (marketRates && !goldRateManuallyEdited) {
                        setGoldRatePerUnit(String(marketRates.gold_per_gram_pkr));
                      }
                      if (marketRates && !silverRateManuallyEdited) {
                        setSilverRatePerUnit(String(marketRates.silver_per_gram_pkr));
                      }
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      weightUnit === 'gram' ? 'bg-emerald-600 text-white' : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    Gram (g)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-amber-300 mb-1">
                  Gold Rate ({currency} / {weightUnit === 'tola' ? 'Tola' : 'g'})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={goldRatePerUnit}
                  onChange={(e) => {
                    setGoldRateManuallyEdited(true);
                    updateZakatField('goldRate', e.target.value, setGoldRatePerUnit);
                  }}
                  onWheel={(e) => e.currentTarget.blur()}
                  className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-white text-xs font-bold focus:outline-none focus:border-amber-500"
                />
                {zakatFieldErrors.goldRate && <p className="mt-1 text-[10px] text-rose-300">{t(zakatFieldErrors.goldRate)}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Silver Rate ({currency} / {weightUnit === 'tola' ? 'Tola' : 'g'})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={silverRatePerUnit}
                  onChange={(e) => {
                    setSilverRateManuallyEdited(true);
                    updateZakatField('silverRate', e.target.value, setSilverRatePerUnit);
                  }}
                  onWheel={(e) => e.currentTarget.blur()}
                  className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-white text-xs font-bold focus:outline-none focus:border-slate-500"
                />
                {zakatFieldErrors.silverRate && <p className="mt-1 text-[10px] text-rose-300">{t(zakatFieldErrors.silverRate)}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-emerald-300 mb-1">Nisab Standard</label>
                <select
                  value={nisabStandard}
                  onChange={(e) => {
                    setUseDirectNisab(false);
                    setNisabStandard(e.target.value as 'silver' | 'gold');
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-white text-xs font-bold focus:outline-none focus:border-emerald-500"
                >
                  <option value="silver">Silver ({currency} {formatNumber(silverNisabValue)})</option>
                  <option value="gold">Gold ({currency} {formatNumber(goldNisabValue)})</option>
                </select>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => void fetchLiveMetalRates()}
              disabled={marketRatesLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-3 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-900/60 disabled:opacity-50"
            >
              {marketRatesLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CloudRain className="h-3.5 w-3.5" />}
              {marketRatesLoading
                ? t('Fetching Live Rates...')
                : t('Fetch Live Market Rates')}
            </button>
            {marketRatesNotice && (
              <p role="alert" className="text-[11px] text-amber-300">
                {marketRatesNotice}
              </p>
            )}
          </div>
          {marketRates && (
            <div className="mt-2 rounded-xl border border-stone-800 bg-stone-950/60 px-3 py-2 text-[10px] text-stone-400">
              <span className="font-semibold text-emerald-300">
                {marketRates.stale
                  ? t('Cached Live International Spot Rate (approximate)')
                  : t('Live International Spot Rate (approximate)')}
              </span>
              <span className="mx-2">•</span>
              <span>
                {t('Updated')}: {new Date(marketRates.updated_at).toLocaleString()}
              </span>
              <span className="mx-2">•</span>
              <span>{t('Local Sarafa rates may vary slightly.')}</span>
            </div>
          )}

          <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-3">
            <label className="flex items-center gap-2 text-xs font-semibold text-stone-300">
              <input
                type="checkbox"
                checked={useDirectNisab}
                onChange={(e) => setUseDirectNisab(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              {t('Use a direct Nisab threshold')}
            </label>
            {useDirectNisab && (
              <div className="mt-3">
                <label className="block text-xs font-medium text-stone-400 mb-1">
                  {t('Direct Nisab Threshold')} ({currency})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={directNisabThreshold}
                  onChange={(e) => updateZakatField('directNisab', e.target.value, setDirectNisabThreshold)}
                  onWheel={(e) => e.currentTarget.blur()}
                  placeholder="e.g. 150000"
                  className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-white text-sm focus:outline-none focus:border-emerald-500"
                />
                {zakatFieldErrors.directNisab && (
                  <p className="mt-1 text-[10px] text-rose-300">{zakatFieldErrors.directNisab}</p>
                )}
              </div>
            )}
          </div>

          {/* Form: Assets & Debts Split Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Assets Subject to Zakat */}
            <div className="rounded-2xl bg-stone-900 border border-stone-800 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <Coins className="w-4 h-4" />
                  1. Gross Qualifying Assets (اموالِ زکوٰۃ)
                </span>
                <button
                  onClick={handleResetWealth}
                  className="text-[11px] text-stone-500 hover:text-stone-300 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>

              <div className="space-y-3">
                {/* Gold */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-stone-300">
                      Gold (سونا) in {weightUnit === 'tola' ? 'Tolas' : 'Grams'}
                    </label>
                    <span className="text-[11px] text-stone-400">
                      Value: {currency} {formatNumber(wealthCalculations.goldVal)}
                    </span>
                  </div>
                  <div className="mb-2 flex rounded-xl bg-stone-950 border border-stone-800 p-0.5">
                    <button type="button" onClick={() => setGoldInputMode('quantity')}
                      className={`flex-1 rounded-lg px-2 py-1 text-[10px] font-bold ${goldInputMode === 'quantity' ? 'bg-emerald-600 text-white' : 'text-stone-400'}`}>Quantity</button>
                    <button type="button" onClick={() => setGoldInputMode('value')}
                      className={`flex-1 rounded-lg px-2 py-1 text-[10px] font-bold ${goldInputMode === 'value' ? 'bg-emerald-600 text-white' : 'text-stone-400'}`}>Direct Value</button>
                  </div>
                  {goldInputMode === 'quantity' ? (
                  <input
                    type="text"
                    inputMode="decimal"
                    value={goldWeight}
                    onChange={(e) => updateZakatField('goldWeight', e.target.value, setGoldWeight)}
                    onWheel={(e) => e.currentTarget.blur()}
                    placeholder={`e.g. 8 ${weightUnit}`}
                    className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-emerald-500 text-white text-sm focus:outline-none"
                  />
                  ) : (
                    <input
                      type="text"
                      inputMode="decimal"
                      value={goldDirectValue}
                      onChange={(e) => updateZakatField('goldValue', e.target.value, setGoldDirectValue)}
                      onWheel={(e) => e.currentTarget.blur()}
                      placeholder={`e.g. ${currency} 500000`}
                      className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-emerald-500 text-white text-sm focus:outline-none"
                    />
                  )}
                  {(zakatFieldErrors.goldWeight || zakatFieldErrors.goldValue) && (
                    <p className="mt-1 text-[10px] text-rose-300">{zakatFieldErrors.goldWeight || zakatFieldErrors.goldValue}</p>
                  )}
                </div>

                {/* Silver */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-stone-300">
                      Silver (چاندی) in {weightUnit === 'tola' ? 'Tolas' : 'Grams'}
                    </label>
                    <span className="text-[11px] text-stone-400">
                      Value: {currency} {formatNumber(wealthCalculations.silverVal)}
                    </span>
                  </div>
                  <div className="mb-2 flex rounded-xl bg-stone-950 border border-stone-800 p-0.5">
                    <button type="button" onClick={() => setSilverInputMode('quantity')}
                      className={`flex-1 rounded-lg px-2 py-1 text-[10px] font-bold ${silverInputMode === 'quantity' ? 'bg-emerald-600 text-white' : 'text-stone-400'}`}>Quantity</button>
                    <button type="button" onClick={() => setSilverInputMode('value')}
                      className={`flex-1 rounded-lg px-2 py-1 text-[10px] font-bold ${silverInputMode === 'value' ? 'bg-emerald-600 text-white' : 'text-stone-400'}`}>Direct Value</button>
                  </div>
                  {silverInputMode === 'quantity' ? (
                  <input
                    type="text"
                    inputMode="decimal"
                    value={silverWeight}
                    onChange={(e) => updateZakatField('silverWeight', e.target.value, setSilverWeight)}
                    onWheel={(e) => e.currentTarget.blur()}
                    placeholder={`e.g. 60 ${weightUnit}`}
                    className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-emerald-500 text-white text-sm focus:outline-none"
                  />
                  ) : (
                    <input
                      type="text"
                      inputMode="decimal"
                      value={silverDirectValue}
                      onChange={(e) => updateZakatField('silverValue', e.target.value, setSilverDirectValue)}
                      onWheel={(e) => e.currentTarget.blur()}
                      placeholder={`e.g. ${currency} 50000`}
                      className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-emerald-500 text-white text-sm focus:outline-none"
                    />
                  )}
                  {(zakatFieldErrors.silverWeight || zakatFieldErrors.silverValue) && (
                    <p className="mt-1 text-[10px] text-rose-300">{zakatFieldErrors.silverWeight || zakatFieldErrors.silverValue}</p>
                  )}
                </div>

                {/* Cash in Hand */}
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Cash in Hand &amp; Wallets ({currency})
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={cashInHand}
                    onChange={(e) => updateZakatField('cashInHand', e.target.value, setCashInHand)}
                    onWheel={(e) => e.currentTarget.blur()}
                    placeholder="e.g. 50000"
                    className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-emerald-500 text-white text-sm focus:outline-none"
                  />
                  {zakatFieldErrors.cashInHand && <p className="mt-1 text-[10px] text-rose-300">{zakatFieldErrors.cashInHand}</p>}
                </div>

                {/* Bank Accounts */}
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Cash in Bank Accounts &amp; Savings ({currency})
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={cashInBank}
                    onChange={(e) => updateZakatField('cashInBank', e.target.value, setCashInBank)}
                    onWheel={(e) => e.currentTarget.blur()}
                    placeholder="e.g. 350000"
                    className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-emerald-500 text-white text-sm focus:outline-none"
                  />
                  {zakatFieldErrors.cashInBank && <p className="mt-1 text-[10px] text-rose-300">{zakatFieldErrors.cashInBank}</p>}
                </div>

                {/* Business Inventory */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-stone-300">
                      Business Goods for Sale (مالِ تجارت) ({currency})
                    </label>
                    <span className="text-[10px] text-stone-500">Wholesale market value</span>
                  </div>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={businessInventory}
                    onChange={(e) => updateZakatField('businessInventory', e.target.value, setBusinessInventory)}
                    onWheel={(e) => e.currentTarget.blur()}
                    placeholder="e.g. 200000"
                    className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-emerald-500 text-white text-sm focus:outline-none"
                  />
                  {zakatFieldErrors.businessInventory && <p className="mt-1 text-[10px] text-rose-300">{zakatFieldErrors.businessInventory}</p>}
                </div>

                {/* Loans Receivable */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-stone-300">
                      Loans Given to Others Expected to be Returned ({currency})
                    </label>
                  </div>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={loansReceivable}
                    onChange={(e) => updateZakatField('loansReceivable', e.target.value, setLoansReceivable)}
                    onWheel={(e) => e.currentTarget.blur()}
                    placeholder="e.g. 50000"
                    className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-emerald-500 text-white text-sm focus:outline-none"
                  />
                  {zakatFieldErrors.loansReceivable && <p className="mt-1 text-[10px] text-rose-300">{zakatFieldErrors.loansReceivable}</p>}
                </div>

                {/* Other Liquid Assets */}
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Other Investments / Shares / Prize Bonds ({currency})
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={otherInvestments}
                    onChange={(e) => updateZakatField('otherInvestments', e.target.value, setOtherInvestments)}
                    onWheel={(e) => e.currentTarget.blur()}
                    placeholder="e.g. 100000"
                    className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-emerald-500 text-white text-sm focus:outline-none"
                  />
                  {zakatFieldErrors.otherInvestments && <p className="mt-1 text-[10px] text-rose-300">{zakatFieldErrors.otherInvestments}</p>}
                </div>
              </div>
            </div>

            {/* Right: Deductions (Debts & Liabilities) + Calculation Result */}
            <div className="space-y-6">
              {/* Immediate Debts & Deductions Card */}
              <div className="rounded-2xl bg-stone-900 border border-rose-950/60 p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                    <TrendingDown className="w-4 h-4" />
                    2. Immediate Deductions (واجب الاداء قرضے)
                  </span>
                  <span className="text-[10px] text-stone-400">Must be deducted before 2.5%</span>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-medium text-stone-300">
                        Immediate Debts Owed to Others ({currency})
                      </label>
                      <span className="text-[10px] text-stone-500">Short-term liabilities due now</span>
                    </div>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={immediateDebts}
                      onChange={(e) => updateZakatField('immediateDebts', e.target.value, setImmediateDebts)}
                      onWheel={(e) => e.currentTarget.blur()}
                      placeholder="e.g. 40000"
                      className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-rose-500 text-white text-sm focus:outline-none"
                    />
                    {zakatFieldErrors.immediateDebts && <p className="mt-1 text-[10px] text-rose-300">{zakatFieldErrors.immediateDebts}</p>}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-medium text-stone-300">
                        Pending Overdue Bills / Employee Salaries Due ({currency})
                      </label>
                    </div>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={billsDue}
                      onChange={(e) => updateZakatField('billsDue', e.target.value, setBillsDue)}
                      onWheel={(e) => e.currentTarget.blur()}
                      placeholder="e.g. 25000"
                      className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-rose-500 text-white text-sm focus:outline-none"
                    />
                    {zakatFieldErrors.billsDue && <p className="mt-1 text-[10px] text-rose-300">{zakatFieldErrors.billsDue}</p>}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-stone-950 border border-stone-800/80 text-[11px] text-stone-400 flex items-start gap-2">
                  <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Islamic Fiqh Rule:</strong> Long-term future debts (e.g., 20-year home mortgages) are NOT fully deducted. Only the immediate installment due for the current year is subtracted.
                  </span>
                </div>
              </div>

              {/* Live Calculation Output Card */}
              <div className="rounded-2xl bg-gradient-to-br from-stone-900 to-stone-950 border-2 border-emerald-500/40 p-5 space-y-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-stone-800 pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Calculator className="w-4 h-4" />
                    Zakat Calculation Summary
                  </span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    (zakatResult?.nisab_reached ?? wealthCalculations.isNisabReached)
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                      : 'bg-stone-800 text-stone-400'
                  }`}>
                    {(zakatResult?.nisab_reached ?? wealthCalculations.isNisabReached)
                      ? '✅ Nisab Reached (Zakat Fard)'
                      : 'ℹ️ Below Nisab'}
                  </span>
                </div>

                {/* Mathematical Step-by-Step Breakdown */}
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-stone-800/50">
                    <span className="text-stone-400">{t('Total Gross Assets')}:</span>
                    <span className="font-semibold text-white">
                      {currency} {zakatResult ? formatExact(zakatResult.total_assets) : formatNumber(wealthCalculations.totalGross)}
                    </span>
                  </div>

                  <div className="flex justify-between py-1 border-b border-stone-800/50">
                    <span className="text-rose-400">{t('Deductions')}:</span>
                    <span className="font-semibold text-rose-300">
                      - {currency} {zakatResult ? formatExact(zakatResult.liabilities) : formatNumber(wealthCalculations.totalDeductions)}
                    </span>
                  </div>

                  <div className="flex justify-between py-1.5 border-b border-stone-800 font-bold">
                    <span className="text-stone-200">{t('Net Wealth')}:</span>
                    <span className="text-emerald-300">
                      {currency} {zakatResult ? formatExact(zakatResult.net_wealth) : formatNumber(wealthCalculations.netEligibleWealth)}
                    </span>
                  </div>

                  <div className="flex justify-between py-1 text-stone-400 text-[11px]">
                    <span>{zakatResult?.nisab_standard === 'gold' || nisabStandard === 'gold'
                      ? 'Gold Nisab Threshold:'
                      : 'Silver Nisab Threshold:'}</span>
                    <span>{currency} {zakatResult ? formatExact(zakatResult.nisab_threshold) : formatNumber(currentNisabValue)}</span>
                  </div>
                </div>
                {zakatChecked && (
                  <div className={`rounded-2xl border p-4 text-center ${
                    (zakatResult?.nisab_reached ?? wealthCalculations.isNisabReached)
                      ? 'border-emerald-500/60 bg-emerald-950/70'
                      : 'border-amber-500/60 bg-amber-950/50'
                  }`} role="status" aria-live="polite">
                    <div className={`text-lg sm:text-xl font-black tracking-wide ${
                      (zakatResult?.nisab_reached ?? wealthCalculations.isNisabReached)
                        ? 'text-emerald-300'
                        : 'text-amber-300'
                    }`}>
                      {(zakatResult?.nisab_reached ?? wealthCalculations.isNisabReached)
                        ? `${t('ELIGIBLE')} (${t('Sahib-e-Nisab')})`
                        : t('NOT ELIGIBLE')}
                    </div>
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                      <div className="rounded-xl bg-stone-950/70 px-3 py-2">
                        <div className="text-stone-400">{t('Net Wealth')}</div>
                        <div className="font-bold text-white">{currency} {
                          zakatResult ? formatExact(zakatResult.net_wealth) : formatExact(wealthCalculations.netEligibleWealth)
                        }</div>
                      </div>
                      <div className="rounded-xl bg-stone-950/70 px-3 py-2">
                        <div className="text-stone-400">{t('Nisab Threshold')}</div>
                        <div className="font-bold text-white">{currency} {
                          zakatResult ? formatExact(zakatResult.nisab_threshold) : formatExact(currentNisabValue)
                        }</div>
                      </div>
                      <div className="rounded-xl bg-stone-950/70 px-3 py-2">
                        <div className="text-stone-400">
                          {(zakatResult?.nisab_reached ?? wealthCalculations.isNisabReached)
                            ? t('Zakat Due')
                            : t('Remaining Shortfall')}
                        </div>
                        <div className="font-bold text-white">{currency} {
                          (zakatResult?.nisab_reached ?? wealthCalculations.isNisabReached)
                            ? formatExact(zakatResult?.zakat_due ?? wealthCalculations.zakatDue)
                            : formatExact(zakatResult
                                ? Math.max(0, zakatResult.nisab_threshold - zakatResult.net_wealth)
                                : wealthCalculations.nisabShortfall)
                        }</div>
                      </div>
                    </div>
                    {!(zakatResult?.nisab_reached ?? wealthCalculations.isNisabReached) && (
                      <div className="mt-2 text-sm font-extrabold text-rose-300">
                        {t('Zakat Due')}: {currency} 0
                      </div>
                    )}
                  </div>
                )}
                {zakatResult && (
                  <div className="grid grid-cols-2 gap-2 rounded-xl border border-stone-800 bg-stone-950/60 p-3 text-[11px]">
                    {Object.entries(zakatResult.asset_breakdown).map(([name, value]) => (
                      <div key={name} className="flex items-center justify-between gap-2">
                        <span className="text-stone-400 capitalize">{name.replaceAll('_', ' ')}</span>
                        <span className="font-semibold text-stone-200">{currency} {formatExact(value)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Final Due Amount Highlight */}
                <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/50 p-4 text-center space-y-1">
                  <div className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                    Total Zakat Payable (2.5% Rate)
                  </div>
                  <div className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                    {currency} {zakatResult ? formatExact(zakatResult.zakat_due) : formatNumber(wealthCalculations.zakatDue)}
                  </div>
                  {(zakatResult?.zakat_due ?? wealthCalculations.zakatDue) > 0 && (
                    <div className="text-xs text-emerald-300/80 pt-1">
                      Equivalent to ~{currency} {formatNumber((zakatResult?.zakat_due ?? wealthCalculations.zakatDue) / 12)} per month
                    </div>
                  )}
                </div>

                {zakatError && <p role="alert" className="text-xs text-rose-300">{zakatError}</p>}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCalculateZakat}
                    disabled={zakatLoading}
                    className="flex-1 py-2 px-3 rounded-xl border border-emerald-500/50 bg-emerald-950/70 hover:bg-emerald-900/80 disabled:opacity-50 text-emerald-200 text-xs font-bold flex items-center justify-center gap-2"
                  >
                    {zakatLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                    {zakatLoading ? t('Calculating...') : t('Check Eligibility')}
                  </button>
                  <button
                    type="button"
                    onClick={handleCalculateZakat}
                    disabled={zakatLoading}
                    className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    {zakatLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
                    {zakatLoading ? t('Calculating...') : t('Calculate with Server')}
                  </button>
                  <button
                    onClick={() => handleCopyReceipt(`ZAKAT CALCULATION SUMMARY:\nTotal Gross Assets: ${currency} ${zakatResult ? formatExact(zakatResult.total_assets) : formatNumber(wealthCalculations.totalGross)}\nLiabilities: ${currency} ${zakatResult ? formatExact(zakatResult.liabilities) : formatNumber(wealthCalculations.totalDeductions)}\nNet Wealth: ${currency} ${zakatResult ? formatExact(zakatResult.net_wealth) : formatNumber(wealthCalculations.netEligibleWealth)}\nNisab Threshold: ${currency} ${zakatResult ? formatExact(zakatResult.nisab_threshold) : formatNumber(currentNisabValue)}\nStatus: ${(zakatResult?.nisab_reached ?? wealthCalculations.isNisabReached) ? 'Nisab Reached (Fard)' : 'Below Nisab'}\nTOTAL ZAKAT DUE (2.5%): ${currency} ${zakatResult ? formatExact(zakatResult.zakat_due) : formatNumber(wealthCalculations.zakatDue)}`)}
                    className="flex-1 py-2 px-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors border border-stone-700"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{t('Copy Summary')}</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => setActiveTab('opinion')}
                    className="py-2 px-3 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center justify-center space-x-1 transition-colors"
                  >
                    <span>{t('Ask AI')}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. AGRICULTURAL USHR SECTION */}
      {/* ========================================================================= */}
      {activeSubTab === 'ushr' && (
        <div className="space-y-6">
          {/* Ushr Rules Banner */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 10% Natural Card */}
            <div className={`rounded-2xl border p-5 space-y-2 transition-all ${
              irrigationType === 'natural'
                ? 'bg-emerald-950/40 border-emerald-500 shadow-lg shadow-emerald-950/40'
                : 'bg-stone-900 border-stone-800'
            }`}>
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase flex items-center gap-1.5">
                  <CloudRain className="w-3.5 h-3.5" /> 10% (عشر کامل)
                </span>
                <span className="text-xs text-stone-400">One-Tenth</span>
              </div>
              <h3 className="text-base font-bold text-white">Naturally Irrigated Crops</h3>
              <p className="text-xs text-stone-300 leading-relaxed">
                Crops watered by natural rainfall, rivers, springs, or natural flood water without mechanical fuel, electricity, or purchased water costs.
              </p>
              <button
                type="button"
                onClick={() => setIrrigationType('natural')}
                className={`w-full mt-2 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  irrigationType === 'natural'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-800 text-stone-300 hover:bg-stone-750'
                }`}
              >
                {irrigationType === 'natural' ? 'Selected (10% Rate Active)' : 'Select Natural (10%)'}
              </button>
            </div>

            {/* 5% Artificial Card */}
            <div className={`rounded-2xl border p-5 space-y-2 transition-all ${
              irrigationType === 'artificial'
                ? 'bg-emerald-950/40 border-emerald-500 shadow-lg shadow-emerald-950/40'
                : 'bg-stone-900 border-stone-800'
            }`}>
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-xs font-bold uppercase flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5" /> 5% (نصف عشر)
                </span>
                <span className="text-xs text-stone-400">One-Twentieth</span>
              </div>
              <h3 className="text-base font-bold text-white">Artificially Irrigated Crops</h3>
              <p className="text-xs text-stone-300 leading-relaxed">
                Crops watered by tube-wells, canal water pumps, diesel generators, purchased tanker water, or intensive manual irrigation labor.
              </p>
              <button
                type="button"
                onClick={() => setIrrigationType('artificial')}
                className={`w-full mt-2 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  irrigationType === 'artificial'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-800 text-stone-300 hover:bg-stone-750'
                }`}
              >
                {irrigationType === 'artificial' ? 'Selected (5% Rate Active)' : 'Select Artificial (5%)'}
              </button>
            </div>
          </div>

          {/* Missing Details Warning Notice */}
          {!irrigationType && (
            <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs sm:text-sm flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
              <span>
                <strong>Calculation Rule:</strong> You must select your <strong>Method of Irrigation</strong> (Natural 10% vs Artificial 5%) and enter your harvest produce to compute the exact Ushr.
              </span>
            </div>
          )}

          {/* Crop Details & Calculation Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Harvest Inputs */}
            <div className="rounded-2xl bg-stone-900 border border-stone-800 p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-stone-800 pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <Wheat className="w-4 h-4" />
                  Crop Harvest Details (پیداوار و اخراجات)
                </span>
                <button
                  onClick={handleResetUshr}
                  className="text-[11px] text-stone-500 hover:text-stone-300 flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>

              <div className="space-y-3">
                {/* Crop Name */}
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">Crop Type / Produce</label>
                  <input
                    type="text"
                    value={cropName}
                    onChange={(e) => setCropName(e.target.value)}
                    placeholder="e.g. Wheat, Rice, Cotton, Mangoes..."
                    className="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-emerald-500 text-white text-sm focus:outline-none"
                  />
                </div>

                {/* Produce Quantity & Unit */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-stone-300 mb-1">
                      Harvested Quantity (کل پیداوار)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={harvestQuantity}
                      onChange={(e) => updateUshrField('harvestQuantity', e.target.value, setHarvestQuantity)}
                      onWheel={(e) => e.currentTarget.blur()}
                      placeholder="e.g. 200"
                      className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-emerald-500 text-white text-sm focus:outline-none"
                    />
                    {ushrFieldErrors.harvestQuantity && <p className="mt-1 text-[10px] text-rose-300">{ushrFieldErrors.harvestQuantity}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-300 mb-1">Unit</label>
                    <select
                      value={quantityUnit}
                      onChange={(e) => setQuantityUnit(e.target.value as any)}
                      className="w-full px-2 py-2 rounded-xl bg-stone-950 border border-stone-800 text-white text-xs font-medium focus:outline-none"
                    >
                      <option value="mann">Mann (Maund ~40kg)</option>
                      <option value="kg">Kilograms (kg)</option>
                      <option value="ton">Tons</option>
                    </select>
                  </div>
                </div>

                {/* Market Price per Unit */}
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Market Price per {quantityUnit.toUpperCase()} ({currency})
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={pricePerUnit}
                    onChange={(e) => updateUshrField('pricePerUnit', e.target.value, setPricePerUnit)}
                    onWheel={(e) => e.currentTarget.blur()}
                    placeholder="e.g. 3900"
                    className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-emerald-500 text-white text-sm focus:outline-none"
                  />
                  {ushrFieldErrors.pricePerUnit && <p className="mt-1 text-[10px] text-rose-300">{ushrFieldErrors.pricePerUnit}</p>}
                </div>

                {/* Irrigation selection radio */}
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1.5">
                    Irrigation Source (لازمی انتخاب)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setIrrigationType('natural')}
                      className={`p-2 rounded-xl border text-center transition-all ${
                        irrigationType === 'natural'
                          ? 'bg-emerald-950 border-emerald-500 text-white font-bold'
                          : 'bg-stone-950 border-stone-800 text-stone-400 hover:text-white'
                      }`}
                    >
                      <div className="text-xs">Natural</div>
                      <div className="text-[10px] text-emerald-400">10% Ushr</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIrrigationType('artificial')}
                      className={`p-2 rounded-xl border text-center transition-all ${
                        irrigationType === 'artificial'
                          ? 'bg-emerald-950 border-emerald-500 text-white font-bold'
                          : 'bg-stone-950 border-stone-800 text-stone-400 hover:text-white'
                      }`}
                    >
                      <div className="text-xs">Artificial</div>
                      <div className="text-[10px] text-teal-400">5% Ushr</div>
                    </button>

                  </div>
                </div>

                {/* Deductible harvesting / rental expenses */}
                <div>
                  <label className="block text-xs font-medium text-stone-300 mb-1">
                    Deductible Harvesting Costs (if permissible in your Fiqh) ({currency})
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={agriculturalDebts}
                    onChange={(e) => updateUshrField('agriculturalDebts', e.target.value, setAgriculturalDebts)}
                    onWheel={(e) => e.currentTarget.blur()}
                    placeholder="e.g. 20000"
                    className="amount-input w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-800 focus:border-emerald-500 text-white text-sm focus:outline-none"
                  />
                  {ushrFieldErrors.agriculturalDebts && <p className="mt-1 text-[10px] text-rose-300">{ushrFieldErrors.agriculturalDebts}</p>}
                </div>
              </div>
            </div>

            {/* Right: Step-by-Step Ushr Mathematical Result Card */}
            <div className="rounded-2xl bg-gradient-to-br from-stone-900 to-stone-950 border-2 border-emerald-500/40 p-5 space-y-4 shadow-xl flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-stone-800 pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Calculator className="w-4 h-4" />
                    Ushr Calculation Breakdown
                  </span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-950 text-emerald-300 border border-emerald-500/30">
                    {irrigationType
                      ? `${((ushrResult?.ushr_rate ?? ushrCalculations.rate) * 100).toFixed(1)}% Applied`
                      : 'Pending Selection'}
                  </span>
                </div>

                {/* Steps */}
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-stone-800/50">
                    <span className="text-stone-400">Total Produce Quantity:</span>
                    <span className="font-semibold text-white">
                      {ushrCalculations.qty} {quantityUnit}
                    </span>
                  </div>

                  <div className="flex justify-between py-1 border-b border-stone-800/50">
                    <span className="text-stone-400">Gross Harvest Market Value:</span>
                    <span className="font-semibold text-white">
                      {currency} {ushrResult?.crop_value !== null && ushrResult?.crop_value !== undefined
                        ? formatExact(ushrResult.crop_value)
                        : formatNumber(ushrCalculations.totalProduceValue)}
                    </span>
                  </div>

                  {ushrCalculations.deductibleExpense > 0 && !ushrResult && (
                    <div className="flex justify-between py-1 border-b border-stone-800/50">
                      <span className="text-rose-400">Less Direct Expenses:</span>
                      <span className="font-semibold text-rose-300">
                        - {currency} {formatNumber(ushrCalculations.deductibleExpense)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between py-1.5 border-b border-stone-800 font-bold">
                    <span className="text-stone-200">Applicable Ushr Formula:</span>
                    <span className="text-emerald-300">
                      {irrigationType
                        ? `Harvest × ${((ushrResult?.ushr_rate ?? ushrCalculations.rate) * 100)}%`
                        : 'Select irrigation'}
                    </span>
                  </div>
                </div>

                {/* Final Ushr Due Card */}
                <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/50 p-4 space-y-2 text-center">
                  <div className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                    Total Ushr Due for {cropName}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-emerald-900/60">
                    <div className="p-2 rounded-lg bg-stone-950/80">
                      <div className="text-[11px] text-stone-400">In Crop Quantity</div>
                      <div className="text-lg font-extrabold text-white">
                        {ushrResult?.ushr_due_weight !== null && ushrResult?.ushr_due_weight !== undefined
                          ? formatExact(ushrResult.ushr_due_weight)
                          : formatNumber(ushrCalculations.ushrDueInQuantity)} <span className="text-xs font-normal text-emerald-300">{quantityUnit}</span>
                      </div>
                    </div>

                    <div className="p-2 rounded-lg bg-stone-950/80">
                      <div className="text-[11px] text-stone-400">In Currency Value</div>
                      <div className="text-lg font-extrabold text-emerald-400">
                        {currency} {ushrResult?.ushr_due_value !== null && ushrResult?.ushr_due_value !== undefined
                          ? formatExact(ushrResult.ushr_due_value)
                          : formatNumber(ushrCalculations.ushrDueInValue)}
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-stone-400 pt-1">
                    Payable on the harvest day: «وَآتُوا حَقَّهُ يَوْمَ حَصَادِهِ» (6:141)
                  </div>
                  {ushrResult && (
                    <div className="text-[10px] text-stone-500">
                      Backend calculation uses gross crop value; confirm any expense deductions with your scholar.
                    </div>
                  )}
                </div>
              </div>

              {ushrError && <p role="alert" className="text-xs text-rose-300">{ushrError}</p>}
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleCalculateUshr}
                  disabled={ushrLoading}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  {ushrLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
                  {ushrLoading ? 'Calculating...' : 'Calculate with Server'}
                </button>
                <button
                  onClick={() => handleCopyReceipt(`USHR CALCULATION SUMMARY:\nCrop: ${cropName}\nTotal Harvest Quantity: ${ushrCalculations.qty} ${quantityUnit}\nTotal Harvest Value: ${currency} ${ushrResult?.crop_value !== null && ushrResult?.crop_value !== undefined ? formatExact(ushrResult.crop_value) : formatNumber(ushrCalculations.totalProduceValue)}\nIrrigation Method: ${ushrCalculations.rateLabel}\nUSHR DUE IN QUANTITY: ${ushrResult?.ushr_due_weight !== null && ushrResult?.ushr_due_weight !== undefined ? formatExact(ushrResult.ushr_due_weight) : formatNumber(ushrCalculations.ushrDueInQuantity)} ${quantityUnit}\nUSHR DUE IN CURRENCY: ${currency} ${ushrResult?.ushr_due_value !== null && ushrResult?.ushr_due_value !== undefined ? formatExact(ushrResult.ushr_due_value) : formatNumber(ushrCalculations.ushrDueInValue)}`)}
                  className="flex-1 py-2 px-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors border border-stone-700"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Ushr Summary</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('opinion')}
                  className="py-2 px-3 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center justify-center space-x-1 transition-colors"
                >
                  <span>Ask AI</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. AUTHENTIC QURAN & TAFSEER CITATIONS ACCORDION */}
      {/* ========================================================================= */}
      <div className="rounded-2xl bg-stone-900 border border-stone-800 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-stone-800 pb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4" />
            Authentic Quranic &amp; Tafseer Ibn Kathir References
          </span>
          <span className="text-[11px] text-stone-500 font-mono">Surah At-Tawbah &amp; Surah Al-An'am</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Zakat Recipients Reference */}
          <div className="p-4 rounded-xl bg-stone-950 border border-stone-800/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300">Surah At-Tawbah [9:60]</span>
              <span className="text-[10px] bg-stone-800 px-1.5 py-0.5 rounded text-stone-400">The 8 Beneficiaries</span>
            </div>
            <div dir="rtl" className="text-base font-quran text-right text-emerald-100 leading-relaxed">
              إِنَّمَا الصَّدَقَاتُ لِلْفُقَرَاءِ وَالْمَسَاكِينِ وَالْعَامِلِينَ عَلَيْهَا وَالْمُؤَلَّفَةِ قُلُوبُهُمْ وَفِي الرِّقَابِ وَالْغَارِمِينَ وَفِي سَبِيلِ اللَّهِ وَابْنِ السَّبِيلِ ۖ فَرِيضَةً مِّنَ اللَّهِ
            </div>
            <p className="text-xs text-stone-300 italic">
              "Zakat expenditures are only for the poor, the needy, those employed to collect it, bringing hearts together, freeing captives, those in debt, in the cause of Allah, and the stranded traveler..."
            </p>
            <div className="text-[11px] text-stone-400 border-t border-stone-800/60 pt-1.5">
              <strong>Tafseer Ibn Kathir:</strong> Zakat cannot be given to any outside these eight divinely designated groups. It must not be used for general construction or public infrastructure.
            </div>
          </div>

          {/* Ushr Command Reference */}
          <div className="p-4 rounded-xl bg-stone-950 border border-stone-800/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-teal-300">Surah Al-An'am [6:141]</span>
              <span className="text-[10px] bg-stone-800 px-1.5 py-0.5 rounded text-stone-400">Ushr Obligation</span>
            </div>
            <div dir="rtl" className="text-base font-quran text-right text-emerald-100 leading-relaxed">
              كُلُوا مِن ثَمَرِهِ إِذَا أَثْمَرَ وَآتُوا حَقَّهُ يَوْمَ حَصَادِهِ ۖ وَلَا تُسْرِفُوا ۚ إِنَّهُ لَا يُحِبُّ الْمُسْرِفِينَ
            </div>
            <p className="text-xs text-stone-300 italic">
              "Eat of its fruit when it yields and give its due [zakat] on the day of its harvest. And be not excessive. Indeed, He does not like those who commit excess."
            </p>
            <div className="text-[11px] text-stone-400 border-t border-stone-800/60 pt-1.5">
              <strong>Tafseer Ibn Kathir:</strong> "Give its due on the day of its harvest" refers to Ushr. Ibn Abbas affirmed that agricultural zakat is due on the very day crops are harvested.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
