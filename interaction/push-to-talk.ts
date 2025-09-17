import { SpeechToTextProvider, STTResultHandler, STTErrorHandler } from '../stt/speech-to-text-provider';
import { InteractionController } from './interaction-controller';

export class PushToTalkInteraction implements InteractionController {
    private listening = false;
    private readonly resultWrapper: STTResultHandler;
    private readonly errorWrapper?: STTErrorHandler;

    constructor(
        private readonly provider: SpeechToTextProvider,
        onResult: STTResultHandler,
        onError?: STTErrorHandler
    ) {
        this.resultWrapper = result => {
            if (!this.listening) return;
            onResult(result);
        };

        if (onError) {
            this.errorWrapper = error => {
                if (!this.listening) return;
                onError(error);
            };
        }
    }

    async start(): Promise<void> {
        if (this.listening) return;
        this.listening = true;
        await this.provider.start(this.resultWrapper, this.errorWrapper);
    }

    async stop(): Promise<void> {
        if (!this.listening) return;
        this.listening = false;
        await this.provider.stop();
    }
}
