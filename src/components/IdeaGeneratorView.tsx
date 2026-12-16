import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { generateCapstoneIdeas } from '../services/geminiClient';
import type { DifficultyTier, IdeaGeneratorInput, ProjectIdea } from '../types/project';
import { ProjectIdeaCard } from './ProjectIdeaCard';

interface IdeaGeneratorViewProps {
  generatedIdeas: ProjectIdea[];
  setGeneratedIdeas: (ideas: ProjectIdea[]) => void;
  savedProjectIds: Set<string>;
  savingProjectId: string | null;
  onToggleSave: (project: ProjectIdea) => void;
  onInspectProject: (project: ProjectIdea) => void;
  onOpenAuth: (reason?: string) => void;
  onOpenProfile: () => void;
}

const DOMAIN_OPTIONS = [
  { id: 'AI', label: 'AI', desc: 'Autonomous agents & reasoning' },
  { id: 'Machine Learning', label: 'Machine Learning', desc: 'Predictive & tabular modeling' },
  { id: 'Computer Vision', label: 'Computer Vision', desc: 'Detection, OCR & medical scans' },
  { id: 'NLP', label: 'NLP', desc: 'RAG, summarization & multilingual' },
  { id: 'Healthcare', label: 'Healthcare', desc: 'Clinical triage & diagnostics' },
  { id: 'Education', label: 'Education', desc: 'Adaptive tutoring & grading' },
  { id: 'Finance', label: 'Finance', desc: 'Fraud, risk & portfolio analytics' },
  { id: 'Cybersecurity', label: 'Cybersecurity', desc: 'Anomaly & threat detection' },
  { id: 'IoT', label: 'IoT', desc: 'Telemetry & edge sensor networks' },
  { id: 'Agriculture', label: 'Agriculture', desc: 'Precision farming & crop health' },
  { id: 'Sustainability', label: 'Sustainability', desc: 'Energy grids & carbon tracking' },
  { id: 'Robotics', label: 'Robotics', desc: 'SLAM, path planning & control' },
];

const INTEREST_PRESETS = [
  'AI Healthcare Assistant',
  'Crop Disease Detection',
  'Student Performance Prediction',
  'Real-Time Fraud Anomaly Detection',
  'Smart Campus Energy Forecasting',
  'Automated Code & PR Reviewer',
];

const SKILL_PRESETS = [
  'Python, FastAPI, PostgreSQL',
  'TypeScript, React, Node.js',
  'PyTorch, OpenCV, Scikit-Learn',
  'Docker, Git, REST APIs',
  'TensorFlow, Pandas, NumPy',
  'Flutter, Firebase, Dart',
];

const FRAMEWORK_OPTIONS = [
  'React',
  'Next.js',
  'TypeScript',
  'Python',
  'FastAPI',
  'PyTorch',
  'TensorFlow',
  'Scikit-Learn',
  'OpenCV',
  'Hugging Face',
  'PostgreSQL',
  'Firebase',
  'Docker',
  'ONNX Runtime',
  'LangGraph',
  'Tailwind CSS',
];

const DIFFICULTY_OPTIONS: { tier: DifficultyTier; subtitle: string; badge: string }[] = [
  {
    tier: 'Beginner',
    subtitle: 'Clean architecture, proven pretrained models or tabular ML, and clear MVP scope.',
    badge: 'Foundational',
  },
  {
    tier: 'Intermediate',
    subtitle: 'Full-stack product + custom ML/RAG pipeline, evaluation metrics, and cloud deployment.',
    badge: 'Industry Standard',
  },
  {
    tier: 'Advanced',
    subtitle: 'Research-grade architecture, quantization/XAI/multi-agent pipelines, and ablation benchmarks.',
    badge: 'Honors Track',
  },
];

const DURATION_OPTIONS = ['1–2 months', '3–4 months', '5–6 months', '6–8 months'];
const PROPOSAL_COUNTS: (2 | 3 | 5)[] = [2, 3, 5];

