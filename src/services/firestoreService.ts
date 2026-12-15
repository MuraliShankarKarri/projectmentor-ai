import { auth, isFirebaseConfigured, mapFirebaseError } from '../lib/firebase';
import { sanitizeProjectIdea } from './geminiClient';
import type { ChatMessage, ProjectIdea, ProjectStatus, StudentProfile } from '../types/project';

/**
 * Firestore access over its REST API with the signed-in user's own ID token.
 *
 * The Firebase JS SDK client in this app was sending every Firestore request
 * without an Authorization header, so all reads and writes were rejected with
 * "permission-denied". Calling the REST API directly with
 * auth.currentUser.getIdToken() removes that dependency: the token is always the
 * one Firebase Auth holds for the signed-in user, and the security rules see a
 * normal authenticated request.
 */

const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined;

function documentsUrl(): string {
  if (!isFirebaseConfigured || !projectId) {
    throw new Error(
      'Firebase is not configured yet. Add your VITE_FIREBASE_* keys to .env to enable cloud sync.'
    );
  }
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
}

async function authHeaders(forceRefresh: boolean): Promise<Record<string, string>> {
  const user = auth?.currentUser;
  if (!user) {
    throw new Error('Please sign in again to sync with Firestore.');
  }
  const token = await user.getIdToken(forceRefresh);
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
}

function describeStatus(status: number, body: string): string {
  if (status === 401 || status === 403) {
    return 'Permission denied by Firestore security rules. Please ensure you are signed in.';
  }
  if (status === 429) {
    return 'Too many Firestore requests. Please wait a moment and try again.';
  }
  if (status >= 500) {
    return 'Cloud Firestore is temporarily unavailable. Please try again shortly.';
  }
  const detail = body.replace(/\s+/g, ' ').slice(0, 200);
  return detail || `Firestore request failed with status ${status}.`;
}

type FirestoreValue =
  | { nullValue: null }
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { timestampValue: string }
  | { arrayValue: { values: FirestoreValue[] } }
  | { mapValue: { fields: Record<string, FirestoreValue> } };

function encodeValue(value: unknown): FirestoreValue {
  if (value === null || value === undefined) return { nullValue: null };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.filter((item) => item !== undefined).map(encodeValue) } };
  }
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (typeof value === 'object') {
    const fields: Record<string, FirestoreValue> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (nested === undefined) continue;
      fields[key] = encodeValue(nested);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

function encodeFields(data: Record<string, unknown>): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined) continue;
    fields[key] = encodeValue(value);
  }
  return fields;
}

function decodeValue(value: FirestoreValue): unknown {
  if ('nullValue' in value) return null;
  if ('stringValue' in value) return value.stringValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('timestampValue' in value) return value.timestampValue;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(decodeValue);
  if ('mapValue' in value) return decodeFields(value.mapValue.fields || {});
  return null;
}

function decodeFields(fields: Record<string, FirestoreValue>): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    data[key] = decodeValue(value);
  }
  return data;
}

type RestDocument = { name?: string; fields?: Record<string, FirestoreValue> };

function documentId(doc: RestDocument): string {
  const name = doc.name || '';
  return name.slice(name.lastIndexOf('/') + 1);
}

function maskQuery(fieldPaths: string[]): string {
  return fieldPaths
    .map((path) => `updateMask.fieldPaths=${encodeURIComponent(path)}`)
    .join('&');
}

async function send(
  path: string,
  init: { method: string; body?: string } & Record<string, unknown>
): Promise<Response> {
  const url = documentsUrl() + path;
  let response = await fetch(url, { ...init, headers: await authHeaders(false) });

  if (response.status === 401) {
    // The token can be revoked or expired; refresh once and retry.
    response = await fetch(url, { ...init, headers: await authHeaders(true) });
  }

  if (!response.ok && response.status !== 404) {
    throw new Error(describeStatus(response.status, await response.text()));
  }
  return response;
}

async function getDocument(path: string): Promise<Record<string, unknown> | null> {
  const response = await send(path, { method: 'GET' });
  if (response.status === 404) return null;
  const document = (await response.json()) as RestDocument;
  return decodeFields(document.fields || {});
}

async function patchDocument(
  path: string,
  data: Record<string, unknown>
): Promise<void> {
  const fieldPaths = Object.keys(data).filter((key) => data[key] !== undefined);
  const query = fieldPaths.length > 0 ? `?${maskQuery(fieldPaths)}` : '';
  await send(`${path}${query}`, {
    method: 'PATCH',
    body: JSON.stringify({ fields: encodeFields(data) }),
  });
}

async function deleteDocument(path: string): Promise<void> {
  await send(path, { method: 'DELETE' });
}

async function listDocuments(path: string): Promise<RestDocument[]> {
  const response = await send(`${path}?pageSize=300`, { method: 'GET' });
  if (response.status === 404) return [];
  const payload = (await response.json()) as { documents?: RestDocument[] };
  return payload.documents || [];
}

