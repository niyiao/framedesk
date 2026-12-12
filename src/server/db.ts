import { readDbRecord, writeDbRecord } from "./jsonbin";
import { deterministicSeedDb, isTestSeedEnabled, seedDb } from "./seed";
import type { DB } from "./types";

export async function readDb(): Promise<DB> {
  const record = await readDbRecord();
  if (isValidDbRecord(record)) {
    return record;
  }
  const db = isTestSeedEnabled() ? deterministicSeedDb() : seedDb();
  await writeDbRecord(db);
  return db;
}

export function isValidDbRecord(record: unknown): record is DB {
  if (typeof record !== "object" || record === null) {
    return false;
  }
  const candidate = record as Partial<Record<keyof DB, unknown>>;
  if (!Array.isArray(candidate.workspaces) || !Array.isArray(candidate.items)) {
    return false;
  }
  const validWorkspaces = candidate.workspaces.every(
    (workspace) =>
      typeof workspace === "object" &&
      workspace !== null &&
      "id" in workspace &&
      "name" in workspace &&
      "role" in workspace,
  );
  const validItems = candidate.items.every(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      "id" in item &&
      "workspaceId" in item &&
      "title" in item &&
      "contentType" in item &&
      "processingStatus" in item,
  );
  return validWorkspaces && validItems;
}
