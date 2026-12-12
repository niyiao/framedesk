"use client";

import type { Visibility } from "@/server/types";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Switch } from "@/shared/ui/switch";

export function ContentControls({
  title,
  onTitleChange,
  visibility,
  onVisibilityChange,
  canEdit,
  disabled,
  saving,
  saved,
  showPublish,
  showUnpublish,
  actionNote,
  actionError,
  onPublish,
  onUnpublish,
  onSave,
}: {
  title: string;
  onTitleChange: (value: string) => void;
  visibility: Visibility;
  onVisibilityChange: (value: Visibility) => void;
  canEdit: boolean;
  disabled: boolean;
  saving: boolean;
  saved: boolean;
  showPublish: boolean;
  showUnpublish: boolean;
  actionNote: string | null;
  actionError: string | null;
  onPublish: () => void;
  onUnpublish: () => void;
  onSave: () => void;
}) {
  const isPublic = visibility === "public";
  const formDisabled = !canEdit || saving;

  return (
    <article
      aria-label="Content controls"
      className="flex flex-col gap-lg rounded-md border border-outline-variant bg-surface-container-low p-lg lg:col-span-5"
    >
      <header className="flex flex-col gap-xs border-b border-outline-variant pb-md">
        <h1 className="font-display text-headline-md text-on-surface">
          Content controls
        </h1>
        <p className="text-body-sm text-on-surface-variant">
          Edit title, visibility, and publication status.
        </p>
      </header>

      <div className="flex flex-col gap-sm">
        <label
          htmlFor="content-title-input"
          className="text-label-lg text-on-surface"
        >
          Title
        </label>
        <Input
          id="content-title-input"
          type="text"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          disabled={formDisabled}
        />
      </div>

      <div className="flex items-center justify-between gap-md rounded border border-outline-variant bg-surface-container p-md">
        <div className="flex flex-col gap-xs">
          <span className="text-label-lg text-on-surface">
            {isPublic ? "Public visibility" : "Private visibility"}
          </span>
          <span
            id="content-visibility-desc"
            className="text-body-sm text-on-surface-variant"
          >
            {isPublic
              ? "Anyone with the link can view when published."
              : "Restricted to workspace members only."}
          </span>
        </div>
        <Switch
          checked={isPublic}
          onCheckedChange={(checked) =>
            onVisibilityChange(checked ? "public" : "private")
          }
          disabled={formDisabled}
          aria-label="Toggle public visibility"
          aria-describedby="content-visibility-desc"
        />
      </div>

      <div className="flex flex-col gap-sm border-t border-outline-variant pt-sm">
        {showPublish && (
          <Button className="w-full" onClick={onPublish} disabled={disabled}>
            Save and publish
          </Button>
        )}
        {showUnpublish && (
          <Button
            variant="secondary"
            className="w-full"
            onClick={onUnpublish}
            disabled={disabled}
          >
            Unpublish
          </Button>
        )}
        {actionNote && (
          <p className="text-body-sm text-on-surface-variant">{actionNote}</p>
        )}
        {actionError && (
          <p
            role="alert"
            className="rounded bg-error px-sm py-xs text-body-sm text-on-error"
          >
            {actionError}
          </p>
        )}
        <Button
          variant="secondary"
          className="w-full"
          onClick={onSave}
          disabled={formDisabled}
        >
          {saved ? "Saved" : showPublish ? "Save draft" : "Save changes"}
        </Button>
      </div>
    </article>
  );
}
