import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured, mapFirebaseError } from '../lib/firebase';
import {
  ensureUserDocument,
  getStudentProfile,
  saveStudentProfile,
} from '../services/firestoreService';
import type { StudentProfile } from '../types/project';

interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  studentProfile: StudentProfile | null;
  profileLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  saveProfile: (profile: StudentProfile) => Promise<StudentProfile>;
  refreshProfile: () => Promise<StudentProfile | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(Boolean(isFirebaseConfigured));
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState<boolean>(false);

  const loadProfileForUser = useCallback(async (uid: string): Promise<StudentProfile | null> => {
    setProfileLoading(true);
    try {
      const profile = await getStudentProfile(uid);
      setStudentProfile(profile);
      return profile;
    } catch {
      setStudentProfile(null);
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
      if (firebaseUser) {
        void (async () => {
          try {
            await ensureUserDocument({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName,
              photoURL: firebaseUser.photoURL,
            });
          } catch {
            // Identity sync is best-effort; the profile read below still runs.
          }
          await loadProfileForUser(firebaseUser.uid);
        })();
      } else {
        setStudentProfile(null);
      }
    });

    return () => unsubscribe();
  }, [loadProfileForUser]);

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase is not configured. Add VITE_FIREBASE_* keys to .env to enable Sign In.'
      );
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase is not configured. Add VITE_FIREBASE_* keys to .env to enable Sign In.'
      );
    }
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  }, []);

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase is not configured. Add VITE_FIREBASE_* keys to .env to enable Sign Up.'
      );
    }
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      try {
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim() });
        }
        const starterProfile: StudentProfile = {
          name: name.trim(),
          degree: 'B.Tech / B.E.',
          branch: 'Computer Science & Engineering',
          skills: [],
          interests: [],
          preferredTechnologies: [],
          experienceLevel: 'Intermediate',
          availableDuration: '3–4 months',
          preferredDifficulty: 'Intermediate',
          updatedAt: new Date().toISOString(),
        };
        const saved = await saveStudentProfile(cred.user.uid, starterProfile);
        setStudentProfile(saved);
      } catch {
        // The account exists at this point; profile setup is optional and can be retried
        // from the Student Academic Profile modal.
      }
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase is not configured. Add VITE_FIREBASE_* keys to .env to enable password reset.'
      );
    }
    const address = email.trim();
    if (!address) {
      throw new Error('Enter the email address you signed up with, then request the reset link.');
    }
    try {
      await sendPasswordResetEmail(auth, address);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === 'auth/user-not-found') {
        throw new Error('No account uses that email address. Check the spelling or sign up.');
      }
      if (code === 'auth/invalid-email') {
        throw new Error('Please enter a valid email address.');
      }
      if (code === 'auth/too-many-requests') {
        throw new Error('Too many reset requests. Please wait a few minutes and try again.');
      }
      throw new Error(mapFirebaseError(err));
    }
  }, []);

  const logout = useCallback(async () => {
    if (!auth) return;
    await signOut(auth);
    setStudentProfile(null);
  }, []);

  const saveProfile = useCallback(
    async (profile: StudentProfile) => {
      if (!user) {
        throw new Error('You must be signed in to save your academic profile.');
      }
      const saved = await saveStudentProfile(user.uid, profile);
      setStudentProfile(saved);
      return saved;
    },
    [user]
  );

  const refreshProfile = useCallback(async () => {
    if (!user) return null;
    return loadProfileForUser(user.uid);
  }, [user, loadProfileForUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        studentProfile,
        profileLoading,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        logout,
        saveProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
