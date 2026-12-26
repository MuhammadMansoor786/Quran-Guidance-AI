-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3307
-- Generation Time: Nov 20, 2026 at 06:21 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `quran_opinion_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `chat_history`
--

CREATE TABLE `chat_history` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `user_prompt` text NOT NULL,
  `ai_response` mediumtext NOT NULL,
  `timestamp` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `chat_history`
--

INSERT INTO `chat_history` (`id`, `user_id`, `user_prompt`, `ai_response`, `timestamp`) VALUES
(1, 1, 'sone ke dua', 'In the light of the Holy Quran and authentic Tafseer regarding your question:\n\nAllah (SWT) states:\n\"All praise is due to Allah, Lord of all the worlds.\" (Surah 1:2)\n\nClassical Tafseer Reference: Tafseer Ibn Kathir: Praise is an expression of gratitude for Allah\'s favors upon His creation and His absolute sovereignty over all that exists in the heavens and earth.\n\nGuidance & Reflection:\nPatience (Sabr), sincere prayer (Dua), and reliance upon Allah (Tawakkul) are the steadfast means prescribed in the Quran to seek tranquility, clarity, and righteousness in all affairs.', '2026-11-08 15:29:11'),
(2, 1, 'Rizq mein barkat ke liye koi asaan Qurani dua batayen', 'In the light of the Holy Quran and authentic Tafseer regarding your question:\n\nAllah (SWT) states:\n\"All praise is due to Allah, Lord of all the worlds.\" (Surah 1:2)\n\nClassical Tafseer Reference: Tafseer Ibn Kathir: Praise is an expression of gratitude for Allah\'s favors upon His creation and His absolute sovereignty over all that exists in the heavens and earth.\n\nGuidance & Reflection:\nPatience (Sabr), sincere prayer (Dua), and reliance upon Allah (Tawakkul) are the steadfast means prescribed in the Quran to seek tranquility, clarity, and righteousness in all affairs.', '2026-11-08 15:32:08'),
(3, 1, 'Mujhe gussa bohot aata hai, isay control karne ka Islami tareeqa kya hai?', 'Assalamu Alaikum. Gussa ek insani jazba hai, lekin is par qabu pana Islam mein bohot bada kamal aur sawab ka baais bataya gaya hai. Allah Tala aur Uske Rasool (ﷺ', '2026-11-08 15:54:50'),
(4, 1, 'Quran mein namaz ki ahmiyat ke hawale se koi aayat batayen.', 'Qur\'an-e-Pak mein Namaz ki ahmiyat aur uske hukum par taqreeban 70 se zyada martaba zikr aya hai. Namaz Islam ka doosra ahem rukn hai aur yeh banday aur uske Rab ke darmeyan direct ta\'alluq qaim karne ka sab se ahem zariya hai.\n\nAap ki rehnumai ke liye Namaz ki ah', '2026-11-08 15:56:01'),
(5, 1, 'As a student, how can I improve my focus according to Islamic teachings?', 'In Islam, seeking beneficial knowledge is a deeply rewarded form of worship. Improving your focus and concentration as a student involves combining **spiritual practices** (seeking Allah’s help and blessings) with **practical discipline** (following the Sunnah of organization and mindful living).\n\nHere are key guidance and practices grounded in Islamic teachings to help enhance your focus:\n\n---\n\n### 1. Purify Your Intention (*Niyyah*)', '2026-11-08 15:57:11'),
(6, 1, 'As a student, how can I improve my focus according to Islamic teachings?', 'Improving focus while studying involves combining practical habits with spiritual practices rooted in the Quran and Sunnah. Islamic teachings encourage intentionality, mindfulness, discipline, and seeking Allah\'s help in all endeavors. \n\nHere are key principles and steps from Islamic tradition to help enhance your focus and retention:\n\n---\n\n### 1. Purify Your Intention (*Niyyah*)\nBegin by renewing your intention. Seek knowledge not just for academic success, but with the aim of benefiting yourself, your community, and pleasing Allah. When your study becomes an act of worship (*Ibadah*), it brings purpose and motivation to your efforts.\n\n---\n\n### 2. Seek Help Through Supplication (*Dua*)\nBefore you begin studying, ask Allah to open your heart to understanding and ease your learning. \n\n* **Quranic Prayer for Knowledge:**\n  > *\"Rabbi zidnee \'ilmaa\"*  \n  > *\"My Lord, increase me in knowledge.\"* (Surah Taha, 20:114)\n\n* **Seeking Ease:**\n  A well-known supplication of the Prophet ﷺ for overcoming difficulty:\n  > *\"Allahumma laa sahla illaa maa ja\'altahu sahlaa, wa anta taj\'alul-hazna idhaa shi\'ta sahlaa.\"*  \n  > *\"O Allah, nothing is easy except what You make easy, and You can make difficult matters easy if You wish.\"* (Recorded by Ibn Hibban)\n\n---\n\n### 3. Cultivate Peace and Clarity Through Remembrance (*Dhikr*)\nDistraction often stems from an restless or anxious mind. Turning to the remembrance of Allah brings inner calm and focus.\n\n* **Ayat-ul-Kursi (Surah Al-Baqarah, 2:255):**  \n  Reciting Ayat-ul-Kursi before studying can help calm the mind and protect against unwanted distractions. It reminds us of Allah\'s absolute sovereignty and care:\n  > *\"Allah! There is no deity except Him, the Ever-Living, the Sustainer of all existence...\"* (2:255)  \n  Reflecting on Allah as *Al-Qayyum* (The Sustainer of all existence) instills trust (*Tawakkul*) that He will sustain your effort and memory.\n\n* **Gratitude (*Al-Hamd*):**  \n  Begin and end your study sessions by praising Allah. As mentioned in Surah Al-Fatihah (1:2):\n  > *\"All praise is due to Allah, Lord of all the worlds.\"* (1:2)  \n  Expressing gratitude for your intelligence, time, and opportunity to learn invites further blessings (*Barakah*) into your studies.\n\n---\n\n### 4. Utilize the Blessed Early Hours\nThe Prophet Muhammad ﷺ prayed for his nation’s early morning hours:\n> *\"O Allah, bless my nation in their early mornings.\"* (Sunan Abi Dawud)\n\n* Try waking up early, performing *Fajr* prayer, and dedicating the quiet morning hours to your most challenging tasks. The mind is freshest and least distracted after morning prayer.\n\n---\n\n### 5. Use Prayer (*Salah*) for Structure and Discipline\n* **Mindful Breaks:** Use the five daily prayers as structured breaks. Standing before Allah in *Salah* requires focus (*Khushu\'*), which trains the brain in discipline and presence of mind.\n* **Avoid Delaying Prayer:** Postponing prayer often leads to anxiety and mental clutter. Praying on time resets your energy and focus.\n\n---\n\n### 6. Minimize Physical and Digital Distractions\nIslamic teachings emphasize guarding one\'s senses (eyes, ears, and mind) from beneficial vs. harmful inputs. \n* Clean your study space to foster a serene environment.\n* Turn off unnecessary notifications and avoid useless chatter or media that overstimulate the mind before studying.\n\n---\n\n### Summary Checklist for a Focused Study Session:\n1. Make *Wudu* (ablution) for physical and spiritual freshness.\n2. Begin with *Bismillah*, recite Ayat-ul-Kursi (2:255), and make *Dua* for knowledge (20:114).\n3. Set a specific, realistic goal for the session.\n4. Eliminate phone and background distractions.\n5. Conclude with *Alhamdulillah* (1:2), thanking Allah for the ability to learn.', '2026-11-08 16:11:17'),
(7, 6, 'Surah Al-Ikhlas ki fazilat aur tafseer batayein', 'سورة الإخلاص (مکی سورة، نمبر 112) قرآن کریم کی ایک نہایت عظیم اور بنیادی سورت ہے جو عقیدۂ توحید کا خلاصہ بیان کرتی ہے۔\n\n---\n\n### **سورۃ الإخلاص کے الفاط اور ترجمہ:**\n\n> **بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ**  \n> 1. **قُلْ هُوَ اللَّهُ أَحَدٌ** — آپ کہہ دیجیے کہ وہ اللہ ایک ہے۔  \n> 2. **اللَّهُ الصَّمَدُ** — اللہ بے نیاز (اور سب کا مرجع) ہے۔  \n> 3. **لَمْ يَلِدْ وَلَمْ يُولَدْ** — نہ اس نے کسی کو جنا اور نہ وہ کسی سے جنا گیا۔  \n> 4. **وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ** — اور نہ کوئی اس کا ہمسر یا برابر کا ہے۔  \n\n---\n\n### **سورۃ الإخلاص کی فضیلت:**\n\n1. **قرآنِ کریم کے ایک تہائی (1/3) کے برابر:**\n   صحیح بخاری میں رسول اللہ ﷺ کا ارشا د مبارک ہے کہ سورۃ الإخلاص کی تلاوت کا ثواب قرآنِ کریم کے ایک تہائی (One-Third) حصے کے برابر ہے۔ اس کی وجہ یہ ہے کہ قرآن مجید کا ایک بڑا حصہ توحید کے بیان پر مشتمل ہے، اور یہ سورت مکمل طور پر اللہ تعالی کی توحید پر مبنی ہے۔\n\n2. **جنت میں داخلے کا ذریعہ:**\n   صحیح احادیث میں آتا ہے کہ ایک صحابی ہر نماز میں اس سورت کی تلاوت کثرت سے کرتے تھے۔ جب نبی کریم ﷺ نے ان سے اس کی وجہ پوچھی تو انہوں نے عرض کیا: *\"مجھے اس سورت سے محبت ہے کیونکہ اس میں رحمان کی صفت بیان ہوئی ہے۔\"* اس پر آپ ﷺ نے فرمایا: *\"اس سورت سے تمہاری محبت تمہیں جنت میں داخل کر دے گی۔\"*\n\n3. **حفاظت کا ذریعہ:**\n   احادیثِ مبارکہ میں صبح و شام اور سوتے وقت سورۃ الإخلاص، سورۃ الفلق، اور سورۃ الناس (المعوذات) تین تین بار پڑھنے کی بہت تاکید آئی ہے، جو ہر قسم کے شر اور نقصان سے حفاظت کا ذریعہ ہے۔\n\n---\n\n### **مختصر تفسیر:**\n\n* **آیت 1: (قُلْ هُوَ اللَّهُ أَحَدٌ)**  \n  یہ آیت اللہ تعالیٰ کی ذات اور صفات میں یکتائی (Oneness) کا اعلان ہے۔ وہ اکیلا ہے، اس کا کوئی شریک نہیں، نہ ذات میں اور نہ صفات میں۔\n\n* **آیت 2: (اللَّهُ الصَّمَدُ)**  \n  \"الصَّمَد\" کا مطلب ہے وہ ذات جو خود مکمل طور پر بے نیاز ہو، لیکن تمام مخلوق اپنی ہر ضرورت کے لیے اس کی محتاج ہو۔ تمام کائنات اس کے در پر سوالی ہے۔\n\n* **آیت 3: (لَمْ يَلِدْ وَلَمْ يُولَدْ)**  \n  یہ آیت اللہ تعالی کے لیے کسی بھی قسم کے نسب، اولاد یا والدین کی نفی کرتی ہے۔ نہ اس کا کوئی بیٹا یا بیٹی ہے، اور نہ وہ کسی کی اولاد ہے۔ یہ ان تمام باطل عقائد کی تردید کرتی ہے جو خدا کے لیے اولاد کا تصور رکھتے ہیں۔\n\n* **آیت 4: (وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ)**  \n  کائنات میں کوئی بھی ایسا نہیں جو عظمت، جلال، طاقت، علم یا صفت میں اللہ کے برابر یا اس جیسا ہو سکے۔\n\n---\n\n**خلاصہ:**  \nسورۃ الإخلاص انسان کے دل کو شرک کی ہر ملاوٹ سے پاک کر کے خالص توحید پر قائم کرتی ہے۔ اسی لیے اسے \"الإخلاص\" (خلوص و پاکیزگی کا نام) دیا گیا ہے۔ \n\n*والله أعلم بالصواب* (اور اللہ ہی سب سے بہتر جاننے والا ہے)۔', '2026-11-15 02:42:05');
 
-- Re-import normalization: keep questions in Roman Urdu and Quran verses in Arabic.
UPDATE `chat_history` SET `user_prompt`='Ek student ke taur par main Islami taleemat ke mutabiq apna focus kaise behtar bana sakta hoon?' WHERE `id` IN (5,6);
UPDATE `chat_history` SET `ai_response`='Sone se pehle paak neeyat, shukr aur aman ki dua ke saath din ka hisab karna faidemand hai. Sote waqt Tasbeeh-e-Fatimah, Ayat-ul-Kursi aur Surah Al-Ikhlas, Al-Falaq aur An-Nas ke mausool padha ja sakta hai. Maqsood Allah ki hifazat, dil ka sukoon aur achi neend ke liye apna routine saaf aur pursukoon banayein.' WHERE `id`=1;
UPDATE `chat_history` SET `ai_response`='Rizq mein barkat ke liye sab se pehle halal rozi, shukr, aur sadaqah ko apni zindagi ka hissa banayein. Allah se zariya aur rehmat ki dua ki ja sakti hai:\n\nرَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ\n(Surah 28:24)\n\nTafseeri tor par is dua mein insani kamzori ka ikrar aur Allah se rozmarrah neik rizq maangna samjha jata hai. Barkat ke liye waqt par namaz, amanatdari, sahi hisaab, aur ehtimami mashqreen ko mazboot banayein.' WHERE `id`=2;
UPDATE `chat_history` SET `ai_response`='Gussa insani jazba hai, magar us par qabu pana Islam mein samajhdari aur sawab ka baais hai. Quran irshad farmata hai:\n\nوَالْكَاظِمِينَ الْغَيْظَ وَالْعَافِينَ عَنِ النَّاسِ ۗ وَاللَّهُ يُحِبُّ الْمُحْسِنِينَ\n(Surah 3:134)\n\nAmali rehnumai ke liye gusse ke waqt sukoon se bethain ya layt jayen, wazoo karain, Allah se panah talab karain, aur foran jawab dene se rukain. Naram lehja aur maafi ki tayyari dil ko dheela aur rishton ko mehfooz rakhti hai.' WHERE `id`=3;
UPDATE `chat_history` SET `ai_response`='Namaz Islam ka bunyadi saal-o-rukn hai aur dil ko fawahish aur buraiyon se rokti hai. Quran mein farmaya gaya:\n\nوَأَقِمِ الصَّلَاةَ ۖ إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ\n(Surah 29:45)\n\nNamaz ki ahmiyat mein is ke waqt, khushu, qabooliyat, aur aamal ki islah shamil hai. Quran ki tilawat aur namaz ke baad dua ko mamool banayen, aur apne aamal mein ehtimami qabliyat bhi rakhein.' WHERE `id`=4;
UPDATE `chat_history` SET `ai_response`='Ek student ke taur par focus behtar banane ke liye neeyat ko saaf, study routine ko chota aur regular, aur mobile/faza ki dehairon ko hadd tak kam karain. Quran mein ilm ke liye dua bhi batayi gayi hai:\n\nوَقُلْ رَّبِّ زِدْنِي عِلْمًا\n(Surah 20:114)\n\nRozana Wuzu ya taharat se, Allah ka zikr aur taqleeed se, aur ek waqt mein ek task par tawajjuh se apni mehnat ko behtar banayein. Namaz ke scheduled breaks, achi neend, aur nizam ke mutabiq revision focus ko mazboot kartay hain.' WHERE `id` IN (5,6);
UPDATE `chat_history` SET `ai_response`='Surah Al-Ikhlas Tauheed ka mukhtasar aur behtareen bayan hai.\n\nقُلْ هُوَ اللَّهُ أَحَدٌ\n(Surah 112:1)\n\nاللَّهُ الصَّمَدُ\n(Surah 112:2)\n\nلَمْ يَلِدْ وَلَمْ يُولَدْ\n(Surah 112:3)\n\nوَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ\n(Surah 112:4)\n\nTafseeri tor par pehli ayah Allah ki yakta'ni ko batati hai, dusri Ayah us ki ghainiat aur sab ke mutalliq rozi ko zahir karti hai, aur teesri-o-chouthi ayah us ki zat mein walad aur nasb ki har qism ko nafi karti hain.' WHERE `id`=7;

-- --------------------------------------------------------

--
-- Table structure for table `quran_references`
--

CREATE TABLE `quran_references` (
  `id` int(11) NOT NULL,
  `surah_no` int(11) NOT NULL,
  `ayat_no` int(11) NOT NULL,
  `arabic_text` text NOT NULL,
  `translation` text NOT NULL,
  `tafsir` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `quran_references`
--

INSERT INTO `quran_references` (`id`, `surah_no`, `ayat_no`, `arabic_text`, `translation`, `tafsir`) VALUES
(1, 1, 2, 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 'All praise is due to Allah, Lord of all the worlds.', 'Tafseer Ibn Kathir: Praise is an expression of gratitude for Allah\'s favors upon His creation and His absolute sovereignty over all that exists in the heavens and earth.'),
(2, 2, 255, 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ', 'Allah! There is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep.', 'Tafseer Ibn Kathir: Ayat-ul-Kursi is the greatest verse in the Book of Allah. It affirms the absolute Oneness, perfection of Divine Life, and perpetual administration of the universe.'),
(3, 2, 286, 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ', 'Allah does not burden a soul beyond that it can bear. It will have [the consequence of] what [good] it has gained, and it will bear [the consequence of] what [evil] it has earned.', 'Tafseer Ibn Kathir: Allah does not demand from any person more than their capacity, demonstrating His profound mercy, justice, and kindness toward His servants.'),
(4, 94, 5, 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', 'For indeed, with hardship [will be] ease.', 'Tafseer Ibn Kathir: Allah provides reassurance that difficulty is invariably accompanied by divine relief, hope, and reassurance for the believer.'),
(5, 94, 6, 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', 'Indeed, with hardship [will be] ease.', 'Tafseer Ibn Kathir: The repetition emphasizes certainty: one difficulty will never overpower two eases, as taught by the Messenger of Allah (PBUH).'),
(6, 21, 87, 'لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ', 'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.', 'Tafseer Ibn Kathir: The supplication of Dhun-Nun (Prophet Yunus AS). No Muslim supplicates with this Dua in times of affliction or distress except that Allah relieves their anguish.'),
(7, 20, 114, 'وَقُلْ رَّبِّ زِدْنِي عِلْمًا', 'My Lord, increase me in knowledge.', 'The Quranic dua asks Allah for increase in beneficial knowledge.'),
(8, 29, 45, 'وَأَقِمِ الصَّلَاةَ ۖ إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ', 'Establish prayer. Indeed, prayer prohibits immorality and wrongdoing.', 'The verse explains prayer''s role in moral discipline.'),
(9, 3, 134, 'وَالْكَاظِمِينَ الْغَيْظَ وَالْعَافِينَ عَنِ النَّاسِ ۗ وَاللَّهُ يُحِبُّ الْمُحْسِنِينَ', 'Those who restrain anger and pardon people; Allah loves those who do good.', 'The verse commends restraint and forgiveness.'),
(10, 28, 24, 'رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ', 'My Lord, indeed I am in need of whatever good You send down to me.', 'A humble supplication for lawful provision and divine mercy.');

-- --------------------------------------------------------

--
-- Table structure for table `recitation_history`
--

CREATE TABLE `recitation_history` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `surah_number` int(11) NOT NULL,
  `surah_name` varchar(100) NOT NULL,
  `ayah_range` varchar(100) NOT NULL,
  `accuracy_score` float NOT NULL,
  `created_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `profile_picture` varchar(255) NOT NULL,
  `is_admin` tinyint(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `created_at`, `profile_picture`, `is_admin`) VALUES
