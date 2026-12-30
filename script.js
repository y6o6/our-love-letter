"use strict";
/* ================================================================
   동작 코드 · 실제 문구/이름/날짜/계좌/사진은 config.js에서 수정하세요.
   아래는 자동 달력, 지도, 복사, 스크롤 애니메이션 등의 기능 코드입니다.
   ================================================================ */
// [수정 가능한 기능 설정] 숫자를 변경할 때는 단위에 유의하세요.
const UI = {
  mapZoom: 4,          // [수정] 카카오맵 확대 레벨 (숫자가 작을수록 확대)
  gallerySpeed: 28,     // [수정] 자동 롤링 속도(px/초), 기본 28.
  galleryLanes: 2,      // [수정] 롤링 배너 줄 수(1~2).
  toastDuration: 2700, // 복사/저장 안내 메시지 표시 시간 (ms)
  countdownUpdate: 60000, // D-day 정보 갱신 주기 (ms)
  swipeThreshold: 45,  // 갤러리에서 사진이 바뀌는 좌우 스와이프 거리 (px)
};
// [수정] AOS 전체 공통 옵션: data-aos-*가 있는 개별 요소에는 HTML의 설정이 우선 적용됩니다.
const AOS_SETTINGS = {
  duration: 800, // [수정] 기본 재생 시간(ms). 50~3000, 50 단위 권장
  delay: 0, // [수정] 기본 시작 지연(ms). 0~3000, 50 단위
  offset: 40, // [수정] 화면 아래쪽 기준 발동 위치(px). 낮을수록 더 일찍 나타남
  easing: "ease-out-cubic", // [수정] 움직임 속도 곡선: ease, ease-out, ease-out-cubic 등
  once: true, // [수정] true: 최초 1회 / false: 스크롤로 다시 진입하면 반복
  mirror: false, // [수정] true: 스크롤로 지나갈 때 사라지는 효과 / false: 보이는 상태 유지
};
// config.js의 모든 편집 데이터를 읽어 연결합니다. 아래 연결용 ID들은 HTML과 일치해야 합니다.
const W = window.WEDDING;
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const setText = (selector, value) => $$(selector).forEach(node => { node.textContent = value; });

// 1. config.js의 이름, 인사말, 대표 이미지 적용
setText("[data-groom-en]", W.groom.en);
setText("[data-bride-en]", W.bride.en);
// [V2 디자인] 커버 이름만 글자 1개 = 핑크 격자 1칸으로 표시(빈 끝 칸 없음).
// config.js의 신랑/신부 영문 이름을 그대로 사용하고 다른 영역 이름은 변경하지 않습니다.
const coverNames = $(".cover h1");
if (coverNames) {
  coverNames.setAttribute("aria-label", W.groom.en + " & " + W.bride.en);
  coverNames.querySelectorAll(":scope > span").forEach(name => {
    const characters = Array.from(name.textContent);
    name.replaceChildren();
    for (const character of characters) {
      const tile = document.createElement("span");
      tile.className = "name-tile";
      tile.setAttribute("aria-hidden", "true");
      tile.textContent = character;
      name.append(tile);
    }
  });
}
setText("[data-groom-ko]", W.groom.ko);
setText("[data-bride-ko]", W.bride.ko);
// [수정] 브라우저 탭에 표시되는 제목 뒤의 영문 문구.
document.title = W.groom.en + " & " + W.bride.en + " — Our Wedding";
// [수정] 사진 경로와 alt, 사진의 중심 위치는 config.js cover / photos에서 변경하세요.
// [기능] 빈 사진 또는 파일을 찾지 못한 경우에도 프레임의 크기는 유지됩니다.
function applyPhoto(frame, photo) {
  const img = frame.querySelector("img");
  const src = photo?.src || "";
  frame.classList.toggle("is-empty", !src);
  img.hidden = !src;
  img.alt = photo?.alt || "";
  img.draggable = false; // 모든 웨딩 사진의 브라우저 기본 드래그 제한.
  if (photo?.position) img.style.objectPosition = photo.position;
  if (!src) { img.removeAttribute("src"); return; }
  img.addEventListener("error", () => {
    img.hidden = true;
    frame.classList.add("is-empty");
  }, { once: true });
  img.src = src;
}
$$("[data-photo]").forEach(frame => {
  const key = frame.dataset.photo;
  applyPhoto(frame, key === "cover" ? W.cover : W.photos?.[key]);
});
setText("[data-venue-name]", W.event.venue);
// [선택] 영상 URL이 있을 때만 실제 영상 표시. 자동 재생하지 않습니다.
if (W.video?.src) {
  const isMp4 = W.video.type === "mp4";
  const video = document.createElement(isMp4 ? "video" : "iframe");
  video.src = W.video.src;
  if (isMp4) { video.controls = true; video.preload = "metadata"; video.playsInline = true; }
  else { video.title = "웨딩 영상"; video.loading = "lazy"; video.allowFullscreen = true; }
  $("#videoFrame").append(video);
  $("#weddingClip").hidden = false;
}
if (Array.isArray(W.greeting)) {
  const greeting = $("#greeting");
  greeting.replaceChildren();
  W.greeting.forEach((line, index) => {
    if (index) greeting.append(document.createElement("br"));
    greeting.append(document.createTextNode(line));
  });
}

