import type { Db } from "../store";

export type Attachment = {
  id: string;
  ownerId: string;
  fileName: string;
  storageName: string;
  checksum: string;
  sizeBytes: number;
  uploadedAt: number;
  replacedAt: number | null;
};

export const attachments = (db: Db) => db.table<Attachment>("attachments", ["storageName"]);

export const STORAGE_PREFIX = "attachments/";
