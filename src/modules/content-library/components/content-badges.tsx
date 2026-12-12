import {
  CircleAlert,
  CircleCheck,
  Clock,
  FilePen,
  Globe,
  Lock,
} from "lucide-react";

import type { ContentItem } from "@/server/types";
import { Badge } from "@/shared/ui/badge";

export function ContentBadges({ item }: { item: ContentItem }) {
  return (
    <div className="flex flex-wrap items-center gap-xs">
      <VisibilityBadge visibility={item.visibility} />
      <PublicationBadge status={item.publicationStatus} />
      {item.processingStatus !== "ready" && (
        <ProcessingBadge status={item.processingStatus} />
      )}
    </div>
  );
}

function VisibilityBadge({
  visibility,
}: {
  visibility: ContentItem["visibility"];
}) {
  const Icon = visibility === "public" ? Globe : Lock;
  return (
    <Badge variant="default" role="status">
      <Icon className="size-3.5" aria-hidden="true" />
      {visibility === "public" ? "Public" : "Private"}
    </Badge>
  );
}

function PublicationBadge({
  status,
}: {
  status: ContentItem["publicationStatus"];
}) {
  if (status === "published") {
    return (
      <Badge variant="success" role="status">
        <CircleCheck className="size-3.5" aria-hidden="true" />
        Published
      </Badge>
    );
  }
  return (
    <Badge variant="muted" role="status">
      <FilePen className="size-3.5" aria-hidden="true" />
      Unpublished
    </Badge>
  );
}

function ProcessingBadge({
  status,
}: {
  status: ContentItem["processingStatus"];
}) {
  if (status === "processing") {
    return (
      <Badge variant="warning" role="status">
        <Clock className="size-3.5" aria-hidden="true" />
        Processing
      </Badge>
    );
  }
  return (
    <Badge variant="error" role="status">
      <CircleAlert className="size-3.5" aria-hidden="true" />
      Failed
    </Badge>
  );
}
