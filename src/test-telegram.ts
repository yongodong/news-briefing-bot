import 'dotenv/config';
import { sendToTelegram } from './services/telegramSender';
import type { AnalyzedBriefing } from './services/aiAnalyzer';

const sample: AnalyzedBriefing = {
  date: '2026-04-24',
  headline_flow:
    '美 상무부가 발표한 3월 근원 PCE가 컨센서스를 상회하면서(B), 연준의 금리 인하 시점이 6월에서 9월로 다시 밀릴 가능성이 재부각됐다. 달러 강세가 이어지며 원화를 비롯한 신흥국 통화가 동반 약세를 보이고, 이 여파로 글로벌 자금의 안전자산 선호가 강화되며 위험자산 심리 전반이 위축되는 흐름이다(C). 국내에선 이런 거시·자금 흐름이 토큰증권 2차유통 시장의 거래대금 둔화 분위기로 옮겨붙고 있는데(A), 때마침 금융위가 STO 2차 입법 속도전을 예고하면서 제도권 편입 기대는 반대 방향으로 작동하는 이중 국면이다.',
  flow_chain:
    '美 인하 지연(B) → 달러 강세·위험자산 심리 위축(C) → 토큰증권 거래대금 둔화, 단 STO 제도권 편입은 가속(A)',
  A_core_business: [
    {
      title: '금융위, STO 2차 입법 추진 시사',
      summary:
        '김소영 부위원장이 국회 정무위 업무보고에서 토큰증권 발행·유통 분리 원칙을 재확인하고 연내 통과를 목표로 한다고 밝혔다. 1차 때 쟁점이었던 발행인 요건·투자자 보호 장치를 보강한 개정안을 이달 중 발의 예정.',
      signal: '↑',
      interpretation:
        '1차 STO법 통과 6개월 만의 속도감 있는 후속 움직임. 금융당국이 토큰증권을 ‘시범’에서 ‘제도권 상품’으로 굳히려는 의도가 드러남.',
      link: 'https://www.hankyung.com/sample/sto-bill',
    },
    {
      title: '가상자산 거래소 컴플라이언스 비용 급증',
      summary:
        '실명계좌·이상거래 탐지 시스템 고도화 의무화로 중소 거래소 연간 운영비가 평균 40% 증가한 것으로 집계. 업계 5~7개사가 내년 안에 사업 축소·매각 검토 중인 것으로 알려짐.',
      signal: '↔',
      interpretation:
        '표면은 비용 부담이지만, 본질은 중소사 퇴출·대형사 쏠림으로 이어지는 시장 재편의 서막. 규제가 사실상 구조조정의 트리거 역할.',
      link: 'https://www.mk.co.kr/sample/compliance-cost',
    },
  ],
  B_macro_flow: [
    {
      title: '美 3월 근원 PCE 예상 상회, 인하 기대 후퇴',
      summary:
        '미 상무부 발표 3월 근원 PCE가 전년비 2.9%로 컨센서스(2.7%)를 상회. CME 페드워치 기준 6월 인하 확률이 전일 62%에서 44%로 급락, 9월로 이연되는 분위기.',
      signal: '↓',
      interpretation:
        '인플레 ‘끈적임’이 재확인됨. 지난 1분기 내내 이어진 ‘6월 인하’ 합의가 무너지면서 연준 정책의 피벗이 하반기로 다시 밀릴 가능성 재부각.',
      link: 'https://www.hankyung.com/sample/us-pce',
    },
  ],
  C_capital_flow: [],
};

async function main() {
  console.log('[TEST] 샘플 브리핑을 텔레그램으로 전송합니다...');
  await sendToTelegram(sample);
  console.log('[TEST] 완료.');
}

main();
