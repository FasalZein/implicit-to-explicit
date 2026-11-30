import type { Db } from "../store";

export type StaffUser = {
  id: string;
  email: string;
  passwordDigest: string;
  failedAttempts: number;
  lockedUntil: number | null;
  codeDigest: string | null;
  codeExpiresAt: number | null;
};

export const staffUsers = (db: Db) => db.table<StaffUser>("staff_users", ["email"]);

export const MAX_FAILURES = 5;
