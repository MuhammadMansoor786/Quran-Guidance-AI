import React, { useEffect, useRef, useState } from 'react';
import { useQuran } from '../context/QuranContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { apiFetch, resolveApiUrl } from '../utils/api.ts';
import { ArabicAIAvatar } from './ArabicAIAvatar.tsx';
import {
  Mic,
  Headphones,
  BarChart3,
  Sparkles,
  Award,
  User,
  BookOpen,
  Volume2,
  CheckCircle2,
  X,
  Calculator,
  ShieldCheck,
  HeartHandshake,
  Scale
} from 'lucide-react';
import { AUTHENTIC_RECITERS } from '../data/quranAyatData.ts';

export const Header: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    clientPreviewMode,
    setClientPreviewMode,
    user,
    updateUser,
    selectedReciter,
    setSelectedReciter,
  } = useQuran();
  const { logout, user: authUser, updateProfilePicture } = useAuth();
  const { language, setLanguage, t, isRTL } = useLanguage();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [tempName, setTempName] = useState(user.name);
  const [tempLevel, setTempLevel] = useState(user.level);
  const [tempGoal, setTempGoal] = useState(user.dailyGoalAyat);
  const [tempReciter, setTempReciter] = useState(selectedReciter);
  const [isUploadingPicture, setIsUploadingPicture] = useState(false);
  const [profilePictureMessage, setProfilePictureMessage] = useState('');
  const [profileImageFailed, setProfileImageFailed] = useState(false);
  const profilePictureInput = useRef<HTMLInputElement>(null);
  const profilePictureUrl = authUser?.profile_picture
    ? resolveApiUrl(authUser.profile_picture)
    : null;

  useEffect(() => {
    setProfileImageFailed(false);
  }, [profilePictureUrl]);

  const handleProfilePictureUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setIsUploadingPicture(true);
    setProfilePictureMessage('');
    try {
      const formData = new FormData();
      formData.append('profile_picture', file);
      const response = await apiFetch('/api/auth/profile-picture', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json() as { profile_picture?: string | null; detail?: string };

      if (!response.ok) {
        throw new Error(data.detail || `${t('The request failed with status')} ${response.status}.`);
      }
      if (typeof data.profile_picture !== 'string' || !data.profile_picture) {
        throw new Error(t('The server did not return the updated profile picture.'));
      }

      updateProfilePicture(data.profile_picture);
      setProfilePictureMessage(t('Profile photo updated.'));
    } catch (error) {
      setProfilePictureMessage(
        error instanceof Error ? error.message : t('Unable to update the profile photo.')
      );
    } finally {
      setIsUploadingPicture(false);
    }
  };

  const handleOpenProfile = () => {
    setTempName(user.name);
    setTempLevel(user.level);
    setTempGoal(user.dailyGoalAyat);
    setTempReciter(selectedReciter);
    setIsProfileOpen(true);
  };

  const navItems = [
    {
      id: 'recite' as const,
      label: 'Recite & Check',
      urdu: 'تلاوت و تصحیح',
      phase: 'Phase 1',
      icon: Mic,
    },
    {
      id: 'listen' as const,
      label: 'Listen & Memorize',
      urdu: 'استماع و حفظ',
      phase: 'Phase 2',
      icon: Headphones,
    },
    {
      id: 'stats' as const,
      label: 'Quran Statistics',
      urdu: 'قرآنی معلومات و شماریات',
      phase: 'Phase 3',
      icon: BarChart3,
    },
    {
      id: 'duas' as const,
      label: 'Masnoon Duain',
      urdu: 'مسنون دعائیں و اذکار',
      phase: 'Phase 4',
      icon: Sparkles,
    },
    {
      id: 'zakat' as const,
      label: 'Zakat & Ushr Calculator',
      urdu: 'زکوٰۃ و عشر کیلکولیٹر',
      phase: 'Phase 5',
      icon: Calculator,
    },
    {
      id: 'halal' as const,
      label: 'Halal / Haram Checker',
      urdu: 'حلال و حرام اجزاء چیکر',
      phase: 'Phase 6',
      icon: ShieldCheck,
    },
    {
      id: 'guidance' as const,
      label: 'Spiritual Guidance',
      urdu: 'روحانی رہنمائی و تسلی',
      phase: 'Phase 7',
      icon: HeartHandshake,
    },
    {
      id: 'inheritance' as const,
      label: 'Wirasat Calculator',
      urdu: 'تقسیم وراثت و ترکہ',
      phase: 'Phase 8',
      icon: Scale,
    },
    {
      id: 'progress' as const,
      label: 'My Progress & History',
      urdu: 'میری پیش رفت اور محفوظ تاریخ',
      phase: 'Personal',
      icon: Award,
    },
    {
      id: 'dashboard' as const,
      label: 'AI Chat',
      urdu: 'میرا ڈیش بورڈ',
      phase: 'Chat',
      icon: Award,
    },
    ...(authUser?.is_admin && !clientPreviewMode
      ? [{
          id: 'admin' as const,
          label: 'Admin Panel',
          urdu: 'انتظامی پینل',
          phase: 'Admin',
          icon: ShieldCheck,
        }]
      : []),
  ];

  return (
    <header dir={isRTL ? 'rtl' : 'ltr'} className="sticky top-0 z-40 bg-stone-900/90 backdrop-blur-md border-b border-stone-800">
      {/* Top Banner with branding and quick stats */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Logo & title */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('recite')}>
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white shadow-lg shadow-emerald-950/40 border border-emerald-400/30">
              <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-lg sm:text-xl font-bold tracking-tight text-white">
                  {t('Quran Guidance AI')}
                </span>
              </div>
              <p className="text-xs text-stone-400 font-arabic hidden sm:block">
                رَفِيقُ الْقُرْآنِ الذَّكِيُّ — حفظ، تلاوت، اور مسنون دعائیں
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {authUser?.is_admin && (
              <button
                type="button"
                onClick={() => {
                  if (clientPreviewMode) {
                    setClientPreviewMode(false);
                    setActiveTab('admin');
                  } else {
                    setClientPreviewMode(true);
                    setActiveTab('recite');
                  }
                }}
                className="rounded-xl border border-emerald-700/70 bg-emerald-950/50 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-900/70"
              >
                {clientPreviewMode ? t('Admin Console') : t('Client Preview Mode')}
              </button>
            )}
            {/* Quran Guidance AI button */}
            <button
              onClick={() => setActiveTab('opinion')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border transition-all text-xs sm:text-sm font-medium ${
                activeTab === 'opinion'
                  ? 'bg-emerald-600 text-white border-emerald-400 shadow-md shadow-emerald-950/40 ring-1 ring-emerald-400'
                  : 'bg-stone-800 hover:bg-stone-700/80 border-stone-700 text-emerald-400 hover:text-emerald-300'
              }`}
              title={t('Quran Guidance AI')}
            >
              <ArabicAIAvatar className="w-7 h-7" />
              <span className="font-semibold hidden sm:inline">{t('Quran Guidance AI')}</span>
              <span className="font-semibold sm:hidden">AI</span>
            </button>

            <div
              role="group"
              aria-label={t('Select language')}
              className="flex shrink-0 items-center rounded-xl border border-emerald-800/80 bg-emerald-950/60 p-0.5"
            >
              {([
                { value: 'en', label: 'EN' },
                { value: 'ur', label: 'اردو' },
                { value: 'roman', label: 'Roman' },
              ] as const).map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={language === value}
                  onClick={() => setLanguage(value)}
                  className={`rounded-lg px-2 py-1.5 text-[10px] font-semibold transition-colors sm:px-2.5 sm:text-xs ${
                    language === value
                      ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-950/50'
                      : 'text-emerald-200 hover:bg-emerald-900/70 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Profile Button */}
            <button
              onClick={handleOpenProfile}
              className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700/80 border border-stone-700 text-stone-200 transition-all text-xs sm:text-sm"
              aria-label={t('User Profile and Settings')}
            >
              {profilePictureUrl && !profileImageFailed ? (
                <img
                  src={profilePictureUrl}
                  alt={t('Profile Photo')}
                  onError={() => setProfileImageFailed(true)}
                  className="w-6 h-6 rounded-full object-cover"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold">
                  {(authUser?.name || user.name).charAt(0).toUpperCase()}
                </div>
              )}
              {authUser?.is_admin && !clientPreviewMode && (
                <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-amber-300">
                  ADMIN
                </span>
              )}
              <span className="hidden sm:inline font-medium text-stone-200">{user.name}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-stone-950/60 border-t border-stone-800/60 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-start space-x-1 sm:space-x-2 overflow-x-auto py-2 scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center space-x-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/50'
                    : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-stone-400'}`} />
                <div className="flex flex-col items-start text-left">
                  <div className="flex items-center gap-1.5">
                      <span>{t(item.label)}</span>
                    <span className={`text-[10px] px-1 py-0.2 rounded ${isActive ? 'bg-emerald-700/80 text-emerald-100' : 'bg-stone-800 text-stone-400'}`}>
                      {t(item.phase)}
                    </span>
                  </div>
                  <span className={`text-[10px] font-urdu hidden md:block -mt-0.5 ${isActive ? 'text-emerald-100' : 'text-stone-500'}`}>
                    {language === 'ur' ? item.urdu : t(item.label)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Profile & Settings Modal */}
      {isProfileOpen && (
        <div className="fixed inset-0 z-[9999] w-screen h-screen bg-black/80 flex items-center justify-center p-4">
          <div className="relative w-full max-w-lg bg-[#1a1a1a] rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
            
            {/* Header (Sticky at top) */}
            <div className="flex justify-between items-center p-5 border-b border-gray-700 shrink-0">
              <h2 className="text-xl font-bold text-white">{t('Learner Profile')}</h2>
              <button
                onClick={() => setIsProfileOpen(false)}
                className="text-gray-400 hover:text-white text-xl"
                aria-label={t('Close modal')}
              >
                ✕
              </button>
            </div>

            {/* Scrollable Content Area */}
            <div className="p-5 overflow-y-auto flex-1 space-y-4">
              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1.5">{t('Profile Photo')}</label>
                <div className="flex items-center gap-3">
                  {profilePictureUrl && !profileImageFailed ? (
                    <img
                      src={profilePictureUrl}
                      alt={t('Profile Photo')}
                      onError={() => setProfileImageFailed(true)}
                      className="w-14 h-14 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xl font-bold">
                      {(authUser?.name || user.name).charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <input
                      ref={profilePictureInput}
                      type="file"
                      accept="image/*"
                      onChange={handleProfilePictureUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isUploadingPicture}
                      onClick={() => profilePictureInput.current?.click()}
                      className="px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-50 text-sm text-stone-100"
                    >
                      {isUploadingPicture ? t('Uploading...') : t('Change photo')}
                    </button>
                    {profilePictureMessage && (
                      <p role="status" className="mt-1 text-xs text-stone-300">
                        {profilePictureMessage}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1.5">{t('Your Name')}</label>
                <input
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-950 border border-stone-700 text-white text-sm focus:outline-none focus:border-emerald-500"
                  placeholder={t('Enter your name')}
                  dir="ltr"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1.5">{t('Memorization Level')}</label>
                <select
                  value={tempLevel}
                  onChange={(e) => setTempLevel(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-stone-950 border border-stone-700 text-white text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="Beginner">{t('Beginner (Starting with short Surahs)')}</option>
                  <option value="Intermediate">{t('Intermediate (Memorizing Juz 30 / Tabarak)')}</option>
                  <option value="Advanced / Hafiz">{t('Advanced / Hafiz (Revision & Full Quran)')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1.5">{t('Daily Memorization Goal (Ayat / Day)')}</label>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 3, 5, 10].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setTempGoal(num)}
                      className={`py-2.5 rounded-xl text-xs font-bold transition-all ${
                        tempGoal === num
                          ? 'bg-emerald-600 text-white border border-emerald-400 shadow-md shadow-emerald-950/40'
                          : 'bg-stone-800 text-stone-300 border border-stone-700 hover:bg-stone-750'
                      }`}
                    >
                      {num} {num === 1 ? t('Ayah') : t('Ayat')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1.5">{t('Default Authentic Reciter')}</label>
                <div className="space-y-2">
                  {AUTHENTIC_RECITERS.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => setTempReciter(r)}
                      className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                        tempReciter.id === r.id
                          ? 'bg-emerald-950/50 border-emerald-500/70 text-white ring-1 ring-emerald-500/50'
                          : 'bg-stone-950/60 border-stone-800 text-stone-300 hover:bg-stone-800/50'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <Volume2 className={`w-4 h-4 ${tempReciter.id === r.id ? 'text-emerald-400' : 'text-stone-500'}`} />
                        <div>
                          <div className="text-xs font-semibold">{r.name}</div>
                          <div className="text-[11px] text-stone-400 font-arabic">{r.subname}</div>
                        </div>
                      </div>
                      {tempReciter.id === r.id && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer (Sticky at bottom) */}
            <div className="flex justify-end gap-3 p-5 border-t border-gray-700 shrink-0">
              <button
                type="button"
                onClick={() => setIsProfileOpen(false)}
                className="px-4 py-2 text-gray-300 hover:bg-gray-800 rounded-lg text-sm font-medium transition-colors"
              >
                {t('Cancel')}
              </button>
              <button
                type="button"
                onClick={() => logout()}
                className="px-4 py-2 border border-rose-500/30 text-rose-300 hover:bg-rose-500/10 rounded-lg text-sm font-semibold transition-colors"
              >
                {t('Log Out')}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (tempName.trim()) {
                    updateUser({
                      name: tempName.trim(),
                      level: tempLevel,
                      dailyGoalAyat: tempGoal,
                      preferredReciterId: tempReciter.id,
                    });
                    setSelectedReciter(tempReciter);
                  }
                  setIsProfileOpen(false);
                }}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-semibold transition-colors shadow-md shadow-emerald-950/40"
              >
                {t('Save Profile')}
              </button>
            </div>

          </div>
        </div>
      )}
    </header>
  );
};
