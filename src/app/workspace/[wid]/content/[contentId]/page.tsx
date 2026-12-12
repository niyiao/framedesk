import type { Metadata } from "next";

import { ContentDetail } from "@/modules/content-detail";

export const metadata: Metadata = {
  title: "Content detail",
};

export default async function ContentDetailPage({
  params,
}: PageProps<"/workspace/[wid]/content/[contentId]">) {
  const { wid, contentId } = await params;
  return <ContentDetail workspaceId={wid} contentId={contentId} />;
}
