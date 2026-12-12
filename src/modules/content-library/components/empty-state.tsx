import { FilterX } from "lucide-react";

import { Button } from "@/shared/ui/button";

export function EmptyState({ onClearFilters }: { onClearFilters: () => void }) {
  return (
    <div className="flex flex-col items-center gap-sm rounded-md border border-outline-variant bg-surface-container-low p-xl text-center">
      <FilterX className="size-8 text-on-surface-variant" aria-hidden="true" />
      <h2 className="font-display text-headline-md text-on-surface">
        No matching content
      </h2>
      <p className="max-w-md text-body-sm text-on-surface-variant">
        No items match your current search or filter criteria in this workspace.
      </p>
      <Button variant="secondary" className="mt-sm" onClick={onClearFilters}>
        Clear filters
      </Button>
    </div>
  );
}
