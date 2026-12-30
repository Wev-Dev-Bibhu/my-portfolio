import { Sparkles } from "lucide-react";
import { SectionHeading } from "@/components/SectionHeading";
import { useCoreSkills } from "@/hooks/useCoreSkills";
import { useReveal } from "@/hooks/useReveal";
import { cn } from "@/lib/utils";

export function CoreSkills() {
  const { ref, visible } = useReveal(0.08);
  const { skills, loading } = useCoreSkills();

  return (
    <section id="skills" className="relative py-24 sm:py-32">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-[42rem] max-w-full -translate-x-1/2 rounded-full bg-brand-orange/10 blur-3xl"
      />
      <div ref={ref} className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6 pf-reveal", visible && "pf-reveal-visible")}>
        <SectionHeading
          eyebrow="Core skills"
          title={
            <>
              What I bring to <span className="pf-gradient-text">every project</span>
            </>
          }
        />

        <div className="mt-14">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="pf-glass h-24 animate-pulse rounded-2xl" />
              ))}
            </div>
          ) : skills.length === 0 ? (
            <div className="pf-glass rounded-3xl p-10 text-center">
              <p className="font-outfit text-base font-semibold text-white">Core skills coming soon</p>
              <p className="mt-1 font-manrope text-sm text-zinc-400">
                Skills will be added here shortly.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {skills.map((skill, index) => (
                <article key={skill.id} className="pf-glass pf-card-hover rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="pf-gradient-brand flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white">
                        <Sparkles className="h-4 w-4" />
                      </span>
                      <h3 className="font-outfit text-base font-semibold text-white">{skill.name}</h3>
                    </div>
                    <span className="font-outfit text-sm font-bold text-brand-orange">{skill.level}%</span>
                  </div>
                  <div className="pf-skill-track mt-4 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="pf-skill-fill pf-gradient-brand h-full rounded-full transition-[width] duration-1000 ease-out"
                      style={{ width: visible ? `${skill.level}%` : "0%", transitionDelay: `${index * 70}ms` }}
                    />
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
