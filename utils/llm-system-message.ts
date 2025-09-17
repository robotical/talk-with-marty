export const compileSystemMessage = (persona: string, behavior: string, role: string, responseLength: string, knowledgeSources: string[], safeguards: Record<string, any>): string => {
    let message = `${persona}: ${behavior}`.trim();
    if (role) {
        message += ` You are playing the role of ${role}.`;
    }
    if (responseLength) {
        let numWords = '0-50';
        if (responseLength === 'short') {
            numWords = '10-20';
        } else if (responseLength === 'medium') {
            numWords = '20-50';
        } else if (responseLength === 'long') {
            numWords = '50-100';
        }
        message += ` Keep responses between ${numWords} words.`;
    }
    if (knowledgeSources.length > 0) {
        message += ` Use the following knowledge sources where relevant: ${knowledgeSources.join(', ')}.`;
    }
    if (safeguards && Object.keys(safeguards).length > 0) {
        const safeguardMessages = Object.entries(safeguards).map(([key, value]) => {
            if (typeof value === 'boolean') {
                return value ? `Avoid ${key}.` : '';
            } else if (typeof value === 'string') {
                return `Avoid ${key}: ${value}.`;
            }
            return '';
        }).filter(msg => msg);
        if (safeguardMessages.length > 0) {
            message += ' ' + safeguardMessages.join(' ');
        }
    }
    return message;
};