// 2. 예식일 / 달력 / D-day
// 날짜/시간은 config.js에서 변경하세요. 이 코드는 한국 표준시로 계산합니다.
const [year, month, day] = W.event.date.split("-").map(Number);
const [hour, minute] = W.event.time.split(":").map(Number);
const eventDateUTC = Date.UTC(year, month - 1, day);
const weddingDate = new Date(eventDateUTC);
const weddingInstant = new Date(W.event.date + "T" + W.event.time + ":00+09:00");
const enMonth = new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(weddingDate);
const enWeekday = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(weddingDate).toUpperCase();
const koWeekday = new Intl.DateTimeFormat("ko-KR", { weekday: "long", timeZone: "UTC" }).format(weddingDate);
const period = hour < 12 ? "오전" : "오후";
const hour12 = hour % 12 || 12;
const pad = value => String(value).padStart(2, "0");
// [수정] 날짜와 시간의 표시 형식. 실제 예식 날짜는 config.js에서 변경.
const koDateTime = year + "년 " + month + "월 " + day + "일 " + koWeekday + " " + period + " " + hour12 + "시 " + pad(minute) + "분";
const enDate = enMonth + " " + day + ", " + year;
setText("#coverDate", year + "년 " + month + "월 " + day + "일");
setText("#coverTime", period + " " + hour12 + ":" + pad(minute) + "분");
// setText("#coverPhotoDate", pad(day) + "." + pad(month) + "." + String(year).slice(-2));
setText("#coverPhotoDate", String(year) + "." + pad(month) + "." + pad(day));
setText("#dateTitle", enDate);
setText("#eventDateText", koDateTime);
setText("#calMonth", enMonth.toUpperCase());
setText("#calYear", year);
// [수정] 마지막 영역 날짜 뒤의 표시 문구.
// setText("#footerDate", pad(day) + " " + enMonth.toUpperCase() + " " + year + " · OUR WEDDING");
setText("#footerDate", "2027.04.17 · SEOKHYUN & JIEUN");

// 달력 자동 생성: 날짜, 요일, 강조 표시는 이 함수에서 계산.
// 달력의 모양은 CSS .calendar 및 .wedding-day에서 수정하는 것이 안전합니다.
function buildCalendar() {
  const tbody = $("#calendarBody");
  tbody.replaceChildren();
  const firstDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const lastDate = new Date(Date.UTC(year, month, 0)).getUTCDate();
  $("#calendar").setAttribute("aria-label", year + "년 " + month + "월 달력, " + day + "일 결혼식");
  for (let week = 0; week < Math.ceil((firstDay + lastDate) / 7); week++) {
    const row = document.createElement("tr");
    for (let weekday = 0; weekday < 7; weekday++) {
      const cell = document.createElement("td");
      const number = week * 7 + weekday - firstDay + 1;
      if (number > 0 && number <= lastDate) {
        if (number === day) {
          const marker = document.createElement("span");
          marker.className = "wedding-day";
          marker.textContent = number;
          marker.setAttribute("aria-label", number + "일 결혼식");
          cell.append(marker);
        } else cell.textContent = number;
      }
      row.append(cell);
    }
    tbody.append(row);
  }
}
buildCalendar();
function updateCountdown() {
  // 한국 표준시 기준으로 자정에 D-day가 변경됩니다.
  const kst = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date());
  const parts = Object.fromEntries(kst.map(p => [p.type, p.value]));
  const today = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
  const diff = Math.round((eventDateUTC - today) / 86400000);
  // [수정] D-day 전후에 표시되는 문구 (D-, D-DAY, D+ 및 영문/한글).
  setText("#days", diff > 0 ? "D-" + diff : diff === 0 ? "D-DAY" : "D+" + Math.abs(diff));
  setText("#countLabel", diff > 0 ? "DAYS TO GO" : diff === 0 ? "TODAY IS THE DAY" : "DAYS TOGETHER");
  setText("#countText", diff >= 0 ? "우리의 결혼식까지" : "우리의 결혼식 이후");
}
updateCountdown();
setInterval(updateCountdown, UI.countdownUpdate);

// 3. 실제 지도 및 길찾기 링크

// [수정] 지도에서 검색할 예식장 이름
const query = W.event.venue || W.event.mapQuery || W.event.address;
const encodedQuery = encodeURIComponent(query);

// 예식장 기본 정보
setText("#venueName", W.event.venue);
setText("#venueAddress", W.event.address);
setText("#venuePhone", W.event.phone);

$("#venuePhone").href = "tel:" + W.event.phone.replace(/[^0-9+]/g, "");
$("#venuePhone").hidden = !W.event.phone;

setText("#venueRoom", W.event.room || "");
$("#venueRoom").hidden = !W.event.room;

// [수정] 네이버 지도, 카카오맵, 지도 크게 보기 모두 예식장 이름으로 연결.
// SDK/지도 호출 실패 시에도 검색 링크는 정상적으로 열립니다.
const kakaoSearchUrl = "https://map.kakao.com/link/search/" + encodedQuery;
$("#naverMap").href = "https://map.naver.com/p/search/" + encodedQuery;
$("#kakaoMap").href = kakaoSearchUrl;
$("#kakaoMapLarge").href = kakaoSearchUrl;

