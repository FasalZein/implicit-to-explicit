import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { DAY } from "../../app/src/core/time";
import { agentReply, closeTicket, openTicket, sendReminders } from "../../app/src/support/tickets";

test("B16: a closed ticket sends no reminder to the customer", () => {
  const ctx = createContext();
  const t = openTicket(ctx, "eve@example.com", "Broken lamp");
  agentReply(ctx, t.id);
  closeTicket(ctx, t.id);
  ctx.clock.advance(4 * DAY);
  sendReminders(ctx);
  expect(ctx.outbox.to("eve@example.com").length).toBe(0);
});
