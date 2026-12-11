# Bảng Tổng Hợp Nội Dung — Chuyến Tàu Kí Ức (Bản chậm 48 màn hình)

> **Hướng dẫn nhanh:** Bạn có thể điền trực tiếp ảnh, lời thoại và lời chúc của mình vào mẫu dưới đây rồi cập nhật vào [`src/data/journey.ts`](../src/data/journey.ts) (hoặc gửi lại file này để mình tự điền vào code giúp bạn).

---

## 1. Tổng Quan Các Chặng Hành Trình

Tổng độ dài toàn chuyến tàu: **48 lần kéo ngang màn hình** (`progress: 0.00 → 1.00`, màn thứ = mốc × 48).

| STT | Phần / Chặng | Mốc `progress` | Tỉ lệ | Số màn hình | Bối cảnh & Hiệu ứng chính | Số ô ảnh |
|---|---|---|---:|---:|---|---:|
| 0 | **Ga Khởi Đầu** | `0.00 – 0.03` | 3% | ~1.4 | Nhà ga sáng nhẹ, đoàn tàu đỗ sẵn, chỉ hiện dòng hướng dẫn kéo | 0 |
| 1 | **Chặng 1: Cánh Đồng Cỏ** | `0.03 – 0.22` | 19% | ~9.1 | Nền đồng cỏ Ghibli, cỏ lượn trong gió, 3 ngôi nhà đồng quê tỏa khói nhẹ, núi mờ phía sau | 4 |
| 2 | **Chặng 2: Hẻm Núi Cát Bụi** | `0.22 – 0.40` | 18% | ~8.6 | Nền hẻm núi lớn tông đất đỏ ấm, 2 tầng vách đá, hiệu ứng cát bụi bay ngang | 3 |
| 3 | **Chặng 3: Biển Lặng → Giông Bão** | `0.40 – 0.58` | 18% | ~8.6 | *`0.40–0.44` (~1.9 màn):* Mặt biển lặng sóng (không núi).<br>*`0.44–0.58` (~6.7 màn):* Sóng dâng lớn theo scroll, mưa gió mạnh dần + chớp dịu + tiếng mưa | 3 |
| 4a | **Chặng 4a: Đường Hầm Vách Núi** | `0.58 – 0.68` | 10% | ~4.8 | Tàu chui vào cửa hang vách núi, không gian tối ấm chỉ sáng đèn tàu & khung ảnh | 3 |
| 4b | **Chặng 4b: Thảo Nguyên Hoa** | `0.68 – 0.88` | 20% | ~9.6 | Ánh sáng vàng ùa ra ở cửa hang, mở ra thảo nguyên hoa pastel kéo dài, cỏ gió & cánh hoa bay | 3 |
| 5 | **Chặng 5: Nhà Ga Điểm Cuối** | `0.88 – 1.00` | 12% | ~5.8 | Trời đêm sao & đom đóm, nhạc dịu lại; từ `0.945` cửa tàu hé mở, thiệp viết tay bay ra giữa màn hình hiện từng chữ | Thiệp cuối |

---

## 2. Mẫu Nội Dung Từng Chặng (Theo mốc mới 48 màn hình)

### Ga Khởi Đầu & Chặng 1: Cánh Đồng Cỏ (`0.03 – 0.22`)

**Lời thoại dẫn chuyện:**
- `b-01` (`0.035` · màn 1.7): Chuyến tàu nhỏ rời ga, chậm rãi lăn bánh qua những ngày đầu thật nhẹ nhàng.
- `b-02` (`0.082` · màn 3.9): Bên ngoài cửa sổ là cánh đồng cỏ lượn trong gió, những ngôi nhà nhỏ và dãy núi xa phủ nắng.
- `b-03` (`0.128` · màn 6.1): Những cuộc trò chuyện vu vơ ngày ấy, không ngờ lại mở ra cả một hành trình dài.

