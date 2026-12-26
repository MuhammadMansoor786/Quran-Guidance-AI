import React, { useEffect, useRef, useState } from 'react';
import { useQuran } from '../context/QuranContext.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { apiFetch } from '../utils/api.ts';
import { AnswerMarkdownRenderer } from './AnswerMarkdownRenderer.tsx';
import {
  ArrowLeft,
  BookOpen,
  LoaderCircle,
  Menu,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  UserRound,
} from 'lucide-react';

interface HistoryItem {
  id: number;
  user_id: number;
  user_prompt: string;
  ai_response: string;
  timestamp: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const formatTime = (value: string | Date) => {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatHistoryDate = (value: string, t: (key: string) => string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return t('Recent');
  const today = new Date();
  const sameDay = (left: Date, right: Date) =>
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate();
  if (sameDay(date, today)) return t('Today');
  if (sameDay(date, new Date(Date.now() - 86400000))) return t('Yesterday');
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

const containsArabicScript = (value: string): boolean => /[\u0600-\u06FF]/.test(value);

const ChatResponseContent: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  const segments: Array<{ type: 'arabic' | 'text'; content: string }> = [];

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      if (segments.length > 0 && segments[segments.length - 1].type === 'text') {
        segments[segments.length - 1].content += '\n';
      }
      return;
    }

    if (containsArabicScript(trimmed)) {
      const citationMatch = trimmed.match(/^(.+?)\s*(\(Surah\s+\d+:\d+\))\s*$/);
      if (citationMatch) {
        segments.push({ type: 'arabic', content: citationMatch[1].replace(/^>\s*/, '') });
        segments.push({ type: 'text', content: citationMatch[2] });
      } else {
        segments.push({ type: 'arabic', content: trimmed.replace(/^>\s*/, '') });
      }
      return;
    }

    const previous = segments.length > 0 ? segments[segments.length - 1] : undefined;
    if (previous?.type === 'text') {
      previous.content += `\n${trimmed}`;
    } else {
      segments.push({ type: 'text', content: trimmed });
    }
  });

  return (
    <div dir="ltr" className="space-y-2">
      {segments.map((segment, index) => (
        segment.type === 'arabic' ? (
          <div
            key={index}
            dir="rtl"
            lang="ar"
            className="rounded-xl border border-amber-500/25 bg-stone-950/70 px-4 py-3 text-right font-quran text-lg sm:text-xl leading-[2.1] text-amber-100"
          >
            {segment.content}
          </div>
        ) : (
          <div key={index} dir="ltr" className="text-left">
            <AnswerMarkdownRenderer content={segment.content} />
          </div>
        )
      ))}
    </div>
  );
};

