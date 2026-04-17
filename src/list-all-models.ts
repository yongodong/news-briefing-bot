import 'dotenv/config';

async function listAllModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('API 키가 없습니다.');
    return;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

  try {
    console.log('현재 API 키로 접근 가능한 모든 모델을 조회합니다...');
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error('조회 실패:', response.status, await response.text());
      return;
    }

    const data = await response.json();
    console.log('\n--- 사용 가능한 모델 목록 ---');
    if (data.models && data.models.length > 0) {
      data.models.forEach((model: any) => {
        // 이름과 지원하는 메서드 출력
        console.log(`- ${model.name}`);
        console.log(`  (지원 메서드: ${model.supportedGenerationMethods.join(', ')})`);
      });
    } else {
      console.log('접근 가능한 모델이 없습니다.');
    }
    console.log('-----------------------------');
  } catch (error) {
    console.error('오류 발생:', error);
  }
}

listAllModels();
