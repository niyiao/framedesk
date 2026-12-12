import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// db.ts picks its transport from env at call time and the test-seed stand-in
// keeps its record in module scope, so every test starts from fresh modules.
beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function freshModules() {
  const db = await import("./db");
  const jsonbin = await import("./jsonbin");
  return { db, jsonbin };
}

function stubJsonbinEnv() {
  vi.stubEnv("FRAMEDESK_TEST_SEED", "");
  vi.stubEnv("JSONBIN_API_KEY", "test-key");
  vi.stubEnv("JSONBIN_BIN_ID", "test-bin-id");
}

describe("test-seed stand-in (FRAMEDESK_TEST_SEED=1)", () => {
  it("seeds the deterministic dataset on first access", async () => {
    vi.stubEnv("FRAMEDESK_TEST_SEED", "1");
    const { db } = await freshModules();

    const first = await db.readDb();

    expect(first.workspaces.map((workspace) => workspace.id)).toEqual([
      "ws-aperture",
      "ws-beacon",
      "ws-cascade",
    ]);
    expect(first.items).toHaveLength(36);
    expect(
      first.items.some((item) => item.id === "aperture-launch-article"),
    ).toBe(true);
  });

  it("reads never see in-memory edits — only writes change the record", async () => {
    vi.stubEnv("FRAMEDESK_TEST_SEED", "1");
    const { db } = await freshModules();

    const snapshot = await db.readDb();
    snapshot.workspaces[0].role = "editor";

    const reread = await db.readDb();
    expect(reread).not.toBe(snapshot);
    expect(reread.workspaces[0].role).toBe("owner");
  });

  it("writes through to the stand-in and reads them back", async () => {
    vi.stubEnv("FRAMEDESK_TEST_SEED", "1");
    const { db, jsonbin } = await freshModules();

    const snapshot = await db.readDb();
    snapshot.workspaces[0].role = "editor";
    await jsonbin.writeDbRecord(snapshot);

    expect((await db.readDb()).workspaces[0].role).toBe("editor");
  });
});

describe("jsonbin transport", () => {
  it("seeds an empty bin on first read and writes the seed back", async () => {
    stubJsonbinEnv();
    const fetchMock = vi.fn(
      async (_input: string | URL, init?: RequestInit): Promise<Response> => {
        if (init?.method === "PUT") {
          return new Response(null, { status: 200 });
        }
        return new Response(JSON.stringify({ record: null }), { status: 200 });
      },
    );
    vi.stubGlobal("fetch", fetchMock);

    const { db } = await freshModules();
    const seeded = await db.readDb();

    expect(seeded.workspaces).toHaveLength(5);
    expect(seeded.items).toHaveLength(86);

    const put = fetchMock.mock.calls.find(([, init]) => init?.method === "PUT");
    expect(put).toBeDefined();
    const body = JSON.parse(String(put?.[1]?.body)) as {
      workspaces: unknown[];
      items: unknown[];
    };
    expect(body.workspaces).toHaveLength(5);
    expect(body.items).toHaveLength(86);
  });

  it("returns an existing bin record as-is without writing", async () => {
    stubJsonbinEnv();
    const record = {
      workspaces: [{ id: "ws-x", name: "X", role: "owner" }],
      items: [],
    };
    const fetchMock = vi.fn(
      async (): Promise<Response> =>
        new Response(JSON.stringify({ record }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { db } = await freshModules();
    const loaded = await db.readDb();

    expect(loaded.workspaces[0]?.name).toBe("X");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("propagates read failures — there is no in-memory fallback", async () => {
    stubJsonbinEnv();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async (): Promise<Response> => new Response("boom", { status: 500 }),
      ),
    );

    const { db } = await freshModules();
    await expect(db.readDb()).rejects.toThrow(
      "jsonbin read failed with HTTP 500",
    );
  });
});
