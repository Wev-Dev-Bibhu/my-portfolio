import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SectionHeading } from "@/components/SectionHeading";
import { useProjects } from "@/hooks/useProjects";
import { useReveal } from "@/hooks/useReveal";
import { cn } from "@/lib/utils";

export function Projects() {
  const { ref, visible } = useReveal(0.08);
  const { projects } = useProjects();

  return (
    <section id="works" className="relative py-24 sm:py-32">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-72 w-[42rem] max-w-full -translate-x-1/2 rounded-full bg-brand-orange/10 blur-3xl"
      />
      <div ref={ref} className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6 pf-reveal", visible && "pf-reveal-visible")}>
        <SectionHeading
          eyebrow="Projects"
          title={
            <>
              I love making websites,{" "}
              <span className="pf-gradient-text">check out my latest works</span>
            </>
          }
        />

        <div className="mt-14 grid gap-6 sm:grid-cols-2">
          {projects.map((project) => (
            <a
              key={project.id}
              href={project.href}
              target="_blank"
              rel="noopener noreferrer"
              className="pf-glass pf-card-hover group overflow-hidden rounded-3xl"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-white/[0.03]">
                {project.image ? (
                  <img
                    src={project.image}
                    alt={`${project.title} website preview`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-outfit text-2xl font-bold text-zinc-600">
                    {project.title.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a1f]/80 via-transparent to-transparent" />
                {project.tag ? (
                  <Badge
                    variant="brand"
                    className="pf-glass absolute left-4 top-4 border-white/10 bg-black/40 text-white backdrop-blur-md"
                  >
                    {project.tag}
                  </Badge>
                ) : null}
              </div>

              <div className="flex items-start justify-between gap-4 p-5 sm:p-6">
                <div>
                  <h3 className="font-outfit text-xl font-semibold text-white">{project.title}</h3>
                  <p className="mt-1 font-manrope text-sm text-zinc-400">{project.description}</p>
                </div>
                <span className="pf-gradient-brand flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                  <ArrowUpRight className="h-5 w-5" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
