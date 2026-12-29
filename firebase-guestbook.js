/* ================================================================
   Firebase 공유 방명록
   [수정] Firebase 연결 정보와 한 번에 표시할 글 수: config.js
   [수정] 버튼/공개 안내: index.html, 방명록 모양: firebase-guestbook.css
   [수정] 페이지 번호 버튼/디자인: 이 파일의 PAGER 설정 및 스타일
   [사용] 이 JS 파일만 교체하면 됩니다. Firebase 데이터/보안 규칙 변경 불필요.
   [주의] 저장 필드나 글자 수를 변경할 때는 Firestore 보안 규칙도 함께 변경.
   ================================================================ */
const settings = window.WEDDING?.guestbook;
const $guest = (selector) => document.querySelector(selector);

if (settings?.mode === "firebase") {
  // [기능] SDK 로딩과 연결 처리. 실패해도 청첩장의 다른 기능은 계속 작동합니다.
  connectGuestbook().catch(error => {
    console.error("Firebase 방명록 초기화 실패", error);
    $guest("#guestSubmitStatus").textContent = "방명록에 연결하지 못했습니다. 잠시 후 페이지를 새로고침해 주세요.";
    $guest("#guestSubmit").disabled = true;
  });
}

async function connectGuestbook() {
  const form = $guest("#guestForm");
  const nameInput = $guest("#guestName");
  const noteInput = $guest("#guestNote");
  const submit = $guest("#guestSubmit");
  const submitStatus = $guest("#guestSubmitStatus");
  const list = $guest("#guestEntries");
  const tools = $guest("#guestListTools");
  const listStatus = $guest("#guestListStatus");
  const refresh = $guest("#guestRefresh");
  const more = $guest("#guestMore");

  // [기능] Firebase 공식 웹 SDK를 불러옵니다. 3개의 버전은 동일하게 유지하세요.
  const [{ initializeApp }, { getAuth, signInAnonymously }, {
    getFirestore, collection, doc, query, orderBy, limit, startAfter,
    getDocsFromServer, getDocFromServer, setDoc, serverTimestamp
  }] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js")
  ]);
  const app = initializeApp(settings.firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  // [주의] 컬렉션 이름은 보안 규칙과 같아야 합니다.
  const entries = collection(db, "guestbook");
  // [수정] config.js guestbook.pageSize 값 (기본 5개, 허용 범위 1~9개).
  // Firestore 보안 규칙은 한 쿼리에 최대 10개를 허용하며 다음 페이지 확인을 위해 1개를 추가 조회.
  const pageSize = Math.min(9, Math.max(1, Math.floor(Number(settings.pageSize) || 5)));
  const PAGER = {
    maxButtons: 5, // [수정] 한 번에 표시할 페이지 번호 개수
    prevText: "‹", nextText: "›", // [수정] 이전/다음 버튼 아이콘
    keepButtonPosition: true, // [수정] 페이지 전환 전후 페이징 위치를 유지 (자동 스크롤 없음)
  };
  let currentPage = 1;
  let cursors = [null]; // 각 페이지를 가져올 때 사용한 Firestore 커서, 첫 페이지는 null
  let loading = false;
  let writing = false;
  let hasMore = false;
  let listOkay = false;

  // [기능] 기존 더 보기 버튼을 숨기고 실제 이전/다음/페이지 번호 탐색을 생성합니다.
  // HTML 파일이나 기존 디자인 CSS에 손댈 필요 없습니다.
  more.hidden = true;
  more.disabled = true;
  const pager = document.createElement("nav");
  pager.id = "guestPagination";
  pager.className = "guest-pager";
  pager.setAttribute("aria-label", "방명록 페이지");
  pager.hidden = true;
  const prev = document.createElement("button");
  prev.type = "button";
  prev.textContent = PAGER.prevText;
  prev.setAttribute("aria-label", "이전 방명록 페이지");
  const numbers = document.createElement("div");
  numbers.className = "guest-page-numbers";
  const next = document.createElement("button");
  next.type = "button";
  next.textContent = PAGER.nextText;
  next.setAttribute("aria-label", "다음 방명록 페이지");
  const pageStatus = document.createElement("p");
  pageStatus.className = "guest-page-status";
  pageStatus.setAttribute("aria-live", "polite");
  pageStatus.hidden = true;
  pager.append(prev, numbers, next);
  more.after(pager, pageStatus);
  // [수정] 페이지 버튼의 여백, 테두리, 색상, 글자 크기.
  const pagerStyle = document.createElement("style");
  pagerStyle.textContent = `
    .guest-pager {
      display: grid; grid-template-columns: 36px minmax(0, 1fr) 36px; align-items: center;
      gap: 6px; width: min(100%, 282px); margin: 18px auto 0; overflow-anchor: none;
    }
    .guest-pager[hidden], .guest-page-status[hidden] { display: none !important; }
    #guestEntries { overflow-anchor: none; }
    .guest-page-numbers { display: flex; align-items: center; justify-content: center; gap: 5px; flex-wrap: wrap; }
    .guest-pager button {
      min-width: 36px; min-height: 40px; padding: 6px 8px; box-sizing: border-box;
      background: var(--zine-paper, #fffaf7); border: 1px solid var(--zine-ink, #493d35);
      color: var(--zine-ink, #493d35); border-radius: 0; font: 500 13px/1.2 var(--sans, sans-serif);
      cursor: pointer; touch-action: manipulation;
    }
    .guest-pager > button { font-size: 22px; font-weight: 400; }
    .guest-pager button[aria-current="page"] {
      background: var(--zine-pink, #cf7d9f); color: var(--zine-ink, #241b27);
      border-color: var(--zine-ink, #241b27); box-shadow: 2px 2px 0 var(--zine-ink, #241b27);
    }
    .guest-pager button:disabled:not([aria-current="page"]) { opacity: .35; cursor: default; }
    .guest-pager button:focus-visible { outline: 2px solid var(--zine-pink-dark, #a34e76); outline-offset: 3px; }
    .guest-page-status { margin: 9px 0 0; color: var(--zine-muted, #72675f); font: 12px/1.5 var(--sans, sans-serif); text-align: center; }
    @media (max-width: 340px) { .guest-pager { gap: 4px; grid-template-columns: 30px minmax(0, 1fr) 30px; } .guest-page-numbers { gap: 3px; } .guest-pager button { min-width: 30px; padding: 5px; } }
  `;
  document.head.append(pagerStyle);

  function syncControls() {
    const busy = loading || writing;
    submit.disabled = busy || !listOkay;
    refresh.disabled = busy;
    more.hidden = true;
    more.disabled = true;
    prev.disabled = busy || currentPage <= 1;
    next.disabled = busy || !hasMore;
    pager.hidden = !listOkay || (!hasMore && currentPage === 1);
    pageStatus.hidden = pager.hidden;
    pageStatus.textContent = currentPage + " 페이지";
    numbers.replaceChildren();
    // [기능] 방문한 페이지와 다음 페이지가 있는 경우에만 번호를 표시합니다.
    // 전체 글을 한꺼번에 읽어 총 페이지 수를 계산하지 않아도 무제한 페이지를 탐색할 수 있습니다.
    const lastKnown = cursors.length;
    const count = Math.max(1, Math.min(7, Math.floor(Number(PAGER.maxButtons) || 5), lastKnown));
    const first = Math.max(1, Math.min(currentPage - Math.floor(count / 2), lastKnown - count + 1));
    for (let i = first; i < first + count; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = String(i);
      b.setAttribute("aria-label", "방명록 " + i + " 페이지");
      if (i === currentPage) b.setAttribute("aria-current", "page");
      b.disabled = busy || i === currentPage;
      b.addEventListener("click", () => loadEntries(i, {keepPosition: true}));
      numbers.append(b);
    }
  }

  // [수정] 작성 날짜 표시 방식 (한국 시간 기준).
  const dateFormat = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit"
  });

  function status(element, message, isError = false) {
    element.textContent = message;
    element.classList.toggle("is-error", isError);
    element.hidden = !message;
  }

  function updateLayout() {
    // [기능] 메시지 추가에 따라 AOS의 다음 콘텐츠 위치 다시 계산.
    requestAnimationFrame(() => window.AOS?.refresh?.());
  }

  function renderEntry(snapshot) {
    const data = snapshot.data();
    const article = document.createElement("article");
    article.className = "entry";
    const header = document.createElement("div");
    header.className = "entry-header";
    const name = document.createElement("strong");
    // [보안] 입력 내용은 HTML이 아닌 텍스트로 표시합니다.
    name.textContent = typeof data.name === "string" ? data.name : "";
    const date = document.createElement("time");
    date.className = "guest-entry-date";
    if (data.createdAt?.toDate) {
      const value = data.createdAt.toDate();
      date.dateTime = value.toISOString();
      date.textContent = dateFormat.format(value);
    }
    header.append(name, date);
    const note = document.createElement("p");
    note.textContent = typeof data.note === "string" ? data.note : "";
    article.append(header, note);
    list.append(article);
  }

  async function loadEntries(target = 1, {reset = false, keepPosition = false, internal = false} = {}) {
    if (loading || (writing && !internal)) return;
    target = reset ? 1 : Math.max(1, Math.floor(Number(target) || 1));
    if (!reset && target > cursors.length) return;
    loading = true;
    syncControls();
    list.setAttribute("aria-busy", "true");
    // [기능] 페이징 시 기존 메시지와 버튼을 유지. 로딩 문구로 높이를 바꾸지 않습니다.
    if (!keepPosition || !listOkay) status(listStatus, "축하 메시지를 불러오는 중입니다.");
    try {
      const fetchPage = (cursor) => {
        const constraints = [orderBy("createdAt", "desc")];
        if (cursor) constraints.push(startAfter(cursor));
        constraints.push(limit(pageSize + 1)); // 다음 페이지 존재 확인용 글 1개 포함
        return getDocsFromServer(query(entries, ...constraints));
      };
      let result = await fetchPage(reset ? null : cursors[target - 1]);
      // [기능] 관리자 삭제 등으로 현재 페이지가 비었으면 첫 페이지를 다시 가져옵니다.
      if (target > 1 && !result.docs.length) {
        target = 1;
        reset = true;
        result = await fetchPage(null);
      }
      const page = result.docs.slice(0, pageSize);
      const nextExists = result.docs.length > pageSize;
      const nextCursor = nextExists ? page[page.length - 1] : null;
      // [기능] 클릭 시점이 아니라 화면 교체 바로 직전에 위치를 기억합니다.
      // 네트워크 응답을 기다리는 동안 사용자가 직접 스크롤한 위치도 존중합니다.
      const anchorTop = keepPosition && PAGER.keepButtonPosition && !pager.hidden
        ? pager.getBoundingClientRect().top : null;
      // 새 페이지 조회가 성공한 후에만 기존 글을 바꿔 네트워크 오류 시 내용이 사라지지 않도록 합니다.
      list.replaceChildren();
      page.forEach(renderEntry);
      if (reset) cursors = [null];
      if (nextExists) {
        const old = cursors[target];
        // 상단에 새 글이 쌓였거나 삭제되었다면 이후 커서를 재계산합니다.
        if (!old || old.id !== nextCursor.id) cursors = cursors.slice(0, target);
        cursors[target] = nextCursor;
      } else {
        cursors.length = target;
      }
      currentPage = target;
      hasMore = nextExists;
      const wasConnected = listOkay;
      listOkay = true;
      if (!wasConnected && !writing) status(submitStatus, "");
      status(listStatus, page.length ? "" : "첫 번째 축하 메시지를 남겨주세요.");
      // [기능] 자동으로 목록 위로 올라가지 않습니다.
      // 글자 수/글 개수 차이로 목록 높이가 변해도 페이지 버튼의 화면상 위치를 유지합니다.
      if (anchorTop !== null) {
        syncControls(); // 새 페이지의 버튼 크기/표시 여부까지 반영한 뒤 측정
        if (!pager.hidden) {
          const delta = pager.getBoundingClientRect().top - anchorTop;
          if (Math.abs(delta) > .5) {
            // behavior: "instant"로 CSS의 smooth 스크롤 설정에 영향받지 않습니다.
            window.scrollBy({top: delta, left: 0, behavior: "instant"});
          }
        }
      }
    } catch (error) {
      console.error("방명록 조회 실패", error);
      status(listStatus, "메시지를 불러오지 못했습니다. 새로고침을 눌러 다시 시도해 주세요.", true);
    } finally {
      loading = false;
      list.removeAttribute("aria-busy");
      syncControls();
      updateLayout();
    }
  }

  tools.hidden = false;
  refresh.addEventListener("click", () => loadEntries(1, {reset: true}));
  prev.addEventListener("click", () => loadEntries(currentPage - 1, {keepPosition: true}));
  next.addEventListener("click", () => loadEntries(currentPage + 1, {keepPosition: true}));

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (writing || loading || !listOkay) return;
    const name = nameInput.value.trim();
    const note = noteInput.value.trim();
    // [수정] 최대 글자 수는 index.html 및 Firestore 규칙에도 동일하게 반영.
    if (!name || !note || name.length > 30 || note.length > 300) {
      status(submitStatus, "이름(30자 이내)과 메시지(300자 이내)를 입력해 주세요.", true);
      return;
    }
    if (navigator.onLine === false) {
      status(submitStatus, "인터넷 연결을 확인한 뒤 다시 시도해 주세요.", true);
      return;
    }
    writing = true;
    syncControls();
    nameInput.readOnly = true;
    noteInput.readOnly = true;
    status(submitStatus, "축하 메시지를 저장하고 있습니다.");
    let entryRef;
    try {
      // [기능] 방문할 때가 아닌 실제 작성할 때만 로그인 없이 익명 인증합니다.
      await auth.authStateReady();
      const user = auth.currentUser || (await signInAnonymously(auth)).user;
      entryRef = doc(db, "guestbook", user.uid);
      // 동일한 익명 계정은 하나의 메시지만 작성할 수 있습니다.
      if ((await getDocFromServer(entryRef)).exists()) {
        status(submitStatus, "이미 축하 메시지를 남겨주셨어요. 감사합니다!");
        await loadEntries(1, {reset: true, internal: true});
        return;
      }
      // [기능] 서버에서 기록한 작성 시간을 사용합니다. 규칙상 수정/삭제는 불가능합니다.
      await setDoc(entryRef, { name, note, createdAt: serverTimestamp() });
      form.reset();
      status(submitStatus, "소중한 축하 메시지가 등록되었습니다. 감사합니다!");
      await loadEntries(1, {reset: true, internal: true});
    } catch (error) {
      console.error("방명록 등록 실패", error);
      // 여러 탭에서 동시에 등록한 경우에도 이미 저장된 글을 덮어쓰지 않습니다.
      let alreadyWritten = false;
      if (entryRef && error.code === "permission-denied") {
        try { alreadyWritten = (await getDocFromServer(entryRef)).exists(); } catch (_) {}
      }
      if (alreadyWritten) {
        status(submitStatus, "이미 축하 메시지를 남겨주셨어요. 감사합니다!");
        await loadEntries(1, {reset: true, internal: true});
      } else {
        status(submitStatus, "메시지를 등록하지 못했습니다. 연결을 확인한 뒤 다시 시도해 주세요.", true);
      }
    } finally {
      writing = false;
      nameInput.readOnly = false;
      noteInput.readOnly = false;
      syncControls();
      updateLayout();
    }
  });

  // [기능] 페이지를 열면 먼저 공유 메시지를 불러옵니다. 조회 성공 후 작성 버튼을 활성화.
  await loadEntries(1, {reset: true});
  status(submitStatus, listOkay ? "" : "방명록 연결을 확인해 주세요. 목록 새로고침 후 작성할 수 있습니다.");
}
