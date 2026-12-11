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
  | 'crystal-cave'
  | 'happiness'
  | 'birthday'
  | 'special'
  | 'final-letter';

export type StationCueStyle = 'soft' | 'deep' | 'bright' | 'warm' | 'intimate';

export type SpatialSegmentId = 'crystal-cave' | 'cave-exit' | 'c3-outdoor';

export interface SpatialSegmentConfig {
  id: SpatialSegmentId;
  chapterId: StageId;
  start: number;
  end: number;
  label: string;
  audioProfile: 'crystal-cave' | 'happiness';
}

export interface ChapterStationConfig {
  id: ChapterStationId;
  order: string;
  chapterId: StageId;
  chapterTitle: string;
  stationName: string;
  subtitle: string;
  approachStart: number;
  entryBoundary: number;
  anchorProgress: number;
  exitBoundary: number;
  revealEnd: number;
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
  { id: 'meadow', name: 'Chặng 1 · Khởi Đầu', start: 0.02, end: 0.13, accentHex: '#73956f' },
  { id: 'mountains', name: 'Chặng 2 · Những Vất Vả', start: 0.13, end: 0.245, accentHex: '#b38361' },
  { id: 'storm', name: 'Chặng 2 · Biển Giông', start: 0.245, end: 0.365, accentHex: '#4f6d82' },
  { id: 'tunnel', name: 'Chặng 2 · Đường Hầm', start: 0.365, end: 0.45, accentHex: '#9e8a6c' },
  { id: 'flowers', name: 'Chặng 3 · Niềm Vui Của Em', start: 0.45, end: 0.675, accentHex: '#c8848c' },
  { id: 'birthday', name: 'Chặng 4 · Sinh Nhật', start: 0.675, end: 0.795, accentHex: '#d4a259' },
  { id: 'special', name: 'Chặng 5 · Đặc Biệt', start: 0.795, end: 0.96, accentHex: '#9b8ec4' },
  { id: 'station-end', name: 'Góc Nhỏ Cuối Sân Ga', start: 0.96, end: 1.0, accentHex: '#c99b5b' },
];

export const SPATIAL_SEGMENTS: SpatialSegmentConfig[] = [
  {
    id: 'crystal-cave',
    chapterId: 'flowers',
    start: 0.45,
    end: 0.545,
    label: 'Hang Pha Lê Phát Sáng',
    audioProfile: 'crystal-cave',
  },
  {
    id: 'cave-exit',
    chapterId: 'flowers',
    start: 0.545,
    end: 0.575,
    label: 'Cửa Ra Hang Pha Lê',
    audioProfile: 'happiness',
  },
  {
    id: 'c3-outdoor',
    chapterId: 'flowers',
    start: 0.575,
    end: 0.675,
    label: 'Thảo Nguyên Ngoài Trời Chặng 3',
    audioProfile: 'happiness',
  },
];

