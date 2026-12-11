import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, fireEvent, act, waitFor } from '@testing-library/react';
import { PortraitGuard } from '../PortraitGuard';
import { OpeningHint } from '../OpeningHint';
import { MemoryLightbox } from '../MemoryLightbox';
import { DialogueBar } from '../DialogueBar';
import { journeyStore } from '../../engine/journeyStore';
import { MEMORY_PHOTOS } from '../../data/journey';

function setViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: height });
  fireEvent(window, new Event('resize'));
}

describe('overlay components', () => {
  beforeEach(() => {
    journeyStore.reset();
  });

  it('PortraitGuard shows rotate prompt in portrait and preserves journeyStore.progress on rotate to landscape', () => {
    setViewport(390, 844);
    journeyStore.progress = 0.42;

    const { getByText, queryByText } = render(
      <PortraitGuard>
        <div>Stage Content</div>
      </PortraitGuard>
    );

    expect(getByText(/Xoay ngang điện thoại/i)).toBeInTheDocument();

    act(() => {
      setViewport(844, 390);
    });

    expect(queryByText(/Xoay ngang điện thoại/i)).not.toBeInTheDocument();
    expect(getByText('Stage Content')).toBeInTheDocument();
    expect(journeyStore.progress).toBeCloseTo(0.42, 5);
  });

  it('OpeningHint follows 3-stage intro (waiting -> drag-safe train tap -> ticket reveal -> departure)', async () => {
    const onInteract = vi.fn();
    const { getByText, getByTestId, queryByText, queryByTestId } = render(
      <OpeningHint onInteract={onInteract} />
    );

    // State 1: Waiting Station — shows tap prompt, hides full greeting card
    expect(getByText(/Chạm vào đoàn tàu để nhận vé nhé/i)).toBeInTheDocument();
    expect(queryByText(/Chào em, Ti!/i)).not.toBeInTheDocument();

    // Horizontal swipe on train hitbox must NOT accidentally reveal the ticket
    const hitbox = getByTestId('train-ticket-hitbox');
    fireEvent.pointerDown(hitbox, { clientX: 600, clientY: 320 });
    fireEvent.pointerUp(hitbox, { clientX: 430, clientY: 320 });
    expect(queryByTestId('intro-ticket-card')).not.toBeInTheDocument();

    // Clean tap on train reveals ticket while keeping train stationary
    fireEvent.pointerDown(hitbox, { clientX: 500, clientY: 320 });
    fireEvent.pointerUp(hitbox, { clientX: 502, clientY: 321 });
    expect(onInteract).toHaveBeenCalled();
    expect(getByTestId('intro-ticket-card')).toBeInTheDocument();
    expect(getByText(/Chào em, Ti!/i)).toBeInTheDocument();
    expect(getByText(/Kéo sang trái để bắt đầu/i)).toBeInTheDocument();
    expect(journeyStore.progress).toBe(0);

    // State 3: Departure dismisses the ticket cleanly
    act(() => {
      journeyStore.markJourneyDeparted();
    });

    await waitFor(() => {
      expect(queryByTestId('intro-ticket-card')).not.toBeInTheDocument();
    });
  });

  it('MemoryLightbox locks background drag & pauses scene while open, supports prev/next nav, and falls back on image error (T03, T08)', () => {
    const onClose = vi.fn();
    const onNavigate = vi.fn();
    journeyStore.progress = 0.25;
    const brokenPhoto = { ...MEMORY_PHOTOS[1], src: '/memories/missing-file.jpg' };

    const { getByText, getByTestId, getByAltText, getByLabelText, unmount } = render(
      <MemoryLightbox
        photo={brokenPhoto}
        onClose={onClose}
        onNavigate={onNavigate}
        hasPrev
        hasNext
      />
    );

    expect(journeyStore.isLocked).toBe(true);
    expect(journeyStore.isPhotoOpen).toBe(true);
    expect(journeyStore.isPaused).toBe(true);
    expect(getByText(brokenPhoto.caption)).toBeInTheDocument();
    expect(getByText(brokenPhoto.date)).toBeInTheDocument();

    // Simulate broken image load -> swaps to SVG placeholder fallback
    const img = getByAltText(brokenPhoto.title) as HTMLImageElement;
    fireEvent.error(img);
    expect(img.src.startsWith('data:image/svg+xml')).toBe(true);

    // Next photo button
    fireEvent.click(getByLabelText('Ảnh tiếp theo'));
    expect(onNavigate).toHaveBeenCalledWith(1);

    fireEvent.click(getByTestId('lightbox-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);

    unmount();
    expect(journeyStore.isLocked).toBe(false);
    expect(journeyStore.isPhotoOpen).toBe(false);
    expect(journeyStore.isPaused).toBe(false);
    expect(journeyStore.progress).toBeCloseTo(0.25, 5);
  });

  it('DialogueBar is hidden at start and shows active Part 1 text when progress advances', () => {
    const { queryByTestId, getByTestId } = render(<DialogueBar />);
    expect(queryByTestId('dialogue-bar')).not.toBeInTheDocument();

    act(() => {
      journeyStore.progress = 0.05;
      journeyStore.activeDialogueId = 'b-01';
      journeyStore.notify();
    });

    expect(getByTestId('dialogue-bar')).toBeInTheDocument();
    expect(getByTestId('dialogue-bar').textContent).toContain('khởi đầu nè');
  });
});
