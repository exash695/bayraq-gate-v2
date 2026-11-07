import { GoogleGenAI } from '@google/genai';
import { IAIProvider, AIRequest } from './IAIProvider';

export class GeminiProvider implements IAIProvider {
  name = 'gemini-2.5-flash';
  private fallbackModels = [
    'gemini-2.5-flash',
    'gemini-2.5-pro',
    'gemini-2.0-flash',
    'gemini-1.5-flash'
  ];
  private client: GoogleGenAI | null = null;

  constructor() {}

  private getClient() {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY environment variable is missing.');
    }
    if (!this.client) {
      this.client = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
    return this.client;
  }

  async generate(request: AIRequest): Promise<string> {
    const client = this.getClient();
    const contents: any[] = [];
    if (request.base64Data && request.mimeType) {
      const cleanB64 = request.base64Data.includes(',')
        ? request.base64Data.split(',')[1]
        : request.base64Data;
      contents.push({
        inlineData: {
          data: cleanB64,
          mimeType: request.mimeType
        }
      });
    }
    contents.push(request.prompt);

    const config: any = {};
    if (request.responseFormat === 'json') {
       config.responseMimeType = 'application/json';
    }

    const modelsToTry = Array.from(new Set([this.name, ...this.fallbackModels]));
    let lastError: any = null;
    const MAX_CYCLES = 2;

    for (let cycle = 0; cycle < MAX_CYCLES; cycle++) {
      for (let i = 0; i < modelsToTry.length; i++) {
        const model = modelsToTry[i];
        try {
          if (cycle > 0 || i > 0) {
            console.log(`[GeminiProvider] Attempting model: ${model} (Pass ${cycle + 1}/${MAX_CYCLES}, Model ${i + 1}/${modelsToTry.length})`);
          }

          const result = await client.models.generateContent({
            model: model,
            contents,
            config
          });
          
          this.name = model;
          if (result?.text && result.text.trim().length > 0) {
            return result.text;
          }

          // Fallback call without JSON responseMimeType config if output was empty
          const rawResult = await client.models.generateContent({
            model: model,
            contents
          });
          if (rawResult?.text && rawResult.text.trim().length > 0) {
            return rawResult.text;
          }
        } catch(err: any) {
          lastError = err;
          console.warn(`[GeminiProvider] Model ${model} failed, switching to next fallback model:`, err.message || err);
          continue;
        }
      }
    }
    
    throw lastError || new Error("فشلت كافة نماذج Gemini في إرجاع استجابة صالحة.");
  }
}
