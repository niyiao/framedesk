import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type * as React from "react";

import { cn } from "@/shared/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full font-medium text-label-sm transition-colors duration-state-change ease-out [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border border-outline-variant bg-surface-container-high text-on-surface",
        muted:
          "border border-outline-variant bg-surface-container text-on-surface-variant",
        success: "bg-success text-on-success",
        warning: "bg-warning text-on-warning",
        error: "bg-error text-on-error",
        outline:
          "border border-outline-variant bg-surface-container-low text-on-surface-variant",
      },
      size: {
        default: "gap-xs px-sm py-xs",
        sm: "gap-0.5 px-1.5 py-0.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Badge({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
