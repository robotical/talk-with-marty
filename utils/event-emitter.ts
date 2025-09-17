export type Unsubscribe = () => void;

type Listener<T> = (event: T) => void;

export class EventEmitter<T> {
    private listeners: Set<Listener<T>> = new Set();

    on(listener: Listener<T>): Unsubscribe {
        this.listeners.add(listener);
        return () => this.off(listener);
    }

    off(listener: Listener<T>): void {
        this.listeners.delete(listener);
    }

    emit(event: T): void {
        this.listeners.forEach(listener => listener(event));
    }

    clear(): void {
        this.listeners.clear();
    }
}
