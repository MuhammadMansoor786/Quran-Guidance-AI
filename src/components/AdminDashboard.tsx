import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  Clock3,
  LoaderCircle,
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserRoundCheck,
  UserRoundX,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { apiFetch } from '../utils/api.ts';
import { AnswerMarkdownRenderer } from './AnswerMarkdownRenderer.tsx';

interface AdminStats {
  total_users: number;
  total_admins: number;
  total_clients: number;
  total_ai_queries: number;
  total_recitation_logs: number;
  total_calculator_usage: number;
  zakat_calculations: number;
  ushr_calculations: number;
  inheritance_calculations: number;
}

interface AdminUser {
  id: number;
  name: string;
  email: string;
  is_admin: boolean;
  created_at: string;
}

interface AdminChatLog {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  user_prompt: string;
  ai_response: string;
  timestamp: string;
}

interface AdminHalalSearch {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  query: string;
  result: string;
  timestamp: string;
}

type DashboardSection = 'users' | 'chats' | 'halal';
type RoleFilter = 'all' | 'clients' | 'admins';

const readJson = async <T,>(response: Response, translate: (key: string) => string): Promise<T> => {
  const payload = await response.json().catch(() => null) as { detail?: unknown } | T | null;
  if (!response.ok) {
    const detail = payload && typeof payload === 'object' && 'detail' in payload
      ? payload.detail
      : null;
    const message = typeof detail === 'string'
      ? detail
      : `${translate('The request failed with status')} ${response.status}.`;
    throw new Error(message);
  }
  if (payload === null) {
    throw new Error(translate('The server returned an invalid response.'));
  }
  return payload as T;
};

const formatDate = (value: string, translate: (key: string) => string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? translate('Unknown date')
    : date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
};

