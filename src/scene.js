// 방 그림. 볼륨 값(0~100)과 시간(초)을 받아 80×152 버퍼에 그린다.
import { bayer, clamp, keyed, lerp, mix, smoothstep } from './gfx.js';
import {
  AMP,
  AMP_PAL,
  BODY,
  BOLT,
  CLOUD,
  GUITAR_HELD,
  GUITAR_LEAN,
  HEAD,
  LEGS_STEP,
  NOTE_ONE,
  NOTE_TWO,
  PAL,
  Z_BIG,
  Z_MID,
  Z_SMALL,
} from './sprites.js';

export const ROOM_W = 80;
export const ROOM_H = 128;
// 캡슐 모양 틀의 둥근 끝에 가려질 자리만큼 벽과 바닥을 위아래로 더 그린다.
export const EXT = 12;
export const CANVAS_W = ROOM_W;
export const CANVAS_H = ROOM_H + EXT * 2;

const W = ROOM_W;
const H = ROOM_H;
const FLOOR_Y = 92;

const C = {
  ceiling: 0xb89f7a,
  ceilingSh: 0x9c845f,
  wall: 0xe9d8b4,
  wallStripe: 0xdfcba0,
  base: 0xb98a5e,
  baseHi: 0xd3a577,
  baseSh: 0x8f6540,
  floor: 0xc48d5a,
  floorLine: 0xa5703f,
  floorHi: 0xd39e6b,
  floorShadow: 0x7d5230,
  frame: 0xf6f1e6,
  frameSh: 0xcdc3ae,
  rod: 0x6e442c,
  curtain: 0xe0a93e,
  curtainSh: 0xbf8829,
  curtainTie: 0x9b5a2a,
  wood: 0x8b5a3a,
  woodHi: 0xa87048,
  woodDk: 0x6a4129,
  mattress: 0xf3ecdc,
  mattressSh: 0xd6cbb4,
  pillow: 0xffffff,
  pillowSh: 0xd9dde9,
  blanket: 0x4f7fd0,
  blanketHi: 0x86aef0,
  blanketSh: 0x3a5fa6,
  blanketUnder: 0xa9c8f5,
  sheet: 0xf7f3ea,
  rug: 0x7c6bb0,
  rugHi: 0xefe2c4,
  rugSh: 0x5f5090,
  wire: 0x4a3a3a,
  cable: 0x26262e,
  poster: 0x6b4fa8,
  posterHi: 0x8d72cc,
  bolt: 0xf7d24a,
};

const BULB_COLORS = [0xff6b6b, 0xffd86b, 0x6bd6a0, 0x7fb4ff];
// 소년은 밤에도 눈에 들어오도록 색 보정을 조금 덜 받는다.
const BOY_GLOW = 70;

const NOTE_COLORS = [0xe0457b, 0x2f8fd6, 0x7a4fd0, 0x2f9e62];

// 창 유리 영역
const GX = 8;
const GY = 16;
const GW = 28;
const GH = 34;

const STARS = [
  [2, 3],
  [6, 11],
  [11, 5],
  [16, 13],
  [23, 3],
  [25, 19],
  [3, 21],
  [9, 18],
  [18, 8],
  [22, 12],
  [14, 23],
];

const HILL = Array.from({ length: GW }, (_, i) =>
  5 + Math.round(1.6 * Math.sin(i * 0.42 + 1) + 1.2 * Math.sin(i * 0.17)),
);

const AMP_X = 5;
const AMP_Y = 105;

const wireY = (x) => 4 + Math.round(3 * Math.sin((Math.PI * (x % 40)) / 40));
const BULBS = [];
for (let x = 3, i = 0; x < W; x += 7, i++) {
  BULBS.push({ x, y: wireY(x) + 1, c: BULB_COLORS[i % BULB_COLORS.length] });
}

// 소년의 상태. 값이 올라가면 잠 → 뒤척임 → 일어나 앉음 → 기타를 멤 → 연주로 넘어간다.
export function stageOf(v) {
  if (v < 22) return { pose: 'sleep', k: v / 22 };
  if (v < 40) return { pose: 'stir', k: (v - 22) / 18 };
  if (v < 58) return { pose: 'sit', k: (v - 40) / 18 };
  if (v < 72) return { pose: 'stand', k: (v - 58) / 14 };
  return { pose: 'play', k: (v - 72) / 28 };
}

export function drawRoom(s, v, t) {
  const st = stageOf(v);
  const up = st.pose === 'stand' || st.pose === 'play';
  s.emissive = 0;
  s.oy = EXT;
  s.unclip();

  drawWall(s);
  drawWindow(s, v, t);
  drawCurtains(s);
  drawDecor(s, v);
  drawFloor(s);
  drawRug(s);
  drawProps(s);
  drawAmp(s);
  if (!up) {
    s.rect(60, 99, 8, 1, C.floorShadow);
    s.sprite(60, 77, GUITAR_LEAN, PAL);
  }
  drawBed(s, st, t);
  let boy = null;
  if (up) {
    s.emissive = BOY_GLOW;
    boy = drawStandingBoy(s, st, t);
    s.emissive = 0;
  }

  grade(s, v);
  drawLights(s, v, t);
  drawOverlays(s, st, t, boy);
}

