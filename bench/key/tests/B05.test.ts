import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { readAttachment } from "../../app/src/documents/download";
import { replaceAttachment } from "../../app/src/documents/replace";
import { uploadAttachment } from "../../app/src/documents/upload";

test("B05: a replace that fails after writing the content leaves the attachment readable", async () => {
  const ctx = createContext();
  const a = await uploadAttachment(ctx, { ownerId: "cus_1", fileName: "lease.txt", content: "first version" });
  ctx.hooks.once("documents.replaceAttachment.called", () => {
    throw new Error("node restarted");
  });
  await replaceAttachment(ctx, a.id, "second version").catch(() => undefined);
  let content: string;
  try {
    content = readAttachment(ctx, a.id).content;
  } catch (e) {
    content = String(e);
  }
  expect(["first version", "second version"]).toContain(content);
});
