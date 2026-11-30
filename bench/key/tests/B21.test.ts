import { expect, test } from "bun:test";
import { Db } from "../../app/src/store";

test("B21: a failed transaction also rolls back a table it opened first", () => {
  const db = new Db();
  db.table<{ id: string }>("customers").insert({ id: "cus_1" });
  expect(() =>
    db.transaction(() => {
      db.table<{ id: string }>("customers").insert({ id: "cus_2" });
      db.table<{ id: string }>("payment_orders").insert({ id: "ord_1" });
      throw new Error("payment provider down");
    }),
  ).toThrow("payment provider down");
  expect(db.table<{ id: string }>("customers").count()).toBe(1);
  expect(db.table<{ id: string }>("payment_orders").count()).toBe(0);
});
