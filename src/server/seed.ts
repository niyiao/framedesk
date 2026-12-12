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

function uniqueId(taken: Set<string>): string {
  let id = randAlphaNumeric({ length: 8 }).join("");
  while (taken.has(id)) {
    id = randAlphaNumeric({ length: 8 }).join("");
  }
  taken.add(id);
  return id;
}
