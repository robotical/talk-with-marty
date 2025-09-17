import { TextToSpeechProvider, TextToSpeechConfig } from './tts-provider';
import { TTSSpeakOptions, TTSSpeakResult } from '../types';

export class MockTextToSpeechProvider implements TextToSpeechProvider {
    private config: TextToSpeechConfig = {};

    async configure(config: TextToSpeechConfig): Promise<void> {
        this.config = { ...this.config, ...config };
    }

    async speak(text: string, options?: TTSSpeakOptions): Promise<TTSSpeakResult> {
        return {
            audioBuffer: undefined,
            raw: {
                provider: 'mock-tts',
                text,
                config: this.config,
                options
            }
        };
    }
}
