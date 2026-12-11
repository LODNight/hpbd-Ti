# Bản Đồ Hành Trình Chính Thức — Chuyến Tàu Ký Ức (Master Implementation)

Tài liệu đối chiếu cấu trúc 5 chặng, **132 ảnh/video thật**, chuỗi **Hang Pha Lê Chặng 03**, và vùng không gian bến ga sạch ảnh (`Zone A–E`) tại [src/data/journey.ts](../src/data/journey.ts), [src/data/memoriesManifest.ts](../src/data/memoriesManifest.ts), [src/engine/journeyStore.ts](../src/engine/journeyStore.ts) và [src/engine/audioMix.ts](../src/engine/audioMix.ts).

---

## 1. Bản Đồ Tiến Độ Chuẩn (`progress: 0.000 → 1.000`)

| Chặng | Bối cảnh & Phân đoạn không gian | Vùng ảnh (`Zone A`) | `approachStart` (`Zone B`) | **Vùng Ga Sạch Ảnh (`Zone C`: entry – center – exit)** | Biển hiệu Ga | Số kỷ niệm |
|---|---|---:|---:|---|---|---:|
| **00 · Intro** | Ga Khởi Hành 3 giai đoạn (`waiting → ticket → departed`) | — | — | `0.000` | `GA KHỞI HÀNH` | 0 |
| **01 · Khởi đầu** | Đồng cỏ nắng sớm, nhà đồng quê & chim hót | `0.028 – 0.102` | `0.106` | `0.114 – 0.122 – 0.130` | `GA KHỞI ĐẦU` | **16** |
| **02 · Những vất vả** | Hẻm núi (`0.130–0.245`) → Biển & Bão (`0.245–0.365`) → Đường hầm (`0.365–0.426`) | `0.142 – 0.418` | `0.422` | `0.432 – 0.441 – 0.450` | `GA NHỮNG VẤT VẢ` | **42** |
| **03 · Niềm vui của em** | **3A Hang Pha Lê Phát Sáng** (`0.450–0.545`) → **3B Cửa Ra Hang** (`0.545–0.575`) → **3C Đường Ray Ngoài Trời** (`0.575–0.646`) | `0.464 – 0.642` | `0.646` | `0.655 – 0.665 – 0.675` | `GA NIỀM VUI CỦA EM` | **27** |
| **04 · Sinh nhật** | Hoàng hôn → Sân ga đêm đèn lồng & lời chúc sinh nhật | `0.688 – 0.764` | `0.768` | `0.777 – 0.786 – 0.795` | `GA SINH NHẬT` | **18** |
| **05 · Đặc biệt** | Đêm xanh sâu ấm áp (khoảnh khắc chung Bin & Ti) | `0.808 – 0.928` | `0.932` | `0.941 – 0.950 – 0.960` | `GA NHỮNG KHOẢNH KHẮC ĐẶC BIỆT` | **29** |
| **06 · Bức thư cuối** | Góc bàn gỗ đèn vàng & thư viết tay (`12/12 — 03:20`) | — | — | `0.985` | `GÓC NHỎ CUỐI SÂN GA` | Thư cuối |

*(Bên trong `Zone C` của cả 5 ga, `computeStationPhotoMask(progress) === 0` và mọi tương tác ảnh đều tắt cả khi kéo xuôi lẫn kéo ngược.)*
