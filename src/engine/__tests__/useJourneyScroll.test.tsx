import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { useRef } from 'react';
import { useJourneyScroll } from '../useJourneyScroll';
import { journeyStore } from '../journeyStore';

function TestDragSurface({ onFirstDrag }: { onFirstDrag?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const { stepJourney } = useJourneyScroll(ref, onFirstDrag);
  return (
    <div ref={ref} data-testid="stage" style={{ width: 800, height: 400 }}>
      <button type="button" data-testid="step-next" onClick={() => stepJourney(1)}>
        next
      </button>
    </div>
  );
}

describe('useJourneyScroll', () => {
  beforeEach(() => {
    journeyStore.reset();
  });

  it('advances targetProgress on horizontal left drag and unlocks audio on pointerdown', () => {
    const onFirstDrag = vi.fn();
    const { getByTestId } = render(<TestDragSurface onFirstDrag={onFirstDrag} />);
    const el = getByTestId('stage');

    fireEvent.pointerDown(el, { clientX: 500, pointerId: 1, button: 0 });
    expect(onFirstDrag).toHaveBeenCalledTimes(1);

    fireEvent.pointerMove(el, { clientX: 300, pointerId: 1 });
    fireEvent.pointerUp(el, { clientX: 300, pointerId: 1 });

    expect(journeyStore.targetProgress).toBeGreaterThan(0);
    expect(journeyStore.hasStarted).toBe(true);
  });

  it('ignores mouse right-click and ignores drag/wheel when journeyStore.isLocked is true', () => {
    const { getByTestId } = render(<TestDragSurface />);
    const el = getByTestId('stage');

    // Mouse right-click must not initiate drag
    fireEvent.pointerDown(el, { clientX: 500, pointerId: 1, button: 2 });
    fireEvent.pointerMove(el, { clientX: 250, pointerId: 1 });
    expect(journeyStore.targetProgress).toBe(0);

    // Locked modal ignores primary drag and wheel
    journeyStore.targetProgress = 0.25;
    journeyStore.isLocked = true;
    fireEvent.pointerDown(el, { clientX: 500, pointerId: 2, button: 0 });
    fireEvent.pointerMove(el, { clientX: 200, pointerId: 2 });
    fireEvent.pointerUp(el, { clientX: 200, pointerId: 2 });
    fireEvent.wheel(el, { deltaY: 300 });
    expect(journeyStore.targetProgress).toBeCloseTo(0.25, 5);
  });

  it('guards against accidental vertical swipes and supports stepJourney forward', () => {
    const { getByTestId } = render(<TestDragSurface />);
    const el = getByTestId('stage');

    // Vertical swipe (dy >> dx) must not advance progress
    fireEvent.pointerDown(el, { clientX: 400, clientY: 100, pointerId: 3, button: 0 });
    fireEvent.pointerMove(el, { clientX: 405, clientY: 220, pointerId: 3 });
    fireEvent.pointerUp(el, { clientX: 405, clientY: 220, pointerId: 3 });
    expect(journeyStore.targetProgress).toBe(0);

    // stepJourney advances to next milestone and sets direction
    fireEvent.click(getByTestId('step-next'));
    expect(journeyStore.targetProgress).toBeGreaterThan(0);
    expect(journeyStore.hasStarted).toBe(true);
    expect(journeyStore.direction).toBe(1);
  });
});
