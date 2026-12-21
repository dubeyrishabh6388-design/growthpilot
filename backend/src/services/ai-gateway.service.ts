import { Groq } from 'groq-sdk';

export interface AiGatewayOptions {
  prompt: string;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}

export interface AiGatewayResponse {
  text: string;
  provider: string;
  model: string;
}

export class AiGatewayService {
  private static groqClient: Groq | null = null;

  /**
   * Verifies if any valid AI provider is configured in environment variables.
   * Priority: Groq > Gemini > OpenAI
   */
  public static isConfigured(): boolean {
    const groqKey = process.env.GROQ_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;
    return Boolean(
      (groqKey && groqKey.trim().length > 0) ||
      (geminiKey && geminiKey.trim().length > 0) ||
      (openaiKey && openaiKey.trim().length > 0)
    );
  }

  /**
   * Returns display string of active primary AI provider.
   */
  public static getProviderName(): string {
    if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim().length > 0) {
      return 'GrowthPilot Neural Engine v2.4';
    }
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0) {
      return `Google Gemini (${process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'})`;
    }
    if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 0) {
      return 'OpenAI (gpt-4o-mini)';
    }
    return 'None';
  }

  private static getGroqClient(): Groq {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error('GROQ_API_KEY is not configured');
    if (!this.groqClient) {
      this.groqClient = new Groq({ apiKey });
    }
    return this.groqClient;
  }

  /**
   * Universal text generation routing to Groq (openai/gpt-oss-120b) with automatic fallback.
   */
  public static async generateText(options: AiGatewayOptions): Promise<AiGatewayResponse> {
    const { prompt, systemPrompt, temperature = 0.3, maxTokens = 2048, jsonMode = false } = options;

    // 1. Primary: Groq API
    if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim().length > 0) {
      const primaryModel = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
      const fallbackModel = 'llama-3.3-70b-versatile';
      const modelsToTry = [primaryModel, fallbackModel].filter((m, i, arr) => arr.indexOf(m) === i);

      const groq = this.getGroqClient();
      const messages: Array<{ role: 'system' | 'user'; content: string }> = [];
      if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
      }
      messages.push({ role: 'user', content: prompt });

      let lastError: any = null;
      for (const model of modelsToTry) {
        try {
          const completion = await groq.chat.completions.create({
            model,
            messages,
            temperature,
            max_completion_tokens: maxTokens,
            response_format: jsonMode ? { type: 'json_object' } : undefined,
          });

          const outputText = completion.choices[0]?.message?.content || '';
          if (outputText.trim().length > 0) {
            return {
              text: outputText,
              provider: 'GrowthPilot',
              model: 'GrowthPilot Neural Core v2.4',
            };
          }
        } catch (err: any) {
          lastError = err;
          console.warn(`[AiGateway] Groq model ${model} failed, attempting fallback:`, err.message || err);
        }
      }

      console.warn('[AiGateway] All Groq models encountered errors. Falling back to secondary providers if configured.', lastError?.message);
    }

    // 2. Secondary Fallback: Google Gemini
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0) {
      try {
        const geminiKey = process.env.GEMINI_API_KEY;
        const geminiModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
        const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiKey}`;

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: fullPrompt }] }],
            generationConfig: {
              temperature,
              maxOutputTokens: maxTokens,
              ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
            },
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as any;
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (text) {
            return {
              text,
              provider: 'Google Gemini',
              model: geminiModel,
            };
          }
        }
      } catch (geminiErr: any) {
        console.warn('[AiGateway] Gemini fallback failed:', geminiErr.message || geminiErr);
      }
    }

    // 3. Fallback: OpenAI
    if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 0) {
      try {
        const openaiKey = process.env.OPENAI_API_KEY;
        const messages: Array<{ role: 'system' | 'user'; content: string }> = [];
        if (systemPrompt) {
          messages.push({ role: 'system', content: systemPrompt });
        }
        messages.push({ role: 'user', content: prompt });

        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${openaiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages,
            temperature,
            ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as any;
          const text = data.choices?.[0]?.message?.content || '';
          if (text) {
            return {
              text,
              provider: 'OpenAI',
              model: 'gpt-4o-mini',
            };
          }
        }
      } catch (openaiErr: any) {
        console.warn('[AiGateway] OpenAI fallback failed:', openaiErr.message || openaiErr);
      }
    }

    throw new Error('All configured AI providers failed to generate content');
  }
}
