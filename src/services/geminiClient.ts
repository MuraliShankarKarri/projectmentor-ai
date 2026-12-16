import type {
  AiMlPipelineStep,
  ChatMessage,
  DatabaseEntity,
  DatasetSuggestion,
  IdeaGeneratorInput,
  ProjectFeasibility,
  ProjectIdea,
  ProjectStatus,
  RoadmapPhase,
  SoftwareModule,
  StudentProfile,
} from '../types/project';

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function asStringArray(value: unknown, fallback: string[] = []): string[] {
  if (!Array.isArray(value)) return fallback;
  const cleaned = value
    .map((item) => (typeof item === 'string' ? item.trim() : String(item ?? '').trim()))
    .filter((item) => item.length > 0);
  return cleaned.length > 0 ? cleaned : fallback;
}

function clampScore(value: unknown, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function sanitizeDatasets(value: unknown): DatasetSuggestion[] {
  if (!Array.isArray(value)) {
    return [
      {
        name: 'Public Benchmark Dataset',
        source: 'Kaggle / Hugging Face',
        description: 'Curated open-access dataset suitable for baseline model training and validation.',
      },
    ];
  }
  const items = value
    .map((raw) => {
      const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      return {
        name: asString(obj.name, 'Domain Benchmark Dataset'),
        source: asString(obj.source, 'Open Repository'),
        description: asString(obj.description, 'Annotated dataset for training and evaluation.'),
      };
    })
    .filter((d) => d.name.length > 0);

  return items.length > 0
    ? items
    : [
        {
          name: 'Domain Benchmark Dataset',
          source: 'Kaggle / Hugging Face',
          description: 'Curated open-access dataset for baseline training.',
        },
      ];
}

function sanitizeRoadmap(value: unknown): RoadmapPhase[] {
  if (!Array.isArray(value)) {
    return [
      {
        phase: 'Phase 1: Requirements & Environment Setup',
        duration: 'Weeks 1–2',
        tasks: [
          'Finalize system architecture and API contracts',
          'Set up repository, CI checks, and local dev environment',
          'Collect and inspect baseline dataset',
        ],
      },
      {
        phase: 'Phase 2: Core Backend & Data Layer',
        duration: 'Weeks 3–5',
        tasks: [
          'Implement database schemas and core API endpoints',
          'Build preprocessing and feature engineering pipeline',
        ],
      },
      {
        phase: 'Phase 3: AI/ML Modeling & Frontend Integration',
        duration: 'Weeks 6–9',
        tasks: [
          'Train, tune, and evaluate primary model',
          'Connect interactive UI dashboard with backend services',
        ],
      },
      {
        phase: 'Phase 4: Testing, Deployment & Viva Prep',
        duration: 'Weeks 10–12',
        tasks: [
          'Run automated integration tests and latency benchmarks',
          'Deploy production demo and prepare capstone thesis slides',
        ],
      },
    ];
  }

  const phases = value
    .map((raw, idx) => {
      const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      return {
        phase: asString(obj.phase, `Phase ${idx + 1}`),
        duration: asString(obj.duration, `Weeks ${idx * 2 + 1}–${idx * 2 + 2}`),
        tasks: asStringArray(obj.tasks, ['Complete phase deliverables and verification']),
      };
    })
    .filter((p) => p.tasks.length > 0);

  return phases.length > 0 ? phases : sanitizeRoadmap(null);
}

function sanitizeModules(value: unknown): SoftwareModule[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((raw, idx) => {
      const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      return {
        name: asString(obj.name, `Core Module ${idx + 1}`),
        purpose: asString(obj.purpose, 'Handles core subsystem responsibilities.'),
        components: asStringArray(obj.components, ['Controller', 'Service Layer', 'Validation']),
      };
    })
    .filter((m) => m.name.length > 0);
}

function sanitizeDatabaseDesign(value: unknown): DatabaseEntity[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((raw, idx) => {
      const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      return {
        entity: asString(obj.entity, `entity_${idx + 1}`),
        description: asString(obj.description, 'Persistent domain record.'),
        fields: asStringArray(obj.fields, ['id: UUID PK', 'created_at: TIMESTAMPTZ']),
      };
    })
    .filter((e) => e.entity.length > 0);
}

function sanitizePipeline(value: unknown): AiMlPipelineStep[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((raw, idx) => {
      const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      return {
        step: asString(obj.step, `Step ${idx + 1}`),
        description: asString(obj.description, 'Processes inputs and produces structured outputs.'),
        tools: asString(obj.tools, 'Python, PyTorch / Scikit-Learn'),
      };
    })
    .filter((s) => s.step.length > 0);
}

function sanitizeFeasibility(value: unknown, difficulty: string): ProjectFeasibility {
  const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const complexityDefault =
    difficulty === 'Advanced' ? 84 : difficulty === 'Beginner' ? 48 : 68;

  return {
    skillMatch: clampScore(obj.skillMatch, 82),
    timeFeasibility: clampScore(obj.timeFeasibility, 78),
    datasetAvailability: clampScore(obj.datasetAvailability, 85),
    technicalComplexity: clampScore(obj.technicalComplexity, complexityDefault),
    cost: asString(obj.cost, 'Free / Low-Cost (Open-Source + Free Tier)'),
    aiComplexity: asString(obj.aiComplexity, difficulty || 'Intermediate'),
    demoPotential: asString(obj.demoPotential, 'High — Live interactive web & metrics demo'),
    estimatedDurationWeeks: Math.max(
      4,
      Math.min(36, Number.isFinite(Number(obj.estimatedDurationWeeks)) ? Math.round(Number(obj.estimatedDurationWeeks)) : 12)
    ),
    recommendedTeam: asString(obj.recommendedTeam, '2–3 Final-Year Students'),
  };
}

const VALID_STATUSES: ProjectStatus[] = ['Idea', 'Planning', 'Development', 'Testing', 'Completed'];

export function sanitizeProjectIdea(
  raw: unknown,
  defaults?: { domain?: string; difficulty?: string; timeline?: string }
): ProjectIdea {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const nowIso = new Date().toISOString();
  const difficulty = asString(obj.difficulty, defaults?.difficulty || 'Intermediate');
  const statusRaw = asString(obj.status, 'Idea') as ProjectStatus;
  const status: ProjectStatus = VALID_STATUSES.includes(statusRaw) ? statusRaw : 'Idea';

  const roadmap = sanitizeRoadmap(obj.developmentRoadmap);
  const validTaskKeys = new Set<string>();
  roadmap.forEach((phase, pIdx) => {
    phase.tasks.forEach((_, tIdx) => {
      validTaskKeys.add(`${pIdx}:${tIdx}`);
    });
  });
  const totalTasks = validTaskKeys.size;
  const completedTasks = Array.isArray(obj.completedTasks)
    ? obj.completedTasks.filter(
        (t): t is string => typeof t === 'string' && validTaskKeys.has(t)
      )
    : [];
  const progressPercent =
    totalTasks > 0
      ? Math.min(100, Math.round((completedTasks.length / totalTasks) * 100))
      : 0;

  const uniqueSuffix =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);

  const rawId = asString(obj.id, `proj-${Date.now()}-${uniqueSuffix}`);
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128) || `proj-${Date.now()}-${uniqueSuffix}`;

  return {
    id: safeId,
    title: asString(obj.title, 'Untitled Capstone Project'),
    description: asString(
      obj.description,
      'An applied engineering capstone project with end-to-end architecture and measurable outcomes.'
    ),
    problemStatement: asString(
      obj.problemStatement,
      'Addresses an operational bottleneck using structured engineering and AI-assisted workflows.'
    ),
    objectives: asStringArray(obj.objectives, [
      'Deliver a working end-to-end prototype with measurable validation metrics.',
    ]),
    targetUsers: asStringArray(obj.targetUsers, ['Primary End Users', 'Domain Evaluators']),
    features: asStringArray(obj.features, [
      'Interactive web interface',
      'Core inference and analytics pipeline',
    ]),
    advancedFeatures: asStringArray(obj.advancedFeatures, [
      'Explainability metrics and performance telemetry',
    ]),
    technologyStack: asStringArray(obj.technologyStack, ['TypeScript', 'React', 'Python', 'FastAPI']),
    aiTechniques: asStringArray(obj.aiTechniques, ['Supervised Learning', 'Evaluation Pipeline']),
    datasetSuggestions: sanitizeDatasets(obj.datasetSuggestions),
    architecture: asString(
      obj.architecture,
      'Modular client interface communicating with a REST API orchestration layer, ML inference engine, and persistent relational/document storage.'
    ),
    developmentRoadmap: roadmap,
    testingStrategy: asStringArray(obj.testingStrategy, [
      'Unit and API contract tests',
      'Holdout dataset evaluation and latency benchmarking',
    ]),
    deploymentStrategy: asString(
      obj.deploymentStrategy,
      'Containerized backend deployed on cloud serverless/container runtime with CI/CD checks and frontend static CDN hosting.'
    ),
    difficulty,
    timeline: asString(obj.timeline, defaults?.timeline || '3–4 months'),
    futureImprovements: asStringArray(obj.futureImprovements, [
      'Automated continuous retraining and multi-tenant role controls',
    ]),
    risks: asStringArray(obj.risks, [
      'Dataset distribution shift — mitigate via augmentation and cross-validation.',
    ]),
    nonFunctionalRequirements: asStringArray(obj.nonFunctionalRequirements, [
      'P95 API response latency under 500ms',
      'Role-based access control and input validation',
    ]),
    modules: sanitizeModules(obj.modules),
    databaseDesign: sanitizeDatabaseDesign(obj.databaseDesign),
    aiMlPipeline: sanitizePipeline(obj.aiMlPipeline),
    feasibility: sanitizeFeasibility(obj.feasibility, difficulty),
    completedTasks,
    progressPercent,
    status,
    domain: asString(obj.domain, defaults?.domain || 'Artificial Intelligence'),
    savedAt: typeof obj.savedAt === 'string' ? obj.savedAt : undefined,
    createdAt: asString(obj.createdAt, nowIso),
  };
}