// [기능] 실제 카카오맵: SDK를 비동기로 로딩하여 다른 청첩장 기능과 독립적으로 실행.
// [수정] JavaScript 키는 index.html #venueMap의 data-kakao-app-key에서 변경.
(function initVenueMap() {
  const container = $("#venueMap");
  const status = $("#venueMapStatus");
  if (!container || !status) return;
  const key = container.dataset.kakaoAppKey?.trim();
  container.setAttribute("aria-label", W.event.venue + " 지도");
  let completed = false;
  let timeout = null;

  function fail(reason) {
    if (completed) return;
    completed = true;
    clearTimeout(timeout);
    console.warn("카카오맵 초기화 실패:", reason);
    status.textContent = "지도를 불러오지 못했습니다. 아래 지도 크게 보기를 이용해 주세요.";
    container.replaceChildren(status);
  }

  function showMap(result) {
    if (completed) return;
    const lat = Number(result?.y);
    const lng = Number(result?.x);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) ||
        lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      fail("장소 좌표 없음");
      return;
    }
    try {
      const maps = window.kakao.maps;
      const coords = new maps.LatLng(lat, lng);
      container.replaceChildren(); // SDK가 지도를 삽입할 빈 div
      const map = new maps.Map(container, {
        center: coords,
        level: Math.min(14, Math.max(1, Number(UI.mapZoom) || 4))
      });
      // [수정] 예식장 위치 마커
      // [수정] 예식장 커스텀 마커
      const markerContent = document.createElement("div");
      markerContent.className = "wedding-map-marker";

      const markerLabel = document.createElement("span");
      markerLabel.textContent = W.event.venue;

      markerContent.append(markerLabel);

      // [기능] 예식장 위치에 커스텀 마커 표시
      new maps.CustomOverlay({
          map: map,
          position: coords,
          content: markerContent,
          xAnchor: 0.5,
          yAnchor: 1,
          zIndex: 10
      });
      // [수정] 모바일 스크롤 방해 방지. true로 바꾸면 드래그/확대 허용.
      map.setDraggable(true);
      map.setZoomable(true);
      // [기능] 지도의 핀과 같은 위치가 카카오맵 크게 보기에서 열립니다.
      // [수정] 실제 예식장 장소 ID 검색 및 상세 정보 연결
      const places = new maps.services.Places();

      const normalize = value => String(value || "")
          .replace(/\s+/g, "")
          .replace(/^경기도|^경기/, "");

      places.keywordSearch(W.event.venue, (results, status) => {
          if (status !== maps.services.Status.OK) return;

          // 다른 지역의 동명 예식장과 혼동하지 않도록 주소 확인
          const place = results.find(item =>
              normalize(item.road_address_name) ===
              normalize(W.event.address)
          );

          if (place?.id) {
              const placeUrl = "https://map.kakao.com/link/map/" + place.id;

              $("#kakaoMapLarge").href = placeUrl;
              $("#kakaoMap").href = placeUrl;
          }
      });
      // [기능] 화면 크기/방향 변동에도 마커가 가운데 유지됩니다.
      window.addEventListener("resize", () => {
        map.relayout();
        // map.setCenter(coords);
      });
      completed = true;
      clearTimeout(timeout);
    } catch (error) {
      fail(error);
    }
  }

  function searchVenue() {
    if (completed) return;
    try {
      const services = window.kakao.maps.services;
      const geocoder = new services.Geocoder();
      // [기능] 실제 도로명 주소의 좌표를 검색하여 정확한 위치 표시.
      geocoder.addressSearch(W.event.address, (results, resultStatus) => {
        if (completed) return;
        if (resultStatus === services.Status.OK && results?.length) {
          showMap(results[0]);
          return;
        }
        // [기능] 주소 검색이 실패하면 예식장 이름으로 재검색.
        // 다른 지역의 동명 장소가 잘못 표시되지 않도록 주소 일치 결과만 사용.
        try {
          const normalize = value => String(value || "").replace(/\s+/g, "").replace(/^경기도/, "");
          const target = normalize(W.event.address);
          new services.Places().keywordSearch(query, (places, placeStatus) => {
            if (completed) return;
            const exact = placeStatus === services.Status.OK &&
              places?.find(place => normalize(place.road_address_name) === target ||
                normalize(place.address_name) === target);
            if (exact) showMap(exact);
            else fail("예식장 주소 검색 결과 없음");
          });
        } catch (error) {
          fail(error);
        }
      });
    } catch (error) {
      fail(error);
    }
  }

  function startSdk() {
    if (completed) return;
    try {
      if (typeof window.kakao?.maps?.load !== "function") {
        fail("SDK 로딩 실패 / JavaScript 키, 도메인, 카카오맵 ON 설정 확인");
        return;
      }
      window.kakao.maps.load(searchVenue);
    } catch (error) {
      fail(error);
    }
  }

  if (!key) {
    fail("JavaScript 키 미입력");
    return;
  }
  // [수정] 최대 지도 대기 시간(ms). 실패 시 큰 지도 링크는 유지합니다.
  timeout = setTimeout(() => fail("SDK 또는 장소 검색 응답 시간 초과"), 20000);
  if (typeof window.kakao?.maps?.load === "function") {
    startSdk();
    return;
  }
  // [기능] HTML에서 iframe 대신 div를 사용하며, 카카오맵 SDK만 동적으로 불러옵니다.
  const sdk = document.createElement("script");
  sdk.id = "kakaoMapSdk";
  sdk.async = true;
  sdk.src = "https://dapi.kakao.com/v2/maps/sdk.js?appkey=" +
    encodeURIComponent(key) + "&libraries=services&autoload=false";
  sdk.onload = startSdk;
  sdk.onerror = () => fail("SDK 요청 실패 / JavaScript 키, 등록 도메인, 카카오맵 ON 설정 확인");
  document.head.append(sdk);
})();

