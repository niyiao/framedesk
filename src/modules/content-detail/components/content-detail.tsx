"use client";

import { useMutation, useQuery } from "@urql/next";
import { ArrowLeft, ChevronRight, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import type { CombinedError } from "urql";

import type {
  ContentItem,
  UpdateContentItemInput,
  Visibility,
} from "@/server/types";
import { DEFAULT_QUERY_CONTEXT } from "@/shared/api/graphql";
import { WorkspacesDocument } from "@/shared/api/operations";
import { AppHeader } from "@/shared/components/app-header";
import { ContentBadges } from "@/shared/components/content-badges";
import { WorkspaceSwitcher } from "@/shared/components/workspace-switcher";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { toastError, toastLoading, toastSuccess } from "@/shared/ui/toast";
import {
  ContentDetailDocument,
  PublishContentItemDocument,
  UnpublishContentItemDocument,
  UpdateContentItemDocument,
} from "../api/operations";
import {
  canEditContent,
  canPublishContent,
  canUnpublishContent,
  publicationActionNote,
} from "../lib/actions";
import { ContentControls } from "./content-controls";
import { ThumbnailPreview } from "./thumbnail-preview";

const SAVED_FLASH_MS = 1500;

const UNCERTAIN_OUTCOME_MESSAGE =
  "We couldn't confirm the result of this action. The item's latest state has been reloaded from the server.";

// a rejected mutation surfaces the server's reason; a lost response means
// the outcome is unknown, so the message points at the refreshed state
function mutationErrorMessage(error: CombinedError): string {
  return error.graphQLErrors[0]?.message ?? UNCERTAIN_OUTCOME_MESSAGE;
}

type MutationOutcome =
  | { ok: true; message: null }
  | { ok: false; message: string };

export function ContentDetail({
  workspaceId,
  contentId,
}: {
  workspaceId: string;
  contentId: string;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <AppHeader
        brandHref={`/workspace/${workspaceId}`}
        switcher={
          <Suspense fallback={<SwitcherSkeleton />}>
            <WorkspaceSwitcher workspaceId={workspaceId} />
          </Suspense>
        }
      />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-lg px-md py-lg sm:px-lg sm:py-xl">
        <Suspense fallback={<DetailSkeleton />}>
          <ContentDetailBody
            key={contentId}
            workspaceId={workspaceId}
            contentId={contentId}
          />
        </Suspense>
      </main>
    </div>
  );
}

function ContentDetailBody({
  workspaceId,
  contentId,
}: {
  workspaceId: string;
  contentId: string;
}) {
  const [{ data, error }, reexecute] = useQuery({
    query: ContentDetailDocument,
    variables: { id: contentId },
    context: DEFAULT_QUERY_CONTEXT,
  });

  const handleRetry = useCallback(() => {
    reexecute({ requestPolicy: "network-only" });
  }, [reexecute]);

  if (error) {
    return <DetailError onRetry={handleRetry} />;
  }

  const item = data?.contentItem ?? null;
  if (!item || item.workspaceId !== workspaceId) {
    return <ContentMissing workspaceId={workspaceId} />;
  }

  return <ContentDetailForm item={item} onUncertainOutcome={handleRetry} />;
}

function ContentDetailForm({
  item,
  onUncertainOutcome,
}: {
  item: ContentItem;
  onUncertainOutcome: () => void;
}) {
  const [{ data: workspacesData }, reexecuteWorkspaces] = useQuery({
    query: WorkspacesDocument,
    context: DEFAULT_QUERY_CONTEXT,
  });
  const permissions =
    workspacesData?.workspaces.find(
      (workspace) => workspace.id === item.workspaceId,
    )?.permissions ?? [];
  const canEdit = canEditContent(permissions);
  const showPublish = canPublishContent(item, permissions);
  const showUnpublish = canUnpublishContent(item, permissions);
  const actionNote = publicationActionNote(item, permissions);

  const [title, setTitle] = useState(item.title);
  const [visibility, setVisibility] = useState<Visibility>(item.visibility);
  const [pendingThumbnail, setPendingThumbnail] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const [publishState, publish] = useMutation(PublishContentItemDocument);
  const [unpublishState, unpublish] = useMutation(UnpublishContentItemDocument);
  const [updateState, update] = useMutation(UpdateContentItemDocument);
  const saving = updateState.fetching;
  const disabled =
    publishState.fetching || unpublishState.fetching || updateState.fetching;
  const saved = savedAt !== null;

  useEffect(() => {
    if (savedAt === null) {
      return;
    }
    const timer = setTimeout(() => setSavedAt(null), SAVED_FLASH_MS);
    return () => clearTimeout(timer);
  }, [savedAt]);

  // publishing saves the draft first so the user's edits go live with the
  // publish instead of the server's stale copy
  const saveChanges = useCallback(async (): Promise<MutationOutcome> => {
    const input: UpdateContentItemInput = {
      title: title.trim() || "Untitled content",
      visibility,
    };
    if (pendingThumbnail !== null) {
      input.thumbnail = pendingThumbnail;
    }
    const result = await update({ id: item.id, input });
    if (result.error) {
      return { ok: false, message: mutationErrorMessage(result.error) };
    }
    setPendingThumbnail(null);
    setSavedAt(Date.now());
    return { ok: true, message: null };
  }, [update, item.id, title, visibility, pendingThumbnail]);

  // one toast across the whole save+publish chain, not one per mutation
  const handlePublish = useCallback(() => {
    const toastId = toastLoading("Publishing…");
    void (async () => {
      const outcome = await saveChanges();
      if (!outcome.ok) {
        toastError(outcome.message, { id: toastId });
        return;
      }
      const result = await publish({ id: item.id });
      if (result.error) {
        toastError(mutationErrorMessage(result.error), { id: toastId });
        return;
      }
      toastSuccess("Published", { id: toastId });
    })();
  }, [saveChanges, publish, item.id]);

  const handleUnpublish = useCallback(() => {
    const toastId = toastLoading("Unpublishing…");
    void unpublish({ id: item.id }).then((result) => {
      if (result.error) {
        toastError(mutationErrorMessage(result.error), { id: toastId });
        return;
      }
      toastSuccess("Unpublished", { id: toastId });
    });
  }, [unpublish, item.id]);

  const handleSave = useCallback(() => {
    const toastId = toastLoading("Saving changes…");
    void saveChanges().then((outcome) => {
      if (outcome.ok) {
        toastSuccess("Saved", { id: toastId });
      } else {
        toastError(outcome.message, { id: toastId });
      }
    });
  }, [saveChanges]);

  const handleThumbnailChange = useCallback((dataUrl: string) => {
    setPendingThumbnail(dataUrl);
  }, []);

  const actionError =
    publishState.error ?? unpublishState.error ?? updateState.error;
  const actionErrorMessage = actionError
    ? mutationErrorMessage(actionError)
    : null;

  useEffect(() => {
    if (!actionError) {
      return;
    }
    if (actionError.graphQLErrors.length > 0) {
      if (
        actionError.graphQLErrors.some(
          (graphQLError) => graphQLError.extensions?.code === "FORBIDDEN",
        )
      ) {
        reexecuteWorkspaces({ requestPolicy: "network-only" });
      }
      return;
    }
    // network error without a GraphQL error: the server may have applied the
    // mutation, so the cached item can't be trusted — reload ground truth
    // instead of showing a possibly-wrong local state or retrying blindly
    onUncertainOutcome();
  }, [actionError, reexecuteWorkspaces, onUncertainOutcome]);

  return (
    <>
      <DetailBreadcrumb item={item} />
      <div className="grid grid-cols-1 items-start gap-lg lg:grid-cols-12">
        <ThumbnailPreview
          item={item}
          previewSrc={pendingThumbnail ?? item.thumbnail}
          canEdit={canEdit}
          disabled={disabled}
          onThumbnailChange={handleThumbnailChange}
        />
        <ContentControls
          title={title}
          onTitleChange={setTitle}
          visibility={visibility}
          onVisibilityChange={setVisibility}
          canEdit={canEdit}
          disabled={disabled}
          saving={saving}
          saved={saved}
          showPublish={showPublish}
          showUnpublish={showUnpublish}
          actionNote={actionNote}
          actionError={actionErrorMessage}
          onPublish={handlePublish}
          onUnpublish={handleUnpublish}
          onSave={handleSave}
        />
      </div>
    </>
  );
}

function DetailBreadcrumb({ item }: { item: ContentItem }) {
  const libraryHref = `/workspace/${item.workspaceId}`;
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center justify-between gap-md"
    >
      <div className="flex min-w-0 items-center gap-sm">
        <Button
          asChild
          variant="secondary"
          size="sm"
          className="rounded bg-surface-container px-sm text-label-sm"
        >
          <Link href={libraryHref}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back
          </Link>
        </Button>
        <ol className="hidden min-w-0 items-center gap-xs text-on-surface-variant sm:flex">
          <li>
            <Link
              href={libraryHref}
              className="text-body-sm transition-colors duration-state-change ease-out hover:text-on-surface"
            >
              Content library
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-4" aria-hidden="true" />
          </li>
          <li className="min-w-0">
            <span className="block truncate text-body-sm text-on-surface">
              {item.title}
            </span>
          </li>
        </ol>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-xs">
        <ContentBadges item={item} />
      </div>
    </nav>
  );
}

