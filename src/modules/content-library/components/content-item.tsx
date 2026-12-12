import Image from "next/image";
import Link from "next/link";

import type { ContentItem as TContentItem } from "@/server/types";
import { ContentBadges } from "@/shared/components/content-badges";
import { contentTypeLabel, formatTimeAgo } from "@/shared/lib/content";
import { contentHref } from "../lib/filters";

export function ContentItem({
  item,
  workspaceId,
}: {
  item: TContentItem;
  workspaceId: string;
}) {
  return (
    <Link
      href={contentHref(workspaceId, item.id)}
      className="group relative flex items-center justify-between gap-md py-md transition-colors duration-state-change ease-out hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:block md:aspect-video md:overflow-hidden md:rounded-md md:border md:border-outline-variant md:bg-surface-container md:py-0 md:hover:border-outline md:hover:bg-transparent"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-xs md:absolute md:inset-x-0 md:bottom-0 md:z-10 md:h-[48%] md:justify-end md:bg-gradient-to-t md:from-surface md:via-surface/85 md:to-transparent md:p-md md:gap-sm">
        <div className="flex flex-col gap-xs">
          <h2 className="text-title-md text-balance text-on-surface">
            {item.title}
          </h2>
          <p className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
            Updated {formatTimeAgo(item.lastUpdated)} ·{" "}
            {contentTypeLabel(item.contentType)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-xs pt-xs md:pt-0">
          <ContentBadges item={item} />
        </div>
      </div>
      <span className="relative block size-27 shrink-0 overflow-hidden rounded border border-outline-variant bg-surface-container md:absolute md:inset-0 md:z-0 md:h-auto md:w-auto md:overflow-visible md:rounded-none md:border-0 md:bg-transparent">
        <Image
          src={item.thumbnail}
          alt={item.title}
          fill
          sizes="(min-width: 1024px) 394px, (min-width: 768px) 45vw, 108px"
          className="object-cover transition-transform duration-surface-enter ease-surface-enter md:group-hover:scale-[1.02]"
        />
      </span>
    </Link>
  );
}
