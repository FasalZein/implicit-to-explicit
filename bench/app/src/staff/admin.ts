import type { AppContext } from "../core/context";
import { normalizeEmail } from "../customers/repo";
import { passwordDigest } from "./passwords";
import { staffUsers, type StaffUser } from "./staff";

export function createStaffUser(ctx: AppContext, email: string, password: string): StaffUser {
  return staffUsers(ctx.db).insert({
    id: ctx.ids.next("stf"),
    email: normalizeEmail(email),
    passwordDigest: passwordDigest(password),
    failedAttempts: 0,
    lockedUntil: null,
    codeDigest: null,
    codeExpiresAt: null,
  });
}

export function unlockStaffUser(ctx: AppContext, id: string): StaffUser {
  return staffUsers(ctx.db).update(id, { failedAttempts: 0, lockedUntil: null });
}
