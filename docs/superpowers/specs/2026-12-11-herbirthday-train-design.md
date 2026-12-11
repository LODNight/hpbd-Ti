# Tài Liệu Thiết Kế — HerBirthday: Chuyến Tàu Kí Ức (2.5D Pop-up Diorama)

**Ngày tạo:** 2026-12-11  
**Trạng thái:** Sẵn sàng duyệt (Ready for Approval)  
**Ngôn ngữ giao diện:** Tiếng Việt

---

## 1. Mục tiêu & Ý nghĩa (Intent & Why)

Xây dựng một trang web quà tặng sinh nhật dạng **kể chuyện tương tác (interactive storytelling)** mang cảm giác nhẹ nhàng, ấm áp như một cuốn sách nổi (pop-up storybook). Người nhận sẽ tự tay kéo/lướt để đưa một **đoàn tàu xe lửa** khởi hành từ nhà ga, đi qua 5 vùng kí ức đại diện cho các cung bậc hành trình cùng nhau — từ bình yên, chông gai, bão giông, vượt qua đường hầm để bước ra thảo nguyên hoa, và dừng lại ở nhà ga điểm cuối.

Đoàn tàu đóng vai trò người dẫn chuyện; mỗi chặng kí ức hiển thị song song **các đoạn text trò chuyện** cùng **những tấm ảnh kỷ niệm bay lên tự do như tờ báo/bưu ảnh** theo nhịp kéo tay.

---

## 2. Phạm vi: Goals, Non-Goals & Anti-Goals

### Goals (Mục tiêu phải đạt)
- **Ưu tiên điện thoại và iPad ở chế độ nằm ngang (Landscape-first):** Trải nghiệm toàn màn hình `100dvh`, hỗ trợ vùng an toàn tai thỏ/Dynamic Island (`env(safe-area-inset-*)`), mượt 60fps trên Safari iOS.
- **Màn hình mở đầu tối giản:** Khi mở trang (ở chế độ ngang), chỉ hiển thị khung cảnh nhà ga và một dòng chữ hướng dẫn kéo để bắt đầu câu chuyện.
- **Hành trình 6 điểm nhấn liền mạch (Ga mở đầu + 5 chặng):** Chuyển biến mượt về ánh sáng, bầu trời, chiều sâu cảnh quan và thời tiết khi người dùng kéo.
- **Tương tác kéo (drag/scroll) có quán tính tự nhiên:** Người dùng có thể kéo tiến hoặc kéo lùi tự do để xem lại bất kỳ chặng hay bức ảnh nào; ảnh ở mỗi chặng không chỉ hiện một lần cố định mà bay lên/lướt qua theo tiến độ kéo.
- **Khung ảnh mẫu dễ thay thế:** Mọi nội dung chữ, danh sách ảnh, góc nghiêng, chú thích đều nằm tập trung trong một file cấu hình (`src/data/journey.ts`) và thư mục `public/memories/` để chủ nhân dễ dàng thay ảnh thật và lời nhắn sau này mà không cần sửa code 3D.

### Non-Goals (Không nằm trong phạm vi)
- Không xây dựng hệ thống đăng nhập, backend, cơ sở dữ liệu hay CMS quản trị nội dung.
- Không hỗ trợ chơi ở chế độ cầm dọc trên điện thoại (hiển thị màn hình nhắc xoay ngang tinh tế thay vì bóp méo bố cục).
- Không dùng mô hình 3D nặng (GLTF đa giác cao, PBR texture độ phân giải 4K) gây nóng máy hoặc giật trên iPhone.

