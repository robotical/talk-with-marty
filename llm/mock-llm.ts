import { LLMProvider } from './llm-provider';
import { LLMRequest, LLMResponse } from '../types';

/**
 * Mock LLM provider that echoes the input within the configured persona.
 * Useful for local development where external APIs are unavailable.
 */
export class MockLLMProvider implements LLMProvider {
    async generateResponse(request: LLMRequest): Promise<LLMResponse> {
        const { message, settings } = request;
        const persona = settings.personality?.name || 'Marty';
        const responseText = `${persona} (mock): I heard you say "${message}".`;

        return {
            text: responseText,
            timestamp: new Date().toISOString(),
            raw: {
                provider: 'mock-llm',
                request
            }
        };
    }
}
