import type { AppContext } from "../core/context";
import { digest } from "../core/hash";
import { MINUTE } from "../core/time";
import { staffUsers } from "./staff";

export const CODE_TTL = 10 * MINUTE;

export function codeDigest(code: string): string {
  return digest(`code:${code}`);
}

/** Creates a six-digit sign-in code and mails it. The code generator is injectable for tests. */
export function sendSignInCode(ctx: AppContext, email: string, generate: () => string): void {
  const user = staffUsers(ctx.db).where((u) => u.email === email)[0];
  if (user === undefined) return;
  ctx.hooks.run("staff.sendSignInCode.loaded");
  const code = generate();
  staffUsers(ctx.db).update(user.id, { codeDigest: codeDigest(code), codeExpiresAt: ctx.clock.now() + CODE_TTL });
  ctx.outbox.send(email, "signin-code", { code });
  ctx.hooks.run("staff.sendSignInCode.called");
}
