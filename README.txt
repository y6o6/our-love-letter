SEOKHYUN & JIEUN — V2 / PINK PHOTO ZINE
====================================
기존 청첩장과 분리한 V2의 전체 소스입니다.
2026-12-28에 작업한 Firebase 연동 파일 + 이번에 첨부한 images.zip(갤러리 20장)을 바탕으로 제작했습니다.

1. 파일 안내
   index.html           : 전체 섹션/문구, V2.css 연결, 갤러리 조작 버튼
   style.css            : 기존 공통 스타일 및 기능 관련 CSS (그대로 유지)
   V2.css               : 포스터, 모눈, 핑크 스크랩, 테이프, 프레임, 각 영역 디자인
   config.js            : 기존 이름/날짜/식장/계좌/사진/Firebase 설정, 갤러리 이미지 20장
   script.js            : 기존 기능 유지, 6번 갤러리 부분만 무한 롤링으로 교체
   entrance.js          : 기존 양문 입장 동작 (변경하지 않음)
   firebase-guestbook.js : 기존 Firebase 방명록 로직 (변경하지 않음)
   firebase-guestbook.css: 기존 방명록 CSS
   images/              : 현재 첨부한 원본 사진
   images/thumbs/       : 배너 전용 420x560 이내 WebP 썸네일 (원본 변경 없음)
   images/design/       : 첨부한 프레임 3종 이미지, 마스킹테이프 이미지
   setup/firestore.rules: 기존 Firebase 보안 규칙 참고용

2. 미리보기
   별도로 전달한 V2.html은 모든 사진/스타일/기능 일부를 포함한 디자인 미리보기입니다.
   미리보기는 실제 계좌 정보를 숨기고 예시 방명록을 표시하며 Firebase에 쓰지 않습니다.
   V2.html을 GitHub의 실제 index.html로 올리지 마세요.
   실제 최종 운영본은 이 ZIP을 압축 해제한 프로젝트 파일입니다.
   file:// 에서 Firebase 모듈이 작동하지 않을 수 있으므로, 운영본은 GitHub Pages에서 확인하세요.

3. 기존 GitHub에 적용하는 방법
   기존 프로젝트와 사진, 방명록 설정을 백업한 다음, 이 ZIP의 최상위 파일 및 images 폴더를
   기존 저장소 최상위에 업로드 또는 교체하세요. setup 폴더는 콘솔 참고용이므로 업로드 불필요.
   Firebase 연결 정보와 기존 보안 규칙은 유지했고 기존 프로젝트와 동일한 방명록을 사용합니다.
   V2를 별도 폴더에서 먼저 확인하고 싶다면, 예: 저장소의 V2/ 아래 전체 파일을 올리세요.
   다만 카카오톡 OG 미리보기 주소는 기존 운영 URL로 유지되어 있으므로 별도 URL을 최종 배포할
   경우 index.html의 og:url, og:image를 새 경로로 변경해야 합니다.
   이미 서버에 저장된 방명록은 삭제하거나 수정하지 않았습니다.

4. 디자인 변경
   V2.css 상단의 --zine-paper, --zine-pink, --zine-pink-dark, --zine-ink를 변경하세요.
   메인 사진은 config.js cover.src, 모눈 크기는 --zine-grid,
   메인 오버레이 위치는 V2.css의 .cover h1 margin을 수정하세요.
   메인/서브/마무리 사진의 흑백은 CSS filter로만 적용했습니다.
   원본은 컬러를 그대로 유지합니다.
   프레임과 테이프는 images/design에 있으며 V2.css에서 배경 이미지로 연결합니다.
   영문 필기체/날짜 서체는 기존 유지, 한글은 Pretendard입니다.

5. 롤링 갤러리 수정
   config.js gallery 배열의 src, thumb를 추가/수정하세요. 사진 수는 자동 대응합니다.
   thumb가 없으면 src를 대신 불러오며, 고해상도 사진만 사용하면 로딩 부담이 커질 수 있습니다.
   script.js 상단 UI.gallerySpeed (px/초, 기본 28), UI.galleryLanes (1 또는 2)를 조절합니다.
   V2.css --zine-card-width는 썸네일 카드 폭, --zine-lane-gap은 카드 사이 간격입니다.
   자동으로 끊김 없이 롤링하고 두 줄은 반대 방향으로 움직입니다.
   PC에서 마우스를 올리거나 키보드로 사진 선택 시 정지하며, 일시정지 버튼도 제공합니다.
   사진을 클릭하면 큰 사진을 보고 좌우 스와이프/화살표로 넘길 수 있습니다.
   기존 핀치/더블클릭/트랙패드 확대 차단 로직은 유지합니다.
   웹 브라우저 메뉴 확대, 화면 캡처, 원본 저장까지 완벽하게 막을 수는 없습니다.
   동작 감소 설정이 활성화되어 있으면 자동 재생 대신 수동 이동을 사용합니다.

6. 이전 버전 기능 관련
   지도, AOS, 날짜, 계좌 복사, 공유, 입장 애니메이션, Firebase 인증/저장/조회 코드 유지.
   아이폰 입력창 자동 확대 방지를 위한 최소 16px, 입장 이니셜 숨김도 V2.css에 적용.
   신규 Firebase 테스트 메시지는 작성하지 않았습니다.
   최종 배포 후 모바일/PC에서 실제 Firebase 등록 및 외부 지도/폰트 CDN을 확인하세요.
