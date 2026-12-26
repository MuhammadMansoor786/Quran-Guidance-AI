import { Language } from '../context/LanguageContext.tsx';

export type NamazPostureId = 'qiyam' | 'ruku' | 'sujood';

export interface LocalizedText {
  en: string;
  ur: string;
  roman: string;
}

export interface NamazPostureData {
  id: NamazPostureId;
  label: LocalizedText;
  wrongImage: string;
  correctImage: string;
  wrongMistakes: LocalizedText[];
  correctChecklist: LocalizedText[];
  arabic: string;
  transliteration: LocalizedText;
  meaning: LocalizedText;
  reference: string;
}

export const NAMAZ_POSTURES: NamazPostureData[] = [
  {
    id: 'qiyam',
    label: { en: 'Qiyam', ur: 'قیام', roman: 'Qiyam' },
    wrongImage: '/postures/qiyam-incorrect.svg',
    correctImage: '/postures/qiyam-correct.svg',
    wrongMistakes: [
      { en: 'Gaze lifted or looking around.', ur: 'نظر اوپر اٹھائی ہوئی یا ادھر ادھر دیکھنا۔', roman: 'Nazr upar uthana ya idhar udhar dekhna.' },
      { en: 'Arms left dangling or held loosely far below the navel.', ur: 'بازو لٹکانا یا ناف سے بہت نیچے کمزور انداز میں ہاتھ رکھنا۔', roman: 'Bazoo latkana ya naaf se bohat neeche hath rakhna.' },
      { en: 'Leaning or resting weight on one leg.', ur: 'ایک پیر پر وزن ڈال کر جھکنا یا دباؤ رکھنا۔', roman: 'Ek paon par wazan daal kar jhukna.' },
      { en: 'Feet crossed or spread too widely.', ur: 'پیر آڑے کرنا یا انہیں بہت زیادہ پھیلانا۔', roman: 'Paon aare karna ya bohat zyada phelana.' },
    ],
    correctChecklist: [
      { en: 'Stand upright and calmly toward the Qiblah.', ur: 'قبلہ کی طرف سیدھے اور پرسکون کھڑے ہوں۔', roman: 'Qiblah ki taraf seedhay aur pursukoon kharay hon.' },
      { en: 'Keep the gaze respectfully toward the place of Sujood.', ur: 'نظر سجده کی جگہ کی طرف پستی و تواضع کے ساتھ رکھیں۔', roman: 'Nazr sajde ki jagah ki taraf tawazu ke saath rakhen.' },
      { en: 'Place the right hand over the left on the chest or area between chest and navel.', ur: 'داہنا ہاتھ بائیں ہاتھ، کلائی یا ساعد پر سینہ یا ناف اور سینہ کے درمیان رکھیں۔', roman: 'Dahina hath bayen hath, kalai ya saabid par seenah ya naaf aur seenah ke darmiyan rakhen.' },
      { en: 'Keep feet natural and parallel, with minimal movement.', ur: 'پیر قدرتی، متوازی اور آرام دہ فاصلے پر رکھیں؛ بےہودہ حرکت سے بچیں۔', roman: 'Paon natural, mutawazi aur aramdeh faslay par rakhen.' },
    ],
    arabic: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ',
    transliteration: {
      en: "Subhanak-Allahumma wa bihamdika",
      ur: 'سُبحانَكَ اللّٰہُمَّ وَبِحَمدِکَ',
      roman: 'Subhanak Allahumma wa bihamdika',
    },
    meaning: {
      en: 'Glory be to You, O Allah, and all praise is for You.',
      ur: 'اے اللہ! تو پاک ہے اور تیری ہی تمام تعریف ہے۔',
      roman: 'Aye Allah! Tu paak hai aur teri hi tamaam tareef hai.',
    },
    reference: 'Sunan Abi Dawud 775',
  },
  {
    id: 'ruku',
    label: { en: 'Ruku', ur: 'رکوع', roman: 'Ruku' },
    wrongImage: '/postures/ruku-incorrect.svg',
    correctImage: '/postures/ruku-correct.svg',
    wrongMistakes: [
      { en: 'Head hanging limply or tilted too far upward.', ur: 'سر بے جا جھکا یا بہت زیادہ اوپر اٹھا ہوا ہو۔', roman: 'Sar beja jhuka ya bohat zyada upar utha hua ho.' },
      { en: 'Back hunched or angled only shallowly.', ur: 'کمر زیادہ جُھکی یا صرف معمولی طور پر جھکی ہو۔', roman: 'Kamar zyada jhuki ya sirf mamooli tor par jhuki ho.' },
      { en: 'Hands placed on thighs or shins instead of knees.', ur: 'ہاتھ ران یا پنڈلی پر رکھنا، گھٹنوں پر نہیں۔', roman: 'Hath jaan ya pindli par rakhen, ghutnon par nahi.' },
      { en: 'Knees bent or rushing the posture.', ur: 'گھٹنے موڑنا یا رکوع میں جلدی کرنا۔', roman: 'Ghutne morna ya ruku mein jaldi karna.' },
    ],
    correctChecklist: [
      { en: 'Keep the back level and nearly parallel to the floor.', ur: 'کمر اور پشت کو زمین کے متوازی، ہموار اور مطمئن رکھیں۔', roman: 'Kamar aur pusht ko zameen ke mutawazi aur hamwar rakhen.' },
      { en: 'Place spread fingers firmly over both kneecaps.', ur: 'دونوں گھٹنوں پر کھلی انگلیاں مضبوطی سے رکھیں۔', roman: 'Donon ghutnon par khuli ungliyan mazbooti se rakhen.' },
      { en: 'Keep the head in line with the spine and hold stillness.', ur: 'سر کو ریڑھ کی ہڈی کے ساتھ سیدھ میں رکھیں اور سکون اختیار کریں۔', roman: 'Sar ko reedh ki haddi ke saath seedha rakhen aur sakoon ikhtiyar karen.' },
      { en: 'Keep knees straight and recite the tasbih calmly.', ur: 'گھٹنے سیدھے رکھیں اور تسبیح پرسکون ادا کریں۔', roman: 'Ghutne seedhay rakhen aur tasbih pursukoon ada karen.' },
    ],
    arabic: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ',
    transliteration: {
      en: 'Subhana Rabbiyal-Adheem',
      ur: 'سُبحانَ رَبِّیَ العَظیم',
      roman: 'Subhana Rabbiyal-Adheem',
    },
    meaning: {
      en: 'Glory be to my Lord, the Magnificent.',
      ur: 'میرا رب جو بڑی عظمت والا ہے وہ پاک ہے۔',
      roman: 'Mera Rab jo bohat azeem hai wo paak hai.',
    },
    reference: 'Sahih Muslim 772',
  },
  {
    id: 'sujood',
    label: { en: 'Sujood', ur: 'سجود', roman: 'Sajdah / Sujood' },
    wrongImage: '/postures/sujood-incorrect.svg',
    correctImage: '/postures/sujood-correct.svg',
    wrongMistakes: [
      { en: 'Resting forearms flat like a dog resting.', ur: 'دائیں بائیں کلائیوں یا بازووں کو زمین پر جانور کی طرح رکھنا۔', roman: 'Dahini bayen kalaiyan ya bazoo zameen par janwar ki tarah rakhna.' },
      { en: 'Touching only the forehead and lifting the nose.', ur: 'صرف پیشانی زمین پر رکھنا اور ناک اٹھائے رکھنا۔', roman: 'Sirf peshani zameen par rakhna aur naak uthaye rakhna.' },
      { en: 'Lifting feet or toes off the floor.', ur: 'پیر یا انگلیاں زمین سے اٹھا لینا۔', roman: 'Paon ya ungliyan zameen se utha lena.' },
      { en: 'Resting the abdomen or chest completely on the thighs.', ur: 'پیٹ یا سینہ کو رانوں پر مکمل بسا دینا۔', roman: 'Pet ya seenah ko ranon par mukammal basa dena.' },
    ],
    correctChecklist: [
      { en: 'Place the forehead and nose firmly on the ground.', ur: 'پیشانی اور ناک دونوں کو زمین پر مضبوطی سے رکھیں۔', roman: 'Peshani aur naak donon ko zameen par mazbooti se rakhen.' },
      { en: 'Keep palms at shoulder level, fingers toward the Qiblah.', ur: 'ہاتھ کی ہتھیلیاں کندھوں کے قریب اور انگلیاں قبلہ کی طرف رکھیں۔', roman: 'Hath ki hatheliyan kandhon ke kareeb aur ungliyan Qiblah ki taraf rakhen.' },
      { en: 'Raise elbows off the floor and keep both knees and feet grounded.', ur: 'کونہوں کو زمین سے اٹھائیں اور دونوں گھٹنے اور پیر زمین پر رکھیں۔', roman: 'Kuhniyon ko zameen se uthayen aur donon ghutne aur paon zameen par rakhen.' },
      { en: 'Keep the abdomen lifted and remain calm in Sujood.', ur: 'پیٹ رانوں سے اٹھا کر رکھیں اور سجدے میں پرسکون رہیں۔', roman: 'Pet ranon se uthakar rakhen aur sajde mein pursukoon rahen.' },
    ],
    arabic: 'سُبْحَانَ رَبِّيَ الْأَعْلَىٰ',
    transliteration: {
      en: "Subhana Rabbiyal-A'la",
      ur: 'سُبحانَ رَبِّیَ الأَعلیٰ',
      roman: "Subhana Rabbiyal-A'la",
    },
    meaning: {
      en: 'Glory be to my Lord, the Most High.',
      ur: 'میرا رب جو سب سے بلند ہے وہ پاک ہے۔',
      roman: 'Mera Rab jo sab se buland hai wo paak hai.',
    },
    reference: 'Sahih Muslim 772',
  },
];

export const getLocalizedText = (text: LocalizedText, language: Language): string => text[language];
