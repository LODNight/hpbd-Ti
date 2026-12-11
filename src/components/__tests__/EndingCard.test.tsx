import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import { AudioToggle } from '../AudioToggle';
import { BirthdayWishModal } from '../BirthdayWishModal';
import { EndingCard } from '../EndingCard';
import { journeyStore } from '../../engine/journeyStore';
import { BIRTHDAY_WISH, ENDING_WISH } from '../../data/journey';

describe('AudioToggle, BirthdayWishModal, and Final Handwritten Letter', () => {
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

  it('shows BirthdayWishModal at Birthday Station and continues onto Part 5 carriage', () => {
    const { queryByTestId, getByTestId, getByText } = render(<BirthdayWishModal />);
    expect(queryByTestId('birthday-wish-card')).not.toBeInTheDocument();

    act(() => {
      journeyStore.progress = 0.785;
      journeyStore.openBirthdayCard();
    });

    expect(getByTestId('birthday-wish-card')).toBeInTheDocument();
    expect(getByText(BIRTHDAY_WISH.title)).toBeInTheDocument();

    fireEvent.click(getByText(BIRTHDAY_WISH.continueLabel));
    expect(journeyStore.birthdayCardOpen).toBe(false);
    expect(journeyStore.birthdayCardDismissed).toBe(true);
    expect(journeyStore.targetProgress).toBeCloseTo(0.805, 4);
  });

  it('prompts with quiet corner folded letter, reveals full handwritten letter on tap, and replays cleanly', () => {
    const onReplay = vi.fn(() => journeyStore.reset());
    const { queryByTestId, getByTestId, getByText } = render(
      <EndingCard onReplay={onReplay} />
    );

    expect(queryByTestId('letter-corner-prompt')).not.toBeInTheDocument();
    expect(queryByTestId('ending-card')).not.toBeInTheDocument();

    act(() => {
      journeyStore.progress = 0.99;
      journeyStore.doorOpenProgress = 1;
      journeyStore.endingPhase = 'letter-ready';
      journeyStore.notify();
    });

    expect(getByTestId('letter-corner-prompt')).toBeInTheDocument();
    fireEvent.click(getByText(ENDING_WISH.promptAction));

    const card = getByTestId('ending-card');
    expect(card).toBeInTheDocument();
    expect(getByText(ENDING_WISH.timestamp)).toBeInTheDocument();
    expect(getByText(ENDING_WISH.closingMain)).toBeInTheDocument();
    expect(card.querySelectorAll('[data-letter-line]').length).toBe(ENDING_WISH.lines.length);

    fireEvent.click(getByText(ENDING_WISH.replayLabel));
    expect(onReplay).toHaveBeenCalledTimes(1);
    expect(journeyStore.endingTriggered).toBe(false);
    expect(journeyStore.endingPhase).toBe('idle');
    expect(journeyStore.doorOpenProgress).toBe(0);
    expect(journeyStore.progress).toBe(0);
    expect(journeyStore.isPaused).toBe(false);
  });
});
