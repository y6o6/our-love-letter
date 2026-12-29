"use strict";
/* ===================================================================
   OUR LOVE LETTER — 청첩장 배경음악
   [사용] 이 JS 파일과 music/our-love-letter.mp3를 저장소에 업로드하고,
   index.html의 <head>에서 <script defer src="wedding-music.js"></script>
   를 한 줄 추가하세요.
   [수정] 아래 MUSIC 설정에서 음악 파일, 반복, 볼륨을 편집할 수 있습니다.
   iOS/Android 브라우저 정책상 자동재생하지 않고 음표 버튼을 누르면 재생됩니다.
   =================================================================== */
(() => {
  const MUSIC = {
    src: "music/our-love-letter.mp3", // [수정] 사용할 음원 경로
    volume: .75, // [수정] 0~1. iOS는 기기 볼륨을 적용할 수 있습니다.
    loop: true, // [수정] true면 반복 재생
    labelOn: "배경음악 정지",
    labelOff: "배경음악 재생"
  };
  if (document.getElementById("weddingMusic")) return;

  // [수정] 오른쪽 상단 음표 버튼의 색상/크기/위치.
  // 모바일 safe area와 데스크톱 청첩장 최대 폭에 맞춰 위치합니다.
  const style = document.createElement("style");
  style.textContent = `
    .wedding-music-control {
      position: fixed;
      z-index: 110;
      top: calc(12px + env(safe-area-inset-top, 0px));
      right: max(calc(12px + env(safe-area-inset-right, 0px)),
        calc((100vw - var(--page-width, 460px)) / 2 + 12px));
      box-sizing: border-box;
      display: grid;
      place-items: center;
      width: 43px;
      height: 43px;
      padding: 0;
      background: #fcfaf7f2;
      color: #a34e76;
      border: 1px solid #a34e76;
      border-radius: 50%;
      box-shadow: 0 2px 8px #22151e16;
      cursor: pointer;
      touch-action: manipulation;
      -webkit-tap-highlight-color: transparent;
      transition: background-color .18s, color .18s;
    }
    .wedding-music-control .wedding-music-note {
      position: relative;
      display: grid;
      place-items: center;
      width: 24px;
      height: 24px;
      line-height: 1;
      font: 600 24px/1 Arial, sans-serif;
    }
    .wedding-music-control[aria-pressed="false"] .wedding-music-note::after {
      content: "";
      position: absolute;
      width: 2px;
      height: 26px;
      background: currentColor;
      transform: rotate(-43deg);
      box-shadow: 0 0 0 1px #fcfaf7;
    }
    .wedding-music-control[aria-pressed="true"] {
      background: #cf7d9f;
      color: #231b21;
    }
    .wedding-music-control:focus-visible {
      outline: 2px solid #a34e76;
      outline-offset: 3px;
    }
    .wedding-music-control[aria-busy="true"] { opacity: .65; }
    .wedding-music-status {
      position: fixed;
      z-index: 111;
      top: calc(62px + env(safe-area-inset-top, 0px));
      right: max(calc(12px + env(safe-area-inset-right, 0px)),
        calc((100vw - var(--page-width, 460px)) / 2 + 12px));
      max-width: min(280px, calc(100vw - 24px));
      padding: 8px 12px;
      border: 1px solid #a34e76;
      background: #fcfaf7;
      color: #30242a;
      font: 13px/1.5 var(--sans, sans-serif);
      border-radius: 7px;
      box-shadow: 0 3px 10px #22151e15;
    }
    .wedding-music-status[hidden] { display: none !important; }
    @media (prefers-reduced-motion: reduce) {
      .wedding-music-control { transition: none; }
    }
  `;
  document.head.append(style);

  const audio = document.createElement("audio");
  audio.id = "weddingMusic";
  audio.preload = "none";
  audio.src = MUSIC.src;
  audio.loop = !!MUSIC.loop; // [기능] 음악을 재생하기 전까지 음원 다운로드 최소화.
  audio.setAttribute("playsinline", "");
  audio.hidden = true;
  try { audio.volume = Math.max(0, Math.min(1, Number(MUSIC.volume) || 0)); } catch (_) {}

  const button = document.createElement("button");
  button.id = "weddingMusicToggle";
  button.type = "button";
  button.className = "wedding-music-control";
  const note = document.createElement("span");
  note.className = "wedding-music-note";
  note.setAttribute("aria-hidden", "true");
  note.textContent = "♫";
  button.append(note);

  const status = document.createElement("div");
  status.className = "wedding-music-status";
  status.setAttribute("role", "status");
  status.hidden = true;
  document.body.append(audio, button, status);
  let statusTimer = null, pending = false;

  function update() {
    const playing = !audio.paused && !audio.ended;
    button.setAttribute("aria-pressed", String(playing));
    button.setAttribute("aria-label", playing ? MUSIC.labelOn : MUSIC.labelOff);
    button.title = playing ? MUSIC.labelOn : MUSIC.labelOff;
  }
  function announce(message) {
    clearTimeout(statusTimer);
    status.textContent = message;
    status.hidden = false;
    statusTimer = setTimeout(() => { status.hidden = true; }, 3800);
  }
  function fail() {
    pending = false;
    button.removeAttribute("aria-busy");
    update();
    announce("음악을 재생하지 못했어요. 인터넷 연결 또는 음원 파일을 확인해 주세요.");
  }

  button.addEventListener("click", async () => {
    if (pending) return;
    if (!audio.paused && !audio.ended) {
      audio.pause();
      update();
      return;
    }
    // [기능] 클릭 이벤트 안에서 직접 play를 호출하여 iPhone의 재생 정책 준수.
    pending = true;
    button.setAttribute("aria-busy", "true");
    try {
      if (audio.error) audio.load();
      await audio.play();
      status.hidden = true;
    } catch (_) { fail(); }
    finally {
      pending = false;
      button.removeAttribute("aria-busy");
      update();
    }
  });
  for (const event of ["play", "pause", "ended"]) audio.addEventListener(event, update);
  audio.addEventListener("error", fail);
  update();
})();
