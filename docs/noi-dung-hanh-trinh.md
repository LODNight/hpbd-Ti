# Bảng Tổng Hợp Hành Trình, 5 Bến Ga Chặng & Hệ Thống Âm Thanh

Tài liệu đối chiếu câu chuyện, **132 ảnh/video thật**, **5 bến ga chặng** (`StationStop.tsx` & `StationScene.tsx`), và thiết kế âm thanh theo trạng thái ([src/data/journey.ts](../src/data/journey.ts), [src/data/memoriesManifest.ts](../src/data/memoriesManifest.ts), [src/engine/audioMix.ts](../src/engine/audioMix.ts)).

---

## 1. Cấu Trúc 5 Chặng Ảnh + Góc Thư Cuối (`132` Kỷ Niệm)

| Chặng | Tiêu đề | Số kỷ niệm | Mốc nội dung | Bến ga kết chặng | Mốc ga |
|---|---|---:|---|---|---:|
| **00** | Ga Khởi Hành | — | `0.00 – 0.02` | Ga Khởi Hành (nắng sớm) | `0.000` |
| **01** | **Khởi đầu** | **16** | `0.02 – 0.14` (`meadow`) | **Ga Khởi đầu** | `0.136` |
| **02** | **Những vất vả** | **42** | `0.14 – 0.48` (`mountains` → `storm` → `tunnel`) | **Ga Những vất vả** | `0.474` |
| **03** | **Niềm vui của em** | **27** | `0.48 – 0.67` (`flowers`) | **Ga Niềm vui của em** | `0.665` |
| **04** | **Sinh nhật** | **18** | `0.67 – 0.79` (`birthday`) | **Ga Sinh nhật** | `0.785` |
| **05** | **Những khoảnh khắc đặc biệt** | **29** | `0.79 – 0.96` (`special`) | **Ga Những khoảnh khắc đặc biệt** | `0.956` |
| **06** | **Bức thư cuối cùng** | Thư viết tay | `0.96 – 1.00` (`station-end`) | **Góc riêng cuối sân ga** | `0.990` |

---

## 2. Thiết Kế Âm Thanh Theo Chặng & Trạng Thái Ga

- **4 giai đoạn bến ga (`advanceStationState`):** `traveling` → `arriving` (giảm nhạc nền, phanh hơi 1 lần, chuông ga tới) → `idle` (nhạc tĩnh dịu + không khí sân ga, dừng tiếng bánh tàu) → `departing` (tín hiệu cửa + còi hơi nhẹ 1 lần, crossfade sang chặng mới).
- **Âm nhạc & Môi trường từng chặng:**
  - **01 · Khởi đầu (`meadow`):** Chim hót, gió nhẹ đồng cỏ · Piano + acoustic `Cmaj7` sáng ấm.
  - **02 · Những vất vả (`hardship`):** Gió hẻm núi, sóng & mưa bão, tiếng vọng hầm · Piano trầm + strings dịu `Am9–Fmaj7`.
  - **03 · Niềm vui của em (`happiness`):** Chim hót & gió thảo nguyên · Piano + acoustic `Gmaj7` trong trẻo.
  - **04 · Sinh nhật (`birthday`):** Không gian đêm sớm & chuông nhỏ · Piano + hộp nhạc `Fmaj7` ấm áp.
  - **05 · Đặc biệt (`special`):** Dế đêm & gió nhẹ · Piano sâu lắng + strings `Ebmaj7`.
  - **06 · Bức thư cuối (`final-letter`):** Sân ga đêm yên tĩnh · Piano tối giản âm lượng rất nhỏ.
