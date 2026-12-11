# Bảng Tổng Hợp Nội Dung — Chuyến Tàu Kí Ức (HerBirthday)

> **Hướng dẫn nhanh:** Bạn có thể điền trực tiếp ảnh, lời thoại và lời chúc của mình vào mẫu dưới đây rồi cập nhật vào [`src/data/journey.ts`](../src/data/journey.ts) (hoặc gửi lại file này để mình tự điền vào code giúp bạn).

---

## 1. Tổng Quan Các Chặng Hành Trình

Tổng độ dài toàn chuyến tàu: **36 lần kéo ngang màn hình** (`progress: 0.00 → 1.00`).

| STT | Phần / Chặng | Mốc `progress` | Tỉ lệ | Độ dài kéo (~màn hình) | Bối cảnh & Hiệu ứng chính | Số ô ảnh |
|---|---|---|---:|---:|---|---:|
| 0 | **Ga Khởi Đầu** | `0.00 – 0.06` | 6% | ~2.2 màn hình | Nhà ga sáng nhẹ, đoàn tàu đỗ sẵn, chỉ hiện dòng hướng dẫn kéo | 0 |
| 1 | **Chặng 1: Cánh Đồng Cỏ** | `0.06 – 0.24` | 18% | ~6.5 màn hình | Nền đồng cỏ Ghibli, cỏ lượn trong gió, 3 ngôi nhà đồng quê tỏa khói nhẹ, núi mờ phía sau | 4 |
| 2 | **Chặng 2: Hẻm Núi Cát Bụi** | `0.24 – 0.42` | 18% | ~6.5 màn hình | Nền hẻm núi lớn tông đất đỏ ấm, 2 tầng vách đá, hiệu ứng cát bụi bay ngang | 3 |
| 3 | **Chặng 3: Biển Lặng → Giông Bão** | `0.42 – 0.59` | 17% | ~6.1 màn hình | *`0.42–0.46` (~1.4 màn):* Mặt biển lặng sóng (không núi).<br>*`0.46–0.59` (~4.7 màn):* Sóng dâng lớn theo scroll, mưa gió mạnh dần + chớp dịu + tiếng mưa | 3 |
| 4a | **Chặng 4a: Đường Hầm Vách Núi** | `0.59 – 0.69` | 10% | ~3.6 màn hình | Tàu chui vào cửa hang vách núi, không gian tối ấm chỉ sáng đèn tàu & khung ảnh | 3 |
| 4b | **Chặng 4b: Thảo Nguyên Hoa** | `0.69 – 0.89` | 20% | ~7.2 màn hình | Ánh sáng vàng ùa ra ở cửa hang, mở ra thảo nguyên hoa pastel kéo dài, cỏ gió & cánh hoa bay | 3 |
| 5 | **Chặng 5: Nhà Ga Điểm Cuối** | `0.89 – 1.00` | 11% | ~4.0 màn hình | Trời đêm sao & đom đóm, nhạc dịu lại; từ `0.96+` cửa tàu hé mở, thiệp viết tay bay ra giữa màn hình hiện từng chữ | Thiệp cuối |

---

## 2. Mẫu Nội Dung Từng Chặng (Điền Ảnh & Chữ)

### Chặng 1: Cánh Đồng Cỏ (`0.06 – 0.24`)

**Lời thoại dẫn chuyện (`DIALOGUE_BEATS`):**
- `b-01` (`0.07`): Chuyến tàu nhỏ rời ga, chậm rãi lăn bánh qua những ngày đầu thật nhẹ nhàng.
- `b-02` (`0.13`): Bên ngoài cửa sổ là cánh đồng cỏ lượn trong gió, những ngôi nhà nhỏ và dãy núi xa phủ nắng.
- `b-03` (`0.19`): Những cuộc trò chuyện vu vơ ngày ấy, không ngờ lại mở ra cả một hành trình dài.

**Danh sách ảnh (`public/memories/`):**

