/* ═══════════════════════════════════════════════════════════════════════
   몽크실용음악학원 · 1:1 무료체험 간편예약 (4차 프로토타입)
   - 4차: 하이엔드 1페이지(공식 로고 · 5단 자동 순환 히어로 · 11과목 카드) ·
          진짜 보라 톤 · 플랜 클릭 선택→목적 자동 연결 · PC 한 달 달력 · 색소폰/입시 전용 플랜
   - 더미 시간표 + localStorage (다음 단계에서 몽크관리 Apps Script 실연동 예정)
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  var BASE_TITLE = "몽크실용음악학원 · 1:1 무료체험 간편예약";
  var TIMES = ["12:00", "13:30", "14:00", "15:30", "16:00", "17:00", "18:30", "19:30", "20:30"];
  var DOW = ["일", "월", "화", "수", "목", "금", "토"];
  var HOLIDAYS = { "2026-12-25": "크리스마스 휴무", "2027-01-01": "신정 휴무" };
  var STORE_KEY = "monk_trial_v1";
  var LAST_STEP = 6; // 0..6 → 7단계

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
      tagline: "입시반 전용 · 예고·예대 전공 대비 30분 무료체험",
      hookTitle: "부드럽고 매력적인 사운드",
      hookLines: ["색소폰의 소리에 대한 원리와 운지법, 복식호흡과 앙부쉬르, 롱톤 등", "기본적인 악보보는법 부터 각종 스케일까지 테크닉과 녹음수업까지 진행합니다!"],
      desc: "강사님과 1:1 무료체험 30분 — 색소폰 입시반은 예고·예대 전공을 꿈꾸는 학생을 위한 과정이에요.",
      slotSub: "30분 1:1 무료체험 · 입시반",
      curTitle: "색소폰 입시반 체험·수업 안내",
      curSub: "무료체험 30분 1:1 → 적성·수준 체크 → 예비반 → 기초반 → 정규반",
      curTag: "입시반",
      curNote: "색소폰은 입시반 전용으로 운영해요. 무료체험수업은 등록 전 적성과 수업 방식을 체크해 보는 30분 1:1 수업이고, 이후 예비반 → 기초반 → 정규반 순서로 레벨별 맞춤수업과 앙상블이 이어집니다.",
      cur: [
        { en: "Trial", ko: "무료체험수업", desc: "강사님과 1:1 체험수업 30분" },
        { en: "Check", ko: "적성·수준 체크", desc: "등록 전 적성과 수업 방식 체크" },
        { en: "Lesson", ko: "1:1 개인레슨", desc: "기본 주법부터 다양한 테크닉" },
        { en: "Admission", ko: "입시반", desc: "예고·예대 전공을 꿈꾸는 학생" },
        { en: "Program", ko: "입시 공통프로그램", desc: "온라인 영상일지 · 레벨별 앙상블" },
        { en: "Free", ko: "등록 자유 결정", desc: "체험 후 부담 없이 결정" }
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
      tagline: "원장님 직접 테스트·상담 · 예비반→기초반→정규반",
      hookTitle: "원장님께서 직접 테스트 및 상담을 진행합니다",
      hookLines: ["전공·레벨을 직접 테스트하고, 남은 일정에 맞춘 1:1 입시 로드맵을 함께 세웁니다.", "예비반 → 기초반 → 정규반 · 온라인 영상일지 · 레벨별 맞춤수업 · 앙상블", "기획사 내방·영상·이메일 오디션 연계"],
      desc: "실용음악 입시 준비생을 위한 1:1 상담이에요. 원장님이 직접 테스트하고 상담하며, 전공과 레벨·남은 일정을 함께 점검합니다.",
      slotSub: "입시 1:1 상담 40분",
      trialTitle: "원장님께서 직접 테스트 및 상담을 진행합니다.",
      trialSub: "체험 후 등록은 자유롭게 결정하세요! (입시·오디션)",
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
  function today0() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function keyOf(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parseKey(k) { var p = String(k).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
  function dayDiff(k) { return daysBetween(today0(), parseKey(k)); }
  function windowDates() { var t = today0(), arr = []; for (var i = 0; i <= 13; i++) arr.push(addDays(t, i)); return arr; }
  function stripDates() {
    return windowDates().filter(function (d) {
      var k = keyOf(d);
      return d.getDay() !== 0 && !HOLIDAYS[k];
    });
  }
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

  /* ── 저장소 (프로토타입용 더미 예약) ─────────────────────────── */
  function loadStore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === "object") {
          return { userBookings: Array.isArray(p.userBookings) ? p.userBookings : [], sampleCanceled: !!p.sampleCanceled };
        }
      }
    } catch (e) {}
    return { userBookings: [], sampleCanceled: false };
  }
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {}
  }
  var store = loadStore();

  /* ── 더미 시간표 (과목·날짜별로 항상 같은 결과) ────────────────── */
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var x = seed || 1;
    return function () { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
  }
  function countTrue(arr) { var n = 0; for (var i = 0; i < arr.length; i++) if (arr[i]) n++; return n; }
  var baseCache = {};
  function baseAvail(subj, key) {
    var ck = subj.slug + "@" + key;
    if (baseCache[ck]) return baseCache[ck];
    var d = parseKey(key);
    var out = TIMES.map(function () { return false; });
    if (d.getDay() !== 0 && !HOLIDAYS[key]) {
      var r = rng(hashStr(subj.slug + "|" + key));
      if (r() >= 0.16) {
        var want = 2 + Math.floor(r() * 4); // 2~5칸
        var pool = [];
        for (var i = 0; i < TIMES.length; i++) {
          if (!subj.admission || (TIMES[i] >= "13:30" && TIMES[i] <= "19:30")) pool.push(i);
        }
        var guard = 0;
        while (countTrue(out) < want && guard++ < 50) {
          out[pool[Math.floor(r() * pool.length)]] = true;
        }
      }
    }
    baseCache[ck] = out;
    return out;
  }

  function buildSampleBooking() {
    var t = today0(), s = bySlug("guitar"), date = null, time = null;
    outer: for (var i = 1; i < 14; i++) {
      var k = keyOf(addDays(t, i));
      var base = baseAvail(s, k);
      for (var j = 0; j < TIMES.length; j++) {
        if (base[j]) { date = k; time = TIMES[j]; break outer; }
      }
    }
    if (!date) { date = keyOf(addDays(t, 2)); time = "15:30"; }
    return {
      id: "T-SAMPLE", sample: true, subject: "guitar", date: date, time: time,
      name: "김하늘", phone: "010-1234-5678", phoneDigits: "01012345678",
      birthYear: "1998", gender: "female", genderLabel: "여성",
      email: "haneul@naver.com", purposeLabel: "취미로 즐겁게", canceled: false, created: 0
    };
  }
  var sampleBooking = buildSampleBooking();
  function allBookings() {
    sampleBooking.canceled = !!store.sampleCanceled;
    return [sampleBooking].concat(store.userBookings);
  }
  function isSlotBooked(slug, key, time) {
    var list = allBookings();
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (!b.canceled && b.subject === slug && b.date === key && b.time === time) return b;
    }
    return null;
  }
  function slotState(subj, key, time) {
    var d = parseKey(key);
    if (d.getDay() === 0 || HOLIDAYS[key]) return "closed";
    if (subj.admission && (time < "13:30" || time > "19:30")) return "closed";
    var base = baseAvail(subj, key);
    var idx = TIMES.indexOf(time);
    if (idx < 0 || !base[idx]) return "closed";
    if (isSlotBooked(subj.slug, key, time)) return "booked";
    if (key === keyOf(today0())) {
      var hm = time.split(":");
      var slotAt = new Date(d.getFullYear(), d.getMonth(), d.getDate(), parseInt(hm[0], 10), parseInt(hm[1], 10), 0, 0);
      if (slotAt.getTime() < Date.now() + 4 * 3600 * 1000) return "phone";
    }
    return "open";
  }
  function openTimes(subj, key) {
    var out = [];
    for (var i = 0; i < TIMES.length; i++) { if (slotState(subj, key, TIMES[i]) === "open") out.push(TIMES[i]); }
    return out;
  }
  function phoneTimes(subj, key) {
    var out = [];
    if (key !== keyOf(today0())) return out;
    for (var i = 0; i < TIMES.length; i++) { if (slotState(subj, key, TIMES[i]) === "phone") out.push(TIMES[i]); }
    return out;
  }
  function dayHasSlots(subj, key) { return openTimes(subj, key).length > 0 || phoneTimes(subj, key).length > 0; }
  function nearestOpenDate(subj) {
    var arr = stripDates();
    for (var i = 0; i < arr.length; i++) { var k = keyOf(arr[i]); if (openTimes(subj, k).length > 0) return k; }
    return null;
  }
  function fastestSlot(subj) {
    var arr = stripDates();
    for (var i = 0; i < arr.length; i++) {
      var k = keyOf(arr[i]); var ot = openTimes(subj, k);
      if (ot.length) return { date: k, time: ot[0] };
    }
    return null;
  }

  /* ── 상태 ─────────────────────────────────────────────────────── */
  function blankForm() { return { name: "", phone: "", birth: "", gender: "", emailRaw: "", domain: "", purposeKey: "", custom: "" }; }
  var state = {
    view: "home", subject: null, date: null, time: null,
    step: 0, form: blankForm(), doneBooking: null, submitting: false,
    selectedPlan: null
  };
  var savedHomeScroll = 0;
  var autoTimer = null;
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
  function effectiveEmail() {
    var raw = state.form.emailRaw.trim();
    if (raw.indexOf("@") >= 0) return raw;
    if (raw && state.form.domain) return raw + state.form.domain;
    return raw;
  }
  function validEmail() { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(effectiveEmail()); }
  function validPurpose() {
    if (state.form.purposeKey === "custom") return state.form.custom.trim().length >= 1;
    return !!state.form.purposeKey;
  }
  function purposeLabel() {
    if (state.form.purposeKey === "custom") return state.form.custom.trim();
    for (var i = 0; i < PURPOSES.length; i++) if (PURPOSES[i].key === state.form.purposeKey) return PURPOSES[i].label;
    return "";
  }

  /* ── PAGE 1 · 메인 (사진 없는 디자인 카드) ────────────────────── */
  function renderHome() {
    var grid = $("#subjectGrid");
    grid.innerHTML = SUBJECTS.map(function (s, i) {
      return '<button class="card" type="button" data-subject="' + s.slug + '" style="animation-delay:' + (i * 26) + 'ms" aria-label="' + esc(s.name) + ' 무료체험 시간 보기">' +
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
  function resetForNewSubject() {
    var s = bySlug(state.subject);
    state.time = null;
    state.date = nearestOpenDate(s);
    state.step = 0;
    state.selectedPlan = (s.slug === "saxophone" || s.slug === "admission") ? "exam" : null;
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
      return;
    }

    savedHomeScroll = window.scrollY || 0;
    try {
      history.pushState({ view: "book", subject: slug, depth: ((history.state && history.state.depth) || 0) + 1 }, "", "?subject=" + slug);
    } catch (e) {}
    transition(function () { renderBook(slug); });
  }
  function renderBook(slug) {
    state.view = "book";
    state.subject = slug;
    resetForNewSubject();

    $("#view-home").hidden = true;
    var book = $("#view-book");
    book.hidden = false;
    book.classList.remove("anim-in");
    if (!supportsVT()) { void book.offsetWidth; book.classList.add("anim-in"); }

    document.title = bySlug(slug).name + " 무료체험 예약 · 몽크실용음악학원";
    applyStepUI(false);
    renderSubject();
    window.scrollTo(0, 0);
  }
  function showHome() {
    state.view = "home";
    state.time = null;
    hideSuccess();
    resetForm();
    state.step = 0;
    $("#view-book").hidden = true;
    var home = $("#view-home");
    home.hidden = false;
    home.classList.remove("anim-in");
    if (!supportsVT()) { void home.offsetWidth; home.classList.add("anim-in"); }
    document.title = BASE_TITLE;
    renderCta();
    window.scrollTo(0, savedHomeScroll || 0);
  }

  /* ── PAGE 2 · 과목 상세 (블로그 배너 + 핵심 포인트 3) ─────────── */
  function renderSubject() {
    var s = bySlug(state.subject);
    document.title = s.name + " 무료체험 예약 · 몽크실용음악학원";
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
    renderCurriculum(s);
    renderPlans();
    var banner = $("#banner");
    banner.style.animation = "none";
    void banner.offsetWidth;
    banner.style.animation = "";

    renderChips();
    renderQuick();
    renderDates();
    renderSlots();
    renderCta();
    renderSheetContext();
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
  function planHTML(key, selectable) {
    var sel = state.selectedPlan === key;
    var cls = "plan" + (sel ? " selected" : "") + (selectable ? "" : " plan-static");
    var tag = selectable
      ? '<button class="' + cls + '" type="button" data-plan="' + key + '" aria-pressed="' + sel + '">'
      : '<article class="' + cls + '">';
    var end = selectable ? "</button>" : "</article>";
    var pick = selectable ? '<span class="plan-pick">선택</span>' : "";
    if (key === "hobby") {
      return tag +
        '<span class="plan-top"><span class="plan-tag">취미</span>' + pick + '</span>' +
        '<span class="plan-title-row"><span class="plan-h3">취미<small>정규 · 고급</small></span></span>' +
        '<span class="plan-body">' +
          '<span class="ps-block">' +
            '<span class="ps-head"><span class="ps-chip">정규반</span><b>월 12만원</b><span>부터</span></span>' +
            '<span class="ps-lines"><span>1:1 주 1회 30분 (월 4회)</span><span>월말 피드백 · 영상 촬영본 전달</span></span>' +
          '</span>' +
          '<span class="ps-block">' +
            '<span class="ps-head"><span class="ps-chip">고급반</span><em>단순 취미는 싫다! 보다 전문적으로</em></span>' +
            '<span class="ps-lines"><span>1:1 주 1회 60분 (월 4회)</span><span>녹음·이론·미디·음향수업 병행</span><span>3·6·9·12월 분기별 녹음 + 영상작품 촬영</span></span>' +
          '</span>' +
        '</span>' + end;
    }
    if (key === "exam") {
      var ex = tag +
        '<span class="plan-top"><span class="plan-tag">입시</span>' + pick + '</span>' +
        '<span class="plan-title-row"><span class="plan-h3">입시</span></span>' +
        '<span class="plan-steps"><span>예비반</span><i aria-hidden="true">→</i><span>기초반</span><i aria-hidden="true">→</i><span>정규반</span></span>' +
        '<span class="plan-list">' +
          '<span><i class="n">#1</i>예비반 입시 가능성 검토</span>' +
          '<span><i class="n">#2</i>온라인 영상일지</span>' +
          '<span><i class="n">#3</i>레벨별 맞춤수업</span>' +
          '<span><i class="n">#4</i>공통프로그램</span>' +
          '<span><i class="n">#5</i>레벨별 앙상블</span>' +
        '</span>';
      if (!selectable) ex += '<span class="plan-desc">원장님께서 직접 테스트 및 상담을 진행합니다. 전공·레벨 진단부터 남은 일정에 맞춘 1:1 입시 로드맵을 함께 세워요.</span>';
      return ex + end;
    }
    return tag +
      '<span class="plan-top"><span class="plan-tag">오디션</span>' + pick + '</span>' +
      '<span class="plan-title-row"><span class="plan-h3">오디션</span></span>' +
      '<span class="plan-lead">실전 오디션 집중 트레이닝</span>' +
      '<span class="plan-classes">' +
        '<span class="plan-class">보컬심화반</span>' +
        '<span class="plan-class">뮤지션반</span>' +
        '<span class="plan-class muted">주 2회 수업</span>' +
      '</span>' +
      '<span class="plan-free">' +
        '<span class="plan-free-label">무료혜택 공통프로그램</span>' +
        '<span class="plan-chips">' +
          '<span class="plan-chip">녹음수업</span><span class="plan-chip">영상평가</span><span class="plan-chip">월말평가</span><span class="plan-chip">디지털싱글앨범 발매</span>' +
        '</span>' +
      '</span>' + end;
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
        try { act.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); } catch (e) {}
      }, 80);
    }
  }

  function renderQuick() {
    var s = bySlug(state.subject);
    var f = fastestSlot(s);
    var btn = $("#quickBtn");
    var bolt = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.2 2 4.4 13.6h6.5L9.8 22l8.8-11.6h-6.4L13.2 2Z"/></svg>';
    if (!f) {
      btn.disabled = true;
      btn.removeAttribute("data-date");
      btn.removeAttribute("data-time");
      btn.innerHTML = '<span class="quick-ico" aria-hidden="true">' + bolt + '</span>' +
        '<span class="quick-txt"><b>가장 빠른 체험</b><em>2주 안에 열린 시간이 없어요</em></span>';
      return;
    }
    btn.disabled = false;
    btn.dataset.date = f.date;
    btn.dataset.time = f.time;
    var main = dayLabel(f.date) + " " + f.time + " 바로 예약";
    btn.setAttribute("aria-label", "가장 빠른 체험: " + main);
    btn.innerHTML = '<span class="quick-ico" aria-hidden="true">' + bolt + '</span>' +
      '<span class="quick-txt"><b>가장 빠른 체험</b><em>' + esc(main) + '</em></span>' +
      '<span class="quick-go" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></span>';
  }

  /* 날짜: 모바일 = 2주 스트립 / 데스크톱(860px~) = 한 달 달력 */
  function renderDates() {
    var s = bySlug(state.subject);
    var dates = stripDates();
    var strip = $("#dateStrip");
    strip.innerHTML = dates.map(function (d) {
      var k = keyOf(d), open = dayHasSlots(s, k), diff = dayDiff(k), isTmr = diff <= 1;
      var dwCls = "dw" + (isTmr ? " tmr" : "");
      var dwTxt = diff === 0 ? "오늘" : diff === 1 ? "내일" : DOW[d.getDay()];
      var al = open ? (openTimes(s, k).length ? " 예약가능" : " 당일 전화 문의") : " 예약가능 없음";
      return '<button class="date-btn" type="button" data-date="' + k + '" aria-pressed="' + (k === state.date) + '" ' + (open ? "" : "disabled") +
        ' aria-label="' + esc(fmtLong(k) + al) + '">' +
        '<span class="' + dwCls + '">' + dwTxt + '</span><span class="dn">' + d.getDate() + '</span><span class="dot" aria-hidden="true"></span></button>';
    }).join("");
    renderCalendar(s, dates);
  }

  function renderCalendar(s, dates) {
    var box = $("#dateCal");
    if (!box) return;
    if (!dates.length) { box.innerHTML = ""; return; }
    var minD = dates[0], maxD = dates[dates.length - 1];
    if (!calView) {
      var base = state.date ? parseKey(state.date) : minD;
      calView = { y: base.getFullYear(), m: base.getMonth() };
    }
    var y = calView.y, m = calView.m;
    var daysInMonth = new Date(y, m + 1, 0).getDate();
    var startDow = new Date(y, m, 1).getDay();
    var canPrev = new Date(y, m - 1, 1) >= new Date(minD.getFullYear(), minD.getMonth(), 1);
    var canNext = new Date(y, m + 1, 1) <= new Date(maxD.getFullYear(), maxD.getMonth(), 1);
    var openSet = {}, hasSet = {};
    dates.forEach(function (d) { var k = keyOf(d); if (openTimes(s, k).length) { openSet[k] = 1; hasSet[k] = 1; } else if (dayHasSlots(s, k)) hasSet[k] = 1; });
    var cells = "";
    for (var i = 0; i < startDow; i++) cells += '<span class="cal-pad" aria-hidden="true"></span>';
    for (var day = 1; day <= daysInMonth; day++) {
      var k2 = keyOf(new Date(y, m, day));
      var open = !!openSet[k2], has = !!hasSet[k2], sel = state.date === k2;
      cells += '<button class="cal-day' + (open ? " open" : has ? " phone" : "") + (sel ? " sel" : "") + '" type="button" data-date="' + k2 + '"' +
        (has ? "" : " disabled") + ' aria-pressed="' + sel + '" aria-label="' + esc(fmtLong(k2) + (open ? " 예약가능" : has ? " 당일 전화 문의" : " 예약불가")) + '">' +
        '<span class="cd">' + day + '</span>' + (open ? '<span class="cdot" aria-hidden="true"></span>' : '') + '</button>';
    }
    box.innerHTML =
      '<div class="cal-head">' +
        '<button class="cal-nav" type="button" data-cal="-1" aria-label="이전 달"' + (canPrev ? "" : " disabled") + '>‹</button>' +
        '<b class="cal-title">' + y + '년 ' + (m + 1) + '월</b>' +
        '<button class="cal-nav" type="button" data-cal="1" aria-label="다음 달"' + (canNext ? "" : " disabled") + '>›</button>' +
      '</div>' +
      '<div class="cal-dow" aria-hidden="true"><span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span></div>' +
      '<div class="cal-grid">' + cells + '</div>';
  }

  function renderSlots() {
    var s = bySlug(state.subject);
    var title = $("#slotTitle"), sub = $("#slotSub"), count = $("#slotCount"), box = $("#slots"), note = $("#slotNote");
    sub.textContent = s.name + " · " + s.slotSub;

    if (!state.date) {
      title.textContent = "예약 가능한 날짜가 없어요";
      count.textContent = "예약가능 없음";
      count.className = "slot-count zero";
      box.innerHTML = '<div class="empty-slots">2주 안에 열린 시간이 없어요.<br>학원으로 전화 주시면 다음 주 일정을 안내드려요.</div>';
      note.innerHTML = '전화 문의 <a href="tel:0312642233">031-264-2233</a>';
      return;
    }

    title.textContent = fmtLong(state.date) + (dayDiff(state.date) === 0 ? " · 오늘" : dayDiff(state.date) === 1 ? " · 내일" : "");
    var open = openTimes(s, state.date), phone = phoneTimes(s, state.date);
    count.textContent = open.length ? "예약가능 " + open.length + "칸" : (phone.length ? "당일 전화 문의" : "마감");
    count.className = "slot-count" + (open.length ? "" : " zero");

    box.innerHTML = TIMES.map(function (t) {
      var st = slotState(s, state.date, t);
      if (st === "booked") {
        return '<div class="slot booked" aria-label="' + t + ' 신청됨"><span class="t">' + t + '</span><span class="s">신청됨</span></div>';
      }
      if (st === "closed") {
        return '<div class="slot closed" aria-label="' + t + ' 마감"><span class="t">' + t + '</span><span class="s">마감</span></div>';
      }
      if (st === "phone") {
        return '<button class="slot phone" type="button" data-time="' + t + '" aria-label="' + t + ' 당일 4시간 전 마감, 전화 문의"><span class="t">' + t + '</span><span class="s">당일 전화</span></button>';
      }
      var sel = state.time === t;
      return '<button class="slot open' + (sel ? " sel" : "") + '" type="button" data-time="' + t + '" aria-pressed="' + sel + '" aria-label="' + t + ' 예약가능, 이 시간으로 신청하기">' +
        '<span class="t">' + t + '</span><span class="s">' + (sel ? "선택됨" : "예약가능") + '</span></button>';
    }).join("");

    note.innerHTML = esc(s.desc) + '<br>당일은 4시간 전까지 온라인 예약이 가능해요 · 급하시면 전화 주세요 · <a href="tel:0312642233">031-264-2233</a>';
  }

  function renderCta() {
    var bar = $("#ctaBar");
    var show = state.view === "book" && !!state.time && state.date && !isSheetOpen() && !isLookupOpen();
    if (show) {
      var s = bySlug(state.subject);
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
    $("#submitBtn").classList.remove("loading");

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
    var wasDone = !!state.doneBooking;
    clearTimeout(autoTimer);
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

  function hideSuccess() {
    state.doneBooking = null;
    $("#successView").classList.remove("on");
    $("#successView").setAttribute("aria-hidden", "true");
    $("#sheetViewport").style.display = "";
    var conf = $("#confetti");
    if (conf) conf.innerHTML = "";
  }

  /* ── 시트 스텝 UI (7단계) ─────────────────────────────────────── */
  function renderSheetContext() {
    var s = bySlug(state.subject);
    if (!s) return;
    var ctx = $("#sheetContext");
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
    if (step === 3) updateGenderUI();
    if (step === 4) updatePurposeUI();
    if (step === LAST_STEP) renderReview();
    syncStepButtons();

    if (scrollBody) {
      var body = document.querySelector('.step[data-step="' + step + '"] .step-body');
      if (body) body.scrollTop = 0;
    }
  }

  function goStep(n) {
    if (state.doneBooking) return;
    clearTimeout(autoTimer);
    state.step = Math.max(0, Math.min(LAST_STEP, n));
    applyStepUI(true);
    setTimeout(function () { focusStep(state.step); }, 340);
  }

  function focusStep(step) {
    if (state.doneBooking || !isSheetOpen()) return;
    var el = null;
    if (step === 0) el = $("#inName");
    else if (step === 1) el = $("#inPhone");
    else if (step === 2) el = $("#inBirth");
    else if (step === 4 && state.form.purposeKey === "custom") el = $("#inCustom");
    else if (step === 5) el = $("#inEmail");
    if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
  }

  function syncStepButtons() {
    $("#next1").disabled = !validName();
    $("#next2").disabled = !validPhone();
    $("#next3").disabled = !validBirth();
    var isCustom = state.form.purposeKey === "custom";
    var foot4 = $("#foot4");
    if (foot4) foot4.hidden = !isCustom;
    $("#next4").disabled = !(isCustom && state.form.custom.trim().length >= 1);
    $("#next5").disabled = !validEmail();
    $("#submitBtn").disabled = state.submitting;
    syncEmailUI();
  }

  /* ── 이메일 도메인 자동완성 ───────────────────────────────────── */
  function activeDomain() {
    var raw = state.form.emailRaw.trim();
    if (raw.indexOf("@") >= 0) return "@" + raw.split("@").slice(1).join("@").toLowerCase();
    return state.form.domain;
  }
  function syncEmailUI() {
    var ad = activeDomain();
    $$(".domain-chip").forEach(function (ch) {
      ch.setAttribute("aria-pressed", ch.getAttribute("data-domain") === ad ? "true" : "false");
    });
    var raw = state.form.emailRaw.trim();
    var eff = effectiveEmail();
    $("#emailPreview").textContent = (state.form.domain && raw && raw.indexOf("@") < 0 && eff) ? "받는 주소: " + eff : "";
    $("#inEmail").placeholder = (state.form.domain && !raw) ? "아이디를 입력하세요" : "monk";
  }

  /* ── 성별 · 목적 · 최종 확인 ──────────────────────────────────── */
  function updateGenderUI() {
    $$(".gender-btn").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-gender") === state.form.gender ? "true" : "false");
    });
  }
  function pickGender(g) {
    if (!g) return;
    state.form.gender = g;
    updateGenderUI();
    clearTimeout(autoTimer);
    autoTimer = setTimeout(function () {
      if (isSheetOpen() && !state.doneBooking && state.step === 3 && state.form.gender === g) goStep(4);
    }, 150);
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

  function renderReview() {
    var s = bySlug(state.subject);
    if (!s || !state.date || !state.time) return;
    function row(step, k, v) {
      return '<button class="rrow" type="button" data-goto="' + step + '"><span class="k">' + k + '</span>' +
        '<span class="v"><span>' + v + '</span><span class="edit">변경</span></span></button>';
    }
    $("#reviewTicket").innerHTML =
      '<div class="review-top"><div class="review-when">' + esc(fmtLong(state.date)) + ' ' + esc(state.time) +
        '<small>' + esc(s.name) + ' · ' + esc(s.slotSub) + '</small></div><span class="review-badge">무료체험</span></div>' +
      row(0, "성함", esc(state.form.name.trim()) || "—") +
      row(1, "연락처", esc(state.form.phone) || "—") +
      row(2, "출생연도", state.form.birth ? esc(state.form.birth) + "년생" : "—") +
      row(3, "성별", esc(genderLabel()) || "—") +
      row(4, "목적", esc(purposeLabel()) || "—") +
      row(5, "이메일", esc(effectiveEmail()) || "—");
  }

  /* ── 신청 완료 ────────────────────────────────────────────────── */
  function nextBookingId(dateKey) {
    var d = parseKey(dateKey);
    var n = 101 + store.userBookings.length;
    return "T-" + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + String(n).padStart(3, "0");
  }
  function submitBooking() {
    if (state.submitting || state.doneBooking) return;
    if (!validName()) { goStep(0); return; }
    if (!validPhone()) { goStep(1); return; }
    if (!validBirth()) { goStep(2); return; }
    if (!validGender()) { goStep(3); return; }
    if (!validPurpose()) { goStep(4); return; }
    if (!validEmail()) { goStep(5); return; }
    state.submitting = true;
    var btn = $("#submitBtn");
    btn.classList.add("loading");
    btn.disabled = true;
    setTimeout(completeBooking, 850);
  }
  function completeBooking() {
    var s = bySlug(state.subject);
    var booking = {
      id: nextBookingId(state.date),
      subject: state.subject, date: state.date, time: state.time,
      name: state.form.name.trim(), phone: state.form.phone, phoneDigits: phoneDigits(),
      birthYear: state.form.birth, gender: state.form.gender, genderLabel: genderLabel(),
      email: effectiveEmail(), purposeLabel: purposeLabel(), canceled: false, created: Date.now()
    };
    store.userBookings.push(booking);
    saveStore();

    state.submitting = false;
    state.doneBooking = booking;
    $("#submitBtn").classList.remove("loading");
    $("#submitBtn").disabled = false;

    renderSuccess(booking);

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
  function renderSuccess(b) {
    var s = bySlug(b.subject);
    var d = parseKey(b.date);
    $("#successSub").innerHTML = esc(fmtLong(b.date)) + " " + esc(b.time) + " · " + esc(s.name) +
      "<br>확정 안내는 입력하신 이메일로 보내드려요.";
    var q = encodeURIComponent("몽크실용음악학원");
    var naver = "https://map.naver.com/p/search/" + q;
    var kakao = "https://map.kakao.com/link/search/" + q;
    var rows = passRow("신청자", esc(b.name) + " · " + esc(b.phone));
    if (b.birthYear) rows += passRow("출생연도·성별", esc(b.birthYear) + "년생 · " + esc(b.genderLabel || ""));
    rows += passRow("확정 안내", esc(b.email));
    rows += passRow("목적", esc(b.purposeLabel));
    $("#successPass").innerHTML =
      '<div class="pass">' +
        '<div class="pass-top"><span class="l">MONK TRIAL PASS</span><span class="no">' + esc(b.id) + '</span></div>' +
        '<div class="pass-when"><b>' + esc((d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + DOW[d.getDay()] + ") " + b.time) + '</b>' +
          '<span>' + esc(s.name) + (s.admission ? " · 입시상담" : " · 30분") + '</span></div>' +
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
    var fields = ["#inName", "#inPhone", "#inBirth", "#inEmail", "#inCustom"];
    fields.forEach(function (sel) {
      var el = $(sel);
      if (el) { el.value = ""; el.classList.remove("bad"); }
    });
    ["#errName", "#errPhone", "#errBirth", "#errEmail", "#errCustom"].forEach(function (sel) {
      var el = $(sel); if (el) el.classList.remove("show");
    });
    $$(".gender-btn").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    $$(".purpose-btn").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    $("#purposeCustom").classList.remove("show");
    syncEmailUI();
    syncStepButtons();
  }

  /* ── 예약조회 ─────────────────────────────────────────────────── */
  var lookupState = { name: "", phone: "", results: null, confirmId: null };

  function renderLookupBody() {
    var body = $("#lookupBody");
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
        '</form>' +
        '<div class="lk-sample"><div><b>체험용 샘플 예약</b>김하늘 · 010-1234-5678</div>' +
        '<button type="button" id="lkSampleBtn">샘플로 조회</button></div>';
      bindLookupForm();
    } else if (lookupState.results.length === 0) {
      body.innerHTML = '<div class="lk-empty"><b>해당 정보로 접수된 예약이 없어요</b>성함과 연락처를 다시 확인해 주세요.<br>샘플 예약: 김하늘 · 010-1234-5678</div>' +
        '<button class="btn-secondary lk-again" type="button" data-lk="again">다시 입력하기</button>';
    } else {
      body.innerHTML = '<div class="lk-results">' + lookupState.results.map(renderRes).join("") + '</div>' +
        '<button class="btn-secondary lk-again" type="button" data-lk="again">다른 이름으로 조회</button>';
    }
  }

  function renderRes(b) {
    var s = bySlug(b.subject);
    var d = parseKey(b.date);
    var confirming = lookupState.confirmId === b.id;
    return '<div class="res' + (b.canceled ? " canceled" : "") + '">' +
      '<div class="res-top"><span class="sub">' + esc(s.name) + '</span>' +
        '<span class="st' + (b.canceled ? " off" : "") + '">' + (b.canceled ? "취소됨" : "예약 확정") + '</span></div>' +
      '<div class="res-when">' + (d.getMonth() + 1) + '/' + d.getDate() + ' (' + DOW[d.getDay()] + ') ' + esc(b.time) +
        '<small>' + esc(b.sample ? "샘플 예약" : s.slotSub) + '</small></div>' +
      '<div class="res-meta">' + esc(b.name) + ' · ' + esc(b.phone) + ' · ' + esc(b.email) + '</div>' +
      (confirming
        ? '<div class="confirm-box"><p>이 예약을 취소할까요? 취소하면 그 시간은 다른 분께 다시 열려요.</p>' +
          '<div class="row"><button type="button" data-lk="cancelNo">닫기</button>' +
          '<button type="button" class="yes" data-lk="cancelYes" data-id="' + esc(b.id) + '">예약 취소</button></div></div>'
        : (b.canceled ? "" :
          '<div class="res-actions"><button type="button" class="cn" data-lk="askCancel" data-id="' + esc(b.id) + '">예약 취소</button>' +
          '<button type="button" data-lk="rebook" data-id="' + esc(b.id) + '">같은 과목 다시 예약</button></div>')) +
    '</div>';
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
    var sb = $("#lkSampleBtn");
    if (sb) sb.addEventListener("click", function () {
      $("#lkName").value = "김하늘";
      phone.value = "010-1234-5678";
      runLookup("김하늘", "010-1234-5678");
    });
  }

  function runLookup(name, phone) {
    var digits = String(phone || "").replace(/\D/g, "");
    var ok = true;
    var eN = $("#lkErrName"), eP = $("#lkErrPhone");
    if (name.length < 1) {
      $("#lkName").classList.add("bad"); if (eN) eN.classList.add("show"); ok = false;
    } else {
      $("#lkName").classList.remove("bad"); if (eN) eN.classList.remove("show");
    }
    if (digits.length < 10) {
      $("#lkPhone").classList.add("bad"); if (eP) eP.classList.add("show"); ok = false;
    } else {
      $("#lkPhone").classList.remove("bad"); if (eP) eP.classList.remove("show");
    }
    if (!ok) return;
    lookupState.name = name;
    lookupState.phone = formatPhone(digits);
    lookupState.results = filterBookings(name, digits);
    lookupState.confirmId = null;
    renderLookupBody();
  }
  function filterBookings(name, digits) {
    var nm = name.replace(/\s/g, "");
    return allBookings().filter(function (b) {
      var bd = b.phoneDigits || String(b.phone || "").replace(/\D/g, "");
      return String(b.name || "").replace(/\s/g, "") === nm && bd === digits;
    });
  }

  function openLookup(prefill, autoRun) {
    lookupState.results = null;
    lookupState.confirmId = null;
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
  function todayPhoneNotice() {
    toast('당일은 4시간 전까지 온라인 예약이 가능해요!<br>급하시면 바로 전화해 주세요 · <a href="tel:0312642233">031-264-2233</a>', true);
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
      if (slug) transition(function () { renderBook(slug); });
      else transition(showHome);
    });

    document.addEventListener("click", function (e) {
      if (!e.target || !e.target.closest) return;
      var heroCta = e.target.closest("#heroCta");
      if (heroCta) {
        var subjSec = document.querySelector(".subjects");
        if (subjSec) { try { subjSec.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (err) { subjSec.scrollIntoView(); } }
        return;
      }
      var card = e.target.closest("#subjectGrid .card");
      if (card) { goSubject(card.getAttribute("data-subject")); return; }
      var chip = e.target.closest(".sub-chip");
      if (chip) { goSubject(chip.getAttribute("data-subject")); return; }
      var rr = e.target.closest(".rrow");
      if (rr && rr.closest("#sheet")) {
        var st = parseInt(rr.getAttribute("data-goto"), 10);
        if (!isNaN(st)) goStep(st);
        return;
      }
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
      var phSlot = e.target.closest(".slot.phone");
      if (phSlot) { todayPhoneNotice(); return; }
      var slot = e.target.closest(".slot.open");
      if (slot) { pickSlot(slot.getAttribute("data-time")); return; }
      var dom = e.target.closest(".domain-chip");
      if (dom) { pickDomain(dom.getAttribute("data-domain")); return; }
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
    $("#sheetClose").addEventListener("click", closeSheet);
    $("#sheetBack").addEventListener("click", function () {
      if (state.doneBooking) return;
      if (state.step > 0) goStep(state.step - 1);
    });
    $("#next1").addEventListener("click", function () { if (validName()) goStep(1); });
    $("#next2").addEventListener("click", function () { if (validPhone()) goStep(2); });
    $("#next3").addEventListener("click", function () { if (validBirth()) goStep(3); });
    $("#next4").addEventListener("click", function () {
      if (state.form.purposeKey === "custom" && state.form.custom.trim().length < 1) {
        var inp = $("#inCustom"), err = $("#errCustom");
        inp.classList.add("bad"); if (err) err.classList.add("show");
        inp.focus();
        return;
      }
      goStep(5);
    });
    $("#next5").addEventListener("click", function () { if (validEmail()) goStep(6); });
    $("#submitBtn").addEventListener("click", submitBooking);
    $("#successClose").addEventListener("click", closeSheet);
    $("#successLookup").addEventListener("click", function () {
      var b = state.doneBooking;
      if (!b) return;
      var nm = b.name, ph = b.phone;
      closeSheet();
      openLookup({ name: nm, phone: ph }, true);
    });

    /* 입력 */
    var inName = $("#inName"), inPhone = $("#inPhone"), inBirth = $("#inBirth"), inEmail = $("#inEmail"), inCustom = $("#inCustom");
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
    inEmail.addEventListener("input", function () {
      state.form.emailRaw = inEmail.value;
      if (inEmail.value.indexOf("@") >= 0) state.form.domain = "";
      var bad = inEmail.value.indexOf("@") >= 0 && inEmail.value.length > 3 && !validEmail();
      inEmail.classList.toggle("bad", bad);
      $("#errEmail").classList.toggle("show", bad);
      syncEmailUI();
      syncStepButtons();
    });
    inEmail.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && validEmail()) { e.preventDefault(); goStep(6); }
    });
    inCustom.addEventListener("input", function () {
      state.form.custom = inCustom.value;
      inCustom.classList.remove("bad");
      var err = $("#errCustom"); if (err) err.classList.remove("show");
      syncStepButtons();
    });
    inCustom.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && state.form.custom.trim().length >= 1) { e.preventDefault(); goStep(5); }
    });

    /* 예약조회 결과 액션 */
    $("#lookupBody").addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("[data-lk]") : null;
      if (!t) return;
      var act = t.getAttribute("data-lk");
      if (act === "again") {
        lookupState.results = null;
        lookupState.confirmId = null;
        renderLookupBody();
      } else if (act === "askCancel") {
        lookupState.confirmId = t.getAttribute("data-id");
        renderLookupBody();
      } else if (act === "cancelNo") {
        lookupState.confirmId = null;
        renderLookupBody();
      } else if (act === "cancelYes") {
        var id = t.getAttribute("data-id");
        if (id === "T-SAMPLE") {
          store.sampleCanceled = true;
          saveStore();
        } else {
          store.userBookings.forEach(function (b) { if (b.id === id) b.canceled = true; });
          saveStore();
        }
        lookupState.confirmId = null;
        lookupState.results = filterBookings(lookupState.name, lookupState.phone.replace(/\D/g, ""));
        toast("예약이 취소되었어요");
        renderLookupBody();
        if (state.view === "book" && state.subject) {
          var s = bySlug(state.subject);
          if (state.date && openTimes(s, state.date).length === 0) {
            var nd = nearestOpenDate(s);
            if (nd) state.date = nd;
          }
          renderDates(); renderSlots(); renderQuick();
        }
      } else if (act === "rebook") {
        var bid = t.getAttribute("data-id");
        var found = null;
        allBookings().forEach(function (b) { if (b.id === bid) found = b; });
        closeLookup();
        if (found) {
          goSubject(found.subject);
          toast("같은 과목으로 날짜를 다시 골라 주세요");
        }
      }
    });

    /* 바깥 클릭 · ESC */
    $("#veil").addEventListener("click", function () {
      closeLookup();
      closeSheet();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (isLookupOpen()) closeLookup();
        else if (isSheetOpen()) closeSheet();
      }
    });
  }

  function chooseDate(k) {
    if (!k) return;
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

  function pickSlot(t) {
    if (!t) return;
    state.time = t;
    renderSlots();
    renderCta();
    openSheet(0);
  }

  function pickDomain(dom) {
    if (!dom) return;
    var raw = state.form.emailRaw.trim();
    if (raw.indexOf("@") >= 0) {
      var local = raw.split("@")[0];
      state.form.emailRaw = local + dom;
      $("#inEmail").value = state.form.emailRaw;
    } else if (state.form.domain === dom) {
      state.form.domain = "";
    } else {
      state.form.domain = dom;
      if (!raw) setTimeout(function () { try { $("#inEmail").focus({ preventScroll: true }); } catch (e) {} }, 50);
    }
    syncEmailUI();
    syncStepButtons();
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
    clearTimeout(autoTimer);
    if (key !== "custom") {
      autoTimer = setTimeout(function () {
        if (state.form.purposeKey === key && isSheetOpen() && !state.doneBooking && state.step === 4) goStep(5);
      }, 150);
    } else {
      setTimeout(function () { try { $("#inCustom").focus({ preventScroll: true }); } catch (e) {} }, 50);
    }
  }

  /* ── 시작 ─────────────────────────────────────────────────────── */
  function init() {
    renderHome();
    bindUI();
    var slug = currentSubjectFromURL();
    try {
      history.replaceState({ view: slug ? "book" : "home", subject: slug || null, depth: 0 }, "", location.href);
    } catch (e) {}
    if (slug) {
      renderBook(slug);
    } else {
      state.view = "home";
      $("#view-home").hidden = false;
      $("#view-book").hidden = true;
      document.title = BASE_TITLE;
    }
  }
  init();
})();