// 예식장 공식 교통 안내
$("#officialDirections").href = W.event.directionsUrl;

// [수정] 셔틀버스 정보는 config.js의 shuttle 객체에서 수정하면 자동 반영됩니다.
// 아래의 "간격 운행", 물결표 등은 화면에 붙는 문구입니다.
if (W.shuttle) {
  setText("#shuttleHours", W.shuttle.start + " ~ " + W.shuttle.end);
  setText("#shuttleInterval", W.shuttle.interval + " 간격 운행");
  setText("#shuttlePickup", W.shuttle.pickup);
  setText("#shuttlePickupDetail", W.shuttle.pickupDetail);
  setText("#shuttleNote", W.shuttle.note);
}

// 4. 공통 안내 메시지 및 복사 기능
const toast = $("#toast");
let toastTimer;
function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), UI.toastDuration);
}
// 공통 복사 기능입니다. [수정] 안내 문구는 copyText를 호출하는 부분에서 변경하세요.
// 클립보드 권한이나 미지원 환경을 위한 대체 복사 방법은 유지하는 것이 안전합니다.
async function copyText(value, successMessage) {
  if (!value) return;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      notify(successMessage);
      return;
    }
  } catch (_) { /* 구형/권한 제한 브라우저에서 아래 대체 방법을 사용합니다. */ }
  const active = document.activeElement;
  const input = document.createElement("textarea");
  input.value = value;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.opacity = "0";
  input.style.pointerEvents = "none";
  document.body.append(input);
  input.select();
  input.setSelectionRange(0, value.length);
  let copied = false;
  try { copied = document.execCommand("copy"); } catch (_) {}
  input.remove();
  active?.focus();
  if (copied) notify(successMessage);
  // [수정] 자동 복사가 되지 않을 때 보여주는 수동 복사 문구.
  else window.prompt("복사할 내용을 선택해 주세요.", value);
}
// [수정] 주소 복사 성공 시 안내 메시지.
$("#copyAddress").addEventListener("click", () => copyText(W.event.address, "주소를 복사했어요."));

// 5. [수정] iOS·Android 브라우저의 .ics 저장 호환 문제로 저장 버튼과 해당 코드 제거.
// 예식일 달력과 D-day 자동 계산은 위 2번에서 그대로 동작합니다.

// 6. V2 갤러리: 손그림 프레임 + 끊김 없는 무한 롤링 + 기존 확대 팝업
// [수정] 속도/줄 수는 파일 상단 UI.gallerySpeed / UI.galleryLanes,
//        프레임 및 썸네일 크기는 V2.css의 갤러리 섹션에서 조절하세요.
const galleryGrid = $("#galleryGrid");
const galleryPagination = $("#galleryPagination");
const galleryPrev = $("#galleryPrev");
const galleryNext = $("#galleryNext");
const galleryPause = $("#galleryPause");
const lightbox = $("#lightbox");
const availablePhotos = (Array.isArray(W.gallery) ? W.gallery : []).filter(photo => photo?.src);
let selected = 0, lastGalleryButton = null;
const lanes = [];
// 입장 효과와 동일한 PC/모바일 동작 감소 기준을 사용합니다.
const isMotionReduced = () => window.WEDDING_MOTION?.reduced ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
let userPaused = isMotionReduced();
let pausedByPreference = userPaused;
let hovered = false, keyboardFocused = false, galleryVisible = false;
let manualUntil = 0, animationTime = null;
const speed = Math.min(120, Math.max(8, Number(UI.gallerySpeed) || 30));

// [기능] 이동량을 한 바퀴의 폭 안에서 순환시켜 이미지가 끊기지 않게 합니다.
const wrapRollingOffset = (offset, lap) => lap > 0 ? ((offset % lap) + lap) % lap : 0;
function setRollingOffset(lane, offset) {
  lane.offset = wrapRollingOffset(offset, lane.lap);
  lane.track.style.transform = "translate3d(" + (-lane.offset) + "px,0,0)";
}

// [기능] 원본 카드와 반복용 카드. 반복 카드에도 클릭은 가능하지만
// 키보드로는 실제 카드 한 세트만 접근하도록 하여 중복 탭 이동을 막습니다.
function createRollingGroup(entries, duplicate = false) {
  const group = document.createElement("div");
  group.className = "rolling-group";
  if (duplicate) group.setAttribute("aria-hidden", "true");
  entries.forEach(({photo, index}) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "gallery-item rolling-card";
    item.dataset.galleryPhoto = String(index);
    item.dataset.frame = String(index % 3);
    item.setAttribute("aria-label", "웨딩 사진 " + (index + 1) + " 크게 보기");
    if (duplicate) item.tabIndex = -1;
    const image = document.createElement("img");
    image.alt = photo.alt || "웨딩 사진";
    image.loading = "lazy";
    image.decoding = "async";
    image.draggable = false;
    if (photo.position) image.style.objectPosition = photo.position;
    image.src = photo.thumb || photo.src;
    if (photo.thumb) image.addEventListener("error", () => { image.src = photo.src; }, { once: true });
    item.append(image);
    group.append(item);
  });
  return group;
}

function measureRollingLane(lane) {
  const lap = lane.group.getBoundingClientRect().width;
  if (lap <= 0) return;
  lane.lap = lap;
  // [기능] 화면이 넓거나 사진 수가 적어도 빈 공간이 생기지 않도록 자동 반복합니다.
  const total = Math.max(2, Math.ceil(lane.viewport.clientWidth / lap) + 2);
  while (lane.track.children.length < total) lane.track.append(createRollingGroup(lane.entries, true));
  while (lane.track.children.length > total) lane.track.lastElementChild.remove();
  setRollingOffset(lane, lane.offset);
}

