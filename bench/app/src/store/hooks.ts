export type Hook = () => void | Promise<void>;

/** Named extension points. Plugins and tests attach handlers; services await run(point). */
export class Hooks {
  private handlers = new Map<string, Hook[]>();

  on(point: string, hook: Hook): () => void {
    const list = this.handlers.get(point) ?? [];
    list.push(hook);
    this.handlers.set(point, list);
    return () => {
      const current = this.handlers.get(point) ?? [];
      this.handlers.set(point, current.filter((h) => h !== hook));
    };
  }

  once(point: string, hook: Hook): () => void {
    const off = this.on(point, async () => {
      off();
      await hook();
    });
    return off;
  }

  async run(point: string): Promise<void> {
    const list = this.handlers.get(point);
    if (list === undefined) return;
    for (const hook of [...list]) await hook();
  }
}
