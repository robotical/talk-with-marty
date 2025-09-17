import { ExportedTranscript, TranscriptEntry } from '../types';

export type TranscriptFormat = 'json' | 'text';

export class TranscriptManager {
    private entries: TranscriptEntry[] = [];

    constructor(initialEntries: TranscriptEntry[] = []) {
        this.entries = [...initialEntries];
    }

    addEntry(entry: TranscriptEntry): void {
        this.entries.push(entry);
    }

    clear(): void {
        this.entries = [];
    }

    getEntries(): TranscriptEntry[] {
        return [...this.entries];
    }

    export(format: TranscriptFormat, fileName = this.defaultFileName(format)): ExportedTranscript {
        if (format === 'json') {
            return {
                fileName,
                mimeType: 'application/json',
                content: JSON.stringify(this.entries, null, 2)
            };
        }

        const lines = this.entries.map(entry => {
            const time = new Date(entry.timestamp).toLocaleTimeString();
            return `[${time}] ${entry.sender.toUpperCase()}: ${entry.text}`;
        });

        return {
            fileName,
            mimeType: 'text/plain',
            content: lines.join('\n')
        };
    }

    private defaultFileName(format: TranscriptFormat): string {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        return `marty-transcript-${timestamp}.${format === 'json' ? 'json' : 'txt'}`;
    }
}
