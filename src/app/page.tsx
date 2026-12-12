import { redirect } from "next/navigation";

import { readDb } from "@/server/db";

// the redirect target depends on live db state
export const dynamic = "force-dynamic";

export default async function Home() {
  const db = await readDb();
  const [firstWorkspace] = db.workspaces;
  if (!firstWorkspace) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-sm p-lg">
        <h1 className="font-display text-headline-md text-on-surface">
          No workspaces yet
        </h1>
        <p className="text-body-sm text-on-surface-variant">
          Seed the database to start using framedesk.
        </p>
      </main>
    );
  }
  redirect(`/workspace/${firstWorkspace.id}`);
}
