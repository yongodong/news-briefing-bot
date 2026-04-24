import TelegramBot from 'node-telegram-bot-api';
import { AnalyzedBriefing, NewsBriefItem } from './aiAnalyzer';

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const SIGNAL_LABEL: Record<string, string> = {
  '↑': '🟢 <b>진전</b>',
  '↓': '🔴 <b>긴축·둔화</b>',
  '↔': '🟡 <b>관망</b>',
};

function formatItems(items: NewsBriefItem[]): string {
  if (!items || items.length === 0) return '🔹 오늘의 주요 뉴스가 없습니다.';
  return items
    .map((item) => {
      const title = escapeHtml(item.title || '제목 없음');
      const summary = escapeHtml(item.summary || '');
      const interpretation = escapeHtml(item.interpretation || '');
      const signalKey = item.signal || '↔';
      const signal = SIGNAL_LABEL[signalKey] ?? SIGNAL_LABEL['↔'];
      const link = item.link || '#';
      const interpLine = interpretation ? `\n💡 <b>해석:</b> ${interpretation}` : '';
      return `${signal}  <b>${title}</b>\n${summary}${interpLine}\n<a href="${link}">🔗 기사 원문 보기</a>`;
    })
    .join('\n\n━━━━━━━━━━━━━━━\n\n');
}

export async function sendToTelegram(briefing: AnalyzedBriefing) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || token === 'your_telegram_bot_token_here' || !chatId || chatId === 'your_chat_id_here') {
    console.error('텔레그램 토큰 또는 Chat ID가 설정되지 않았습니다.');
    return;
  }

  const bot = new TelegramBot(token, { polling: false });

  try {
    console.log('텔레그램으로 브리핑 전송 중...');

    // 1) 오늘의 흐름 (headline_flow 내러티브 + flow_chain 한 줄 요약) — 단독 메시지로 최상단에
    const chainLine = briefing.flow_chain
      ? `\n\n━ <b>한 줄 요약:</b> ${escapeHtml(briefing.flow_chain)}`
      : '';
    const headlineMsg =
      `📊 <b>오늘의 흐름</b> (${escapeHtml(briefing.date)})\n\n` +
      `${escapeHtml(briefing.headline_flow)}` +
      chainLine;
    await bot.sendMessage(chatId, headlineMsg, { parse_mode: 'HTML' });
    await new Promise((r) => setTimeout(r, 1000));

    // 2) A. 디지털자산·토큰화
    await bot.sendMessage(
      chatId,
      `🏢 <b>A. 디지털자산·토큰화</b> — STO·RWA·규제·거래소\n\n${formatItems(briefing.A_core_business)}`,
      { parse_mode: 'HTML' }
    );
    await new Promise((r) => setTimeout(r, 1000));

    // 3) B. 거시 흐름
    await bot.sendMessage(
      chatId,
      `🌊 <b>B. 거시 흐름</b> — 금리·물가·통화·환율\n\n${formatItems(briefing.B_macro_flow)}`,
      { parse_mode: 'HTML' }
    );
    await new Promise((r) => setTimeout(r, 1000));

    // 4) C. 자금 이동
    await bot.sendMessage(
      chatId,
      `💰 <b>C. 자금 이동</b> — 원자재·안전자산·심리\n\n${formatItems(briefing.C_capital_flow)}`,
      { parse_mode: 'HTML' }
    );

    console.log('모든 메시지 텔레그램 전송 완료!');
  } catch (error) {
    console.error('텔레그램 전송 중 오류 발생:', error);
  }
}
