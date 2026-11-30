import { describe, expect, test } from "bun:test";
import { Db, Locks, UniqueViolation } from "../src/store";

type Item = { id: string; code: string; n: number };

describe("store", () => {
  test("unique columns reject a second row with the same value", () => {
    const db = new Db();
    const t = db.table<Item>("items", ["code"]);
    t.insert({ id: "a", code: "x", n: 1 });
    expect(() => t.insert({ id: "b", code: "x", n: 2 })).toThrow(UniqueViolation);
  });

  test("a failed transaction leaves every table as before", () => {
    const db = new Db();
    const t = db.table<Item>("items");
    t.insert({ id: "a", code: "x", n: 1 });
    expect(() =>
      db.transaction(() => {
        t.update("a", { n: 2 });
        throw new Error("stop");
      }),
    ).toThrow("stop");
    expect(t.require("a").n).toBe(1);
  });

  test("locks run holders one after the other", async () => {
    const locks = new Locks();
    const order: string[] = [];
    const a = locks.withLock("k", async () => {
      order.push("a1");
      await Promise.resolve();
      order.push("a2");
    });
    const b = locks.withLock("k", async () => {
      order.push("b");
    });
    await Promise.all([a, b]);
    expect(order).toEqual(["a1", "a2", "b"]);
  });
});
