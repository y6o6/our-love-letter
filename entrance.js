"use strict";
/* =====================================================================
   OUR LOVE LETTER — V2 반투명 트레이싱지로 실제 메인 직접 열기 + 꽃가루
   [사용] PC 애니메이션 공통 설정은 아래 MOTION에서 변경하세요.
   [수정] 입장 재생 여부/반복: config.js entrance 설정. 시간: 아래 INTRO.
   [수정] 트레이싱지 색/투명도/타이밍: 아래 전용 CSS. 꽃가루: 아래 POLLEN.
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

  // [수정] 텍스트 카드 없이 메인 위에 반투명 종이만 표시합니다.
  const INTRO = {
    durationMs: 2400, // [수정] 봉인이 풀리고 종이가 완전히 열리는 시간(ms). 2000~3000 권장.
  };

  // [수정] 청첩장 페이지를 보는 동안 계속 흩날리는 작은 꽃잎/꽃가루.
  // 계좌 복사, 링크, 갤러리 및 스크롤에 영향이 없고 모바일에서도 가볍게 동작.
  const POLLEN = {
    enabled: true, // false로 바꾸면 꽃가루만 끌 수 있습니다.
    count: 8, // [수정] 차분하게 보이도록 기존 11개에서 8개로 조정.
    minSize: 2, maxSize: 6.5, // 꽃가루 크기(px)
    minOpacity: .12, maxOpacity: .24, // 연하게 떠다니는 느낌
    minDuration: 13, maxDuration: 22, // 화면 위에서 아래까지 이동하는 시간(초)
    minDrift: -65, maxDrift: 65, // 좌우 이동 거리(px)
    colors: ["#cf9386", "#efdcd4", "#a84840", "#e8c6bd", "#f3d7c4"],
    petalRatio: .30 // 꽃잎 형태의 비율. 나머지는 작은 둥근 꽃가루.
  };

  // 동작 감소 여부는 각 효과가 재생될 때 확인합니다.
  const random = (min, max) => min + Math.random() * (max - min);
  const pick = items => items[Math.floor(Math.random() * items.length)];
  const countBetween = (n, max, fallback) => Math.max(1, Math.min(max, Math.floor(Number(n)) || fallback));

  // [수정] 효과 전용 CSS (외부 CSS 파일 수정 불필요).
  const style = document.createElement("style");
  style.textContent = `
    /* [수정] 입장 레이어: 모바일은 화면 가득, PC는 기존 청첩장 폭의 세로 카드. */
    .wedding-letter-intro, .wedding-pollen-layer {
      position: fixed;
      inset: 0;
      overflow: hidden;
      pointer-events: none !important;
      user-select: none;
      -webkit-user-select: none;
    }
    /* [수정] 반투명 종이의 색. 실제 청첩장을 바로 보여 주기 위해 레이어와 스테이지는 투명하게 유지. */
    .wedding-letter-intro {
      z-index: 850;
      --letter-ink: var(--frame-deep, #943e37);
      --letter-tape: #e9d8c7; /* [수정] 중앙 봉인 종이색 */
      --vellum-color: rgba(237, 233, 216, .80); /* [수정] .65로 낮추면 실제 메인이 더 선명하게 비칩니다. */
      --vellum-blur: 3px; /* [수정] 종이를 통해 비치는 실제 사진의 흐림 정도 */
      background: transparent;
      display: grid;
      place-items: center;
    }
    .wedding-letter-intro .letter-stage {
      position: relative;
      width: min(100%, var(--page-width, 460px));
      height: 100%;
      overflow: hidden;
      background: transparent;
      color: var(--letter-ink);
    }
    /* [기능] 트레이싱지 이외의 별도 텍스트/사진/불투명 배경을 만들지 않습니다.
       종이가 움직이면 아래에 이미 렌더링되어 있는 실제 메인 화면이 바로 드러납니다. */
    /* [수정] 위/아래 반투명 창. 글자가 흐리게 비치는 효과는 backdrop-filter.
       지원하지 않는 환경은 반투명 종이 색상으로 자연스럽게 대체됩니다. */
    .letter-vellum {
      position: absolute;
      left: -1px;
      right: -1px;
      height: calc(50% + .5px);
      z-index: 5;
      background: linear-gradient(110deg, #ffffff28, #d8d1ba20 65%, #fff3), var(--vellum-color);
      -webkit-backdrop-filter: blur(var(--vellum-blur));
      backdrop-filter: blur(var(--vellum-blur));
      will-change: transform, clip-path;
      overflow: hidden;
    }
    .letter-vellum::before {
      content: "";
      position: absolute;
      inset: 0;
      background-image: repeating-linear-gradient(92deg, #7f715209 0 1px, transparent 1px 4px);
      opacity: .45;
    }
    .letter-vellum::after {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      height: 35px;
      opacity: .13;
      background: linear-gradient(0deg, #8c7b5d55, #fff4 42%, transparent);
    }
    .letter-vellum.is-top {
      top: 0;
      border-bottom: 1px solid #7b6e5666;
      transform-origin: right top;
      animation: letter-vellum-top var(--letter-total) cubic-bezier(.32,.04,.22,1) both;
    }
    .letter-vellum.is-top::after { bottom: 0; }
    .letter-vellum.is-bottom {
      bottom: 0;
      border-top: 1px solid #fff9;
      transform-origin: left bottom;
      animation: letter-vellum-bottom var(--letter-total) cubic-bezier(.32,.04,.22,1) both;
    }
    .letter-vellum.is-bottom::after { top: 0; transform: rotate(180deg); }
    /* [수정] 중앙의 작은 종이 봉인. 기존 레드 프레임과 어울리는 하트 레터링. */
    .letter-seal {
      z-index: 7;
      position: absolute;
      top: 50%;
      left: 50%;
      width: 106px;
      height: 46px;
      display: grid;
      place-items: center;
      color: var(--letter-ink);
      font: 400 26px/1 Georgia, serif;
      letter-spacing: -.12em;
      padding-right: .12em;
      border: 1px solid #baa78b55;
      border-radius: 1px 2px 2px 1px;
      box-shadow: 1px 5px 12px #594c3855;
      background: linear-gradient(100deg, #fff6, transparent 42%, #a7916f1c), var(--letter-tape);
      transform-origin: 78% 48%;
      animation: letter-seal-release var(--letter-total) cubic-bezier(.22,.62,.3,1) both;
    }
    .letter-seal::before {
      content: "♡♡"; /* [수정] 글자가 아닌 두 개의 작은 하트 장식. 비우려면 "" */
    }
    .letter-seal::after {
      content: "";
      position: absolute;
      inset: 2px;
      border: 1px solid #fff4;
    }
    /* [수정] 전체 시간을 기준으로 한 오프닝 타이밍.
       0~10% 닫힘 / 10~28% 봉인 풀림 / 25~65% 위쪽 종이 열림 /
       48~100% 아래쪽 종이 열림. 이름 카드에서 멈추는 구간 없이 메인으로 이어집니다. */
    @keyframes letter-seal-release {
      0%, 10% { opacity: 1; transform: translate3d(-50%,-50%,0) rotate(-7deg); }
      19% { opacity: 1; transform: translate3d(-38%,-62%,0) rotate(-19deg) skewY(9deg) scaleX(.88); }
      28%, 100% { opacity: 0; transform: translate3d(18%,-160%,0) rotate(-37deg) scale(.75); }
    }
    @keyframes letter-vellum-top {
      0%, 25% { transform: translate3d(0,0,0) rotate(0); clip-path: polygon(0 0,100% 0,100% 100%,0 100%); }
      43% { transform: translate3d(0,-14%,0) rotate(2.5deg); clip-path: polygon(0 0,100% 0,100% 90%,0 100%); }
      65%, 100% { transform: translate3d(0,calc(-120% - 36px),0) rotate(-4deg); clip-path: polygon(0 0,100% 0,100% 100%,0 100%); }
    }
    @keyframes letter-vellum-bottom {
      0%, 48% { transform: translate3d(0,0,0) rotate(0); clip-path: polygon(0 0,100% 0,100% 100%,0 100%); }
      70% { transform: translate3d(0,16%,0) rotate(2.5deg); clip-path: polygon(0 0,100% 12%,100% 100%,0 100%); }
      100% { transform: translate3d(0,calc(120% + 36px),0) rotate(4deg); clip-path: polygon(0 0,100% 0,100% 100%,0 100%); }
    }
    /* [수정] 페이지를 보는 동안 작은 꽃가루. 기존 동작은 그대로 유지합니다. */
    .wedding-pollen-layer {
      z-index: 25;
      /* [수정] 넓은 PC에서는 꽃가루가 청첩장 주변에 모여 잘 보이게 합니다.
         입장 종이는 청첩장 폭으로 열립니다. */
      width: min(100%, var(--page-width, 460px));
      margin-inline: auto;
      transition: opacity .22s ease;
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
      html:not(.force-desktop-motion) .wedding-letter-intro,
      html:not(.force-desktop-motion) .wedding-pollen-layer { display: none !important; }
    }
  `;
  document.head.append(style);

  let introLayer = null;
  let pollenLayer = null;
  let introTimer = null;
  const sessionKey = "wedding-letter-intro-seokhyun-jieun-2027-v3-vellum-direct";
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

  // [기능] 사용자 터치/스크롤/ESC로 바로 건너뛸 수 있습니다.
  // 기존 음악 재생의 첫 사용자 제스처 이벤트도 그대로 전달됩니다.
  function finishWelcome() {
    if (!introLayer) return;
    clearTimeout(introTimer);
    introLayer.remove();
    introLayer = null;
    window.removeEventListener("pointerdown", finishWelcome);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("keydown", onEscape);
    startPollen();
  }
  function onScroll() { if ((window.scrollY || 0) > 40) finishWelcome(); }
  function onEscape(e) { if (e.key === "Escape") finishWelcome(); }
  function make(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content != null) node.textContent = content;
    return node;
  }
  function startWelcome() {
    // [수정] config.js의 entrance.introDurationMs로 시간을 별도 지정할 수 있습니다.
    const total = Math.max(1600, Math.min(6500, Number(settings.introDurationMs ?? INTRO.durationMs) || 2400));
    introLayer = newLayer("wedding-letter-intro");
    introLayer.style.setProperty("--letter-total", total + "ms");
    const stage = make("div", "letter-stage");
    const upper = make("div", "letter-vellum is-top");
    const lower = make("div", "letter-vellum is-bottom");
    const seal = make("div", "letter-seal");
    stage.append(upper, lower, seal);
    introLayer.append(stage);
    document.body.append(introLayer);
    // [기능] 아래 종이가 완전히 열리는 순간 레이어를 제거. 타이머는 브라우저별 이벤트 누락 대비.
    lower.addEventListener("animationend", finishWelcome, { once: true });
    introTimer = setTimeout(finishWelcome, total + 80);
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
