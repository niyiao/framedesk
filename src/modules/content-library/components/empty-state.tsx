import { FilterX, Inbox } from "lucide-react";

import { Button } from "@/shared/ui/button";

export function EmptyState({
  mode,
  onClearFilters,
}: {
  mode: "no-items" | "no-matches";
  onClearFilters: () => void;
}) {
  if (mode === "no-items") {
    return (
      <Panel>
        <Inbox className="size-8 text-on-surface-variant" aria-hidden="true" />
        <h2 className="font-display text-headline-md text-on-surface">
          No content yet
        </h2>
        <p className="max-w-[28rem] text-body-sm text-on-surface-variant">
          This workspace currently has no items.
        </p>
      </Panel>
    );
  }

  return (
    <Panel>
      <FilterX className="size-8 text-on-surface-variant" aria-hidden="true" />
      <h2 className="font-display text-headline-md text-on-surface">
        No matching content
      </h2>
      <p className="max-w-[28rem] text-body-sm text-on-surface-variant">
        No items match your current search or filter criteria in this workspace.
      </p>
      <Button variant="secondary" className="mt-sm" onClick={onClearFilters}>
        Clear filters
      </Button>
    </Panel>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-sm text-center">
      {children}
    </div>
  );
}
