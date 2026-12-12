import type { Metadata } from "next";

import { ContentLibrary } from "@/modules/content-library";

export const metadata: Metadata = {
  title: "Content library",
};

export default async function WorkspacePage({
  params,
}: PageProps<"/workspace/[wid]">) {
  const { wid } = await params;
  return <ContentLibrary workspaceId={wid} />;
}
