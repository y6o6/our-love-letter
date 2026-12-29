"use strict";
/* =====================================================================
   OUR LOVE LETTER — V2 차분한 레드 페이퍼 입장 + 계속 흩날리는 꽃가루
   [사용] PC 애니메이션 공통 설정은 아래 MOTION에서 변경하세요.
   [수정] 입장 재생 여부/반복: config.js entrance 설정. 시간/문구: 아래 INTRO.
   [수정] 종이 색/텍스처: 아래 전용 CSS. 꽃가루: 아래 POLLEN.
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

  // [수정] 입장 카드 — 네 방향 종이가 열리고 이름이 나타난 뒤 청첩장으로 전환.
  const INTRO = {
    durationMs: 3200,             // [수정] 전체 재생 시간(ms). 권장 2600~4000.
    title: "Our Love Letter",      // [수정] 카드 작은 상단 문구
    nameFallback: ["Seokhyun", "Jieun"], // config.js 이름이 없을 때만 사용
    dateFallback: "2027.04.17",   // config.js 날짜가 없을 때만 사용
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
    .wedding-letter-intro {
      z-index: 850;
      isolation: isolate;
      --letter-dark: #642923; /* [수정] 붉은 종이의 가장 진한 음영 */
      --letter-red: var(--frame-deep, #943e37); /* 갤러리 프레임 컬러 테마와 자동 연결 */
      --letter-light: #b66455;
      --letter-cream: #fff5df;
      background: #2d2422;
      display: grid;
      place-items: center;
      animation: letter-intro-exit var(--letter-total) linear both;
    }
    .wedding-letter-intro .letter-stage {
      position: relative;
      width: min(100%, var(--page-width, 460px));
      height: 100%;
      overflow: hidden;
      isolation: isolate;
      background: radial-gradient(ellipse at 48% 37%, var(--letter-red), var(--letter-dark) 85%);
      box-shadow: 0 0 45px #0004;
    }
    /* 종이 결: 큰 이미지 없이 미세한 질감만 표현. */
    .letter-stage::before {
      content: "";
      position: absolute;
      inset: 0;
      z-index: 1;
      background-image: radial-gradient(#fff3 .45px, transparent .75px),
                        radial-gradient(#24130f33 .4px, transparent .7px);
      background-position: 0 0, 2px 2px;
      background-size: 4px 4px;
      opacity: .25;
      pointer-events: none;
    }
    /* [수정] 안쪽 축하 카드의 테두리 — 손그림 갤러리와 어울리는 단순한 곡선 장식. */
    .letter-card-border {
      position: absolute;
      z-index: 2;
      inset: max(18px, env(safe-area-inset-top)) 18px max(18px, env(safe-area-inset-bottom));
      border: 1px solid #e6b8a959;
      border-radius: 22px 22px 22px 22px / 28px 28px 28px 28px;
      box-shadow: inset 0 0 0 4px #541c1938, inset 0 0 0 5px #e6b8a92e;
      opacity: 0;
      animation: letter-card-reveal var(--letter-total) ease both;
    }
    .letter-card-border::before,
    .letter-card-border::after {
      content: "❦";
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
      color: #ecc7b292;
      font: 24px/1 Georgia, serif;
      background: var(--letter-red);
      padding: 0 12px;
    }
    .letter-card-border::before { top: -12px; }
    .letter-card-border::after { bottom: -12px; transform: translateX(-50%) rotate(180deg); }
    /* [수정] 이름과 날짜의 서체/크기. 기존 웹폰트를 사용하고 없으면 명조. */
    .letter-center {
      position: absolute;
      inset: 0;
      z-index: 3;
      padding: 45px 30px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      color: var(--letter-cream);
      opacity: 0;
      animation: letter-card-reveal var(--letter-total) cubic-bezier(.2,.6,.3,1) both;
    }
    .letter-center .letter-kicker {
      margin: 0 0 21px;
      font: 400 10px/1.5 var(--zine-mono, "Courier New", monospace);
      letter-spacing: .28em;
      text-transform: uppercase;
    }
    .letter-center .letter-names {
      max-width: 100%;
      margin: 0;
      font: 400 clamp(47px, 12vw, 63px)/1.14 var(--script, "Great Vibes", "Georgia", serif);
      letter-spacing: -.025em;
      font-style: italic;
      text-shadow: 0 2px 12px #34140f35;
      overflow-wrap: anywhere;
    }
    .letter-center .letter-names span { display: block; }
    .letter-center .letter-amp {
      font: 400 clamp(29px, 8vw, 38px)/1.12 var(--script, "Georgia", serif);
      margin: 1px 0 2px;
    }
    .letter-center .letter-divider {
      width: 42px; height: 1px; background: #f0ccbca6; margin: 22px 0 16px;
    }
    .letter-center .letter-date {
      margin: 0;
      font: 400 13px/1.5 var(--zine-mono, "Courier New", monospace);
      letter-spacing: .14em;
    }
    /* [수정] 네 방향에서 열리는 붉은 종이 플랩. 레퍼런스의 분위기를 참고해
       별도의 단순한 곡선과 음각 테두리를 만든 독립 디자인입니다.
       각 플랩은 한 번만 이동하며 새로운 요소가 계속 생성되지 않습니다. */
    .letter-flap {
      position: absolute;
      z-index: 4;
      background: linear-gradient(148deg, #ffffff14, transparent 43%, #37120f35),
                  radial-gradient(#15080616 .55px, transparent .85px),
                  var(--letter-red);
      background-size: auto, 4px 4px, auto;
      box-shadow: inset 0 0 14px #2d0f0c4a, inset 0 0 0 1px #e0ad9960, 0 8px 18px #3a120f70;
      will-change: transform;
    }
    .letter-flap::before {
      content: "";
      position: absolute;
      inset: 12px;
      border: 1px solid #f0b4a33d;
      border-radius: inherit;
      box-shadow: 0 1px 1px #30110c77, inset 0 1px 1px #edb5a130;
    }
    .letter-flap::after {
      content: "❦";
      position: absolute;
      color: #a95348;
      font: 62px/1 Georgia, serif;
      text-shadow: 1px 2px 1px #4e231f8c, -1px -1px 1px #e99c8055;
      pointer-events: none;
    }
    .letter-flap.is-top {
      inset: -6px -7px auto;
      height: 53%;
      border-radius: 0 0 48% 48% / 0 0 39% 39%;
      transform-origin: center top;
      animation: letter-flap-top var(--letter-total) cubic-bezier(.22,.72,.24,1) both;
      z-index: 6;
    }
    .letter-flap.is-top::after { left: 50%; bottom: 33px; transform: translateX(-50%) rotate(180deg); }
    .letter-flap.is-bottom {
      inset: auto -7px -6px;
      height: 53%;
      border-radius: 48% 48% 0 0 / 39% 39% 0 0;
      transform-origin: center bottom;
      animation: letter-flap-bottom var(--letter-total) cubic-bezier(.22,.72,.24,1) both;
      z-index: 6;
    }
    .letter-flap.is-bottom::after { left: 50%; top: 33px; transform: translateX(-50%); }
    .letter-flap.is-left,
    .letter-flap.is-right {
      top: -4%;
      height: 108%;
      width: 55%;
      z-index: 5;
      background-color: var(--letter-dark);
    }
    .letter-flap.is-left {
      left: -4%;
      border-radius: 0 78% 78% 0 / 0 48% 48% 0;
      animation: letter-flap-left var(--letter-total) cubic-bezier(.22,.72,.24,1) both;
    }
    .letter-flap.is-right {
      right: -4%;
      border-radius: 78% 0 0 78% / 48% 0 0 48%;
      animation: letter-flap-right var(--letter-total) cubic-bezier(.22,.72,.24,1) both;
    }
    .letter-flap.is-left::after { right: 23px; top: 50%; transform: translateY(-50%) rotate(90deg); font-size: 44px; }
    .letter-flap.is-right::after { left: 23px; top: 50%; transform: translateY(-50%) rotate(-90deg); font-size: 44px; }
    /* [수정] 0~15% 닫힌 종이, 15~51% 열림, 51~78% 이름 유지, 마지막에 페이드아웃. */
    @keyframes letter-flap-top {
      0%, 15% { transform: translate3d(0,0,0); }
      51%, 100% { transform: translate3d(0,-108%,0); }
    }
    @keyframes letter-flap-bottom {
      0%, 15% { transform: translate3d(0,0,0); }
      51%, 100% { transform: translate3d(0,108%,0); }
    }
    @keyframes letter-flap-left {
      0%, 18% { transform: translate3d(0,0,0); }
      51%, 100% { transform: translate3d(-108%,0,0); }
    }
    @keyframes letter-flap-right {
      0%, 18% { transform: translate3d(0,0,0); }
      51%, 100% { transform: translate3d(108%,0,0); }
    }
    @keyframes letter-card-reveal {
      0%, 20% { opacity: 0; }
      50%, 100% { opacity: 1; }
    }
    @keyframes letter-intro-exit {
      0%, 78% { opacity: 1; }
      100% { opacity: 0; }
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
  const sessionKey = "wedding-letter-intro-seokhyun-jieun-2027-v1";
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
    const total = Math.max(1600, Math.min(6500, Number(settings.introDurationMs ?? INTRO.durationMs) || 3200));
    const wedding = window.WEDDING || {};
    const groom = wedding.groom?.en || INTRO.nameFallback[0];
    const bride = wedding.bride?.en || INTRO.nameFallback[1];
    const rawDate = wedding.event?.date;
    const date = typeof rawDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? rawDate.replace(/-/g, ".") : INTRO.dateFallback;
    introLayer = newLayer("wedding-letter-intro");
    introLayer.style.setProperty("--letter-total", total + "ms");
    const stage = make("div", "letter-stage");
    const border = make("div", "letter-card-border");
    const center = make("div", "letter-center");
    const names = make("div", "letter-names");
    names.append(make("span", "", groom), make("span", "letter-amp", "&"), make("span", "", bride));
    center.append(
      make("p", "letter-kicker", INTRO.title),
      names,
      make("div", "letter-divider"),
      make("p", "letter-date", date)
    );
    stage.append(border, center);
    for (const direction of ["left", "right", "top", "bottom"]) {
      stage.append(make("div", "letter-flap is-" + direction));
    }
    introLayer.append(stage);
    document.body.append(introLayer);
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
