import type { AppContext } from "../core/context";
import { normalizeEmail } from "../customers/repo";
import { signInWithCode, signInWithPassword } from "./auth";
import type { Session } from "./sessions";

/** Sign-in endpoints. Attempts for one address run one after the other. */
export function login(ctx: AppContext, email: string, password: string): Promise<Session> {
  const address = normalizeEmail(email);
  return ctx.locks.withLock(`signin:${address}`, () => signInWithPassword(ctx, address, password));
}

export function loginWithCode(ctx: AppContext, email: string, code: string): Promise<Session> {
  const address = normalizeEmail(email);
  return ctx.locks.withLock(`signin:${address}`, async () => signInWithCode(ctx, address, code));
}
