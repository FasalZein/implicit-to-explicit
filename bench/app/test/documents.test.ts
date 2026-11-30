import { describe, expect, test } from "bun:test";
import { deleteAttachment } from "../src/documents/cleanup";
import { readAttachment } from "../src/documents/download";
import { replaceAttachment } from "../src/documents/replace";
import { uploadAttachment } from "../src/documents/upload";
import { setup } from "./helpers";

describe("documents", () => {
  test("upload, replace and read", async () => {
    const ctx = setup();
    const a = await uploadAttachment(ctx, { ownerId: "cus_1", fileName: "contract.txt", content: "first" });
    expect(readAttachment(ctx, a.id).content).toBe("first");
    await replaceAttachment(ctx, a.id, "second");
    expect(readAttachment(ctx, a.id).content).toBe("second");
  });

  test("delete removes the content", async () => {
    const ctx = setup();
    const a = await uploadAttachment(ctx, { ownerId: "cus_1", fileName: "contract.txt", content: "first" });
    deleteAttachment(ctx, a.id);
    expect(ctx.blobs.list()).toEqual([]);
  });
});
