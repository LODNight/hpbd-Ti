# HerBirthday — Chuyến Tàu Kí Ức (2.5D Pop-up Diorama)

Trang web quà tặng sinh nhật tương tác dạng sách nổi 2.5D chạy bằng **React + Three.js**, thiết kế ưu tiên cho **điện thoại và iPad nằm ngang**.

## Cách chạy & xem thử trên điện thoại / iPad

```bash
npm install
npm run dev -- --host
```

Sau khi chạy lệnh trên, mở địa chỉ **Network** (ví dụ `http://192.168.x.x:5173`) ngay trên Safari của iPhone/iPad (cùng mạng Wi-Fi) và xoay ngang màn hình để trải nghiệm.

## Hướng dẫn thay ảnh kỷ niệm, lời thoại & nhạc nền

Mọi nội dung đều nằm gọn trong **1 file duy nhất**: `src/data/journey.ts`.

### 1. Thay khung ảnh mẫu bằng ảnh thật
1. Chép các file ảnh (`.jpg`, `.png`, `.webp`) vào thư mục `public/memories/` (ví dụ `public/memories/anh-01.jpg`).
2. Mở `src/data/journey.ts`, tìm mảng `MEMORY_PHOTOS` và đổi dòng `src` tương ứng:
   ```ts
   src: '/memories/anh-01.jpg',
   ```
3. Bạn cũng có thể chỉnh `title`, `caption`, `date`, góc nghiêng `tiltDeg` (`-12` đến `10`), hoặc độ cao `laneY` (`0.08` đến `0.42`).

### 2. Thay đoạn text trò chuyện & lời chúc cuối
- Sửa các dòng thoại dọc chuyến tàu trong `DIALOGUE_BEATS` (`src/data/journey.ts`).
- Sửa lời chúc hiện từng chữ trên tờ thiệp bay ở Ga Điểm Cuối trong `ENDING_WISH` (`src/data/journey.ts`).

### 3. Thêm nhạc nền riêng
- Đặt file nhạc MP3 yêu thích của cô ấy vào `public/audio/bgm.mp3`.
- Nếu chưa thêm file MP3, trang web tự động phát một giai điệu hộp nhạc dịu nhẹ thay thế (và vẫn có tiếng mưa dịu ở Chặng 3 cùng hiệu ứng hạ êm ở Chặng 5).

## Kiểm thử & Đóng gói

```bash
npm test       # Chạy toàn bộ unit & component tests
npm run build  # Kiểm tra TypeScript và build bản sản phẩm (dist/)
```