export const ModernChatDashboard: React.FC = () => {
  const { user } = useQuran();
  const { user: authUser, logout } = useAuth();
  const { t, isRTL, language } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    let isCurrent = true;
    const loadHistory = async () => {
      setHistoryLoading(true);
      setHistoryError(null);
      try {
        if (!authUser?.id) return;
        const response = await apiFetch(`/history/${authUser.id}`);
        if (response.status === 401) {
          logout('Your session expired. Please sign in again.');
          return;
        }
        if (!response.ok) {
          throw new Error(t('Unable to load your chat history.'));
        }
        const data = await response.json() as HistoryItem[];
        if (!Array.isArray(data) || data.some((item) =>
          typeof item.id !== 'number' ||
          typeof item.user_prompt !== 'string' ||
          typeof item.ai_response !== 'string' ||
          typeof item.timestamp !== 'string'
        )) {
          throw new Error(t('The server returned an invalid chat history.'));
        }
        if (isCurrent) setHistory([...data].reverse());
      } catch (error) {
        if (isCurrent) {
          setHistoryError(error instanceof Error ? error.message : t('Unable to load your chat history.'));
        }
      } finally {
        if (isCurrent) setHistoryLoading(false);
      }
    };
    void loadHistory();
    return () => {
      isCurrent = false;
    };
  }, [authUser?.id, logout]);

  const startNewChat = () => {
    setMessages([]);
    setIsSidebarOpen(false);
  };

  const openHistoryItem = (item: HistoryItem) => {
    setMessages([
      {
        id: `history-user-${item.id}`,
        role: 'user',
        content: item.user_prompt,
        timestamp: item.timestamp,
      },
      {
        id: `history-ai-${item.id}`,
        role: 'assistant',
        content: item.ai_response,
        timestamp: item.timestamp,
      },
    ]);
    setIsSidebarOpen(false);
  };

  const sendMessage = async () => {
    const prompt = input.trim();
    if (!prompt || isLoading || historyLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: prompt,
      timestamp: new Date().toISOString(),
    };
    setMessages((current) => [...current, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await apiFetch('/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, user_id: authUser?.id ?? null, language }),
      }, language);
      const data = await response.json().catch(() => null) as {
        id?: number | null;
        ai_response?: string;
        timestamp?: string;
        detail?: string;
      } | null;

      if (response.status === 401) {
        logout(t('Your session expired. Please sign in again.'));
        return;
      }

      if (!response.ok) {
        throw new Error(typeof data?.detail === 'string' ? data.detail : t('The server could not process your request.'));
      }
      if (typeof data?.ai_response !== 'string' || !data.ai_response.trim()) {
        throw new Error(t('The server returned an empty AI response. Please try again.'));
      }

      const aiMessage: ChatMessage = {
        id: data.id ? `assistant-${data.id}` : `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.ai_response,
        timestamp: data.timestamp || new Date().toISOString(),
      };
      setMessages((current) => [...current, aiMessage]);
      const historyId = data.id;
      const historyUserId = authUser?.id;
      if (typeof historyId === 'number' && typeof historyUserId === 'number') {
        setHistory((current) => [
          {
            id: historyId,
            user_id: historyUserId,
            user_prompt: prompt,
            ai_response: aiMessage.content,
            timestamp: aiMessage.timestamp,
          },
          ...current,
        ]);
      }
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: error instanceof Error ? error.message : t('Unable to connect to the Quran Guidance AI server.'),
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="relative mx-auto h-[calc(100vh-168px)] min-h-[620px] max-w-7xl overflow-hidden rounded-3xl border border-stone-800 bg-stone-950 shadow-2xl shadow-black/30">
      <div className="flex h-full">
        {isSidebarOpen && (
          <button
            type="button"
            aria-label={t('Close history panel')}
            className="absolute inset-0 z-30 bg-black/60 md:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        <aside
          className={`absolute inset-y-0 ${isRTL ? 'right-0 border-l' : 'left-0 border-r'} z-40 flex w-[280px] flex-col border-stone-800 bg-stone-900/95 backdrop-blur-xl transition-transform md:static md:w-[300px] md:translate-x-0 ${
            isSidebarOpen ? 'translate-x-0' : isRTL ? 'translate-x-full' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-stone-800 px-5 py-4">
            <div className="flex items-center gap-2 text-white">
              <BookOpen className="h-5 w-5 text-emerald-400" />
              <span className="font-bold">{t('Chat History')}</span>
            </div>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-800 hover:text-white md:hidden"
              aria-label={t('Close sidebar')}
            >
              <ArrowLeft className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
            </button>
          </div>

          <div className="p-4">
            <button
              type="button"
              onClick={startNewChat}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-950/40 transition hover:bg-emerald-500"
            >
              <Plus className="h-4 w-4" />
              {t('New conversation')}
            </button>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
            {history.length === 0 ? (
              <div className="mx-2 mt-4 rounded-2xl border border-stone-800 bg-stone-950/50 p-4 text-center">
                <MessageSquare className="mx-auto mb-2 h-5 w-5 text-stone-600" />
                <p className="text-xs leading-5 text-stone-500">
                  {historyLoading ? t('Loading chat history...') : t('Your previous conversations will appear here.')}
                </p>
                {historyError && <p className="mt-2 text-xs text-rose-300">{historyError}</p>}
              </div>
            ) : (
              history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openHistoryItem(item)}
                  className={`group w-full rounded-xl border border-transparent px-3 py-3 ${isRTL ? 'text-right' : 'text-left'} transition hover:border-stone-800 hover:bg-stone-800/70`}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                      {formatHistoryDate(item.timestamp, t)}
                    </span>
                    <span dir="ltr" className="text-[10px] text-stone-600">{formatTime(item.timestamp)}</span>
                  </div>
                  <p dir="auto" className="break-words whitespace-normal [overflow-wrap:anywhere] text-xs leading-5 text-stone-300 group-hover:text-white">
                    {item.user_prompt}
                  </p>
                </button>
              ))
            )}
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-stone-800 bg-stone-900/70 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="rounded-xl border border-stone-800 bg-stone-950 p-2 text-stone-300 hover:text-white md:hidden"
                aria-label={t('Open chat history')}
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/20 bg-gradient-to-br from-emerald-500/90 to-teal-700 text-white shadow-lg shadow-emerald-950/30">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-white sm:text-base">{t('Quran Guidance AI')}</h1>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {t('Online')}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className={`hidden ${isRTL ? 'text-left' : 'text-right'} sm:block`}>
                <p className="text-xs font-semibold text-white">{user.name}</p>
                <p dir="ltr" className="text-[10px] text-stone-500">{user.email}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-600 text-sm font-bold text-white">
                {user.name.charAt(0).toUpperCase()}
              </div>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="mx-auto flex max-w-3xl flex-col gap-5">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex items-end gap-2.5 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {message.role === 'assistant' && (
                    <div className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-950 text-emerald-400">
                      <Sparkles className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 shadow-lg sm:max-w-[72%] ${
                      message.role === 'user'
                        ? 'rounded-br-md bg-emerald-600 text-white shadow-emerald-950/20'
                        : 'rounded-bl-md border border-stone-800 bg-stone-900 text-stone-200'
                    }`}
                  >
                    {message.role === 'assistant' ? (
                      <div dir="auto" className="break-words text-sm leading-7 [&_p]:my-1">
                        <ChatResponseContent content={message.content} />
                      </div>
                    ) : (
                      <p dir="auto" className="whitespace-pre-wrap break-words text-sm leading-7">{message.content}</p>
                    )}
                    <p
                      dir="ltr"
                      className={`mt-1 text-right text-[9px] ${
                        message.role === 'user' ? 'text-emerald-100/70' : 'text-stone-600'
                      }`}
                    >
                      {formatTime(message.timestamp)}
                    </p>
                  </div>
                  {message.role === 'user' && (
                    <div className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-stone-700 bg-stone-800 text-stone-300">
                      <UserRound className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))}
              {messages.length === 0 && !isLoading && (
                <div className="rounded-2xl border border-stone-800 bg-stone-900/70 p-10 text-center">
                  <p className="text-sm font-semibold text-stone-200">{t('No chat messages yet.')}</p>
                  <p className="mt-2 text-xs text-stone-400">{t('Start a conversation by asking your first question.')}</p>
                </div>
              )}

              {isLoading && (
                <div className="flex items-end gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-950 text-emerald-400">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-stone-800 bg-stone-900 px-4 py-3 text-xs text-stone-400">
                    <LoaderCircle className="h-4 w-4 animate-spin text-emerald-400" />
                    {t('Reflecting...')}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          </div>

          <div className="shrink-0 border-t border-stone-800 bg-stone-950/95 px-4 py-3 sm:px-6">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                sendMessage();
              }}
              className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-stone-700 bg-stone-900 p-2 shadow-xl focus-within:border-emerald-500/70"
            >
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                disabled={historyLoading}
                rows={1}
                placeholder={t('Ask about the Quran, Tafseer, duas...')}
                className="max-h-32 min-h-11 flex-1 resize-none bg-transparent px-3 py-3 text-sm text-white outline-none placeholder:text-stone-600"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading || historyLoading}
                className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-lg shadow-emerald-950/40 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={t('Send message')}
              >
                {isLoading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
};
