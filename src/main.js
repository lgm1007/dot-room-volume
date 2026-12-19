import { Surface, clamp } from './gfx.js';
import { CANVAS_H, CANVAS_W, drawRoom, stageOf } from './scene.js';

const MESSAGE_CHANGE = 'volume-room:change';
const MESSAGE_READY = 'volume-room:ready';
const MESSAGE_SET = 'volume-room:set';

// 그림 너비에 대한 비율
const RIM_RATIO = 0.07; // 틀 두께
const KNOB_OVERHANG = 0.05; // 손잡이가 틀 밖으로 나오는 정도(한쪽)
const KNOB_ASPECT = 0.44; // 손잡이 높이 ÷ 너비
const LENS_ZOOM = 1.22; // 손잡이 안에서 그림이 커 보이는 배율

const app = document.getElementById('app');
const controller = document.getElementById('controller');
const knob = document.getElementById('knob');
const canvas = document.getElementById('screen');
const lens = document.getElementById('lens');
const ctx = canvas.getContext('2d');
const lensCtx = lens.getContext('2d');

canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const image = ctx.createImageData(CANVAS_W, CANVAS_H);
const screen = new Surface(CANVAS_W, CANVAS_H, image.data);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const toValue = (x) => Math.round(clamp(Number(x), 0, 100));

function initialValue() {
  const raw = new URLSearchParams(window.location.search).get('value');
  if (raw === null || raw === '' || Number.isNaN(Number(raw))) return 20;
  return toValue(raw);
}

let value = initialValue(); // 실제 볼륨 값(정수)
let shown = value; // 그림이 따라가는 값(부드럽게 따라온다)
let dragging = false;
let dirty = true;

// 화면 크기에 따라 fit() 이 채운다(CSS 픽셀).
const size = { k: 1, rim: 0, outerH: 0, knobW: 0, knobH: 0 };

/* ---------- 값 ---------- */

const DESCRIPTIONS = {
  sleep: '밤. 소년이 침대에서 자고 있습니다.',
  stir: '새벽. 소년이 침대에서 뒤척입니다.',
  sit: '아침. 소년이 일어나 앉아 기지개를 켭니다.',
  stand: '낮. 소년이 기타를 메고 이어폰을 낍니다.',
  play: '낮. 소년이 이어폰을 끼고 일렉기타를 칩니다.',
};

function syncAria() {
  controller.setAttribute('aria-valuenow', String(value));
  controller.setAttribute('aria-valuetext', `볼륨 ${value}. ${DESCRIPTIONS[stageOf(value).pose]}`);
}

function notify(type) {
  if (window.parent === window) return;
  window.parent.postMessage({ type, value }, '*');
}

const knobTravel = () => Math.max(1, size.outerH - size.knobH);
const knobTop = () => (1 - value / 100) * knobTravel();

function placeKnob() {
  knob.style.transform = `translateY(${knobTop()}px)`;
}

function setValue(next) {
  const v = toValue(next);
  if (Number.isNaN(v) || v === value) return;
  value = v;
  dirty = true;
  placeKnob();
  syncAria();
  // 같은 페이지에서는 이벤트로, iframe 안에서는 메시지로 알린다.
  controller.dispatchEvent(new CustomEvent(MESSAGE_CHANGE, { bubbles: true, detail: { value } }));
  notify(MESSAGE_CHANGE);
}

/* ---------- 크기 ---------- */

// 기기 픽셀 기준 정수 배율로 키워 도트가 뭉개지지 않게 한다.
function fit() {
  const dpr = window.devicePixelRatio || 1;
  const cs = getComputedStyle(app);
  const availW = app.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const availH = app.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  if (availW <= 0 || availH <= 0) return;

  const needW = CANVAS_W * (1 + (RIM_RATIO + KNOB_OVERHANG) * 2);
  const needH = CANVAS_H + CANVAS_W * RIM_RATIO * 2;
  const scale = Math.floor(Math.min((availW * dpr) / needW, (availH * dpr) / needH));
  const k = scale >= 1 ? scale / dpr : Math.min(availW / needW, availH / needH);

  const w = CANVAS_W * k;
  const h = CANVAS_H * k;
  const rim = Math.max(2, Math.round(w * RIM_RATIO));
  const knobW = Math.round(w + rim * 2 + w * KNOB_OVERHANG * 2);
  const knobH = Math.round(knobW * KNOB_ASPECT);
  Object.assign(size, { k, rim, outerH: h + rim * 2, knobW, knobH });

  const st = controller.style;
  st.setProperty('--w', `${w}px`);
  st.setProperty('--h', `${h}px`);
  st.setProperty('--rim', `${rim}px`);
  st.setProperty('--knob-w', `${knobW}px`);
  st.setProperty('--knob-h', `${knobH}px`);

  lens.width = Math.max(1, Math.round(knobW * dpr));
  lens.height = Math.max(1, Math.round(knobH * dpr));
  placeKnob();
  dirty = true;
}

