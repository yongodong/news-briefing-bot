import 'dotenv/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

async function listModels() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
  try {
    // Note: listModels is not directly on genAI, it's on the client. 
    // Actually in the SDK it's a bit different. Let's try a direct fetch or use the API.
    console.log('API 키를 사용하여 접근 가능한 모델 목록을 확인합니다...');
    
    // SDK에서 모델 리스트를 가져오는 공식적인 방법이 없으므로, 대표적인 모델 3가지로 직접 테스트해봅니다.
    const testModels = ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-pro'];
    
    for (const modelName of testModels) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        await model.generateContent('test');
        console.log(`✅ [${modelName}] 사용 가능`);
      } catch (e: any) {
        console.log(`❌ [${modelName}] 사용 불가: ${e.message}`);
      }
    }
  } catch (error) {
    console.error('모델 목록 확인 중 오류 발생:', error);
  }
}

listModels();
