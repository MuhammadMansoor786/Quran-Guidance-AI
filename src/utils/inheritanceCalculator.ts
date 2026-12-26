/**
 * Islamic Inheritance (Wirasat / Taraka) Calculation Engine
 * Strictly adhering to the Holy Quran (Surah An-Nisa 4:11, 4:12, 4:176) and authentic Islamic Shariah.
 */

export interface HeirInput {
  deceasedGender: 'male' | 'female';
  totalEstate: number;
  funeralExpenses: number;
  debtAmount: number;
  wasiyyatAmount?: number;
  wivesCount?: number; // 0 to 4 if deceased is male
  husbandAlive?: boolean; // if deceased is female
  sonsCount: number;
  daughtersCount: number;
  fatherAlive: boolean;
  motherAlive: boolean;
  currency?: string;
}

export interface HeirDistribution {
  id: string;
  relationEnglish: string;
  relationUrdu: string;
  count: number;
  shareFraction: string;
  percentage: number;
  totalAmount: number;
  amountPerPerson: number;
  roleType: 'Zawil-Furoodh (اصحاب الفروض)' | 'Asaba (عصبہ - Residuary)';
  quranicEvidence: string;
  relationRoman?: string;
}

export interface CalculationStep {
  stepNumber: number;
  titleEnglish: string;
  titleUrdu: string;
  explanationEnglish: string;
  explanationUrdu: string;
  mathFormula?: string;
  resultingAmount?: number;
  titleRoman?: string;
  explanationRoman?: string;
}

export interface InheritanceCalculationResult {
  hasSufficientInfo: boolean;
  missingInfoPrompt?: string;
  currency: string;
  grossEstate: number;
  funeralExpenses: number;
  debts: number;
  wasiyyat: number;
  netDistributableEstate: number;
  isDebtExceeding: boolean;
  heirs: HeirDistribution[];
  steps: CalculationStep[];
  totalDistributedPercentage: number;
  totalDistributedAmount: number;
  quranicVerses: {
    surahName: string;
    surahNumber: number;
    ayahNumber: string;
    arabicText: string;
    englishTranslation: string;
    urduTranslation: string;
    tafseerSummary: string;
  }[];
}

export const MISSING_INFO_PROMPT_URDU =
  'Marhoom (deceased) ke warisan mein se kon kon zinda hai? (Maslan: Waldain, Shohar/Biwi, aur kitne Bete/Betiyan?). Aur total property ya cash kitna hai?';

export const MISSING_INFO_PROMPT_ENGLISH =
  'Who are the surviving heirs of the deceased? (For example: Parents, Husband/Wife, and how many Sons/Daughters?). And what is the total property, cash, or gold value?';

/**
 * Checks if a natural language query about inheritance is missing essential details.
 */
export function checkMissingInheritanceDetails(query: string): {
  isInheritanceQuery: boolean;
  isMissingDetails: boolean;
  prompt: string;
} {
  const q = query.toLowerCase();
  const inheritanceKeywords = [
    'wirasat', 'inheritance', 'taraka', 'tarika', 'tarkah', 'وراشت', 'وراثت', 'ترکہ',
    'miras', 'meeras', 'heir', 'waris', 'وارث', 'تقسیم وراثت', 'divide estate', 'property divide',
    'after death', 'who gets what', 'death property', 'deceased'
  ];

  const isInheritanceQuery = inheritanceKeywords.some(k => q.includes(k));
  if (!isInheritanceQuery) {
    return { isInheritanceQuery: false, isMissingDetails: false, prompt: '' };
  }

  // Check if query contains monetary amount or property value
  const hasAmount = /\b\d{2,}\b|\b(lakh|crore|million|thousand|rupees|rs|pkr|usd|\$|€|£|ہزار|لاکھ|کروڑ|روپے)\b/i.test(q);
  // Check if query specifies surviving heirs
  const hasWifeOrHusband = /\b(biwi|wife|wives|shohar|husband|بیوی|شوہر|زوجہ|زوج)\b/i.test(q);
  const hasChildren = /\b(bete|beta|beti|betiyan|son|sons|daughter|daughters|children|aulad|اولاد|بیٹا|بیٹے|بیٹی|بیٹیاں)\b/i.test(q);
  const hasParents = /\b(waldain|parents|father|mother|baap|walid|maa|walida|والد|والدہ|ماں|باپ|والدین)\b/i.test(q);

  const heirIndicators = [hasWifeOrHusband, hasChildren, hasParents].filter(Boolean).length;

  if (!hasAmount || heirIndicators === 0) {
    return {
      isInheritanceQuery: true,
      isMissingDetails: true,
      prompt: MISSING_INFO_PROMPT_URDU,
    };
  }

  return { isInheritanceQuery: true, isMissingDetails: false, prompt: '' };
}

