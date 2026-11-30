import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { createStaffUser, unlockStaffUser } from "../../app/src/staff/admin";
import { login } from "../../app/src/staff/login";
import { staffUsers } from "../../app/src/staff/staff";

test("B24: an admin unlock during a wrong-password check is not overwritten by that check", async () => {
  const ctx = createContext();
  const u = createStaffUser(ctx, "kai@example.com", "correct horse");
  for (let i = 0; i < 4; i++) await login(ctx, u.email, "nope").catch(() => undefined);
  // the admin unlocks while the fifth wrong password is being checked
  ctx.hooks.once("staff.signInWithPassword.called", () => {
    unlockStaffUser(ctx, u.id);
  });
  await login(ctx, u.email, "nope").catch(() => undefined);
  const row = staffUsers(ctx.db).require(u.id);
  expect(row.lockedUntil).toBeNull();
  expect(row.failedAttempts).toBeLessThanOrEqual(1);
});
