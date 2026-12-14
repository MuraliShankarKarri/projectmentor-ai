import { GoogleGenAI, Type, type Schema } from '@google/genai';
import type { ChatMessage, IdeaGeneratorInput, ProjectIdea, StudentProfile } from '../src/types/project';

export class RequestValidationError extends Error {}
export class MissingApiKeyError extends Error {}

function boundedText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function boundedStringList(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLength))
    .filter((item) => item.length > 0);
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new MissingApiKeyError(
      'Server configuration error: GEMINI_API_KEY is not configured in the server environment.'
    );
  }
  return new GoogleGenAI({ apiKey });
}

const projectBlueprintItemSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    title: { type: Type.STRING },
    description: { type: Type.STRING },
    problemStatement: { type: Type.STRING },
    objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
    targetUsers: { type: Type.ARRAY, items: { type: Type.STRING } },
    features: { type: Type.ARRAY, items: { type: Type.STRING } },
    advancedFeatures: { type: Type.ARRAY, items: { type: Type.STRING } },
    technologyStack: { type: Type.ARRAY, items: { type: Type.STRING } },
    aiTechniques: { type: Type.ARRAY, items: { type: Type.STRING } },
    datasetSuggestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          source: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: ['name', 'source', 'description'],
      },
    },
    architecture: { type: Type.STRING },
    developmentRoadmap: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phase: { type: Type.STRING },
          duration: { type: Type.STRING },
          tasks: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['phase', 'duration', 'tasks'],
      },
    },
    testingStrategy: { type: Type.ARRAY, items: { type: Type.STRING } },
    deploymentStrategy: { type: Type.STRING },
    difficulty: { type: Type.STRING },
    timeline: { type: Type.STRING },
    futureImprovements: { type: Type.ARRAY, items: { type: Type.STRING } },
    risks: { type: Type.ARRAY, items: { type: Type.STRING } },
    nonFunctionalRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
    modules: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          purpose: { type: Type.STRING },
          components: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['name', 'purpose', 'components'],
      },
    },
    databaseDesign: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          entity: { type: Type.STRING },
          description: { type: Type.STRING },
          fields: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['entity', 'description', 'fields'],
      },
    },
    aiMlPipeline: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          step: { type: Type.STRING },
          description: { type: Type.STRING },
          tools: { type: Type.STRING },
        },
        required: ['step', 'description', 'tools'],
      },
    },
    feasibility: {
      type: Type.OBJECT,
      properties: {
        skillMatch: { type: Type.NUMBER },
        timeFeasibility: { type: Type.NUMBER },
        datasetAvailability: { type: Type.NUMBER },
        technicalComplexity: { type: Type.NUMBER },
        cost: { type: Type.STRING },
        aiComplexity: { type: Type.STRING },
        demoPotential: { type: Type.STRING },
        estimatedDurationWeeks: { type: Type.NUMBER },
        recommendedTeam: { type: Type.STRING },
      },
      required: [
        'skillMatch',
        'timeFeasibility',
        'datasetAvailability',
        'technicalComplexity',
        'cost',
        'aiComplexity',
        'demoPotential',
        'estimatedDurationWeeks',
        'recommendedTeam',
      ],
    },
    domain: { type: Type.STRING },
  },
  required: [
    'id',
    'title',
    'description',
    'problemStatement',
    'objectives',
    'targetUsers',
    'features',
    'advancedFeatures',
    'technologyStack',
    'aiTechniques',
    'datasetSuggestions',
    'architecture',
    'developmentRoadmap',
    'testingStrategy',
    'deploymentStrategy',
    'difficulty',
    'timeline',
    'futureImprovements',
    'risks',
    'nonFunctionalRequirements',
    'modules',
    'databaseDesign',
    'aiMlPipeline',
    'feasibility',
    'domain',
  ],
};

const ideasResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    ideas: {
      type: Type.ARRAY,
      items: projectBlueprintItemSchema,
    },
  },
  required: ['ideas'],
};

