import { RAW_MEMORY_MANIFEST } from './memoriesManifest';

export type StageId =
  | 'station-start'
  | 'meadow'
  | 'mountains'
  | 'storm'
  | 'tunnel'
  | 'flowers'
  | 'birthday'
  | 'special'
  | 'station-end';

export type ChapterStationId =
  | 'station-beginning'
  | 'station-hardship'
  | 'station-happiness'
  | 'station-birthday'
  | 'station-special';

export type StationTheme = 'meadow' | 'mountains' | 'flowers' | 'birthday' | 'special';

export type ChapterMusicProfile =
  | 'meadow'
  | 'hardship'
  | 'happiness'
  | 'birthday'
  | 'special'
  | 'final-letter';

export type StationCueStyle = 'soft' | 'deep' | 'bright' | 'warm' | 'intimate';

export interface ChapterStationConfig {
  id: ChapterStationId;
  order: string;
  chapterId: StageId;
  chapterTitle: string;
  stationName: string;
  subtitle: string;
  anchorProgress: number;
  departureTargetProgress: number;
  theme: StationTheme;
  accentHex: string;
  closingNarration: string[];
  transitionLine?: string;
  nextDestinationLabel: string;
  nextChapterId: StageId;
  audioEnvId: string;
  musicProfile: ChapterMusicProfile;
  cueStyle: StationCueStyle;
  leadsToFinalLetter?: boolean;
}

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
  variant?: 'story' | 'transition';
}

export interface MemoryPhoto {
  id: string;
  stageId: StageId;
  title: string;
  caption: string;
  date: string;
  /** Đường dẫn ảnh/video trong `public/memories/` */
  src: string;
  /** Mốc tiến độ trung tâm [0..1] khi tấm ảnh bay qua màn hình */
  appearAt: number;
  /** Góc nghiêng tự nhiên (độ) trong khoảng [-12, 10] */
  tiltDeg: number;
  /** Vị trí dọc tương đối trong tầng trên (0.08 -> 0.42 của chiều cao màn hình) */
  laneY: number;
  aspect: 'portrait' | 'landscape' | 'square';
  mediaType?: 'image' | 'video';
}

export interface OpeningGreetingConfig {
  tapHint: string;
  ticketEyebrow: string;
  lines: string[];
  hint: string;
}

export interface BirthdayWishConfig {
  eyebrow: string;
  title: string;
  lines: string[];
  transitionLine: string;
  continueLabel: string;
}

export interface EndingWishConfig {
  eyebrow: string;
  title: string;
  timestamp: string;
  promptTitle: string;
  promptAction: string;
  preTimestampLines: string[];
  lines: string[];
  signature: string;
  closingSubtext: string;
  closingMain: string;
  replayLabel: string;
}

export const AUDIO_CONFIG = {
  /** Đặt file nhạc nền thật tại `public/audio/bgm.mp3` (nếu chưa có, web sẽ tự phát giai điệu dịu nhẹ thay thế) */
  bgmSrc: '/audio/bgm.mp3',
};

export const OPENING_GREETING: OpeningGreetingConfig = {
  tapHint: 'Chạm vào đoàn tàu để nhận vé nhé',
  ticketEyebrow: 'Vé lên tàu · Ga Khởi Hành',
  lines: [
    'Chào em, Ti!',
    'Anh có chuẩn bị một chuyến đi nho nhỏ dành riêng cho em nè.',
    'Trên chuyến tàu này, anh muốn cùng em ghé qua một vài miền ký ức, nhìn lại những khoảnh khắc đáng nhớ và kể em nghe một vài điều nữa.',
    'Có thể hành trình sẽ hơi dài một chút hehee, nhưng anh hy vọng em sẽ thích những điều đang chờ mình ở phía trước.',
    'Mình lên tàu nhé?',
  ],
  hint: 'Kéo sang trái để bắt đầu chuyến đi',
};

