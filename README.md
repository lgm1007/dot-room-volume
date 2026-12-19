# 도트 방 볼륨 컨트롤러

위아래로 움직여 음량을 조절하는 세로형 볼륨 컨트롤러입니다. 캡슐 모양 틀 안에 도트로 그린 방이 들어 있고, 그 위를 투명한 유리 손잡이가 오르내립니다. 볼륨 값에 따라 방의 시간과 소년의 행동이 바뀝니다.

- 볼륨을 내리면 방이 어두워져 밤이 되고 소년이 침대에서 잡니다.
- 볼륨을 올리면 방이 밝아져 낮이 되고 소년이 이어폰을 끼고 일렉기타를 칩니다.

빌드 도구와 외부 의존성이 없습니다. `index.html`, CSS, ES 모듈 JS만으로 동작하고 그림은 모두 코드로 그립니다. 이미지 파일, 웹폰트, CDN을 불러오지 않습니다. 실제 소리는 나지 않습니다.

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

현재 값은 유리 손잡이의 높이로 보입니다. 맨 아래가 0이고 맨 위가 100입니다. 손잡이 안에는 그 자리의 그림이 조금 크게 비칩니다. 숫자 표시는 없고, 정확한 값은 `aria-valuenow` 와 `postMessage` 로 알 수 있습니다.

## 로컬에서 열기

ES 모듈을 쓰기 때문에 `index.html` 파일을 직접 열면 동작하지 않습니다. 이 폴더에서 정적 서버를 띄웁니다.

```bash
python3 -m http.server 4340
```

그런 다음 브라우저에서 `http://localhost:4340` 을 엽니다. 다른 정적 서버를 써도 됩니다.

처음 값은 20입니다. 주소에 `?value=70` 처럼 붙이면 그 값으로 시작합니다.

## iframe 으로 넣기

이 폴더를 그대로 정적 호스팅하거나 다른 사이트의 정적 폴더에 복사한 뒤 `index.html` 을 iframe 으로 띄웁니다.

```html
<iframe
  src="/playground/volume-room/index.html"
  title="도트 방 볼륨 컨트롤러"
  style="width: 100%; height: 80vh; border: 0"
></iframe>
```

컨트롤러는 iframe 크기에 맞춰 스스로 크기를 정하고 스크롤을 만들지 않습니다. 틀의 비율이 대략 1:1.8 로 세로가 길어서 iframe 도 세로로 길게 잡아야 그림이 크게 보입니다. 배경은 `#0a0a0b` 입니다.

휠을 컨트롤러 위에서 굴리면 값이 바뀌고 바깥 페이지는 스크롤되지 않습니다.

### 바깥 화면으로 보내는 메시지

`window.parent.postMessage` 로 보냅니다. iframe 안에 있을 때만 보냅니다.

| `type` | 보내는 때 | 내용 |
| --- | --- | --- |
| `volume-room:ready` | 준비가 끝났을 때 한 번 | `{ type, value }` |
| `volume-room:change` | 값이 바뀔 때마다 | `{ type, value }` |

`value` 는 0~100 사이의 정수입니다.

```js
window.addEventListener('message', (event) => {
  if (event.source !== iframe.contentWindow) return;
  if (event.data?.type === 'volume-room:change') {
    console.log('볼륨', event.data.value);
  }
});
```

### 바깥 화면에서 값 정하기

```js
iframe.contentWindow.postMessage({ type: 'volume-room:set', value: 70 }, '*');
```

`value` 는 숫자여야 하고 0~100 범위로 맞춰집니다. 값이 실제로 바뀌면 `volume-room:change` 가 돌아옵니다.

같은 출처라면 `iframe.contentWindow.volumeRoom.value` 로 값을 읽고 `volumeRoom.set(70)` 으로 정할 수도 있습니다.

## 접근성

- 컨트롤러는 `role="slider"` 이고 `aria-orientation="vertical"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow` 를 값에 맞춰 갱신합니다. `aria-valuetext` 에는 값과 장면 설명이 들어갑니다.
- 탭으로 포커스를 줄 수 있고 키보드만으로 조절할 수 있습니다.
- `prefers-reduced-motion: reduce` 에서는 숨결, 기타 치는 손, 음표, 구름 같은 반복 애니메이션을 멈추고 값에 따른 장면 변화만 남깁니다.

## 폴더 구조

```
volume-room/
├── index.html      컨트롤러 마크업(틀, 그림 캔버스, 유리 손잡이)
├── styles.css      캡슐 틀과 유리 손잡이 모양
├── src/
│   ├── main.js     크기 맞춤, 조작, 손잡이 렌즈, 접근성 속성, postMessage
│   ├── scene.js    방 그림과 소년, 밤낮 색 보정과 빛
│   ├── sprites.js  도트 스프라이트(소년, 기타, 앰프 등)
│   └── gfx.js      픽셀 버퍼와 색 도구
├── docs/
│   └── screenshots/  README 에 쓰는 실행 화면
├── README.md
└── .gitignore
```

그림은 80×152 픽셀 캔버스에 그리고 기기 픽셀 기준 정수 배율로 키워 보여 줍니다. 손잡이 크기와 틀 두께, 렌즈 배율은 `src/main.js` 위쪽의 상수로 바꿉니다. 그림과 캐릭터는 이 프로젝트를 위해 직접 그린 것입니다.