function createRollingLane(entries, laneNumber) {
  const viewport = document.createElement("div");
  viewport.className = "rolling-window";
  viewport.setAttribute("role", "group");
  viewport.setAttribute("aria-label", "웨딩 사진 " + (laneNumber + 1) + "번째 줄");
  const track = document.createElement("div");
  track.className = "rolling-track";
  const group = createRollingGroup(entries);
  track.append(group);
  viewport.append(track);
  galleryGrid.append(viewport);
  const lane = { viewport, track, group, entries, lap: 0, offset: 0, direction: laneNumber % 2 === 0 ? 1 : -1, drag: null, suppressUntil: 0 };
  lanes.push(lane);

  // [기능] 사진을 직접 좌우 드래그/스와이프할 수 있습니다.
  // 세로 스크롤은 유지하며 드래그 후 클릭으로 사진이 열리는 것을 방지합니다.
  viewport.addEventListener("pointerdown", event => {
    if (event.isPrimary === false || event.button !== 0) return;
    lane.drag = {id:event.pointerId, x:event.clientX, y:event.clientY, offset:lane.offset, moved:false};
  });
  viewport.addEventListener("pointermove", event => {
    const drag = lane.drag;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) { lane.drag = null; return; }
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
      drag.moved = true;
      try { viewport.setPointerCapture(event.pointerId); } catch (_) {}
    }
    if (event.cancelable) event.preventDefault();
    setRollingOffset(lane, drag.offset - dx);
  }, {passive:false});
  function endDrag(event) {
    const drag = lane.drag;
    if (!drag || drag.id !== event.pointerId) return;
    if (drag.moved) { lane.suppressUntil = performance.now() + 350; manualUntil = performance.now() + 1800; }
    lane.drag = null;
  }
  viewport.addEventListener("pointerup", endDrag);
  viewport.addEventListener("pointercancel", endDrag);
  viewport.addEventListener("lostpointercapture", endDrag);
  viewport.addEventListener("pointerleave", event => {
    if (lane.drag && !lane.drag.moved && event.pointerType === "mouse") lane.drag = null;
  });
  viewport.addEventListener("dragstart", event => event.preventDefault());
  viewport.addEventListener("click", event => {
    if (event.detail !== 0 && performance.now() < lane.suppressUntil) {
      event.preventDefault(); event.stopImmediatePropagation();
    }
  }, true);
  viewport.addEventListener("click", event => {
    const item = event.target.closest("[data-gallery-photo]");
    if (!item || !viewport.contains(item)) return;
    const index = Number(item.dataset.galleryPhoto);
    if (!Number.isInteger(index) || !availablePhotos[index] || lightbox.open) return;
    // 반복 카드가 눌려도 다이얼로그를 닫은 뒤 실제 카드에 포커스를 돌려줍니다.
    lastGalleryButton = group.querySelector('[data-gallery-photo="' + index + '"]') || item;
    showPhoto(index);
    lightbox.showModal();
    document.body.classList.add("lightbox-open");
  });

  // [기능] 키보드 접근 시 움직임을 멈추고 선택된 사진을 화면 안으로 이동.
  viewport.addEventListener("focusin", event => {
    const item = event.target.closest("[data-gallery-photo]");
    if (!item || !lane.lap) return;
    viewport.scrollLeft = 0;
    const r = item.getBoundingClientRect(), v = viewport.getBoundingClientRect();
    if (r.left < v.left || r.right > v.right) {
      setRollingOffset(lane, lane.offset + r.left - v.left - Math.max(0,(v.width-r.width)/2));
    }
  });

  measureRollingLane(lane);
  if ("ResizeObserver" in window) {
    const resize = new ResizeObserver(() => measureRollingLane(lane));
    resize.observe(viewport);
    resize.observe(group);
  }
}

// [기능] 기본 두 줄, 추가된 사진 수에 자동 대응. 사진이 부족하면 한 줄.
if (availablePhotos.length) {
  const desired = Math.min(2, Math.max(1, Math.floor(Number(UI.galleryLanes) || 2)));
  const laneCount = availablePhotos.length >= 6 ? desired : 1;
  const entries = availablePhotos.map((photo, index) => ({photo,index}));
  for (let n = 0; n < laneCount; n++) createRollingLane(entries.filter((_, i) => i % laneCount === n), n);
} else {
  const empty = document.createElement("p");
  empty.className = "gallery-placeholder";
  empty.textContent = "사진 추가 예정";
  galleryGrid.append(empty);
  galleryPagination.hidden = true;
}

function updateRollingPauseButton() {
  // [V2 디자인] 아이콘 모양은 V2.css의 aria-pressed 상태로 자동 전환합니다.
  galleryPause.setAttribute("aria-pressed", String(userPaused));
  const label = userPaused ? "자동 롤링 재생" : "자동 롤링 일시정지";
  galleryPause.setAttribute("aria-label", label);
  galleryPause.setAttribute("title", label);
}
galleryPause.addEventListener("click", () => {
  pausedByPreference = false;
  userPaused = !userPaused;
  updateRollingPauseButton();
});
updateRollingPauseButton();
if (availablePhotos.length < 2) galleryPagination.hidden = true;

