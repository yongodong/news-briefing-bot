import os
import google.generativeai as genai
from dotenv import load_dotenv

# .env 파일 로드
load_dotenv()

api_key = os.environ.get("GEMINI_API_KEY")
print(f"테스트할 API 키: {api_key[:10]}...")

try:
    genai.configure(api_key=api_key)
    model = genai.GenerativeModel("gemini-1.5-flash")
    response = model.generate_content("Hello, are you working?")
    print("\n✅ 성공! 제미나이 응답:")
    print(response.text)
except Exception as e:
    print(f"\n❌ 실패: {str(e)}")
