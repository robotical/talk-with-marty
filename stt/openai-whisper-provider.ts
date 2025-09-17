import axios from 'axios';
import FormData from 'form-data';
import { SpeechToTextConfig, SpeechToTextProvider, STTErrorHandler, STTResultHandler } from './speech-to-text-provider';
import { TranscriptionResult } from '../types';

export interface OpenAIWhisperConfig extends SpeechToTextConfig {
    apiKey?: string;
    apiBaseUrl?: string;
    model?: string;
    temperature?: number;
}

/**
 * Placeholder implementation for OpenAI Whisper streaming transcription.
 * The class is structured for real API integration but currently only stubs
 * the transcription behaviour so it can participate in the pipeline without
 * performing network requests.
 */
export class OpenAIWhisperProvider implements SpeechToTextProvider {
    private onResult?: STTResultHandler;
    private onError?: STTErrorHandler;
    private active = false;
    private config: OpenAIWhisperConfig;

    constructor(config: OpenAIWhisperConfig = {}) {
        this.config = config;
    }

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
     * Call this with recorded audio buffers (e.g., PCM Float32Array) to trigger
     * an actual transcription request once the real API integration is wired in.
     * The current stub simply generates a placeholder transcript.
     */
    async transcribeBuffer(audioBuffer: ArrayBuffer): Promise<void> {
        if (!this.active || !this.onResult) {
            throw new Error('OpenAIWhisperProvider not started. Call start() before pushing audio.');
        }

        const apiKey = this.config.apiKey || process.env.OPENAI_API_KEY;
        if (!apiKey) {
            // fallback to stub if no key
            const fakeTranscript = `Stub transcription (${audioBuffer.byteLength} bytes)`;
            const result: TranscriptionResult = {
                text: fakeTranscript,
                timestamp: new Date().toISOString(),
                raw: {
                    provider: 'openai-whisper',
                    bytes: audioBuffer.byteLength,
                    config: this.config
                }
            };
            this.onResult(result);
            return;
        }

        try {
            // Prepare form-data for file upload
            const form = new FormData();
            const buffer = Buffer.from(audioBuffer);
            form.append('file', buffer, { filename: 'audio.wav' });
            form.append('model', this.config.model || 'whisper-1');

            const apiBase = this.config.apiBaseUrl || process.env.OPENAI_API_BASE || 'https://api.openai.com';
            const url = `${apiBase.replace(/\/$/, '')}/v1/audio/transcriptions`;

            const response = await axios.post(url, form, {
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    ...form.getHeaders()
                },
                maxBodyLength: Infinity
            });

            const json = response.data;
            const text = json?.text || '';
            const result: TranscriptionResult = {
                text,
                timestamp: new Date().toISOString(),
                raw: json
            };
            this.onResult(result);
        } catch (err: any) {
            if (this.onError) this.onError(err);
        }
    }

    /**
     * Utility for consumers that already have text available (e.g., for testing)
     * and want to bypass audio handling entirely.
     */
    emitManualTranscription(text: string): void {
        if (!this.active || !this.onResult) return;
        this.onResult({
            text,
            timestamp: new Date().toISOString(),
            raw: { provider: 'openai-whisper', manual: true, config: this.config }
        });
    }
}
