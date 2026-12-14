export type ProjectStatus = 'Idea' | 'Planning' | 'Development' | 'Testing' | 'Completed';

export type DifficultyTier = 'Beginner' | 'Intermediate' | 'Advanced';

export type AppView = 'home' | 'generator' | 'blueprint' | 'dashboard';

export interface ProjectFeasibility {
  skillMatch: number; // 0-100
  timeFeasibility: number; // 0-100
  datasetAvailability: number; // 0-100
  technicalComplexity: number; // 0-100
  cost: string;
  aiComplexity: string;
  demoPotential: string;
  estimatedDurationWeeks: number;
  recommendedTeam: string;
}

export interface DatasetSuggestion {
  name: string;
  source: string;
  description: string;
}

export interface RoadmapPhase {
  phase: string;
  duration: string;
  tasks: string[];
}

export interface SoftwareModule {
  name: string;
  purpose: string;
  components: string[];
}

export interface DatabaseEntity {
  entity: string;
  description: string;
  fields: string[];
}

export interface AiMlPipelineStep {
  step: string;
  description: string;
  tools: string;
}

export interface ProjectIdea {
  // Core
  id: string;
  title: string;
  description: string;
  problemStatement: string;
  objectives: string[];
  targetUsers: string[];
  features: string[];
  advancedFeatures: string[];
  technologyStack: string[];
  aiTechniques: string[];
  datasetSuggestions: DatasetSuggestion[];
  architecture: string;
  developmentRoadmap: RoadmapPhase[];
  testingStrategy: string[];
  deploymentStrategy: string;
  difficulty: string;
  timeline: string;
  futureImprovements: string[];
  risks: string[];

  // Extended Blueprint
  nonFunctionalRequirements: string[];
  modules: SoftwareModule[];
  databaseDesign: DatabaseEntity[];
  aiMlPipeline: AiMlPipelineStep[];
  feasibility: ProjectFeasibility;

  // Tracking & Metadata
  completedTasks: string[];
  progressPercent: number;
  status: ProjectStatus;
  domain: string;
  savedAt?: string;
  createdAt: string;
}

export interface StudentProfile {
  name: string;
  degree: string;
  branch: string;
  skills: string[];
  interests: string[];
  preferredTechnologies: string[];
  experienceLevel: string;
  availableDuration: string;
  preferredDifficulty: DifficultyTier;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface IdeaGeneratorInput {
  domain: string;
  interests: string;
  skills: string;
  preferredTechnologies: string[];
  difficulty: DifficultyTier;
  duration: string;
  proposalCount: 2 | 3 | 5;
}

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}
