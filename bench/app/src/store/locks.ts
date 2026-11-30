/** Named in-process mutexes; waiters run in arrival order. */
export class Locks {
  private tails = new Map<string, Promise<void>>();

  async withLock<R>(name: string, fn: () => Promise<R>): Promise<R> {
    const previous = this.tails.get(name) ?? Promise.resolve();
    let release!: () => void;
    const mine = new Promise<void>((resolve) => (release = resolve));
    const tail = previous.then(() => mine);
    this.tails.set(name, tail);
    await previous;
    try {
      return await fn();
    } finally {
      release();
      if (this.tails.get(name) === tail) this.tails.delete(name);
    }
  }
}
