import { createMemoryPlaceholderSvg } from './placeholderArt';

export type StageId =
  | 'station-start'
  | 'meadow'
  | 'mountains'
  | 'storm'
  | 'tunnel-flowers'
  | 'station-end';

export interface StageConfig {
  id: StageId;
  name: string;
  start: number;
  end: number;
  accentHex: string;
}

export interface DialogueBeat {
  id: string;
  stageId: StageId;
  at: number;
  speaker?: string;
  text: string;
}

export interface MemoryPhoto {
  id: string;
  stageId: StageId;
  title: string;
  caption: string;
  date: string;
  /** Đường dẫn ảnh: đặt ảnh thật vào `public/memories/` rồi đổi thành `'/memories/ten-anh.jpg'` */
  src: string;
  /** Mốc tiến độ trung tâm [0..1] khi tấm ảnh bay qua màn hình */
  appearAt: number;
  /** Góc nghiêng tự nhiên (độ) trong khoảng [-12, 10] */
  tiltDeg: number;
  /** Vị trí dọc tương đối trong tầng trên (0.08 -> 0.42 của chiều cao màn hình) */
  laneY: number;
  aspect: 'portrait' | 'landscape' | 'square';
}

export interface EndingWishConfig {
  eyebrow: string;
  title: string;
  lines: string[];
  signature: string;
  replayLabel: string;
}

export const AUDIO_CONFIG = {
  /** Đặt file nhạc nền thật tại `public/audio/bgm.mp3` (nếu chưa có, web sẽ tự phát giai điệu dịu nhẹ thay thế) */
  bgmSrc: '/audio/bgm.mp3',
};

export const JOURNEY_STAGES: StageConfig[] = [
  { id: 'station-start', name: 'Ga Khởi Đầu', start: 0.0, end: 0.08, accentHex: '#6c8b74' },
  { id: 'meadow', name: 'Cánh Đồng Cỏ', start: 0.08, end: 0.28, accentHex: '#73956f' },
  { id: 'mountains', name: 'Vùng Núi Chông Gai', start: 0.28, end: 0.46, accentHex: '#6d7b8c' },
  { id: 'storm', name: 'Cơn Mưa Giông', start: 0.46, end: 0.6, accentHex: '#56697a' },
  { id: 'tunnel-flowers', name: 'Đường Hầm & Thảo Nguyên Hoa', start: 0.6, end: 0.87, accentHex: '#c8848c' },
  { id: 'station-end', name: 'Nhà Ga Điểm Cuối', start: 0.87, end: 1.0, accentHex: '#c99b5b' },
];

