import type { AppContext } from "../core/context";
import { MINUTE } from "../core/time";
import { DomainError } from "../store";
import { codeDigest } from "./codes";
import { verifyPassword } from "./passwords";
import { createSession, type Session } from "./sessions";
import { MAX_FAILURES, staffUsers, type StaffUser } from "./staff";

export const LOCK_TIME = 15 * MINUTE;

function byEmail(ctx: AppContext, email: string): StaffUser {
  const user = staffUsers(ctx.db).where((u) => u.email === email)[0];
  if (user === undefined) throw new DomainError("signin.invalid", "invalid credentials");
  return user;
}

export async function signInWithPassword(ctx: AppContext, email: string, password: string): Promise<Session> {
  const user = byEmail(ctx, email);
  await ctx.hooks.run("staff.signInWithPassword.loaded");
  if (user.lockedUntil !== null && user.lockedUntil > ctx.clock.now()) throw new DomainError("signin.locked", "account locked");
  const ok = await verifyPassword(user.passwordDigest, password);
  await ctx.hooks.run("staff.signInWithPassword.called");
  if (!ok) {
    const failedAttempts = user.failedAttempts + 1;
    staffUsers(ctx.db).update(user.id, {
      failedAttempts,
      lockedUntil: failedAttempts >= MAX_FAILURES ? ctx.clock.now() + LOCK_TIME : null,
    });
    throw new DomainError("signin.invalid", "invalid credentials");
  }
  staffUsers(ctx.db).update(user.id, { failedAttempts: 0, lockedUntil: null });
  return createSession(ctx, user.id);
}

export function signInWithCode(ctx: AppContext, email: string, code: string): Session {
  const user = byEmail(ctx, email);
  ctx.hooks.run("staff.signInWithCode.loaded");
  if (user.codeDigest === null || user.codeExpiresAt === null || user.codeExpiresAt < ctx.clock.now()) {
    throw new DomainError("signin.invalid", "invalid code");
  }
  if (codeDigest(code) !== user.codeDigest) throw new DomainError("signin.invalid", "invalid code");
  staffUsers(ctx.db).update(user.id, { codeDigest: null, codeExpiresAt: null, failedAttempts: 0, lockedUntil: null });
  return createSession(ctx, user.id);
}
