import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { SAMPLE_VISION_PULSE_BLUEPRINT, SAMPLE_VIVA_QA } from '../data/sampleBlueprint';
import type { ProjectIdea } from '../types/project';

interface LandingViewProps {
  onStartGenerator: () => void;
  onInspectSampleBlueprint: (project: ProjectIdea) => void;
  onOpenDashboard: () => void;
}

type ShowcaseTab = 'Overview' | 'Architecture' | 'Roadmap' | 'Viva Q&A';

const CAPABILITY_INDEX = [
  {
    code: '01',
    title: 'Feasibility-Scored Scoping',
    body: 'Every generated proposal scores skill match, time feasibility, dataset availability, and technical complexity before you commit a semester.',
  },
  {
    code: '02',
    title: '16-Section Technical Specification',
    body: 'Complete documentation covering problem framing, NFRs, software modules, relational schemas, AI/ML pipelines, and risk mitigation.',
  },
  {
    code: '03',
    title: 'Cloud-Synced Sprint Execution',
    body: 'Milestone checklists and lifecycle stages persist directly to Firestore so teams track progress from initial proposal to viva defense.',
  },
  {
    code: '04',
    title: 'Project-Grounded AI Advisor',
    body: 'Consult a persistent mentor embedded with your exact stack, database entities, roadmap progress, and academic background.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: 'Step 01',
    title: 'Sync Academic Profile',
    detail: 'Configure degree, branch, current skills, and available semester weeks.',
  },
  {
    step: 'Step 02',
    title: 'Generate Tailored Proposals',
    detail: 'Compare 2, 3, or 5 structured engineering blueprints in one pass.',
  },
  {
    step: 'Step 03',
    title: 'Execute 12-Week Sprints',
    detail: 'Track tasks phase-by-phase and export clean PDFs for faculty review.',
  },
  {
    step: 'Step 04',
    title: 'Prepare for Viva Defense',
    detail: 'Audit trade-offs, dataset leakage guards, and demo narratives with AI.',
  },
];

const IMPACT_STANDARDS = [
  { value: '16', label: 'Engineering sections per blueprint' },
  { value: '12 Weeks', label: 'Structured 7-phase sprint plan' },
  { value: '0–100', label: 'Calibrated feasibility scoring' },
  { value: 'Real-Time', label: 'Firestore milestone & status sync' },
];

