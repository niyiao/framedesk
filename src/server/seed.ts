import {
  randAlphaNumeric,
  randCatchPhrase,
  randCompanyName,
  randRecentDate,
} from "@ngneat/falso";
import type {
  ContentItem,
  ContentType,
  DB,
  ProcessingStatus,
  PublicationStatus,
  Role,
  Visibility,
  Workspace,
} from "./types";

const SEED_ROLES: Role[] = ["owner", "editor", "viewer"];
const ITEMS_PER_WORKSPACE = 12;

// FRAMEDESK_TEST_SEED=1 swaps the random falso seed for a fixed dataset so
// e2e runs and live failure-scenario demos can reference exact ids and titles.
export function isTestSeedEnabled(): boolean {
  return process.env.FRAMEDESK_TEST_SEED === "1";
}

const PUBLICATION_STATUSES: PublicationStatus[] = ["published", "unpublished"];
const VISIBILITIES: Visibility[] = ["public", "private"];
const PROCESSING_STATUSES: ProcessingStatus[] = [
  "processing",
  "ready",
  "failed",
];
const CONTENT_TYPES: ContentType[] = ["video", "audio", "article", "image"];

// items cycle through these, so every workspace with items contains each combination
const STATUS_COMBOS = PUBLICATION_STATUSES.flatMap((publicationStatus) =>
  VISIBILITIES.flatMap((visibility) =>
    PROCESSING_STATUSES.map((processingStatus) => ({
      publicationStatus,
      visibility,
      processingStatus,
    })),
  ),
);

type WorkspaceSeed = {
  id: string;
  name: string;
  role: Role;
  itemCount: number;
};

export function seedDb(): DB {
  const takenIds = new Set<string>();

  const workspaceSeeds: WorkspaceSeed[] = [
    ...SEED_ROLES.map((role) => ({
      id: uniqueId(takenIds),
      name: randCompanyName(),
      role,
      itemCount: ITEMS_PER_WORKSPACE,
    })),
    {
      id: uniqueId(takenIds),
      name: "Empty Workspace",
      role: "editor",
      itemCount: 0,
    },
    {
      id: uniqueId(takenIds),
      name: "Fifty Items Workspace",
      role: "owner",
      itemCount: 50,
    },
  ];

  const workspaces: Workspace[] = workspaceSeeds.map(({ id, name, role }) => ({
    id,
    name,
    role,
  }));

  const items: ContentItem[] = workspaceSeeds.flatMap((workspace) =>
    Array.from({ length: workspace.itemCount }, (_, itemIndex) => {
      const id = uniqueId(takenIds);
      return {
        id,
        workspaceId: workspace.id,
        title: randCatchPhrase(),
        thumbnail: `https://picsum.photos/500/500?random=${id}`,
        contentType: CONTENT_TYPES[itemIndex % CONTENT_TYPES.length],
        ...STATUS_COMBOS[itemIndex % STATUS_COMBOS.length],
        lastUpdated: randRecentDate({ days: 30 }).toISOString(),
      };
    }),
  );

  return { workspaces, items };
}

type TestWorkspaceSeed = {
  id: string;
  name: string;
  role: Role;
};

const TEST_WORKSPACE_SEEDS: TestWorkspaceSeed[] = [
  { id: "ws-aperture", name: "Aperture Studios", role: "owner" },
  { id: "ws-beacon", name: "Beacon Media", role: "editor" },
  { id: "ws-cascade", name: "Cascade Films", role: "viewer" },
];

const TEST_UPDATED_BASE_MS = Date.parse("2026-11-01T10:00:00Z");

// Crafted items anchor the failure scenarios; every other item cycles the
// status combinations so the library still looks like production data.
const APERTURE_CRAFTED_ITEMS: ContentItem[] = [
  craftedTestItem({
    id: "aperture-launch-article",
    title: "Launch announcement draft",
    contentType: "article",
    publicationStatus: "unpublished",
    visibility: "public",
    processingStatus: "ready",
  }),
  craftedTestItem({
    id: "aperture-staged-video",
    title: "Product demo (staged)",
    contentType: "video",
    publicationStatus: "unpublished",
    visibility: "private",
    processingStatus: "ready",
  }),
  craftedTestItem({
    id: "aperture-processing-video",
    title: "Drone footage (processing)",
    contentType: "video",
    publicationStatus: "unpublished",
    visibility: "public",
    processingStatus: "processing",
  }),
];

export function deterministicSeedDb(): DB {
  const [aperture, beacon, cascade] = TEST_WORKSPACE_SEEDS;

  return {
    workspaces: TEST_WORKSPACE_SEEDS.map(({ id, name, role }) => ({
      id,
      name,
      role,
    })),
    items: [
      ...APERTURE_CRAFTED_ITEMS,
      ...fillerTestItems(aperture, 9, APERTURE_CRAFTED_ITEMS.length),
      ...fillerTestItems(beacon, 12, 0),
      ...fillerTestItems(cascade, 12, 0),
    ],
  };
}

function craftedTestItem(
  overrides: Omit<ContentItem, "workspaceId" | "thumbnail" | "lastUpdated">,
): ContentItem {
  return {
    ...overrides,
    workspaceId: "ws-aperture",
    thumbnail: `https://picsum.photos/seed/${overrides.id}/500/500`,
    lastUpdated: new Date(TEST_UPDATED_BASE_MS).toISOString(),
  };
}

function fillerTestItems(
  workspace: TestWorkspaceSeed,
  count: number,
  offset: number,
): ContentItem[] {
  return Array.from({ length: count }, (_, index) => {
    const position = offset + index;
    const number = String(position + 1).padStart(2, "0");
    return {
      id: `${workspace.id}-item-${number}`,
      workspaceId: workspace.id,
      title: `${workspace.name} asset ${number}`,
      thumbnail: `https://picsum.photos/seed/${workspace.id}-${number}/500/500`,
      contentType: CONTENT_TYPES[position % CONTENT_TYPES.length],
      ...STATUS_COMBOS[position % STATUS_COMBOS.length],
      lastUpdated: new Date(
        TEST_UPDATED_BASE_MS + position * 86_400_000,
      ).toISOString(),
    };
  });
}

function uniqueId(taken: Set<string>): string {
  let id = randAlphaNumeric({ length: 8 }).join("");
  while (taken.has(id)) {
    id = randAlphaNumeric({ length: 8 }).join("");
  }
  taken.add(id);
  return id;
}
