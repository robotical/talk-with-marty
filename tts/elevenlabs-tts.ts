import axios from 'axios';
import { TextToSpeechProvider, TextToSpeechConfig } from './tts-provider';
import { TTSSpeakOptions, TTSSpeakResult } from '../types';
// Using global fetch; modern Node (18+) provides fetch. No axios required.

/**
 * Note: this implementation fetches the synthesized audio as an ArrayBuffer
 * and returns it in the `audioBuffer` field. You may want to stream this
 * to audio output in a real application.
 */

export interface ElevenLabsConfig extends TextToSpeechConfig {
    apiKey?: string;
    apiBaseUrl?: string;
    voiceId?: string;
}

/**
 * Placeholder ElevenLabs adapter. Replace `speak` implementation with the
 * official API call to stream or fetch audio once credentials are available.
 */
export class ElevenLabsTTSProvider implements TextToSpeechProvider {
    private config: ElevenLabsConfig;

    constructor(config: ElevenLabsConfig = {}) {
        this.config = config;
    }

    async configure(config: TextToSpeechConfig): Promise<void> {
        this.config = { ...this.config, ...config };
    }

    async speak(text: string, options?: TTSSpeakOptions): Promise<TTSSpeakResult> {
        const voice = options?.voice || this.config.voiceId || process.env.ELEVEN_VOICE_ID;
        if (!voice) {
            return {
                audioBuffer: undefined,
                raw: {
                    error: 'No voice specified (set in options or config.voiceId)'
                }
            };
        } 
        const apiKey = this.config.apiKey || process.env.ELEVEN_API_KEY;
        if (!apiKey) {
            return {
                audioBuffer: undefined,
                raw: {
                    provider: 'elevenlabs-tts-stub',
                    voice,
                    text,
                    config: this.config,
                    options
                }
            };
        }

        const apiBase = this.config.apiBaseUrl || process.env.ELEVENLABS_API_BASE || 'https://api.elevenlabs.io';
        try {
            const url = `${apiBase.replace(/\/$/, '')}/v1/text-to-speech/${voice}`;
            const response = await axios.post(url, { 
                text,
                model_id: "eleven_monolingual_v1",
             }, {
                headers: {
                    'xi-api-key': apiKey,
                    'Content-Type': 'application/json',
                    accept: 'audio/mpeg'
                },
                responseType: 'arraybuffer'
            });
            const audioBuffer = response.data as ArrayBuffer;
            return { audioBuffer, raw: { status: 'ok' } };
        } catch (err: any) {
            const message = err?.response ? `${err.response.status} ${err.response.statusText} - ${JSON.stringify(err.response.data)}` : err?.message || err;
            return {
                audioBuffer: undefined,
                raw: { error: message }
            };
        }
    }
}