export function LandingView({
  onStartGenerator,
  onInspectSampleBlueprint,
  onOpenDashboard,
}: LandingViewProps) {
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>('Overview');
  const sample = SAMPLE_VISION_PULSE_BLUEPRINT;

  return (
    <div className="bg-[#F7F6F1] text-[#1B1E4A]">
      {/* Editorial Hero */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-14 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 border-b border-[#D21319] pb-1 font-mono text-xs font-medium uppercase tracking-wider text-[#1B1E4A]">
              <span>Final-Year CS &amp; Engineering Capstone Platform</span>
            </div>

            <h1 className="font-display mt-5 text-3xl font-bold leading-tight tracking-tight text-[#1B1E4A] sm:text-4xl lg:text-[42px]">
              Structured engineering blueprints for realistic capstone projects.
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#686979]">
              Move from broad topic ideas to defensible architecture. AI Project Mentor evaluates
              feasibility against your actual skills, produces a 16-section technical specification,
              tracks sprint milestones in Firestore, and pairs you with a project-aware advisor.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onStartGenerator}
                className="pm-btn-primary inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold"
              >
                Launch Idea Generator
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onInspectSampleBlueprint(sample)}
                className="pm-btn-secondary inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold"
              >
                Inspect 16-Section Blueprint
              </button>
            </div>
          </div>

          {/* Right: Editorial Specification Ledger */}
          <aside className="rounded-xl border border-[#E5E3DA] bg-[#FFFFFF] p-6 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#E5E3DA] pb-3">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#686979]">
                Blueprint Specification Manifest
              </span>
              <span className="rounded bg-[#EFEEE8] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1B1E4A]">
                16 Sections
              </span>
            </div>

            <dl className="mt-4 divide-y divide-[#E5E3DA] text-sm">
              <div className="flex items-baseline justify-between py-2.5">
                <dt className="text-[#686979]">Sample System</dt>
                <dd className="font-semibold text-[#1B1E4A]">VisionPulse Triage</dd>
              </div>
              <div className="flex items-baseline justify-between py-2.5">
                <dt className="text-[#686979]">Feasibility Audit</dt>
                <dd className="font-mono text-xs font-semibold text-[#1B1E4A]">
                  Skill {sample.feasibility.skillMatch}% · Time {sample.feasibility.timeFeasibility}%
                </dd>
              </div>
              <div className="flex items-baseline justify-between py-2.5">
                <dt className="text-[#686979]">Schema &amp; Pipeline</dt>
                <dd className="font-mono text-xs text-[#1B1E4A]">
                  {sample.databaseDesign.length} Entities · {sample.aiMlPipeline.length} ML Stages
                </dd>
              </div>
              <div className="flex items-baseline justify-between py-2.5">
                <dt className="text-[#686979]">Delivery Schedule</dt>
                <dd className="font-mono text-xs text-[#1B1E4A]">
                  {sample.feasibility.estimatedDurationWeeks} Weeks · 7 Sprints
                </dd>
              </div>
              <div className="flex items-baseline justify-between pt-2.5">
                <dt className="text-[#686979]">Lifecycle Tracking</dt>
                <dd className="font-mono text-xs font-semibold text-[#D21319]">
                  Firestore Synced
                </dd>
              </div>
            </dl>
          </aside>
        </div>

        {/* Standards / Impact Rule Strip (Typography & Dividers, not cards) */}
        <div
          id="impact"
          className="mt-14 grid grid-cols-2 gap-6 border-y border-[#E5E3DA] py-7 sm:grid-cols-4"
        >
          {IMPACT_STANDARDS.map((item) => (
            <div key={item.label}>
              <div className="font-display text-2xl font-bold tracking-tight text-[#1B1E4A]">
                {item.value}
              </div>
              <div className="mt-1 text-xs text-[#686979]">{item.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Capabilities (Structured Editorial List) */}
      <section id="platform-features" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D21319]">
              Capabilities
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#1B1E4A]">
              Designed for academic rigor from proposal to defense
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#686979]">
              Every view focuses on engineering clarity: measurable objectives, typed schemas, and
              realistic timelines rather than vague brainstorming bullets.
            </p>
          </div>

          <div className="divide-y divide-[#E5E3DA] border-t border-b border-[#E5E3DA] lg:col-span-8">
            {CAPABILITY_INDEX.map((item) => (
              <div
                key={item.code}
                className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-12 sm:gap-6"
              >
                <div className="font-mono text-xs font-semibold text-[#686979] sm:col-span-2">
                  {item.code}
                </div>
                <div className="sm:col-span-4">
                  <h3 className="font-display text-sm font-bold text-[#1B1E4A]">{item.title}</h3>
                </div>
                <div className="text-sm leading-relaxed text-[#686979] sm:col-span-6">
                  {item.body}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Methodology Band (Warm Muted Surface) */}
      <section id="how-it-works" className="border-y border-[#E5E3DA] bg-[#EFEEE8] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E5E3DA] pb-6 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D21319]">
                Methodology
              </span>
              <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#1B1E4A]">
                Four steps from blank brief to working prototype
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B1E4A] underline decoration-[#AFAEA2] underline-offset-4 hover:decoration-[#D21319]"
            >
              Open My Dashboard <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="border-l-2 border-[#1B1E4A] pl-4">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#686979]">
                  {item.step}
                </div>
                <h3 className="font-display mt-1.5 text-base font-bold text-[#1B1E4A]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#686979]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Sample Blueprint Showcase */}
      <section id="sample-blueprint" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#E5E3DA] bg-[#FFFFFF] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E5E3DA] pb-6 lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="rounded bg-[#1B1E4A] px-2 py-0.5 font-semibold text-white">
                  Sample Blueprint
                </span>
                <span className="rounded border border-[#E5E3DA] bg-[#F7F6F1] px-2 py-0.5 text-[#1B1E4A]">
                  {sample.domain}
                </span>
                <span className="text-[#686979]">
                  {sample.difficulty} · {sample.timeline}
                </span>
              </div>
              <h2 className="font-display mt-3 text-xl font-bold text-[#1B1E4A] sm:text-2xl">
                {sample.title}
              </h2>
              <p className="mt-1.5 max-w-3xl text-sm text-[#686979]">{sample.description}</p>
            </div>

            <button
              type="button"
              onClick={() => onInspectSampleBlueprint(sample)}
              className="pm-btn-primary inline-flex shrink-0 items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold"
            >
              Open Full 16-Section Blueprint
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Underlined Editorial Tabs */}
          <div
            className="mt-4 flex flex-wrap gap-6 border-b border-[#E5E3DA]"
            role="tablist"
            aria-label="Sample blueprint preview tabs"
          >
            {(['Overview', 'Architecture', 'Roadmap', 'Viva Q&A'] as ShowcaseTab[]).map((tab) => {
              const active = showcaseTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setShowcaseTab(tab)}
                  className={`relative pb-3 text-xs font-semibold transition-colors ${
                    active ? 'text-[#1B1E4A]' : 'text-[#686979] hover:text-[#1B1E4A]'
                  }`}
                >
                  {tab}
                  {active && (
                    <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-[#D21319]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-6" role="tabpanel" aria-label={`${showcaseTab} showcase panel`}>
            {showcaseTab === 'Overview' && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-7">
                  <div>
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#686979]">
                      Problem Statement
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#1B1E4A]">
                      {sample.problemStatement}
                    </p>
                  </div>
                  <div className="border-t border-[#E5E3DA] pt-5">
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#686979]">
                      Core Engineering Objectives
                    </h3>
                    <ul className="mt-3 space-y-2.5">
                      {sample.objectives.map((obj, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-[#1B1E4A]">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#D21319]" />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-5 lg:col-span-5">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1E4A]">
                    Feasibility Matrix
                  </h3>
                  <div className="mt-4 space-y-3.5">
                    {[
                      { label: 'Skill Match', val: sample.feasibility.skillMatch, color: 'bg-[#1B1E4A]' },
                      { label: 'Time Feasibility', val: sample.feasibility.timeFeasibility, color: 'bg-[#1B1E4A]' },
                      { label: 'Dataset Availability', val: sample.feasibility.datasetAvailability, color: 'bg-[#AFAEA2]' },
                      { label: 'Technical Complexity', val: sample.feasibility.technicalComplexity, color: 'bg-[#D21319]' },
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
                  <div className="mt-5 space-y-2 border-t border-[#E5E3DA] pt-4 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#686979]">Recommended Team</span>
                      <span className="font-mono font-medium text-[#1B1E4A]">
                        {sample.feasibility.recommendedTeam}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#686979]">Estimated Cost</span>
                      <span className="font-mono font-medium text-[#1B1E4A]">
                        {sample.feasibility.cost}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {showcaseTab === 'Architecture' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { stage: '01 · Edge Capture', text: 'React PWA + Client Blur Gate' },
                    { stage: '02 · API & Quality', text: 'FastAPI + Ben Graham CLAHE' },
                    { stage: '03 · ONNX + XAI', text: 'INT8 EfficientNet + Grad-CAM++' },
                    { stage: '04 · Sync & Audit', text: 'PostgreSQL + Tele-Triage Queue' },
                  ].map((node) => (
                    <div
                      key={node.stage}
                      className="rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-4"
                    >
                      <div className="font-mono text-[11px] font-semibold text-[#D21319]">
                        {node.stage}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[#1B1E4A]">{node.text}</div>
                    </div>
                  ))}
                </div>
                <div className="border-t border-[#E5E3DA] pt-5">
                  <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#686979]">
                    System Architecture Specification
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#1B1E4A]">
                    {sample.architecture}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {sample.technologyStack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-[#E5E3DA] bg-[#EFEEE8] px-2.5 py-1 font-mono text-xs text-[#1B1E4A]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {showcaseTab === 'Roadmap' && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {sample.developmentRoadmap.map((phase) => (
                  <div
                    key={phase.phase}
                    className="rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[#1B1E4A]">
                        {phase.phase}
                      </h3>
                      <span className="rounded bg-[#FFFFFF] px-2 py-0.5 font-mono text-[11px] text-[#686979] border border-[#E5E3DA]">
                        {phase.duration}
                      </span>
                    </div>
                    <ul className="mt-3 space-y-2">
                      {phase.tasks.map((task, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-[#1B1E4A]">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D21319]" />
                          <span>{task}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {showcaseTab === 'Viva Q&A' && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {SAMPLE_VIVA_QA.map((item) => (
                  <div
                    key={item.question}
                    className="rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-4"
                  >
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D21319]">
                      {item.focusTag}
                    </span>
                    <h3 className="font-display mt-1.5 text-sm font-bold text-[#1B1E4A]">
                      {item.question}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#686979]">{item.answer}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