export const JOURNEY_STAGES: StageConfig[] = [
  { id: 'station-start', name: 'Ga Khởi Hành', start: 0.0, end: 0.02, accentHex: '#6c8b74' },
  { id: 'meadow', name: 'Chặng 1 · Khởi Đầu', start: 0.02, end: 0.14, accentHex: '#73956f' },
  { id: 'mountains', name: 'Chặng 2 · Những Vất Vả', start: 0.14, end: 0.27, accentHex: '#b38361' },
  { id: 'storm', name: 'Chặng 2 · Biển Giông', start: 0.27, end: 0.4, accentHex: '#4f6d82' },
  { id: 'tunnel', name: 'Chặng 2 · Đường Hầm', start: 0.4, end: 0.48, accentHex: '#9e8a6c' },
  { id: 'flowers', name: 'Chặng 3 · Niềm Vui Của Em', start: 0.48, end: 0.67, accentHex: '#c8848c' },
  { id: 'birthday', name: 'Chặng 4 · Sinh Nhật', start: 0.67, end: 0.79, accentHex: '#d4a259' },
  { id: 'special', name: 'Chặng 5 · Đặc Biệt', start: 0.79, end: 0.96, accentHex: '#9b8ec4' },
  { id: 'station-end', name: 'Góc Nhỏ Cuối Sân Ga', start: 0.96, end: 1.0, accentHex: '#c99b5b' },
];