(1, 'Muhammad Mansoor', 'pro924432@gmail.com', '$2b$12$TNiHX9dT0Bu0Ww4IA8dVbOvcKy7iVEqEnZQyzs9WSNvtqjKLIiWzG', '2026-11-08 15:18:10', '', 1),
(2, 'Mansoor Ahmad', 'pro934432@gmail.com', '$2b$12$3FRGIGAFDkEfbnrTDYSBZ.engS9TO8gmtb2bmfExiTcgz92uT7HK2', '2026-11-09 01:08:28', '', 0),
(3, 'Nasir Shah', 'pro944432@gmail.com', '$2b$12$tmRik3z6hxl6ZGQ6lxi/SugN6YH6nH2yP4O5RVMPWbetqAuWMSAZi', '2026-11-09 11:32:56', 'static/profiles/bef682e5-248d-4efd-bf10-51f2babc78e9.jpg', 0),
(4, 'Nasir Shah', 'pro994432@gmail.com', '$2b$12$DNC0t74nw.pxI7zKCNs66eGqAtzzjsOZ2pZONfhJf3oOLtqY78dYG', '2026-11-09 11:33:18', 'static/profiles/504475b1-7e20-4f85-add2-b17c3679b8e0.jpg', 0),
(5, 'Nasir Shah', 'spro994432@gmail.com', '$2b$12$CQsAYWA5To7XWxX6L5TFE.oMspRDhA8OeZygpalhC7aOU35vIatRG', '2026-11-09 11:33:35', 'static/profiles/3d0e1c3a-087b-44ed-a1a3-6c94bc781c43.jpg', 0),
(6, 'Fida hussain', 'fida1122@gmail.com', '$2b$12$0sEucrvl/0n.P2pi3i5az.lWKNEpLf7475cwRDqmbbag5x7NdR9mK', '2026-11-09 11:42:33', 'static/profiles/b20a19fd-0ef1-4650-854d-2a27ca652761.jpg', 0),
(7, 'shahab khan', 'shahab11122@gmail.com', '$2b$12$5FOpAN0Rb8ks3DRsqIlXWuaf8as8N.i1IZZlhGZowGMgqgHpCDb/G', '2026-11-17 00:35:54', '/static/profiles/fc0484b6-1e7a-410a-9470-52259e077ce0.jpg', 0);