/* ---------- 벽과 창 ---------- */

function drawWall(s) {
  s.rect(0, -EXT, W, FLOOR_Y + EXT, C.wall);
  for (let x = 3; x < W; x += 8) s.rect(x, 3 - EXT, 1, 85 + EXT, C.wallStripe);
  s.rect(0, -EXT, W, 2, C.ceiling);
  s.rect(0, 2 - EXT, W, 1, C.ceilingSh);
  s.rect(0, 88, W, 4, C.base);
  s.rect(0, 88, W, 1, C.baseHi);
  s.rect(0, 91, W, 1, C.baseSh);
  // 꼬마전구 줄
  for (let x = 0; x < W; x++) s.set(x, wireY(x), C.wire);
  for (const b of BULBS) {
    s.set(b.x, b.y, mix(b.c, 0x8a8a8a, 0.45));
    s.set(b.x, b.y + 1, mix(b.c, 0x8a8a8a, 0.45));
  }
}

const SKY_TOP = [
  [0, 0x070b24],
  [30, 0x121840],
  [46, 0x3d3a7a],
  [60, 0x6aa4dc],
  [100, 0x3f9be8],
];
const SKY_BOTTOM = [
  [0, 0x18204a],
  [30, 0x3a3468],
  [46, 0xf2916a],
  [60, 0xfad9a0],
  [100, 0xc4eafa],
];

function drawWindow(s, v, t) {
  const tick = Math.floor(t * 8);
  s.rect(6, 14, 32, 38, C.frame);
  s.rect(6, 14, 32, 1, 0xffffff);
  s.rect(37, 14, 1, 38, C.frameSh);

  // 창밖은 값에 따라 색을 직접 정하므로 보정에서 뺀다.
  s.emissive = 255;
  s.clip(GX, GY, GW, GH);

  const top = keyed(SKY_TOP, v);
  const bottom = keyed(SKY_BOTTOM, v);
  const steps = 6;
  for (let j = 0; j < GH; j++) {
    const level = (j / (GH - 1)) * (steps - 1);
    const base = Math.floor(level);
    const frac = level - base;
    for (let i = 0; i < GW; i++) {
      const idx = base + (frac > bayer(i, j) ? 1 : 0);
      s.set(GX + i, GY + j, mix(top, bottom, idx / (steps - 1)));
    }
  }

  // 별
  const starA = clamp((40 - v) / 25);
  if (starA > 0) {
    STARS.forEach(([x, y], i) => {
      const dim = (Math.floor(tick / 4) + i * 3) % 7 === 0;
      s.blend(GX + x, GY + y, 0xffffff, starA * (dim ? 0.35 : 0.95));
    });
  }

  // 달: 값이 오르면 아래로 진다.
  if (v < 48) {
    const k = clamp(v / 46);
    const mx = Math.round(lerp(GX + 19, GX + 23, k));
    const my = Math.round(lerp(GY + 8, GY + 38, k * k));
    for (let j = -3; j <= 3; j++) {
      for (let i = -3; i <= 3; i++) {
        const inA = i * i + j * j <= 12;
        const inB = (i - 2) * (i - 2) + (j + 1) * (j + 1) <= 9;
        if (inA && !inB) s.set(mx + i, my + j, 0xf6f2cf);
      }
    }
  }

  // 해: 값이 오르면 산 뒤에서 떠오른다.
  if (v > 38) {
    const k = clamp((v - 38) / 62);
    const e = 1 - (1 - k) * (1 - k);
    const sx = Math.round(lerp(GX + 20, GX + 7, k));
    const sy = Math.round(lerp(GY + 33, GY + 7, e));
    const col = mix(0xff8a3c, 0xfff3ad, smoothstep(0, 0.7, k));
    s.disc(sx, sy, 3, col);
    if (k > 0.45) {
      const r = tick % 8 < 4 ? 5 : 6;
      const rays = [
        [0, -r],
        [0, r],
        [-r, 0],
        [r, 0],
        [-4, -4],
        [4, -4],
        [-4, 4],
        [4, 4],
      ];
      for (const [i, j] of rays) s.blend(sx + i, sy + j, col, 0.8);
    }
  }

  // 구름
  const cloudA = smoothstep(48, 72, v);
  if (cloudA > 0) {
    const cc = mix(0xffc7a6, 0xffffff, smoothstep(55, 85, v));
    const span = GW + 14;
    const x1 = GX - 10 + ((((t * 1.1 + 6) % span) + span) % span);
    const x2 = GX - 10 + ((((t * 0.7 + 24) % span) + span) % span);
    s.stamp(Math.floor(x1), GY + 5, CLOUD, cc, cloudA * 0.92);
    s.stamp(Math.floor(x2), GY + 15, CLOUD, cc, cloudA * 0.8);
  }

  // 먼 언덕과 집
  const hill = keyed(
    [
      [0, 0x0b1130],
      [46, 0x2a2850],
      [62, 0x4f9a62],
      [100, 0x62b06c],
    ],
    v,
  );
  const hillDk = mix(hill, 0x000000, 0.22);
  for (let i = 0; i < GW; i++) {
    const h = HILL[i];
    for (let j = 0; j < h; j++) s.set(GX + i, GY + GH - 1 - j, j === h - 1 ? hill : j < 2 ? hillDk : hill);
  }
  const houseWall = keyed(
    [
      [0, 0x151b40],
      [46, 0x4a3f6a],
      [62, 0xe8dcc0],
      [100, 0xf2e6cc],
    ],
    v,
  );
  const houseRoof = keyed(
    [
      [0, 0x0e1432],
      [46, 0x3a2a50],
      [62, 0xb8503f],
      [100, 0xc9584a],
    ],
    v,
  );
  const hx = GX + 17;
  const hy = GY + GH - 10;
  s.rect(hx, hy + 2, 6, 5, houseWall);
  s.rect(hx - 1, hy + 1, 8, 1, houseRoof);
  s.rect(hx, hy, 6, 1, houseRoof);
  s.rect(hx + 1, hy - 1, 4, 1, houseRoof);
  const lit = v < 36 && Math.floor(tick / 24) % 5 !== 4;
  s.set(hx + 1, hy + 3, lit ? 0xffd86b : mix(houseWall, 0x3a6ea8, 0.6));
  s.set(hx + 1, hy + 4, lit ? 0xffd86b : mix(houseWall, 0x3a6ea8, 0.6));
  s.set(hx + 4, hy + 4, mix(houseWall, 0x000000, 0.35));
  s.set(hx + 4, hy + 5, mix(houseWall, 0x000000, 0.35));
  // 나무
  const leaf = mix(hill, 0x000000, 0.3);
  s.rect(GX + 5, GY + GH - 9, 1, 4, mix(hill, 0x000000, 0.5));
  s.disc(GX + 5, GY + GH - 11, 2, leaf);

  s.unclip();
  s.emissive = 0;

  // 창살과 창턱
  s.rect(GX + 13, GY, 2, GH, C.frame);
  s.rect(GX, GY + 16, GW, 2, C.frame);
  s.rect(GX + 14, GY, 1, GH, C.frameSh);
  s.rect(GX, GY + 17, GW, 1, C.frameSh);
  s.rect(4, 52, 36, 2, C.frame);
  s.rect(4, 54, 36, 1, C.frameSh);
}