function manualStep(direction) {
  lanes.forEach(lane => {
    const card = lane.group.firstElementChild;
    const step = card ? card.getBoundingClientRect().width + 16 : 174;
    setRollingOffset(lane, lane.offset + direction * step);
  });
  manualUntil = performance.now() + 1800;
}
galleryPrev.addEventListener("click", () => manualStep(-1));
galleryNext.addEventListener("click", () => manualStep(1));

// [기능] PC 마우스 오버/키보드 포커스/큰 사진 팝업/화면 밖에서는 자동 정지.
galleryGrid.addEventListener("pointerenter", event => { if (event.pointerType === "mouse") hovered = true; });
galleryGrid.addEventListener("pointerleave", event => { if (event.pointerType === "mouse") hovered = false; });
galleryGrid.addEventListener("focusin", event => { keyboardFocused = !!event.target.matches?.(":focus-visible"); });
galleryGrid.addEventListener("focusout", event => { if (!galleryGrid.contains(event.relatedTarget)) keyboardFocused = false; });
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(([entry]) => { galleryVisible = entry.isIntersecting; }, { threshold: 0.01 });
  observer.observe(galleryGrid);
} else galleryVisible = true;
window.addEventListener("weddingmotionchange", () => {
  if (isMotionReduced() && !userPaused) {
    userPaused = true;
    pausedByPreference = true;
  } else if (!isMotionReduced() && pausedByPreference) {
    userPaused = false;
    pausedByPreference = false;
  }
  updateRollingPauseButton();
});
window.addEventListener("resize", () => lanes.forEach(measureRollingLane), {passive:true});

function rollingFrame(time) {
  const elapsed = animationTime === null ? 0 : Math.min((time - animationTime) / 1000, 0.05);
  animationTime = time;
  const paused = userPaused || hovered || keyboardFocused || !galleryVisible || document.hidden ||
                 lightbox.open || performance.now() < manualUntil || lanes.some(lane => lane.drag) ||
                 availablePhotos.length < 2;
  if (!paused) lanes.forEach(lane => setRollingOffset(lane, lane.offset + elapsed * speed * lane.direction));
  requestAnimationFrame(rollingFrame);
}
if (lanes.length) requestAnimationFrame(rollingFrame);

function showPhoto(index) {
  if (!availablePhotos.length) return;
  selected = (index + availablePhotos.length) % availablePhotos.length;
  $("#fullPhoto").src = availablePhotos[selected].src;
  $("#fullPhoto").draggable = false;
  $("#fullPhoto").alt = availablePhotos[selected].alt || "웨딩 사진";
  // [수정] 확대 보기 사진 번호 표시 형식.
  setText("#photoIndex", (selected + 1) + " / " + availablePhotos.length);
  $("#prevPhoto").hidden = availablePhotos.length < 2;
  $("#nextPhoto").hidden = availablePhotos.length < 2;
}
$("#closePhoto").addEventListener("click", () => lightbox.close());
$("#prevPhoto").addEventListener("click", () => showPhoto(selected - 1));
$("#nextPhoto").addEventListener("click", () => showPhoto(selected + 1));
lightbox.addEventListener("close", () => {
  document.body.classList.remove("lightbox-open");

  // 갤러리에 남아 있는 포커스 제거
  if (galleryGrid.contains(document.activeElement)) {
    document.activeElement.blur();
  }

  // 자동 롤링 정지 상태 초기화
  keyboardFocused = false;
  hovered = false;
  manualUntil = 0;
  animationTime = null;

  // 드래그 상태 초기화
  lanes.forEach(lane => {
    lane.drag = null;
  });
});
lightbox.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft") showPhoto(selected - 1);
  if (event.key === "ArrowRight") showPhoto(selected + 1);
});
// [기능] 모바일 터치 및 PC 마우스 드래그로 좌우 스와이프.
// 세로 이동은 일반 스크롤로 유지하고, 스와이프 후 발생할 수 있는 탭/클릭은 막습니다.
function attachSwipe(target, onSwipe) {
  let start = null;
  let suppressClickUntil = 0;
  target.addEventListener("pointerdown", event => {
    // [기능] 두 손가락 동작을 사진 넘기기로 잘못 처리하지 않습니다.
    if (!event.isPrimary) { start = null; return; }
    if (event.button !== 0) return;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  target.addEventListener("pointercancel", () => { start = null; });
  target.addEventListener("pointerup", event => {
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) < UI.swipeThreshold || Math.abs(dx) <= Math.abs(dy) * 1.3) return;
    suppressClickUntil = Date.now() + 350;
    onSwipe(dx < 0 ? 1 : -1);
  });
  target.addEventListener("click", event => {
    if (event.detail !== 0 && Date.now() < suppressClickUntil) {
      event.preventDefault(); event.stopImmediatePropagation();
    }
  }, true);
  target.addEventListener("dragstart", event => event.preventDefault());
}
// [기능] 확대 사진 좌우 밀기: 전체 사진 이동. 썸네일 드래그는 위 rolling gallery에서 별도 처리.
attachSwipe($("#fullPhoto"), direction => {
  if (availablePhotos.length > 1) showPhoto(selected + direction);
});

