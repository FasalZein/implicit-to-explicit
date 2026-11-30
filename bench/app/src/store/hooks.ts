export type Hook = () => void | Promise<void>;

/**
 * Trace points. Every service step that reads or writes the store or calls an outside service
 * reports here as "<module>.<function>.<phase>"; the counts feed the metrics endpoint, and
 * plugins may attach handlers. A point with only synchronous handlers runs synchronously, so
 * steps inside a transaction can report too; async steps await the result.
 */
export class Hooks {
  private handlers = new Map<string, Hook[]>();
  readonly counts = new Map<string, number>();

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
    const off = this.on(point, () => {
      off();
      return hook();
    });
    return off;
  }

  run(point: string): void | Promise<void> {
    this.counts.set(point, (this.counts.get(point) ?? 0) + 1);
    const list = this.handlers.get(point);
    if (list === undefined || list.length === 0) return;
    return runFrom([...list], 0);
  }
}

function runFrom(list: readonly Hook[], start: number): void | Promise<void> {
  for (let i = start; i < list.length; i++) {
    const result = list[i]!();
    if (result instanceof Promise) {
      const next = i + 1;
      return result.then(() => runFrom(list, next));
    }
  }
}