### Anti-Goals (Điều khiến sản phẩm thất bại dù chạy được)
- **Giật/lag hoặc reload tab trên Safari iOS** do rò rỉ bộ nhớ WebGL hoặc re-render React liên tục mỗi frame kéo.
- **Bầu không khí quá u ám, nặng nề hoặc lòe loẹt** (ví dụ: sấm chớp gắt chói mắt, màu neon/tím AI đại trà) làm mất chất "nhẹ nhàng" xuyên suốt.
- **Ảnh kỷ niệm và chữ trò chuyện đè lên nhau hoặc che mất đoàn tàu**, khiến người xem khó đọc trên màn hình điện thoại ngang (chiều cao nhỏ ~375–430px).

---

## 3. Ràng buộc kỹ thuật (Constraints)

- **Thiết bị mục tiêu:** iPhone (Safari iOS, viewport ngang ~667×375 đến 932×430) và iPad (ngang ~1024×768 đến 1366×1024). Vẫn hoạt động tốt trên desktop (kéo chuột hoặc lăn bánh xe chuột).
- **Khóa xoay màn hình trên iOS:** Safari không cho phép web tự ép `screen.orientation.lock('landscape')`. Do đó:
  - Khi `viewport.width < viewport.height` (cầm dọc): hiển thị màn hình chờ nhẹ nhàng hướng dẫn xoay ngang thiết bị.
  - Khi `viewport.width >= viewport.height` (nằm ngang): hiển thị trực tiếp sân khấu 2.5D toàn màn hình (`100dvh`, `overflow: hidden`, `touch-action: none` trên canvas để tránh trình duyệt kéo nảy rubber-band).
- **Ngân sách hiệu năng WebGL:**
  - Giới hạn `dpr={[1, 1.75]}` (tối đa `1.5` trên thiết bị nhỏ/mobile).
  - Không dùng `useState` cho giá trị tiến độ kéo liên tục; toàn bộ tiến độ `progress ∈ [0, 1]` cập nhật qua `ref` / mutable store và đọc trong vòng lặp `useFrame` của Three.js cùng trực tiếp cập nhật transform DOM (hoặc CSS custom properties) cho lớp UI nhẹ.
- **Typography tiếng Việt:** Chọn font chữ hỗ trợ đầy đủ dấu tiếng Việt đẹp, không bị vỡ/lệch dấu (đề xuất: **Be Vietnam Pro** cho giao diện/hội thoại + **Playfair Display** hoặc **Lora** cho tiêu đề chặng/thiệp cuối mang hơi hướng báo giấy & bưu ảnh — *đề xuất của mình*).

---

## 4. Các phương án đã cân nhắc & Lựa chọn (Approaches)

| Phương án | Mô tả ngắn | Đánh đổi |
|---|---|---|
| **1. Thế giới 3D Stylized hoàn chỉnh** | React + Vite + R3F, mọi địa hình và vật thể đều là mesh 3D low-poly. | Chiều sâu 3D mạnh nhất, nhưng đòi hỏi tối ưu nặng tay để giữ 60fps trên Safari iOS. |
| **2. Sân khấu 2.5D Sách Nổi (Pop-up Diorama)** *(Đã chọn)* | React + Vite + Three.js (R3F): **đoàn tàu là 3D** chạy ở tiền cảnh, còn **bối cảnh 5 chặng là các lớp mặt phẳng 2.5D xếp nhiều tầng chiều sâu (parallax theo trục Z)** kết hợp ánh sáng, sương mù và hiệu ứng hạt nhẹ. | Nhẹ hơn hẳn, mượt 60fps trên cả iPhone đời cũ, rất hợp chất sách tranh nhẹ nhàng. Đổi lại không xoay camera tự do 360° (không cần thiết cho góc nhìn ngang). |
| **3. Vanilla Three.js + GSAP** | TypeScript thuần + Three.js + GSAP Observer, không dùng React. | Bundle nhỏ nhất nhưng khó bảo trì các lớp UI overlay (màn hình xoay ngang, khung thoại, phóng to ảnh, thiệp cuối, config dữ liệu). |

