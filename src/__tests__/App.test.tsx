import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { journeyStore } from '../engine/journeyStore';

vi.mock('../scene/StageScene', () => ({
  StageScene: () => <div data-testid="mock-stage-scene" />,
}));

import App from '../App';

function setViewport(width: number, height: number) {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: height });
  fireEvent(window, new Event('resize'));
}

describe('App integration', () => {
  beforeEach(() => {
    journeyStore.reset();
  });

  it('shows only minimal opening drag hint on landscape start (no audio toggle, no dialogue, no ending card)', () => {
    setViewport(844, 390);
    const { getByText, queryByTestId, queryByLabelText } = render(<App />);

    expect(getByText(/Kéo sang trái để bắt đầu/i)).toBeInTheDocument();
    expect(queryByLabelText(/Tắt âm thanh|Bật âm thanh/i)).not.toBeInTheDocument();
    expect(queryByTestId('dialogue-bar')).not.toBeInTheDocument();
    expect(queryByTestId('ending-card')).not.toBeInTheDocument();
  });

  it('shows PortraitGuard when opened in portrait mode on mobile', () => {
    setViewport(390, 844);
    const { getByText } = render(<App />);
    expect(getByText(/Xoay ngang điện thoại/i)).toBeInTheDocument();
  });
});
