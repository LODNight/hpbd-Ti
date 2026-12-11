# Nhật Ký Triển Khai (Implementation Log) — HerBirthday Technical & UX Refinement

**Ngày hoàn thành:** 2026-12-12  
**Tài liệu tham chiếu:** [`docs/TECHNICAL_AUDIT.md`](TECHNICAL_AUDIT.md)

---

## Tổng quan theo từng Phase

### Phase 0 — Technical Audit
- Rà soát toàn bộ mã nguồn (`src/data/`, `src/engine/`, `src/scene/`, `src/components/`, `src/App.tsx`) trước khi chỉnh sửa code.
- Lập [`docs/TECHNICAL_AUDIT.md`](TECHNICAL_AUDIT.md) tổng hợp hiện trạng, 13 vấn đề kỹ thuật/UX, rủi ro trên Safari iOS và kế hoạch điều chỉnh giữ nguyên toàn bộ 6 chương, 48 mốc hành trình và nội dung cá nhân trong `src/data/journey.ts`.

### Phase 1 — Chuẩn hóa Journey State, Cơ chế kéo & Ending Timeline
- **`src/engine/journeyStore.ts`:**
  - Phân nhóm trạng thái rõ ràng ngay trong store không phụ thuộc thư viện ngoài: **Journey State** (`progress`, `targetProgress`, `velocity`, `direction`, `isDragging`, `isPaused`, `hasStarted`, `activeStageId`, `activeDialogueId`), **Ending Timeline State** (`endingPhase`, `endingElapsed`, `doorOpenProgress`, `endingTriggered`, `endingDismissed`), **Scene State** (`atmosphere`, `qualityTier`), **Interaction State** (`isLocked`, `isPhotoOpen`, `orientation`, `doorScreenPos`).
  - Tách `advanceEndingTimeline(...)` chạy độc lập theo trình tự cảm xúc: `decelerating` → `stopped` (khoảng lặng `0.55s`) → `door-opening` (`~1.4s`) → `card-flying` → `reading`.
  - Thêm `applyMilestoneResistance()` (làm dịu ~25% lực kéo quanh các mốc ảnh kỷ niệm mà không khóa cứng) và `getAdjacentMilestoneProgress()`.
- **`src/engine/useJourneyScroll.ts` & `src/components/JourneyNav.tsx`:**
  - Thêm bộ lọc chống vuốt dọc nhầm hướng (`|dy| > |dx| * 1.4`) trước khi bắt đầu kéo ngang.
  - Bổ sung nút điều hướng tiến/lùi nhỏ gọn (`JourneyNav` với `Chặng trước` / `Đi tiếp`) và hỗ trợ phím mũi tên trái/phải.
- **Kiểm tra regression:** `9/9` file test, `34/34` test cases pass.

### Phase 2 — Thống nhất `weatherIntensity` & Cache mỗi frame
- **`src/engine/journeyStore.ts`, `src/engine/audioMix.ts`:** Thêm trường thống nhất `weatherIntensity ∈ [0, 1]` và `transitionProgress`; đồng bộ độ tối bầu trời, sương mù, cường độ ánh sáng, biên độ sóng (`OceanWaves`), mật độ mưa & độ nghiêng gió (`WeatherEffects`), tần suất tia chớp và âm thanh giông bão.
- **`StageScene.tsx`, `Train3D.tsx`, `StationScene.tsx`, `DioramaWorld.tsx`, `WeatherEffects.tsx`:** Đọc `journeyStore.atmosphere` đã cache 1 lần/frame thay vì gọi lặp `computeAtmospherePalette()` nhiều lần mỗi frame; đồng bộ tạm dừng hiệu ứng nền khi `journeyStore.isPaused === true`.
- **Kiểm tra regression:** `9/9` file test, `34/34` test cases pass.

