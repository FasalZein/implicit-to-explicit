import type { AppContext } from "../core/context";
import { HOUR } from "../core/time";
import { STORAGE_PREFIX, attachments } from "./attachment";

export const ORPHAN_AGE = HOUR;

export function deleteAttachment(ctx: AppContext, id: string): void {
  const row = attachments(ctx.db).require(id);
  ctx.hooks.run("documents.deleteAttachment.loaded");
  attachments(ctx.db).delete(id);
  ctx.blobs.delete(row.storageName);
}

/** Hourly job: removes stored content that no attachment row refers to. */
export function sweepStorage(ctx: AppContext): string[] {
  const referenced = new Set(attachments(ctx.db).all().map((a) => a.storageName));
  ctx.hooks.run("documents.sweepStorage.loaded");
  const removed: string[] = [];
  for (const name of ctx.blobs.list(STORAGE_PREFIX)) {
    const info = ctx.blobs.stat(name);
    if (referenced.has(name) || info === undefined) continue;
    if (ctx.clock.now() - info.createdAt < ORPHAN_AGE) continue;
    ctx.blobs.delete(name);
    removed.push(name);
  }
  return removed;
}
