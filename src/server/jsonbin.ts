import { isTestSeedEnabled } from "./seed";
import type { DB } from "./types";

const API_ROOT = "https://api.jsonbin.io/v3";

type JsonbinConfig = { apiKey: string; binId: string };

// FRAMEDESK_TEST_SEED=1 swaps the jsonbin API for this in-process stand-in so
// e2e runs stay offline, deterministic, and reset per server boot. Both sides
// clone, mirroring the HTTP boundary: writes are the only way reads change.
let testRecord: unknown = null;

function jsonbinConfig(): JsonbinConfig | null {
  const apiKey = process.env.JSONBIN_API_KEY;
  const binId = process.env.JSONBIN_BIN_ID;
  return apiKey && binId ? { apiKey, binId } : null;
}

export async function readDbRecord(): Promise<unknown> {
  if (isTestSeedEnabled()) {
    return testRecord === null ? null : structuredClone(testRecord);
  }
  const config = requireConfig();
  const res = await fetch(`${API_ROOT}/b/${config.binId}/latest`, {
    headers: { "X-Access-Key": config.apiKey },
  });
  if (!res.ok) {
    throw new Error(`jsonbin read failed with HTTP ${res.status}`);
  }
  const body = (await res.json()) as { record?: unknown };
  return body.record ?? null;
}

export async function writeDbRecord(db: DB): Promise<void> {
  if (isTestSeedEnabled()) {
    testRecord = structuredClone(db);
    return;
  }
  const config = requireConfig();
  const res = await fetch(`${API_ROOT}/b/${config.binId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "X-Access-Key": config.apiKey,
    },
    body: JSON.stringify(db),
  });
  if (!res.ok) {
    throw new Error(`jsonbin write failed with HTTP ${res.status}`);
  }
}

function requireConfig(): JsonbinConfig {
  const config = jsonbinConfig();
  if (!config) {
    throw new Error("JSONBIN_API_KEY and JSONBIN_BIN_ID must be set");
  }
  return config;
}
