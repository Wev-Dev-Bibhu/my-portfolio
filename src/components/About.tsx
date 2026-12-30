import { BadgeCheck, Code2, GraduationCap } from "lucide-react";
import { SectionHeading } from "@/components/SectionHeading";
import { PROFILE } from "@/data/portfolio";
import { useProfile } from "@/hooks/useProfile";
import { useReveal } from "@/hooks/useReveal";
import { cn } from "@/lib/utils";

const HIGHLIGHTS = [
  {
    icon: GraduationCap,
    title: "B.Tech — Electrical & Electronics",
    description: "Engineering discipline that shapes how I think about systems.",
  },
  {
    icon: Code2,
    title: "Full Stack Web Developer",
    description: "From database to pixel — PHP, Laravel, React JS and MySQL.",
  },
  {
    icon: BadgeCheck,
    title: "Keen learner, organised developer",
    description: "Always growing my knowledge and experience with every project.",
  },
];

export function About() {
  const { ref, visible } = useReveal();
  const { profile } = useProfile();

  return (
    <section id="about" className="relative py-24 sm:py-32">
      <div ref={ref} className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6 pf-reveal", visible && "pf-reveal-visible")}>
        <SectionHeading
          eyebrow="Hello there"
          title={
            <>
              I&apos;m <span className="pf-brand-text">Bibhu</span>
            </>
          }
        />

        <div className="mt-14 grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <div>
            <p className="font-manrope text-base leading-relaxed text-zinc-300 sm:text-lg">
              {PROFILE.about}
            </p>
            <p className="mt-4 font-manrope text-base leading-relaxed text-zinc-400 sm:text-lg">
              {PROFILE.aboutSecondary}
            </p>

            <ul className="mt-8 space-y-4">
              {HIGHLIGHTS.map((item) => (
                <li key={item.title} className="pf-glass flex items-start gap-4 rounded-2xl p-4">
                  <span className="pf-gradient-brand flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white">
                    <item.icon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block font-outfit text-base font-semibold text-white">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block font-manrope text-sm text-zinc-400">
                      {item.description}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-sm lg:max-w-none">
            <div
              aria-hidden
              className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-brand-orange/30 via-brand-gold/20 to-transparent blur-2xl"
            />
            <div className="pf-glass overflow-hidden rounded-[1.75rem] p-2">
              <img
                src={profile.photo || "/images/profile.jpg"}
                alt="Bibhuti Ranjan Das"
                loading="lazy"
                className="aspect-[4/5] w-full rounded-[1.4rem] object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
