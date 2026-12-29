/* ===============================================================
   OUR LOVE LETTER — V2 추가 수정
   기존 script.js 아래에 defer로 연결하세요.
   변경 가능 설정: 혼주 이름, 관계, 하트 개수/색.
   기존 config.js, Firebase, 지도, AOS, 갤러리, 공유 코드는 수정하지 않습니다.
   =============================================================== */
(() => {
  "use strict";

  // [수정] 부모님 성함 / 관계 / 신랑·신부 이름.
  // 사용자 제공 레퍼런스와 동일하게 성함, '의 장남/의 장녀', 이름 순으로 표시합니다.
  const FAMILY = [
    { parents: "유재식 · 이경화", relation: "의 장남", child: "석현" },
    { parents: "송명선 · 박은영", relation: "의 장녀", child: "지은" }
  ];

  // [수정] 하트 이펙트. 한 번에 너무 많은 요소가 생성되지 않도록 60개 이내로 제한.
  const HEARTS = {
    count: 32,
    colors: ["#d67fa5", "#b34b79", "#efb4cc", "#e88fb0", "#9f3966"],
    minSize: 12, maxSize: 27,
    minDuration: 1600, maxDuration: 2900,
    maxDelay: 750
  };

  // [기능] 모바일과 PC 모두 사진의 안쪽 너비를 정확히 16칸으로 나눕니다.
  // 실제 칸 너비를 CSS 변수로 넘겨 배경의 모눈과 이름 한 글자 폭을 완전히 동일하게 계산.
  function alignCoverGrid() {
    const cover = document.querySelector(".cover-title");
    const frame = cover?.querySelector(".oval-frame");
    const heading = cover?.querySelector("h1");
    if (!cover || !frame || !heading) return;
    // 이전 V2 script.js의 글자별 타일이 정상 생성된 경우에만 적용.
    if (!heading.querySelector(".name-tile")) return;
    let nextFrame = 0;
    function measure() {
      nextFrame = 0;
      const style = getComputedStyle(frame);
      const borderLeft = parseFloat(style.borderLeftWidth) || 0;
      const borderRight = parseFloat(style.borderRightWidth) || 0;
      const borderTop = parseFloat(style.borderTopWidth) || 0;
      let width = parseFloat(style.width);
      if (!Number.isFinite(width)) width = frame.getBoundingClientRect().width;
      if (style.boxSizing === "border-box") width -= borderLeft + borderRight;
      if (!(width > 0)) return;
      cover.style.setProperty("--cover-cell", (width / 16) + "px");
      cover.style.setProperty("--cover-border-left", borderLeft + "px");
      cover.style.setProperty("--cover-border-right", borderRight + "px");
      cover.style.setProperty("--cover-border-top", borderTop + "px");
      cover.classList.add("cover-grid-aligned");
    }
    function queueMeasure() {
      if (!nextFrame) nextFrame = requestAnimationFrame(measure);
    }
    measure();
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(queueMeasure);
      observer.observe(frame);
    }
    window.addEventListener("resize", queueMeasure, { passive: true });
    window.addEventListener("orientationchange", queueMeasure, { passive: true });
  }

  // [기능] Dear our loved ones 영역만 교체. 나머지 영역의 신랑 신부 이름은 그대로 둡니다.
  function renderFamilyNames() {
    const container = document.querySelector(".intro .couple-names");
    if (!container) return;
    container.classList.add("family-names");
    const lines = FAMILY.map(family => {
      const line = document.createElement("div");
      line.className = "family-line";
      const parents = document.createElement("strong");
      parents.className = "family-parents";
      parents.textContent = family.parents;
      const relation = document.createElement("small");
      relation.className = "family-relation";
      relation.textContent = family.relation;
      const child = document.createElement("strong");
      child.className = "family-child";
      child.textContent = family.child;
      line.append(parents, relation, child);
      return line;
    });
    container.replaceChildren(...lines);
  }

  let shower = null;
  let cleanup = null;
  const randomBetween = (min, max) => min + Math.random() * (max - min);

  function playHearts(button) {
    // 연속으로 누르면 이전 하트는 즉시 제거하고 새로 재생합니다.
    if (cleanup) clearTimeout(cleanup);
    shower?.remove();
    shower = null;
    button.classList.add("is-loved");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cleanup = setTimeout(() => button.classList.remove("is-loved"), 1000);
      return;
    }
    const layer = document.createElement("div");
    layer.className = "wedding-heart-shower";
    layer.setAttribute("aria-hidden", "true");
    const count = Math.max(1, Math.min(60, Math.floor(HEARTS.count) || 32));
    for (let i = 0; i < count; i++) {
      const heart = document.createElement("span");
      heart.className = "falling-heart";
      heart.textContent = "♥";
      heart.style.setProperty("--heart-left", randomBetween(2, 95) + "%");
      heart.style.setProperty("--heart-size", randomBetween(HEARTS.minSize, HEARTS.maxSize) + "px");
      heart.style.setProperty("--heart-color", HEARTS.colors[i % HEARTS.colors.length]);
      heart.style.setProperty("--heart-duration", randomBetween(HEARTS.minDuration, HEARTS.maxDuration) + "ms");
      heart.style.setProperty("--heart-delay", randomBetween(0, HEARTS.maxDelay) + "ms");
      heart.style.setProperty("--heart-drift", randomBetween(-45, 45) + "px");
      heart.style.setProperty("--heart-spin", randomBetween(-100, 100) + "deg");
      layer.append(heart);
    }
    document.body.append(layer);
    shower = layer;
    cleanup = setTimeout(() => {
      layer.remove();
      if (shower === layer) shower = null;
      button.classList.remove("is-loved");
    }, HEARTS.maxDuration + HEARTS.maxDelay + 150);
  }

  // [기능] 실제 결혼 날짜로 강조된 기존 달력 스티커를 버튼으로 변경.
  // config.js의 결혼 날짜를 변경해도 자동으로 그 날에 효과가 연결됩니다.
  function enableWeddingDateButton() {
    const marker = document.querySelector("#calendarBody .wedding-day");
    if (!marker) return;
    let button = marker;
    if (marker.tagName !== "BUTTON") {
      button = document.createElement("button");
      button.type = "button";
      button.className = marker.className;
      button.textContent = marker.textContent;
      marker.replaceWith(button);
    }
    button.type = "button";
    button.setAttribute("aria-label", button.textContent.trim() + "일 결혼식, 하트 효과 재생");
    button.title = "하트 보내기";
    button.addEventListener("click", () => playHearts(button));
  }

  // defer로 script.js 이후 실행됩니다. DOM이 이미 준비된 환경에서도 작동.
  function init() {
    alignCoverGrid();
    renderFamilyNames();
    enableWeddingDateButton();
    if (document.documentElement.classList.contains("aos-ready") && typeof window.AOS?.refresh === "function") window.AOS.refresh();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
