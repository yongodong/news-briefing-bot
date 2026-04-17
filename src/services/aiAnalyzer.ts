import { GoogleGenerativeAI } from '@google/generative-ai';
import { NewsItem } from './newsFetcher';

export interface CategorizedNews {
  platformBusiness: string;
  macroRisk: string;
  digitalLaw: string;
  goldSilver: string;
}

export async function analyzeNews(newsItems: NewsItem[]): Promise<CategorizedNews> {
  if (!newsItems || newsItems.length === 0) {
    return { platformBusiness: '분석할 뉴스가 없습니다.', macroRisk: '분석할 뉴스가 없습니다.', digitalLaw: '분석할 뉴스가 없습니다.', goldSilver: '분석할 뉴스가 없습니다.' };
  }

  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.startsWith('your')) {
      throw new Error('GEMINI_API_KEY가 설정되지 않았습니다.');
  }

  // 최신 2026년 표준 모델 설정 (Gemini 2.5 Flash)
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const newsText = newsItems.map((n, i) => `[${i + 1}] 소스: ${n.source}\n제목: ${n.title}\n요약: ${n.summary.substring(0, 150)}...\n링크: ${n.link}`).join('\n\n');

  const prompt = `
당신은 '실물 경제와 디지털 자산을 연결하는 통합 모델'을 구축 중인 기업의 CSO(최고전략책임자)이자 뛰어난 뉴스 큐레이터입니다.
아래에는 오늘 한국경제와 매일경제 등에서 쏟아진 주요 경제지 기사 100여 개가 무작위로 나열되어 있습니다. 
당신의 임무는 이 수많은 기사들을 모두 읽고, 오직 아래의 4가지 핵심 전략 카테고리에 부합하는 정말 중요한 뉴스만 1~3개씩 솎아내어 보고하는 것입니다.

<카테고리>
1. 신사업 및 플랫폼 확장: STO, 토큰증권, RWA, 실물 자산 토큰화, 조각투자, 핀테크 등 실물 경제와 디지털 자산을 연결하는 융합 비즈니스 모델 관련 제도권 변화 및 트렌드
2. 거시 경제 및 리스크 관리: 기준금리 인하/동결 등 통화정책 변화, K-소비자 심리지수, 물가, 소비 위축 여부 등 당사 수익 모델의 안정성에 영향을 미칠 수 있는 외부 거시 변수
3. 디지털 자산 및 규제 동향: 디지털 자산 이용자 보호법, 통합 거래소 인가 및 규제, 컴플라이언스, 가상자산 관련 핵심 법률 업데이트
4. 원자재 및 투자 심리: 금/은 등 안전자산 동향, 글로벌 매크로 자금 이동, 인플레이션 해지 수단으로서의 상품 시장 흐름. (단, 구체적인 가격 숫자 시세표는 절대 넣지 말 것)

<작성 규칙>
- 제공된 기사 목록을 꼼꼼히 살피고, 각 카테고리별로 가장 관련성 높은 기사 1~3개를 선정하세요.
- **[핵심]** 만약 오늘 제공된 뉴스 중에 특정 카테고리에 부합하는 뉴스가 단 하나도 없다면, 무리해서 끼워넣지 말고 해당 카테고리는 빈 배열([])을 반환하세요.
- 각 뉴스는 "title"(원문 제목), "summary"(인사이트 중심의 요약내용), "link"(원본링크)를 가진 객체여야 합니다.
- **[매우 중요]** "link" 필드에는 절대 임의의 주소를 지어내지 말고, 반드시 <오늘의 뉴스 풀>에 제공된 해당 뉴스의 "링크: URL"을 100% 그대로 복사해서 넣으세요.

<JSON 출력 형식 (반드시 지킬 것)>
{
  "platformBusiness": [
    { "title": "...", "summary": "...", "link": "http://..." }
  ],
  "macroRisk": [], // 부합하는 뉴스가 없으면 이렇게 빈 배열 반환
  "digitalLaw": [
    { "title": "...", "summary": "...", "link": "http://..." }
  ],
  "goldSilver": [
    { "title": "...", "summary": "...", "link": "http://..." }
  ]
}

<오늘의 뉴스 풀 (큐레이션 대상)>
${newsText}
`;

  try {
    console.log('Gemini API 분석 시작 (모델: gemini-2.5-flash)...');
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    });

    const text = result.response.text();
    const parsed = JSON.parse(text);
    
    // 예쁜 텔레그램 HTML 포맷으로 변환하는 함수
    const formatValue = (val: any) => {
      if (!val || (Array.isArray(val) && val.length === 0)) return '🔹 오늘의 주요 뉴스가 없습니다.';
      if (typeof val === 'string') return val;
      if (!Array.isArray(val)) return '데이터를 파싱할 수 없습니다.';
      return val.map((item: any) => {
        const title = item.title ? item.title.replace(/</g, '&lt;').replace(/>/g, '&gt;') : '제목 없음';
        const summary = item.summary ? item.summary.replace(/</g, '&lt;').replace(/>/g, '&gt;') : '';
        const link = item.link || '#';
        return `🔹 <b>${title}</b>\n${summary}\n<a href="${link}">🔗 기사 원문 보기</a>`;
      }).join('\n\n');
    };

    const platformBusinessVal = formatValue(parsed.platformBusiness);
    const macroRiskVal = formatValue(parsed.macroRisk);
    const digitalLawVal = formatValue(parsed.digitalLaw);
    const goldSilverVal = formatValue(parsed.goldSilver);

    return {
      platformBusiness: platformBusinessVal,
      macroRisk: macroRiskVal,
      digitalLaw: digitalLawVal,
      goldSilver: goldSilverVal
    } as CategorizedNews;
  } catch (error: any) {
    console.error('AI 분석 오류:', error.message);
    return {
      platformBusiness: `분석 실패: ${error.message}`,
      macroRisk: `분석 실패: ${error.message}`,
      digitalLaw: `분석 실패: ${error.message}`,
      goldSilver: `분석 실패: ${error.message}`
    };
  }
}
