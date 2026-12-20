/* ═══════════════════════════════════════════════════════════════════════
   몽크실용음악학원 · 1:1 무료체험 간편예약 (프로토타입)
   - 1차 단계: 디자인·레이아웃·토스 스타일 UX 프로토타입 (더미 시간표 + localStorage)
   - 다음 단계에서 몽크관리 Apps Script 실연동 예정
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  var BASE_TITLE = "몽크실용음악학원 · 1:1 무료체험 간편예약";
  var TIMES = ["12:00", "13:30", "14:00", "15:30", "16:00", "17:00", "18:30", "19:30", "20:30"];
  var DOW = ["일", "월", "화", "수", "목", "금", "토"];
  var HOLIDAYS = { "2026-12-25": "크리스마스 휴무", "2027-01-01": "신정 휴무" };
  var STORE_KEY = "monk_trial_v1";

  var SUBJECTS = [
    {
      slug: "vocal", name: "보컬(남)", en: "VOCAL", img: "assets/img/vocal_m.jpg",
      alt: "헤드폰을 쓰고 마이크 앞에서 노래하는 남성 보컬",
      tagline: "남성 전담 강사와 발성·톤·음정까지",
      banner: "1:1 맞춤 30분 무료체험 · 정규 30분 / 고급 60분 · 키즈~성인",
      desc: "남성 보컬 전담 강사가 30분 동안 발성·톤·음정을 직접 들어드려요.",
      slotSub: "30분 1:1 무료체험"
    },
    {
      slug: "vocal-f", name: "보컬(여)", en: "VOCAL", img: "assets/img/vocal_f.jpg",
      alt: "콘덴서 마이크 앞에서 노래하는 여성 보컬",
      tagline: "여성 전담 강사와 호흡·발성 습관부터",
      banner: "1:1 맞춤 30분 무료체험 · 정규 30분 / 고급 60분 · 키즈~성인",
      desc: "여성 보컬 전담 강사가 호흡과 발성 습관부터 편하게 봐드려요.",
      slotSub: "30분 1:1 무료체험"
    },
    {
      slug: "jazz-piano", name: "재즈피아노", en: "JAZZ PIANO", img: "assets/img/piano.jpg",
      alt: "피아노 건반 위에서 연주하는 손",
      tagline: "코드·즉흥연주, 손끝부터 편하게",
      banner: "1:1 맞춤 30분 무료체험 · 정규 30분 / 고급 60분 · 키즈~성인",
      desc: "재즈피아노 코드와 즉흥연주를 손끝부터 천천히 짚어 드려요.",
      slotSub: "30분 1:1 무료체험"
    },
    {
      slug: "guitar", name: "기타", en: "GUITAR", img: "assets/img/guitar.jpg",
      alt: "나무 결이 살아있는 일렉기타 클로즈업",
      tagline: "어쿠스틱·일렉, 첫 코드까지 30분",
      banner: "1:1 맞춤 30분 무료체험 · 정규 30분 / 고급 60분 · 키즈~성인",
      desc: "어쿠스틱과 일렉기타 모두 가능해요. 30분 안에 첫 코드를 잡아 봐요.",
      slotSub: "30분 1:1 무료체험"
    },
    {
      slug: "bass", name: "베이스", en: "BASS", img: "assets/img/bass.jpg",
      alt: "무대 조명 아래에서 베이스 기타를 연주하는 베이시스트",
      tagline: "리듬과 그루브의 중심, 베이스",
      banner: "1:1 맞춤 30분 무료체험 · 정규 30분 / 고급 60분 · 키즈~성인",
      desc: "리듬과 그루브를 중심으로 베이스의 기본기를 느껴 봐요.",
      slotSub: "30분 1:1 무료체험"
    },
    {
      slug: "drum", name: "드럼", en: "DRUM", img: "assets/img/drum.jpg",
      alt: "스튜디오에서 드럼을 연주하는 모습",
      tagline: "방음 부스에서 스틱 잡는 법부터",
      banner: "1:1 맞춤 30분 무료체험 · 정규 30분 / 고급 60분 · 키즈~성인",
      desc: "방음 부스에서 스틱 잡는 법부터 30분이면 한 곡을 쳐 봐요.",
      slotSub: "30분 1:1 무료체험"
    },
    {
      slug: "saxophone", name: "색소폰", en: "SAXOPHONE", img: "assets/img/sax.jpg",
      alt: "따뜻한 조명 아래에서 색소폰을 연주하는 모습",
      tagline: "재즈의 목소리, 색소폰 체험",
      banner: "1:1 맞춤 30분 무료체험 · 정규 30분 / 고급 60분 · 키즈~성인",
      desc: "색소폰의 음색과 기본 주법을 강사와 함께 직접 체험해 봐요.",
      slotSub: "30분 1:1 무료체험"
    },
    {
      slug: "compose", name: "작곡", en: "COMPOSE", img: "assets/img/compose.jpg",
      alt: "피아노 옆에서 악보에 음표를 적는 손",
      tagline: "멜로디와 코드를 종이 위에",
      banner: "1:1 맞춤 30분 무료체험 · 정규 30분 / 고급 60분 · 키즈~성인",
      desc: "멜로디와 코드 진행을 직접 적어 보며 작곡의 첫걸음을 떼요.",
      slotSub: "30분 1:1 무료체험"
    },
    {
      slug: "midi", name: "미디", en: "MIDI", img: "assets/img/midi.jpg",
      alt: "MIDI 키보드와 노트북이 놓인 작업실 책상",
      tagline: "DAW로 직접 소리 만들어보기",
      banner: "1:1 맞춤 30분 무료체험 · 정규 30분 / 고급 60분 · 키즈~성인",
      desc: "학원 장비로 DAW를 열어 직접 소리를 만들어 보는 체험 수업이에요.",
      slotSub: "30분 1:1 무료체험"
    },
    {
      slug: "singer-songwriter", name: "싱어송라이터", en: "SINGER-SONGWRITER", img: "assets/img/singer.jpg",
      alt: "마이크 앞에서 기타를 치며 노래하는 싱어송라이터",
      tagline: "노래와 작곡을 한 번에",
      banner: "1:1 맞춤 30분 무료체험 · 정규 30분 / 고급 60분 · 키즈~성인",
      desc: "노래와 작곡을 함께 다루는 과정이에요. 30분은 상담처럼 진행돼요.",
      slotSub: "30분 1:1 무료체험"
    },
    {
      slug: "admission", name: "입시상담예약", en: "ADMISSION", img: "assets/img/admission.jpg",
      alt: "악보를 들고 선생님과 이야기하는 학생",
      tagline: "실용음악 입시, 전공·레벨 1:1 상담",
      banner: "1:1 입시 상담 40분 · 전공·레벨 진단 · 일정 설계 · 예비중~재수생",
      desc: "실용음악 입시 준비생을 위한 1:1 상담이에요. 전공과 레벨, 남은 일정을 함께 점검해요.",
      slotSub: "입시 1:1 상담 40분",
      admission: true
    }
  ];

  var PURPOSES = [
    { key: "hobby", emoji: "🎵", label: "취미로 즐겁게" },
    { key: "first", emoji: "🌱", label: "완전 처음이에요" },
    { key: "exam", emoji: "🎓", label: "입시/오디션 준비" },
    { key: "custom", emoji: "🎸", label: "기타/직접 입력" }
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
  function windowDates() { var t = today0(), arr = []; for (var i = 1; i <= 14; i++) arr.push(addDays(t, i)); return arr; }
  function fmtLong(k) { var d = parseKey(k); return (d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + DOW[d.getDay()] + ")"; }
  function fmtDot(k, t) { var d = parseKey(k); return (d.getMonth() + 1) + "/" + d.getDate() + "(" + DOW[d.getDay()] + ")" + (t ? " " + t : ""); }
  function dayLabel(k) { var d = parseKey(k); return dayDiff(k) === 1 ? "내일(" + DOW[d.getDay()] + ")" : ((d.getMonth() + 1) + "/" + d.getDate() + "(" + DOW[d.getDay()] + ")"); }
  function fmtPhoneShow(dg) {
    if (dg.length === 11) return dg.slice(0, 3) + "-" + dg.slice(3, 7) + "-" + dg.slice(7);
    if (dg.length === 10) return dg.slice(0, 3) + "-" + dg.slice(3, 6) + "-" + dg.slice(6);
    return dg;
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
    outer: for (var i = 2; i < 14; i++) {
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
    return "open";
  }
  function openTimes(subj, key) {
    var out = [];
    for (var i = 0; i < TIMES.length; i++) { if (slotState(subj, key, TIMES[i]) === "open") out.push(TIMES[i]); }
    return out;
  }
  function nearestOpenDate(subj) {
    var arr = windowDates();
    for (var i = 0; i < arr.length; i++) { var k = keyOf(arr[i]); if (openTimes(subj, k).length > 0) return k; }
    return null;
  }
  function fastestSlot(subj) {
    var arr = windowDates();
    for (var i = 0; i < arr.length; i++) {
      var k = keyOf(arr[i]); var ot = openTimes(subj, k);
      if (ot.length) return { date: k, time: ot[0] };
    }
    return null;
  }

  /* ── 상태 ─────────────────────────────────────────────────────── */
  function blankForm() { return { name: "", phone: "", emailRaw: "", domain: "", purposeKey: "", custom: "" }; }
  var state = {
    view: "home", subject: null, date: null, time: null, calView: false,
    step: 0, form: blankForm(), doneBooking: null, submitting: false
  };
  var savedHomeScroll = 0;

  function validName() { return state.form.name.trim().length >= 2; }
  function phoneDigits() { return state.form.phone.replace(/\D/g, ""); }
  function validPhone() { var d = phoneDigits(); return d.length >= 10 && d.length <= 11 && d.charAt(0) === "0"; }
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

  /* ── PAGE 1 · 메인 ────────────────────────────────────────────── */
  function renderHome() {
    var grid = $("#subjectGrid");
    grid.innerHTML = SUBJECTS.map(function (s, i) {
      return '<button class="card" type="button" data-subject="' + s.slug + '" style="animation-delay:' + (i * 30) + 'ms" aria-label="' + esc(s.name) + ' 무료체험 시간 보기">' +
        '<span class="card-media">' +
          '<img src="' + s.img + '" alt="' + esc(s.alt) + '" width="1200" height="900" loading="' + (i < 4 ? "eager" : "lazy") + '" decoding="async">' +
          '<span class="card-badge"><i aria-hidden="true"></i>예약 가능</span>' +
        '</span>' +
        '<span class="card-body">' +
          '<span class="card-title"><span class="card-name">' + esc(s.name) + '</span>' +
          '<span class="card-go" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></span></span>' +
          '<span class="card-line">' + esc(s.tagline) + '</span>' +
        '</span>' +
      '</button>';
    }).join("");
  }

  /* ── 라우팅 ───────────────────────────────────────────────────── */
  function currentSubjectFromURL() {
    try { return resolveSlug(new URLSearchParams(location.search).get("subject")); } catch (e) { return null; }
  }
  function resetForNewSubject() {
    state.time = null;
    state.date = nearestOpenDate(bySlug(state.subject));
    state.step = 0;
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
    state.calView = false;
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

  /* ── PAGE 2 · 과목 상세 ───────────────────────────────────────── */
  function renderSubject() {
    var s = bySlug(state.subject);
    document.title = s.name + " 무료체험 예약 · 몽크실용음악학원";
    var img = $("#bannerImg");
    img.src = s.img;
    img.alt = s.alt;
    $("#bannerEn").textContent = pad(SUBJECTS.indexOf(s) + 1) + " · " + s.en;
    $("#bannerName").textContent = s.name;
    $("#bannerCourse").textContent = s.banner;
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

  function renderDates() {
    var s = bySlug(state.subject);
    var dates = windowDates();
    var strip = $("#dateStrip");
    var cal = $("#dateCal");
    strip.hidden = state.calView;
    cal.hidden = !state.calView;
    $("#calToggle").setAttribute("aria-pressed", state.calView ? "true" : "false");
    $("#calToggle").textContent = state.calView ? "날짜로 보기" : "달력 보기";

    strip.innerHTML = dates.map(function (d) {
      var k = keyOf(d), open = openTimes(s, k).length > 0, isTmr = dayDiff(k) === 1;
      var dwCls = "dw" + (d.getDay() === 0 ? " sun" : "") + (isTmr ? " tmr" : "");
      var dwTxt = isTmr ? "내일" : DOW[d.getDay()];
      return '<button class="date-btn" type="button" data-date="' + k + '" aria-pressed="' + (k === state.date) + '" ' + (open ? "" : "disabled") +
        ' aria-label="' + esc(fmtLong(k) + (open ? " 예약가능" : " 예약가능 없음")) + '">' +
        '<span class="' + dwCls + '">' + dwTxt + '</span><span class="dn">' + d.getDate() + '</span><span class="dot" aria-hidden="true"></span></button>';
    }).join("");

    var startDow = dates[0].getDay();
    var html = ["일", "월", "화", "수", "목", "금", "토"].map(function (x) {
      return '<span class="cal-dow" aria-hidden="true">' + x + '</span>';
    }).join("");
    for (var p = 0; p < startDow; p++) html += '<span class="cal-pad" aria-hidden="true"></span>';
    dates.forEach(function (d) {
      var k = keyOf(d), open = openTimes(s, k).length > 0, isTmr = dayDiff(k) === 1;
      html += '<button class="cal-day" type="button" data-date="' + k + '" aria-pressed="' + (k === state.date) + '" ' + (open ? "" : "disabled") +
        ' aria-label="' + esc(fmtLong(k) + (isTmr ? " 내일" : "") + (open ? " 예약가능" : " 예약가능 없음")) + '">' +
        '<span class="cd">' + d.getDate() + '</span>' + (open ? '<i aria-hidden="true"></i>' : '') +
        (isTmr ? '<span class="tmr-dot" aria-hidden="true"></span>' : '') + '</button>';
    });
    cal.innerHTML = html;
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

    title.textContent = fmtLong(state.date) + (dayDiff(state.date) === 1 ? " · 내일" : "");
    var open = openTimes(s, state.date);
    count.textContent = open.length ? "예약가능 " + open.length + "칸" : "마감";
    count.className = "slot-count" + (open.length ? "" : " zero");

    box.innerHTML = TIMES.map(function (t) {
      var st = slotState(s, state.date, t);
      if (st === "booked") {
        return '<div class="slot booked" aria-label="' + t + ' 신청됨"><span class="t">' + t + '</span><span class="s">신청됨</span></div>';
      }
      if (st === "closed") {
        return '<div class="slot closed" aria-label="' + t + ' 마감"><span class="t">' + t + '</span><span class="s">마감</span></div>';
      }
      var sel = state.time === t;
      return '<button class="slot open' + (sel ? " sel" : "") + '" type="button" data-time="' + t + '" aria-pressed="' + sel + '" aria-label="' + t + ' 예약가능, 이 시간으로 신청하기">' +
        '<span class="t">' + t + '</span><span class="s">' + (sel ? "선택됨" : "예약가능") + '</span></button>';
    }).join("");

    note.innerHTML = esc(s.desc) + '<br>당일 예약은 전화로만 받아요 · <a href="tel:0312642233">031-264-2233</a>';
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
    state.doneBooking = null;
    state.submitting = false;
    state.step = typeof startStep === "number" ? Math.max(0, Math.min(4, startStep)) : 0;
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

  /* ── 시트 스텝 UI ─────────────────────────────────────────────── */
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
    if (step === 3) updatePurposeUI();
    if (step === 4) renderReview();
    syncStepButtons();

    if (scrollBody) {
      var body = document.querySelector('.step[data-step="' + step + '"] .step-body');
      if (body) body.scrollTop = 0;
    }
  }

  function goStep(n) {
    if (state.doneBooking) return;
    state.step = Math.max(0, Math.min(4, n));
    applyStepUI(true);
    setTimeout(function () { focusStep(state.step); }, 340);
  }

  function focusStep(step) {
    if (state.doneBooking || !isSheetOpen()) return;
    var el = null;
    if (step === 0) el = $("#inName");
    else if (step === 1) el = $("#inPhone");
    else if (step === 2) el = $("#inEmail");
    else if (step === 3 && state.form.purposeKey === "custom") el = $("#inCustom");
    if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
  }

  function syncStepButtons() {
    $("#next1").disabled = !validName();
    $("#next2").disabled = !validPhone();
    $("#next3").disabled = !validEmail();
    var isCustom = state.form.purposeKey === "custom";
    var foot4 = $("#foot4");
    if (foot4) foot4.hidden = !isCustom;
    $("#next4").disabled = !(isCustom && state.form.custom.trim().length >= 1);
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

  /* ── 목적 · 최종 확인 ─────────────────────────────────────────── */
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
      row(2, "이메일", esc(effectiveEmail()) || "—") +
      row(3, "목적", esc(purposeLabel()) || "—");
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
    if (!validEmail()) { goStep(2); return; }
    if (!validPurpose()) { goStep(3); return; }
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
    $("#successPass").innerHTML =
      '<div class="pass">' +
        '<div class="pass-top"><span class="l">MONK TRIAL PASS</span><span class="no">' + esc(b.id) + '</span></div>' +
        '<div class="pass-when"><b>' + esc((d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + DOW[d.getDay()] + ") " + b.time) + '</b>' +
          '<span>' + esc(s.name) + (s.admission ? " · 입시상담" : " · 30분") + '</span></div>' +
        '<div class="pass-rows">' +
          passRow("신청자", esc(b.name) + " · " + esc(b.phone)) +
          passRow("확정 안내", esc(b.email)) +
          passRow("목적", esc(b.purposeLabel)) +
        '</div>' +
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
    var fields = ["#inName", "#inPhone", "#inEmail", "#inCustom"];
    fields.forEach(function (sel) {
      var el = $(sel);
      if (el) { el.value = ""; el.classList.remove("bad"); }
    });
    ["#errName", "#errPhone", "#errEmail", "#errCustom"].forEach(function (sel) {
      var el = $(sel); if (el) el.classList.remove("show");
    });
    $("#purposeCustom").classList.remove("show");
    $$(".purpose-btn").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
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
  function toast(msg) {
    var el = $("#toast");
    el.textContent = msg;
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("on"); }, 2600);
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
      var dbtn = e.target.closest(".date-btn");
      if (dbtn && !dbtn.disabled) { chooseDate(dbtn.getAttribute("data-date")); return; }
      var cbtn = e.target.closest(".cal-day");
      if (cbtn && !cbtn.disabled) { chooseDate(cbtn.getAttribute("data-date")); return; }
      var slot = e.target.closest(".slot.open");
      if (slot) { pickSlot(slot.getAttribute("data-time")); return; }
      var dom = e.target.closest(".domain-chip");
      if (dom) { pickDomain(dom.getAttribute("data-domain")); return; }
      var pb = e.target.closest(".purpose-btn");
      if (pb) { pickPurpose(pb.getAttribute("data-purpose")); return; }
    });

    /* 페이지 1/2 예약조회 */
    $("#lookupHome").addEventListener("click", function () { openLookup(null, false); });
    $("#lookupBook").addEventListener("click", function () { openLookup(null, false); });
    $("#lookupClose").addEventListener("click", closeLookup);

    /* 날짜 · 달력 토글 */
    $("#calToggle").addEventListener("click", function () {
      state.calView = !state.calView;
      renderDates();
    });

    /* 빠른 추천 */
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
    $("#next3").addEventListener("click", function () { if (validEmail()) goStep(3); });
    $("#next4").addEventListener("click", function () {
      if (state.form.purposeKey === "custom" && state.form.custom.trim().length < 1) {
        var inp = $("#inCustom"), err = $("#errCustom");
        inp.classList.add("bad"); if (err) err.classList.add("show");
        inp.focus();
        return;
      }
      goStep(4);
    });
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
    var inName = $("#inName"), inPhone = $("#inPhone"), inEmail = $("#inEmail"), inCustom = $("#inCustom");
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
      if (e.key === "Enter" && validEmail()) { e.preventDefault(); goStep(3); }
    });
    inCustom.addEventListener("input", function () {
      state.form.custom = inCustom.value;
      inCustom.classList.remove("bad");
      var err = $("#errCustom"); if (err) err.classList.remove("show");
      syncStepButtons();
    });
    inCustom.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && state.form.custom.trim().length >= 1) { e.preventDefault(); goStep(4); }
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
    updatePurposeUI();
    if (key !== "custom") {
      setTimeout(function () {
        if (state.form.purposeKey === key && isSheetOpen() && !state.doneBooking) goStep(4);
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
