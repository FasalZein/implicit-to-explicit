import type { Db } from "../store";

export type Payout = { id: string; sellerId: string; period: string; amountCents: number; transferRef: string; createdAt: number };
export type PayoutClaim = { id: string; sellerId: string; period: string };

export const payouts = (db: Db) => db.table<Payout>("payouts");
export const payoutClaims = (db: Db) => db.table<PayoutClaim>("payout_claims");
