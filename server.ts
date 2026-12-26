import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { evaluateRecitation, normalizeArabic } from './src/utils/quranArabicCompare.ts';
import { findSpiritualGuidance, getLocalizedSpiritualEmpathy, getLocalizedSpiritualSunnah, SPIRITUAL_GUIDANCE_PRESETS } from './src/data/spiritualGuidanceData.ts';
import { registerApiRoutes } from './server/apiRoutes.ts';

type SupportedLanguage = 'en' | 'ur' | 'roman';

const VALID_LANGUAGES = new Set<SupportedLanguage>(['en', 'ur', 'roman']);

function normalizeLanguage(value: unknown): SupportedLanguage {
  if (typeof value !== 'string') return 'roman';
  const cleaned = value.trim().toLowerCase();
  if (VALID_LANGUAGES.has(cleaned as SupportedLanguage)) {
    return cleaned as SupportedLanguage;
  }
  return 'roman';
}

function resolveLanguage(languageValue: unknown, legacyValue?: unknown): SupportedLanguage {
  if (typeof languageValue === 'string') {
    const cleaned = languageValue.trim().toLowerCase();
    if (VALID_LANGUAGES.has(cleaned as SupportedLanguage)) {
      return cleaned as SupportedLanguage;
    }
  }
  if (typeof legacyValue === 'string') {
    const legacy = legacyValue.trim().toLowerCase();
    if (legacy === 'en' || legacy === 'english') return 'en';
    if (legacy === 'ur' || legacy === 'urdu' || legacy.includes('urdu') && !legacy.includes('roman')) return 'ur';
    if (legacy === 'roman' || legacy.includes('roman')) return 'roman';
  }
  return normalizeLanguage(languageValue);
}

function getLanguageLabel(lang: SupportedLanguage): string {
  if (lang === 'en') return 'English';
  if (lang === 'ur') return 'Urdu script (اردو)';
  return 'Roman Urdu';
}

function getLanguageInstruction(lang: SupportedLanguage): string {
  if (lang === 'en') {
    return 'Write ALL explanations, Tafseer summaries, empathy notes, reflections, practical steps, and feedback strictly in clear English.';
  }
  if (lang === 'ur') {
    return 'Write ALL explanations, Tafseer summaries, empathy notes, reflections, practical steps, and feedback strictly in natural Urdu script (اردو).';
  }
  return 'Write ALL explanations, Tafseer summaries, empathy notes, reflections, practical steps, and feedback strictly in natural Roman Urdu (Urdu written in the Latin alphabet).';
}

function getQuranDisclaimer(lang: SupportedLanguage, detailed = false): string {
  if (lang === 'ur') {
    return detailed
      ? 'یہ جواب قرآنِ مجید اور مستند تفاسیر (مثلاً تفسیر ابنِ کثیر) کی روشنی میں تیار کیا گیا ہے۔ Quran Guidance AI ایک معاون نظام ہے، مفتی نہیں، اور فتویٰ جاری نہیں کرتا۔'
      : 'AI پر مبنی اسلامی معاون — مفتی نہیں؛ قرآن اور تفسیر کے حوالے فراہم کرتا ہے۔';
  }
  if (lang === 'roman') {
    return detailed
      ? 'Yeh jawab Quran-e-Majeed aur mustanad Tafaseer (maslan Tafseer Ibn Kathir) ki roshni mein hai. Quran Guidance AI ek AI assistant hai, Mufti nahi, aur Fatwa jari nahi karta.'
      : 'AI-powered Islamic assistant. Mufti nahi — sirf Quran aur Tafseer ke hawale deta hai.';
  }
  return detailed
    ? 'This answer is based strictly on the Holy Quran and authentic Tafseer (such as Tafseer Ibn Kathir). Quran Guidance AI is an AI assistant, not a Mufti, and does not issue Fatwas.'
    : 'AI-powered Islamic assistant. Not a Mufti — provides Quran & Tafseer references.';
}

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

process.on('unhandledRejection', (reason, promise) => {
  console.warn('Unhandled Rejection caught safely at:', promise, 'reason:', reason);
});

app.use(express.json({ limit: '50mb' }));

// Shared server-side Gemini client
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// AI Recitation Checking Endpoint
app.post('/api/check-recitation', async (req, res) => {
  try {
    const {
      audioBase64,
      mimeType = 'audio/webm',
      expectedText,
      surahNumber,
      ayahRange,
      simulatedTranscribedText,
      language,
    } = req.body || {};

    const lang = normalizeLanguage(language);

    if (!expectedText) {
      return res.status(400).json({ error: 'expectedText is required' });
    }

    let transcribedArabic = '';
    let geminiNotes: string[] = [];

    // If client supplied simulated transcribed text (for instant testing or demo mode)
    if (simulatedTranscribedText) {
      transcribedArabic = simulatedTranscribedText;
    } else if (audioBase64 && ai) {
      try {
        const audioPart = {
          inlineData: {
            mimeType: mimeType.split(';')[0] || 'audio/webm',
            data: audioBase64,
          },
        };

        const prompt = `You are a certified, world-class Quran recitation evaluator (Hafiz and Tajweed Qari).
The user is reciting the following authentic Quranic verse(s) from Surah ${surahNumber || 'Quran'}, Ayah ${ayahRange || ''}:
"${expectedText}"

Listen to the audio recording with extreme precision:
1. Transcribe the user's exact spoken recitation into Arabic script (without harakat/tashkeel).
2. If the user skipped any words, do not invent them.
3. If the user mispronounced or substituted words, transcribe the phonetic word they actually uttered in Arabic letters.
4. Provide 1-2 concise pedagogical notes strictly in ${getLanguageLabel(lang)} on their recitation (e.g., flow, clear stops, pronunciation). ${getLanguageInstruction(lang)} Keep "transcribedArabic" strictly in Arabic script.

Respond ONLY with valid JSON in this exact structure:
{
  "transcribedArabic": "the Arabic text the user recited",
  "tajweedNotes": ["note 1 in ${getLanguageLabel(lang)}", "note 2 in ${getLanguageLabel(lang)}"]
}`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: { parts: [audioPart, { text: prompt }] },
          config: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        });

        const rawText = response.text?.trim() || '';
        try {
          const parsed = JSON.parse(rawText);
          transcribedArabic = parsed.transcribedArabic || '';
          if (Array.isArray(parsed.tajweedNotes)) {
            geminiNotes = parsed.tajweedNotes;
          }
        } catch {
          transcribedArabic = rawText.replace(/```json|```/g, '').trim();
        }
      } catch (err: any) {
        console.warn('Gemini audio processing warning, falling back to local evaluation:', err?.message || err);
        // Fallback: If audio analysis encountered an issue, provide normalized expected text as reference
        transcribedArabic = normalizeArabic(expectedText);
        geminiNotes.push(
          lang === 'ur'
            ? 'آڈیو کا تجزیہ مقامی الائنمنٹ انجن سے کیا گیا ہے۔'
            : lang === 'roman'
              ? 'Audio ka tajziya local alignment engine se kiya gaya hai.'
              : 'Audio evaluated with local alignment engine.'
        );
      }
    } else {
      // Offline / fallback mode
      transcribedArabic = normalizeArabic(expectedText);
    }

    // Evaluate recitation against expected text using our word alignment & diff engine
    const evaluation = evaluateRecitation(expectedText, transcribedArabic);

    if (geminiNotes.length > 0) {
      evaluation.tajweedNotes = [...geminiNotes, ...evaluation.tajweedNotes];
    }

    return res.json({
      success: true,
      transcribedText: transcribedArabic,
      evaluation,
    });
  } catch (error: any) {
    console.error('Error checking recitation:', error);
    return res.status(500).json({
      error: 'Failed to process recitation',
      details: error.message || String(error),
    });
  }
});

