import { describe, expect, it } from "vitest";
import { ROLE_PERMISSIONS } from "@/server/types";

import type { PublicationState } from "./actions";
import {
  canEditContent,
  canPublishContent,
  canUnpublishContent,
  hasPermission,
  publicationActionNote,
} from "./actions";

const owner = ROLE_PERMISSIONS.owner;
const editor = ROLE_PERMISSIONS.editor;
const viewer = ROLE_PERMISSIONS.viewer;

const unpublishedReady: PublicationState = {
  publicationStatus: "unpublished",
  processingStatus: "ready",
};

const unpublishedProcessing: PublicationState = {
  publicationStatus: "unpublished",
  processingStatus: "processing",
};

const unpublishedFailed: PublicationState = {
  publicationStatus: "unpublished",
  processingStatus: "failed",
};

const publishedReady: PublicationState = {
  publicationStatus: "published",
  processingStatus: "ready",
};

describe("hasPermission", () => {
  it("matches present permissions and rejects absent ones", () => {
    expect(hasPermission(editor, "content_edit")).toBe(true);
    expect(hasPermission(editor, "content_publish")).toBe(false);
  });
});

describe("canEditContent", () => {
  it("follows the content_edit permission", () => {
    expect(canEditContent(owner)).toBe(true);
    expect(canEditContent(editor)).toBe(true);
    expect(canEditContent(viewer)).toBe(false);
  });
});

describe("canPublishContent", () => {
  it("publishes only unpublished, ready items with permission", () => {
    expect(canPublishContent(unpublishedReady, owner)).toBe(true);
  });

  it("requires the ready processing state", () => {
    expect(canPublishContent(unpublishedProcessing, owner)).toBe(false);
    expect(canPublishContent(unpublishedFailed, owner)).toBe(false);
  });

  it("requires the content_publish permission", () => {
    expect(canPublishContent(unpublishedReady, editor)).toBe(false);
    expect(canPublishContent(unpublishedReady, viewer)).toBe(false);
  });

  it("never offers publish for already published items", () => {
    expect(canPublishContent(publishedReady, owner)).toBe(false);
  });
});

describe("canUnpublishContent", () => {
  it("unpublishes published items with permission regardless of processing", () => {
    expect(canUnpublishContent(publishedReady, owner)).toBe(true);
    expect(
      canUnpublishContent(
        { publicationStatus: "published", processingStatus: "failed" },
        owner,
      ),
    ).toBe(true);
  });

  it("requires the content_unpublish permission", () => {
    expect(canUnpublishContent(publishedReady, editor)).toBe(false);
    expect(canUnpublishContent(publishedReady, viewer)).toBe(false);
  });

  it("never offers unpublish for unpublished items", () => {
    expect(canUnpublishContent(unpublishedReady, owner)).toBe(false);
  });
});

describe("publicationActionNote", () => {
  it("stays quiet when an action is available", () => {
    expect(publicationActionNote(unpublishedReady, owner)).toBeNull();
    expect(publicationActionNote(publishedReady, owner)).toBeNull();
  });

  it("explains the missing permission for editors and viewers", () => {
    expect(publicationActionNote(unpublishedReady, editor)).toBe(
      "You don't have permission to change publication status.",
    );
    expect(publicationActionNote(publishedReady, viewer)).toBe(
      "You don't have permission to change publication status.",
    );
  });

  it("explains the processing state for owners who cannot publish yet", () => {
    expect(publicationActionNote(unpublishedProcessing, owner)).toBe(
      "Publishing becomes available once processing completes.",
    );
    expect(publicationActionNote(unpublishedFailed, owner)).toBe(
      "Publishing is unavailable until the processing failure is resolved.",
    );
  });
});
