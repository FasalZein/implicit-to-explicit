import { describe, expect, test } from "bun:test";
import { approvalQueue, approveRefund } from "../src/refunds/approval";
import { requestRefund } from "../src/refunds/requests";
import { runRefund } from "../src/refunds/worker";
import { paidInvoice, setup } from "./helpers";

describe("refunds", () => {
  test("an approved refund is sent once", async () => {
    const ctx = setup();
    const inv = await paidInvoice(ctx);
    const r = requestRefund(ctx, { invoiceId: inv.id, amountCents: 3_000, reason: "damaged", requestedBy: "stf_a" });
    const [item] = approvalQueue(ctx);
    approveRefund(ctx, item!, "stf_b");
    await runRefund(ctx, r.id);
    await runRefund(ctx, r.id);
    expect(ctx.gateway.refunds.map((x) => x.amountCents)).toEqual([3_000]);
  });

  test("the requester cannot approve", async () => {
    const ctx = setup();
    const inv = await paidInvoice(ctx);
    requestRefund(ctx, { invoiceId: inv.id, amountCents: 3_000, reason: "damaged", requestedBy: "stf_a" });
    expect(() => approveRefund(ctx, approvalQueue(ctx)[0]!, "stf_a")).toThrow("requester");
  });

  test("a refund cannot exceed what was paid", async () => {
    const ctx = setup();
    const inv = await paidInvoice(ctx, 1_000);
    expect(() => requestRefund(ctx, { invoiceId: inv.id, amountCents: 1_001, reason: "x", requestedBy: "stf_a" })).toThrow();
  });
});
