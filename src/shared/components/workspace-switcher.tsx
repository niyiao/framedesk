"use client";

import { useQuery } from "@urql/next";
import { Check, ChevronsUpDown } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { DEFAULT_QUERY_CONTEXT } from "@/shared/api/graphql";
import { WorkspacesDocument } from "@/shared/api/operations";
import { roleLabel } from "@/shared/lib/content";
import { Badge } from "@/shared/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

export function WorkspaceSwitcher({ workspaceId }: { workspaceId: string }) {
  const router = useRouter();
  const [{ data }] = useQuery({
    query: WorkspacesDocument,
    context: DEFAULT_QUERY_CONTEXT,
  });
  const workspaces = data?.workspaces ?? [];
  const active = workspaces.find((workspace) => workspace.id === workspaceId);

  const handleSelect = useCallback(
    (id: string) => {
      router.push(`/workspace/${id}`);
    },
    [router],
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Switch workspace"
          className="inline-flex max-w-full items-center gap-sm rounded border border-outline-variant bg-surface-container px-sm py-xs transition-colors duration-state-change ease-out hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-md"
        >
          <span className="flex min-w-0 flex-col items-start text-left">
            <span className="max-w-[140px] truncate text-label-sm leading-tight text-on-surface sm:max-w-none">
              {active?.name ?? "Select workspace"}
            </span>
            <span className="text-label-sm leading-tight text-on-surface-variant">
              {active ? roleLabel(active.role) : "—"}
            </span>
          </span>
          <ChevronsUpDown
            className="size-4 shrink-0 text-on-surface-variant sm:size-[18px]"
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 sm:w-80">
        <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {workspaces.map((workspace) => {
          const isActive = workspace.id === workspaceId;
          return (
            <DropdownMenuItem
              key={workspace.id}
              onSelect={() => handleSelect(workspace.id)}
              className="justify-between gap-sm"
            >
              <span className="flex min-w-0 items-center gap-sm">
                {isActive ? (
                  <Check
                    className="size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                ) : (
                  <span className="size-4 shrink-0" aria-hidden="true" />
                )}
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-on-surface">
                    {workspace.name}
                  </span>
                  <span className="text-label-sm text-on-surface-variant">
                    {roleLabel(workspace.role)}
                  </span>
                </span>
              </span>
              <Badge
                variant="outline"
                className="ml-auto shrink-0 font-mono text-mono-sm tabular-nums"
              >
                {workspace.itemCount} items
              </Badge>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
