export type ConversationMode = 'conversation' | 'qa';

export type InteractionMode = 'push-to-talk' | 'wake-words';

export type ResponseLength = 'short' | 'medium' | 'long';

export interface PersonalitySettings {
    name?: string;
    voice?: string;
}

export interface SafeguardSettings {
    [key: string]: unknown;
}

export interface LLMSettings {
    role?: string;
    knowledgeSources?: string[];
    personality?: PersonalitySettings;
    behavior?: string;
    safeguards?: SafeguardSettings;
    responseLength?: ResponseLength;
}

export interface MartySettings {
    mode: ConversationMode;
    interactionMode: InteractionMode;
    llm: LLMSettings;
}

export interface ConversationTurn {
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
}

export interface TranscriptionResult {
    text: string;
    confidence?: number;
    timestamp: string;
    raw?: unknown;
}

export interface LLMRequest {
    message: string;
    conversationHistory: ConversationTurn[];
    settings: LLMSettings;
}

export interface LLMResponse {
    text: string;
    raw?: unknown;
    timestamp: string;
}

export interface TTSSpeakOptions {
    voice?: string;
    metadata?: Record<string, unknown>;
}

export interface TTSSpeakResult {
    audioBuffer?: ArrayBuffer;
    raw?: unknown;
}

export interface TranscriptEntry {
    id: string;
    sender: 'user' | 'marty';
    text: string;
    timestamp: string;
    metadata?: Record<string, unknown>;
}

export interface ExportedTranscript {
    fileName: string;
    mimeType: string;
    content: string;
}

export type MartyCommEventType =
    | 'listening-started'
    | 'listening-stopped'
    | 'wake-word-activated'
    | 'wake-word-deactivated'
    | 'user-message'
    | 'marty-response'
    | 'error';

export interface MartyCommEventBase<T extends MartyCommEventType, P = unknown> {
    type: T;
    payload?: P;
}

export type MartyCommEvent =
    | MartyCommEventBase<'listening-started'>
    | MartyCommEventBase<'listening-stopped'>
    | MartyCommEventBase<'wake-word-activated'>
    | MartyCommEventBase<'wake-word-deactivated'>
    | MartyCommEventBase<'user-message', ConversationTurn>
    | MartyCommEventBase<'marty-response', ConversationTurn>
    | MartyCommEventBase<'error', Error>;

export type EventListener = (event: MartyCommEvent) => void;
