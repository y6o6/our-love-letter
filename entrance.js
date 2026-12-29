"use strict";
/* ========================================================================
   OUR LOVE LETTER — V2 모눈 사진 입장 애니메이션
   [사용] 기존 entrance.js를 이 파일로 교체하면 문 열림 연출 대신 재생됩니다.
   [수정] 재생 여부 / 반복 / 총 시간은 config.js의 entrance 설정.
   [수정] 색상과 연출 구간은 아래 GRID 설정. 기존 이름 / 날짜는 변경하지 않습니다.
   ======================================================================== */
(() => {
  const settings = window.WEDDING?.entrance;
  const frame = document.querySelector(".cover-title .oval-frame");
  const cover = document.querySelector(".cover-title");
  const heading = cover?.querySelector("h1");
  const photo = frame?.querySelector("img");
  const oldDoor = document.getElementById("entrance");
  if (oldDoor) oldDoor.hidden = true; // 기존 문 HTML은 호환용으로 남겨두고 열지 않습니다.
  if (!settings?.enabled || !frame || !cover || !heading ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      (window.scrollY || 0) > 40 || location.hash) return;

  // [수정] 16은 V2-details.js의 모눈 열 수와 같습니다. 동일하게 유지하세요.
  const GRID = {
    columns: 16,
    paper: "#fcfaf7", // 첫 화면 종이 색
    colors: ["#f4dbe6", "#e9afc7", "#cf7d9f", "#bc638e", "#e9c1d1"],
    fillStart: .03, fillEnd: .38, fillDuration: .10, // 랜덤 핑크 타일 채움 구간
    revealStart: .46, revealEnd: .66, revealDuration: .16, // 랜덤 사진 공개 구간
    namesStart: .84, // 이름 등장 시작(전체 재생 시간 대비 비율)
    nameStaggerMs: 12, // 글자 사이 지연 시간
    nameDurationMs: 135, // 글자 하나가 등장하는 시간
    maxImageWaitMs: 650, // 사진 로딩을 기다리는 최대 시간
    maxDpr: 2 // 고해상도 모바일 발열/성능 보호를 위한 캔버스 해상도 제한
  };
  const sessionKey = "wedding-grid-reveal-seokhyun-jieun-2027";
  try {
    if (settings.oncePerSession && sessionStorage.getItem(sessionKey)) return;
  } catch (_) { /* 저장소 차단 시에도 연출은 재생합니다. */ }

  // [수정] 기본 holdMs(450) + durationMs(1450) = 약 1.9초.
  const hold = Math.max(0, Math.min(1500, Number(settings.holdMs ?? 450) || 0));
  const duration = Math.max(900, Math.min(3500, Number(settings.durationMs) || 1450));
  const total = Math.max(1400, hold + duration);
  const canvas = document.createElement("canvas");
  canvas.className = "grid-entrance-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return; // 캔버스 미지원 시 본문을 가리지 않습니다.

  // [수정] 입장 효과 전용 CSS. 별도 CSS 파일이나 HTML 수정이 필요하지 않습니다.
  const style = document.createElement("style");
  style.textContent = `
    .cover-title.grid-entrance-active {
      opacity: 1 !important;
      transform: none !important;
      transition: none !important;
    }
    .cover-title.grid-entrance-active .grid-entrance-canvas {
      position: absolute;
      inset: 0;
      display: block;
      width: 100%;
      height: 100%;
      z-index: 5;
      pointer-events: none;
    }
    .cover-title.grid-entrance-active h1 {
      opacity: 0 !important;
      transition: none !important;
    }
    .cover-title.grid-entrance-active.grid-entrance-names h1 {
      opacity: 1 !important;
    }
    .cover-title.grid-entrance-active.grid-entrance-names h1 .grid-name-group {
      background-color: transparent;
      box-shadow: none;
    }
    .cover-title.grid-entrance-active.grid-entrance-names h1 .grid-name-unit {
      background-color: var(--zine-pink, #cf7d9f);
      animation: grid-name-arrive var(--grid-name-duration, 135ms)
        var(--grid-name-delay, 0ms) cubic-bezier(.2,.65,.3,1) both;
    }
    @keyframes grid-name-arrive {
      0% { opacity: 0; transform: translateY(3px) scale(.94); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }
    @media (prefers-reduced-motion: reduce) {
      .grid-entrance-canvas { display: none !important; }
      .cover-title.grid-entrance-active h1 { opacity: 1 !important; }
      .grid-name-unit { animation: none !important; }
    }
  `;
  document.head.append(style);
  frame.append(canvas);
  cover.classList.add("grid-entrance-active");

  let width = 0, height = 0, cell = 0, tiles = [];
  let raf = 0, safetyTimer = 0, imageTimer = 0, startTime = null;
  let finished = false, started = false, namesStarted = false;
  let resizeObserver = null;
  const nameUnits = [], nameGroups = [];
  const palette = GRID.colors.map(toRGB);
  const paper = toRGB(GRID.paper);
  function toRGB(hex) {
    return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  }
  function mixColor(a, b, progress) {
    return "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * progress)).join(",") + ")";
  }
  const clamp = v => Math.max(0, Math.min(1, v));
  const random = (a, b) => a + Math.random() * (b - a);
  const smooth = t => t * t * (3 - 2 * t);

  // [기능] 사진 테두리 안쪽의 실제 크기를 읽어 모눈 레이어를 16등분.
  // 기존 V2-details.js의 이름 격자 계산과 같은 방식입니다.
  function measure() {
    const s = getComputedStyle(frame);
    const horizontal = (parseFloat(s.borderLeftWidth) || 0) + (parseFloat(s.borderRightWidth) || 0);
    const vertical = (parseFloat(s.borderTopWidth) || 0) + (parseFloat(s.borderBottomWidth) || 0);
    const bounds = frame.getBoundingClientRect();
    const w = parseFloat(s.width), h = parseFloat(s.height);
    width = Number.isFinite(w) ? w - (s.boxSizing === "border-box" ? horizontal : 0) : bounds.width - horizontal;
    height = Number.isFinite(h) ? h - (s.boxSizing === "border-box" ? vertical : 0) : bounds.height - vertical;
    if (!(width > 0 && height > 0)) return false;
    cell = width / GRID.columns;
    const rows = Math.ceil(height / cell);
    const dpr = Math.max(1, Math.min(GRID.maxDpr, window.devicePixelRatio || 1));
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    // 화면 방향이 바뀌어도 같은 랜덤 순서 유지. 새 행이 생긴 경우만 타일을 추가합니다.
    while (tiles.length < rows * GRID.columns) {
      tiles.push({
        color: palette[Math.floor(Math.random() * palette.length)],
        fill: random(GRID.fillStart, GRID.fillEnd),
        reveal: random(GRID.revealStart, GRID.revealEnd)
      });
    }
    tiles.length = rows * GRID.columns;
    return true;
  }

  // [기능] 하나의 캔버스에서 전체 타일을 그려 수백 개 DOM 요소 애니메이션을 피합니다.
  // 아이보리 → 랜덤 핑크 → 투명(실제 사진 공개).
  function draw(progress) {
    ctx.clearRect(0, 0, width, height);
    const paperColor = GRID.paper;
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];
      const alpha = 1 - smooth(clamp((progress - tile.reveal) / GRID.revealDuration));
      if (alpha <= 0) continue;
      const fill = smooth(clamp((progress - tile.fill) / GRID.fillDuration));
      const x = i % GRID.columns * cell;
      const y = Math.floor(i / GRID.columns) * cell;
      const w = Math.min(cell, width - x);
      const h = Math.min(cell, height - y);
      if (w <= 0 || h <= 0) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fill <= 0 ? paperColor : mixColor(paper, tile.color, fill);
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = alpha * .13;
      ctx.fillStyle = "#57434e";
      ctx.fillRect(x + w - .65, y, .65, h);
      ctx.fillRect(x, y + h - .65, w, .65);
    }
    ctx.globalAlpha = 1;
  }

  // [기능] 실제 script.js가 만든 글자별 핑크 타일을 순서대로 등장시킵니다.
  function revealNames() {
    if (namesStarted) return;
    namesStarted = true;
    const groups = Array.from(heading.children);
    for (const group of groups) {
      const letters = [...group.querySelectorAll(".name-tile")];
      if (letters.length) {
        group.classList.add("grid-name-group");
        nameGroups.push(group);
        nameUnits.push(...letters);
      } else nameUnits.push(group);
    }
    // 재생 시간이 짧게 설정되더라도 마지막 글자까지 등장하도록 자동 조절.
    const remaining = total * (1 - GRID.namesStart);
    const step = Math.min(GRID.nameStaggerMs, Math.max(0, (remaining - GRID.nameDurationMs - 20) / Math.max(1, nameUnits.length - 1)));
    nameUnits.forEach((el, i) => {
      el.classList.add("grid-name-unit");
      el.style.setProperty("--grid-name-delay", i * step + "ms");
      el.style.setProperty("--grid-name-duration", Math.min(GRID.nameDurationMs, remaining * .65) + "ms");
    });
    cover.classList.add("grid-entrance-names");
  }

  function finish() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    clearTimeout(safetyTimer); clearTimeout(imageTimer);
    resizeObserver?.disconnect();
    photo?.removeEventListener("load", begin);
    photo?.removeEventListener("error", begin);
    window.removeEventListener("resize", resize);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("pointerdown", skip);
    document.removeEventListener("keydown", onEscape);
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.remove();
    for (const el of nameUnits) {
      el.classList.remove("grid-name-unit");
      el.style.removeProperty("--grid-name-delay");
      el.style.removeProperty("--grid-name-duration");
    }
    nameGroups.forEach(el => el.classList.remove("grid-name-group"));
    if (document.documentElement.classList.contains("aos-ready")) cover.classList.add("aos-animate");
    cover.classList.remove("grid-entrance-active", "grid-entrance-names");
    style.remove();
    if (document.documentElement.classList.contains("aos-ready")) window.AOS?.refresh();
  }

  function tick(now) {
    if (finished) return;
    if (startTime === null) startTime = now;
    const progress = clamp((now - startTime) / total);
    draw(progress);
    if (progress >= GRID.namesStart) revealNames();
    if (progress >= 1) { finish(); return; }
    raf = requestAnimationFrame(tick);
  }
  function begin() {
    if (finished || started) return;
    started = true;
    clearTimeout(imageTimer);
    // 첫 종이 격자 화면을 먼저 표시한 다음 재생.
    raf = requestAnimationFrame(() => { if (!finished) raf = requestAnimationFrame(tick); });
  }
  function resize() {
    if (finished) return;
    if (!measure()) { finish(); return; }
    const progress = startTime === null ? 0 : clamp((performance.now() - startTime) / total);
    draw(progress);
  }
  function skip() { finish(); }
  function onScroll() { if ((window.scrollY || 0) > 40) finish(); }
  function onEscape(event) { if (event.key === "Escape") finish(); }
  function onVisibility() { if (document.hidden) finish(); }

  if (!measure()) { finish(); return; }
  draw(0);
  try { if (settings.oncePerSession) sessionStorage.setItem(sessionKey, "1"); } catch (_) {}
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  // [기능] 짧은 연출 중 화면을 터치하거나 스크롤하면 즉시 건너뛸 수 있습니다.
  window.addEventListener("pointerdown", skip, { passive: true, once: true });
  document.addEventListener("keydown", onEscape);
  document.addEventListener("visibilitychange", onVisibility);
  // [기능] 어떠한 이유로 프레임이 멈추더라도 본문이 오래 가려지지 않도록 안전 장치.
  safetyTimer = setTimeout(finish, total + GRID.maxImageWaitMs + 700);
  if (photo && !photo.complete) {
    photo.addEventListener("load", begin, { once: true });
    photo.addEventListener("error", begin, { once: true });
    imageTimer = setTimeout(begin, GRID.maxImageWaitMs);
  } else begin();
})();
