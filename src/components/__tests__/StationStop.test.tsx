import { describe, it, expect, beforeEach } from 'vitest';
import { render, fireEvent, act, waitFor } from '@testing-library/react';
import { CHAPTER_STATIONS } from '../../data/journey';
import { journeyStore } from '../../engine/journeyStore';
import { StationStop } from '../StationStop';

describe('reusable StationStop component', () => {
  beforeEach(() => {
    journeyStore.reset();
  });

  it('stays hidden while traveling between stations and displays every chapter station cleanly when idle', () => {
    const { queryByTestId, getByTestId, getByText } = render(<StationStop />);
    expect(queryByTestId('station-stop-card')).not.toBeInTheDocument();

    for (const station of CHAPTER_STATIONS) {
      act(() => {
        journeyStore.progress = station.anchorProgress;
        journeyStore.velocity = 0;
        journeyStore.activeStationId = station.id;
        journeyStore.stationPhase = 'idle';
        journeyStore.stationOverlayDismissed = false;
        journeyStore.notify();
      });

      const card = getByTestId('station-stop-card');
      expect(card).toHaveAttribute('data-station-id', station.id);
      expect(getByText(station.stationName)).toBeInTheDocument();
      expect(getByText(station.closingNarration[0])).toBeInTheDocument();
      expect(getByText(station.nextDestinationLabel)).toBeInTheDocument();
    }
  });

  it('triggers exactly one depart cue and glides smoothly into the next chapter when continuing', () => {
    const { getByText } = render(<StationStop />);
    const birthdayStation = CHAPTER_STATIONS.find((s) => s.id === 'station-birthday')!;

    act(() => {
      journeyStore.progress = birthdayStation.anchorProgress;
      journeyStore.activeStationId = birthdayStation.id;
      journeyStore.stationPhase = 'idle';
      journeyStore.cueSeq = 1;
      journeyStore.lastStationCue = { seq: 1, stationId: birthdayStation.id, kind: 'arrive' };
      journeyStore.notify();
    });

    fireEvent.click(getByText(birthdayStation.nextDestinationLabel));

    expect(journeyStore.stationPhase).toBe('departing');
    expect(journeyStore.dismissedStationId).toBe(birthdayStation.id);
    expect(journeyStore.cueSeq).toBe(2);
    expect(journeyStore.lastStationCue).toEqual({
      seq: 2,
      stationId: birthdayStation.id,
      kind: 'depart',
    });
    expect(journeyStore.targetProgress).toBeCloseTo(birthdayStation.departureTargetProgress, 4);
  });

  it('allows collapsing to a corner pill and reopening without blocking navigation', async () => {
    const { queryByTestId, getByLabelText, getByText } = render(<StationStop />);
    const specialStation = CHAPTER_STATIONS.find((s) => s.id === 'station-special')!;

    act(() => {
      journeyStore.progress = specialStation.anchorProgress;
      journeyStore.activeStationId = specialStation.id;
      journeyStore.stationPhase = 'idle';
      journeyStore.notify();
    });

    fireEvent.click(getByLabelText('Thu gọn bảng ga'));
    expect(journeyStore.stationOverlayDismissed).toBe(true);
    await waitFor(() => {
      expect(queryByTestId('station-stop-card')).not.toBeInTheDocument();
    });

    fireEvent.click(getByText(specialStation.stationName));
    expect(journeyStore.stationOverlayDismissed).toBe(false);
    expect(queryByTestId('station-stop-card')).toBeInTheDocument();
  });
});