export const DIALOGUE_BEATS: DialogueBeat[] = [
  // Chặng 1: Khởi đầu (16 ảnh)
  {
    id: 'b-01',
    stageId: 'meadow',
    at: 0.022,
    text: 'Hãy cùng nhìn lại khởi đầu nè. Anh hong biết nên lấy từ thời điểm nào nên anh lấy tổng hợp lun nhen hehehe.',
  },
  {
    id: 'b-02',
    stageId: 'meadow',
    at: 0.118,
    text: 'Khởi đầu lúc nào cũng có những lúc vui, những lúc nhìn lại và cả những lúc khiến ta phải dừng lại một nhịp ha.',
  },
  {
    id: 'b-03',
    stageId: 'meadow',
    at: 0.133,
    variant: 'transition',
    text: 'Cùng nhau đi tiếp nào!',
  },

  // Chặng 2: Những vất vả (42 ảnh: Hẻm núi -> Biển giông -> Đường hầm)
  {
    id: 'b-04',
    stageId: 'mountains',
    at: 0.144,
    text: 'Trên chặng đường hiện tại, lúc nào cũng luôn có những giai đoạn khó khăn cả.',
  },
  {
    id: 'b-05',
    stageId: 'mountains',
    at: 0.185,
    text: 'Cũng có những vấn đề mà bản thân dường như khiến bản thân mệt mỏi đi rất nhiều.',
  },
  {
    id: 'b-06',
    stageId: 'storm',
    at: 0.274,
    text: 'Anh nghĩ rằng, đôi khi nhìn lại những điều ấy cũng chẳng dễ dàng gì đâu ha.',
  },
  {
    id: 'b-07',
    stageId: 'tunnel',
    at: 0.404,
    text: 'Nhưng mà em giỏi lắm nè. Mọi thứ em đều đã cố gắng vượt qua ruì.',
  },
  {
    id: 'b-08',
    stageId: 'tunnel',
    at: 0.43,
    text: 'Tuy cũng có những thứ khi nhìn lại khiến bản thân hong vui, nhưng anh nghĩ rằng chính những trải nghiệm ấy cũng đã góp phần tạo nên em của hiện tại nè.',
  },
  {
    id: 'b-09',
    stageId: 'tunnel',
    at: 0.456,
    text: 'Anh mong em sẽ luôn nhớ rằng, những nỗ lực của em đều rất đáng trân trọng.',
  },
  {
    id: 'b-10',
    stageId: 'tunnel',
    at: 0.473,
    variant: 'transition',
    text: 'Sau những vất vả đó, lại sẽ có những cánh cửa sáng được mở ra.',
  },

  // Chặng 3: Niềm vui của em (27 ảnh)
  {
    id: 'b-11',
    stageId: 'flowers',
    at: 0.486,
    text: 'Và rồi, sau những ngày tháng ấy, vẫn có thật nhiều niềm vui xuất hiện nè.',
  },
  {
    id: 'b-12',
    stageId: 'flowers',
    at: 0.535,
    text: 'Nhìn lại hành trình này, em lúc nào cũng tươi cười cả. Anh rất rất yêu nụ cười này é hehehe.',
  },
  {
    id: 'b-13',
    stageId: 'flowers',
    at: 0.605,
    text: 'Nhìn thấy em vui, là anh cảm thấy như bình minh đón nắng sớm é kkk. Ấm áp và rạng ngời ko thể tả nè.',
  },
  {
    id: 'b-14',
    stageId: 'flowers',
    at: 0.642,
    text: 'Anh mong rằng em sẽ luôn giữ được nụ cười này, dù phía trước có bao nhiêu điều đang chờ đón đi nữa.',
  },
  {
    id: 'b-15',
    stageId: 'flowers',
    at: 0.662,
    variant: 'transition',
    text: 'Chúng ta cùng đi tới chặng cuối thoii!',
  },

  // Chặng 4: Sinh nhật (18 ảnh)
  {
    id: 'b-16',
    stageId: 'birthday',
    at: 0.674,
    text: 'Anh khá nôn tới ngày này é. Vì có khá nhiều điều anh chưa từng làm bao giờ, nay anh lại kiên trì và quyết tâm làm nó tới vậy hehee.',
  },
  {
    id: 'b-17',
    stageId: 'birthday',
    at: 0.722,
    text: 'Chỉ mong là em cảm nhận được và vui vì điều đó thui.',
  },
  {
    id: 'b-18',
    stageId: 'birthday',
    at: 0.78,
    variant: 'transition',
    text: 'Hehehe, đây là một món quà đặc biệt anh gửi tới em.',
  },

  // Chặng 5: Đặc biệt (29 ảnh)
  {
    id: 'b-19',
    stageId: 'special',
    at: 0.794,
    text: 'Đây có lẽ là khoảng khắc anh dành riêng cho em hen.',
  },
  {
    id: 'b-20',
    stageId: 'special',
    at: 0.835,
    text: 'Thời gian này anh rất rất vui luôn, vì đã có được em là người đồng hành trên chặng đường sắp tới nè. Có lẽ đây cũng là những khoảnh khắc mà anh muốn lưu giữ thật lâu.',
  },
  {
    id: 'b-21',
    stageId: 'special',
    at: 0.892,
    text: 'Thật sự, tới hiện tại, khi nhìn lại, anh vẫn còn chưa thật sự tin là mình đã làm được é. Được đồng hành cùng em nè.',
  },
  {
    id: 'b-22',
    stageId: 'special',
    at: 0.922,
    text: 'Hong biết cảm xúc của em như thế nào ha. Nhưng mà với anh, những khoảnh khắc này thật sự rất đáng trân trọng.',
  },
  {
    id: 'b-23',
    stageId: 'special',
    at: 0.942,
    text: 'Anh mong rằng chúng ta sẽ còn có thêm thật nhiều kỷ niệm đẹp nữa.',
  },
  {
    id: 'b-24',
    stageId: 'special',
    at: 0.955,
    variant: 'transition',
    text: 'Chuyến tàu sắp đến điểm dừng rồi nè. Nhưng mà anh vẫn còn một điều muốn gửi đến em.',
  },
];

export const MEMORY_PHOTOS: MemoryPhoto[] = RAW_MEMORY_MANIFEST;

export const BIRTHDAY_WISH: BirthdayWishConfig = {
  eyebrow: 'Chặng 4 · Sinh nhật của em',
  title: 'Sinh nhật vui vẻ nhen, Ti!',
  lines: [
    'Khi anh viết dòng này, cũng là thời điểm ngày sinh nhật của em nè.',
    'Tuy là hiện tại sinh nhật này có thể khiến em suy nghĩ đôi điều và có phần nặng lòng nữa, nhưng mà cảm ơn em vì đã luôn mạnh mẽ nè.',
    'Chúc em tuổi mới thêm phần rạng rỡ, rực rỡ, có thêm sức khỏe, thêm phần dũng cảm làm mọi thứ mà em mong muốn.',
    'Mong rằng những ngày sắp tới sẽ mang đến cho em thật nhiều điều tốt đẹp.',
    'Sinh nhật vui vẻ nhen!',
  ],
  transitionLine: 'Hehehe, đây là một món quà đặc biệt anh gửi tới em.',
  continueLabel: 'Lên toa tàu đặc biệt',
};

