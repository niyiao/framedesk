import type { Page, PlaywrightTestArgs } from "@playwright/test";
import { expect } from "@playwright/test";

import type { SimLogEntry } from "../src/shared/api/sim-fetch";

// Workspace and item fixtures produced by FRAMEDESK_TEST_SEED=1
// (see deterministicSeedDb in src/server/seed.ts — keep in sync).
export const SIM = {
  workspaces: {
    aperture: { id: "ws-aperture", name: "Aperture Studios", role: "Owner" },
    beacon: { id: "ws-beacon", name: "Beacon Media", role: "Editor" },
    cascade: { id: "ws-cascade", name: "Cascade Films", role: "Viewer" },
  },
  items: {
    launchArticle: {
      id: "aperture-launch-article",
      title: "Launch announcement draft",
    },
    stagedVideo: {
      id: "aperture-staged-video",
      title: "Product demo (staged)",
    },
    processingVideo: {
      id: "aperture-processing-video",
      title: "Drone footage (processing)",
    },
  },
} as const;

// every aperture item title — used to prove none of workspace A leaks into B
export const APERTURE_TITLES = [
  SIM.items.launchArticle.title,
  SIM.items.stagedVideo.title,
  SIM.items.processingVideo.title,
  ...Array.from(
    { length: 9 },
    (_, index) =>
      `Aperture Studios asset ${String(index + 4).padStart(2, "0")}`,
  ),
];

// the simulation panel (bottom-left) exposes scenarios A and C as tweakpane
// checkbox rows; each row carries the workspace or fault name as its label.
// tweakpane hides the raw input behind its drawn widget, so the label
// wrapping the input is the visible, clickable toggle
export async function togglePanelControl(
  page: Page,
  label: string,
): Promise<void> {
  await page
    .locator("div.fixed .tp-lblv", { hasText: label })
    .locator("label")
    .click();
}

export async function getSimLog(page: Page): Promise<SimLogEntry[]> {
  return page.evaluate(() => window.__framedeskSim?.getLog() ?? []);
}

export async function switchToWorkspace(
  page: Page,
  name: string,
): Promise<void> {
  await page.getByRole("button", { name: "Switch workspace" }).click();
  await page.getByRole("menuitem").filter({ hasText: name }).first().click();
}

// direct GraphQL access for verifying server-side ground truth
export async function graphql<T>(
  request: PlaywrightTestArgs["request"],
  query: string,
  variables: Record<string, unknown>,
): Promise<T> {
  const response = await request.post("/api/gql", {
    data: { query, variables },
  });
  const body = (await response.json()) as { data?: T; errors?: unknown[] };
  expect(body.errors, "graphql request failed").toBeUndefined();
  return body.data as T;
}

export async function workspaceRole(
  request: PlaywrightTestArgs["request"],
  workspaceId: string,
): Promise<string> {
  const data = await graphql<{
    workspace: { role: string } | null;
  }>(
    request,
    "query E2eWorkspaceRole($id: ID!) { workspace(id: $id) { role } }",
    { id: workspaceId },
  );
  return data.workspace?.role ?? "missing";
}