function toText(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function toStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

export async function getStudentProfile(userId: string): Promise<StudentProfile | null> {
  try {
    const data = await getDocument(`/users/${userId}`);
    if (!data) return null;
    return {
      name: toText(data.name, ''),
      degree: toText(data.degree, 'B.Tech / B.E.'),
      branch: toText(data.branch, 'Computer Science & Engineering'),
      skills: toStringList(data.skills),
      interests: toStringList(data.interests),
      preferredTechnologies: toStringList(data.preferredTechnologies),
      experienceLevel: toText(data.experienceLevel, ''),
      availableDuration: toText(data.availableDuration, ''),
      preferredDifficulty: toText(
        data.preferredDifficulty,
        'Balanced'
      ) as StudentProfile['preferredDifficulty'],
      updatedAt: toText(data.updatedAt, ''),
    };
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

export async function saveStudentProfile(
  userId: string,
  profile: StudentProfile
): Promise<StudentProfile> {
  try {
    const payload: StudentProfile = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    await patchDocument(`/users/${userId}`, { ...payload });
    return payload;
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

export async function getUserProjects(userId: string): Promise<ProjectIdea[]> {
  try {
    const documents = await listDocuments(`/users/${userId}/projects`);
    const projects = documents.map((document) =>
      sanitizeProjectIdea({ ...decodeFields(document.fields || {}), id: documentId(document) })
    );
    return projects.sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''));
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

export async function saveProjectToFirestore(
  userId: string,
  project: ProjectIdea
): Promise<ProjectIdea> {
  try {
    const now = new Date().toISOString();
    const normalized: ProjectIdea = {
      ...project,
      savedAt: project.savedAt || now,
      createdAt: project.createdAt || now,
    };
    await patchDocument(`/users/${userId}/projects/${normalized.id}`, { ...normalized });
    return normalized;
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

export async function updateProjectStatusInFirestore(
  userId: string,
  projectId: string,
  status: ProjectStatus
): Promise<void> {
  try {
    await patchDocument(`/users/${userId}/projects/${projectId}`, { status });
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

export async function updateProjectProgressInFirestore(
  userId: string,
  projectId: string,
  completedTasks: string[],
  progressPercent: number
): Promise<void> {
  try {
    await patchDocument(`/users/${userId}/projects/${projectId}`, {
      completedTasks,
      progressPercent,
    });
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

export async function deleteProjectFromFirestore(
  userId: string,
  projectId: string
): Promise<void> {
  try {
    await deleteDocument(`/users/${userId}/projects/${projectId}`);
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

/**
 * Keeps the users/{uid} document in step with the Firebase Auth account.
 *
 * The profile fields are written by saveStudentProfile; this adds the identity
 * fields the brief asks for (uid, email, displayName, photoURL, createdAt) and
 * creates the document for accounts that have none yet, which is the normal case
 * for Google sign-in.
 */
export async function ensureUserDocument(account: {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}): Promise<void> {
  try {
    const existing = await getDocument(`/users/${account.uid}`);
    const now = new Date().toISOString();

    const identity: Record<string, unknown> = {
      uid: account.uid,
      displayName: (account.displayName || '').slice(0, 120),
      updatedAt: now,
    };
    if (account.email) identity.email = account.email;
    if (account.photoURL) identity.photoURL = account.photoURL;

    if (!existing) {
      await patchDocument(`/users/${account.uid}`, {
        ...identity,
        name: (account.displayName || '').slice(0, 120),
        createdAt: now,
      });
      return;
    }

    // createdAt is immutable once set, so only add it when the document predates it.
    if (!('createdAt' in existing)) {
      identity.createdAt = now;
    }
    await patchDocument(`/users/${account.uid}`, identity);
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

const MAX_STORED_MESSAGES = 200;
const MAX_STORED_MESSAGE_CHARS = 8000;

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== 'object') return false;
  const message = value as Record<string, unknown>;
  return (
    typeof message.id === 'string' &&
    (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string' &&
    typeof message.timestamp === 'string'
  );
}

/**
 * Loads the saved mentor conversation for one project from Firestore.
 * Creates the empty document on first open so createdAt has a single origin.
 */
export async function loadChatHistory(
  userId: string,
  projectId: string,
  projectTitle: string
): Promise<ChatMessage[]> {
  try {
    const existing = await getDocument(`/users/${userId}/chatSessions/${projectId}`);
    const now = new Date().toISOString();

    if (!existing) {
      await patchDocument(`/users/${userId}/chatSessions/${projectId}`, {
        chatId: projectId,
        projectId,
        projectTitle: projectTitle.slice(0, 300),
        userId,
        messages: [],
        createdAt: now,
        updatedAt: now,
      });
      return [];
    }

    const raw = existing.messages;
    return Array.isArray(raw) ? raw.filter(isChatMessage) : [];
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

/** Persists the mentor conversation for one project. Document id is the project id. */
export async function saveChatHistory(
  userId: string,
  projectId: string,
  projectTitle: string,
  messages: ChatMessage[]
): Promise<void> {
  try {
    const bounded = messages.slice(-MAX_STORED_MESSAGES).map((message) => ({
      id: message.id,
      role: message.role,
      content: message.content.slice(0, MAX_STORED_MESSAGE_CHARS),
      timestamp: message.timestamp,
    }));
    await patchDocument(`/users/${userId}/chatSessions/${projectId}`, {
      chatId: projectId,
      projectId,
      projectTitle: projectTitle.slice(0, 300),
      userId,
      messages: bounded,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

export async function deleteChatHistory(userId: string, projectId: string): Promise<void> {
  try {
    await deleteDocument(`/users/${userId}/chatSessions/${projectId}`);
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
                        }
