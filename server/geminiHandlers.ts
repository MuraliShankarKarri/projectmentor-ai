import { GoogleGenAI, Type, type Schema } from '@google/genai';
import type { ChatMessage, IdeaGeneratorInput, ProjectIdea, StudentProfile } from '../src/types/project';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error(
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
  const ai = getGeminiClient();

  const proposalCount = [2, 3, 5].includes(Number(input.proposalCount))
    ? Number(input.proposalCount)
    : 3;

  const prompt = `You are a Principal Engineering Mentor and Capstone Project Architect for final-year CS/Engineering students.
Generate exactly ${proposalCount} distinct, realistic, industry-grade, and academically defensible capstone project blueprints tailored to this student's profile:

- Primary Domain: ${input.domain || 'AI & Software Engineering'}
- Academic Interests: ${input.interests || 'Real-world applied systems with measurable impact'}
- Current Technical Skills: ${input.skills || 'Python, JavaScript/TypeScript, SQL'}
- Preferred Technologies: ${input.preferredTechnologies?.length ? input.preferredTechnologies.join(', ') : 'Flexible modern stack'}
- Target Academic Difficulty: ${input.difficulty || 'Intermediate'}
- Available Duration: ${input.duration || '3–4 months'}

Requirements for EACH of the ${proposalCount} blueprints:
1. Must be genuinely buildable by a final-year student or small capstone team within ${input.duration || '3–4 months'} (avoid vague moonshots).
2. Include concrete datasets (real public datasets from Kaggle, Hugging Face, UCI, PhysioNet, Roboflow, etc.) when applicable.
3. Provide a clear 4-stage system architecture description (Client/Edge -> API/Orchestration -> AI/Compute -> Storage/Telemetry).
4. Provide 4 to 7 realistic phases in \`developmentRoadmap\`, each with concrete, actionable engineering tasks (3–5 tasks per phase).
5. Include concrete \`modules\` (at least 3), \`databaseDesign\` entities with typed field strings (e.g. "id: UUID PK", "created_at: TIMESTAMPTZ") (at least 3), and \`aiMlPipeline\` steps (at least 4).
6. Provide realistic 0–100 feasibility scores matching the student's skills and timeline.
7. Set \`domain\` to "${input.domain}", \`difficulty\` to "${input.difficulty}", and \`timeline\` to "${input.duration}".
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
  const ai = getGeminiClient();

  const { project, studentProfile, message, history = [] } = body;
  if (!project || !project.title) {
    throw new Error('Active project context is required.');
  }
  if (!message || !message.trim()) {
    throw new Error('Message cannot be empty.');
  }

  const profileSection = studentProfile
    ? `Student Profile:
- Name: ${studentProfile.name || 'Student'}
- Degree / Branch: ${studentProfile.degree || 'B.Tech'} in ${studentProfile.branch || 'Computer Science'}
- Experience Level: ${studentProfile.experienceLevel || 'Intermediate'}
- Skills: ${studentProfile.skills?.join(', ') || 'Not specified'}
- Preferred Technologies: ${studentProfile.preferredTechnologies?.join(', ') || 'Not specified'}
- Available Duration: ${studentProfile.availableDuration || project.timeline}
`
    : 'Student Profile: Not yet completed (assume final-year CS/Engineering undergraduate).';

  const systemInstruction = `You are ProjectMentor AI, a strict, supportive, senior engineering capstone advisor.
You are advising the student EXCLUSIVELY on their active capstone project blueprint below. Ground every recommendation, code snippet, dataset choice, architecture suggestion, and viva defense tip in this specific project and the student's actual skill level.

Active Project Blueprint:
- Title: ${project.title}
- Domain: ${project.domain}
- Difficulty: ${project.difficulty}
- Timeline: ${project.timeline}
- Status: ${project.status} (${project.progressPercent}% roadmap complete)
- Summary: ${project.description}
- Problem Statement: ${project.problemStatement}
- Objectives: ${(project.objectives || []).join('; ')}
- Core Features: ${(project.features || []).join('; ')}
- Technology Stack: ${(project.technologyStack || []).join(', ')}
- AI Techniques: ${(project.aiTechniques || []).join(', ')}
- Architecture: ${project.architecture}
- Modules: ${(project.modules || []).map((m) => `${m.name} (${m.purpose})`).join('; ')}
- Database Entities: ${(project.databaseDesign || []).map((d) => `${d.entity}: [${d.fields.join(', ')}]`).join('; ')}
- AI/ML Pipeline: ${(project.aiMlPipeline || []).map((s) => `${s.step} (${s.tools})`).join(' -> ')}
- Datasets: ${(project.datasetSuggestions || []).map((ds) => `${ds.name} (${ds.source})`).join('; ')}
- Roadmap Phases: ${(project.developmentRoadmap || []).map((p) => `${p.phase} (${p.duration}): ${p.tasks.join(', ')}`).join(' | ')}
- Risks: ${(project.risks || []).join('; ')}

${profileSection}

Response Guidelines:
- Be practical, concise, and structured with Markdown headings, bullet lists, and fenced code blocks where helpful.
- Reference the actual modules, database entities, datasets, and stack from the project above rather than generic boilerplate.
- If the student asks about timelines or scope reduction, give concrete MVP cut-lines aligned with their available weeks.`;

  const recentHistory = history.slice(-12).map((item) => ({
    role: item.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: item.content }],
  }));

  const contents = [
    ...recentHistory,
    {
      role: 'user',
      parts: [{ text: message.trim() }],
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