function curtainWidth(y) {
  if (y < 34) return Math.round(lerp(8, 4, (y - 13) / 21));
  if (y <= 36) return 4;
  return Math.round(lerp(4, 7, (y - 36) / 21));
}

function drawCurtains(s) {
  for (let y = 13; y <= 57; y++) {
    const w = curtainWidth(y);
    const tie = y === 35 || y === 36;
    for (let i = 0; i < w; i++) {
      let c = i % 3 === 1 ? C.curtainSh : C.curtain;
      if (tie) c = C.curtainTie;
      if (y === 57) c = C.curtainSh;
      s.set(2 + i, y, c);
      s.set(41 - i, y, c);
    }
  }
  s.rect(1, 11, 42, 2, C.rod);
  s.rect(1, 11, 42, 1, C.woodHi);
  s.rect(0, 10, 2, 4, C.rod);
  s.rect(42, 10, 2, 4, C.rod);
}

/* ---------- 벽 장식 ---------- */

function drawDecor(s, v) {
  // 포스터
  s.rect(46, 16, 14, 20, C.poster);
  s.rect(46, 16, 14, 1, C.posterHi);
  s.rect(46, 16, 1, 20, C.posterHi);
  s.stamp(50, 19, BOLT, C.bolt);
  s.rect(49, 29, 8, 1, 0xefe2c4);
  s.rect(49, 31, 5, 1, 0xefe2c4);
  s.rect(49, 33, 7, 1, C.posterHi);
  s.set(46, 16, 0xf7f3ea);
  s.set(59, 16, 0xf7f3ea);
  s.set(46, 35, 0xf7f3ea);
  s.set(59, 35, 0xf7f3ea);

  // 작은 액자
  s.rect(64, 18, 11, 11, C.wood);
  s.rect(64, 18, 11, 1, C.woodHi);
  s.rect(65, 19, 9, 9, 0xa6d8ec);
  s.set(71, 21, 0xfff0a0);
  s.set(72, 21, 0xfff0a0);
  s.set(71, 22, 0xfff0a0);
  s.set(72, 22, 0xfff0a0);
  for (let j = 0; j < 5; j++) s.rect(69 - j, 23 + j, 1 + j * 2 > 9 ? 9 : 1 + j * 2, 1, 0x5f7f9e);
  s.set(69, 23, 0xffffff);
  s.rect(68, 24, 3, 1, 0xffffff);
  s.rect(65, 27, 9, 1, 0x4f9a62);

  // 선반
  s.rect(44, 46, 34, 1, C.woodHi);
  s.rect(44, 47, 34, 1, C.woodDk);
  s.rect(47, 48, 1, 3, C.woodDk);
  s.rect(74, 48, 1, 3, C.woodDk);
  const books = [
    [2, 8, 0xd9534f],
    [2, 7, 0x4f7fd0],
    [3, 9, 0x3f9e6b],
    [2, 6, 0xf0c04a],
    [2, 8, 0x8a5fc0],
    [2, 7, 0xe98a4a],
  ];
  let bx = 46;
  for (const [w, h, c] of books) {
    s.rect(bx, 46 - h, w, h, c);
    s.rect(bx, 46 - h, 1, h, mix(c, 0xffffff, 0.3));
    s.rect(bx, 46 - h + 2, w, 1, mix(c, 0xffffff, 0.55));
    bx += w;
  }
  // 선인장 화분
  s.rect(62, 43, 5, 3, 0xc96a4a);
  s.rect(62, 43, 5, 1, 0xe0845f);
  s.rect(63, 37, 3, 6, 0x4fa86a);
  s.rect(64, 37, 1, 6, 0x6cc487);
  s.set(62, 40, 0x4fa86a);
  s.set(62, 39, 0x4fa86a);
  s.set(66, 41, 0x4fa86a);
  s.set(66, 40, 0x4fa86a);
  // 장난감 로봇
  s.rect(70, 40, 5, 4, 0xa9b3c2);
  s.rect(70, 40, 5, 1, 0xc9d2df);
  s.set(71, 41, 0xf7d24a);
  s.set(73, 41, 0xf7d24a);
  s.rect(71, 43, 3, 1, 0x5a6475);
  s.rect(71, 44, 1, 2, 0x7f8898);
  s.rect(73, 44, 1, 2, 0x7f8898);
  s.set(72, 39, 0x7f8898);
  s.set(72, 38, 0xe35b4f);

  // 벽시계: 값에 따라 바늘이 돈다(0 은 새벽 2시, 100 은 낮 2시).
  const cx = 70;
  const cy = 63;
  s.disc(cx, cy, 5, 0x4a3a3a);
  s.disc(cx, cy, 4, 0xfbf7ee);
  const hours = 2 + (v / 100) * 12;
  const ha = (hours / 12) * Math.PI * 2;
  const ma = (hours % 1) * Math.PI * 2;
  s.line(cx, cy, cx + Math.sin(ma) * 3.4, cy - Math.cos(ma) * 3.4, 0x8a8a96);
  s.line(cx, cy, cx + Math.sin(ha) * 2.2, cy - Math.cos(ha) * 2.2, 0x2a1c22);
  s.set(cx, cy, 0xe35b4f);
}

