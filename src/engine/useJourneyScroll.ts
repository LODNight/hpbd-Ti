import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { CHAPTER_STATIONS } from '../data/journey';
import {
  advanceEndingTimeline,
  advanceStationState,
  applyMilestoneResistance,
  clampProgress,
  getAdjacentMilestoneProgress,
  getDialogueAtProgress,
  getStageAtProgress,
  journeyStore,
  stepInertia,
} from './journeyStore';

export function useJourneyScroll(
  targetRef: RefObject<HTMLElement | null>,
  onFirstDrag?: () => void
): { resetJourney: () => void; stepJourney: (dir: -1 | 1) => void } {
  const onFirstDragRef = useRef(onFirstDrag);
  onFirstDragRef.current = onFirstDrag;

  const resetJourney = useCallback(() => {
    journeyStore.reset();
  }, []);

  const stepJourney = useCallback((dir: -1 | 1) => {
    if (journeyStore.isLocked) return;
    onFirstDragRef.current?.();
    journeyStore.markJourneyDeparted();
    if (journeyStore.activeStationId && journeyStore.stationPhase === 'idle' && dir === 1) {
      journeyStore.departActiveStation();
      return;
    }
    const nextTarget = getAdjacentMilestoneProgress(journeyStore.targetProgress, dir);
    journeyStore.targetProgress = nextTarget;
    journeyStore.direction = dir;
    if (nextTarget < 0.95) {
      journeyStore.endingDismissed = false;
    }
    journeyStore.notify();
  }, []);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    let dragging = false;
    let dragEngaged = false;
    let activePointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const markStarted = () => {
      if (journeyStore.introStage !== 'departed' || !journeyStore.hasStarted) {
        journeyStore.markJourneyDeparted();
        onFirstDragRef.current?.();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (journeyStore.isLocked) return;
      if (dragging) return;
      if (e.button !== 0 && e.button !== undefined && e.button !== -1) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-no-drag]')) return;
      // Unlock Safari iOS AudioContext synchronously inside a trusted pointerdown gesture
      onFirstDragRef.current?.();
      dragging = true;
      dragEngaged = false;
      activePointerId = e.pointerId ?? 1;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || activePointerId !== (e.pointerId ?? 1) || journeyStore.isLocked) return;

      if (!dragEngaged) {
        const absDx = Math.abs(e.clientX - startX);
        const absDy = Math.abs(e.clientY - startY);
        if (absDx + absDy < 4) return;
        // Guard against accidental vertical swipe gestures
        if (absDy > absDx * 1.4) {
          dragging = false;
          activePointerId = null;
          journeyStore.isDragging = false;
          return;
        }
        dragEngaged = true;
        journeyStore.isDragging = true;
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // jsdom or unsupported pointer capture
        }
      }

      const dx = lastX - e.clientX; // dragging left (finger moves right->left) advances journey
      lastX = e.clientX;
      if (Math.abs(dx) < 0.25) return;

      const width = Math.max(el.clientWidth || window.innerWidth || 800, 320);
      // Leisurely full journey across 132 memories, Crystal Cave, outdoor meadow, & 5 stations (~80 screen-widths)
      const rawDelta = dx / (width * 80);
      const dampedDelta = applyMilestoneResistance(journeyStore.progress, rawDelta);
      journeyStore.targetProgress = clampProgress(journeyStore.targetProgress + dampedDelta);
      journeyStore.direction = dx > 0 ? 1 : -1;
      if (journeyStore.targetProgress > 0.002) {
        markStarted();
      }
      if (journeyStore.targetProgress < 0.95) {
        journeyStore.endingDismissed = false;
      }
    };

    const endDrag = (e: PointerEvent) => {
      if (activePointerId !== (e.pointerId ?? 1)) return;
      dragging = false;
      dragEngaged = false;
      activePointerId = null;
      if (journeyStore.isDragging) {
        journeyStore.isDragging = false;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (journeyStore.isLocked) return;
      e.preventDefault();
      const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const deltaProgress = applyMilestoneResistance(journeyStore.progress, rawDelta * 0.000019);
      journeyStore.targetProgress = clampProgress(journeyStore.targetProgress + deltaProgress);
      if (rawDelta !== 0) {
        journeyStore.direction = rawDelta > 0 ? 1 : -1;
      }
      if (journeyStore.targetProgress > 0.002) {
        markStarted();
      }
      if (journeyStore.targetProgress < 0.95) {
        journeyStore.endingDismissed = false;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (journeyStore.isLocked) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepJourney(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepJourney(-1);
      }
    };

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const { next, velocity } = stepInertia(
        journeyStore.progress,
        journeyStore.targetProgress,
        dt
      );
      journeyStore.progress = next;
      journeyStore.velocity = velocity;
      if (Math.abs(velocity) < 0.0005 && !journeyStore.isDragging) {
        journeyStore.direction = 0;
      }

      // Update cached atmosphere palette once per frame for all 3D + audio consumers
      journeyStore.refreshAtmosphere();

      let shouldNotify = false;

      // Advance chapter station arrival / idle / departure state machine
      const prevStationId = journeyStore.activeStationId;
      const prevStationPhase = journeyStore.stationPhase;
      const prevCueSeq = journeyStore.cueSeq;
      const nextStation = advanceStationState(
        {
          activeStationId: journeyStore.activeStationId,
          stationPhase: journeyStore.stationPhase,
          stationIdleElapsed: journeyStore.stationIdleElapsed,
          dismissedStationId: journeyStore.dismissedStationId,
          cueSeq: journeyStore.cueSeq,
          lastStationCue: journeyStore.lastStationCue,
        },
        journeyStore.progress,
        journeyStore.velocity,
        dt
      );
      journeyStore.activeStationId = nextStation.activeStationId;
      journeyStore.stationPhase = nextStation.stationPhase;
      journeyStore.stationIdleElapsed = nextStation.stationIdleElapsed;
      journeyStore.dismissedStationId = nextStation.dismissedStationId;
      journeyStore.cueSeq = nextStation.cueSeq;
      journeyStore.lastStationCue = nextStation.lastStationCue;

      if (nextStation.activeStationId !== prevStationId && nextStation.activeStationId) {
        journeyStore.stationOverlayDismissed = false;
      }
      if (
        nextStation.activeStationId !== prevStationId ||
        nextStation.stationPhase !== prevStationPhase ||
        nextStation.cueSeq !== prevCueSeq
      ) {
        shouldNotify = true;
      }

      // Gently glide train onto platform center once released near a chapter station
      if (
        nextStation.stationPhase === 'arriving' &&
        nextStation.activeStationId &&
        !journeyStore.isDragging
      ) {
        const station = CHAPTER_STATIONS.find((s) => s.id === nextStation.activeStationId);
        if (
          station &&
          Math.abs(journeyStore.targetProgress - station.anchorProgress) <= 0.018 &&
          Math.abs(journeyStore.velocity) < 0.0035
        ) {
          journeyStore.targetProgress +=
            (station.anchorProgress - journeyStore.targetProgress) * 0.16;
        }
      }

      // Advance independent Ending Timeline at Final Station corner
      const prevPhase = journeyStore.endingPhase;
      const prevTriggered = journeyStore.endingTriggered;
      const nextEnding = advanceEndingTimeline(
        {
          endingPhase: journeyStore.endingPhase,
          endingElapsed: journeyStore.endingElapsed,
          doorOpenProgress: journeyStore.doorOpenProgress,
          endingTriggered: journeyStore.endingTriggered,
          endingDismissed: journeyStore.endingDismissed,
        },
        journeyStore.progress,
        journeyStore.velocity,
        dt
      );
      journeyStore.endingPhase = nextEnding.endingPhase;
      journeyStore.endingElapsed = nextEnding.endingElapsed;
      journeyStore.endingTriggered = nextEnding.endingTriggered;
      journeyStore.endingDismissed = nextEnding.endingDismissed;
      if (journeyStore.progress >= 0.962) {
        journeyStore.doorOpenProgress = nextEnding.doorOpenProgress;
      } else if (nextStation.stationPhase === 'idle') {
        journeyStore.doorOpenProgress = Math.min(0.72, journeyStore.doorOpenProgress + dt * 0.9);
      } else {
        journeyStore.doorOpenProgress = Math.max(0, journeyStore.doorOpenProgress - dt * 1.8);
      }
      if (nextEnding.endingPhase !== prevPhase || nextEnding.endingTriggered !== prevTriggered) {
        shouldNotify = true;
      }

      const stageId = getStageAtProgress(journeyStore.progress);
      if (stageId !== journeyStore.activeStageId) {
        journeyStore.activeStageId = stageId;
        shouldNotify = true;
      }

      const beat = getDialogueAtProgress(journeyStore.progress);
      const beatId = beat?.id ?? null;
      if (beatId !== journeyStore.activeDialogueId) {
        journeyStore.activeDialogueId = beatId;
        shouldNotify = true;
      }

      if (shouldNotify) {
        journeyStore.notify();
      }

      rafId = requestAnimationFrame(tick);
    };

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    rafId = requestAnimationFrame(tick);

    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', endDrag);
      el.removeEventListener('pointercancel', endDrag);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      cancelAnimationFrame(rafId);
    };
  }, [targetRef, stepJourney]);

  return { resetJourney, stepJourney };
}
