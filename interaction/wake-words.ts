import { SpeechToTextProvider, STTErrorHandler, STTResultHandler } from '../stt/speech-to-text-provider';
import { InteractionConfig, InteractionController } from './interaction-controller';
import { TranscriptionResult } from '../types';

export interface WakeWordsCallbacks {
    onActivated?: () => void;
    onDeactivated?: () => void;
}

export interface WakeWordsOptions extends InteractionConfig, WakeWordsCallbacks {}

export class WakeWordsInteraction implements InteractionController {
    private listening = false;
    private conversationActive = false;
    private buffer: string[] = [];
    private startPhrase: string;
    private endPhrase: string;
    private resultWrapper: STTResultHandler;
    private errorWrapper?: STTErrorHandler;
    private callbacks: WakeWordsCallbacks;

    constructor(
        private readonly provider: SpeechToTextProvider,
        private readonly onMessage: STTResultHandler,
        onError?: STTErrorHandler,
        options: WakeWordsOptions = {}
    ) {
        this.startPhrase = (options.startPhrase || 'hey marty').toLowerCase();
        this.endPhrase = (options.endPhrase || 'i am done').toLowerCase();

        if (onError) {
            this.errorWrapper = error => {
                if (!this.listening) return;
                onError(error);
            };
        }

        this.callbacks = {
            onActivated: options.onActivated,
            onDeactivated: options.onDeactivated
        };

        this.resultWrapper = result => {
            if (!this.listening) return;
            this.handleResult(result);
        };
    }

    updateConfig(config: WakeWordsOptions): void {
        if (config.startPhrase) {
            this.startPhrase = config.startPhrase.toLowerCase();
        }
        if (config.endPhrase) {
            this.endPhrase = config.endPhrase.toLowerCase();
        }
        this.callbacks = {
            ...this.callbacks,
            onActivated: config.onActivated || this.callbacks.onActivated,
            onDeactivated: config.onDeactivated || this.callbacks.onDeactivated
        };
    }

    async start(): Promise<void> {
        if (this.listening) return;
        this.listening = true;
        await this.provider.start(this.resultWrapper, this.errorWrapper);
    }

    async stop(): Promise<void> {
        if (!this.listening) return;
        this.listening = false;
        this.conversationActive = false;
        this.buffer = [];
        await this.provider.stop();
    }

    private handleResult(result: TranscriptionResult): void {
        const normalized = result.text.toLowerCase();
        let workingText = result.text;

        if (!this.conversationActive) {
            const startIdx = normalized.indexOf(this.startPhrase);
            if (startIdx === -1) {
                return;
            }

            this.conversationActive = true;
            this.callbacks.onActivated?.();
            const startOffset = startIdx + this.startPhrase.length;
            workingText = workingText.slice(startOffset).trimStart();

            if (!workingText) {
                return;
            }
        }

        const workingLower = workingText.toLowerCase();
        const endIdx = workingLower.indexOf(this.endPhrase);

        if (endIdx === -1) {
            if (workingText.trim()) {
                this.buffer.push(workingText.trim());
            }
            return;
        }

        const messageSegment = workingText.slice(0, endIdx).trim();
        if (messageSegment) {
            this.buffer.push(messageSegment);
        }

        const finalMessage = this.buffer.join(' ').trim();
        this.buffer = [];
        this.conversationActive = false;
        this.callbacks.onDeactivated?.();

        if (finalMessage) {
            const aggregatedResult: TranscriptionResult = {
                ...result,
                text: finalMessage,
                raw: {
                    ...(result.raw || {}),
                    provider: 'wake-words-wrapper',
                    startPhrase: this.startPhrase,
                    endPhrase: this.endPhrase
                }
            };
            this.onMessage(aggregatedResult);
        }
    }
}
