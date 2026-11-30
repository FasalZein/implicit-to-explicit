import type { AppContext } from "../core/context";
import { DomainError } from "../store";
import { customers, type Customer } from "./customer";
import { normalizeEmail } from "./repo";

export type ProfileChanges = { name?: string; email?: string };

export function updateProfile(ctx: AppContext, id: string, changes: ProfileChanges, expectedVersion: number): Customer {
  return ctx.db.transaction(() => {
    const table = customers(ctx.db);
    const current = table.require(id);
    ctx.hooks.run("customers.updateProfile.loaded");
    if (current.version !== expectedVersion) {
      throw new DomainError("customer.changed", `customer ${id} is at version ${current.version}, not ${expectedVersion}`);
    }
    return table.update(id, {
      name: changes.name?.trim() ?? current.name,
      email: changes.email === undefined ? current.email : normalizeEmail(changes.email),
      version: current.version + 1,
    });
  });
}