function SwitcherSkeleton() {
  return <Skeleton className="h-10 w-40 rounded" />;
}

function DetailSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading content"
      className="flex flex-col gap-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div className="flex items-center gap-sm">
          <Skeleton className="h-8 w-20 rounded" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-5 w-28 rounded-full" />
      </div>
      <div className="grid grid-cols-1 items-start gap-lg lg:grid-cols-12">
        <div className="flex flex-col gap-md lg:col-span-7">
          <Skeleton className="aspect-video w-full rounded-md" />
          <Skeleton className="h-20 rounded-md" />
        </div>
        <Skeleton className="min-h-[420px] rounded-md lg:col-span-5" />
      </div>
    </section>
  );
}

function DetailError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-sm rounded-md border border-outline-variant bg-surface-container-low p-xl text-center">
      <TriangleAlert
        className="size-8 text-on-surface-variant"
        aria-hidden="true"
      />
      <h2 className="font-display text-headline-md text-on-surface">
        Couldn&apos;t load content
      </h2>
      <p className="max-w-[28rem] text-body-sm text-on-surface-variant">
        Something went wrong while fetching this item. Check your connection and
        try again.
      </p>
      <Button variant="secondary" className="mt-sm" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}

function ContentMissing({ workspaceId }: { workspaceId: string }) {
  return (
    <div className="flex flex-col items-center gap-sm rounded-md border border-outline-variant bg-surface-container-low p-xl text-center">
      <TriangleAlert
        className="size-8 text-on-surface-variant"
        aria-hidden="true"
      />
      <h2 className="font-display text-headline-md text-on-surface">
        Content not found
      </h2>
      <p className="max-w-[28rem] text-body-sm text-on-surface-variant">
        This item doesn&apos;t exist in this workspace or you no longer have
        access to it.
      </p>
      <Button asChild variant="secondary" className="mt-sm">
        <Link href={`/workspace/${workspaceId}`}>Back to library</Link>
      </Button>
    </div>
  );
}
