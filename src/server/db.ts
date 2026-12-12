import { isJsonbinConfigured, readDbRecord, writeDbRecord } from "./jsonbin";
import { deterministicSeedDb, isTestSeedEnabled, seedDb } from "./seed";
import type { DB } from "./types";

let dbPromise: Promise<DB> | null = null;

export function getDb(): Promise<DB> {
  dbPromise ??= initDb();
  return dbPromise;
}

async function initDb(): Promise<DB> {
  // test seed mode always serves a fresh in-memory db: deterministic content,
  // no jsonbin writes, and a reset state on every server boot (e2e runs).
  if (isTestSeedEnabled()) {
    return deterministicSeedDb();
  }

  if (!isJsonbinConfigured()) {
    console.warn(
      "[db] JSONBIN_API_KEY or JSONBIN_BIN_ID not set — serving in-memory falso seed",
    );
    return seedDb();
  }

  try {
    const record = await readDbRecord();
    if (isValidDbRecord(record)) {
      return record;
    }
    const db = seedDb();
    await writeDbRecord(db);
    return db;
  } catch (error) {
    console.warn(
      "[db] jsonbin unavailable — serving in-memory falso seed:",
      error,
    );
    return seedDb();
  }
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

export async function persistDb(db: DB): Promise<void> {
  if (!isJsonbinConfigured()) {
    return;
  }
  try {
    await writeDbRecord(db);
  } catch (error) {
    // mutations write through to jsonbin; a failed write keeps the in-memory change
    console.warn(
      "[db] jsonbin persist failed — mutation applied in memory only:",
      error,
    );
  }
}