| Mã ảnh | Mốc hiện | Khung tỉ lệ | Tên file ảnh bạn muốn thay | Tiêu đề ảnh | Chú thích (khi chạm phóng to) |
|---|---|---|---|---|---|
| `m-01` | `0.090` | Dọc (`portrait`) | `/memories/01.jpg` | Ngày đầu gặp gỡ | Khoảnh khắc đầu tiên khiến mọi thứ xung quanh bỗng trở nên dịu dàng hơn. |
| `m-02` | `0.140` | Ngang (`landscape`) | `/memories/02.jpg` | Buổi chiều gió nhẹ | Những câu chuyện kể mãi không hết bên ly nước mát giữa chiều nắng nhạt. |
| `m-03` | `0.190` | Vuông (`square`) | `/memories/03.jpg` | Nụ cười trên đồng cỏ | Một tấm ảnh nhỏ lưu giữ sự bình yên thật giản dị của hai đứa. |
| `m-04` | `0.225` | Dọc (`portrait`) | `/memories/04.jpg` | Ngôi nhà ven đồi | Ước gì thời gian lúc ấy cứ trôi chậm rãi như mây trên đỉnh núi. |

---

### Chặng 2: Hẻm Núi Cát Bụi (`0.24 – 0.42`)

**Lời thoại dẫn chuyện:**
- `b-04` (`0.26`): Đường ray dẫn vào một hẻm núi lớn, gió thổi tung những lớp cát bụi mờ ảo dọc triền đá.
- `b-05` (`0.34`): Có lúc chông gai, cát bụi mịt mù phía trước, nhưng chuyến tàu vẫn giữ nhịp đi tiếp.

**Danh sách ảnh:**

| Mã ảnh | Mốc hiện | Khung tỉ lệ | Tên file ảnh bạn muốn thay | Tiêu đề ảnh | Chú thích |
|---|---|---|---|---|---|
| `m-05` | `0.275` | Ngang (`landscape`) | `/memories/05.jpg` | Những ngày bận rộn | Dù đường qua hẻm núi có bụi mờ và mệt một chút, vẫn luôn có nhau cổ vũ. |
| `m-06` | `0.330` | Dọc (`portrait`) | `/memories/06.jpg` | Cùng nhau vượt dốc | Từng thử thách nho nhỏ qua đi lại làm tụi mình hiểu nhau hơn một chút. |
| `m-07` | `0.385` | Vuông (`square`) | `/memories/07.jpg` | Điểm tựa bình yên | Cảm ơn vì đã luôn kiên nhẫn và nắm tay thật chặt. |

---

### Chặng 3: Biển Lặng → Giông Bão (`0.42 – 0.59`)

**Lời thoại dẫn chuyện:**
- `b-06` (`0.43`): Tàu chạy ngang qua mặt biển rộng lặng sóng, gió biển mằn mặn thổi nhẹ ngoài khung cửa.
- `b-07` (`0.51`): Sóng biển bỗng dâng lớn dần, mưa gió ập tới cùng ánh chớp lóe sáng giữa trời khơi — nhưng cạnh cậu vẫn thấy ấm.

**Danh sách ảnh:**

| Mã ảnh | Mốc hiện | Khung tỉ lệ | Tên file ảnh bạn muốn thay | Tiêu đề ảnh | Chú thích |
|---|---|---|---|---|---|
| `m-08` | `0.455` | Dọc (`portrait`) | `/memories/08.jpg` | Chiều biển lặng | Gió biển đầu chiều thật êm, trước khi những cơn sóng ngoài khơi nổi lên. |
| `m-09` | `0.510` | Ngang (`landscape`) | `/memories/09.jpg` | Ánh đèn qua khung kính | Những giọt mưa lăn dài trên cửa sổ tàu, phản chiếu bao kỷ niệm khó quên. |
| `m-10` | `0.560` | Vuông (`square`) | `/memories/10.jpg` | Sau cơn mưa trời lại sáng | Không cơn bão nào kéo dài mãi, miễn là mình đừng rời chuyến tàu này. |

---

### Chặng 4a: Trong Đường Hầm Vách Núi (`0.59 – 0.69`)

**Lời thoại dẫn chuyện:**
- `b-08` (`0.60`): Tàu chui vào đường hầm sâu trong vách núi — một khoảng lặng ấm áp với ánh đèn toa tàu.
- `b-08b` (`0.65`): Giữa không gian tĩnh lặng ấy, từng khoảnh khắc đáng nhớ lại nhẹ nhàng hiện lên trước mắt.

**Danh sách ảnh:**

