import json
from pathlib import Path

from sqlalchemy import text

from database import engine, SessionLocal
from models import ChatHistory, QuranReference


BACKUP_PATH = Path(__file__).resolve().parent / "chat_history_backup.json"

FOCUS_AYAH = "وَقُلْ رَّبِّ زِدْنِي عِلْمًا"
NAMAZ_AYAH = "وَأَقِمِ الصَّلَاةَ ۖ إِنَّ الصَّلَاةَ تَنْهَىٰ عَنِ الْفَحْشَاءِ وَالْمُنكَرِ"
ANGER_AYAH = "وَالْكَاظِمِينَ الْغَيْظَ وَالْعَافِينَ عَنِ النَّاسِ ۗ وَاللَّهُ يُحِبُّ الْمُحْسِنِينَ"
RIZQ_AYAH = "رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ"
FATIHAH_AYAH = "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ"


def to_roman_prompt(prompt: str) -> str:
    lowered = prompt.lower()
    if lowered.strip() == "hi":
        return "Assalam-o-Alaikum"
    if "give concise, supportive recitation" in lowered:
        return "Surah Al-Ikhlas ki tilawat aur yaad karne ke liye Quran ki aayat aur tajweed ki hifazat ke bare mein wazeh rehnumai dein."
    if "namaz mein qiyam" in lowered or "qiyam (haath" in lowered:
        return "Namaz mein Qiyam, Ruku aur Sujood ke sahi tareeqe aur mukhtalif aqwal ka Roman Urdu mein Mawazna batayein."
    if "as a student" in lowered and "focus" in lowered:
        return "Ek student ke taur par main Islami taleemat ke mutabiq apna focus kaise behtar bana sakta hoon?"
    if "surah al-ikhlas" in lowered or "surah ikhlas" in lowered:
        return "Surah Al-Ikhlas ki fazilat aur tafseer batayein"
    return prompt.strip()