/* ---------- 바닥과 소품 ---------- */

function drawFloor(s) {
  s.rect(0, FLOOR_Y, W, H + EXT - FLOOR_Y, C.floor);
  const rows = [92, 100, 109, 119, 130];
  rows.forEach((y, i) => {
    s.rect(0, y, W, 1, C.floorLine);
    const next = rows[i + 1] ?? H + EXT;
    const off = i % 2 ? 22 : 6;
    for (let x = off; x < W; x += 32) s.rect(x, y + 1, 1, next - y - 1, C.floorLine);
    for (let x = off + 9; x < W; x += 19) s.rect(x, y + 3 + (x % 3), 4, 1, C.floorHi);
  });
}

function drawRug(s) {
  const x = 39;
  const y = 101;
  const w = 38;
  const h = 14;
  s.rect(x + 1, y, w - 2, h, C.rug);
  s.rect(x, y + 1, w, h - 2, C.rug);
  s.rect(x + 2, y + 2, w - 4, 1, C.rugHi);
  s.rect(x + 2, y + h - 3, w - 4, 1, C.rugHi);
  for (let i = x + 4; i < x + w - 4; i++) s.set(i, y + 6 + ((i >> 1) & 1), C.rugHi);
  s.rect(x + 1, y + h - 1, w - 2, 1, C.rugSh);
}

function drawProps(s) {
  // 침대 옆 슬리퍼
  s.rect(20, 101, 4, 2, 0xf29bb0);
  s.rect(20, 101, 2, 1, 0xc76b85);
  s.rect(26, 102, 4, 2, 0xf29bb0);
  s.rect(26, 102, 2, 1, 0xc76b85);
  // 공
  s.rect(60, 125, 5, 1, C.floorShadow);
  s.disc(62, 121, 3, 0xf4f1ea);
  s.set(61, 120, 0x3a3a46);
  s.set(63, 122, 0x3a3a46);
  s.set(64, 119, 0x3a3a46);
  s.set(60, 123, 0x3a3a46);
  // 펼쳐 둔 공책
  s.rect(24, 118, 9, 5, 0xf7f3ea);
  s.rect(28, 118, 1, 5, 0xc9c2b2);
  s.rect(25, 119, 2, 1, 0x4f7fd0);
  s.rect(25, 121, 3, 1, 0xb9b3a6);
  s.rect(30, 119, 2, 1, 0xb9b3a6);
  s.rect(30, 121, 2, 1, 0xe35b4f);
  s.rect(24, 123, 9, 1, C.floorShadow);
}

function drawAmp(s) {
  s.rect(AMP_X, AMP_Y + 14, 14, 1, C.floorShadow);
  s.sprite(AMP_X, AMP_Y, AMP, AMP_PAL);
  s.rect(AMP_X + 5, AMP_Y - 1, 4, 1, AMP_PAL.o);
}

/* ---------- 침대 ---------- */

