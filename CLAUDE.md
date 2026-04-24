# CLAUDE.md

이 문서는 새 AI 세션이 이 프로젝트를 빠르게 파악하고 작업을 이어갈 수 있도록 하는 **상시 핸드오프 문서**다. 코드가 바뀌면 이 문서도 같이 업데이트해야 한다.

---

## 1. 프로젝트 한 줄 정의

한국 주요 경제지 RSS → Gemini 큐레이션 → 매일 아침 8시 텔레그램 브리핑. 수익 모델·조직과 무관한 **흐름 관찰용** 뉴스 봇.

## 2. 사용자·톤 원칙 (중요)

- **구 버전**(초기 커밋): "실물경제×디지털자산 통합모델 기업의 CSO 페르소나"로 작성 — **폐기됨**.
- **현재**: 특정 기업 관점이 아니라 **"시장·산업·정책 흐름을 읽는 관찰자"** 관점. 해석은 "우리 회사에 미치는 영향"이 아니라 **"이 뉴스가 더 큰 흐름의 어느 지점이고 무엇을 시사하는가"**.
- 톤: CSO 보고체가 아니라 **경제 칼럼 첫 문단**처럼 서술적. 공허한 말("주시 필요", "영향이 있을 것") 금지.

이 원칙이 프롬프트 전반에 박혀 있다. 건드릴 때 이 톤을 깨뜨리지 말 것.

## 3. 파이프라인

```
GitHub Actions (cron 08:00 KST)
  └─ npx tsx src/index.ts
       ├─ newsFetcher.fetchNewsFeeds()       ← RSS 4피드에서 총 100개 수집
       ├─ aiAnalyzer.analyzeNews(items)      ← Gemini 2.5 Flash, JSON 모드
       └─ telegramSender.sendToTelegram(briefing)  ← 4개 메시지 순차 송출
```

로컬에서도 같은 명령으로 실전 실행 가능 (`.env` 필요).

## 4. 디렉토리·파일 역할

```
src/
  index.ts                       조립만 (3단계 파이프 체이닝). 건드릴 일 적음.
  services/
    newsFetcher.ts               RSS 4개 피드 수집. 피드 목록이 여기 하드코딩됨.
    aiAnalyzer.ts                Gemini 호출 + 프롬프트 + 결과 normalize.
                                 ★ 프롬프트 튜닝은 전부 이 파일에서.
    telegramSender.ts            HTML 렌더링 + 4회 메시지 전송.
                                 ★ 출력 포맷/이모지/카테고리 라벨 변경은 여기서.
  test-telegram.ts               샘플 AnalyzedBriefing으로 텔레그램 렌더만 검증.
                                 Gemini 호출 없이 포맷만 빠르게 보려고 둠.
  list-models.ts, list-all-models.ts   Gemini 모델 확인용 스크래치.
.github/workflows/daily-news.yml 일일 자동 실행 워크플로우.
DEVELOPMENT_LOG.md              변경 이력·트러블슈팅 누적 로그 (.gitignore).
                                 현재 스냅샷이 아닌 연대기. "언제 무엇이 왜
                                 바뀌었는가"가 궁금할 때 참조.
```

## 5. 도메인 모델 — `AnalyzedBriefing`

`aiAnalyzer.ts`가 리턴하고 `telegramSender.ts`가 소비한다. 필드 추가·변경 시 양쪽을 **같이** 고쳐야 한다.

```ts
interface AnalyzedBriefing {
  date: string;            // "YYYY-MM-DD" (KST)
  headline_flow: string;   // 3~4문장 내러티브 — 오늘 A/B/C를 관통하는 흐름을 풀어 설명
  flow_chain: string;      // 한 줄 요약 (화살표 체인). "A → B → C" 형식
  A_core_business: NewsBriefItem[];   // 디지털자산·토큰화
  B_macro_flow: NewsBriefItem[];      // 거시 흐름
  C_capital_flow: NewsBriefItem[];    // 자금 이동
  error?: string;
}

interface NewsBriefItem {
  title: string;
  summary: string;          // 사실 기반 2~3문장. 해석 금지.
  signal: '↑' | '↓' | '↔';  // 시장·이슈 흐름의 방향 (당사 관점 아님)
  interpretation: string;   // 맥락 해석 1줄: 시계열 위치 / 다음 신호 / 표면 아래 의미
  link: string;             // 원본 URL (생성 금지, 반드시 복사)
}
```

