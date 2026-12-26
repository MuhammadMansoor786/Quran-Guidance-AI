export const API_BASE_URL = '';

export type ApiLanguage = 'en' | 'ur' | 'roman';

const LANGUAGE_AWARE_PATHS = new Set([
  '/chat',
  '/api/quran-opinion',
  '/api/halal-check',
  '/api/spiritual-guidance',
  '/api/check-recitation',
]);

const attachLanguageToBody = (path: string, body: unknown, language?: ApiLanguage): unknown => {
  const pathname = path.split('?')[0];
  if (!language || !LANGUAGE_AWARE_PATHS.has(pathname)) return body;
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    return { ...(body as Record<string, unknown>), language };
  }
  return body;
};

export const resolveApiUrl = (path: string): string => {
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  if (!API_BASE_URL) {
    return path.startsWith('/') ? path : `/${path}`;
  }
  return new URL(path, `${API_BASE_URL}/`).toString();
};

export const apiFetch = (
  path: string,
  init: RequestInit = {},
  language?: ApiLanguage
): Promise<Response> => {
  const headers = new Headers(init.headers);
  const token = localStorage.getItem('access_token') || localStorage.getItem('quran_auth_token');

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let body = init.body;
  if (
    language &&
    typeof body === 'string' &&
    LANGUAGE_AWARE_PATHS.has(path.split('?')[0])
  ) {
    try {
      const parsed = JSON.parse(body) as unknown;
      const merged = attachLanguageToBody(path, parsed, language);
      body = JSON.stringify(merged);
    } catch {
      // Leave non-JSON bodies unchanged
    }
  }

  return fetch(`${API_BASE_URL}${path}`, { ...init, headers, body });
};

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

const getErrorMessage = (detail: unknown): string | null => {
  if (typeof detail === 'string') return detail;
  if (!Array.isArray(detail)) return null;

  const messages = detail
    .map((item) => {
      if (typeof item !== 'object' || item === null || !('msg' in item)) return null;
      return typeof item.msg === 'string' ? item.msg : null;
    })
    .filter((message): message is string => message !== null);
  return messages.length ? messages.join(' ') : null;
};

export const apiPost = async <T>(
  path: string,
  body: unknown,
  language?: ApiLanguage
): Promise<T> => {
  const payload = attachLanguageToBody(path, body, language);
  const response = await apiFetch(
    path,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
    language
  );
  const data = await response.json().catch(() => null) as { detail?: unknown } | null;

  if (!response.ok) {
    const message = getErrorMessage(data?.detail)
      || `The request failed with status ${response.status}.`;
    throw new ApiError(message, response.status);
  }
  if (data === null) {
    throw new ApiError('The server returned an invalid response.', response.status);
  }

  return data as T;
};
