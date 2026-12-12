"use client";

import { useQuery } from "@urql/next";
import { TriangleAlert } from "lucide-react";
import { Suspense, useCallback, useMemo } from "react";
import { DEFAULT_QUERY_CONTEXT } from "@/shared/api/graphql";
import { AppHeader } from "@/shared/components/app-header";
import { WorkspaceSwitcher } from "@/shared/components/workspace-switcher";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { WorkspaceContentDocument } from "../api/operations";
import { useContentFilters } from "../hooks/use-content-filters";
import { applyContentFilters } from "../lib/filters";
import { type ContentFilters, DEFAULT_CONTENT_FILTERS } from "../types";
import { ContentItem } from "./content-item";
import { EmptyState } from "./empty-state";
import { FilterBar } from "./filter-bar";

export function ContentLibrary({ workspaceId }: { workspaceId: string }) {
  const { filters, setFilters } = useContentFilters();

  const handleClearFilters = useCallback(() => {
    setFilters(DEFAULT_CONTENT_FILTERS);
  }, [setFilters]);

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
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-lg px-md py-lg sm:px-lg sm:py-xl">
        <div className="flex flex-col justify-between gap-sm border-b border-outline-variant pb-md sm:flex-row sm:items-end">
          <div className="flex flex-col gap-xs">
            <h1 className="font-display text-headline-lg text-balance text-on-surface">
              Content library
            </h1>
            <p className="text-body-sm text-on-surface-variant">
              Manage, publish, and distribute media assets across your active
              workspace.
            </p>
          </div>
        </div>

        <FilterBar filters={filters} onFiltersChange={setFilters} />

        <Suspense fallback={<ContentLoading />}>
          <WorkspaceContent
            workspaceId={workspaceId}
            filters={filters}
            onClearFilters={handleClearFilters}
          />
        </Suspense>
      </main>
    </div>
  );
}

function WorkspaceContent({
  workspaceId,
  filters,
  onClearFilters,
}: {
  workspaceId: string;
  filters: ContentFilters;
  onClearFilters: () => void;
}) {
  const [{ data: contentData, error: contentError }, reexecuteContent] =
    useQuery({
      query: WorkspaceContentDocument,
      variables: { workspaceId },
      context: DEFAULT_QUERY_CONTEXT,
    });

  const items = contentData?.workspace?.items ?? [];
  const filteredItems = useMemo(
    () => applyContentFilters(items, filters),
    [items, filters],
  );

  const handleRetry = useCallback(() => {
    reexecuteContent({ requestPolicy: "network-only" });
  }, [reexecuteContent]);

  if (contentError) {
    return <ContentError onRetry={handleRetry} />;
  }

  if (!contentData?.workspace) {
    return <WorkspaceMissing onRetry={handleRetry} />;
  }

  return (
    <>
      <p className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
        {filteredItems.length} shown · {items.length} total
      </p>
      {filteredItems.length === 0 ? (
        <EmptyState
          mode={items.length === 0 ? "no-items" : "no-matches"}
          onClearFilters={onClearFilters}
        />
      ) : (
        <div className="flex flex-col divide-y divide-outline-variant border-y border-outline-variant md:grid md:grid-cols-2 md:divide-y-0 md:border-0 md:gap-lg lg:grid-cols-3">
          {filteredItems.map((item) => (
            <ContentItem key={item.id} item={item} workspaceId={workspaceId} />
          ))}
        </div>
      )}
    </>
  );
}

function SwitcherSkeleton() {
  return <Skeleton className="h-10 w-40 rounded" />;
}

function ContentLoading() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading content"
      className="flex flex-col divide-y divide-outline-variant border-y border-outline-variant md:grid md:grid-cols-2 md:divide-y-0 md:border-0 md:gap-lg lg:grid-cols-3"
    >
      {Array.from({ length: 6 }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static placeholder items, never reordered
        <ContentItemSkeleton key={index} />
      ))}
    </section>
  );
}

function ContentItemSkeleton() {
  return (
    <div className="relative flex items-center justify-between gap-md py-md md:block md:aspect-video md:overflow-hidden md:rounded-md md:border md:border-outline-variant md:py-0">
      <div className="flex min-w-0 flex-1 flex-col gap-xs md:absolute md:inset-x-0 md:bottom-0 md:z-10 md:h-[48%] md:justify-end md:bg-gradient-to-t md:from-surface md:via-surface/85 md:to-transparent md:p-md md:gap-sm">
        <Skeleton className="h-5 w-3/5" />
        <Skeleton className="h-4 w-2/5" />
        <Skeleton className="h-5 w-24 rounded-full" />
      </div>
      <Skeleton className="size-[108px] rounded md:absolute md:inset-0 md:h-auto md:w-auto md:rounded-md" />
    </div>
  );
}

function ContentError({ onRetry }: { onRetry: () => void }) {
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
        Something went wrong while fetching this workspace. Check your
        connection and try again.
      </p>
      <Button variant="secondary" className="mt-sm" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}

function WorkspaceMissing({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-sm rounded-md border border-outline-variant bg-surface-container-low p-xl text-center">
      <TriangleAlert
        className="size-8 text-on-surface-variant"
        aria-hidden="true"
      />
      <h2 className="font-display text-headline-md text-on-surface">
        Workspace not found
      </h2>
      <p className="max-w-[28rem] text-body-sm text-on-surface-variant">
        This workspace doesn&apos;t exist or you no longer have access to it.
        Switch to another workspace from the header.
      </p>
      <Button variant="secondary" className="mt-sm" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}
