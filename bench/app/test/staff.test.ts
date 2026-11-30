import { describe, expect, test } from "bun:test";
import { createStaffUser } from "../src/staff/admin";
import { sendSignInCode } from "../src/staff/codes";
import { login, loginWithCode } from "../src/staff/login";
import { staffUsers } from "../src/staff/staff";
import { setup } from "./helpers";

describe("staff sign-in", () => {
  test("password sign-in creates a session", async () => {
    const ctx = setup();
    createStaffUser(ctx, "Kai@Fernhill.example", "correct horse");
    const s = await login(ctx, "kai@fernhill.example", "correct horse");
    expect(s.userId).toBe("stf_1");
  });

  test("five wrong passwords lock the account", async () => {
    const ctx = setup();
    const u = createStaffUser(ctx, "kai@fernhill.example", "correct horse");
    for (let i = 0; i < 5; i++) await expect(login(ctx, u.email, "nope")).rejects.toThrow("invalid");
    await expect(login(ctx, u.email, "correct horse")).rejects.toThrow("locked");
    expect(staffUsers(ctx.db).require(u.id).failedAttempts).toBe(5);
  });

  test("a mailed code signs in once", async () => {
    const ctx = setup();
    const u = createStaffUser(ctx, "kai@fernhill.example", "correct horse");
    sendSignInCode(ctx, u.email, () => "424242");
    await loginWithCode(ctx, u.email, "424242");
    await expect(loginWithCode(ctx, u.email, "424242")).rejects.toThrow("invalid");
  });
});
