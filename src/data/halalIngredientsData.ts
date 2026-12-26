export type HalalStatus = 'halal' | 'haram' | 'mashkook';

export interface HalalIngredientItem {
  id: string;
  name: string;
  eCode?: string;
  aliases: string[];
  status: HalalStatus;
  statusLabel: string;
  emoji: '✅' | '❌' | '⚠️';
  scientificSource: string;
  islamicRuling: string;
  commonProducts: string[];
  quranHadithReference: string;
  romanStatusLabel?: string;
  urduStatusLabel?: string;
  romanScientificSource?: string;
  urduScientificSource?: string;
  romanIslamicRuling?: string;
  urduIslamicRuling?: string;
}

export type HalalDataLanguage = 'en' | 'ur' | 'roman';

export const getLocalizedHalalStatusLabel = (
  item: HalalIngredientItem,
  language: HalalDataLanguage,
): string =>
  language === 'ur' ? (item.urduStatusLabel || item.statusLabel)
    : language === 'roman' ? (item.romanStatusLabel || item.statusLabel)
      : item.statusLabel;

export const getLocalizedHalalScientificSource = (
  item: HalalIngredientItem,
  language: HalalDataLanguage,
): string =>
  language === 'ur' ? (item.urduScientificSource || item.scientificSource)
    : language === 'roman' ? (item.romanScientificSource || item.scientificSource)
      : item.scientificSource;

export const getLocalizedHalalIslamicRuling = (
  item: HalalIngredientItem,
  language: HalalDataLanguage,
): string =>
  language === 'ur' ? (item.urduIslamicRuling || item.islamicRuling)
    : language === 'roman' ? (item.romanIslamicRuling || item.islamicRuling)
      : item.islamicRuling;