export async function handleGenerateIdeas(input: IdeaGeneratorInput): Promise<{ ideas: unknown[] }> {
  if (!input || typeof input !== 'object') {
    throw new RequestValidationError('Request body must be a JSON object.');
  }

  const proposalCount = [2, 3, 5].includes(Number(input.proposalCount))
    ? Number(input.proposalCount)
    : 3;

  const domain = boundedText(input.domain, 120);
  const interests = boundedText(input.interests, 2000);
  const skills = boundedText(input.skills, 2000);
  const technologies = boundedStringList(input.preferredTechnologies, 20, 60);
  const difficulty = boundedText(input.difficulty, 40);
  const duration = boundedText(input.duration, 60);

  const ai = getGeminiClient();

  const prompt = `You are a Principal Engineering Mentor and Capstone Project Architect for final-year CS/Engineering students.
Generate exactly ${proposalCount} distinct, realistic, industry-grade, and academically defensible capstone project blueprints tailored to this student's profile:

- Primary Domain: ${domain || 'AI & Software Engineering'}
- Academic Interests: ${interests || 'Real-world applied systems with measurable impact'}
- Current Technical Skills: ${skills || 'Python, JavaScript/TypeScript, SQL'}
- Preferred Technologies: ${technologies.length ? technologies.join(', ') : 'Flexible modern stack'}
- Target Academic Difficulty: ${difficulty || 'Intermediate'}
- Available Duration: ${duration || '3–4 months'}

Requirements for EACH of the ${proposalCount} blueprints:
1. Must be genuinely buildable by a final-year student or small capstone team within ${duration || '3–4 months'} (avoid vague moonshots).
2. Include concrete datasets (real public datasets from Kaggle, Hugging Face, UCI, PhysioNet, Roboflow, etc.) when applicable.
3. Provide a clear 4-stage system architecture description (Client/Edge -> API/Orchestration -> AI/Compute -> Storage/Telemetry).
4. Provide 4 to 7 realistic phases in \`developmentRoadmap\`, each with concrete, actionable engineering tasks (3–5 tasks per phase).
5. Include concrete \`modules\` (at least 3), \`databaseDesign\` entities with typed field strings (e.g. "id: UUID PK", "created_at: TIMESTAMPTZ") (at least 3), and \`aiMlPipeline\` steps (at least 4).
6. Provide realistic 0–100 feasibility scores matching the student's skills and timeline.
7. Set \`domain\` to "${domain}", \`difficulty\` to "${difficulty}", and \`timeline\` to "${duration}".
8. Return strictly valid JSON matching the schema with an \`ideas\` array of length ${proposalCount}.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: ideasResponseSchema,
      temperature: 0.7,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }

  let parsed: { ideas?: unknown[] };
  try {
    parsed = JSON.parse(text) as { ideas?: unknown[] };
  } catch {
    throw new Error('Failed to parse structured JSON response from Gemini.');
  }

  if (!Array.isArray(parsed.ideas) || parsed.ideas.length === 0) {
    throw new Error('Gemini did not return any project ideas.');
  }

  return { ideas: parsed.ideas };
}

export interface MentorChatRequestBody {
  project: ProjectIdea;
  studentProfile?: StudentProfile | null;
  message: string;
  history?: ChatMessage[];
}

export async function handleMentorChat(body: MentorChatRequestBody): Promise<{ reply: string }> {
  if (!body || typeof body !== 'object') {
    throw new RequestValidationError('Request body must be a JSON object.');
  }

  const { project, studentProfile } = body;
  if (!project || typeof project !== 'object' || !boundedText(project.title, 300)) {
    throw new RequestValidationError('Active project context is required.');
  }

  const message = boundedText(body.message, 4000);
  if (!message) {
    throw new RequestValidationError('Message cannot be empty.');
  }

  const ai = getGeminiClient();

  const asText = (value: unknown, maxLength: number): string => boundedText(value, maxLength);
  const asList = (value: unknown, maxItems: number): string[] =>
    boundedStringList(value, maxItems, 400);
  const asRecords = (value: unknown): Record<string, unknown>[] =>
    Array.isArray(value)
      ? value.filter(
          (item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object'
        )
      : [];

  const profileSection = studentProfile
    ? `Student Profile:
- Name: ${asText(studentProfile.name, 120) || 'Student'}
- Degree / Branch: ${asText(studentProfile.degree, 120) || 'B.Tech'} in ${asText(studentProfile.branch, 120) || 'Computer Science'}
- Experience Level: ${asText(studentProfile.experienceLevel, 80) || 'Intermediate'}
- Skills: ${asList(studentProfile.skills, 100).join(', ') || 'Not specified'}
- Preferred Technologies: ${asList(studentProfile.preferredTechnologies, 100).join(', ') || 'Not specified'}
- Available Duration: ${asText(studentProfile.availableDuration, 80) || asText(project.timeline, 120)}
`
    : 'Student Profile: Not yet completed (assume final-year CS/Engineering undergraduate).';

  const systemInstruction = `You are ProjectMentor AI, a strict, supportive, senior engineering capstone advisor.
You are advising the student EXCLUSIVELY on their active capstone project blueprint below. Ground every recommendation, code snippet, dataset choice, architecture suggestion, and viva defense tip in this specific project and the student's actual skill level.

Active Project Blueprint:
- Title: ${asText(project.title, 300)}
- Domain: ${asText(project.domain, 150)}
- Difficulty: ${asText(project.difficulty, 80)}
- Timeline: ${asText(project.timeline, 120)}
- Status: ${asText(project.status, 40)} (${Number.isFinite(Number(project.progressPercent)) ? Math.round(Number(project.progressPercent)) : 0}% roadmap complete)
- Summary: ${asText(project.description, 15000)}
- Problem Statement: ${asText(project.problemStatement, 15000)}
- Objectives: ${asList(project.objectives, 50).join('; ')}
- Core Features: ${asList(project.features, 100).join('; ')}
- Technology Stack: ${asList(project.technologyStack, 100).join(', ')}
- AI Techniques: ${asList(project.aiTechniques, 50).join(', ')}
- Architecture: ${asText(project.architecture, 25000)}
- Modules: ${asRecords(project.modules).map((m) => `${String(m.name ?? '')} (${String(m.purpose ?? '')})`).join('; ')}
- Database Entities: ${asRecords(project.databaseDesign).map((d) => `${String(d.entity ?? '')}: [${asList(d.fields, 100).join(', ')}]`).join('; ')}
- AI/ML Pipeline: ${asRecords(project.aiMlPipeline).map((s) => `${String(s.step ?? '')} (${String(s.tools ?? '')})`).join(' -> ')}
- Datasets: ${asRecords(project.datasetSuggestions).map((ds) => `${String(ds.name ?? '')} (${String(ds.source ?? '')})`).join('; ')}
- Roadmap Phases: ${asRecords(project.developmentRoadmap).map((p) => `${String(p.phase ?? '')} (${String(p.duration ?? '')}): ${asList(p.tasks, 20).join(', ')}`).join(' | ')}
- Risks: ${asList(project.risks, 50).join('; ')}

${profileSection}

Response Guidelines:
- Be practical, concise, and structured with Markdown headings, bullet lists, and fenced code blocks where helpful.
- Reference the actual modules, database entities, datasets, and stack from the project above rather than generic boilerplate.
- If the student asks about timelines or scope reduction, give concrete MVP cut-lines aligned with their available weeks.`;

  const history = Array.isArray(body.history) ? body.history : [];
  const recentHistory = history
    .slice(-12)
    .map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: boundedText(item.content, 4000) }],
    }))
    .filter((item) => item.parts[0].text.length > 0);

  const contents = [
    ...recentHistory,
    {
      role: 'user',
      parts: [{ text: message }],
    },
  ];

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents,
    config: {
      systemInstruction,
      temperature: 0.5,
    },
  });

  const reply = response.text?.trim();
  if (!reply) {
    throw new Error('Mentor returned an empty response.');
  }

  return { reply };
}
