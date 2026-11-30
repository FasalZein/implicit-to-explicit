import { describe, expect, test } from "bun:test";
import { DAY } from "../src/core/time";
import { agentInbox } from "../src/support/inbox";
import { agentReply, assignTicket, customerReply, openTicket, sendReminders } from "../src/support/tickets";
import { setup } from "./helpers";

describe("support", () => {
  test("a customer who does not answer gets one reminder", () => {
    const ctx = setup();
    const t = openTicket(ctx, "eve@example.com", "Broken lamp");
    assignTicket(ctx, t.id, "agt_1");
    agentReply(ctx, t.id);
    ctx.clock.advance(3 * DAY);
    expect(sendReminders(ctx)).toBe(1);
    expect(sendReminders(ctx)).toBe(0);
    expect(agentInbox(ctx, "agt_1").length).toBe(1);
  });

  test("an answer stops the reminder", () => {
    const ctx = setup();
    const t = openTicket(ctx, "eve@example.com", "Broken lamp");
    agentReply(ctx, t.id);
    customerReply(ctx, t.id);
    ctx.clock.advance(4 * DAY);
    expect(sendReminders(ctx)).toBe(0);
  });
});