**Lý do chọn Phương án 2:** Phù hợp nhất với ưu tiên **chạy mượt trên điện thoại & iPad nằm ngang**, đồng thời mang lại cảm giác **nhẹ nhàng, như một cuốn sách nổi thủ công** đúng tinh thần quà sinh nhật.

---

## 5. Trải nghiệm & Mạch nội dung chi tiết

### 5.1. Màn hình chờ xoay ngang (Portrait Guard)
- Hiển thị nền giấy/bầu trời dịu nhẹ, biểu tượng điện thoại xoay ngang chuyển động chậm, và dòng chữ ngắn: *"Xoay ngang điện thoại để lên chuyến tàu kí ức nhé"*.

### 5.2. Màn hình mở đầu — Nhà Ga Khởi Hành (`progress: 0.00 – 0.08`)
- Khung cảnh **bến ga yên bình** (mái ga, cột đèn ấm, biển tên ga *"Khởi Đầu"*, đoàn tàu 3D đang đỗ sẵn trên đường ray, làn khói trắng nhẹ bay lên).
- Trên màn hình **chỉ hiển thị đúng một dòng chữ hướng dẫn kéo** (ví dụ: *"Kéo sang trái để bắt đầu chuyến đi →"* kèm mũi tên động nhẹ). Không có thanh menu, không có nút thừa gây rối mắt.
- Ngay khi người dùng bắt đầu kéo, dòng chữ hướng dẫn mờ dần và đoàn tàu từ từ lăn bánh rời ga.

### 5.3. Năm chặng kí ức (`progress: 0.08 – 0.92`)

Mỗi chặng chiếm một khoảng tiến độ rộng rãi để người dùng thoải mái kéo qua nhiều bức ảnh và đoạn thoại:

| Chặng | Khoảng `progress` | Bối cảnh 2.5D (Các tầng Z parallax) | Ánh sáng & Không khí |
|---|---|---|---|
| **1. Khởi đầu — Đồng cỏ** | `0.08 – 0.28` | Cánh đồng cỏ xanh dịu trải rộng, vài **túp lều nhỏ** lác đác ở trung cảnh, dãy **núi cao** phủ sương nhẹ ở hậu cảnh, mây trôi chậm. | Sáng sớm / chiều nhẹ ấm áp (xanh lá dịu, trời kem-xanh nhạt). |
| **2. Chông gai — Núi đá** | `0.28 – 0.46` | Những **ngọn núi cao dày đặc** hơn xếp lớp gần đường ray, sườn núi dốc, các **vùng đá lở nho nhỏ** (các mảnh đá nhỏ lăn/rơi nhẹ theo nhịp tàu đi qua). | Ánh sáng dịu chuyển sang tông xám-xanh trầm nhẹ, mây dày hơn. |
| **3. Bão giông — Mưa & Sấm** | `0.46 – 0.62` | Trời chuyển mưa xám xanh dịu mắt; **mưa lớn** dạng hạt/vệt nghiêng rơi đều trên nền cảnh; thỉnh thoảng lóe **ánh chớp nhẹ** (không chói gắt) làm sáng viền các dãy núi phía sau. | Mưa nghệ thuật dịu mắt, giữ tinh thần lãng mạn thay vì đáng sợ. |
| **4. Vượt qua — Đường hầm & Thảo nguyên hoa** | `0.62 – 0.84` | **Nửa đầu (`0.62 – 0.70`):** Tàu **chui vào đường hầm** (cổng hầm 2.5D/3D bao lấy khung hình, không gian tối dần chỉ còn ánh đèn đầu tàu và các ô sáng cửa sổ toa tàu ấm áp).<br>**Nửa sau (`0.70 – 0.84`):** Ánh sáng vàng ấm ùa vào khi tàu thoát khỏi hầm, mở ra **thảo nguyên hoa tuyệt đẹp** nhiều sắc pastel (vàng, hồng phấn, trắng, oải hương) đung đưa theo gió. | Tương phản cảm xúc mạnh nhất hành trình: tối ấm trong hầm → bừng sáng dịu dàng ngoài thảo nguyên hoa. |
| **5. Đích đến — Nhà ga điểm cuối** | `0.84 – 1.00` | Đường ray dẫn vào **nhà ga điểm cuối**, **trời chợt tối dần** sang đêm dịu nhẹ, ánh đèn vàng ấm từ nhà ga và các ô cửa sổ toa tàu sáng lên, vài đốm sáng đom đóm lơ lửng. | Trầm ấm, lắng đọng, điện ảnh. |

