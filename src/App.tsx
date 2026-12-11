import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DIALOGUE_BEATS, JOURNEY_STAGES, MEMORY_PHOTOS, type MemoryPhoto } from './data/journey';
import { validateJourneyConfig } from './data/validateJourney';
import { useJourneyScroll } from './engine/useJourneyScroll';
import { useJourneyAudio } from './engine/useJourneyAudio';
import { StageScene } from './scene/StageScene';
import { PortraitGuard } from './components/PortraitGuard';
import { OpeningHint } from './components/OpeningHint';
import { FloatingMemories } from './components/FloatingMemories';
import { MemoryLightbox } from './components/MemoryLightbox';
import { DialogueBar } from './components/DialogueBar';
import { AudioToggle } from './components/AudioToggle';
import { JourneyNav } from './components/JourneyNav';
import { StationStop } from './components/StationStop';
import { EndingCard } from './components/EndingCard';

export default function App() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<MemoryPhoto | null>(null);

  useEffect(() => {
    if (import.meta.env.DEV) {
      const result = validateJourneyConfig(JOURNEY_STAGES, DIALOGUE_BEATS, MEMORY_PHOTOS);
      if (!result.valid) {
        console.warn('[HerBirthday] Journey config validation issues:', result.errors);
      }
    }
  }, []);

  const { isMuted, volume, toggleMute, setVolume, unlockAudio } = useJourneyAudio();
  const { resetJourney, stepJourney } = useJourneyScroll(stageRef, unlockAudio);

  const handleCloseLightbox = useCallback(() => {
    setSelectedPhoto(null);
  }, []);

  const selectedIndex = useMemo(
    () => (selectedPhoto ? MEMORY_PHOTOS.findIndex((m) => m.id === selectedPhoto.id) : -1),
    [selectedPhoto]
  );

  const handleNavigateLightbox = useCallback(
    (dir: -1 | 1) => {
      if (selectedIndex < 0) return;
      const next = MEMORY_PHOTOS[selectedIndex + dir];
      if (next) setSelectedPhoto(next);
    },
    [selectedIndex]
  );

  const handleReplay = useCallback(() => {
    setSelectedPhoto(null);
    resetJourney();
  }, [resetJourney]);

  return (
    <PortraitGuard>
      <main
        ref={stageRef}
        className="relative h-[100dvh] w-full touch-none overflow-hidden select-none cursor-grab active:cursor-grabbing"
      >
        <StageScene />
        <OpeningHint onInteract={unlockAudio} />
        <FloatingMemories onSelectPhoto={setSelectedPhoto} />
        <DialogueBar />
        <AudioToggle
          isMuted={isMuted}
          volume={volume}
          onToggle={toggleMute}
          onVolumeChange={setVolume}
        />
        <JourneyNav onStep={stepJourney} />
        <MemoryLightbox
          photo={selectedPhoto}
          onClose={handleCloseLightbox}
          onNavigate={handleNavigateLightbox}
          hasPrev={selectedIndex > 0}
          hasNext={selectedIndex >= 0 && selectedIndex < MEMORY_PHOTOS.length - 1}
        />
        <EndingCard onReplay={handleReplay} />
        <StationStop />
      </main>
    </PortraitGuard>
  );
}
