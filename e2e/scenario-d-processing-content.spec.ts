import { expect, test } from "@playwright/test";

import { SIM } from "./sim";

test("scenario D: a processing video communicates its state and blocks publishing", async ({
  page,
}) => {
  await page.goto(
    `/workspace/${SIM.workspaces.aperture.id}/content/${SIM.items.processingVideo.id}`,
  );
  await expect(page.getByLabel("Title")).toHaveValue(
    SIM.items.processingVideo.title,
  );

  // the current state is communicated, not hidden
  await expect(page.getByText("Processing", { exact: true })).toBeVisible();

  // the invalid operation is prevented: no publish control is offered
  await expect(
    page.getByRole("button", { name: "Save and publish" }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Unpublish" })).toHaveCount(0);
  await expect(
    page.getByText("Publishing becomes available once processing completes."),
  ).toBeVisible();

  // the rest of the page still works for an owner
  await expect(page.getByLabel("Title")).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Save changes" }),
  ).toBeEnabled();

  // the processing state is also surfaced in the library listing
  await page.goto(`/workspace/${SIM.workspaces.aperture.id}`);
  const card = page
    .locator("main a")
    .filter({ hasText: SIM.items.processingVideo.title });
  await expect(card.getByText("Processing", { exact: true })).toBeVisible();
});
