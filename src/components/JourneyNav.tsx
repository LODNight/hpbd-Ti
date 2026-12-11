import { useEffect, useState } from 'react';
import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { journeyStore } from '../engine/journeyStore';

export function JourneyNav({ onStep }: { onStep: (dir: -1 | 1) => void }) {
  const [visible, setVisible] = useState(
    () => journeyStore.hasStarted && !journeyStore.isLocked && !journeyStore.endingTriggered
  );

  useEffect(() => {
    const sync = () => {
      setVisible(
        journeyStore.hasStarted && !journeyStore.isLocked && !journeyStore.endingTriggered
      );
    };
    sync();
    return journeyStore.subscribe(sync);
  }, []);

  if (!visible) return null;

  return (
    <div
      data-no-drag="true"
      aria-label="Điều hướng chặng"
      className="fixed bottom-[max(0.65rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] z-30 flex items-center gap-1.5"
    >
      <button
        type="button"
        aria-label="Chặng trước"
        onClick={() => onStep(-1)}
        className="dialogue-glass flex h-8 w-8 items-center justify-center rounded-full text-[#2c332e] transition hover:scale-105 active:scale-95"
      >
        <CaretLeftIcon size={16} weight="bold" />
      </button>
      <button
        type="button"
        aria-label="Đi tiếp"
        onClick={() => onStep(1)}
        className="dialogue-glass flex h-8 w-8 items-center justify-center rounded-full text-[#2c332e] transition hover:scale-105 active:scale-95"
      >
        <CaretRightIcon size={16} weight="bold" />
      </button>
    </div>
  );
}
