import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  align?: "left" | "center";
  className?: string;
};

export function SectionHeading({ eyebrow, title, description, align = "center", className }: Props) {
  return (
    <div className={cn(align === "center" ? "text-center" : "text-left", className)}>
      <p className="font-outfit text-xs font-semibold uppercase tracking-[0.25em] text-brand-orange">{eyebrow}</p>
      <h2 className="mt-3 font-outfit text-3xl font-bold tracking-tight text-white sm:text-4xl md:text-5xl">
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "mt-4 font-manrope text-base text-zinc-400",
            align === "center" && "mx-auto max-w-2xl",
          )}
        >
          {description}
        </p>
      ) : null}
      {align === "center" ? (
        <div className="mx-auto mt-6 h-px w-24 bg-gradient-to-r from-transparent via-brand-orange to-transparent sm:w-40" />
      ) : null}
    </div>
  );
}