### 5.4. Bố cục màn hình ngang & Phân bổ chiều cao (Theo phác thảo của người dùng)

Để đảm bảo ảnh kỷ niệm, đoàn tàu và thanh chữ **không bao giờ đè lên nhau** ngay cả trên iPhone nằm ngang (chiều cao chỉ `375–430px`), màn hình chia làm **3 tầng chiều dọc cố định** (*quyết định thiết kế đề xuất*):

```text
┌────────────────────────────────────────────────────────────────────┐  0%
│   [Tầng 1: 0% – 52% chiều cao (~195px trên iPhone)]                │
│     Bầu trời + Lớp cảnh xa + CÁC TẤM ẢNH TỜ BÁO BAY NGHIÊNG NGẢ    │
│       [Ảnh A -8°]         [Ảnh B +11°]          [Ảnh C -5°]        │
├────────────────────────────────────────────────────────────────────┤ 52%
│   [Tầng 2: 52% – 76% chiều cao (~90px trên iPhone)]                │
│     ĐOÀN TÀU 3D CHẠY TRÊN ĐƯỜNG RAY (luôn thoáng, không bị che)    │
├────────────────────────────────────────────────────────────────────┤ 76%
│   [Tầng 3: 76% – 100% (~90px gồm safe-area dưới)]                  │
│     [ Thanh text trò chuyện / dẫn chuyện — tối đa 2 dòng gọn gàng ]│
└────────────────────────────────────────────────────────────────────┘ 100%
```

- **Lớp nền toàn màn hình (`100vw × 100dvh`):** Canvas Three.js hiển thị thế giới 2.5D (các tầng cảnh quan parallax theo trục Z) và **đoàn tàu 3D** đặt ở Tầng 2 (`52% – 76%`).
- **Tầng 1 — Vùng ảnh tờ báo bay (`0% – 52%`):**
  - Ở mỗi chặng có **nhiều tấm ảnh kỷ niệm** (mặc định tạo sẵn 3–4 khung ảnh mẫu cho mỗi chặng).
  - Hiển thị theo phong cách **tờ báo / bưu ảnh / polaroid** (viền giấy kem nhẹ, bóng đổ mềm, ghi chú ngắn), **không xếp hàng thẳng tắp** mà nghiêng tự nhiên (`-12°` đến `+10°`), bay lên và lướt qua theo tiến độ kéo tay.
  - **Chạm để phóng to (Lightbox):** Khi chạm vào một tấm ảnh đang bay, màn hình khóa kéo nền và mở khung xem lớn ngang (tương ứng khung đỏ rộng trong phác thảo 1): bên trái là ảnh lớn, bên phải là chú thích + ngày kỷ niệm; chạm ra ngoài để đóng.
- **Tầng 3 — Thanh text trò chuyện (`76% – 100%`):**
  - Dải hộp thoại dịu mắt (bo góc mềm, nền giấy/kính mờ có độ tương phản tốt), tối đa 2 dòng chữ tiếng Việt rõ nét, tự chuyển mượt theo từng mốc `progress` trong mỗi chặng.
  - Trên iPad (`768px+` chiều cao), cả 3 tầng tự động giãn rộng thoáng hơn theo tỉ lệ.

### 5.5. Khoảnh khắc kết thúc tại Nhà ga điểm cuối & Hệ thống âm thanh

