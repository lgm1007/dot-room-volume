// 직접 그린 도트 스프라이트. 한 글자가 한 픽셀이고 '.' 은 투명이다.

export const PAL = {
  o: 0x2a1c22, // 외곽선·끈
  h: 0x53352a, // 머리카락
  H: 0x7a543c, // 머리카락 밝은 곳
  s: 0xf6cfa6, // 피부
  S: 0xdfa883, // 피부 그늘
  c: 0xf2a391, // 볼
  e: 0x2a1c22, // 눈
  m: 0xa4443e, // 입
  w: 0xffffff, // 이어폰·양말
  W: 0xd3d7e0, // 이어폰 줄
  t: 0xe35b4f, // 티셔츠
  T: 0xc9463f, // 티셔츠 줄무늬
  p: 0x3d4a73, // 반바지
  g: 0x35b8a6, // 기타 몸통
  G: 0x24877d, // 기타 몸통 그늘
  k: 0xfaf6ea, // 픽가드
  x: 0x2a1c22, // 픽업
  n: 0xc9a06a, // 넥
  N: 0x6b4630, // 헤드
  f: 0x4a2f27, // 지판
};

// 13×11. 0번과 12번 열은 귀 자리다.
export const HEAD = [
  '...hhhhhhh...',
  '..hhhhhhhhh..',
  '.hhhHHhhhhhh.',
  '.hhHhhhhhhhh.',
  '.hhhshhhsshh.',
  '.hsssssssssh.',
  'SsssssssssssS',
  'SsssssssssssS',
  '.sssssssssss.',
  '..sssssssss..',
  '...sssssss...',
];

// 13×14. 머리 아래(11행부터)에 이어 붙인다. 팔은 자세마다 따로 그린다.
export const BODY = [
  '.....SSS.....',
  '...ttttttt...',
  '..ttttttttt..',
  '..TTTTTTTTT..',
  '..ttttttttt..',
  '..TTTTTTTTT..',
  '..ttttttttt..',
  '...ppppppp...',
  '...ppppppp...',
  '...ppp.ppp...',
  '...sss.sss...',
  '...sss.sss...',
  '...www.www...',
  '..www...www..',
];

// 걷는 프레임: 한쪽 발을 든 다리(위 BODY 의 마지막 5행을 대신한다).
export const LEGS_STEP = [
  '...ppp.ppp...',
  '...sss.sss...',
  '...sss.www...',
  '...www.ww....',
  '..www........',
];

// 25×13. 메고 있는 일렉기타. 넥이 오른쪽 위로 뻗는다.
export const GUITAR_HELD = [
  '.....................ggg.',
  '...................ffgggG',
  '.................ffffGG..',
  '...............ffff......',
  '...gg........ffff........',
  '..gggg.g...ffff..........',
  '.ggggggggffff............',
  'gggggggWWgff.............',
  'ggggWWWkkgg..............',
  'ggxWkkkkgg...............',
  '.gggkkkggg...............',
  '..GggggwG................',
  '...GGGGG.................',
];

// 9×22. 벽에 세워 둔 일렉기타.
export const GUITAR_LEAN = [
  '...gg....',
  '..ggG....',
  '...gG....',
  '...ff....',
  '...ff....',
  '...ff....',
  '...ff....',
  '...ff....',
  '...ff....',
  '...ff....',
  '...ff....',
  '...ff....',
  '...ff....',
  '..gffg...',
  '.ggffgg..',
  '.ggWWgg..',
  'gggWWkgg.',
  'gggWWkkg.',
  'gggxxkkg.',
  'ggggggwg.',
  '.GggggG..',
  '..GGGG...',
];

export const AMP_PAL = {
  o: 0x1c1c24,
  a: 0x9a9aa6,
  k: 0x2a2a33,
  L: 0x5a2a2a,
  g: 0x5a5148,
  d: 0x3f3832,
};

// 14×14. 작은 연습용 앰프.
export const AMP = [
  'oooooooooooooo',
  'oaaaaaaaaaaaao',
  'oakakakaaaaLao',
  'oooooooooooooo',
  'oggggggggggggo',
  'ogggddddddgggo',
  'oggdggggggdggo',
  'ogdggggggggdgo',
  'ogdggggggggdgo',
  'ogdggggggggdgo',
  'oggdggggggdggo',
  'ogggddddddgggo',
  'oggggggggggggo',
  'oooooooooooooo',
];

export const NOTE_ONE = ['.##', '.#.', '.#.', '##.', '##.'];
export const NOTE_TWO = ['.####', '.#..#', '.#..#', '##.##', '##.##'];

export const Z_SMALL = ['####', '..#.', '.#..', '####'];
export const Z_MID = ['#####', '...#.', '..#..', '.#...', '#####'];
export const Z_BIG = ['######', '....#.', '...#..', '..#...', '.#....', '######'];

export const CLOUD = ['..###....', '.#######.', '#########'];

export const BOLT = ['...##.', '..##..', '.##...', '#####.', '..##..', '.##...', '##....'];
