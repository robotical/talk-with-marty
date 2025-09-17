import { LLMSettings, MartySettings } from '../types';

export const defaultLLMSettings: LLMSettings = {
    role: 'tutor',
    knowledgeSources: [],
    personality: {
        name: 'Marty',
        voice: 'friendly'
    },
    behavior: '',
    safeguards: {},
    responseLength: 'medium'
};

export const defaultSettings: MartySettings = {
    mode: 'conversation',
    interactionMode: 'push-to-talk',
    llm: defaultLLMSettings
};
