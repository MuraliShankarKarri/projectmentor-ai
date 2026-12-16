import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  askProjectMentor,
  generateCapstoneIdeas,
  sanitizeProjectIdea,
} from '../../src/services/geminiClient';
import { SAMPLE_VISION_PULSE_BLUEPRINT } from '../../src/data/sampleBlueprint';

describe('geminiClient sanitization & network guards', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sanitizes malformed or partial project payloads with bounded feasibility scores', () => {
    const cleaned = sanitizeProjectIdea(
      {
        title: '   Edge Crop Scanner   ',
        feasibility: {
          skillMatch: 145,
          timeFeasibility: -20,
          datasetAvailability: 'NaN',
          technicalComplexity: 72.6,
          estimatedDurationWeeks: 200,
        },
        status: 'InvalidStatus',
        developmentRoadmap: [
          { phase: 'Phase 1', duration: 'Weeks 1-2', tasks: ['Task A', 'Task B'] },
        ],
        completedTasks: ['0:0'],
      },
      { domain: 'Agriculture', difficulty: 'Intermediate', timeline: '3–4 months' }
    );

    expect(cleaned.title).toBe('Edge Crop Scanner');
    expect(cleaned.feasibility.skillMatch).toBe(100);
    expect(cleaned.feasibility.timeFeasibility).toBe(0);
    expect(cleaned.feasibility.datasetAvailability).toBe(85);
    expect(cleaned.feasibility.technicalComplexity).toBe(73);
    expect(cleaned.feasibility.estimatedDurationWeeks).toBe(36);
    expect(cleaned.status).toBe('Idea');
    expect(cleaned.progressPercent).toBe(50);
    expect(cleaned.domain).toBe('Agriculture');
  });

  it('strips path separators from project id to prevent Firestore path traversal', () => {
    const cleaned = sanitizeProjectIdea({ id: '../../users/victim/projects/pwn' });
    expect(cleaned.id).not.toContain('/');
    expect(cleaned.id).not.toContain('.');
  });

  it('throws user-friendly error when generateCapstoneIdeas returns HTTP 429', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        json: async () => ({ error: 'Too many requests. Please wait a moment.' }),
      })
    );

    await expect(
      generateCapstoneIdeas({
        domain: 'AI',
        interests: 'Healthcare triage',
        skills: 'Python',
        preferredTechnologies: ['FastAPI'],
        difficulty: 'Intermediate',
        duration: '3–4 months',
        proposalCount: 2,
      })
    ).rejects.toThrow('Too many requests. Please wait a moment.');
  });

  it('returns sanitized ideas on valid generateCapstoneIdeas response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          ideas: [{ title: 'Smart Grid Forecaster', domain: 'Sustainability' }],
        }),
      })
    );

    const result = await generateCapstoneIdeas({
      domain: 'Sustainability',
      interests: 'Grid forecasting',
      skills: 'Python, PyTorch',
      preferredTechnologies: [],
      difficulty: 'Advanced',
      duration: '5–6 months',
      proposalCount: 2,
    });

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Smart Grid Forecaster');
    expect(result[0].developmentRoadmap.length).toBeGreaterThan(0);
  });

  it('rejects empty mentor replies safely', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ reply: '' }),
      })
    );

    await expect(
      askProjectMentor({
        project: SAMPLE_VISION_PULSE_BLUEPRINT,
        studentProfile: null,
        message: 'How should I start?',
        history: [],
      })
    ).rejects.toThrow('AI mentor returned an empty reply.');
  });
});
