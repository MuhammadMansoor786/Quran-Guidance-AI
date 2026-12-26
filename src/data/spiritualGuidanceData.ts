export interface SpiritualGuidanceVerse {
  surahName: string;
  surahNumber: number;
  ayahNumber: string;
  arabicText: string;
  transliteration?: string;
  translation: string;
  urduTranslation: string;
  reflection: string;
}

export interface SpiritualGuidanceDua {
  title: string;
  arabicText: string;
  transliteration?: string;
  translation: string;
  urduTranslation: string;
  reference: string;
  howToRecite: string;
}

export interface SpiritualGuidanceItem {
  id: string;
  title: string;
  urduTitle: string;
  category: 'emotional' | 'academic' | 'life' | 'spiritual';
  emoji: string;
  colorScheme: 'emerald' | 'amber' | 'rose' | 'indigo' | 'sky' | 'teal' | 'purple';
  tags: string[];
  empathyOpening: string;
  quranVerse: SpiritualGuidanceVerse;
  masnoonDua: SpiritualGuidanceDua;
  sunnahPractices: string[];
  comfortingReminder: string;
  romanTitle?: string;
  romanEmpathy?: string;
  romanSunnahPractices?: string[];
  romanComfortingReminder?: string;
}

export type SpiritualLanguage = 'en' | 'ur' | 'roman';

export const getLocalizedSpiritualTitle = (item: SpiritualGuidanceItem, language: SpiritualLanguage): string =>
  language === 'ur' ? item.urduTitle : language === 'roman' ? (item.romanTitle || item.title) : item.title;

export const getLocalizedSpiritualEmpathy = (item: SpiritualGuidanceItem, language: SpiritualLanguage): string =>
  language === 'roman' ? (item.romanEmpathy || item.empathyOpening) : item.empathyOpening;

export const getLocalizedSpiritualSunnah = (item: SpiritualGuidanceItem, language: SpiritualLanguage): string[] =>
  language === 'roman' ? (item.romanSunnahPractices || item.sunnahPractices) : item.sunnahPractices;

