import { describe, expect, test } from "bun:test";
import { createCustomer } from "../src/customers/repo";
import { createDraft } from "../src/invoices/service";
import { inProcessApi } from "../src/ui/api";
import { InvoiceEditor } from "../src/ui/invoiceEditor";
import { setup } from "./helpers";

describe("invoice editor", () => {
  test("edit, save and issue", async () => {
    const ctx = setup();
    const c = createCustomer(ctx, { name: "Uma Pike", email: "uma@example.com" });
    const d = createDraft(ctx, c.id, [{ description: "Shelf", quantity: 1, unitCents: 2_000 }]);
    const editor = new InvoiceEditor(inProcessApi(ctx), d.id, d.lines);
    editor.editLine(0, { quantity: 3 });
    expect(editor.view().banner).toBe("Unsaved changes");
    await editor.save();
    expect(editor.view()).toMatchObject({ banner: "All changes saved", total: "EUR 60.00" });
    await editor.issue();
    expect(editor.view().number).toBe("INV-00001");
  });
});
