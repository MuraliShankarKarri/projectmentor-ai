import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Bot,
  CheckCircle2,
  Circle,
  Printer,
} from 'lucide-react';
import type { ProjectIdea, ProjectStatus } from '../types/project';

interface BlueprintViewProps {
  project: ProjectIdea;
  isSaved: boolean;
  isSaving?: boolean;
  onBack: () => void;
  onToggleSave: (project: ProjectIdea) => void;
  onStatusChange: (projectId: string, status: ProjectStatus) => void;
  onProgressChange: (projectId: string, completedTasks: string[], progressPercent: number) => void;
  onOpenMentor: () => void;
}

type BlueprintTab = 'specs' | 'architecture' | 'pipeline' | 'roadmap' | 'viva';

const STATUS_OPTIONS: ProjectStatus[] = [
  'Idea',
  'Planning',
  'Development',
  'Testing',
  'Completed',
];

const SPRINT_12_WEEK_PLAN = [
  { week: 'Week 1', phase: 'Phase 1 · Foundation', focus: 'Problem framing, literature benchmark & repo setup' },
  { week: 'Weeks 2–3', phase: 'Phase 2 · Data & Schema', focus: 'Dataset curation, preprocessing & DB entity design' },
  { week: 'Weeks 4–5', phase: 'Phase 3 · Core Backend', focus: 'API routes, auth/validation & storage integration' },
  { week: 'Weeks 6–7', phase: 'Phase 4 · AI/ML Core', focus: 'Baseline model training, tuning & metric evaluation' },
  { week: 'Weeks 8–9', phase: 'Phase 5 · Frontend & UX', focus: 'Interactive client views, telemetry & end-to-end wiring' },
  { week: 'Week 10', phase: 'Phase 6 · Hardening', focus: 'Integration tests, error handling & latency profiling' },
  { week: 'Weeks 11–12', phase: 'Phase 7 · Final Delivery', focus: 'Cloud deployment, demo polish, thesis report & viva prep' },
];