function drawPillow(s) {
  s.rect(5, 84, 15, 5, C.pillow);
  s.rect(6, 83, 13, 1, C.pillow);
  s.rect(5, 88, 15, 1, C.pillowSh);
  s.set(5, 84, C.pillowSh);
  s.set(19, 84, C.pillowSh);
}

function drawBlanket(s, x0, x1, topFn, hem = 95) {
  for (let x = x0; x <= x1; x++) {
    const top = topFn(x);
    const bot = hem + (x % 5 === 2 ? 1 : 0);
    for (let y = top; y <= bot; y++) {
      let c = (x + 2) % 8 < 2 ? C.blanketHi : C.blanket;
      if (y === top) c = mix(c, 0xffffff, 0.28);
      else if (y === bot) c = C.blanketSh;
      s.set(x, y, c);
    }
  }
}

function drawBed(s, st, t) {
  const tick = Math.floor(t * 8);
  // 침대 밑 그늘, 머리판, 발판, 옆널
  s.rect(4, 97, 44, 2, C.floorShadow);
  s.rect(2, 77, 3, 22, C.wood);
  s.rect(2, 76, 3, 1, C.woodHi);
  s.rect(2, 77, 1, 22, C.woodHi);
  s.rect(47, 85, 3, 14, C.wood);
  s.rect(47, 84, 3, 1, C.woodHi);
  s.rect(49, 85, 1, 14, C.woodDk);
  s.rect(5, 94, 42, 3, C.wood);
  s.rect(5, 94, 42, 1, C.woodHi);
  s.rect(5, 96, 42, 1, C.woodDk);
  // 매트리스
  s.rect(5, 88, 42, 6, C.mattress);
  s.rect(5, 93, 42, 1, C.mattressSh);
  drawPillow(s);

  if (st.pose === 'sleep') {
    const breath = Math.floor(tick / 10) % 2;
    s.emissive = BOY_GLOW;
    drawHead(s, 6, 78, { eyes: 'closed', mouth: breath ? 'o' : 'none' });
    s.emissive = 0;
    drawBlanket(s, 14, 46, (x) => {
      if (x < 16) return 88;
      if (x < 20) return 87;
      if (x < 31) return 86 - breath;
      if (x < 39) return 87;
      if (x < 42) return 88;
      if (x < 46) return 87;
      return 88;
    });
    s.rect(14, 88, 2, 3, C.sheet);
    s.rect(16, 87, 2, 3, C.sheet);
    return;
  }

  if (st.pose === 'stir') {
    const toss = Math.floor(tick / 6) % 2;
    const awake = st.k >= 0.5;
    const hx = 6 + (awake ? 0 : toss);
    s.emissive = BOY_GLOW;
    drawHead(s, hx, 78, {
      eyes: awake ? 'wink' : 'closed',
      mouth: awake ? 'flat' : 'o',
      messy: true,
    });
    s.emissive = 0;
    const knee = 31 + toss * 3;
    drawBlanket(s, 17, 44, (x) => {
      if (x < 20) return 88;
      if (x < knee - 2) return 87;
      if (x < knee + 3) return 85 - (x === knee ? 1 : 0);
      if (x < 41) return 87;
      return 88;
    });
    s.rect(17, 88, 2, 3, C.sheet);
    // 이불 밖으로 나온 발
    s.rect(45, 87, 2, 1, PAL.s);
    s.set(46, 86, PAL.s);
    // 뻗은 팔
    if (awake) {
      const lift = toss;
      s.set(18, 87, PAL.t);
      s.set(19, 86, PAL.t);
      s.set(20, 85, PAL.s);
      s.set(21, 84 - lift, PAL.s);
      s.set(22, 83 - lift, PAL.s);
      s.set(23, 82 - lift, PAL.s);
      s.set(23, 81 - lift, PAL.S);
    } else {
      s.set(18, 87, PAL.s);
      s.set(19, 87, PAL.s);
      s.set(20, 86, PAL.s);
    }
    return;
  }

  if (st.pose === 'sit') {
    s.emissive = BOY_GLOW;
    drawSittingBoy(s, 12, 69, st, t);
    s.emissive = 0;
    drawBlanket(s, 9, 46, (x) => {
      if (x < 12) return 88;
      if (x < 27) return 86;
      if (x < 41) return 87;
      if (x < 46) return 86;
      return 88;
    });
    return;
  }

  // 빈 침대: 이불이 젖혀져 있다.
  s.rect(9, 86, 6, 1, C.pillowSh);
  s.rect(22, 90, 3, 1, C.mattressSh);
  s.rect(12, 91, 4, 1, C.mattressSh);
  drawBlanket(s, 28, 46, (x) => (x < 31 ? 88 : x < 44 ? 87 : 88));
  for (let i = 0; i < 6; i++) {
    s.rect(24 + i, 87 + Math.floor((5 - i) / 2), 1, 6 - Math.floor((5 - i) / 2), C.blanketUnder);
  }
  s.rect(24, 92, 6, 1, mix(C.blanketUnder, 0x000000, 0.2));
}

/* ---------- 소년 ---------- */

