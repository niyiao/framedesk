import Link from "next/link";
import type { ReactNode } from "react";

export function AppHeader({
  brandHref,
  switcher,
}: {
  brandHref: string;
  switcher: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface/95">
      <div className="mx-auto flex h-16 items-center justify-between gap-md px-md sm:px-lg">
        <Link
          href={brandHref}
          className="flex min-w-0 items-center gap-sm rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span
            className="inline-flex size-8 items-center justify-center rounded bg-primary font-mono font-bold leading-none text-label-sm tracking-tighter text-on-primary"
            aria-hidden="true"
          >
            FD
          </span>
          <span className="hidden font-display text-headline-md tracking-tight text-on-surface sm:inline">
            framedesk
          </span>
        </Link>
        {switcher}
      </div>
    </header>
  );
}
