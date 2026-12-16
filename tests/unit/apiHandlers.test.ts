import { beforeEach, describe, expect, it } from 'vitest';
import {
  HttpError,
  enforceRateLimit,
  resetRateLimitsForTests,
  validateGenerateIdeasInput,
  validateMentorChatBody,
} from '../../server/geminiHandlers';
import { SAMPLE_VISION_PULSE_BLUEPRINT } from '../../src/data/sampleBlueprint';

describe('server API validation, rate limiting & security controls', () => {
  beforeEach(() => {
    resetRateLimitsForTests();
  });

  it('rejects non-object request bodies for idea generation', () => {
    expect(() => validateGenerateIdeasInput(null)).toThrow(HttpError);
    expect(() => validateGenerateIdeasInput(['AI'])).toThrow(HttpError);
  });

  it('requires non-empty domain and enforces length caps', () => {
    expect(() => validateGenerateIdeasInput({ domain: '   ' })).toThrow('domain cannot be empty.');
    expect(() =>
      validateGenerateIdeasInput({
        domain: 'AI',
        interests: 'x'.repeat(2001),
      })
    ).toThrow('interests exceeds maximum length');
  });

  it('normalizes difficulty and proposalCount safely', () => {
    const validated = validateGenerateIdeasInput({
      domain: 'Healthcare',
      difficulty: 'InvalidTier',
      proposalCount: 99,
      preferredTechnologies: ['Python', 'FastAPI'],
    });

    expect(validated.difficulty).toBe('Intermediate');
    expect(validated.proposalCount).toBe(3);
    expect(validated.preferredTechnologies).toEqual(['Python', 'FastAPI']);
  });

  it('validates mentor chat payloads and caps history entries', () => {
    expect(() => validateMentorChatBody({ message: 'hi' })).toThrow(
      'Active project context is required.'
    );
    expect(() =>
      validateMentorChatBody({ project: SAMPLE_VISION_PULSE_BLUEPRINT, message: '   ' })
    ).toThrow('message cannot be empty.');

    const longHistory = Array.from({ length: 30 }, (_, idx) => ({
      id: `m-${idx}`,
      role: idx % 2 === 0 ? ('user' as const) : ('assistant' as const),
      content: `msg ${idx}`,
      timestamp: new Date().toISOString(),
    }));

    const parsed = validateMentorChatBody({
      project: SAMPLE_VISION_PULSE_BLUEPRINT,
      message: 'How should I start?',
      history: longHistory,
    });
    expect(parsed.history).toHaveLength(20);
  });

  it('enforces per-IP rate limits with HTTP 429 and Retry-After', () => {
    for (let i = 0; i < 3; i++) {
      enforceRateLimit('192.0.2.10', 'generate-ideas', 3, 60_000);
    }
    try {
      enforceRateLimit('192.0.2.10', 'generate-ideas', 3, 60_000);
      expect.unreachable('Expected rate limit error');
    } catch (err) {
      expect(err).toBeInstanceOf(HttpError);
      expect((err as HttpError).statusCode).toBe(429);
      expect((err as HttpError).retryAfterSeconds).toBeGreaterThanOrEqual(1);
    }

    // Separate client IP is unaffected
    expect(() => enforceRateLimit('198.51.100.22', 'generate-ideas', 3, 60_000)).not.toThrow();
  });
});