new ResizeObserver(fit).observe(app);
window.addEventListener('resize', fit);
fit();

/* ---------- 그리기 ---------- */

// 손잡이 아래에 있는 그림을 조금 키워 손잡이 안에 그린다.
function drawLens() {
  const { k, rim, knobW, knobH } = size;
  const zoom = (lens.width / knobW) * k * LENS_ZOOM; // 그림 1픽셀 → 렌즈 캔버스 픽셀
  const cx = CANVAS_W / 2;
  const cy = (knobTop() + knobH / 2 - rim) / k;
  const r = CANVAS_W / 2;

  lensCtx.setTransform(1, 0, 0, 1, 0, 0);
  lensCtx.clearRect(0, 0, lens.width, lens.height);
  lensCtx.imageSmoothingEnabled = false;
  lensCtx.setTransform(zoom, 0, 0, zoom, lens.width / 2 - cx * zoom, lens.height / 2 - cy * zoom);
  // 틀과 같은 캡슐 모양으로 잘라 그린다.
  lensCtx.save();
  lensCtx.beginPath();
  lensCtx.arc(r, r, r, Math.PI, 0);
  lensCtx.lineTo(CANVAS_W, CANVAS_H - r);
  lensCtx.arc(r, CANVAS_H - r, r, 0, Math.PI);
  lensCtx.closePath();
  lensCtx.clip();
  lensCtx.drawImage(canvas, 0, 0);
  lensCtx.restore();
}

function render(t) {
  drawRoom(screen, shown, t);
  ctx.putImageData(image, 0, 0);
  drawLens();
}

let lastTime = performance.now();
let lastTick = -1;
let lastShown = NaN;

function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  const still = reduceMotion.matches;

  if (still) {
    shown = value;
  } else {
    shown += (value - shown) * Math.min(1, dt * 9);
    if (Math.abs(value - shown) < 0.05) shown = value;
  }

  const t = still ? 0 : now / 1000;
  const tick = Math.floor(t * 8);
  if (dirty || tick !== lastTick || shown !== lastShown) {
    render(t);
    dirty = false;
    lastTick = tick;
    lastShown = shown;
  }
  requestAnimationFrame(frame);
}

reduceMotion.addEventListener('change', () => {
  dirty = true;
});

/* ---------- 조작 ---------- */

let dragStartY = 0;
let dragStartValue = 0;

controller.addEventListener('pointerdown', (e) => {
  if (e.button !== undefined && e.button !== 0) return;
  dragging = true;
  dragStartY = e.clientY;
  dragStartValue = value;
  controller.classList.add('is-dragging');
  controller.setPointerCapture(e.pointerId);
  controller.focus({ preventScroll: true });
  e.preventDefault();
});

controller.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  setValue(dragStartValue + ((dragStartY - e.clientY) / knobTravel()) * 100);
});

function endDrag(e) {
  if (!dragging) return;
  dragging = false;
  controller.classList.remove('is-dragging');
  if (controller.hasPointerCapture(e.pointerId)) controller.releasePointerCapture(e.pointerId);
}
controller.addEventListener('pointerup', endDrag);
controller.addEventListener('pointercancel', endDrag);

let wheelRest = 0;
controller.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 120 : 1;
    wheelRest += -e.deltaY * unit * 0.06;
    const step = Math.trunc(wheelRest);
    if (step !== 0) {
      wheelRest -= step;
      setValue(value + step);
    }
  },
  { passive: false },
);

controller.addEventListener('keydown', (e) => {
  const big = e.shiftKey ? 10 : 1;
  let next = null;
  switch (e.key) {
    case 'ArrowUp':
    case 'ArrowRight':
      next = value + big;
      break;
    case 'ArrowDown':
    case 'ArrowLeft':
      next = value - big;
      break;
    case 'PageUp':
      next = value + 10;
      break;
    case 'PageDown':
      next = value - 10;
      break;
    case 'Home':
      next = 0;
      break;
    case 'End':
      next = 100;
      break;
    default:
      return;
  }
  e.preventDefault();
  setValue(next);
});

controller.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------- 바깥 화면과 주고받기 ---------- */

window.addEventListener('message', (e) => {
  const data = e.data;
  if (!data || typeof data !== 'object' || data.type !== MESSAGE_SET) return;
  if (typeof data.value !== 'number' || Number.isNaN(data.value)) return;
  setValue(data.value);
});

// 콘솔이나 같은 출처의 바깥 화면에서 쓸 수 있는 작은 API
window.volumeRoom = {
  get value() {
    return value;
  },
  set(next) {
    setValue(next);
  },
};

syncAria();
notify(MESSAGE_READY);
requestAnimationFrame(frame);
