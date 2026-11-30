import type { AppContext } from "../core/context";
import type { Db } from "../store";

export type Session = { id: string; userId: string; createdAt: number };

export const sessions = (db: Db) => db.table<Session>("sessions");

export function createSession(ctx: AppContext, userId: string): Session {
  return sessions(ctx.db).insert({ id: ctx.ids.next("ses"), userId, createdAt: ctx.clock.now() });
}
