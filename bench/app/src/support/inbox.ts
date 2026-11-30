import type { AppContext } from "../core/context";
import { tickets, type Ticket } from "./ticket";

export function agentInbox(ctx: AppContext, agentId: string): Ticket[] {
  return tickets(ctx.db)
    .where((t) => t.assignedTo === agentId && t.closedAt === null)
    .sort((a, b) => a.openedAt - b.openedAt);
}

export function unassigned(ctx: AppContext): Ticket[] {
  return tickets(ctx.db).where((t) => t.assignedTo === null && t.closedAt === null);
}