export const AdminDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const { t, isRTL } = useLanguage();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [chats, setChats] = useState<AdminChatLog[]>([]);
  const [halalSearches, setHalalSearches] = useState<AdminHalalSearch[]>([]);
  const [section, setSection] = useState<DashboardSection>('users');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setLoadError(null);
    try {
      const responses = await Promise.all([
        apiFetch('/api/admin/stats'),
        apiFetch('/api/admin/users'),
        apiFetch('/api/admin/chats?limit=100'),
        apiFetch('/api/admin/halal-searches?limit=100'),
      ]);

      if (responses.some((response) => response.status === 401)) {
        logout(t('Your session expired. Please sign in again.'));
        return;
      }
      if (responses.some((response) => response.status === 403)) {
        logout(t('Administrator access is no longer available. Please sign in again.'));
        return;
      }

      const [nextStats, nextUsers, nextChats, nextHalalSearches] = await Promise.all([
        readJson<AdminStats>(responses[0], t),
        readJson<AdminUser[]>(responses[1], t),
        readJson<AdminChatLog[]>(responses[2], t),
        readJson<AdminHalalSearch[]>(responses[3], t),
      ]);
      if (!Array.isArray(nextUsers) || !Array.isArray(nextChats) || !Array.isArray(nextHalalSearches)) {
        throw new Error(t('The server returned invalid administrator table data.'));
      }
      setStats(nextStats);
      setUsers(nextUsers);
      setChats(nextChats);
      setHalalSearches(nextHalalSearches);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('Unable to load admin dashboard.'));
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    if (user?.is_admin) void loadDashboard();
  }, [loadDashboard, user?.is_admin]);

  const visibleUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return users.filter((item) =>
      (roleFilter === 'all' || (roleFilter === 'admins' ? item.is_admin : !item.is_admin)) &&
      (
        !normalizedSearch ||
        item.name.toLowerCase().includes(normalizedSearch) ||
        item.email.toLowerCase().includes(normalizedSearch) ||
        String(item.id).includes(normalizedSearch)
      )
    );
  }, [roleFilter, search, users]);

  const updateRole = async (target: AdminUser) => {
    setBusyUserId(target.id);
    setActionError(null);
    try {
      const response = await apiFetch(`/api/admin/users/${target.id}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_admin: !target.is_admin }),
      });
      if (response.status === 401) {
        logout(t('Your session expired. Please sign in again.'));
        return;
      }
      if (response.status === 403) {
        logout(t('Administrator access is no longer available. Please sign in again.'));
        return;
      }
      const updatedUser = await readJson<AdminUser>(response, t);
      setUsers((current) => current.map((item) => item.id === updatedUser.id ? updatedUser : item));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t('Unable to update this user role.'));
    } finally {
      setBusyUserId(null);
    }
  };

  const deleteUser = async (target: AdminUser) => {
    if (!window.confirm(`${t('Delete')} ${t("account")} ${target.name}? ${t('This also deletes their chat, recitation, and activity history.')}`)) {
      return;
    }
    setBusyUserId(target.id);
    setActionError(null);
    try {
      const response = await apiFetch(`/api/admin/users/${target.id}`, { method: 'DELETE' });
      if (response.status === 401) {
        logout(t('Your session expired. Please sign in again.'));
        return;
      }
      if (response.status === 403) {
        logout(t('Administrator access is no longer available. Please sign in again.'));
        return;
      }
      await readJson<{ message: string }>(response, t);
      setUsers((current) => current.filter((item) => item.id !== target.id));
      await loadDashboard(false);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t('Unable to delete this user.'));
    } finally {
      setBusyUserId(null);
    }
  };

  if (!user?.is_admin) return null;

  const summaryCards = [
    { label: t('Total Users'), value: stats?.total_users, icon: Users, detail: t('Registered accounts') },
    { label: t('Admins'), value: stats?.total_admins, icon: ShieldCheck, detail: t('Administrator accounts') },
    { label: t('Clients'), value: stats?.total_clients, icon: UserRoundCheck, detail: t('Regular user accounts') },
    { label: t('Total AI Queries'), value: stats?.total_ai_queries, icon: MessageSquareText, detail: t('Saved chat conversations') },
    { label: t('Total Recitation Logs'), value: stats?.total_recitation_logs, icon: Activity, detail: t('Saved evaluation records') },
    { label: t('Calculator Usage'), value: stats?.total_calculator_usage, icon: Calculator, detail: t('All platform calculations') },
    { label: t('Zakat / Ushr'), value: (stats?.zakat_calculations ?? 0) + (stats?.ushr_calculations ?? 0), icon: Calculator, detail: t('Zakat and Ushr calculations') },
    { label: t('Inheritance'), value: stats?.inheritance_calculations, icon: Calculator, detail: t('Wirasat calculations') },
  ];

  return (
    <section dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-emerald-400" />
            <h1 className="text-2xl font-bold text-white">{t('Admin Management Console')}</h1>
          </div>
          <p className="mt-1 text-sm text-stone-400">{t('Review platform usage, manage accounts, and inspect recent AI and Halal/Haram activity.')}</p>
        </div>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-800 bg-emerald-950/60 px-4 py-2 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-900/70 disabled:opacity-50"
        >
          {isLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          {t('Refresh')}
        </button>
      </div>

      {loadError && (
        <div role="alert" className="rounded-xl border border-rose-800/70 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          {loadError}
        </div>
      )}
      {actionError && (
        <div role="alert" className="rounded-xl border border-rose-800/70 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          {actionError}
        </div>
      )}

      <div>
        <h2 className="mb-3 text-lg font-semibold text-white">{t('System Overview')}</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map(({ label, value, icon: Icon, detail }) => (
          <article key={label} className="rounded-2xl border border-emerald-900/60 bg-gradient-to-br from-stone-900 to-emerald-950/40 p-5 shadow-lg shadow-black/20">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-stone-400">{label}</p>
                <p className="mt-2 text-3xl font-bold text-white">
                  {isLoading && value === undefined ? '—' : (value ?? 0).toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-stone-500">{detail}</p>
              </div>
              <span className="rounded-xl border border-emerald-800/70 bg-emerald-900/30 p-3 text-emerald-300">
                <Icon className="h-5 w-5" />
              </span>
            </div>
          </article>
        ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-stone-800 bg-stone-900/80 shadow-xl shadow-black/20">
        <div className="flex flex-col gap-3 border-b border-stone-800 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2" role="tablist" aria-label={t('Admin dashboard sections')}>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'users'}
              onClick={() => setSection('users')}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${section === 'users' ? 'bg-emerald-600 text-white' : 'text-stone-400 hover:bg-stone-800 hover:text-white'}`}
            >
              {t('User Management')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'chats'}
              onClick={() => setSection('chats')}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${section === 'chats' ? 'bg-emerald-600 text-white' : 'text-stone-400 hover:bg-stone-800 hover:text-white'}`}
            >
              {t('Recent AI Chat Logs')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'halal'}
              onClick={() => setSection('halal')}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${section === 'halal' ? 'bg-emerald-600 text-white' : 'text-stone-400 hover:bg-stone-800 hover:text-white'}`}
            >
              {t('Halal / Haram Searches')}
            </button>
          </div>
          {section === 'users' && (
            <label className="relative block w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t('Search name, email, or ID')}
                dir="ltr"
                className="w-full rounded-xl border border-stone-700 bg-stone-950 py-2.5 pl-9 pr-3 text-sm text-white outline-none transition placeholder:text-stone-500 focus:border-emerald-600"
              />
            </label>
          )}
          {section === 'users' && (
            <select
              aria-label={t('Filter users by role')}
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value as RoleFilter)}
              className="rounded-xl border border-stone-700 bg-stone-950 px-3 py-2.5 text-sm text-stone-200 outline-none focus:border-emerald-600"
            >
              <option value="all">{t('All roles')}</option>
              <option value="clients">{t('Clients')}</option>
              <option value="admins">{t('Admins')}</option>
            </select>
          )}
        </div>

        {section === 'users' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-stone-950/70 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">{t('User')}</th>
                  <th className="px-5 py-3 font-semibold">{t('Joined')}</th>
                  <th className="px-5 py-3 font-semibold">{t('Role')}</th>
                  <th className="px-5 py-3 text-right font-semibold">{t('Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/80">
                {visibleUsers.map((item) => {
                  const isSelf = item.id === user.id;
                  const isBusy = busyUserId === item.id;
                  return (
                    <tr key={item.id} className="transition hover:bg-stone-800/30">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-stone-100">{item.name}</p>
                        <p className="mt-0.5 text-xs text-stone-500">{item.email} · #{item.id}</p>
                      </td>
                      <td className="px-5 py-4 text-stone-400">{formatDate(item.created_at, t)}</td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${item.is_admin ? 'border-emerald-700/70 bg-emerald-950/60 text-emerald-300' : 'border-stone-700 bg-stone-800 text-stone-300'}`}>
                          {item.is_admin ? t('Admin') : t('Client')}
                        </span>
                        {isSelf && <span className="ml-2 text-[11px] text-stone-500">{t('You')}</span>}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => void updateRole(item)}
                            disabled={isBusy || (isSelf && item.is_admin)}
                            title={isSelf ? t('You cannot remove your own administrator role') : undefined}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-800/80 bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-900/60 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {isBusy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : item.is_admin ? <UserRoundX className="h-3.5 w-3.5" /> : <UserRoundCheck className="h-3.5 w-3.5" />}
                            {item.is_admin ? t('Demote') : t('Promote')}
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteUser(item)}
                            disabled={isBusy || isSelf}
                            title={isSelf ? t('You cannot delete your own account') : undefined}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-900/70 bg-rose-950/30 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-900/50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {t('Delete')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!isLoading && visibleUsers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-sm text-stone-500">
                      {t('No users match the selected filters.')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : section === 'chats' ? (
          <div className="divide-y divide-stone-800/80">
            {chats.map((chat) => (
              <article key={chat.id} className="space-y-4 p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="font-semibold text-stone-100">{chat.user_name}</p>
                    <p className="text-xs text-stone-500">{chat.user_email}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                    <Clock3 className="h-3.5 w-3.5" />
                    {formatDate(chat.timestamp, t)}
                  </span>
                </div>
                <div className="grid gap-3 lg:grid-cols-2">
                  <div className="rounded-xl border border-stone-800 bg-stone-950/70 p-4">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-emerald-400">{t('User prompt')}</p>
                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-stone-200">{chat.user_prompt}</p>
                  </div>
                  <div className="rounded-xl border border-emerald-900/50 bg-emerald-950/20 p-4">
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-emerald-400">{t('AI response')}</p>
                    <div className="max-h-80 overflow-y-auto break-words text-sm leading-relaxed text-stone-300">
                      <AnswerMarkdownRenderer content={chat.ai_response} />
                    </div>
                  </div>
                </div>
              </article>
            ))}
            {!isLoading && chats.length === 0 && (
              <div className="px-5 py-12 text-center text-sm text-stone-500">{t('No saved chat logs yet.')}</div>
            )}
          </div>
        ) : (
          <div className="divide-y divide-stone-800/80">
            {halalSearches.map((item) => (
              <article key={item.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-semibold text-stone-100">{item.user_name}</p>
                  <p className="text-xs text-stone-500">{item.user_email}</p>
                  <p className="mt-3 break-words text-sm text-stone-200">{item.query}</p>
                  <span className="mt-2 inline-flex rounded-full border border-emerald-800/70 bg-emerald-950/40 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                    {item.result}
                  </span>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-stone-500">
                  <Clock3 className="h-3.5 w-3.5" />
                  {formatDate(item.timestamp, t)}
                </span>
              </article>
            ))}
            {!isLoading && halalSearches.length === 0 && (
              <div className="px-5 py-12 text-center text-sm text-stone-500">{t('No saved halal searches yet.')}</div>
            )}
          </div>
        )}
      </div>
      <p className="text-xs text-stone-500">
        {t('Recitation totals count evaluations saved to the backend. Existing browser-only history is not included.')}
      </p>
    </section>
  );
};
