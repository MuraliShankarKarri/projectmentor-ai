import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Footer } from './components/Footer';
import { LandingView } from './components/LandingView';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { SAMPLE_VISION_PULSE_BLUEPRINT } from './data/sampleBlueprint';
import {
  deleteProjectFromFirestore,
  getUserProjects,
  saveProjectToFirestore,
  updateProjectProgressInFirestore,
  updateProjectStatusInFirestore,
} from './services/firestoreService';
import type { AppView, ProjectIdea, ProjectStatus } from './types/project';

const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const BlueprintView = lazy(() =>
  import('./components/BlueprintView').then((m) => ({ default: m.BlueprintView }))
);
const IdeaGeneratorView = lazy(() =>
  import('./components/IdeaGeneratorView').then((m) => ({ default: m.IdeaGeneratorView }))
);
const MentorChatModal = lazy(() =>
  import('./components/MentorChatModal').then((m) => ({ default: m.MentorChatModal }))
);
const MyProjectsView = lazy(() =>
  import('./components/MyProjectsView').then((m) => ({ default: m.MyProjectsView }))
);
const StudentProfileModal = lazy(() =>
  import('./components/StudentProfileModal').then((m) => ({ default: m.StudentProfileModal }))
);

const SESSION_ACTIVE_PROJECT_KEY = 'pm_active_project';
const SESSION_GENERATED_IDEAS_KEY = 'pm_generated_ideas';

function pathToView(pathname: string): AppView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/generator') return 'generator';
  if (clean === '/dashboard') return 'dashboard';
  if (clean === '/blueprint') return 'blueprint';
  return 'home';
}

function viewToPath(view: AppView): string {
  switch (view) {
    case 'generator':
      return '/generator';
    case 'dashboard':
      return '/dashboard';
    case 'blueprint':
      return '/blueprint';
    default:
      return '/';
  }
}

function readSessionJson<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function ViewFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8" aria-busy="true">
      <div className="animate-pulse space-y-4 rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-8">
        <div className="h-5 w-40 rounded bg-[#EFEEE8]" />
        <div className="h-8 w-2/3 rounded bg-[#EFEEE8]" />
        <div className="h-4 w-full rounded bg-[#EFEEE8]" />
      </div>
    </div>
  );
}

