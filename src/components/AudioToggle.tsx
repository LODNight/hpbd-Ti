import { useEffect, useState } from 'react';
import { SpeakerHighIcon, SpeakerSlashIcon } from '@phosphor-icons/react';
import { journeyStore } from '../engine/journeyStore';

export function AudioToggle({
  isMuted,
  onToggle,
}: {
  isMuted: boolean;
  onToggle: () => void;
}) {
  const [hasStarted, setHasStarted] = useState(journeyStore.hasStarted);

  useEffect(() => {
    return journeyStore.subscribe(() => {
      setHasStarted(journeyStore.hasStarted);
    });
  }, []);

  // Keep opening screen strictly minimal: hide audio button until first drag
  if (!hasStarted) return null;

  return (
    <button
      type="button"
      data-no-drag="true"
      aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
      onClick={onToggle}
      className="dialogue-glass fixed right-[max(0.75rem,env(safe-area-inset-right))] top-[max(0.75rem,env(safe-area-inset-top))] z-30 flex h-9 w-9 items-center justify-center rounded-full text-[#2c332e] transition hover:scale-105 active:scale-95"
    >
      {isMuted ? (
        <SpeakerSlashIcon size={18} weight="regular" />
      ) : (
        <SpeakerHighIcon size={18} weight="regular" />
      )}
    </button>
  );
}
