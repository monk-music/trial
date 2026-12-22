/* ═══════════════════════════════════════════════════════════════════════
   몽크실용음악학원 · 1:1 무료체험 간편예약 (32차 · 실시간 API 실연동)
   - 몽크관리 Apps Script(/exec) 공개 API와 실시간 연동
     · GET ?api=slots&days=30 → 체험OPEN 슬롯(체험OFF/수업/휴강/당일 컷오프 반영)
     · GET ?api=lookup → 이름·연락처로 웹 예약 조회
     · POST ?api=book / ?api=cancel (text/plain JSON) → 체험관리_예약DB 저장·취소
   - 더미 시간표·localStorage 예약 없음 — API 실패 시 오류 안내 + 다시 시도
     (35차: 마지막 성공 slots 응답만 'monkTrial.slots.v1:오늘' 키에 캐시해 두고 즉시 그린 뒤 뒤에서 갱신 — 예약 데이터 아님)
     (36차: book POST 60초 타임아웃 · 저장 중 시트 닫힘 보호 · 마감 시 '다른 시간 선택'·중복 시 '예약 조회' 버튼)
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  var BASE_TITLE = "몽크실용음악학원 · 1:1 무료체험 간편예약";
  var DOW = ["일", "월", "화", "수", "목", "금", "토"];
  var LAST_STEP = 3; // 0..3 → 4단계 (성별·목적은 4페이지 한 장)

  /* ── 과목별 미니 SVG 심볼 (1페이지 디자인 카드 · 사진 없음) ─────── */
  var SVG_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var ICONS = {
    "vocal": SVG_OPEN +
      '<rect x="9" y="2.6" width="6" height="11" rx="3"/>' +
      '<path d="M5.6 11a6.4 6.4 0 0 0 12.8 0"/><path d="M12 17.4v3.4"/><path d="M8.4 20.8h7.2"/></svg>',
    "vocal-f": SVG_OPEN +
      '<rect x="8.2" y="3" width="5.6" height="10.2" rx="2.8"/>' +
      '<path d="M4.8 11a6.1 6.1 0 0 0 12.2 0"/><path d="M10.9 17.1v3.7"/><path d="M7.4 20.8h7"/>' +
      '<path d="M17.6 4.8c.9.8.9 2.4 0 3.2"/><path d="M19.7 3.2c1.9 1.7 1.9 4.7 0 6.4"/></svg>',
    "jazz-piano": SVG_OPEN +
      '<rect x="3" y="6" width="18" height="12" rx="2.6"/>' +
      '<path d="M8 6v12M12 6v12M16 6v12"/>' +
      '<path d="M7 6h2v5.6H7zM11 6h2v5.6h-2zM15 6h2v5.6h-2z" fill="currentColor" stroke="none"/></svg>',
    "guitar": SVG_OPEN +
      '<g transform="rotate(34 12 12)">' +
      '<path d="M10.4 2.6h3.2v2.2h-3.2z"/><path d="M9.2 3.2h1.2M13.6 3.2h1.2"/><path d="M12 4.8v5.6"/>' +
      '<path d="M12 10.4c-2.9 0-3.8 2.1-3.8 3.4 0 .9.5 1.7 1.3 2.3-1.7.8-2.8 2.2-2.8 3.8 0 1.9 2.3 3 5.3 3s5.3-1.1 5.3-3c0-1.6-1.1-3-2.8-3.8.8-.6 1.3-1.4 1.3-2.3 0-1.3-.9-3.4-3.8-3.4Z"/>' +
      '<circle cx="12" cy="16.4" r="1.6"/><path d="M10.2 19.6h3.6"/>' +
      '</g></svg>',
    "bass": SVG_OPEN +
      '<g transform="rotate(-32 12 12)">' +
      '<path d="M10.4 1.8h3.2v2h-3.2z"/><path d="M9.2 2.3h1.2M13.6 2.3h1.2"/><path d="M12 3.8v8.4"/>' +
      '<path d="M12 11.8c-2.4 0-3.1 1.8-3.1 2.8 0 .8.4 1.4 1 1.9-1.4.7-2.3 1.9-2.3 3.2 0 1.6 1.9 2.6 4.4 2.6s4.4-1 4.4-2.6c0-1.3-.9-2.5-2.3-3.2.6-.5 1-1.1 1-1.9 0-1-.7-2.8-3.1-2.8Z"/>' +
      '<path d="M10.4 16.3h3.2M10.4 18h3.2"/>' +
      '</g></svg>',
    "drum": SVG_OPEN +
      '<circle cx="12" cy="14.2" r="6.4"/><circle cx="12" cy="14.2" r="2.2"/>' +
      '<ellipse cx="4.6" cy="6.2" rx="3.2" ry="1.2" transform="rotate(-18 4.6 6.2)"/><path d="M4.6 7.4v5.2"/>' +
      '<ellipse cx="19.4" cy="4.4" rx="3" ry="1.1" transform="rotate(14 19.4 4.4)"/><path d="M19.4 5.5v4.1"/>' +
      '<path d="M7.4 18.7 4.6 21.8M16.6 18.7l2.8 3.1"/></svg>',
    "saxophone": SVG_OPEN +
      '<path d="M3.6 4.4h3.4"/><path d="M7 4.4c0 2.3 1.3 3.8 3.6 4.3"/>' +
      '<path d="M10.6 8.7v6.5a3.5 3.5 0 0 0 7 0v-3.4"/>' +
      '<path d="M15.1 11.8c.5-1.9 1.4-3.6 2.5-4.9 1.1 1.3 2 3 2.5 4.9Z"/>' +
      '<path d="M10.6 10.9h2M10.6 12.9h1.7"/></svg>',
    "compose": SVG_OPEN +
      '<path d="M4 20l3.7-.8L19.2 7.7a1.9 1.9 0 0 0 0-2.7 1.9 1.9 0 0 0-2.7 0L5 16.5 4 20Z"/>' +
      '<path d="M14.2 7.2l2.7 2.7"/>' +
      '<circle cx="6.4" cy="6.2" r="1.5"/><path d="M7.9 6.2V2.5l3.5-.7"/></svg>',
    "midi": SVG_OPEN +
      '<rect x="2.6" y="8.6" width="18.8" height="11" rx="2.4"/>' +
      '<path d="M8 8.6v11M12.4 8.6v11M16.8 8.6v11"/>' +
      '<path d="M6.8 8.6h2.4v5.4H6.8zM11.2 8.6h2.4v5.4h-2.4zM15.6 8.6h2.4v5.4h-2.4z" fill="currentColor" stroke="none"/>' +
      '<circle cx="6.5" cy="4.4" r="1.3"/><path d="M6.5 5.7v2.9"/>' +
      '<circle cx="12" cy="4.4" r="1.3"/><path d="M12 5.7v2.9"/>' +
      '<circle cx="17.5" cy="4.4" r="1.3"/><path d="M17.5 5.7v2.9"/></svg>',
    "singer-songwriter": SVG_OPEN +
      '<g transform="translate(2.4 2.6) scale(.82)"><g transform="rotate(32 12 12)">' +
      '<path d="M10.4 2.6h3.2v2.2h-3.2z"/><path d="M9.2 3.2h1.2M13.6 3.2h1.2"/><path d="M12 4.8v5.6"/>' +
      '<path d="M12 10.4c-2.9 0-3.8 2.1-3.8 3.4 0 .9.5 1.7 1.3 2.3-1.7.8-2.8 2.2-2.8 3.8 0 1.9 2.3 3 5.3 3s5.3-1.1 5.3-3c0-1.6-1.1-3-2.8-3.8.8-.6 1.3-1.4 1.3-2.3 0-1.3-.9-3.4-3.8-3.4Z"/>' +
      '<circle cx="12" cy="16.4" r="1.6"/><path d="M10.2 19.6h3.6"/>' +
      '</g></g>' +
      '<circle cx="4.6" cy="5.8" r="1.4"/><path d="M6 5.8V2.2l2.8-.6"/></svg>',
    "admission": SVG_OPEN +
      '<path d="M2.8 9.2 12 4.8l9.2 4.4L12 13.6 2.8 9.2Z"/>' +
      '<path d="M6.5 11.2v4.2c0 1.5 2.5 2.8 5.5 2.8s5.5-1.3 5.5-2.8v-4.2"/>' +
      '<path d="M21.2 9.2v4.8"/></svg>'
  };

  var SUBJECTS = [
    {
      slug: "vocal", name: "보컬(남)", en: "VOCAL · MALE", img: "assets/img/vocal.jpg",
      alt: "보컬(남) VOCAL 과목 배너",
      tagline: "좋은 소리를 내는 방법! 호흡·발성부터",
      hookTitle: "좋은 소리를 내는 방법!",
      hookLines: ["기본적인 호흡·발성부터 음치 클리닉까지", "기본기는 탄탄하게! 고음을 내는 쉬운 방법까지 수업이 진행됩니다!"],
      desc: "호흡·발성의 이해부터 고음발성·퍼포먼스·녹음 모니터링까지 1:1로 지도해요.",
      slotSub: "30분 1:1 무료체험",
      curTitle: "보컬 커리큘럼",
      curSub: "1:1 레슨 → 호흡·발성 → 퍼포먼스 → 고음발성 → 녹음 → 보이스 클리닉",
      curNote: "몽크는 모든 수업룸에서 녹음수업이 가능해요. 녹음 모니터링으로 잘못된 습관과 보완할 부분을 명확히 짚고, 보이스 클리닉으로 고쳐 나가요.",
      cur: [
        { en: "Lesson", ko: "1:1 레슨", desc: "체계적인 개인레슨" },
        { en: "Technic", ko: "호흡·발성", desc: "호흡·발성의 이해" },
        { en: "Performance", ko: "퍼포먼스", desc: "테크닉을 적용" },
        { en: "Technic", ko: "고음발성", desc: "편안한 고음발성" },
        { en: "Recording", ko: "녹음수업", desc: "디테일한 모니터링" },
        { en: "Voice Clinic", ko: "보이스 클리닉", desc: "잘못된 버릇 진단" }
      ]
    },
    {
      slug: "vocal-f", name: "보컬(여)", en: "VOCAL · FEMALE", img: "assets/img/vocal-f.jpg",
      alt: "보컬(여) VOCAL 과목 배너",
      tagline: "좋은 소리를 내는 방법! 호흡·발성부터",
      hookTitle: "좋은 소리를 내는 방법!",
      hookLines: ["기본적인 호흡·발성부터 음치 클리닉까지", "기본기는 탄탄하게! 고음을 내는 쉬운 방법까지 수업이 진행됩니다!"],
      desc: "호흡·발성의 이해부터 고음발성·퍼포먼스·녹음 모니터링까지 1:1로 지도해요.",
      slotSub: "30분 1:1 무료체험",
      curTitle: "보컬 커리큘럼",
      curSub: "1:1 레슨 → 호흡·발성 → 퍼포먼스 → 고음발성 → 녹음 → 보이스 클리닉",
      curNote: "몽크는 모든 수업룸에서 녹음수업이 가능해요. 녹음 모니터링으로 잘못된 습관과 보완할 부분을 명확히 짚고, 보이스 클리닉으로 고쳐 나가요.",
      cur: [
        { en: "Lesson", ko: "1:1 레슨", desc: "체계적인 개인레슨" },
        { en: "Technic", ko: "호흡·발성", desc: "호흡·발성의 이해" },
        { en: "Performance", ko: "퍼포먼스", desc: "테크닉을 적용" },
        { en: "Technic", ko: "고음발성", desc: "편안한 고음발성" },
        { en: "Recording", ko: "녹음수업", desc: "디테일한 모니터링" },
        { en: "Voice Clinic", ko: "보이스 클리닉", desc: "잘못된 버릇 진단" }
      ]
    },
    {
      slug: "jazz-piano", name: "재즈피아노", en: "JAZZ PIANO", img: "assets/img/jazz-piano.jpg",
      alt: "재즈피아노 JAZZ PIANO 과목 배너",
      tagline: "바이엘 NO, 코드 반주법부터 즉흥연주까지",
      hookTitle: "어릴적 부터 친숙한 피아노",
      hookLines: ["좋아하는 곡을 직접 피아노로 연주해보며 뿌듯함과 행복을 느껴보세요!", "기본적인 악보보는 법, 가요·CCM 반주법과 연주곡까지 수업이 진행됩니다!"],
      desc: "바이엘 대신 좋아하는 곡의 코드 반주법부터 시작해 화성학·카피·즉흥연주까지 1:1로 이어가요.",
      slotSub: "30분 1:1 무료체험",
      curTitle: "재즈피아노 커리큘럼",
      curSub: "테크닉 → 리딩 → 반주법 → 카피 → 즉흥연주 → 녹음",
      curNote: "어렸을 때 배운 바이엘로 돌아가지 않아요. 좋아하는 음악의 코드 반주법을 먼저 배우며 멜로디·양손 분리·즉흥 솔로까지 자연스럽게 이어갑니다.",
      cur: [
        { en: "Lesson", ko: "테크닉 1:1 레슨", desc: "악기의 기본부터 다양한 테크닉" },
        { en: "Reading", ko: "리딩", desc: "음표·쉼표, 악보 보는 법" },
        { en: "Chord", ko: "반주법", desc: "화성학을 통한 반주법 수업" },
        { en: "Cover", ko: "카피수업", desc: "곡 카피를 통한 실력 향상" },
        { en: "Improvisation", ko: "즉흥연주", desc: "애드립·솔로 즉흥연주 실력 향상" },
        { en: "Recording", ko: "녹음수업", desc: "디테일한 모니터링으로 실력 향상" }
      ]
    },
    {
      slug: "guitar", name: "기타", en: "GUITAR", img: "assets/img/guitar.jpg",
      alt: "기타 GUITAR 과목 배너",
      tagline: "코드 암기 NO, 주법·리듬으로 실용 연주",
      hookTitle: "주위에서 흔히 봐왔던 기타",
      hookLines: ["잘 치는 친구를 보며 언젠가 배워야지 생각했었다면 지금 시작하세요!", "기본적인 연주법과 코드반주법, 일렉연주곡 등 체계적인 수업이 진행됩니다!"],
      desc: "어쿠스틱·일렉·클래식 모두 가능해요. 모든 코드를 외우지 않아도 주법과 리듬변형으로 실용적으로 연주해요.",
      slotSub: "30분 1:1 무료체험",
      curTitle: "기타 커리큘럼",
      curSub: "테크닉 → 리딩 → 반주법 → 카피 → 즉흥연주 → 녹음",
      curNote: "기타가 없어도 학원에 비치된 악기로 수업과 연습이 모두 가능해요. 어쿠스틱·일렉·클래식 모두 키즈부터 성인까지 1:1로 배울 수 있어요.",
      cur: [
        { en: "Lesson", ko: "테크닉 1:1 레슨", desc: "악기의 기본부터 다양한 테크닉" },
        { en: "Reading", ko: "리딩", desc: "음표·쉼표, 악보 보는 법" },
        { en: "Chord", ko: "반주법", desc: "화성학을 통한 반주법 수업" },
        { en: "Cover", ko: "카피수업", desc: "곡 카피를 통한 실력 향상" },
        { en: "Improvisation", ko: "즉흥연주", desc: "애드립·솔로 즉흥연주 실력 향상" },
        { en: "Recording", ko: "녹음수업", desc: "디테일한 모니터링으로 실력 향상" }
      ]
    },
    {
      slug: "bass", name: "베이스", en: "BASS", img: "assets/img/bass.jpg",
      alt: "베이스 BASS 과목 배너",
      tagline: "리듬·그루브의 중심, 카피부터 즉흥연주까지",
      hookTitle: "음악의 중심을 잡아주는 중요한 악기",
      hookLines: ["저음역대의 매력적인 사운드, 화려한 슬랩연주까지", "기본연주법과 다양한 리듬을 배우고 곡에 접목하면서 베이스의 매력에 빠져보세요"],
      desc: "베이스 전공 강사와 주 1회(월 4회) 1:1 레슨 — 화성학 기반 반주법부터 카피·즉흥연주까지 단계별로 배워요.",
      slotSub: "30분 1:1 무료체험",
      curTitle: "베이스 커리큘럼",
      curSub: "테크닉 → 리딩 → 반주법 → 카피 → 즉흥연주 → 녹음",
      curNote: "베이스 전공 강사가 악기의 기본 테크닉부터 리딩·반주법·카피·즉흥연주·녹음까지 1:1로 지도해요. 매주 앙상블 수업으로 합주 경험도 쌓아요.",
      cur: [
        { en: "Lesson", ko: "테크닉 1:1 레슨", desc: "악기의 기본부터 다양한 테크닉" },
        { en: "Reading", ko: "리딩", desc: "음표·쉼표, 악보 보는 법" },
        { en: "Chord", ko: "반주법", desc: "화성학을 통한 반주법 수업" },
        { en: "Cover", ko: "카피수업", desc: "곡 카피를 통한 실력 향상" },
        { en: "Improvisation", ko: "즉흥연주", desc: "애드립·솔로 즉흥연주 실력 향상" },
        { en: "Recording", ko: "녹음수업", desc: "디테일한 모니터링으로 실력 향상" }
      ]
    },
    {
      slug: "drum", name: "드럼", en: "DRUM", img: "assets/img/drum.jpg",
      alt: "드럼 DRUM 과목 배너",
      tagline: "좋아하는 노래에 맞춰 연주, 필인·스트레스 해소",
      hookTitle: "공연장의 드럼을 보고 가슴이 뛴 적이 있으신가요?",
      hookLines: ["기본적인 연주법과 악보보는법, 다양한 리듬·필인을 배우게 됩니다.", "좋아하는 노래에 맞춰 직접 연주하면서 스트레스를 날려보세요"],
      desc: "드럼 전공 강사가 기본 연주부터 리듬이론·필인·솔로·녹음까지 1:1로 지도해요.",
      slotSub: "30분 1:1 무료체험",
      curTitle: "드럼 커리큘럼",
      curSub: "테크닉 → 리딩 → 반주법 → 카피 → 즉흥연주 → 녹음",
      curNote: "드럼 전공 강사가 주 1회(월 4회) 1:1로 지도해요. 학원에 드럼이 11대 준비되어 있고, 365일 연습실에서 자유롭게 연습할 수 있어요.",
      cur: [
        { en: "Lesson", ko: "테크닉 1:1 레슨", desc: "악기의 기본부터 다양한 테크닉" },
        { en: "Reading", ko: "리딩", desc: "음표·쉼표, 악보 보는 법" },
        { en: "Chord", ko: "반주법", desc: "리듬이론을 통한 반주법 수업" },
        { en: "Cover", ko: "카피수업", desc: "곡 카피를 통한 실력 향상" },
        { en: "Improvisation", ko: "즉흥연주", desc: "필인·솔로 등 즉흥연주 실력 향상" },
        { en: "Recording", ko: "녹음수업", desc: "디테일한 모니터링으로 실력 향상" }
      ]
    },
    {
      slug: "saxophone", name: "색소폰", en: "SAXOPHONE", img: "assets/img/saxophone.jpg",
      alt: "색소폰 SAXOPHONE 과목 배너",
      badge: "입시반",
      tagline: "입시반 전용 · 예고·예대 1:1 레벨테스트·상담",
      hookTitle: "부드럽고 매력적인 사운드",
      hookLines: ["색소폰의 소리에 대한 원리와 운지법, 복식호흡과 앙부쉬르, 롱톤 등", "기본적인 악보보는법 부터 각종 스케일까지 테크닉과 녹음수업까지 진행합니다!"],
      desc: "강사님과 1:1 레벨테스트 및 입시 상담 30분 — 색소폰 입시반은 예고·예대 전공을 꿈꾸는 학생을 위한 과정이에요.",
      slotSub: "30분 1:1 레벨테스트 및 입시 상담 · 입시반",
      trialTitle: "1:1 레벨테스트 및 입시 상담이 진행됩니다.",
      trialSub: "레벨테스트·상담 후 등록은 자유롭게 결정하세요! (색소폰 입시반)",
      curTitle: "색소폰 입시반 레벨테스트·수업 안내",
      curSub: "레벨테스트·입시 상담 30분 → 적성·수준 체크 → 예비반 → 기초반 → 정규반",
      curTag: "입시반",
      curNote: "색소폰은 입시반 전용으로 운영해요. 1:1 레벨테스트 및 입시 상담은 등록 전 적성과 수업 방식을 체크해 보는 30분 수업이고, 이후 예비반 → 기초반 → 정규반 순서로 레벨별 맞춤수업과 앙상블이 이어집니다.",
      cur: [
        { en: "Test", ko: "1:1 레벨테스트·입시 상담", desc: "강사님과 30분 레벨테스트 및 상담" },
        { en: "Check", ko: "적성·수준 체크", desc: "등록 전 적성과 수업 방식 체크" },
        { en: "Lesson", ko: "1:1 개인레슨", desc: "기본 주법부터 다양한 테크닉" },
        { en: "Admission", ko: "입시반", desc: "예고·예대 전공을 꿈꾸는 학생" },
        { en: "Program", ko: "입시 공통프로그램", desc: "온라인 영상일지 · 레벨별 앙상블" },
        { en: "Free", ko: "등록 자유 결정", desc: "레벨테스트·상담 후 부담 없이 결정" }
      ]
    },
    {
      slug: "compose", name: "작곡", en: "COMPOSE", img: "assets/img/compose.jpg",
      alt: "작곡 COMPOSITION 과목 배너",
      tagline: "피아노·이론 + AI 시대에 맞춘 미디 수업 병행",
      hookTitle: "나만의 곡을 만들어 보자!",
      hookLines: ["피아노작곡 수업을 통해서 나만의 멋진 곡을 만들어보세요!", "피아노·이론 수업과 함께, AI 시대에 맞춘 미디 수업도 병행됩니다!"],
      desc: "피아노 작곡·이론·화성학을 바탕으로 AI 시대에 맞춘 미디 수업까지 함께하며 내 곡을 완성해요.",
      slotSub: "30분 1:1 무료체험",
      curTitle: "작곡 커리큘럼",
      curSub: "1:1 레슨 → 작곡 → 작사 → 편곡 → 화성학 → 미디(병행)",
      curNote: "피아노 작곡·이론을 바탕으로 작곡·작사·편곡·화성학을 1:1로 배우고, AI 시대에 맞춘 미디 수업도 함께 진행해요. 디지털 싱글 앨범 발매까지 지원합니다.",
      cur: [
        { en: "Lesson", ko: "1:1 레슨", desc: "체계적인 개인레슨" },
        { en: "Compose", ko: "작곡", desc: "이론을 통한 작곡 수업" },
        { en: "Lyric", ko: "작사", desc: "음악을 이해·분석하여 작사 능력 향상" },
        { en: "Arrange", ko: "편곡", desc: "음악의 특징·흐름을 이해하여 편곡 진행" },
        { en: "Harmonics", ko: "화성학", desc: "작곡을 위한 이론 수업" },
        { en: "MIDI", ko: "미디수업", desc: "AI 시대에 맞춘 미디 수업 병행" }
      ]
    },
    {
      slug: "midi", name: "미디", en: "MIDI", img: "assets/img/midi.jpg",
      alt: "미디 MIDI 과목 배너",
      tagline: "DAW 기초부터 비트메이킹·신디사이징",
      hookTitle: "비트메이킹부터 프로듀싱까지",
      hookLines: ["시퀀서 프로그램을 통한 쉽고 체계적인 미디수업", "HIP-HOP, EDM, R&B 등 다양한 장르의 작곡수업을 진행합니다."],
      desc: "DAW의 이해부터 미디작곡·비트메이킹·샘플링·탑라이너·신디사이징까지 1:1로 실습해요.",
      slotSub: "30분 1:1 무료체험",
      curTitle: "미디 커리큘럼",
      curSub: "1:1 레슨 → 미디작곡 → 비트메이킹 → 샘플링 → 탑라이너 → 신디사이징",
      curNote: "DAW의 이해부터 시작해 비트메이킹·샘플링·탑라이너·신디사이징까지 1:1 실습으로 이어가요. 작곡·싱어송라이터 수업과 연계해 디지털 싱글 발매까지 지원합니다.",
      cur: [
        { en: "Lesson", ko: "1:1 레슨", desc: "체계적인 개인레슨" },
        { en: "Produce", ko: "미디작곡", desc: "DAW의 이해, 작곡" },
        { en: "Beat Making", ko: "비트메이킹", desc: "다양한 리듬 메이킹" },
        { en: "Sampling", ko: "샘플링", desc: "샘플링 수업" },
        { en: "Topliner", ko: "탑라이너", desc: "멜로디 작곡 향상" },
        { en: "Synthesizing", ko: "신디사이징", desc: "사운드 디자인 수업" }
      ]
    },
    {
      slug: "singer-songwriter", name: "싱어송라이터", en: "SINGER-SONGWRITER", img: "assets/img/singer-songwriter.jpg",
      alt: "싱어송라이터 SINGER SONGWRITER 과목 배너",
      tagline: "작곡(피아노/기타) + 보컬 통합 레슨",
      hookTitle: "작사·작곡과 보컬, 두 마리 토끼를 한 번에!",
      hookLines: ["내가 쓴 노래를 내 목소리로 직접 불러보세요!", "피아노·기타로 작사·작곡·편곡을 배우고 호흡·발성·퍼포먼스까지 한 번에!", "나만의 곡 완성부터 디지털 싱글 음원 발매까지 이어집니다!"],
      desc: "작곡(피아노 or 기타)과 보컬을 함께 배워요. 작곡·작사·편곡·화성학·미디 + 호흡·발성·퍼포먼스·녹음.",
      slotSub: "30분 1:1 무료체험",
      curTitle: "싱어송라이터 커리큘럼",
      curSub: "작곡 수업(피아노 or 기타) + 보컬 수업 — 두 트랙을 함께",
      curNote: "보컬·싱어송라이터는 오디션과 연계해 기획사 내방 오디션, 영상·이메일 오디션 기회를 드려요. 영상 제작과 디지털 싱글 앨범 발매도 지원합니다.",
      cur: [
        { en: "Lesson", ko: "작곡 1:1 레슨", desc: "피아노 or 기타로 체계적인 개인레슨" },
        { en: "Compose", ko: "작곡·작사", desc: "이론을 통한 작곡, 음악 분석 작사" },
        { en: "Arrange", ko: "편곡·화성학", desc: "음악의 특징·흐름을 이해한 편곡" },
        { en: "MIDI", ko: "미디수업", desc: "미디 수업 병행, 수준 높은 결과물" },
        { en: "Vocal", ko: "호흡·발성·고음발성", desc: "호흡·발성의 이해, 편안한 고음발성" },
        { en: "Recording", ko: "녹음·퍼포먼스", desc: "테크닉 적용 · 모니터링 · 보이스 클리닉" }
      ]
    },
    {
      slug: "admission", name: "입시상담예약", en: "ADMISSION", img: "assets/img/admission.jpg",
      alt: "입시상담예약 과목 배너",
      badge: "입시 전용",
      admission: true,
      tagline: "원장님 직접 레벨테스트·상담 · 예비반→기초반→정규반",
      hookTitle: "원장님께서 직접 테스트 및 상담을 진행합니다",
      hookLines: ["전공·레벨을 직접 테스트하고, 남은 일정에 맞춘 1:1 입시 로드맵을 함께 세웁니다.", "예비반 → 기초반 → 정규반 · 온라인 영상일지 · 레벨별 맞춤수업 · 앙상블", "기획사 내방·영상·이메일 오디션 연계"],
      desc: "실용음악 입시 준비생을 위한 1:1 레벨테스트 및 입시 상담이에요. 원장님이 직접 테스트하고 상담하며, 전공과 레벨·남은 일정을 함께 점검합니다.",
      slotSub: "원장님 1:1 레벨테스트 및 입시 상담 40분",
      trialTitle: "원장님께서 직접 테스트 및 상담을 진행합니다.",
      trialSub: "원장님 테스트·상담 후 등록은 자유롭게 결정하세요! (입시·오디션)",
      curTitle: "입시 커리큘럼",
      curSub: "원장님 직접 테스트·상담 · 예비반 → 기초반 → 정규반 · 온라인 영상일지 · 앙상블 · 모의고사",
      curTag: "6단계",
      curNote: "원장님께서 직접 테스트 및 상담을 진행합니다. 예비반 → 기초반 → 정규반 순서로 레벨별 맞춤수업·온라인 영상일지·공통프로그램·레벨별 앙상블까지 체계적으로 이어지는 몽크 입시 시스템이에요.",
      cur: [
        { en: "Test", ko: "원장님 직접 테스트·상담", desc: "전공·레벨 진단, 1:1 맞춤 입시 로드맵" },
        { en: "Level 1", ko: "예비반", desc: "입시 가능성 검토" },
        { en: "Level 2", ko: "기초반", desc: "기초·이론·전공 기반 다지기" },
        { en: "Level 3", ko: "정규반", desc: "실전 입시 커리큘럼 · 레벨별 맞춤수업" },
        { en: "Journal", ko: "온라인 영상일지", desc: "영상일지 기록 · 앙상블·모의고사" },
        { en: "Program", ko: "입시 공통프로그램", desc: "월말평가·모의고사 · 기획사 오디션 연계" }
      ]
    }
  ];

  var PURPOSES = [
    { key: "hobby", emoji: "🎵", label: "취미로 즐겁게" },
    { key: "first", emoji: "🌱", label: "완전 처음이에요" },
    { key: "exam", emoji: "🎓", label: "입시 준비" },
    { key: "audition", emoji: "🎤", label: "오디션 준비" },
    { key: "custom", emoji: "🎸", label: "기타·직접 입력" }
  ];

  var SUBJ_BY_SLUG = {};
  SUBJECTS.forEach(function (s) { SUBJ_BY_SLUG[s.slug] = s; });
  var ALIAS = {
    vocal_m: "vocal", vocal_male: "vocal",
    vocal_f: "vocal-f", vocal_female: "vocal-f",
    piano: "jazz-piano", jazzpiano: "jazz-piano",
    drums: "drum", sax: "saxophone", composition: "compose", songwriting: "compose",
    singer: "singer-songwriter", admission_consult: "admission", "입시상담예약": "admission", "입시상담": "admission"
  };

  function bySlug(slug) { return SUBJ_BY_SLUG[slug] || SUBJECTS[0]; }
  /* 입시 전용 페이지(입시상담예약·색소폰 입시반) — '무료체험' 대신 '1:1 레벨테스트 및 입시 상담' 표현 */
  function isExamOnly(s) { return !!s && (s.slug === "admission" || s.slug === "saxophone"); }
  function examBadge(s) { return s && s.slug === "admission" ? "입시 상담" : "레벨테스트·상담"; }
  function resolveSlug(raw) {
    if (!raw) return null;
    var s = String(raw).trim().toLowerCase();
    if (SUBJ_BY_SLUG[s]) return s;
    if (ALIAS[s]) return ALIAS[s];
    return null;
  }

  /* ── 도구 ─────────────────────────────────────────────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  /* KST(Asia/Seoul) 기준 날짜·시각 — 기기 시간대와 무관하게 한국 달력 기준 */
  function kstParts(ms) { return new Date((ms == null ? Date.now() : ms) + 9 * 3600 * 1000); }
  function kstTodayKey(ms) { var k = kstParts(ms); return k.getUTCFullYear() + "-" + pad(k.getUTCMonth() + 1) + "-" + pad(k.getUTCDate()); }
  function today0() { var k = kstParts(); return new Date(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function keyOf(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parseKey(k) { var p = String(k).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
  function dayDiff(k) { return daysBetween(today0(), parseKey(k)); }
  function fmtLong(k) { var d = parseKey(k); return (d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + DOW[d.getDay()] + ")"; }
  function fmtDot(k, t) { var d = parseKey(k); return (d.getMonth() + 1) + "/" + d.getDate() + "(" + DOW[d.getDay()] + ")" + (t ? " " + t : ""); }
  function dayLabel(k) {
    var d = parseKey(k), df = dayDiff(k);
    if (df === 0) return "오늘(" + DOW[d.getDay()] + ")";
    if (df === 1) return "내일(" + DOW[d.getDay()] + ")";
    return (d.getMonth() + 1) + "/" + d.getDate() + "(" + DOW[d.getDay()] + ")";
  }
  function formatPhone(v) {
    var d = String(v || "").replace(/\D/g, "").slice(0, 11);
    if (d.length > 7) return d.slice(0, 3) + "-" + d.slice(3, 7) + "-" + d.slice(7);
    if (d.length > 3) return d.slice(0, 3) + "-" + d.slice(3);
    return d;
  }
  function supportsVT() {
    return !!(document.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function transition(fn) {
    if (supportsVT()) {
      try { document.startViewTransition(fn); return; } catch (e) {}
    }
    fn();
  }

  /* ═══════════════════════════════════════════════════════════════════
     실시간 예약 API — 몽크관리 GAS(/exec) 실연동
     · GET  ?api=slots&days=30     → { ok, rev, from, to, now, slots:{slug:{date:[{t,teacherId,teacherName,lead}]}} }
       (체험OPEN만 노출 · 체험OFF/수업/휴강/기존 체험/당일 컷오프 반영. lead:240은 첫 수업 이전 4시간 컷오프 표시)
     · GET  ?api=lookup&name&phone → { ok, count, bookings:[{key,date,time,subjectSlug,subjectLabel,teacherName,cancelled,registered}] }
     · POST ?api=book   (Content-Type: text/plain, JSON 문자열) → 체험관리_예약DB 저장 + 체험등록 자동 실행
     · POST ?api=cancel (Content-Type: text/plain, JSON 문자열) → 웹 예약 취소(미등록 예약만)
     ═══════════════════════════════════════════════════════════════════ */
  var API_BASE = "https://script.google.com/macros/s/AKfycbzSvcAJbaEMUuTPrZBY3LOa3CG9TmNL_yCKDEJhu2YJtlAZH4AoClnVfsz5kx6iW2jNMg/exec";
  var SLOT_DAYS = 30;
  var SLOT_FRESH_MS = 60000;
  var API_TIMEOUT_MS = 15000;
  /* 36차: 예약 저장(book)은 서버가 체험등록·알림메일까지 처리해 오래 걸릴 수 있어 따로 넉넉히 */
  var BOOK_TIMEOUT_MS = 60000;
  var CANCEL_TIMEOUT_MS = 30000;
  var live = { slots: null, at: 0, loading: false, error: "", promise: null, fromCache: false };
  /* 35차 · 마지막 성공 slots 응답을 오늘 날짜 키로 저장 — 다음 방문에 0초대 바로 그리고 뒤에서 조용히 갱신(SWR) */
  var SLOT_CACHE_PREFIX = "monkTrial.slots.v1:";
  function slotCacheKey() { return SLOT_CACHE_PREFIX + kstTodayKey(); }
  function slotsUrl() { return API_BASE + "?api=slots&days=" + SLOT_DAYS + "&_=" + Date.now(); }
  function readSlotCache() {
    try {
      var raw = null;
      try { raw = window.localStorage.getItem(slotCacheKey()); } catch (e0) { return null; }
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || data.ok !== true || !data.slots || typeof data.slots !== "object") return null;
      return data;
    } catch (e) { return null; }
  }
  function writeSlotCache(data) {
    try {
      var key = slotCacheKey();
      window.localStorage.setItem(key, JSON.stringify(data));
      /* 날짜가 바뀌어 더 이상 쓰지 않는 이전 키 삭제 */
      for (var i = window.localStorage.length - 1; i >= 0; i--) {
        var k = window.localStorage.key(i);
        if (k && k.indexOf(SLOT_CACHE_PREFIX) === 0 && k !== key) window.localStorage.removeItem(k);
      }
    } catch (e) {}
  }
  function hydrateSlotCache() {
    var d = readSlotCache();
    if (!d) return;
    live.slots = d;
    live.at = 0; /* 캐시는 즉시 보여 주고, 최신 응답은 항상 뒤에서 다시 받는다 */
    live.fromCache = true;
  }
  function isRefreshingFromCache() { return !!(live.loading && live.fromCache && live.slots); }
  function refreshDotHTML() { return '<i aria-hidden="true"></i>최신 시간표 확인 중…'; }
  /* index.html <head> 인라인 스크립트가 먼저 시작한 slots 요청을 한 번만 이어받는다 */
  function takeBootSlotsFetch() {
    var b = window.__monkTrialSlotsBoot;
    if (!b || b.taken || !b.p) return null;
    b.taken = true;
    return Promise.resolve(b.p).then(function (res) {
      if (!res || !res.ok) throw new Error("http " + (res && res.status));
      return res.text();
    }).then(function (txt) {
      var data;
      try { data = JSON.parse(txt); } catch (e) { throw new Error("bad_json"); }
      return data;
    });
  }
  function withTimeout(promise, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error("timeout"));
      }, ms);
      Promise.resolve(promise).then(function (v) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(v);
      }, function (err) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(err || new Error("network"));
      });
    });
  }

  function apiFetch(url, opts, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        if (ctrl) { try { ctrl.abort(); } catch (e) {} }
        reject(new Error("timeout"));
      }, timeoutMs || API_TIMEOUT_MS);
      var o = {};
      if (opts) for (var k in opts) if (Object.prototype.hasOwnProperty.call(opts, k)) o[k] = opts[k];
      if (ctrl) o.signal = ctrl.signal;
      fetch(url, o).then(function (res) {
        if (!res.ok) throw new Error("http " + res.status);
        return res.text();
      }).then(function (txt) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        var data;
        try { data = JSON.parse(txt); } catch (e) { reject(new Error("bad_json")); return; }
        resolve(data);
      }).catch(function (err) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(err || new Error("network"));
      });
    });
  }
  /* POST는 CORS preflight를 피하려고 Content-Type: text/plain + JSON.stringify(...) (GAS doPost 규격) */
  function apiPost(api, payload, timeoutMs) {
    var body = {};
    if (payload) for (var k in payload) if (Object.prototype.hasOwnProperty.call(payload, k)) body[k] = payload[k];
    body.api = api;
    return apiFetch(API_BASE + "?api=" + encodeURIComponent(api) + "&_=" + Date.now(), {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
      cache: "no-store"
    }, timeoutMs);
  }
  function apiErrorText(err) {
    var msg = String((err && err.message) || err || "").trim();
    if (/timeout/i.test(msg)) return "응답이 늦어 연결을 끊었어요. 잠시 후 다시 시도해 주세요.";
    if (/Failed to fetch|NetworkError|network|http \d+|abort/i.test(msg)) return "연결이 원활하지 않았어요. 잠시 후 다시 시도해 주세요.";
    if (/bad_json/i.test(msg)) return "응답을 읽지 못했어요. 잠시 후 다시 시도해 주세요.";
    return msg || "잠시 후 다시 시도해 주세요.";
  }

  /* 실시간 시간표 불러오기 — 실패해도 더미로 대체하지 않고 오류 안내 + 다시 시도 버튼을 보여 준다 */
  function loadSlots(force) {
    if (live.loading && live.promise) {
      if (!force) return live.promise;
      /* 강제 새로고침(예약·취소 직후)은 진행 중인 응답이 아니라 그다음 새 응답을 받아야 한다 */
      return live.promise.then(function () { return loadSlots(true); });
    }
    if (!force && live.slots && (Date.now() - live.at) < SLOT_FRESH_MS) return Promise.resolve(live.slots);
    live.loading = true;
    live.error = "";
    var boot = takeBootSlotsFetch();
    var req = boot ? withTimeout(boot, API_TIMEOUT_MS).catch(function () {
      /* 조기 요청이 실패하면 일반 요청으로 한 번 더 시도 */
      return apiFetch(slotsUrl(), { method: "GET", cache: "no-store" });
    }) : apiFetch(slotsUrl(), { method: "GET", cache: "no-store" });
    live.promise = req.then(function (data) {
      if (!data || data.ok !== true || !data.slots || typeof data.slots !== "object") throw new Error((data && data.error) || "bad_response");
      live.slots = data;
      live.at = Date.now();
      live.loading = false;
      live.promise = null;
      live.error = "";
      live.fromCache = false;
      writeSlotCache(data);
      onSlotsChanged();
      return data;
    }).catch(function (err) {
      live.loading = false;
      live.promise = null;
      live.error = apiErrorText(err);
      refreshSlotViews();
      return null;
    });
    refreshSlotViews();
    return live.promise;
  }
  function isDirectEntry() { return !!(state.entry && state.entry.direct && state.date && state.time); }

  function refreshSlotViews() {
    if (state.view !== "book" || !state.subject) return;
    var s = bySlug(state.subject);
    if (isExamOnly(s)) { applyExamNotice(s); return; }
    renderQuick();
    renderDates();
    renderSlots();
    renderCta();
    renderSheetContext();
  }
  function onSlotsChanged() {
    if (state.view !== "book" || !state.subject) return;
    var s = bySlug(state.subject);
    if (isExamOnly(s)) { applyExamNotice(s); return; }
    if (!isDirectEntry()) {
      if (!state.date || !dayHasSlots(s, state.date)) {
        var nd = nearestOpenDate(s);
        if (nd) state.date = nd;
      }
      if (state.time && openTimes(s, state.date).indexOf(state.time) < 0 && !isSheetOpen()) state.time = null;
    }
    refreshSlotViews();
  }

  /* 실시간 슬롯 조회 — GET ?api=slots 응답의 slots[slug][YYYY-MM-DD] = [{t,teacherId,teacherName,lead}] */
  function slotListFor(slug, key) {
    if (!live.slots || !live.slots.slots) return [];
    var byDate = live.slots.slots[slug];
    if (!byDate) return [];
    var arr = byDate[key];
    return Array.isArray(arr) ? arr : [];
  }
  /* 같은 시각에 여러 강사가 열려 있으면 한 칸으로 묶는다(예약 시 서버가 규칙에 따라 강사 자동 선택, teacherId를 보내면 그 강사) */
  function slotGroupsFor(slug, key) {
    var arr = slotListFor(slug, key), map = {}, out = [];
    for (var i = 0; i < arr.length; i++) {
      var x = arr[i];
      if (!x || !x.t) continue;
      var g = map[x.t];
      if (!g) { g = map[x.t] = { t: x.t, teachers: [] }; out.push(g); }
      g.teachers.push(x);
    }
    out.sort(function (a, b) { return a.t.localeCompare(b.t); });
    return out;
  }
  function openTimes(subj, key) {
    return slotGroupsFor(subj.slug, key).map(function (g) { return g.t; });
  }
  function dayHasSlots(subj, key) { return openTimes(subj, key).length > 0; }
  /* 실시간 API 기간(오늘~+30일) — 서버가 준 from/to를 쓴다 */
  function dateRange() {
    var fromK, toK;
    if (live.slots && live.slots.from && live.slots.to) { fromK = live.slots.from; toK = live.slots.to; }
    else { var t = today0(); fromK = keyOf(t); toK = keyOf(addDays(t, SLOT_DAYS)); }
    var a = parseKey(fromK), b = parseKey(toK), out = [];
    for (var d = a; d <= b; d = addDays(d, 1)) out.push(d);
    return out;
  }
  function nearestOpenDate(subj) {
    if (!live.slots) return null;
    var arr = dateRange();
    for (var i = 0; i < arr.length; i++) { var k = keyOf(arr[i]); if (openTimes(subj, k).length > 0) return k; }
    return null;
  }
  function fastestSlot(subj) {
    if (!live.slots) return null;
    var arr = dateRange();
    for (var i = 0; i < arr.length; i++) {
      var k = keyOf(arr[i]); var ot = openTimes(subj, k);
      if (ot.length) return { date: k, time: ot[0] };
    }
    return null;
  }
  function teacherNameFor(dateKey, time, teacherId) {
    var arr = slotListFor(state.subject, dateKey);
    for (var i = 0; i < arr.length; i++) {
      var x = arr[i];
      if (!x || x.t !== time) continue;
      if (!teacherId || x.teacherId === teacherId || x.teacherName === teacherId) return x.teacherName || "";
    }
    return "";
  }
  /* 관리자 체험등록 링크의 teacherId(또는 teacher 이름) → 실시간 슬롯의 teacherId */
  function resolveTeacherId(slug, dateKey, time, raw) {
    if (!raw) return "";
    var arr = slotListFor(slug, dateKey);
    for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].t === time && arr[i].teacherId === raw) return raw;
    for (var j = 0; j < arr.length; j++) if (arr[j] && arr[j].t === time && arr[j].teacherName === raw) return arr[j].teacherId;
    return raw;
  }


  /* ── 상태 ─────────────────────────────────────────────────────── */
  function blankForm() { return { name: "", phone: "", birth: "", gender: "", purposeKey: "", custom: "", isParent: false }; }
  var state = {
    view: "home", subject: null, date: null, time: null,
    step: 0, form: blankForm(), doneBooking: null, submitting: false,
    selectedPlan: null, teacherId: null, entry: null
  };
  var savedHomeScroll = 0;
  var calView = null; /* 데스크톱 한 달 달력이 보고 있는 달 {y, m} */

  function validName() { return state.form.name.trim().length >= 2; }
  function phoneDigits() { return state.form.phone.replace(/\D/g, ""); }
  function validPhone() { var d = phoneDigits(); return d.length >= 10 && d.length <= 11 && d.charAt(0) === "0"; }
  function validBirth() {
    if (!/^\d{4}$/.test(state.form.birth)) return false;
    var y = parseInt(state.form.birth, 10);
    var cur = new Date().getFullYear();
    return y >= 1930 && y <= cur - 3;
  }
  function validGender() { return state.form.gender === "male" || state.form.gender === "female"; }
  function genderLabel() {
    if (state.form.gender === "male") return "남성";
    if (state.form.gender === "female") return "여성";
    return "";
  }
  function validPurpose() {
    if (state.form.purposeKey === "custom") return state.form.custom.trim().length >= 1;
    return !!state.form.purposeKey;
  }
  function purposeLabel() {
    if (state.form.purposeKey === "custom") return state.form.custom.trim();
    for (var i = 0; i < PURPOSES.length; i++) if (PURPOSES[i].key === state.form.purposeKey) return PURPOSES[i].label;
    return "";
  }

  /* ═══════════════════════════════════════════════════════════════════
     몽크 웰컴 카드 테마 엔진 — 관리자 1번 카드에서 그대로 이식
     · 40종 팔레트 [배경, 글자, 소프트, 액센트, 베이스]
     · 30가지 악기 모티프 × 5가지 프레임 = 150가지 아트워크
     · 포인트 색은 테마마다 딥 그린·플럼·골드·버건디·네이비·코코아로 다채롭게 매칭
     ═══════════════════════════════════════════════════════════════════ */
  var T_PALETTES = [["#302b40","#ffffff","#d4c9eb","#e9c88e","#493e61"],["#24483f","#fff9ed","#c7dccf","#e6c58e","#365b50"],["#cdbd9e","#40362d","#594936","#913f35","#e5d8be"],["#263d5b","#fff","#c5d5e7","#e5bf86","#354e70"],["#49313e","#fff7ee","#e8cbd8","#f5c1a2","#644454"],["#343d43","#f8f9f2","#c9d4d6","#eed1a0","#4c5960"],["#e5dfe9","#382d48","#5e4d74","#a54758","#f3edf6"],["#60483a","#fff8ed","#eddbcb","#edba90","#80604d"],["#334d52","#fff","#d1e5e7","#e8c8a0","#46656a"],["#e8ddd1","#49382f","#675345","#ac4948","#f4ede3"],["#392c58","#fff","#e0d7f5","#f2ce8e","#514375"],["#415b4b","#fffaf0","#dce9d9","#e7c894","#597762"],["#244355","#f7faff","#ccdde7","#b7e4db","#365d70"],["#6a3940","#fff8ef","#f2d6d3","#f0cf97","#874e55"],["#d9e3dd","#263d35","#4a665a","#a44349","#edf4ee"],["#F6E8C9","#49382f","#49382f","#a4493e","#e2d4b5"],["#DCECF8","#294763","#294763","#356a9c","#c8d8e4"],["#DDEFE3","#284b40","#284b40","#28755c","#c9dbcf"],["#F9DCD2","#723c3c","#723c3c","#a34b50","#e5c8be"],["#E9DFF5","#47375e","#47375e","#80539a","#d5cbe1"],["#FFF1B8","#594519","#594519","#956421","#ebdda4"],["#D5ECE8","#49382f","#49382f","#a4493e","#c1d8d4"],["#F3DDE9","#294763","#294763","#356a9c","#dfc9d5"],["#F7F1E5","#284b40","#284b40","#28755c","#e3ddd1"],["#DBE5FA","#723c3c","#723c3c","#a34b50","#c7d1e6"],["#F2D9BD","#47375e","#47375e","#80539a","#dec5a9"],["#E4EAD0","#594519","#594519","#956421","#d0d6bc"],["#E0EAF1","#49382f","#49382f","#a4493e","#ccd6dd"],["#F7E1E6","#294763","#294763","#356a9c","#e3cdd2"],["#E9E4D5","#284b40","#284b40","#28755c","#d5d0c1"],["#D7E4F0","#723c3c","#723c3c","#a34b50","#c3d0dc"],["#E3E7FA","#47375e","#47375e","#80539a","#cfd3e6"],["#FBE8CC","#594519","#594519","#956421","#e7d4b8"],["#D9E7D9","#49382f","#49382f","#a4493e","#c5d3c5"],["#EAD5CE","#294763","#294763","#356a9c","#d6c1ba"],["#253B49","#fff9ee","#d7d8e9","#e6ba90","#3d5361"],["#483451","#fff9ee","#d7d8e9","#f2cbab","#604c69"],["#6B374B","#fff9ee","#d7d8e9","#f6cedb","#834f63"],["#254B50","#fff9ee","#d7d8e9","#b6e4d9","#3d6368"],["#433A55","#fff9ee","#d7d8e9","#e4c4f4","#5b526d"]];
  var T_HERO_MS = 3900;
  /* 슬라이드별 아트 캡션 (영문 세리프 + 한글 한 줄) */
  var T_PHRASES = [
    ["Let Your Sound Shine.", "음악 속에서 새로운 가능성을 만나세요."],
    ["More Than a Melody.", "오늘도 당신의 리듬으로 연주하세요."],
    ["Create Something Beautiful.", "한 음 한 음, 당신의 하루를 채워 보세요."],
    ["A New Sound Awaits.", "오늘의 감정을 음악으로 표현해 보세요."],
    ["Music in the Air.", "음악으로 채워지는 오늘의 한 페이지."]
  ];
  /* 슬라이드별 악기 모티프 후보 (모티프 0~29) */
  var T_MOTIFS = [
    [24, 1, 14, 13, 5],
    [8, 16, 18, 17, 25],
    [28, 15, 19, 29, 0],
    [4, 3, 6, 10, 11],
    [15, 7, 26, 1, 13]
  ];
  /* 포인트(강조 줄) 색 — 딥 그린·딥 플럼·골드/브론즈·버건디/코랄·네이비/틸·코코아/코퍼 */
  var T_ACCENT_FAMILIES = [
    ["#2f6b4f", "#1f6b56", "#2e5d45", "#3a6a4f"],
    ["#6d3f6e", "#74406a", "#5b3f78", "#7a4686"],
    ["#8a6320", "#7c5a1c", "#8c6d1f", "#6f6426"],
    ["#7b3350", "#8a3f4e", "#a04a3a", "#8f4a52"],
    ["#2c4a74", "#2a6a70", "#3a4f7a", "#2f5d78"],
    ["#6b4a2e", "#7a4a30", "#744f2a", "#6a4636"]
  ];
  /* 어두운 테마용 밝은 포인트 */
  var T_ACCENT_DARK = [
    ["#e9c88e", "#f0d39a", "#e6c58e"],
    ["#b7e4db", "#a9dccf", "#9fd8c6"],
    ["#d4c9eb", "#e0d7f5", "#c9b8f0"],
    ["#f0b99a", "#eeb08f", "#f5c1a2"],
    ["#c5d5e7", "#b9d4ef", "#cfe0f0"],
    ["#e8cbd8", "#f1c2d4", "#e4bfd0"]
  ];

  function tRgb(hex) { var h = String(hex || "").replace("#", ""); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function tHex(r, g, b) { function c(v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? "0" : "") + v.toString(16); } return "#" + c(r) + c(g) + c(b); }
  function tLum(hex) { var c = tRgb(hex).map(function (v) { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  function tContrast(a, b) { var x = tLum(a), y = tLum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function tMix(a, b, t) { var A = tRgb(a), B = tRgb(b); return tHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
  function tDarken(hex, t) { return tMix(hex, "#000000", t); }
  function tLighten(hex, t) { return tMix(hex, "#ffffff", t); }
  function tAlpha(hex, a) { var c = tRgb(hex); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
  function tHueDeg(hex) { /* 색상각 0~360° */
    var c = tRgb(hex), r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (!d) return 0;
    var h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return h * 60;
  }
  function tHueDist(a, b) { var d = Math.abs(((a - b) % 360 + 360) % 360); return d > 180 ? 360 - d : d; }
  function tComplement(hex) { /* 색상환 180° 반대색 — BOOK_CONTRAST에 없는 색의 대비색 계산용 */
    var c = tRgb(hex), r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2, d = mx - mn;
    if (d) {
      s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
      h /= 6;
    }
    h = (h + .5) % 1;
    function hue(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < .5) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }
    var q2 = l < .5 ? l * (1 + s) : l + s - l * s, p2 = 2 * l - q2;
    return tHex(hue(p2, q2, h + 1 / 3) * 255, hue(p2, q2, h) * 255, hue(p2, q2, h - 1 / 3) * 255);
  }
  function tReadableOn(bg, ratio) { /* 흰 글씨와 ratio 이상 대비 나오도록 어둡게 */
    var c = bg;
    for (var i = 0; i <= 40 && tContrast(c, "#ffffff") < ratio; i++) c = tDarken(bg, i / 40);
    return tContrast(c, "#ffffff") >= ratio ? c : "#1a1620";
  }
  function tEnsureContrast(color, bg, ratio) { /* bg 위에서 글자 대비 확보 */
    if (tContrast(color, bg) >= ratio) return color;
    var lightBg = tContrast("#ffffff", bg) < 4.5;
    for (var i = 1; i <= 30; i++) {
      var c = lightBg ? tDarken(color, i / 30) : tLighten(color, i / 24);
      if (tContrast(c, bg) >= ratio) return c;
    }
    return lightBg ? tReadableOn(bg, ratio) : "#ffffff";
  }
  function tShuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* KST(UTC+9) 기준 현재 월 1~12 — 기기 시간대와 무관하게 한국 달력 기준 */
  function kstMonth(nowMs) {
    return new Date((nowMs == null ? Date.now() : nowMs) + 9 * 3600 * 1000).getUTCMonth() + 1;
  }
  function tPosterSeason() { var m = kstMonth(); if (m === 12) return "christmas"; if (m === 1) return "newyear"; return ""; }

function tPosterArt(id,p,season,decor=0){const[bg,fg,soft,accent,base]=p,motif=id%30,layout=Math.floor(id/30);let art='';const path=(d,c=fg,w=4)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;const circ=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;switch(motif){case 0:art=circ(110,110,86,'#21212a')+Array.from({length:7},(_,i)=>`<circle cx="110" cy="110" r="${30+i*8}" fill="none" stroke="${soft}" stroke-opacity=".27"/>`).join('')+circ(110,110,23,'#d32f2f')+circ(110,110,3,fg)+path('M183 28l22 20-63 83',accent,5);break;case 1:art=`<rect x="14" y="62" width="192" height="98" rx="8" fill="#26232b"/>`+Array.from({length:14},(_,i)=>`<rect x="${20+i*13.2}" y="69" width="12" height="84" rx="2" fill="#fff9e8"/>`).join('')+[0,1,3,4,5,7,8,10,11,12].map(i=>`<rect x="${28+i*13.2}" y="69" width="8" height="49" rx="1" fill="#302b40"/>`).join('');break;case 2:art=[28,48,86,114,72,142,108,54,92,36,58].map((h,i)=>path(`M${30+i*16} ${110-h/2}v${h}`,i%3===0?accent:soft,8)).join('');break;case 3:art=`<g transform="rotate(32 110 110)"><path d="M93 97c-34-25-58 8-43 35-18 32 5 66 35 59 35 4 53-30 35-59 13-24 0-41-12-35Z" fill="${accent}" stroke="${fg}" stroke-width="2"/><rect x="92" y="19" width="13" height="111" rx="3" fill="${soft}"/><rect x="85" y="11" width="27" height="32" rx="5" fill="${soft}"/>${circ(99,139,13,'#302b40')}${path('M95 32v126m7-126v126','#302b40',1.2)}</g>`;break;case 4:art=`<rect x="78" y="20" width="64" height="110" rx="32" fill="${soft}"/>`+[0,1,2,3,4].map(i=>path(`M86 ${40+i*12}h48`,bg,2)).join('')+path('M64 91v9a46 46 0 0 0 92 0v-9M110 146v45m-32 0h64',accent,5);break;case 5:art=path('M42 121V95a68 68 0 0 1 136 0v26',soft,11)+`<rect x="27" y="105" width="39" height="65" rx="14" fill="${accent}"/><rect x="154" y="105" width="39" height="65" rx="14" fill="${accent}"/>`+[20,40,56,34].map((h,i)=>path(`M${86+i*16} ${110-h/2}v${h}`,fg,4)).join('');break;case 6:art=circ(110,133,55,accent)+circ(110,133,43,bg)+circ(110,133,32,base)+`<ellipse cx="50" cy="71" rx="40" ry="12" fill="${soft}"/><ellipse cx="170" cy="71" rx="40" ry="12" fill="${soft}"/>`+path('M50 71v118m120-118v118M40 189h20m100 0h20M78 65l64 76m0-76-64 76',fg,4);break;case 7:art=`<g transform="rotate(-9 110 110)"><rect x="14" y="49" width="192" height="122" rx="12" fill="${accent}"/><rect x="27" y="61" width="166" height="65" rx="5" fill="#302b40"/>${circ(65,94,24,soft)}${circ(155,94,24,soft)}${circ(65,94,8,bg)}${circ(155,94,8,bg)}<path d="M65 135h90l12 23H53Z" fill="${fg}"/></g>`;break;case 8:art=`<rect x="26" y="34" width="168" height="152" rx="10" fill="#302b40"/>`+[54,91,128,165].map((x,i)=>path(`M${x} 52v116`,soft,5)+`<rect x="${x-10}" y="${[70,120,90,145][i]}" width="20" height="15" rx="4" fill="${accent}"/>`).join('');break;case 9:art=[70,90,110,130,150].map(y=>path(`M22 ${y}h176`,soft,1.2)).join('')+`<g fill="${accent}"><ellipse cx="62" cy="129" rx="16" ry="10" transform="rotate(-20 62 129)"/><ellipse cx="135" cy="100" rx="16" ry="10" transform="rotate(-20 135 100)"/></g>`+path('M75 127V54l73-17v63',accent,6);break;case 10:art=path('M32 79h106l30-25v83l-30-25H32Z',accent,10)+path('M53 79V55m24 24V55m24 24V55M34 112q-25 39 22 42h64',fg,6);break;case 11:art=path('M116 25q55-12 45 35l-20 94q-9 48-58 30-38-14-12-50l27-16',accent,15)+path('M116 43l-19 75m25-58-9 26m5-16-9 26',fg,3)+circ(75,155,13,soft);break;case 12:art=`<g transform="rotate(35 110 110)"><ellipse cx="110" cy="151" rx="48" ry="53" fill="${accent}"/><rect x="101" y="18" width="18" height="146" rx="4" fill="${soft}"/><rect x="96" y="13" width="28" height="34" rx="4" fill="${fg}"/>${path('M106 24v155m8-155v155',bg,2)}<rect x="92" y="166" width="36" height="8" rx="2" fill="${fg}"/></g>`;break;case 13:art=`<rect x="48" y="16" width="124" height="188" rx="12" fill="${fg}"/>`+circ(110,63,27,base)+circ(110,148,43,accent)+circ(110,148,29,bg)+circ(110,148,12,soft);break;case 14:art=`<rect x="13" y="33" width="194" height="154" rx="12" fill="${accent}"/>`+circ(91,110,61,'#25232a')+circ(91,110,43,base)+circ(91,110,15,accent)+path('M181 53v52l-32 43',fg,7)+circ(181,53,8,soft);break;case 15:art=`<path d="M83 24h54l37 171H46Z" fill="${accent}" stroke="${fg}" stroke-width="2"/>`+path('M110 175V45m0 130 41-94',fg,5)+circ(151,81,8,soft)+circ(110,175,7,bg);break;case 16:art=`<rect x="20" y="38" width="180" height="144" rx="10" fill="${fg}"/>`+[48,88,128,168].map((x,i)=>path(`M${x} 58v100`,base,4)+`<rect x="${x-9}" y="${[80,125,62,105][i]}" width="18" height="18" rx="4" fill="${accent}"/>`).join('');break;case 17:art=Array.from({length:19},(_,i)=>{const n=12+Math.round(135*Math.abs(Math.sin(i*1.37))*Math.sin((i+1)*Math.PI/20));return path(`M${20+i*10} ${110-n/2}v${n}`,i%4===0?accent:fg,4)}).join('');break;case 18:art=`<rect x="22" y="52" width="176" height="120" rx="9" fill="${fg}"/><rect x="32" y="88" width="156" height="74" rx="5" fill="${base}"/>`+[44,70,96,122,148,174].map(x=>circ(x,70,5,accent)).join('')+[104,118,132,146].map(y=>path(`M40 ${y}h140`,soft,1)).join('');break;case 19:art=`<rect x="33" y="76" width="154" height="108" rx="8" fill="${accent}"/><path d="M37 76V39h146v37" fill="${base}" stroke="${fg}" stroke-width="3"/>`+circ(110,130,32,fg)+path('M110 130l36-43m-36 43-22-39',soft,4);break;case 20:art=[63,157].map(x=>circ(x,89,43,fg)+circ(x,89,29,accent)+circ(x,89,8,bg)+[0,120,240].map(a=>`<circle cx="${x}" cy="68" r="9" fill="${base}" transform="rotate(${a} ${x} 89)"/>`).join('')).join('')+path('M63 132l47 48 47-48',accent,5);break;case 21:art=`<path d="M24 164 75 39l21 125M124 164 145 39l51 125" fill="${base}"/>`+path('M24 164h172',fg,4)+circ(110,58,20,accent)+[44,77,110,143,176].map((x,i)=>circ(x,176,10+i%2*4,fg)).join('');break;case 22:art=[35,80,125,170].map((x,i)=>`<rect x="${x}" y="34" width="25" height="150" rx="8" fill="${i%2?accent:base}"/>`+[65,110,155].map((y,j)=>circ(x+12,y,5,(i+j)%2?fg:soft)).join('')).join('');break;case 23:art=path('M15 113h39l15-45 25 91 24-124 25 114 16-36h46',accent,6)+path('M15 183h190M15 38h190',soft,1);break;case 24:art=`<g transform="rotate(-8 110 110)"><rect x="24" y="24" width="143" height="172" rx="5" fill="${fg}"/>${circ(144,110,61,'#25232a')}${circ(144,110,16,accent)}<rect x="28" y="28" width="116" height="164" fill="${accent}"/>${circ(86,102,36,base)}${path('M45 155h82',fg,3)}</g>`;break;case 25:art=`<rect x="16" y="54" width="188" height="115" rx="9" fill="${fg}"/>`+[0,1,2,3,4,5,6,7,8,9].map(i=>`<rect x="${22+i*17.5}" y="104" width="16" height="57" fill="#fff9ed"/>`).join('')+[0,1,3,4,5,7,8].map(i=>`<rect x="${32+i*17.5}" y="104" width="10" height="35" fill="#25232a"/>`).join('')+path('M28 78h34m12 0h34m12 0h34',accent,8);break;case 26:art=circ(110,110,80,accent)+circ(110,110,65,base)+Array.from({length:8},(_,i)=>`<rect x="96" y="25" width="28" height="13" rx="4" fill="${fg}" transform="rotate(${i*45} 110 110)"/>`).join('');break;case 27:art=Array.from({length:8},(_,i)=>`<rect x="${24+i*22}" y="${30+i*6}" width="19" height="${160-i*12}" rx="5" fill="${i%2?accent:fg}"/>`).join('')+path('M27 57l149 93m-130 9L175 46',soft,4);break;case 28:art=`<path d="M40 22h140v176H40Z" fill="${base}" stroke="${fg}" stroke-width="2"/>`+[56,68,80,92,104,130,142,154,166,178].map(y=>path(`M53 ${y}h114`,fg,1)).join('')+circ(78,91,7,accent)+circ(124,154,7,accent)+path('M85 91V56m46 98v-36',accent,4);break;case 29:art=[0,1,2].map(i=>`<circle cx="${80+i*30}" cy="${85+i*20}" r="54" fill="none" stroke="${i===1?accent:fg}" stroke-width="${6-i}"/>`).join('')+circ(110,110,13,accent);break;}const frame=layout===0?circ(110,110,102,base):layout===3?`<path d="M110 5 215 110 110 215 5 110Z" fill="${base}"/>`:layout===4?`<rect x="7" y="26" width="206" height="168" rx="75" fill="${base}"/>`:layout===1?`<rect x="17" y="17" width="186" height="186" rx="17" fill="${base}" transform="rotate(-8 110 110)"/><rect x="10" y="10" width="200" height="200" rx="18" fill="none" stroke="${soft}" stroke-opacity=".5"/>`:`<circle cx="110" cy="110" r="103" fill="none" stroke="${soft}" stroke-dasharray="2 6"/><circle cx="110" cy="110" r="90" fill="${base}"/>`;const seasonal=season==='christmas'?`<g transform="translate(246 30)"><path d="M18 0 31 20H25l13 18H-2l13-18H5Z" fill="${soft}"/><path d="M18 38v7" stroke="${accent}" stroke-width="5"/><path d="M18 -5v9m-4.5-4.5h9" stroke="${accent}" stroke-width="2"/></g>`:season==='newyear'||season==='lunar'||season==='chuseok'?`<g transform="translate(254 36)">${circ(10,10,18,accent)}${path('M10 -14v48M-14 10h48',soft,1.5)}</g>`:'';return`<svg viewBox="0 0 320 280" aria-hidden="true" focusable="false"><g transform="translate(50 30)">${frame}${art}</g>${seasonal}${decor===1?path('M18 55h25m-12-12v25M272 217h25m-12-12v25',accent,1.6)+circ(33,220,5,soft)+circ(282,82,5,accent):decor===2?path('M16 50l20-10m-20 18 20-10M284 223l20-10m-20 18 20-10',accent,1.6)+circ(34,225,3,soft)+circ(284,77,3,accent):path('M24 49v14m-7-7h14M286 207v14m-7-7h14',accent,1.6)+circ(37,225,3,soft)+circ(282,80,3,accent)}</svg>`;}

  /* 웰컴 카드 아트 — 관리자 카드와 같은 120×120 구성 (아트 + 영문/한글 캡션) */
  function tHeroArt(d, p) {
    var svg = tPosterArt(d.id, p, d.season, d.decor);
    var inner = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
    var ink = p[1], en = d.phrase[0], ko = d.phrase[1];
    var enLen = Math.min(108, en.length * 3.7), koLen = Math.min(108, ko.length * 4.6);
    return '<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false"><g transform="translate(6 -4) scale(.3375)">' + inner + '</g>' +
      '<text x="60" y="101" text-anchor="middle" fill="' + ink + '" font-family="Georgia,serif" font-style="italic" font-size="8" textLength="' + enLen + '" lengthAdjust="spacingAndGlyphs">' + esc(en) + '</text>' +
      '<text x="60" y="112" text-anchor="middle" fill="' + ink + '" font-family="Arial,sans-serif" font-size="6" textLength="' + koLen + '" lengthAdjust="spacingAndGlyphs">' + esc(ko) + '</text></svg>';
  }

  function tBuildHeroDesigns() {
    var light = [], dark = [];
    T_PALETTES.forEach(function (p, i) { if (tContrast(p[0], "#ffffff") < 4.5) light.push(i); else dark.push(i); });
    var nLight = Math.random() < .5 ? 2 : 3; /* 한 번에 5개 뽑을 때 밝은 테마 2~3개 + 어두운 테마 2~3개 */
    var picks = tShuffle(light).slice(0, nLight).concat(tShuffle(dark).slice(0, 5 - nLight));
    picks = tShuffle(picks);
    var fams = tShuffle([0, 1, 2, 3, 4, 5]);
    var season = tPosterSeason();
    return picks.map(function (pal, k) {
      var p = T_PALETTES[pal];
      var isLight = tContrast(p[0], "#ffffff") < 4.5;
      var fam = fams[k % fams.length];
      var pool = isLight ? T_ACCENT_FAMILIES[fam] : T_ACCENT_DARK[fam];
      var accent = tEnsureContrast(pool[Math.floor(Math.random() * pool.length)], p[0], 4.5);
      var motifs = T_MOTIFS[k];
      var motif = motifs[Math.floor(Math.random() * motifs.length)];
      var layout = Math.floor(Math.random() * 5);
      var decor = Math.floor(Math.random() * 3);
      return { pal: pal, id: layout * 30 + motif, season: season, decor: decor, accent: accent, isLight: isLight, phrase: T_PHRASES[k] };
    });
  }

  var heroDesigns = null, heroIdx = 0, heroTimer = null;

  function tApplyHeroTheme(idx) {
    if (!heroDesigns || !heroDesigns[idx]) return;
    var d = heroDesigns[idx], p = T_PALETTES[d.pal];
    var card = $("#heroCard"), home = $(".home");
    if (!card || !home) return;
    var bg = p[0], fg = p[1], accent = d.accent;
    var btnInk = tContrast(accent, "#ffffff") >= 4.5 ? "#ffffff" : (tContrast(accent, "#16121e") >= 4.5 ? "#16121e" : bg);
    var deep = tReadableOn(bg, 4.6);
    var p1ink = d.isLight ? fg : tMix(bg, "#16121e", .55);
    var p1accent = d.isLight ? accent : deep;
    card.style.setProperty("--t-bg", bg);
    card.style.setProperty("--t-fg", fg);
    card.style.setProperty("--t-accent", accent);
    card.style.setProperty("--t-btn-bg", accent);
    card.style.setProperty("--t-btn-ink", btnInk);
    card.style.setProperty("--t-sub", tAlpha(fg, .78));
    card.style.setProperty("--t-line", tAlpha(fg, .16));
    card.style.setProperty("--t-line2", tAlpha(fg, .34));
    card.style.setProperty("--t-kicker-bg", tAlpha(fg, .08));
    card.style.setProperty("--t-air", d.isLight ? "#1fa77e" : "#BCEFD7");
    card.style.setProperty("--t-shadow", tAlpha(deep, .38));
    /* 12월 월테마 눈송이 색 — 어두운 테마는 흰 눈, 밝은 테마는 포인트 색의 은은한 설화 */
    card.style.setProperty("--t-snow", d.isLight ? tAlpha(accent, .5) : "rgba(255,255,255,.8)");
    /* 아래 과목 카드·섹션 틴트·보더·배지·번호·CTA 색감 연동 */
    home.style.setProperty("--p1-page", tMix(bg, "#ffffff", .62));
    home.style.setProperty("--p1-section", tMix(bg, "#ffffff", .84));
    home.style.setProperty("--p1-card", tMix(bg, "#ffffff", .93));
    home.style.setProperty("--p1-card-hover", tMix(bg, "#ffffff", .85));
    home.style.setProperty("--p1-card-line", d.isLight ? tMix(bg, fg, .20) : tMix(bg, "#ffffff", .58));
    home.style.setProperty("--p1-accent", p1accent);
    home.style.setProperty("--p1-accent2", tLighten(p1accent, .22));
    home.style.setProperty("--p1-badge-bg", p1accent);
    home.style.setProperty("--p1-badge-dot", d.isLight ? "#ffe2a0" : accent);
    home.style.setProperty("--p1-ink", p1ink);
    home.style.setProperty("--p1-ink2", tMix(p1ink, "#ffffff", .28));
    home.style.setProperty("--p1-sub", tMix(p1ink, "#ffffff", .48));
    home.style.setProperty("--p1-muted", tMix(p1ink, "#ffffff", .58));
    home.style.setProperty("--p1-shadow", tAlpha(p1accent, .32));
  }

  function tShowHeroSlide(idx) {
    var slides = $$(".hero-slide");
    if (!slides.length) return;
    heroIdx = (idx + slides.length) % slides.length;
    slides.forEach(function (el, i) { el.classList.toggle("on", i === heroIdx); });
    tApplyHeroTheme(heroIdx);
  }

  function tInitHero() {
    var slides = $$(".hero-slide");
    if (!slides.length) return;
    heroDesigns = tBuildHeroDesigns();
    slides.forEach(function (el, i) {
      var d = heroDesigns[i], art = el.querySelector(".hs-art");
      if (art) art.innerHTML = tHeroArt(d, T_PALETTES[d.pal]);
    });
    tShowHeroSlide(0);
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (heroTimer) clearInterval(heroTimer);
    heroTimer = setInterval(function () {
      if (document.hidden) return;
      tShowHeroSlide(heroIdx + 1);
    }, T_HERO_MS);
  }

  /* ── 23차 월테마 — KST 현재 월 표시({M}월 무료체험예약 접수중, 24차 과목 섹션 아이브로우로 이동) · 12월 크리스마스 연출 ──
     KST 12월일 때만 히어로 카드에 은은한 눈송이·라인 트리·별·세리프 Merry Christmas를 얹는다.
     카드 텍스트·버튼·2페이지·신청 시트는 건드리지 않고, 색은 지금 카드 테마(--t-*)를 따라간다. */
  var T_XMAS_FLAKES = [
    [4, 2.4, 12, -1.2, 8, .55], [12, 3.2, 15, -6.4, -12, .42], [19, 2, 11, -8.8, 6, .62],
    [27, 2.8, 16, -3, -8, .5], [35, 2.2, 13, -10.5, 10, .6], [43, 3.4, 17, -5.2, -14, .38],
    [51, 2, 12, -2.2, 7, .65], [58, 2.6, 14, -11, -9, .46], [65, 3, 16, -7.6, 11, .42],
    [72, 2.2, 11, -4, -7, .6], [79, 3.2, 15, -9.4, 12, .4], [86, 2.4, 12, -6, -10, .56],
    [92, 2, 14, -2.8, 5, .58], [96, 2.8, 17, -12.4, -6, .36]
  ];
  /* 미니멀 라인 트리 + 오너먼트 + 별 + 세리프 Merry Christmas 한 장면 (SVG, 카드 팔레트 currentColor 상속) */
  var T_XMAS_SVG = '<svg class="hc-xmas-svg" viewBox="0 0 240 140" fill="none" aria-hidden="true" focusable="false">' +
    '<path class="xc-spark" d="M16 34l1.6 4.4L22 40l-4.4 1.6L16 46l-1.6-4.4L10 40l4.4-1.6Z" fill="currentColor"/>' +
    '<path class="xc-spark s2" d="M220 26l1.3 3.7 3.7 1.3-3.7 1.3-1.3 3.7-1.3-3.7-3.7-1.3 3.7-1.3Z" fill="currentColor"/>' +
    '<path class="xc-star" d="M46 1l2.6 6.9L55.3 10.5l-6.7 2.6L46 20l-2.6-6.9L36.7 10.5l6.7-2.6Z" fill="currentColor"/>' +
    '<path class="xc-tree" d="M46 21 58 43H52L65 65H58L72 89H20L34 65H27L40 43H34Z"/>' +
    '<path class="xc-trunk" d="M46 89v17M38 106h16"/>' +
    '<circle class="xc-orn" cx="46" cy="33" r="2.9"/>' +
    '<circle class="xc-orn alt" cx="41" cy="53" r="3.2"/>' +
    '<circle class="xc-orn" cx="51.5" cy="55" r="2.8"/>' +
    '<circle class="xc-orn alt" cx="34" cy="75" r="3.4"/>' +
    '<circle class="xc-orn" cx="46" cy="78" r="2.8"/>' +
    '<circle class="xc-orn alt" cx="57" cy="74" r="3.1"/>' +
    '<text class="xc-merry m1" x="96" y="73" textLength="68" lengthAdjust="spacingAndGlyphs">Merry</text>' +
    '<text class="xc-merry m2" x="96" y="103" textLength="124" lengthAdjust="spacingAndGlyphs">Christmas</text>' +
    '</svg>';

  /* 모바일(~899px): 아트 바로 아래 우측 빈 칸에 장면이 들어가도록, 빈 칸이 56px보다 좁으면 그만큼 slides 아래 여백을 보탠다 */
  function tFitXmas() {
    var card = $("#heroCard");
    if (!card || !card.classList.contains("is-xmas")) return;
    var slides = card.querySelector(".hero-slides");
    if (!slides) return;
    slides.style.paddingBottom = "";
    if (window.innerWidth >= 900) return;
    var art = slides.querySelector(".hs-art");
    if (!art) return;
    var sr = slides.getBoundingClientRect(), ar = art.getBoundingClientRect();
    var free = Math.round(sr.bottom - ar.bottom);
    var need = 56 - free;
    if (need > 0) slides.style.paddingBottom = need + "px";
  }

  function tBuildXmas(card) {
    if (!card || card.querySelector(".hc-xmas")) return;
    var slides = card.querySelector(".hero-slides");
    if (!slides) return;
    var layer = document.createElement("div");
    layer.className = "hc-xmas";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = T_XMAS_SVG;
    slides.appendChild(layer);
    var snow = document.createElement("div");
    snow.className = "hc-snow";
    snow.setAttribute("aria-hidden", "true");
    snow.innerHTML = T_XMAS_FLAKES.map(function (f) {
      return '<i style="--x:' + f[0] + '%;--s:' + f[1] + 'px;--d:' + f[2] + 's;--dl:' + f[3] + 's;--dx:' + f[4] + 'px;--o:' + f[5] + '"></i>';
    }).join("");
    card.appendChild(snow);
    tFitXmas();
  }

  var monthThemeTimer = null;
  function tApplyMonthTheme() {
    var m = kstMonth();
    var label = $("#heroMonth");
    if (label) label.textContent = m + "월 무료체험예약 접수중";
    var card = $("#heroCard");
    if (card) {
      var xmas = m === 12;
      card.classList.toggle("is-xmas", xmas);
      if (xmas) {
        tBuildXmas(card);
      } else {
        var old = card.querySelectorAll(".hc-xmas, .hc-snow");
        for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
      }
    }
    return m;
  }
  function tScheduleMonthRollover() {
    if (monthThemeTimer) clearTimeout(monthThemeTimer);
    var now = Date.now();
    var k = new Date(now + 9 * 3600 * 1000);
    var nextKstMidnight = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() + 1) - 9 * 3600 * 1000;
    monthThemeTimer = setTimeout(function () {
      tApplyMonthTheme();
      tScheduleMonthRollover();
    }, Math.max(1000, nextKstMidnight - now + 1500));
  }  /* ── 2페이지 테마 — 깨끗한 화이트 바탕 위, 과목별 차분한 스튜디오 포인트 1색 ──
     8차: 페이지 배경은 항상 화이트(#f6f6f8), 단색 포인트만 사용
     14차: 과목 고정색 → 방문(새로고침)마다 셔플된 16색 스튜디오/카페 팔레트에서
     과목별 랜덤 단색 포인트(--b-accent)를 배정. 한 방문 안에서는 과목끼리 겹치지 않고
     직전 과목과도 다른 색이 나오며, 파생 틴트/테두리/그림자는 선택된 1색에서 자동 계산 */
  var BOOK_PALETTE = [
    "#6f5a4e", /* Espresso Brown */
    "#8b525a", /* Rosewood */
    "#8a6a45", /* Amber Brown */
    "#6b7046", /* Olive */
    "#5f5470", /* Smoky Mauve */
    "#93543f", /* Terracotta */
    "#8a6235", /* Caramel */
    "#7b5377", /* Plum */
    "#46615f", /* Teal Slate */
    "#7c4058", /* Burgundy Rose */
    "#4b4654", /* Charcoal Slate */
    "#3f6650", /* Deep Moss */
    "#565e34", /* Deep Olive */
    "#3f5069", /* Navy Slate */
    "#634235", /* Deep Cocoa */
    "#5f3f6d"  /* Deep Plum */
  ];
  /* 15차: 빠른예약 카드 글자용 과목 포인트별 대비색(보색 계열) — 틴트 위 4.5:1 이상 확인값 */
  var BOOK_CONTRAST = {
    "#6f5a4e": "#2f5f94", /* Espresso Brown → 블루 */
    "#8b525a": "#0c7169", /* Rosewood → 틸 */
    "#8a6a45": "#1f5da6", /* Amber Brown → 블루 */
    "#6b7046": "#6a3fa3", /* Olive → 퍼플 */
    "#5f5470": "#4c6e17", /* Smoky Mauve → 올리브 그린 */
    "#93543f": "#1c66a8", /* Terracotta → 블루 */
    "#8a6235": "#1b5fa4", /* Caramel → 블루 */
    "#7b5377": "#187146", /* Plum → 그린 */
    "#46615f": "#b33345", /* Teal Slate → 레드 */
    "#7c4058": "#147144", /* Burgundy Rose → 그린 */
    "#4b4654": "#506b13", /* Charcoal Slate → 올리브 */
    "#3f6650": "#a62c63", /* Deep Moss → 마젠타 */
    "#565e34": "#4f46b5", /* Deep Olive → 인디고 */
    "#3f5069": "#935104", /* Navy Slate → 앰버 */
    "#634235": "#046f50", /* Deep Cocoa → 그린 */
    "#5f3f6d": "#426b15"  /* Deep Plum → 올리브 그린 */
  };
  var bookDeck = [];
  var bookAccentBySlug = {};
  var bookLastAccent = "";
  function tBookAccentFor(slug) {
    if (bookAccentBySlug[slug]) return bookAccentBySlug[slug];
    if (!bookDeck.length) {
      bookDeck = tShuffle(BOOK_PALETTE);
      /* 덱이 새로 시작되는 경계에서도 직전 과목과 같은 색이 나오지 않게 */
      if (bookDeck.length > 1 && bookDeck[bookDeck.length - 1] === bookLastAccent) {
        var swapAt = Math.floor(Math.random() * (bookDeck.length - 1));
        var tmp = bookDeck[swapAt];
        bookDeck[swapAt] = bookDeck[bookDeck.length - 1];
        bookDeck[bookDeck.length - 1] = tmp;
      }
    }
    var accent = bookDeck.pop();
    if (accent === bookLastAccent && bookDeck.length) {
      var alt = bookDeck.pop();
      bookDeck.push(accent);
      accent = alt;
    }
    bookLastAccent = accent;
    bookAccentBySlug[slug] = accent;
    return accent;
  }
  function tApplyBookTheme() {
    var s = bySlug(state.subject);
    var accent = tBookAccentFor(s.slug);
    var deep = tDarken(accent, .28);
    var ink = tDarken(accent, .15);
    var tint = tMix(accent, "#ffffff", .89);
    var tint2 = tMix(accent, "#ffffff", .82);
    var root = document.documentElement.style;
    root.setProperty("--b-accent", accent);
    root.setProperty("--b-accent-2", tLighten(accent, .08));
    root.setProperty("--b-accent-deep", deep);
    root.setProperty("--b-accent-ink", ink);
    root.setProperty("--b-tint", tint);
    root.setProperty("--b-tint-2", tint2);
    /* 빠른예약 카드 글자 — 과목 포인트의 대비색(보색 계열), 틴트·호버 틴트 위 4.5:1 이상 보장 */
    var bContrast = BOOK_CONTRAST[String(accent).toLowerCase()] || tComplement(accent);
    var bContrastInk = tEnsureContrast(bContrast, tint2, 4.5);
    root.setProperty("--b-contrast", bContrastInk);
    root.setProperty("--b-tint-line", tMix(accent, "#ffffff", .67));
    /* 18차 최종: 등록순서 카드 3장 — 색상환 전체(hue 0~360)에서 무작위 색조를 뽑되
       과목 accent와 40° 이상 떨어지고, 고정 민트 안내 줄(#ecfdf5)과도 겹치지 않게 색조 145°±30°는 피함 */
    var orderAccentHue = tHueDeg(accent);
    var orderH = Math.floor(Math.random() * 360);
    for (var oi = 0; oi < 60 && (tHueDist(orderH, orderAccentHue) < 40 || tHueDist(orderH, 145) < 30); oi++) orderH = Math.floor(Math.random() * 360);
    root.setProperty("--b-tint-order", "hsl(" + orderH + " 34% 93%)");
    root.setProperty("--b-tint-order-line", "hsl(" + orderH + " 30% 82%)");
    root.setProperty("--b-ring", tAlpha(accent, .18));
    root.setProperty("--b-shadow", tAlpha(deep, .42));
    root.setProperty("--b-shadow-soft", tAlpha(deep, .13));
    root.setProperty("--b-ink-brand", ink);
    root.setProperty("--b-accent-soft", tMix(accent, "#ffffff", .5));
    root.setProperty("--b-deep", accent);
    root.setProperty("--b-deep2", tLighten(accent, .08));
    root.setProperty("--b-deep-deep", deep);
    /* 깨끗한 화이트 바탕 고정 */
    root.setProperty("--b-page", "#f6f6f8");
    root.setProperty("--b-bg2", "#f6f6f8");
    root.setProperty("--b-topbar", "rgba(255,255,255,.93)");
    root.setProperty("--b-ink", "#1c1b22");
    root.setProperty("--b-ink2", "#474652");
    root.setProperty("--b-soft", "#6e6d7a");
    root.setProperty("--b-muted", "#9b9aa7");
    root.setProperty("--b-line", "#ebeaf0");
    root.setProperty("--b-line2", "#dcdbe4");
  }

  /* ── PAGE 1 · 메인 (사진 없는 디자인 카드) ────────────────────── */
  function renderHome() {
    var grid = $("#subjectGrid");
    grid.innerHTML = SUBJECTS.map(function (s, i) {
      return '<button class="card" type="button" data-subject="' + s.slug + '" style="animation-delay:' + (i * 26) + 'ms" aria-label="' + esc(s.name + (isExamOnly(s) ? " 예약 시간 보기" : " 무료체험 시간 보기")) + '">' +
        '<span class="card-top">' +
          '<span class="card-emblem" aria-hidden="true">' + (ICONS[s.slug] || "") + '</span>' +
          '<span class="card-flags">' +
            (s.badge ? '<span class="card-badge">' + esc(s.badge) + '</span>' : '') +
            '<span class="card-no">' + pad(i + 1) + '</span>' +
          '</span>' +
        '</span>' +
        '<span class="card-en">' + esc(s.en) + '</span>' +
        '<span class="card-name">' + esc(s.name) + '</span>' +
        '<span class="card-line">' + esc(s.tagline) + '</span>' +
        '<span class="card-go" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></span>' +
      '</button>';
    }).join("");
  }

  /* ── 라우팅 ───────────────────────────────────────────────────── */
  function currentSubjectFromURL() {
    try { return resolveSlug(new URLSearchParams(location.search).get("subject")); } catch (e) { return null; }
  }
  /* 관리자 시간표 [체험 등록] 링크: ?subject=..&date=YYYY-MM-DD&time=HH:MM&teacherId=..&from=admin
     subject·date·time이 모두 유효하면 2페이지(날짜/시간 선택)를 건너뛰고 3페이지(성함 입력 시트)로 바로 연다 */
  function validDateKey(k) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return false;
    var d = parseKey(k);
    return !isNaN(d.getTime()) && keyOf(d) === k;
  }
  function normTimeValue(v) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(v || "").trim());
    if (!m) return null;
    var hh = parseInt(m[1], 10), mm = parseInt(m[2], 10);
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
    return pad(hh) + ":" + pad(mm);
  }
  function parseBookingPreset() {
    var q;
    try { q = new URLSearchParams(location.search); } catch (e) { return null; }
    var slug = resolveSlug(q.get("subject"));
    if (!slug) return null;
    var dateRaw = String(q.get("date") || "").trim();
    var time = normTimeValue(q.get("time"));
    if (!validDateKey(dateRaw) || !time) return null;
    var from = String(q.get("from") || "").trim().toLowerCase();
    var teacherId = String(q.get("teacherId") || q.get("teacher") || "").trim();
    return { subject: slug, date: dateRaw, time: time, teacherId: teacherId || null, from: from || "link", direct: true };
  }
  function applyBookingPreset(preset) {
    if (!preset || preset.subject !== state.subject || !preset.date || !preset.time) return;
    state.date = preset.date;
    state.time = preset.time;
    state.teacherId = preset.teacherId || null;
    state.entry = { from: preset.from || "link", teacherId: preset.teacherId || null, direct: true };
    var d = parseKey(preset.date);
    calView = { y: d.getFullYear(), m: d.getMonth() };
  }
  /* 관리자 체험등록 링크의 미리 선택 상태 해제(다른 시간·날짜를 고르거나 그 시간이 마감됐을 때) */
  function dropPresetEntry() {
    state.entry = null;
    state.teacherId = null;
    try {
      if (history.state && history.state.preset) {
        var hs = {};
        for (var k in history.state) if (Object.prototype.hasOwnProperty.call(history.state, k)) hs[k] = history.state[k];
        delete hs.preset;
        history.replaceState(hs, "", "?subject=" + state.subject);
      }
    } catch (e) {}
  }
  function resetForNewSubject() {
    var s = bySlug(state.subject);
    state.time = null;
    state.date = nearestOpenDate(s);
    state.step = 0;
    state.selectedPlan = (s.slug === "saxophone" || s.slug === "admission") ? "exam" : null;
    state.teacherId = null;
    state.entry = null;
    calView = null;
  }
  function goSubject(slug, opts) {
    opts = opts || {};
    slug = resolveSlug(slug) || SUBJECTS[0].slug;

    if (state.view === "book" && !opts.force) {
      if (state.subject === slug) return;
      state.subject = slug;
      resetForNewSubject();
      try {
        history.replaceState({ view: "book", subject: slug, depth: (history.state && history.state.depth) || 0 }, "", "?subject=" + slug);
      } catch (e) {}
      renderSubject();
      loadSlots(false);
      window.scrollTo(0, 0); /* 과목을 바꾸면 페이지 맨 위(배너)부터 — 상단 바 밑에 배너가 가리지 않도록 */
      return;
    }

    savedHomeScroll = window.scrollY || 0;
    try {
      history.pushState({ view: "book", subject: slug, depth: ((history.state && history.state.depth) || 0) + 1 }, "", "?subject=" + slug);
    } catch (e) {}
    transition(function () { renderBook(slug); });
  }
  function renderBook(slug, opts) {
    opts = opts || {};
    state.view = "book";
    state.subject = slug;
    resetForNewSubject();
    var preset = (opts.preset && opts.preset.subject === slug) ? opts.preset : null;
    if (preset) applyBookingPreset(preset);

    $("#view-home").hidden = true;
    var book = $("#view-book");
    book.hidden = false;
    book.classList.remove("anim-in");
    if (!supportsVT()) { void book.offsetWidth; book.classList.add("anim-in"); }

    document.title = bySlug(slug).name + (isExamOnly(bySlug(slug)) ? " 예약 · 몽크실용음악학원" : " 무료체험 예약 · 몽크실용음악학원");
    applyStepUI(false);
    renderSubject();
    loadSlots(false);
    window.scrollTo(0, 0);

    if (preset && opts.openSheet) {
      /* 3페이지(성함 입력 시트)로 직행 — 브라우저/안드로이드 뒤로가기로 2페이지 수정으로 돌아오도록 히스토리 한 칸 추가 */
      try {
        history.pushState({ view: "book", subject: slug, depth: (history.state && history.state.depth) || 0, preset: preset, sheet: "pick" }, "", location.href);
      } catch (e) {}
      openSheet(0);
    } else if (opts.scrollToPicker) {
      setTimeout(function () {
        var grid = document.querySelector(".book-grid");
        if (grid) { try { grid.scrollIntoView({ block: "start" }); } catch (e) { grid.scrollIntoView(); } }
      }, 80);
    }
  }
  function showHome() {
    state.view = "home";
    state.time = null;
    state.teacherId = null;
    state.entry = null;
    hideSuccess();
    resetForm();
    state.step = 0;
    $("#view-book").hidden = true;
    var home = $("#view-home");
    home.hidden = false;
    home.classList.remove("anim-in");
    if (!supportsVT()) { void home.offsetWidth; home.classList.add("anim-in"); }
    document.title = BASE_TITLE;
    document.body.classList.remove("book");
    renderCta();
    window.scrollTo(0, savedHomeScroll || 0);
  }

  /* ── PAGE 2 · 과목 상세 (블로그 배너 + 핵심 포인트 3) ─────────── */
  function renderSubject() {
    var s = bySlug(state.subject);
    var examOnly = isExamOnly(s);
    tApplyBookTheme(); /* 과목별 단색 포인트(화이트 바탕 고정) */
    document.body.classList.add("book");
    document.title = s.name + (examOnly ? " 예약 · 몽크실용음악학원" : " 무료체험 예약 · 몽크실용음악학원");
    var img = $("#bannerImg");
    img.src = s.img;
    img.alt = s.alt;
    var media = $("#bannerMedia");
    media.classList.toggle("wide", !!s.admission);
    $("#bannerEn").textContent = pad(SUBJECTS.indexOf(s) + 1) + " · " + s.en;
    $("#bannerName").textContent = s.name;
    $("#hookTitle").textContent = s.hookTitle || "";
    var hookBody = $("#hookBody");
    hookBody.innerHTML = (s.hookLines || []).map(function (line) {
      return "<span>" + esc(line) + "</span>";
    }).join("");
    hookBody.hidden = !(s.hookLines && s.hookLines.length);
    var badge = $("#bannerBadge");
    if (badge) {
      var btxt = s.slug === "saxophone" ? "입시반 전용" : s.slug === "admission" ? "원장님 직접 상담" : "예약 가능";
      badge.innerHTML = '<i aria-hidden="true"></i>' + esc(btxt);
    }
    var tnT = $("#trialNoteTitle"), tnS = $("#trialNoteSub");
    if (tnT) tnT.textContent = s.trialTitle || "강사님과 1:1 무료체험수업이 30분 진행됩니다.";
    if (tnS) tnS.textContent = s.trialSub || "체험 후 등록은 자유롭게 결정하세요! (취미·입시·오디션)";
    /* 입시 전용 페이지: 등록순서·신청 버튼·완료 문구도 레벨테스트·입시 상담 표현으로 */
    var o1t = $("#order1Title"), o1d = $("#order1Desc"), o2d = $("#order2Desc"), og = $("#orderGuarantee");
    if (o1t) o1t.textContent = examOnly ? (s.admission ? "원장님 테스트·상담 진행" : "레벨테스트·입시 상담 진행") : "체험수업진행";
    if (o1d) o1d.textContent = examOnly
      ? (s.admission ? "원장님께서 직접 레벨테스트 및 입시 상담을 40분간 진행합니다." : "강사님과 1:1 레벨테스트 및 입시 상담이 30분간 진행됩니다.")
      : "강사님과 1:1 레슨으로 30분간 체험수업이 진행됩니다.";
    if (o2d) o2d.textContent = examOnly ? "레벨테스트 및 입시 상담 후 커리큘럼과 수업스케쥴을 배정합니다." : "체험수업 후 상담을 통해 커리큘럼과 수업스케쥴을 배정합니다.";
    if (og) og.textContent = examOnly ? "레벨테스트·상담 시에는 악기나 준비물 없이 편하게 오시면 됩니다!" : "체험 시에는 악기나 준비물 없이 편하게 오시면 됩니다!";
    var sbm = $("#submitBtn");
    if (sbm) sbm.textContent = examOnly ? (s.admission ? "1초 만에 입시 상담 신청 완료" : "1초 만에 레벨테스트 신청 완료") : "1초 만에 무료체험 신청 완료";
    var stl = $(".success-title");
    if (stl) stl.textContent = examOnly ? (s.admission ? "입시 상담 신청 완료!" : "레벨테스트·입시 상담 신청 완료!") : "무료체험 신청 완료!";
    renderCurriculum(s);
    renderPlans();
    var banner = $("#banner");
    banner.style.animation = "none";
    void banner.offsetWidth;
    banner.style.animation = "";

    applyExamNotice(s);
    renderChips();
    renderQuick();
    renderDates();
    renderSlots();
    renderCta();
    renderSheetContext();
  }

  /* ── 색소폰·입시상담: 강사 시간표가 없어 온라인 시간 선택 대신 전화·카카오톡 문의 안내 ── */
  function applyExamNotice(s) {
    var exam = isExamOnly(s);
    var notice = $("#examNotice"), quick = $("#quickBtn"), grid = $(".book-grid");
    if (notice) notice.hidden = !exam;
    if (quick) quick.hidden = exam;
    if (grid) grid.hidden = exam;
    if (!exam) return;
    var t = $("#examNoticeTitle"), d = $("#examNoticeDesc");
    if (s.slug === "admission") {
      if (t) t.textContent = "입시 상담은 전화·카카오톡으로 예약해 주세요";
      if (d) d.textContent = "원장님이 직접 레벨테스트와 상담을 진행해요. 원장님 일정을 확인한 뒤 전화 또는 카카오톡으로 안내드립니다.";
    } else {
      if (t) t.textContent = "색소폰 입시반 레벨테스트·상담은 전화·카카오톡으로 예약해 주세요";
      if (d) d.textContent = "색소폰은 입시반 전용으로 운영해요. 강사님과 1:1 레벨테스트 및 입시 상담 30분을 전화 또는 카카오톡으로 예약해 주세요.";
    }
  }

  /* 몽크 커리큘럼 — 과목별 블로그 클래스 소개에서 정리한 6단계 */
  function renderCurriculum(s) {
    var title = s.curTitle || "몽크 커리큘럼";
    $("#curTitle").textContent = title;
    $("#curSub").textContent = s.curSub || "";
    $("#curTag").textContent = s.curTag || "6단계";
    $("#curJumpTxt").textContent = title + " 보기";
    $("#curGrid").innerHTML = (s.cur || []).map(function (c, i) {
      return '<li class="cur-item" style="animation-delay:' + (i * 45) + 'ms">' +
        '<span class="cur-top"><span class="cur-no">' + pad(i + 1) + '</span><span class="cur-en">' + esc(c.en) + '</span></span>' +
        '<b class="cur-ko">' + esc(c.ko) + '</b>' +
        '<span class="cur-desc">' + esc(c.desc) + '</span></li>';
    }).join("");
    var note = $("#curNote");
    note.textContent = s.curNote || "";
    note.hidden = !s.curNote;
  }

  /* ── 나에게 맞는 플랜은? (취미 정규·고급 / 입시 / 오디션) ──────── */
  function planPurposeKey(plan) {
    return plan === "hobby" ? "hobby" : plan === "exam" ? "exam" : plan === "audition" ? "audition" : "";
  }
  function planFreeHTML() {
    return '<span class="plan-free">' +
      '<span class="plan-free-label">무료혜택 공통프로그램</span>' +
      '<span class="plan-free-list">' +
        '<span><em>녹음수업</em>디테일 모니터링</span>' +
        '<span><em>영상평가</em>영상촬영 모니터링</span>' +
        '<span><em>월말평가</em>월 1회 공개평가</span>' +
        '<span><em>디지털싱글앨범 발매</em>학원 작곡팀 연계</span>' +
      '</span>' +
    '</span>';
  }
  function planHTML(key, selectable) {
    var sel = state.selectedPlan === key;
    var cls = "plan" + (sel ? " selected" : "") + (selectable ? "" : " plan-static");
    var tag = selectable
      ? '<button class="' + cls + '" type="button" data-plan="' + key + '" aria-pressed="' + sel + '">'
      : '<article class="' + cls + '" data-plan="' + key + '">';
    var end = selectable ? "</button>" : "</article>";
    if (key === "hobby") {
      return tag +
        '<span class="plan-top"><span class="plan-tag">취미</span></span>' +
        '<span class="plan-title-row"><span class="plan-h3">취미<small>정규 · 고급</small></span></span>' +
        '<span class="plan-body">' +
          '<span class="ps-block">' +
            '<span class="ps-head"><span class="ps-chip ps-chip-mint">정규반</span><b>월 12만원</b><span>부터</span></span>' +
            '<span class="ps-lines"><span>1:1 주 1회 30분 (월 4회)</span><span>월말 피드백 · 영상 촬영본 전달</span></span>' +
          '</span>' +
          '<span class="ps-block">' +
            '<span class="ps-head"><span class="ps-chip ps-chip-blue">고급반</span><em>단순 취미는 싫다! 보다 전문적으로</em></span>' +
            '<span class="ps-lines"><span>1:1 주 1회 60분 (월 4회)</span><span>녹음·이론·미디·음향수업 병행</span><span>3·6·9·12월 분기별 녹음 + 영상작품 촬영</span></span>' +
          '</span>' +
        '</span>' + end;
    }
    if (key === "exam") {
      var ex = tag +
        '<span class="plan-top"><span class="plan-tag">입시</span></span>' +
        '<span class="plan-title-row"><span class="plan-h3">입시</span></span>' +
        '<span class="plan-lead">레벨테스트로 시작하는 입시 로드맵</span>' +
        '<span class="plan-body">' +
          '<span class="ps-block">' +
            '<span class="plan-steps"><span>예비반</span><i aria-hidden="true">→</i><span>기초반</span><i aria-hidden="true">→</i><span>정규반</span></span>' +
            '<span class="plan-list">' +
              '<span><i class="n">#1</i>레벨테스트 및 예비반 입시 가능성 검토</span>' +
              '<span><i class="n">#2</i>온라인 영상일지</span>' +
              '<span><i class="n">#3</i>레벨별 맞춤수업</span>' +
              '<span><i class="n">#4</i>공통프로그램</span>' +
              '<span><i class="n">#5</i>레벨별 앙상블</span>' +
            '</span>' +
          '</span>' +
          (!selectable ? '<span class="plan-desc">원장님께서 직접 테스트 및 상담을 진행합니다. 전공·레벨 진단부터 남은 일정에 맞춘 1:1 입시 로드맵을 함께 세워요.</span>' : '') +
        '</span>' +
        planFreeHTML() + end;
      return ex;
    }
    return tag +
      '<span class="plan-top"><span class="plan-tag">오디션</span></span>' +
      '<span class="plan-title-row"><span class="plan-h3">오디션</span></span>' +
      '<span class="plan-lead">실전 오디션 집중 트레이닝</span>' +
      '<span class="plan-body">' +
        '<span class="ps-block">' +
          '<span class="ps-head"><span class="ps-chip ps-chip-violet">보컬심화반</span><b>주 2회</b></span>' +
          '<span class="ps-lines"><span>담당강사 1:1 오디션 곡 집중 레슨</span><span>복식호흡·고음발성 연구</span></span>' +
        '</span>' +
        '<span class="ps-block">' +
          '<span class="ps-head"><span class="ps-chip ps-chip-amber">뮤지션반</span><b>주 2회</b></span>' +
          '<span class="ps-lines"><span>1:1 오디션 곡 집중 레슨</span><span>실전 자가반주·작곡까지 악기레슨 병행</span></span>' +
        '</span>' +
      '</span>' +
      planFreeHTML() + end;
  }
  function renderPlans() {
    var s = bySlug(state.subject);
    var grid = $("#planGrid");
    if (!grid) return;
    var eyebrow = $("#plansEyebrow"), title = $("#plansTitle"), hint = $("#plansHint");
    if (s.slug === "admission") {
      eyebrow.textContent = "ADMISSION SYSTEM";
      title.textContent = "몽크 입시 시스템";
      hint.textContent = "원장님 직접 테스트 · 예비반 → 기초반 → 정규반";
      grid.className = "plan-grid single";
      grid.innerHTML = planHTML("exam", false);
    } else if (s.slug === "saxophone") {
      eyebrow.textContent = "CHOOSE YOUR PLAN";
      title.textContent = "나에게 맞는 플랜은?";
      hint.textContent = "색소폰은 입시반 전용으로 운영해요";
      grid.className = "plan-grid single";
      grid.innerHTML = planHTML("exam", true);
    } else {
      eyebrow.textContent = "CHOOSE YOUR PLAN";
      title.textContent = "나에게 맞는 플랜은?";
      hint.textContent = "플랜을 누르면 예약 목적까지 자동으로 이어져요";
      grid.className = "plan-grid";
      grid.innerHTML = planHTML("hobby", true) + planHTML("exam", true) + planHTML("audition", true);
    }
  }
  function selectPlan(key) {
    var s = bySlug(state.subject);
    if (!s || s.slug === "admission") return;
    if (s.slug === "saxophone" && key !== "exam") return;
    state.selectedPlan = key;
    var pk = planPurposeKey(key);
    if (pk && state.form.purposeKey !== "custom") state.form.purposeKey = pk;
    renderPlans();
    updatePurposeUI();
    syncStepButtons();
  }

  function renderChips() {
    var strip = $("#chipStrip");
    strip.innerHTML = SUBJECTS.map(function (s, i) {
      return '<button class="sub-chip" type="button" role="tab" data-subject="' + s.slug + '" aria-selected="' + (s.slug === state.subject) + '">' +
        '<span class="n">' + (i + 1) + '</span>' + esc(s.name) + '</button>';
    }).join("");
    var act = strip.querySelector('[aria-selected="true"]');
    if (act) {
      setTimeout(function () {
        try {
          /* 가로 스트립만 가운데로 — scrollIntoView는 세로 스크롤까지 움직여 배너를 상단 바 밑으로 밀 수 있음 */
          var sr = strip.getBoundingClientRect(), ar = act.getBoundingClientRect();
          var target = strip.scrollLeft + (ar.left - sr.left) - (strip.clientWidth - act.offsetWidth) / 2;
          strip.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
        } catch (e) {
          try { act.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); } catch (e2) {}
        }
      }, 80);
    }
  }

  function renderQuick() {
    var s = bySlug(state.subject);
    var btn = $("#quickBtn");
    if (isExamOnly(s)) {
      btn.hidden = true; btn.disabled = true;
      btn.removeAttribute("data-date"); btn.removeAttribute("data-time");
      return;
    }
    btn.hidden = false;
    var qLabel = "가장 빠른 체험";
    /* 번개(⚡) 대신 깔끔한 라인 시계 아이콘 */
    var clock = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3.2 2"/></svg>';
    if (!live.slots) {
      btn.disabled = true;
      btn.removeAttribute("data-date");
      btn.removeAttribute("data-time");
      btn.innerHTML = '<span class="quick-ico" aria-hidden="true">' + clock + '</span>' +
        '<span class="quick-txt"><b>' + esc(qLabel) + '</b><em>' + (live.error ? "시간표를 불러오지 못했어요" : "시간표 불러오는 중…") + '</em></span>';
      return;
    }
    var f = fastestSlot(s);
    if (!f) {
      btn.disabled = true;
      btn.removeAttribute("data-date");
      btn.removeAttribute("data-time");
      btn.innerHTML = '<span class="quick-ico" aria-hidden="true">' + clock + '</span>' +
        '<span class="quick-txt"><b>' + esc(qLabel) + '</b><em>한 달 안에 열린 시간이 없어요</em></span>';
      return;
    }
    btn.disabled = false;
    btn.dataset.date = f.date;
    btn.dataset.time = f.time;
    var when = dayLabel(f.date) + " " + f.time;
    var main = when + " 바로 예약";
    btn.setAttribute("aria-label", qLabel + ": " + main);
    btn.innerHTML = '<span class="quick-ico" aria-hidden="true">' + clock + '</span>' +
      '<span class="quick-txt"><b>' + esc(qLabel) + '</b><em><span class="qt-mint">' + esc(when) + '</span> 바로 예약</em></span>' +
      '<span class="quick-go" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></span>';
  }

  function calSkeletonHTML() {
    var cells = "", dows = "", i;
    for (i = 0; i < 35; i++) cells += '<span class="skel cal-skel-cell"></span>';
    for (i = 0; i < 7; i++) dows += '<span class="skel cal-skel-d"></span>';
    return '<div class="cal-skel" role="status" aria-live="polite">' +
      '<div class="skel cal-skel-head"></div>' +
      '<div class="cal-skel-dow">' + dows + '</div>' +
      '<div class="cal-skel-grid">' + cells + '</div>' +
      '<p class="api-loading">예약 시간표를 불러오는 중이에요…</p>' +
    '</div>';
  }
  function calErrorHTML() {
    return '<div class="api-err" role="alert">' +
      '<b>시간표를 불러오지 못했어요</b>' +
      '<p>' + esc(live.error || "잠시 후 다시 시도해 주세요.") + '</p>' +
      '<button type="button" class="retry-btn" data-retry-slots>다시 시도</button>' +
      '<p class="api-err-tel">급하시면 <a href="tel:0312642233">031-264-2233</a></p>' +
    '</div>';
  }
  function renderDates() {
    var s = bySlug(state.subject);
    var box = $("#dateCal");
    if (!box) return;
    if (isExamOnly(s)) { box.innerHTML = ""; return; }
    if (!live.slots) { box.innerHTML = live.error ? calErrorHTML() : calSkeletonHTML(); return; }
    renderCalendar(s, dateRange());
  }

  function renderCalendar(s, dates) {
    var box = $("#dateCal");
    if (!box) return;
    if (!dates.length) { box.innerHTML = ""; return; }
    var minD = dates[0], maxD = dates[dates.length - 1];
    if (!calView) {
      var base = state.date ? parseKey(state.date) : minD;
      if (base < minD) base = minD;
      if (base > maxD) base = maxD;
      calView = { y: base.getFullYear(), m: base.getMonth() };
    }
    var y = calView.y, m = calView.m;
    var daysInMonth = new Date(y, m + 1, 0).getDate();
    var startDow = new Date(y, m, 1).getDay();
    var canPrev = new Date(y, m - 1, 1) >= new Date(minD.getFullYear(), minD.getMonth(), 1);
    var canNext = new Date(y, m + 1, 1) <= new Date(maxD.getFullYear(), maxD.getMonth(), 1);
    var openSet = {};
    dates.forEach(function (d) { var k = keyOf(d); if (openTimes(s, k).length) openSet[k] = 1; });
    /* 관리자 체험등록 링크로 미리 선택된 날짜는 실시간 목록과 무관하게 선택 가능한 날로 표시 */
    if (state.entry && state.entry.direct && state.date) {
      var ed = parseKey(state.date);
      if (ed.getFullYear() === y && ed.getMonth() === m) openSet[state.date] = 1;
    }
    var todayK = kstTodayKey();
    var minK = keyOf(minD), maxK = keyOf(maxD);
    var cells = "";
    for (var i = 0; i < startDow; i++) cells += '<span class="cal-pad" aria-hidden="true"></span>';
    for (var day = 1; day <= daysInMonth; day++) {
      var k2 = keyOf(new Date(y, m, day));
      var open = !!openSet[k2], sel = state.date === k2, isToday = k2 === todayK;
      var inRange = k2 >= minK && k2 <= maxK;
      cells += '<button class="cal-day' + (open ? " open" : "") + (sel ? " sel" : "") + (isToday ? " today" : "") + '" type="button" data-date="' + k2 + '"' +
        (open ? "" : " disabled") + ' aria-pressed="' + sel + '"' + (isToday ? ' aria-current="date"' : '') + ' aria-label="' + esc(fmtLong(k2) + (isToday ? " 오늘" : "") + (open ? " 예약가능" : inRange ? " 예약불가" : " 예약기간 밖")) + '">' +
        '<span class="cd">' + day + '</span>' + (isToday ? '<span class="ctoday" aria-hidden="true">오늘</span>' : (open ? '<span class="cdot" aria-hidden="true"></span>' : '')) + '</button>';
    }
    var stale = live.error ? '<div class="cal-stale">최신 시간표를 다시 불러오지 못했어요 · <button type="button" class="retry-link" data-retry-slots>다시 시도</button></div>' : (isRefreshingFromCache() ? '<div class="cal-refresh" role="status" aria-live="polite">' + refreshDotHTML() + '</div>' : '');
    box.innerHTML =
      '<div class="cal-head">' +
        '<button class="cal-nav" type="button" data-cal="-1" aria-label="이전 달"' + (canPrev ? "" : " disabled") + '>‹</button>' +
        '<b class="cal-title">' + y + '년 ' + (m + 1) + '월</b>' +
        '<button class="cal-nav" type="button" data-cal="1" aria-label="다음 달"' + (canNext ? "" : " disabled") + '>›</button>' +
      '</div>' +
      '<div class="cal-dow" aria-hidden="true"><span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span></div>' +
      '<div class="cal-grid">' + cells + '</div>' + stale;
  }

  function renderSlots() {
    var s = bySlug(state.subject);
    var title = $("#slotTitle"), sub = $("#slotSub"), count = $("#slotCount"), box = $("#slots"), note = $("#slotNote");
    sub.textContent = s.name + " · " + s.slotSub;

    if (isExamOnly(s)) {
      title.textContent = "전화·카카오톡으로 예약해 주세요";
      count.textContent = "";
      count.className = "slot-count zero";
      box.innerHTML = "";
      note.innerHTML = "";
      return;
    }

    var footNote = esc(s.desc) + '<br>궁금한 점은 오른쪽 아래 ‘문의’ 버튼을 눌러주세요';

    if (!live.slots) {
      if (live.error) {
        title.textContent = "시간표를 불러오지 못했어요";
        count.textContent = "오류";
        count.className = "slot-count zero";
        box.innerHTML = '<div class="empty-slots">예약 시간표를 불러오지 못했어요.<br>왼쪽 달력의 <b>다시 시도</b>를 눌러 주세요.</div>';
        note.innerHTML = '전화 문의 <a href="tel:0312642233">031-264-2233</a>';
      } else {
        title.textContent = "예약 시간표를 불러오는 중…";
        count.textContent = "불러오는 중";
        count.className = "slot-count zero";
        var sk = "";
        for (var si = 0; si < 6; si++) sk += '<span class="skel slot-skel" aria-hidden="true"></span>';
        box.innerHTML = sk;
        note.innerHTML = footNote;
      }
      return;
    }

    if (!state.date) {
      title.textContent = "예약 가능한 날짜가 없어요";
      count.textContent = "예약가능 없음";
      count.className = "slot-count zero";
      box.innerHTML = '<div class="empty-slots">한 달 안에 열린 시간이 없어요.<br>학원으로 전화 주시면 다음 주 일정을 안내드려요.</div>';
      note.innerHTML = '전화 문의 <a href="tel:0312642233">031-264-2233</a>';
      return;
    }

    title.textContent = fmtLong(state.date) + (dayDiff(state.date) === 0 ? " · 오늘" : dayDiff(state.date) === 1 ? " · 내일" : "");
    var entryTime = (state.entry && state.entry.direct && state.time) ? state.time : null;
    var groups = slotGroupsFor(s.slug, state.date).slice();
    var presetMissing = false;
    if (entryTime && !groups.some(function (g) { return g.t === entryTime; })) {
      groups.push({ t: entryTime, teachers: [], preset: true });
      groups.sort(function (a, b) { return a.t.localeCompare(b.t); });
      presetMissing = true;
    }
    count.textContent = groups.length ? "예약가능 " + groups.length + "칸" : "마감";
    count.className = "slot-count" + (groups.length ? "" : " zero");

    box.innerHTML = groups.length ? groups.map(function (g) {
      var sel = state.time === g.t;
      var subTxt = sel ? "선택됨" : "예약가능";
      var aria = g.t + " 예약가능, 이 시간으로 신청하기";
      return '<button class="slot open' + (sel ? " sel" : "") + '" type="button" data-time="' + g.t + '" aria-pressed="' + sel + '" aria-label="' + esc(aria) + '">' +
        '<span class="t">' + g.t + '</span><span class="s">' + subTxt + '</span></button>';
    }).join("") : '<div class="empty-slots">' + (dayDiff(state.date) === 0 ? "오늘은 남은 예약 가능한 시간이 없어요." : "이 날은 예약 가능한 시간이 없어요.") + '<br>다른 날짜를 선택하거나 학원으로 전화 주세요.</div>';

    if (presetMissing) {
      note.innerHTML = '<span class="slot-warn">관리자 링크로 선택한 시간이 지금 예약 가능한 목록에 없어요. 시간이 바뀌었으면 다른 시간을 선택해 주세요.</span><br>' + footNote;
    } else if (live.error) {
      note.innerHTML = '<span class="slot-warn">최신 시간표를 다시 불러오지 못했어요.</span> <button type="button" class="retry-link" data-retry-slots>다시 시도</button><br>' + footNote;
    } else if (isRefreshingFromCache()) {
      note.innerHTML = '<span class="slot-refreshing" role="status" aria-live="polite">' + refreshDotHTML() + '</span><br>' + footNote;
    } else {
      note.innerHTML = footNote;
    }
  }

  function renderCta() {
    var bar = $("#ctaBar");
    var cs = bySlug(state.subject);
    var go = $("#ctaGo");
    if (go) go.textContent = isExamOnly(cs) ? (cs.slug === "admission" ? "입시 상담 신청" : "레벨테스트 신청") : "신청하기";
    var show = state.view === "book" && !!state.time && state.date && !isSheetOpen() && !isLookupOpen();
    if (show) {
      var s = cs;
      $("#ctaWhen").textContent = fmtDot(state.date, state.time) + " · " + s.name;
      $("#ctaSub").textContent = s.slotSub + " · 무료 · 등록 의무 없음";
    }
    bar.classList.toggle("on", show);
    bar.setAttribute("aria-hidden", show ? "false" : "true");
    document.body.classList.toggle("hascta", show);
  }

  /* ── 시트 열기/닫기 ───────────────────────────────────────────── */
  function isSheetOpen() { return $("#sheet").classList.contains("on"); }
  function isLookupOpen() { return $("#lookupModal").classList.contains("on"); }

  function openSheet(startStep) {
    var s = bySlug(state.subject);
    if (!s || !state.date || !state.time) return;
    var pk = planPurposeKey(state.selectedPlan);
    if (pk && state.form.purposeKey !== "custom") {
      state.form.purposeKey = pk;
      updatePurposeUI();
    }
    state.doneBooking = null;
    state.submitting = false;
    state.step = typeof startStep === "number" ? Math.max(0, Math.min(LAST_STEP, startStep)) : 0;
    hideSuccess();
    hideSubmitError();
    $("#submitBtn").classList.remove("loading");
    $("#submitBtn").removeAttribute("aria-busy");

    $("#sheet").classList.add("on");
    $("#sheet").setAttribute("aria-hidden", "false");
    $("#veil").classList.add("on");
    document.body.classList.add("locked");

    applyStepUI(false);
    renderCta();
    setTimeout(function () { focusStep(state.step); }, 380);
  }

  function closeSheet() {
    if (!isSheetOpen()) return;
    if (state.submitting) { toast("예약을 저장하고 있어요. 잠시만 기다려 주세요"); return; }
    var wasDone = !!state.doneBooking;
    $("#sheet").classList.remove("on");
    $("#sheet").setAttribute("aria-hidden", "true");
    if (!isLookupOpen()) {
      $("#veil").classList.remove("on");
      document.body.classList.remove("locked");
    }
    if (wasDone) {
      hideSuccess();
      resetForm();
      state.step = 0;
      state.doneBooking = null;
      $("#sheetTrack").style.transform = "translateX(0%)";
      $$("#progress i").forEach(function (el) { el.classList.remove("on"); });
      $("#sheetBack").classList.remove("show");
      renderSheetContext();
    }
    renderCta();
  }

  /* [← 이전]·닫기(×)·배경·ESC: 미리 선택된 링크로 열린 시트는 히스토리를 한 칸 되돌려 2페이지(날짜/시간 선택)로 자연스럽게 복귀 */
  function requestCloseSheet() {
    if (state.submitting) { toast("예약을 저장하고 있어요. 잠시만 기다려 주세요"); return; }
    if (isSheetOpen() && history.state && history.state.sheet === "pick") {
      try { history.back(); return; } catch (e) {}
    }
    closeSheet();
  }

  function hideSuccess() {
    state.doneBooking = null;
    $("#successView").classList.remove("on");
    $("#successView").setAttribute("aria-hidden", "true");
    $("#sheetViewport").style.display = "";
    var conf = $("#confetti");
    if (conf) conf.innerHTML = "";
  }

  /* ── 시트 스텝 UI (4단계) ────────────────────────────────────── */
  /* 관리자 체험등록 등 미리 선택된 링크로 바로 신청서를 열었을 때 — 상단 선택 요약(과목·날짜(요일)·시간)과 [← 이전] */
  function renderSheetPick() {
    var pick = $("#sheetPick"), ctx = $("#sheetContext");
    var s = bySlug(state.subject);
    var show = !!(s && state.entry && state.entry.direct && state.date && state.time && !state.doneBooking);
    if (pick) pick.hidden = !show;
    if (ctx) ctx.hidden = show;
    if (!show) return;
    var kicker = $("#sheetPickKicker");
    if (kicker) kicker.textContent = isExamOnly(s) ? "선택한 레벨테스트·상담" : "선택한 체험";
    var when = $("#sheetPickWhen");
    if (when) when.textContent = s.name + " · " + fmtLong(state.date) + " · " + state.time;
    var meta = $("#sheetPickMeta");
    if (meta) {
      var parts = [];
      if (state.entry.from === "admin") parts.push("관리자 체험등록");
      if (state.teacherId) {
        var tn = teacherNameFor(state.date, state.time, state.teacherId);
        parts.push("강사 " + (tn || state.teacherId));
      }
      parts.push(s.slotSub);
      meta.textContent = parts.join(" · ");
    }
  }
  function renderSheetContext() {
    var s = bySlug(state.subject);
    if (!s) return;
    var ctx = $("#sheetContext");
    renderSheetPick();
    if (state.doneBooking) {
      ctx.textContent = "신청 완료 · " + fmtLong(state.doneBooking.date) + " " + state.doneBooking.time + " · " + s.name;
      return;
    }
    if (!state.date) { ctx.textContent = ""; return; }
    ctx.textContent = s.name + " · " + fmtLong(state.date) + " " + (state.time || "");
  }

  function applyStepUI(scrollBody) {
    var step = state.step;
    $("#sheetTrack").style.transform = "translateX(-" + (step * 100) + "%)";
    $$("#progress i").forEach(function (el, i) {
      el.classList.toggle("on", state.doneBooking ? true : i <= step);
    });
    var back = $("#sheetBack");
    var showBack = !state.doneBooking && step > 0;
    back.classList.toggle("show", showBack);
    back.disabled = !showBack;

    renderSheetContext();
    if (step === 3) { updateGenderUI(); updatePurposeUI(); }
    syncStepButtons();
    applyParentUI();

    if (scrollBody) {
      var body = document.querySelector('.step[data-step="' + step + '"] .step-body');
      if (body) body.scrollTop = 0;
    }
  }

  function goStep(n) {
    if (state.doneBooking) return;
    hideSubmitError();
    state.step = Math.max(0, Math.min(LAST_STEP, n));
    applyStepUI(true);
    setTimeout(function () { focusStep(state.step); }, 340);
  }

  function focusStep(step) {
    if (state.doneBooking || !isSheetOpen()) return;
    if (step === 3) {
      /* 4페이지(성별·목적)는 입력칸이 아래쪽이라 자동 포커스하지 않음 — 모바일 키보드가 화면을 가리지 않게. 이전 칸 Enter로 넘어온 포커스도 풀어 둔다 */
      var ae = document.activeElement;
      if (ae && ae.blur && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) ae.blur();
      return;
    }
    var el = null;
    if (step === 0) el = $("#inName");
    else if (step === 1) el = $("#inPhone");
    else if (step === 2) el = $("#inBirth");
    if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
  }

  /* 4페이지 본문을 부드럽게 해당 영역으로 스크롤 */
  function scrollStepTo(sel) {
    var step = document.querySelector('.step[data-step="3"]');
    if (!step) return;
    var body = step.querySelector(".step-body");
    var el = typeof sel === "string" ? step.querySelector(sel) : sel;
    if (!body || !el) return;
    var top = el.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 10;
    top = Math.max(0, top);
    try { body.scrollTo({ top: top, behavior: "smooth" }); } catch (e) { body.scrollTop = top; }
  }

  function syncStepButtons() {
    $("#next1").disabled = !validName();
    $("#next2").disabled = !validPhone();
    $("#next3").disabled = !validBirth();
    $("#submitBtn").disabled = state.submitting || !(validGender() && validPurpose());
  }

  /* ── 학부모 칩 (1·2단계 성함·연락처 → 3·4단계 출생연도·성별 문구도 전환) ── */
  function applyParentUI() {
    var on = !!state.form.isParent;
    var cb = $("#inParent"); if (cb) cb.setAttribute("aria-pressed", on ? "true" : "false");
    var q0 = $("#sheetQ0"); if (q0) q0.textContent = on ? "아이 이름이 어떻게 되시나요?" : "성함이 어떻게 되시나요?";
    var nl = $("#nameLabel"); if (nl) nl.textContent = on ? "아이 이름" : "성함";
    var inp = $("#inName"); if (inp) inp.placeholder = on ? "아이 이름" : "홍길동";
    var er = $("#errName"); if (er) er.textContent = on ? "아이 이름을 2자 이상 입력해 주세요." : "성함을 2자 이상 입력해 주세요.";
    var q1 = $("#sheetQ1"); if (q1) q1.textContent = on ? "학부모님 연락처를 알려주세요" : "연락처를 알려주세요";
    var pl = $("#phoneLabel"); if (pl) pl.textContent = on ? "학부모 연락처" : "휴대폰 번호";
    var ep = $("#errPhone"); if (ep) ep.textContent = on ? "학부모 연락처를 정확히 입력해 주세요." : "휴대폰 번호를 정확히 입력해 주세요.";
    var q2 = $("#sheetQ2"); if (q2) q2.textContent = on ? "아이의 출생연도를 알려주세요" : "출생연도를 알려주세요";
    var bl = $("#birthLabel"); if (bl) bl.textContent = on ? "아이 출생연도" : "출생연도";
    var gt = $("#secGenderT"); if (gt) gt.innerHTML = "<em>01</em>" + (on ? "아이의 성별을 선택해 주세요" : "성별을 선택해 주세요");
  }

  /* ── 개인정보 동의 상세 토글 ─────────────────────────────────── */
  var CONSENT_MORE_TXT = "개인정보 수집·이용 동의 내용 보기";
  var CONSENT_LESS_TXT = "개인정보 수집·이용 동의 내용 접기";
  function toggleConsentDetail() {
    var more = $("#consentMore"), detail = $("#consentDetail");
    if (!more || !detail) return;
    var open = detail.hidden;
    detail.hidden = !open;
    more.setAttribute("aria-expanded", open ? "true" : "false");
    more.textContent = open ? CONSENT_LESS_TXT : CONSENT_MORE_TXT;
  }
  function collapseConsentDetail() {
    var more = $("#consentMore"), detail = $("#consentDetail");
    if (detail) detail.hidden = true;
    if (more) { more.setAttribute("aria-expanded", "false"); more.textContent = CONSENT_MORE_TXT; }
  }
  /* ── 성별 · 목적 ─────────────────────────────────────────────── */
  function updateGenderUI() {
    $$(".gender-btn").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-gender") === state.form.gender ? "true" : "false");
    });
  }
  function pickGender(g) {
    if (!g) return;
    state.form.gender = g;
    updateGenderUI();
    syncStepButtons();
    scrollStepTo("#secPurpose");
  }

  function updatePurposeUI() {
    $$(".purpose-btn").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-purpose") === state.form.purposeKey ? "true" : "false");
    });
    var isCustom = state.form.purposeKey === "custom";
    $("#purposeCustom").classList.toggle("show", isCustom);
    if (isCustom) $("#inCustom").value = state.form.custom;
    syncStepButtons();
  }

  /* ── 신청 완료 ────────────────────────────────────────────────── */
  /* ── 신청 완료 (POST ?api=book) ───────────────────────────────── */
  function showSubmitError(msg, action) {
    var el = $("#submitError");
    if (!el) { toast(msg); return; }
    el.textContent = msg;
    /* 36차: 마감·중복처럼 고객이 바로 이어서 할 일이 있으면 오류 줄 안에 버튼으로 붙인다 */
    if (action && action.label && action.onClick) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "submit-error-btn";
      b.textContent = action.label;
      b.addEventListener("click", action.onClick);
      el.appendChild(b);
    }
    el.hidden = false;
  }
  function hideSubmitError() {
    var el = $("#submitError");
    if (el) { el.hidden = true; el.textContent = ""; }
  }
  /* POST ?api=book 본문 — Code.gs trialWebBook_ 스펙 그대로
     { slug, date, time, name, phone, birth, gender('male'|'female'), purpose, isParent, memo, consent:true, hp:""(허니팟) }
     · 31차 학부모 칩: GAS book 스펙의 연락처는 phone 하나뿐 — 학부모 ON이면 name=아이 이름,
       phone=학부모 연락처, birth=아이 출생연도, gender=아이 성별을 싣고 isParent:true로 표시한다.
     · 관리자 체험등록 링크의 teacherId(또는 teacher 이름)가 있으면 teacherId로 고정한다. */
  function buildBookPayload() {
    var s = bySlug(state.subject);
    var payload = {
      api: "book",
      slug: s.slug,
      date: state.date,
      time: state.time,
      name: state.form.name.trim(),
      phone: phoneDigits(),
      birth: state.form.birth,
      gender: state.form.gender,
      purpose: purposeLabel(),
      isParent: !!state.form.isParent,
      memo: "",
      consent: true,
      hp: ""
    };
    if (state.teacherId) payload.teacherId = resolveTeacherId(s.slug, state.date, state.time, state.teacherId);
    return payload;
  }
  function submitBooking() {
    if (state.submitting || state.doneBooking) return;
    if (!validName()) { goStep(0); return; }
    if (!validPhone()) { goStep(1); return; }
    if (!validBirth()) { goStep(2); return; }
    if (state.step !== 3) goStep(3);
    if (!validGender()) { scrollStepTo("#secGender"); return; }
    if (!validPurpose()) { scrollStepTo(state.form.purposeKey === "custom" ? "#purposeCustom" : "#secPurpose"); return; }
    var s = bySlug(state.subject);
    if (isExamOnly(s)) { showSubmitError("온라인 예약을 받지 않는 과목이에요. 학원으로 연락해 주세요(031-264-2233)."); return; }
    if (!state.date || !state.time) { showSubmitError("날짜와 시간을 먼저 선택해 주세요."); return; }
    hideSubmitError();
    state.submitting = true;
    var btn = $("#submitBtn");
    btn.classList.add("loading");
    btn.disabled = true;
    btn.setAttribute("aria-busy", "true");
    apiPost("book", buildBookPayload(), BOOK_TIMEOUT_MS).then(function (data) {
      if (!data || data.ok !== true) throw new Error((data && data.error) || "예약을 저장하지 못했어요.");
      state.submitting = false;
      btn.classList.remove("loading");
      btn.removeAttribute("aria-busy");
      btn.disabled = false;
      completeBooking(data);
      loadSlots(true);
    }).catch(function (err) {
      state.submitting = false;
      btn.classList.remove("loading");
      btn.removeAttribute("aria-busy");
      btn.disabled = false;
      var msg = apiErrorText(err);
      var closed = /마감|지난 시간|첫 수업 전/.test(msg);
      var dup = /이미 같은 시간에 예약이 있습니다/.test(msg);
      loadSlots(true);
      if (closed) {
        /* 마감·지난 시간 — 선택을 풀고 '다른 시간 선택' 버튼으로 바로 시간표로 돌려보낸다 */
        state.time = null;
        if (state.entry && state.entry.direct) dropPresetEntry();
        renderDates();
        renderSlots();
        renderCta();
        renderSheetContext();
        showSubmitError(msg, { label: "다른 시간 선택", onClick: pickAnotherTime });
      } else if (dup) {
        showSubmitError(msg, { label: "예약 조회", onClick: openLookupForCurrentForm });
      } else {
        showSubmitError(msg);
      }
    });
  }
  /* 36차: 마감으로 되돌아온 고객 — 시트를 닫고 시간표로 안내(입력한 값은 그대로 남아 다음 선택 때 4단계로 복귀) */
  function pickAnotherTime() {
    hideSubmitError();
    closeSheet();
    toast("다른 시간을 선택해 주세요");
    setTimeout(function () {
      /* 달력과 시간 칸이 같이 보이도록 날짜·시간 격자 맨 위로 */
      var el = document.querySelector(".book-grid") || $("#slotTitle");
      if (el) { try { el.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { el.scrollIntoView(); } }
    }, 80);
  }
  /* 36차: 이미 같은 시간 예약이 있을 때 — 시트를 닫고 지금 입력값으로 예약 조회를 바로 연다 */
  function openLookupForCurrentForm() {
    var nm = state.form.name.trim();
    var ph = formatPhone(phoneDigits());
    hideSubmitError();
    closeSheet();
    openLookup({ name: nm, phone: ph }, true);
  }
  function completeBooking(res) {
    var s = bySlug(res.subjectSlug || state.subject) || bySlug(state.subject);
    var booking = {
      key: String(res.key || ""),
      id: String(res.id || res.bookingId || res.key || ""),
      subject: res.subjectSlug || state.subject,
      subjectLabel: res.subjectLabel || s.name,
      date: res.date || state.date,
      time: res.time || state.time,
      teacherId: String(res.teacherId || state.teacherId || ""),
      teacherName: String(res.teacherName || ""),
      name: res.name || state.form.name.trim(),
      phone: formatPhone(phoneDigits()),
      phoneDigits: phoneDigits(),
      birthYear: state.form.birth, gender: state.form.gender, genderLabel: genderLabel(),
      purposeLabel: purposeLabel(), isParent: !!state.form.isParent,
      registered: !!res.registered, cancelled: false, created: Date.now()
    };
    state.submitting = false;
    state.doneBooking = booking;
    $("#submitBtn").classList.remove("loading");
    $("#submitBtn").removeAttribute("aria-busy");
    $("#submitBtn").disabled = false;

    renderSuccess(booking);

    /* 예약 완료 뒤에는 미리 선택된 링크 진입 상태를 풀고 히스토리 표시도 지운다 */
    state.entry = null;
    state.teacherId = null;
    if (history.state && history.state.sheet === "pick") {
      try { history.replaceState({ view: "book", subject: state.subject, depth: history.state.depth || 0 }, "", location.href); } catch (e) {}
    }

    state.time = null;
    var ot = openTimes(s, state.date);
    if (ot.length === 0) {
      var nd = nearestOpenDate(s);
      if (nd) state.date = nd;
    }
    calView = null;
    renderDates();
    renderSlots();
    renderQuick();
    renderCta();
    applyStepUI(false);
    $$("#progress i").forEach(function (el) { el.classList.add("on"); });
    $("#sheetBack").classList.remove("show");
  }

  function passRow(k, v) {
    return '<div class="pass-row"><span class="k">' + k + '</span><span class="v">' + v + '</span></div>';
  }

  /* ── 구글 캘린더에 추가 링크 ────────────────────────────────────
     예약 날짜·시간은 KST 로컬 표기, 30분 길이 (구글 캘린더 템플릿 링크) */
  var MONK_ADDR = "경기 용인시 수지구 현암로 111 진성프라자 5·6층 몽크실용음악학원";
  var MONK_TEL = "031-264-2233";
  function calLabel(s) {
    if (s && s.slug === "admission") return "원장님 직접 테스트·상담";
    if (s && s.slug === "saxophone") return "1:1 레벨테스트 및 상담";
    return "무료체험";
  }
  function gcalStamp(dateKey, timeStr, addMin) {
    var p = parseKey(dateKey);
    var tm = String(timeStr || "00:00").split(":");
    var d = new Date(p.getFullYear(), p.getMonth(), p.getDate(), parseInt(tm[0], 10), parseInt(tm[1] || "0", 10) + (addMin || 0), 0);
    return String(d.getFullYear()) + pad(d.getMonth() + 1) + pad(d.getDate()) + "T" +
      pad(d.getHours()) + pad(d.getMinutes()) + "00";
  }
  function passCode(b) {
    var raw = String(b.key || b.id || "").replace(/^WEB:/, "").replace(/-/g, "");
    return raw ? raw.slice(0, 8).toUpperCase() : "MONK";
  }
  function googleCalUrl(b) {
    var s = bySlug(b.subject);
    if (!s) return "#";
    return "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      "&text=" + encodeURIComponent("몽크 " + calLabel(s) + " · " + s.name) +
      "&dates=" + encodeURIComponent(gcalStamp(b.date, b.time, 0) + "/" + gcalStamp(b.date, b.time, 30)) +
      "&details=" + encodeURIComponent("문의 " + MONK_TEL + " · 예약번호 " + passCode(b)) +
      "&location=" + encodeURIComponent(MONK_ADDR) +
      "&ctz=" + encodeURIComponent("Asia/Seoul");
  }
  function renderSuccess(b) {
    var s = bySlug(b.subject);
    var d = parseKey(b.date);
    $("#successSub").innerHTML = esc(fmtLong(b.date)) + " " + esc(b.time) + " · " + esc(s.name) +
      "<br>확정 안내는 카카오톡 알림톡으로 보내드려요.";
    var q = encodeURIComponent("몽크실용음악학원");
    var naver = "https://map.naver.com/p/search/" + q;
    var kakao = "https://map.kakao.com/link/search/" + q;
    var rows = passRow("신청자", esc(b.name) + " · " + esc(b.phone));
    if (b.birthYear) rows += passRow(b.isParent ? "아이 출생연도·성별" : "출생연도·성별", esc(b.birthYear) + "년생 · " + esc(b.genderLabel || ""));
    rows += passRow("확정 안내", "카카오톡 알림톡");
    rows += passRow("목적", esc(b.purposeLabel));
    $("#successPass").innerHTML =
      '<div class="pass">' +
        '<div class="pass-top"><span class="l">' + (s.admission ? "MONK ADMISSION PASS" : s.slug === "saxophone" ? "MONK LEVEL TEST PASS" : "MONK TRIAL PASS") + '</span><span class="no">' + esc(passCode(b)) + '</span></div>' +
        '<div class="pass-when"><b>' + esc((d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + DOW[d.getDay()] + ") " + b.time) + '</b>' +
          '<span>' + esc(s.name) + (s.admission ? " · 입시상담" : s.slug === "saxophone" ? " · 레벨테스트·상담" : " · 30분") + '</span></div>' +
        '<div class="pass-rows">' + rows + '</div>' +
        '<div class="pass-map">' +
          '<b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>오시는 길</b>' +
          '<p>경기 용인시 수지구 현암로 111<br>진성프라자 5·6층 (죽전동)</p>' +
          '<div class="map-btns">' +
            '<a class="map-btn naver" href="' + naver + '" target="_blank" rel="noopener noreferrer">네이버지도</a>' +
            '<a class="map-btn kakao" href="' + kakao + '" target="_blank" rel="noopener noreferrer">카카오맵</a>' +
            '<a class="map-btn tel" href="tel:0312642233">031-264-2233</a>' +
          '</div>' +
        '</div>' +
        '<div class="pass-note"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>' +
          '<span><b>빈손으로 오세요!</b> 악기·장비가 학원에 모두 준비되어 있어요. 편한 복장으로 5분 전에 도착해 주세요.</span></div>' +
      '</div>';

    var cal = $("#successCal");
    if (cal) cal.href = googleCalUrl(b);
    $("#successView").classList.add("on");
    $("#successView").setAttribute("aria-hidden", "false");
    $("#sheetViewport").style.display = "none";
    renderSheetContext();
    launchConfetti();
    var sc = $(".success-scroll");
    if (sc) sc.scrollTop = 0;
  }
  function launchConfetti() {
    var box = $("#confetti");
    if (!box) return;
    box.innerHTML = "";
    var colors = ["#6a5bb5", "#8a76e0", "#9fe0c5", "#2eab68", "#f6c453", "#e88aa6"];
    for (var i = 0; i < 16; i++) {
      var el = document.createElement("i");
      el.style.left = (6 + Math.random() * 88) + "%";
      el.style.background = colors[i % colors.length];
      el.style.setProperty("--dx", (Math.random() * 90 - 45) + "px");
      el.style.setProperty("--rot", (Math.random() * 520 - 260) + "deg");
      el.style.animationDelay = (Math.random() * 0.18) + "s";
      el.style.animationDuration = (1.2 + Math.random() * 0.6) + "s";
      box.appendChild(el);
    }
  }

  function resetForm() {
    state.form = blankForm();
    state.submitting = false;
    hideSubmitError();
    var fields = ["#inName", "#inPhone", "#inBirth", "#inCustom"];
    fields.forEach(function (sel) {
      var el = $(sel);
      if (el) { el.value = ""; el.classList.remove("bad"); }
    });
    ["#errName", "#errPhone", "#errBirth", "#errCustom"].forEach(function (sel) {
      var el = $(sel); if (el) el.classList.remove("show");
    });
    $$(".gender-btn").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    $$(".purpose-btn").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    $("#purposeCustom").classList.remove("show");
    collapseConsentDetail();
    applyParentUI();
    syncStepButtons();
  }

  /* ── 예약조회 (실시간 API ?api=lookup · ?api=cancel) ─────────── */
  var lookupState = { name: "", phone: "", results: null, loading: false, error: "", confirmId: null, cancelBusy: false, cancelError: "" };
  var LABEL_SLUG = {
    "보컬(남)": "vocal", "보컬": "vocal", "보컬(여)": "vocal-f",
    "재즈피아노": "jazz-piano", "피아노": "jazz-piano",
    "작곡": "compose", "미디": "midi", "싱어송라이터": "singer-songwriter",
    "기타": "guitar", "베이스": "bass", "드럼": "drum"
  };
  function normBooking(b) {
    var slug = resolveSlug(b.subjectSlug) || resolveSlug(b.subject) || LABEL_SLUG[String(b.subjectLabel || b.subject || "").trim()] || "";
    return {
      key: String(b.key || ""),
      date: String(b.date || ""),
      time: String(b.time || ""),
      subject: slug,
      subjectLabel: String(b.subjectLabel || b.subject || ""),
      teacherName: String(b.teacherName || ""),
      cancelled: !!b.cancelled,
      registered: !!b.registered
    };
  }
  function subjectOfBooking(b) {
    if (b.subject && SUBJ_BY_SLUG[b.subject]) return SUBJ_BY_SLUG[b.subject];
    return { slug: b.subject || "", name: b.subjectLabel || "체험", slotSub: "30분 1:1 무료체험" };
  }

  function renderLookupBody() {
    var body = $("#lookupBody");
    if (lookupState.loading) {
      body.innerHTML = '<div class="lk-loading" role="status" aria-live="polite"><span class="lk-spinner" aria-hidden="true"></span><b>예약을 조회하는 중이에요…</b></div>';
      return;
    }
    if (lookupState.error) {
      body.innerHTML = '<div class="lk-error" role="alert"><b>예약을 조회하지 못했어요</b><p>' + esc(lookupState.error) + '</p>' +
        '<div class="lk-error-actions"><button class="lk-btn" type="button" data-lk="retry">다시 시도</button>' +
        '<button class="btn-secondary" type="button" data-lk="again">다시 입력하기</button></div></div>';
      return;
    }
    if (lookupState.results === null) {
      body.innerHTML =
        '<form class="lk-form" id="lookupForm" novalidate>' +
          '<label class="field"><span class="field-label">예약자 성함</span>' +
            '<input class="big-input" id="lkName" type="text" placeholder="홍길동" maxlength="20" autocomplete="name" value="' + esc(lookupState.name) + '">' +
            '<span class="field-err" id="lkErrName">성함을 입력해 주세요.</span></label>' +
          '<label class="field"><span class="field-label">연락처</span>' +
            '<input class="big-input" id="lkPhone" type="tel" inputmode="numeric" placeholder="010-0000-0000" maxlength="13" value="' + esc(lookupState.phone) + '">' +
            '<span class="field-err" id="lkErrPhone">연락처를 정확히 입력해 주세요.</span></label>' +
          '<button class="lk-btn" type="submit">예약 조회</button>' +
        '</form>';
      bindLookupForm();
    } else if (lookupState.results.length === 0) {
      body.innerHTML = '<div class="lk-empty"><b>해당 정보로 접수된 예약이 없어요</b>성함과 연락처를 다시 확인해 주세요.</div>' +
        '<button class="btn-secondary lk-again" type="button" data-lk="again">다시 입력하기</button>';
    } else {
      body.innerHTML = '<div class="lk-results">' + lookupState.results.map(renderRes).join("") + '</div>' +
        '<button class="btn-secondary lk-again" type="button" data-lk="again">다른 이름으로 조회</button>';
    }
  }

  function renderRes(b) {
    var s = subjectOfBooking(b);
    var d = parseKey(b.date);
    var key = b.key || "";
    var confirming = lookupState.confirmId === key;
    var phoneFmt = formatPhone(String(lookupState.phone || "").replace(/\D/g, ""));
    var nm = String(lookupState.name || "").trim();
    var stClass = b.cancelled ? " off" : (!b.registered ? " pending" : "");
    var stText = b.cancelled ? "취소됨" : (b.registered ? "예약 확정" : "예약 접수 · 확인 중");
    var sub = s.slotSub || "";
    var actions = "";
    if (!b.cancelled) {
      if (confirming) {
        actions = '<div class="confirm-box"><p>이 예약을 취소할까요? 취소하면 그 시간은 다른 분께 다시 열려요.</p>' +
          (lookupState.cancelError ? '<p class="confirm-err" role="alert">' + esc(lookupState.cancelError) + '</p>' : '') +
          '<div class="row"><button type="button" data-lk="cancelNo"' + (lookupState.cancelBusy ? " disabled" : "") + '>닫기</button>' +
          '<button type="button" class="yes" data-lk="cancelYes" data-id="' + esc(key) + '"' + (lookupState.cancelBusy ? " disabled" : "") + '>' + (lookupState.cancelBusy ? "취소 중…" : "예약 취소") + '</button></div></div>';
      } else if (b.registered) {
        actions = '<p class="res-contact">취소·변경은 학원으로 연락해 주세요 · <a href="tel:0312642233">031-264-2233</a></p>' +
          '<div class="res-actions"><button type="button" data-lk="rebook" data-id="' + esc(key) + '">같은 과목 다시 예약</button></div>';
      } else {
        actions = '<div class="res-actions"><button type="button" class="cn" data-lk="askCancel" data-id="' + esc(key) + '">예약 취소</button>' +
          '<button type="button" data-lk="rebook" data-id="' + esc(key) + '">같은 과목 다시 예약</button></div>';
      }
    }
    return '<div class="res' + (b.cancelled ? " canceled" : "") + '">' +
      '<div class="res-top"><span class="sub">' + esc(s.name) + '</span><span class="st' + stClass + '">' + stText + '</span></div>' +
      '<div class="res-when">' + (d.getMonth() + 1) + '/' + d.getDate() + ' (' + DOW[d.getDay()] + ') ' + esc(b.time) +
        '<small>' + esc(sub) + '</small></div>' +
      '<div class="res-meta">' + esc(nm) + ' · ' + esc(phoneFmt) + '</div>' + actions + '</div>';
  }

  function bindLookupForm() {
    var form = $("#lookupForm");
    if (!form) return;
    var phone = $("#lkPhone");
    phone.addEventListener("input", function () { phone.value = formatPhone(phone.value); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      runLookup($("#lkName").value.trim(), phone.value);
    });
  }

  function runLookup(name, phone) {
    var nm = String(name || "").trim();
    var digits = String(phone || "").replace(/\D/g, "");
    var ok = true;
    var nEl = $("#lkName"), pEl = $("#lkPhone"), eN = $("#lkErrName"), eP = $("#lkErrPhone");
    if (nm.length < 1) { if (nEl) nEl.classList.add("bad"); if (eN) eN.classList.add("show"); ok = false; }
    else if (nEl) { nEl.classList.remove("bad"); if (eN) eN.classList.remove("show"); }
    if (digits.length < 10) { if (pEl) pEl.classList.add("bad"); if (eP) eP.classList.add("show"); ok = false; }
    else if (pEl) { pEl.classList.remove("bad"); if (eP) eP.classList.remove("show"); }
    if (!ok) return;

    lookupState.name = nm;
    lookupState.phone = formatPhone(digits);
    lookupState.loading = true;
    lookupState.error = "";
    lookupState.results = null;
    lookupState.confirmId = null;
    lookupState.cancelBusy = false;
    lookupState.cancelError = "";
    renderLookupBody();
    apiFetch(API_BASE + "?api=lookup&name=" + encodeURIComponent(nm) + "&phone=" + encodeURIComponent(digits) + "&_=" + Date.now(), { method: "GET", cache: "no-store" }).then(function (data) {
      if (!data || data.ok !== true) throw new Error((data && data.error) || "예약을 조회하지 못했어요.");
      lookupState.loading = false;
      lookupState.results = (Array.isArray(data.bookings) ? data.bookings : []).map(normBooking);
      renderLookupBody();
    }).catch(function (err) {
      lookupState.loading = false;
      lookupState.results = null;
      lookupState.error = apiErrorText(err);
      renderLookupBody();
    });
  }

  /* 웹 예약 취소 — POST ?api=cancel {key, name, phone} (확정된 예약은 서버가 학원 연락 안내를 돌려준다) */
  function doCancel(key) {
    if (lookupState.cancelBusy) return;
    lookupState.cancelBusy = true;
    lookupState.cancelError = "";
    renderLookupBody();
    apiPost("cancel", { key: key, name: String(lookupState.name || "").trim(), phone: String(lookupState.phone || "").replace(/\D/g, "") }, CANCEL_TIMEOUT_MS).then(function (data) {
      if (!data || data.ok !== true) throw new Error((data && data.error) || "예약을 취소하지 못했어요.");
      lookupState.cancelBusy = false;
      lookupState.confirmId = null;
      lookupState.cancelError = "";
      toast(data.already ? "이미 취소된 예약이에요" : "예약이 취소되었어요");
      runLookup(lookupState.name, lookupState.phone);
      loadSlots(true);
    }).catch(function (err) {
      lookupState.cancelBusy = false;
      lookupState.cancelError = apiErrorText(err);
      renderLookupBody();
    });
  }

  function openLookup(prefill, autoRun) {
    lookupState.loading = false;
    lookupState.error = "";
    lookupState.results = null;
    lookupState.confirmId = null;
    lookupState.cancelBusy = false;
    lookupState.cancelError = "";
    lookupState.name = (prefill && prefill.name) || "";
    lookupState.phone = (prefill && prefill.phone) || "";
    renderLookupBody();
    $("#lookupModal").classList.add("on");
    $("#lookupModal").setAttribute("aria-hidden", "false");
    $("#veil").classList.add("on");
    document.body.classList.add("locked");
    renderCta();
    if (autoRun && prefill) {
      runLookup(prefill.name || "", prefill.phone || "");
    } else {
      setTimeout(function () {
        var n = $("#lkName");
        if (n) { try { n.focus({ preventScroll: true }); } catch (e) {} }
      }, 360);
    }
  }
  function closeLookup() {
    if (!isLookupOpen()) return;
    $("#lookupModal").classList.remove("on");
    $("#lookupModal").setAttribute("aria-hidden", "true");
    if (!isSheetOpen()) {
      $("#veil").classList.remove("on");
      document.body.classList.remove("locked");
    }
    renderCta();
  }

  /* ── 토스트 ───────────────────────────────────────────────────── */
  var toastTimer = null;
  function toast(msg, rich) {
    var el = $("#toast");
    if (rich) { el.innerHTML = msg; } else { el.textContent = msg; }
    el.classList.toggle("toast-link", !!rich);
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("on"); }, rich ? 4600 : 2600);
  }
  /* ── 이벤트 바인딩 ────────────────────────────────────────────── */
  function bindUI() {
    /* 페이지 이동 */
    $("#backBtn").addEventListener("click", function () {
      if (history.state && history.state.depth > 0) {
        history.back();
      } else {
        try { history.replaceState({ view: "home", depth: 0 }, "", location.pathname); } catch (e) {}
        transition(showHome);
      }
    });
    window.addEventListener("popstate", function () {
      if (isLookupOpen()) closeLookup();
      if (isSheetOpen()) closeSheet();
      var slug = currentSubjectFromURL();
      var st = history.state || {};
      var ps = (st.preset && st.preset.direct) ? st.preset : null;
      if (slug && ps && ps.subject === slug) {
        transition(function () { renderBook(slug, { preset: ps, openSheet: false, scrollToPicker: true }); });
      } else if (slug) {
        transition(function () { renderBook(slug); });
      } else {
        transition(showHome);
      }
    });

    document.addEventListener("click", function (e) {
      if (!e.target || !e.target.closest) return;
      var heroCta = e.target.closest("#heroCta");
      if (heroCta) {
        var subjSec = document.querySelector(".subjects");
        if (subjSec) { try { subjSec.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (err) { subjSec.scrollIntoView(); } }
        return;
      }
      var retrySlots = e.target.closest("[data-retry-slots]");
      if (retrySlots) { e.preventDefault(); loadSlots(true); return; }
      var card = e.target.closest("#subjectGrid .card");
      if (card) { goSubject(card.getAttribute("data-subject")); return; }
      var chip = e.target.closest(".sub-chip");
      if (chip) { goSubject(chip.getAttribute("data-subject")); return; }
      var planBtn = e.target.closest("#planGrid .plan[data-plan]");
      if (planBtn) { selectPlan(planBtn.getAttribute("data-plan")); return; }
      var calNav = e.target.closest(".cal-nav");
      if (calNav && !calNav.disabled) {
        var dir = parseInt(calNav.getAttribute("data-cal"), 10);
        if (calView && !isNaN(dir)) {
          var nm = calView.m + dir, ny = calView.y;
          if (nm < 0) { nm = 11; ny--; } else if (nm > 11) { nm = 0; ny++; }
          calView = { y: ny, m: nm };
          renderDates();
        }
        return;
      }
      var calDay = e.target.closest(".cal-day");
      if (calDay && !calDay.disabled) { chooseDate(calDay.getAttribute("data-date")); return; }
      var dbtn = e.target.closest(".date-btn");
      if (dbtn && !dbtn.disabled) { chooseDate(dbtn.getAttribute("data-date")); return; }
      var slot = e.target.closest(".slot.open");
      if (slot) { pickSlot(slot.getAttribute("data-time")); return; }
      var gb = e.target.closest(".gender-btn");
      if (gb) { pickGender(gb.getAttribute("data-gender")); return; }
      var pb = e.target.closest(".purpose-btn");
      if (pb) { pickPurpose(pb.getAttribute("data-purpose")); return; }
    });

    /* 페이지 1/2 예약조회 */
    $("#lookupHome").addEventListener("click", function () { openLookup(null, false); });
    $("#lookupBook").addEventListener("click", function () { openLookup(null, false); });
    $("#lookupClose").addEventListener("click", closeLookup);

    /* 빠른 추천 */
    $("#curJump").addEventListener("click", function () {
      var el = $("#curriculum");
      if (el) { try { el.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { el.scrollIntoView(); } }
    });
    $("#quickBtn").addEventListener("click", function () {
      var btn = this;
      if (btn.disabled) return;
      var d = btn.getAttribute("data-date"), t = btn.getAttribute("data-time");
      if (!d || !t) return;
      state.date = d;
      state.time = t;
      renderDates();
      renderSlots();
      renderQuick();
      renderCta();
      openSheet(0);
    });

    /* 하단 고정바 */
    $("#ctaGo").addEventListener("click", function () {
      if (state.time) openSheet(state.step || 0);
    });

    /* 시트 */
    $("#sheetClose").addEventListener("click", requestCloseSheet);
    $("#sheetPickBack").addEventListener("click", requestCloseSheet);
    $("#sheetBack").addEventListener("click", function () {
      if (state.doneBooking) return;
      if (state.step > 0) goStep(state.step - 1);
    });
    $("#next1").addEventListener("click", function () { if (validName()) goStep(1); });
    $("#next2").addEventListener("click", function () { if (validPhone()) goStep(2); });
    $("#next3").addEventListener("click", function () { if (validBirth()) goStep(3); });
    $("#submitBtn").addEventListener("click", submitBooking);
    $("#successClose").addEventListener("click", closeSheet);
    /* 학부모 칩 토글 */
    $("#inParent").addEventListener("click", function () {
      state.form.isParent = !state.form.isParent;
      applyParentUI();
      syncStepButtons();
    });
    /* 개인정보 동의 상세 토글 */
    $("#consentMore").addEventListener("click", toggleConsentDetail);
    $("#successLookup").addEventListener("click", function () {
      var b = state.doneBooking;
      if (!b) return;
      var nm = b.name, ph = b.phone;
      closeSheet();
      openLookup({ name: nm, phone: ph }, true);
    });

    /* 입력 */
    var inName = $("#inName"), inPhone = $("#inPhone"), inBirth = $("#inBirth"), inCustom = $("#inCustom");
    inName.addEventListener("input", function () {
      state.form.name = inName.value;
      var v = inName.value.trim();
      var bad = v.length > 0 && v.length < 2;
      inName.classList.toggle("bad", bad);
      $("#errName").classList.toggle("show", bad);
      syncStepButtons();
    });
    inName.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && validName()) { e.preventDefault(); goStep(1); }
    });
    inPhone.addEventListener("input", function () {
      inPhone.value = formatPhone(inPhone.value);
      state.form.phone = inPhone.value;
      var dg = phoneDigits();
      var bad = dg.length >= 10 && !validPhone();
      inPhone.classList.toggle("bad", bad);
      $("#errPhone").classList.toggle("show", bad);
      syncStepButtons();
    });
    inPhone.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && validPhone()) { e.preventDefault(); goStep(2); }
    });
    inBirth.addEventListener("input", function () {
      var digits = inBirth.value.replace(/\D/g, "").slice(0, 4);
      if (inBirth.value !== digits) inBirth.value = digits;
      state.form.birth = digits;
      var bad = digits.length === 4 && !validBirth();
      inBirth.classList.toggle("bad", bad);
      $("#errBirth").classList.toggle("show", bad);
      syncStepButtons();
    });
    inBirth.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && validBirth()) { e.preventDefault(); goStep(3); }
    });
    inCustom.addEventListener("input", function () {
      state.form.custom = inCustom.value;
      inCustom.classList.remove("bad");
      var err = $("#errCustom"); if (err) err.classList.remove("show");
      syncStepButtons();
    });
    inCustom.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && state.form.custom.trim().length >= 1) { e.preventDefault(); submitBooking(); }
    });

    /* 예약조회 결과 액션 */
    $("#lookupBody").addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-lk]") : null;
      if (!t) return;
      var act = t.getAttribute("data-lk");
      if (act === "again") {
        lookupState.results = null;
        lookupState.error = "";
        lookupState.confirmId = null;
        lookupState.cancelError = "";
        renderLookupBody();
        setTimeout(function () {
          var n = $("#lkName");
          if (n) { try { n.focus({ preventScroll: true }); } catch (err) {} }
        }, 60);
      } else if (act === "retry") {
        runLookup(lookupState.name, lookupState.phone);
      } else if (act === "askCancel") {
        lookupState.confirmId = t.getAttribute("data-id");
        lookupState.cancelError = "";
        renderLookupBody();
      } else if (act === "cancelNo") {
        lookupState.confirmId = null;
        lookupState.cancelError = "";
        renderLookupBody();
      } else if (act === "cancelYes") {
        doCancel(t.getAttribute("data-id"));
      } else if (act === "rebook") {
        var bid = t.getAttribute("data-id");
        var found = null;
        (lookupState.results || []).forEach(function (b) { if (b.key === bid) found = b; });
        closeLookup();
        if (found) {
          var slug = (found.subject && SUBJ_BY_SLUG[found.subject]) ? found.subject : null;
          if (slug) { goSubject(slug); toast("같은 과목으로 날짜를 다시 골라 주세요"); }
          else { toast("과목을 선택해 주세요"); }
        }
      }
    });

    /* 탭으로 돌아오면 실시간 시간표를 조용히 새로고침 */
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && state.view === "book") loadSlots(false);
    });

    /* 바깥 클릭 · ESC */
    $("#veil").addEventListener("click", function () {
      closeLookup();
      requestCloseSheet();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (isLookupOpen()) closeLookup();
        else if (isSheetOpen()) requestCloseSheet();
      }
    });
  }

  function chooseDate(k) {
    if (!k) return;
    if (state.entry && state.entry.direct && k !== state.date) dropPresetEntry();
    state.date = k;
    var cd = parseKey(k);
    calView = { y: cd.getFullYear(), m: cd.getMonth() };
    state.time = null;
    renderDates();
    renderSlots();
    renderCta();
    if (window.innerWidth < 860) {
      setTimeout(function () {
        var panel = $(".slot-panel");
        if (panel) { try { panel.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {} }
      }, 60);
    }
  }

  function formComplete() { return validName() && validPhone() && validBirth() && validGender() && validPurpose(); }
  function pickSlot(t) {
    if (!t) return;
    if (state.entry && state.entry.direct && t !== state.time) dropPresetEntry();
    state.time = t;
    renderSlots();
    renderCta();
    /* 36차: 마감으로 다른 시간을 고를 때처럼 1~4단계를 이미 다 채웠으면 4페이지(신청)로 바로 연다 */
    openSheet(formComplete() ? LAST_STEP : 0);
  }

  function pickPurpose(key) {
    if (!key) return;
    state.form.purposeKey = key;
    var subj = bySlug(state.subject);
    var avail = subj.slug === "admission" ? ["exam"] : subj.slug === "saxophone" ? ["exam"] : ["hobby", "exam", "audition"];
    if (avail.indexOf(key) >= 0 && state.selectedPlan !== key) {
      state.selectedPlan = key;
      renderPlans();
    }
    updatePurposeUI();
    if (key === "custom") {
      scrollStepTo("#purposeCustom");
      setTimeout(function () { try { $("#inCustom").focus({ preventScroll: true }); } catch (e) {} }, 50);
    }
  }

  /* ── 시작 ─────────────────────────────────────────────────────── */
  function init() {
    hydrateSlotCache();
    renderHome();
    tInitHero();
    tApplyMonthTheme();
    tScheduleMonthRollover();
    window.addEventListener("resize", tFitXmas);
    if (document.fonts && document.fonts.ready) { try { document.fonts.ready.then(tFitXmas); } catch (e) {} }
    bindUI();
    var slug = currentSubjectFromURL();
    var preset = slug ? parseBookingPreset() : null;
    try {
      history.replaceState({ view: slug ? "book" : "home", subject: slug || null, depth: 0, preset: preset }, "", location.href);
    } catch (e) {}
    if (slug) {
      renderBook(slug, { preset: preset, openSheet: !!preset });
    } else {
      state.view = "home";
      $("#view-home").hidden = false;
      $("#view-book").hidden = true;
      document.title = BASE_TITLE;
    }
    loadSlots(false);
  }
  init();
})();
