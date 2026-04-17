import TelegramBot from 'node-telegram-bot-api';

export async function sendToTelegram(messages: { platformBusiness: string; macroRisk: string; digitalLaw: string; goldSilver: string }) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || token === 'your_telegram_bot_token_here' || !chatId || chatId === 'your_chat_id_here') {
    console.error('텔레그램 토큰 또는 Chat ID가 설정되지 않았습니다.');
    return;
  }

  const bot = new TelegramBot(token, { polling: false });

  const formatMessage = (title: string, content: string) => `📢 [${title} 브리핑]\n\n${content}`;

  try {
    console.log('텔레그램으로 브리핑 전송 중...');
    
    // 순차적으로 메세지를 보냅니다. (너무 빠르게 보내면 API 에러가 날 수 있음)
    await bot.sendMessage(chatId, formatMessage('신사업 및 플랫폼 확장', messages.platformBusiness), { parse_mode: 'HTML' });
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await bot.sendMessage(chatId, formatMessage('거시경제 및 리스크 관리', messages.macroRisk), { parse_mode: 'HTML' });
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await bot.sendMessage(chatId, formatMessage('디지털 자산 및 규제 동향', messages.digitalLaw), { parse_mode: 'HTML' });
    await new Promise(resolve => setTimeout(resolve, 1000));

    await bot.sendMessage(chatId, formatMessage('금/은 및 거시경제 동향', messages.goldSilver), { parse_mode: 'HTML' });
    
    console.log('모든 메시지 텔레그램 전송 완료!');
  } catch (error) {
    console.error('텔레그램 전송 중 오류 발생:', error);
  }
}