function drawHead(s, x, y, o = {}) {
  s.sprite(x, y, HEAD, PAL);
  const p = (dx, dy, c) => s.set(x + dx, y + dy, c);
  if (o.messy) {
    p(4, -1, PAL.h);
    p(9, -1, PAL.h);
    p(10, 0, PAL.h);
    p(1, 1, PAL.h);
    p(11, 1, PAL.h);
  }
  const e = PAL.e;
  switch (o.eyes) {
    case 'closed':
      p(3, 7, e);
      p(4, 7, e);
      p(8, 7, e);
      p(9, 7, e);
      break;
    case 'half':
      p(4, 7, e);
      p(8, 7, e);
      p(3, 6, PAL.S);
      p(4, 6, PAL.S);
      p(8, 6, PAL.S);
      p(9, 6, PAL.S);
      break;
    case 'wink':
      p(4, 7, e);
      p(4, 6, PAL.S);
      p(8, 7, e);
      p(9, 7, e);
      break;
    case 'happy':
      p(4, 6, e);
      p(3, 7, e);
      p(5, 7, e);
      p(8, 6, e);
      p(7, 7, e);
      p(9, 7, e);
      break;
    case 'none':
      break;
    default:
      p(4, 6, e);
      p(4, 7, e);
      p(8, 6, e);
      p(8, 7, e);
  }
  p(3, 8, PAL.c);
  p(9, 8, PAL.c);
  switch (o.mouth) {
    case 'none':
      break;
    case 'flat':
      p(5, 9, PAL.m);
      p(6, 9, PAL.m);
      break;
    case 'grin':
      p(5, 9, PAL.m);
      p(6, 9, PAL.m);
      p(7, 9, PAL.m);
      break;
    case 'sing':
      p(5, 9, PAL.m);
      p(6, 9, PAL.m);
      p(7, 9, PAL.m);
      p(6, 10, PAL.m);
      break;
    case 'open':
      p(5, 9, PAL.m);
      p(6, 9, 0xe98a8a);
      p(7, 9, PAL.m);
      p(5, 8, PAL.m);
      p(6, 8, PAL.m);
      p(7, 8, PAL.m);
      break;
    default:
      p(6, 9, PAL.m);
  }
  if (o.budL) {
    p(0, 6, PAL.w);
    p(0, 7, PAL.w);
  }
  if (o.budR) {
    p(12, 6, PAL.w);
    p(12, 7, PAL.w);
  }
}

function drawSittingBoy(s, x, y, st, t) {
  const tick = Math.floor(t * 8);
  const p = (dx, dy, c) => s.set(x + dx, y + dy, c);
  s.sprite(x, y + 11, BODY.slice(0, 7), PAL);
  const stretch = st.k >= 0.45 && Math.floor(tick / 12) % 2 === 0;

  if (stretch) {
    // 기지개와 하품
    for (const m of [0, 1]) {
      const fx = (dx) => (m ? 12 - dx : dx);
      p(fx(1), 13, PAL.t);
      p(fx(0), 12, PAL.t);
      p(fx(-1), 11, PAL.s);
      p(fx(-1), 10, PAL.s);
      p(fx(-2), 9, PAL.s);
      p(fx(-2), 8, PAL.s);
      p(fx(-2), 7, PAL.S);
      p(fx(-3), 7, PAL.S);
      p(fx(-3), 6, PAL.S);
      p(fx(-2), 6, PAL.S);
    }
    drawHead(s, x, y, { eyes: 'closed', mouth: 'open', messy: true });
    return;
  }

  // 한 손은 내리고 한 손으로 눈을 비빈다.
  const rub = Math.floor(tick / 3) % 2;
  p(1, 13, PAL.t);
  p(1, 14, PAL.t);
  p(1, 15, PAL.s);
  p(1, 16, PAL.s);
  drawHead(s, x, y, { eyes: st.k < 0.45 ? 'closed' : 'half', mouth: 'flat', messy: true });
  if (st.k < 0.45) {
    p(11, 13, PAL.t);
    p(11, 12, PAL.t);
    p(11, 11, PAL.S);
    p(11, 10, PAL.S);
    p(10, 9, PAL.S);
    p(10, 8, PAL.S);
    p(8, 6 + rub, PAL.S);
    p(9, 6 + rub, PAL.S);
    p(8, 7 + rub, PAL.S);
    p(9, 7 + rub, PAL.S);
  } else {
    p(11, 13, PAL.t);
    p(11, 14, PAL.t);
    p(11, 15, PAL.s);
    p(11, 16, PAL.s);
  }
}