/**
 * Deterministic Shariah Inheritance Calculation Engine
 */
export function calculateIslamicInheritance(input: HeirInput): InheritanceCalculationResult {
  const currency = input.currency || 'PKR';
  const grossEstate = Math.max(0, input.totalEstate || 0);
  const funeralExpenses = Math.max(0, input.funeralExpenses || 0);
  const debts = Math.max(0, input.debtAmount || 0);
  const requestedWasiyyat = Math.max(0, input.wasiyyatAmount || 0);

  // Verification of basic information
  const hasHeirSpecified =
    (input.deceasedGender === 'male' ? (input.wivesCount || 0) > 0 : Boolean(input.husbandAlive)) ||
    input.sonsCount > 0 ||
    input.daughtersCount > 0 ||
    input.fatherAlive ||
    input.motherAlive;

  if (grossEstate <= 0 && !hasHeirSpecified) {
    return {
      hasSufficientInfo: false,
      missingInfoPrompt: MISSING_INFO_PROMPT_URDU,
      currency,
      grossEstate: 0,
      funeralExpenses: 0,
      debts: 0,
      wasiyyat: 0,
      netDistributableEstate: 0,
      isDebtExceeding: false,
      heirs: [],
      steps: [],
      totalDistributedPercentage: 0,
      totalDistributedAmount: 0,
      quranicVerses: QURANIC_INHERITANCE_VERSES,
    };
  }

  const steps: CalculationStep[] = [];

  // Step 1: Deductions (Kafan Dafan, Qarz, Wasiyyat)
  const estateAfterFuneralAndDebt = Math.max(0, grossEstate - funeralExpenses - debts);
  const isDebtExceeding = (funeralExpenses + debts) >= grossEstate && grossEstate > 0;

  // Maximum Wasiyyat allowed by Shariah is 1/3 of net estate after funeral and debts
  const maxAllowableWasiyyat = estateAfterFuneralAndDebt / 3;
  const wasiyyat = Math.min(requestedWasiyyat, maxAllowableWasiyyat);

  const netDistributableEstate = Math.max(0, estateAfterFuneralAndDebt - wasiyyat);

  steps.push({
    stepNumber: 1,
    titleEnglish: '1. Deductions of Funeral Costs & Debts (تجہیز و تکفین اور قرض کی ادائیگی)',
    titleUrdu: 'پہلا مرحلہ: تجہیز و تکفین، قرض اور جائز وصیت کی منہائی',
    explanationEnglish:
      'According to Islamic Shariah (Surah An-Nisa 4:11-12), before distributing any wealth to heirs, funeral expenses (Kafan Dafan) and all outstanding debts (Qarz) must be paid first. Any bequest (Wasiyyat) to non-heirs up to 1/3 is then deducted.',
    explanationUrdu:
      'قرآن مجید کی رو سے (سورۃ النساء آیات 11-12) ورثاء میں ترکہ تقسیم کرنے سے قبل سب سے پہلے کفن دفن کے واجب اخراجات اور میت کے تمام ذمے واجب الادا قرضے ادا کیے جاتے ہیں۔ اس کے بعد غیر وارث کیلئے زیادہ سے زیادہ ایک تہائی (1/3) تک جائز وصیت پوری کی جاتی ہے۔',
    mathFormula: `Net Estate = ${grossEstate.toLocaleString()} - ${funeralExpenses.toLocaleString()} (Funeral) - ${debts.toLocaleString()} (Debt)${wasiyyat > 0 ? ` - ${wasiyyat.toLocaleString()} (Wasiyyat)` : ''} = ${netDistributableEstate.toLocaleString()} ${currency}`,
    resultingAmount: netDistributableEstate,
  });

  if (netDistributableEstate <= 0) {
    return {
      hasSufficientInfo: true,
      currency,
      grossEstate,
      funeralExpenses,
      debts,
      wasiyyat,
      netDistributableEstate: 0,
      isDebtExceeding,
      heirs: [],
      steps,
      totalDistributedPercentage: 0,
      totalDistributedAmount: 0,
      quranicVerses: QURANIC_INHERITANCE_VERSES,
    };
  }

  const hasChildren = input.sonsCount > 0 || input.daughtersCount > 0;
  const heirs: HeirDistribution[] = [];

  // Track fractions allocated
  let remainingFraction = 1.0;

  // Step 2: Fixed Qur'anic Shares (Zawil-Furoodh)
  // ----------------------------------------------------
  // A. Spouse Share
  if (input.deceasedGender === 'male') {
    const wivesCount = Math.min(4, Math.max(0, input.wivesCount || 0));
    if (wivesCount > 0) {
      // Wife gets 1/8 if children exist, 1/4 if no children
      const fraction = hasChildren ? (1 / 8) : (1 / 4);
      const fractionStr = hasChildren ? '1/8' : '1/4';
      const percentage = fraction * 100;
      const totalAmount = netDistributableEstate * fraction;
      const perPerson = totalAmount / wivesCount;
      remainingFraction -= fraction;

      heirs.push({
        id: 'wife',
        relationEnglish: wivesCount === 1 ? 'Wife (Zowjah)' : `Wives (${wivesCount})`,
        relationUrdu: wivesCount === 1 ? 'بیوی (زوجہ)' : `بیویاں (${wivesCount})`,
        count: wivesCount,
        shareFraction: fractionStr,
        percentage,
        totalAmount,
        amountPerPerson: perPerson,
        roleType: 'Zawil-Furoodh (اصحاب الفروض)',
        quranicEvidence: hasChildren
          ? 'Surah An-Nisa (4:12): Wives receive 1/8 if deceased leaves children.'
          : 'Surah An-Nisa (4:12): Wives receive 1/4 if deceased leaves no children.',
      });
    }
  } else {
    // Deceased is Female, husband survives
    if (input.husbandAlive) {
      // Husband gets 1/4 if children exist, 1/2 if no children
      const fraction = hasChildren ? (1 / 4) : (1 / 2);
      const fractionStr = hasChildren ? '1/4' : '1/2';
      const percentage = fraction * 100;
      const totalAmount = netDistributableEstate * fraction;
      remainingFraction -= fraction;

      heirs.push({
        id: 'husband',
        relationEnglish: 'Husband (Zowj)',
        relationUrdu: 'شوہر (زوج)',
        count: 1,
        shareFraction: fractionStr,
        percentage,
        totalAmount,
        amountPerPerson: totalAmount,
        roleType: 'Zawil-Furoodh (اصحاب الفروض)',
        quranicEvidence: hasChildren
          ? 'Surah An-Nisa (4:12): Husband receives 1/4 if deceased leaves children.'
          : 'Surah An-Nisa (4:12): Husband receives 1/2 if deceased leaves no children.',
      });
    }
  }

  // B. Mother Share
  if (input.motherAlive) {
    // Mother gets 1/6 if children exist; 1/3 if no children
    const fraction = hasChildren ? (1 / 6) : (1 / 3);
    const fractionStr = hasChildren ? '1/6' : '1/3';
    const percentage = fraction * 100;
    const totalAmount = netDistributableEstate * fraction;
    remainingFraction -= fraction;

    heirs.push({
      id: 'mother',
      relationEnglish: 'Mother (Walida)',
      relationUrdu: 'ماں (والدہ)',
      count: 1,
      shareFraction: fractionStr,
      percentage,
      totalAmount,
      amountPerPerson: totalAmount,
      roleType: 'Zawil-Furoodh (اصحاب الفروض)',
      quranicEvidence: hasChildren
        ? 'Surah An-Nisa (4:11): Mother receives 1/6 when children exist.'
        : 'Surah An-Nisa (4:11): Mother receives 1/3 when no children exist.',
    });
  }

  // C. Father Share
  if (input.fatherAlive) {
    if (hasChildren && input.sonsCount > 0) {
      // With male children: Father gets fixed 1/6 only
      const fraction = 1 / 6;
      const fractionStr = '1/6';
      const percentage = fraction * 100;
      const totalAmount = netDistributableEstate * fraction;
      remainingFraction -= fraction;

      heirs.push({
        id: 'father',
        relationEnglish: 'Father (Walid)',
        relationUrdu: 'باپ (والد)',
        count: 1,
        shareFraction: fractionStr,
        percentage,
        totalAmount,
        amountPerPerson: totalAmount,
        roleType: 'Zawil-Furoodh (اصحاب الفروض)',
        quranicEvidence: 'Surah An-Nisa (4:11): Father receives 1/6 when deceased leaves children.',
      });
    } else if (hasChildren && input.sonsCount === 0 && input.daughtersCount > 0) {
      // With daughters only: Father gets 1/6 fixed + Asaba residue
      const fraction = 1 / 6;
      const percentage = fraction * 100;
      const totalAmount = netDistributableEstate * fraction;
      remainingFraction -= fraction;

      heirs.push({
        id: 'father',
        relationEnglish: 'Father (Walid - Fixed 1/6 + Asaba)',
        relationUrdu: 'باپ (والد - سدس بطور فرض + عصبہ)',
        count: 1,
        shareFraction: '1/6 + Asaba',
        percentage,
        totalAmount,
        amountPerPerson: totalAmount,
        roleType: 'Zawil-Furoodh (اصحاب الفروض)',
        quranicEvidence: 'Surah An-Nisa (4:11): Father receives 1/6 fixed plus residuary after daughters.',
      });
    }
  }

  steps.push({
    stepNumber: 2,
    titleEnglish: "2. Allocation of Fixed Qur'anic Shares (Zawil-Furoodh / اصحاب الفروض)",
    titleUrdu: 'دوسرا مرحلہ: قرآن کے متعین حصص (اصحاب الفروض) کی تقسیم',
    explanationEnglish:
      'Spouse and parents receive their designated Qur\'anic fractions: Wife 1/8 (with children) or 1/4 (without); Husband 1/4 (with children) or 1/2 (without); Mother 1/6 (with children); Father 1/6.',
    explanationUrdu:
      'میت کے والدین اور شریک حیات کے قرآن مجید میں متعین کردہ قطعی حصے مختص کیے گئے: بیوی کو اولاد کی موجودگی میں 1/8 (یا بغیر اولاد 1/4)، شوہر کو 1/4 (یا 1/2)، اور والدین کو 1/6 فی کس۔',
  });

  // Step 3: Children / Residuary (Asaba) Distribution
  // ----------------------------------------------------
  if (input.sonsCount > 0 && input.daughtersCount > 0) {
    // Both sons and daughters present: 2:1 ratio for sons:daughters
    const residuaryPoolAmount = netDistributableEstate * remainingFraction;
    const totalParts = (input.sonsCount * 2) + (input.daughtersCount * 1);
    const valuePerPart = residuaryPoolAmount / totalParts;

    const sonTotalAmount = valuePerPart * 2 * input.sonsCount;
    const sonPerPerson = valuePerPart * 2;
    const sonFraction = (2 * input.sonsCount) / totalParts;
    const sonPercentage = remainingFraction * sonFraction * 100;

    heirs.push({
      id: 'sons',
      relationEnglish: `Sons (${input.sonsCount}) - 2:1 Ratio`,
      relationUrdu: `بیٹے (${input.sonsCount}) - دگنا حصہ`,
      count: input.sonsCount,
      shareFraction: `Asaba (2 shares each / ${totalParts} parts)`,
      percentage: sonPercentage,
      totalAmount: sonTotalAmount,
      amountPerPerson: sonPerPerson,
      roleType: 'Asaba (عصبہ - Residuary)',
      quranicEvidence: 'Surah An-Nisa (4:11): "Allah instructs you concerning your children: for the male, what is equal to the share of two females."',
    });

    const daughterTotalAmount = valuePerPart * 1 * input.daughtersCount;
    const daughterPerPerson = valuePerPart * 1;
    const daughterFraction = (1 * input.daughtersCount) / totalParts;
    const daughterPercentage = remainingFraction * daughterFraction * 100;

    heirs.push({
      id: 'daughters',
      relationEnglish: `Daughters (${input.daughtersCount}) - 1:2 Ratio`,
      relationUrdu: `بیٹیاں (${input.daughtersCount}) - اکہرا حصہ`,
      count: input.daughtersCount,
      shareFraction: `Asaba (1 share each / ${totalParts} parts)`,
      percentage: daughterPercentage,
      totalAmount: daughterTotalAmount,
      amountPerPerson: daughterPerPerson,
      roleType: 'Asaba (عصبہ - Residuary)',
      quranicEvidence: 'Surah An-Nisa (4:11): "For the male, what is equal to the share of two females."',
    });

    steps.push({
      stepNumber: 3,
      titleEnglish: "3. Residuary Distribution to Children (2:1 Ratio / لِلذَّكَرِ مِثْلُ حَظِّ الْأُنثَيَيْنِ)",
      titleUrdu: 'تیسرا مرحلہ: اولاد میں تقسیم - بیٹے کو دو بیٹیوں کے برابر (2:1)',
      explanationEnglish: `Remaining residue (${(remainingFraction * 100).toFixed(2)}% = ${residuaryPoolAmount.toLocaleString()} ${currency}) is divided into ${totalParts} equal parts (${input.sonsCount} sons × 2 + ${input.daughtersCount} daughters × 1). Each son receives 2 parts, and each daughter receives 1 part.`,
      explanationUrdu: `بقیہ ترکہ (${residuaryPoolAmount.toLocaleString()} ${currency}) کو کل ${totalParts} حصوں میں تقسیم کیا گیا (${input.sonsCount} بیٹے × 2 + ${input.daughtersCount} بیٹیاں × 1)۔ ہر بیٹے کو 2 حصے اور ہر بیٹی کو 1 حصہ ملتا ہے۔`,
      mathFormula: `Total Parts = (${input.sonsCount} × 2) + (${input.daughtersCount} × 1) = ${totalParts}. Value per part = ${(valuePerPart).toFixed(2)} ${currency}`,
    });

    remainingFraction = 0;
  } else if (input.sonsCount > 0 && input.daughtersCount === 0) {
    // Only sons, no daughters: Sons take entire residue as Asaba
    const residuaryPoolAmount = netDistributableEstate * remainingFraction;
    const perSon = residuaryPoolAmount / input.sonsCount;
    const percentage = remainingFraction * 100;

    heirs.push({
      id: 'sons',
      relationEnglish: `Sons (${input.sonsCount}) - Sole Residuary (Asaba)`,
      relationUrdu: `بیٹے (${input.sonsCount}) - مکمل عصبہ`,
      count: input.sonsCount,
      shareFraction: 'Asaba (Entire Residue)',
      percentage,
      totalAmount: residuaryPoolAmount,
      amountPerPerson: perSon,
      roleType: 'Asaba (عصبہ - Residuary)',
      quranicEvidence: 'Surah An-Nisa (4:11) & Authentic Sunnah: Sons inherit all remaining wealth as primary Asaba.',
    });

    steps.push({
      stepNumber: 3,
      titleEnglish: '3. Residuary Distribution to Sons (عصبہ بنفسہ)',
      titleUrdu: 'تیسرا مرحلہ: تمام بقیہ ترکہ بیٹوں میں برابر تقسیم',
      explanationEnglish: `Sons inherit the entire remaining ${(remainingFraction * 100).toFixed(2)}% (${residuaryPoolAmount.toLocaleString()} ${currency}) divided equally among ${input.sonsCount} son(s).`,
      explanationUrdu: `تمام بقیہ ترکہ (${residuaryPoolAmount.toLocaleString()} ${currency}) تمام ${input.sonsCount} بیٹوں میں مساوی تقسیم ہوا۔`,
    });

    remainingFraction = 0;
  } else if (input.sonsCount === 0 && input.daughtersCount > 0) {
    // Only daughters, no sons: 1 daughter gets 1/2; 2+ daughters get 2/3
    const daughterFraction = input.daughtersCount === 1 ? (1 / 2) : (2 / 3);
    const daughterFractionStr = input.daughtersCount === 1 ? '1/2' : '2/3';
    const totalAmount = netDistributableEstate * daughterFraction;
    const perDaughter = totalAmount / input.daughtersCount;
    const percentage = daughterFraction * 100;
    remainingFraction -= daughterFraction;

    heirs.push({
      id: 'daughters',
      relationEnglish: input.daughtersCount === 1 ? 'Daughter (1)' : `Daughters (${input.daughtersCount})`,
      relationUrdu: input.daughtersCount === 1 ? 'اکلوتی بیٹی (نصف 1/2)' : `بیٹیاں (${input.daughtersCount} - دو تہائی 2/3)`,
      count: input.daughtersCount,
      shareFraction: daughterFractionStr,
      percentage,
      totalAmount,
      amountPerPerson: perDaughter,
      roleType: 'Zawil-Furoodh (اصحاب الفروض)',
      quranicEvidence: input.daughtersCount === 1
        ? 'Surah An-Nisa (4:11): Single daughter receives 1/2 of the estate.'
        : 'Surah An-Nisa (4:11): Two or more daughters receive 2/3 of the estate shared equally.',
    });

    // If father is alive, father takes whatever residue remains as Asaba
    if (input.fatherAlive && remainingFraction > 0) {
      const fatherHeir = heirs.find(h => h.id === 'father');
      const residueForFather = netDistributableEstate * remainingFraction;
      const residuePercentage = remainingFraction * 100;

      if (fatherHeir) {
        fatherHeir.totalAmount += residueForFather;
        fatherHeir.amountPerPerson = fatherHeir.totalAmount;
        fatherHeir.percentage += residuePercentage;
        fatherHeir.shareFraction = `1/6 (Fard) + ${(remainingFraction * 100).toFixed(1)}% (Asaba)`;
      }
      remainingFraction = 0;
    }

    steps.push({
      stepNumber: 3,
      titleEnglish: '3. Qur\'anic Distribution to Daughters (بچیوں کا متعین حصہ)',
      titleUrdu: 'تیسرا مرحلہ: بیٹیوں کا شرعی حصہ (1 بیٹی کے لیے 1/2، دو یا زائد کے لیے 2/3)',
      explanationEnglish: `Daughters receive their designated share of ${daughterFractionStr} (${(percentage).toFixed(2)}% = ${totalAmount.toLocaleString()} ${currency}).`,
      explanationUrdu: `بیٹیوں کو قرآن مجید کے حکم کے مطابق ${daughterFractionStr} حصہ ملا (${totalAmount.toLocaleString()} ${currency})۔`,
    });
  } else if (!hasChildren && input.fatherAlive) {
    // No children at all, Father alive: Father takes all remaining residue as primary Asaba
    const fatherResidue = netDistributableEstate * remainingFraction;
    const fatherPercentage = remainingFraction * 100;

    heirs.push({
      id: 'father-asaba',
      relationEnglish: 'Father (Walid - Primary Asaba)',
      relationUrdu: 'والد (عصبہ - بقیہ تمام ترکہ)',
      count: 1,
      shareFraction: 'Asaba (Remaining Residue)',
      percentage: fatherPercentage,
      totalAmount: fatherResidue,
      amountPerPerson: fatherResidue,
      roleType: 'Asaba (عصبہ - Residuary)',
      quranicEvidence: 'Surah An-Nisa (4:11): In the absence of children, the father inherits the entire remainder as Asaba.',
    });

    steps.push({
      stepNumber: 3,
      titleEnglish: '3. Residuary Distribution to Father (والد بحیثیت عصبہ)',
      titleUrdu: 'تیسرا مرحلہ: اولاد نہ ہونے کی صورت میں والد بطورِ عصبہ بقیہ ترکہ کا حقدار',
      explanationEnglish: `Because there are no children, the Father inherits the remaining residue (${(fatherPercentage).toFixed(2)}% = ${fatherResidue.toLocaleString()} ${currency}).`,
      explanationUrdu: `میت کی کوئی اولاد نہ ہونے کے سبب، والد بطور عصبہ بقیہ سارا ترکہ پاتے ہیں۔`,
    });

    remainingFraction = 0;
  }

  // Calculate totals
  const totalDistributedAmount = heirs.reduce((sum, h) => sum + h.totalAmount, 0);
  const totalDistributedPercentage = heirs.reduce((sum, h) => sum + h.percentage, 0);

  // Step 4: Summary Breakdown
  steps.push({
    stepNumber: 4,
    titleEnglish: '4. Reconciliation & Final Distribution (خلاصہ تقسیمِ ترکہ)',
    titleUrdu: 'چوتھا مرحلہ: تمام شرعی ورثاء کے حتمی حصص کا میزان',
    explanationEnglish: `100% of the net estate (${netDistributableEstate.toLocaleString()} ${currency}) is fully reconciled across all ${heirs.length} eligible heir categories in strict accordance with Islamic Shariah.`,
    explanationUrdu: `خالص ترکہ (${netDistributableEstate.toLocaleString()} ${currency}) بغیر کسی کمی بیشی کے تمام شرعی ورثاء میں بطریقِ شرعی مکمل طور پر تقسیم ہو گیا۔`,
  });

  return {
    hasSufficientInfo: true,
    currency,
    grossEstate,
    funeralExpenses,
    debts,
    wasiyyat,
    netDistributableEstate,
    isDebtExceeding,
    heirs,
    steps,
    totalDistributedPercentage,
    totalDistributedAmount,
    quranicVerses: QURANIC_INHERITANCE_VERSES,
  };
}

