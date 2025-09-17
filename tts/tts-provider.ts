import { TTSSpeakOptions, TTSSpeakResult } from '../types';

export interface TextToSpeechConfig {
    voiceId?: string;
    stability?: number;
    similarityBoost?: number;
    [key: string]: unknown;
}

export interface TextToSpeechProvider {
    configure?(config: TextToSpeechConfig): Promise<void> | void;
    speak(text: string, options?: TTSSpeakOptions): Promise<TTSSpeakResult>;
    stop?(): Promise<void>;
    dispose?(): Promise<void>;
}