export const DIALOGUE_BEATS: DialogueBeat[] = [
  {
    id: 'b-01',
    stageId: 'meadow',
    at: 0.09,
    text: 'Chuyến tàu nhỏ rời ga, chậm rãi lăn bánh qua những ngày đầu thật nhẹ nhàng.',
  },
  {
    id: 'b-02',
    stageId: 'meadow',
    at: 0.16,
    text: 'Bên ngoài cửa sổ là cánh đồng cỏ rộng, vài túp lều yên bình và dãy núi xa phủ nắng.',
  },
  {
    id: 'b-03',
    stageId: 'meadow',
    at: 0.23,
    text: 'Những cuộc trò chuyện vu vơ ngày ấy, không ngờ lại mở ra cả một hành trình dài.',
  },
  {
    id: 'b-04',
    stageId: 'mountains',
    at: 0.3,
    text: 'Đường ray bắt đầu lên dốc, những ngọn núi cao dày đặc dần hiện ra trước mắt.',
  },
  {
    id: 'b-05',
    stageId: 'mountains',
    at: 0.39,
    text: 'Có lúc chông gai, có những mảnh đá lở nhỏ ven đường, nhưng chuyến tàu vẫn giữ nhịp đi tiếp.',
  },
  {
    id: 'b-06',
    stageId: 'storm',
    at: 0.48,
    text: 'Rồi mây kéo tới, mưa rơi nặng hạt hơn và ánh chớp thoáng sáng sau rặng núi.',
  },
  {
    id: 'b-07',
    stageId: 'storm',
    at: 0.56,
    text: 'Trong khoang tàu nhỏ, chỉ cần còn ngồi cạnh nhau, cơn mưa ngoài kia cũng hóa dịu dàng.',
  },
  {
    id: 'b-08',
    stageId: 'tunnel-flowers',
    at: 0.61,
    text: 'Tàu chui vào đường hầm sâu trong vách núi — một khoảng lặng ấm áp với ánh đèn toa tàu.',
  },
  {
    id: 'b-08b',
    stageId: 'tunnel-flowers',
    at: 0.67,
    text: 'Giữa không gian tĩnh lặng ấy, từng khoảnh khắc đáng nhớ lại nhẹ nhàng hiện lên trước mắt.',
  },
  {
    id: 'b-09',
    stageId: 'tunnel-flowers',
    at: 0.74,
    text: 'Ánh sáng ùa tới… phía trước là cả một thảo nguyên hoa rực rỡ đón chờ.',
  },
  {
    id: 'b-10',
    stageId: 'tunnel-flowers',
    at: 0.81,
    text: 'Mọi chặng đường đã đi qua đều đáng giá, khi cuối cùng ta được ngắm khoảnh khắc này cùng nhau.',
  },
  {
    id: 'b-11',
    stageId: 'station-end',
    at: 0.88,
    text: 'Trời đã dịu tối, ánh đèn nhà ga điểm cuối sáng lên ấm áp…',
  },
  {
    id: 'b-12',
    stageId: 'station-end',
    at: 0.94,
    text: 'Chuyến tàu dừng bánh. Có một lời nhắn nhỏ đang chờ ở khe cửa toa tàu.',
  },
];

