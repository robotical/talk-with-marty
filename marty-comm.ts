import { defaultSettings } from './config/defaults';
import { LLMProvider } from './llm';
import { SpeechToTextProvider } from './stt';
import { TextToSpeechProvider } from './tts';
import {
    ConversationMode,
    ConversationTurn,
    EventListener,
    ExportedTranscript,
    InteractionMode,
    LLMRequest,
    LLMSettings,
    MartyCommEvent,
    MartySettings,
    TranscriptEntry,
    TranscriptionResult
} from './types';
import { EventEmitter, Unsubscribe } from './utils/event-emitter';
import { InteractionController } from './interaction/interaction-controller';
import { PushToTalkInteraction } from './interaction/push-to-talk';
import { WakeWordsInteraction, WakeWordsOptions } from './interaction/wake-words';
import { TranscriptManager } from './transcript/transcript-manager';

export interface MartyCommProviders {
    sttProvider: SpeechToTextProvider;
    llmProvider: LLMProvider;
    ttsProvider: TextToSpeechProvider;
}

export interface MartyCommConfig extends MartyCommProviders {
    mode?: ConversationMode;
    interaction?: InteractionMode;
    settings?: MartyCommLLMSettingsInput;
    wakeWordOptions?: WakeWordsOptions;
}

export interface MartyCommLLMSettingsInput extends Partial<LLMSettings> {
    knowledge?: string[];
}

export class MartyComm {
    private readonly sttProvider: SpeechToTextProvider;
    private readonly llmProvider: LLMProvider;
    private readonly ttsProvider: TextToSpeechProvider;
    private settings: MartySettings;
    private wakeWordOptions: WakeWordsOptions;
    private interactionController: InteractionController;
    private readonly transcriptManager: TranscriptManager;
    private readonly eventEmitter = new EventEmitter<MartyCommEvent>();
    private conversationHistory: ConversationTurn[] = [];
    private listening = false;
    private processingQueue: Promise<void> = Promise.resolve();

    constructor(config: MartyCommConfig) {
        this.sttProvider = config.sttProvider;
        this.llmProvider = config.llmProvider;
        this.ttsProvider = config.ttsProvider;
        const mergedSettings = this.mergeSettings(config);
        this.settings = mergedSettings;
        this.wakeWordOptions = config.wakeWordOptions || {};
        this.transcriptManager = new TranscriptManager();

        this.interactionController = this.createInteractionController(this.settings.interactionMode);
        this.configureProviders();
    }

    private configureProviders(): void {
        if (this.llmProvider.configure) {
            void this.llmProvider.configure(this.settings.llm);
        }
        if (this.ttsProvider.configure) {
            void this.ttsProvider.configure({ voiceId: this.settings.llm.personality?.voice });
        }
    }

    private mergeSettings(config: MartyCommConfig): MartySettings {
        const llmInput = config.settings || {};
        const knowledgeSources = llmInput.knowledge ?? llmInput.knowledgeSources ?? defaultSettings.llm.knowledgeSources;
        const { knowledge, ...rest } = llmInput as MartyCommLLMSettingsInput & { knowledge?: string[] };

        const llmSettings: LLMSettings = {
            ...defaultSettings.llm,
            ...rest,
            knowledgeSources
        };

        const mode = config.mode || defaultSettings.mode;
        const interactionMode = config.interaction || defaultSettings.interactionMode;

        return {
            mode,
            interactionMode,
            llm: llmSettings
        };
    }

    async startListening(): Promise<void> {
        if (this.listening) return;
        this.listening = true;
        await this.interactionController.start();
        this.eventEmitter.emit({ type: 'listening-started' });
    }

    async stopListening(): Promise<void> {
        if (!this.listening) return;
        this.listening = false;
        await this.interactionController.stop();
        this.eventEmitter.emit({ type: 'listening-stopped' });
    }

    on(listener: EventListener): Unsubscribe {
        return this.eventEmitter.on(listener);
    }

    off(listener: EventListener): void {
        this.eventEmitter.off(listener);
    }

    updateMode(mode: ConversationMode): void {
        if (this.settings.mode === mode) return;
        this.settings = { ...this.settings, mode };
        if (mode === 'qa') {
            this.conversationHistory = [];
        }
    }

    async updateInteractionMode(mode: InteractionMode): Promise<void> {
        if (this.settings.interactionMode === mode) return;

        if (this.listening) {
            await this.interactionController.stop();
        }

        this.settings = { ...this.settings, interactionMode: mode };
        this.interactionController = this.createInteractionController(mode);

        if (this.listening) {
            await this.interactionController.start();
        }
    }