- **Hoạt cảnh kết thúc tại Chặng 5 (`progress >= 0.96` & tốc độ tàu dừng hẳn):**
  1. **Trời chuyển tối dịu:** Bầu trời ngả xanh đêm sâu nhẹ nhàng, đèn nhà ga và cửa sổ toa tàu tỏa ánh sáng vàng ấm.
  2. **Cửa tàu hé mở:** Cửa toa tàu 3D từ từ trượt/hé mở ra kèm một luồng sáng ấm hắt ra từ khe cửa.
  3. **Tờ thiệp bay ra:** Từ khe hở cửa tàu, **một tờ thiệp sinh nhật bay lướt lên và mở ra ở giữa màn hình**.
  4. **Lời chúc hiện từng chữ:** Bên trong thiệp là lời chúc sinh nhật ngắn gọn (cấu hình dễ sửa trong `src/data/journey.ts`); các dòng chữ **mờ dần và hiện ra mềm mại theo từng chữ** (word-by-word fade-in).
  5. **Hành động sau cùng *(đề xuất)*:** Sau khi lời chúc hiện xong, một nút nhỏ tinh tế *"Đi lại chuyến tàu"* hiện mờ ở góc dưới thiệp để người xem có thể tua nhẹ về ga đầu nếu muốn xem lại (và có thể đóng thiệp để ngắm nhà ga đêm).
- **Hệ thống âm thanh (Audio):**
  - **Màn hình mở đầu giữ tối giản tuyệt đối:** Khi mới vào Ga Khởi Hành (`progress < 0.02`), **không hiển thị nút loa** — chỉ có khung cảnh bến ga và dòng chữ hướng dẫn kéo.
  - **Kích hoạt mượt theo chuẩn Safari iOS:** Ngay khi người dùng chạm kéo lần đầu, hệ thống mở khóa `AudioContext` và làm mờ hiện nút bật/tắt loa nhỏ gọn ở góc trên phải.
  - **Diễn biến âm thanh theo chặng:**
    - Nhạc nền nhẹ nhàng (file MP3 mẫu trong `public/audio/` để bạn dễ thay bằng bài nhạc cô ấy thích).
    - **Chặng 3 (Mưa & sấm):** Trộn thêm tiếng mưa rơi dịu (tổng hợp nhẹ bằng Web Audio API để không tốn dung lượng tải).
    - **Chặng 5 (Nhà ga cuối):** Âm thanh **kết lại và dịu dàng hơn** (tự động hạ nhẹ âm lượng + lọc ấm low-pass êm ái khi trời tối và tờ thiệp bay ra từ khe cửa tàu).

---

## 6. Kiến trúc kỹ thuật (Technical Architecture)

- **Stack:** React 19 + TypeScript + Vite + Tailwind CSS v4 + Three.js (`@react-three/fiber`, `@react-three/drei`) + `motion/react` (cho thiệp cuối, mở ảnh phóng to, màn hình nhắc xoay ngang).
- **Cơ chế kéo & quán tính (`src/engine/useJourneyScroll.ts`):**
  - Lắng nghe sự kiện `pointerdown/pointermove/pointerup` (kéo ngang bằng 1 ngón tay trên mobile/iPad hoặc kéo chuột trên desktop) và `wheel` (cuộn trên desktop/trackpad).
  - Áp dụng bộ lọc quán tính mượt (`targetProgress` → `currentProgress` nội suy theo `delta` trong `requestAnimationFrame` / `useFrame`) để đoàn tàu và các tờ ảnh có cảm giác trôi êm, không khựng.
  - Cho phép kéo cả hai chiều (tiến và lùi). Khi mở ảnh phóng to hoặc mở thiệp cuối, tạm khóa kéo nền.
