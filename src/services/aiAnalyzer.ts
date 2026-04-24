import { GoogleGenerativeAI } from '@google/generative-ai';
import { NewsItem } from './newsFetcher';

export interface NewsBriefItem {
  title: string;
  summary: string;
  signal: string; // '↑' 진전 / '↓' 긴축·둔화 / '↔' 관망 — 시장·이슈 흐름의 방향
  interpretation: string; // 뉴스의 맥락적 해석 — 더 큰 흐름의 어느 지점인가, 무엇을 시사하는가
  link: string;
}

export interface AnalyzedBriefing {
  date: string;
  headline_flow: string;   // 3~4문장 내러티브 — 오늘 3개 카테고리를 관통하는 흐름을 풀어서 설명
  flow_chain: string;      // 한 줄 요약 — "A → B → C" 인과 체인 (headline_flow의 압축판)
  A_core_business: NewsBriefItem[];
  B_macro_flow: NewsBriefItem[];
  C_capital_flow: NewsBriefItem[];
  error?: string;
}

function todayKST(): string {
  // 한국 기준 YYYY-MM-DD
  const now = new Date();
  const kst = new Date(now.getTime() + (9 * 60 - now.getTimezoneOffset()) * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

function emptyBriefing(headline: string): AnalyzedBriefing {
  return {
    date: todayKST(),
    headline_flow: headline,
    flow_chain: '',
    A_core_business: [],
    B_macro_flow: [],
    C_capital_flow: [],
  };
}

export async function analyzeNews(newsItems: NewsItem[]): Promise<AnalyzedBriefing> {
  if (!newsItems || newsItems.length === 0) {
    return emptyBriefing('분석할 뉴스가 없습니다.');
  }

  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.startsWith('your')) {
    throw new Error('GEMINI_API_KEY가 설정되지 않았습니다.');
  }

  const today = todayKST();
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const newsText = newsItems
    .map(
      (n, i) =>
        `[${i + 1}] 소스: ${n.source}\n제목: ${n.title}\n요약: ${n.summary.substring(0, 150)}...\n링크: ${n.link}`
    )
    .join('\n\n');

  const prompt = `
당신은 뛰어난 경제 뉴스 큐레이터이자 흐름 분석가입니다. 특정 기업의 입장이 아니라, **시장·산업·정책 흐름 전체를 읽는 관찰자의 눈**으로 뉴스를 해석합니다.

아래는 오늘 주요 경제지 기사 100여 개입니다. 매일 흐름을 관찰하는 독자를 위해, **3개 카테고리 + 흐름 레이어** 형식으로 보고하세요.

<카테고리 (고정)>
- A_core_business (디지털자산·토큰화): STO, 토큰증권, RWA, 실물자산 토큰화, 조각투자, 핀테크, 디지털자산 이용자보호법, 가상자산 거래소·규제·컴플라이언스
- B_macro_flow (거시 흐름): 한국 기준금리·물가·소비심리, 글로벌 통화정책(연준·ECB·BOJ), 환율, 경기 선행지표
- C_capital_flow (자금 이동): 금·은 등 안전자산, 원자재, 글로벌 매크로 자금 이동, 위험자산 심리 (구체적 가격·시세 숫자는 제외)

<작성 규칙>
- 각 카테고리별 가장 중요한 뉴스 1~3개만 선정. 해당 뉴스가 없으면 빈 배열([])을 반환하고, 무리해서 끼워넣지 말 것.
- 각 뉴스 아이템은 아래 다섯 필드를 모두 가질 것:
  - "title": 원문 제목
  - "summary": 기사의 **사실 기반 핵심**을 2~3문장으로 압축. 배경·주체·핵심 숫자·변화 방향 포함. 해석은 여기 넣지 말 것.
  - "signal": 시장·이슈 흐름의 방향. "↑"(진전 — 전향적 움직임·완화·성장 신호) / "↓"(긴축 또는 둔화 — 제약·압력·반전) / "↔"(관망 — 혼조·중립·조건부) 중 반드시 한 글자. 다른 기호·텍스트 금지. **특정 기업 관점이 아니라 이슈·시장 자체의 방향성**이어야 함.
  - "interpretation": **뉴스의 맥락적 해석을 한 줄로**. 아래 셋 중 가장 가치 있는 각도로:
      (1) 시계열 위치 — "최근 몇 개월 흐름에서 이 뉴스가 어느 지점인가" (예: "1차 STO법 통과 6개월 만의 속도감 있는 후속. 금융당국이 '시범'에서 '제도권 상품'으로 굳히려는 움직임")
      (2) 다음 신호 — "이 뉴스가 시사하는 다음 변화" (예: "美 근원 인플레 끈적임 확인. 연준 인하 시점이 다시 하반기로 밀릴 가능성 재부각")
      (3) 표면 아래 의미 — "기사 헤드라인에 안 드러난 본질" (예: "거래소 컴플라이언스 비용 증가는 표면이고, 본질은 중소사 퇴출·시장 재편의 서막")
    공허한 말("주시 필요", "영향이 있을 것") 금지. **특정 기업에 대한 영향이 아니라, 해당 이슈·시장 전체에 주는 의미**를 써야 함.
  - "link": 제공된 원본 URL을 100% 그대로 복사. 절대 지어내지 말 것.
- 최상단에 오늘의 흐름을 **두 필드로 분리하여** 작성할 것:
  - "headline_flow": 3~4문장 내러티브. 오늘 3개 카테고리(A/B/C)를 관통하는 흐름을 풀어서 설명. "무슨 일이(사실) → 왜 이게 중요한가(배경/메커니즘) → 어떻게 다음 카테고리로 연결되나(인과)" 순서로. 괄호로 (A)/(B)/(C) 라벨을 적절히 삽입해 어느 대목이 어느 카테고리인지 드러낼 것. 건조한 나열 금지 — 실제 신문 칼럼의 첫 문단처럼 서술적으로.
  - "flow_chain": 위 내러티브를 한 줄로 압축한 화살표 체인. "A → B → C" 또는 자연스러운 인과 순서. 예: "美 인하 지연(B) → 달러 강세·위험자산 심리 위축(C) → 토큰증권 거래대금 둔화(A)".
- 관통하는 연결고리가 없으면 headline_flow에 정확히 "오늘은 카테고리 간 유의미한 연결 흐름 없음"이라고만 적고, flow_chain은 빈 문자열("")로 둘 것.
- "date" 필드에는 "${today}"를 그대로 넣을 것.

<JSON 출력 형식 (반드시 이 스키마로만)>
{
  "date": "${today}",
  "headline_flow": "...(3~4문장 내러티브)...",
  "flow_chain": "...(A → B → C 한 줄 요약)...",
  "A_core_business": [{"title":"","summary":"","signal":"↑","interpretation":"","link":""}],
  "B_macro_flow": [{"title":"","summary":"","signal":"↓","interpretation":"","link":""}],
  "C_capital_flow": [{"title":"","summary":"","signal":"↔","interpretation":"","link":""}]
}

<오늘의 뉴스 풀 (큐레이션 대상)>
${newsText}
`;

  try {
    console.log('Gemini API 분석 시작 (모델: gemini-2.5-flash, 3카테고리 + headline_flow)...');
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    });

    const text = result.response.text();
    const parsed = JSON.parse(text);

    const normalizeItems = (arr: any): NewsBriefItem[] => {
      if (!Array.isArray(arr)) return [];
      return arr
        .filter((x) => x && typeof x === 'object')
        .map((x: any) => ({
          title: String(x.title ?? '제목 없음'),
          summary: String(x.summary ?? ''),
          signal: ['↑', '↓', '↔'].includes(x.signal) ? x.signal : '↔',
          interpretation: String(x.interpretation ?? x.impact ?? ''),
          link: String(x.link ?? ''),
        }));
    };

    return {
      date: parsed.date || today,
      headline_flow:
        typeof parsed.headline_flow === 'string' && parsed.headline_flow.trim().length > 0
          ? parsed.headline_flow
          : '오늘은 카테고리 간 유의미한 연결 흐름 없음',
      flow_chain:
        typeof parsed.flow_chain === 'string' ? parsed.flow_chain.trim() : '',
      A_core_business: normalizeItems(parsed.A_core_business),
      B_macro_flow: normalizeItems(parsed.B_macro_flow),
      C_capital_flow: normalizeItems(parsed.C_capital_flow),
    };
  } catch (error: any) {
    console.error('AI 분석 오류:', error.message);
    return {
      ...emptyBriefing(`분석 실패: ${error.message}`),
      error: error.message,
    };
  }
}
