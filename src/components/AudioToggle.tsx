import { useEffect, useState } from 'react';
import { SlidersHorizontalIcon, SpeakerHighIcon, SpeakerSlashIcon } from '@phosphor-icons/react';
import { journeyStore } from '../engine/journeyStore';

export function AudioToggle({
  isMuted,
  volume = 1,
  onToggle,
  onVolumeChange,
}: {
  isMuted: boolean;
  volume?: number;
  onToggle: () => void;
  onVolumeChange?: (volume: number) => void;
}) {
  const [visible, setVisible] = useState(
    () => journeyStore.hasStarted || journeyStore.introStage !== 'waiting'
  );
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const sync = () => {
      setVisible(journeyStore.hasStarted || journeyStore.introStage !== 'waiting');
    };
    sync();
    return journeyStore.subscribe(sync);
  }, []);

  // Keep initial waiting station strictly minimal until Ti interacts with the train or drags
  if (!visible) return null;

  return (
    <div
      data-no-drag="true"
      className="fixed right-[max(0.75rem,env(safe-area-inset-right))] top-[max(0.75rem,env(safe-area-inset-top))] z-30 flex items-center gap-1.5"
    >
      {expanded && onVolumeChange && (
        <div className="dialogue-glass flex h-9 items-center gap-2 rounded-full px-3">
          <input
            type="range"
            aria-label="Âm lượng"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="h-1.5 w-20 cursor-pointer accent-[#4e6b5b]"
          />
        </div>
      )}

      {onVolumeChange && (
        <button
          type="button"
          aria-label="Chỉnh âm lượng"
          onClick={() => setExpanded((prev) => !prev)}
          className="dialogue-glass flex h-9 w-9 items-center justify-center rounded-full text-[#2c332e] transition hover:scale-105 active:scale-95"
        >
          <SlidersHorizontalIcon size={16} weight="regular" />
        </button>
      )}

      <button
        type="button"
        aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
        onClick={onToggle}
        className="dialogue-glass flex h-9 w-9 items-center justify-center rounded-full text-[#2c332e] transition hover:scale-105 active:scale-95"
      >
        {isMuted ? (
          <SpeakerSlashIcon size={18} weight="regular" />
        ) : (
          <SpeakerHighIcon size={18} weight="regular" />
        )}
      </button>
    </div>
  );
}
