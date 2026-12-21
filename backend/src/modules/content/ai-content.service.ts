import { AiGatewayService } from '../../services/ai-gateway.service.js';

export interface AiGenerationResult {
  success: boolean;
  type: string;
  generatedText: string;
  metadata?: Record<string, any>;
}

export interface SocialCopyResult {
  caption: string;
  characterCount: number;
  tone: string;
  platform: string;
  suggestedHashtags: string[];
}

export class AiContentService {
  /**
   * Verifies if any valid AI provider is configured in environment variables.
   */
  static isConfigured(): boolean {
    return AiGatewayService.isConfigured();
  }

  static getProviderName(): string | null {
    const name = AiGatewayService.getProviderName();
    return name === 'None' ? null : name;
  }

  /**
   * Generates a structured SEO Content Brief.
   */
  static async generateBrief(topic: string, targetKeyword?: string): Promise<AiGenerationResult> {
    this.assertConfigured();
    return this.callProvider('BRIEF', topic, targetKeyword);
  }

  /**
   * Generates an SEO Blog/Article Outline.
   */
  static async generateOutline(title: string, targetKeyword?: string): Promise<AiGenerationResult> {
    this.assertConfigured();
    return this.callProvider('OUTLINE', title, targetKeyword);
  }

  /**
   * Generates high-CTR, SEO-optimized title suggestions.
   */
  static async generateTitleSuggestions(topic: string, targetKeyword?: string): Promise<AiGenerationResult> {
    this.assertConfigured();
    return this.callProvider('TITLE_SUGGESTIONS', topic, targetKeyword);
  }

  /**
   * Generates an SEO meta description (<160 chars).
   */
  static async generateMetaDescription(title: string, targetKeyword?: string): Promise<AiGenerationResult> {
    this.assertConfigured();
    return this.callProvider('META_DESCRIPTION', title, targetKeyword);
  }

  /**
   * Generates content improvement recommendations.
   */
  static async generateImprovements(contentBody: string, targetKeyword?: string): Promise<AiGenerationResult> {
    this.assertConfigured();
    return this.callProvider('IMPROVEMENTS', contentBody, targetKeyword);
  }

  /**
   * Generates custom drafts for the AI Assistant interface.
   */
  static async generateCustom(prompt?: string, type?: string, topic?: string): Promise<{
    output: string;
    isDraft: boolean;
    requiresReview: boolean;
    model: string;
    disclaimer: string;
  }> {
    if (!this.isConfigured()) {
      return this.fallbackCustomDraft(prompt, type, topic);
    }

    try {
      let promptText = '';
      if (type === 'META_TITLE_DESC') {
        promptText = `You are an expert enterprise SEO copywriter. Generate a JSON response with 'title' (max 60 chars) and 'metaDescription' (max 155 chars) for the topic: "${topic || prompt}". Respond with strictly valid JSON format: {"title": "...", "metaDescription": "..."}.`;
      } else if (type === 'SOCIAL_CAPTION') {
        promptText = `You are a high-engagement B2B and SaaS social media strategist. Write a compelling social caption with an attention-grabbing hook, 2-3 value points, a call to action, and 3 relevant hashtags for the topic: "${topic || prompt}".`;
      } else {
        promptText = `You are a digital growth architect. Create an in-depth, actionable strategic outline for the topic: "${topic || prompt}". Include Executive Summary, Key Bottlenecks, Strategic Blueprint, Benchmarks, and Next Actions.`;
      }

      const res = await this.callProvider(type || 'CUSTOM_DRAFT', promptText);
      return {
        output: res.generatedText,
        isDraft: true,
        requiresReview: true,
        model: res.metadata?.model || 'gemini-3.5-flash-lite',
        disclaimer: 'AI outputs are draft recommendations and must be verified by a team member before publishing.',
      };
    } catch {
      return this.fallbackCustomDraft(prompt, type, topic);
    }
  }