def response_for_prompt(prompt: str) -> str | None:
    lowered = prompt.lower()
    if lowered.strip() == "assalam-o-alaikum" or lowered.strip() == "hi":
        return "Assalam-o-Alaikum. Main Quran ki taleemat, authentic tafseer aur Namaz, dua ya kisi bhi Islami sawal mein Roman Urdu rehnumai mein madad kar sakta hoon."
    if "give concise, supportive recitation" in lowered or "surah al-ikhlas ki tilawat" in lowered:
        return (
            "Surah Al-Ikhlas ki tilawat aur yaad karne mein aap ka maqsad tawajuh aur wazahat rakhna hai. "
            "Maqbula Quran text is tarah hai:\n\n"
            "قُلْ هُوَ اللَّهُ أَحَدٌ\n"
            "(Surah 112:1)\n\n"
            "Har ayah ko thoda ruk kar teen baar tadarruj ke saath repeat karain, har harfi ki makhraj par tawajuh rakhein, "
            "aur Qalqalah jaise tajweed ke liye qari ya qualified Quran teacher se mashwara karain. "
            "Text-based accuracy ek kaam ke liye kifayat hai, magar aap ki asal awaaz aur tajweed ki tasdeeq sirf guru ya hissa-e-tilawat se ho sakti hai."
        )
    if "namaz mein qiyam" in lowered:
        return (
            "Namaz mein Qiyam ke dauran seedha kharay hon, nazar sajde ki jagah ki taraf rakhein, aur haath ka masala mukhtalif musalman aqwal mein qabooliyat ke mutabik rakh sakte hain.\n\n"
            "Ruku mein kamar seedhi aur sar kamar ke level par rakhein. Sujood mein peshani aur naak saath zameen par hon, "
            "dono haath aur ghutne zameen par hon, aur kalaiyan zameen se uthhi hui hon.\n\n"
            f"{NAMAZ_AYAH}\n"
            "(Surah 29:45)\n\n"
            "In sharai tafseelat mein Fiqhi khilafat maujood hai, is liye apni mutabiq Maslak ke qabil aalim se mashwara karain."
        )
    if "ruko ka tariqa" in lowered or "ruku" in lowered:
        return (
            "Ruku ki sahih shakal mein kamar ko hamesha aur seedha rakhein, sar ko kamar ke level par rakhein, "
            "dono haath ghutnon par mazboot aur ungliyan phaili hui hon. Dil ko sakin aur qalb ko khamosh rakhein.\n\n"
            f"{NAMAZ_AYAH}\n"
            "(Surah 29:45)\n\n"
            "Ruku mein kam az kam teen baar Subhana Rabbiyal-Adheem kehtay hain aur istedad ke baad seedhe khade hon."
        )
    if "rizq" in lowered or "rozi" in lowered or "barkat" in lowered:
        return (
            "Rizq mein barkat ke liye sab se pehle halal rozi, shukr, aur sadaqah ko apni zindagi ka hissa banayein. "
            "Allah se zariya aur rehmat ki dua ki ja sakti hai:\n\n"
            f"{RIZQ_AYAH}\n"
            "(Surah 28:24)\n\n"
            "Tafseeri tor par is dua mein insani kamzori ka ikrar aur Allah se rozmarrah neik rizq maangna samjha jata hai. "
            "Barkat ke liye waqt par namaz, amanatdari, sahi hisaab, aur ehtiyati mashqreen ko mazboot banayein."
        )
    if "gussa" in lowered or "anger" in lowered or "ghussa" in lowered:
        return (
            "Gussa insani jazba hai, magar us par qabu pana Islam mein samajhdari aur sawab ka baais hai. "
            "Quran irshad farmata hai:\n\n"
            f"{ANGER_AYAH}\n"
            "(Surah 3:134)\n\n"
            "Amali rehnumai ke liye gusse ke waqt sukoon se bethain ya layt jayen, wazoo karain, Allah se panah talab karain, aur foran jawab dene se rukain. "
            "Naram lehja aur maafi ki tayyari dil ko dheela aur rishton ko mehfooz rakhti hai."
        )
    if "namaz" in lowered or "salah" in lowered or "prayer" in lowered:
        return (
            "Namaz Islam ka bunyadi saal-o-rukn hai aur dil ko fawahish aur buraiyon se rokti hai. Quran mein farmaya gaya:\n\n"
            f"{NAMAZ_AYAH}\n"
            "(Surah 29:45)\n\n"
            "Namaz ki ahmiyat mein is ke waqt, khushu, qabooliyat, aur aamal ki islah shamil hai. "
            "Quran ki tilawat aur namaz ke baad dua ko mamool banayen, aur apne aamal mein ehtimami qabliyat bhi rakhein."
        )
    if "as a student" in lowered or ("focus" in lowered and "student" in lowered):
        return (
            "Ek student ke taur par focus behtar banane ke liye neeyat ko saaf, study routine ko chota aur regular, "
            "aur mobile/faza ki dehairon ko hadd tak kam karain. Quran mein ilm ke liye dua bhi batayi gayi hai:\n\n"
            f"{FOCUS_AYAH}\n"
            "(Surah 20:114)\n\n"
            "Rozana Wuzu ya taharat se, Allah ka zikr aur taqleeed se, aur ek waqt mein ek task par tawajjuh se apni mehnat ko behtar banayein. "
            "Namaz ke scheduled breaks, achi neend, aur nizam ke mutabiq revision focus ko mazboot kartay hain."
        )
    if "sleep" in lowered or "sone" in lowered or "sona" in lowered:
        return (
            "Sone se pehle paak neeyat, shukr aur aman ki dua ke saath din ka hisab karna faidemand hai. "
            "Sote waqt tasbeeh-e-Fatimah, Ayat-ul-Kursi aur Surah Al-Ikhlas, Al-Falaq aur An-Nas ke mausool padha ja sakta hai. "
            "Maqsood Allah ki hifazat, dil ki sukoon aur achi neend ke liye apna routine saaf aur pursukoon banayein."
        )
    if "ikhlas" in lowered:
        return (
            "Surah Al-Ikhlas Tauheed ka mukhtasar aur behtareen bayan hai.\n\n"
            "قُلْ هُوَ اللَّهُ أَحَدٌ\n"
            "(Surah 112:1)\n\n"
            "اللَّهُ الصَّمَدُ\n"
            "(Surah 112:2)\n\n"
            "لَمْ يَلِدْ وَلَمْ يُولَدْ\n"
            "(Surah 112:3)\n\n"
            "وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ\n"
            "(Surah 112:4)\n\n"
            "Tafseeri tor par pehli ayah Allah ki yakta'ni ko batati hai, dusri Ayah us ki ghainiat aur sab ke mutalliq rozi ko zahir karti hai, "
            "aur teesri-o-chouthi ayah us ki zat mein walad aur nasb ki har qism ko nafi karti hain."
        )
    return None


