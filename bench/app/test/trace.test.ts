import { describe, expect, test } from "bun:test";
import { createCustomer } from "../src/customers/repo";
import { issue } from "../src/invoices/desk";
import { createDraft } from "../src/invoices/service";
import { Hooks } from "../src/store";
import { setup } from "./helpers";

describe("trace points", () => {
  test("issuing an invoice reports its steps to the metrics", async () => {
    const ctx = setup();
    const c = createCustomer(ctx, { name: "Uma Pike", email: "uma@example.com" });
    await issue(ctx, createDraft(ctx, c.id, [{ description: "Shelf", quantity: 1, unitCents: 2_000 }]).id);
    expect(ctx.hooks.counts.get("invoices.finalizeIssue.called")).toBe(1);
    expect(ctx.hooks.counts.get("customers.adjustBalance.loaded")).toBe(1);
  });

  test("synchronous handlers run in place and a once handler runs once", () => {
    const hooks = new Hooks();
    const seen: string[] = [];
    hooks.on("a.b.loaded", () => void seen.push("on"));
    hooks.once("a.b.loaded", () => void seen.push("once"));
    expect(hooks.run("a.b.loaded")).toBeUndefined();
    hooks.run("a.b.loaded");
    expect(seen).toEqual(["on", "once", "on"]);
  });
});
