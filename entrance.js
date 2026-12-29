"use strict";
/* =====================================================================
   OUR LOVE LETTER — V2 화면 전체를 덮는 하트 입장 + 계속 흩날리는 꽃가루
   [사용] PC 애니메이션 공통 설정은 아래 MOTION에서 변경하세요.
   [수정] 하트의 재생 여부/반복/시간: config.js entrance 설정.
   [수정] 하트/꽃가루의 개수, 크기, 색, 속도: 아래 HEARTS / POLLEN.
   17일 버튼의 별도 하트 효과(V2-details.js)는 수정하지 않습니다.
   ===================================================================== */
(() => {
  const settings = window.WEDDING?.entrance || {};
  const oldDoor = document.getElementById("entrance");
  if (oldDoor) oldDoor.hidden = true; // 이전 문 연출은 표시하지 않습니다.
  // [수정] PC(마우스/트랙패드 사용 환경) 애니메이션 공통 설정.
  // false로 바꾸면 PC에서도 운영체제의 동작 줄이기 설정을 따릅니다.
  // 모바일에서는 기존과 같이 운영체제의 동작 줄이기 설정을 존중합니다.
  const MOTION = {
    forceDesktop: true,
    replayWelcomeOnDesktop: true, // false: config.js의 oncePerSession 설정을 PC에도 적용.
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = matchMedia("(any-hover: hover) and (any-pointer: fine)");
  const motion = {
    get desktop() { return desktop.matches; },
    get reduced() { return reduced.matches && !(MOTION.forceDesktop && desktop.matches); },
  };
  function syncMotion() {
    document.documentElement.classList.toggle("force-desktop-motion", MOTION.forceDesktop && desktop.matches);
  }
  function motionChanged() {
    syncMotion();
    window.dispatchEvent(new Event("weddingmotionchange"));
  }
  syncMotion();
  window.WEDDING_MOTION = motion;
  for (const media of [reduced, desktop]) {
    if (media.addEventListener) media.addEventListener("change", motionChanged);
    else media.addListener?.(motionChanged);
  }

  // [수정] 화면을 가득 덮을 정도로 커지는 하트 입장 효과.
  const HEARTS = {
    density: 1.15, // 하트 밀도: 1.0~1.4 추천. 높을수록 촘촘합니다.
    minSize: 1.65, maxSize: 2.5, // 화면의 분할 칸 크기 기준 하트 크기 배율
    extraCount: 14, // 크기가 작은 추가 하트 수
    minOpacity: .94, maxOpacity: 1, // 시작 연출은 거의 불투명하게 표시
    colors: ["#c65c8d", "#e69db8", "#b74679", "#f5ccdc", "#d879a0", "#f0b6cd", "#a93e70"],
    backdrop: "#edb3cb", // 하트 사이 빈틈을 채워 화면 전체를 가리는 배경
    timeScale: 1.4, // config.js의 전체 입장 시간에 곱하는 배율
    minDuration: 2400, maxDuration: 4500, // 전체 입장 시간 제한(ms)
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

  // 동작 감소 여부는 각 효과가 재생될 때 확인합니다.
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
    .wedding-welcome-layer {
      z-index: 850;
      isolation: isolate;
    }
    /* [수정] 하트가 자라면서 배경이 함께 채워지고, 사라질 때 다시 투명해집니다. */
    .wedding-welcome-layer::before {
      content: "";
      position: absolute;
      inset: 0;
      z-index: -1;
      background: var(--welcome-backdrop);
      animation: wedding-welcome-cover var(--welcome-duration) linear both;
      will-change: opacity;
    }
    @keyframes wedding-welcome-cover {
      0%, 15% { opacity: 0; }
      30% { opacity: .45; }
      42%, 61% { opacity: 1; }
      90%, 100% { opacity: 0; }
    }
    .wedding-pollen-layer {
      z-index: 25;
      /* [수정] 넓은 PC에서는 꽃가루가 청첩장 주변에 모여 잘 보이게 합니다.
         입장 하트는 기존처럼 화면 전체를 덮습니다. */
      width: min(100%, var(--page-width, 460px));
      margin-inline: auto;
      transition: opacity .22s ease;
    }
    /* [수정] 글꼴에 의존하지 않는 CSS 하트. 모든 기기에서 같은 모양을 유지합니다. */
    .wedding-welcome-layer .welcome-heart {
      position: absolute;
      top: var(--heart-y);
      left: var(--heart-x);
      width: var(--heart-size);
      height: var(--heart-size);
      color: var(--heart-color);
      opacity: 0;
      transform-origin: center;
      animation: wedding-welcome-heart var(--heart-time) var(--heart-delay)
        cubic-bezier(.2,.67,.32,1) both;
      will-change: transform, opacity;
    }
    .wedding-welcome-layer .welcome-heart::before,
    .wedding-welcome-layer .welcome-heart::after {
      content: "";
      position: absolute;
      top: 0;
      width: 50%;
      height: 80%;
      border-radius: 50% 50% 0 0;
      background: currentColor;
    }
    .wedding-welcome-layer .welcome-heart::before {
      left: 50%;
      transform: rotate(-45deg);
      transform-origin: 0 100%;
    }
    .wedding-welcome-layer .welcome-heart::after {
      left: 0;
      transform: rotate(45deg);
      transform-origin: 100% 100%;
    }
    /* [수정] 커지면서 화면 가득 채우기 → 잠시 유지 → 서로 다른 방향으로 흩어지기. */
    @keyframes wedding-welcome-heart {
      0% {
        opacity: 0;
        transform: translate3d(-50%, -50%, 0) scale(.03) rotate(var(--heart-tilt));
      }
      20% {
        opacity: var(--heart-opacity);
        transform: translate3d(-50%, -50%, 0) scale(.68) rotate(var(--heart-tilt));
      }
      40% {
        opacity: var(--heart-opacity);
        transform: translate3d(-50%, -50%, 0) scale(1.08) rotate(var(--heart-tilt));
      }
      62% {
        opacity: var(--heart-opacity);
        transform: translate3d(-50%, -50%, 0) scale(1) rotate(var(--heart-tilt));
      }
      80% {
        opacity: .72;
        transform: translate3d(calc(-50% + var(--heart-mid-x)), calc(-50% + var(--heart-mid-y)), 0)
          scale(.72) rotate(var(--heart-end-tilt));
      }
      100% {
        opacity: 0;
        transform: translate3d(calc(-50% + var(--heart-dx)), calc(-50% + var(--heart-dy)), 0)
          scale(.12) rotate(var(--heart-end-tilt));
      }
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
      html:not(.force-desktop-motion) .wedding-welcome-layer,
      html:not(.force-desktop-motion) .wedding-pollen-layer { display: none !important; }
    }
  `;
  document.head.append(style);

  let heartLayer = null;
  let pollenLayer = null;
  let heartTimer = null;
  const sessionKey = "wedding-heart-cover-seokhyun-jieun-2027";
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
    pollenLayer?.classList.toggle("is-muted", !!document.hidden || typing || motion.reduced);
  }

  // [기능] 작은 꽃잎을 화면 전체에 넓게 분산하여 스크롤 중에도 자연스럽게 유지.
  // CSS만 계속 움직이며 JS가 매 프레임 실행되거나 요소가 계속 쌓이지 않습니다.
  function startPollen() {
    if (!POLLEN.enabled || pollenLayer || motion.reduced) return;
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
    const total = Math.max(HEARTS.minDuration, Math.min(HEARTS.maxDuration,
      ((Number(settings.holdMs ?? 450) || 0) +
        (Number(settings.durationMs ?? 1450) || 1450)) * HEARTS.timeScale
    ));
    // [기능] 작은 화면/큰 화면 모두에서 같은 밀도로 화면을 덮도록 크기와 개수를 계산.
    const width = window.innerWidth || 390;
    const height = window.innerHeight || 844;
    const cell = Math.max(74, Math.min(184, Math.min(width, height) * .25)) /
      Math.max(.7, Math.min(1.5, HEARTS.density));
    let cols = Math.ceil(width / cell);
    let rows = Math.ceil(height / cell);
    // 너무 큰 화면에서는 요소 수를 제한하고 하트 크기를 더 키웁니다.
    if (cols * rows > 100) {
      const ratio = Math.sqrt(cols * rows / 100);
      cols = Math.max(1, Math.floor(cols / ratio));
      rows = Math.max(1, Math.floor(rows / ratio));
    }
    const tileSize = Math.max(width / cols, height / rows);
    const positions = Array.from({ length: cols * rows }, (_, i) => ({
      x: ((i % cols + random(.28, .72)) / cols) * 100,
      y: ((Math.floor(i / cols) + random(.28, .72)) / rows) * 100,
      size: tileSize * random(HEARTS.minSize, HEARTS.maxSize)
    }));
    // 섞어서 규칙적인 격자무늬 대신 무작위 순서로 등장하게 합니다.
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [positions[i], positions[j]] = [positions[j], positions[i]];
    }
    const extra = Math.max(0, Math.min(28, Math.floor(Number(HEARTS.extraCount) || 0)));
    for (let i = 0; i < extra; i++) {
      positions.push({ x: random(2, 98), y: random(2, 98), size: tileSize * random(.48, 1.25) });
    }
    heartLayer = newLayer("wedding-welcome-layer");
    setVars(heartLayer, {
      "--welcome-duration": total + "ms",
      "--welcome-backdrop": HEARTS.backdrop
    });
    positions.forEach(({x, y, size}, i) => {
      const heart = document.createElement("span");
      heart.className = "welcome-heart";
      const delay = i === 0 ? 0 : random(0, total * .19);
      const duration = total - delay - random(0, total * .065);
      // [수정] 흩어지는 각도, 거리 및 회전은 하트마다 무작위입니다.
      const angle = random(0, Math.PI * 2);
      const distance = random(tileSize * .8, tileSize * 2.3);
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const tilt = random(-32, 32);
      setVars(heart, {
        "--heart-x": x + "%",
        "--heart-y": y + "%",
        "--heart-size": size + "px",
        "--heart-color": pick(HEARTS.colors),
        "--heart-opacity": random(HEARTS.minOpacity, HEARTS.maxOpacity),
        "--heart-delay": delay + "ms",
        "--heart-time": duration + "ms",
        "--heart-tilt": tilt + "deg",
        "--heart-end-tilt": (tilt + random(-85, 85)) + "deg",
        "--heart-mid-x": dx * .36 + "px",
        "--heart-mid-y": dy * .36 + "px",
        "--heart-dx": dx + "px",
        "--heart-dy": dy + "px"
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
  window.addEventListener("weddingmotionchange", () => {
    if (motion.reduced) finishWelcome();
    else startPollen();
    updatePollenState();
  });

  let showWelcome = settings.enabled !== false && !motion.reduced && !location.hash && (window.scrollY || 0) <= 40;
  const once = settings.oncePerSession && !(motion.desktop && MOTION.replayWelcomeOnDesktop);
  try {
    if (once && sessionStorage.getItem(sessionKey)) showWelcome = false;
    if (showWelcome && once) sessionStorage.setItem(sessionKey, "1");
  } catch (_) { /* 저장소 접근이 제한된 경우에도 동작. */ }
  if (showWelcome) startWelcome();
  else startPollen(); // 재방문/새로고침 시에도 꽃가루는 계속 유지.
})();