  /**
   * Generates platform-tailored social copy with hashtag recommendations.
   */
  static async generateSocialCopy(
    topic: string,
    platform: string = 'TWITTER',
    tone: string = 'professional',
    keywords: string[] = []
  ): Promise<SocialCopyResult> {
    const platformName = (platform || 'TWITTER').toUpperCase();
    const cleanKeywords = (keywords || []).map((k) => `#${k.replace(/[\s#]+/g, '')}`);
    const hashtagStr = cleanKeywords.length > 0 ? cleanKeywords.join(' ') : '#Growth #Marketing';

    if (!this.isConfigured()) {
      return this.fallbackSocialCopy(topic, platformName, tone, cleanKeywords, hashtagStr);
    }

    try {
      let prompt = '';
      if (platformName === 'TWITTER') {
        prompt = `Write a viral Twitter/X post about "${topic}" in a ${tone} tone. Keep the total length strictly under 260 characters including relevant hashtags. Include these hashtags if relevant: ${hashtagStr}. Output ONLY the tweet text.`;
      } else if (platformName === 'LINKEDIN') {
        prompt = `Write a high-performing LinkedIn thought-leadership post about "${topic}" in a ${tone} tone. Use short paragraphs, a compelling hook, 3 bullet points with insights, an engaging closing question, and relevant hashtags: ${hashtagStr}.`;
      } else if (platformName === 'INSTAGRAM') {
        prompt = `Write an engaging Instagram caption about "${topic}" in a ${tone} tone with clean line breaks, emojis, a call to save/share, and these hashtags at the end: ${hashtagStr}.`;
      } else {
        prompt = `Write a compelling social media post about "${topic}" for ${platformName} in a ${tone} tone. Include relevant hashtags: ${hashtagStr}.`;
      }

      const res = await this.callProvider('SOCIAL_COPY', prompt);
      let caption = res.generatedText.trim();
      if (platformName === 'TWITTER' && caption.length > 280) {
        caption = caption.substring(0, 277) + '...';
      }

      return {
        caption,
        characterCount: caption.length,
        tone,
        platform: platformName,
        suggestedHashtags: cleanKeywords.length > 0 ? cleanKeywords : ['#Growth', '#Marketing'],
      };
    } catch {
      return this.fallbackSocialCopy(topic, platformName, tone, cleanKeywords, hashtagStr);
    }
  }

  private static fallbackCustomDraft(prompt?: string, type?: string, topic?: string) {
    let generatedText = '';
    if (type === 'META_TITLE_DESC') {
      generatedText = JSON.stringify(
        {
          title: `${topic || 'Enterprise Cloud'} Platform | High-Performance Solutions`,
          metaDescription: `Discover how our platform accelerates ${topic || 'digital operations'} with enterprise reliability, automated governance, and 99.99% uptime.`,
        },
        null,
        2
      );
    } else if (type === 'SOCIAL_CAPTION') {
      generatedText = `🚀 Accelerating digital growth with evidence-based intelligence! See how modern engineering teams solve ${topic || 'infrastructure scaling'}. #GrowthOps #DevOps #Enterprise`;
    } else {
      generatedText = `# Strategic Content Outline: ${topic || 'Modern Cloud Architecture'}\n\n1. Executive Summary & Market Shifts\n2. Key Architectural Bottlenecks\n3. Evidence-Backed Solutions\n4. Quantitative ROI Benchmark\n5. Conclusion & Action Checklist`;
    }

    return {
      output: generatedText,
      isDraft: true,
      requiresReview: true,
      model: 'growthpilot-assistant-fallback',
      disclaimer: 'AI outputs are draft recommendations and must be verified by a team member before publishing.',
    };
  }

  private static fallbackSocialCopy(
    topic: string,
    platformName: string,
    tone: string,
    keywords: string[],
    hashtagList: string
  ): SocialCopyResult {
    let suggestedCaption = '';
    if (platformName === 'TWITTER') {
      suggestedCaption = `🚀 ${topic}\n\nHere are the top key insights you need to know today to scale your marketing pipeline.\n\n${hashtagList}`;
      if (suggestedCaption.length > 280) {
        suggestedCaption = suggestedCaption.substring(0, 277) + '...';
      }
    } else if (platformName === 'LINKEDIN') {
      suggestedCaption = `💡 ${topic}\n\nIn modern growth operations, alignment and speed are the true differentiators.\n\nKey takeaways:\n• Prioritize high-signal metrics over vanity numbers\n• Build feedback loops that shorten cycle time\n• Automate repetitive workflows to free up strategic focus\n\nWhat are you focusing on this week?\n\n${hashtagList}`;
    } else if (platformName === 'INSTAGRAM') {
      suggestedCaption = `✨ ${topic}\n\nSwipe through for our actionable step-by-step framework 👉\n\nSave this post for later and tag someone building in this space!\n\n.\n.\n.\n${hashtagList}`;
    } else {
      suggestedCaption = `${topic} — Strategic marketing overview and updates.\n\n${hashtagList}`;
    }

    return {
      caption: suggestedCaption,
      characterCount: suggestedCaption.length,
      tone,
      platform: platformName,
      suggestedHashtags: keywords.length > 0 ? keywords : ['#Growth', '#Marketing'],
    };
  }

  private static assertConfigured(): void {
    if (!this.isConfigured()) {
      const err: any = new Error(
        'AI content generation service is not configured. Please supply a valid GROQ_API_KEY, GEMINI_API_KEY, or OPENAI_API_KEY in the environment settings.'
      );
      err.code = 'AI_NOT_CONFIGURED';
      err.statusCode = 422;
      throw err;
    }
  }

