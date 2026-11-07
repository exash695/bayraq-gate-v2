import { CacheManager } from './CacheManager';
import { AnalyticsManager } from './AnalyticsManager';
import { IAIProvider } from './providers/IAIProvider';
import { GeminiProvider } from './providers/GeminiProvider';
import { OpenRouterProvider } from './providers/OpenRouterProvider';
import { PreProcessingEngine } from './PreProcessingEngine';
import { JsonParser } from './utils/JsonParser';

export class DecisionEngine {
  private primaryProvider: IAIProvider;
  private secondaryProvider: IAIProvider | null = null;

  constructor() {
    const hasOpenRouter = !!process.env.OPENROUTER_API_KEY;
    const hasGemini = !!process.env.GEMINI_API_KEY;

    // Prioritize OpenRouter as primary provider when available
    if (hasOpenRouter) {
      console.log('[DecisionEngine] Setting OpenRouter as PRIMARY provider for all AI workloads (vision + text)');
      this.primaryProvider = new OpenRouterProvider();
      if (hasGemini) {
        this.secondaryProvider = new GeminiProvider();
      }
    } else {
      console.log('[DecisionEngine] Setting Gemini as PRIMARY provider');
      this.primaryProvider = new GeminiProvider();
    }
  }

  async process(request: {
    prompt: string;
    base64Data?: string;
    mimeType?: string;
    responseFormat?: 'json' | 'text';
    endpointName: string;
    extractedText?: string;
    targetModelFamily?: 'claude' | 'standard';
  }): Promise<any> {
    const startTime = Date.now();
    
    // 1. Pre-Processing & Hashing
    let preProcessedStats = {};
    if (request.extractedText) {
      preProcessedStats = PreProcessingEngine.analyzeText(request.extractedText);
    }
    
    const contentToHash = (request.base64Data || "") + request.prompt + (request.extractedText || "");
    const hash = CacheManager.generateHash(contentToHash);

    // 2. Check Cache
    const cachedResult = await CacheManager.getCachedResult(hash);
    if (cachedResult) {
      await AnalyticsManager.logUsage({
        endpoint: request.endpointName,
        model: this.primaryProvider.name,
        isCacheHit: true,
        processingTimeMs: Date.now() - startTime,
        metadata: { ...preProcessedStats, hash }
      });
      console.log(`[DecisionEngine] Cache HIT for hash ${hash.substring(0, 8)}`);
      return cachedResult;
    }

    // 3. AI Service Call with Automatic Fallback
    let activeProvider: IAIProvider = this.primaryProvider;
    let fallbackProvider: IAIProvider | null = this.secondaryProvider;
    let resultText = "";
    
    console.log(`[DecisionEngine] Calling primary provider: ${activeProvider.name}...`);
    try {
      resultText = await activeProvider.generate(request);
    } catch(err: any) {
      const errMsg = err.message || String(err);
      console.warn(`[DecisionEngine] Primary provider (${activeProvider.name}) failed: ${errMsg}`);
      
      if (fallbackProvider) {
        console.log(`[DecisionEngine] Falling back to secondary provider: ${fallbackProvider.name}`);
        activeProvider = fallbackProvider;
        try {
          resultText = await activeProvider.generate(request);
        } catch(secErr: any) {
          console.error(`[DecisionEngine] All providers failed: ${secErr.message}`);
          throw secErr;
        }
      } else {
        throw err;
      }
    }
    
    // Parse if JSON
    let finalResult: any = resultText;
    if (request.responseFormat === 'json') {
      try {
        finalResult = JsonParser.extractJsonFromContent(resultText);
        if (!finalResult || (typeof finalResult === 'object' && Object.keys(finalResult).length === 0) || finalResult.unparsed) {
          throw new Error("استجابة الذكاء الاصطناعي فارغة أو غير متوافقة مع مصفوفة JSON.");
        }
      } catch(e: any) {
        console.warn(`[DecisionEngine] Failed to parse JSON: ${e.message}`);
        throw new Error(`فشل تحليل استجابة الذكاء الاصطناعي كـ JSON صالح: ${e.message}`);
      }
    }

    // 4. Save to Cache
    await CacheManager.saveToCache(hash, finalResult, {
      model: activeProvider.name,
      endpoint: request.endpointName,
      ...preProcessedStats
    });

    // 5. Log Analytics
    await AnalyticsManager.logUsage({
      endpoint: request.endpointName,
      model: activeProvider.name,
      isCacheHit: false,
      processingTimeMs: Date.now() - startTime,
      metadata: { ...preProcessedStats, hash }
    });

    return finalResult;
  }
}

export const decisionEngine = new DecisionEngine();
