import { Heart } from "lucide-react";
import { PROFILE, SOCIALS } from "@/data/portfolio";
import { SocialIcon } from "@/components/SocialIcons";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative border-t border-white/5 bg-background/80">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-6 px-4 py-8 sm:px-6 md:flex-row">
        <p className="font-manrope text-sm text-zinc-400">
          © {year} <span className="font-outfit font-semibold text-white">{PROFILE.name}</span>. All Rights
          Reserved.
        </p>

        <div className="flex items-center gap-2">
          {SOCIALS.map((social) => (
            <a
              key={social.label}
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={social.label}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-300 transition-colors hover:border-brand-orange/50 hover:text-brand-orange"
            >
              <SocialIcon icon={social.icon} className="h-4 w-4" />
            </a>
          ))}
        </div>

        <p className="inline-flex items-center gap-1.5 font-manrope text-xs text-zinc-500">
          Built with <Heart className="h-3.5 w-3.5 fill-brand-gold text-brand-gold" /> React, Tailwind
          &amp; shadcn/ui
        </p>
      </div>
    </footer>
  );
}
