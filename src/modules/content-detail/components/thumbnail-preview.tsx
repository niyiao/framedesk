"use client";

import { ImagePlus } from "lucide-react";
import Image from "next/image";
import { type ChangeEvent, useRef } from "react";
import { contentTypeLabel, formatTimeAgo } from "@/shared/lib/content";
import { Button } from "@/shared/ui/button";
import type { ContentDetailView } from "../api/operations";

const PROCESSING_LABELS: Record<ContentDetailView["processingStatus"], string> =
  {
    processing: "Processing",
    ready: "Ready",
    failed: "Failed",
  };

export function ThumbnailPreview({
  item,
  previewSrc,
  canEdit,
  disabled,
  onThumbnailChange,
}: {
  item: ContentDetailView;
  previewSrc: string;
  canEdit: boolean;
  disabled: boolean;
  onThumbnailChange: (dataUrl: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // reset so picking the same file twice fires another change event
    event.target.value = "";
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onThumbnailChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <section
      aria-label="Media preview"
      className="flex flex-col gap-md lg:col-span-7"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-md border border-outline-variant bg-surface-container">
        <Image
          src={previewSrc}
          alt={item.title}
          fill
          priority
          sizes="(min-width: 1024px) 560px, 100vw"
          className="object-cover"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-sm rounded-md border border-outline-variant bg-surface-container-low p-md">
        <div className="flex flex-col gap-xs">
          <span className="text-label-lg text-on-surface">Thumbnail</span>
          <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
            {contentTypeLabel(item.contentType)} · Updated{" "}
            {formatTimeAgo(item.lastUpdated)} ·{" "}
            {PROCESSING_LABELS[item.processingStatus]}
          </span>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          aria-label="Choose replacement thumbnail"
          className="sr-only"
          disabled={!canEdit || disabled}
          onChange={handleFileChange}
        />
        <Button
          variant="secondary"
          size="sm"
          className="rounded px-sm text-label-sm"
          disabled={!canEdit || disabled}
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus className="size-4" aria-hidden="true" />
          Replace thumbnail
        </Button>
      </div>
    </section>
  );
}