export const SPIRITUAL_GUIDANCE_PRESETS: SpiritualGuidanceItem[] = [
  {
    id: 'sadness-grief',
    title: 'Sadness & Heavy Heart (Huzn)',
    urduTitle: 'غم، اداسی اور دل کا بوجھ',
    category: 'emotional',
    emoji: '🌧️',
    colorScheme: 'indigo',
    tags: ['sad', 'sadness', 'grief', 'crying', 'depressed', 'heavy', 'heartache', 'غم', 'اداسی', 'رونا', 'دل کا بوجھ'],
    empathyOpening: 'It is completely natural to feel sorrowful right now, and you do not have to carry this heavy burden all alone. Even the beloved prophets wept and turned their tears into silent prayers. Your pain is seen, your heartbeat is heard, and you are deeply loved by the One who created you.',
    quranVerse: {
      surahName: 'Yusuf',
      surahNumber: 12,
      ayahNumber: '86',
      arabicText: 'قَالَ إِنَّمَا أَشْكُو بَثِّي وَحُزْنِي إِلَى اللَّهِ وَأَعْلَمُ مِنَ اللَّهِ مَا لَا تَعْلَمُونَ',
      transliteration: "Qala innama ashku bath-thi wa huzni ila Allahi wa a'lamu min Allahi ma la ta'lamun",
      translation: 'He said, "I only complain of my suffering and my grief to Allah, and I know from Allah that which you do not know."',
      urduTranslation: 'انہوں نے کہا: "میں تو اپنے رنج و غم کی فریاد صرف اللہ ہی سے کرتا ہوں، اور میں اللہ کی طرف سے وہ باتیں جانتا ہوں جو تم نہیں جانتے۔"',
      reflection: 'Prophet Ya\'qub (AS) poured his uncontainable sadness directly out before Allah, knowing that when you confide your heart in the Almighty, grief transforms into patient hope and divine solace.'
    },
    masnoonDua: {
      title: 'Prophetic Dua for Relief from Sorrow and Anxiety',
      arabicText: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ',
      transliteration: "Allahumma inni a'udhu bika minal-hammi wal-hazan, wal-'ajzi wal-kasal, wal-bukhli wal-jubn, wa dala'id-dayni wa ghalabatir-rijal",
      translation: 'O Allah, I seek refuge in You from grief and sorrow, from incapacity and laziness, from miserliness and cowardice, from the burden of debt, and from being overpowered by men.',
      urduTranslation: 'اے اللہ! میں غم اور اداسی سے، عاجزی اور سستی سے، بخل اور بزدلی سے، قرض کے بوجھ سے، اور لوگوں کے غلبے و تسلط سے تیری پناہ مانگتا ہوں۔',
      reference: 'Sahih al-Bukhari #2893, #5425',
      howToRecite: 'Recite this supplication gently in the morning and evening, or during prostration (Sujood) when tears flow freely.'
    },
    sunnahPractices: [
      'Perform a calm, warm Wudu to cool the emotional distress in your chest.',
      'Pray 2 Rak\'ah Nafal prayer of consultation and solace (Salat al-Hajah).',
      'Speak honestly to Allah in your own native tongue—He understands the unspoken ache between your sobs.',
      'Remember: "No fatigue, illness, anxiety, sorrow, hurt, or distress befalls a Muslim—even the prick of a thorn—except that Allah expiates some of his sins by it." (Bukhari #5641)'
    ],
    comfortingReminder: 'Night never lasts forever. Dawn is already being prepared by the Lord of the Heavens and the Earth.'
  },
  {
    id: 'stress-overwhelm',
    title: 'Stress & Overwhelm',
    urduTitle: 'ذہنی دباؤ اور پریشانی',
    category: 'emotional',
    emoji: '🌪️',
    colorScheme: 'amber',
    tags: ['stress', 'stressed', 'overwhelmed', 'pressure', 'exhausted', 'burnout', 'تھکاوٹ', 'ذہنی دباؤ', 'پریشانی', 'تنگ'],
    empathyOpening: 'Take a deep, slow breath. It is completely understandable that you feel overwhelmed when responsibilities, deadlines, and worries crowd your mind all at once. Remember that Allah does not expect perfection from you, nor does He test you beyond what your soul can endure.',
    quranVerse: {
      surahName: 'Ash-Sharh (Al-Inshirah)',
      surahNumber: 94,
      ayahNumber: '5-6',
      arabicText: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا • إِنَّ مَعَ الْعُسْرِ يُسْرًا',
      transliteration: "Fa inna ma'al-'usri yusra, inna ma'al-'usri yusra",
      translation: 'For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease.',
      urduTranslation: 'پس یقیناً مشکل کے ساتھ آسانی ہے، بے شک مشکل کے ساتھ آسانی ہے۔',
      reflection: 'Notice the Arabic grammar: Allah says ease is not merely "after" hardship, but "with" it (*ma\'a*). Inside the very knot of your difficulty, Allah has already woven the seeds of relief.'
    },
    masnoonDua: {
      title: 'Prophetic Dua for Removing Difficulty and Making Tasks Easy',
      arabicText: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا',
      transliteration: "Allahumma la sahla illa ma ja'altahu sahla, wa Anta taj'alul-hazna idha shi'ta sahla",
      translation: 'O Allah! Nothing is easy except that which You make easy, and You make hardship, if You will, to be easy.',
      urduTranslation: 'اے اللہ! کوئی چیز آسان نہیں مگر جسے تو آسان بنا دے، اور تو جب چاہتا ہے مشکل و پریشانی کو آسان فرما دیتا ہے۔',
      reference: 'Sahih Ibn Hibban #974, Al-Adhkar by Imam an-Nawawi',
      howToRecite: 'Repeat 3 to 7 times whenever you feel stuck, overwhelmed by tasks, or paralyzed by work pressures.'
    },
    sunnahPractices: [
      'Pause what you are doing, sit down, and inhale deeply while saying "Astaghfirullah" (I seek forgiveness from Allah).',
      'Break tasks into micro-steps: Focus only on what is in front of you for the next 15 minutes, leaving tomorrow in Allah\'s hands.',
      'Recite "Hasbunallahu wa ni\'mal wakeel" (Allah alone is sufficient for us, and He is the best Disposer of affairs) 10 times.',
      'Step outside into fresh air or wash your face to reset your nervous system.'
    ],
    comfortingReminder: 'You were not created to carry the weight of tomorrow today. Entrust your affairs to Al-Wakil.'
  },
  {
    id: 'anxiety-panic',
    title: 'Anxiety, Panic & Restlessness',
    urduTitle: 'بے چینی، خوف اور گھبراہٹ',
    category: 'emotional',
    emoji: '🌊',
    colorScheme: 'teal',
    tags: ['anxiety', 'anxious', 'panic', 'fear', 'nervous', 'racing heart', 'restless', 'خوف', 'گھبراہٹ', 'بے چینی', 'ڈر'],
    empathyOpening: 'Place your hand gently over your heart right now. It is okay. You are safe in the care of Ar-Rahman, the Most Merciful. Anxiety makes things feel like an emergency, but Allah is closer to you than your jugular vein, holding your past, present, and future in perfect wisdom.',
    quranVerse: {
      surahName: 'Ar-Ra\'d',
      surahNumber: 13,
      ayahNumber: '28',
      arabicText: 'الَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ اللَّهِ ۗ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
      transliteration: "Alladhina amanu wa tatma'innu qulubuhum bi dhikrillah, ala bi dhikrillahi tatma'innul qulub",
      translation: 'Those who have believed and whose hearts find rest in the remembrance of Allah. Unquestionably, by the remembrance of Allah hearts are assured.',
      urduTranslation: 'جو لوگ ایمان لائے اور ان کے دلوں کو اللہ کی یاد سے اطمینان حاصل ہوتا ہے، سن لو! اللہ کی یاد ہی سے دلوں کو چین اور سکون نصیب ہوتا ہے۔',
      reflection: 'The word *Itmi\'nan* means the settling of agitated water until it becomes like glass. When your heart storms with anxious thoughts, the rhythmic remembrance of Allah anchors the soul back to peace.'
    },
    masnoonDua: {
      title: 'The Master Dua for Deep Anxiety and Desperation',
      arabicText: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ',
      transliteration: "Ya Hayyu Ya Qayyum, bi-rahmatika astagheeth, aslih li sha'ni kullahu, wa la takilni ila nafsi tarfata 'ayn",
      translation: 'O Ever-Living, O Sustainer of all existence! In Your mercy I seek relief. Rectify for me all of my affairs, and do not leave me to myself even for the blink of an eye.',
      urduTranslation: 'اے ہمیشہ زندہ رہنے والے! اے سب کو قائم رکھنے والے! میں تیری رحمت کے وسیلے سے فریاد کرتا ہوں، میرے تمام احوال سنوار دے اور پلک جھپکنے کی مقدار بھی مجھے میرے اپنے نفس کے سپرد نہ فرما۔',
      reference: 'Jami` at-Tirmidhi #3524, Sunan an-Nasa\'i (Al-Kubra #10405), Graded Hasan',
      howToRecite: 'Repeat slowly with rhythm, focusing on the meaning of each word, letting your shoulders drop and breathing slow.'
    },
    sunnahPractices: [
      'Gently place your right hand on your chest over your heart and recite Surah Al-Fatihah, blowing lightly over yourself.',
      'Recite the 3 Quls (Surah Al-Ikhlas, Al-Falaq, An-Nas) three times.',
      'Practice deep diaphragmatic breathing: Inhale for 4 seconds reciting "Subhanallah", hold for 2, exhale for 6 reciting "Alhamdulillah".',
      'Remember that thoughts are just mental weather; they will pass, while Allah\'s protection remains constant.'
    ],
    comfortingReminder: 'The One who keeps the planets in orbit has not lost control of your life. Peace is descending upon you now.'
  },
  {
    id: 'anger-frustration',
    title: 'Anger & Frustration',
    urduTitle: 'غصہ اور جھنجھلاہٹ',
    category: 'emotional',
    emoji: '🔥',
    colorScheme: 'rose',
    tags: ['anger', 'angry', 'mad', 'frustrated', 'furious', 'temper', 'غصہ', 'اشتعال', 'جھنجھلاہٹ', 'ناراض'],
    empathyOpening: 'It is natural to feel a spark of anger when you are wronged, hurt, or misunderstood. However, anger is like a consuming fire that burns you from within before touching anyone else. The Prophet (PBUH) taught us that the true hero is not the one who defeats others, but the one who masters their own soul when temper flares.',
    quranVerse: {
      surahName: 'Ali \'Imran',
      surahNumber: 3,
      ayahNumber: '134',
      arabicText: 'الَّذِينَ يُنفِقُونَ فِي السَّرَّاءِ وَالضَّرَّاءِ وَالْكَاظِمِينَ الْغَيْظَ وَالْعَافِينَ عَنِ النَّاسِ ۗ وَاللَّهُ يُحِبُّ الْمُحْسِنِينَ',
      transliteration: "Alladhina yunfiquna fis-sarra'i wad-darra'i wal-kaziminal-ghayza wal-'afina 'anin-nas, wallahu yuhibbul-muhsinin",
      translation: 'Who spend [in the cause of Allah] during ease and hardship and who restrain anger and who pardon people - and Allah loves the doers of good.',
      urduTranslation: 'وہ جو خوشحالی اور تنگ دستی دونوں میں خرچ کرتے ہیں اور غصے کو پی جانے والے ہیں اور لوگوں سے درگزر کرنے والے ہیں، اور اللہ احسان کرنے والوں سے محبت فرماتا ہے۔',
      reflection: 'The phrase *Kaziminal-ghayz* comes from tightly fastening a water-skin so not a drop spills out. Restraining your anger in the heat of the moment elevates you into the beloved category of the *Muhsinin*.'
    },
    masnoonDua: {
      title: 'Prophetic Isti\'adha (Refuge from Shaytan in Anger)',
      arabicText: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ',
      transliteration: "A'udhu billahi minash-shaytanir-rajeem",
      translation: 'I seek refuge in Allah from Satan, the accursed.',
      urduTranslation: 'میں شیطان مردود کے شر سے اللہ تعالیٰ کی پناہ مانگتا ہوں۔',
      reference: 'Sahih al-Bukhari #3282, Sahih Muslim #2610 (Sulayman ibn Surad reported the Prophet recommended this to extinguish anger immediately).',
      howToRecite: 'Say it deliberately, pause, and remain silent for a few moments.'
    },
    sunnahPractices: [
      'Physical Sunnah repositioning: "If one of you becomes angry while standing, let him sit down; if his anger leaves him, fine, otherwise let him lie down." (Abu Dawood #4782)',
      'Immediate Sunnah Cooling: "Anger is from Shaytan, and Shaytan was created from fire, and fire is extinguished by water; so when one of you gets angry, let him make Wudu." (Abu Dawood #4784)',
      'Silence: Practice the Golden Sunnah: "When one of you is angry, let him remain silent." (Musnad Ahmad #2136)',
      'Drink a glass of cold water slowly in three sips sitting down.'
    ],
    comfortingReminder: 'Holding back your word when provoked is one of the highest acts of spiritual nobility in the sight of Allah.'
  },
  {
    id: 'exams-studies',
    title: 'Exams Tension & Study Pressure',
    urduTitle: 'امتحانات کی پریشانی اور طلب علم',
    category: 'academic',
    emoji: '📚',
    colorScheme: 'sky',
    tags: ['exam', 'exams', 'study', 'test', 'grades', 'revision', 'memory', 'forgetting', 'امتحان', 'پڑھائی', 'یادداشت', 'ٹیسٹ'],
    empathyOpening: 'It is so commendable that you are striving to gain knowledge and prepare for your examinations. The nervousness you feel simply shows that you care about your future. Do your honest best, study diligently, and let your heart rest knowing that your ultimate provider and sustainer is Allah.',
    quranVerse: {
      surahName: 'Ta-Ha',
      surahNumber: 20,
      ayahNumber: '25-28',
      arabicText: 'قَالَ رَبِّ اشْرَحْ لِي صَدْرِي • وَيَسِّرْ لِي أَمْرِي • وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي • يَفْقَهُوا قَوْلِي',
      transliteration: "Qala Rabbi ishrah li sadri, wa yassir li amri, wahlul 'uqdatan min lisani, yafqahu qawli",
      translation: '[Moses] said, "My Lord, expand for me my breast [with assurance], and ease for me my task, and untie the knot from my tongue, that they may understand my speech."',
      urduTranslation: 'موسیٰ علیہ السلام نے عرض کیا: "اے میرے پروردگار! میرے لیے میرا سینہ کھول دے، اور میرے لیے میرا کام آسان فرما دے، اور میری زبان کی گرہ کھول دے تاکہ وہ میری بات اچھی طرح سمجھ سکیں۔"',
      reflection: 'This timeless prayer of Prophet Musa (AS) clears mental clutter, instills articulate confidence, and removes speech and comprehension hesitation during exams and interviews.'
    },
    masnoonDua: {
      title: 'Dua for Knowledge, Memory & Clarity',
      arabicText: 'رَّبِّ زِدْنِي عِلْمًا • اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
      transliteration: "Rabbi zidni 'ilma • Allahumma inni as'aluka 'ilman nafi'a, wa rizqan tayyiba, wa 'amalan mutaqabbala",
      translation: 'My Lord, increase me in knowledge! (Surah Ta-Ha 20:114) • O Allah, I ask You for beneficial knowledge, wholesome sustenance, and deeds that are accepted.',
      urduTranslation: 'اے میرے رب! مجھے علم میں اضافہ عطا فرما۔ • اے اللہ! میں تجھ سے نفع بخش علم، پاکیزہ روزی، اور قبول ہونے والے عمل کا سوال کرتا ہوں۔',
      reference: 'Quran 20:114, Sunan Ibn Majah #925',
      howToRecite: 'Recite before opening your books or stepping into the examination hall.'
    },
    sunnahPractices: [
      'Begin studying with "Bismillah ir-Rahman ir-Rahim" to invite divine Barakah (blessing).',
      'Sleep well the night before the exam—mental clarity requires physical rest.',
      'When sitting at your exam desk, recite Ayat-ul-Kursi for divine protection and focus.',
      'If you forget an answer, pause, recite Durood-e-Ibrahim upon the Prophet (PBUH), and ask Allah to bring it back to memory.'
    ],
    comfortingReminder: 'Your worth is not defined by a test score; your effort is recorded and rewarded by the All-Knowing.'
  },
  {
    id: 'success-career',
    title: 'Seeking Success & Career Guidance',
    urduTitle: 'کامیابی، روزگار اور مستقبل کی فکر',
    category: 'life',
    emoji: '🌱',
    colorScheme: 'emerald',
    tags: ['success', 'career', 'job', 'interview', 'money', 'rizq', 'future', 'business', 'کامیابی', 'مستقبل', 'نوکری', 'رزق', 'روزی'],
    empathyOpening: 'It is natural and noble to desire a prosperous, successful, and honorable life for yourself and your loved ones. Remember that every door opened in this world is in the hand of Al-Fattah (The Opener). Align your hard work with sincere reliance on Allah, and doors will open from places you never anticipated.',
    quranVerse: {
      surahName: 'At-Talaq',
      surahNumber: 65,
      ayahNumber: '2-3',
      arabicText: 'وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا • وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ۚ وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
      transliteration: "Wa man yattaqillaha yaj'al lahu makhraja, wa yarzuqhu min haythu la yahtasib, wa man yatawakkal 'alallahi fahuwa hasbuh",
      translation: 'And whoever fears Allah - He will make for him a way out, and will provide for him from where he does not expect. And whoever relies upon Allah - then He is sufficient for him.',
      urduTranslation: 'اور جو شخص اللہ سے ڈرتا ہے، اللہ اس کے لیے نکلنے کا راستہ بنا دیتا ہے، اور اسے ایسی جگہ سے رزق عطا فرماتا ہے جہاں سے اس کا گمان بھی نہ ہو، اور جو اللہ پر بھروسہ کرے تو وہ اس کے لیے کافی ہے۔',
      reflection: 'The key to unexpected doors opening (*makhraj*) and unexpected provision (*min haythu la yahtasib*) is pairing genuine Taqwa (consciousness of God) with sincere Tawakkul (reliance).'
    },
    masnoonDua: {
      title: 'The Comprehensive Prayer of Prophet Musa (AS) in Need',
      arabicText: 'رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ',
      transliteration: "Rabbi inni lima anzalta ilayya min khayrin faqeer",
      translation: 'My Lord, indeed I am, for whatever good You would send down to me, in needy desire.',
      urduTranslation: 'اے میرے پروردگار! تو جو بھلائی بھی میری طرف نازل فرمائے، میں یقیناً اس کا محتاج ہوں۔',
      reference: 'Surah Al-Qasas 28:24 (After Musa recited this, Allah granted him shelter, honorable work, and a pious spouse).',
      howToRecite: 'Recite frequently throughout the day when seeking a job, career breakthrough, or life partner.'
    },
    sunnahPractices: [
      'Tie your camel, then trust in Allah: Perfect your resume, prepare diligently for interviews, then leave the outcome to Allah.',
      'Abundant Istighfar: The Prophet (PBUH) taught that frequent Istighfar opens the gates of sustenance and relief from all hardship (Abu Dawood #1518).',
      'Give a small amount of charity (Sadaqah) with the intention of Barakah in your livelihood.',
      'Perform Salat al-Istikhara when choosing between job offers or career paths.'
    ],
    comfortingReminder: 'What is meant for you will never miss you, and what misses you was never meant for you. Trust His timing.'
  },
  {
    id: 'loneliness-abandoned',
    title: 'Loneliness & Feeling Forgotten',
    urduTitle: 'تنہائی اور اکیلا پن',
    category: 'emotional',
    emoji: '🕯️',
    colorScheme: 'purple',
    tags: ['lonely', 'loneliness', 'alone', 'isolated', 'abandoned', 'friendless', 'تنہائی', 'اکیلا', 'کوئی نہیں', 'تنہا'],
    empathyOpening: 'Feeling unseen or lonely in a crowded world is a very tender ache. But you are never truly alone. The Almighty who created every galaxy is attentive to the quietest thought in your heart. When human companions are absent, divine companionship is closest.',
    quranVerse: {
      surahName: 'Ad-Duha',
      surahNumber: 93,
      ayahNumber: '3',
      arabicText: 'مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ',
      transliteration: "Ma wadda'aka rabbuka wa ma qala",
      translation: 'Your Lord has not taken leave of you, [O Muhammad], nor has He detested [you].',
      urduTranslation: 'آپ کے رب نے نہ تو آپ کو چھوڑا ہے اور نہ ہی وہ آپ سے ناراض ہوا ہے۔',
      reflection: 'When revelation paused and critics mocked the Prophet (PBUH) that his Lord had abandoned him, Allah revealed Surah Ad-Duha with radiant tenderness: You are neither abandoned nor forgotten.'
    },
    masnoonDua: {
      title: 'Dua of Sufficiency and Intimacy with Allah',
      arabicText: 'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ ۖ عَلَيْهِ تَوَكَّلْتُ ۖ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
      transliteration: "Hasbiyallahu la ilaha illa Huwa, 'alayhi tawakkaltu wa Huwa Rabbul-'Arshil-'Azeem",
      translation: 'Sufficient for me is Allah; there is no deity except Him. On Him I have relied, and He is the Lord of the Great Throne.',
      urduTranslation: 'میرے لیے اللہ ہی کافی ہے، اس کے سوا کوئی معبود نہیں، اسی پر میں نے بھروسہ کیا اور وہ عرش عظیم کا مالک ہے۔',
      reference: 'Surah At-Tawbah 9:129, Sunan Abi Dawood #5081 (recite 7 times morning and evening)',
      howToRecite: 'Repeat 7 times slowly with your eyes closed, feeling the reassurance of Allah\'s presence.'
    },
    sunnahPractices: [
      'Turn your solitude into spiritual retreat (*Khalwah*): Talk to Allah directly as your most loving confidant.',
      'Spend time in the masjid or join community circles of remembrance and good company.',
      'Read Quran out loud softly; its verses will become a living companion to your soul.',
      'Reach out to check in on an elderly person or someone less fortunate—bringing light to another cures one\'s own loneliness.'
    ],
    comfortingReminder: '"And He is with you wherever you are." (Surah Al-Hadid 57:4). You are accompanied every millisecond.'
  },
  {
    id: 'guilt-tawbah',
    title: 'Guilt, Regret & Seeking Forgiveness (Tawbah)',
    urduTitle: 'ندامت، گناہ کا بوجھ اور توبہ',
    category: 'spiritual',
    emoji: '🕊️',
    colorScheme: 'teal',
    tags: ['guilt', 'regret', 'sin', 'sins', 'shame', 'forgiveness', 'tawbah', 'astaghfirullah', 'توبہ', 'گناہ', 'ندامت', 'پچھتاوا'],
    empathyOpening: 'The very fact that your heart feels remorse is proof that your faith is alive and radiant. Shaytan wants you to despair of Allah\'s mercy, but Allah\'s mercy is infinitely wider than any mistake you have made. You are not broken beyond repair; your Lord is waiting for you with open gates of love.',
    quranVerse: {
      surahName: 'Az-Zumar',
      surahNumber: 39,
      ayahNumber: '53',
      arabicText: 'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا ۚ إِنَّهُ هُوَ الْغَفُورُ الرَّحِيمُ',
      transliteration: "Qul ya 'ibadiyalladhina asrafu 'ala anfusihim la taqnatu min rahmatillah, innallaha yaghfirudh-dhunuba jami'a, innahu Huwal-Ghafurur-Raheem",
      translation: 'Say, "O My servants who have transgressed against themselves [by sinning], do not despair of the mercy of Allah. Indeed, Allah forgives all sins. Indeed, it is He who is the Forgiving, the Merciful."',
      urduTranslation: 'فرما دیجیے: اے میرے وہ بندو جنہوں نے اپنی جانوں پر زیادتی کی ہے! تم اللہ کی رحمت سے ناامید مت ہو، بے شک اللہ تمام گناہوں کو بخش دیتا ہے، وہ بڑا ہی بخشنے والا، نہایت رحم فرمانے والا ہے۔',
      reflection: 'Notice how Allah addresses the sinner: "O My servants" (*Ya \'Ibadi*). Even after transgressing, He still honors you as His beloved servant. Despair is not humility; turning back to Him is.'
    },
    masnoonDua: {
      title: 'Sayyid al-Istighfar (The Master Supplication for Forgiveness)',
      arabicText: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
      transliteration: "Allahumma Anta Rabbi la ilaha illa Anta, khalaqtani wa ana 'abduka, wa ana 'ala 'ahdika wa wa'dika mastata'tu, a'udhu bika min sharri ma sana'tu, abu'u laka bini'matika 'alayya, wa abu'u bidhanbi faghfir li, fa-innahu la yaghfirudh-dhunuba illa Anta",
      translation: 'O Allah, You are my Lord, there is no deity except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favor upon me, and I acknowledge my sin, so forgive me, for none forgives sins except You.',
      urduTranslation: 'اے اللہ! تو میرا رب ہے، تیرے سوا کوئی معبود نہیں، تو نے مجھے پیدا کیا اور میں تیرا بندہ ہوں، اور میں اپنی استطاعت کے مطابق تیرے عہد اور وعدے پر قائم ہوں۔ میں اپنے کیے کے شر سے تیری پناہ چاہتا ہوں، مجھ پر تیری جو نعمتیں ہیں ان کا اعتراف کرتا ہوں، اور اپنے گناہ کا اقرار کرتا ہوں، پس مجھے معاف فرما دے کیونکہ تیرے سوا کوئی گناہوں کو نہیں بخش سکتا۔',
      reference: 'Sahih al-Bukhari #6306',
      howToRecite: 'Recite with sincere contemplation in the morning and evening, believing firmly in Allah\'s forgiveness.'
    },
    sunnahPractices: [
      'Perform 2 Rak\'ah Salat at-Tawbah (Prayer of Repentance) in privacy.',
      'Follow an error with an immediate good deed: Give Sadaqah, smile, or help someone.',
      'Delete and remove triggers of temptation with firm resolve.',
      'Remember: "The one who repents from sin is like one who has no sin at all." (Sunan Ibn Majah #4250)'
    ],
    comfortingReminder: 'Allah\'s joy at your repentance is greater than a traveler finding their lost provision in a vast desert.'
  },
  {
    id: 'illness-pain',
    title: 'Physical Illness, Pain & Health Worries',
    urduTitle: 'بیماری، تکلیف اور جسمانی درد',
    category: 'life',
    emoji: '🌿',
    colorScheme: 'emerald',
    tags: ['sick', 'illness', 'pain', 'doctor', 'hospital', 'disease', 'surgery', 'بیماری', 'تکلیف', 'درد', 'شفا'],
    empathyOpening: 'Dealing with bodily pain and illness is exhausting, and it tests the spirit. May Allah wrap you in His divine healing, soothe every aching muscle and cell, and turn every moment of your patience into high ranks of spiritual elevation.',
    quranVerse: {
      surahName: 'Ash-Shu\'ara',
      surahNumber: 26,
      ayahNumber: '80',
      arabicText: 'وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ',
      transliteration: "Wa idha maridtu fahuwa yashfeen",
      translation: 'And when I am ill, it is He who cures me.',
      urduTranslation: 'اور جب میں بیمار ہوتا ہوں تو وہی مجھے شفا دیتا ہے۔',
      reflection: 'Prophet Ibrahim (AS) politely attributed the illness to himself ("when I am ill") while attributing the absolute healing and cure directly to Allah (*fa-Huwa yashfeen*).'
    },
    masnoonDua: {
      title: 'Prophetic Sunnah Ruqyah for Pain and Relief',
      arabicText: 'بِسْمِ اللَّهِ (۳ بار) • أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ (۷ بار)',
      transliteration: "Bismillah (3x) • A'udhu billahi wa qudratihi min sharri ma ajidu wa uhadhir (7x)",
      translation: 'In the Name of Allah (3 times) • I seek refuge in Allah and His power from the evil of what I find and fear (7 times).',
      urduTranslation: 'اللہ کے نام سے (تین بار) • میں اللہ اور اس کی قدرت کی پناہ لیتا ہوں اس برائی اور تکلیف سے جو میں محسوس کر رہا ہوں اور جس سے ڈرتا ہوں (سات بار)۔',
      reference: 'Sahih Muslim #2202 (The Prophet taught Uthman bin Abi al-As to place his hand on the painful area and recite this).',
      howToRecite: 'Place your right hand gently on the part of your body where you feel pain, say Bismillah 3 times, then recite the second part 7 times.'
    },
    sunnahPractices: [
      'Seek authentic medical diagnosis and take prescribed medicine—this is a Sunnah: "For every disease Allah has sent down a cure." (Bukhari #5678)',
      'Drink water with the intention of Shifa; recite Surah Al-Fatihah over water and drink it.',
      'Give Sadaqah: "Treat your sick ones with charity." (Bayhaqi, Hasan)',
      'Keep your tongue moist with the prayer of Prophet Ayyub (AS): "Rabbi inni massaniyad-durru wa Anta Arhamur-Rahimin" (21:83).'
    ],
    comfortingReminder: 'Every fever, ache, and sleepless night is expiating past shortcomings and polishing your soul like a diamond.'
  },
  {
    id: 'gratitude-joy',
    title: 'Gratitude, Joy & Good News',
    urduTitle: 'شکر گزاری، خوشی اور اچھی خبر',
    category: 'spiritual',
    emoji: '☀️',
    colorScheme: 'amber',
    tags: ['grateful', 'thankful', 'happy', 'good news', 'alhamdulillah', 'joy', 'blessing', 'شکر', 'خوشی', 'نعمت', 'الحمد لله'],
    empathyOpening: 'Alhamdulillah! What a wonderful feeling to experience joy, relief, and divine favor. Celebrating your happiness with humble gratitude secures that blessing, protects you from arrogance, and invites even greater favors into your life.',
    quranVerse: {
      surahName: 'Ibrahim',
      surahNumber: 14,
      ayahNumber: '7',
      arabicText: 'وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ ۖ وَلَئِن كَفَرْتُمْ إِنَّ عَذَابِي لَشَدِيدٌ',
      transliteration: "Wa idh ta'adh-dhana Rabbukum la'in shakartum la'azidannakum, wa la'in kafartum inna 'adhabi lashadeed",
      translation: 'And [remember] when your Lord proclaimed, "If you are grateful, I will surely increase you [in favor]; but if you show ingratitude, indeed, My punishment is severe."',
      urduTranslation: 'اور جب تمہارے رب نے آگاہ فرما دیا کہ اگر تم شکر ادا کرو گے تو میں تمہیں اور زیادہ دوں گا، اور اگر تم ناشکری کرو گے تو بے شک میرا عذاب بہت سخت ہے۔',
      reflection: 'Gratitude (*Shukr*) is the divine padlock that preserves existing blessings and the key that unlocks abundant new blessings.'
    },
    masnoonDua: {
      title: 'Prophetic Dua upon Receiving Pleasing News',
      arabicText: 'الْحَمْدُ لِلَّهِ الَّذِي بِنِعْمَتِهِ تَتِمُّ الصَّالِحَاتُ',
      transliteration: "Alhamdulillahi alladhi bi ni'matihi tatimmus-salihat",
      translation: 'All praise is due to Allah, by Whose grace and favor good things are completed.',
      urduTranslation: 'تمام تعریفیں اللہ ہی کے لیے ہیں جس کی نعمت اور فضل سے تمام نیک اور اچھے کام مکمل ہوتے ہیں۔',
      reference: 'Sunan Ibn Majah #3803, Sahih Al-Jami #4727',
      howToRecite: 'Utter immediately upon hearing joyful news, passing exams, welcoming a child, or achieving a milestone.'
    },
    sunnahPractices: [
      'Perform Sajdah ash-Shukr (Prostration of Gratitude) immediately upon receiving joyful news without requiring Wudu or prayer direction if spontaneous.',
      'Share the blessing with others through charity, food, or words of encouragement.',
      'Say "Masha\'Allah la quwwata illa billah" to protect the blessing from the evil eye (Ayn).',
      'Reflect on how this gift can be used in ways that earn the pleasure of Allah.'
    ],
    comfortingReminder: 'May Allah perpetuate His blessings upon you and make your heart an ever-overflowing spring of gratitude.'
  }
];

