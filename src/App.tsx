import { useCallback, useRef, useState } from 'react';
import type { MemoryPhoto } from './data/journey';
import { useJourneyScroll } from './engine/useJourneyScroll';
import { useJourneyAudio } from './engine/useJourneyAudio';
import { StageScene } from './scene/StageScene';
import { PortraitGuard } from './components/PortraitGuard';
import { OpeningHint } from './components/OpeningHint';
import { FloatingMemories } from './components/FloatingMemories';
import { MemoryLightbox } from './components/MemoryLightbox';
import { DialogueBar } from './components/DialogueBar';
import { AudioToggle } from './components/AudioToggle';
import { EndingCard } from './components/EndingCard';

export default function App() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<MemoryPhoto | null>(null);

  const { isMuted, toggleMute, unlockAudio } = useJourneyAudio();
  const { resetJourney } = useJourneyScroll(stageRef, unlockAudio);

  const handleCloseLightbox = useCallback(() => {
    setSelectedPhoto(null);
  }, []);

  return (
    <PortraitGuard>
      <main
        ref={stageRef}
        className="relative h-[100dvh] w-full touch-none overflow-hidden select-none cursor-grab active:cursor-grabbing"
      >
        <StageScene />
        <OpeningHint />
        <FloatingMemories onSelectPhoto={setSelectedPhoto} />
        <DialogueBar />
        <AudioToggle isMuted={isMuted} onToggle={toggleMute} />
        <MemoryLightbox photo={selectedPhoto} onClose={handleCloseLightbox} />
        <EndingCard onReplay={resetJourney} />
      </main>
    </PortraitGuard>
  );
}
