export function createSingleFlight<T>() {
  let current: Promise<T> | null = null;
  function run(action: () => T | PromiseLike<T>): Promise<T> {
    if (current) return current;
    const task = Promise.resolve().then(action);
    current = task;
    const release = (): void => { if (current === task) current = null; };
    void task.then(release, release);
    return task;
  }
  return { run };
}