| Mã ảnh | Mốc | Màn thứ | Khung tỉ lệ | File ảnh thay thế | Tiêu đề ảnh | Chú thích |
|---|---:|---:|---|---|---|---|
| `m-01` | `0.060` | 2.9 | Dọc | `/memories/01.jpg` | Ngày đầu gặp gỡ | Khoảnh khắc đầu tiên khiến mọi thứ xung quanh bỗng trở nên dịu dàng hơn. |
| `m-02` | `0.105` | 5.0 | Ngang | `/memories/02.jpg` | Buổi chiều gió nhẹ | Những câu chuyện kể mãi không hết bên ly nước mát giữa chiều nắng nhạt. |
| `m-03` | `0.155` | 7.4 | Vuông | `/memories/03.jpg` | Nụ cười trên đồng cỏ | Một tấm ảnh nhỏ lưu giữ sự bình yên thật giản dị của hai đứa. |
| `m-04` | `0.195` | 9.4 | Dọc | `/memories/04.jpg` | Ngôi nhà ven đồi | Ước gì thời gian lúc ấy cứ trôi chậm rãi như mây trên đỉnh núi. |

---

### Chặng 2: Hẻm Núi Cát Bụi (`0.22 – 0.40`)

**Lời thoại dẫn chuyện:**
- `b-04` (`0.230` · màn 11.0): Đường ray dẫn vào một hẻm núi lớn, gió thổi tung những lớp cát bụi mờ ảo dọc triền đá.
- `b-05` (`0.285` · màn 13.7): Có lúc chông gai, cát bụi mịt mù phía trước, nhưng chuyến tàu vẫn giữ nhịp đi tiếp.

| Mã ảnh | Mốc | Màn thứ | Khung tỉ lệ | File ảnh thay thế | Tiêu đề ảnh | Chú thích |
|---|---:|---:|---|---|---|---|
| `m-05` | `0.255` | 12.2 | Ngang | `/memories/05.jpg` | Những ngày bận rộn | Dù đường qua hẻm núi có bụi mờ và mệt một chút, vẫn luôn có nhau cổ vũ. |
| `m-06` | `0.320` | 15.4 | Dọc | `/memories/06.jpg` | Cùng nhau vượt dốc | Từng thử thách nho nhỏ qua đi lại làm tụi mình hiểu nhau hơn một chút. |
| `m-07` | `0.370` | 17.8 | Vuông | `/memories/07.jpg` | Điểm tựa bình yên | Cảm ơn vì đã luôn kiên nhẫn và nắm tay thật chặt. |

---

### Chặng 3: Biển Lặng → Giông Bão (`0.40 – 0.58`, sóng nổi từ `0.44`)

**Lời thoại dẫn chuyện:**
- `b-06` (`0.405` · màn 19.4): Tàu chạy ngang qua mặt biển rộng lặng sóng, gió biển mằn mặn thổi nhẹ ngoài khung cửa.
- `b-07` (`0.460` · màn 22.1): Sóng biển bỗng dâng lớn dần, mưa gió ập tới cùng ánh chớp lóe sáng giữa trời khơi — nhưng cạnh cậu vẫn thấy ấm.

| Mã ảnh | Mốc | Màn thứ | Khung tỉ lệ | File ảnh thay thế | Tiêu đề ảnh | Chú thích |
|---|---:|---:|---|---|---|---|
| `m-08` | `0.425` | 20.4 | Dọc | `/memories/08.jpg` | Chiều biển lặng | Gió biển đầu chiều thật êm, trước khi những cơn sóng ngoài khơi nổi lên. |
| `m-09` | `0.500` | 24.0 | Ngang | `/memories/09.jpg` | Ánh đèn qua khung kính | Những giọt mưa lăn dài trên cửa sổ tàu, phản chiếu bao kỷ niệm khó quên. |
| `m-10` | `0.550` | 26.4 | Vuông | `/memories/10.jpg` | Sau cơn mưa trời lại sáng | Không cơn bão nào kéo dài mãi, miễn là mình đừng rời chuyến tàu này. |

---

### Chặng 4a: Đường Hầm Vách Núi (`0.58 – 0.68`)

