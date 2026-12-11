# Báo Cáo Kiểm Toán Kỹ Thuật (Technical Audit) — HerBirthday: Chuyến Tàu Kí Ức

**Ngày kiểm toán:** 2026-12-12  
**Phạm vi kiểm tra:** Toàn bộ cấu trúc kiến trúc hiện tại (`src/data/`, `src/engine/`, `src/scene/`, `src/components/`, `src/App.tsx`).  
**Baseline hiện tại:** `9/9` file test (`31/31` test cases) vượt qua; `tsc -b && vite build` thành công.

---

## 1. Current Implementation (Hiện trạng đã triển khai)

| Khu vực | File tham chiếu | Trạng thái hiện tại |
|---|---|---|
| **Journey Configuration** | `src/data/journey.ts` | Hoàn thiện về mặt dữ liệu: 6 chương (`station-start` → `station-end`), 13 đoạn thoại (`DIALOGUE_BEATS`), 16 ảnh mẫu (`MEMORY_PHOTOS`), lời chúc cuối (`ENDING_WISH`), `AUDIO_CONFIG`. Chưa có runtime schema/integrity validator. |
| **Placeholder Images** | `src/data/placeholderArt.ts` | Hoạt động ổn định: `createMemoryPlaceholderSvg()` tạo SVG data URI dạng bưu ảnh tông giấy kem sạch sẽ. |
| **Journey Store & Scroll** | `src/engine/journeyStore.ts`, `src/engine/useJourneyScroll.ts` | Cập nhật `progress ∈ [0, 1]` và `velocity` qua `requestAnimationFrame` với nội suy quán tính (`stepInertia`), không gọi `useState` trong vòng lặp kéo. Có hỗ trợ `pointer` + `wheel`. |
| **3D Train** | `src/scene/Train3D.tsx` | Hoàn thiện đoàn tàu 3D stylized, bánh xe quay đúng trục Z theo `velocity`, khói `InstancedMesh` 16 hạt, cửa trượt toa 1 hé mở kèm ánh sáng vàng, chiếu tọa độ màn hình `doorScreenPos`. |
| **Station Scene** | `src/scene/StationScene.tsx` | 2 nhà ga pop-up (`GA KHỞI ĐẦU`, `CHÚC MỪNG SINH NHẬT`) với `CanvasTexture` biển tên có `.dispose()` khi unmount. |
| **Diorama World** | `src/scene/DioramaWorld.tsx` | 5 phông nền hội họa crossfade mượt, texture cỏ cuộn, 3 ngôi nhà đồng quê `Cottage`, cỏ sóng gió `MeadowGrassPatch`, sóng biển shader `OceanWaves`, vách hang động `MountainCavePortal`, hoa pastel `FlowerMeadowPatch`, `AtmosphericSunbeam`, `TransitionMistVeil`. Geometry và Texture có `.dispose()` khi unmount. |
| **Weather Effects** | `src/scene/WeatherEffects.tsx` | 4 hệ hạt `InstancedMesh` (cát bụi hẻm núi, mưa nghiêng, cánh hoa, đom đóm) + ánh sáng chớp dịu, tái sử dụng `THREE.Object3D`. |
| **Audio Engine** | `src/engine/audioMix.ts`, `src/engine/useJourneyAudio.ts` | Hệ 7 lớp âm thanh Web Audio API mở khóa đồng bộ trên `pointerdown` và `toggleMute`, trộn mượt nhạc nền + gió + chim + sóng + mưa/sấm + hầm + dế + nhịp bánh tàu + chuông thiệp cuối. |
| **UI & Orientation** | `src/components/*`, `src/App.tsx` | `PortraitGuard` giữ nguyên `<Canvas>` khi xoay màn hình; `FloatingMemories` cập nhật `translate3d` bằng DOM ref; `MemoryLightbox` khóa kéo nền; `EndingCard` hiện thiệp viết tay vừa màn `844×390`. |

---

## 2. Identified Issues (Các vấn đề phát hiện)

### Nhóm A — Trạng thái hành trình & Ending Timeline
1. **Chưa tách bạch `EndingTimeline` khỏi `doorOpenProgress` thô (`journeyStore.ts`, `useJourneyScroll.ts`):** Hiện tại `computeStage5DoorProgress` chạy ngay khi `progress >= 0.945 && |velocity| < 0.002` rồi kích hoạt `endingTriggered` ngay tại `doorOpenProgress >= 0.72` mà không có phase chuyển tiếp rõ ràng (`decelerating` → khoảng lặng `stopped` → `door-opening` → `card-flying` → `reading`).
2. **Thiếu các biến trạng thái chuẩn hóa (`journeyStore.ts`):** Thiếu `direction` (`-1 | 0 | 1`), `isDragging`, `isPaused`, `isPhotoOpen`, `orientation`, và `qualityTier`.
3. **Thiếu điều hướng tiến/lùi & bảo vệ thao tác kéo (`useJourneyScroll.ts`):** Người dùng chỉ có thể kéo/cuộn; chưa có nút tiến/lùi nhỏ gọn hay phím mũi tên cho người gặp khó khăn khi kéo 48 màn hình; chưa lọc thao tác vuốt dọc vô ý (`|dy| > |dx|`) trước khi bắt đầu kéo ngang; chưa có lực cản nhẹ (soft damping) tại các mốc ảnh quan trọng.

