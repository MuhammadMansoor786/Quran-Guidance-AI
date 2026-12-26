import crypto from 'crypto';
import path from 'path';
import type { Request, Response, NextFunction } from 'express';

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  profile_picture: string | null;
  is_admin: boolean;
  created_at: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  profile_picture: string | null;
  is_admin: boolean;
  created_at: string;
}

export interface ChatHistoryRecord {
  id: number;
  user_id: number;
  user_prompt: string;
  ai_response: string;
  timestamp: string;
}

export interface RecitationHistoryRecord {
  id: number;
  user_id: number;
  surah_number: number;
  surah_name: string;
  ayah_range: string;
  accuracy_score: number;
  created_at: string;
}

export interface MemorizedAyahRecord {
  id: number;
  user_id: number;
  surah_number: number;
  ayah_number: number;
  review_count: number;
  date_memorized: string;
}

export interface UserActivityRecord {
  id: number;
  user_id: number;
  activity_type: 'zakat' | 'ushr' | 'inheritance' | 'halal_check' | string;
  query: string | null;
  result: string | null;
  timestamp: string;
}

export interface UploadedFile {
  filename: string;
  contentType: string;
  data: Buffer;
}

export interface AuthenticatedRequest extends Request {
  currentUser?: UserRecord;
}

// Ephemeral in-memory store (replaces local MySQL backend inside AI Studio)
export const users = new Map<number, UserRecord>();
export const usersByEmail = new Map<string, number>();
export const chatHistory: ChatHistoryRecord[] = [];
export const recitationHistory: RecitationHistoryRecord[] = [];
export const duaFavorites = new Map<number, Set<string>>();
export const memorizedAyahs = new Map<number, Map<string, MemorizedAyahRecord>>();
export const userActivities: UserActivityRecord[] = [];
export const uploadedProfiles = new Map<string, UploadedFile>();

let nextUserId = 1;
let nextChatId = 1;
let nextRecitationId = 1;
let nextMemorizedId = 1;
let nextActivityId = 1;

export const getNextUserId = () => nextUserId++;
export const getNextChatId = () => nextChatId++;
export const getNextRecitationId = () => nextRecitationId++;
export const getNextMemorizedId = () => nextMemorizedId++;
export const getNextActivityId = () => nextActivityId++;

// JWT Secret (reads from env or generates a strong random secret per process start)
const JWT_SECRET = process.env.JWT_SECRET_KEY || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(input: string): string {
  let base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4 !== 0) {
    base64 += '=';
  }
  return Buffer.from(base64, 'base64').toString('utf8');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(plainPassword: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derivedBuf = crypto.scryptSync(plainPassword, salt, 64);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
  } catch {
    return false;
  }
}

export function createAccessToken(user: UserRecord): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: String(user.id),
      email: user.email,
      iat: now,
      exp: now + TOKEN_TTL_SECONDS,
    })
  );
  const signingInput = `${header}.${payload}`;
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(signingInput).digest()
  );
  return `${signingInput}.${signature}`;
}

export function verifyAccessToken(token: string): { sub: string; email?: string; exp?: number } | null {
  const segments = token.split('.');
  if (segments.length !== 3) return null;
  const [header, payload, signature] = segments;
  if (!header || !payload || !signature) return null;

  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest()
  );
  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(payload)) as {
      sub?: string;
      email?: string;
      exp?: number;
    };
    if (!parsed.sub || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed as { sub: string; email?: string; exp: number };
  } catch {
    return null;
  }
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    profile_picture: user.profile_picture,
    is_admin: user.is_admin,
    created_at: user.created_at,
  };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ detail: 'Invalid or expired authentication token.' });
    return;
  }

  const decoded = verifyAccessToken(match[1].trim());
  if (!decoded) {
    res.status(401).json({ detail: 'Invalid or expired authentication token.' });
    return;
  }

  const userId = Number(decoded.sub);
  if (!Number.isInteger(userId) || userId < 1) {
    res.status(401).json({ detail: 'Invalid or expired authentication token.' });
    return;
  }

  const user = users.get(userId);
  if (!user) {
    res.status(401).json({ detail: 'The account for this authentication token no longer exists.' });
    return;
  }

  req.currentUser = user;
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.currentUser?.is_admin) {
      res.status(403).json({ detail: 'Administrator access is required.' });
      return;
    }
    next();
  });
}

