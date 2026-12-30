import { Briefcase, Building2, CalendarDays, GraduationCap, MapPin } from "lucide-react";
import { SectionHeading } from "@/components/SectionHeading";
import { useWork } from "@/hooks/useWork";
import { useReveal } from "@/hooks/useReveal";
import { cn } from "@/lib/utils";

export function Work() {
  const { ref, visible } = useReveal(0.08);
  const { work, loading } = useWork();

  return (
    <section id="work" className="relative py-24 sm:py-32">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-[42rem] max-w-full -translate-x-1/2 rounded-full bg-brand-gold/10 blur-3xl"
      />
      <div ref={ref} className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6 pf-reveal", visible && "pf-reveal-visible")}>
        <SectionHeading
          eyebrow="Work"
          title={
            <>
              My <span className="pf-gradient-text">internships &amp; employment</span>
            </>
          }
        />

        <div className="mt-14">
          {loading ? (
            <div className="space-y-4">
              {[0, 1].map((i) => (
                <div key={i} className="pf-glass h-32 animate-pulse rounded-3xl" />
              ))}
            </div>
          ) : work.length === 0 ? (
            <div className="pf-glass rounded-3xl p-10 text-center">
              <p className="font-outfit text-base font-semibold text-white">Work history coming soon</p>
              <p className="mt-1 font-manrope text-sm text-zinc-400">
                Internships and employment details will be added here shortly.
              </p>
            </div>
          ) : (
            <ol className="relative space-y-6 before:absolute before:left-[19px] before:top-2 before:h-[calc(100%-1rem)] before:w-px before:bg-gradient-to-b before:from-brand-orange/50 before:via-brand-gold/30 before:to-transparent sm:before:left-[23px]">
              {work.map((item) => {
                const isEmployment = item.kind === "Employment";
                const Icon = isEmployment ? Briefcase : GraduationCap;
                return (
                  <li key={item.id} className="relative pl-12 sm:pl-16">
                    <span className="pf-gradient-brand absolute left-0 top-5 flex h-10 w-10 items-center justify-center rounded-full text-white shadow-[0_8px_24px_-8px_rgba(255,138,0,0.8)] sm:h-12 sm:w-12">
                      <Icon className="h-5 w-5" />
                    </span>

                    <article className="pf-glass pf-card-hover rounded-3xl p-5 sm:p-6">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 font-outfit text-[11px] font-semibold uppercase tracking-wider",
                            isEmployment
                              ? "border-brand-orange/30 bg-brand-orange/10 text-brand-orange"
                              : "border-brand-gold/30 bg-brand-gold/10 text-brand-gold",
                          )}
                        >
                          {item.kind}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-manrope text-xs text-zinc-400">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {item.start_date} — {item.end_date || "Present"}
                        </span>
                      </div>

                      <h3 className="mt-3 font-outfit text-xl font-semibold text-white">{item.role}</h3>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-manrope text-sm text-zinc-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Building2 className="h-4 w-4 text-zinc-500" />
                          {item.company}
                        </span>
                        {item.location ? (
                          <span className="inline-flex items-center gap-1.5 text-zinc-400">
                            <MapPin className="h-4 w-4 text-zinc-500" />
                            {item.location}
                          </span>
                        ) : null}
                      </div>

                      {item.description ? (
                        <p className="mt-3 whitespace-pre-line font-manrope text-sm leading-relaxed text-zinc-400">
                          {item.description}
                        </p>
                      ) : null}
                    </article>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
