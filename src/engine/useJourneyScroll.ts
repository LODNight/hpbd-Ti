import { useCallback, useEffect, useRef, type RefObject } from 'react';
import {
  clampProgress,
  computeStage5DoorProgress,
  getDialogueAtProgress,
  getStageAtProgress,
  journeyStore,
  stepInertia,
} from './journeyStore';

export function useJourneyScroll(
  targetRef: RefObject<HTMLElement | null>,
  onFirstDrag?: () => void
): { resetJourney: () => void } {
  const onFirstDragRef = useRef(onFirstDrag);
  onFirstDragRef.current = onFirstDrag;

  const resetJourney = useCallback(() => {
    journeyStore.targetProgress = 0;
    journeyStore.progress = 0;
    journeyStore.velocity = 0;
    journeyStore.doorOpenProgress = 0;
    journeyStore.endingTriggered = false;
    journeyStore.endingDismissed = false;
    journeyStore.isLocked = false;
    journeyStore.activeStageId = 'station-start';
    journeyStore.activeDialogueId = null;
    journeyStore.notify();
  }, []);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    let dragging = false;
    let activePointerId: number | null = null;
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
      activePointerId = e.pointerId ?? 1;
      lastX = e.clientX;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // jsdom or unsupported pointer capture
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || activePointerId !== (e.pointerId ?? 1) || journeyStore.isLocked) return;
      const dx = lastX - e.clientX; // dragging left (finger moves right->left) advances journey
      lastX = e.clientX;
      if (Math.abs(dx) < 0.25) return;

      const width = Math.max(el.clientWidth || window.innerWidth || 800, 320);
      // Extended leisurely journey: ~18 screen-widths of comfortable horizontal drag (~3.5+ drags per chapter)
      const deltaProgress = dx / (width * 18);
      journeyStore.targetProgress = clampProgress(journeyStore.targetProgress + deltaProgress);
      if (journeyStore.targetProgress > 0.004) {
        markStarted();
      }
      if (journeyStore.targetProgress < 0.9) {
        journeyStore.endingDismissed = false;
      }
    };

    const endDrag = (e: PointerEvent) => {
      if (activePointerId !== (e.pointerId ?? 1)) return;
      dragging = false;
      activePointerId = null;
    };

    const onWheel = (e: WheelEvent) => {
      if (journeyStore.isLocked) return;
      e.preventDefault();
      const rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const deltaProgress = rawDelta * 0.000085;
      journeyStore.targetProgress = clampProgress(journeyStore.targetProgress + deltaProgress);
      if (journeyStore.targetProgress > 0.004) {
        markStarted();
      }
      if (journeyStore.targetProgress < 0.9) {
        journeyStore.endingDismissed = false;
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

      const nextDoor = computeStage5DoorProgress(
        journeyStore.doorOpenProgress,
        journeyStore.progress,
        journeyStore.velocity,
        dt
      );
      journeyStore.doorOpenProgress = nextDoor;

      let shouldNotify = false;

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

      if (
        !journeyStore.endingTriggered &&
        !journeyStore.endingDismissed &&
        journeyStore.doorOpenProgress >= 0.72
      ) {
        journeyStore.endingTriggered = true;
        shouldNotify = true;
      } else if (journeyStore.endingTriggered && journeyStore.progress < 0.9) {
        journeyStore.endingTriggered = false;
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
    rafId = requestAnimationFrame(tick);

    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', endDrag);
      el.removeEventListener('pointercancel', endDrag);
      el.removeEventListener('wheel', onWheel);
      cancelAnimationFrame(rafId);
    };
  }, [targetRef]);

  return { resetJourney };
}