def ensure_reference(session, surah: int, ayat: int, arabic: str, translation: str, tafsir: str) -> None:
    existing = session.query(QuranReference).filter(
        QuranReference.surah_no == surah,
        QuranReference.ayat_no == ayat,
    ).first()
    if existing:
        existing.arabic_text = arabic
        existing.translation = translation
        existing.tafsir = tafsir
    else:
        session.add(QuranReference(
            surah_no=surah,
            ayat_no=ayat,
            arabic_text=arabic,
            translation=translation,
            tafsir=tafsir,
        ))


def main() -> None:
    session = SessionLocal()
    try:
        rows = session.query(ChatHistory).order_by(ChatHistory.id.asc()).all()
        before = [
            {
                "id": row.id,
                "timestamp": row.timestamp.isoformat() if row.timestamp else None,
                "user_prompt": row.user_prompt,
                "ai_response": row.ai_response,
            }
            for row in rows
        ]
        BACKUP_PATH.write_text(json.dumps(before, ensure_ascii=False, indent=2), encoding="utf-8")
        print("Current Chat_History rows:")
        for row in before:
            print(f"{row['id']} | {row['timestamp']} | {row['user_prompt']}")

        ensure_reference(
            session, 20, 114, FOCUS_AYAH,
            "My Lord, increase me in knowledge.",
            "This Quranic dua asks Allah for increase in beneficial knowledge.",
        )
        ensure_reference(
            session, 29, 45, NAMAZ_AYAH,
            "Establish prayer. Indeed, prayer prohibits immorality and wrongdoing.",
            "The verse explains prayer's central role in moral discipline.",
        )
        ensure_reference(
            session, 3, 134, ANGER_AYAH,
            "Those who restrain anger and pardon people; Allah loves those who do good.",
            "The verse commends restraint and forgiveness.",
        )
        ensure_reference(
            session, 28, 24, RIZQ_AYAH,
            "My Lord, indeed I am in need of whatever good You send down to me.",
            "A humble supplication for lawful provision and divine mercy.",
        )
        ensure_reference(
            session, 1, 2, FATIHAH_AYAH,
            "All praise is due to Allah, Lord of all the worlds.",
            "Al-Fatihah begins with gratitude and recognition of Allah's Lordship.",
        )
        session.commit()

        with engine.begin() as connection:
            connection.execute(text(
                "ALTER TABLE `Chat_History` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            ))
            connection.execute(text(
                "ALTER TABLE `Quran_References` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            ))

        for row in rows:
            row.user_prompt = to_roman_prompt(row.user_prompt)
            new_response = response_for_prompt(row.user_prompt)
            if new_response:
                row.ai_response = new_response

        session.commit()
        print(f"Backup saved: {BACKUP_PATH}")
        print(f"Updated {len(rows)} Chat_History rows.")
    finally:
        session.close()


if __name__ == "__main__":
    main()