function ProjectMentorShell() {
  const { user, authLoading, studentProfile } = useAuth();
  const { showToast } = useToast();

  const initialView = useMemo(() => {
    const fromUrl = pathToView(window.location.pathname);
    return fromUrl;
  }, []);

  const [currentView, setCurrentView] = useState<AppView>(initialView);
  const [previousView, setPreviousView] = useState<AppView>('home');
  const [generatedIdeas, setGeneratedIdeas] = useState<ProjectIdea[]>(
    () => readSessionJson<ProjectIdea[]>(SESSION_GENERATED_IDEAS_KEY) || []
  );
  const [savedProjects, setSavedProjects] = useState<ProjectIdea[]>([]);
  const [projectsLoading, setProjectsLoading] = useState<boolean>(false);
  const [savingProjectId, setSavingProjectId] = useState<string | null>(null);

  const [activeProject, setActiveProject] = useState<ProjectIdea | null>(() => {
    const stored = readSessionJson<ProjectIdea>(SESSION_ACTIVE_PROJECT_KEY);
    if (stored) return stored;
    return initialView === 'blueprint' ? SAMPLE_VISION_PULSE_BLUEPRINT : null;
  });
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authReason, setAuthReason] = useState<string | undefined>(undefined);
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);
  const [mentorModalOpen, setMentorModalOpen] = useState<boolean>(false);

  const pendingActionRef = useRef<(() => void) | null>(null);
  const lastUserUidRef = useRef<string | null>(null);

  const savedProjectIds = useMemo(
    () => new Set(savedProjects.map((p) => p.id)),
    [savedProjects]
  );

  // Persist transient workspace views across page refreshes
  useEffect(() => {
    try {
      window.sessionStorage.setItem(SESSION_GENERATED_IDEAS_KEY, JSON.stringify(generatedIdeas));
    } catch {
      // Ignore storage quota errors
    }
  }, [generatedIdeas]);

  useEffect(() => {
    try {
      if (activeProject) {
        window.sessionStorage.setItem(SESSION_ACTIVE_PROJECT_KEY, JSON.stringify(activeProject));
      } else {
        window.sessionStorage.removeItem(SESSION_ACTIVE_PROJECT_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [activeProject]);

  // Browser back/forward button synchronization
  useEffect(() => {
    const handlePopState = () => {
      const target = pathToView(window.location.pathname);
      if (target === 'dashboard' && !user) {
        setCurrentView('home');
        return;
      }
      if (target === 'blueprint' && !activeProject) {
        setActiveProject(SAMPLE_VISION_PULSE_BLUEPRINT);
      }
      setCurrentView(target);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [user, activeProject]);

  const syncHistory = useCallback((view: AppView) => {
    const targetPath = viewToPath(view);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ view }, '', targetPath);
    }
  }, []);

  // Session isolation on account switch or sign-out (clears transient state cleanly)
  useEffect(() => {
    const currentUid = user?.uid ?? null;
    if (lastUserUidRef.current !== null && lastUserUidRef.current !== currentUid) {
      try {
        window.sessionStorage.removeItem(SESSION_GENERATED_IDEAS_KEY);
        window.sessionStorage.removeItem(SESSION_ACTIVE_PROJECT_KEY);
      } catch {
        // Ignore
      }
      if (currentUid) {
        queueMicrotask(() => {
          setProjectsLoading(true);
          setGeneratedIdeas([]);
          setActiveProject(null);
        });
      } else {
        queueMicrotask(() => {
          setSavedProjects([]);
          setProjectsLoading(false);
          setGeneratedIdeas([]);
          setActiveProject(null);
          setMentorModalOpen(false);
          setProfileModalOpen(false);
        });
      }
    } else if (lastUserUidRef.current === null && currentUid) {
      queueMicrotask(() => {
        setProjectsLoading(true);
      });
    }
    lastUserUidRef.current = currentUid;
  }, [user]);

  // Fetch user's saved projects when signed in
  useEffect(() => {
    if (!user) {
      return;
    }

    let cancelled = false;
    getUserProjects(user.uid)
      .then((list) => {
        if (!cancelled) setSavedProjects(list);
      })
      .catch((err) => {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Unable to load saved projects.';
          showToast('error', 'Failed to load My Projects', msg);
        }
      })
      .finally(() => {
        if (!cancelled) setProjectsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, showToast]);

  const openAuthPrompt = useCallback((reason?: string, onSuccess?: () => void) => {
    setAuthReason(reason);
    pendingActionRef.current = onSuccess || null;
    setAuthModalOpen(true);
  }, []);

  const effectiveView: AppView =
    !authLoading && !user && currentView === 'dashboard' ? 'home' : currentView;
  const effectiveSavedProjects = useMemo(() => (user ? savedProjects : []), [user, savedProjects]);

  const navigateTo = useCallback(
    (target: AppView) => {
      if (target === 'dashboard' && !user) {
        openAuthPrompt('Sign in to access your My Projects dashboard.', () => {
          setCurrentView('dashboard');
          syncHistory('dashboard');
        });
        return;
      }
      if (target !== 'blueprint') {
        setPreviousView(target);
      }
      setCurrentView(target);
      syncHistory(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user, openAuthPrompt, syncHistory]
  );

  const navigateToLandingSection = useCallback(
    (sectionId: string) => {
      if (currentView !== 'home') {
        setCurrentView('home');
        syncHistory('home');
        window.setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [currentView, syncHistory]
  );

  const inspectProject = useCallback(
    (project: ProjectIdea) => {
      const savedMatch = savedProjects.find((p) => p.id === project.id);
      setPreviousView(currentView === 'blueprint' ? previousView : currentView);
      setActiveProject(savedMatch || project);
      setCurrentView('blueprint');
      syncHistory('blueprint');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [savedProjects, currentView, previousView, syncHistory]
  );

  const persistSaveToggle = useCallback(
    async (project: ProjectIdea, uid: string) => {
      setSavingProjectId(project.id);
      const alreadySaved = savedProjectIds.has(project.id);
      try {
        if (alreadySaved) {
          await deleteProjectFromFirestore(uid, project.id);
          setSavedProjects((prev) => prev.filter((p) => p.id !== project.id));
          showToast('info', 'Removed from My Projects', project.title);
        } else {
          const saved = await saveProjectToFirestore(uid, project);
          setSavedProjects((prev) => [saved, ...prev.filter((p) => p.id !== saved.id)]);
          setActiveProject((curr) => (curr?.id === saved.id ? saved : curr));
          showToast('success', 'Project saved to Firestore', saved.title);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to update saved project.';
        showToast('error', 'Save failed', msg);
      } finally {
        setSavingProjectId(null);
      }
    },
    [savedProjectIds, showToast]
  );

  const handleToggleSave = useCallback(
    (project: ProjectIdea) => {
      if (!user) {
        openAuthPrompt('Sign in to bookmark and sync capstone blueprints to Firestore.');
        return;
      }
      void persistSaveToggle(project, user.uid);
    },
    [user, openAuthPrompt, persistSaveToggle]
  );

  const handleStatusChange = useCallback(
    (projectId: string, status: ProjectStatus) => {
      setActiveProject((curr) => (curr && curr.id === projectId ? { ...curr, status } : curr));
      setGeneratedIdeas((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, status } : p))
      );
      setSavedProjects((prev) =>
        prev.map((p) => (p.id === projectId ? { ...p, status } : p))
      );

      if (user && savedProjectIds.has(projectId)) {
        updateProjectStatusInFirestore(user.uid, projectId, status)
          .then(() => {
            showToast('success', 'Status updated', `Lifecycle stage set to ${status}.`);
          })
          .catch((err) => {
            const msg = err instanceof Error ? err.message : 'Failed to update status.';
            showToast('error', 'Status sync failed', msg);
          });
      } else {
        showToast('info', 'Status updated locally', `Stage set to ${status}. Save project to persist.`);
      }
    },
    [user, savedProjectIds, showToast]
  );

  const handleProgressChange = useCallback(
    (projectId: string, completedTasks: string[], progressPercent: number) => {
      setActiveProject((curr) =>
        curr && curr.id === projectId ? { ...curr, completedTasks, progressPercent } : curr
      );
      setGeneratedIdeas((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, completedTasks, progressPercent } : p
        )
      );
      setSavedProjects((prev) =>
        prev.map((p) =>
          p.id === projectId ? { ...p, completedTasks, progressPercent } : p
        )
      );

      if (user && savedProjectIds.has(projectId)) {
        void updateProjectProgressInFirestore(
          user.uid,
          projectId,
          completedTasks,
          progressPercent
        ).catch((err) => {
          const msg = err instanceof Error ? err.message : 'Failed to sync checklist.';
          showToast('error', 'Progress sync failed', msg);
        });
      }
    },
    [user, savedProjectIds, showToast]
  );

  const handleDeleteProject = useCallback(
    async (projectId: string) => {
      if (!user) return;
      try {
        await deleteProjectFromFirestore(user.uid, projectId);
        setSavedProjects((prev) => prev.filter((p) => p.id !== projectId));
        showToast('info', 'Project deleted', 'Removed from your Firestore workspace.');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to delete project.';
        showToast('error', 'Delete failed', msg);
      }
    },
    [user, showToast]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F6F1] text-[#1B1E4A]">
      <Navbar
        currentView={effectiveView}
        onNavigate={navigateTo}
        onNavigateSection={navigateToLandingSection}
        onOpenAuth={(reason) => openAuthPrompt(reason)}
        onOpenProfile={() => {
          if (!user) {
            openAuthPrompt('Sign in to customize your Student Academic Profile.');
          } else {
            setProfileModalOpen(true);
          }
        }}
        savedCount={effectiveSavedProjects.length}
      />

      <main className="flex-1">
        <Suspense fallback={<ViewFallback />}>
          {effectiveView === 'home' && (
            <LandingView
              onStartGenerator={() => navigateTo('generator')}
              onInspectSampleBlueprint={inspectProject}
              onOpenDashboard={() => navigateTo('dashboard')}
            />
          )}

          {effectiveView === 'generator' && (
            <IdeaGeneratorView
              generatedIdeas={generatedIdeas}
              setGeneratedIdeas={setGeneratedIdeas}
              savedProjectIds={savedProjectIds}
              savingProjectId={savingProjectId}
              onToggleSave={handleToggleSave}
              onInspectProject={inspectProject}
              onOpenAuth={(reason) => openAuthPrompt(reason)}
              onOpenProfile={() => setProfileModalOpen(true)}
            />
          )}

          {effectiveView === 'blueprint' && activeProject && (
            <BlueprintView
              project={activeProject}
              isSaved={savedProjectIds.has(activeProject.id)}
              isSaving={savingProjectId === activeProject.id}
              onBack={() => navigateTo(previousView)}
              onToggleSave={handleToggleSave}
              onStatusChange={handleStatusChange}
              onProgressChange={handleProgressChange}
              onOpenMentor={() => setMentorModalOpen(true)}
            />
          )}

          {effectiveView === 'dashboard' && user && (
            <MyProjectsView
              projects={effectiveSavedProjects}
              loading={projectsLoading}
              onOpenProject={inspectProject}
              onStatusChange={handleStatusChange}
              onDeleteProject={(id) => void handleDeleteProject(id)}
              onStartGenerator={() => navigateTo('generator')}
              onOpenProfile={() => setProfileModalOpen(true)}
            />
          )}
        </Suspense>
      </main>

      <Footer />

      <Suspense fallback={null}>
        {authModalOpen && (
          <AuthModal
            isOpen={authModalOpen}
            reason={authReason}
            onClose={() => {
              setAuthModalOpen(false);
              pendingActionRef.current = null;
            }}
            onSuccess={() => {
              const action = pendingActionRef.current;
              pendingActionRef.current = null;
              action?.();
            }}
          />
        )}

        {profileModalOpen && (
          <StudentProfileModal
            key={studentProfile?.updatedAt || 'profile-new'}
            isOpen={profileModalOpen}
            onClose={() => setProfileModalOpen(false)}
          />
        )}

        {activeProject && mentorModalOpen && (
          <MentorChatModal
            key={activeProject.id}
            isOpen={mentorModalOpen}
            onClose={() => setMentorModalOpen(false)}
            project={activeProject}
          />
        )}
      </Suspense>
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <ProjectMentorShell />
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
