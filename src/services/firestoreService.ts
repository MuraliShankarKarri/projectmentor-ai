import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getDb, isFirebaseConfigured, mapFirebaseError } from '../lib/firebase';
import { sanitizeProjectIdea } from './geminiClient';
import type { ChatMessage, ProjectIdea, ProjectStatus, StudentProfile } from '../types/project';

function requireFirestore() {
  const firestore = isFirebaseConfigured ? getDb() : null;
  if (!firestore) {
    throw new Error(
      'Firebase is not configured yet. Add your VITE_FIREBASE_* keys to .env to enable cloud sync.'
    );
  }
  return firestore;
}

export async function getStudentProfile(userId: string): Promise<StudentProfile | null> {
  try {
    const firestore = requireFirestore();
    const ref = doc(firestore, 'users', userId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      name: typeof data.name === 'string' ? data.name : '',
      degree: typeof data.degree === 'string' ? data.degree : 'B.Tech / B.E.',
      branch: typeof data.branch === 'string' ? data.branch : 'Computer Science & Engineering',
      skills: Array.isArray(data.skills) ? data.skills : [],
      interests: Array.isArray(data.interests) ? data.interests : [],
      preferredTechnologies: Array.isArray(data.preferredTechnologies)
        ? data.preferredTechnologies
        : [],
      experienceLevel: typeof data.experienceLevel === 'string' ? data.experienceLevel : 'Intermediate',
      availableDuration:
        typeof data.availableDuration === 'string' ? data.availableDuration : '3–4 months',
      preferredDifficulty:
        data.preferredDifficulty === 'Beginner' ||
        data.preferredDifficulty === 'Intermediate' ||
        data.preferredDifficulty === 'Advanced'
          ? data.preferredDifficulty
          : 'Intermediate',
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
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
    const firestore = requireFirestore();
    const payload: StudentProfile = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    const ref = doc(firestore, 'users', userId);
    await setDoc(ref, payload, { merge: true });
    return payload;
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

export async function getUserProjects(userId: string): Promise<ProjectIdea[]> {
  try {
    const firestore = requireFirestore();
    const projectsRef = collection(firestore, 'users', userId, 'projects');
    const q = query(projectsRef, orderBy('savedAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) =>
      sanitizeProjectIdea({ ...docSnap.data(), id: docSnap.id })
    );
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

export async function saveProjectToFirestore(
  userId: string,
  project: ProjectIdea
): Promise<ProjectIdea> {
  try {
    const firestore = requireFirestore();
    const now = new Date().toISOString();
    const normalized: ProjectIdea = {
      ...project,
      savedAt: project.savedAt || now,
      createdAt: project.createdAt || now,
    };
    const ref = doc(firestore, 'users', userId, 'projects', normalized.id);
    await setDoc(ref, normalized, { merge: true });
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
    const firestore = requireFirestore();
    const ref = doc(firestore, 'users', userId, 'projects', projectId);
    await updateDoc(ref, { status });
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
    const firestore = requireFirestore();
    const ref = doc(firestore, 'users', userId, 'projects', projectId);
    await updateDoc(ref, { completedTasks, progressPercent });
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

export async function deleteProjectFromFirestore(
  userId: string,
  projectId: string
): Promise<void> {
  try {
    const firestore = requireFirestore();
    const ref = doc(firestore, 'users', userId, 'projects', projectId);
    await deleteDoc(ref);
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
    const firestore = requireFirestore();
    const ref = doc(firestore, 'users', account.uid);
    const snap = await getDoc(ref);
    const now = new Date().toISOString();

    const identity: Record<string, unknown> = {
      uid: account.uid,
      displayName: (account.displayName || '').slice(0, 120),
      updatedAt: now,
    };
    if (account.email) identity.email = account.email;
    if (account.photoURL) identity.photoURL = account.photoURL;

    if (!snap.exists()) {
      await setDoc(ref, {
        ...identity,
        name: (account.displayName || '').slice(0, 120),
        createdAt: now,
      });
      return;
    }

    // createdAt is immutable once set, so only add it when the document predates it.
    if (!('createdAt' in snap.data())) {
      identity.createdAt = now;
    }
    await setDoc(ref, identity, { merge: true });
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
    const firestore = requireFirestore();
    const ref = doc(firestore, 'users', userId, 'chatSessions', projectId);
    const snap = await getDoc(ref);
    const now = new Date().toISOString();

    if (!snap.exists()) {
      await setDoc(ref, {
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

    const raw = snap.data().messages;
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
    const firestore = requireFirestore();
    const ref = doc(firestore, 'users', userId, 'chatSessions', projectId);
    const bounded = messages.slice(-MAX_STORED_MESSAGES).map((message) => ({
      id: message.id,
      role: message.role,
      content: message.content.slice(0, MAX_STORED_MESSAGE_CHARS),
      timestamp: message.timestamp,
    }));
    await setDoc(
      ref,
      {
        chatId: projectId,
        projectId,
        projectTitle: projectTitle.slice(0, 300),
        userId,
        messages: bounded,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}

export async function deleteChatHistory(userId: string, projectId: string): Promise<void> {
  try {
    const firestore = requireFirestore();
    const ref = doc(firestore, 'users', userId, 'chatSessions', projectId);
    await deleteDoc(ref);
  } catch (err) {
    throw new Error(mapFirebaseError(err));
  }
}
