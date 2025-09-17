import { LLMRequest, LLMResponse, LLMSettings } from '../types';

export interface LLMProvider {
    configure?(settings: LLMSettings): Promise<void> | void;
    generateResponse(request: LLMRequest): Promise<LLMResponse>;
    resetConversation?(): Promise<void> | void;
}
