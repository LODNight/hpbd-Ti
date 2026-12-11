import { describe, it, expect } from 'vitest';
import {
  BIRTHDAY_WISH,
  CHAPTER_STATIONS,
  DIALOGUE_BEATS,
  ENDING_WISH,
  JOURNEY_STAGES,
  MEMORY_PHOTOS,
  OPENING_GREETING,
  SPATIAL_SEGMENTS,
} from '../journey';
import { createMemoryPlaceholderSvg } from '../placeholderArt';
import { validateJourneyConfig } from '../validateJourney';

describe('journey data contract', () => {
  it('covers progress [0, 1] contiguously across all 9 narrative segments', () => {
    expect(JOURNEY_STAGES.map((s) => s.id)).toEqual([
      'station-start',
      'meadow',
      'mountains',
      'storm',
      'tunnel',
      'flowers',
      'birthday',
      'special',
      'station-end',
    ]);
    expect(JOURNEY_STAGES[0].start).toBe(0);
    expect(JOURNEY_STAGES[JOURNEY_STAGES.length - 1].end).toBe(1);
    for (let i = 1; i < JOURNEY_STAGES.length; i++) {
      expect(JOURNEY_STAGES[i].start).toBeCloseTo(JOURNEY_STAGES[i - 1].end, 5);
    }
  });

  it('includes all 132 real media items distributed by chapter with organic tilt and laneY', () => {
    expect(MEMORY_PHOTOS).toHaveLength(132);
    const expectedCounts = {
      meadow: 16,
      mountains: 16,
      storm: 16,
      tunnel: 10,
      flowers: 27,
      birthday: 18,
      special: 29,
    } as const;

    for (const [stageId, expectedCount] of Object.entries(expectedCounts)) {
      const items = MEMORY_PHOTOS.filter((p) => p.stageId === stageId);
      expect(items).toHaveLength(expectedCount);
      for (const p of items) {
        expect(p.tiltDeg).toBeGreaterThanOrEqual(-12);
        expect(p.tiltDeg).toBeLessThanOrEqual(10);
        expect(p.laneY).toBeGreaterThanOrEqual(0.08);
        expect(p.laneY).toBeLessThanOrEqual(0.42);
      }
    }
  });

  it('contains verbatim opening greeting, dialogue beats in order, birthday wish, and handwritten letter', () => {
    expect(OPENING_GREETING.lines).toHaveLength(5);
    expect(BIRTHDAY_WISH.lines).toHaveLength(5);
    expect(ENDING_WISH.preTimestampLines).toHaveLength(3);
    expect(ENDING_WISH.lines).toHaveLength(12);
    expect(ENDING_WISH.timestamp).toBe('12/12 — 03:20');

    expect(DIALOGUE_BEATS.length).toBe(24);
    for (let i = 1; i < DIALOGUE_BEATS.length; i++) {
      expect(DIALOGUE_BEATS[i].at).toBeGreaterThan(DIALOGUE_BEATS[i - 1].at);
    }

    expect(CHAPTER_STATIONS).toHaveLength(5);
    const expectedTitles = [
      'GA KHỞI ĐẦU',
      'GA NHỮNG VẤT VẢ',
      'GA NIỀM VUI CỦA EM',
      'GA SINH NHẬT',
      'GA NHỮNG KHOẢNH KHẮC ĐẶC BIỆT',
    ];
    expect(CHAPTER_STATIONS.map((s) => s.stationName)).toEqual(expectedTitles);

    const stageIds = new Set(JOURNEY_STAGES.map((s) => s.id));
    for (let i = 0; i < CHAPTER_STATIONS.length; i++) {
      const s = CHAPTER_STATIONS[i];
      expect(stageIds.has(s.chapterId)).toBe(true);
      expect(stageIds.has(s.nextChapterId)).toBe(true);
      expect(s.approachStart).toBeLessThan(s.entryBoundary);
      expect(s.entryBoundary).toBeLessThan(s.anchorProgress);
      expect(s.anchorProgress).toBeLessThan(s.exitBoundary);
      expect(s.exitBoundary).toBeLessThan(s.revealEnd);
      expect(s.departureTargetProgress).toBeGreaterThanOrEqual(s.exitBoundary);
      if (i > 0) {
        expect(s.anchorProgress).toBeGreaterThan(CHAPTER_STATIONS[i - 1].anchorProgress);
      }
    }
    expect(CHAPTER_STATIONS[4].leadsToFinalLetter).toBe(true);
    expect(CHAPTER_STATIONS[4].nextChapterId).toBe('station-end');

    expect(SPATIAL_SEGMENTS.map((seg) => seg.id)).toEqual([
      'crystal-cave',
      'cave-exit',
      'c3-outdoor',
    ]);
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
