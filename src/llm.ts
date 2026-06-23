import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';

let _ai: GoogleGenAI | null = null;

export function getGenAIClient(): GoogleGenAI {
  if (!_ai) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("ERROR: GEMINI_API_KEY is not set in .env.");
      process.exit(1);
    }
    _ai = new GoogleGenAI({ apiKey });
  }
  return _ai;
}

export async function askGemini(systemPrompt: string, userPrompt: string, model: string = 'gemini-2.5-flash'): Promise<string> {
  // MOCK LLM TOGGLE FOR TESTING ROUTING WITHOUT SPENDING API CREDITS
  if (process.env.MOCK_LLM === 'true') {
    console.log(`[MOCK LLM] Bypassing ${model} call...`);
    if (userPrompt.includes('RAW EMAILS JSON:')) {
      return `[
  {
    "id": "mock123",
    "title": "Mock Product Manager",
    "company": "Mock Bank",
    "sector": "financial services",
    "company_size": null,
    "location": "Toronto, ON",
    "remote": false,
    "comp": null,
    "req_id": null,
    "url": "https://example.com/job",
    "sources": ["Indeed"],
    "jd_text": "Mock JD Text",
    "jd_core": "Responsible for managing AI mock products."
  }
]`;
    } else {
      return `# Mock Triage Report

1. **Mock Product Manager at Mock Bank**
   - **Score**: 85
   - **Action**: apply
   - **Reason**: Strong overlap with AI product background and financial services.
`;
    }
  }

  const ai = getGenAIClient();
  let retries = 3;
  while (retries > 0) {
    try {
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Timeout: Gemini API took longer than 90s')), 90000)
      );
      
      const apiPromise = ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.2
        }
      });

      const response = await Promise.race([apiPromise, timeoutPromise]) as any;
      return response.text || "";
    } catch (error: any) {
      retries--;
      if (retries === 0) throw error;
      console.warn(`[WARN] LLM call failed (${error.message}). Retrying in 10 seconds... (${retries} attempts left)`);
      await new Promise(r => setTimeout(r, 10000));
    }
  }
  return "";
}