export function recordUserActivity(
  userId: number,
  activityType: UserActivityRecord['activity_type'],
  query: string | null = null,
  result: string | null = null
): void {
  userActivities.push({
    id: getNextActivityId(),
    user_id: userId,
    activity_type: activityType,
    query,
    result,
    timestamp: new Date().toISOString(),
  });
}

export function saveUploadedProfile(file: UploadedFile): string {
  const ext = path.extname(file.filename || '').toLowerCase() || '.jpg';
  const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'].includes(ext) ? ext : '.jpg';
  const storedName = `${crypto.randomUUID()}${safeExt}`;
  uploadedProfiles.set(storedName, {
    filename: storedName,
    contentType: file.contentType || 'image/jpeg',
    data: file.data,
  });
  return `/static/profiles/${storedName}`;
}

export interface ParsedMultipart {
  fields: Record<string, string>;
  files: Record<string, UploadedFile>;
}

const MAX_MULTIPART_BYTES = 15 * 1024 * 1024; // 15MB

export async function parseMultipartFormData(req: Request): Promise<ParsedMultipart> {
  const contentType = req.headers['content-type'] || '';
  const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
  if (!boundaryMatch) {
    throw new Error('Missing multipart boundary.');
  }
  const boundary = boundaryMatch[1] || boundaryMatch[2];
  const boundaryBuffer = Buffer.from(`--${boundary}`);

  const chunks: Buffer[] = [];
  let totalBytes = 0;
  await new Promise<void>((resolve, reject) => {
    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_MULTIPART_BYTES) {
        reject(new Error('Upload exceeds maximum allowed size.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve());
    req.on('error', reject);
  });

  const body = Buffer.concat(chunks);
  const fields: Record<string, string> = {};
  const files: Record<string, UploadedFile> = {};

  let start = body.indexOf(boundaryBuffer);
  while (start !== -1) {
    start += boundaryBuffer.length;
    if (body[start] === 45 && body[start + 1] === 45) break; // closing '--'
    if (body[start] === 13 && body[start + 1] === 10) start += 2; // CRLF

    const nextBoundary = body.indexOf(boundaryBuffer, start);
    if (nextBoundary === -1) break;

    let part = body.subarray(start, nextBoundary);
    if (part.length >= 2 && part[part.length - 2] === 13 && part[part.length - 1] === 10) {
      part = part.subarray(0, part.length - 2);
    }

    const headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));
    if (headerEnd === -1) {
      start = nextBoundary;
      continue;
    }

    const headerText = part.subarray(0, headerEnd).toString('utf8');
    const content = part.subarray(headerEnd + 4);

    const nameMatch = headerText.match(/name="([^"]+)"/i);
    if (!nameMatch) {
      start = nextBoundary;
      continue;
    }
    const fieldName = nameMatch[1];
    const filenameMatch = headerText.match(/filename="([^"]*)"/i);

    if (filenameMatch) {
      const filename = filenameMatch[1];
      if (filename && content.length > 0) {
        const partTypeMatch = headerText.match(/content-type:\s*([^\r\n]+)/i);
        files[fieldName] = {
          filename,
          contentType: partTypeMatch ? partTypeMatch[1].trim() : 'application/octet-stream',
          data: Buffer.from(content),
        };
      }
    } else {
      fields[fieldName] = content.toString('utf8');
    }

    start = nextBoundary;
  }

  return { fields, files };
}

export function deleteUserData(userId: number): boolean {
  const existing = users.get(userId);
  if (!existing) return false;

  users.delete(userId);
  usersByEmail.delete(existing.email);
  duaFavorites.delete(userId);
  memorizedAyahs.delete(userId);

  for (let i = chatHistory.length - 1; i >= 0; i--) {
    if (chatHistory[i].user_id === userId) chatHistory.splice(i, 1);
  }
  for (let i = recitationHistory.length - 1; i >= 0; i--) {
    if (recitationHistory[i].user_id === userId) recitationHistory.splice(i, 1);
  }
  for (let i = userActivities.length - 1; i >= 0; i--) {
    if (userActivities[i].user_id === userId) userActivities.splice(i, 1);
  }
  return true;
}
