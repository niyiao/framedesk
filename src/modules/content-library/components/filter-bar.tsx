"use client";

import { FilterX, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  CONTENT_TYPE_FILTER_OPTIONS,
  type FilterOption,
  hasActiveContentFilters,
  STATUS_FILTER_OPTIONS,
  UPDATED_FILTER_OPTIONS,
  VISIBILITY_FILTER_OPTIONS,
} from "../lib/filters";
import { type ContentFilters, DEFAULT_CONTENT_FILTERS } from "../types";

const SEARCH_DEBOUNCE_MS = 250;

export function FilterBar({
  filters,
  onFiltersChange,
}: {
  filters: ContentFilters;
  onFiltersChange: (patch: Partial<ContentFilters>) => void;
}) {
  const [searchText, setSearchText] = useState(filters.q);

  // keep the input in sync when the URL changes outside the input (reset, clear)
  useEffect(() => {
    setSearchText((prev) => (prev === filters.q ? prev : filters.q));
  }, [filters.q]);

  // push debounced input changes to the URL
  useEffect(() => {
    if (searchText === filters.q) {
      return;
    }
    const timer = setTimeout(() => {
      onFiltersChange({ q: searchText.trim() });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText, filters.q, onFiltersChange]);

  return (
    <section
      aria-label="Search and filter content"
      className="flex flex-col gap-md"
    >
      <div className="grid grid-cols-1 items-center gap-sm lg:grid-cols-12">
        <search className="relative flex w-full items-center lg:col-span-4">
          <Search
            className="pointer-events-none absolute left-3 size-[18px] text-on-surface-variant"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Search content by title"
            placeholder="Search by title..."
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            className="pl-10"
          />
        </search>
        <div className="flex flex-wrap items-center justify-end gap-xs sm:gap-sm lg:col-span-8">
          {hasActiveContentFilters(filters) && (
            <Button
              variant="ghost"
              size="sm"
              className="mr-auto px-0 text-label-sm text-on-surface-variant hover:bg-transparent hover:text-on-surface sm:px-sm sm:text-body-sm lg:mr-0"
              onClick={() => onFiltersChange(DEFAULT_CONTENT_FILTERS)}
            >
              <FilterX className="size-3.5" aria-hidden="true" />
              Clear filters
            </Button>
          )}
          <FilterSelect
            ariaLabel="Filter by content type"
            value={filters.type}
            options={CONTENT_TYPE_FILTER_OPTIONS}
            onChange={(type) => onFiltersChange({ type })}
          />
          <FilterSelect
            ariaLabel="Filter by visibility status"
            value={filters.visibility}
            options={VISIBILITY_FILTER_OPTIONS}
            onChange={(visibility) => onFiltersChange({ visibility })}
          />
          <FilterSelect
            ariaLabel="Filter by last updated"
            value={filters.updated}
            options={UPDATED_FILTER_OPTIONS}
            onChange={(updated) => onFiltersChange({ updated })}
          />
          <FilterSelect
            ariaLabel="Filter by processing status"
            value={filters.status}
            options={STATUS_FILTER_OPTIONS}
            onChange={(status) => onFiltersChange({ status })}
          />
        </div>
      </div>
    </section>
  );
}

function FilterSelect<V extends string>({
  value,
  options,
  ariaLabel,
  onChange,
}: {
  value: V;
  options: FilterOption<V>[];
  ariaLabel: string;
  onChange: (value: V) => void;
}) {
  const selected = options.find((option) => option.value === value);

  return (
    <Select value={value} onValueChange={(next) => onChange(next as V)}>
      <SelectTrigger
        aria-label={ariaLabel}
        className="justify-end rounded border-0 bg-transparent px-0 py-sm text-right text-label-sm text-on-surface-variant transition-colors duration-state-change ease-out hover:text-on-surface focus-visible:ring-1 focus-visible:ring-primary data-[state=open]:text-on-surface sm:px-sm sm:text-body-sm [&>span]:text-right"
      >
        <SelectValue>{selected?.label}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
