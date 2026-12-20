# 몽크실용음악학원 · 1:1 무료체험 간편예약 (1차 프로토타입)

- 공개 주소: https://monk-music.github.io/trial/
- 과목별 직접 링크: `https://monk-music.github.io/trial/?subject=vocal` (지원 slug: `vocal`, `vocal-f`, `jazz-piano`, `guitar`, `bass`, `drum`, `saxophone`, `compose`, `midi`, `singer-songwriter`, `admission`)

## 이 단계에서 한 것
- 1페이지(상단 히어로 1/3 + 하단 과목 카드 2/3) → 2페이지(과목 배너·과목 전환 칩·⚡가장 빠른 체험·2주 날짜 선택(주간 스트립/달력)·시간 슬롯)
- 토스 스타일 5단계 바텀시트: 이름 → 연락처(자동 하이픈) → 이메일(도메인 원터치 칩) → 목적(칩 탭 시 0.15초 뒤 자동 다음) → 최종 확인 → 신청 완료 + 오시는 길 티켓(네이버지도·카카오맵·전화·빈손 방문 안내)
- 예약조회 모달(더미 샘플 예약 `김하늘 / 010-1234-5678`, 조회·취소)
- 시간표는 과목·날짜 기반의 **더미 데이터**이며, 신청 내역은 브라우저 `localStorage`에만 저장됩니다. 실제 예약 접수·알림 발송은 다음 단계에서 몽크관리(Apps Script)와 연동합니다.
- 일요일·공휴일(12/25, 1/1) 휴무, 당일 예약 제외(내일부터 14일), 입시상담은 13:30~19:30 시간대만 열림.

## 파일
- `index.html` — 화면 마크업
- `assets/style.css` — 디자인 시스템(몽크 퍼플 `#6a5bb5`, 민트 `#e7f7ef`/`#15803d`, 연보라 `#f8f7fc`, Pretendard + Bodoni Moda)
- `assets/app.js` — 라우팅(`history.pushState`/`?subject=`), 시간표 더미 로직, 5단계 시트, 예약조회
- `assets/img/` — 과목 사진 11장 (Pexels 무료 라이선스, 출처는 `assets/img/CREDITS.md`)