- **Kiến trúc sân khấu 2.5D (`src/scene/`):**
  - `Train3D.tsx`: Đoàn tàu 3D stylized nhẹ (đầu máy hơi nước + 2–3 toa hành khách có cửa sổ phát sáng ấm, bánh xe quay đúng tốc độ theo `velocity`, ống khói nhả hạt khói mềm, và **cửa toa tàu có thể trượt/hé mở dần ở Chặng 5** kèm ánh sáng hắt từ khe cửa).
  - `DioramaWorld.tsx`: Chứa các tầng parallax theo trục Z (bầu trời gradient shader chuyển màu mượt từ sáng nhẹ → mưa → đường hầm → thảo nguyên hoa → **đêm dịu ở Chặng 5**, mây, dãy núi xa, trung cảnh túp lều/đá lở/hoa, đường ray tiền cảnh, và lớp khung đường hầm bao quanh camera ở Chặng 4).
  - `WeatherEffects.tsx`: Hiệu ứng hạt đá lở nhỏ (Chặng 2), mưa nghiêng + chớp ánh sáng mềm (Chặng 3), cánh hoa bay theo gió (Chặng 4), đom đóm/ánh sáng ấm (Chặng 5) — dùng `InstancedMesh` để tối ưu draw calls.
  - `StationScene.tsx`: Nhà ga mở đầu (`progress ≈ 0`) và nhà ga điểm cuối (`progress ≈ 1`) dạng pop-up diorama có chiều sâu.
- **Hoạt cảnh thiệp bay & Âm thanh (`src/components/EndingCard.tsx`, `src/engine/useJourneyAudio.ts`):**
  - `EndingCard.tsx`: Khi tàu dừng ở Chặng 5 và cửa toa tàu hé mở, kích hoạt hoạt cảnh tờ thiệp bay từ tọa độ màn hình của khe cửa tàu lên giữa màn hình, sau đó hiện lời chúc ngắn gọn theo từng chữ mờ dần (`word-by-word fade-in`).
  - `useJourneyAudio.ts`: Quản lý nhạc nền + Web Audio filter (trộn tiếng mưa dịu ở Chặng 3, hạ nhẹ âm lượng & làm ấm low-pass ở Chặng 5), tự động mở khóa trên cú chạm kéo đầu tiên và hiển thị nút loa tinh tế sau khi rời ga.
- **Hệ thống ảnh tờ báo bay (`src/components/FloatingMemories.tsx`):**
  - Đọc danh sách ảnh của từng chặng từ `src/data/journey.ts`.
  - Cập nhật vị trí `translate3d`, `rotate`, `scale`, `opacity` trực tiếp bằng `ref` theo `currentProgress` mỗi frame (0 React re-render khi kéo) để đạt độ mượt tuyệt đối trên iPhone.
  - Ảnh mẫu (placeholder) được tạo sẵn bằng SVG/Canvas nghệ thuật (tông giấy báo & khung ảnh kỷ niệm có đánh số *"Kí ức #1"*, *"Thay ảnh tại đây"*) để giao diện trông đẹp ngay từ bản dựng đầu tiên.
- **Cấu hình nội dung tách biệt (`src/data/journey.ts`):**
  - Khai báo rõ 5 chặng, các đoạn text trò chuyện theo mốc `progress`, danh sách ảnh (`src`, `caption`, `date`, `aspect`, `appearAt`, `tiltDeg`, `laneY`), và nội dung thiệp cuối.

---

## 7. Phần để người triển khai tự quyết (Left to the Builder)

- Chi tiết hình học cụ thể của đầu máy/toa tàu 3D và họa tiết các lớp mặt phẳng 2.5D (SVG texture / Canvas texture / procedural geometry) miễn đảm bảo phong cách sách nổi nhẹ nhàng, đồng nhất màu sắc và giữ ≥ 55–60fps trên Safari iOS.
- Công thức chi tiết cho tốc độ quán tính kéo, hệ số parallax từng lớp Z và đường cong mờ/hiện (easing) của từng tờ ảnh.
- Cấu trúc component nội bộ và thiết kế chi tiết các ảnh placeholder mẫu.