export const MEMORY_PHOTOS: MemoryPhoto[] = [
  // Chặng 1: Đồng cỏ
  {
    id: 'm-01',
    stageId: 'meadow',
    title: 'Ngày đầu gặp gỡ',
    caption: 'Khoảnh khắc đầu tiên khiến mọi thứ xung quanh bỗng trở nên dịu dàng hơn.',
    date: 'Chặng 01 · Khởi đầu',
    src: createMemoryPlaceholderSvg(1, 'Ngày đầu gặp gỡ', '#73956f'),
    appearAt: 0.115,
    tiltDeg: -7,
    laneY: 0.12,
    aspect: 'portrait',
  },
  {
    id: 'm-02',
    stageId: 'meadow',
    title: 'Buổi chiều gió nhẹ',
    caption: 'Những câu chuyện kể mãi không hết bên ly nước mát giữa chiều nắng nhạt.',
    date: 'Chặng 01 · Khởi đầu',
    src: createMemoryPlaceholderSvg(2, 'Buổi chiều gió nhẹ', '#73956f'),
    appearAt: 0.17,
    tiltDeg: 8,
    laneY: 0.24,
    aspect: 'landscape',
  },
  {
    id: 'm-03',
    stageId: 'meadow',
    title: 'Nụ cười trên đồng cỏ',
    caption: 'Một tấm ảnh nhỏ lưu giữ sự bình yên thật giản dị của hai đứa.',
    date: 'Chặng 01 · Khởi đầu',
    src: createMemoryPlaceholderSvg(3, 'Nụ cười trên đồng cỏ', '#73956f'),
    appearAt: 0.23,
    tiltDeg: -10,
    laneY: 0.14,
    aspect: 'square',
  },
  {
    id: 'm-04',
    stageId: 'meadow',
    title: 'Túp lều ven đồi',
    caption: 'Ước gì thời gian lúc ấy cứ trôi chậm rãi như mây trên đỉnh núi.',
    date: 'Chặng 01 · Khởi đầu',
    src: createMemoryPlaceholderSvg(4, 'Túp lều ven đồi', '#73956f'),
    appearAt: 0.265,
    tiltDeg: 5,
    laneY: 0.22,
    aspect: 'portrait',
  },

  // Chặng 2: Núi cao & đá lở nhỏ
  {
    id: 'm-05',
    stageId: 'mountains',
    title: 'Những ngày bận rộn',
    caption: 'Dù đường có hơi dốc và mệt một chút, vẫn luôn có nhau cổ vũ.',
    date: 'Chặng 02 · Chông gai',
    src: createMemoryPlaceholderSvg(5, 'Những ngày bận rộn', '#6d7b8c'),
    appearAt: 0.315,
    tiltDeg: -9,
    laneY: 0.15,
    aspect: 'landscape',
  },
  {
    id: 'm-06',
    stageId: 'mountains',
    title: 'Cùng nhau vượt dốc',
    caption: 'Từng thử thách nho nhỏ qua đi lại làm tụi mình hiểu nhau hơn một chút.',
    date: 'Chặng 02 · Chông gai',
    src: createMemoryPlaceholderSvg(6, 'Cùng nhau vượt dốc', '#6d7b8c'),
    appearAt: 0.375,
    tiltDeg: 9,
    laneY: 0.25,
    aspect: 'portrait',
  },
  {
    id: 'm-07',
    stageId: 'mountains',
    title: 'Điểm tựa bình yên',
    caption: 'Cảm ơn vì đã luôn kiên nhẫn và nắm tay thật chặt.',
    date: 'Chặng 02 · Chông gai',
    src: createMemoryPlaceholderSvg(7, 'Điểm tựa bình yên', '#6d7b8c'),
    appearAt: 0.43,
    tiltDeg: -6,
    laneY: 0.13,
    aspect: 'square',
  },

  // Chặng 3: Mưa lớn & sấm chớp
  {
    id: 'm-08',
    stageId: 'storm',
    title: 'Chiều mưa bất chợt',
    caption: 'Mưa ngoài trời rơi lớn thật đấy, nhưng bên cạnh cậu vẫn thấy ấm.',
    date: 'Chặng 03 · Cơn mưa',
    src: createMemoryPlaceholderSvg(8, 'Chiều mưa bất chợt', '#56697a'),
    appearAt: 0.49,
    tiltDeg: 7,
    laneY: 0.16,
    aspect: 'portrait',
  },
  {
    id: 'm-09',
    stageId: 'storm',
    title: 'Ánh đèn qua khung kính',
    caption: 'Những giọt mưa lăn dài trên cửa sổ tàu, phản chiếu bao kỷ niệm khó quên.',
    date: 'Chặng 03 · Cơn mưa',
    src: createMemoryPlaceholderSvg(9, 'Ánh đèn qua khung kính', '#56697a'),
    appearAt: 0.535,
    tiltDeg: -11,
    laneY: 0.24,
    aspect: 'landscape',
  },
  {
    id: 'm-10',
    stageId: 'storm',
    title: 'Sau cơn mưa trời lại sáng',
    caption: 'Không cơn bão nào kéo dài mãi, miễn là mình đừng rời chuyến tàu này.',
    date: 'Chặng 03 · Cơn mưa',
    src: createMemoryPlaceholderSvg(10, 'Sau cơn mưa trời lại sáng', '#56697a'),
    appearAt: 0.575,
    tiltDeg: 6,
    laneY: 0.14,
    aspect: 'square',
  },

  // Chặng 4a: Bên trong đường hầm (3 ô ảnh kỷ niệm ấm áp trong khoảng tối)
  {
    id: 'm-t1',
    stageId: 'tunnel-flowers',
    title: 'Khoảng lặng trong hầm',
    caption: 'Ánh đèn vàng hắt nhẹ qua khung cửa, giữ lại những điều bình yên nhất.',
    date: 'Chặng 04 · Trong đường hầm',
    src: createMemoryPlaceholderSvg(11, 'Khoảng lặng trong hầm', '#9e8a6c'),
    appearAt: 0.63,
    tiltDeg: -7,
    laneY: 0.18,
    aspect: 'landscape',
  },
  {
    id: 'm-t2',
    stageId: 'tunnel-flowers',
    title: 'Điều muốn giữ mãi',
    caption: 'Có những kỉ niệm càng nhìn lại càng thấy quý giá theo thời gian.',
    date: 'Chặng 04 · Trong đường hầm',
    src: createMemoryPlaceholderSvg(12, 'Điều muốn giữ mãi', '#9e8a6c'),
    appearAt: 0.665,
    tiltDeg: 8,
    laneY: 0.22,
    aspect: 'portrait',
  },
  {
    id: 'm-t3',
    stageId: 'tunnel-flowers',
    title: 'Sắp tới ánh sáng rồi',
    caption: 'Chỉ còn một đoạn ngắn nữa thôi, khung cảnh đẹp nhất đang chờ phía trước.',
    date: 'Chặng 04 · Trong đường hầm',
    src: createMemoryPlaceholderSvg(13, 'Sắp tới ánh sáng rồi', '#9e8a6c'),
    appearAt: 0.7,
    tiltDeg: -6,
    laneY: 0.16,
    aspect: 'square',
  },

  // Chặng 4b: Thảo nguyên hoa (sau khi ra khỏi đường hầm)
  {
    id: 'm-11',
    stageId: 'tunnel-flowers',
    title: 'Ánh nắng đầu tiên',
    caption: 'Khoảnh khắc bước ra khỏi đường hầm và thấy cả bầu trời bừng sáng.',
    date: 'Chặng 04 · Thảo nguyên hoa',
    src: createMemoryPlaceholderSvg(14, 'Ánh nắng đầu tiên', '#c8848c'),
    appearAt: 0.755,
    tiltDeg: -8,
    laneY: 0.16,
    aspect: 'landscape',
  },
  {
    id: 'm-12',
    stageId: 'tunnel-flowers',
    title: 'Giữa mùa hoa nở',
    caption: 'Mong tuổi mới của cậu lúc nào cũng rực rỡ và thơm ngát như thảo nguyên này.',
    date: 'Chặng 04 · Thảo nguyên hoa',
    src: createMemoryPlaceholderSvg(15, 'Giữa mùa hoa nở', '#c8848c'),
    appearAt: 0.798,
    tiltDeg: 9,
    laneY: 0.23,
    aspect: 'portrait',
  },
  {
    id: 'm-13',
    stageId: 'tunnel-flowers',
    title: 'Khoảnh khắc rạng rỡ nhất',
    caption: 'Chúc mọi điều dịu dàng nhất trên thế gian đều tìm đến với cậu.',
    date: 'Chặng 04 · Thảo nguyên hoa',
    src: createMemoryPlaceholderSvg(16, 'Khoảnh khắc rạng rỡ nhất', '#c8848c'),
    appearAt: 0.84,
    tiltDeg: -5,
    laneY: 0.15,
    aspect: 'square',
  },
];

export const ENDING_WISH: EndingWishConfig = {
  eyebrow: 'Ga Điểm Cuối · Sinh Nhật Vui Vẻ',
  title: 'Chúc mừng sinh nhật cậu',
  lines: [
    'Cảm ơn cậu vì đã cùng đi qua biết bao chặng đường, từ những ngày nắng nhẹ đến cả những chiều mưa giông.',
    'Chúc tuổi mới của cậu luôn thật bình yên, thật nhiều tiếng cười và rực rỡ như thảo nguyên hoa vừa đi qua.',
    'Mong rằng trên những chuyến tàu tiếp theo, chúng mình vẫn luôn ngồi cạnh nhau như thế này nhé.',
  ],
  signature: 'Từ người luôn đồng hành cùng cậu',
  replayLabel: 'Đi lại chuyến tàu',
};