export function findSpiritualGuidance(feelingQuery: string): SpiritualGuidanceItem {
  if (!feelingQuery || !feelingQuery.trim()) {
    return SPIRITUAL_GUIDANCE_PRESETS[0];
  }

  const query = feelingQuery.toLowerCase().trim();

  // Search by exact preset ID
  const directMatch = SPIRITUAL_GUIDANCE_PRESETS.find(item => item.id === query);
  if (directMatch) return directMatch;

  // Search by tags or keywords
  for (const preset of SPIRITUAL_GUIDANCE_PRESETS) {
    if (preset.tags.some(tag => query.includes(tag.toLowerCase()))) {
      return preset;
    }
  }

  // Sentiment / keyword heuristics
  if (query.includes('sad') || query.includes('cry') || query.includes('heart') || query.includes('depress') || query.includes('غم')) {
    return SPIRITUAL_GUIDANCE_PRESETS[0]; // sadness
  }
  if (query.includes('stress') || query.includes('overwhelm') || query.includes('tired') || query.includes('burnout') || query.includes('پریشان')) {
    return SPIRITUAL_GUIDANCE_PRESETS[1]; // stress
  }
  if (query.includes('anxi') || query.includes('panic') || query.includes('fear') || query.includes('scared') || query.includes('خوف')) {
    return SPIRITUAL_GUIDANCE_PRESETS[2]; // anxiety
  }
  if (query.includes('ang') || query.includes('mad') || query.includes('furious') || query.includes('hate') || query.includes('غصہ')) {
    return SPIRITUAL_GUIDANCE_PRESETS[3]; // anger
  }
  if (query.includes('exam') || query.includes('test') || query.includes('study') || query.includes('school') || query.includes('امتحان')) {
    return SPIRITUAL_GUIDANCE_PRESETS[4]; // exams
  }
  if (query.includes('job') || query.includes('work') || query.includes('career') || query.includes('money') || query.includes('success') || query.includes('رزق')) {
    return SPIRITUAL_GUIDANCE_PRESETS[5]; // success
  }
  if (query.includes('alone') || query.includes('lonel') || query.includes('friend') || query.includes('left me') || query.includes('تنہا')) {
    return SPIRITUAL_GUIDANCE_PRESETS[6]; // loneliness
  }
  if (query.includes('sin') || query.includes('guilt') || query.includes('shame') || query.includes('forgive') || query.includes('توبہ')) {
    return SPIRITUAL_GUIDANCE_PRESETS[7]; // guilt
  }
  if (query.includes('sick') || query.includes('pain') || query.includes('health') || query.includes('doctor') || query.includes('بیمار')) {
    return SPIRITUAL_GUIDANCE_PRESETS[8]; // illness
  }
  if (query.includes('happy') || query.includes('grateful') || query.includes('glad') || query.includes('celebrat') || query.includes('خوش')) {
    return SPIRITUAL_GUIDANCE_PRESETS[9]; // gratitude
  }

  // Default to anxiety/reassurance if general emotional distress
  return SPIRITUAL_GUIDANCE_PRESETS[2];
}
