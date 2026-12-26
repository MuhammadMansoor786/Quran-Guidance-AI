import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { ApiError, apiPost } from '../utils/api.ts';
import {
  VERIFIED_HALAL_INGREDIENTS,
  HalalIngredientItem,
  lookupIngredientLocally,
  HalalStatus,
  getLocalizedHalalStatusLabel,
  getLocalizedHalalScientificSource,
  getLocalizedHalalIslamicRuling
} from '../data/halalIngredientsData.ts';
import {
  ShieldCheck,
  Search,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  FileText,
  Copy,
  BookOpen,
  ArrowRight,
  Send,
  Loader2,
  Info,
  Layers,
  FlaskConical,
  RefreshCw
} from 'lucide-react';

interface ParsedBatchItem {
  raw: string;
  matched: HalalIngredientItem | null;
  status: HalalStatus;
  statusLabel: string;
  emoji: '✅' | '❌' | '⚠️';
  scientificSource: string;
  islamicRuling: string;
}

export const Phase6HalalChecker: React.FC = () => {
  const { logout } = useAuth();
  const { t, isRTL, language } = useLanguage();
  const [activeSubTab, setActiveSubTab] = useState<'quick' | 'multi' | 'ai'>('quick');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'halal' | 'haram' | 'mashkook'>('all');
  const [selectedIngredient, setSelectedIngredient] = useState<HalalIngredientItem | null>(null);

  // Multi-ingredient text area
  const [batchText, setBatchText] = useState(
    'Sugar, Glucose Syrup, Gelatin, E471, Citric Acid, Carmine, Vegetable Oil, Natural Flavors'
  );
  const [batchResults, setBatchResults] = useState<ParsedBatchItem[] | null>(null);

  // AI live inquiry state
  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{
    status: 'Halal' | 'Haram' | 'Mushbooh / Doubtful';
    summary: string;
    reasoning: string;
    islamic_references: string[];
  } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Quick preset pills
  const presetQueries = [
    { label: 'E471', query: 'E471' },
    { label: 'Carmine (E120)', query: 'Carmine' },
    { label: 'Gelatin (E441)', query: 'Gelatin' },
    { label: 'L-Cysteine (E920)', query: 'E920' },
    { label: 'Pork Fat / Lard', query: 'Lard' },
    { label: 'Shellac (E904)', query: 'Shellac' },
    { label: 'Ethanol / Alcohol', query: 'Ethanol' },
    { label: 'Pectin (E440)', query: 'Pectin' },
    { label: 'Curcumin (E100)', query: 'E100' },
    { label: 'Soy Lecithin', query: 'Soy Lecithin' }
  ];

  // Filtered ingredients from static catalog
  const filteredCatalog = VERIFIED_HALAL_INGREDIENTS.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      (item.eCode && item.eCode.toLowerCase().includes(q)) ||
      item.aliases.some((a) => a.toLowerCase().includes(q)) ||
      item.scientificSource.toLowerCase().includes(q) ||
      item.islamicRuling.toLowerCase().includes(q)
    );
  });

  // Handle batch scan
  const handleAnalyzeBatch = () => {
    if (!batchText.trim()) return;

    // Split by commas, semicolons, parentheses, or newlines
    const rawTokens = batchText
      .split(/[,;\n()]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 1 && !/^(ingredients|contains|may contain|water)$/i.test(t));

    const results: ParsedBatchItem[] = rawTokens.map((token) => {
      const lookup = lookupIngredientLocally(token);
      return {
        raw: token,
        matched: lookup.matchedItem,
        status: lookup.status,
        statusLabel: lookup.statusLabel,
        emoji: lookup.emoji,
        scientificSource: lookup.scientificSource,
        islamicRuling: lookup.islamicRuling
      };
    });

    setBatchResults(results);
  };

  // Overall batch verdict calculation
  const getOverallBatchVerdict = () => {
    if (!batchResults || batchResults.length === 0) return null;
    const hasHaram = batchResults.some((item) => item.status === 'haram');
    if (hasHaram) {
      return {
        status: 'haram',
        emoji: '❌',
        title: 'Contains Haram Ingredients',
        badgeClass: 'bg-rose-950/80 border-rose-500/50 text-rose-300',
        summary:
          'One or more ingredients in this product are strictly prohibited under Islamic law (e.g. pork derivatives, insect extracts like Carmine, or added intoxicants).'
      };
    }
    const hasMashkook = batchResults.some((item) => item.status === 'mashkook');
    if (hasMashkook) {
      return {
        status: 'mashkook',
        emoji: '⚠️',
        title: 'Contains Mashkook (Doubtful) Ingredients',
        badgeClass: 'bg-amber-950/80 border-amber-500/50 text-amber-300',
        summary:
          'Contains ingredients that can be either plant-based or animal-based (such as E471, Glycerin, or Unspecified Gelatin). Verify with the manufacturer whether they use 100% vegetable/Halal sources.'
      };
    }
    return {
      status: 'halal',
      emoji: '✅',
      title: 'All Identified Ingredients Are Halal',
      badgeClass: 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300',
      summary:
        'All identified ingredients are 100% plant-based, mineral, or synthetic. None of the listed additives originate from swine or prohibited animal sources.'
    };
  };

  // Handle AI live check inquiry
  const handleAiCheck = async () => {
    if (!aiQuery.trim()) return;
    setAiLoading(true);
    setAiResult(null);
    setAiError(null);

    try {
      const data = await apiPost<{
        status: 'Halal' | 'Haram' | 'Mushbooh / Doubtful';
        summary: string;
        reasoning: string;
        islamic_references: string[];
      }>('/api/halal-check', { query: aiQuery.trim(), language }, language);
      setAiResult(data);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        logout('Your session expired. Please sign in again.');
        return;
      }
      setAiError(error instanceof Error ? error.message : 'Unable to assess this ingredient. Please try again.');
    } finally {
      setAiLoading(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const batchVerdict = getOverallBatchVerdict();

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="max-w-6xl mx-auto space-y-7 pb-12">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-950/70 via-stone-900 to-amber-950/60 border border-emerald-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{t('Phase 6 — Halal / Haram Ingredient & E-Code Checker')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center space-x-2">
              <span>{t('Halal Ingredient Checker')}</span>
            </h1>
            <p className="text-sm text-stone-300 max-w-2xl font-sans leading-relaxed">
              {t('Halal Checker intro')}
            </p>
          </div>

          <div className="bg-stone-950/90 border border-stone-800 rounded-2xl p-4 text-xs space-y-1.5 w-full md:w-auto">
            <div className="text-stone-400 font-semibold uppercase tracking-wider text-[10px]">
              Three Distinct Rulings
            </div>
            <div className="flex items-center space-x-3 text-xs">
              <span className="text-emerald-400 font-bold">✅ Halal</span>
              <span className="text-rose-400 font-bold">❌ Haram</span>
              <span className="text-amber-400 font-bold">⚠️ Mashkook</span>
            </div>
            <div className="text-[11px] text-stone-400 pt-0.5 font-urdu">
              تحقیقِ حلال و طیب بمطابق شریعتِ اسلامیہ
            </div>
          </div>
        </div>
      </div>

      {/* Mode Navigation Tabs */}
      <div className="flex items-center space-x-2 bg-stone-900/90 p-1.5 rounded-2xl border border-stone-800 w-full sm:w-fit overflow-x-auto">
        <button
          onClick={() => setActiveSubTab('quick')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeSubTab === 'quick'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/40'
              : 'text-stone-400 hover:text-stone-200'
          }`}
        >
          <Search className="w-3.5 h-3.5" />
          <span>{t('E-Code & Chemical Catalog')}</span>
        </button>

        <button
          onClick={() => setActiveSubTab('multi')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeSubTab === 'multi'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/40'
              : 'text-stone-400 hover:text-stone-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{t('Multi-Ingredient Label Scanner')}</span>
        </button>

        <button
          onClick={() => setActiveSubTab('ai')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
            activeSubTab === 'ai'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/40'
              : 'text-stone-400 hover:text-stone-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{t('Ask AI Halal Checker')}</span>
        </button>
      </div>

      {/* Important Islamic Rule Banner */}
      <div className="bg-stone-900 border border-stone-800/80 rounded-2xl p-4 flex items-start space-x-3 text-xs text-stone-300">
        <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <strong className="text-white">Important Brand & Scholarly Discipline:</strong>
          <p className="text-stone-400 leading-relaxed">
            Specific brand products are not declared strictly halal or haram unless the constituent ingredient itself is universally one or the other. When an ingredient has dual origins (plant vs animal tallow), it is categorized as <strong className="text-amber-400">⚠️ Mashkook (Doubtful)</strong> until source verification or Halal certification is confirmed.
          </p>
        </div>
      </div>

      {/* SUB-TAB 1: Quick Search & E-Code Catalog */}
      {activeSubTab === 'quick' && (
        <div className="space-y-6">
          {/* Search bar & Filter */}
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-4 top-3.5" />
              <input
                type="text"
                placeholder={t('Halal search placeholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-stone-950 border border-stone-700 text-white text-xs sm:text-sm focus:outline-none focus:border-emerald-500 shadow-inner"
              />
            </div>

            {/* Quick preset chips */}
            <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
              <span className="text-[11px] text-stone-400 whitespace-nowrap font-semibold">
                Quick Test:
              </span>
              {presetQueries.map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => setSearchQuery(preset.query)}
                  className="px-2.5 py-1 rounded-lg text-xs bg-stone-800 hover:bg-stone-750 text-stone-300 hover:text-white border border-stone-700 whitespace-nowrap transition-all"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Status Category Filter Tabs */}
            <div className="flex items-center space-x-2 pt-2 border-t border-stone-800/80">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  statusFilter === 'all'
                    ? 'bg-stone-700 text-white'
                    : 'bg-stone-950 text-stone-400 hover:text-stone-200 border border-stone-800'
                }`}
              >
                All Verified ({VERIFIED_HALAL_INGREDIENTS.length})
              </button>
              <button
                onClick={() => setStatusFilter('halal')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1 ${
                  statusFilter === 'halal'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-stone-950 text-stone-400 hover:text-emerald-300 border border-stone-800'
                }`}
              >
                <span>{t('Halal (Permissible)')}</span>
              </button>
              <button
                onClick={() => setStatusFilter('haram')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1 ${
                  statusFilter === 'haram'
                    ? 'bg-rose-600 text-white shadow-md'
                    : 'bg-stone-950 text-stone-400 hover:text-rose-300 border border-stone-800'
                }`}
              >
                <span>{t('Haram (Forbidden)')}</span>
              </button>
              <button
                onClick={() => setStatusFilter('mashkook')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1 ${
                  statusFilter === 'mashkook'
                    ? 'bg-amber-600 text-stone-950 shadow-md'
                    : 'bg-stone-950 text-stone-400 hover:text-amber-300 border border-stone-800'
                }`}
              >
                <span>{t('Mashkook (Doubtful)')}</span>
              </button>
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCatalog.length === 0 ? (
              <div className="col-span-full bg-stone-900 border border-stone-800 rounded-3xl p-10 text-center text-stone-400 space-y-3">
                <HelpCircle className="w-8 h-8 text-stone-500 mx-auto" />
                <h4 className="text-base font-bold text-white">{t('Ingredient Not in Instant Catalog')}</h4>
                <p className="text-xs max-w-md mx-auto">
                  Try our live AI Halal Checker tab or enter an E-code number (e.g. E471, E120, E441) to analyze its scientific source.
                </p>
                <button
                  onClick={() => {
                    setAiQuery(searchQuery);
                    setActiveSubTab('ai');
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center space-x-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Analyze "{searchQuery}" with AI Halal Checker</span>
                </button>
              </div>
            ) : (
              filteredCatalog.map((item) => {
                const isHalal = item.status === 'halal';
                const isHaram = item.status === 'haram';
                const isMashkook = item.status === 'mashkook';

                const badgeBg = isHalal
                  ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                  : isHaram
                  ? 'bg-rose-950/80 border-rose-500/50 text-rose-300'
                  : 'bg-amber-950/80 border-amber-500/50 text-amber-300';

                return (
                  <div
                    key={item.id}
                    className="bg-stone-900 border border-stone-800 rounded-2xl p-5 shadow-lg space-y-4 hover:border-stone-700 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      {/* Card Header */}
                      <div className="flex items-start justify-between gap-2 border-b border-stone-800 pb-3">
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="text-lg">{item.emoji}</span>
                            <h3 className="text-base font-bold text-white leading-tight">
                              {item.name}
                            </h3>
                          </div>
                          {item.eCode && (
                            <span className="text-[11px] font-mono text-emerald-400 font-semibold mt-0.5 block">
                              E-Number: {item.eCode}
                            </span>
                          )}
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${badgeBg}`}
                        >
                          {getLocalizedHalalStatusLabel(item, language)}
                        </span>
                      </div>

                      {/* Scientific Source */}
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center space-x-1.5 text-stone-300 font-semibold">
                          <FlaskConical className="w-3.5 h-3.5 text-amber-400" />
                          <span>{t('Scientific / General Source')}:</span>
                        </div>
                        <p className="text-stone-300 leading-relaxed bg-stone-950/60 p-2.5 rounded-xl border border-stone-800/80">
                          {getLocalizedHalalScientificSource(item, language)}
                        </p>
                      </div>

                      {/* Islamic Ruling */}
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center space-x-1.5 text-emerald-400 font-semibold">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{t('Islamic Dietary Ruling')}:</span>
                        </div>
                        <p className="text-stone-200 leading-relaxed bg-stone-950/40 p-2.5 rounded-xl border border-stone-800/60">
                          {getLocalizedHalalIslamicRuling(item, language)}
                        </p>
                      </div>

                      {/* Common products */}
                      <div className="text-[11px] text-stone-400">
                        <strong className="text-stone-300">Common in:</strong>{' '}
                        {item.commonProducts.join(', ')}
                      </div>
                    </div>

                    {/* Footer reference & copy */}
                    <div className="pt-3 border-t border-stone-800/80 flex items-center justify-between text-[11px] text-stone-400">
                      <span className="truncate max-w-[260px] text-stone-400" title={item.quranHadithReference}>
                        {item.quranHadithReference}
                      </span>
                      <button
                        onClick={() =>
                          copyToClipboard(
                            `${item.emoji} ${item.name} (${item.eCode || ''})\nStatus: ${item.statusLabel}\nSource: ${item.scientificSource}\nRuling: ${item.islamicRuling}\nRef: ${item.quranHadithReference}`,
                            item.id
                          )
                        }
                        className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white"
                        title="Copy details"
                      >
                        {copiedId === item.id ? (
                          <span className="text-[10px] text-emerald-400 font-bold px-1">Copied!</span>
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: Multi-Ingredient Label Scanner */}
      {activeSubTab === 'multi' && (
        <div className="space-y-6">
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 sm:p-7 shadow-xl space-y-4">
            <div className="flex items-center space-x-2 text-white font-bold text-base">
              <Layers className="w-5 h-5 text-emerald-400" />
              <span>Full Ingredient Label Scanner</span>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed">
              Copy and paste the entire ingredient list from any snack, food wrapper, or canned item below. The engine splits every ingredient and cross-checks with our certified Islamic dietary database.
            </p>

            <textarea
              rows={4}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              placeholder="e.g. Sugar, Vegetable Oil, E471, Gelatin, Carmine E120, Citric Acid, Wheat Flour, Salt..."
              className="w-full p-4 rounded-2xl bg-stone-950 border border-stone-700 text-white text-xs sm:text-sm focus:outline-none focus:border-emerald-500 font-mono shadow-inner"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center space-x-2">
                <span className="text-xs text-stone-400">Sample labels:</span>
                <button
                  onClick={() =>
                    setBatchText(
                      'Corn Syrup, Sugar, Gelatin, Modified Food Starch, Citric Acid, Apple Juice, Carmine E120, Carnauba Wax'
                    )
                  }
                  className="px-2.5 py-1 text-[11px] rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300"
                >
                  Gummy Candy
                </button>
                <button
                  onClick={() =>
                    setBatchText(
                      'Enriched Flour, Water, Yeast, Mono- and Diglycerides E471, L-cysteine, Soybean Oil, Salt'
                    )
                  }
                  className="px-2.5 py-1 text-[11px] rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300"
                >
                  Packaged Bread
                </button>
                <button
                  onClick={() =>
                    setBatchText(
                      'Potatoes, Sunflower Oil, Salt, Citric Acid, Curcumin E100, Pectin, Natural Spices'
                    )
                  }
                  className="px-2.5 py-1 text-[11px] rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300"
                >
                  Halal Veg Chips
                </button>
              </div>

              <button
                onClick={handleAnalyzeBatch}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold flex items-center space-x-2 shadow-lg shadow-emerald-950/40 transition-all active:scale-95"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Analyze Full Ingredients List</span>
              </button>
            </div>
          </div>

          {/* Overall Verdict Banner */}
          {batchVerdict && (
            <div className={`p-6 rounded-3xl border shadow-2xl space-y-3 ${batchVerdict.badgeClass}`}>
              <div className="flex items-center space-x-3">
                <span className="text-3xl">{batchVerdict.emoji}</span>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider opacity-80">
                    Product Scan Result
                  </div>
                  <h3 className="text-xl font-extrabold text-white">{batchVerdict.title}</h3>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-stone-200 leading-relaxed font-sans">
                {batchVerdict.summary}
              </p>
            </div>
          )}

          {/* Breakdown Table/Cards */}
          {batchResults && batchResults.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-stone-300">
                Item-by-Item Breakdown ({batchResults.length} Ingredients Detected):
              </h4>

              <div className="space-y-3">
                {batchResults.map((item, idx) => {
                  const isHalal = item.status === 'halal';
                  const isHaram = item.status === 'haram';

                  const cardBorder = isHalal
                    ? 'border-emerald-500/30 bg-stone-900/90'
                    : isHaram
                    ? 'border-rose-500/40 bg-stone-900/95'
                    : 'border-amber-500/40 bg-stone-900/95';

                  return (
                    <div
                      key={idx}
                      className={`p-4 sm:p-5 rounded-2xl border ${cardBorder} shadow-md space-y-2.5`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className="text-lg">{item.emoji}</span>
                          <span className="font-bold text-sm text-white">{item.raw}</span>
                        </div>
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${
                            isHalal
                              ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
                              : isHaram
                              ? 'bg-rose-950/80 border-rose-500/40 text-rose-300'
                              : 'bg-amber-950/80 border-amber-500/40 text-amber-300'
                          }`}
                        >
                          {item.statusLabel}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-stone-300">
                        <div className="bg-stone-950/60 p-2.5 rounded-xl border border-stone-800">
                          <span className="text-[11px] font-semibold text-stone-400 block mb-0.5">
                            Scientific Source:
                          </span>
                          {item.scientificSource}
                        </div>
                        <div className="bg-stone-950/60 p-2.5 rounded-xl border border-stone-800">
                          <span className="text-[11px] font-semibold text-stone-400 block mb-0.5">
                            Islamic Dietary Law:
                          </span>
                          {item.islamicRuling}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: Live AI Halal Checker */}
      {activeSubTab === 'ai' && (
        <div className="space-y-6">
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
            <div className="flex items-center space-x-2 text-white font-bold text-base sm:text-lg">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              <span>Live AI Halal & Haram Ingredient Checker</span>
            </div>

            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Ask about any obscure food chemical, unknown E-code, cosmetic component, or specific additive. Results distinguish confirmed information from source-dependent uncertainty and include references when they can be verified.
            </p>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Ask e.g. 'Is E471 Halal?', 'What is Carmine E120 in food?', 'Is Gelatin permissible?', 'L-cysteine source'..."
                value={aiQuery}
                onChange={(e) => {
                  setAiQuery(e.target.value);
                  setAiResult(null);
                  setAiError(null);
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleAiCheck()}
                className="flex-1 px-4 py-3 rounded-2xl bg-stone-950 border border-stone-700 text-white text-xs sm:text-sm focus:outline-none focus:border-emerald-500 shadow-inner"
              />
              <button
                disabled={aiLoading || !aiQuery.trim()}
                onClick={handleAiCheck}
                className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 shrink-0 shadow-lg shadow-emerald-950/40"
              >
                {aiLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Check Ingredient</span>
                  </>
                )}
              </button>
            </div>
            {aiError && (
              <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
                {aiError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs text-stone-400">
              <span className="font-semibold">Suggested Questions:</span>
              <button
                onClick={() => {
                  setAiQuery('Is E471 Halal or Haram?');
                  setAiResult(null);
                  setAiError(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300"
              >
                Is E471 Halal or Haram?
              </button>
              <button
                onClick={() => {
                  setAiQuery('What is Carmine E120 and why is it Haram?');
                  setAiResult(null);
                  setAiError(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300"
              >
                Carmine E120 in candies
              </button>
              <button
                onClick={() => {
                  setAiQuery('Is bovine Gelatin Halal?');
                  setAiResult(null);
                  setAiError(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300"
              >
                Bovine Gelatin
              </button>
            </div>
          </div>

          {/* AI Result Card */}
          {aiResult && (
            <div className="bg-stone-900 border-2 border-emerald-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 animate-in fade-in duration-300">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-800 pb-4">
                <div className="flex items-center space-x-3">
                  <span className="text-3xl">
                    {aiResult.status === 'Halal' ? '✅' : aiResult.status === 'Haram' ? '❌' : '⚠️'}
                  </span>
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-white">
                      {aiQuery}
                    </h3>
                    <span
                      className={`inline-block px-3 py-0.5 rounded-full text-xs font-bold mt-1 border ${
                        aiResult.status === 'Halal'
                          ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                          : aiResult.status === 'Haram'
                          ? 'bg-rose-950 border-rose-500 text-rose-300'
                          : 'bg-amber-950 border-amber-500 text-amber-300'
                      }`}
                    >
                      {aiResult.status === 'Halal' && '✅ Halal (Permissible)'}
                      {aiResult.status === 'Haram' && '❌ Haram (Forbidden)'}
                      {aiResult.status === 'Mushbooh / Doubtful' && '⚠️ Mushbooh / Doubtful (Needs More Detail)'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() =>
                    copyToClipboard(
                      `${aiResult.status}\n${aiResult.summary}\n${aiResult.reasoning}\nReferences: ${aiResult.islamic_references.join('; ')}`,
                      'ai-result'
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 hover:text-white text-xs flex items-center space-x-1.5 self-end sm:self-auto border border-stone-700"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedId === 'ai-result' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              {/* Assessment Summary & Reasoning */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-stone-950/80 p-4 rounded-2xl border border-stone-800 space-y-1.5 text-xs sm:text-sm">
                  <div className="flex items-center space-x-1.5 text-amber-300 font-bold">
                    <FlaskConical className="w-4 h-4" />
                    <span>Summary:</span>
                  </div>
                  <p dir="auto" className="text-stone-300 leading-relaxed font-sans">
                    {aiResult.summary}
                  </p>
                </div>

                <div className="bg-stone-950/80 p-4 rounded-2xl border border-stone-800 space-y-1.5 text-xs sm:text-sm">
                  <div className="flex items-center space-x-1.5 text-emerald-400 font-bold">
                    <BookOpen className="w-4 h-4" />
                    <span>Reasoning:</span>
                  </div>
                  <p dir="auto" className="text-stone-200 leading-relaxed font-sans">
                    {aiResult.reasoning}
                  </p>
                </div>
              </div>

              {/* Islamic Reference */}
              <div className="bg-stone-950/50 p-3.5 rounded-xl border border-stone-800 text-xs text-stone-400 flex items-start space-x-2">
                <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-stone-300">Quranic & Hadith Foundation:</strong>{' '}
                  {aiResult.islamic_references.length
                    ? aiResult.islamic_references.join(' • ')
                    : 'No specific reference was provided for this assessment.'}
                </div>
              </div>

              {/* Brand Disclaimer Notice */}
              <div className="text-[11px] text-stone-500 bg-stone-900/80 p-2.5 rounded-xl border border-stone-800/80 italic text-center">
                ⚠️ Notice: We do not declare a specific brand's product as strictly halal/haram unless the ingredient itself is universally one or the other. For multi-source additives, verify manufacturer certification.
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
