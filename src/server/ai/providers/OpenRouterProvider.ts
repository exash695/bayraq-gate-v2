import { IAIProvider, AIRequest } from './IAIProvider';

export class OpenRouterProvider implements IAIProvider {
  name = 'openrouter';
  
  // High-performance active Claude & Gemini models served reliably by OpenRouter
  private visionModels = [
    'anthropic/claude-sonnet-4.6',
    'anthropic/claude-sonnet-4.5',
    'anthropic/claude-haiku-4.5',
    'google/gemini-2.5-flash',
    'google/gemini-2.5-pro',
    'openai/gpt-4o'
  ];

  private textModels = [
    'anthropic/claude-sonnet-4.6',
    'anthropic/claude-sonnet-4.5',
    'anthropic/claude-haiku-4.5',
    'google/gemini-2.5-flash',
    'google/gemini-2.5-pro',
    'openai/gpt-4o-mini'
  ];

  async generate(request: AIRequest): Promise<string> {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new Error('OPENROUTER_API_KEY environment variable is missing.');
    }

    const hasImage = Boolean(request.base64Data && request.mimeType);

    const candidateModels = hasImage ? this.visionModels : this.textModels;

    const envModel = process.env.OPENROUTER_MODEL;
    let modelsToTry: string[];

    // Map any retired 3.5/3.7 anthropic model aliases to active claude-sonnet-4.6
    if (envModel) {
      const normalizedEnvModel = (
        envModel.includes('claude-3') ? 'anthropic/claude-sonnet-4.6' : envModel
      );
      modelsToTry = Array.from(new Set([normalizedEnvModel, ...candidateModels]));
    } else {
      modelsToTry = candidateModels;
    }

    let lastError: any = null;

    for (const model of modelsToTry) {
      try {
        console.log(`[OpenRouterProvider] Calling OpenRouter model: ${model} (Vision: ${hasImage})`);

        let promptText = request.prompt;
        if (request.responseFormat === 'json') {
          promptText += '\n\nتنبيه صارم: أجب بصيغة JSON نقية وصالحة فقط بدون أي شروحات إضافية وبدون كتل تعليمات برمجية markdown.';
        }

        const messages: any[] = [];
        if (hasImage) {
          const cleanB64 = request.base64Data!.includes(',')
            ? request.base64Data!.split(',')[1]
            : request.base64Data!;

          messages.push({
            role: 'user',
            content: [
              { type: 'text', text: promptText },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${request.mimeType};base64,${cleanB64}`
                }
              }
            ]
          });
        } else {
          messages.push({
            role: 'user',
            content: promptText
          });
        }

        const requestPayload: any = {
          model,
          messages,
          max_tokens: 8192
        };

        if (request.responseFormat === 'json') {
          requestPayload.response_format = { type: 'json_object' };
        }

        const controller = new AbortController();
        const timeoutMs = 35000;
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://bairaq.app',
            'X-Title': 'Bairaq Gate 6'
          },
          body: JSON.stringify(requestPayload),
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errText = await response.text();
          console.warn(`[OpenRouterProvider] Model ${model} returned status ${response.status}, trying next fallback model...`);
          throw new Error(`OpenRouter (${model}) status ${response.status}: ${errText}`);
        }

        const data: any = await response.json();
        const content = data.choices?.[0]?.message?.content;

        if (content && typeof content === 'string' && content.trim().length > 0) {
          this.name = `openrouter-${model}`;
          return content;
        }

        throw new Error(`Model ${model} returned empty content.`);
      } catch (err: any) {
        lastError = err;
        console.warn(`[OpenRouterProvider] Model ${model} failed:`, err.message || err);
      }
    }

    throw lastError || new Error('All OpenRouter models failed to respond.');
  }
}