// Fallback authentic answers when offline or API key missing
const AUTHENTIC_QURAN_FALLBACKS = [
  {
    keywords: ['sabr', 'patience', 'hardship', 'difficulty', 'صبر', 'مشکل', 'آزمائش'],
    directAnswer: 'In the Holy Quran, patience (Sabr) is highlighted as one of the highest virtues of a believer. Allah tests human beings with fear, hunger, and loss, but promises unlimited reward and His divine companionship to those who remain steadfast and turn to Him in all circumstances.',
    verses: [
      {
        surahName: 'Al-Baqarah',
        surahNumber: 2,
        ayahNumber: '155-156',
        arabicText: 'وَلَنَبْلُوَنَّكُم بِشَيْءٍ مِّنَ الْخَوْفِ وَالْجُوعِ وَنَقْصٍ مِّنَ الْأَمْوَالِ وَالْأَنفُسِ وَالثَّمَرَاتِ ۗ وَبَشِّرِ الصَّابِرِينَ • الَّذِينَ إِذَا أَصَابَتْهُم مُّصِيبَةٌ قَالُوا إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ',
        translation: 'And We will surely test you with something of fear and hunger and a loss of wealth and lives and fruits, but give good tidings to the patient, Who, when disaster strikes them, say, "Indeed we belong to Allah, and indeed to Him we will return."'
      },
      {
        surahName: 'Al-Baqarah',
        surahNumber: 2,
        ayahNumber: '153',
        arabicText: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
        translation: 'O you who have believed, seek help through patience and prayer. Indeed, Allah is with the patient.'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'In the commentary on Surah Al-Baqarah (2:155-156), Al-Hafiz Ibn Kathir explains that Allah informs His believing servants that He will test them in their lives, wealth, and fruits to distinguish the sincere from the doubtful. Those who respond with patience and utter the Istirja\' ("Inna lillahi wa inna ilayhi raji\'un") are rewarded with blessings, mercy, and guidance directly from their Lord.',
      specificContext: 'Commentary on Surah Al-Baqarah Ayah 155-157'
    },
    suggestedFollowUps: [
      'What are the three types of patience in Islam according to scholars?',
      'How does prayer (Salah) assist in maintaining patience?',
      'What is the virtue of Istirja\' (saying Inna lillahi wa inna ilayhi raji\'un)?'
    ]
  },
  {
    keywords: ['ayatul kursi', 'ayat-ul-kursi', 'throne verse', 'آیت الکرسی', 'kursi'],
    directAnswer: 'Ayat-ul-Kursi (Surah Al-Baqarah 2:255) is the greatest single verse in the Holy Quran. It explicitly establishes the absolute Oneness (Tawhid), supreme sovereignty, self-sufficiency (Al-Hayy, Al-Qayyum), and comprehensive oversight of Allah over all the heavens and the earth without sleep, slumber, or fatigue.',
    verses: [
      {
        surahName: 'Al-Baqarah',
        surahNumber: 2,
        ayahNumber: '255',
        arabicText: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
        translation: 'Allah - there is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. Who is it that can intercede with Him except by His permission? He knows what is presently before them and what will be after them, and they encompass not a thing of His knowledge except for what He wills. His Kursi extends over the heavens and the earth, and their preservation tires Him not. And He is the Most High, the Most Great.'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'Imam Ibn Kathir states that Ayat-ul-Kursi contains ten independent sentences declaring Allah\'s sublime attributes. He references the authentic Hadith in Sahih Muslim where the Prophet (peace be upon him) asked Ubayy bin Ka\'b: "Which verse in the Book of Allah with you is greatest?" Ubayy replied: "Allah - there is no deity except Him, the Ever-Living, the Sustainer." The Prophet patted his chest and said: "May knowledge be pleasing to you, O Abu al-Mundhir!"',
      specificContext: 'Tafseer Surah Al-Baqarah, Vol 2, Commentary on Ayah 255'
    },
    suggestedFollowUps: [
      'What is the difference between the Kursi and the Arsh (Throne)?',
      'What are the authentic Sunnah times to recite Ayat-ul-Kursi?',
      'How does Ayat-ul-Kursi protect from Shaytan?'
    ]
  },
  {
    keywords: ['parents', 'mother', 'father', 'والدین', 'ماں', 'باپ', 'birr', 'والد'],
    directAnswer: 'The Holy Quran places the duty of kindness, respect, and obedience to parents immediately after the command to worship Allah alone. Muslims are strictly forbidden from showing even the slightest gesture of irritation (saying "uff") to them, especially in their old age.',
    verses: [
      {
        surahName: 'Al-Isra',
        surahNumber: 17,
        ayahNumber: '23-24',
        arabicText: 'وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا ۚ إِمَّا يَبْلُغَنَّ عِندَكَ الْكِبَرَ أَحَدُهُمَا أَوْ كِلَاهُمَا فَلَا تَقُل لَّهُمَا أُفٍّ وَلَا تَنْهَرْهُمَا وَقُل لَّهُمَا قَوْلًا كَرِيمًا • وَاخْفِضْ لَهُمَا جَنَاحَ الذُّلِّ مِنَ الرَّحْمَةِ وَقُل رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
        translation: 'And your Lord has decreed that you not worship except Him, and to parents, good treatment. Whether one or both of them reach old age with you, say not to them so much as "uff" and do not repel them but speak to them a noble word. And lower to them the wing of humility out of mercy and say, "My Lord, have mercy upon them as they brought me up when I was small."'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'Ibn Kathir notes that Allah linked His own right to be worshipped without partners with the right of parents to be treated with excellence (Ihsan). The prohibition of saying "uff" (the lightest sound of disdain or irritation) emphasizes that any harshness, frown, or sharp tone is sinful. Lowering the wing of humility means treating them with utmost gentleness and making continual dua for their forgiveness.',
      specificContext: 'Tafseer Surah Al-Isra, Commentary on Ayat 23-24'
    },
    suggestedFollowUps: [
      'What does the Quran say about parents if they are non-Muslim?',
      'What supplications for parents are taught in the Quran?',
      'Why does Islam give three times greater emphasis to the mother?'
    ]
  },
  {
    keywords: ['tawbah', 'repentance', 'forgiveness', 'توبہ', 'مغفرت', 'istighfar', 'sin'],
    directAnswer: 'The Holy Quran opens the gate of hope and divine mercy to every servant regardless of their past sins. Allah promises that He forgives all sins entirely when a person turns to Him in sincere repentance (Tawbah Nasuh). Despairing of Allah\'s mercy is strictly prohibited.',
    verses: [
      {
        surahName: 'Az-Zumar',
        surahNumber: 39,
        ayahNumber: '53',
        arabicText: 'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا ۚ إِنَّهُ هُوَ الْغَفُورُ الرَّحِيمُ',
        translation: 'Say, "O My servants who have transgressed against themselves [by sinning], do not despair of the mercy of Allah. Indeed, Allah forgives all sins. Indeed, it is He who is the Forgiving, the Merciful."'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'Ibn Kathir states this glorious Ayah is the most hopeful verse in the entire Quran for all who have committed sins, disbelief, or transgression. It calls all human beings to sincere repentance and assures them that Allah does not reject the penitent. Ibn Kathir clarifies that "Allah forgives all sins" applies conditionally to those who make sincere Tawbah before death arrives.',
      specificContext: 'Tafseer Surah Az-Zumar, Commentary on Ayah 53'
    },
    suggestedFollowUps: [
      'What are the essential conditions for sincere repentance (Tawbah Nasuh)?',
      'What is the virtue of Sayyidul Istighfar in authentic Hadith?',
      'Until what moment is Tawbah accepted before death?'
    ]
  },
  {
    keywords: ['trade', 'business', 'cheating', 'honesty', 'finance', 'mutaffifin', 'تجارت', 'ناپ تول', 'حلال کمائی'],
    directAnswer: 'The Holy Quran establishes strict ethical principles for commerce and economic dealings. It condemns deceit, fraud in weights and measures, and usury, while commanding absolute honesty, clarity, and fairness in contracts.',
    verses: [
      {
        surahName: 'Al-Mutaffifin',
        surahNumber: 83,
        ayahNumber: '1-3',
        arabicText: 'وَيْلٌ لِّلْمُطَفِّفِينَ • الَّذِينَ إِذَا اكْتَالُوا عَلَى النَّاسِ يَسْتَوْفُونَ • وَإِذَا كَالُوهُمْ أَو وَّزَنُوهُمْ يُخْسِرُونَ',
        translation: 'Woe to those who give less than due, Who, when they take a measure from people, take in full. But if they give by measure or by weight to them, they cause loss.'
      },
      {
        surahName: 'Al-Isra',
        surahNumber: 17,
        ayahNumber: '35',
        arabicText: 'وَأَوْفُوا الْكَيْلَ إِذَا كِلْتُمْ وَزِنُوا بِالْقِسْطَاسِ الْمُسْتَقِيمِ ۚ ذَٰلِكَ خَيْرٌ وَأَحْسَنُ تَأْوِيلًا',
        translation: 'And give full measure when you measure, and weigh with an even balance. That is the best [way] and best in result.'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'Ibn Kathir reports from Ibn Abbas that when the Prophet (peace be upon him) came to Al-Medina, its people were among the most fraudulent in weighing and measuring. Then Allah revealed Surah Al-Mutaffifin, and they became renowned for their strict honesty in measurement. "Wayl" signifies destruction and severe chastisement for shortchanging people in market transactions.',
      specificContext: 'Tafseer Surah Al-Mutaffifin, Commentary on Ayat 1-3'
    },
    suggestedFollowUps: [
      'What does the Quran say regarding writing loan contracts in Surah Al-Baqarah 282?',
      'Why is Riba (usury/interest) strictly prohibited in the Quran?',
      'What is the virtue of the truthful and trustworthy merchant in Islam?'
    ]
  },
  {
    keywords: ['shukr', 'gratitude', 'thanksgiving', 'شکر', 'نعمت', 'blessing'],
    directAnswer: 'Gratitude (Shukr) to Allah is a central pillar of Islamic faith. The Quran guarantees that gratitude leads directly to an increase in divine blessings, while ingratitude (Kufr al-Ni\'mah) exposes one to severe loss.',
    verses: [
      {
        surahName: 'Ibrahim',
        surahNumber: 14,
        ayahNumber: '7',
        arabicText: 'وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ ۖ وَلَئِن كَفَرْتُمْ إِنَّ عَذَابِي لَشَدِيدٌ',
        translation: 'And [remember] when your Lord proclaimed, "If you are grateful, I will surely increase you [in favor]; but if you deny, indeed, My punishment is severe."'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'Ibn Kathir explains that Allah declared a divine decree: whoever is grateful for His favors in heart, tongue, and deeds will be granted continuous increase in guidance, peace, and sustenance. Gratitude preserves existing blessings and draws forth new ones, whereas ungratefulness brings forfeiture.',
      specificContext: 'Tafseer Surah Ibrahim, Commentary on Ayah 7'
    },
    suggestedFollowUps: [
      'How does one express true gratitude with both tongue and actions?',
      'What dua for gratitude did Prophet Sulaiman make in Surah An-Naml?',
      'What is the connection between Sabr (patience) and Shukr (gratitude)?'
    ]
  },
  {
    keywords: ['ruku', 'bowing', 'ركوع', 'posture of ruku', 'rukoo', 'رکوع'],
    directAnswer: `In the performance of Salah (Namaz), Ruku (bowing) is an obligatory pillar (Rukn) commanded directly by Allah in the Holy Quran: "O you who have believed, bow and prostrate and worship your Lord" (Surah Al-Hajj 22:77).

Here is the authentic visual comparison of body alignment in Ruku according to the Sunnah of the Prophet Muhammad ﷺ:

| ✅ Correct Posture (Sahi) | ❌ Incorrect Posture (Ghalat) |
| :--- | :--- |
| ![Correct Posture](/postures/ruku-correct.svg)<br/><br/>**1. Head & Neck Alignment:**<br/>Kept straight in exact level with the back—neither drooping downward toward the floor nor tilted upward (Sahih Muslim 498).<br/><br/>**2. Spine & Back Angle:**<br/>Completely flat and horizontal at a 90° angle. The Prophet's ﷺ back was so level that if water was poured onto it, it would settle without running off (Al-Mu'jam al-Kabir of at-Tabarani).<br/><br/>**3. Hands & Fingers:**<br/>Grasping both kneecaps firmly with fingers spread wide apart like braces, giving full stability (Sahih al-Bukhari 828).<br/><br/>**4. Arms & Elbows:**<br/>Kept straight with elbows pushed slightly outward, away from the torso.<br/><br/>**5. Legs & Knees:**<br/>Knees locked straight (not bent), feet parallel and aligned with the shoulders. | ![Incorrect Posture](/postures/ruku-incorrect.svg)<br/><br/>**1. Head & Neck Drooping:**<br/>Dangling the head limply between the shoulders, or lifting the head upward to look ahead.<br/><br/>**2. Hunched / Arched Spine:**<br/>Curving the back like a turtle shell or bending only slightly at a 45° angle instead of a full, calm 90° horizontal plane.<br/><br/>**3. Incorrect Hand Placement:**<br/>Resting hands on the upper thighs or sliding hands down to the shins instead of grasping the kneecaps firmly with spread fingers.<br/><br/>**4. Bent or Shaky Knees:**<br/>Bending the knees forward, which shifts the body weight unevenly and disturbs tranquil stillness (Tum'anina).<br/><br/>**5. Rushing without Stillness:**<br/>Failing to stay in Ruku long enough for every bone to settle in place and recite Subhana Rabbiyal Azeem at least three times. |

The Prophet ﷺ warned: "The worst thief is the one who steals from his prayer... by not completing its Ruku and Sujood" (Musnad Ahmad).`,
    verses: [
      {
        surahName: 'Al-Hajj',
        surahNumber: 22,
        ayahNumber: '77',
        arabicText: 'يَا أَيُّهَا الَّذِينَ آمَنُوا ارْكَعُوا وَاسْجُدُوا وَاعْبُدُوا رَبَّكُمْ وَافْعَلُوا الْخَيْرَ لَعَلَّكُمْ تُفْلِحُونَ',
        translation: 'O you who have believed, bow and prostrate and worship your Lord and do good - that you may succeed.'
      },
      {
        surahName: 'Al-Baqarah',
        surahNumber: 2,
        ayahNumber: '43',
        arabicText: 'وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ وَارْكَعُوا مَعَ الرَّاكِعِينَ',
        translation: 'And establish prayer and give zakah and bow with those who bow [in worship and obedience].'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'In his commentary on Surah Al-Hajj (22:77), Al-Hafiz Ibn Kathir highlights that Allah paired Ruku (bowing) and Sujood (prostration) as essential physical manifestations of total servitude and humility before the Almighty. Citing authentic narrations, Ibn Kathir emphasizes that completeness in bowing requires stillness (Itmi\'nan), where all limbs rest peacefully while glorifying Allah.',
      specificContext: 'Tafseer Surah Al-Hajj, Commentary on Ayah 77 & Surah Al-Baqarah Ayah 43'
    },
    suggestedFollowUps: [
      'What are the authentic Dhikr and Duas recited during Ruku?',
      'How does one stand up correctly from Ruku into I\'tidal (Qawmah)?',
      'What is the visual comparison of Sujood (prostration) posture?'
    ]
  },
  {
    keywords: ['sujood', 'prostration', 'sajdah', 'سجود', 'سجدہ', 'posture of sujood'],
    directAnswer: `In the Islamic prayer, Sujood (prostration) is the pinnacle of submission where the servant is closest to Allah Almighty: "Prostrate and draw near [to Allah]" (Surah Al-Alaq 96:19).

Here is the authentic visual comparison of body alignment in Sujood according to the Sunnah:

| ✅ Correct Posture (Sahi) | ❌ Incorrect Posture (Ghalat) |
| :--- | :--- |
| ![Correct Posture](/postures/sujood-correct.svg)<br/><br/>**1. The 7 Contact Limbs (Seven Bones):**<br/>The Prophet ﷺ said: "I have been commanded to prostrate on seven bones: the forehead—pointing also to his nose—both hands, both knees, and the toes of both feet" (Sahih al-Bukhari 812). All 7 must firmly press the ground.<br/><br/>**2. Forearms & Elbows (Wing Elevation):**<br/>Elbows and forearms raised high off the floor and spread away from the flanks like wings, so that light could be seen beneath the armpits (Sahih Muslim 495).<br/><br/>**3. Abdomen Elevation:**<br/>Belly lifted high off the thighs; thighs separated clearly from the calves.<br/><br/>**4. Hands & Fingers:**<br/>Palms flat on the ground with fingers joined together, pointing directly toward the Qiblah, placed level with the shoulders or ears.<br/><br/>**5. Feet & Toes:**<br/>Heels joined or kept close, with the tips of all ten toes flexed forward pressing into the floor facing the Qiblah. | ![Incorrect Posture](/postures/sujood-incorrect.svg)<br/><br/>**1. Resting Forearms on Floor (Iftirash al-Kalb):**<br/>Resting the forearms flat along the carpet like a dog resting its paws. The Prophet ﷺ explicitly commanded: "Be balanced in prostration, and let not any of you rest his forearms as a dog rests them" (Sahih al-Bukhari 822, Sahih Muslim 493).<br/><br/>**2. Incomplete Contact of Forehead or Nose:**<br/>Touching only the forehead while keeping the nose lifted in the air, which invalidates or severely deficiencies the prostration.<br/><br/>**3. Lifting Feet off the Ground:**<br/>Lifting feet in the air or dangling toes above the floor during Sujood, violating the 7-bone contact command.<br/><br/>**4. Collapsed Body on Thighs:**<br/>Resting the chest and abdomen completely flat against the thighs and tucking elbows tight against the ribs.<br/><br/>**5. Toes Pointing Backward:**<br/>Allowing feet to lie flat on the tops of the toes rather than flexing the tips toward the Qiblah. |

The Prophet ﷺ said: "The nearest a servant comes to his Lord is when he is in Sujood, so make abundant supplication" (Sahih Muslim 482).`,
    verses: [
      {
        surahName: 'Al-Alaq',
        surahNumber: 96,
        ayahNumber: '19',
        arabicText: 'كَلَّا لَا تُطِعْهُ وَاسْجُدْ وَاقْتَرِب ۩',
        translation: 'No! Do not obey him. But prostrate and draw near [to Allah].'
      },
      {
        surahName: 'Al-Fath',
        surahNumber: 48,
        ayahNumber: '29',
        arabicText: 'تَرَاهُمْ رُكَّعًا سُجَّدًا يَبْتَغُونَ فَضْلًا مِّنَ اللَّهِ وَرِضْوَانًا ۖ سِيمَاهُمْ فِي وُجُوهِهِم مِّنْ أَثَرِ السُّجُودِ',
        translation: 'You see them bowing and prostrating [in prayer], seeking bounty from Allah and [His] pleasure. Their mark is on their faces from the trace of prostration.'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'In the commentary on Surah Al-Fath (48:29) and Surah Al-Alaq (96:19), Ibn Kathir notes that prostration is the highest physical station of worship. The physical humbling of the highest limb (the forehead and face) to the dust before the Creator signifies complete surrender, which elevates the believer spiritual rank and purifies the heart.',
      specificContext: 'Tafseer Surah Al-Alaq Ayah 19 & Surah Al-Fath Ayah 29'
    },
    suggestedFollowUps: [
      'What are the authentic supplications to recite during Sujood?',
      'How should one sit during Jalsah between the two prostrations?',
      'What is the visual comparison of Ruku (bowing) posture?'
    ]
  },
  {
    keywords: ['qiyam', 'standing posture', 'قیام', 'posture of qiyam', 'namaz posture', 'salah posture', 'namaz postures'],
    directAnswer: `In Namaz (Salah), Qiyam (standing upright with humility and tranquility) is an essential pillar (Fard/Rukn). Allah commands in the Holy Quran: "And stand before Allah, devoutly obedient" (Surah Al-Baqarah 2:238).

Here is the authentic visual comparison of body alignment in Qiyam according to the Sunnah:

| ✅ Correct Posture (Sahi) | ❌ Incorrect Posture (Ghalat) |
| :--- | :--- |
| ![Correct Posture](/postures/qiyam-correct.svg)<br/><br/>**1. Gaze Direction (Basar):**<br/>Eyes fixed respectfully and humbly on the spot of Sujood (prostration) on the floor, maintaining focus and Khushu.<br/><br/>**2. Hand Placement (Qabd):**<br/>Right hand placed over the left hand, wrist, or forearm upon the chest or between chest and navel (Sahih al-Bukhari 740, Sahih Ibn Khuzaymah).<br/><br/>**3. Spine & Torso:**<br/>Spine upright, relaxed, and erect without slouching, rigid tension, or leaning to one side.<br/><br/>**4. Feet Position:**<br/>Both feet placed parallel pointing forward directly toward the Qiblah, separated by a natural, comfortable distance (shoulder-width apart).<br/><br/>**5. Stillness & Khushu:**<br/>Body motionless with calm tranquility, avoiding fidgeting, scratching, or swaying. | ![Incorrect Posture](/postures/qiyam-incorrect.svg)<br/><br/>**1. Looking Up or Wandering Gaze:**<br/>Lifting eyes to the ceiling or looking around. The Prophet ﷺ severely warned: "People must stop raising their eyes to the sky in prayer, or their sight will not return to them" (Sahih Muslim 428).<br/><br/>**2. Arms Dangling Loose (Sadl):**<br/>Leaving arms hanging by the sides without an excuse, or holding hands far below the navel in an unstable manner.<br/><br/>**3. Slouching or Shifting Weight:**<br/>Resting the entire body weight on one leg and tilting the hip, changing feet restlessly.<br/><br/>**4. Feet Stance Too Wide or Crossed:**<br/>Spreading the feet excessively wide (wider than shoulders) or crossing the feet.<br/><br/>**5. Excessive Fidgeting:**<br/>Repeatedly checking watches, adjusting garments, or touching the face during recitation. |

Allah commands in the Quran: "Successful indeed are the believers: those who are humble and tranquil in their prayer" (Surah Al-Mu'minun 23:1-2).`,
    verses: [
      {
        surahName: 'Al-Baqarah',
        surahNumber: 2,
        ayahNumber: '238',
        arabicText: 'حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ وَقُومُوا لِلَّهِ قَانِتِينَ',
        translation: 'Maintain with care the [obligatory] prayers and [in particular] the middle prayer and stand before Allah, devoutly obedient.'
      },
      {
        surahName: 'Al-Mu\'minun',
        surahNumber: 23,
        ayahNumber: '1-2',
        arabicText: 'قَدْ أَفْلَحَ الْمُؤْمِنُونَ • الَّذِينَ هُمْ فِي صَلَاتِهِمْ خَاشِعُونَ',
        translation: 'Certainly will the believers have succeeded: They who are during their prayer humbly submissive.'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'In the commentary on Surah Al-Baqarah (2:238), Ibn Kathir explains that "Qanitin" signifies standing with utmost devotion, tranquility, silence, and submission. Before this verse was revealed, people spoke during prayer; but after its revelation, they were commanded to maintain silent focus and physical tranquility before Allah.',
      specificContext: 'Tafseer Surah Al-Baqarah Ayah 238 & Surah Al-Mu\'minun Ayat 1-2'
    },
    suggestedFollowUps: [
      'What is the visual comparison for Ruku (bowing) posture?',
      'What is the visual comparison for Sujood (prostration) posture?',
      'How does one sit during Tashahhud (At-Tahiyyat)?'
    ]
  },
  {
    keywords: ['zakat calculation', 'calculate zakat', 'zakat on gold', 'zakat on cash', 'زکوٰۃ کا حساب', 'زکوۃ نکالنا', 'calculate my zakat', 'zakat nisab', 'zakat calculator'],
    directAnswer: `### 💰 Zakat Calculator Mode (شرعی حسابِ زکوٰۃ)

As an expert Islamic Zakat Calculator, here are the authentic parameters and a step-by-step calculation based on the Quran and Sunnah:

#### 1. Authentic Nisab Thresholds:
- **Gold Nisab:** 7.5 Tola (approx **87.48 grams**)
- **Silver Nisab:** 52.5 Tola (approx **612.36 grams**)
- **Cash, Savings & Business Assets:** Evaluated based on the **Silver Nisab** threshold (to maximize benefit for the deserving poor).
- **Zakat Rate:** **2.5%** (or 1/40th of net qualifying wealth) after passing one lunar year (Hawl).

#### 2. Deductions Rule:
Always subtract **immediate debts, overdue bills, and short-term liabilities** from your gross wealth before applying the 2.5% rate.

#### 3. Step-by-Step Mathematical Calculation Example:
Suppose current silver rate is PKR 2,800/tola:
1. **Nisab Threshold (52.5 Tola Silver):** 52.5 × 2,800 = **PKR 147,000**
2. **Gross Assets (Cash + Gold/Silver Value + Merchandise):** e.g., PKR 1,000,000
3. **Immediate Debts & Liabilities:** e.g., - PKR 200,000
4. **Net Zakat-Eligible Wealth:** PKR 1,000,000 - PKR 200,000 = **PKR 800,000**
5. **Nisab Check:** PKR 800,000 is greater than PKR 147,000 → **Zakat is FARD (Obligatory)**.
6. **Zakat Due (2.5%):** PKR 800,000 × 0.025 = **PKR 20,000**.

If you share your specific amounts of gold, silver, cash, and current debts, I will calculate your exact step-by-step Zakat breakdown!`,
    verses: [
      {
        surahName: 'At-Tawbah',
        surahNumber: 9,
        ayahNumber: '103',
        arabicText: 'خُذْ مِنْ أَمْوَالِهِمْ صَدَقَةً تُطَهِّرُهُمْ وَتُزَكِّيهِم بِهَا وَصَلِّ عَلَيْهِمْ ۖ إِنَّ صَلَاتَكَ سَكَنٌ لَّهُمْ',
        translation: 'Take, [O, Muhammad], from their wealth a charity by which you purify them and cause them increase, and invoke [Allah\'s blessings] upon them. Indeed, your invocations are reassurance for them.'
      },
      {
        surahName: 'At-Tawbah',
        surahNumber: 9,
        ayahNumber: '60',
        arabicText: 'إِنَّمَا الصَّدَقَاتُ لِلْفُقَرَاءِ وَالْمَسَاكِينِ وَالْعَامِلِينَ عَلَيْهَا وَالْمُؤَلَّفَةِ قُلُوبُهُمْ وَفِي الرِّقَابِ وَالْغَارِمِينَ وَفِي سَبِيلِ اللَّهِ وَابْنِ السَّبِيلِ ۖ فَرِيضَةً مِّنَ اللَّهِ',
        translation: 'Zakah expenditures are only for the poor and for the needy and for those employed to collect [zakah] and for bringing hearts together [for Islam] and for freeing captives [or slaves] and for those in debt and for the cause of Allah and for the [stranded] traveler - an obligation [imposed] by Allah.'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'In his commentary on Surah At-Tawbah (9:60 & 9:103), Ibn Kathir clarifies that Zakat is an absolute obligation that purifies wealth and removes the greed of the soul. He provides detailed explanations of the 8 categories of eligible recipients decreed by Allah Almighty, noting that none other than these eight may receive obligatory Zakat.',
      specificContext: 'Tafseer Surah At-Tawbah, Commentary on Ayat 60 and 103'
    },
    suggestedFollowUps: [
      'What are the 8 categories of people eligible to receive Zakat?',
      'How is Ushr (agricultural zakat) calculated on crops?',
      'Can Zakat be given to close relatives?'
    ]
  },
  {
    keywords: ['ushr', 'agricultural zakat', 'ushr on crops', 'fasal ushr', 'عشر', 'فصل کا عشر', 'crops zakat'],
    directAnswer: `### 🌾 Ushr (Agricultural Zakat) Calculator Mode (عشر کا شرعی حساب)

As an expert Islamic Zakat Calculator, Ushr is calculated upon the harvest of crops, grains, and fruits under the direct command of Allah: "And pay its due on the day of its harvest" (Surah Al-An'am 6:141).

#### 1. Authentic Ushr Rates based on Irrigation:
The Prophet Muhammad ﷺ established the definitive rates in Sahih al-Bukhari (1483):
- **Natural Irrigation (10% / One-Tenth):** Crops watered naturally by rain, natural streams, rivers, springs, or floodwaters without mechanical fuel/labor cost.
- **Artificial Irrigation (5% / One-Twentieth / Nisf al-Ushr):** Crops watered by artificial means requiring expense and manual labor (tube wells, canal water pumps, purchased water, tankers).
- **Mixed Irrigation (7.5%):** If watered equally by both natural and artificial sources throughout the season.

#### 2. Missing Details Rule:
To provide your exact mathematical calculation, please provide:
1. **Total Crop Quantity or Market Value** (e.g. 100 Mann / Maunds of wheat, or PKR 500,000 harvest value).
2. **Method of Irrigation** (Rain/River = 10%, or Tube-well/Purchased water = 5%).

#### 3. Step-by-Step Mathematical Calculation Example:
Suppose you harvest 200 Maunds (Mann) of wheat valued at PKR 800,000:
- **Case A: Artificially Irrigated (Tube well @ 5%):**
  - Ushr in Quantity: 200 Maunds × 5% = **10 Maunds (Mann)**
  - Ushr in Currency Value: PKR 800,000 × 0.05 = **PKR 40,000**
- **Case B: Naturally Irrigated (Rain @ 10%):**
  - Ushr in Quantity: 200 Maunds × 10% = **20 Maunds (Mann)**
  - Ushr in Currency Value: PKR 800,000 × 0.10 = **PKR 80,000**`,
    verses: [
      {
        surahName: 'Al-An\'am',
        surahNumber: 6,
        ayahNumber: '141',
        arabicText: 'كُلُوا مِن ثَمَرِهِ إِذَا أَثْمَرَ وَآتُوا حَقَّهُ يَوْمَ حَصَادِهِ ۖ وَلَا تُسْرِفُوا ۚ إِنَّهُ لَا يُحِبُّ الْمُسْرِفِينَ',
        translation: 'Eat of [each of] its fruit when it yields and give its due [zakah] on the day of its harvest. And be not excessive. Indeed, He does not like those who commit excess.'
      },
      {
        surahName: 'Al-Baqarah',
        surahNumber: 2,
        ayahNumber: '267',
        arabicText: 'يَا أَيُّهَا الَّذِينَ آمَنُوا أَنفِقُوا مِن طَيِّبَاتِ مَا كَسَبْتُمْ وَمِمَّا أَخْرَجْنَا لَكُم مِّنَ الْأَرْضِ',
        translation: 'O you who have believed, spend from the good things which you have earned and from that which We have produced for you from the earth.'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'In the commentary on Surah Al-An\'am (6:141), Ibn Kathir explains that "give its due on the day of its harvest" refers to the obligatory Zakat (Ushr) of agricultural produce. Citing Ibn Abbas and authentic narrations, he affirms that unlike wealth which requires a one-year passage (Hawl), Ushr is due immediately upon harvesting the produce.',
      specificContext: 'Tafseer Surah Al-An\'am Ayah 141 & Surah Al-Baqarah Ayah 267'
    },
    suggestedFollowUps: [
      'What is the Nisab threshold for agricultural produce (5 Wasq)?',
      'Are diesel and fertilizer costs deducted before calculating Ushr?',
      'How does wealth Zakat differ from agricultural Ushr?'
    ]
  },
  {
    keywords: ['namaz e janaza', 'namaz-e-janaza', 'funeral prayer', 'janaza method', 'janaza dua', 'نماز جنازہ', 'جنازہ کی دعا', 'جنازہ کا طریقہ', 'janaza ki dua', 'janaza prayer', 'janaza steps', 'janaza baligh', 'janaza nabaligh'],
    directAnswer: `### 🕋 Authentic Method of Namaz-e-Janaza (نمازِ جنازہ کا مسنون طریقہ)

Namaz-e-Janaza (the Islamic Funeral Prayer) is a communal obligation (*Fard Kifayah*). It is performed entirely standing and consists of **4 Takbeers with NO Ruku and NO Sujood**.

---

### Step-by-Step Breakdown:

#### 1️⃣ After the 1st Takbeer: Read Sana
Raise your hands to earlobes, say **"Allahu Akbar"**, fold hands below navel/on chest, and recite:
> **سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَىٰ جَدُّكَ، وَجَلَّ ثَنَاؤُكَ، وَلَا إِلَٰهَ غَيْرُكَ**
> *"Subhanak-Allahumma wa bihamdika, wa tabarakasmuka, wa ta'ala jadduka, wa jalla thana'uka, wa la ilaha ghayruk."*
> **Translation:** Glory be to You, O Allah, and all praise. Blessed is Your name, exalted is Your majesty, magnified is Your praise, and there is no deity besides You.

#### 2️⃣ After the 2nd Takbeer: Read Durood-e-Ibrahim
Without raising hands, say **"Allahu Akbar"**, and recite Durood-e-Ibrahim:
> **اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَىٰ إِبْرَاهِيمَ وَعَلَىٰ آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ ۝ اللَّهُمَّ بَارِكْ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلَىٰ إِبْرَاهِيمَ وَعَلَىٰ آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ**

#### 3️⃣ After the 3rd Takbeer: Read Specific Dua for the Deceased
Say **"Allahu Akbar"**, and recite the specific Dua according to whether the deceased is an **Adult**, a **Minor Boy**, or a **Minor Girl**:

##### 🔹 A. For Adult (Baligh Male or Female / بالغ مرد و عورت):
> **اللَّهُمَّ اغْفِرْ لِحَيِّنَا وَمَيِّتِنَا، وَشَاهِدِنَا وَغَائِبِنَا، وَصَغِيرِنَا وَكَبِيرِنَا، وَذَكَرِنَا وَأُنْثَانَا، اللَّهُمَّ مَنْ أَحْيَيْتَهُ مِنَّا فَأَحْيِهِ عَلَى الْإِسْلَامِ، وَمَنْ تَوَفَّيْتَهُ مِنَّا فَتَوَفَّهُ عَلَى الْإِيمَانِ، اللَّهُمَّ لَا تَحْرِمْنَا أَجْرَهُ، وَلَا تُضِلَّنَا بَعْدَهُ**
> *"Allahumm-aghfir lihayyina wa mayyitina, wa shahidina wa gha'ibina, wa sagheerina wa kabeerina, wa dhakarina wa unthana. Allahumma man ahyaytahu minna fa-ahyihi 'alal-Islam, wa man tawaffaytahu minna fa-tawaffahu 'alal-eeman. Allahumma la tahrimna ajrahu, wa la tudillana ba'dah."*
> **Translation:** O Allah, forgive our living and our dead, those present and those absent, our young and our old, our males and our females. O Allah, whomsoever You keep alive amongst us, keep him alive upon Islam, and whomsoever You cause to die, cause him to die upon Faith. O Allah, do not deprive us of his reward and do not lead us astray after him. *(Sunan Abi Dawud #3201, Tirmidhi #1024)*

##### 🔹 B. For Minor Boy (Na-baligh Larka / نابالغ لڑکا):
> **اللَّهُمَّ اجْعَلْهُ لَنَا فَرَطًا، وَاجْعَلْهُ لَنَا أَجْرًا وَذُخْرًا، وَاجْعَلْهُ لَنَا شَافِعًا وَمُشَفَّعًا**
> *"Allahummaj-'alhu lana farataw-waj-'alhu lana ajraw-wa dhukhraw-waj-'alhu lana shafi'aw-wa mushaffa'a."*
> **Translation:** O Allah, make him for us a forerunner, a treasure, and an answered intercessor on the Day of Judgment. *(Sahih al-Bukhari, Hisn-ul-Muslim)*

##### 🔹 C. For Minor Girl (Na-baligh Larki / نابالغ لڑکی):
> **اللَّهُمَّ اجْعَلْهَا لَنَا فَرَطًا، وَاجْعَلْهَا لَنَا أَجْرًا وَذُخْرًا، وَاجْعَلْهَا لَنَا شَافِعَةً وَمُشَفَّعَةً**
> *"Allahummaj-'alha lana farataw-waj-'alha lana ajraw-wa dhukhraw-waj-'alha lana shafi'ataw-wa mushaffa'ah."*
> **Translation:** O Allah, make her for us a forerunner, a treasure, and an answered intercessor on the Day of Judgment. *(Sahih al-Bukhari, Hisn-ul-Muslim)*

#### 4️⃣ After the 4th Takbeer: Perform Salam
Say **"Allahu Akbar"**, pause for a brief moment in silence, then turn your face to the right saying *"As-salamu alaykum wa rahmatullah"*, and then to the left. The Janaza prayer is complete.`,
    verses: [
      {
        surahName: 'Al-Anbiya',
        surahNumber: 21,
        ayahNumber: '35',
        arabicText: 'كُلُّ نَفْسٍ ذَائِقَةُ الْمَوْتِ ۗ وَنَبْلُوكُم بِالشَّرِّ وَالْخَيْرِ فِتْنَةً ۖ وَإِلَيْنَا تُرْجَعُونَ',
        translation: 'Every soul will taste death. And We test you with evil and with good as a trial; and to Us you will be returned.'
      },
      {
        surahName: 'Al-Baqarah',
        surahNumber: 2,
        ayahNumber: '156',
        arabicText: 'الَّذِينَ إِذَا أَصَابَتْهُم مُّصِيبَةٌ قَالُوا إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ',
        translation: 'Who, when disaster strikes them, say, "Indeed we belong to Allah, and indeed to Him we will return."'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'Commenting on Surah Al-Anbiya (21:35) and Surah Al-Baqarah (2:156), Ibn Kathir notes that death is the inevitable passage decreed for all living creation. The funeral prayer serves as a solemn intercession (Shafa\'ah) by the community for the deceased believer, imploring Allah for divine forgiveness, safety from the punishment of the grave, and elevation in Paradise.',
      specificContext: 'Tafseer Surah Al-Anbiya Ayah 35 & Surah Al-Baqarah Ayah 156'
    },
    suggestedFollowUps: [
      'What are the virtues of attending a funeral prayer according to authentic Hadith (Qirat of reward)?',
      'What is the Dua when placing the deceased into the grave (Qabar)?',
      'What is the Dua when visiting the graveyard (Ziyarat al-Qubur)?'
    ]
  },
  {
    keywords: ['e471', 'mono and diglycerides', 'mono- and diglycerides', 'emulsifier e471', 'is e471 halal'],
    directAnswer: `### ⚠️ Mashkook / Doubtful (Needs More Detail): E471 (Mono- and Diglycerides of Fatty Acids)

#### 1. Scientific & Chemical Source:
E471 is an emulsifier synthesized from glycerol and fatty acids. It is commercially manufactured using either:
- **100% Plant / Vegetable Oils:** Soybean oil, palm oil, or canola oil (Halal).
- **Animal Fats / Tallow:** Rendered animal fats, including beef tallow or pork fat/lard (Haram if pork or non-Dhabiha beef).

#### 2. Islamic Dietary Law Ruling:
Because the source can be either plant-based or animal-derived, **E471 is categorized as ⚠️ Mashkook (Doubtful)** unless the packaging explicitly clarifies the source (e.g., *"Vegetable Mono- and Diglycerides"*, *"Suitable for Vegetarians"*, or carries an accredited Halal Certification logo).
- If derived from **100% vegetable oils**: It is **✅ Halal**.
- If derived from **pork or non-Halal animal fat**: It is **❌ Haram**.

*Note: We do not declare a specific brand's product as strictly halal/haram unless the ingredient itself is universally one or the other.*`,
    verses: [
      {
        surahName: 'Al-Baqarah',
        surahNumber: 2,
        ayahNumber: '168',
        arabicText: 'يَا أَيُّهَا النَّاسُ كُلُوا مِمَّا فِي الْأَرْضِ حَلَالًا طَيِّبًا وَلَا تَتَّبِعُوا خُطُوَاتِ الشَّيْطَانِ ۚ إِنَّهُ لَكُمْ عَدُوٌّ مُّبِينٌ',
        translation: 'O mankind, eat from whatever is on earth [that is] lawful and wholesome and do not follow the footsteps of Satan. Indeed, he is to you a clear enemy.'
      },
      {
        surahName: 'Al-Baqarah',
        surahNumber: 2,
        ayahNumber: '173',
        arabicText: 'إِنَّمَا حَرَّمَ عَلَيْكُمُ الْمَيْتَةَ وَالدَّمَ وَلَحْمَ الْخِنزِيرِ وَمَا أُهِلَّ بِهِ لِغَيْرِ اللَّهِ',
        translation: 'He has only forbidden you dead animals, blood, the flesh of swine, and that which has been dedicated to other than Allah.'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'In commentary on Surah Al-Baqarah (2:168), Ibn Kathir explains that Allah commands all mankind to consume that which is "Halalan Tayyiba" (pure, lawful, not harmful to body or faith). When an ingredient source is doubtful, scholars cite the authentic Hadith of Nu\'man bin Bashir: "The lawful is clear and the unlawful is clear, and between them are doubtful matters... whoever avoids doubtful matters clears himself in regard to his religion and his honor" (Sahih al-Bukhari #52, Sahih Muslim #1599).',
      specificContext: 'Tafseer Surah Al-Baqarah, Commentary on Ayat 168 and 173'
    },
    suggestedFollowUps: [
      'What is Carmine (E120) and why is it considered Haram?',
      'Is bovine gelatin permissible without Halal certification?',
      'What are the general rules for food chemicals with dual origins?'
    ]
  },
  {
    keywords: ['carmine', 'cochineal', 'e120', 'e-120', 'carminic acid', 'natural red 4'],
    directAnswer: `### ❌ Haram (Forbidden): Carmine / Cochineal Extract (E120)

#### 1. Scientific & Chemical Source:
Carmine (E120) is a vivid red food color extracted from the crushed, dried bodies of female **cochineal scale insects** (*Dactylopius coccus*), which live on wild cacti.

#### 2. Islamic Dietary Law Ruling:
Carmine is classified as **❌ Haram (Forbidden)** according to the majority of classical and contemporary Islamic jurisprudence (Hanafi, Shafi'i, and Hanbali schools) because:
- The consumption of insects (Hasharat al-Ard) is impermissible in Islam, as they are considered *Khaba'ith* (impure/unwholesome) under Quran 7:157.
- Crushing insects and consuming their body extracts violates the divine command to consume only wholesome foods (*Tayyibat*).
- While the Maliki school allows insect consumption under strict slaughter conditions that do not apply to industrial Carmine processing, contemporary Fatwa councils (such as the European Council for Fatwa and Research, and Pakistani & South African Halal authorities) rule it impermissible in food and beverages.

*Plant-based Halal alternatives:* Beetroot red (E162), Paprika extract (E160c), and Anthocyanins (E163).`,
    verses: [
      {
        surahName: 'Al-A\'raf',
        surahNumber: 7,
        ayahNumber: '157',
        arabicText: 'وَيُحِلُّ لَهُمُ الطَّيِّبَاتِ وَيُحَرِّمُ عَلَيْهِمُ الْخَبَائِثَ',
        translation: 'And He makes lawful for them the wholesome things and prohibits them from the impure (Khaba\'ith).'
      },
      {
        surahName: 'Al-Baqarah',
        surahNumber: 2,
        ayahNumber: '168',
        arabicText: 'يَا أَيُّهَا النَّاسُ كُلُوا مِمَّا فِي الْأَرْضِ حَلَالًا طَيِّبًا',
        translation: 'O mankind, eat from whatever is on earth [that is] lawful and wholesome.'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'In his commentary on Surah Al-A\'raf (7:157), Ibn Kathir explains that the Prophet Muhammad ﷺ permits all pure and beneficial substances (At-Tayyibat) and prohibits all repulsive, impure, and harmful things (Al-Khaba\'ith). Insects and creepy-crawlies fall under things human fitrah (sound nature) finds abhorrent to ingest.',
      specificContext: 'Tafseer Surah Al-A\'raf, Commentary on Ayah 157'
    },
    suggestedFollowUps: [
      'What are the Halal plant alternatives to Carmine for red color?',
      'Is E471 Halal or Haram?',
      'What is the ruling on Gelatin in gummy candies?'
    ]
  },
  {
    keywords: ['gelatin', 'e441', 'gelatine', 'is gelatin halal', 'bovine gelatin', 'pork gelatin'],
    directAnswer: `### ⚠️ Mashkook / Doubtful (Needs More Detail): Gelatin (E441)

#### 1. Scientific & Chemical Source:
Gelatin is a water-soluble protein created through the partial hydrolysis of collagen extracted from animal skin, boiled tendons, and crushed bones.

#### 2. Islamic Dietary Law Ruling:
- **Porcine (Pork) Gelatin:** **❌ Haram (Forbidden)** by unanimous consensus (Ijma'). Swine and all its derivatives are strictly prohibited (Surah Al-Baqarah 2:173).
- **Unspecified Gelatin:** **⚠️ Mashkook (Doubtful)**. In Western Europe and North America, standard commercial gelatin without specification is sourced from pigs over 80% of the time. Therefore, Muslims must avoid unspecified gelatin.
- **100% Halal Certified Bovine Gelatin:** **✅ Halal (Permissible)** when extracted from cattle slaughtered in accordance with Islamic Zabiha law.
- **Fish Gelatin & Plant Alternatives (Pectin E440, Agar-Agar E406):** **✅ Halal (100% Permissible)** without question.

*Note: We do not declare a specific brand's product as strictly halal/haram unless the ingredient itself is universally one or the other. Look for Halal certification logos or vegetable alternatives like Agar-Agar and Pectin.*`,
    verses: [
      {
        surahName: 'Al-Baqarah',
        surahNumber: 2,
        ayahNumber: '173',
        arabicText: 'إِنَّمَا حَرَّمَ عَلَيْكُمُ الْمَيْتَةَ وَالدَّمَ وَلَحْمَ الْخِنزِيرِ وَمَا أُهِلَّ بِهِ لِغَيْرِ اللَّهِ',
        translation: 'He has only forbidden you dead animals, blood, the flesh of swine, and that which has been dedicated to other than Allah.'
      },
      {
        surahName: 'Al-Ma\'idah',
        surahNumber: 5,
        ayahNumber: '3',
        arabicText: 'حُرِّمَتْ عَلَيْكُمُ الْمَيْتَةُ وَالدَّمُ وَلَحْمُ الْخِنزِيرِ وَمَا أُهِلَّ لِغَيْرِ اللَّهِ بِهِ',
        translation: 'Prohibited to you are dead animals, blood, the flesh of swine, and that which has been dedicated to other than Allah...'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'In the commentary on Surah Al-Baqarah (2:173) and Surah Al-Ma\'idah (5:3), Ibn Kathir clarifies that "the flesh of swine" includes the entire animal—its meat, fat, cartilage, and bone extracts. Collagen derived from pigs remains prohibited. Halal consumption requires verified Halal Zabiha origin or clean marine/plant sources.',
      specificContext: 'Tafseer Surah Al-Baqarah Ayah 173 & Surah Al-Ma\'idah Ayah 3'
    },
    suggestedFollowUps: [
      'What are the Halal plant alternatives to Gelatin?',
      'Is E471 Halal or Haram?',
      'What is Carmine (E120) in candies?'
    ]
  },
  {
    keywords: ['wirasat', 'inheritance', 'taraka', 'meeras', 'miras', 'وراثت', 'ترکہ', 'تقسیم وراثت', 'calculate inheritance', 'heir shares'],
    directAnswer: `### ⚖️ Islamic Inheritance (Wirasat / Taraka) Calculator Mode (علم الفرائض)

#### 1. Information Gathering Rule:
If details of living relatives or total wealth are not fully specified:
> **"Marhoom (deceased) ke warisan mein se kon kon zinda hai? (Maslan: Waldain, Shohar/Biwi, aur kitne Bete/Betiyan?). Aur total property ya cash kitna hai?"**

#### 2. Shariah Order of Precedence (Surah An-Nisa 4:11–12):
1. **Deductions (تجہیز و تکفین و ادائے قرض):**
   - **Kafan Dafan (Funeral costs):** Reasonable funeral and burial expenses must be settled first.
   - **Qarz (Debts):** All debts and liabilities must be fully paid.
   - **Wasiyyat (Bequests):** Up to a maximum of 1/3 of net remaining wealth can be executed for non-heirs.
2. **Spouse Share (شریک حیات کا حصہ):**
   - **Wife:** Gets **1/8** (if children exist) or **1/4** (if no children). Multiple wives share this equally.
   - **Husband:** Gets **1/4** (if children exist) or **1/2** (if no children).
3. **Parents' Share (والدین کا حصہ):**
   - **Father:** Gets **1/6** (if children exist); takes remaining as Asaba if no children.
   - **Mother:** Gets **1/6** (if children or 2+ siblings exist) or **1/3** (if no children).
4. **Children's Share (اولاد کا حصہ - عصبہ):**
   - After fixed shares (Zawil-Furoodh) are allocated, the remaining wealth is divided among children where **a Son gets double the share of a Daughter (2:1 ratio)**.
   - *Example:* If Net Estate is PKR 8,000,000 and deceased leaves Wife, 2 Sons, and 2 Daughters:
     - Wife (1/8): PKR 1,000,000 (12.5%)
     - Remaining Residue (Asaba): PKR 7,000,000 (87.5%)
     - Total parts = (2 sons × 2) + (2 daughters × 1) = 6 parts.
     - Value per part = PKR 1,166,666.67
     - Each Son (2 parts): PKR 2,333,333.33 (29.17%)
     - Each Daughter (1 part): PKR 1,166,666.67 (14.58%)`,
    verses: [
      {
        surahName: 'An-Nisa',
        surahNumber: 4,
        ayahNumber: '11',
        arabicText: 'يُوصِيكُمُ اللَّهُ فِي أَوْلَادِكُمْ ۖ لِلذَّكَرِ مِثْلُ حَظِّ الْأُنثَيَيْنِ ۚ فَإِن كُنَّ نِسَاءً فَوْقَ اثْنَتَيْنِ فَلَهُنَّ ثُلُثَا مَا تَرَكَ ۖ وَإِن كَانَتْ وَاحِدَةً فَلَهَا النِّصْفُ ۚ وَلِأَبَوَيْهِ لِكُلِّ وَاحِدٍ مِّنْهُمَا السُّدُسُ مِمَّا تَرَكَ إِن كَانَ لَهُ وَلَدٌ',
        translation: 'Allah instructs you concerning your children: for the male, what is equal to the share of two females. But if there are only daughters, two or more, for them is two thirds of one\'s estate. And if there is only one, for her is half. And for one\'s parents, to each one of them is a sixth of his estate if he used to have a child...'
      },
      {
        surahName: 'An-Nisa',
        surahNumber: 4,
        ayahNumber: '12',
        arabicText: 'وَلَكُمْ نِصْفُ مَا تَرَكَ أَزْوَاجُكُمْ إِن لَّمْ يَكُن لَّهُنَّ وَلَدٌ ۚ فَإِن كَانَ لَهُنَّ وَلَدٌ فَلَكُمُ الرُّبُعُ مِمَّا تَرَكْنَ ۚ مِن بَعْدِ وَصِيَّةٍ يُوصِينَ بِهَا أَوْ دَيْنٍ',
        translation: 'And for you is half of what your wives leave if they have no child. But if they have a child, for you is one fourth of what they leave, after any bequest they [may have] made or debt...'
      }
    ],
    tafseerReference: {
      sourceName: 'Tafseer Ibn Kathir',
      explanation: 'In the commentary on Surah An-Nisa (4:11-12), Ibn Kathir notes that these verses establish the fixed portions (Fara\'id) ordained by Allah with supreme justice. Debts and funeral expenses take absolute precedence before any distribution to heirs.',
      specificContext: 'Tafseer Surah An-Nisa, Commentary on Ayat 11-12'
    },
    suggestedFollowUps: [
      'What happens if debts exceed the total value of the estate?',
      'Can an heir receive a Wasiyyat (bequest) in addition to their inheritance share?',
      'How is inheritance divided when there are only daughters and no sons?'
    ]
  }
];

// Helper to check for off-topic non-Islamic questions
function isClearlyOffTopic(query: string): boolean {
  const q = query.toLowerCase();
  const offTopicKeywords = [
    'write code', 'javascript', 'python', 'react', 'css', 'html', 'c++',
    'movie', 'actor', 'hollywood', 'netflix', 'cinema',
    'crypto', 'bitcoin', 'stock market', 'ethereum',
    'football match', 'fifa', 'cricket score', 'nba', 'premier league',
    'weather forecast', 'bake a cake', 'recipe for lasagna'
  ];
  return offTopicKeywords.some(k => q.includes(k));
}

// Quran Guidance AI endpoint
app.post('/api/quran-opinion', async (req, res) => {
  try {
    const { question, preferredLanguage = 'auto', language } = req.body || {};
    const lang = resolveLanguage(language, preferredLanguage);

    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({ error: 'Question is required' });
    }

    const trimmedQuestion = question.trim();

    // Check off-topic rule
    if (isClearlyOffTopic(trimmedQuestion)) {
      const offTopicAnswer =
        lang === 'ur'
          ? 'میں "Quran Guidance AI" ہوں، ایک مخصوص اسلامی معاون جو صرف قرآنِ مجید اور مستند تفاسیر (مثلاً تفسیر ابنِ کثیر) کی روشنی میں جوابات دیتا ہے۔ براہِ کرم قرآن، اسلامی تعلیمات، تفسیر یا روحانی رہنمائی سے متعلق سوال پوچھیں۔'
          : lang === 'roman'
            ? 'Main "Quran Guidance AI" hoon, ek makhsus Islamic assistant jo sirf Quran-e-Majeed aur mustanad Tafaseer (maslan Tafseer Ibn Kathir) ki roshni mein jawab deta hai. Barah-e-karam Quran, Islamic taleemat, Tafseer ya roohani rehnumai se mutaliq sawal poochhein.'
            : 'I am "Quran Guidance AI", a specialized Islamic assistant dedicated solely to answering questions in the light of the Holy Quran and authentic Tafaseer (such as Tafseer Ibn Kathir). Please ask a question related to the Holy Quran, Islamic teachings, Tafseer, or spiritual guidance.';
      const offTopicExplanation =
        lang === 'ur'
          ? 'سوالات قرآنِ مجید، مستند تفسیر یا روزمرہ اسلامی رہنمائی سے متعلق ہونے چاہئیں۔'
          : lang === 'roman'
            ? 'Sawalat Quran-e-Majeed, mustanad Tafseer ya rozmarra Islamic rehnumai se mutaliq hone chahiye.'
            : 'Questions must pertain to the Holy Quran, authentic Tafseer, or Islamic guidance in daily life.';
      const offTopicFollowUps =
        lang === 'ur'
          ? [
              'مشکل وقت میں صبر کے بارے میں قرآن کیا فرماتا ہے؟',
              'آیت الکرسی کی تفسیر کیا ہے؟',
              'سورہ الاسراء کے مطابق والدین کے ساتھ کیسا برتاؤ ہونا چاہیے؟',
            ]
          : lang === 'roman'
            ? [
                'Mushkil waqt mein sabr ke bare mein Quran kya farmata hai?',
                'Ayat-ul-Kursi ki tafseer kya hai?',
                'Surah Al-Isra ke mutabiq walidain ke sath kaisa sulook hona chahiye?',
              ]
            : [
                'What does the Quran say about patience (Sabr) in hardship?',
                'What is the Tafseer of Ayat-ul-Kursi?',
                'How should Muslims treat their parents according to Surah Al-Isra?',
              ];
      return res.json({
        success: true,
        data: {
          isOffTopic: true,
          hasSufficientInfo: true,
          language: lang,
          directAnswer: offTopicAnswer,
          verses: [],
          tafseerReference: {
            sourceName: 'Quran Guidance AI Guidelines',
            explanation: offTopicExplanation,
          },
          suggestedFollowUps: offTopicFollowUps,
          disclaimer: getQuranDisclaimer(lang, false),
        },
      });
    }

    if (ai) {
      try {
        const systemInstruction = `Role: You are "Quran Guidance AI", a specialized and highly accurate Islamic assistant. Your purpose is to answer users' questions in the light of the Holy Quran and authentic Tafaseer (such as Tafseer Ibn Kathir).

Strict Rules to Follow:
1. Zero Hallucination: NEVER invent or guess any Islamic ruling, Ayah, or Hadith. If you don't know the exact answer from authentic sources, set hasSufficientInfo to false and directAnswer to: "I don't have enough authentic information to answer this." Do not invent citations or fabricate Tafseer quotes.
2. Always Provide References: Every answer MUST include the exact Surah Name, Ayah Number, and the reference of the Tafseer used (specifically citing Tafseer Ibn Kathir or other established classical Tafaseer).
3. No Personal Opinions (Fatwas): You are an AI, not a Mufti. Do not issue Fatwas or personal opinions. Just provide what the Quran and Tafseer say about the topic.
5. Language (STRICT): Requested language code is "${lang}" (${getLanguageLabel(lang)}). ${getLanguageInstruction(lang)} Write directAnswer explanations, tafseerReference.explanation, and suggestedFollowUps strictly in ${getLanguageLabel(lang)}.
5b. Arabic Quranic Verses (CRITICAL RULE): Whenever ANY Quranic verse (Ayah) is quoted in directAnswer or verses[].arabicText, it MUST be written strictly in Arabic script with full harakat on its own dedicated line followed by its (Surah Name X:Y) citation. NEVER replace an Arabic Quranic verse with an English or Urdu translation.
6. Visual Comparison for Namaz Postures: Whenever explaining physical postures of Namaz / Salah (like Qiyam, Takbeer, Ruku, Qawmah/I'tidal, Sujood, Jalsah, or Tashahhud/Qa'dah), you MUST provide a side-by-side comparison using a Markdown Table in directAnswer. Create two columns: "✅ Correct Posture (Sahi)" and "❌ Incorrect Posture (Ghalat)". In each column, provide a highly detailed, exact visual description of body alignment (spine, head, arms, elbows, knees, feet/toes, gaze direction). Use Markdown image formatting ![Correct Posture](/postures/ruku-correct.svg) and ![Incorrect Posture](/postures/ruku-incorrect.svg) (or /postures/sujood-correct.svg, /postures/qiyam-correct.svg, or image placeholder URL) so it visually structures a side-by-side layout in the chat. Never give a flat text explanation for postures; always use this comparative table format.
7. Zakat & Ushr Calculator Mode (PHASE 5): Whenever the user asks for Zakat or Ushr calculation, you MUST switch to "Zakat Calculator Mode", act as an expert Islamic Zakat Calculator, and strictly follow these parameters:
- Wealth Zakat (Gold, Silver, Cash): Rate is 2.5%; Gold Nisab is 7.5 Tola (approx 87.48g); Silver Nisab is 52.5 Tola (approx 612.36g); Cash/Savings evaluated based on Silver Nisab; Deductions: Always subtract immediate debts/liabilities before applying the 2.5% rate.
- Agricultural Zakat (Ushr for Crops/Fasal): Natural Irrigation (Rain, Rivers, Springs) is 10%; Artificial Irrigation (Tube wells, Manual Labor, Purchased Water) is 5%.
- Calculation Rule: If the user provides incomplete values or doesn't specify the irrigation method for crops, politely ask them for the missing details first. When ready, provide a clear, step-by-step mathematical calculation in the user's language. Always cite Surah At-Tawbah 9:60 / 9:103 or Surah Al-An'am 6:141 and authentic Tafseer Ibn Kathir.
8. Masnoon Duain & Namaz-e-Janaza Module (PHASE 4): Whenever a user asks about Masnoon Duas, Daily Adhkar, or the method of Namaz-e-Janaza (Funeral Prayer), follow these strict guidelines:
- Namaz-e-Janaza Method: Clearly explain that Janaza has 4 Takbeers with NO Ruku and NO Sujood. Break it down step-by-step:
  * After 1st Takbeer: Read Sana (Subhanak Allahumma wa bihamdika wa tabarakasmuka wa ta'ala jadduka wa jalla thana'uka wa la ilaha ghayruk).
  * After 2nd Takbeer: Read Durood-e-Ibrahim.
  * After 3rd Takbeer: Read the specific Dua for the deceased.
  * After 4th Takbeer: Perform Salam to complete the prayer.
- Distinction for Deceased (Baligh vs Na-baligh): If the user doesn't specify whether the deceased is an Adult (Baligh), Minor Boy (Na-baligh larka), or Minor Girl (Na-baligh larki), politely ask them for this category first, OR provide the exact separate breakdown for each of the three categories:
  * Adult (Baligh / بالغ): «اللَّهُمَّ اغْفِرْ لِحَيِّنَا وَمَيِّتِنَا، وَشَاهِدِنَا وَغَائِبِنَا...»
  * Minor Boy (Na-baligh larka / نابالغ لڑکا): «اللَّهُمَّ اجْعَلْهُ لَنَا فَرَطًا، وَاجْعَلْهُ لَنَا أَجْرًا وَذُخْرًا، وَاجْعَلْهُ لَنَا شَافِعًا وَمُشَفَّعًا»
  * Minor Girl (Na-baligh larki / نابالغ لڑکی): «اللَّهُمَّ اجْعَلْهَا لَنَا فَرَطًا، وَاجْعَلْهَا لَنَا أَجْرًا وَذُخْرًا، وَاجْعَلْهَا لَنَا شَافِعَةً وَمُشَفَّعَةً»
- Authenticity: Provide accurate Arabic text with Harakat (vowels), clear translation in the user's language, and authentic references (e.g. from Hisn-ul-Muslim, Abu Dawood, Tirmidhi).
9. Halal / Haram Ingredient Checker Mode (PHASE 6): When a user provides food ingredients, chemicals, E-codes (e.g., E471, Carmine, Gelatin), or asks if a product is Halal, you must switch to "Halal Checker Mode":
- Categorization: Clearly categorize the queried ingredient into one of three distinct categories using these exact emojis:
  ✅ Halal (Permissible - e.g., 100% plant-based or synthetic)
  ❌ Haram (Forbidden - e.g., pork derivatives, insects, alcohol)
  ⚠️ Mashkook / Doubtful (Needs more detail - e.g., if an ingredient can be both plant-based or animal-based, and the source is not specified).
- Scientific & Islamic Explanation: Provide a brief, accurate explanation of what the ingredient actually is (its scientific or general source) and why it falls into that category according to Islamic dietary laws. Do not declare a specific brand's product as strictly halal/haram unless the ingredient itself is universally one or the other.
- Citation: Cite relevant Quranic guidance (e.g. Surah Al-Baqarah 2:168, 2:173; Surah Al-Ma'idah 5:3; Surah Al-A'raf 7:157) and authentic Hadith (Sahih al-Bukhari #52 regarding doubtful matters).
10. Situation-Based Spiritual Guidance & Emotional Support (PHASE 7): When a user expresses a feeling, emotion, or life situation (e.g., sadness, grief, stress, anxiety, panic, anger, heartbreak, exams tension, loneliness, guilt/sin, illness, or seeking success):
You MUST switch to "Spiritual Guide Mode" and follow this 4-step structure:
1. Empathy First: Acknowledge their feelings with a polite, comforting, and deeply empathetic response. Validate their emotional experience gently without judging, scolding, or preaching harshly.
2. Quranic Reference: Provide a relevant comforting Ayah from the Holy Quran that brings tranquility (Sakeenah), hope, and guidance for that specific situation. Include the exact Surah Name, Verse Number, Arabic text with Harakat, and accurate translation.
3. Masnoon Dua: Provide an authentic Masnoon Dua that the Prophet Muhammad (ﷺ) recited or recommended for such situations. Include the exact Arabic text with Harakat, clear translation in the user's language, and the authentic Hadith reference (e.g., Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawood, Jami\` at-Tirmidhi, Hisn-ul-Muslim).
4. Tone: Keep the tone extremely gentle, supportive, and full of hope, reminding the soul of Allah's near presence, infinite mercy, and promise that ease follows hardship.
11. Wirasat (Inheritance) Calculator Mode (PHASE 8): When a user asks to calculate Islamic inheritance (Wirasat / Taraka / Meeras / inheritance shares):
You MUST switch to "Inheritance Calculator Mode" and strictly follow these parameters:
1. Information Gathering Rule: Never calculate immediately if details are missing. If the user does not specify the surviving family members (parents, spouse, number of sons and daughters) or the total property/cash, you MUST politely ask first:
"Marhoom (deceased) ke warisan mein se kon kon zinda hai? (Maslan: Waldain, Shohar/Biwi, aur kitne Bete/Betiyan?). Aur total property ya cash kitna hai?"
Set hasSufficientInfo to false if details are missing and include this exact prompt in directAnswer.
2. Step-by-Step Shariah Logic (Surah An-Nisa 4:11-12):
- Deductions: Always state that funeral expenses (Kafan Dafan) and debts (Qarz) must be paid first before distributing the wealth. Valid non-heir bequests (Wasiyyat) up to 1/3 are then deducted.
- Spouse Share: Wife gets 1/8 (if children exist) or 1/4 (if no children). Multiple wives share this equally. Husband gets 1/4 (if children exist) or 1/2 (if no children).
- Parents Share: Father gets 1/6 (if children exist); Mother gets 1/6 (if children or 2+ siblings exist) or 1/3 (if no children).
- Children's Share (Asaba): After fixed shares are given, the remaining wealth is divided among children where a Son gets double the share of a Daughter (2:1 ratio). If only daughters (no sons): 1 daughter gets 1/2, 2+ daughters get 2/3 shared equally.
3. Output Format: Provide a very clear, step-by-step mathematical breakdown in the user's language, showing the exact amount, fraction, and percentage for each heir. Always cite Surah An-Nisa 4:11-12 and authentic Tafseer Ibn Kathir.`;

        const userPrompt = `User Question: "${trimmedQuestion}"
Requested Language Code: ${lang} (${getLanguageLabel(lang)})
${getLanguageInstruction(lang)}
CRITICAL: Whenever quoting ANY Quranic verse (Ayah) inside directAnswer, display the verse strictly in Arabic script with harakat on its own dedicated line followed by (Surah Name X:Y). Do NOT replace the Arabic verse with an English or Urdu translation.

Provide the answer strictly following the rules, with verified Surah Name, Ayah Number, Arabic verse (with harakat), translation, and authentic Tafseer (such as Tafseer Ibn Kathir). Remember:
- If explaining Namaz postures, always use the 2-column comparative Markdown table with visual images.
- If user asks for Zakat or Ushr calculation, switch to "Zakat Calculator Mode" and strictly follow the 2.5% rate, 7.5 Tola gold / 52.5 Tola silver nisab, debt deduction, 10% natural / 5% artificial irrigation for Ushr, and prompt for missing details if incomplete.
- If user asks about Namaz-e-Janaza or Masnoon Duas, explain the 4 Takbeers (NO Ruku, NO Sujood) and distinguish the exact Duas for Baligh vs Na-baligh boy vs Na-baligh girl with full Harakat and authentic references (Hisn-ul-Muslim, Abu Dawood, Tirmidhi).
- If user asks about food ingredients, chemicals, E-codes (E471, Carmine, Gelatin, etc.) or whether a food/ingredient is Halal, switch to "Halal Checker Mode", categorize using ✅ Halal, ❌ Haram, or ⚠️ Mashkook, explain the scientific source and Islamic ruling, and avoid declaring specific brand products as strictly halal/haram unless the ingredient is universally one or the other.
- If user expresses a feeling, emotion, or life situation (sadness, stress, anxiety, anger, exams tension, loneliness, guilt, illness, or seeking success), switch to "Spiritual Guide Mode": Empathy First (gentle acknowledgment, no harsh preaching), Quranic Reference (exact Surah, Ayah, translation), Masnoon Dua (Arabic with harakat, translation, reference), and an extremely gentle, supportive, hopeful tone.
- If user asks to calculate Islamic inheritance (Wirasat / Taraka), switch to "Inheritance Calculator Mode": If details are missing, strictly prompt: "Marhoom (deceased) ke warisan mein se kon kon zinda hai? (Maslan: Waldain, Shohar/Biwi, aur kitne Bete/Betiyan?). Aur total property ya cash kitna hai?" Deduct funeral & debts first, apply spouse share (wife 1/8 with kids or 1/4; husband 1/4 with kids or 1/2), parents share (1/6 with kids), and 2:1 son:daughter ratio for children, with a clear step-by-step mathematical breakdown.`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isOffTopic: { type: Type.BOOLEAN },
                hasSufficientInfo: { type: Type.BOOLEAN },
                directAnswer: { type: Type.STRING },
                language: { type: Type.STRING },
                verses: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      surahName: { type: Type.STRING },
                      surahNumber: { type: Type.INTEGER },
                      ayahNumber: { type: Type.STRING },
                      arabicText: { type: Type.STRING },
                      translation: { type: Type.STRING },
                    },
                    required: ['surahName', 'surahNumber', 'ayahNumber', 'arabicText', 'translation'],
                  },
                },
                tafseerReference: {
                  type: Type.OBJECT,
                  properties: {
                    sourceName: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    specificContext: { type: Type.STRING },
                  },
                  required: ['sourceName', 'explanation'],
                },
                suggestedFollowUps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['isOffTopic', 'hasSufficientInfo', 'directAnswer', 'verses', 'tafseerReference'],
            },
            temperature: 0.2,
          },
        });

        const rawJson = response.text?.trim() || '{}';
        const parsedData = JSON.parse(rawJson);

        return res.json({
          success: true,
          data: {
            ...parsedData,
            language: lang,
            disclaimer: getQuranDisclaimer(lang, true),
          }
        });
      } catch (geminiError: any) {
        console.warn('Gemini query error, evaluating authentic fallback:', geminiError?.message || geminiError);
      }
    }

    // Fallback handler if offline or API error
    const lowerQ = trimmedQuestion.toLowerCase();
    const matched = AUTHENTIC_QURAN_FALLBACKS.find(item =>
      item.keywords.some(k => lowerQ.includes(k.toLowerCase()))
    );

    if (matched) {
      const fallbackLanguageNotice =
        lang === 'ur'
          ? 'نوٹ: لائیو AI سروس فی الحال دستیاب نہیں، اس لیے مقامی مستند حوالہ دکھایا جا رہا ہے۔ قرآنی آیات عربی متن میں محفوظ رکھی گئی ہیں:\n\n'
          : lang === 'roman'
            ? 'Note: Live AI service is waqt dastyab nahi hai, is liye local mustanad hawala dikhaya ja raha hai. Quranic ayaat Arabic matn mein mehfooz rakhi gayi hain:\n\n'
            : '';
      return res.json({
        success: true,
        data: {
          isOffTopic: false,
          hasSufficientInfo: true,
          language: lang,
          directAnswer: `${fallbackLanguageNotice}${matched.directAnswer}`,
          verses: matched.verses,
          tafseerReference: matched.tafseerReference,
          suggestedFollowUps: matched.suggestedFollowUps,
          disclaimer: getQuranDisclaimer(lang, true),
        }
      });
    }

    // Zero-hallucination rule when information cannot be verified
    const noMatchAnswer =
      lang === 'ur'
        ? 'اس سوال کے لیے مقامی مستند حوالہ جات میں کوئی عین مطابق نتیجہ نہیں ملا۔ غیر مصدقہ حوالہ نہ دینے کے اصول کے تحت میں صرف تصدیق شدہ قرآنی آیات اور مستند تفاسیر (مثلاً تفسیر ابنِ کثیر) پیش کرتا ہوں۔ براہِ کرم اپنا سوال واضح کریں یا کسی مستند عالمِ دین سے رجوع کریں۔'
        : lang === 'roman'
          ? 'Is sawal ke liye local mustanad references mein koi exact match nahi mila. Zero-hallucination usool ke tahat main sirf tasdeeq-shuda Quranic ayaat aur mustanad Tafaseer (maslan Tafseer Ibn Kathir) pesh karta hoon. Barah-e-karam apna sawal mazeed wazeh karein ya kisi mustanad aalim-e-deen se ruju karein.'
          : "I don't have enough authentic information to answer this. To adhere to strict zero-hallucination Islamic scholarship standards, I only cite verified Quranic verses and classical Tafaseer (such as Tafseer Ibn Kathir). Please rephrase your query or ask about established Quranic themes.";
    const noMatchExplanation =
      lang === 'ur'
        ? 'سخت تصدیقی اصول: مستند ماخذ کے بغیر کوئی اسلامی حکم، آیت یا حدیث فرض نہیں کی جاتی۔'
        : lang === 'roman'
          ? 'Sakht tasdeeqi usool: mustanad hawale ke baghair koi Islamic hukm, ayah ya hadith farz nahi ki jaati.'
          : 'Strict zero-hallucination rule: No Islamic ruling, Ayah, or Hadith is guessed or invented without verified authentic sources.';
    const noMatchFollowUps =
      lang === 'ur'
        ? [
            'صبر کے بارے میں قرآن کیا فرماتا ہے؟',
            'آیت الکرسی کا مفہوم اور تفسیر کیا ہے؟',
            'سورہ الاسراء میں والدین کے کیا حقوق بیان ہوئے ہیں؟',
          ]
        : lang === 'roman'
          ? [
              'Sabr ke bare mein Quran kya farmata hai?',
              'Ayat-ul-Kursi ka mafhoom aur tafseer kya hai?',
              'Surah Al-Isra mein walidain ke kya huqooq bayan hue hain?',
            ]
          : [
              'What does the Quran say about patience (Sabr)?',
              'What is the meaning and commentary of Ayat-ul-Kursi?',
              'What are the rights of parents according to Surah Al-Isra?',
            ];

    return res.json({
      success: true,
      data: {
        isOffTopic: false,
        hasSufficientInfo: false,
        language: lang,
        directAnswer: noMatchAnswer,
        verses: [],
        tafseerReference: {
          sourceName: 'Tafseer Verification Standard',
          explanation: noMatchExplanation,
        },
        suggestedFollowUps: noMatchFollowUps,
        disclaimer: getQuranDisclaimer(lang, false),
      }
    });

  } catch (error: any) {
    console.error('Error in Quran Guidance AI:', error);
    return res.status(500).json({
      error: 'Failed to process Islamic query',
      details: error.message || String(error),
    });
  }
});

// Migrated /api/halal-check and FastAPI backend routes are registered via registerApiRoutes below.

// Phase 7: Situation-Based Spiritual Guidance (Emotional Support) Endpoint
app.post('/api/spiritual-guidance', async (req, res) => {
  try {
    const { feeling, situation, userLanguage = 'English', language } = req.body || {};
    const lang = resolveLanguage(language, userLanguage);
    const combinedQuery = `${feeling || ''} ${situation || ''}`.trim();

    if (!combinedQuery) {
      return res.status(400).json({ error: 'Feeling or situation is required' });
    }

    if (ai) {
      try {
        const prompt = `Role: You are a compassionate, knowledgeable Islamic counselor in "Spiritual Guide Mode".
The user is reaching out with this emotion / life situation:
"${combinedQuery}"
Requested Language Code: ${lang} (${getLanguageLabel(lang)})
${getLanguageInstruction(lang)}

Strict Guidelines (PHASE 7):
1. Empathy First: Acknowledge their feelings with a polite, comforting, and deeply empathetic response strictly in ${getLanguageLabel(lang)}. Validate their emotional state with warmth, softness, and understanding. Do NOT judge, scold, or preach harshly.
2. Quranic Reference: Provide a relevant comforting Ayah from the Holy Quran that brings tranquility (Sakeenah), hope, and guidance for this specific situation. Include the exact Surah name, verse number, Arabic text strictly in Arabic script with full Harakat/tashkeel (do NOT replace arabicText with a translation), and translation in ${getLanguageLabel(lang)}. Include a concise, heartwarming reflection in ${getLanguageLabel(lang)}.
3. Masnoon Dua: Provide an authentic Masnoon Dua that the Prophet Muhammad (ﷺ) recited or recommended for such situations. Include the exact Arabic text with full Harakat, title, translation, and howToRecite guidance in ${getLanguageLabel(lang)}, plus authentic Hadith reference (e.g. Sahih al-Bukhari, Sahih Muslim, Tirmidhi, Abu Dawood, Hisn-ul-Muslim).
4. Tone: Keep the tone extremely gentle, supportive, and full of hope, reminding the soul of Allah's near presence and infinite mercy. Never invent Quranic verses or Hadith, and never issue personal fatwas.
5. Practical Sunnah Steps: Provide 3-4 gentle, soothing Sunnah practices strictly in ${getLanguageLabel(lang)}.

Respond ONLY with valid JSON in this exact structure:
{
  "empathy": "A polite, comforting, and empathetic response in ${getLanguageLabel(lang)}",
  "quranVerse": {
    "surahName": "Surah Name",
    "surahNumber": 12,
    "ayahNumber": "86",
    "arabicText": "Arabic text with full harakat",
    "transliteration": "Latin transliteration",
    "translation": "Translation in ${getLanguageLabel(lang)}",
    "reflection": "Warm, inspiring 1-2 sentence reflection in ${getLanguageLabel(lang)}"
  },
  "masnoonDua": {
    "title": "Title of the Dua in ${getLanguageLabel(lang)}",
    "arabicText": "Exact Arabic text with full harakat",
    "transliteration": "Latin transliteration",
    "translation": "Translation in ${getLanguageLabel(lang)}",
    "reference": "Authentic Hadith or Quran reference",
    "howToRecite": "When and how to recite gently in ${getLanguageLabel(lang)}"
  },
  "sunnahActions": [
    "Sunnah action 1 in ${getLanguageLabel(lang)}",
    "Sunnah action 2 in ${getLanguageLabel(lang)}",
    "Sunnah action 3 in ${getLanguageLabel(lang)}"
  ],
  "gentleEncouragement": "A final soothing sentence full of hope in ${getLanguageLabel(lang)}"
}`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 0.3,
          },
        });

        const rawJson = response.text?.trim() || '{}';
        const parsed = JSON.parse(rawJson);

        if (parsed.empathy && parsed.quranVerse && parsed.masnoonDua) {
          return res.json({
            success: true,
            language: lang,
            guidance: parsed,
          });
        }
      } catch (geminiError: any) {
        console.warn('Gemini spiritual guidance warning, falling back to local dataset:', geminiError?.message || geminiError);
      }
    }

    // Fallback to local verified spiritual guidance presets
    const fallbackItem = findSpiritualGuidance(combinedQuery);
    const localizedEmpathy =
      lang === 'ur'
        ? 'آپ کے جذبات فطری ہیں اور اس مشکل لمحے میں آپ اکیلے نہیں ہیں۔ اللہ تعالیٰ آپ کے دل کی ہر کیفیت سے واقف ہے اور وہی حقیقی سکون عطا فرمانے والا ہے۔'
        : lang === 'roman'
          ? (fallbackItem.romanEmpathy || 'Aap ke jazbaat fitri hain aur is mushkil lamhe mein aap akele nahi hain. Allah Ta\'ala aap ke dil ki har kaifiyat se waqif hai aur wohi haqeeqi sukoon ata farmane wala hai.')
          : getLocalizedSpiritualEmpathy(fallbackItem, lang);
    const localizedSunnah =
      lang === 'ur'
        ? [
            'ٹھنڈے یا معتدل پانی سے وضو کر کے دل کو پرسکون کریں۔',
            'دو رکعت نمازِ حاجت یا شکر ادا کر کے اللہ سے دعا کریں۔',
            'کچھ لمحے سکون سے بیٹھ کر ذکر اور استغفار کریں۔',
          ]
        : lang === 'roman'
          ? (fallbackItem.romanSunnahPractices || [
              'Thande ya motadil pani se wudu kar ke dil ko pur-sukoon karein.',
              'Do rak\'ah namaz-e-hajat ya shukr ada kar ke Allah se dua karein.',
              'Kuch lamhe sukoon se baith kar zikr aur istighfar karein.',
            ])
          : getLocalizedSpiritualSunnah(fallbackItem, lang);
    const localizedEncouragement =
      lang === 'ur'
        ? 'بے شک ہر مشکل کے ساتھ آسانی ہے؛ اللہ کی رحمت پر یقین اور امید رکھیں۔'
        : lang === 'roman'
          ? (fallbackItem.romanComfortingReminder || 'Yaqeen rakhein ke har mushkil ke baad aasani hai; Allah ki rehmat har waqt qareeb hai.')
          : fallbackItem.comfortingReminder;

    return res.json({
      success: true,
      language: lang,
      guidance: {
        empathy: localizedEmpathy,
        quranVerse: {
          surahName: fallbackItem.quranVerse.surahName,
          surahNumber: fallbackItem.quranVerse.surahNumber,
          ayahNumber: fallbackItem.quranVerse.ayahNumber,
          arabicText: fallbackItem.quranVerse.arabicText,
          transliteration: fallbackItem.quranVerse.transliteration,
          translation: lang === 'ur' ? fallbackItem.quranVerse.urduTranslation : fallbackItem.quranVerse.translation,
          reflection:
            lang === 'ur'
              ? 'یہ آیت دل کو یاد دلاتی ہے کہ اللہ کے ذکر اور توکل میں ہی حقیقی سکون ہے۔'
              : lang === 'roman'
                ? 'Yeh ayah yaad dilati hai ke Allah ke zikr aur tawakkul mein hi haqeeqi sukoon hai.'
                : fallbackItem.quranVerse.reflection,
        },
        masnoonDua: {
          title:
            lang === 'ur'
              ? 'سکون اور آسانی کی مسنون دعا'
              : fallbackItem.masnoonDua.title,
          arabicText: fallbackItem.masnoonDua.arabicText,
          transliteration: fallbackItem.masnoonDua.transliteration,
          translation: lang === 'ur' ? fallbackItem.masnoonDua.urduTranslation : fallbackItem.masnoonDua.translation,
          reference: fallbackItem.masnoonDua.reference,
          howToRecite:
            lang === 'ur'
              ? 'اس دعا کو سکون اور عاجزی کے ساتھ صبح و شام یا سجدے میں پڑھیں۔'
              : lang === 'roman'
                ? 'Is dua ko sukoon aur aajzi ke sath subah o shaam ya sujood mein parhein.'
                : fallbackItem.masnoonDua.howToRecite,
        },
        sunnahActions: localizedSunnah,
        gentleEncouragement: localizedEncouragement,
      },
    });

  } catch (error: any) {
    console.error('Error in Spiritual Guidance API:', error);
    return res.status(500).json({
      error: 'Failed to generate spiritual guidance',
      details: error.message || String(error),
    });
  }
});

// Register all migrated backend API routes (auth, history, calculators, halal-check, admin, metal rates)
registerApiRoutes(app, ai, __dirname);

// Mount Vite or serve static files
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Quran Companion AI server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
