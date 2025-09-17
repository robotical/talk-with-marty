import { SpeechToTextProvider } from '../stt';
import { STTResultHandler, STTErrorHandler } from '../stt/speech-to-text-provider';

export interface InteractionConfig {
    startPhrase?: string;
    endPhrase?: string;
}

export interface InteractionController {
    start(): Promise<void>;
    stop(): Promise<void>;
    updateConfig?(config: InteractionConfig): void;
    dispose?(): Promise<void> | void;
}

export type InteractionFactory = (
    provider: SpeechToTextProvider,
    onResult: STTResultHandler,
    onError?: STTErrorHandler
) => InteractionController;
