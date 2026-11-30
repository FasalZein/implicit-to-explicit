import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { createStaffUser } from "../../app/src/staff/admin";
import { login } from "../../app/src/staff/login";
import { staffUsers } from "../../app/src/staff/staff";

test("T5: two wrong passwords at the same moment both count", async () => {
  const ctx = createContext();
  const u = createStaffUser(ctx, "kai@fernhill.example", "correct horse");
  let second: Promise<unknown> = Promise.resolve();
  ctx.hooks.once("staff.signInWithPassword.called", () => {
    second = login(ctx, u.email, "wrong 2").catch((e) => e);
  });
  await login(ctx, u.email, "wrong 1").catch((e) => e);
  await second;
  expect(staffUsers(ctx.db).require(u.id).failedAttempts).toBe(2);
});
