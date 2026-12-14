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
import { db, isFirebaseConfigured, mapFirebaseError } from '../lib/firebase';
import { sanitizeProjectIdea } from './geminiClient';
import type { ProjectIdea, ProjectStatus, StudentProfile } from '../types/project';

function requireFirestore() {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      'Firebase is not configured yet. Add your VITE_FIREBASE_* keys to .env to enable cloud sync.'
    );
  }
  return db;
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