export function BlueprintView({
  project,
  isSaved,
  isSaving = false,
  onBack,
  onToggleSave,
  onStatusChange,
  onProgressChange,
  onOpenMentor,
}: BlueprintViewProps) {
  const [activeTab, setActiveTab] = useState<BlueprintTab>('specs');

  const allTaskKeys = useMemo(() => {
    const keys: string[] = [];
    project.developmentRoadmap.forEach((phase, pIdx) => {
      phase.tasks.forEach((_, tIdx) => {
        keys.push(`${pIdx}:${tIdx}`);
      });
    });
    return keys;
  }, [project.developmentRoadmap]);

  const completedSet = useMemo(() => {
    const valid = new Set(allTaskKeys);
    return new Set(project.completedTasks.filter((key) => valid.has(key)));
  }, [project.completedTasks, allTaskKeys]);

  const totalTasks = allTaskKeys.length;
  const completedCount = completedSet.size;
  const computedPercent =
    totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : project.progressPercent;

  const toggleTask = (taskKey: string) => {
    const next = new Set(completedSet);
    if (next.has(taskKey)) {
      next.delete(taskKey);
    } else {
      next.add(taskKey);
    }
    const nextList = Array.from(next);
    const nextPercent = totalTasks > 0 ? Math.round((nextList.length / totalTasks) * 100) : 0;
    onProgressChange(project.id, nextList, nextPercent);
  };

  const tabs: { id: BlueprintTab; label: string; badge: string }[] = [
    { id: 'specs', label: 'Specs & Requirements', badge: '01–04' },
    { id: 'architecture', label: 'Architecture, Stack & Modules', badge: '05–08' },
    { id: 'pipeline', label: 'DB Design & AI/ML Pipeline', badge: '09–11' },
    { id: 'roadmap', label: 'Visual Roadmap & Checklist', badge: '12–13' },
    { id: 'viva', label: 'Testing, Deploy & Viva Defense', badge: '14–16' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Action Bar */}
      <div className="no-print mb-6 flex flex-col justify-between gap-3 rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="pm-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <span className="font-mono text-xs text-[#686979]">16-Section Engineering Blueprint</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] px-3 py-1.5 text-xs text-[#686979]">
            <span className="font-mono text-[11px]">Status:</span>
            <select
              aria-label="Project lifecycle status"
              value={project.status}
              onChange={(e) => onStatusChange(project.id, e.target.value as ProjectStatus)}
              className="bg-transparent font-semibold text-[#1B1E4A] focus:outline-none"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st} className="bg-white text-[#1B1E4A]">
                  {st}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => window.print()}
            className="pm-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
          >
            <Printer className="h-3.5 w-3.5" />
            Export PDF
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={() => onToggleSave(project)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              isSaved
                ? 'border-[#1B1E4A] bg-[#1B1E4A] text-white'
                : 'border-[#E5E3DA] bg-[#FFFFFF] text-[#1B1E4A] hover:bg-[#EFEEE8]'
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
            {isSaved ? 'Saved in My Projects' : 'Save Project'}
          </button>

          <button
            type="button"
            onClick={onOpenMentor}
            className="pm-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold"
          >
            <Bot className="h-3.5 w-3.5" />
            Consult AI Mentor
          </button>
        </div>
      </div>

      {/* Overview & Feasibility Matrix */}
      <section className="mb-8 rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6 sm:p-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Metadata, Progress & Target Users */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <span className="rounded bg-[#1B1E4A] px-2.5 py-0.5 font-semibold text-white">
                {project.domain}
              </span>
              <span className="rounded border border-[#E5E3DA] bg-[#F7F6F1] px-2.5 py-0.5 text-[#1B1E4A]">
                {project.difficulty}
              </span>
              <span className="text-[#686979]">{project.timeline}</span>
            </div>

            <h1 className="font-display mt-3 text-2xl font-bold tracking-tight text-[#1B1E4A] sm:text-3xl">
              {project.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#686979]">{project.description}</p>

            {/* Implementation Progress Meter */}
            <div className="mt-6 rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#1B1E4A]">Implementation Progress</span>
                <span className="font-mono font-semibold text-[#D21319]">
                  {completedCount} / {totalTasks} tasks ({computedPercent}%)
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Implementation Progress"
                aria-valuenow={computedPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-2 h-2 overflow-hidden rounded-full bg-[#E5E3DA]"
              >
                <div
                  className="h-full bg-[#D21319] transition-all duration-300"
                  style={{ width: `${computedPercent}%` }}
                />
              </div>
            </div>

            {/* Target Users */}
            <div className="mt-5">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[#686979]">
                Target Users &amp; Stakeholders
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {project.targetUsers.map((u) => (
                  <span
                    key={u}
                    className="rounded-md border border-[#E5E3DA] bg-[#EFEEE8] px-3 py-1 text-xs font-medium text-[#1B1E4A]"
                  >
                    {u}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Feasibility & Readiness Matrix */}
          <div className="rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-5 lg:col-span-5">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1E4A]">
              Project Feasibility &amp; Readiness Matrix
            </h2>

            <div className="mt-4 space-y-3.5">
              {[
                { label: 'Skill Match', val: project.feasibility.skillMatch, color: 'bg-[#1B1E4A]' },
                {
                  label: 'Time Feasibility',
                  val: project.feasibility.timeFeasibility,
                  color: 'bg-[#1B1E4A]',
                },
                {
                  label: 'Dataset Availability',
                  val: project.feasibility.datasetAvailability,
                  color: 'bg-[#AFAEA2]',
                },
                {
                  label: 'Technical Complexity',
                  val: project.feasibility.technicalComplexity,
                  color: 'bg-[#D21319]',
                },
              ].map((bar) => (
                <div key={bar.label}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-[#686979]">{bar.label}</span>
                    <span className="font-mono font-semibold text-[#1B1E4A]">{bar.val}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#E5E3DA]">
                    <div className={`h-full ${bar.color}`} style={{ width: `${bar.val}%` }} />
                  </div>
                </div>
              ))}
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-2.5 border-t border-[#E5E3DA] pt-4 text-xs sm:grid-cols-2">
              <div className="rounded-md border border-[#E5E3DA] bg-[#FFFFFF] p-2.5">
                <dt className="text-[#686979]">Estimated Duration</dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#1B1E4A]">
                  {project.feasibility.estimatedDurationWeeks} weeks
                </dd>
              </div>
              <div className="rounded-md border border-[#E5E3DA] bg-[#FFFFFF] p-2.5">
                <dt className="text-[#686979]">Recommended Team</dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#1B1E4A]">
                  {project.feasibility.recommendedTeam}
                </dd>
              </div>
              <div className="rounded-md border border-[#E5E3DA] bg-[#FFFFFF] p-2.5">
                <dt className="text-[#686979]">Estimated Cost</dt>
                <dd className="mt-0.5 font-medium text-[#1B1E4A]">{project.feasibility.cost}</dd>
              </div>
              <div className="rounded-md border border-[#E5E3DA] bg-[#FFFFFF] p-2.5">
                <dt className="text-[#686979]">AI Complexity</dt>
                <dd className="mt-0.5 font-medium text-[#1B1E4A]">
                  {project.feasibility.aiComplexity}
                </dd>
              </div>
              <div className="rounded-md border border-[#E5E3DA] bg-[#FFFFFF] p-2.5 sm:col-span-2">
                <dt className="text-[#686979]">Demo Potential</dt>
                <dd className="mt-0.5 font-medium text-[#1B1E4A]">
                  {project.feasibility.demoPotential}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Underlined Editorial Tabs */}
      <div
        className="no-print mb-6 flex flex-wrap gap-5 border-b border-[#E5E3DA]"
        role="tablist"
        aria-label="16-section blueprint tabs"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`relative inline-flex items-center gap-2 pb-3 text-xs font-semibold transition-colors ${
                active ? 'text-[#1B1E4A]' : 'text-[#686979] hover:text-[#1B1E4A]'
              }`}
            >
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  active
                    ? 'bg-[#1B1E4A] text-white'
                    : 'bg-[#EFEEE8] text-[#686979]'
                }`}
              >
                {tab.badge}
              </span>
              {tab.label}
              {active && (
                <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-[#D21319]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Specs & Requirements (Sections 1-4) */}
      {activeTab === 'specs' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D21319]">
                01. Problem Statement
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#1B1E4A]">
                {project.problemStatement}
              </p>
            </div>

            <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D21319]">
                02. Measurable Objectives
              </h2>
              <ul className="mt-3 space-y-2.5">
                {project.objectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-[#1B1E4A]">
                    <span className="mt-0.5 font-mono text-xs font-bold text-[#D21319]">
                      0{idx + 1}
                    </span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1E4A]">
                03. Core Functional Features
              </h2>
              <ul className="mt-3 space-y-2.5">
                {project.features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-[#686979]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B1E4A]" />
                    <span className="text-[#1B1E4A]">{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1E4A]">
                Advanced &amp; Differentiator Features
              </h2>
              <ul className="mt-3 space-y-2.5">
                {project.advancedFeatures.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-[#1B1E4A]">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D21319]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1E4A]">
                04. Non-Functional Requirements
              </h2>
              <ul className="mt-3 space-y-2.5">
                {project.nonFunctionalRequirements.map((nfr, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-[#1B1E4A]">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#AFAEA2]" />
                    <span>{nfr}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Architecture, Stack & Modules (Sections 5-8) */}
      {activeTab === 'architecture' && (
        <div className="space-y-6">
          <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D21319]">
              05. System Architecture &amp; 4-Stage Visual Flow
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  stage: 'STAGE 01',
                  name: 'Client / Edge Interface',
                  detail: 'User capture, validation & real-time telemetry UI',
                },
                {
                  stage: 'STAGE 02',
                  name: 'API & Orchestration',
                  detail: 'Auth, rate limiting, preprocessing & request routing',
                },
                {
                  stage: 'STAGE 03',
                  name: 'AI / Compute Engine',
                  detail: project.aiTechniques.slice(0, 2).join(' + ') || 'Model inference & XAI',
                },
                {
                  stage: 'STAGE 04',
                  name: 'Persistence & Storage',
                  detail: `${project.databaseDesign.length || 3} schema entities + audit telemetry`,
                },
              ].map((node) => (
                <div
                  key={node.stage}
                  className="rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-4"
                >
                  <div className="font-mono text-[10px] font-bold text-[#D21319]">{node.stage}</div>
                  <div className="font-display mt-1 text-sm font-bold text-[#1B1E4A]">
                    {node.name}
                  </div>
                  <div className="mt-1 text-xs text-[#686979]">{node.detail}</div>
                </div>
              ))}
            </div>

            <p className="mt-5 rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-4 text-sm leading-relaxed text-[#1B1E4A]">
              {project.architecture}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1E4A]">
                06. Technology Stack
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {project.technologyStack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md border border-[#E5E3DA] bg-[#EFEEE8] px-3 py-1.5 font-mono text-xs text-[#1B1E4A]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1E4A]">
                07. AI &amp; Algorithmic Techniques
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {project.aiTechniques.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md border border-[#1B1E4A]/20 bg-[#1B1E4A] px-3 py-1.5 font-mono text-xs text-white"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D21319]">
              08. Core Software Modules
            </h2>
            {project.modules.length === 0 ? (
              <p className="mt-3 text-sm text-[#686979]">No modules specified for this project.</p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                {project.modules.map((mod) => (
                  <div
                    key={mod.name}
                    className="rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-4"
                  >
                    <h3 className="font-display text-base font-bold text-[#1B1E4A]">{mod.name}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#686979]">{mod.purpose}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {mod.components.map((comp) => (
                        <span
                          key={comp}
                          className="rounded border border-[#E5E3DA] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[11px] text-[#1B1E4A]"
                        >
                          {comp}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: DB Design & AI/ML Pipeline (Sections 9-11) */}
      {activeTab === 'pipeline' && (
        <div className="space-y-6">
          <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D21319]">
              09. Database Schema Design
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              {project.databaseDesign.map((entity) => (
                <div
                  key={entity.entity}
                  className="rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-4"
                >
                  <div className="font-mono text-sm font-bold text-[#1B1E4A]">
                    {entity.entity}
                  </div>
                  <p className="mt-1 text-xs text-[#686979]">{entity.description}</p>
                  <ul className="mt-3 space-y-1 border-t border-[#E5E3DA] pt-3 font-mono text-[11px] text-[#1B1E4A]">
                    {entity.fields.map((field) => (
                      <li key={field} className="truncate">
                        · {field}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D21319]">
              10. Step-by-Step AI/ML Pipeline
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {project.aiMlPipeline.map((step, idx) => (
                <div
                  key={`${step.step}-${idx}`}
                  className="rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#1B1E4A]">{step.step}</h3>
                    <span className="rounded border border-[#E5E3DA] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[11px] text-[#1B1E4A]">
                      {step.tools}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#686979]">{step.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1E4A]">
              11. Recommended Public Datasets
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              {project.datasetSuggestions.map((ds) => (
                <div
                  key={ds.name}
                  className="rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-4"
                >
                  <div className="font-display text-sm font-bold text-[#1B1E4A]">{ds.name}</div>
                  <div className="mt-1 font-mono text-[11px] text-[#D21319]">{ds.source}</div>
                  <p className="mt-2 text-xs leading-relaxed text-[#686979]">{ds.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Visual Roadmap & Checklist (Sections 12-13) */}
      {activeTab === 'roadmap' && (
        <div className="space-y-6">
          <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
            <div className="flex flex-col justify-between gap-2 border-b border-[#E5E3DA] pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D21319]">
                  12. Interactive Milestone Checklist &amp; Phased Timeline
                </h2>
                <p className="mt-1 text-xs text-[#686979]">
                  Check off engineering tasks to update your roadmap progress ({completedCount}/
                  {totalTasks} complete).
                </p>
              </div>
              <span className="font-mono text-sm font-bold text-[#1B1E4A]">
                {computedPercent}% Complete
              </span>
            </div>

            <div className="mt-6 space-y-5 border-l-2 border-[#1B1E4A]/25 pl-5">
              {project.developmentRoadmap.map((phase, pIdx) => {
                const phaseDoneCount = phase.tasks.filter((_, tIdx) =>
                  completedSet.has(`${pIdx}:${tIdx}`)
                ).length;
                return (
                  <div
                    key={`${phase.phase}-${pIdx}`}
                    className="relative rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-5"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute top-6 -left-[27px] h-3 w-3 rounded-full border-2 border-[#D21319] bg-[#FFFFFF]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-[#1B1E4A]">
                        {phase.phase}
                      </h3>
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span className="rounded border border-[#E5E3DA] bg-[#FFFFFF] px-2.5 py-0.5 text-[#1B1E4A]">
                          {phaseDoneCount}/{phase.tasks.length} done
                        </span>
                        <span className="rounded bg-[#1B1E4A] px-2.5 py-0.5 text-white">
                          {phase.duration}
                        </span>
                      </div>
                    </div>

                    <ul className="mt-4 space-y-2">
                      {phase.tasks.map((task, tIdx) => {
                        const taskKey = `${pIdx}:${tIdx}`;
                        const checked = completedSet.has(taskKey);
                        return (
                          <li key={taskKey}>
                            <button
                              type="button"
                              onClick={() => toggleTask(taskKey)}
                              className={`flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${
                                checked
                                  ? 'border-[#1B1E4A]/30 bg-[#EFEEE8] text-[#686979]'
                                  : 'border-[#E5E3DA] bg-[#FFFFFF] text-[#1B1E4A] hover:border-[#AFAEA2]'
                              }`}
                            >
                              {checked ? (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D21319]" />
                              ) : (
                                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#AFAEA2]" />
                              )}
                              <span className={checked ? 'line-through' : ''}>{task}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 13: 12-Week / 7-Phase Sprint Breakdown */}
          <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1E4A]">
              13. 12-Week / 7-Phase Sprint Breakdown
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SPRINT_12_WEEK_PLAN.map((sprint) => (
                <div
                  key={sprint.week}
                  className="rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-4"
                >
                  <div className="font-mono text-xs font-bold text-[#D21319]">{sprint.week}</div>
                  <div className="font-display mt-1 text-sm font-bold text-[#1B1E4A]">
                    {sprint.phase}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#686979]">{sprint.focus}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Testing, Deploy & Viva Defense (Sections 14-16) */}
      {activeTab === 'viva' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1E4A]">
              14. Testing &amp; Validation Strategy
            </h2>
            <ul className="mt-4 space-y-2.5">
              {project.testingStrategy.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#1B1E4A]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B1E4A]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1E4A]">
              15. Deployment Strategy
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#1B1E4A]">
              {project.deploymentStrategy}
            </p>
          </div>

          <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1E4A]">
              16a. Future Improvements &amp; Research Extensions
            </h2>
            <ul className="mt-4 space-y-2.5">
              {project.futureImprovements.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#1B1E4A]">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B1E4A]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D21319]">
              16b. Engineering Risks &amp; Mitigations
            </h2>
            <ul className="mt-4 space-y-2.5">
              {project.risks.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#1B1E4A]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D21319]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
