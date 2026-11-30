import type { AppContext } from "../core/context";
import { digest } from "../core/hash";
import { DomainError } from "../store";
import { attachments, type Attachment } from "./attachment";
import { MAX_BYTES } from "./upload";

/** Replaces the content of an attachment, keeping its id and links. */
export async function replaceAttachment(ctx: AppContext, id: string, content: string): Promise<Attachment> {
  if (content.length > MAX_BYTES) throw new DomainError("attachment.too_large", `${content.length} bytes`);
  const table = attachments(ctx.db);
  const current = table.require(id);
  await ctx.hooks.run("documents.replaceAttachment.loaded");
  ctx.blobs.put(current.storageName, content);
  await ctx.hooks.run("documents.replaceAttachment.called");
  return table.update(id, { checksum: digest(content), sizeBytes: content.length, replacedAt: ctx.clock.now() });
}