  private static sanitizeError(err: any): Error {
    const rawMessage = err?.message || String(err);
    const groqKey = process.env.GROQ_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;
    const openaiKey = process.env.OPENAI_API_KEY;

    let sanitized = rawMessage;
    if (groqKey && groqKey.trim()) {
      sanitized = sanitized.split(groqKey).join('[REDACTED_KEY]');
    }
    if (geminiKey && geminiKey.trim()) {
      sanitized = sanitized.split(geminiKey).join('[REDACTED_KEY]');
    }
    if (openaiKey && openaiKey.trim()) {
      sanitized = sanitized.split(openaiKey).join('[REDACTED_KEY]');
    }
    sanitized = sanitized.replace(/key=[a-zA-Z0-9_\-]+/gi, 'key=[REDACTED]');
    sanitized = sanitized.replace(/Bearer\s+[a-zA-Z0-9_\-\.]+/gi, 'Bearer [REDACTED]');

    const safeError = new Error(sanitized);
    (safeError as any).code = err?.code || 'AI_PROVIDER_ERROR';
    (safeError as any).statusCode = err?.statusCode || 500;
    return safeError;
  }

  private static async fetchWithTimeoutAndRetry(
    endpoint: string,
    options: RequestInit,
    timeoutMs = 15000,
    maxRetries = 2
  ): Promise<Response> {
    let attempt = 0;

    while (attempt <= maxRetries) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(endpoint, {
          ...options,
          signal: controller.signal,
        });

        clearTimeout(timer);

        if ((response.status === 429 || response.status === 503) && attempt < maxRetries) {
          attempt++;
          const delay = Math.pow(2, attempt - 1) * 1000;
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }

        return response;
      } catch (err: any) {
        clearTimeout(timer);
        if (err.name === 'AbortError') {
          throw new Error(`AI provider request timed out after ${timeoutMs / 1000} seconds`);
        }
        if (attempt < maxRetries) {
          attempt++;
          const delay = Math.pow(2, attempt - 1) * 1000;
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }
        throw err;
      }
    }

    throw new Error('AI provider request failed after maximum retries');
  }

  private static buildActionPrompt(action: string, context: string, keyword?: string): string {
    switch (action) {
      case 'BRIEF':
        return `You are a premier Enterprise SEO Content Strategist. Generate a comprehensive, high-ranking SEO Content Brief for:
Topic: "${context}"
Primary Keyword: "${keyword || 'Not Specified'}"

Include these structured sections in GitHub-flavored Markdown:
1. Executive Summary & Search Intent (Informational / Commercial / Navigational)
2. Target Audience & Persona Pain Points
3. Recommended Title & Meta Angle
4. Comprehensive Heading Architecture (H2s and H3s)
5. Secondary Keyword Clusters & Semantic Entities
6. Unique Competitive Angle (How to outperform existing top-ranking SERPs)
7. Key Content Formats to Include (e.g. diagrams, comparison tables, code snippets, benchmarks)`;

      case 'OUTLINE':
        return `You are an SEO Content Architect. Create a detailed, publishable article outline for:
Title/Topic: "${context}"
Target Keyword: "${keyword || 'Not Specified'}"

Provide a clean Markdown outline with:
- H2 and H3 headings
- Key discussion points and data to cite under each section
- Internal linking recommendations
- Estimated word count per section`;

      case 'TITLE_SUGGESTIONS':
        return `Generate 5 high-CTR, SEO-optimized title variants for:
Topic: "${context}"
Target Keyword: "${keyword || 'Not Specified'}"

Include:
1. How-To / Step-by-Step Title
2. Data/Benchmark Driven Title
3. Direct & Authoritative Guide Title
4. High-CTR Question / Provocative Title
5. Year / Comprehensive Framework Title

Keep each title strictly under 60 characters for optimal search snippet display.`;

      case 'META_DESCRIPTION':
        return `Write an engaging, high-CTR SEO meta description for:
Title/Topic: "${context}"
Primary Keyword: "${keyword || 'Not Specified'}"

Rules:
- Length: Strictly between 140 and 155 characters
- Include the target keyword naturally near the beginning
- Include a compelling action verb / hook (e.g. "Discover", "Learn", "Scale")
- Return ONLY the meta description text with no quotes or preamble.`;

      case 'IMPROVEMENTS':
        return `You are a Senior Content Editor and Search Specialist. Analyze and provide concrete improvement recommendations for this content:
Context/Content: "${context.slice(0, 2000)}"
Target Keyword: "${keyword || 'Not Specified'}"

Provide 4 actionable areas:
1. Search Intent & Keyword Coverage Optimization
2. Readability, Formatting & Skimmability
3. Authority & Evidence / Statistical Reinforcement
4. Conversion & Call-to-Action Enhancements`;

      default:
        return `Action: ${action}\nContext: ${context}\nTarget Keyword: ${keyword || 'None'}`;
    }
  }

  private static async callProvider(
    action: string,
    promptContext: string,
    keyword?: string
  ): Promise<AiGenerationResult> {
    try {
      this.assertConfigured();
      const prompt = this.buildActionPrompt(action, promptContext, keyword);
      const result = await AiGatewayService.generateText({
        prompt,
        temperature: 0.7,
        maxTokens: 2048,
      });

      return {
        success: true,
        type: action,
        generatedText: result.text,
        metadata: { provider: result.provider, model: result.model },
      };
    } catch (err: any) {
      throw this.sanitizeError(err);
    }
  }
}
