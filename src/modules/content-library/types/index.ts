import type {
  ContentItem,
  ContentType,
  ProcessingStatus,
  Visibility,
} from "@/server/types";

export type ContentFilterValue<T extends string> = "all" | T;

export type ContentFilters = {
  q: string;
  type: ContentFilterValue<ContentType>;
  visibility: ContentFilterValue<Visibility>;
  updated: ContentFilterValue<"24h" | "7d" | "30d">;
  status: ContentFilterValue<ProcessingStatus>;
};

export const DEFAULT_CONTENT_FILTERS: ContentFilters = {
  q: "",
  type: "all",
  visibility: "all",
  updated: "all",
  status: "all",
};

export type ContentItemView = ContentItem;