### 3개 카테고리 (고정)

| 키 | 라벨 | 범위 |
|---|---|---|
| `A_core_business` | **A. 디지털자산·토큰화** | STO, 토큰증권, RWA, 조각투자, 핀테크, 디지털자산 이용자보호법, 가상자산 거래소·규제·컴플라이언스 |
| `B_macro_flow` | **B. 거시 흐름** | 한국 기준금리·물가·소비심리, 글로벌 통화정책(연준·ECB·BOJ), 환율, 경기 선행지표 |
| `C_capital_flow` | **C. 자금 이동** | 금·은 등 안전자산, 원자재, 글로벌 매크로 자금 이동, 위험자산 심리. **구체적 가격·시세 숫자는 제외.** |

카테고리 수는 4→3으로 압축된 상태. 흐름 해상도를 위해 의도적으로 낮게 유지. 더 쪼개자는 유혹 금지.

### signal 라벨 매핑 (`telegramSender.ts`)

| JSON 값 | 렌더링 |
|---|---|
| `↑` | 🟢 **진전** (전향적 움직임·완화·성장 신호) |
| `↓` | 🔴 **긴축·둔화** (제약·압력·반전) |
| `↔` | 🟡 **관망** (혼조·중립·조건부) |

라벨 단어를 바꿀 때는 **시장 관점이지 당사 관점이 아니라는 원칙**을 유지.

### 텔레그램 출력 (4개 메시지, 순차 송출)

1. `📊 오늘의 흐름 (YYYY-MM-DD)` — headline_flow 내러티브 + `━ 한 줄 요약: flow_chain`
2. `🏢 A. 디지털자산·토큰화` — 각 아이템: 시그널 라벨·제목·요약·💡 해석·🔗 링크, 아이템 사이 `━━━` 구분선
3. `🌊 B. 거시 흐름`
4. `💰 C. 자금 이동`

배열이 비면 각 메시지 본문은 `🔹 오늘의 주요 뉴스가 없습니다.` 로 폴백.

## 6. 실행 방법

**필수 .env** (로컬용, .gitignore 됨):
```
GEMINI_API_KEY=...
TELEGRAM_BOT_TOKEN=...
TELEGRAM_CHAT_ID=...
```

클라우드에선 동일 키를 **GitHub Secrets**에 등록. 워크플로우가 주입.

**명령어** (저장소 루트에서):
```bash
# 풀 E2E (RSS + Gemini + Telegram 실전송). Gemini 비용 발생.
npx tsx src/index.ts

# 렌더링만 테스트 (Gemini 안 탐, 하드코딩 샘플로 텔레그램 송출)
npx tsx src/test-telegram.ts

# Gemini 모델 목록 확인
npx tsx src/list-models.ts
```

## 7. 자동화 — GitHub Actions

`.github/workflows/daily-news.yml`:
- **cron**: `0 23 * * *` (UTC) = **KST 08:00 매일**
- **수동 실행**: 리포 Actions 탭 → "Daily News Briefing Automation" → Run workflow
- Node 20 + `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: true` (Node 20 deprecation 경고 억제)
- 실행 내용: `npm install` → `npx tsx src/index.ts`

## 8. 알아둘 것 (Gotchas)

1. **tsconfig / verbatimModuleSyntax 경고는 무시**. `tsc --noEmit`을 돌리면 `TS1295`, `TS1484`, `TS1287` 에러가 쏟아지는데, 이는 `"type": "commonjs"` + `verbatimModuleSyntax` 조합의 기존 설정 충돌이다. 프로젝트는 **tsx 런타임 트랜스파일**로 실행되므로 모두 실질 영향 없음. 고치려면 tsconfig를 함께 뜯어야 하니 건드리지 말 것.

