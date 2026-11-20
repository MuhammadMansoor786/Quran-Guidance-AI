export const API_BASE_URL = 'http://127.0.0.1:8000';

export const resolveApiUrl = (path: string): string =>
  new URL(path, `${API_BASE_URL}/`).toString();

export const apiFetch = (path: string, init: RequestInit = {}): Promise<Response> => {
  const headers = new Headers(init.headers);
  const token = localStorage.getItem('access_token') || localStorage.getItem('quran_auth_token');

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  return fetch(`${API_BASE_URL}${path}`, { ...init, headers });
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

export const apiPost = async <T>(path: string, body: unknown): Promise<T> => {
  const response = await apiFetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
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
