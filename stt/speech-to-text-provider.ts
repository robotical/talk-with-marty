import { TranscriptionResult } from '../types';

export interface SpeechToTextConfig {
    language?: string;
    model?: string;
    [key: string]: unknown;
}

export type STTResultHandler = (result: TranscriptionResult) => void;
export type STTErrorHandler = (error: Error) => void;

export interface SpeechToTextProvider {
    configure?(config: SpeechToTextConfig): Promise<void> | void;
    start(onResult: STTResultHandler, onError?: STTErrorHandler): Promise<void>;
    stop(): Promise<void>;
    dispose?(): Promise<void> | void;
}
