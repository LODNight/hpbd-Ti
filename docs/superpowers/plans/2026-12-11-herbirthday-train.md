# HerBirthday: Chuyến Tàu Kí Ức (2.5D Pop-up Diorama) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a mobile- and iPad-first landscape interactive birthday web app where dragging moves a 3D stylized train through a 2.5D pop-up diorama of 5 memory chapters, accompanied by floating newspaper-style memory photos, dialogue subtitles, adaptive gentle audio, and a nightfall Stage 5 finale where a birthday card flies out of the opening train door and reveals its wish word-by-word.

**Architecture:** React 19 + Vite + TypeScript + Tailwind CSS v4 hosts a full-bleed `100dvh` Three.js (`@react-three/fiber`) canvas for the 3D train and multi-Z 2.5D parallax diorama, paired with lightweight DOM overlays pinned to three non-overlapping vertical bands (`0–52%` floating memories, `52–76%` 3D train/track, `76–100%` dialogue bar). Continuous drag progress (`progress ∈ [0, 1]`) lives in a non-React mutable store updated via `requestAnimationFrame`/`useFrame` so dragging triggers zero React re-renders and holds 60fps on Safari iOS.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Three.js, `@react-three/fiber`, `@react-three/drei`, `motion/react`, `@phosphor-icons/react`, Vitest, `@testing-library/react`.

