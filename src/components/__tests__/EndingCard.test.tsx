import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import { AudioToggle } from '../AudioToggle';
import { EndingCard } from '../EndingCard';
import { journeyStore } from '../../engine/journeyStore';
import { ENDING_WISH } from '../../data/journey';

describe('AudioToggle, volume control, and Final Handwritten Letter', () => {
  beforeEach(() => {
    journeyStore.reset();
  });

  it('keeps AudioToggle hidden at opening screen and supports mute + volume slider once started', () => {
    const onToggle = vi.fn();
    const onVolumeChange = vi.fn();
    const { queryByRole, getByLabelText } = render(
      <AudioToggle
        isMuted={false}
        volume={0.8}
        onToggle={onToggle}
        onVolumeChange={onVolumeChange}
      />
    );
    expect(queryByRole('button')).not.toBeInTheDocument();

    act(() => {
      journeyStore.hasStarted = true;
      journeyStore.notify();
    });

    fireEvent.click(getByLabelText('Tắt âm thanh'));
    expect(onToggle).toHaveBeenCalledTimes(1);

    fireEvent.click(getByLabelText('Chỉnh âm lượng'));
    const slider = getByLabelText('Âm lượng') as HTMLInputElement;
    fireEvent.change(slider, { target: { value: '0.45' } });
    expect(onVolumeChange).toHaveBeenCalledWith(0.45);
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
