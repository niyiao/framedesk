"use client";

import { useQuery } from "@urql/next";
import { useEffect, useRef, useState } from "react";
import { Pane } from "tweakpane";
import type { OperationContext } from "urql";

import type { Role } from "@/server/types";
import { WorkspacesDocument } from "@/shared/api/operations";
import { cn } from "@/shared/lib/utils";

// suspense-free so the panel mounts without its own Suspense boundary
const PANEL_QUERY_CONTEXT = {
  requestPolicy: "cache-first",
  suspense: false,
} as const satisfies Partial<OperationContext>;

const ROLE_OPTIONS = {
  Owner: "owner",
  Editor: "editor",
  Viewer: "viewer",
} as const;

const UPDATE_ROLE_MUTATION = `
  mutation UpdateWorkspaceRole($id: ID!, $role: Role!) {
    updateWorkspaceRole(id: $id, role: $role) {
      id
      role
    }
  }
`;

// Bypasses urql on purpose: the role is persisted server-side while the
// client cache and every mounted view stay untouched — the new role only
// shows up after a reload re-renders from the server. Returns whether the
// server accepted the change (only a failed request rejects it).
async function updateWorkspaceRole(
  workspaceId: string,
  role: Role,
): Promise<boolean> {
  try {
    const response = await fetch("/api/gql", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        query: UPDATE_ROLE_MUTATION,
        variables: { id: workspaceId, role },
      }),
    });
    const payload = (await response.json()) as {
      errors?: Array<{ message: string }>;
    };
    if (payload.errors?.[0]?.message) {
      console.error("updateWorkspaceRole failed:", payload.errors[0].message);
      return false;
    }
    return true;
  } catch (error) {
    console.error("updateWorkspaceRole request failed:", error);
    return false;
  }
}

export function SimulationPanel({ workspaceId }: { workspaceId: string }) {
  const [{ data }] = useQuery({
    query: WorkspacesDocument,
    context: PANEL_QUERY_CONTEXT,
  });

  const realRole = data?.workspaces.find(
    (workspace) => workspace.id === workspaceId,
  )?.role;

  // every environment ships the panel; NODE_ENV is inlined at build time, so
  // prod keeps it out of sight until the shortcut opts in
  const [visible, setVisible] = useState(process.env.NODE_ENV !== "production");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // Command on macOS, Control elsewhere; auto-repeat would strobe the toggle
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k" &&
        !event.repeat
      ) {
        event.preventDefault();
        setVisible((current) => !current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !realRole) {
      return;
    }

    const params: { role: Role } = { role: realRole };
    // the binding writes user picks through to params automatically, so the
    // guards track the last value sent to and accepted by the server
    let lastSent: Role = realRole;
    let serverRole: Role = realRole;

    const pane = new Pane({ container, title: "Simulation" });
    const folder = pane.addFolder({ title: "Workspace role" });
    const roleBinding = folder.addBinding(params, "role", {
      options: ROLE_OPTIONS,
    });

    const revert = () => {
      lastSent = serverRole;
      params.role = serverRole;
      roleBinding.refresh();
    };
    roleBinding.on("change", (event) => {
      // refresh() re-emits change for values already handled below
      if (event.value === lastSent) {
        return;
      }
      lastSent = event.value;
      void updateWorkspaceRole(workspaceId, event.value).then((applied) => {
        if (applied) {
          serverRole = event.value;
        } else {
          revert();
        }
      });
    });

    folder.addButton({ title: "Reset to original role" }).on("click", () => {
      lastSent = realRole;
      params.role = realRole;
      roleBinding.refresh();
      void updateWorkspaceRole(workspaceId, realRole).then((applied) => {
        if (applied) {
          serverRole = realRole;
        } else {
          revert();
        }
      });
    });

    return () => {
      pane.dispose();
      pane.element.remove();
    };
  }, [workspaceId, realRole]);

  // hidden via css rather than unmounting: the pane effect keys off
  // [workspaceId, realRole] and would never re-run to reattach the container
  return (
    <div
      className={cn("fixed left-0 bottom-0 z-50 w-64", !visible && "hidden")}
      ref={containerRef}
    />
  );
}
