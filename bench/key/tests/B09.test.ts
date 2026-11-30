import { expect, test } from "bun:test";
import { createContext } from "../../app/src/core/context";
import { importCustomers } from "../../app/src/imports/runner";

test("B09: after a file fails on a bad row, the corrected file imports", () => {
  const ctx = createContext();
  const first = importCustomers(ctx, "march.csv", "name,email\nOla Reed,ola@example.com\nBo Lind,bo-at-example\n");
  expect(first.ok).toBe(false);
  let second: unknown;
  try {
    second = importCustomers(ctx, "march.csv", "name,email\nOla Reed,ola@example.com\nBo Lind,bo@example.com\n");
  } catch (e) {
    second = String(e);
  }
  expect(second).toEqual({ ok: true, imported: 2 });
});
