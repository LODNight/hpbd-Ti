import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import { AudioToggle } from '../AudioToggle';
import { EndingCard } from '../EndingCard';
import { journeyStore } from '../../engine/journeyStore';
import { ENDING_WISH } from '../../data/journey';

describe('AudioToggle and Stage 5 EndingCard', () => {
  beforeEach(() => {
    journeyStore.reset();
  });

  it('keeps AudioToggle hidden on opening screen until hasStarted becomes true', () => {
    const onToggle = vi.fn();
    const { queryByRole, getByRole } = render(
      <AudioToggle isMuted={false} onToggle={onToggle} />
    );
    expect(queryByRole('button')).not.toBeInTheDocument();

    act(() => {
      journeyStore.hasStarted = true;
      journeyStore.notify();
    });

    const btn = getByRole('button');
    fireEvent.click(btn);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('renders EndingCard with word-by-word spans when endingTriggered and replays cleanly (Review Focus #5)', () => {
    const onReplay = vi.fn(() => journeyStore.reset());
    const { queryByTestId, getByTestId, getByText } = render(
      <EndingCard onReplay={onReplay} />
    );

    expect(queryByTestId('ending-card')).not.toBeInTheDocument();

    act(() => {
      journeyStore.progress = 0.99;
      journeyStore.doorOpenProgress = 0.9;
      journeyStore.endingTriggered = true;
      journeyStore.notify();
    });

    const card = getByTestId('ending-card');
    expect(card).toBeInTheDocument();

    // Every word in the wish lines is rendered as an individual word span
    const totalWords = ENDING_WISH.lines.reduce(
      (sum, line) => sum + line.trim().split(/\s+/).length,
      0
    );
    const wordSpans = card.querySelectorAll('[data-word-index]');
    expect(wordSpans.length).toBe(totalWords);

    fireEvent.click(getByText(ENDING_WISH.replayLabel));
    expect(onReplay).toHaveBeenCalledTimes(1);
    expect(journeyStore.endingTriggered).toBe(false);
    expect(journeyStore.endingPhase).toBe('idle');
    expect(journeyStore.doorOpenProgress).toBe(0);
    expect(journeyStore.progress).toBe(0);
    expect(journeyStore.isPaused).toBe(false);
  });
});