export const VERIFIED_HALAL_INGREDIENTS: HalalIngredientItem[] = [
  // --- HARAM INGREDIENTS (❌) ---
  {
    id: 'carmine-e120',
    name: 'Carmine / Cochineal Extract',
    eCode: 'E120',
    aliases: ['cochineal', 'carminic acid', 'natural red 4', 'crimson lake', 'e-120'],
    status: 'haram',
    statusLabel: 'Haram (Forbidden)',
    emoji: '❌',
    scientificSource: 'Red pigment extracted by crushing dried bodies of female cochineal insects (Dactylopius coccus), living on cacti.',
    islamicRuling: 'Forbidden (Haram) according to the majority of Islamic jurisprudence (Hanafi, Shafi\'i, and Hanbali schools) because consumption of insects/bugs (Hasharat al-Ard) is impermissible, as they are deemed impure/Khaba\'ith under Quran 7:157.',
    commonProducts: ['Red candies', 'Strawberry yogurts', 'Fruit drinks', 'Lipsticks', 'Cosmetics'],
    quranHadithReference: 'Surah Al-A\'raf (7:157) "and prohibits them from the impure (Khaba\'ith)", Al-Mawsu\'ah al-Fiqhiyyah al-Kuwaitiyyah 5/129'
  },
  {
    id: 'pork-gelatin',
    name: 'Porcine Gelatin (Pork Gelatin)',
    eCode: 'E441',
    aliases: ['pork gelatin', 'pig skin gelatin', 'porcine collagen', 'porcine gelatine'],
    status: 'haram',
    statusLabel: 'Haram (Forbidden)',
    emoji: '❌',
    scientificSource: 'Collagen protein derived directly from pig skin, pig bones, or porcine connective tissue.',
    islamicRuling: 'Strictly Haram (Unanimous consensus / Ijma). Swine flesh and all its derivatives are definitively forbidden in the Quran.',
    commonProducts: ['Gummy bears', 'Marshmallows', 'Jello', 'Capsules', 'Yogurt thickeners'],
    quranHadithReference: 'Surah Al-Baqarah (2:173) "He has only forbidden you dead animals, blood, the flesh of swine..."'
  },
  {
    id: 'lard',
    name: 'Lard (Pork Fat)',
    aliases: ['pig fat', 'animal fat (porcine)', 'adeps suillus'],
    status: 'haram',
    statusLabel: 'Haram (Forbidden)',
    emoji: '❌',
    scientificSource: 'Rendered fat derived from the adipose tissue of pigs.',
    islamicRuling: 'Categorically Haram. Pork fat is universally prohibited in Islamic law.',
    commonProducts: ['Pastry crusts', 'Refried beans', 'Soaps', 'Traditional baked goods'],
    quranHadithReference: 'Surah Al-Baqarah (2:173), Surah Al-Ma\'idah (5:3)'
  },
  {
    id: 'ethyl-alcohol',
    name: 'Ethyl Alcohol / Ethanol (Khamr-based / Added Intoxicant)',
    aliases: ['alcohol', 'ethanol', 'grain alcohol', 'liquor', 'wine', 'beer'],
    status: 'haram',
    statusLabel: 'Haram (Forbidden in food/drink)',
    emoji: '❌',
    scientificSource: 'Volatile, intoxicating liquid produced by the fermentation of sugars and starches.',
    islamicRuling: 'Intoxicating alcohol used as an ingredient or drink is Haram. The Prophet ﷺ declared: "Every intoxicant is Khamr, and every Khamr is Haram" (Sahih Muslim 2003). Trace synthetic ethanol used exclusively as a solvent that evaporates completely without intoxicating property is distinguished by some contemporary scholars, but intentional alcoholic additions are prohibited.',
    commonProducts: ['Liqueur chocolates', 'Wine sauces', 'Beer-battered fish', 'Alcoholic beverages'],
    quranHadithReference: 'Surah Al-Ma\'idah (5:90) "O you who have believed, indeed, intoxicants, gambling... are but defilement from the work of Satan, so avoid it..."'
  },
  {
    id: 'pepsin-porcine',
    name: 'Porcine Pepsin',
    aliases: ['pepsin', 'stomach enzymes'],
    status: 'haram',
    statusLabel: 'Haram (when pig-derived)',
    emoji: '❌',
    scientificSource: 'Digestive enzyme harvested from the stomach lining of slaughtered pigs.',
    islamicRuling: 'Haram when harvested from swine or unslaughtered animals.',
    commonProducts: ['Some cheeses', 'Digestive dietary supplements'],
    quranHadithReference: 'Surah Al-Ma\'idah (5:3)'
  },
  {
    id: 'bone-char',
    name: 'Animal Bone Char (from non-Zabiha / swine)',
    aliases: ['natural carbon', 'bone black'],
    status: 'haram',
    statusLabel: 'Haram / Avoid if swine-derived',
    emoji: '❌',
    scientificSource: 'Charred animal bones used as a decolorizing filter in conventional cane sugar refining.',
    islamicRuling: 'Forbidden if made from pig bones. Many modern sugars use vegetable carbon or ion-exchange resins instead.',
    commonProducts: ['White refined sugar (select non-certified sources)'],
    quranHadithReference: 'Surah Al-Baqarah (2:173)'
  },

  // --- MASHKOOK / DOUBTFUL INGREDIENTS (⚠️) ---
  {
    id: 'e471',
    name: 'E471 (Mono- and Diglycerides of Fatty Acids)',
    eCode: 'E471',
    aliases: ['mono- and diglycerides', 'glyceryl monostearate', 'e-471', 'monoglycerides', 'diglycerides'],
    status: 'mashkook',
    statusLabel: 'Mashkook (Doubtful / Source Dependent)',
    emoji: '⚠️',
    scientificSource: 'Emulsifier synthesized from glycerol and fatty acids. It can be manufactured from 100% plant oils (soybean, palm, canola) OR from animal fats (pork or beef tallow).',
    islamicRuling: 'Mashkook (Doubtful) unless explicitly verified or labeled as "100% Plant-Based", "Vegetable-Derived", or Halal-Certified. If derived from vegetable oils, it is 100% Halal. If derived from pork fat or non-Halal beef tallow, it is Haram.',
    commonProducts: ['Bread', 'Ice cream', 'Margarine', 'Cakes', 'Packaged pastries', 'Chocolate'],
    quranHadithReference: 'Sahih al-Bukhari #52 "Verily, the lawful is clear and the unlawful is clear, and between them are doubtful matters..."'
  },
  {
    id: 'gelatin-unspecified',
    name: 'Gelatin (Source Unspecified)',
    eCode: 'E441',
    aliases: ['gelatine', 'e441', 'e-441'],
    status: 'mashkook',
    statusLabel: 'Mashkook (Doubtful / Needs Verification)',
    emoji: '⚠️',
    scientificSource: 'A natural water-soluble protein obtained by partial hydrolysis of collagen extracted from skin, boiled crushed bones, and connective tissues of animals.',
    islamicRuling: 'Doubtful (Mashkook) without source specification. In Europe/North America, over 80% of commercial gelatin is sourced from pigs (Haram). It is ONLY Halal if specifically certified from 100% Halal Zabiha bovine (beef) cattle or 100% fish origin.',
    commonProducts: ['Gummy candies', 'Marshmallows', 'Dessert mousses', 'Pharmaceutical capsules'],
    quranHadithReference: 'Sahih Muslim #1599, Fiqh Academy Resolutions on Gelatin'
  },
  {
    id: 'l-cysteine-e920',
    name: 'E920 (L-Cysteine Hydrochloride)',
    eCode: 'E920',
    aliases: ['l-cysteine', 'cysteine', 'e-920'],
    status: 'mashkook',
    statusLabel: 'Mashkook (Check Source)',
    emoji: '⚠️',
    scientificSource: 'An amino acid dough conditioner obtained from human hair (Haram), duck/poultry feathers, pig bristles, or microbial/synthetic fermentation.',
    islamicRuling: 'Haram if derived from human hair (human dignity / Karamat al-Insan) or pig bristles. Halal if synthesized through microbial fermentation or synthetic methods.',
    commonProducts: ['Commercial bread', 'Pizza dough', 'Bagels', 'Tortillas'],
    quranHadithReference: 'Surah Al-Isra (17:70) "And We have certainly honored the children of Adam", Fiqh Council of North America'
  },
  {
    id: 'e422-glycerol',
    name: 'E422 (Glycerol / Glycerin)',
    eCode: 'E422',
    aliases: ['glycerin', 'glycerine', 'e-422'],
    status: 'mashkook',
    statusLabel: 'Mashkook (Doubtful / Source Dependent)',
    emoji: '⚠️',
    scientificSource: 'A simple polyol compound obtained as a byproduct of soap-making or biodiesel synthesis. Can be derived from vegetable oils (palm, coconut) or animal tallow.',
    islamicRuling: 'Halal if labeled "Vegetable Glycerin" or plant-derived. Mashkook if source is unspecified, as it can be derived from non-dhabiha animal fats.',
    commonProducts: ['Cakes', 'Fondant', 'Energy bars', 'Toothpastes', 'Syrups'],
    quranHadithReference: 'Sahih al-Bukhari #2052, Hadith on Doubtful Matters'
  },
  {
    id: 'e904-shellac',
    name: 'E904 (Shellac / Confectioner\'s Glaze)',
    eCode: 'E904',
    aliases: ['shellac', 'confectioners glaze', 'resinous glaze', 'e-904'],
    status: 'mashkook',
    statusLabel: 'Mashkook (Scholarly Difference / Avoid)',
    emoji: '⚠️',
    scientificSource: 'Resinous secretion gathered from the bark of trees where the female Kerria lacca insect lives.',
    islamicRuling: 'Doubtful/Controversial. Some scholars consider it Halal as a purified secretion (like honey), while others regard it as Mashkook or impermissible because microscopic remnants of the insects remain in the resin during processing.',
    commonProducts: ['Shiny candy coatings (Jelly beans, M&Ms)', 'Fruit coatings', 'Pill coatings'],
    quranHadithReference: 'Classical Fiqh discussion on insect secretions (Mawsu\'ah Fiqhiyyah)'
  },
  {
    id: 'rennet-whey',
    name: 'Rennet / Animal Enzymes in Cheese',
    aliases: ['rennet', 'microbial rennet', 'chymosin', 'whey powder'],
    status: 'mashkook',
    statusLabel: 'Mashkook (Needs Source Verification)',
    emoji: '⚠️',
    scientificSource: 'Complex of enzymes produced in the stomachs of ruminant mammals used to curdle milk into cheese and separate whey.',
    islamicRuling: 'Halal if derived from microbial / vegetarian sources or from Halal slaughtered calves. If obtained from calves slaughtered without Tasmiyah/Zabiha, Hanafi scholars allow it if no porcine component exists, but the majority (Shafi\'i/Hanbali) consider it impermissible. Vegetarian/microbial rennet is universally Halal.',
    commonProducts: ['Parmesan cheese', 'Cheddar', 'Whey protein powders', 'Crackers'],
    quranHadithReference: 'Sahih al-Bukhari, Hanafi vs Jumhur Fiqh rulings on cheese rennet (Mawsu\'ah Fiqhiyyah 32/34)'
  },
  {
    id: 'vanilla-extract',
    name: 'Pure Vanilla Extract (with Alcohol)',
    aliases: ['vanilla extract', 'bourbon vanilla extract'],
    status: 'mashkook',
    statusLabel: 'Mashkook (Check Alcohol Content)',
    emoji: '⚠️',
    scientificSource: 'Solution made by macerating vanilla beans in a water and ethyl alcohol solution (FDA regulations require minimum 35% alcohol).',
    islamicRuling: 'Doubtful/Avoid: Because standard liquid extract contains ~35% ethyl alcohol. Many modern Islamic councils recommend synthetic vanillin, alcohol-free vanilla flavorings, or vanilla powder to avoid doubtful consumption.',
    commonProducts: ['Cakes', 'Cookies', 'Ice creams', 'Custards'],
    quranHadithReference: 'Sunan Abi Dawud #3681 "Whatever intoxicates in large quantities, a little of it is forbidden"'
  },
  {
    id: 'e472-esters',
    name: 'E472 (Esters of Mono- and Diglycerides)',
    eCode: 'E472',
    aliases: ['e472a', 'e472b', 'e472e', 'datem', 'e-472'],
    status: 'mashkook',
    statusLabel: 'Mashkook (Source Dependent)',
    emoji: '⚠️',
    scientificSource: 'Blends of synthetic esters made from glycerol, natural fatty acids, and organic acids (acetic, lactic, citric, tartaric).',
    islamicRuling: 'Mashkook unless labeled vegetable-based, as the fatty acid base can originate from either animal fats or vegetable oils.',
    commonProducts: ['Bread and rolls', 'Salad dressings', 'Sauces'],
    quranHadithReference: 'Sahih al-Bukhari #52'
  },
  {
    id: 'castoreum',
    name: 'Castoreum (Natural Flavoring)',
    aliases: ['castoreum extract', 'beaver extract'],
    status: 'mashkook',
    statusLabel: 'Mashkook / Avoid',
    emoji: '⚠️',
    scientificSource: 'Exudate from the castor sacs of mature beavers, occasionally used historically in strawberry/vanilla flavoring notes.',
    islamicRuling: 'Impermissible or highly doubtful as it originates from the perineal scent glands of an animal not slaughtered in accordance with Islamic law.',
    commonProducts: ['Rarely in luxury perfumes or boutique flavorings'],
    quranHadithReference: 'Surah Al-Ma\'idah (5:3)'
  },

  // --- HALAL INGREDIENTS (✅) ---
  {
    id: 'curcumin-e100',
    name: 'E100 (Curcumin / Turmeric)',
    eCode: 'E100',
    aliases: ['curcumin', 'turmeric yellow', 'e-100'],
    status: 'halal',
    statusLabel: 'Halal (100% Permissible)',
    emoji: '✅',
    scientificSource: 'Natural yellow color extracted directly from the rhizomes of the turmeric plant (Curcuma longa).',
    islamicRuling: '100% Halal. Pure vegetable and plant extracts are inherently Tayyib (pure and wholesome) and permissible.',
    commonProducts: ['Curries', 'Mustard', 'Yellow cheeses', 'Butter', 'Pastas'],
    quranHadithReference: 'Surah Al-Baqarah (2:168) "O mankind, eat from whatever is on earth [that is] lawful and wholesome (Halalan Tayyiba)"'
  },
  {
    id: 'beta-carotene-e160a',
    name: 'E160a (Beta-Carotene)',
    eCode: 'E160a',
    aliases: ['beta carotene', 'provitamin a', 'e-160a'],
    status: 'halal',
    statusLabel: 'Halal (Permissible)',
    emoji: '✅',
    scientificSource: 'Red-orange plant pigment synthesized chemically or extracted from carrots, palm oil, or algae (Dunaliella salina).',
    islamicRuling: 'Halal. Plant-based and synthetic pigments are permissible.',
    commonProducts: ['Margarine', 'Fruit juices', 'Cereals', 'Soft drinks'],
    quranHadithReference: 'Surah Al-A\'raf (7:32)'
  },
  {
    id: 'citric-acid-e330',
    name: 'E330 (Citric Acid)',
    eCode: 'E330',
    aliases: ['citric acid', 'e-330'],
    status: 'halal',
    statusLabel: 'Halal (100% Permissible)',
    emoji: '✅',
    scientificSource: 'Natural organic acid manufactured by microbial fermentation using Aspergillus niger on sugar solutions, or extracted from citrus fruits.',
    islamicRuling: 'Halal. Derived from plant sugars through clean microbial fermentation.',
    commonProducts: ['Soft drinks', 'Candies', 'Jams', 'Preservatives'],
    quranHadithReference: 'Surah Al-Baqarah (2:168)'
  },
  {
    id: 'pectin-e440',
    name: 'E440 (Pectin)',
    eCode: 'E440',
    aliases: ['pectin', 'fruit pectin', 'e-440'],
    status: 'halal',
    statusLabel: 'Halal (100% Permissible Plant Alternative to Gelatin)',
    emoji: '✅',
    scientificSource: 'Structural heteropolysaccharide extracted from the cell walls of terrestrial plants, primarily citrus peels and apple pomace.',
    islamicRuling: '100% Halal and vegetarian. It is the premier Halal-certified alternative to animal gelatin for gelling candies and jellies.',
    commonProducts: ['Halal gummy candies', 'Jams', 'Fruit jellies', 'Baking glazes'],
    quranHadithReference: 'Surah Al-An\'am (6:141)'
  },
  {
    id: 'agar-agar-e406',
    name: 'E406 (Agar-Agar)',
    eCode: 'E406',
    aliases: ['agar', 'kanten', 'vegetable gelatin', 'e-406'],
    status: 'halal',
    statusLabel: 'Halal (100% Seaweed-Derived)',
    emoji: '✅',
    scientificSource: 'Gelatinous polysaccharide extracted from red marine algae (seaweed species such as Gelidium and Gracilaria).',
    islamicRuling: '100% Halal. All non-poisonous marine plant life and seaweed products are universally permissible in Islam.',
    commonProducts: ['Halal jellies', 'Asian desserts', 'Custards', 'Vegetarian marshmallows'],
    quranHadithReference: 'Surah Al-Ma\'idah (5:96) "Lawful to you is game from the sea and its food as provision for you..."'
  },
  {
    id: 'soy-lecithin-e322',
    name: 'E322 (Soy Lecithin)',
    eCode: 'E322',
    aliases: ['soy lecithin', 'sunflower lecithin', 'lecithin', 'e-322'],
    status: 'halal',
    statusLabel: 'Halal (when plant-derived)',
    emoji: '✅',
    scientificSource: 'Natural phospholipid emulsifier extracted mechanically or chemically from soybean or sunflower seed oil.',
    islamicRuling: 'Halal when labeled "Soy Lecithin" or "Sunflower Lecithin". Only rare egg-yolk-derived lecithin requires kosher/halal oversight.',
    commonProducts: ['Chocolate', 'Baking mixes', 'Cooking sprays', 'Cocoa powder'],
    quranHadithReference: 'Surah Al-Baqarah (2:168)'
  },
  {
    id: 'xanthan-gum-e415',
    name: 'E415 (Xanthan Gum)',
    eCode: 'E415',
    aliases: ['xanthan gum', 'e-415'],
    status: 'halal',
    statusLabel: 'Halal (100% Permissible)',
    emoji: '✅',
    scientificSource: 'Polysaccharide produced by the bacterial fermentation of glucose, sucrose, or lactose by Xanthomonas campestris.',
    islamicRuling: 'Halal. Microbial fermentation on plant sugar substrate is clean and permissible.',
    commonProducts: ['Gluten-free baking', 'Salad dressings', 'Sauces', 'Syrups'],
    quranHadithReference: 'Surah Al-Baqarah (2:168)'
  },
  {
    id: 'guar-gum-e412',
    name: 'E412 (Guar Gum)',
    eCode: 'E412',
    aliases: ['guar gum', 'guaran', 'e-412'],
    status: 'halal',
    statusLabel: 'Halal (100% Plant-Derived)',
    emoji: '✅',
    scientificSource: 'Galactomannan polysaccharide extracted from the seeds of the guar plant (Cyamopsis tetragonoloba).',
    islamicRuling: '100% Halal. Derived directly from agricultural guar legume crops.',
    commonProducts: ['Ice creams', 'Yogurts', 'Gluten-free flours', 'Soups'],
    quranHadithReference: 'Surah Al-An\'am (6:141)'
  },
  {
    id: 'caramel-color-e150',
    name: 'E150 (Caramel Color: E150a, E150b, E150c, E150d)',
    eCode: 'E150',
    aliases: ['caramel color', 'e150a', 'e150b', 'e150c', 'e150d', 'e-150'],
    status: 'halal',
    statusLabel: 'Halal (Permissible)',
    emoji: '✅',
    scientificSource: 'Water-soluble food coloring created by the controlled thermal treatment (heating) of food-grade carbohydrates (corn syrup, wheat starch, sugar beet).',
    islamicRuling: 'Halal. Sourced from plant carbohydrates through thermal carmelization.',
    commonProducts: ['Colas', 'Baking sauces', 'Soy sauce', 'Gravies', 'Cereals'],
    quranHadithReference: 'Surah Al-Baqarah (2:168)'
  },
  {
    id: 'titanium-dioxide-e171',
    name: 'E171 (Titanium Dioxide)',
    eCode: 'E171',
    aliases: ['titanium dioxide', 'titania', 'e-171'],
    status: 'halal',
    statusLabel: 'Halal (Mineral Origin)',
    emoji: '✅',
    scientificSource: 'Naturally occurring oxide of titanium mined from ilmenite, rutile, or anatase mineral ores and refined.',
    islamicRuling: 'Halal from an Islamic dietary perspective (pure mineral origin). Note that some health jurisdictions restrict it for food-safety/nanoparticle reasons, but it contains no animal or prohibited elements.',
    commonProducts: ['White icing', 'Skim milk whitening', 'Toothpaste', 'Powdered sugar'],
    quranHadithReference: 'Surah Al-Hadid (57:25)'
  },
  {
    id: 'sodium-benzoate-e211',
    name: 'E211 (Sodium Benzoate)',
    eCode: 'E211',
    aliases: ['sodium benzoate', 'e-211'],
    status: 'halal',
    statusLabel: 'Halal (Synthetic / Chemical Origin)',
    emoji: '✅',
    scientificSource: 'Sodium salt of benzoic acid produced by neutralizing benzoic acid with sodium hydroxide.',
    islamicRuling: 'Halal. Pure chemical preservative containing no animal tissue or intoxicants.',
    commonProducts: ['Soft drinks', 'Pickles', 'Salad dressings', 'Condiments'],
    quranHadithReference: 'Surah Al-Baqarah (2:168)'
  },
  {
    id: 'aspartame-e951',
    name: 'E951 (Aspartame)',
    eCode: 'E951',
    aliases: ['aspartame', 'nutrasweet', 'equal', 'e-951'],
    status: 'halal',
    statusLabel: 'Halal (Synthetic Dipeptide)',
    emoji: '✅',
    scientificSource: 'Artificial non-saccharide sweetener made by methyl ester synthesis from two amino acids (aspartic acid and phenylalanine).',
    islamicRuling: 'Halal. Produced by synthetic or microbial amino acid combination with no porcine or forbidden animal ingredients.',
    commonProducts: ['Diet sodas', 'Sugar-free gums', 'Low-calorie desserts'],
    quranHadithReference: 'Surah Al-Baqarah (2:168)'
  }
];

