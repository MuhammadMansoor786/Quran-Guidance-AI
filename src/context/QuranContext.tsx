import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.tsx';
import { apiFetch } from '../utils/api.ts';
import { UserProfile, MemorizedAyahRecord } from '../types.ts';
import { AUTHENTIC_RECITERS, Reciter } from '../data/quranAyatData.ts';

interface QuranContextType {
  user: UserProfile;
  updateUser: (updates: Partial<UserProfile>) => void;
  memorizedAyahs: Record<string, MemorizedAyahRecord>;
  memorizedAyahsLoading: boolean;
  memorizedAyahsError: string | null;
  toggleMemorizedAyah: (surahNumber: number, ayahNumber: number) => Promise<void>;
  isAyahMemorized: (surahNumber: number, ayahNumber: number) => boolean;
  favoriteDuas: string[];
  favoritesLoading: boolean;
  favoritesError: string | null;
  toggleFavoriteDua: (duaId: string) => Promise<void>;
  isDuaFavorite: (duaId: string) => boolean;
  selectedReciter: Reciter;
  setSelectedReciter: (reciter: Reciter) => void;
  activeTab: 'recite' | 'listen' | 'stats' | 'duas' | 'zakat' | 'halal' | 'guidance' | 'inheritance' | 'dashboard' | 'progress' | 'opinion' | 'admin';
  setActiveTab: (tab: 'recite' | 'listen' | 'stats' | 'duas' | 'zakat' | 'halal' | 'guidance' | 'inheritance' | 'dashboard' | 'progress' | 'opinion' | 'admin') => void;
  clientPreviewMode: boolean;
  setClientPreviewMode: (enabled: boolean) => void;
  startRecitationTarget: (surahNum: number, fromAyah?: number, toAyah?: number) => void;
  recitationTarget: { surahNum: number; fromAyah: number; toAyah: number } | null;
}

const DEFAULT_USER: UserProfile = {
  name: '',
  email: '',
  level: 'Beginner',
  dailyGoalAyat: 3,
  preferredReciterId: 'alafasy',
  targetSurahNumber: 1,
};

const readError = async (response: Response, fallback: string): Promise<string> => {
  const data = await response.json().catch(() => null) as { detail?: unknown } | null;
  return typeof data?.detail === 'string'
    ? data.detail
    : `${fallback} (status ${response.status}).`;
};

const QuranContext = createContext<QuranContextType | undefined>(undefined);

