export class OperationCancelledError extends Error {
  constructor() {
    super('Operation was cancelled.');
    this.name = 'OperationCancelledError';
  }
}

export function throwIfCancelled(signal: AbortSignal): void {
  if (signal.aborted) {
    throw new OperationCancelledError();
  }
}

export class LatestOperationQueue {
  private current: AbortController | undefined;
  private tail: Promise<unknown> = Promise.resolve();

  start(): AbortController {
    this.cancelCurrent();
    this.current = new AbortController();
    return this.current;
  }

  cancelCurrent(): void {
    this.current?.abort();
    this.current = undefined;
  }

  commit<T>(signal: AbortSignal, task: () => Promise<T>): Promise<T> {
    return this.enqueue(() => {
      throwIfCancelled(signal);
      return task();
    });
  }

  enqueue<T>(task: () => Promise<T>): Promise<T> {
    const result = this.tail.then(task);
    this.tail = result.catch(() => undefined);
    return result;
  }
}