-- --------------------------------------------------------

--
-- Table structure for table `user_activity`
--

CREATE TABLE `user_activity` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `activity_type` varchar(30) NOT NULL,
  `query` text DEFAULT NULL,
  `result` varchar(40) DEFAULT NULL,
  `timestamp` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `user_dua_favorites`
--

CREATE TABLE `user_dua_favorites` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `dua_id` varchar(120) NOT NULL,
  `created_at` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `user_memorized_ayahs`
--

CREATE TABLE `user_memorized_ayahs` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `surah_number` int(11) NOT NULL,
  `ayah_number` int(11) NOT NULL,
  `review_count` int(11) NOT NULL DEFAULT 1,
  `date_memorized` date NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `chat_history`
--
ALTER TABLE `chat_history`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_chat_user_time` (`user_id`,`timestamp`);

--
-- Indexes for table `quran_references`
--
ALTER TABLE `quran_references`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_surah_ayat` (`surah_no`,`ayat_no`);
ALTER TABLE `quran_references` ADD FULLTEXT KEY `idx_ft_translation_tafsir` (`translation`,`tafsir`);

--
-- Indexes for table `recitation_history`
--
ALTER TABLE `recitation_history`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ix_Recitation_History_created_at` (`created_at`),
  ADD KEY `ix_Recitation_History_id` (`id`),
  ADD KEY `ix_Recitation_History_user_id` (`user_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_user_email` (`email`);

--
-- Indexes for table `user_activity`
--
ALTER TABLE `user_activity`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ix_User_Activity_activity_type` (`activity_type`),
  ADD KEY `ix_User_Activity_user_id` (`user_id`),
  ADD KEY `ix_User_Activity_timestamp` (`timestamp`),
  ADD KEY `ix_User_Activity_id` (`id`);

