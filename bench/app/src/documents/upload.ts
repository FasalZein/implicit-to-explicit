import type { AppContext } from "../core/context";
import { digest } from "../core/hash";
import { DomainError } from "../store";
import { STORAGE_PREFIX, attachments, type Attachment } from "./attachment";

export const MAX_BYTES = 5_000_000;

export async function uploadAttachment(
  ctx: AppContext,
  input: { ownerId: string; fileName: string; content: string },
): Promise<Attachment> {
  if (input.content.length > MAX_BYTES) throw new DomainError("attachment.too_large", `${input.content.length} bytes`);
  const id = ctx.ids.next("att");
  const storageName = `${STORAGE_PREFIX}${id}/${ctx.ids.next("v")}`;
  ctx.blobs.put(storageName, input.content);
  await ctx.hooks.run("documents.uploadAttachment.called");
  return attachments(ctx.db).insert({
    id,
    ownerId: input.ownerId,
    fileName: input.fileName,
    storageName,
    checksum: digest(input.content),
    sizeBytes: input.content.length,
    uploadedAt: ctx.clock.now(),
    replacedAt: null,
  });
}