**Lời thoại dẫn chuyện:**
- `b-08` (`0.585` · màn 28.1): Tàu chui vào đường hầm sâu trong vách núi — một khoảng lặng ấm áp với ánh đèn toa tàu.
- `b-08b` (`0.625` · màn 30.0): Giữa không gian tĩnh lặng ấy, từng khoảnh khắc đáng nhớ lại nhẹ nhàng hiện lên trước mắt.

| Mã ảnh | Mốc | Màn thứ | Khung tỉ lệ | File ảnh thay thế | Tiêu đề ảnh | Chú thích |
|---|---:|---:|---|---|---|---|
| `m-t1` | `0.603` | 28.9 | Ngang | `/memories/11.jpg` | Khoảng lặng trong hầm | Ánh đèn vàng hắt nhẹ qua khung cửa, giữ lại những điều bình yên nhất. |
| `m-t2` | `0.645` | 31.0 | Dọc | `/memories/12.jpg` | Điều muốn giữ mãi | Có những kỉ niệm càng nhìn lại càng thấy quý giá theo thời gian. |
| `m-t3` | `0.668` | 32.1 | Vuông | `/memories/13.jpg` | Sắp tới ánh sáng rồi | Chỉ còn một đoạn ngắn nữa thôi, khung cảnh đẹp nhất đang chờ phía trước. |

---

### Chặng 4b: Thảo Nguyên Hoa (`0.68 – 0.88`)

**Lời thoại dẫn chuyện:**
- `b-09` (`0.690` · màn 33.1): Ánh sáng ùa tới… chuyến tàu lướt ra giữa một thảo nguyên hoa bạt ngàn rực rỡ.
- `b-10` (`0.805` · màn 38.6): Mọi chặng đường đã đi qua đều đáng giá, khi cuối cùng ta được ngắm khoảnh khắc này cùng nhau.

| Mã ảnh | Mốc | Màn thứ | Khung tỉ lệ | File ảnh thay thế | Tiêu đề ảnh | Chú thích |
|---|---:|---:|---|---|---|---|
| `m-11` | `0.720` | 34.6 | Ngang | `/memories/14.jpg` | Ánh nắng đầu tiên | Khoảnh khắc bước ra khỏi đường hầm và thấy cả bầu trời bừng sáng. |
| `m-12` | `0.775` | 37.2 | Dọc | `/memories/15.jpg` | Giữa mùa hoa nở | Mong tuổi mới của cậu lúc nào cũng rực rỡ và thơm ngát như thảo nguyên này. |
| `m-13` | `0.845` | 40.6 | Vuông | `/memories/16.jpg` | Khoảnh khắc rạng rỡ nhất | Chúc mọi điều dịu dàng nhất trên thế gian đều tìm đến với cậu. |

---

### Chặng 5: Nhà Ga Điểm Cuối & Thiệp Viết Tay (`0.88 – 1.00`)

**Lời thoại dẫn chuyện:**
- `b-11` (`0.890` · màn 42.7): Trời đã dịu tối, ánh đèn nhà ga điểm cuối sáng lên ấm áp…
- `b-12` (`0.925` · màn 44.4): Chuyến tàu dừng bánh. Có một lời nhắn nhỏ đang chờ ở khe cửa toa tàu.
- **Cửa mở & Thiệp viết tay bay ra:** từ mốc `0.945` (màn 45.4).

**Nội dung Thiệp Viết Tay (`ENDING_WISH`):**
- **Tiêu đề:** Chúc mừng sinh nhật cậu
- **Đoạn 1:** Cảm ơn cậu vì đã cùng đi qua biết bao chặng đường, từ những ngày nắng nhẹ đến cả những chiều mưa giông.
- **Đoạn 2:** Chúc tuổi mới của cậu luôn thật bình yên, thật nhiều tiếng cười và rực rỡ như thảo nguyên hoa vừa đi qua.
- **Đoạn 3:** Mong rằng trên những chuyến tàu tiếp theo, chúng mình vẫn luôn ngồi cạnh nhau như thế này nhé.
- **Chữ ký:** Từ người luôn đồng hành cùng cậu
