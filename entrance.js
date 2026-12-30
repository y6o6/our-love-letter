"use strict";
/* =====================================================================
   OUR LOVE LETTER — V2 부드러운 트레이싱지 컬 · 봉인 벗기기 + 꽃가루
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
    durationMs: 4200, // [수정] 인트로 전체 시간(ms). 3800~5000 권장.
    // [수정] 전체 시간에 대한 각 동작의 시작/종료 비율 (0~1).
    sealStart: .075, sealPeelEnd: .205, sealExitStart: .182, sealExitEnd: .275,
    topStart: .258, topEnd: .575,
    bottomStart: .605, bottomEnd: 1,
    cornerLead: .235, // [수정] 두 모서리의 열리는 시차. 값이 클수록 비스듬한 곡선.
    curlWidth: .09, // [수정] 종이 뒤집힌 부분의 최대 너비(종이 높이 대비).
    paperOpacity: .86, // [수정] 반투명 종이 불투명도: .65~.95.
    paperLight: "#f0eee4", // [수정] 트레이싱지 밝은 색.
    paperShade: "#dedbd0", // [수정] 트레이싱지 그늘색.
    sealColor: "#f4efe4", // [수정] 봉인 스티커 색.
    sealInk: "#943e37", // [수정] 봉인 작은 하트의 색.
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
    /* [기능] SVG 벡터 한 장으로 반투명 종이 및 접힌 곡면을 표현합니다.
       매 프레임 backdrop-filter 및 레이아웃 계산을 하지 않아 모바일 부담을 줄입니다. */
    .wedding-letter-intro {
      z-index: 850;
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
      contain: layout paint;
    }
    .wedding-letter-intro .letter-art {
      display: block;
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      pointer-events: none;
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
  let introResize = null;
  const sessionKey = "wedding-letter-intro-seokhyun-jieun-2027-v5-softcurl";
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
    if (introResize) introResize.disconnect();
    introResize = null;
    window.removeEventListener("resize", onIntroResize);
    onIntroResize = null;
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
  /* ====================================================================
     [수정] 페이퍼 컬: 포물선에 가까운 베지어 접힘, 곡면의 뒷면, 움직이는 봉인
     0~1의 시간만 계산하여 60Hz/120Hz 디스플레이의 프레임 속도를 그대로 사용합니다.
     실제 메인 화면과 음악·갤러리 등은 건드리지 않습니다.
     ==================================================================== */
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const ease = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const section = (t, a, b) => clamp01((t - a) / Math.max(.001, b - a));
  const mix = (a, b, t) => a + (b - a) * t;
  const fmt = v => Number(v.toFixed(3));
  const NS = "http://www.w3.org/2000/svg";
  let onIntroResize = null;
  function attrs(el, values) {
    for (const [key, value] of Object.entries(values)) el.setAttribute(key, value);
    return el;
  }
  function svgEl(name, values = {}, parent) {
    const el = attrs(document.createElementNS(NS, name), values);
    if (parent) parent.append(el);
    return el;
  }
  function gradient(defs, id, stops, fields = {}) {
    const el = svgEl("linearGradient", { id, x1: "0%", y1: "0%", x2: "0%", y2: "100%", ...fields }, defs);
    for (const [offset, color, opacity] of stops)
      svgEl("stop", { offset, "stop-color": color, "stop-opacity": opacity }, el);
    return el;
  }
  function createArt(stage) {
    const svg = svgEl("svg", { class: "letter-art", xmlns: NS, "aria-hidden": "true",
      preserveAspectRatio: "none", focusable: "false" }, stage);
    const defs = svgEl("defs", {}, svg);
    const op = clamp01(INTRO.paperOpacity);
    gradient(defs, "wlc-paper", [[0, INTRO.paperShade, op], [.37, INTRO.paperLight, op],
      [.76, INTRO.paperLight, op], [1, INTRO.paperShade, op]], { x1: "5%", x2: "95%" });
    // [수정] 종이 섬유감은 아주 연한 벡터 패턴 (이미지 및 고비용 블러 효과 없음).
    const grain = svgEl("pattern", { id: "wlc-grain", width: 7, height: 13, patternUnits: "userSpaceOnUse" }, defs);
    svgEl("path", { d: "M1.1 0 l.2 6 M4.2 4 l-.2 8 M6 1 l-.1 3", stroke: "#71695a",
      "stroke-width": ".35", opacity: ".12", fill: "none" }, grain);
    svgEl("path", { d: "M2.6 7 l.1 4 M5.2 0 l.2 6", stroke: "#ffffff",
      "stroke-width": ".45", opacity: ".3", fill: "none" }, grain);

    // [수정] 실제 반투명 종이의 부드러운 접힘 뒷면 색상.
    for (const [name, reverse] of [["upper", false], ["lower", true]]) {
      gradient(defs, "wlc-curl-" + name, [[0, "#f3efe5", .36], [.37, "#e6e1d5", .53],
        [.8, "#b5afa0", .36], [1, "#8f887b", .18]],
        { x1: "0%", x2: "0%", y1: reverse ? "100%" : "0%", y2: reverse ? "0%" : "100%" });
    }
    gradient(defs, "wlc-seal-front", [[0, "#f9f7ef", 1], [.48, INTRO.sealColor, 1], [1, "#ddd8c9", 1]],
      { x1: "0%", x2: "100%", y1: "10%", y2: "90%" });
    gradient(defs, "wlc-seal-back", [[0, "#d1cbbd", 1], [.32, "#eeeade", 1],
      [.75, "#f8f5ec", 1], [1, "#d7d1c2", 1]], { x1: "0%", x2: "100%", y1: "0%", y2: "5%" });
    const rad = svgEl("radialGradient", { id: "wlc-seal-shadow" }, defs);
    for (const [offset, opacity] of [[0,.25],[.55,.13],[1,0]])
      svgEl("stop", {offset, "stop-color":"#574e40", "stop-opacity":opacity}, rad);
    const printClip = svgEl("clipPath", { id: "wlc-stamp-clip" }, defs);
    const stampClipRect = svgEl("rect", {}, printClip);
    function sheet(name) {
      const group = svgEl("g", { class: "letter-vellum " + name }, svg);
      // 펼쳐진 쪽에 올라오는 아주 부드러운 겹침 그림자. 하드한 검은 테두리는 넣지 않습니다.
      const shadeOuter = svgEl("path", { fill:"#766d5f", opacity:".045" }, group);
      const shadeInner = svgEl("path", { fill:"#766d5f", opacity:".075" }, group);
      const curl = svgEl("path", { fill:"url(#wlc-curl-" + name + ")" }, group);
      const front = svgEl("path", { fill:"url(#wlc-paper)" }, group);
      const fibers = svgEl("path", { fill:"url(#wlc-grain)" }, group);
      return { group, shadeOuter, shadeInner, curl, front, fibers, last:-1 };
    }
    const upper = sheet("upper");
    const lower = sheet("lower");
    const seam = svgEl("path", { fill:"none", stroke:"#827a6c", "stroke-width":".65", opacity:".52" }, svg);
    const seal = svgEl("g", { class:"letter-seal" }, svg);
    const sealShadow = svgEl("ellipse", {fill:"url(#wlc-seal-shadow)"}, seal);
    const front = svgEl("path", {fill:"url(#wlc-seal-front)", stroke:"#c4bfb1", "stroke-width":".4"}, seal);
    const stamp = svgEl("g", {fill:"none", stroke:INTRO.sealInk, "stroke-width":"1.05", "stroke-linecap":"round",
      "stroke-linejoin":"round", "clip-path":"url(#wlc-stamp-clip)"}, seal);
    // [수정] 글자 없이 작은 선형 하트만 사용. 아래 두 경로를 제거하면 빈 스티커가 됩니다.
    svgEl("path",{d:"M-5 3 C-15 -4 -13 -10 -8 -10 C-5 -10 -3 -8 -2 -6 C0 -10 5 -11 7 -7 C10 -3 4 2 -2 7 Z"},stamp);
    svgEl("path",{d:"M5 4 C8 -1 12 0 13 3 C16 0 20 2 19 5 C18 9 13 11 10 13 C9 10 6 7 5 4 Z"},stamp);
    const back = svgEl("path", {fill:"url(#wlc-seal-back)", stroke:"#c9c4b7", "stroke-width":".35"}, seal);
    return {svg, upper, lower, seam, seal, sealShadow, sealFront:front, sealBack:back, stampClipRect};
  }
  // [기능] 부드러운 곡선의 앞면, 얇은 뒷면 곡면, 그림자 모양을 생성합니다.
  // 뒷면의 폭은 모서리 쪽만 넓어졌다가 사라지므로 고정된 일자 띠처럼 보이지 않습니다.
  function edgePath(left, right, w, top) {
    const c1 = mix(left,right,top ? .08 : .58);
    const c2 = mix(left,right,top ? .44 : .97);
    return [left, c1, c2, right];
  }
  function curve(y, w, reverse = false) {
    if (!reverse) return `C ${fmt(w*.34)} ${fmt(y[1])} ${fmt(w*.72)} ${fmt(y[2])} ${fmt(w)} ${fmt(y[3])}`;
    return `C ${fmt(w*.72)} ${fmt(y[2])} ${fmt(w*.34)} ${fmt(y[1])} 0 ${fmt(y[0])}`;
  }
  function ribbon(y, y2, w) {
    return `M 0 ${fmt(y[0])} ${curve(y,w)} L ${fmt(w)} ${fmt(y2[3])} ${curve(y2,w,true)} Z`;
  }
  function paintSheet(sheet, p, top, w, h) {
    // 펼쳐지지 않은 구간/완료 구간의 불필요한 DOM 갱신을 피합니다.
    if (sheet.last === p) return;
    sheet.last = p;
    if (p >= 1) { attrs(sheet.group,{visibility:"hidden"}); return; }
    attrs(sheet.group,{visibility:"visible"});
    const mid = h * .5;
    const t = ease(p);
    // 시작/끝에서 속도가 0이 되며, 두 끝의 속도 차이도 연속적으로 변합니다.
    const delta = 4 * t * (1-t) * Math.max(0, Math.min(.24, INTRO.cornerLead));
    const lead = t+delta, trail=t-delta;
    const move = mid + Math.min(64, mid*.15);
    const left = top ? mid-move*trail : mid+move*lead;
    const right = top ? mid-move*lead : mid+move*trail;
    const y = edgePath(left,right,w,top);
    const body = `M 0 ${fmt(y[0])} ${curve(y,w)} V ${top ? 0 : fmt(h)} H 0 Z`;
    attrs(sheet.front,{d:body});
    attrs(sheet.fibers,{d:body});
    const bend = Math.min(57, mid * INTRO.curlWidth) * Math.pow(Math.sin(Math.PI*p),1.4);
    const dir = top ? 1 : -1;
    const weights = top ? [.025,.09,.66,1] : [1,.68,.10,.025];
    // y2는 접혀 뒤집힌 종이의 바깥쪽 곡선. 접힘 양끝은 폭이 다릅니다.
    const y2 = y.map((v,i)=>v+dir*bend*weights[i]);
    const out = y2.map((v,i)=>v+dir*bend*.35*weights[i]);
    const inner = y2.map((v,i)=>v+dir*bend*.14*weights[i]);
    attrs(sheet.curl,{d:ribbon(y,y2,w)});
    attrs(sheet.shadeOuter,{d:ribbon(y2,out,w)});
    attrs(sheet.shadeInner,{d:ribbon(y2,inner,w)});
  }

  // [기능] 스티커의 왼쪽 가장자리가 말리며 앞면이 뒷면으로 바뀌는 원통형 종이 컬.
  // 원래 너비를 유지하면서 펼쳐진 부분과 돌아간 부분을 각각 투영합니다.
  function paintSeal(a, t, w, h) {
    const peel = ease(section(t,INTRO.sealStart,INTRO.sealPeelEnd));
    const exit = ease(section(t,INTRO.sealExitStart,INTRO.sealExitEnd));
    if (exit >= 1) { attrs(a.seal,{visibility:"hidden"}); return; }
    const sw=Math.min(112,w*.35), sh=sw*.37;
    const fold=-sw/2+sw*peel, radius=Math.max(1,Math.min(sw*.12,sw*peel*.36));
    function point(u, v) {
      const d = Math.max(0,fold-u);
      let x=u, z=0;
      if(d>0) {
        const angle=Math.min(Math.PI,d/radius), excess=Math.max(0,d-Math.PI*radius);
        x=fold-radius*Math.sin(angle)+excess*.88;
        z=radius*(1-Math.cos(angle))+excess*.14;
      }
      const perspective=1+z*.002;
      return [fmt(x*perspective),fmt(v*perspective-z*.32)];
    }
    const dividing = Math.max(-sw/2,fold-Math.PI*radius*.5);
    function face(from,to) {
      if(to-from<.015) return "";
      const n=18, points=[];
      for(let i=0;i<=n;i++)points.push(point(mix(from,to,i/n),-sh/2));
      for(let i=n;i>=0;i--)points.push(point(mix(from,to,i/n),sh/2));
      return "M "+points.map(pt=>pt.join(" ")).join(" L ")+" Z";
    }
    attrs(a.seal,{visibility:"visible",opacity:fmt(1-Math.pow(exit,2.15)),
      transform:`translate(${fmt(w*.5+exit*w*.76)} ${fmt(h*.5+exit*h*.17)}) rotate(${fmt(-7+exit*38)})`});
    attrs(a.sealShadow,{cx:fmt(sw*peel*.3),cy:fmt(sh*.53+sw*peel*.06),rx:fmt(sw*.70),ry:fmt(sh*.72),
      opacity:fmt(1-exit*.55)});
    attrs(a.sealFront,{d:face(dividing,sw/2)});
    attrs(a.stampClipRect,{x:fmt(fold),y:-sh,width:fmt(Math.max(0,sw/2-fold)),height:sh*2});
    attrs(a.sealBack,{d:face(-sw/2,dividing)});
  }
  function startWelcome() {
    // [수정] config.js의 entrance.introDurationMs가 있으면 해당 값을 우선 사용.
    const total = Math.max(1800, Math.min(8000, Number(settings.introDurationMs ?? INTRO.durationMs) || INTRO.durationMs));
    introLayer = newLayer("wedding-letter-intro");
    const stage = make("div", "letter-stage");
    introLayer.append(stage);
    document.body.append(introLayer);
    const art = createArt(stage);
    let w=1,h=1,lastT=0;
    function paint(t) {
      const upper = section(t,INTRO.topStart,INTRO.topEnd);
      const lower = section(t,INTRO.bottomStart,INTRO.bottomEnd);
      paintSheet(art.upper,upper,true,w,h);
      paintSheet(art.lower,lower,false,w,h);
      // 봉인 아래 맞닿은 얇은 선도 종이가 움직이기 시작하면 스르르 사라집니다.
      attrs(art.seam,{d:`M 0 ${fmt(h*.5)} H ${fmt(w)}`,opacity:fmt(.48*(1-ease(upper*5)))});
      paintSeal(art,t,w,h);
    }
    onIntroResize = () => {
      if (!introLayer) return;
      w = Math.max(1,stage.clientWidth);
      h = Math.max(1,stage.clientHeight);
      attrs(art.svg,{viewBox:`0 0 ${w} ${h}`});
      art.upper.last=art.lower.last=-1;
      paint(lastT);
    };
    onIntroResize(); // 첫 장면을 즉시 표시
    if (typeof ResizeObserver !== "undefined") {
      introResize = new ResizeObserver(onIntroResize);
      introResize.observe(stage);
    }
    window.addEventListener("resize",onIntroResize,{passive:true});
    // [기능] 디스플레이의 requestAnimationFrame 전 프레임을 사용합니다.
    // 프레임 사이에 레이아웃 읽기, CSS blur 갱신이나 강제 40fps 제한이 없습니다.
    const started=performance.now();
    function frame(now) {
      if(!introLayer)return;
      lastT=clamp01((now-started)/total);
      if(lastT>=1){ finishWelcome(); return; }
      paint(lastT);
      introFrame=requestAnimationFrame(frame);
    }
    introFrame=requestAnimationFrame(frame);
    introTimer=setTimeout(finishWelcome,total+100);
    window.addEventListener("pointerdown",finishWelcome,{passive:true,once:true});
    window.addEventListener("scroll",onScroll,{passive:true});
    document.addEventListener("keydown",onEscape);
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