// [기능] 사진 확대 제한 — 메인, 중간, 마지막 및 추후 추가되는 photo-slot,
// 갤러리와 큰 사진 팝업에 모두 적용합니다. 사진 영역에서만 제한하므로
// 지도 확대, 일반 텍스트 확대, 세로 스크롤, 갤러리 클릭/스와이프는 유지합니다.
// 브라우저 자체 확대 메뉴, 화면 캡처, 원본 파일 저장을 완전히 막을 수는 없습니다.
const protectedPhotoSelector = "[data-photo], .photo-slot, #galleryGrid, #lightbox";
const onPhoto = target => lightbox.open || !!(target?.closest?.(protectedPhotoSelector));
const prevent = event => { if (event.cancelable) event.preventDefault(); };

function preventPhotoPinch(event) {
  // 두 손가락 중 하나라도 사진에서 시작했다면 확대 제한.
  if (event.touches.length > 1 && (
    onPhoto(event.target) || Array.from(event.touches).some(touch => onPhoto(touch.target))
  )) prevent(event);
}
// 동적 사진에도 적용되도록 문서에서 이벤트를 확인합니다.
document.addEventListener("touchstart", preventPhotoPinch, { passive: false, capture: true });
document.addEventListener("touchmove", preventPhotoPinch, { passive: false, capture: true });
document.addEventListener("wheel", event => {
  if (event.ctrlKey && onPhoto(event.target)) prevent(event);
}, { passive: false, capture: true });
document.addEventListener("dblclick", event => {
  if (onPhoto(event.target)) prevent(event);
}, true);
// iOS 길게 누르기/PC 우클릭 및 이미지 끌기 제한. 다른 영역은 영향을 받지 않습니다.
for (const type of ["contextmenu", "dragstart"]) {
  document.addEventListener(type, event => {
    if (onPhoto(event.target)) prevent(event);
  }, true);
}
// iOS Safari 전용 핀치 제스처 대응.
let photoPinchActive = false;
document.addEventListener("gesturestart", event => {
  photoPinchActive = onPhoto(event.target);
  if (photoPinchActive) prevent(event);
}, { passive: false, capture: true });
document.addEventListener("gesturechange", event => {
  if (photoPinchActive || onPhoto(event.target)) prevent(event);
}, { passive: false, capture: true });
document.addEventListener("gestureend", event => {
  if (photoPinchActive || onPhoto(event.target)) prevent(event);
  photoPinchActive = false;
}, { passive: false, capture: true });

// 7. 신랑/신부 계좌 정보 및 복사 버튼
// 계좌 배열은 config.js에서 편집. [수정] 아래에서 복사 버튼과 계좌 없는 경우 문구 변경 가능.
function renderAccounts(container, accounts) {
  container.replaceChildren();
  (accounts || []).forEach(account => {
    const row = document.createElement("div");
    row.className = "account-row";
    const info = document.createElement("div");
    info.className = "account-info";
    const label = document.createElement("strong");
    // [수정] 관계와 이름 사이 구분 기호.
    label.textContent = [account.relation, account.name].filter(Boolean).join(" · ");
    const number = document.createElement("span");
    const actualNumber = (account.number || "").trim();
    // [수정] 계좌은행/번호 표시 형식과 미입력 문구.
    number.textContent = actualNumber ? [account.bank, actualNumber].filter(Boolean).join("  ") : "계좌번호 입력 예정";
    info.append(label, number);
    const button = document.createElement("button");
    // [수정] 복사 버튼 텍스트 및 아래 복사 성공 안내.
    button.type = "button"; button.className = "copy-account"; button.textContent = "복사";
    button.disabled = !actualNumber;
    button.setAttribute("aria-label", label.textContent + " 계좌번호 복사");
    // 계좌번호만 복사합니다. (은행명/예금주 제외)
    button.addEventListener("click", () => copyText(account.bank + " " + actualNumber, "은행명과 계좌번호를 복사했어요."));
    row.append(info, button);
    container.append(row);
  });
  if (!container.children.length) {
    const info = document.createElement("p");
    info.className = "sub";
    info.textContent = "계좌 정보는 추후 안내 예정입니다.";
    container.append(info);
  }
}
renderAccounts($("#groomAccounts"), W.groom.accounts);
renderAccounts($("#brideAccounts"), W.bride.accounts);

// 8. 방명록: Firebase 모드에서는 별도 firebase-guestbook.js가 저장/조회합니다.
// [기능] 기존 localStorage 샘플 이벤트가 Firebase와 중복 실행되지 않도록 분리.
// [수정] 방명록 저장 방식을 변경하려면 config.js의 guestbook.mode를 변경하세요.
if (W.guestbook?.mode === "firebase") {
  // 연결 실패/로딩 중에도 폼이 브라우저에서 기본 제출되어 페이지를 새로고침하지 않게 합니다.
  $("#guestForm").addEventListener("submit", event => event.preventDefault());
} else if (!W.guestbook?.mode || W.guestbook.mode === "demo") {
  $("#guestSubmit").disabled = false;
  $("#guestPrivacy").textContent = "샘플 방명록: 이 기기에만 저장됩니다.";
  $("#guestSubmitStatus").hidden = true;
  const guestKey = "seokhyun-jieun-wedding-guestbook-demo-v1";
  let guests = [];
  try {
    const saved = JSON.parse(localStorage.getItem(guestKey) || "[]");
    if (Array.isArray(saved)) guests = saved.filter(g => typeof g.name === "string" && typeof g.note === "string");
  } catch (_) {}
  function persist() {
    try { localStorage.setItem(guestKey, JSON.stringify(guests)); return true; }
    catch (_) { return false; }
  }
  function renderGuests() {
    const list = $("#guestEntries");
    list.replaceChildren();
    guests.forEach((guest, index) => {
      const article = document.createElement("article"); article.className = "entry";
      const header = document.createElement("div"); header.className = "entry-header";
      const name = document.createElement("strong"); name.textContent = guest.name;
      // [수정] 방명록 삭제 버튼과 삭제 확인 문구.
      const button = document.createElement("button"); button.type = "button"; button.textContent = "삭제";
      button.addEventListener("click", () => {
        if (confirm("이 기기에 저장된 메시지를 삭제할까요?")) { guests.splice(index, 1); persist(); renderGuests(); }
      });
      header.append(name, button);
      const message = document.createElement("p"); message.textContent = guest.note;
      article.append(header, message); list.append(article);
    });
  }
  renderGuests();
  $("#guestForm").addEventListener("submit", event => {
    event.preventDefault();
    const name = $("#guestName").value.trim(), note = $("#guestNote").value.trim();
    // [수정] 필수 입력 안내 및 기록 저장 결과 문구.
    if (!name || !note) { notify("이름과 메시지를 입력해 주세요."); return; }
    guests.unshift({ name, note });
    const saved = persist();
    renderGuests(); event.currentTarget.reset();
    notify(saved ? "이 기기에 메시지를 저장했어요." : "메시지를 표시했지만 이 기기에 저장할 수 없습니다.");
  });
}

