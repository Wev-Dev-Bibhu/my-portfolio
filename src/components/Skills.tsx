import { SectionHeading } from "@/components/SectionHeading";
import { SKILLS } from "@/data/portfolio";
import { useReveal } from "@/hooks/useReveal";
import { cn } from "@/lib/utils";

export function Skills() {
  const { ref, visible } = useReveal(0.1);

  return (
    <section id="skills" className="relative py-24 sm:py-32">
      <div ref={ref} className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6 pf-reveal", visible && "pf-reveal-visible")}>
        <SectionHeading
          eyebrow="What I work with"
          title="My Coding Skills"
          description="The tools and languages I reach for when building for the web."
        />

        <div className="mt-14 grid gap-x-10 gap-y-6 md:grid-cols-2">
          {SKILLS.map((skill, index) => (
            <div key={skill.name} className="pf-glass rounded-2xl px-5 py-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-outfit text-sm font-semibold text-white sm:text-base">
                  {skill.name}
                </span>
                <span className="font-manrope text-sm font-medium text-brand-orange">
                  {skill.level}%
                </span>
              </div>
              <div
                className="pf-skill-track"
                role="progressbar"
                aria-valuenow={skill.level}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${skill.name} proficiency`}
              >
                <div
                  className="pf-skill-fill"
                  style={{
                    width: visible ? `${skill.level}%` : "0%",
                    transitionDelay: `${index * 90}ms`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
