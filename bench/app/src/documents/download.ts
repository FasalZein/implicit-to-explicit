import type { AppContext } from "../core/context";
import { digest } from "../core/hash";
import { DomainError } from "../store";
import { attachments } from "./attachment";

export function readAttachment(ctx: AppContext, id: string): { fileName: string; content: string } {
  const row = attachments(ctx.db).require(id);
  const content = ctx.blobs.get(row.storageName);
  if (content === undefined) throw new DomainError("attachment.missing", `no content for ${id}`);
  if (digest(content) !== row.checksum) throw new DomainError("attachment.corrupt", `checksum mismatch for ${id}`);
  return { fileName: row.fileName, content };
}