// [기능] Google Forms 링크를 연결하면 기존 로컬 저장 양식을 자동으로 숨깁니다.
// 수집한 응답은 Forms/Google Sheets에서 확인하며 다른 하객에게 공개하지 않습니다.
function configureGuestbook() {
  const settings = W.guestbook || { mode: "demo" };
  if (settings.mode === "hidden") { $("#guestbook").hidden = true; return; }
  if (settings.mode !== "google-form") return;
  $("#guestForm").hidden = true;
  $("#guestEntries").hidden = true;
  $("#guestbookRemote").hidden = false;
  let url;
  try { url = new URL(settings.formUrl); } catch (_) { return; }
  const isFullForm = url.protocol === "https:" && url.hostname === "docs.google.com" &&
    /^\/forms\/d\/(?:e\/)?[^/]+\/viewform\/?$/.test(url.pathname);
  const isShortForm = url.protocol === "https:" && url.hostname === "forms.gle";
  if (!isFullForm && !isShortForm) {
    setText("#guestbookRemoteStatus", "방명록 링크를 다시 확인해 주세요.");
    return;
  }
  const link = $("#guestbookLink");
  link.href = url.href;
  link.hidden = false;
  setText("#guestbookRemoteStatus", "남겨주신 축하의 마음은 두 사람에게만 전달됩니다.");
  // [선택] 전체 응답자 링크일 때만 임베드. 링크 버튼은 항상 대체 수단으로 유지합니다.
  if (settings.embed && isFullForm) {
    url.searchParams.set("embedded", "true");
    const frame = $("#guestbookEmbed");
    frame.src = url.href;
    frame.hidden = false;
  }
}
configureGuestbook();

// [수정] 공유 제목/내용과 웹에 올리기 전 안내 및 공유 성공 문구.
$("#share").addEventListener("click", async () => {
  if (location.protocol === "file:") {
    notify("웹에 업로드한 후 청첩장 링크를 공유할 수 있어요.");
    return;
  }
  const url = location.href.split("#")[0];
  try {
    if (navigator.share) {
      await navigator.share({ url });
      return;
    }
  } catch (error) { if (error.name === "AbortError") return; }
  await copyText(url, "청첩장 링크를 복사했어요.");
});

// [수정] 청첩장 링크 복사 메시지.
$("#copyLink").addEventListener("click", () => {
  if (location.protocol === "file:") { notify("웹에 업로드한 후 주소를 복사할 수 있어요."); return; }
  copyText(location.href.split("#")[0], "청첩장 주소를 복사했어요.");
});

// 9. AOS 초기화: 동적 갤러리와 다른 콘텐츠 생성이 끝난 후 1회 실행.
// [수정] 전역 애니메이션 옵션은 맨 위 AOS_SETTINGS에서 변경할 수 있습니다.
// [기능] 외부 CDN 오류 또는 동작 감소 설정 시 모든 내용을 정상적으로 표시합니다.
function initializeAOS() {
  // AOS 자체는 PC/모바일 모두 초기화합니다. 동작 감소 시에는 CSS가
  // 내용을 즉시 표시하며, 설정을 다시 켜도 정상적으로 스크롤 효과가 작동합니다.
  if (!window.AOS) return;
  try {
    window.AOS.init({ ...AOS_SETTINGS, disable: false });
    document.documentElement.classList.add("aos-ready");
    // [기능] 계좌 펼침/접힘으로 페이지 높이가 달라지면 AOS의 스크롤 기준을 갱신합니다.
    $$("details").forEach(details => details.addEventListener("toggle", () => window.AOS.refresh()));
    // PC의 큰 뷰포트에서도 이미지/폰트 로딩 이후 실제 스크롤 위치를 반영합니다.
    const refreshAOS = () => window.AOS?.refresh?.();
    window.addEventListener("load", refreshAOS, { once: true });
    window.addEventListener("pageshow", refreshAOS);
    window.addEventListener("weddingmotionchange", refreshAOS);
    document.fonts?.ready?.then(refreshAOS);
  } catch (error) {
    console.warn("AOS 로드 실패: 애니메이션 없이 내용을 표시합니다.", error);
  }
}
initializeAOS();
