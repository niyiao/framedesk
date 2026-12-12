import { expect, type Page, test } from "@playwright/test";

import {
  APERTURE_TITLES,
  addSimRule,
  getSimLog,
  SIM,
  switchToWorkspace,
} from "./sim";

const DELAY_MS = 4000;

async function expectNoApertureContent(page: Page) {
  for (const title of APERTURE_TITLES) {
    await expect(page.getByText(title, { exact: true })).toHaveCount(0);
  }
  await expect(page.locator("main h2")).toHaveCount(12);
}

test("scenario A: a delayed response from workspace A never reaches workspace B", async ({
  page,
}) => {
  // start on a fully loaded page so the switcher is interactive
  await page.goto(`/workspace/${SIM.workspaces.beacon.id}`);
  await expect(page.getByText("Beacon Media asset 01")).toBeVisible();

  // workspace A's content response will arrive 4s late
  await addSimRule(page, {
    operationName: "WorkspaceContent",
    variables: { workspaceId: SIM.workspaces.aperture.id },
    fault: { kind: "delay-response", delayMs: DELAY_MS },
  });

  // switch to A — its content request is now pending behind the delay
  await switchToWorkspace(page, SIM.workspaces.aperture.name);
  await expect(page.getByLabel("Loading content")).toBeVisible();
  await expect(page).toHaveURL(
    new RegExp(`/workspace/${SIM.workspaces.aperture.id}$`),
  );

  // switch to B while A's response is still in the air
  await switchToWorkspace(page, SIM.workspaces.cascade.name);
  await expect(page.getByText("Cascade Films asset 01")).toBeVisible();
  await expect(page.getByText("12 shown · 12 total")).toBeVisible();
  await expectNoApertureContent(page);

  // wait for A's delayed response to actually arrive at the client
  await expect
    .poll(async () => {
      const log = await getSimLog(page);
      return log.some(
        (entry) =>
          entry.operationName === "WorkspaceContent" &&
          entry.fault === "delay-response" &&
          entry.variables?.workspaceId === SIM.workspaces.aperture.id,
      );
    })
    .toBe(true);

  // the late A response leaves B untouched: same content, no leakage
  await expect(page.getByText("12 shown · 12 total")).toBeVisible();
  await expectNoApertureContent(page);
});