export async function generateCapstoneIdeas(input: IdeaGeneratorInput): Promise<ProjectIdea[]> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 60_000);

  let response: Response;
  try {
    response = await fetch('/api/generate-ideas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Request timed out while generating project ideas. Please retry.');
    }
    throw new Error('Network error while contacting the idea generator API.');
  } finally {
    window.clearTimeout(timeout);
  }

  const payload = (await response.json().catch(() => ({}))) as {
    ideas?: unknown[];
    error?: string;
  };

  if (!response.ok) {
    throw new Error(payload.error || `Idea generation failed (HTTP ${response.status}).`);
  }

  if (!Array.isArray(payload.ideas) || payload.ideas.length === 0) {
    throw new Error('The AI service returned no project blueprints. Please try again.');
  }

  return payload.ideas.map((raw) =>
    sanitizeProjectIdea(raw, {
      domain: input.domain,
      difficulty: input.difficulty,
      timeline: input.duration,
    })
  );
}

export async function askProjectMentor(params: {
  project: ProjectIdea;
  studentProfile: StudentProfile | null;
  message: string;
  history: ChatMessage[];
}): Promise<string> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 45_000);

  let response: Response;
  try {
    response = await fetch('/api/mentor-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('AI mentor request timed out. Please try again.');
    }
    throw new Error('Network error while contacting the AI mentor API.');
  } finally {
    window.clearTimeout(timeout);
  }

  const payload = (await response.json().catch(() => ({}))) as {
    reply?: string;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(payload.error || `Mentor request failed (HTTP ${response.status}).`);
  }

  if (!payload.reply || typeof payload.reply !== 'string') {
    throw new Error('AI mentor returned an empty reply.');
  }

  return payload.reply;
}
