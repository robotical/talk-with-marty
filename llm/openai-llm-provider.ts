import axios from 'axios';
import { LLMProvider } from './llm-provider';
import { LLMRequest, LLMResponse, LLMSettings } from '../types';

export interface OpenAILLMConfig {
    apiKey?: string;
    apiBaseUrl?: string;
    model?: string;
    temperature?: number;
}

/**
 * Structured placeholder for an OpenAI chat completion integration.
 * The current implementation does not perform network requests; instead it
 * assembles a stub response. Replace the body of `generateResponse` with real
 * API calls when credentials are available.
 */
export class OpenAILLMProvider implements LLMProvider {
    private config: OpenAILLMConfig;
    private lastSettings?: LLMSettings;

    constructor(config: OpenAILLMConfig = {}) {
        this.config = config;
    }

    async configure(settings: LLMSettings): Promise<void> {
        this.config = {
            ...this.config,
            model: this.config.model || 'gpt-4o-mini',
            temperature: this.config.temperature ?? 0.3
        };
        this.lastSettings = settings;
    }

    async generateResponse(request: LLMRequest): Promise<LLMResponse> {
        const apiKey = this.config.apiKey || process.env.OPENAI_API_KEY;
        if (!apiKey) throw new Error('OpenAI API key not provided (set in config or OPENAI_API_KEY)');

        const persona = request.settings.personality?.name || this.lastSettings?.personality?.name || 'Marty';
        const behavior = request.settings.behavior || this.lastSettings?.behavior || '';

        const systemMessage = `${persona}: ${behavior}`.trim();

        const messages = [
            { role: 'system', content: systemMessage },
            { role: 'user', content: request.message }
        ];

        const apiBase = this.config.apiBaseUrl || process.env.OPENAI_API_BASE || 'https://api.openai.com';
        const model = this.config.model || 'gpt-4o-mini';

        try {
            const url = `${apiBase.replace(/\/$/, '')}/v1/chat/completions`;
            const response = await axios.post(url, { model, messages, temperature: this.config.temperature }, {
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = response.data;
            const content = data?.choices?.[0]?.message?.content || '';
            return {
                text: content,
                timestamp: new Date().toISOString(),
                raw: data
            };
        } catch (err: any) {
            const message = err?.response ? `${err.response.status} ${err.response.statusText} - ${JSON.stringify(err.response.data)}` : err?.message || err;
            throw new Error(`OpenAI LLM request failed: ${message}`);
        }
    }

    async resetConversation(): Promise<void> {
        // No internal caching yet, but the method exists for symmetry with real integrations.
    }
}
