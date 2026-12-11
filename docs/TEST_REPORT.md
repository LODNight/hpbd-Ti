# Báo Cáo Kiểm Thử & Nghiệm Thu (Test Report) — HerBirthday

**Ngày kiểm thử:** 2026-12-12  
**Phiên bản mã nguồn:** Sau hoàn thiện Phase 0 → Phase 9  
**Kết quả tự động:**
- **Vitest (`npx vitest run`):** `10/10` file test, `37/37` test cases PASS (`0` lỗi).
- **Production Build (`tsc -b && vite build`):** Exit `0` (TypeScript strict + Vite bundle sạch).
- **Trình duyệt giả lập (Desktop Chromium Playwright):** Đã kiểm tra thực tế trên `844×390` (iPhone ngang), `390×844` (điện thoại dọc) và `1024×768` (iPad ngang) với `0` lỗi console/WebGL.

---

## 1. Bảng Đối Chiếu Test Cases (T01 – T14)

| ID | Kịch bản kiểm thử | Phương thức kiểm chứng | Kết quả | Chi tiết quan sát thực tế |
|---|---|---|---|---|
| **T01** | Kéo liên tục từ đầu đến cuối | Vitest (`journeyStore.test.ts`, `useJourneyScroll.test.tsx`) + Browser (`844×390`) | **PASS** | `progress` tăng mượt trong `[0, 1]`, đi qua cả nút `Đi tiếp` lẫn kéo/cuộn liên tục không bị nhảy hay khựng. |
| **T02** | Kéo ngược về đầu | Vitest (`stepInertia`, `getAdjacentMilestoneProgress`) + Browser (`Chặng trước`) | **PASS** | Tàu, bánh xe, phông nền và câu thoại lùi lại chính xác về ga đầu. |
| **T03** | Mở và đóng ảnh không mất progress | Vitest (`overlays.test.tsx`) + Browser (`844×390`) | **PASS** | `MemoryLightbox` giữ `journeyStore.progress` nguyên vẹn trước và sau khi đóng; `isPaused` bật khi xem và tắt khi đóng. |
| **T04** | Mở ảnh khi đang kéo không xung đột | Vitest (`useJourneyScroll.test.tsx`) + Browser + Logic guard `< 8px` | **PASS** | `FloatingMemories` chặn `onClick` nếu con trỏ dịch > `8px` khi kéo; `isLocked` khóa kéo nền khi Lightbox đang mở. |
| **T05** | Chuyển portrait → landscape | Vitest (`overlays.test.tsx`) + Browser (`844×390 → 390×844 → 844×390`) | **PASS** | Khi xoay về `844×390`, giữ nguyên vị trí tàu, tiến độ và cả `MemoryLightbox` đang mở mà không tạo lại `<Canvas>`. |
| **T06** | Chuyển landscape → portrait | Vitest (`overlays.test.tsx`) + Browser (`390×844`) | **PASS** | Hiển thị `PortraitGuard` (`z-[100]`) che hoàn toàn màn hình kèm nút dự phòng *"Xem tiếp ở màn hình dọc"*. |
| **T07** | Tắt âm thanh | Vitest (`useJourneyAudio.test.ts`) + Browser (`Tắt âm thanh` ↔ `Bật âm thanh`) | **PASS** | Khi tắt loa, toàn bộ điều hướng, hiệu ứng và câu chuyện hoạt động bình thường. |
| **T08** | Ảnh lỗi có fallback | Vitest (`overlays.test.tsx` `fireEvent.error`) | **PASS** | Cả `FloatingMemories` và `MemoryLightbox` tự chuyển sang khung SVG mẫu khi ảnh gốc báo lỗi. |
| **T09** | WebGL không khả dụng | Vitest (`StageScene.test.tsx`, mock `isWebGLSupported() = false`) | **PASS** | Hiển thị giao diện nền kể chuyện thân thiện (`data-testid="webgl-fallback"`), vẫn kéo xem ảnh và đọc lời chúc bình thường. |
| **T10** | Đến ga cuối chạy đúng trình tự Ending | Vitest (`advanceEndingTimeline`) + Browser (`844×390`) | **PASS** | Tàu dừng hẳn → khoảng lặng `0.55s` → cửa toa tàu hé mở chậm rãi kèm ánh sáng ấm → thiệp viết tay bay ra giữa màn hình hiện từng chữ. |
| **T11** | Nhấn Replay reset toàn bộ | Vitest (`EndingCard.test.tsx`) + Browser (`Đi lại chuyến tàu`) | **PASS** | Reset toàn bộ `progress = 0`, `endingPhase = 'idle'`, `doorOpenProgress = 0`, `hasStarted = false`, đóng thiệp và ẩn `AudioToggle`/`JourneyNav`. |
| **T12** | Chuyển tab rồi quay lại | Vitest (`useJourneyAudio.test.ts` mock `AudioContext` + `visibilitychange`) | **PASS** | `AudioContext.suspend()` gọi khi `document.hidden = true` và `resume()` khi quay lại (nếu chưa tắt tiếng). |
| **T13** | Màn hình iPhone `844×390` thiệp không tràn/cuộn | Browser (`844×390`, `step_20`) | **PASS** | Thiệp cao `205.03px` (nằm gọn trong `y: 92.7..297.7`), **không có thanh cuộn dọc**, đủ nút đóng, tiêu đề, 3 đoạn chúc, chữ ký và *"Đi lại chuyến tàu"*. |
| **T14** | Chạy liên tục không rò rỉ bộ nhớ | Kiểm tra mã nguồn + Browser soak check | **PARTIAL** | Đã kiểm chứng zero per-frame React `useState`, dọn dẹp geometry/texture/listener và zero console errors trên desktop Chromium; **chưa chạy kiểm thử ngâm dài hạn trên phần cứng iPhone/iPad thật**. |

---

## 2. Trạng thái theo thiết bị mục tiêu

| Thiết bị / Trình duyệt | Trạng thái | Ghi chú |
|---|---|---|
| **Chrome / Edge Desktop** | Đã kiểm chứng (`844×390`, `390×844`, `1024×768`) | Hoạt động ổn định, `0` lỗi console/WebGL. |
| **Safari iOS trên iPhone thật** | Chưa kiểm thử thiết bị vật lý | Cần mở địa chỉ LAN (`npm run dev -- --host`) trên iPhone thật để kiểm tra âm thanh cảm ứng thực tế và độ mượt FPS khi ngâm lâu (`T14`). |
| **Safari trên iPad thật (landscape)** | Đã mô phỏng `1024×768` trên Chromium; chưa kiểm tra máy thật | Khung hình `1024×768` gọn đẹp; cần xác nhận thêm bằng thao tác vuốt tay trực tiếp trên iPad. |
