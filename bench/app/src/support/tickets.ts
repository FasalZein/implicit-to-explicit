import type { AppContext } from "../core/context";
import { DAY } from "../core/time";
import { DomainError } from "../store";
import { tickets, type Ticket } from "./ticket";

export const REMIND_AFTER = 3 * DAY;

export function openTicket(ctx: AppContext, customerEmail: string, subject: string): Ticket {
  return tickets(ctx.db).insert({
    id: ctx.ids.next("tkt"),
    customerEmail,
    subject,
    assignedTo: null,
    openedAt: ctx.clock.now(),
    closedAt: null,
    awaitingCustomerSince: null,
    lastReminderAt: null,
  });
}

export function assignTicket(ctx: AppContext, id: string, agentId: string): Ticket {
  return tickets(ctx.db).update(id, { assignedTo: agentId });
}

export function agentReply(ctx: AppContext, id: string): Ticket {
  const t = tickets(ctx.db).require(id);
  ctx.hooks.run("support.agentReply.loaded");
  if (t.closedAt !== null) throw new DomainError("ticket.closed", `ticket ${id} is closed`);
  return tickets(ctx.db).update(id, { awaitingCustomerSince: ctx.clock.now(), lastReminderAt: null });
}

export function customerReply(ctx: AppContext, id: string): Ticket {
  return tickets(ctx.db).update(id, { awaitingCustomerSince: null, lastReminderAt: null, closedAt: null });
}

export function closeTicket(ctx: AppContext, id: string): Ticket {
  return tickets(ctx.db).update(id, { closedAt: ctx.clock.now() });
}

/** Daily job: reminds customers who have not answered an agent for a while, once per wait. */
export function sendReminders(ctx: AppContext): number {
  const now = ctx.clock.now();
  const due = tickets(ctx.db).where(
    (t) => t.awaitingCustomerSince !== null && now - t.awaitingCustomerSince >= REMIND_AFTER && t.lastReminderAt === null,
  );
  ctx.hooks.run("support.sendReminders.loaded");
  for (const t of due) {
    ctx.outbox.send(t.customerEmail, "ticket-reminder", { subject: t.subject, ticket: t.id });
    ctx.hooks.run("support.sendReminders.called");
    tickets(ctx.db).update(t.id, { lastReminderAt: now });
  }
  return due.length;
}
