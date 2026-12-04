export function createTextCommit(initial: string, messages: { timeout: string; failed: string; closed: string }, timeoutMs = 1500) {
  let latest = initial;
  let pending: { resolve: (text: string) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout>; promise: Promise<string> } | null = null;
  function changed(text: string): void { latest = text; }
  function ended(text: string): void {
    latest = text;
    const waiting = pending;
    pending = null;
    if (waiting) { clearTimeout(waiting.timer); waiting.resolve(text); }
  }
  function commit(focused: boolean, blur: () => void): Promise<string> {
    if (pending) return pending.promise;
    if (!focused) return Promise.resolve(latest);
    let resolve: (text: string) => void = () => undefined;
    let reject: (error: Error) => void = () => undefined;
    const promise = new Promise<string>((accept, refuse) => { resolve = accept; reject = refuse; });
    const timer = setTimeout(() => {
      const waiting = pending; pending = null;
      waiting?.reject(new Error(messages.timeout));
    }, timeoutMs);
    pending = { resolve, reject, timer, promise };
    try { blur(); } catch (error) {
      clearTimeout(timer); pending = null;
      reject(error instanceof Error ? error : new Error(messages.failed));
    }
    return promise;
  }
  function dispose(): void {
    const waiting = pending; pending = null;
    if (waiting) { clearTimeout(waiting.timer); waiting.reject(new Error(messages.closed)); }
  }
  return { changed, ended, commit, dispose };
}
