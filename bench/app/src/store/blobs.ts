import type { Clock } from "./clock";

export type BlobInfo = { size: number; createdAt: number };

/** Object storage for file contents. Lives beside the database, outside its transactions. */
export class BlobStore {
  private items = new Map<string, { content: string; createdAt: number }>();
  private readonly clock: Clock;

  constructor(clock: Clock) {
    this.clock = clock;
  }

  put(name: string, content: string): void {
    this.items.set(name, { content, createdAt: this.clock.now() });
  }

  get(name: string): string | undefined {
    return this.items.get(name)?.content;
  }

  stat(name: string): BlobInfo | undefined {
    const item = this.items.get(name);
    return item === undefined ? undefined : { size: item.content.length, createdAt: item.createdAt };
  }

  delete(name: string): boolean {
    return this.items.delete(name);
  }

  list(prefix = ""): string[] {
    return [...this.items.keys()].filter((k) => k.startsWith(prefix)).sort();
  }
}