### Nhóm B — Scene Transitions & Hiệu năng tính toán mỗi frame
4. **`computeAtmospherePalette(p)` bị gọi lặp ~9 lần mỗi frame (`StageScene.tsx`, `Train3D.tsx`, `StationScene.tsx`, `DioramaWorld.tsx`, `WeatherEffects.tsx`, `useJourneyAudio.ts`):** Mỗi hàm gọi lặp lại tính `bell()`, `smoothstep()`, và tạo chuỗi hex `#rrggbb` mới (~6 chuỗi/lần = ~50 chuỗi/frame) gây áp lực GC không cần thiết trên Safari iOS.
5. **Chưa thống nhất biến `weatherIntensity` (`journeyStore.ts`, `audioMix.ts`):** Chặng 3 đang dùng chung tên `rainFactor` để điều khiển sóng, mưa, gió, độ tối trời, tần suất sấm và âm thanh thay vì một biến chuẩn `weatherIntensity ∈ [0, 1]`.
6. **Chưa có trạng thái tạm dừng chuyển động nền (`isPaused`) (`WeatherEffects.tsx`, `Train3D.tsx`, `FloatingMemories.tsx`):** Khi người dùng mở ảnh (`MemoryLightbox`) hoặc mở thiệp cuối (`EndingCard`), hạt mưa/cánh hoa/đung đưa ảnh vẫn chạy hết tốc độ phía sau.

### Nhóm C — Tương tác ảnh kỷ niệm (`FloatingMemories.tsx`, `MemoryLightbox.tsx`)
7. **Thiếu 3 trạng thái rõ ràng & bảo vệ chạm-khi-kéo (`FloatingMemories.tsx`):**
   - Thiếu chuyển động nổi nhẹ theo thời gian ở trạng thái `Idle`.
   - Phản hồi `Focus` khi chạm/focus trên mobile còn mờ nhạt.
   - Chưa phân biệt vuốt ngang qua thẻ ảnh với chạm mở ảnh (`pointerdown` → `pointerup` lệch > 8px vẫn có thể kích hoạt `onClick` trên một số trình duyệt).
   - Thiếu `loading="lazy"`, `decoding="async"` và `onError` fallback về khung SVG mẫu nếu ảnh người dùng cung cấp bị lỗi.
8. **Chưa thể chuyển ảnh trước/sau ngay trong `MemoryLightbox.tsx`:** Người dùng phải đóng và kéo tìm thẻ tiếp theo; cũng thiếu `onError` fallback trong Lightbox.

### Nhóm D — Vòng đời WebGL, Audio & Accessibility
9. **Rò rỉ listener `webglcontextlost` & thiếu fallback khi WebGL không khả dụng (`StageScene.tsx`):** Listener gắn trong `onCreated` không được `removeEventListener` khi unmount; chưa kiểm tra hỗ trợ WebGL trước khi mount `<Canvas>` và chưa có `ErrorBoundary` bọc WebGL.
10. **Chưa có trạng thái tải ban đầu & preload phông nền (`StageScene.tsx`):** 5 phông nền JPG (~750 KB/ảnh) tải đồng thời qua `TextureLoader` ngay khi khởi tạo mà không có chỉ báo tải nhẹ hay ưu tiên tải.
11. **Chưa xử lý `document.visibilitychange` cho `AudioContext` (`useJourneyAudio.ts`):** Khi người dùng khóa màn hình iPhone hoặc chuyển sang tab khác, `AudioContext` tiếp tục chạy nền (hoặc bị iOS đưa vào trạng thái gián đoạn không tự `resume()` mượt khi quay lại); chưa tách riêng `musicBus` và `ambientBus`.
12. **Chưa có chế độ tự điều chỉnh hiệu năng (`qualityTier`) & giảm chuyển động (`OpeningHint.tsx`, `DioramaWorld.tsx`, `WeatherEffects.tsx`):** Số lượng hạt (`DUST_COUNT = 110`, `RAIN_COUNT = 160`, `PETAL_COUNT = 65`, `tuftCount = 175`) cố định cho mọi máy; `OpeningHint` biến mất đột ngột thay vì fade-out mượt.

### Nhóm E — Kiểm tra cấu hình (`journey.ts`)
13. **Thiếu hàm kiểm tra tính hợp lệ (`validateJourneyConfig`) cho người chỉnh sửa nội dung sau này:** Nếu người dùng thêm/sửa ảnh hoặc thoại với mốc `appearAt` ngoài `[0, 1]`, trùng ID hoặc sai chặng, lỗi chỉ lộ ra muộn khi chạy.