**Spec:** [2026-12-11-herbirthday-train-design.md](file:///d:/Coding_Design/Personal/HerBirthday/docs/superpowers/specs/2026-12-11-herbirthday-train-design.md)

## Global Constraints

- **Landscape-first mobile/iPad target:** `min-h-[100dvh] h-[100dvh] overflow-hidden`, `viewport-fit=cover`, safe-area insets (`env(safe-area-inset-*)`), `touch-action: none` on the interactive stage.
- **Portrait guard:** Whenever `window.innerWidth < window.innerHeight`, show the polite rotate-to-landscape screen instead of squishing or CSS-rotating the stage.
- **Minimal opening screen:** At Departure Station (`progress < 0.02`, before first drag), display ONLY the station scene and the single drag-instruction text — no nav bar, no audio toggle, no extra buttons.
- **Strict 3-band vertical budget (landscape 375–430px phone height):** Top `0–52%` Floating Memories, Middle-lower `52–76%` 3D Train & Track, Bottom `76–100%` Dialogue Bar (max 2 lines). Photos, train, and dialogue must never overlap.
- **Zero React re-renders during continuous drag:** Never store continuous `progress` or `velocity` in React `useState`; read from `journeyStore` in `useFrame` / `requestAnimationFrame`.
- **WebGL GPU budget:** Cap Canvas `dpr` to `[1, 1.5]` on narrow/mobile viewports (`max(w,h) < 1000`) and `[1, 1.75]` on iPad/desktop; use `InstancedMesh` for rocks, rain, petals, and fireflies.
- **Gentle atmosphere & Vietnamese typography:** Soft pastel/storybook palette (no neon/AI-purple slop, no blinding lightning), full Vietnamese diacritic support (`Be Vietnam Pro` + `Lora`), all copy in Vietnamese, Phosphor icons only.
- **Single-file content customization:** All 5 chapters, placeholder/real photo entries, dialogue lines, and Stage 5 wish copy live in `src/data/journey.ts`.

## Review Focus

1. **Rapid back-and-forth dragging & out-of-bounds swipe:** Swiping far past `0` or `1`, or reversing direction mid-inertia, must smoothly clamp `progress` inside `[0, 1]` without NaN, stuck velocity, or phantom Stage 5 triggers — pinned by `journeyStore.test.ts`.
2. **Dragging while Lightbox or EndingCard is open:** Touch/wheel events while a modal is open (`isLocked === true`) must not move `targetProgress` behind the modal — pinned by `useJourneyScroll.test.ts`.
3. **Orientation resize mid-journey (portrait ↔ landscape):** Rotating an iPhone/iPad mid-journey must toggle `PortraitGuard` cleanly while preserving current `progress` — pinned by `PortraitGuard.test.tsx`.
4. **Missing/unprovided `public/audio/bgm.mp3` or Safari `AudioContext` suspended state:** If the user hasn't placed an MP3 yet or Safari blocks autoplay before first gesture, `useJourneyAudio` must never throw and must fall back cleanly to gentle Web Audio synthesis once unlocked on first pointer drag — pinned by `useJourneyAudio.test.ts`.
5. **Replaying from Stage 5 (`Đi lại chuyến tàu`):** Resetting after the ending card appears must close the card, close the train door (`doorOpenProgress → 0`), reset `endingTriggered = false`, and restore normal audio filtering — pinned by `EndingCard.test.tsx`.

---

## File Structure Overview

- `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/index.css`, `src/main.tsx` — Project scaffold, Tailwind v4, fonts, Vitest setup.
- `src/data/journey.ts` — Typed config for stations, 5 chapters, dialogue beats, placeholder memory photos, ending wish, and audio config.
- `src/data/placeholderArt.ts` — Deterministic newspaper/postcard SVG data-URI generator for placeholder memory slots.
- `src/engine/journeyStore.ts` — Non-React mutable state + pure math functions for inertia, stage lookup, dialogue lookup, memory card transforms, atmosphere interpolation, and Stage 5 door progress.
- `src/engine/useJourneyScroll.ts` — Pointer horizontal drag + wheel handler + `requestAnimationFrame` inertia loop + `resetJourney()`.
- `src/engine/useJourneyAudio.ts` — Web Audio manager (unlock on first drag, BGM + synth fallback, Stage 3 rain crossfade, Stage 5 softening/low-pass).
- `src/scene/StageScene.tsx` — R3F `<Canvas>`, responsive `dpr`, camera framing, lights, WebGL context-loss fallback.
- `src/scene/Train3D.tsx` — 3D steam train + rotating wheels + soft smoke + animated Stage 5 sliding door with interior warm light + screen-space anchor reporter.
- `src/scene/DioramaWorld.tsx` — 2.5D multi-Z parallax layers (sky shader, clouds, meadow & huts, dense mountains, tunnel portal & interior, pastel flower meadow, nightfall dusk, railway track).
- `src/scene/StationScene.tsx` — Departure (*"Khởi Đầu"*) and Arrival (*"Chúc Mừng Sinh Nhật"*) 2.5D pop-up stations.
- `src/scene/WeatherEffects.tsx` — `InstancedMesh` falling rocks (Stage 2), slanted rain + soft lightning (Stage 3), petals (Stage 4b), fireflies (Stage 5).
- `src/components/PortraitGuard.tsx` — Rotate-to-landscape guard.
- `src/components/OpeningHint.tsx` — Minimal opening drag prompt.
- `src/components/FloatingMemories.tsx` — Upper-band (`0–52%`) ref-driven floating newspaper/postcard memories.
- `src/components/MemoryLightbox.tsx` — 2-column landscape expanded photo modal.
- `src/components/DialogueBar.tsx` — Bottom-band (`76–100%`) 2-line story dialogue bar.
- `src/components/EndingCard.tsx` — Stage 5 flying card from train door to center + word-by-word wish fade-in + replay button.
- `src/components/AudioToggle.tsx` — Post-start top-right mute/unmute button.
- `src/App.tsx`, `README.md` — Final app assembly & customization guide.

---

### Task 1: Project Scaffold, Journey Data Schema & Placeholder Art

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/index.css`, `src/main.tsx`, `src/test/setup.ts`
- Create: `src/data/placeholderArt.ts`
- Create: `src/data/journey.ts`
- Test: `src/data/__tests__/journey.test.ts`

**Interfaces:**
- Produces:
  - `StageId = 'station-start' | 'meadow' | 'mountains' | 'storm' | 'tunnel-flowers' | 'station-end'`
  - `StageConfig`, `DialogueBeat`, `MemoryPhoto`, `EndingWishConfig`, `JOURNEY_STAGES`, `DIALOGUE_BEATS`, `MEMORY_PHOTOS`, `ENDING_WISH`, `AUDIO_CONFIG` in `src/data/journey.ts`
  - `createMemoryPlaceholderSvg(index: number, title: string, accentHex: string): string` in `src/data/placeholderArt.ts`

- [ ] **Step 1: Initialize git repo and scaffold Vite + React 19 + TypeScript + Tailwind v4 + Three.js + Vitest**

Initialize git (`git init`) and create `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` (with `viewport-fit=cover`, Vietnamese-capable Google/self-hostable fonts `Be Vietnam Pro` & `Lora`, title *"Chuyến Tàu Kí Ức"*), `src/index.css` (Tailwind v4 `@import "tailwindcss"`, `100dvh`, `overflow: hidden`, safe-area utility classes, gentle paper palette CSS variables), `src/main.tsx`, and `src/test/setup.ts`.
Install dependencies:
`react`, `react-dom`, `three`, `@react-three/fiber`, `@react-three/drei`, `motion`, `@phosphor-icons/react`
and devDependencies:
`vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `tailwindcss`, `typescript`, `@types/react`, `@types/react-dom`, `@types/three`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`.

Run: `npm install`
Expected: exits 0 with `node_modules` installed.

- [ ] **Step 2: Write the failing test in `src/data/__tests__/journey.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { JOURNEY_STAGES, DIALOGUE_BEATS, MEMORY_PHOTOS, ENDING_WISH } from '../journey';
import { createMemoryPlaceholderSvg } from '../placeholderArt';

describe('journey data contract', () => {
  it('covers progress [0, 1] contiguously across station-start, 5 stages, and station-end', () => {
    expect(JOURNEY_STAGES.map((s) => s.id)).toEqual([
      'station-start',
      'meadow',
      'mountains',
      'storm',
      'tunnel-flowers',
      'station-end',
    ]);
    expect(JOURNEY_STAGES[0].start).toBe(0);
    expect(JOURNEY_STAGES[JOURNEY_STAGES.length - 1].end).toBe(1);
    for (let i = 1; i < JOURNEY_STAGES.length; i++) {
      expect(JOURNEY_STAGES[i].start).toBeCloseTo(JOURNEY_STAGES[i - 1].end, 5);
    }
  });

  it('provides at least 3 placeholder memories per middle stage with organic tilt in [-12, 10]', () => {
    const middleStages = ['meadow', 'mountains', 'storm', 'tunnel-flowers'] as const;
    for (const stageId of middleStages) {
      const photos = MEMORY_PHOTOS.filter((p) => p.stageId === stageId);
      expect(photos.length).toBeGreaterThanOrEqual(3);
      for (const p of photos) {
        expect(p.tiltDeg).toBeGreaterThanOrEqual(-12);
        expect(p.tiltDeg).toBeLessThanOrEqual(10);
        expect(p.laneY).toBeGreaterThanOrEqual(0.08);
        expect(p.laneY).toBeLessThanOrEqual(0.42);
      }
    }
  });

  it('has dialogue beats ordered by progress and a non-empty short ending wish', () => {
    expect(DIALOGUE_BEATS.length).toBeGreaterThanOrEqual(10);
    for (let i = 1; i < DIALOGUE_BEATS.length; i++) {
      expect(DIALOGUE_BEATS[i].at).toBeGreaterThan(DIALOGUE_BEATS[i - 1].at);
    }
    expect(ENDING_WISH.lines.length).toBeGreaterThanOrEqual(3);
  });

  it('generates valid SVG data URIs for placeholder memory frames', () => {
    const uri = createMemoryPlaceholderSvg(1, 'Kí ức #1', '#7c9a7e');
    expect(uri.startsWith('data:image/svg+xml')).toBe(true);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/data/__tests__/journey.test.ts`
Expected: FAIL because `../journey` and `../placeholderArt` do not exist yet.

- [ ] **Step 4: Implement `src/data/placeholderArt.ts` and `src/data/journey.ts`**

- `createMemoryPlaceholderSvg(index: number, title: string, accentHex: string): string` returns a clean UTF-8 encoded SVG data URI styled like a warm vintage postcard/newspaper frame with subtle paper grain lines, frame number (`#01`), title, and *"Thay ảnh tại đây"* hint.
- `src/data/journey.ts` defines exact stage boundaries from the spec:
  - `station-start`: `0.00 – 0.08`
  - `meadow`: `0.08 – 0.28`
  - `mountains`: `0.28 – 0.46`
  - `storm`: `0.46 – 0.62`
  - `tunnel-flowers`: `0.62 – 0.84` (tunnel `0.62 – 0.70`, flower meadow `0.70 – 0.84`)
  - `station-end`: `0.84 – 1.00`
- Populate warm, gentle Vietnamese placeholder dialogue beats (`DIALOGUE_BEATS`), 14 placeholder `MEMORY_PHOTOS` (3–4 per middle chapter with varied `tiltDeg`, `laneY`, `appearAt`, `aspect`), `ENDING_WISH` (title + 4 concise heartfelt birthday lines), and `AUDIO_CONFIG` (`bgmSrc: '/audio/bgm.mp3'`).

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/data/__tests__/journey.test.ts`
Expected: PASS (4/4 tests).

- [ ] **Step 6: Commit**

```powershell
git add -A
git commit -m "chore: scaffold Vite React Three.js app with journey data and placeholder art"
```

---

### Task 2: Journey Math Engine, Non-React Store & Touch/Wheel Drag Controller

**Files:**
- Create: `src/engine/journeyStore.ts`
- Create: `src/engine/useJourneyScroll.ts`
- Test: `src/engine/__tests__/journeyStore.test.ts`
- Test: `src/engine/__tests__/useJourneyScroll.test.ts`

**Interfaces:**
- Consumes: `JOURNEY_STAGES`, `DIALOGUE_BEATS`, `MemoryPhoto`, `StageId` from `src/data/journey.ts`
- Produces:
  - `journeyStore`: singleton mutable object `{ progress: number; targetProgress: number; velocity: number; hasStarted: boolean; isLocked: boolean; doorOpenProgress: number; endingTriggered: boolean; doorScreenPos: { x: number; y: number }; subscribe(fn: () => void): () => void; notify(): void; reset(): void }`
  - Pure functions in `src/engine/journeyStore.ts`:
    - `clampProgress(v: number): number`
    - `stepInertia(current: number, target: number, dt: number, damping?: number): { next: number; velocity: number }`
    - `getStageAtProgress(progress: number): StageId`
    - `getDialogueAtProgress(progress: number): DialogueBeat | null`
    - `computeMemoryTransform(photo: MemoryPhoto, progress: number, viewportW: number, viewportH: number): { visible: boolean; x: number; y: number; rotateDeg: number; scale: number; opacity: number }`
    - `computeAtmospherePalette(progress: number): { skyTop: string; skyBottom: string; fogColor: string; lightIntensity: number; tunnelDarkness: number; nightFactor: number; rainFactor: number; rockfallFactor: number; petalFactor: number; fireflyFactor: number }`
    - `computeStage5DoorProgress(currentDoor: number, progress: number, velocity: number, dt: number): number`
  - Hook in `src/engine/useJourneyScroll.ts`:
    - `useJourneyScroll(targetRef: React.RefObject<HTMLElement | null>, onFirstDrag?: () => void): { resetJourney: () => void }`

- [ ] **Step 1: Write the failing tests in `src/engine/__tests__/journeyStore.test.ts` and `src/engine/__tests__/useJourneyScroll.test.ts`**

Test assertions to include:
- `clampProgress(-0.5) === 0`, `clampProgress(1.8) === 1`, `clampProgress(NaN) === 0`.
- `stepInertia` converges monotonically toward `target`, reverses cleanly when `target < current`, and never produces `NaN` even for large `dt` (clamped `dt <= 0.05`).
- `getStageAtProgress` returns exact `StageId` for `0.02`, `0.15`, `0.35`, `0.55`, `0.66`, `0.78`, `0.95`.
- `computeAtmospherePalette(0.66).tunnelDarkness > 0.8`, `computeAtmospherePalette(0.76).tunnelDarkness < 0.1`, `computeAtmospherePalette(0.76).petalFactor > 0.7`, `computeAtmospherePalette(0.55).rainFactor > 0.8`, `computeAtmospherePalette(0.95).nightFactor > 0.8`.
- `computeMemoryTransform` returns `visible: false` far from `photo.appearAt`, `opacity > 0.8` near `photo.appearAt`, and keeps `y` strictly within the top `52%` band (`y <= viewportH * 0.44`).
- `computeStage5DoorProgress` stays `0` when `progress < 0.96`, advances toward `1` when `progress >= 0.96 && Math.abs(velocity) < 0.002`, and closes back toward `0` when user drags backward (`progress < 0.90`).
- `useJourneyScroll`: dragging horizontally left increases `journeyStore.targetProgress`, dragging right decreases it, `onFirstDrag` fires once and sets `hasStarted = true`, and dragging while `journeyStore.isLocked = true` leaves `targetProgress` completely unchanged (Review Focus #1 & #2).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/engine/__tests__`
Expected: FAIL because `journeyStore.ts` and `useJourneyScroll.ts` do not exist.

- [ ] **Step 3: Implement `src/engine/journeyStore.ts` and `src/engine/useJourneyScroll.ts`**

- `computeMemoryTransform` drives a newspaper-in-the-wind arc: enters from lower-right with slight extra tilt, rises smoothly across the upper `0–52%` band (`laneY * viewportH`) with gentle float sine wave, and exits upward-left as `progress` passes `appearAt + window`.
- `useJourneyScroll` attaches pointer events (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) and `wheel` (supporting both `deltaY` and `deltaX`) to `targetRef.current`, ignores pointer drags starting inside `[data-no-drag]` elements, converts horizontal drag pixels to `targetProgress` delta scaled by viewport width, runs a `requestAnimationFrame` inertia loop updating `journeyStore.progress`, `velocity`, `doorOpenProgress`, and notifies discrete React subscribers only when `hasStarted`, `activeStageId`, `endingTriggered`, or `isLocked` changes (never per-frame!).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/engine/__tests__`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/engine
git commit -m "feat: add non-React journey store, atmosphere math, and touch/wheel drag engine"
```

---

### Task 3: 3D Stylized Train, Animated Stage 5 Door & Pop-up Stations

**Files:**
- Create: `src/scene/Train3D.tsx`
- Create: `src/scene/StationScene.tsx`
- Create: `src/scene/StageScene.tsx`
- Test: `src/scene/__tests__/trainAndStation.test.ts`

**Interfaces:**
- Consumes: `journeyStore`, `computeAtmospherePalette` from `src/engine/journeyStore.ts`
- Produces:
  - `computeWheelAngleDelta(velocity: number, dt: number): number` and `computeStationOffsetX(progress: number, anchorProgress: number): number` (pure helpers exported for unit testing)
  - `<Train3D />` — renders stylized low-poly steam locomotive + 2 passenger carriages positioned in the `52–76%` vertical band, rotates wheels by `velocity`, emits soft InstancedMesh smoke puffs, slides open the passenger carriage door according to `journeyStore.doorOpenProgress` with warm interior light spilling out, and projects the door's world position into `journeyStore.doorScreenPos` (`{ x, y }` in CSS px).
  - `<StationScene />` — renders the Departure Station (*"Khởi Đầu"*) at `anchorProgress = 0` and Arrival Station (*"Chúc Mừng Sinh Nhật"*) at `anchorProgress = 1` with warm glowing night lamps that brighten as `nightFactor` rises.
  - `<StageScene />` — wraps R3F `<Canvas>` with mobile/iPad `dpr` cap (`[1, 1.5]` mobile, `[1, 1.75]` tablet/desktop), camera framed so the railway sits cleanly at `52–76%` viewport height, ambient/directional lighting modulated by `computeAtmospherePalette`, and a gentle WebGL context-loss fallback.

- [ ] **Step 1: Write the failing test in `src/scene/__tests__/trainAndStation.test.ts`**

Test assertions:
- `computeWheelAngleDelta(0.01, 0.016)` returns a negative (clockwise forward) rotation proportional to `velocity * dt`, and `0` when `velocity === 0`.
- `computeStationOffsetX(0, 0) === 0` (Departure Station centered at start), `computeStationOffsetX(0.2, 0) < -15` (scrolled cleanly off-screen left), and `computeStationOffsetX(1, 1) === 0` (Arrival Station centered at end).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/scene/__tests__/trainAndStation.test.ts`
Expected: FAIL because scene modules do not exist.

- [ ] **Step 3: Implement `src/scene/Train3D.tsx`, `src/scene/StationScene.tsx`, and `src/scene/StageScene.tsx`**

- Build `Train3D` from clean procedural Three.js geometries (boiler cylinder, cabin box, warm emissive windows, funnel, cowcatcher, rotating spoked wheels, and a dedicated animated sliding door panel on carriage 1 that slides open along X as `doorOpenProgress` moves `0 → 1`, revealing a warm golden interior plane + point light).
- Project the door's world center via `vector.project(camera)` into viewport CSS coordinates stored in `journeyStore.doorScreenPos` when `progress > 0.85` so `EndingCard` launches from the exact door gap on any iPhone or iPad aspect ratio.
- Keep geometry counts minimal (< 3,000 triangles total) for effortless 60fps on Safari iOS.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/scene/__tests__/trainAndStation.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/scene
git commit -m "feat: add 3D stylized train with Stage 5 sliding door, stations, and StageScene"
```

---

### Task 4: 2.5D Pop-up Diorama World & Instanced Weather Effects

**Files:**
- Create: `src/scene/DioramaWorld.tsx`
- Create: `src/scene/WeatherEffects.tsx`
- Modify: `src/scene/StageScene.tsx` (mount `DioramaWorld` and `WeatherEffects`)
- Test: `src/scene/__tests__/dioramaMath.test.ts`

**Interfaces:**
- Consumes: `journeyStore`, `computeAtmospherePalette` from `src/engine/journeyStore.ts`
- Produces:
  - `computeParallaxX(progress: number, depthFactor: number, worldSpan?: number): number`
  - `computeLightningFlash(timeSec: number, rainFactor: number): number` (returns soft flash intensity `[0, 0.45]`, never blinding)
  - `<DioramaWorld />` — multi-layer 2.5D pop-up paper-cut scene along Z:
    - Far sky gradient plane (`z = -18`) smoothly shifting through all 5 chapters + Stage 5 nightfall + soft stars appearing at `nightFactor > 0.3`.
    - Parallax layer 1 (`z = -12`): distant misty mountains & drifting paper clouds.
    - Parallax layer 2 (`z = -7`): Stage 1 grassy rolling hills & little huts; Stage 2 dense craggy peaks; Stage 4b pastel flower hills.
    - Parallax layer 3 (`z = -3.2`): foreground meadow grass, wildflowers (Stage 4b), wooden sleepers/track beneath the train.
    - Foreground tunnel arch & dark vignette frame (`z = +1.8` & `z = -2.2`) that smoothly envelops the scene during Stage 4a (`0.62 – 0.70`) and opens into warm sunlit bloom at `0.70 – 0.84`.
  - `<WeatherEffects />` — `InstancedMesh` particles updated in `useFrame`:
    - Stage 2: small tumbling pebbles/rocks along the slope (`rockfallFactor`).
    - Stage 3: slanted soft rain streaks + gentle lightning glow on distant mountain rims (`rainFactor`).
    - Stage 4b: drifting pastel flower petals (`petalFactor`).
    - Stage 5: warm floating fireflies around the night station (`fireflyFactor`).

- [ ] **Step 1: Write the failing test in `src/scene/__tests__/dioramaMath.test.ts`**

Test assertions:
- `computeParallaxX(0.5, 0.3)` moves slower than `computeParallaxX(0.5, 1.0)` (deeper layers scroll slower).
- `computeLightningFlash(t, 0) === 0` (no lightning outside storm stage).
- `computeLightningFlash(t, 1)` stays bounded in `[0, 0.45]` (soft, never harsh/blinding).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/scene/__tests__/dioramaMath.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `src/scene/DioramaWorld.tsx`, `src/scene/WeatherEffects.tsx`, and mount them in `src/scene/StageScene.tsx`**

- Use procedural canvas/SVG paper-cut textures or extruded/flat `ShapeGeometry` planes with subtle paper-edge lighting so the diorama genuinely looks like a handcrafted 2.5D pop-up storybook.
- Reuse pre-allocated `THREE.Object3D` and `THREE.Color` instances outside `useFrame` so zero garbage is allocated per frame on Safari iOS.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/scene/__tests__/dioramaMath.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/scene
git commit -m "feat: add 2.5D pop-up diorama world layers and instanced weather effects"
```

---

### Task 5: Floating Newspaper Memories, Lightbox, Dialogue Bar & Viewport Guards

**Files:**
- Create: `src/components/PortraitGuard.tsx`
- Create: `src/components/OpeningHint.tsx`
- Create: `src/components/FloatingMemories.tsx`
- Create: `src/components/MemoryLightbox.tsx`
- Create: `src/components/DialogueBar.tsx`
- Test: `src/components/__tests__/overlays.test.tsx`

**Interfaces:**
- Consumes: `MEMORY_PHOTOS`, `MemoryPhoto` from `src/data/journey.ts`; `journeyStore`, `computeMemoryTransform`, `getDialogueAtProgress` from `src/engine/journeyStore.ts`
- Produces:
  - `<PortraitGuard>{children}</PortraitGuard>` — renders rotate-to-landscape overlay when `window.innerWidth < window.innerHeight`, preserves mounted children/progress across orientation changes (Review Focus #3).
  - `<OpeningHint />` — visible only when `!hasStarted` (or `progress < 0.03`), shows only *"Kéo sang trái để bắt đầu câu chuyện"* with a subtle Phosphor arrow icon.
  - `<FloatingMemories onSelectPhoto={(photo: MemoryPhoto) => void} />` — renders memory cards in the top `0–52%` band (`pointer-events-none` container, `pointer-events-auto` cards with `data-no-drag`), updates each card's `transform` and `opacity` directly via DOM refs in `requestAnimationFrame`.
  - `<MemoryLightbox photo={MemoryPhoto | null} onClose={() => void} />` — locks `journeyStore.isLocked = true` while open, renders landscape 2-column card (photo left, Vietnamese caption + date right), closes on backdrop tap or close button.
  - `<DialogueBar />` — pinned to the bottom `76–100%` band with `pb-[max(0.75rem,env(safe-area-inset-bottom))]`, displays max 2 lines of active dialogue beat with smooth crossfade; hidden on the opening screen (`progress < 0.05`) and during Stage 5 ending card.

- [ ] **Step 1: Write the failing test in `src/components/__tests__/overlays.test.tsx`**

Test assertions:
- `PortraitGuard`: when `innerWidth = 390, innerHeight = 844`, renders *"Xoay ngang điện thoại"* prompt; when resized to `innerWidth = 844, innerHeight = 390`, hides prompt and shows children without losing `journeyStore.progress` (Review Focus #3).
- `OpeningHint`: renders drag instruction when `hasStarted === false` and hides once `hasStarted === true`.
- `MemoryLightbox`: opening sets `journeyStore.isLocked = true`, renders caption & date, clicking backdrop calls `onClose` and unlocks `journeyStore.isLocked = false`.
- `DialogueBar`: hidden at `progress = 0`, shows Stage 1 dialogue text at `progress = 0.14`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/components/__tests__/overlays.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `PortraitGuard.tsx`, `OpeningHint.tsx`, `FloatingMemories.tsx`, `MemoryLightbox.tsx`, and `DialogueBar.tsx`**

- Style memory cards like warm cream newspaper clippings / postcards (`#faf6ef` paper border, subtle tinted shadow, serif small date header, handwritten-feel caption strip) matching the user's Sketch 2.
- Ensure all text passes WCAG AA contrast and respects `prefers-reduced-motion`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/components/__tests__/overlays.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/components
git commit -m "feat: add portrait guard, opening hint, floating newspaper memories, lightbox, and dialogue bar"
```

---

### Task 6: Stage 5 Flying Birthday Card (Word-by-Word Reveal) & Adaptive Audio Engine

**Files:**
- Create: `src/engine/useJourneyAudio.ts`
- Create: `src/components/AudioToggle.tsx`
- Create: `src/components/EndingCard.tsx`
- Test: `src/engine/__tests__/useJourneyAudio.test.ts`
- Test: `src/components/__tests__/EndingCard.test.tsx`

**Interfaces:**
- Consumes: `ENDING_WISH`, `AUDIO_CONFIG` from `src/data/journey.ts`; `journeyStore` from `src/engine/journeyStore.ts`
- Produces:
  - `computeAudioMix(progress: number): { musicGain: number; lowPassHz: number; rainGain: number }` (pure helper)
  - `useJourneyAudio(): { isMuted: boolean; toggleMute: () => void; unlockAudio: () => void }`
  - `<AudioToggle isMuted={boolean} onToggle={() => void} />` — completely hidden until `journeyStore.hasStarted === true`, then fades in at top-right (`pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)]`).
  - `<EndingCard onReplay={() => void} />` — activates when `journeyStore.endingTriggered === true` (after Stage 5 train door opens `doorOpenProgress >= 0.7`), animates a warm birthday card flying from `journeyStore.doorScreenPos` to viewport center (`motion/react` spring), then fades in the short wish **word-by-word**, and reveals *"Đi lại chuyến tàu"* + close button after the last word appears.

- [ ] **Step 1: Write the failing tests in `src/engine/__tests__/useJourneyAudio.test.ts` and `src/components/__tests__/EndingCard.test.tsx`**

Test assertions:
- `computeAudioMix`:
  - At `progress = 0.2` (meadow): `rainGain === 0`, `musicGain ≈ 0.55`, `lowPassHz >= 12000`.
  - At `progress = 0.55` (storm): `rainGain > 0.25`.
  - At `progress = 0.96` (final station): `musicGain < 0.35` and `lowPassHz <= 2400` (softer, warmer conclusion).
- `useJourneyAudio`: calling `unlockAudio()` when `AudioContext` is unavailable or `bgm.mp3` fails to load never throws (Review Focus #4).
- `AudioToggle`: renders nothing when `journeyStore.hasStarted === false`; renders mute button once `hasStarted === true`.
- `EndingCard`: renders nothing before `endingTriggered === true`; when triggered, renders every word of `ENDING_WISH.lines` as individual animated word spans with staggered delays; clicking *"Đi lại chuyến tàu"* invokes `onReplay` and resets `endingTriggered` & `doorOpenProgress` (Review Focus #5).

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/engine/__tests__/useJourneyAudio.test.ts src/components/__tests__/EndingCard.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `src/engine/useJourneyAudio.ts`, `src/components/AudioToggle.tsx`, and `src/components/EndingCard.tsx`**

- In `useJourneyAudio.ts`: create a Web Audio graph (`masterGain` + `BiquadFilterNode` lowpass) unlocked on first drag; attempt to stream `AUDIO_CONFIG.bgmSrc` (`public/audio/bgm.mp3`) and gracefully fall back to a soft warm synthesized music-box/pad chord loop if the file is absent; add a filtered pink/brown noise node for gentle Stage 3 rain driven continuously by `computeAudioMix(journeyStore.progress)`.
- In `EndingCard.tsx`: lock background drag while open; animate from `{ x: doorScreenPos.x - vw/2, y: doorScreenPos.y - vh/2, scale: 0.12, rotate: -14, opacity: 0 }` to `{ x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 }`; split each wish line into words and animate each word with smooth `opacity: 0 → 1, filter: blur(4px) → blur(0px)` stagger.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/engine/__tests__/useJourneyAudio.test.ts src/components/__tests__/EndingCard.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/engine/useJourneyAudio.ts src/components/AudioToggle.tsx src/components/EndingCard.tsx src/engine/__tests__/useJourneyAudio.test.ts src/components/__tests__/EndingCard.test.tsx
git commit -m "feat: add Stage 5 flying birthday card with word-by-word reveal and adaptive audio engine"
```

---

### Task 7: App Assembly, Customization Guide & End-to-End Verification

**Files:**
- Create: `src/App.tsx`
- Create: `README.md`
- Create: `public/memories/.gitkeep`, `public/audio/.gitkeep`
- Test: `src/__tests__/App.test.tsx`

**Interfaces:**
- Consumes: all components, hooks, and `StageScene` from Tasks 1–6.
- Produces: complete runnable web application (`npm run dev`, `npm run build`).

- [ ] **Step 1: Write integration test `src/__tests__/App.test.tsx`**

Mock `@react-three/fiber` Canvas lightly for jsdom and verify:
- In landscape (`844×390`), `App` initially renders `OpeningHint`, hides `AudioToggle`, hides `DialogueBar`, and hides `EndingCard`.
- In portrait (`390×844`), `App` shows `PortraitGuard`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/App.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement `src/App.tsx` and `README.md`**

- `App.tsx` wires `PortraitGuard`, stage container (`ref` passed to `useJourneyScroll`), `<StageScene />`, `<OpeningHint />`, `<FloatingMemories />`, `<DialogueBar />`, `<AudioToggle />`, `<MemoryLightbox />`, and `<EndingCard onReplay={resetJourney} />`.
- `README.md` explains in concise Vietnamese how to:
  1. Replace placeholder photos by dropping files into `public/memories/` and updating `src/data/journey.ts`.
  2. Add custom background music at `public/audio/bgm.mp3`.
  3. Edit dialogue lines and the Stage 5 birthday wish in `src/data/journey.ts`.
  4. Run locally and test on iPhone/iPad over local Wi-Fi (`npm run dev -- --host`).

- [ ] **Step 4: Run full test suite and production build**

Run: `npx vitest run; npm run build`
Expected: All unit/component/integration tests PASS and Vite production build succeeds with zero TypeScript or bundle errors.

- [ ] **Step 5: Visual & interactive verification in browser (landscape phone `844×390` + iPad `1024×768`)**

Start dev server (`npm run dev`), inspect:
- Portrait `390×844` shows `PortraitGuard`.
- Landscape `844×390` shows minimal Departure Station + drag hint only.
- Dragging through Stages 1 → 5 smoothly reveals meadow/huts, rocky mountains/rockfall, rain/lightning, dark tunnel → sunlit flower meadow, floating tilted memory cards in top `52%`, 3D train in `52–76%`, dialogue in bottom `76–100%`, and Stage 5 nightfall → door opening → flying card → word-by-word wish reveal.
- Zero console errors or WebGL warnings.

- [ ] **Step 6: Commit**

```powershell
git add -A
git commit -m "feat: assemble HerBirthday 2.5D train journey app and add customization guide"
```
