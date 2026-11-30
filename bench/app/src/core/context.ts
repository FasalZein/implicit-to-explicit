import { BlobStore, Db, Hooks, Ids, Locks, SettableClock } from "../store";
import { SandboxGateway } from "../payments/gateway";
import { Outbox } from "../notify/outbox";
import { Log } from "./log";

export type AppContext = {
  db: Db;
  blobs: BlobStore;
  clock: SettableClock;
  ids: Ids;
  locks: Locks;
  hooks: Hooks;
  gateway: SandboxGateway;
  outbox: Outbox;
  log: Log;
};

export const DEFAULT_START = Date.UTC(2026, 2, 2, 9, 0, 0);

export function createContext(start: number = DEFAULT_START): AppContext {
  const clock = new SettableClock(start);
  return {
    db: new Db(),
    blobs: new BlobStore(clock),
    clock,
    ids: new Ids(),
    locks: new Locks(),
    hooks: new Hooks(),
    gateway: new SandboxGateway(),
    outbox: new Outbox(),
    log: new Log(),
  };
}
