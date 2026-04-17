import Parser from 'rss-parser';

const parser = new Parser();

export interface NewsItem {
  title: string;
  link: string;
  pubDate: string;
  summary: string;
  source: string;
}

export async function fetchNewsFeeds(): Promise<NewsItem[]> {
  const allNews: NewsItem[] = [];

  // 한국경제 및 매일경제의 주요 네이티브 RSS (리디렉션 팝업 없음, 원문 직접 연결)
  const feeds = [
    { url: 'https://www.hankyung.com/feed/economy', name: '한국경제 (거시/경제)' },
    { url: 'https://www.hankyung.com/feed/it', name: '한국경제 (IT/산업)' },
    { url: 'https://www.mk.co.kr/rss/50100032/', name: '매일경제 (기업/경영)' },
    { url: 'https://www.mk.co.kr/rss/30300018/', name: '매일경제 (국제/매크로)' },
  ];

  console.log('경제지 네이티브 RSS 원문 뉴스 대량 수집을 시작합니다...');

  // 뉴스 대량 수집 (큐레이션의 재료)
  for (const feedConfig of feeds) {
    try {
      const feed = await parser.parseURL(feedConfig.url);
      // 각 소스별 최신 상위 25개씩 추출 (총 100여 개 풀 확보)
      const items = feed.items.slice(0, 25).map(item => ({
        title: item.title || '제목 없음',
        link: item.link || '',
        pubDate: item.pubDate || '',
        summary: item.contentSnippet || item.content || '',
        source: feedConfig.name
      }));
      allNews.push(...items);
      console.log(`- [${feedConfig.name}] ${items.length}개 수집 완료`);
    } catch (error: any) {
      console.error(`- [${feedConfig.name}] 수집 실패:`, error.message);
    }
  }

  return allNews;
}
