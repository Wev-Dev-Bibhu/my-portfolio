import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SOCIALS } from "@/data/portfolio";
import { SocialIcon } from "@/components/SocialIcons";

/**
 * The original site's floating social rail (right edge on desktop). Each icon uses the
 * brand hover colour defined in src/data/portfolio.ts.
 */
export function SocialRail() {
  return (
    <div className="pointer-events-none fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-3 lg:flex">
      {SOCIALS.map((social) => (
        <Tooltip key={social.label} delayDuration={100}>
          <TooltipTrigger asChild>
            <a
              href={social.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={social.label}
              className="pf-glass pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full text-zinc-300 transition-all duration-300 hover:-translate-y-0.5 hover:text-white"
              style={{ ["--social-color" as string]: social.color }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = social.color;
                e.currentTarget.style.borderColor = social.color;
                e.currentTarget.style.boxShadow = `0 0 24px -4px ${social.color}`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "";
                e.currentTarget.style.borderColor = "";
                e.currentTarget.style.boxShadow = "";
              }}
            >
              <SocialIcon icon={social.icon} className="h-[18px] w-[18px]" />
            </a>
          </TooltipTrigger>
          <TooltipContent side="left" className="font-outfit text-xs font-semibold tracking-wide">
            {social.label}
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