export function IdeaGeneratorView({
  generatedIdeas,
  setGeneratedIdeas,
  savedProjectIds,
  savingProjectId,
  onToggleSave,
  onInspectProject,
  onOpenAuth,
  onOpenProfile,
}: IdeaGeneratorViewProps) {
  const { user, studentProfile } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState<number>(1);
  const [domain, setDomain] = useState<string>('AI');
  const [interests, setInterests] = useState<string>('');
  const [skills, setSkills] = useState<string>('');
  const [preferredTechnologies, setPreferredTechnologies] = useState<string[]>([
    'React',
    'Python',
    'FastAPI',
  ]);
  const [customTech, setCustomTech] = useState<string>('');
  const [difficulty, setDifficulty] = useState<DifficultyTier>('Intermediate');
  const [duration, setDuration] = useState<string>('3–4 months');
  const [proposalCount, setProposalCount] = useState<2 | 3 | 5>(3);

  const [loading, setLoading] = useState<boolean>(false);
  const [loadingPhase, setLoadingPhase] = useState<string>('Analyzing student profile...');
  const [error, setError] = useState<string | null>(null);

  const handleSyncFromProfile = () => {
    if (!user) {
      onOpenAuth('Sign in to sync your saved academic profile from Firestore.');
      return;
    }
    if (!studentProfile) {
      showToast(
        'info',
        'No saved profile found',
        'Fill out your Student Academic Profile first to enable one-click sync.'
      );
      onOpenProfile();
      return;
    }

    if (studentProfile.interests.length > 0) {
      setInterests(studentProfile.interests.join(', '));
      const asTokenText = (value: string) =>
        ` ${value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
      const matchedDomain = DOMAIN_OPTIONS.find((d) => {
        const label = asTokenText(d.label);
        return studentProfile.interests.some((int) => asTokenText(int).includes(label));
      });
      if (matchedDomain) setDomain(matchedDomain.id);
    }
    if (studentProfile.skills.length > 0) {
      setSkills(studentProfile.skills.join(', '));
    }
    if (studentProfile.preferredTechnologies.length > 0) {
      setPreferredTechnologies(studentProfile.preferredTechnologies);
    }
    if (studentProfile.preferredDifficulty) {
      setDifficulty(studentProfile.preferredDifficulty);
    }
    if (studentProfile.availableDuration) {
      setDuration(studentProfile.availableDuration);
    }

    showToast('success', 'Synced from Student Profile', 'Generator fields updated from Firestore.');
  };

  const toggleTech = (tech: string) => {
    setPreferredTechnologies((prev) =>
      prev.includes(tech) ? prev.filter((item) => item !== tech) : [...prev, tech]
    );
  };

  const addCustomTech = () => {
    const cleaned = customTech.trim();
    if (!cleaned) return;
    if (!preferredTechnologies.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      setPreferredTechnologies((prev) => [...prev, cleaned]);
    }
    setCustomTech('');
  };

  const canAdvance = (): boolean => {
    if (step === 1) return Boolean(domain);
    if (step === 2) return interests.trim().length >= 3;
    if (step === 3) return skills.trim().length >= 2;
    return true;
  };

  const handleGenerate = async () => {
    setError(null);
    setLoading(true);

    const phases = [
      'Evaluating skill-to-domain feasibility...',
      'Designing 16-section architectures & DB schemas...',
      'Mapping 12-week sprints & datasets...',
    ];
    let phaseIndex = 0;
    setLoadingPhase(phases[0]);
    const interval = window.setInterval(() => {
      phaseIndex = (phaseIndex + 1) % phases.length;
      setLoadingPhase(phases[phaseIndex]);
    }, 2400);

    try {
      const payload: IdeaGeneratorInput = {
        domain,
        interests: interests.trim() || `Applied ${domain} capstone solution`,
        skills: skills.trim() || 'Python, TypeScript, SQL',
        preferredTechnologies,
        difficulty,
        duration,
        proposalCount,
      };

      const ideas = await generateCapstoneIdeas(payload);
      setGeneratedIdeas(ideas);
      showToast(
        'success',
        `Generated ${ideas.length} capstone blueprints`,
        'Inspect any blueprint or save your favorites to My Projects.'
      );

      const { default: confetti } = await import('canvas-confetti');
      void confetti({
        particleCount: 60,
        spread: 60,
        colors: ['#1B1E4A', '#D21319', '#AFAEA2'],
        origin: { y: 0.65 },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate project ideas.';
      setError(msg);
      showToast('error', 'Generation failed', msg);
    } finally {
      window.clearInterval(interval);
      setLoading(false);
    }
  };

  const progressWidth = `${Math.round((step / 7) * 100)}%`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header & Sync Button */}
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#E5E3DA] pb-6 sm:flex-row sm:items-end">
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[#D21319]">
            STEP {step} OF 7
          </span>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#1B1E4A] sm:text-3xl">
            Capstone Idea &amp; Blueprint Generator
          </h1>
          <p className="mt-1 text-sm text-[#686979]">
            Configure your academic constraints to generate feasibility-scored 16-section blueprints.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncFromProfile}
          className="pm-btn-secondary inline-flex items-center gap-2 self-start px-4 py-2 text-xs font-semibold sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#1B1E4A]" />
          Sync From Student Profile
        </button>
      </div>

      {/* Progress Bar */}
      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-[#686979]">
          <span>CONFIGURATION PROGRESS</span>
          <span className="font-semibold text-[#1B1E4A]">{progressWidth}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[#E5E3DA]">
          <div
            className="h-full bg-[#D21319] transition-all duration-300"
            style={{ width: progressWidth }}
          />
        </div>
      </div>

      {/* Wizard Card */}
      <div className="rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6 sm:p-8">
        {/* Step 1: Domain */}
        {step === 1 && (
          <div>
            <h2 className="font-display text-lg font-bold text-[#1B1E4A]">
              1. Select Your Primary Project Domain
            </h2>
            <p className="mt-1 text-sm text-[#686979]">
              Choose the core engineering or application area for your capstone.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {DOMAIN_OPTIONS.map((item) => {
                const active = domain === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDomain(item.id)}
                    className={`flex flex-col items-start rounded-lg border p-4 text-left transition-colors ${
                      active
                        ? 'border-[#1B1E4A] bg-[#1B1E4A] text-white'
                        : 'border-[#E5E3DA] bg-[#F7F6F1] text-[#1B1E4A] hover:border-[#AFAEA2]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="font-display text-sm font-bold">{item.label}</span>
                      {active && <span className="h-2 w-2 rounded-full bg-[#D21319]" />}
                    </div>
                    <span
                      className={`mt-1.5 text-xs leading-snug ${
                        active ? 'text-[#EFEEE8]/85' : 'text-[#686979]'
                      }`}
                    >
                      {item.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: Academic Interests */}
        {step === 2 && (
          <div>
            <h2 className="font-display text-lg font-bold text-[#1B1E4A]">
              2. Academic &amp; Problem Interests
            </h2>
            <p className="mt-1 text-sm text-[#686979]">
              Describe specific real-world problems, thesis themes, or industries you care about.
            </p>

            <textarea
              rows={4}
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="e.g., Building an explainable clinical triage assistant for rural clinics or real-time leaf disease detection on mobile devices..."
              className="mt-5 w-full rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-4 text-sm text-[#1B1E4A] placeholder-[#686979] focus:border-[#1B1E4A] focus:bg-white"
            />

            <div className="mt-4">
              <span className="block font-mono text-[11px] uppercase tracking-wider text-[#686979]">
                Quick Inspiration Presets
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {INTEREST_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setInterests((prev) => (prev.trim() ? `${prev.trim()}, ${preset}` : preset))
                    }
                    className="rounded-md border border-[#E5E3DA] bg-[#EFEEE8] px-3 py-1.5 text-xs font-medium text-[#1B1E4A] transition-colors hover:border-[#AFAEA2]"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Current Technical Skills */}
        {step === 3 && (
          <div>
            <h2 className="font-display text-lg font-bold text-[#1B1E4A]">
              3. Current Technical Skills
            </h2>
            <p className="mt-1 text-sm text-[#686979]">
              List languages, CS fundamentals, and tools you already know so feasibility scores stay accurate.
            </p>

            <textarea
              rows={4}
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="e.g., Python, TypeScript, React, SQL, basic PyTorch, REST APIs, Git..."
              className="mt-5 w-full rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-4 text-sm text-[#1B1E4A] placeholder-[#686979] focus:border-[#1B1E4A] focus:bg-white"
            />

            <div className="mt-4">
              <span className="block font-mono text-[11px] uppercase tracking-wider text-[#686979]">
                Common Stack Presets
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {SKILL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() =>
                      setSkills((prev) => (prev.trim() ? `${prev.trim()}, ${preset}` : preset))
                    }
                    className="rounded-md border border-[#E5E3DA] bg-[#EFEEE8] px-3 py-1.5 text-xs font-medium text-[#1B1E4A] transition-colors hover:border-[#AFAEA2]"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Preferred Technologies */}
        {step === 4 && (
          <div>
            <h2 className="font-display text-lg font-bold text-[#1B1E4A]">
              4. Preferred Frameworks &amp; Libraries
            </h2>
            <p className="mt-1 text-sm text-[#686979]">
              Select technologies you want included in the project blueprint, or add custom libraries.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {FRAMEWORK_OPTIONS.map((tech) => {
                const selected = preferredTechnologies.includes(tech);
                return (
                  <button
                    key={tech}
                    type="button"
                    onClick={() => toggleTech(tech)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-[#1B1E4A] bg-[#1B1E4A] text-white'
                        : 'border-[#E5E3DA] bg-[#F7F6F1] text-[#1B1E4A] hover:bg-[#EFEEE8]'
                    }`}
                  >
                    {selected && <Check className="h-3.5 w-3.5 text-[#D21319]" />}
                    {tech}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex gap-2">
              <input
                type="text"
                value={customTech}
                onChange={(e) => setCustomTech(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomTech();
                  }
                }}
                placeholder="Add custom framework or library (e.g., ROS2, Kafka, Supabase)"
                className="flex-1 rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] px-3.5 py-2.5 text-sm text-[#1B1E4A] placeholder-[#686979] focus:border-[#1B1E4A] focus:bg-white"
              />
              <button
                type="button"
                onClick={addCustomTech}
                className="pm-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold"
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>

            {preferredTechnologies.length > 0 && (
              <div className="mt-4 rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-3 text-xs text-[#686979]">
                Selected ({preferredTechnologies.length}):{' '}
                <span className="font-mono font-medium text-[#1B1E4A]">
                  {preferredTechnologies.join(', ')}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Step 5: Difficulty */}
        {step === 5 && (
          <div>
            <h2 className="font-display text-lg font-bold text-[#1B1E4A]">
              5. Academic Difficulty Tier
            </h2>
            <p className="mt-1 text-sm text-[#686979]">
              Match architectural complexity to your course rubric or honors expectations.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              {DIFFICULTY_OPTIONS.map((item) => {
                const active = difficulty === item.tier;
                return (
                  <button
                    key={item.tier}
                    type="button"
                    onClick={() => setDifficulty(item.tier)}
                    className={`flex flex-col justify-between rounded-lg border p-5 text-left transition-colors ${
                      active
                        ? 'border-[#1B1E4A] bg-[#1B1E4A] text-white'
                        : 'border-[#E5E3DA] bg-[#F7F6F1] text-[#1B1E4A] hover:border-[#AFAEA2]'
                    }`}
                  >
                    <div>
                      <span
                        className={`inline-block rounded px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                          active
                            ? 'bg-[#D21319] text-white'
                            : 'border border-[#E5E3DA] bg-[#FFFFFF] text-[#686979]'
                        }`}
                      >
                        {item.badge}
                      </span>
                      <h3 className="font-display mt-3 text-base font-bold">{item.tier}</h3>
                      <p
                        className={`mt-2 text-xs leading-relaxed ${
                          active ? 'text-[#EFEEE8]/90' : 'text-[#686979]'
                        }`}
                      >
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 6: Duration */}
        {step === 6 && (
          <div>
            <h2 className="font-display text-lg font-bold text-[#1B1E4A]">
              6. Available Project Duration
            </h2>
            <p className="mt-1 text-sm text-[#686979]">
              Scales roadmap phases, dataset sizing, and deployment complexity to your semester.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {DURATION_OPTIONS.map((opt) => {
                const active = duration === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDuration(opt)}
                    className={`rounded-lg border p-5 text-left transition-colors ${
                      active
                        ? 'border-[#1B1E4A] bg-[#1B1E4A] text-white'
                        : 'border-[#E5E3DA] bg-[#F7F6F1] text-[#1B1E4A] hover:border-[#AFAEA2]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-base font-bold">{opt}</span>
                      {active && <span className="h-2 w-2 rounded-full bg-[#D21319]" />}
                    </div>
                    <div className={`mt-1.5 text-xs ${active ? 'text-[#EFEEE8]/85' : 'text-[#686979]'}`}>
                      {opt === '1–2 months'
                        ? 'Fast sprint / MVP focus'
                        : opt === '3–4 months'
                          ? 'Single-semester capstone'
                          : opt === '5–6 months'
                            ? 'Full production & eval'
                            : 'Two-semester thesis'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 7: Proposal Count & Review */}
        {step === 7 && (
          <div>
            <h2 className="font-display text-lg font-bold text-[#1B1E4A]">
              7. Proposal Count &amp; Review
            </h2>
            <p className="mt-1 text-sm text-[#686979]">
              Choose how many parallel 16-section project blueprints Gemini should synthesize.
            </p>

            <div className="mt-5 grid grid-cols-3 gap-3 sm:max-w-md">
              {PROPOSAL_COUNTS.map((count) => {
                const active = proposalCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setProposalCount(count)}
                    className={`rounded-lg border py-4 text-center transition-colors ${
                      active
                        ? 'border-[#1B1E4A] bg-[#1B1E4A] text-white'
                        : 'border-[#E5E3DA] bg-[#F7F6F1] text-[#1B1E4A] hover:border-[#AFAEA2]'
                    }`}
                  >
                    <div className="font-mono text-2xl font-bold">{count}</div>
                    <div className={`text-[11px] ${active ? 'text-[#EFEEE8]' : 'text-[#686979]'}`}>
                      Blueprints
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Summary Ledger */}
            <div className="mt-6 rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] p-5">
              <div className="border-b border-[#E5E3DA] pb-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#1B1E4A]">
                Blueprint Configuration Summary
              </div>
              <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <dt className="text-xs text-[#686979]">Domain</dt>
                  <dd className="mt-0.5 font-semibold text-[#1B1E4A]">{domain}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#686979]">Difficulty</dt>
                  <dd className="mt-0.5 font-semibold text-[#1B1E4A]">{difficulty}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#686979]">Duration</dt>
                  <dd className="mt-0.5 font-semibold text-[#1B1E4A]">{duration}</dd>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="text-xs text-[#686979]">Academic Interests</dt>
                  <dd className="mt-0.5 text-[#1B1E4A]">{interests || 'Not specified'}</dd>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="text-xs text-[#686979]">Current Skills</dt>
                  <dd className="mt-0.5 text-[#1B1E4A]">{skills || 'Not specified'}</dd>
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="text-xs text-[#686979]">Preferred Technologies</dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {preferredTechnologies.length > 0 ? (
                      preferredTechnologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded border border-[#E5E3DA] bg-[#FFFFFF] px-2 py-0.5 font-mono text-xs text-[#1B1E4A]"
                        >
                          {tech}
                        </span>
                      ))
                    ) : (
                      <span className="text-[#686979]">Flexible stack</span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        )}

        {/* Inline Retryable Error Banner */}
        {error && (
          <div className="mt-6 flex flex-col justify-between gap-3 rounded-lg border border-[#D21319]/40 bg-[#D21319]/5 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5 text-sm text-[#D21319]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void handleGenerate()}
              disabled={loading}
              className="pm-btn-primary inline-flex shrink-0 items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        {/* Wizard Footer Controls */}
        <div className="mt-8 flex items-center justify-between border-t border-[#E5E3DA] pt-5">
          <button
            type="button"
            disabled={step === 1 || loading}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="pm-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>

          {step < 7 ? (
            <button
              type="button"
              disabled={!canAdvance()}
              onClick={() => setStep((s) => Math.min(7, s + 1))}
              className="pm-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold disabled:opacity-40"
            >
              Next Step
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleGenerate()}
              className="pm-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating {proposalCount} Blueprints...
                </>
              ) : (
                <>Generate {proposalCount} Blueprints</>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Loading Progress State */}
      {loading && (
        <div className="mt-8 rounded-[10px] border border-[#E5E3DA] bg-[#FFFFFF] p-6 text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#D21319]" />
          <p className="font-display mt-3 text-sm font-bold text-[#1B1E4A]">{loadingPhase}</p>
          <p className="mt-1 font-mono text-xs text-[#686979]">
            Synthesizing 16 engineering sections via Gemini 2.5 Flash...
          </p>
        </div>
      )}

      {/* Generated Results Grid */}
      {!loading && generatedIdeas.length > 0 && (
        <section className="mt-10" aria-label="Generated capstone blueprints">
          <div className="mb-5 border-b border-[#E5E3DA] pb-3">
            <h2 className="font-display text-xl font-bold text-[#1B1E4A]">
              Generated Capstone Proposals ({generatedIdeas.length})
            </h2>
            <p className="mt-0.5 text-xs text-[#686979]">
              Inspect any 16-section blueprint or save candidates to your Firestore workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {generatedIdeas.map((idea) => (
              <ProjectIdeaCard
                key={idea.id}
                project={idea}
                isSaved={savedProjectIds.has(idea.id)}
                isSaving={savingProjectId === idea.id}
                onToggleSave={onToggleSave}
                onInspect={onInspectProject}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
