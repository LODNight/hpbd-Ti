import type { DialogueBeat, MemoryPhoto, StageConfig, StageId } from './journey';

export interface JourneyValidationResult {
  valid: boolean;
  errors: string[];
}

function isInUnitRange(v: number): boolean {
  return Number.isFinite(v) && v >= 0 && v <= 1;
}

function isValidImageSource(src: string): boolean {
  if (typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:image/')
  );
}

export function validateJourneyConfig(
  stages: StageConfig[],
  dialogues: DialogueBeat[],
  memories: MemoryPhoto[]
): JourneyValidationResult {
  const errors: string[] = [];
  const stageMap = new Map<StageId, StageConfig>();

  if (stages.length === 0) {
    errors.push('JOURNEY_STAGES must contain at least one stage.');
  }

  for (let i = 0; i < stages.length; i++) {
    const s = stages[i];
    if (stageMap.has(s.id)) {
      errors.push(`Duplicate stage ID: "${s.id}".`);
    } else {
      stageMap.set(s.id, s);
    }

    if (!isInUnitRange(s.start) || !isInUnitRange(s.end)) {
      errors.push(`Stage "${s.id}" bounds [${s.start}, ${s.end}] must lie within [0, 1].`);
    }
    if (!(s.start < s.end)) {
      errors.push(`Stage "${s.id}" must satisfy start < end (got ${s.start} >= ${s.end}).`);
    }
    if (i > 0 && Math.abs(s.start - stages[i - 1].end) > 1e-5) {
      errors.push(
        `Stage "${s.id}" start (${s.start}) is not contiguous with previous stage end (${stages[i - 1].end}).`
      );
    }
  }

  if (stages.length > 0) {
    if (Math.abs(stages[0].start - 0) > 1e-5) {
      errors.push(`First stage "${stages[0].id}" must start at 0.`);
    }
    const last = stages[stages.length - 1];
    if (Math.abs(last.end - 1) > 1e-5) {
      errors.push(`Last stage "${last.id}" must end at 1.`);
    }
  }

  const dialogueIds = new Set<string>();
  for (let i = 0; i < dialogues.length; i++) {
    const d = dialogues[i];
    if (dialogueIds.has(d.id)) {
      errors.push(`Duplicate dialogue ID: "${d.id}".`);
    }
    dialogueIds.add(d.id);

    if (!isInUnitRange(d.at)) {
      errors.push(`Dialogue "${d.id}" progress (${d.at}) must lie within [0, 1].`);
    }
    if (!stageMap.has(d.stageId)) {
      errors.push(`Dialogue "${d.id}" references unknown stageId "${d.stageId}".`);
    }
    if (i > 0 && d.at <= dialogues[i - 1].at) {
      errors.push(
        `Dialogue "${d.id}" at (${d.at}) must be strictly greater than previous (${dialogues[i - 1].at}).`
      );
    }
  }

  const memoryIds = new Set<string>();
  for (const m of memories) {
    if (memoryIds.has(m.id)) {
      errors.push(`Duplicate memory ID: "${m.id}".`);
    }
    memoryIds.add(m.id);

    if (!isInUnitRange(m.appearAt)) {
      errors.push(`Memory "${m.id}" appearAt (${m.appearAt}) must lie within [0, 1].`);
    }
    if (!isValidImageSource(m.src)) {
      errors.push(`Memory "${m.id}" has invalid image source: "${m.src}".`);
    }

    const stage = stageMap.get(m.stageId);
    if (!stage) {
      errors.push(`Memory "${m.id}" references unknown stageId "${m.stageId}".`);
    } else if (m.appearAt < stage.start || m.appearAt > stage.end) {
      errors.push(
        `Memory "${m.id}" appearAt (${m.appearAt}) falls outside its stage "${m.stageId}" [${stage.start}, ${stage.end}].`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
