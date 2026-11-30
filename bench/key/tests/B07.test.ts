import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { createStaffUser } from "../../app/src/staff/admin";
import { sendSignInCode } from "../../app/src/staff/codes";
import { loginWithCode } from "../../app/src/staff/login";

test("B07: wrong sign-in codes count towards the lockout", async () => {
  const ctx = createContext();
  const u = createStaffUser(ctx, "kai@fernhill.example", "correct horse");
  sendSignInCode(ctx, u.email, () => "424242");
  for (let i = 0; i < 5; i++) await loginWithCode(ctx, u.email, `00000${i}`).catch(() => undefined);
  let outcome = "signed in";
  try {
    await loginWithCode(ctx, u.email, "424242");
  } catch (e) {
    outcome = (e as Error).message;
  }
  expect(outcome).toBe("account locked");
});