export const CHAPTER_STATIONS: ChapterStationConfig[] = [
  {
    id: 'station-beginning',
    order: '01',
    chapterId: 'meadow',
    chapterTitle: 'Khởi đầu',
    stationName: 'Ga Khởi đầu',
    subtitle: 'Cánh đồng nắng sớm',
    anchorProgress: 0.136,
    departureTargetProgress: 0.148,
    theme: 'meadow',
    accentHex: '#73956f',
    closingNarration: [
      'Khởi đầu lúc nào cũng có những lúc vui, những lúc nhìn lại và cả những lúc khiến ta phải dừng lại một nhịp ha.',
    ],
    transitionLine: 'Cùng nhau đi tiếp nào!',
    nextDestinationLabel: 'Tới Chặng 2 · Những vất vả',
    nextChapterId: 'mountains',
    audioEnvId: 'meadow-birds',
    musicProfile: 'meadow',
    cueStyle: 'soft',
  },
  {
    id: 'station-hardship',
    order: '02',
    chapterId: 'tunnel',
    chapterTitle: 'Những vất vả',
    stationName: 'Ga Những vất vả',
    subtitle: 'Sân ga vách đá yên tĩnh',
    anchorProgress: 0.474,
    departureTargetProgress: 0.488,
    theme: 'mountains',
    accentHex: '#8d745f',
    closingNarration: [
      'Nhưng mà em giỏi lắm nè. Mọi thứ em đều đã cố gắng vượt qua ruì.',
      'Anh mong em sẽ luôn nhớ rằng, những nỗ lực của em đều rất đáng trân trọng.',
    ],
    transitionLine: 'Sau những vất vả đó, lại sẽ có những cánh cửa sáng được mở ra.',
    nextDestinationLabel: 'Tới Chặng 3 · Niềm vui của em',
    nextChapterId: 'flowers',
    audioEnvId: 'rocky-wind',
    musicProfile: 'hardship',
    cueStyle: 'deep',
  },
  {
    id: 'station-happiness',
    order: '03',
    chapterId: 'flowers',
    chapterTitle: 'Niềm vui của em',
    stationName: 'Ga Niềm vui của em',
    subtitle: 'Thảo nguyên hoa ngập nắng',
    anchorProgress: 0.665,
    departureTargetProgress: 0.678,
    theme: 'flowers',
    accentHex: '#c8848c',
    closingNarration: [
      'Nhìn thấy em vui, là anh cảm thấy như bình minh đón nắng sớm é kkk. Ấm áp và rạng ngời ko thể tả nè.',
      'Anh mong rằng em sẽ luôn giữ được nụ cười này, dù phía trước có bao nhiêu điều đang chờ đón đi nữa.',
    ],
    transitionLine: 'Chúng ta cùng đi tới chặng cuối thoii!',
    nextDestinationLabel: 'Tới Chặng 4 · Sinh nhật',
    nextChapterId: 'birthday',
    audioEnvId: 'flower-breeze',
    musicProfile: 'happiness',
    cueStyle: 'bright',
  },
  {
    id: 'station-birthday',
    order: '04',
    chapterId: 'birthday',
    chapterTitle: 'Sinh nhật',
    stationName: 'Ga Sinh nhật',
    subtitle: 'Sân ga đêm ánh đèn lồng',
    anchorProgress: 0.785,
    departureTargetProgress: 0.805,
    theme: 'birthday',
    accentHex: '#d4a259',
    closingNarration: BIRTHDAY_WISH.lines,
    transitionLine: BIRTHDAY_WISH.transitionLine,
    nextDestinationLabel: BIRTHDAY_WISH.continueLabel,
    nextChapterId: 'special',
    audioEnvId: 'evening-lanterns',
    musicProfile: 'birthday',
    cueStyle: 'warm',
  },
  {
    id: 'station-special',
    order: '05',
    chapterId: 'special',
    chapterTitle: 'Những khoảnh khắc đặc biệt',
    stationName: 'Ga Những khoảnh khắc đặc biệt',
    subtitle: 'Đêm xanh sâu ấm áp',
    anchorProgress: 0.956,
    departureTargetProgress: 0.988,
    theme: 'special',
    accentHex: '#9b8ec4',
    closingNarration: [
      'Thật sự, tới hiện tại, khi nhìn lại, anh vẫn còn chưa thật sự tin là mình đã làm được é. Được đồng hành cùng em nè.',
      'Nhưng mà với anh, những khoảnh khắc này thật sự rất đáng trân trọng. Anh mong rằng chúng ta sẽ còn có thêm thật nhiều kỷ niệm đẹp nữa.',
    ],
    transitionLine: 'Chuyến tàu sắp đến điểm dừng rồi nè. Nhưng mà anh vẫn còn một điều muốn gửi đến em.',
    nextDestinationLabel: 'Tới góc nhỏ cuối sân ga',
    nextChapterId: 'station-end',
    audioEnvId: 'night-insects',
    musicProfile: 'special',
    cueStyle: 'intimate',
    leadsToFinalLetter: true,
  },
];