--
-- Indexes for table `user_dua_favorites`
--
ALTER TABLE `user_dua_favorites`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_user_dua_favorite` (`user_id`,`dua_id`),
  ADD KEY `ix_User_Dua_Favorites_id` (`id`),
  ADD KEY `ix_User_Dua_Favorites_user_id` (`user_id`);

--
-- Indexes for table `user_memorized_ayahs`
--
ALTER TABLE `user_memorized_ayahs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_user_memorized_ayah` (`user_id`,`surah_number`,`ayah_number`),
  ADD KEY `ix_User_Memorized_Ayahs_id` (`id`),
  ADD KEY `ix_User_Memorized_Ayahs_user_id` (`user_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `chat_history`
--
ALTER TABLE `chat_history`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `quran_references`
--
ALTER TABLE `quran_references`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `recitation_history`
--
ALTER TABLE `recitation_history`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `user_activity`
--
ALTER TABLE `user_activity`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `user_dua_favorites`
--
ALTER TABLE `user_dua_favorites`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `user_memorized_ayahs`
--
ALTER TABLE `user_memorized_ayahs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `chat_history`
--
ALTER TABLE `chat_history`
  ADD CONSTRAINT `fk_chat_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `recitation_history`
--
ALTER TABLE `recitation_history`
  ADD CONSTRAINT `recitation_history_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `user_activity`
--
ALTER TABLE `user_activity`
  ADD CONSTRAINT `user_activity_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `user_dua_favorites`
--
ALTER TABLE `user_dua_favorites`
  ADD CONSTRAINT `user_dua_favorites_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `user_memorized_ayahs`
--
ALTER TABLE `user_memorized_ayahs`
  ADD CONSTRAINT `user_memorized_ayahs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
