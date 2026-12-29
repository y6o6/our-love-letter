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

  // [수정] 하트 이펙트. 예식일 버튼 중앙에서 발사되고 중력처럼 아래로 떨어집니다.
  const HEARTS = {
    count: 12,  // 버튼을 한 번 누를 때 나오는 하트 수
    colors: ["#d67fa5", "#b34b79", "#efb4cc", "#e88fb0", "#9f3966"],
    minSize: 10, maxSize: 21,        // 하트 크기(px)
    minDuration: 1050, maxDuration: 1450, // 한 하트의 재생 시간(ms)
    maxDelay: 90,                   // 발사 타이밍의 랜덤 지연(ms)
    minAngle: -175, maxAngle: -5,    // 왼쪽~오른쪽의 랜덤 발사 각도(도). -90은 위쪽
    minSpeed: 95, maxSpeed: 185,     // 초기 발사 속도(px/s), 커질수록 멀리 퍼짐
    minGravity: 460, maxGravity: 680,// 아래쪽으로 떨어지는 가속도(px/s²)
    maxActive: 240                  // 과도한 연타 시 모바일 성능 보호용 최대 활성 하트 수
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

  // [기능] 각 하트를 개별 관리합니다. 연속 클릭해도 이전 하트의 재생은 유지됩니다.
  let shower = null;
  let highlightTimer = null;
  const particles = new Set();
  const randomBetween = (min, max) => min + Math.random() * (max - min);

  function getHeartLayer() {
    if (!shower) {
      shower = document.createElement("div");
      shower.className = "wedding-heart-shower";
      shower.setAttribute("aria-hidden", "true");
      document.body.append(shower);
    }
    return shower;
  }

  function removeHeart(particle) {
    // animationend와 안전 타이머가 모두 실행되더라도 한 번만 제거.
    if (!particles.delete(particle)) return;
    clearTimeout(particle.timer);
    particle.element.remove();
    if (particles.size === 0 && shower) {
      shower.remove();
      shower = null;
    }
  }

  function playHearts(button) {
    // [기능] 버튼 강조만 갱신하고, 앞서 발사된 하트들은 지우지 않습니다.
    if (highlightTimer) clearTimeout(highlightTimer);
    button.classList.add("is-loved");
    highlightTimer = setTimeout(() => button.classList.remove("is-loved"), 450);
    if (window.WEDDING_MOTION?.reduced ?? window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // 누른 예식일 버튼의 실제 화면상 중앙을 발사점으로 사용.
    const rect = button.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;
    const count = Math.max(1, Math.min(60, Math.floor(HEARTS.count) || 12));
    const maxActive = Math.max(count, Math.floor(HEARTS.maxActive) || 240);

    for (let i = 0; i < count; i++) {
      // 매우 빠르게 수십 번 누르는 경우에만 가장 오래된 하트를 정리해 렉 방지.
      while (particles.size >= maxActive) removeHeart(particles.values().next().value);
      const heart = document.createElement("span");
      heart.className = "falling-heart";
      heart.textContent = "♥";
      const time = randomBetween(HEARTS.minDuration, HEARTS.maxDuration);
      const delay = randomBetween(0, HEARTS.maxDelay);
      const angle = randomBetween(HEARTS.minAngle, HEARTS.maxAngle) * Math.PI / 180;
      const speed = randomBetween(HEARTS.minSpeed, HEARTS.maxSpeed);
      const velocityX = Math.cos(angle) * speed;
      const velocityY = Math.sin(angle) * speed;
      const gravity = randomBetween(HEARTS.minGravity, HEARTS.maxGravity);
      heart.style.setProperty("--heart-start-x", originX + "px");
      heart.style.setProperty("--heart-start-y", originY + "px");
      heart.style.setProperty("--heart-size", randomBetween(HEARTS.minSize, HEARTS.maxSize) + "px");
      heart.style.setProperty("--heart-color", HEARTS.colors[Math.floor(Math.random() * HEARTS.colors.length)]);
      heart.style.setProperty("--heart-duration", time + "ms");
      heart.style.setProperty("--heart-delay", delay + "ms");
      const spin = randomBetween(-110, 110);

      // [기능] 랜덤 방향으로 튀어나온 뒤 속도와 중력에 따라 곡선으로 낙하.
      // 실제 좌표: x = vx*t, y = vy*t + g*t²/2.
      // CSS 키프레임마다 이 좌표를 전달해 모바일에서도 가볍게 움직이게 합니다.
      [0.2, 0.4, 0.6, 0.8, 1].forEach((progress, index) => {
        const t = time / 1000 * progress;
        heart.style.setProperty("--heart-x" + (index + 1), (velocityX * t).toFixed(2) + "px");
        heart.style.setProperty("--heart-y" + (index + 1), (velocityY * t + gravity * t * t / 2).toFixed(2) + "px");
        heart.style.setProperty("--heart-r" + (index + 1), (spin * progress).toFixed(2) + "deg");
      });

      const particle = { element: heart, timer: null };
      particles.add(particle);
      heart.addEventListener("animationend", () => removeHeart(particle), { once: true });
      getHeartLayer().append(heart);
      // 백그라운드 탭 등 animationend 누락에 대비한 개별 안전 정리.
      particle.timer = setTimeout(() => removeHeart(particle), time + delay + 200);
    }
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
