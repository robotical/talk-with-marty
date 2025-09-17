import { LLMProvider } from './llm-provider';
import { LLMRequest, LLMResponse, LLMSettings } from '../types';
import axios from 'axios';
import { compileSystemMessage } from '../utils/llm-system-message';


export interface SwissAIApertusConfig {
    apiKey?: string;
    model?: string;
    temperature?: number;
    maxTokens?: number;
}

type ChatMessage = {
    role: 'system' | 'user' | 'assistant';
    content: string;
};

const DEFAULT_MODEL = 'swiss-ai/Apertus-70B-Instruct-2509';
const DEFAULT_TEMPERATURE = 0.3;
const DEFAULT_MAX_TOKENS = 512;

/**
 * Hugging Face Inference integration for the Swiss-AI Apertus-70B instruct model.
 */
export class SwissAIApertusLLMProvider implements LLMProvider {
    private config: SwissAIApertusConfig;
    private lastSettings?: LLMSettings;

    constructor(config: SwissAIApertusConfig = {}) {
        this.config = { ...config };
    }

    async configure(settings: LLMSettings): Promise<void> {
        this.lastSettings = settings;
        this.config = {
            ...this.config,
            model: this.config.model || DEFAULT_MODEL,
            temperature: this.config.temperature ?? DEFAULT_TEMPERATURE,
            maxTokens: this.config.maxTokens ?? DEFAULT_MAX_TOKENS
        };
    }

    async generateResponse(request: LLMRequest): Promise<LLMResponse> {
        console.log("SwissAIApertusLLMProvider.generateResponse", request);
        const persona = request.settings.personality?.name || this.lastSettings?.personality?.name || 'Marty';
        const behavior = request.settings.behavior || this.lastSettings?.behavior || '';
        const responseLength = request.settings.responseLength || this.lastSettings?.responseLength || 'short';
        const knowledgeSources = request.settings.knowledgeSources || this.lastSettings?.knowledgeSources || [];
        const role = request.settings.role || 'Marty';
        const safeguards = request.settings.safeguards || this.lastSettings?.safeguards || {};

        const systemMessage = compileSystemMessage(persona, behavior, role, responseLength, knowledgeSources, safeguards);

        const historyMessages = request.conversationHistory?.map<ChatMessage>(turn => ({
            role: turn.role,
            content: turn.content
        })) || [];

        const messages: ChatMessage[] = [];
        if (systemMessage) {
            messages.push({ role: 'system', content: systemMessage });
        }
        messages.push(...historyMessages);
        messages.push({ role: 'user', content: request.message });

        try {

           const response = await query({
                messages,
                temperature: this.config.temperature ?? DEFAULT_TEMPERATURE,
                max_tokens: this.config.maxTokens ?? DEFAULT_MAX_TOKENS,
                model: "swiss-ai/Apertus-70B-Instruct-2509:publicai",
            }, this.resolveApiKey());
            const content = response?.choices?.[0]?.message?.content || '';
            return {
                text: content,
                timestamp: new Date().toISOString(),
                raw: response
            };
        } catch (error: unknown) {
            const err = error as { message?: string } & Record<string, unknown>;
            throw new Error(`Swiss-AI LLM request failed: ${err?.message || String(error)}`);
        }
    }

    async resetConversation(): Promise<void> {
        // No per-conversation state retained at this point.
    }

    private resolveApiKey(): string {
        const apiKey =
            this.config.apiKey ||
            process.env.SWISS_AI_API_KEY ||
            process.env.HUGGINGFACE_API_KEY ||
            process.env.HUGGINGFACEHUB_API_TOKEN ||
            process.env.HF_TOKEN ||
            process.env.HUGGING_FACE_HUB_TOKEN;

        if (!apiKey) {
            throw new Error('Swiss-AI API key not provided (set in config or env: SWISS_AI_API_KEY, HUGGINGFACE_API_KEY, HUGGINGFACEHUB_API_TOKEN, HF_TOKEN, HUGGING_FACE_HUB_TOKEN).');
        }

        return apiKey;
    }
}


async function query(data: any, token?: string) {
    try {
        console.log("query data", data);
        const response = await axios.post(
            "https://router.huggingface.co/v1/chat/completions",
            data,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            }
        );
        return response.data;
    } catch (error: any) {
        // If Axios throws, surface details
        if (error.response) {
            throw new Error(
                `HF API error ${error.response.status}: ${JSON.stringify(
                    error.response.data
                )}`
            );
        }
        throw error;
    }
}