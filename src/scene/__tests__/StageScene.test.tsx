import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import * as deviceProfile from '../../engine/deviceProfile';
import { StageScene } from '../StageScene';

describe('StageScene WebGL fallback (T09)', () => {
  it('renders graceful non-WebGL fallback when WebGL is unsupported', () => {
    const spy = vi.spyOn(deviceProfile, 'isWebGLSupported').mockReturnValue(false);
    try {
      const { getByTestId } = render(<StageScene />);
      expect(getByTestId('webgl-fallback')).toBeInTheDocument();
      expect(getByTestId('webgl-fallback').textContent).toContain('WebGL');
    } finally {
      spy.mockRestore();
    }
  });
});