export const ENDING_WISH: EndingWishConfig = {
  eyebrow: 'Góc nhỏ cuối sân ga',
  title: 'Một chút tâm sự của anh',
  timestamp: '12/12 — 03:20',
  promptTitle: 'Một tờ giấy viết tay nằm ở góc sân ga',
  promptAction: 'Chạm để mở lá thư',
  preTimestampLines: [
    'Chỉ trong 1 tuần này thoi, mà ông trời như đang tạo ra thử thách cho 2 ta sau một thời gian lặng gió ha.',
    'Biết bao nhiêu là chuyện anh vô tình khiến em buồn nè.',
    'Thật lòng thì anh không mong muốn sẽ khiến em buồn một chút nào đâu.',
  ],
  lines: [
    'Hiện tại thì anh cũng hơi bối rối khi viết những dòng này é babe.',
    'Anh đang hong biết là bản thân anh có đang thật sự cố gắng vì em hong, nhưng sao 4 năm qua đồng hành cùng em, anh lại chưa đủ hiểu em, để rồi dẫn tới những chuyện hong mong muốn thế này nè.',
    'Anh đã hiểu hơn về những gì bản thân mình đang gặp phải, cũng hiểu rằng có những cảm xúc của em mà anh đã chưa thật sự lắng nghe và nhìn nhận đúng.',
    'Anh không muốn lấy việc mình yêu em để giải thích cho những điều anh đã làm em buồn.',
    'Anh nghĩ rằng bản thân cần phải học cách hiểu em nhiều hơn, không chỉ qua những lúc em vui vẻ, mà cả những lúc em mệt mỏi, khó chịu hay không muốn nói chuyện nữa.',
    'Anh không mong em phải bỏ qua những điều ấy ngay lập tức, cũng không muốn em phải cố gắng vui vẻ chỉ vì món quà này.',
    'Anh chỉ hy vọng em có thể cảm nhận được rằng anh thật sự trân trọng em, và anh sẽ cố gắng để những điều anh làm trong hiện tại không tiếp tục khiến em buồn nữa.',
    'Anh yêu em, yêu hơn tất cả những gì mà anh đang có nữa.',
    'Chỉ là đôi khi anh vẫn chưa biết nên thể hiện nó như thế nào, để em có thể cảm nhận được tình cảm ấy một cách rõ ràng hơn.',
    'Anh không biết nên nói như thế nào nữa nè.',
    'Có lẽ đây là món quà đầu tiên anh tự tay làm dành cho một người mà anh muốn cùng mình đi thật lâu.',
    'Cảm ơn em vì đã xuất hiện trong hành trình của anh.',
  ],
  signature: 'Thương em nhiều.',
  closingSubtext: 'Chuyến tàu đã đến điểm dừng rồi nè.',
  closingMain: 'Cảm ơn em vì đã cùng anh đi hết hành trình này.',
  replayLabel: 'Đi lại chuyến tàu',
};
