import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { HOUR } from "../../app/src/core/time";
import { attachments } from "../../app/src/documents/attachment";
import { sweepStorage } from "../../app/src/documents/cleanup";
import { uploadAttachment } from "../../app/src/documents/upload";

test("T4: an upload that stops after storing content leaves no row without content, and the content is swept", async () => {
  const ctx = createContext();
  ctx.hooks.once("documents.uploadAttachment.called", () => {
    throw new Error("node restarted");
  });
  await uploadAttachment(ctx, { ownerId: "cus_1", fileName: "lease.txt", content: "text" }).catch(() => undefined);
  expect(attachments(ctx.db).count()).toBe(0);
  ctx.clock.advance(2 * HOUR);
  sweepStorage(ctx);
  expect(ctx.blobs.list("attachments/")).toEqual([]);
});