| Mã ảnh | Mốc hiện | Khung tỉ lệ | Tên file ảnh bạn muốn thay | Tiêu đề ảnh | Chú thích |
|---|---|---|---|---|---|
| `m-t1` | `0.615` | Ngang (`landscape`) | `/memories/11.jpg` | Khoảng lặng trong hầm | Ánh đèn vàng hắt nhẹ qua khung cửa, giữ lại những điều bình yên nhất. |
| `m-t2` | `0.645` | Dọc (`portrait`) | `/memories/12.jpg` | Điều muốn giữ mãi | Có những kỉ niệm càng nhìn lại càng thấy quý giá theo thời gian. |
| `m-t3` | `0.675` | Vuông (`square`) | `/memories/13.jpg` | Sắp tới ánh sáng rồi | Chỉ còn một đoạn ngắn nữa thôi, khung cảnh đẹp nhất đang chờ phía trước. |

---

### Chặng 4b: Lướt Ra Thảo Nguyên Hoa (`0.69 – 0.89`)

**Lời thoại dẫn chuyện:**
- `b-09` (`0.71`): Ánh sáng ùa tới… chuyến tàu lướt ra giữa một thảo nguyên hoa bạt ngàn rực rỡ.
- `b-10` (`0.80`): Mọi chặng đường đã đi qua đều đáng giá, khi cuối cùng ta được ngắm khoảnh khắc này cùng nhau.

**Danh sách ảnh:**

| Mã ảnh | Mốc hiện | Khung tỉ lệ | Tên file ảnh bạn muốn thay | Tiêu đề ảnh | Chú thích |
|---|---|---|---|---|---|
| `m-11` | `0.735` | Ngang (`landscape`) | `/memories/14.jpg` | Ánh nắng đầu tiên | Khoảnh khắc bước ra khỏi đường hầm và thấy cả bầu trời bừng sáng. |
| `m-12` | `0.795` | Dọc (`portrait`) | `/memories/15.jpg` | Giữa mùa hoa nở | Mong tuổi mới của cậu lúc nào cũng rực rỡ và thơm ngát như thảo nguyên này. |
| `m-13` | `0.855` | Vuông (`square`) | `/memories/16.jpg` | Khoảnh khắc rạng rỡ nhất | Chúc mọi điều dịu dàng nhất trên thế gian đều tìm đến với cậu. |

---

### Chặng 5: Nhà Ga Điểm Cuối & Thiệp Viết Tay (`0.89 – 1.00`)

**Lời thoại dẫn chuyện:**
- `b-11` (`0.90`): Trời đã dịu tối, ánh đèn nhà ga điểm cuối sáng lên ấm áp…
- `b-12` (`0.95`): Chuyến tàu dừng bánh. Có một lời nhắn nhỏ đang chờ ở khe cửa toa tàu.

**Nội dung Thiệp Viết Tay (`ENDING_WISH`):**
- **Dòng nhỏ đầu thiệp (`eyebrow`):** Ga Điểm Cuối · Sinh Nhật Vui Vẻ
- **Tiêu đề (`title`):** Chúc mừng sinh nhật cậu
- **Đoạn 1:** Cảm ơn cậu vì đã cùng đi qua biết bao chặng đường, từ những ngày nắng nhẹ đến cả những chiều mưa giông.
- **Đoạn 2:** Chúc tuổi mới của cậu luôn thật bình yên, thật nhiều tiếng cười và rực rỡ như thảo nguyên hoa vừa đi qua.
- **Đoạn 3:** Mong rằng trên những chuyến tàu tiếp theo, chúng mình vẫn luôn ngồi cạnh nhau như thế này nhé.
- **Chữ ký (`signature`):** Từ người luôn đồng hành cùng cậu

---

## 3. Tài Nguyên Âm Thanh & Thư Mục Thay Thế

| Loại tài nguyên | Đường dẫn trong dự án | Ghi chú |
|---|---|---|
| **Ảnh kỷ niệm (16 ảnh)** | `public/memories/` | Đặt ảnh `.jpg/.png/.webp` vào đây rồi đổi `src` trong `src/data/journey.ts` |
| **Nhạc nền chính** | `public/audio/bgm.mp3` | Nếu chưa thêm file, web tự phát giai điệu hộp nhạc dịu nhẹ thay thế |
| **Phông nền 5 chặng (Nano Banana)** | `public/backgrounds/stage-1..5.jpg` | Đã tạo sẵn, tự động crossfade mượt giữa 5 chặng |
| **Texture bãi cỏ (Nano Banana)** | `public/backgrounds/grass-meadow-texture.jpg` | Đã tạo sẵn, cuộn liền mạch theo tàu |
