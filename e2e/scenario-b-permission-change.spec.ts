import { expect, type Page, test } from "@playwright/test";

import { SIM, workspaceRole } from "./sim";

// the simulation panel's role binding (tweakpane renders it as a select in
// the fixed bottom-left container); options carry labels, not raw values
const ROLE_SELECT = "div.fixed select";

// scoped to the controls article: Next's route announcer also has role=alert
const actionAlert = (page: Page) =>
  page.getByRole("article", { name: "Content controls" }).getByRole("alert");

test("scenario B: the interface adapts when an owner becomes an editor mid-session", async ({
  page,
  request,
}) => {
  await page.goto(
    `/workspace/${SIM.workspaces.aperture.id}/content/${SIM.items.stagedVideo.id}`,
  );
  await expect(page.getByLabel("Title")).toHaveValue(
    SIM.items.stagedVideo.title,
  );
  // opened as Owner: publish is available
  await expect(
    page.getByRole("button", { name: "Save and publish" }),
  ).toBeVisible();

  // permissions change server-side while the page stays open
  await page.locator(ROLE_SELECT).selectOption("Editor");
  await expect
    .poll(() => workspaceRole(request, SIM.workspaces.aperture.id))
    .toBe("editor");

  // the still-open page has stale owner affordances, so publishing is
  // attempted and rejected by the server
  await page.getByRole("button", { name: "Save and publish" }).click();

  // the rejection surfaces with the server's reason
  await expect(actionAlert(page)).toContainText(
    "Role editor on workspace ws-aperture lacks content_publish",
  );

  // ...and lands as an error toast with the distinct error surface that
  // outlasts a success toast
  const errorToast = page.locator('[data-sonner-toast][data-type="error"]');
  await expect(errorToast).toContainText("lacks content_publish");
  await expect(errorToast).toHaveCSS("background-color", "rgb(127, 29, 29)");

  // the interface adapts to the refreshed permissions: no publication
  // controls, edit rights kept
  await expect(
    page.getByRole("button", { name: "Save and publish" }),
  ).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Unpublish" })).toHaveCount(0);
  await expect(
    page.getByText("You don't have permission to change publication status."),
  ).toBeVisible();
  await expect(page.getByLabel("Title")).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Switch workspace" }),
  ).toContainText("Editor");

  // editing still works for the editor: save a change successfully
  await page.getByLabel("Title").fill("Product demo (renamed)");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.locator('[data-sonner-toast][data-type="success"]'),
  ).toContainText("Saved");
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();

  // restore the owner role for subsequent runs (the panel's reset button
  // snaps to the server's current role, so flip it back through the select)
  await page.locator(ROLE_SELECT).selectOption("Owner");
  await expect
    .poll(() => workspaceRole(request, SIM.workspaces.aperture.id))
    .toBe("owner");
});