    async updateSettings(settings: MartyCommLLMSettingsInput): Promise<void> {
        const knowledgeSources = settings.knowledge ?? settings.knowledgeSources ?? this.settings.llm.knowledgeSources;
        const { knowledge, ...rest } = settings as MartyCommLLMSettingsInput & { knowledge?: string[] };
        const updatedLLM: LLMSettings = {
            ...this.settings.llm,
            ...rest,
            knowledgeSources
        };
        this.settings = {
            ...this.settings,
            llm: updatedLLM
        };
        if (this.llmProvider.configure) {
            await this.llmProvider.configure(updatedLLM);
        }
        if (this.ttsProvider.configure) {
            await this.ttsProvider.configure({ voiceId: updatedLLM.personality?.voice });
        }
    }

    updateWakeWordOptions(options: WakeWordsOptions): void {
        this.wakeWordOptions = { ...this.wakeWordOptions, ...options };
        if (this.settings.interactionMode === 'wake-words' && 'updateConfig' in this.interactionController) {
            this.interactionController.updateConfig?.(this.wakeWordOptions);
        }
    }

    getTranscript(): TranscriptEntry[] {
        return this.transcriptManager.getEntries();
    }

    exportTranscript(format: 'json' | 'text' = 'json'): ExportedTranscript {
        return this.transcriptManager.export(format);
    }

    downloadTranscript(fileName?: string, format: 'json' | 'text' = 'json'): ExportedTranscript {
        return this.transcriptManager.export(format, fileName);
    }

    private createInteractionController(mode: InteractionMode): InteractionController {
        if (mode === 'wake-words') {
            const options: WakeWordsOptions = {
                ...this.wakeWordOptions,
                onActivated: () => this.eventEmitter.emit({ type: 'wake-word-activated' }),
                onDeactivated: () => this.eventEmitter.emit({ type: 'wake-word-deactivated' })
            };
            return new WakeWordsInteraction(this.sttProvider, this.handleTranscription, this.handleSTTError, options);
        }

        return new PushToTalkInteraction(this.sttProvider, this.handleTranscription, this.handleSTTError);
    }

    private handleTranscription = (result: TranscriptionResult): void => {
        this.processingQueue = this.processingQueue
            .then(() => this.processTranscription(result))
            .catch(error => this.handleError(error));
    };

    private handleSTTError = (error: Error): void => {
        this.handleError(error);
    };

    private async processTranscription(result: TranscriptionResult): Promise<void> {
        const timestamp = result.timestamp || new Date().toISOString();
        const userTurn: ConversationTurn = {
            role: 'user',
            content: result.text,
            timestamp
        };

        const transcriptEntry: TranscriptEntry = {
            id: `${timestamp}-user`,
            sender: 'user',
            text: result.text,
            timestamp,
            metadata: typeof result.raw === 'object' ? { raw: result.raw } : undefined
        };
        this.transcriptManager.addEntry(transcriptEntry);
        this.eventEmitter.emit({ type: 'user-message', payload: userTurn });

        const history = this.settings.mode === 'conversation'
            ? [...this.conversationHistory, userTurn]
            : [userTurn];

        const llmSettings = this.settings.llm;
        if (this.llmProvider.configure) {
            await this.llmProvider.configure(llmSettings);
        }

        const request: LLMRequest = {
            message: result.text,
            conversationHistory: history,
            settings: llmSettings
        };

        const response = await this.llmProvider.generateResponse(request);
        const assistantTimestamp = response.timestamp || new Date().toISOString();
        const assistantTurn: ConversationTurn = {
            role: 'assistant',
            content: response.text,
            timestamp: assistantTimestamp
        };

        this.transcriptManager.addEntry({
            id: `${assistantTimestamp}-assistant`,
            sender: 'marty',
            text: response.text,
            timestamp: assistantTimestamp,
            metadata: typeof response.raw === 'object' ? { raw: response.raw } : undefined
        });

        if (this.settings.mode === 'conversation') {
            this.conversationHistory = [...history, assistantTurn];
        } else {
            this.conversationHistory = [];
        }

        if (this.ttsProvider.speak) {
            await this.ttsProvider.speak(response.text, {
                voice: llmSettings.personality?.voice
            });
        }

        this.eventEmitter.emit({ type: 'marty-response', payload: assistantTurn });
    }

    private handleError(error: Error): void {
        this.eventEmitter.emit({ type: 'error', payload: error });
    }
}
