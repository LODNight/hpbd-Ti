import { describe, it, expect } from 'vitest';
import { JOURNEY_STAGES, DIALOGUE_BEATS, MEMORY_PHOTOS, ENDING_WISH } from '../journey';
import { createMemoryPlaceholderSvg } from '../placeholderArt';
import { validateJourneyConfig } from '../validateJourney';

describe('journey data contract', () => {
  it('covers progress [0, 1] contiguously across station-start, 5 stages, and station-end', () => {
    expect(JOURNEY_STAGES.map((s) => s.id)).toEqual([
      'station-start',
      'meadow',
      'mountains',
      'storm',
      'tunnel',
      'flowers',
      'station-end',
    ]);
    expect(JOURNEY_STAGES[0].start).toBe(0);
    expect(JOURNEY_STAGES[JOURNEY_STAGES.length - 1].end).toBe(1);
    for (let i = 1; i < JOURNEY_STAGES.length; i++) {
      expect(JOURNEY_STAGES[i].start).toBeCloseTo(JOURNEY_STAGES[i - 1].end, 5);
    }
  });

  it('provides at least 3 placeholder memories per middle stage with organic tilt in [-12, 10]', () => {
    const middleStages = ['meadow', 'mountains', 'storm', 'tunnel', 'flowers'] as const;
    for (const stageId of middleStages) {
      const photos = MEMORY_PHOTOS.filter((p) => p.stageId === stageId);
      expect(photos.length).toBeGreaterThanOrEqual(3);
      for (const p of photos) {
        expect(p.tiltDeg).toBeGreaterThanOrEqual(-12);
        expect(p.tiltDeg).toBeLessThanOrEqual(10);
        expect(p.laneY).toBeGreaterThanOrEqual(0.08);
        expect(p.laneY).toBeLessThanOrEqual(0.42);
      }
    }
  });

  it('has dialogue beats ordered by progress and a non-empty short ending wish', () => {
    expect(DIALOGUE_BEATS.length).toBeGreaterThanOrEqual(10);
    for (let i = 1; i < DIALOGUE_BEATS.length; i++) {
      expect(DIALOGUE_BEATS[i].at).toBeGreaterThan(DIALOGUE_BEATS[i - 1].at);
    }
    expect(ENDING_WISH.lines.length).toBeGreaterThanOrEqual(3);
  });

  it('generates valid SVG data URIs for placeholder memory frames', () => {
    const uri = createMemoryPlaceholderSvg(1, 'Kí ức #1', '#7c9a7e');
    expect(uri.startsWith('data:image/svg+xml')).toBe(true);
  });

  it('passes validateJourneyConfig cleanly on production journey data and catches invalid configs', () => {
    const prodResult = validateJourneyConfig(JOURNEY_STAGES, DIALOGUE_BEATS, MEMORY_PHOTOS);
    expect(prodResult).toEqual({ valid: true, errors: [] });

    const invalidResult = validateJourneyConfig(
      [
        ...JOURNEY_STAGES,
        { id: 'meadow', name: 'Dup', start: 0.9, end: 0.8, accentHex: '#000' },
      ],
      [DIALOGUE_BEATS[1], DIALOGUE_BEATS[0]],
      [
        { ...MEMORY_PHOTOS[0], src: '' },
        { ...MEMORY_PHOTOS[0], stageId: 'station-end' },
      ]
    );
    expect(invalidResult.valid).toBe(false);
    expect(invalidResult.errors.length).toBeGreaterThanOrEqual(5);
  });
});
