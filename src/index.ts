import 'dotenv/config';
import { fetchNewsFeeds } from './services/newsFetcher';
import { analyzeNews } from './services/aiAnalyzer';
import { sendToTelegram } from './services/telegramSender';

async function main() {
  console.log('=================================');
  console.log('뉴스 브리핑 자동화 봇을 시작합니다.');
  console.log('=================================\n');

  try {
    // 1. 뉴스 수집
    const newsItems = await fetchNewsFeeds();
    if (newsItems.length === 0) {
      console.log('수집된 뉴스가 없습니다. 종료합니다.');
      return;
    }

    // 2. AI 분석 및 분류
    const categorizedResult = await analyzeNews(newsItems);

    // 3. 텔레그램 전송
    await sendToTelegram(categorizedResult);

    console.log('\n모든 작업이 성공적으로 완료되었습니다.');
  } catch (error) {
    console.error('메인 프로세스 에러:', error);
  }
}

// 스크립트 단독 실행용
main();
