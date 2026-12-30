/* ================================================================
   ⭐ 가장 먼저 수정할 파일: config.js
   아래 따옴표 안의 내용만 변경해도 화면에 자동 반영됩니다.
   따옴표와 쉼표는 유지해 주세요. 실제 계좌번호는 본인 확인 후 입력하세요.
   ================================================================ */
window.WEDDING = {
  // 1) 신랑 / 신부 이름
  groom: {
    en: "Seokhyun",
    ko: "유석현",
    accounts: [
      { relation: "신랑", name: "유석현", bank: "카카오뱅크", number: "3333-11-6340912" },
      { relation: "혼주", name: "유재식", bank: "국민은행", number: "240-24-0209-305" },
      { relation: "혼주", name: "이경화", bank: "농협은행", number: "136-01-415908" },
    ],
  },
  bride: {
    en: "Jieun",
    ko: "송지은",
    accounts: [
      { relation: "신부", name: "송지은", bank: "토스뱅크", number: "1000-4082-5172" },
      { relation: "혼주", name: "송명선", bank: "농협은행", number: "114-12-044236 " },
      { relation: "혼주", name: "박은영", bank: "농협은행", number: "2011-5251-166698" },
    ],
  },


  // 2) 예식 날짜, 시간, 장소
  event: {
    date: "2027-04-17",  // 반드시 YYYY-MM-DD 형식
    time: "12:10",       // 반드시 24시간 HH:MM 형식 (한국 시간)
    venue: "파티웨딩유",
    address: "경기도 수원시 권선구 세화로 218",
    room: "",            // 홀/층 정보가 있다면 입력 (예: "2층 ○○홀")
    phone: "031-297-1000",
    // 지도 검색어를 바꾸면 청첩장 내 실제 지도 및 지도 앱 링크가 함께 바뀝니다.
    mapQuery: "파티웨딩유 경기도 수원시 권선구 세화로 218",
    directionsUrl: "https://www.partyweddingyou.co.kr/location/",
  },

  // 3) 예식 당일 셔틀버스: 운영시간, 간격, 탑승장소를 수정하세요.
  //     이번 일정은 12:10 예식에 대해 예식장에서 안내받은 시간입니다.
  //     예식 일시를 바꾸면 셔틀 시간도 새로 확인 후 직접 수정하세요.
  shuttle: {
    start: "11:10",     // 운행 시작 (24시간 HH:MM)
    end: "14:10",       // 운행 종료 (24시간 HH:MM)
    interval: "10~15분", // 배차 간격
    pickup: "수원역 지하상가 13번 출구",
    pickupDetail: "공항 리무진버스 정류장에서 탑승",
    note: "오후 12시 10분 예식 당일 기준",
  },

  // 4) 메인 이미지: images 폴더에 파일을 넣고 아래 경로만 변경하세요.
  cover: {
    src: "images/img_06.JPG",
    alt: "함께 촬영한 웨딩 사진",
    position: "50% 45%", // [수정] 타원 프레임에서 사진 중심 위치
  },

  // [수정] 새 빈티지 디자인의 사진 위치. src에 파일 경로를 입력하면 자동 교체됩니다.
  // src: ""이면 해당 자리에는 임시 빈 프레임만 남습니다. position은 사진의 잘리는 중심(예: "50% 35%").
  // 기존 웨딩 촬영본 2장은 임시 사진이며 다른 사진으로 바꾸셔도 됩니다.
  photos: {
    feature:    { src: "images/cover.jpg",  position: "50% 48%" },
    envelope:   { src: "images/portrait.webp",  position: "50% 45%" },
    closing:    { src: "images/closing.png",  position: "50% 50%" },
  },

  // [선택] 영상 입력 시 자동 표시. YouTube는 https://www.youtube.com/embed/영상ID 형식.
  // MP4 파일이면 type: "mp4", src: "images/wedding.mp4". 빈 경로이면 영역 숨김.
  video: { type: "youtube", src: "" },

  // 5) 갤러리: 원하는 만큼 추가 가능. 9장마다 페이지가 자동으로 생성됩니다.
  // images 폴더에 사진을 넣고 아래 항목을 복사하여 마지막 줄에 추가하세요.
  // 예: { src: "images/gallery-03.webp", alt: "웨딩 사진 3" },
  // [선택] thumb: "images/thumb-03.webp" 를 추가하면 작은 썸네일만 목록에 로드하고,
  // 확대 시에는 src의 큰 사진을 엽니다. thumb을 생략하면 src를 그대로 사용합니다.
  // src가 비어 있는 항목은 V2 롤링 갤러리에서 제외됩니다.
  // 롤링 속도와 줄 수는 script.js의 UI.gallerySpeed, UI.galleryLanes에서 수정 가능합니다.
  gallery: [
    // [수정] src는 클릭 시 큰 사진, thumb는 롤링 썸네일 (작은 파일로 빠르게 불러옴).
    { src: "images/img_01.JPG", thumb: "images/thumbs/img_01.webp" },
    { src: "images/img_02.JPG", thumb: "images/thumbs/img_02.webp" },
    { src: "images/img_03.JPG", thumb: "images/thumbs/img_03.webp" },
    { src: "images/img_04.JPG", thumb: "images/thumbs/img_04.webp" },
    { src: "images/img_05.JPG", thumb: "images/thumbs/img_05.webp" },
    { src: "images/img_06.JPG", thumb: "images/thumbs/img_06.webp" },
    // { src: "images/img_07.JPG", thumb: "images/thumbs/img_07.webp" },
    // { src: "images/img_08.JPG", thumb: "images/thumbs/img_08.webp" },
    { src: "images/img_09.JPG", thumb: "images/thumbs/img_09.webp" },
    { src: "images/img_10.JPG", thumb: "images/thumbs/img_10.webp" },
    { src: "images/img_11.JPG", thumb: "images/thumbs/img_11.webp" },
    { src: "images/img_12.JPG", thumb: "images/thumbs/img_12.webp" },
    { src: "images/img_13.JPG", thumb: "images/thumbs/img_13.webp" },
    { src: "images/img_14.JPG", thumb: "images/thumbs/img_14.webp" },
    { src: "images/img_15.JPG", thumb: "images/thumbs/img_15.webp" },
    { src: "images/img_16.JPG", thumb: "images/thumbs/img_16.webp" },
    { src: "images/img_17.JPG", thumb: "images/thumbs/img_17.webp" },
    { src: "images/img_18.JPG", thumb: "images/thumbs/img_18.webp" },
    { src: "images/img_19.JPG", thumb: "images/thumbs/img_19.webp" },
    { src: "images/img_20.JPG", thumb: "images/thumbs/img_20.webp" },
  ],

  // [수정] 입장 도어 애니메이션. 시간 단위는 밀리초(ms).
  entrance: {
    enabled: true,        // false로 변경하면 열리는 연출 없이 바로 청첩장 표시
    oncePerSession: true, // true: 같은 탭의 첫 방문에만 재생, false: 새로고침할 때마다 재생
    holdMs: 450,          // 문이 열리기 전 잠시 멈추는 시간
    durationMs: 1450,     // 문이 열리는 시간
  },

  // [수정] 방명록: Firebase Cloud Firestore에 저장하고 모든 하객에게 공개합니다.
  guestbook: {
    mode: "firebase",     // "firebase": 공유 방명록 / "demo": 이 기기만 저장 / "google-form": 비공개 응답 수집 / "hidden": 숨김
    pageSize: 5,          // [수정] 한 번에 보여줄 메시지 수 (1~9, Firestore 규칙의 limit 10과 함께 사용)
    formUrl: "",          // Google Forms 모드에서만 사용
    embed: false,        // Google Forms 모드에서만 사용
    // [수정] Firebase 프로젝트를 바꿀 때만 아래 웹 앱 구성 정보를 교체하세요.
    // 웹 앱 설정 정보이며 관리자용 비밀키/서비스 계정 키를 여기에 넣으면 안 됩니다.
    firebaseConfig: {
      apiKey: "AIzaSyCULJkqbR7oHQYWCuMpq_GQ1-wR-lBXHuk",
      authDomain: "seokhyun-jieun-wedding.firebaseapp.com",
      projectId: "seokhyun-jieun-wedding",
      storageBucket: "seokhyun-jieun-wedding.firebasestorage.app",
      messagingSenderId: "776441855498",
      appId: "1:776441855498:web:43719ab11a0221888f29f3"
    },
  },

  // 6) 인사말: 배열의 줄마다 줄바꿈됩니다. ""는 빈 줄입니다.
  greeting: [
    "처음 만났던 설렘이 익숙한 편안함이 되고,",
    "함께하는 일상이 어느새 가장 큰 행복이 되었습니다.",
    "",
    "지나온 시간만큼 앞으로의 날들이 더욱 기대되는 저희는",
    "이제 연인에서 부부로 새로운 걸음을 내딛습니다.",
    "",
    "저희가 함께 맞이할 새로운 봄날에",
    "소중한 분들과 기쁨을 나누고 싶습니다.",
    
  ],








};
