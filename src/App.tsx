import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { BlueprintView } from './components/BlueprintView';
import { Footer } from './components/Footer';
import { IdeaGeneratorView } from './components/IdeaGeneratorView';
import { LandingView } from './components/LandingView';
import { MentorChatModal } from './components/MentorChatModal';
import { MyProjectsView } from './components/MyProjectsView';
import { Navbar } from './components/Navbar';
import { StudentProfileModal } from './components/StudentProfileModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import {
  deleteProjectFromFirestore,
  getUserProjects,
  saveProjectToFirestore,
  updateProjectProgressInFirestore,
  updateProjectStatusInFirestore,
} from './services/firestoreService';
import type { AppView, ProjectIdea, ProjectStatus } from './types/project';

function ProjectMentorShell() {
  const { user, authLoading } = useAuth();
  const { showToast } = useToast();

  const [currentView, setCurrentView] = useState<AppView>('home');
  const [previousView, setPreviousView] = useState<AppView>('home');
  const [generatedIdeas, setGeneratedIdeas] = useState<ProjectIdea[]>([]);
  const [savedProjects, setSavedProjects] = useState<ProjectIdea[]>([]);
  const [projectsLoading, setProjectsLoading] = useState<boolean>(false);
  const [savingProjectId, setSavingProjectId] = useState<string | null>(null);

  const [activeProject, setActiveProject] = useState<ProjectIdea | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authReason, setAuthReason] = useState<string | undefined>(undefined);
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);
  const [mentorModalOpen, setMentorModalOpen] = useState<boolean>(false);

  const pendingActionRef = useRef<(() => void) | null>(null);

  const savedProjectIds = useMemo(
    () => new Set(savedProjects.map((p) => p.id)),
    [savedProjects]
  );

  // Fetch user's saved projects when signed in
  useEffect(() => {
    if (!user) {
      setSavedProjects([]);
      setProjectsLoading(false);
      return;
    }

    let cancelled = false;
    setProjectsLoading(true);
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

  // Redirect away from protected dashboard if user signs out
  useEffect(() => {
    if (!authLoading && !user && currentView === 'dashboard') {
      setCurrentView('home');
    }
  }, [authLoading, user, currentView]);

  const openAuthPrompt = useCallback((reason?: string, onSuccess?: () => void) => {
    setAuthReason(reason);
    pendingActionRef.current = onSuccess || null;
    setAuthModalOpen(true);
  }, []);

  const navigateTo = useCallback(
    (target: AppView) => {
      if (target === 'dashboard' && !user) {
        openAuthPrompt('Sign in to access your My Projects dashboard.', () => {
          setCurrentView('dashboard');
        });
        return;
      }
      if (target !== 'blueprint') {
        setPreviousView(target);
      }
      setCurrentView(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user, openAuthPrompt]
  );

  const navigateToLandingSection = useCallback(
    (sectionId: string) => {
      if (currentView !== 'home') {
        setCurrentView('home');
        window.setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [currentView]
  );

  const inspectProject = useCallback(
    (project: ProjectIdea) => {
      const savedMatch = savedProjects.find((p) => p.id === project.id);
      setPreviousView(currentView === 'blueprint' ? previousView : currentView);
      setActiveProject(savedMatch || project);
      setCurrentView('blueprint');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [savedProjects, currentView, previousView]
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
        currentView={currentView}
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
        savedCount={savedProjects.length}
      />

      <main className="flex-1">
        {currentView === 'home' && (
          <LandingView
            onStartGenerator={() => navigateTo('generator')}
            onInspectSampleBlueprint={inspectProject}
            onOpenDashboard={() => navigateTo('dashboard')}
          />
        )}

        {currentView === 'generator' && (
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

        {currentView === 'blueprint' && activeProject && (
          <BlueprintView
            project={activeProject}
            isSaved={savedProjectIds.has(activeProject.id)}
            isSaving={savingProjectId === activeProject.id}
            onBack={() => setCurrentView(previousView)}
            onToggleSave={handleToggleSave}
            onStatusChange={handleStatusChange}
            onProgressChange={handleProgressChange}
            onOpenMentor={() => setMentorModalOpen(true)}
          />
        )}

        {currentView === 'dashboard' && user && (
          <MyProjectsView
            projects={savedProjects}
            loading={projectsLoading}
            onOpenProject={inspectProject}
            onStatusChange={handleStatusChange}
            onDeleteProject={(id) => void handleDeleteProject(id)}
            onStartGenerator={() => navigateTo('generator')}
            onOpenProfile={() => setProfileModalOpen(true)}
          />
        )}
      </main>

      <Footer />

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

      <StudentProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />

      {activeProject && (
        <MentorChatModal
          isOpen={mentorModalOpen}
          onClose={() => setMentorModalOpen(false)}
          project={activeProject}
        />
      )}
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