### Phase 3 — Chuẩn hóa Tương tác Ảnh Kỷ Niệm (3 Trạng thái)
- **`src/components/FloatingMemories.tsx`:**
  - **Idle:** Nổi nhẹ theo nhịp thời gian (`idleBob`, `idleTilt`), tự dừng khi mở ảnh hoặc bật `prefers-reduced-motion`.
  - **Focus:** Viền sage `#5b7f67`, đổ bóng nổi bật và `z-20` khi chạm/hover/focus.
  - Bảo vệ chạm-khi-kéo (chỉ mở khi độ dịch chuyển `< 8px`), thêm `loading="lazy"`, `decoding="async"` và fallback SVG khi ảnh lỗi (`onError`).
- **`src/components/MemoryLightbox.tsx`:**
  - **Opened:** Khóa kéo nền, đặt `isPhotoOpen = true` & `isPaused = true`, giữ nguyên `progress` khi đóng; bổ sung nút `Ảnh trước` / `Ảnh tiếp theo`, phím mũi tên và fallback SVG khi ảnh lỗi.
- **Kiểm tra regression:** `9/9` file test, `34/34` test cases pass.

### Phase 4 & Phase 5 — Ending Experience & Orientation Preservation
- **`src/components/EndingCard.tsx`:** Khóa/tạm dừng nền khi thiệp mở; điều chỉnh typography và khoảng cách theo chiều cao viewport (`[@media(min-height:540px)]`) để hiển thị trọn vẹn không cần thanh cuộn trên iPhone ngang `844×390` (~`205px` chiều cao).
- **`src/components/PortraitGuard.tsx`:** Đồng bộ `journeyStore.orientation`, nâng lớp phủ lên `z-[100]` + `opacity-0` cho lớp nền để không bao giờ bị `MemoryLightbox` đè lên khi xoay dọc, giữ nguyên `<Canvas>` và ảnh đang mở khi xoay lại ngang; thêm tùy chọn *"Xem tiếp ở màn hình dọc"* cho thiết bị khóa xoay cứng.
- **`src/App.tsx`:** Kết nối `JourneyNav`, `MemoryLightbox` prev/next và `handleReplay` reset toàn bộ trạng thái.
- **Kiểm tra regression:** `9/9` file test, `34/34` test cases pass.

### Phase 6 & Phase 7 — Performance Tier, Lifecycle, Loading & Accessibility
- **`src/engine/deviceProfile.ts`:** Tự nhận diện `qualityTier` (`high` vs `performance` dựa trên `hardwareConcurrency`, `deviceMemory`, `prefers-reduced-motion`) và kiểm tra `isWebGLSupported()`.
- **`src/scene/StageScene.tsx`:** Thêm fallback giao diện kể chuyện khi WebGL không hỗ trợ, `WebGLErrorBoundary`, dọn dẹp listener `webglcontextlost`/`webglcontextrestored` qua `useEffect`, và chỉ báo tải ban đầu nhẹ nhàng (`"Đang chuẩn bị chuyến tàu..."`).
- **`DioramaWorld.tsx` & `WeatherEffects.tsx`:** Tự giảm số lượng hạt/cỏ xuống ~55% và tắt `AtmosphericSunbeam` shader trên chế độ `performance`.
- **`src/engine/useJourneyAudio.ts`:** Tách `musicBus` và `ambientBus`, tắt nhịp bánh tàu khi tàu đã dừng hẳn trong Ending Timeline, và lắng nghe `document.visibilitychange` để tạm dừng/khôi phục `AudioContext` khi chuyển tab hoặc khóa màn hình.
- **`src/components/OpeningHint.tsx`:** Chuyển sang `AnimatePresence` fade-out mượt mà.
- **Kiểm tra regression:** `10/10` file test, `36/36` test cases pass.

### Phase 8 — Configuration Validation
- **`src/data/validateJourney.ts` & `src/vite-env.d.ts`:** Bổ sung hàm `validateJourneyConfig` kiểm tra toàn bộ 8 ràng buộc cấu hình (mốc `[0, 1]`, `start < end`, liền mạch `0 → 1`, không trùng stage ID / memory ID, đường dẫn ảnh hợp lệ, thứ tự thoại tăng dần, mỗi ảnh khớp đúng khoảng chặng); chạy kiểm tra tự động trong môi trường dev tại `App.tsx`.
- **Kiểm tra regression:** `10/10` file test, `37/37` test cases pass; `tsc -b && vite build` exit 0.
