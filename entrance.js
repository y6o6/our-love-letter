"use strict";
/* =====================================================================
   OUR LOVE LETTER — V2 화면 전체 하트 입장 + 계속 흩날리는 꽃가루
   [사용] 기존 entrance.js만 이 파일로 교체하세요. HTML / CSS 변경 불필요.
   [수정] 하트의 재생 여부/반복/시간: config.js entrance 설정.
   [수정] 하트/꽃가루의 개수, 크기, 색, 속도: 아래 HEARTS / POLLEN.
   17일 버튼의 별도 하트 효과(V2-details.js)는 수정하지 않습니다.
   ===================================================================== */
(() => {
  const settings = window.WEDDING?.entrance || {};
  const oldDoor = document.getElementById("entrance");
  if (oldDoor) oldDoor.hidden = true; // 이전 문 연출은 표시하지 않습니다.
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  // [수정] 처음 접속할 때 화면 전체에서 나타났다 사라지는 하트.
  const HEARTS = {
    count: 24, // 화면 전체에 분산되는 하트 수
    minSize: 16, maxSize: 65, // 하트 크기(px)
    minOpacity: .35, maxOpacity: .76, // 0~1, 높을수록 진함
    colors: ["#cf7d9f", "#e9b6c9", "#ab527c", "#f2c8d8", "#d990ad"],
    outlineRatio: .25, // 윤곽 하트(♡) 비율, 나머지는 채운 하트(♥)
    minDrift: -17, maxDrift: 17, // 나타나며 살짝 옆으로 움직이는 범위
  };

  // [수정] 청첩장 페이지를 보는 동안 계속 흩날리는 작은 꽃잎/꽃가루.
  // 계좌 복사, 링크, 갤러리 및 스크롤에 영향이 없고 모바일에서도 가볍게 동작.
  const POLLEN = {
    enabled: true, // false로 바꾸면 꽃가루만 끌 수 있습니다.
    count: 11, // 너무 많이 설정하면 읽기 불편할 수 있습니다(권장 8~14).
    minSize: 2, maxSize: 6.5, // 꽃가루 크기(px)
    minOpacity: .14, maxOpacity: .32, // 연하게 떠다니는 느낌
    minDuration: 13, maxDuration: 22, // 화면 위에서 아래까지 이동하는 시간(초)
    minDrift: -65, maxDrift: 65, // 좌우 이동 거리(px)
    colors: ["#d68eac", "#efb8cd", "#c98ca5", "#e8c6bd", "#f3d7c4"],
    petalRatio: .30 // 꽃잎 형태의 비율. 나머지는 작은 둥근 꽃가루.
  };

  if (reduced.matches) return; // OS의 동작 감소 설정 준수.
  const random = (min, max) => min + Math.random() * (max - min);
  const pick = items => items[Math.floor(Math.random() * items.length)];
  const countBetween = (n, max, fallback) => Math.max(1, Math.min(max, Math.floor(Number(n)) || fallback));

  // [수정] 효과 전용 CSS (외부 CSS 파일 수정 불필요).
  const style = document.createElement("style");
  style.textContent = `
    .wedding-welcome-layer, .wedding-pollen-layer {
      position: fixed;
      inset: 0;
      overflow: hidden;
      pointer-events: none !important;
      user-select: none;
      -webkit-user-select: none;
    }
    .wedding-welcome-layer { z-index: 850; }
    .wedding-pollen-layer {
      z-index: 25;
      transition: opacity .22s ease;
    }
    .wedding-welcome-layer .welcome-heart {
      position: absolute;
      top: var(--heart-y);
      left: var(--heart-x);
      font: 400 var(--heart-size)/1 Arial, sans-serif;
      color: var(--heart-color);
      opacity: 0;
      transform-origin: center;
      animation: wedding-welcome-heart var(--heart-time) var(--heart-delay)
        cubic-bezier(.22,.65,.35,1) both;
      will-change: transform, opacity;
    }
    @keyframes wedding-welcome-heart {
      0% { opacity: 0; transform: translate3d(-50%, -50%, 0) scale(.25) rotate(var(--heart-tilt)); }
      27% { opacity: var(--heart-opacity); transform: translate3d(-50%, -54%, 0) scale(1.05) rotate(var(--heart-tilt)); }
      61% { opacity: calc(var(--heart-opacity) * .9); transform: translate3d(-50%, -64%, 0) scale(1) rotate(var(--heart-tilt)); }
      100% { opacity: 0; transform: translate3d(calc(-50% + var(--heart-drift)), calc(-50% - 22px), 0) scale(.8) rotate(var(--heart-tilt)); }
    }
    .wedding-pollen-layer .wedding-pollen {
      position: absolute;
      top: -35px;
      left: var(--pollen-x);
      width: var(--pollen-size);
      height: var(--pollen-size);
      background: var(--pollen-color);
      border-radius: 50%;
      opacity: 0;
      animation: wedding-pollen-drift var(--pollen-time) var(--pollen-delay) linear infinite;
      will-change: transform, opacity;
    }
    .wedding-pollen-layer .wedding-pollen.is-petal {
      width: calc(var(--pollen-size) * .72);
      height: calc(var(--pollen-size) * 1.25);
      border-radius: 70% 30% 65% 35%;
    }
    @keyframes wedding-pollen-drift {
      0% { opacity: 0; transform: translate3d(0,0,0) rotate(0deg); }
      12% { opacity: var(--pollen-opacity); }
      40% { opacity: var(--pollen-opacity); transform: translate3d(var(--pollen-dx1), 43vh, 0) rotate(105deg); }
      75% { opacity: calc(var(--pollen-opacity) * .85); transform: translate3d(var(--pollen-dx2), 78vh, 0) rotate(235deg); }
      93% { opacity: var(--pollen-opacity); }
      100% { opacity: 0; transform: translate3d(var(--pollen-dx3), calc(100vh + 65px), 0) rotate(330deg); }
    }
    /* [기능] 방명록 입력 및 사진 확대 중에는 꽃가루가 보이지 않으며 멈춥니다. */
    .wedding-pollen-layer.is-muted, body.lightbox-open .wedding-pollen-layer {
      opacity: 0;
    }
    .wedding-pollen-layer.is-muted .wedding-pollen,
    body.lightbox-open .wedding-pollen-layer .wedding-pollen {
      animation-play-state: paused;
    }
    @media (prefers-reduced-motion: reduce) {
      .wedding-welcome-layer, .wedding-pollen-layer { display: none !important; }
    }
  `;
  document.head.append(style);

  let heartLayer = null;
  let pollenLayer = null;
  let heartTimer = null;
  const sessionKey = "wedding-heart-welcome-seokhyun-jieun-2027";
  const inputSelector = "textarea, input:not([type=button]):not([type=submit]):not([type=checkbox]):not([type=radio]), [contenteditable=true]";

  function newLayer(className) {
    const layer = document.createElement("div");
    layer.className = className;
    layer.setAttribute("aria-hidden", "true");
    return layer;
  }
  function setVars(element, values) {
    for (const [name, value] of Object.entries(values)) element.style.setProperty(name, value);
  }
  function updatePollenState() {
    const active = document.activeElement;
    const typing = !!active?.matches?.(inputSelector);
    pollenLayer?.classList.toggle("is-muted", !!document.hidden || typing || reduced.matches);
  }

  // [기능] 작은 꽃잎을 화면 전체에 넓게 분산하여 스크롤 중에도 자연스럽게 유지.
  // CSS만 계속 움직이며 JS가 매 프레임 실행되거나 요소가 계속 쌓이지 않습니다.
  function startPollen() {
    if (!POLLEN.enabled || pollenLayer || reduced.matches) return;
    pollenLayer = newLayer("wedding-pollen-layer");
    const n = countBetween(POLLEN.count, 28, 11);
    for (let i = 0; i < n; i++) {
      const particle = document.createElement("span");
      particle.className = "wedding-pollen";
      if (Math.random() < POLLEN.petalRatio) particle.classList.add("is-petal");
      const seconds = random(POLLEN.minDuration, POLLEN.maxDuration);
      // 랜덤 시작 시점으로 화면 위/중간/아래에 이미 몇 개의 작은 입자가 떠 있는 듯 연출.
      setVars(particle, {
        "--pollen-x": ((i + random(.15, .85)) / n * 100) + "%",
        "--pollen-size": random(POLLEN.minSize, POLLEN.maxSize) + "px",
        "--pollen-color": pick(POLLEN.colors),
        "--pollen-opacity": random(POLLEN.minOpacity, POLLEN.maxOpacity),
        "--pollen-time": seconds + "s",
        "--pollen-delay": (-seconds * (i + random(0, 1)) / n) + "s",
        "--pollen-dx1": random(POLLEN.minDrift * .45, POLLEN.maxDrift * .45) + "px",
        "--pollen-dx2": random(POLLEN.minDrift, POLLEN.maxDrift) + "px",
        "--pollen-dx3": random(POLLEN.minDrift, POLLEN.maxDrift) + "px"
      });
      pollenLayer.append(particle);
    }
    document.body.append(pollenLayer);
    updatePollenState();
  }

  // [기능] 첫 접속 시의 하트는 별도의 전체 화면 레이어에서만 재생.
  // 클릭/스크롤/ESC로 건너뛸 수 있으며 다른 동작을 방해하지 않습니다.
  function finishWelcome() {
    if (!heartLayer) return;
    clearTimeout(heartTimer);
    heartLayer.remove();
    heartLayer = null;
    window.removeEventListener("pointerdown", finishWelcome);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("keydown", onEscape);
    startPollen();
  }
  function onScroll() { if ((window.scrollY || 0) > 40) finishWelcome(); }
  function onEscape(e) { if (e.key === "Escape") finishWelcome(); }
  function startWelcome() {
    const total = Math.max(1100, Math.min(3500,
      (Number(settings.holdMs ?? 450) || 0) + (Number(settings.durationMs ?? 1450) || 1450)
    ));
    const n = countBetween(HEARTS.count, 48, 24);
    const cols = (window.innerWidth || 390) > (window.innerHeight || 844) ? 6 : 4;
    const rows = Math.ceil(n / cols);
    // 각 영역을 조금씩 랜덤 배치해 중앙에 몰리지 않고 화면 전역에서 등장.
    const positions = Array.from({ length: n }, (_, i) => ({
      x: 5 + ((i % cols + random(.08,.92)) / cols) * 90,
      y: 5 + ((Math.floor(i / cols) + random(.08,.92)) / rows) * 90,
    }));
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }
    heartLayer = newLayer("wedding-welcome-layer");
    positions.forEach(({x,y}, i) => {
      const heart = document.createElement("span");
      heart.className = "welcome-heart";
      heart.textContent = Math.random() < HEARTS.outlineRatio ? "♡" : "♥";
      const delay = i === 0 ? 0 : random(0, total * .40);
      const duration = Math.min(total - delay, random(total * .52, total * .81));
      setVars(heart, {
        "--heart-x": x + "%",
        "--heart-y": y + "%",
        "--heart-size": random(HEARTS.minSize, HEARTS.maxSize) + "px",
        "--heart-color": pick(HEARTS.colors),
        "--heart-opacity": random(HEARTS.minOpacity, HEARTS.maxOpacity),
        "--heart-delay": delay + "ms",
        "--heart-time": duration + "ms",
        "--heart-tilt": random(-20, 20) + "deg",
        "--heart-drift": random(HEARTS.minDrift, HEARTS.maxDrift) + "px"
      });
      heartLayer.append(heart);
    });
    document.body.append(heartLayer);
    heartTimer = setTimeout(finishWelcome, total + 100);
    window.addEventListener("pointerdown", finishWelcome, { passive: true, once: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("keydown", onEscape);
  }

  // [기능] 백그라운드/입력 모드 등에서 꽃가루를 쉬게 하여 배터리와 가독성 보호.
  document.addEventListener("focusin", updatePollenState);
  document.addEventListener("focusout", () => requestAnimationFrame(updatePollenState));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) finishWelcome();
    updatePollenState();
  });
  reduced.addEventListener?.("change", event => {
    if (event.matches) finishWelcome();
    else startPollen();
    updatePollenState();
  });

  let showWelcome = settings.enabled !== false && !location.hash && (window.scrollY || 0) <= 40;
  try {
    if (settings.oncePerSession && sessionStorage.getItem(sessionKey)) showWelcome = false;
    if (showWelcome && settings.oncePerSession) sessionStorage.setItem(sessionKey, "1");
  } catch (_) { /* 저장소 접근이 제한된 경우에도 동작. */ }
  if (showWelcome) startWelcome();
  else startPollen(); // 재방문/새로고침 시에도 꽃가루는 계속 유지.
})();
