// 낮은 해상도 픽셀 버퍼와 색 도구.
// 색은 0xRRGGBB 정수로 다룬다.

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function mix(c1, c2, t) {
  t = clamp(t);
  const r = ((c1 >> 16) & 255) + (((c2 >> 16) & 255) - ((c1 >> 16) & 255)) * t;
  const g = ((c1 >> 8) & 255) + (((c2 >> 8) & 255) - ((c1 >> 8) & 255)) * t;
  const b = (c1 & 255) + ((c2 & 255) - (c1 & 255)) * t;
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
}

// stops: [[위치, 색], ...] 를 위치 순서로 받아 v 에서의 색을 돌려준다.
export function keyed(stops, v) {
  if (v <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0]) {
      const [p0, c0] = stops[i - 1];
      const [p1, c1] = stops[i];
      return mix(c0, c1, (v - p0) / (p1 - p0));
    }
  }
  return stops[stops.length - 1][1];
}

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

export class Surface {
  constructor(w, h, data) {
    this.w = w;
    this.h = h;
    this.data = data || new Uint8ClampedArray(w * h * 4);
    // em: 밤낮 색 보정을 얼마나 덜 받는지(0 은 그대로 받고 255 는 받지 않는다).
    this.em = new Uint8Array(w * h);
    this.emissive = 0;
    // oy: 그리는 좌표에 더하는 세로 오프셋
    this.oy = 0;
    this.unclip();
  }

  clip(x, y, w, h) {
    this.cx0 = Math.max(0, x);
    this.cy0 = Math.max(0, y + this.oy);
    this.cx1 = Math.min(this.w, x + w);
    this.cy1 = Math.min(this.h, y + this.oy + h);
  }

  unclip() {
    this.cx0 = 0;
    this.cy0 = 0;
    this.cx1 = this.w;
    this.cy1 = this.h;
  }

  set(x, y, c) {
    x = Math.round(x);
    y = Math.round(y) + this.oy;
    if (x < this.cx0 || y < this.cy0 || x >= this.cx1 || y >= this.cy1) return;
    const p = y * this.w + x;
    const i = p * 4;
    const d = this.data;
    d[i] = (c >> 16) & 255;
    d[i + 1] = (c >> 8) & 255;
    d[i + 2] = c & 255;
    d[i + 3] = 255;
    this.em[p] = this.emissive;
  }

  // 알파 0 으로 비운다(틀의 둥근 모서리용).
  erase(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    this.data[i] = this.data[i + 1] = this.data[i + 2] = this.data[i + 3] = 0;
  }

  blend(x, y, c, a) {
    x = Math.round(x);
    y = Math.round(y) + this.oy;
    if (a <= 0) return;
    if (x < this.cx0 || y < this.cy0 || x >= this.cx1 || y >= this.cy1) return;
    const p = y * this.w + x;
    const i = p * 4;
    const d = this.data;
    a = clamp(a);
    d[i] += (((c >> 16) & 255) - d[i]) * a;
    d[i + 1] += (((c >> 8) & 255) - d[i + 1]) * a;
    d[i + 2] += ((c & 255) - d[i + 2]) * a;
    d[i + 3] = 255;
    if (this.emissive) this.em[p] = this.emissive;
  }

  add(x, y, r, g, b) {
    x = Math.round(x);
    y = Math.round(y) + this.oy;
    if (x < this.cx0 || y < this.cy0 || x >= this.cx1 || y >= this.cy1) return;
    const i = (y * this.w + x) * 4;
    const d = this.data;
    d[i] += r;
    d[i + 1] += g;
    d[i + 2] += b;
  }

  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }

  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  disc(cx, cy, r, c) {
    const rr = r * r + r;
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) if (i * i + j * j <= rr) this.set(cx + i, cy + j, c);
  }

  // rows: 같은 길이의 문자열 배열. pal: 문자 → 색. '.' 은 투명.
  sprite(x, y, rows, pal, alpha = 1) {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        if (ch === '.') continue;
        const c = pal[ch];
        if (c === undefined) continue;
        if (alpha >= 1) this.set(x + i, y + j, c);
        else this.blend(x + i, y + j, c, alpha);
      }
    }
  }

  // 한 가지 색으로 찍는 스프라이트('.' 이 아닌 칸을 모두 칠한다).
  stamp(x, y, rows, c, alpha = 1) {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length; i++) {
        if (row[i] === '.') continue;
        if (alpha >= 1) this.set(x + i, y + j, c);
        else this.blend(x + i, y + j, c, alpha);
      }
    }
  }

  blit(src, dx, dy) {
    const sd = src.data;
    const d = this.data;
    for (let y = 0; y < src.h; y++) {
      const ty = y + dy;
      if (ty < 0 || ty >= this.h) continue;
      for (let x = 0; x < src.w; x++) {
        const tx = x + dx;
        if (tx < 0 || tx >= this.w) continue;
        const si = (y * src.w + x) * 4;
        const di = (ty * this.w + tx) * 4;
        d[di] = sd[si];
        d[di + 1] = sd[si + 1];
        d[di + 2] = sd[si + 2];
        d[di + 3] = 255;
      }
    }
  }
}
