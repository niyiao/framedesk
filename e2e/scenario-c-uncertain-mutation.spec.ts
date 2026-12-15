import { expect, type Page, test } from "@playwright/test";

import { getSimLog, graphql, SIM, togglePanelControl } from "./sim";

// scoped to the controls article: Next's route announcer also has role=alert
const actionAlert = (page: Page) =>
  page.getByRole("article", { name: "Content controls" }).getByRole("alert");

test("scenario C: a publish whose confirmation is lost is reconciled, not retried", async ({
  page,
  request,
}) => {
  await page.goto(
    `/workspace/${SIM.workspaces.aperture.id}/content/${SIM.items.launchArticle.id}`,
  );
  await expect(page.getByLabel("Title")).toHaveValue(
    SIM.items.launchArticle.title,
  );
  await expect(page.getByText("Unpublished", { exact: true })).toBeVisible();

  // the server processes the publish, but its confirmation never reaches
  // the client — armed from the simulation panel's publish toggle, the
  // same checkbox a reviewer uses in the browser
  await togglePanelControl(page, "Lost in transit");

  await page.getByRole("button", { name: "Save and publish" }).click();

  // the lost response is reported as an uncertain outcome — neither a
  // success state nor a hard failure claim
  await expect(actionAlert(page)).toContainText(
    "We couldn't confirm the result of this action.",
  );

  // the error toast carries the same uncertain-outcome message
  await expect(
    page.locator('[data-sonner-toast][data-type="error"]'),
  ).toContainText("We couldn't confirm the result of this action.");

  // ground truth replaces the stale local state: the server had processed
  // the publish, so the item reconciles to published
  await expect(page.getByText("Published", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Unpublish" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save and publish" }),
  ).toHaveCount(0);

  // give any naive retry loop every chance to fire, then prove the publish
  // was never blindly repeated: exactly one request left the browser
  await page.waitForTimeout(1000);
  const publishAttempts = (await getSimLog(page)).filter(
    (entry) => entry.operationName === "PublishContentItem",
  );
  expect(publishAttempts).toHaveLength(1);

  // the server really did apply the publish despite the lost confirmation
  const data = await graphql<{
    contentItem: { publicationStatus: string } | null;
  }>(
    request,
    "query E2eLaunchArticle($id: ID!) { contentItem(id: $id) { publicationStatus } }",
    { id: SIM.items.launchArticle.id },
  );
  expect(data.contentItem?.publicationStatus).toBe("published");
});