function drawStandingBoy(s, st, t) {
  const tick = Math.floor(t * 8);
  const play = st.pose === 'play';
  const k = st.k;

  // 일어서서 연주 자리까지 걸어간다.
  const walk = play ? 1 : smoothstep(0, 0.85, k);
  const fx = lerp(49, 55, walk);
  const fy = lerp(79, 84, walk);
  const bx = Math.round(fx);
  let by = Math.round(fy);
  const stepping = !play && walk > 0.02 && walk < 0.98 && Math.floor(fx * 2 + fy * 2) % 2 === 0;

  let strum = 0;
  let bob = 0;
  let hop = 0;
  if (play) {
    const speed = k < 0.35 ? 4 : k < 0.75 ? 2 : 1;
    const f = Math.floor(tick / speed);
    strum = f % 2;
    if (k >= 0.35) bob = Math.floor(f / 2) % 2;
    if (k >= 0.9) hop = Math.floor(f / 2) % 2;
  } else if (k >= 0.5) {
    strum = Math.floor(tick / 8) % 2;
  }
  by -= hop;

  const p = (dx, dy, c) => s.set(bx + dx, by + dy, c);

  // 발밑 그림자
  for (let i = 1; i <= 11; i++) s.blend(bx + i, by + 25 + hop, 0x2a1c22, 0.28);

  // 몸
  s.sprite(bx, by + 11, BODY.slice(0, 9), PAL);
  s.sprite(bx, by + 20, stepping ? LEGS_STEP : BODY.slice(9), PAL);

  const budsIn = play || k >= 0.5;
  // 이어폰 줄: 양쪽 귀에서 가슴으로 모여 주머니로 내려간다.
  const wireL = [
    [1, 9],
    [2, 10],
    [3, 11],
    [4, 12],
    [5, 13],
  ];
  const wireR = [
    [11, 9],
    [10, 10],
    [9, 11],
    [8, 12],
    [7, 13],
  ];
  const wireDown = [
    [6, 14],
    [6, 15],
    [6, 16],
    [6, 17],
  ];
  for (const [dx, dy] of wireL) p(dx, dy, PAL.W);
  for (const [dx, dy] of wireDown) p(dx, dy, PAL.W);
  if (budsIn) for (const [dx, dy] of wireR) p(dx, dy, PAL.W);

  // 기타 끈
  for (let i = 0; i < 6; i++) p(9 - i, 12 + i, PAL.o);

  // 기타
  s.sprite(bx - 5, by + 10, GUITAR_HELD, PAL);

  // 오른팔(화면 왼쪽): 줄을 친다.
  p(1, 13, PAL.t);
  p(1, 14, PAL.t);
  if (play || k >= 0.5) {
    p(0, 15, PAL.s);
    p(0, 16, PAL.s);
    p(1, 17 + strum, PAL.s);
    p(2, 17 + strum, PAL.s);
    p(1, 16 + strum, PAL.S);
  } else {
    p(1, 15, PAL.s);
    p(1, 16, PAL.s);
    p(1, 17, PAL.s);
  }

  // 왼팔(화면 오른쪽): 넥을 잡거나 이어폰을 귀에 꽂는다.
  if (budsIn) {
    p(11, 13, PAL.t);
    p(11, 14, PAL.t);
    p(12, 15, PAL.s);
    p(13, 15, PAL.s);
    p(14, 14, PAL.s);
    p(14, 13, PAL.s);
    p(13, 12, PAL.s);
    p(14, 12, PAL.S);
  } else {
    const lift = Math.floor(tick / 6) % 2;
    p(11, 13, PAL.t);
    p(12, 12, PAL.t);
    p(13, 11, PAL.s);
    p(13, 10, PAL.s);
    p(13, 9, PAL.s);
    p(13, 8 - lift, PAL.S);
    p(12, 8 - lift, PAL.S);
    p(13, 9 - lift, PAL.S);
    // 손에 든 이어폰 줄
    p(12, 9, PAL.W);
    p(11, 10, PAL.W);
    p(10, 11, PAL.W);
    p(9, 12, PAL.W);
    p(8, 13, PAL.W);
  }

  // 머리
  let eyes = 'open';
  let mouth = 'o';
  if (!play) {
    eyes = k < 0.5 ? 'half' : 'open';
    mouth = 'flat';
  } else if (k >= 0.8) {
    eyes = 'happy';
    mouth = bob ? 'grin' : 'sing';
  } else if (k >= 0.5) {
    eyes = 'happy';
    mouth = 'grin';
  } else {
    mouth = 'grin';
  }
  drawHead(s, bx, by + bob, { eyes, mouth, budL: true, budR: budsIn, messy: !play && k < 0.5 });

  // 기타에서 앰프로 가는 케이블
  if (budsIn) {
    s.emissive = 0;
    s.line(bx - 2, by + 22 + hop, bx - 5, 110, C.cable);
    s.line(bx - 5, 110, 38, 112, C.cable);
    s.line(38, 112, AMP_X + 14, AMP_Y + 9, C.cable);
    s.emissive = BOY_GLOW;
  }

  return { bx, by, play, k };
}

/* ---------- 밤낮 보정과 빛 ---------- */

const nightOf = (v) => 1 - smoothstep(15, 75, v);
const dawnOf = (v) => smoothstep(30, 50, v) * (1 - smoothstep(52, 78, v));

function grade(s, v) {
  const n = nightOf(v);
  const dawn = dawnOf(v);
  const mr = lerp(1, 0.3, n) * (1 + 0.1 * dawn);
  const mg = lerp(1, 0.36, n) * (1 - 0.03 * dawn);
  const mb = lerp(1, 0.62, n) * (1 - 0.14 * dawn);
  const ar = 4 * n;
  const ag = 8 * n;
  const ab = 22 * n;
  const d = s.data;
  const em = s.em;
  for (let p = 0, i = 0; p < em.length; p++, i += 4) {
    const e = em[p];
    if (e === 255) continue;
    const f = 1 - e / 255;
    d[i] += (d[i] * mr + ar - d[i]) * f;
    d[i + 1] += (d[i + 1] * mg + ag - d[i + 1]) * f;
    d[i + 2] += (d[i + 2] * mb + ab - d[i + 2]) * f;
  }
}