export const QuranProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user: authUser, logout } = useAuth();
  const userStorageKey = `quran_user_${authUser?.id ?? 'guest'}`;
  const [activeTab, setActiveTab] = useState<QuranContextType['activeTab']>('recite');
  const [clientPreviewMode, setClientPreviewMode] = useState(false);

  const [user, setUser] = useState<UserProfile>(() => {
    const profile = { ...DEFAULT_USER, name: authUser?.name ?? '', email: authUser?.email ?? '' };
    try {
      const saved = localStorage.getItem(userStorageKey);
      if (!saved) return profile;
      const parsed = JSON.parse(saved) as Partial<UserProfile>;
      return {
        ...profile,
        level: parsed.level === 'Intermediate' || parsed.level === 'Advanced / Hafiz' ? parsed.level : 'Beginner',
        dailyGoalAyat: typeof parsed.dailyGoalAyat === 'number' ? parsed.dailyGoalAyat : profile.dailyGoalAyat,
        preferredReciterId: typeof parsed.preferredReciterId === 'string'
          ? parsed.preferredReciterId
          : profile.preferredReciterId,
        targetSurahNumber: typeof parsed.targetSurahNumber === 'number'
          ? parsed.targetSurahNumber
          : profile.targetSurahNumber,
      };
    } catch {
      return profile;
    }
  });

  const [memorizedAyahs, setMemorizedAyahs] = useState<Record<string, MemorizedAyahRecord>>({});
  const [memorizedAyahsLoading, setMemorizedAyahsLoading] = useState(true);
  const [memorizedAyahsError, setMemorizedAyahsError] = useState<string | null>(null);
  const [favoriteDuas, setFavoriteDuas] = useState<string[]>([]);
  const [favoritesLoading, setFavoritesLoading] = useState(true);
  const [favoritesError, setFavoritesError] = useState<string | null>(null);
  const [selectedReciter, setSelectedReciter] = useState<Reciter>(() =>
    AUTHENTIC_RECITERS.find((reciter) => reciter.id === DEFAULT_USER.preferredReciterId) || AUTHENTIC_RECITERS[0]
  );
  const [recitationTarget, setRecitationTarget] = useState<{
    surahNum: number;
    fromAyah: number;
    toAyah: number;
  } | null>(null);

  useEffect(() => {
    setUser((current) => ({
      ...current,
      name: authUser?.name ?? '',
      email: authUser?.email ?? '',
    }));
  }, [authUser?.email, authUser?.name]);

  useEffect(() => {
    try {
      localStorage.setItem(userStorageKey, JSON.stringify(user));
    } catch (error) {
      console.warn('Failed to save learner preferences.', error);
    }
  }, [user, userStorageKey]);

  useEffect(() => {
    let isCurrent = true;
    const loadPersonalData = async () => {
      setMemorizedAyahsLoading(true);
      setFavoritesLoading(true);
      setMemorizedAyahsError(null);
      setFavoritesError(null);
      try {
        const [memorizedResponse, favoritesResponse] = await Promise.all([
          apiFetch('/api/memorized-ayahs'),
          apiFetch('/api/favorites/duas'),
        ]);
        if (memorizedResponse.status === 401 || favoritesResponse.status === 401) {
          logout('Your session expired. Please sign in again.');
          return;
        }
        if (!memorizedResponse.ok) {
          throw new Error(await readError(memorizedResponse, 'Unable to load memorized ayahs'));
        }
        if (!favoritesResponse.ok) {
          throw new Error(await readError(favoritesResponse, 'Unable to load favorite duas'));
        }

        const [memorizedData, favoritesData] = await Promise.all([
          memorizedResponse.json() as Promise<unknown>,
          favoritesResponse.json() as Promise<unknown>,
        ]);
        if (!Array.isArray(memorizedData) || !Array.isArray(favoritesData)) {
          throw new Error('The server returned invalid learner data.');
        }

        const memorizedRecords: Record<string, MemorizedAyahRecord> = {};
        for (const item of memorizedData) {
          if (
            typeof item?.surah_number !== 'number' ||
            typeof item?.ayah_number !== 'number' ||
            typeof item?.review_count !== 'number' ||
            typeof item?.date_memorized !== 'string'
          ) {
            throw new Error('The server returned an invalid memorized ayah.');
          }
          memorizedRecords[`${item.surah_number}:${item.ayah_number}`] = {
            surahNumber: item.surah_number,
            ayahNumber: item.ayah_number,
            reviewCount: item.review_count,
            dateMemorized: item.date_memorized,
          };
        }
        const favoriteIds = favoritesData.map((item) => item?.dua_id);
        if (favoriteIds.some((id) => typeof id !== 'string')) {
          throw new Error('The server returned an invalid favorites list.');
        }
        if (isCurrent) {
          setMemorizedAyahs(memorizedRecords);
          setFavoriteDuas(favoriteIds);
        }
      } catch (error) {
        if (isCurrent) {
          const message = error instanceof Error ? error.message : 'Unable to load your saved data.';
          setMemorizedAyahsError(message);
          setFavoritesError(message);
        }
      } finally {
        if (isCurrent) {
          setMemorizedAyahsLoading(false);
          setFavoritesLoading(false);
        }
      }
    };
    if (authUser) void loadPersonalData();
    return () => {
      isCurrent = false;
    };
  }, [authUser?.id, logout]);

  useEffect(() => {
    const reciter = AUTHENTIC_RECITERS.find((item) => item.id === user.preferredReciterId);
    if (reciter) setSelectedReciter(reciter);
  }, [user.preferredReciterId]);

  const updateUser = (updates: Partial<UserProfile>) => {
    setUser((current) => ({ ...current, ...updates }));
  };

  const toggleMemorizedAyah = async (surahNumber: number, ayahNumber: number) => {
    setMemorizedAyahsError(null);
    const key = `${surahNumber}:${ayahNumber}`;
    const isSaved = Boolean(memorizedAyahs[key]);
    try {
      const response = await apiFetch(`/api/memorized-ayahs/${surahNumber}/${ayahNumber}`, {
        method: isSaved ? 'DELETE' : 'PUT',
      });
      if (response.status === 401) {
        logout('Your session expired. Please sign in again.');
        return;
      }
      if (!response.ok) {
        throw new Error(await readError(response, 'Unable to update memorized ayahs'));
      }
      if (isSaved) {
        setMemorizedAyahs((current) => {
          const next = { ...current };
          delete next[key];
          return next;
        });
      } else {
        const record = await response.json() as {
          review_count: number;
          date_memorized: string;
        };
        setMemorizedAyahs((current) => ({
          ...current,
          [key]: {
            surahNumber,
            ayahNumber,
            reviewCount: record.review_count,
            dateMemorized: record.date_memorized,
          },
        }));
      }
    } catch (error) {
      setMemorizedAyahsError(error instanceof Error ? error.message : 'Unable to update memorized ayahs.');
    }
  };

  const isAyahMemorized = (surahNumber: number, ayahNumber: number): boolean =>
    Boolean(memorizedAyahs[`${surahNumber}:${ayahNumber}`]);

  const toggleFavoriteDua = async (duaId: string) => {
    setFavoritesError(null);
    const isSaved = favoriteDuas.includes(duaId);
    try {
      const response = await apiFetch(
        `/api/favorites/duas/${encodeURIComponent(duaId)}`,
        { method: isSaved ? 'DELETE' : 'PUT' }
      );
      if (response.status === 401) {
        logout('Your session expired. Please sign in again.');
        return;
      }
      if (!response.ok) {
        throw new Error(await readError(response, 'Unable to update favorite duas'));
      }
      setFavoriteDuas((current) =>
        isSaved ? current.filter((id) => id !== duaId) : current.includes(duaId) ? current : [...current, duaId]
      );
    } catch (error) {
      setFavoritesError(error instanceof Error ? error.message : 'Unable to update favorite duas.');
    }
  };

  const isDuaFavorite = (duaId: string): boolean => favoriteDuas.includes(duaId);

  const startRecitationTarget = (surahNum: number, fromAyah = 1, toAyah = 7) => {
    setRecitationTarget({ surahNum, fromAyah, toAyah });
    setActiveTab('recite');
  };

  const value = useMemo<QuranContextType>(() => ({
    user,
    updateUser,
    memorizedAyahs,
    memorizedAyahsLoading,
    memorizedAyahsError,
    toggleMemorizedAyah,
    isAyahMemorized,
    favoriteDuas,
    favoritesLoading,
    favoritesError,
    toggleFavoriteDua,
    isDuaFavorite,
    selectedReciter,
    setSelectedReciter,
    activeTab,
    setActiveTab,
    clientPreviewMode,
    setClientPreviewMode,
    startRecitationTarget,
    recitationTarget,
  }), [
    user,
    memorizedAyahs,
    memorizedAyahsLoading,
    memorizedAyahsError,
    favoriteDuas,
    favoritesLoading,
    favoritesError,
    selectedReciter,
    activeTab,
    clientPreviewMode,
    recitationTarget,
  ]);

  return <QuranContext.Provider value={value}>{children}</QuranContext.Provider>;
};

export const useQuran = (): QuranContextType => {
  const context = useContext(QuranContext);
  if (!context) {
    throw new Error('useQuran must be used within a QuranProvider');
  }
  return context;
};
