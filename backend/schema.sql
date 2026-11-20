-- ==============================================================================
-- Project: Quran Opinion AI
-- Database: MySQL 8.0+
-- File: schema.sql
-- ==============================================================================

-- 1. Create the Database with full UTF-8 (utf8mb4) support for Arabic text & Harakat
CREATE DATABASE IF NOT EXISTS quran_opinion_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE quran_opinion_db;

-- 2. Users Table
CREATE TABLE IF NOT EXISTS Users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    profile_picture VARCHAR(255) NULL,
    is_admin TINYINT(1) NOT NULL DEFAULT 0,
    INDEX idx_user_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Startup migration adds this column to existing installations without changing user rows.
-- Provision the first administrator explicitly after verifying the account:
-- UPDATE Users SET is_admin = 1 WHERE email = 'admin@example.com';

-- 3. Quran References Table
CREATE TABLE IF NOT EXISTS Quran_References (
    id INT AUTO_INCREMENT PRIMARY KEY,
    surah_no INT NOT NULL,
    ayat_no INT NOT NULL,
    arabic_text TEXT NOT NULL,
    translation TEXT NOT NULL,
    tafsir TEXT NULL,
    INDEX idx_surah_ayat (surah_no, ayat_no),
    FULLTEXT INDEX idx_ft_translation_tafsir (translation, tafsir)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Chat History Table
CREATE TABLE IF NOT EXISTS Chat_History (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    user_prompt TEXT NOT NULL,
    ai_response MEDIUMTEXT NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_chat_user
        FOREIGN KEY (user_id) REFERENCES Users(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    INDEX idx_chat_user_time (user_id, timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Recitation History Table
CREATE TABLE IF NOT EXISTS Recitation_History (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    surah_number INT NOT NULL,
    surah_name VARCHAR(100) NOT NULL,
    ayah_range VARCHAR(100) NOT NULL,
    accuracy_score FLOAT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_recitation_user
        FOREIGN KEY (user_id) REFERENCES Users(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    INDEX idx_recitation_user_time (user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. User Activity Table
CREATE TABLE IF NOT EXISTS User_Activity (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    activity_type VARCHAR(30) NOT NULL,
    query TEXT NULL,
    result VARCHAR(40) NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_activity_user
        FOREIGN KEY (user_id) REFERENCES Users(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    INDEX idx_activity_type_time (activity_type, timestamp),
    INDEX idx_activity_user_time (user_id, timestamp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. User Dua Favorites
CREATE TABLE IF NOT EXISTS User_Dua_Favorites (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    dua_id VARCHAR(120) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_dua_favorite_user
        FOREIGN KEY (user_id) REFERENCES Users(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    UNIQUE KEY uq_user_dua_favorite (user_id, dua_id),
    INDEX idx_dua_favorite_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. User Memorized Ayahs
CREATE TABLE IF NOT EXISTS User_Memorized_Ayahs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    surah_number INT NOT NULL,
    ayah_number INT NOT NULL,
    review_count INT NOT NULL DEFAULT 1,
    date_memorized DATE NOT NULL,
    CONSTRAINT fk_memorized_ayah_user
        FOREIGN KEY (user_id) REFERENCES Users(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    UNIQUE KEY uq_user_memorized_ayah (user_id, surah_number, ayah_number),
    INDEX idx_memorized_ayah_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- Initial Seed Data: Authentic Quranic References & Classical Tafseer Context
-- ==============================================================================

INSERT INTO Quran_References (surah_no, ayat_no, arabic_text, translation, tafsir) VALUES
(
    1, 
    2, 
    'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 
    'All praise is due to Allah, Lord of all the worlds.', 
    'Tafseer Ibn Kathir: Praise is an expression of gratitude for Allah\'s favors upon His creation and His absolute sovereignty over all that exists in the heavens and earth.'
),
(
    2, 
    255, 
    'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ', 
    'Allah! There is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep.', 
    'Tafseer Ibn Kathir: Ayat-ul-Kursi is the greatest verse in the Book of Allah. It affirms the absolute Oneness, perfection of Divine Life, and perpetual administration of the universe.'
),
(
    2, 
    286, 
    'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ', 
    'Allah does not burden a soul beyond that it can bear. It will have [the consequence of] what [good] it has gained, and it will bear [the consequence of] what [evil] it has earned.', 
    'Tafseer Ibn Kathir: Allah does not demand from any person more than their capacity, demonstrating His profound mercy, justice, and kindness toward His servants.'
),
(
    94, 
    5, 
    'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', 
    'For indeed, with hardship [will be] ease.', 
    'Tafseer Ibn Kathir: Allah provides reassurance that difficulty is invariably accompanied by divine relief, hope, and reassurance for the believer.'
),
(
    94, 
    6, 
    'إِنَّ مَعَ الْعُسْرِ يُسْرًا', 
    'Indeed, with hardship [will be] ease.', 
    'Tafseer Ibn Kathir: The repetition emphasizes certainty: one difficulty will never overpower two eases, as taught by the Messenger of Allah (PBUH).'
),
(
    21, 
    87, 
    'لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ', 
    'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.', 
    'Tafseer Ibn Kathir: The supplication of Dhun-Nun (Prophet Yunus AS). No Muslim supplicates with this Dua in times of affliction or distress except that Allah relieves their anguish.'
);