2. **링크는 절대 지어내지 말 것**. 프롬프트에 "원본 URL 100% 복사" 강제. 모델이 환각하면 `signal` normalizer처럼 URL 체크 추가도 고려 대상.

3. **`date` 필드는 서버(`todayKST()`)에서 계산해 프롬프트에 주입**한다. 모델이 날짜 환각하는 걸 원천 차단.

4. **Co-Authored-By 트레일러 금지**. 커밋 메시지에 `Co-Authored-By: Claude ...` 라인을 붙이면 정책 훅에 차단된다. 메시지 본문만 작성할 것.

5. **RSS 피드 URL은 `newsFetcher.ts`에 하드코딩**. 새 소스 추가·제거는 거기서.

6. **문서 역할 분리**: 현재 상태의 단일 출처는 **이 CLAUDE.md**. `DEVELOPMENT_LOG.md`는 변경 이력·트러블슈팅 누적용 (로컬 전용). 과거 `AI_HANDOVER.md`는 CLAUDE.md와 역할이 중복되어 2026-04-24 폐기.

7. **`test-telegram.ts`는 실전 채팅방으로 가짜 데이터를 쏜다**. 수동 실행 시 수신자에게 샘플이 노출됨을 인지할 것.

8. **미커밋 잔여물** (로컬 working tree에만 있음, 이번 작업과 무관):
   - `.gitignore` 수정 (내용 미확인)
   - `test_gemini.py` 삭제
   필요 시 정리하되 이번 개편 커밋과 섞지 말 것.

## 9. 커밋 컨벤션

- Conventional Commits 사용 (`feat:`, `fix:`, `chore:`, `refactor:`, `docs:`).
- 제목은 한국어 서술 가능.
- 본문은 bullet 3~5개로 요지 정리.
- `git add .` 지양, 관련 파일만 명시적으로 스테이징.
- 푸시는 사용자 명시 요청 시에만.

## 10. 최근 구조 개편 (2026-04-24, 커밋 `4e6e09a`)

- 카테고리 4개 → 3개 (A/B/C)
- 페르소나: CSO 당사 관점 → 시장 흐름 관찰자
- signal 의미: 당사 우호/비우호 → 시장 진전/긴축·둔화/관망
- 신규 필드: `headline_flow`(3~4문장 내러티브), `flow_chain`(한 줄 요약), `interpretation`(맥락 해석 1줄)
- 기존 `CategorizedNews`(string 맵) → `AnalyzedBriefing`(구조화 오브젝트). 포맷팅 책임은 `aiAnalyzer` → `telegramSender`로 이관.

## 11. 향후 고려 중

- **`shift` 필드**: 전일 `headline_flow`를 로컬 캐시/파일에 기록해 프롬프트에 주입 → "어제 대비 흐름이 어떻게 달라졌나" 한 줄을 모델이 생성. 사용자 요청 시 구현 (최소 1주일 돌려본 뒤 판단하기로 합의).
- **주간 누적 리포트**: `signal` 로그를 JSONL로 축적 → 주말 집계로 ↑/↓ 밸런스 차트. 구현 전 먼저 로그 쌓는 일부터.
- **대화형 온디맨드 검색**, **실시간 변동성 알림** (기존 AI_HANDOVER.md의 아이디어, 아직 착수 전).

## 12. 작업 이어받을 때 체크리스트

1. 이 문서부터 읽기 (섹션 2 "사용자·톤 원칙"과 섹션 5 "도메인 모델"이 가장 중요).
2. `git log --oneline -5` 로 최근 커밋 확인.
3. 구버전 문서(`AI_HANDOVER.md`, `DEVELOPMENT_LOG.md`)는 **옛 정보로 취급**.
4. 프롬프트를 만지면 `test-telegram.ts` 또는 `src/index.ts` 로 실제 동작까지 확인한 뒤 커밋.
5. `AnalyzedBriefing` 스키마 변경 시 `aiAnalyzer.ts`·`telegramSender.ts`·`test-telegram.ts` 세 곳 동시 수정 필수.
6. 변경 후 이 CLAUDE.md의 해당 섹션도 같이 갱신.