---

## 3. Technical Risks (Rủi ro kỹ thuật)

- **Áp lực bộ nhớ & GC trên Safari iOS:** Tải cùng lúc 5 ảnh 2K (`~3.8 MB` decoded texture ≈ ~30–40 MB VRAM mỗi ảnh) kết hợp gọi `computeAtmospherePalette` lặp nhiều lần/frame có thể làm iPhone RAM thấp giật nhẹ khi chạy lâu.
- **Mất WebGL Context khi khóa máy / chuyển app trên iPhone:** Không dọn dẹp listener và không có UI khôi phục/fallback thân thiện sẽ khiến người nhận nhìn thấy màn hình trắng.
- **Lỗi ảnh cá nhân hóa (`public/memories/*`):** Nếu người dùng gõ nhầm tên file hoặc ảnh hỏng khi deploy, thẻ ảnh trống sẽ phá vỡ trải nghiệm cảm xúc nếu không có fallback.
- **Xung đột chạm trên màn hình nhỏ (`844×390`):** Ảnh bay lớn ở giữa màn hình dễ bị chạm nhầm mở Lightbox khi người dùng chỉ muốn vuốt kéo tàu.

---

## 4. Recommended Adjustments (Đề xuất điều chỉnh theo Phase)

1. **Phase 1 (State & Interaction):** Chuẩn hóa nhóm trạng thái trong `journeyStore.ts` (không thêm thư viện ngoài); tách `EndingTimeline` thành máy trạng thái độc lập (`idle → decelerating → stopped → door-opening → card-flying → reading`); thêm `applyMilestoneResistance`, chống vuốt dọc nhầm hướng, phím mũi tên và component `JourneyNav` tiến/lùi nhỏ gọn.
2. **Phase 2 (Transitions & Caching):** Thêm `weatherIntensity` thống nhất điều khiển đồng bộ toàn bộ Chặng 3 (sóng, mưa, gió, độ tối, sấm, âm thanh); cache `atmosphere` một lần mỗi frame trong `journeyStore`; đồng bộ `isPaused`.
3. **Phase 3 (Memory Photo):** Nâng cấp `FloatingMemories` với trạng thái `Idle` (nổi nhẹ), `Focus` (nổi bật rõ), `Opened` (Lightbox có nút Trước/Sau + phím mũi tên), chống tap nhầm khi kéo, lazy-load và fallback SVG khi ảnh lỗi.
4. **Phase 4 & 5 (Ending & Orientation):** Kết nối `EndingCard` với `EndingTimeline` chậm rãi có nhịp nghỉ; đồng bộ `journeyStore.orientation` trong `PortraitGuard` và bổ sung tùy chọn phụ *"Xem tiếp ở màn hình dọc"* cho thiết bị khóa xoay cứng.
5. **Phase 6 & 7 (Performance, Lifecycle & A11y):** Thêm `deviceProfile.ts` tự chọn `high` vs `performance` (giảm mật độ hạt/cỏ trên thiết bị yếu hoặc `prefers-reduced-motion`); tách `musicBus`/`ambientBus` + xử lý `visibilitychange` trong `useJourneyAudio.ts`; bọc `StageScene` bằng WebGL check + `ErrorBoundary` + listener cleanup + loading indicator dịu nhẹ; làm mờ mượt `OpeningHint`.
6. **Phase 8 (Validation):** Tạo `src/data/validateJourney.ts` kiểm tra toàn bộ 8 ràng buộc cấu hình và thêm test âm tính.

---

## 5. Files Requiring Modification (Danh sách file cần tạo/chỉnh sửa)

- **Tạo mới:**
  - `docs/TECHNICAL_AUDIT.md` *(Phase 0)*
  - `src/components/JourneyNav.tsx` *(Phase 1)*
  - `src/engine/deviceProfile.ts` *(Phase 6)*
  - `src/data/validateJourney.ts` *(Phase 8)*
  - `docs/IMPLEMENTATION_LOG.md`, `docs/TEST_REPORT.md` *(Phase 9)*
- **Chỉnh sửa:**
  - `src/engine/journeyStore.ts`, `src/engine/useJourneyScroll.ts`, `src/engine/audioMix.ts`, `src/engine/useJourneyAudio.ts`
  - `src/scene/StageScene.tsx`, `src/scene/DioramaWorld.tsx`, `src/scene/WeatherEffects.tsx`, `src/scene/Train3D.tsx`, `src/scene/StationScene.tsx`
  - `src/components/FloatingMemories.tsx`, `src/components/MemoryLightbox.tsx`, `src/components/EndingCard.tsx`, `src/components/PortraitGuard.tsx`, `src/components/OpeningHint.tsx`, `src/App.tsx`
  - Các file test trong `src/**/__tests__/*` *(không chỉnh nội dung cá nhân trong `src/data/journey.ts`)*.
