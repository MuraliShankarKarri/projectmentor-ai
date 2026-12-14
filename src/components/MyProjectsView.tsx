import { useMemo, useState } from 'react';
import {
  Activity,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  ListChecks,
  Play,
  Plus,
  Search,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { ProjectIdea, ProjectStatus } from '../types/project';

interface MyProjectsViewProps {
  projects: ProjectIdea[];
  loading: boolean;
  onOpenProject: (project: ProjectIdea) => void;
  onStatusChange: (projectId: string, status: ProjectStatus) => void;
  onDeleteProject: (projectId: string) => void;
  onStartGenerator: () => void;
  onOpenProfile?: () => void;
}

type StatusFilter = 'All' | ProjectStatus;
type DashboardSection = 'projects' | 'milestones' | 'activity';

const STATUS_FILTERS: StatusFilter[] = [
  'All',
  'Idea',
  'Planning',
  'Development',
  'Testing',
  'Completed',
];

const PROJECT_STATUSES: ProjectStatus[] = [
  'Idea',
  'Planning',
  'Development',
  'Testing',
  'Completed',
];

export function MyProjectsView({
  projects,
  loading,
  onOpenProject,
  onStatusChange,
  onDeleteProject,
  onStartGenerator,
  onOpenProfile,
}: MyProjectsViewProps) {
  const { user, studentProfile } = useAuth();
  const [activeSection, setActiveSection] = useState<DashboardSection>('projects');
  const [activeStatus, setActiveStatus] = useState<StatusFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const countsByStatus = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      All: projects.length,
      Idea: 0,
      Planning: 0,
      Development: 0,
      Testing: 0,
      Completed: 0,
    };
    projects.forEach((p) => {
      if (counts[p.status] !== undefined) {
        counts[p.status] += 1;
      }
    });
    return counts;
  }, [projects]);

  const overviewStats = useMemo(() => {
    const total = projects.length;
    const inExecution = projects.filter(
      (p) => p.status === 'Development' || p.status === 'Testing'
    ).length;
    const completed = projects.filter((p) => p.status === 'Completed').length;
    const avgProgress =
      total > 0
        ? Math.round(projects.reduce((sum, p) => sum + (p.progressPercent || 0), 0) / total)
        : 0;
    const tasksDone = projects.reduce((sum, p) => sum + (p.completedTasks?.length || 0), 0);
    return { total, inExecution, completed, avgProgress, tasksDone };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((proj) => {
      if (activeStatus !== 'All' && proj.status !== activeStatus) {
        return false;
      }
      if (!q) return true;
      return (
        proj.title.toLowerCase().includes(q) ||
        proj.domain.toLowerCase().includes(q) ||
        proj.description.toLowerCase().includes(q) ||
        proj.difficulty.toLowerCase().includes(q)
      );
    });
  }, [projects, activeStatus, searchQuery]);

  // Derived upcoming milestones across saved projects
  const upcomingMilestones = useMemo(() => {
    const list: {
      project: ProjectIdea;
      phase: string;
      duration: string;
      task: string;
      completed: boolean;
    }[] = [];

    projects.forEach((proj) => {
      const doneSet = new Set(proj.completedTasks || []);
      proj.developmentRoadmap.forEach((phase, pIdx) => {
        phase.tasks.forEach((task, tIdx) => {
          list.push({
            project: proj,
            phase: phase.phase,
            duration: phase.duration,
            task,
            completed: doneSet.has(`${pIdx}:${tIdx}`),
          });
        });
      });
    });

    return list.slice(0, 12);
  }, [projects]);

  // Derived recent activity feed from saved project metadata
  const recentActivities = useMemo(() => {
    return [...projects]
      .sort((a, b) => {
        const tA = new Date(a.savedAt || a.createdAt).getTime() || 0;
        const tB = new Date(b.savedAt || b.createdAt).getTime() || 0;
        return tB - tA;
      })
      .slice(0, 8)
      .map((proj) => ({
        id: proj.id,
        project: proj,
        timestamp: proj.savedAt || proj.createdAt,
        summary: `${proj.status} stage · ${proj.progressPercent}% roadmap complete`,
      }));
  }, [projects]);

  const formatDate = (iso: string) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'Recent';
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const displayName =
    studentProfile?.name || user?.displayName || user?.email?.split('@')[0] || 'Student';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Clean Navy Productivity Sidebar */}
        <aside
          aria-label="Dashboard workspace sidebar"
          className="w-full shrink-0 rounded-[10px] bg-[#1B1E4A] p-5 text-white lg:w-64"
        >
          <div className="border-b border-[#AFAEA2]/20 pb-4">
            <div className="font-mono text-[10px] uppercase tracking-widest text-[#AFAEA2]">
              Capstone Workspace
            </div>
            <div className="font-display mt-1 truncate text-base font-bold text-white">
              {displayName}
            </div>
            <div className="truncate text-xs text-[#AFAEA2]">
              {studentProfile?.branch || 'Computer Science & Engineering'}
            </div>
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={onStartGenerator}
              className="pm-btn-primary flex w-full items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              New Capstone Idea
            </button>
          </div>

          {/* Primary Workspace Sections */}
          <div className="mt-6">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#AFAEA2]">
              Workspace Views
            </div>
            <nav className="mt-2 space-y-1">
              {[
                { id: 'projects' as DashboardSection, label: 'All Projects', icon: FolderKanban },
                { id: 'milestones' as DashboardSection, label: 'Project Milestones', icon: ListChecks },
                { id: 'activity' as DashboardSection, label: 'Recent Activity', icon: Activity },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs font-medium transition-colors ${
                      active
                        ? 'border-l-2 border-[#D21319] bg-[#14173B] text-white'
                        : 'text-[#EFEEE8]/80 hover:bg-[#14173B] hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-[#AFAEA2]" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Lifecycle Stage Quick Filter */}
          <div className="mt-6 border-t border-[#AFAEA2]/20 pt-5">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#AFAEA2]">
              Lifecycle Stages
            </div>
            <div className="mt-2 space-y-1">
              {STATUS_FILTERS.map((status) => {
                const active = activeStatus === status && activeSection === 'projects';
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => {
                      setActiveSection('projects');
                      setActiveStatus(status);
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-3 py-1.5 text-xs transition-colors ${
                      active
                        ? 'bg-[#14173B] font-semibold text-white'
                        : 'text-[#EFEEE8]/80 hover:bg-[#14173B] hover:text-white'
                    }`}
                  >
                    <span>{status}</span>
                    <span className="font-mono text-[11px] text-[#AFAEA2]">
                      {countsByStatus[status]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {onOpenProfile && (
            <div className="mt-6 border-t border-[#AFAEA2]/20 pt-4">
              <button
                type="button"
                onClick={onOpenProfile}
                className="flex w-full items-center gap-2 rounded-md border border-[#AFAEA2]/25 px-3 py-2 text-xs font-medium text-[#EFEEE8] hover:border-[#AFAEA2]/60 hover:text-white"
              >
                <UserIcon className="h-3.5 w-3.5 text-[#AFAEA2]" />
                Edit Academic Profile
              </button>
            </div>
          )}
        </aside>

        {/* Main Workspace Content */}
        <div className="min-w-0 flex-1 space-y-6">
          {/* Header & Project Overview Metrics */}
          <div className="border-b border-[#E5E3DA] pb-5">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D21319]">
              Cloud Firestore Workspace
            </span>
            <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#1B1E4A]">
              {activeSection === 'projects'
                ? 'My Capstone Projects'
                : activeSection === 'milestones'
                  ? 'Project Milestones'
                  : 'Recent Activity'}
            </h1>
          </div>

          {/* Project Overview Stat Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-4">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#686979]">
                Saved Blueprints
              </div>
              <div className="font-display mt-1 text-2xl font-bold text-[#1B1E4A]">
                {overviewStats.total}
              </div>
            </div>

            <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-4">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#686979]">
                In Dev / Testing
              </div>
              <div className="font-display mt-1 text-2xl font-bold text-[#1B1E4A]">
                {overviewStats.inExecution}
              </div>
            </div>

            <div className="rounded-[10px] border border-[#E5E3DA] bg-[#EFEEE8] p-4">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#686979]">
                Avg. Progress
              </div>
              <div className="font-display mt-1 text-2xl font-bold text-[#D21319]">
                {overviewStats.avgProgress}%
              </div>
            </div>

            <div className="rounded-[10px] border border-[#E5E3DA] bg-[#EFEEE8] p-4">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#686979]">
                Tasks Completed
              </div>
              <div className="font-display mt-1 text-2xl font-bold text-[#1B1E4A]">
                {overviewStats.tasksDone}
              </div>
            </div>
          </div>

          {/* Section 1: Projects Grid & Filter Bar */}
          {activeSection === 'projects' && (
            <>
              <div className="flex flex-col justify-between gap-3 rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-3.5 sm:flex-row sm:items-center">
                <div
                  className="flex flex-wrap gap-1.5"
                  role="tablist"
                  aria-label="Filter projects by status"
                >
                  {STATUS_FILTERS.map((status) => {
                    const active = activeStatus === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveStatus(status)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#1B1E4A] text-white'
                            : 'bg-[#F7F6F1] text-[#686979] hover:bg-[#EFEEE8] hover:text-[#1B1E4A]'
                        }`}
                      >
                        <span>{status}</span>
                        <span className="font-mono text-[10px] opacity-80">
                          {countsByStatus[status]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#686979]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search title, domain, difficulty..."
                    aria-label="Search saved projects"
                    className="w-full rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] py-2 pr-3 pl-8 text-xs text-[#1B1E4A] placeholder-[#AFAEA2] focus:border-[#1B1E4A] focus:bg-white"
                  />
                </div>
              </div>

              {/* Loading Skeleton Cards */}
              {loading && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="animate-pulse rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-5"
                    >
                      <div className="flex gap-2">
                        <div className="h-5 w-20 rounded bg-[#EFEEE8]" />
                        <div className="h-5 w-16 rounded bg-[#EFEEE8]" />
                      </div>
                      <div className="mt-4 h-5 w-3/4 rounded bg-[#EFEEE8]" />
                      <div className="mt-2 h-4 w-full rounded bg-[#EFEEE8]" />
                      <div className="mt-5 h-2 w-full rounded bg-[#EFEEE8]" />
                      <div className="mt-5 flex justify-between">
                        <div className="h-8 w-24 rounded bg-[#EFEEE8]" />
                        <div className="h-8 w-24 rounded bg-[#EFEEE8]" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Empty State: No Saved Projects */}
              {!loading && projects.length === 0 && (
                <div className="rounded-[10px] border border-dashed border-[#AFAEA2] bg-[#FFFFFF] p-10 text-center">
                  <h2 className="font-display text-lg font-bold text-[#1B1E4A]">
                    No saved capstone projects yet
                  </h2>
                  <p className="mx-auto mt-1.5 max-w-md text-sm text-[#686979]">
                    Run the 7-Step Idea Generator to create tailored 16-section blueprints and
                    save your candidates here.
                  </p>
                  <button
                    type="button"
                    onClick={onStartGenerator}
                    className="pm-btn-primary mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
                  >
                    <Plus className="h-4 w-4" />
                    Launch Idea Generator
                  </button>
                </div>
              )}

              {/* Empty State: No Search / Filter Matches */}
              {!loading && projects.length > 0 && filteredProjects.length === 0 && (
                <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-10 text-center">
                  <h2 className="font-display text-base font-bold text-[#1B1E4A]">
                    No matching projects found
                  </h2>
                  <p className="mt-1 text-xs text-[#686979]">
                    Clear your search query or reset to the All status filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStatus('All');
                      setSearchQuery('');
                    }}
                    className="pm-btn-secondary mt-4 px-4 py-2 text-xs font-semibold"
                  >
                    Reset Filters
                  </button>
                </div>
              )}

              {/* Saved Projects Grid */}
              {!loading && filteredProjects.length > 0 && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {filteredProjects.map((project) => {
                    const isConfirmingDelete = confirmDeleteId === project.id;
                    return (
                      <article
                        key={project.id}
                        className="flex flex-col justify-between rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-5 transition-colors hover:border-[#AFAEA2]"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                              <span className="rounded bg-[#1B1E4A] px-2 py-0.5 font-medium text-white">
                                {project.domain}
                              </span>
                              <span className="rounded border border-[#E5E3DA] bg-[#F7F6F1] px-2 py-0.5 text-[#686979]">
                                {project.difficulty}
                              </span>
                            </div>

                            <select
                              aria-label={`Change status for ${project.title}`}
                              value={project.status}
                              onChange={(e) =>
                                onStatusChange(project.id, e.target.value as ProjectStatus)
                              }
                              className="rounded-md border border-[#E5E3DA] bg-[#F7F6F1] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#1B1E4A] focus:border-[#1B1E4A]"
                            >
                              {PROJECT_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>

                          <h2 className="font-display mt-3 text-base font-bold leading-snug text-[#1B1E4A]">
                            {project.title}
                          </h2>

                          <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#686979]">
                            <span>{project.timeline}</span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatDate(project.createdAt)}
                            </span>
                          </div>

                          {/* Roadmap Progress Bar */}
                          <div className="mt-4 rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-3">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-[#686979]">Roadmap Progress</span>
                              <span className="font-mono font-semibold text-[#D21319]">
                                {project.progressPercent}%
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#E5E3DA]">
                              <div
                                className="h-full bg-[#D21319] transition-all"
                                style={{ width: `${project.progressPercent}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E3DA] pt-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenProject(project)}
                              className="pm-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Open
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenProject(project)}
                              className="pm-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold"
                            >
                              <Play className="h-3.5 w-3.5" />
                              Continue
                            </button>
                          </div>

                          {!isConfirmingDelete ? (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(project.id)}
                              aria-label={`Delete ${project.title}`}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E5E3DA] px-2.5 py-1.5 text-xs font-medium text-[#686979] hover:border-[#D21319] hover:text-[#D21319]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          ) : (
                            <div className="flex items-center gap-1 rounded-md border border-[#D21319]/40 bg-[#D21319]/5 px-2 py-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmDeleteId(null);
                                  onDeleteProject(project.id);
                                }}
                                className="rounded bg-[#D21319] px-2 py-0.5 text-[11px] font-semibold text-white"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded border border-[#E5E3DA] bg-white px-2 py-0.5 text-[11px] text-[#1B1E4A]"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Secondary Productivity Row: Recent Activity + Milestones Preview */}
              {!loading && projects.length > 0 && (
                <div className="grid grid-cols-1 gap-5 pt-2 lg:grid-cols-2">
                  <section className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-5">
                    <div className="flex items-center justify-between border-b border-[#E5E3DA] pb-3">
                      <h2 className="font-display text-sm font-bold text-[#1B1E4A]">
                        Recent Project Activity
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveSection('activity')}
                        className="text-xs font-semibold text-[#D21319] hover:underline"
                      >
                        View all
                      </button>
                    </div>
                    <ul className="mt-3 divide-y divide-[#E5E3DA]">
                      {recentActivities.slice(0, 4).map((act) => (
                        <li key={act.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenProject(act.project)}
                              className="truncate text-left text-xs font-semibold text-[#1B1E4A] hover:underline"
                            >
                              {act.project.title}
                            </button>
                            <div className="text-[11px] text-[#686979]">{act.summary}</div>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-[#AFAEA2]">
                            {formatDate(act.timestamp)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-5">
                    <div className="flex items-center justify-between border-b border-[#E5E3DA] pb-3">
                      <h2 className="font-display text-sm font-bold text-[#1B1E4A]">
                        Project Milestones
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveSection('milestones')}
                        className="text-xs font-semibold text-[#D21319] hover:underline"
                      >
                        View all
                      </button>
                    </div>
                    <ul className="mt-3 divide-y divide-[#E5E3DA]">
                      {upcomingMilestones.slice(0, 4).map((ms, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 py-2.5">
                          <CheckCircle2
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              ms.completed ? 'text-[#D21319]' : 'text-[#AFAEA2]'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={`truncate text-xs font-medium ${
                                ms.completed ? 'text-[#686979] line-through' : 'text-[#1B1E4A]'
                              }`}
                            >
                              {ms.task}
                            </p>
                            <p className="truncate font-mono text-[10px] text-[#686979]">
                              {ms.project.title} · {ms.duration}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              )}
            </>
          )}

          {/* Section 2: Dedicated Milestones View */}
          {activeSection === 'milestones' && (
            <section className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
              {upcomingMilestones.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm font-medium text-[#1B1E4A]">No milestones tracked yet.</p>
                  <p className="mt-1 text-xs text-[#686979]">
                    Save a capstone blueprint to track phased implementation tasks here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[#E5E3DA]">
                  {upcomingMilestones.map((ms, idx) => (
                    <li key={idx} className="flex items-center justify-between gap-4 py-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <CheckCircle2
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            ms.completed ? 'text-[#D21319]' : 'text-[#AFAEA2]'
                          }`}
                        />
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              ms.completed ? 'text-[#686979] line-through' : 'text-[#1B1E4A]'
                            }`}
                          >
                            {ms.task}
                          </p>
                          <p className="font-mono text-[11px] text-[#686979]">
                            {ms.project.title} · {ms.phase} ({ms.duration})
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenProject(ms.project)}
                        className="pm-btn-secondary shrink-0 px-3 py-1.5 text-xs font-semibold"
                      >
                        Open
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Section 3: Dedicated Recent Activity View */}
          {activeSection === 'activity' && (
            <section className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
              {recentActivities.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm font-medium text-[#1B1E4A]">No recent workspace activity.</p>
                  <p className="mt-1 text-xs text-[#686979]">
                    Generate or save a project blueprint to see timeline activity here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[#E5E3DA]">
                  {recentActivities.map((act) => (
                    <li key={act.id} className="flex items-center justify-between gap-4 py-3.5">
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[#1B1E4A]">
                          {act.project.title}
                        </div>
                        <div className="mt-0.5 text-xs text-[#686979]">{act.summary}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="font-mono text-xs text-[#686979]">
                          {formatDate(act.timestamp)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenProject(act.project)}
                          className="pm-btn-secondary px-3 py-1.5 text-xs font-semibold"
                        >
                          Inspect
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
