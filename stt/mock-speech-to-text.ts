import { SpeechToTextConfig, SpeechToTextProvider, STTErrorHandler, STTResultHandler } from './speech-to-text-provider';
import { TranscriptionResult } from '../types';

/**
 * Mock speech-to-text provider used for testing or offline development.
 * Consumers can call `emitTranscription` to simulate recognised speech results.
 */
export class MockSpeechToTextProvider implements SpeechToTextProvider {
    private onResult?: STTResultHandler;
    private onError?: STTErrorHandler;
    private active = false;
    private config: SpeechToTextConfig = {};

    async configure(config: SpeechToTextConfig): Promise<void> {
        this.config = { ...this.config, ...config };
    }

    async start(onResult: STTResultHandler, onError?: STTErrorHandler): Promise<void> {
        this.onResult = onResult;
        this.onError = onError;
        this.active = true;
    }

    async stop(): Promise<void> {
        this.active = false;
        this.onResult = undefined;
        this.onError = undefined;
    }

    /**
     * Push a fake transcription result through the pipeline. Useful for tests.
     */
    emitTranscription(text: string, confidence = 1): void {
        if (!this.active || !this.onResult) return;

        const result: TranscriptionResult = {
            text,
            confidence,
            timestamp: new Date().toISOString(),
            raw: { source: 'mock', config: this.config }
        };
        this.onResult(result);
    }

    emitError(error: Error): void {
        if (this.onError) {
            this.onError(error);
        }
    }
}