export interface IngredientScanResult {
  rawQuery: string;
  matchedItem: HalalIngredientItem | null;
  status: HalalStatus;
  statusLabel: string;
  emoji: '✅' | '❌' | '⚠️';
  ingredientName: string;
  scientificSource: string;
  islamicRuling: string;
  quranHadithReference: string;
}

/**
 * Searches the local verified halal database for single or multiple ingredients.
 */
export function lookupIngredientLocally(query: string): IngredientScanResult {
  const cleanQ = query.trim().toLowerCase();
  
  // Direct match by eCode or aliases or name
  const match = VERIFIED_HALAL_INGREDIENTS.find(item => {
    if (item.eCode && item.eCode.toLowerCase() === cleanQ) return true;
    if (item.name.toLowerCase() === cleanQ) return true;
    if (item.aliases.some(alias => alias.toLowerCase() === cleanQ)) return true;
    // Substring match
    if (cleanQ.length >= 3 && item.name.toLowerCase().includes(cleanQ)) return true;
    if (item.eCode && cleanQ.includes(item.eCode.toLowerCase())) return true;
    return false;
  });

  if (match) {
    return {
      rawQuery: query,
      matchedItem: match,
      status: match.status,
      statusLabel: match.statusLabel,
      emoji: match.emoji,
      ingredientName: match.name,
      scientificSource: match.scientificSource,
      islamicRuling: match.islamicRuling,
      quranHadithReference: match.quranHadithReference,
    };
  }

  // Common keywords heuristics if not in static list
  if (
    cleanQ.includes('pork') ||
    cleanQ.includes('bacon') ||
    cleanQ.includes('swine') ||
    cleanQ.includes('ham') ||
    cleanQ.includes('lard') ||
    cleanQ.includes('wine') ||
    cleanQ.includes('beer') ||
    cleanQ.includes('liquor') ||
    cleanQ.includes('carmine') ||
    cleanQ.includes('cochineal')
  ) {
    return {
      rawQuery: query,
      matchedItem: null,
      status: 'haram',
      statusLabel: 'Haram (Forbidden)',
      emoji: '❌',
      ingredientName: query,
      scientificSource: 'Contains or is derived from swine (pork), insect extracts, or intoxicating substances.',
      islamicRuling: 'Forbidden (Haram) under clear Quranic prohibitions regarding swine, intoxicants, or impure substances.',
      quranHadithReference: 'Surah Al-Baqarah (2:173), Surah Al-Ma\'idah (5:90)',
    };
  }

  if (
    cleanQ.includes('fruit') ||
    cleanQ.includes('vegetable') ||
    cleanQ.includes('plant') ||
    cleanQ.includes('sugar') ||
    cleanQ.includes('salt') ||
    cleanQ.includes('flour') ||
    cleanQ.includes('water') ||
    cleanQ.includes('olive') ||
    cleanQ.includes('sunflower') ||
    cleanQ.includes('soy') ||
    cleanQ.includes('palm oil') ||
    cleanQ.includes('corn') ||
    cleanQ.includes('cocoa')
  ) {
    return {
      rawQuery: query,
      matchedItem: null,
      status: 'halal',
      statusLabel: 'Halal (Permissible)',
      emoji: '✅',
      ingredientName: query,
      scientificSource: '100% Plant, mineral, or agricultural botanical origin.',
      islamicRuling: 'Permissible (Halalan Tayyiba). Plants, minerals, and wholesome grains are inherently lawful.',
      quranHadithReference: 'Surah Al-Baqarah (2:168)',
    };
  }

  // Default for unknown chemical or unverified additive: Doubtful (Mashkook)
  return {
    rawQuery: query,
    matchedItem: null,
    status: 'mashkook',
    statusLabel: 'Mashkook / Doubtful (Needs More Detail)',
    emoji: '⚠️',
    ingredientName: query,
    scientificSource: 'Source not definitively identified as 100% plant or synthetic vs animal-derived.',
    islamicRuling: 'Doubtful (Mashkook). Islamic dietary jurisprudence dictates verifying the exact origin (plant vs animal tallow) before consumption.',
    quranHadithReference: 'Sahih al-Bukhari #52 "Leave what makes you doubt for what does not make you doubt"',
  };
}