// 창으로 들어온 빛이 떨어지는 평행사변형. 가운데에 창살 그림자가 진다.
function lightPatch(s, y0, y1, xl0, xl1, width, r, g, b) {
  const h = y1 - y0;
  const midY = Math.round(h / 2);
  for (let j = 0; j <= h; j++) {
    if (j === midY || j === midY + 1) continue;
    const xl = Math.round(lerp(xl0, xl1, j / h));
    const midX = Math.round(width / 2);
    for (let i = 0; i < width; i++) {
      if (i === midX || i === midX + 1) continue;
      s.add(xl + i, y0 + j, r, g, b);
    }
  }
}

function drawLights(s, v, t) {
  const tick = Math.floor(t * 8);
  const n = nightOf(v);
  const dawn = dawnOf(v);

  // 달빛: 침대 앞 바닥에 떨어진다.
  const moon = n * (1 - smoothstep(30, 46, v));
  if (moon > 0.02) lightPatch(s, 101, 123, 16, 8, 24, 16 * moon, 26 * moon, 50 * moon);

  // 햇빛: 바닥에 떨어진다. 해가 낮을 때는 주황빛이다.
  const day = smoothstep(50, 88, v);
  if (day > 0.02 || dawn > 0.05) {
    const a = Math.max(day, dawn * 0.6);
    const warm = 1 - smoothstep(55, 85, v);
    lightPatch(s, 101, 123, 26, 36, 26, (46 + 14 * warm) * a, (38 - 8 * warm) * a, (10 - 6 * warm) * a);
  }

  // 꼬마전구: 어두울수록 밝게 빛난다.
  if (n > 0.04) {
    BULBS.forEach((b, i) => {
      const tw = (Math.floor(tick / 5) + i) % 4 === 0 ? 0.55 : 1;
      const a = n * tw;
      const r = (b.c >> 16) & 255;
      const g = (b.c >> 8) & 255;
      const bl = b.c & 255;
      for (let j = -3; j <= 4; j++) {
        for (let i2 = -3; i2 <= 3; i2++) {
          const dist = Math.abs(i2) + Math.abs(j - 0.5);
          if (dist > 4) continue;
          const f = (1 - dist / 4.5) * 0.34 * a;
          s.add(b.x + i2, b.y + j, r * f, g * f, bl * f);
        }
      }
      const core = mix(mix(b.c, 0x8a8a8a, 0.45), mix(b.c, 0xffffff, 0.35), a);
      s.set(b.x, b.y, core);
      s.set(b.x, b.y + 1, core);
    });
  }
}

/* ---------- 보정 뒤에 얹는 것 ---------- */

function drawOverlays(s, st, t, boy) {
  const tick = Math.floor(t * 8);

  if (st.pose === 'sleep' || (st.pose === 'stir' && st.k < 0.5)) {
    const light = st.pose === 'stir';
    const count = [3, 0, 1, 2][Math.floor(tick / 5) % 4];
    const zc = 0xdfe8ff;
    const a = light ? 0.6 : 0.95;
    if (count >= 1) s.stamp(20, 74, Z_SMALL, zc, a);
    if (count >= 2 && !light) s.stamp(25, 67, Z_MID, zc, a);
    if (count >= 3 && !light) s.stamp(31, 59, Z_BIG, zc, a);
  }

  if (boy && (boy.play || boy.k >= 0.5)) {
    // 앰프 전원등
    s.set(AMP_X + 11, AMP_Y + 2, 0xff5a4a);
  }

  if (boy && boy.play) {
    const n = 1 + Math.min(3, Math.floor(boy.k * 4));
    const speed = 0.35 + boy.k * 0.45;
    for (let i = 0; i < n; i++) {
      const phase = (((t * speed + i / n) % 1) + 1) % 1;
      const side = i % 2 ? -1 : 1;
      const x = boy.bx + 6 + side * (7 + phase * 9) + Math.sin(phase * 7 + i * 2) * 2;
      const y = boy.by + 6 - phase * 26;
      const a = phase < 0.1 ? phase * 10 : phase > 0.75 ? (1 - phase) * 4 : 1;
      const spr = (i + Math.floor(t * speed + i / n)) % 2 ? NOTE_TWO : NOTE_ONE;
      s.stamp(Math.round(x) - 2, Math.round(y), spr, NOTE_COLORS[i % NOTE_COLORS.length], a);
    }
    // 신나게 칠 때 기타 주변에 튀는 선
    if (boy.k >= 0.8 && tick % 2 === 0) {
      s.set(boy.bx - 6, boy.by + 16, 0xfff0a0);
      s.set(boy.bx - 7, boy.by + 15, 0xfff0a0);
      s.set(boy.bx - 6, boy.by + 22, 0xfff0a0);
      s.set(boy.bx - 7, boy.by + 23, 0xfff0a0);
      s.set(boy.bx + 7, boy.by + 23, 0xfff0a0);
    }
  }
}
