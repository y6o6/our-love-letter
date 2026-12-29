"use strict";
/* =====================================================================
   OUR LOVE LETTER — V2 종이 봉인 벗기기 · 대각선 접힘 + 꽃가루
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
    durationMs: 4200, // [수정] 종이 봉인부터 메인이 완전히 열리는 시간(ms). 3500~5000 권장.
    // [수정] 길이를 0~1 사이 비율로 지정합니다. 위쪽을 먼저, 아래쪽을 나중에 엽니다.
    topStart: .245, topEnd: .53,
    bottomStart: .56, bottomEnd: 1,
    foldWidth: .105, // [수정] 접히는 종이 뒷면의 최대 폭 (종이 높이 대비 비율).
    cornerLag: .23, // [수정] 좌우 모서리가 열리는 시차. 클수록 대각선으로 열립니다.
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
    /* [수정] 실제 메인 화면 위에 반투명 트레이싱지만 얹습니다. */
    .wedding-letter-intro {
      z-index: 850;
      --letter-ink: var(--frame-deep, #943e37);
      --letter-tape: #f2e8da; /* [수정] 봉인 스티커 색 */
      --vellum-color: rgba(239, 235, 221, .83); /* [수정] 종이 투명도 */
      --vellum-blur: 3px; /* [수정] 종이 뒤 메인이 비치는 정도 */
      --fold-light: #f7f1e5;
      --fold-mid: #ddd4c0;
      --fold-shadow: #66574280;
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
    /* [기능] 실제 사진을 가리던 면과 접혀 반사된 뒷면, 접힘 그림자를 별도로 움직입니다.
       종이의 바깥쪽 상/하단은 고정되고 대각선 접힘선만 진행합니다. */
    .letter-vellum {
      position: absolute;
      left: 0;
      right: 0;
      height: 50%;
      overflow: hidden;
      z-index: 5;
    }
    .letter-vellum.is-top { top: 0; }
    .letter-vellum.is-bottom { bottom: 0; }
    .letter-sheet-front {
      position: absolute;
      inset: 0;
      background: linear-gradient(112deg, #ffffff32, #d8d1ba19 65%, #fff3), var(--vellum-color);
      -webkit-backdrop-filter: blur(var(--vellum-blur));
      backdrop-filter: blur(var(--vellum-blur));
      clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%);
      -webkit-clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%);
      will-change: clip-path;
    }
    .letter-sheet-front::before {
      content: "";
      position: absolute;
      inset: 0;
      background: repeating-linear-gradient(92deg, #7f715209 0 1px, transparent 1px 4px);
      opacity: .45;
    }
    .is-top .letter-sheet-front { box-shadow: inset 0 -1px #867c6399; }
    .is-bottom .letter-sheet-front { box-shadow: inset 0 1px #fff9; }
    /* [수정] 접히는 종이 뒷면과 접힌 끝의 그림자 색상. 접힘 방향과 길이는 JS에서 계산. */
    .letter-fold, .letter-fold-shadow {
      position: absolute;
      top: 0;
      left: 0;
      width: 0;
      height: 0;
      transform-origin: 0 0;
      visibility: hidden;
      will-change: transform;
      pointer-events: none;
    }
    .letter-fold {
      background: linear-gradient(to bottom, #faf5e500 0%, var(--fold-light) 14%,
        #f9f3e9 52%, var(--fold-mid) 89%, #f8f3e9 100%);
      box-shadow: 0 -1px 4px #72634942;
      opacity: .93;
    }
    .letter-fold-shadow {
      background: linear-gradient(to bottom, var(--fold-shadow), #7763452a 36%, transparent 100%);
      opacity: .55;
    }
    .is-bottom .letter-fold {
      background: linear-gradient(to top, #faf5e500 0%, var(--fold-light) 14%,
        #f9f3e9 52%, var(--fold-mid) 89%, #f8f3e9 100%);
      box-shadow: 0 1px 4px #72634942;
    }
    .is-bottom .letter-fold-shadow {
      background: linear-gradient(to top, var(--fold-shadow), #7763452a 36%, transparent 100%);
    }
    /* [수정] 중앙 스티커: 앞뒷면을 따로 그려 실제 종이 봉인이 벗겨지는 느낌을 냅니다.
       스티커만 있고 별도의 인트로 문구는 표시하지 않습니다. */
    .letter-seal {
      z-index: 7;
      position: absolute;
      top: 50%;
      left: 50%;
      width: clamp(78px, 24vw, 106px);
      height: 42px;
      transform-style: preserve-3d;
      -webkit-transform-style: preserve-3d;
      transform-origin: 89% 48%;
      animation: letter-seal-release var(--letter-total) linear both;
    }
    .letter-seal::before, .letter-seal::after {
      position: absolute;
      inset: 0;
      display: grid;
      place-items: center;
      border: 1px solid #bba78b55;
      border-radius: 1px 2px 2px 1px;
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
    }
    .letter-seal::before {
      content: "♡♡"; /* [수정] 작은 하트 장식. 없애려면 "" */
      color: var(--letter-ink);
      font: 400 22px/1 Georgia, serif;
      letter-spacing: -.10em;
      box-shadow: 1px 3px 10px #594c3855;
      background: linear-gradient(106deg,#fff8,transparent 60%,#ad997326), var(--letter-tape);
    }
    .letter-seal::after {
      content: "";
      transform: rotateY(180deg);
      background: linear-gradient(115deg, #daccb8, #f8f1e3 40%, #e3d7c3);
      box-shadow: -1px 4px 8px #594c3842;
    }
    @keyframes letter-seal-release {
      0%, 9% { opacity: 1; transform: translate3d(-50%,-50%,0) perspective(500px) rotate(-7deg) rotateY(0deg); }
      15% { opacity: 1; transform: translate3d(-50%,-50%,0) perspective(500px) rotate(-13deg) rotateY(-70deg); }
      20% { opacity: 1; transform: translate3d(-35%,-55%,0) perspective(500px) rotate(-15deg) rotateY(-164deg); }
      23% { opacity: .9; transform: translate3d(18%,-68%,0) perspective(500px) rotate(-22deg) rotateY(-172deg); }
      26%, 100% { opacity: 0; transform: translate3d(105%,-100%,0) perspective(500px) rotate(-25deg) rotateY(-178deg); }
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
  let introFrame = null;
  const sessionKey = "wedding-letter-intro-seokhyun-jieun-2027-v4-paperfold";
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
    if (introFrame !== null) cancelAnimationFrame(introFrame);
    introFrame = null;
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
  // [기능] 양 끝의 움직임에 시차를 두어 종이가 실제로 대각선으로 접히는 듯 보입니다.
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const ease = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
  function createSheet(side) {
    const panel = make("div", "letter-vellum is-" + side);
    const front = make("div", "letter-sheet-front");
    const shadow = make("div", "letter-fold-shadow");
    const fold = make("div", "letter-fold");
    panel.append(shadow, front, fold);
    return { panel, front, shadow, fold };
  }
  // [기능] 접힘선의 기울기에서 반투명 종이 면, 뒷면 및 바닥 그림자를 함께 계산합니다.
  // 실제 화면마다 너비와 높이가 다르므로 픽셀 치수를 매번 기기에 맞춰 적용합니다.
  function paintFold(sheet, progress, top, width, height) {
    const p = clamp01(progress);
    if (p <= 0) return;
    if (p >= 1) { sheet.panel.style.visibility = "hidden"; return; }
    const lag = Math.min(.45, Math.max(0, INTRO.cornerLag));
    const lead = ease(p / (1 - lag));
    const follow = ease((p - lag) / (1 - lag));
    // 위쪽: 오른쪽 모서리부터 위로. 아래쪽: 왼쪽 모서리부터 아래로.
    const left = height * (top ? 1 - follow : lead);
    const right = height * (top ? 1 - lead : follow);
    const clip = top
      ? `polygon(0 0, 100% 0, 100% ${right}px, 0 ${left}px)`
      : `polygon(0 ${left}px, 100% ${right}px, 100% 100%, 0 100%)`;
    sheet.front.style.clipPath = clip;
    sheet.front.style.webkitClipPath = clip;

    // 접힘선과 나란히 자연스러운 곡면/뒷면과 좁은 그림자를 표시합니다.
    const angle = Math.atan2(right - left, width);
    const length = Math.hypot(width, right - left);
    const sweep = Math.pow(Math.sin(Math.PI * p), .72);
    const band = Math.min(66, height * INTRO.foldWidth) * sweep;
    const shadow = Math.min(18, band * .31);
    const pad = Math.max(24, band * 2);
    const startX = -pad * Math.cos(angle);
    const startY = left - pad * Math.sin(angle);
    const axis = `translate3d(${startX}px,${startY}px,0) rotate(${angle}rad)`;
    function strip(node, thickness, offset) {
      node.style.visibility = thickness > .4 ? "visible" : "hidden";
      node.style.width = (length + 2 * pad) + "px";
      node.style.height = thickness + "px";
      node.style.transform = axis + ` translateY(${offset}px)`;
    }
    strip(sheet.fold, band, top ? -band : 0);
    strip(sheet.shadow, shadow, top ? 0 : -shadow);
  }
  function startWelcome() {
    // [수정] config.js의 entrance.introDurationMs가 있으면 그 시간이 우선 적용됩니다.
    const total = Math.max(1800, Math.min(8000, Number(settings.introDurationMs ?? INTRO.durationMs) || INTRO.durationMs));
    introLayer = newLayer("wedding-letter-intro");
    introLayer.style.setProperty("--letter-total", total + "ms");
    const stage = make("div", "letter-stage");
    const upper = createSheet("top");
    const lower = createSheet("bottom");
    const seal = make("div", "letter-seal");
    stage.append(upper.panel, lower.panel, seal);
    introLayer.append(stage);
    document.body.append(introLayer);

    // [기능] 렌더링은 인트로 중에만 실행합니다. 끝나면 즉시 실제 화면만 남습니다.
    // Safari 등 저사양 모바일의 부담을 줄이기 위해 초당 최대 약 40회 갱신합니다.
    const useClip = !window.CSS?.supports ||
      CSS.supports("clip-path", "polygon(0 0,100% 0,100% 100%)") ||
      CSS.supports("-webkit-clip-path", "polygon(0 0,100% 0,100% 100%)");
    const started = performance.now();
    let lastFrame = -Infinity;
    function frame(now) {
      if (!introLayer) return;
      const progress = clamp01((now - started) / total);
      if (progress >= 1) { finishWelcome(); return; }
      if (now - lastFrame >= 24) {
        lastFrame = now;
        const w = stage.clientWidth;
        const h = stage.clientHeight / 2;
        const topP = clamp01((progress - INTRO.topStart) / (INTRO.topEnd - INTRO.topStart));
        const bottomP = clamp01((progress - INTRO.bottomStart) / (INTRO.bottomEnd - INTRO.bottomStart));
        if (useClip && w && h) {
          paintFold(upper, topP, true, w, h);
          paintFold(lower, bottomP, false, w, h);
        } else {
          // [기능] clip-path를 지원하지 않는 아주 오래된 브라우저는 일반 열림으로 대체.
          upper.panel.style.transform = `translateY(${-100 * ease(topP)}%)`;
          lower.panel.style.transform = `translateY(${100 * ease(bottomP)}%)`;
        }
      }
      introFrame = requestAnimationFrame(frame);
    }
    introFrame = requestAnimationFrame(frame);
    introTimer = setTimeout(finishWelcome, total + 100);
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
