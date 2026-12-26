import React, { useEffect, useMemo, useState } from 'react';
import { useQuran } from '../context/QuranContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { apiFetch } from '../utils/api.ts';
import { Activity, BookOpen, Clock, Flame, Target } from 'lucide-react';

interface SavedRecitation {
  id: number;
  surah_number: number;
  surah_name: string;
  ayah_range: string;
  accuracy_score: number;
  created_at: string;
}

const currentStreak = (records: SavedRecitation[]): number => {
  const activeDates = new Set(
    records
      .map((record) => record.created_at.slice(0, 10))
      .filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date))
  );
  const today = new Date();
  let day = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (!activeDates.has(new Date(day).toISOString().slice(0, 10))) {
    day -= 86400000;
  }

  let streak = 0;
  while (activeDates.has(new Date(day).toISOString().slice(0, 10))) {
    streak += 1;
    day -= 86400000;
  }
  return streak;
};

export const Phase5UserDashboard: React.FC = () => {
  const {
    user,
    memorizedAyahs,
    memorizedAyahsLoading,
    memorizedAyahsError,
    startRecitationTarget,
    setActiveTab,
  } = useQuran();
  const { user: authUser, logout } = useAuth();
  const { t, isRTL } = useLanguage();
  const [activeTab, setActiveDashboardTab] = useState<'overview' | 'revision' | 'history'>('overview');
  const [savedRecitations, setSavedRecitations] = useState<SavedRecitation[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    const loadSavedHistory = async () => {
      setHistoryLoading(true);
      setHistoryError(null);
      try {
        const response = await apiFetch('/api/recitation-history');
        if (response.status === 401) {
          logout('Your session expired. Please sign in again.');
          return;
        }
        if (!response.ok) {
          throw new Error(`Unable to load saved recitation history (status ${response.status}).`);
        }
        const records = await response.json() as SavedRecitation[];
        if (!Array.isArray(records) || records.some((record) =>
          typeof record.id !== 'number' ||
          typeof record.surah_name !== 'string' ||
          typeof record.ayah_range !== 'string' ||
          typeof record.accuracy_score !== 'number' ||
          typeof record.created_at !== 'string'
        )) {
          throw new Error('The server returned an invalid recitation history.');
        }
        if (isCurrent) setSavedRecitations(records);
      } catch (error) {
        if (isCurrent) {
          setHistoryError(error instanceof Error ? error.message : 'Unable to load saved recitation history.');
        }
      } finally {
        if (isCurrent) setHistoryLoading(false);
      }
    };
    if (authUser) void loadSavedHistory();
    return () => {
      isCurrent = false;
    };
  }, [authUser?.id, logout]);

  const memorizedEntries = useMemo(() => Object.entries(memorizedAyahs), [memorizedAyahs]);
  const averageAccuracy = savedRecitations.length
    ? Math.round(savedRecitations.reduce((sum, record) => sum + record.accuracy_score, 0) / savedRecitations.length)
    : 0;
  const streakDays = currentStreak(savedRecitations);
  const displayName = authUser?.name || user.name;

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">{t('My Progress & Saved History')}</h1>
        <p className="mt-1 text-sm text-stone-400">{t('Your saved memorization and recitation records.')}</p>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/70 via-stone-900 to-teal-950/70 p-6 shadow-xl sm:p-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-center space-x-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-emerald-400/40 bg-gradient-to-br from-emerald-500 to-teal-700 text-2xl font-black text-white shadow-lg shadow-emerald-950/60">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">{displayName}</h2>
              <p className="mt-1 text-xs text-stone-400">{authUser?.email || user.email}</p>
            </div>
          </div>
          <div className="grid w-full grid-cols-2 gap-3 md:w-auto">
            <div className="min-w-[120px] rounded-xl border border-stone-800 bg-stone-950/80 p-3.5 text-center">
              <div className="flex items-center justify-center gap-1 text-amber-400">
                <Flame className="h-4 w-4 fill-amber-400" />
                <span className="text-xl font-black">{historyLoading || historyError ? '—' : streakDays}</span>
              </div>
              <span className="mt-0.5 block text-[11px] text-stone-400">{t('Day Streak')}</span>
            </div>
            <div className="min-w-[120px] rounded-xl border border-stone-800 bg-stone-950/80 p-3.5 text-center">
              <div className="text-xl font-black text-emerald-400">
                {historyLoading || historyError || savedRecitations.length === 0 ? '—' : `${averageAccuracy}%`}
              </div>
              <span className="mt-0.5 block text-[11px] text-stone-400">{t('Average Accuracy')}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center space-x-2 border-b border-stone-800 pb-2">
        {([
          ['overview', t('Progress & Memorization')],
          ['revision', t('Revision Guidance')],
          ['history', `${t('Recitation History')} (${historyLoading || historyError ? '—' : savedRecitations.length})`],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveDashboardTab(id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
              activeTab === id
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/40'
                : 'border border-stone-800 bg-stone-900 text-stone-400 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-3 rounded-2xl border border-stone-800 bg-stone-900 p-5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-400">
                <span>{t('Memorized Ayat')}</span>
                <Target className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="text-3xl font-extrabold text-white">{memorizedAyahsLoading ? '—' : memorizedEntries.length}</div>
              {memorizedAyahsError && <p role="alert" className="text-xs text-rose-300">{memorizedAyahsError}</p>}
              {!memorizedAyahsLoading && !memorizedAyahsError && memorizedEntries.length === 0 && (
                <p className="text-xs text-stone-400">{t('No memorized ayahs saved yet.')}</p>
              )}
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-stone-950">
                <div
                  className="h-2.5 rounded-full bg-emerald-500"
                  style={{ width: `${Math.min(100, (memorizedEntries.length / 6236) * 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-stone-500">{t('of 6,236 Quranic ayahs')}</p>
            </div>

            <div className="space-y-3 rounded-2xl border border-stone-800 bg-stone-900 p-5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-400">
                <span>{t('Saved Recitations')}</span>
                <Activity className="h-4 w-4 text-amber-400" />
              </div>
              <div className="text-3xl font-extrabold text-white">{historyLoading ? '—' : savedRecitations.length}</div>
              {historyError && <p role="alert" className="text-xs text-rose-300">{historyError}</p>}
              {!historyLoading && !historyError && savedRecitations.length === 0 && (
                <p className="text-xs text-stone-400">{t('No saved recitation checks yet.')}</p>
              )}
              <button
                type="button"
                onClick={() => setActiveDashboardTab('history')}
                className="w-full rounded-lg border border-stone-700 bg-stone-800 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700"
              >
                {t('View Saved History')}
              </button>
            </div>

            <div className="space-y-3 rounded-2xl border border-stone-800 bg-stone-900 p-5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-stone-400">
                <span>{t('Average Recitation Score')}</span>
                <Clock className="h-4 w-4 text-sky-400" />
              </div>
              <div className="text-3xl font-extrabold text-emerald-400">
                {historyLoading || historyError || savedRecitations.length === 0 ? '—' : `${averageAccuracy}%`}
              </div>
              {!historyLoading && !historyError && savedRecitations.length === 0 && (
                <p className="text-xs text-stone-400">{t('No saved recitation checks yet.')}</p>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('recite')}
                className="w-full rounded-lg bg-emerald-600/20 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-600/30"
              >
                {t('Start New Practice Session')}
              </button>
            </div>
          </div>

          <section className="space-y-4 rounded-2xl border border-stone-800 bg-stone-900 p-6 shadow-xl">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-white">
                <BookOpen className="h-4 w-4 text-emerald-400" />
                Memorized Verses ({memorizedEntries.length})
              </h3>
              <p className="mt-1 text-xs text-stone-400">Your saved ayahs are loaded from your account.</p>
            </div>
            {memorizedAyahsError ? (
              <p role="alert" className="text-sm text-rose-300">{memorizedAyahsError}</p>
            ) : memorizedAyahsLoading ? (
              <p className="text-sm text-stone-400">{t('Loading memorized ayahs...')}</p>
            ) : memorizedEntries.length === 0 ? (
              <p className="rounded-xl border border-stone-800 bg-stone-950/60 p-8 text-center text-sm text-stone-400">
                {t('No memorized ayahs saved yet.')}
              </p>
            ) : (
              <div className="grid max-h-60 grid-cols-2 gap-2.5 overflow-y-auto p-1 sm:grid-cols-4 md:grid-cols-6">
                {memorizedEntries.map(([key, record]) => (
                  <div key={key} className="space-y-1 rounded-xl border border-stone-800 bg-stone-950 p-3 text-center">
                    <div className="text-sm font-bold text-white">Surah {record.surahNumber}</div>
                    <div className="text-xs text-emerald-400">Ayah {record.ayahNumber}</div>
                    <button
                      type="button"
                      onClick={() => startRecitationTarget(record.surahNumber, record.ayahNumber, record.ayahNumber)}
                      className="mt-1 w-full rounded bg-stone-900 py-1 text-[10px] text-stone-300 transition hover:bg-emerald-600 hover:text-white"
                    >
                      Test Recitation
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === 'revision' && (
        <section className="rounded-2xl border border-stone-800 bg-stone-900 p-12 text-center">
          <p className="text-sm font-semibold text-stone-200">{t('No revision schedule saved yet.')}</p>
          <p className="mt-2 text-xs text-stone-400">{t('Revision progress will appear here after it is saved to your account.')}</p>
        </section>
      )}

      {activeTab === 'history' && (
        <section className="space-y-4 rounded-2xl border border-stone-800 bg-stone-900 p-5">
          <h3 className="text-sm font-bold text-white">Saved to your account</h3>
          {historyError && <p role="alert" className="text-sm text-rose-300">{historyError}</p>}
          {historyLoading ? (
            <p className="py-8 text-center text-sm text-stone-400">{t('Loading recitation history...')}</p>
          ) : !historyError && savedRecitations.length === 0 ? (
            <p className="py-8 text-center text-sm text-stone-400">{t('No saved recitation checks yet.')}</p>
          ) : (
            <div className="divide-y divide-stone-800">
              {savedRecitations.map((record) => (
                <div key={record.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-stone-200">{record.surah_name} · Ayat {record.ayah_range}</p>
                  <div className="flex items-center gap-3 text-xs text-stone-400">
                    <span className="font-semibold text-emerald-300">{Math.round(record.accuracy_score)}% accuracy</span>
                    <span>{new Date(record.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
