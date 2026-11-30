import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { invoiceTotal } from "../../app/src/invoices/totals";
import { type InvoiceApi } from "../../app/src/ui/api";
import { InvoiceEditor } from "../../app/src/ui/invoiceEditor";

test("B10: an edit typed while a save is in flight is neither dropped nor shown as saved", async () => {
  let answer!: () => void;
  const api: InvoiceApi = {
    saveDraft: (_id, lines) =>
      new Promise((resolve) => {
        answer = () => resolve({ lines, totalCents: invoiceTotal(lines) });
      }),
    issue: async () => ({ number: "INV-00001" }),
  };
  const editor = new InvoiceEditor(api, "inv_1", [{ description: "Shelf", quantity: 1, unitCents: 2_000 }]);
  editor.editLine(0, { quantity: 2 });
  const saving = editor.save();
  editor.editLine(0, { quantity: 5 });
  answer();
  await saving;
  expect(editor.lines[0]!.quantity).toBe(5);
  expect(editor.dirty).toBe(true);
});
