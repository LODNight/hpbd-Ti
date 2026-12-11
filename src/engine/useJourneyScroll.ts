import { useCallback, useEffect, useRef, type RefObject } from 'react';
import {
  advanceEndingTimeline,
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
    if (!journeyStore.hasStarted) {
      journeyStore.hasStarted = true;
    }
    const nextTarget = getAdjacentMilestoneProgress(journeyStore.targetProgress, dir);
    journeyStore.targetProgress = nextTarget;
    journeyStore.direction = dir;
    if (nextTarget < 0.73) {
      journeyStore.birthdayCardDismissed = false;
    }
    if (nextTarget < 0.94) {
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
      if (!journeyStore.hasStarted) {
        journeyStore.hasStarted = true;
        journeyStore.notify();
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
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // jsdom or unsupported pointer capture
      }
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
      }

      const dx = lastX - e.clientX; // dragging left (finger moves right->left) advances journey
      lastX = e.clientX;
      if (Math.abs(dx) < 0.25) return;

      const width = Math.max(el.clientWidth || window.innerWidth || 800, 320);
      // Leisurely full journey across 132 memories: ~72 screen-widths of horizontal drag
      const rawDelta = dx / (width * 72);
      const dampedDelta = applyMilestoneResistance(journeyStore.progress, rawDelta);
      journeyStore.targetProgress = clampProgress(journeyStore.targetProgress + dampedDelta);
      journeyStore.direction = dx > 0 ? 1 : -1;
      if (journeyStore.targetProgress > 0.002) {
        markStarted();
      }
      if (journeyStore.targetProgress < 0.73) {
        journeyStore.birthdayCardDismissed = false;
      }
      if (journeyStore.targetProgress < 0.94) {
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
      const deltaProgress = applyMilestoneResistance(journeyStore.progress, rawDelta * 0.000021);
      journeyStore.targetProgress = clampProgress(journeyStore.targetProgress + deltaProgress);
      if (rawDelta !== 0) {
        journeyStore.direction = rawDelta > 0 ? 1 : -1;
      }
      if (journeyStore.targetProgress > 0.002) {
        markStarted();
      }
      if (journeyStore.targetProgress < 0.73) {
        journeyStore.birthdayCardDismissed = false;
      }
      if (journeyStore.targetProgress < 0.94) {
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

      // Open Birthday Station wish once when arriving near 0.785
      if (
        journeyStore.progress >= 0.778 &&
        journeyStore.progress <= 0.805 &&
        Math.abs(journeyStore.velocity) < 0.0025 &&
        !journeyStore.birthdayCardDismissed &&
        !journeyStore.birthdayCardOpen
      ) {
        journeyStore.birthdayCardOpen = true;
        journeyStore.isLocked = true;
        journeyStore.isPaused = true;
        shouldNotify = true;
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
      journeyStore.doorOpenProgress = nextEnding.doorOpenProgress;
      journeyStore.endingTriggered = nextEnding.endingTriggered;
      journeyStore.endingDismissed = nextEnding.endingDismissed;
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
