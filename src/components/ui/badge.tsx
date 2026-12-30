import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Badge — counts and labels. Status variants (success / warning / info / danger / neutral / brand) come in three
 * tones: `soft` (default — tinted background), `outline` (border + text only) and `solid` (filled).
 * For workflow statuses prefer <StatusBadge status={...} /> so the same status is always the same colour.
 */
const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
        secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive: "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline: "text-foreground",
        // Status variants (Forma style) — colour is never the only cue, keep a label.
        success: "border-success-border bg-success-subtle text-success-text",
        warning: "border-warning-border bg-warning-subtle text-warning-text",
        info: "border-info-border bg-info-subtle text-info-text",
        danger: "border-destructive-border bg-destructive-subtle text-destructive-text",
        neutral: "border-border bg-surface-subtle text-foreground-secondary",
        brand: "border-primary/30 bg-primary-subtle text-primary-text",
        /** Alias of `brand` (kept for code migrated from ui-common-components). */
        primary: "border-primary/30 bg-primary-subtle text-primary-text",
      },
      tone: {
        soft: "",
        outline: "bg-transparent",
        solid: "border-transparent",
      },
    },
    compoundVariants: [
      { variant: "success", tone: "solid", className: "bg-success text-success-foreground" },
      { variant: "warning", tone: "solid", className: "bg-warning text-warning-foreground" },
      { variant: "info", tone: "solid", className: "bg-info text-info-foreground" },
      { variant: "danger", tone: "solid", className: "bg-destructive text-destructive-foreground" },
      { variant: "neutral", tone: "solid", className: "bg-foreground text-background" },
      { variant: "brand", tone: "solid", className: "bg-primary text-primary-foreground" },
      { variant: "primary", tone: "solid", className: "bg-primary text-primary-foreground" },
      { variant: "neutral", tone: "outline", className: "text-foreground-secondary" },
    ],
    defaultVariants: {
      variant: "default",
      tone: "soft",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, tone, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant, tone }), className)} {...props} />;
}

export { Badge, badgeVariants };
