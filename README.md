# 도트 방 볼륨 컨트롤러

위아래로 움직여 음량을 조절하는 세로형 볼륨 컨트롤러입니다. 캡슐 모양 틀 안에 도트로 그린 방이 들어 있고, 그 위를 투명한 유리 손잡이가 오르내립니다. 볼륨 값에 따라 방의 시간과 소년의 행동이 바뀝니다.

**체험해 보기**: [https://lgm1007-playground.ourz.workers.dev/play/volume-room](https://lgm1007-playground.ourz.workers.dev/play/volume-room)

- 볼륨을 내리면 방이 어두워져 밤이 되고 소년이 침대에서 잡니다.
- 볼륨을 올리면 방이 밝아져 낮이 되고 소년이 이어폰을 끼고 일렉기타를 칩니다.

빌드 도구와 외부 의존성이 없습니다. `index.html`, CSS, ES 모듈 JS만으로 동작하고 그림은 모두 코드로 그립니다. 이미지 파일, 웹폰트, CDN을 불러오지 않습니다. 실제 소리는 나지 않습니다.

<p align="center">
  <img src="./docs/demo.gif" width="340" alt="유리 손잡이를 올리면 밤이던 방이 낮이 되고 자던 소년이 일어나 기타를 친다. 다시 내리면 밤이 되어 소년이 잠든다" />
</p>

## 시연 화면

| 볼륨 0 | 볼륨 50 | 볼륨 100 |
| :---: | :---: | :---: |
| <img src="./docs/screenshots/night.png" width="260" alt="밤. 소년이 침대에서 자고 있고 유리 손잡이는 맨 아래에 있다" /> | <img src="./docs/screenshots/morning.png" width="260" alt="해 뜰 무렵. 소년이 침대에 일어나 앉아 기지개를 켜고 유리 손잡이는 가운데에 있다" /> | <img src="./docs/screenshots/day.png" width="260" alt="낮. 소년이 이어폰을 끼고 일렉기타를 치고 유리 손잡이는 맨 위에 있다" /> |
| 밤, 잠든 소년 | 해 뜰 무렵, 일어나는 소년 | 낮, 기타 치는 소년 |

## 값에 따른 장면

| 볼륨 | 창밖 | 소년 |
| --- | --- | --- |
| 0 ~ 21 | 밤. 달과 별, 꼬마전구 불빛 | 침대에서 잔다 |
| 22 ~ 39 | 새벽. 달이 진다 | 뒤척이다가 한쪽 눈을 뜬다 |
| 40 ~ 57 | 해가 언덕 뒤에서 떠오른다 | 일어나 앉아 눈을 비비고 기지개를 켠다 |
| 58 ~ 71 | 아침 | 기타를 메고 이어폰을 꽂으며 자리로 걸어간다 |
| 72 ~ 100 | 낮. 해와 구름 | 이어폰을 끼고 일렉기타를 친다. 값이 클수록 빠르고 신나게 친다 |

방의 밝기, 하늘 색, 해와 달의 위치, 바닥에 떨어지는 빛, 벽시계 바늘은 값에 따라 연속으로 바뀝니다.

## 조작

| 입력 | 동작 |
| --- | --- |
| 컨트롤러 위에서 세로로 드래그(마우스·터치) | 움직인 만큼 값이 바뀐다 |
| 마우스 휠 | 위로 굴리면 커지고 아래로 굴리면 작아진다 |
| `↑` `→` / `↓` `←` | 1씩 올리고 내린다. `Shift`와 함께 누르면 10씩 |
| `Page Up` / `Page Down` | 10씩 올리고 내린다 |
| `Home` / `End` | 0 / 100 |

현재 값은 유리 손잡이의 높이로 보입니다. 맨 아래가 0이고 맨 위가 100입니다. 손잡이 안에는 그 자리의 그림이 조금 크게 비칩니다. 숫자 표시는 없고, 정확한 값은 `volume-room:change` 이벤트와 `aria-valuenow` 로 알 수 있습니다.

## 로컬에서 열기

ES 모듈을 쓰기 때문에 `index.html` 파일을 직접 열면 동작하지 않습니다. 이 폴더에서 정적 서버를 띄웁니다.

```bash
python3 -m http.server 4340
```

그런 다음 브라우저에서 `http://localhost:4340` 을 엽니다. 다른 정적 서버를 써도 됩니다.

처음 값은 20입니다. 주소에 `?value=70` 처럼 붙이면 그 값으로 시작합니다.

## 볼륨 조절 컴포넌트로 쓰기

소리를 재생하는 페이지에 붙여 실제 볼륨 조절기로 쓸 수 있습니다. 빌드 도구는 필요 없습니다.

### 1. 파일 복사

`styles.css` 와 `src/` 를 프로젝트에 복사합니다. 아래 예제는 `volume-room/` 폴더에 넣었다고 가정합니다.

### 2. 마크업 넣기

```html
<link rel="stylesheet" href="./volume-room/styles.css" />

<audio id="player" src="./music.mp3" controls loop></audio>

<div style="width: 280px; height: 480px">
  <div class="app" id="app">
    <div
      class="controller"
      id="controller"
      role="slider"
      tabindex="0"
      aria-label="볼륨"
      aria-orientation="vertical"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow="20"
    >
      <div class="track"><canvas id="screen" aria-hidden="true"></canvas></div>
      <div class="knob" id="knob" aria-hidden="true"><canvas id="lens"></canvas></div>
    </div>
  </div>
</div>
```

컨트롤러는 바깥 상자에 맞춰 스스로 크기를 정하므로 상자의 너비와 높이를 꼭 지정합니다. 세로로 긴 상자에서 크게 보입니다.

### 3. 소리에 연결하기

```html
<script type="module">
  import './volume-room/src/main.js';

  const player = document.getElementById('player');
  const controller = document.getElementById('controller');

  const apply = (value) => {
    player.volume = value / 100; // 0~100 을 0~1 로 바꾼다
  };

  controller.addEventListener('volume-room:change', (event) => apply(event.detail.value));
  apply(window.volumeRoom.value); // 처음 값 맞추기
</script>
```

`<video>` 도 같은 방법으로 연결합니다. iOS Safari 는 `volume` 값을 바꿔도 소리 크기가 달라지지 않으므로 Web Audio 의 `GainNode` 를 씁니다.

```js
const audioContext = new AudioContext();
const gain = audioContext.createGain();
audioContext.createMediaElementSource(player).connect(gain).connect(audioContext.destination);

// 브라우저는 사용자가 조작한 뒤에만 소리를 허용한다.
player.addEventListener('play', () => audioContext.resume());

const apply = (value) => {
  gain.gain.value = value / 100;
};
```

### 값 읽고 쓰기

| 이름 | 설명 |
| --- | --- |
| `volume-room:change` 이벤트 | 값이 바뀔 때마다 `#controller` 에서 발생한다. `event.detail.value` 는 0~100 정수 |
| `window.volumeRoom.value` | 현재 값 |
| `window.volumeRoom.set(70)` | 값을 정한다. 0~100 범위로 맞춰지고, 값이 바뀌면 이벤트도 발생한다 |

저장해 둔 볼륨을 되살릴 때는 이벤트를 연결한 뒤 `volumeRoom.set()` 을 부르면 됩니다.

### 주의할 점

- 요소를 `id` 로 찾으므로 한 페이지에 하나만 넣을 수 있고, `app`, `controller`, `knob`, `screen`, `lens` 를 다른 요소의 `id` 로 쓰면 안 됩니다.
- `main.js` 는 불러올 때 마크업이 이미 있어야 합니다. React 나 Vue 에서는 화면에 붙은 뒤에 `import()` 로 불러옵니다. 제거 함수가 없어서 붙였다 떼기를 되풀이하는 화면에는 맞지 않습니다.
- 컨트롤러 위에서 휠을 굴리면 값이 바뀌고 페이지는 스크롤되지 않습니다.

## 접근성

- 컨트롤러는 `role="slider"` 이고 `aria-orientation="vertical"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow` 를 값에 맞춰 갱신합니다. `aria-valuetext` 에는 값과 장면 설명이 들어갑니다.
- 탭으로 포커스를 줄 수 있고 키보드만으로 조절할 수 있습니다.
- `prefers-reduced-motion: reduce` 에서는 숨결, 기타 치는 손, 음표, 구름 같은 반복 애니메이션을 멈추고 값에 따른 장면 변화만 남깁니다.

## 폴더 구조

```
volume-room/
├── index.html      시연 페이지
├── styles.css      캡슐 틀과 유리 손잡이 모양
├── src/
│   ├── main.js     크기 맞춤, 조작, 손잡이 렌즈, 접근성 속성, 값 변경 알림
│   ├── scene.js    방 그림과 소년, 밤낮 색 보정과 빛
│   ├── sprites.js  도트 스프라이트(소년, 기타, 앰프 등)
│   └── gfx.js      픽셀 버퍼와 색 도구
├── docs/
│   ├── demo.gif      README 에 쓰는 시연 녹화
│   └── screenshots/  README 에 쓰는 실행 화면
├── README.md
└── .gitignore
```

그림은 80×152 픽셀 캔버스에 그리고 기기 픽셀 기준 정수 배율로 키워 보여 줍니다. 손잡이 크기와 틀 두께, 렌즈 배율은 `src/main.js` 위쪽의 상수로 바꿉니다. 그림과 캐릭터는 이 프로젝트를 위해 직접 그린 것입니다.
