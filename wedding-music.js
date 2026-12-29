"use strict";
/* ===================================================================
   OUR LOVE LETTER — 청첩장 배경음악
   [사용] 이 JS 파일과 music/our-love-letter.mp3를 저장소에 업로드하고,
   index.html의 <head>에서 <script defer src="wedding-music.js"></script>
   를 한 줄 추가하세요.
   [수정] 아래 MUSIC 설정에서 음악 파일, 반복, 볼륨을 편집할 수 있습니다.
   [기능] 자동재생 시도 → 제한 시 첫 터치/클릭에서 재시도 → 직접 정지 시 자동재생 해제.
   =================================================================== */
(() => {
  const MUSIC = {
    src: "music/our-love-letter.mp3", // [수정] 사용할 음원 경로
    volume: .4, // [수정] 0~1. iOS는 기기 볼륨을 적용할 수 있습니다.
    loop: true, // [수정] true면 반복 재생
    autoplay: true, // [수정] 접속 시 자동재생 시도 (브라우저가 허용하는 경우)
    firstGesture: true, // [수정] 자동재생 제한 시 첫 터치/클릭에서 재생 시도
    showTapHint: true, // [수정] 자동재생 제한 시 작은 재생 안내 표시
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
  audio.preload = MUSIC.autoplay ? "metadata" : "none";
  audio.src = MUSIC.src;
  audio.loop = !!MUSIC.loop;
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
  let attempt = 0;
  let stoppedByUser = false;
  let gestureArmed = false;

  function update() {
    const playing = !audio.paused && !audio.ended;
    button.setAttribute("aria-pressed", String(playing));
    button.setAttribute("aria-label", playing ? MUSIC.labelOn : MUSIC.labelOff);
    button.title = playing ? MUSIC.labelOn : MUSIC.labelOff;
    if (pending) button.setAttribute("aria-busy", "true");
    else button.removeAttribute("aria-busy");
  }

  function clearStatus() {
    clearTimeout(statusTimer);
    status.hidden = true;
  }

  function announce(message, persist = false) {
    clearTimeout(statusTimer);
    status.textContent = message;
    status.hidden = false;
    if (!persist) statusTimer = setTimeout(() => { status.hidden = true; }, 3800);
  }

  // [기능] 초기 재생이 막혀도 사용자 터치가 들어오는 순간 직접 play()를 실행.
  // 자동재생 제한은 파일 오류와 구분합니다. 한 번 실패해도 다음 제스처에서 재시도.
  function armGesture() {
    if (gestureArmed || stoppedByUser || !MUSIC.firstGesture) return;
    gestureArmed = true;
    document.addEventListener("click", onGesture, true);
    document.addEventListener("touchend", onGesture, {capture: true, passive: true});
  }

  function disarmGesture() {
    if (!gestureArmed) return;
    gestureArmed = false;
    document.removeEventListener("click", onGesture, true);
    document.removeEventListener("touchend", onGesture, true);
  }

  function onGesture(event) {
    // [기능] 음표 버튼의 클릭은 전용 핸들러에 맡겨 중복 재생/정지를 방지.
    if (!event.isTrusted || button.contains(event.target) || stoppedByUser) return;
    // 이미 재생이 시작됐거나 로딩 중이면 중복 재생하지 않습니다.
    if (!audio.paused && !audio.ended) return;
    startPlayback("gesture");
  }

  function showBlocked() {
    if (MUSIC.autoplay && !stoppedByUser) armGesture();
    if (MUSIC.showTapHint) {
      announce(MUSIC.firstGesture ? "화면을 터치하면 음악이 재생돼요. ♫" :
        "음표 버튼을 누르면 음악이 재생돼요. ♫", true);
    }
  }

  function showError() {
    announce("음악을 재생하지 못했어요. 음표 버튼을 다시 누르거나 음원 연결을 확인해 주세요.");
  }

  // [기능] 실제 재생은 사용자 클릭/터치 핸들러 안에서 지연 없이 호출합니다.
  // 타이머, 스크롤, 강제 음소거 해제 등으로 브라우저의 차단을 우회하지 않습니다.
  async function startPlayback(source) {
    const id = ++attempt;
    pending = true;
    update();
    try {
      if (audio.error && source !== "auto") audio.load();
      // iOS에서 유효한 사용자 제스처를 유지하려면 이 호출 이전에 await를 두지 마세요.
      await audio.play();
      if (id !== attempt) return;
      disarmGesture();
      clearStatus();
    } catch (error) {
      if (id !== attempt) return;
      if (error?.name === "NotAllowedError") showBlocked();
      else if (error?.name !== "AbortError") showError();
    } finally {
      if (id === attempt) { pending = false; update(); }
    }
  }

  button.addEventListener("click", () => {
    if (!audio.paused && !audio.ended) {
      // [기능] 수동 정지 후 다른 영역을 터치해도 음악을 다시 켜지 않습니다.
      stoppedByUser = true;
      ++attempt;
      pending = false;
      disarmGesture();
      audio.pause();
      clearStatus();
      update();
      return;
    }
    stoppedByUser = false;
    startPlayback("button");
  });

  for (const event of ["play", "pause", "ended"]) audio.addEventListener(event, update);
  audio.addEventListener("playing", () => {
    disarmGesture();
    clearStatus();
    update();
  });
  audio.addEventListener("error", () => {
    if (!pending) showError();
    update();
  });

  update();
  // [기능] PC/Safari/카카오톡 등에서 자동재생을 허용하는 경우 바로 시작됩니다.
  // 차단되는 환경에서는 화면 내 첫 실제 사용자 제스처 또는 음표 버튼이 필요합니다.
  if (MUSIC.autoplay) {
    armGesture();
    startPlayback("auto");
  }
})();
