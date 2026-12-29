"use strict";
/* ===================================================================
   OUR LOVE LETTER — 청첩장 배경음악
   [사용] 이 JS 파일과 music/our-love-letter.mp3를 저장소에 업로드하고,
   index.html의 <head>에서 <script defer src="wedding-music.js"></script>
   를 한 줄 추가하세요.
   [수정] 아래 MUSIC 설정에서 음악 파일, 반복, 볼륨을 편집할 수 있습니다.
   [기능] 최초 접속 자동재생 시도, 제한 시 첫 터치/클릭에서 재시도.
   [기능] 페이지가 숨겨지거나 앱/탭을 전환하면 음악을 정지. 수동 정지 상태는 유지.
   =================================================================== */
(() => {
  const MUSIC = {
    src: "music/April_Sunlight.mp3?v=2", // [수정] 사용할 음원 경로
    volume: .4, // [수정] 0~1. iOS는 기기 볼륨을 적용할 수 있습니다.
    loop: true, // [수정] true면 반복 재생
    autoplay: true, // [수정] 접속 시 자동재생 시도 (브라우저가 허용하는 경우)
    firstGesture: true, // [수정] 자동재생 제한 시 첫 터치/클릭에서 재생 시도
    showTapHint: true, // [수정] 자동재생 제한 시 작은 재생 안내 표시
    pauseWhenHidden: true, // [수정] 앱/탭 전환, 잠금, 페이지를 떠날 때 음악 일시정지
    resumeWhenVisible: true, // [수정] 다시 청첩장을 볼 때 이전 재생 의도가 있으면 이어서 재생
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
  let wantsPlayback = !!MUSIC.autoplay;
  let gestureArmed = false;
  let pageSuspended = false;
  let windowInactive = false;

  function isInactive() {
    return MUSIC.pauseWhenHidden && (document.hidden || pageSuspended || windowInactive);
  }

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
    if (isInactive()) return;
    clearTimeout(statusTimer);
    status.textContent = message;
    status.hidden = false;
    if (!persist) statusTimer = setTimeout(() => { status.hidden = true; }, 3800);
  }

  // [기능] 최초 접속 자동재생이 차단되면 실제 사용자 제스처에서 직접 play()를 호출.
  // 음표 버튼을 반드시 누를 필요는 없으나, iOS 등의 정책상 스크롤만으로는 재생이 보장되지 않습니다.
  function armGesture() {
    if (gestureArmed || !wantsPlayback || !MUSIC.firstGesture || isInactive()) return;
    gestureArmed = true;
    document.addEventListener("click", onGesture, true);
    document.addEventListener("touchend", onGesture, {capture: true, passive: true});
    document.addEventListener("pointerup", onGesture, {capture: true, passive: true});
  }

  function disarmGesture() {
    if (!gestureArmed) return;
    gestureArmed = false;
    document.removeEventListener("click", onGesture, true);
    document.removeEventListener("touchend", onGesture, true);
    document.removeEventListener("pointerup", onGesture, true);
  }

  function onGesture(event) {
    // [기능] 음표 버튼 클릭은 전용 핸들러에 맡겨 중복 재생/정지를 방지.
    if (!event.isTrusted || button.contains(event.target) || !wantsPlayback || isInactive()) return;
    if (!audio.paused && !audio.ended) return;
    startPlayback("gesture"); // 사용자 이벤트 안에서 직접 호출
  }

  function showBlocked() {
    armGesture();
    if (MUSIC.showTapHint) {
      announce(MUSIC.firstGesture ? "화면을 한 번 터치하면 음악이 재생돼요. ♫" :
        "음표 버튼을 누르면 음악이 재생돼요. ♫", true);
    }
  }

  function showError() {
    if (!wantsPlayback) return;
    announce("음악을 재생하지 못했어요. 음표 버튼을 다시 누르거나 음원 연결을 확인해 주세요.");
  }

  // [기능] 음악 재생이 성공한 뒤에만 재생 안내를 제거합니다.
  // 앱 전환으로 취소된 이전 비동기 재생 요청은 새로운 상태를 덮어쓰지 못합니다.
  async function startPlayback(source) {
    if (isInactive() || !wantsPlayback) return;
    const id = ++attempt;
    pending = true;
    update();
    try {
      if (audio.error && source !== "auto") audio.load();
      // iOS에서 유효한 제스처를 유지하려면 이 호출 이전에 await를 두지 마세요.
      await audio.play();
      if (id !== attempt) {
        if (isInactive() || !wantsPlayback) audio.pause();
        return;
      }
      if (isInactive() || !wantsPlayback) {
        audio.pause();
        return;
      }
      disarmGesture();
      clearStatus();
    } catch (error) {
      if (id !== attempt || isInactive() || !wantsPlayback) return;
      if (error?.name === "NotAllowedError") showBlocked();
      else if (error?.name !== "AbortError") showError();
    } finally {
      if (id === attempt) { pending = false; update(); }
    }
  }

  function pausePlayback() {
    ++attempt; // 로딩 또는 진행 중인 재생 요청도 함께 취소
    pending = false;
    disarmGesture();
    audio.pause();
    clearStatus();
    update();
  }

  button.addEventListener("click", () => {
    if (!audio.paused && !audio.ended) {
      wantsPlayback = false; // 직접 정지한 상태는 앱을 다시 열어도 유지
      pausePlayback();
      return;
    }
    wantsPlayback = true;
    windowInactive = false; // 보이는 페이지의 실제 사용자 입력
    startPlayback("button");
  });

  function enforceForeground() {
    if (isInactive() || !wantsPlayback) {
      audio.pause();
      update();
      return false;
    }
    return true;
  }

  audio.addEventListener("play", () => {
    if (enforceForeground()) update();
  });
  audio.addEventListener("playing", () => {
    if (!enforceForeground()) return;
    disarmGesture();
    clearStatus();
    update();
  });
  audio.addEventListener("pause", update);
  audio.addEventListener("ended", () => {
    if (!MUSIC.loop) wantsPlayback = false;
    update();
  });
  audio.addEventListener("error", () => {
    if (!pending && !isInactive()) showError();
    update();
  });

  // [기능] 모바일 앱 전환, 화면 잠금, 탭 전환, 페이지 이탈 시 즉시 pause().
  // 브라우저가 이벤트를 전달할 수 있는 범위 안에서 백그라운드 재생을 방지합니다.
  function suspendForBackground() {
    if (!MUSIC.pauseWhenHidden) return;
    if (!MUSIC.resumeWhenVisible) wantsPlayback = false;
    pausePlayback();
  }
  function resumeIfForeground() {
    if (isInactive() || !MUSIC.resumeWhenVisible || !wantsPlayback || pending ||
        (!audio.paused && !audio.ended)) return;
    armGesture();
    startPlayback("resume");
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) suspendForBackground();
    else {
      // 모바일에서는 앱 전환 후 focus가 별도로 오지 않을 수도 있습니다.
      windowInactive = false;
      resumeIfForeground();
    }
  });
  window.addEventListener("pagehide", () => {
    pageSuspended = true;
    suspendForBackground();
  });
  window.addEventListener("pageshow", () => {
    pageSuspended = false;
    windowInactive = false;
    resumeIfForeground();
  });
  // [기능] Safari/인앱 브라우저가 visibilitychange보다 먼저 blur를 보내는 경우에도 정지.
  window.addEventListener("blur", () => {
    windowInactive = true;
    suspendForBackground();
  });
  window.addEventListener("focus", () => {
    windowInactive = false;
    resumeIfForeground();
  });
  document.addEventListener("freeze", () => {
    pageSuspended = true;
    suspendForBackground();
  });
  document.addEventListener("resume", () => {
    pageSuspended = false;
    windowInactive = false;
    resumeIfForeground();
  });

  update();
  // [기능] 자동재생을 허용하는 브라우저는 접속 즉시 시작.
  // Safari/카카오톡 등에서 소리 있는 자동재생을 금지하면 실제 터치가 필요합니다.
  if (MUSIC.autoplay && !isInactive()) {
    armGesture();
    startPlayback("auto");
  }
})();