export const DIALOGUE_BEATS: DialogueBeat[] = [
  // Chặng 1: Khởi đầu (16 ảnh)
  {
    id: 'b-01',
    stageId: 'meadow',
    at: 0.024,
    text: 'Hãy cùng nhìn lại khởi đầu nè. Anh hong biết nên lấy từ thời điểm nào nên anh lấy tổng hợp lun nhen hehehe.',
  },
  {
    id: 'b-02',
    stageId: 'meadow',
    at: 0.092,
    text: 'Khởi đầu lúc nào cũng có những lúc vui, những lúc nhìn lại và cả những lúc khiến ta phải dừng lại một nhịp ha.',
  },
  {
    id: 'b-03',
    stageId: 'meadow',
    at: 0.102,
    variant: 'transition',
    text: 'Cùng nhau đi tiếp nào!',
  },

  // Chặng 2: Những vất vả (42 ảnh: Hẻm núi -> Biển giông -> Đường hầm)
  {
    id: 'b-04',
    stageId: 'mountains',
    at: 0.138,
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
    at: 0.252,
    text: 'Anh nghĩ rằng, đôi khi nhìn lại những điều ấy cũng chẳng dễ dàng gì đâu ha.',
  },
  {
    id: 'b-07',
    stageId: 'tunnel',
    at: 0.368,
    text: 'Nhưng mà em giỏi lắm nè. Mọi thứ em đều đã cố gắng vượt qua ruì.',
  },
  {
    id: 'b-08',
    stageId: 'tunnel',
    at: 0.39,
    text: 'Tuy cũng có những thứ khi nhìn lại khiến bản thân hong vui, nhưng anh nghĩ rằng chính những trải nghiệm ấy cũng đã góp phần tạo nên em của hiện tại nè.',
  },
  {
    id: 'b-09',
    stageId: 'tunnel',
    at: 0.412,
    text: 'Anh mong em sẽ luôn nhớ rằng, những nỗ lực của em đều rất đáng trân trọng.',
  },
  {
    id: 'b-10',
    stageId: 'tunnel',
    at: 0.418,
    variant: 'transition',
    text: 'Sau những vất vả đó, lại sẽ có những cánh cửa sáng được mở ra.',
  },

  // Chặng 3: Niềm vui của em (27 ảnh: Hang pha lê -> Cửa ra -> Thảo nguyên ngoài trời)
  {
    id: 'b-11',
    stageId: 'flowers',
    at: 0.458,
    text: 'Và rồi, sau những ngày tháng ấy, vẫn có thật nhiều niềm vui xuất hiện nè.',
  },
  {
    id: 'b-12',
    stageId: 'flowers',
    at: 0.515,
    text: 'Nhìn lại hành trình này, em lúc nào cũng tươi cười cả. Anh rất rất yêu nụ cười này é hehehe.',
  },
  {
    id: 'b-13',
    stageId: 'flowers',
    at: 0.578,
    text: 'Nhìn thấy em vui, là anh cảm thấy như bình minh đón nắng sớm é kkk. Ấm áp và rạng ngời ko thể tả nè.',
  },
  {
    id: 'b-14',
    stageId: 'flowers',
    at: 0.622,
    text: 'Anh mong rằng em sẽ luôn giữ được nụ cười này, dù phía trước có bao nhiêu điều đang chờ đón đi nữa.',
  },
  {
    id: 'b-15',
    stageId: 'flowers',
    at: 0.64,
    variant: 'transition',
    text: 'Chúng ta cùng đi tới chặng cuối thoii!',
  },

  // Chặng 4: Sinh nhật (18 ảnh)
  {
    id: 'b-16',
    stageId: 'birthday',
    at: 0.684,
    text: 'Anh khá nôn tới ngày này é. Vì có khá nhiều điều anh chưa từng làm bao giờ, nay anh lại kiên trì và quyết tâm làm nó tới vậy hehee.',
  },
  {
    id: 'b-17',
    stageId: 'birthday',
    at: 0.73,
    text: 'Chỉ mong là em cảm nhận được và vui vì điều đó thui.',
  },
  {
    id: 'b-18',
    stageId: 'birthday',
    at: 0.762,
    variant: 'transition',
    text: 'Hehehe, đây là một món quà đặc biệt anh gửi tới em.',
  },

  // Chặng 5: Đặc biệt (29 ảnh)
  {
    id: 'b-19',
    stageId: 'special',
    at: 0.804,
    text: 'Đây có lẽ là khoảng khắc anh dành riêng cho em hen.',
  },
  {
    id: 'b-20',
    stageId: 'special',
    at: 0.845,
    text: 'Thời gian này anh rất rất vui luôn, vì đã có được em là người đồng hành trên chặng đường sắp tới nè. Có lẽ đây cũng là những khoảnh khắc mà anh muốn lưu giữ thật lâu.',
  },
  {
    id: 'b-21',
    stageId: 'special',
    at: 0.888,
    text: 'Thật sự, tới hiện tại, khi nhìn lại, anh vẫn còn chưa thật sự tin là mình đã làm được é. Được đồng hành cùng em nè.',
  },
  {
    id: 'b-22',
    stageId: 'special',
    at: 0.912,
    text: 'Hong biết cảm xúc của em như thế nào ha. Nhưng mà với anh, những khoảnh khắc này thật sự rất đáng trân trọng.',
  },
  {
    id: 'b-23',
    stageId: 'special',
    at: 0.926,
    text: 'Anh mong rằng chúng ta sẽ còn có thêm thật nhiều kỷ niệm đẹp nữa.',
  },
  {
    id: 'b-24',
    stageId: 'special',
    at: 0.93,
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
    stationName: 'GA KHỞI ĐẦU',
    subtitle: 'Cánh đồng nắng sớm',
    approachStart: 0.106,
    entryBoundary: 0.114,
    anchorProgress: 0.122,
    exitBoundary: 0.13,
    revealEnd: 0.138,
    departureTargetProgress: 0.14,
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
    stationName: 'GA CHÔNG CHÊNH',
    subtitle: 'Sân ga vách đá yên tĩnh',
    approachStart: 0.422,
    entryBoundary: 0.432,
    anchorProgress: 0.441,
    exitBoundary: 0.45,
    revealEnd: 0.458,
    departureTargetProgress: 0.46,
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
    stationName: 'GA HAPPY',
    subtitle: 'Thảo nguyên hoa ngập nắng',
    approachStart: 0.646,
    entryBoundary: 0.655,
    anchorProgress: 0.665,
    exitBoundary: 0.675,
    revealEnd: 0.683,
    departureTargetProgress: 0.685,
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
    stationName: 'GA LẤP LÁNH',
    subtitle: 'Sân ga lấp lánh lấp lánh',
    approachStart: 0.768,
    entryBoundary: 0.777,
    anchorProgress: 0.786,
    exitBoundary: 0.795,
    revealEnd: 0.803,
    departureTargetProgress: 0.806,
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
    stationName: 'GA NHỮNG KHOẢNH KHẮC ĐẶC BIỆT',
    subtitle: 'Đêm xanh ấm áp',
    approachStart: 0.932,
    entryBoundary: 0.941,
    anchorProgress: 0.95,
    exitBoundary: 0.96,
    revealEnd: 0.966,
    departureTargetProgress: 0.984,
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
    'Hiện tại thì anh cũng hơi bối rối khi viết những dòng này é babeee',
    'Anh đã nhận ra rằng, à dù là mình đã đi cùng nhau 4 năm với vai trò là bạn của nhau rùi, nhưng anh lại còn có rất nhiều điều chưa thật sự hiểu hết về em nè.',
    'Anh đã hiểu hơn về những gì bản thân mình đang gặp phải, cũng hiểu rằng có những cảm xúc của em mà anh đã chưa thật sự lắng nghe và nhìn nhận đúng.',
    'Và cũng hong muốn lấy việc mình yêu em để giải thích cho những điều anh đã làm em buồn tí nào đâuu',
    'Anh nghĩ rằng bản thân cần phải học cách hiểu em nhiều hơn, không chỉ qua những lúc em vui vẻ, mà cả những lúc em mệt mỏi, khó chịu hay không muốn nói chuyện nữa.',
    'Anh hong mong em phải bỏ qua những điều ấy ngay lập tức, cũng hong muốn em phải cố gắng vui vẻ chỉ vì món quà này',
    'Anh chỉ hy vọng em có thể cảm nhận được rằng anh thật sự trân trọng em, và anh sẽ cố gắng để những điều anh làm trong hiện tại không tiếp tục khiến em buồn nữa.',
    'Anh yêu em, yêu hơn tất cả những gì mà anh đang có nữa ó.',
    'Chỉ là anh vẫn chưa biết nên thể hiện nó như thế nào, để em có thể cảm nhận được tình cảm ấy một cách rõ ràng hơn.',
    'Anh hong biết nên nói như thế nào nữa nè heheh.',
    'Có lẽ đây là món quà đầu tiên anh tự tay làm, dành nhiều thời gian và công sức để dành cho một người mà anh muốn cùng mình đi thật lâu thật lâu về sau.',
    'Cảm ơn em vì đã đồng ý cùng anh đi trên hành trình tiếp theo này nhé.',
  ],
  signature: 'Bin❤️',
  closingSubtext: 'Chuyến tàu đã đến điểm dừng rồi nè babe',
  closingMain: 'Cảm ơn em vì đã cùng anh xem và đi hết hành trình trên chuyến tàu này nè',
  replayLabel: 'Đi lại chuyến tàu',
};