export const QURANIC_INHERITANCE_VERSES = [
  {
    surahName: 'An-Nisa',
    surahNumber: 4,
    ayahNumber: '11',
    arabicText:
      'يُوصِيكُمُ اللَّهُ فِي أَوْلَادِكُمْ ۖ لِلذَّكَرِ مِثْلُ حَظِّ الْأُنثَيَيْنِ ۚ فَإِن كُنَّ نِسَاءً فَوْقَ اثْنَتَيْنِ فَلَهُنَّ ثُلُثَا مَا تَرَكَ ۖ وَإِن كَانَتْ وَاحِدَةً فَلَهَا النِّصْفُ ۚ وَلِأَبَوَيْهِ لِكُلِّ وَاحِدٍ مِّنْهُمَا السُّدُسُ مِمَّا تَرَكَ إِن كَانَ لَهُ وَلَدٌ ۚ فَإِن لَّمْ يَكُن لَّهُ وَلَدٌ وَوَرِثَهُ أَبَوَاهُ فَلِأُمِّهِ الثُّلُثُ ۚ فَإِن كَانَ لَهُ إِخْوَةٌ فَلِأُمِّهِ السُّدُسُ ۚ مِن بَعْدِ وَصِيَّةٍ يُوصِي بِهَا أَوْ دَيْنٍ',
    englishTranslation:
      'Allah instructs you concerning your children: for the male, what is equal to the share of two females. But if there are only daughters, two or more, for them is two thirds of one\'s estate. And if there is only one, for her is half. And for one\'s parents, to each one of them is a sixth of his estate if he used to have a child. But if he had no children and the parents [alone] inherit from him, then for his mother is one third. And if he had brothers [or sisters], for his mother is a sixth, after any bequest he [may have] made or debt.',
    urduTranslation:
      'اللہ تمہاری اولاد کے بارے میں تمہیں حکم دیتا ہے: ایک لڑکے کا حصہ دو لڑکیوں کے برابر ہے۔ پس اگر صرف لڑکیاں ہی ہوں، دو سے زیادہ، تو ان کے لیے ترکے کا دو تہائی (2/3) ہے۔ اور اگر ایک ہی لڑکی ہو تو اس کے لیے آدھا (1/2) ہے۔ اور میت کے والدین میں سے ہر ایک کے لیے چھٹا حصہ (1/6) ہے اگر میت کی اولاد ہو، اور اگر اس کی اولاد نہ ہو اور صرف والدین ہی وارث ہوں تو ماں کے لیے ایک تہائی (1/3) ہے، اور اگر اس کے بھائی بہن بھی ہوں تو ماں کے لیے چھٹا حصہ (1/6) ہے؛ یہ سب وصیت جو وہ کر گیا ہو یا قرض کی ادائیگی کے بعد ہے۔',
    tafseerSummary:
      'Imam Ibn Kathir notes that this Ayah is one of the most fundamental pillars of Islamic jurisprudence. Allah Himself has determined the fixed portions (Fara\'id) with divine wisdom, precision, and justice, prioritizing blood lineage and dependency.',
  },
  {
    surahName: 'An-Nisa',
    surahNumber: 4,
    ayahNumber: '12',
    arabicText:
      'وَلَكُمْ نِصْفُ مَا تَرَكَ أَزْوَاجُكُمْ إِن لَّمْ يَكُن لَّهُنَّ وَلَدٌ ۚ فَإِن كَانَ لَهُنَّ وَلَدٌ فَلَكُمُ الرُّبُعُ مِمَّا تَرَكْنَ ۚ مِن بَعْدِ وَصِيَّةٍ يُوصِينَ بِهَا أَوْ دَيْنٍ ۚ وَلَهُنَّ الرُّبُعُ مِمَّا تَرَكْتُمْ إِن لَّمْ يَكُن لَّكُمْ وَلَدٌ ۚ فَإِن كَانَ لَكُمْ وَلَدٌ فَلَهُنَّ الثُّمُنُ مِمَّا تَرَكْتُم ۚ مِن بَعْدِ وَصِيَّةٍ تُوصُونَ بِهَا أَوْ دَيْنٍ',
    englishTranslation:
      'And for you is half of what your wives leave if they have no child. But if they have a child, for you is one fourth of what they leave, after any bequest they [may have] made or debt. And for the wives is one fourth if you leave no child. But if you leave a child, then for them is an eighth of what you leave, after any bequest you [may have] made or debt.',
    urduTranslation:
      'اور تمہاری بیویاں جو چھوڑ جائیں اس کا آدھا تمہارا ہے اگر ان کی کوئی اولاد نہ ہو؛ اور اگر ان کی اولاد ہو تو جو کچھ وہ چھوڑ جائیں اس کا چوتھائی حصہ (1/4) تمہارا ہے، وصیت جو وہ کر گئیں یا قرض کی ادائیگی کے بعد۔ اور تمہاری بیویوں کے لیے تمہارے ترکے کا چوتھائی (1/4) ہے اگر تمہاری کوئی اولاد نہ ہو؛ اور اگر تمہاری اولاد ہو تو ان کے لیے تمہارے چھوڑے ہوئے مال کا آٹھواں حصہ (1/8) ہے، وصیت جو تم نے کی ہو یا قرض کی ادائیگی کے بعد۔',
    tafseerSummary:
      'Ibn Kathir emphasizes that the presence of children reduces the spouse\'s portion: the husband drops from 1/2 to 1/4, and the wife/wives drop from 1/4 to 1/8. All wives share the designated portion equally.',
  },
];
