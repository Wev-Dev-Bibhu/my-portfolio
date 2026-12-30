import { ArrowRight, Download, Sparkles } from "lucide-react";
import { useProfile } from "@/hooks/useProfile";

export function Hero() {
  const { profile } = useProfile();

  return (
    <section id="top" className="pf-hero-glow pf-noise relative isolate overflow-hidden">
      {/* Background photo from the original site, faded into the navy hero */}
      <div
        aria-hidden
        className="pf-hero-photo absolute inset-0 -z-10 bg-cover bg-center"
        style={{ backgroundImage: "url(/images/bakground.webp)" }}
      />
      <div aria-hidden className="pf-hero-fade absolute inset-0 -z-10" />
      <div aria-hidden className="pf-grid-bg absolute inset-0 -z-10" />
      <div
        aria-hidden
        className="pf-chev-watermark pointer-events-none absolute -right-6 top-24 -z-10 hidden select-none text-[18rem] leading-none lg:block"
      >
        BRD
      </div>

      <div className="mx-auto flex min-h-[100svh] w-full max-w-6xl flex-col justify-center px-4 pb-20 pt-28 sm:px-6">
        <div className="max-w-3xl">
          <div className="pf-glass inline-flex items-center gap-2 rounded-full px-4 py-1.5">
            <span className="pf-ring-pulse h-2 w-2 rounded-full bg-brand-orange" />
            <Sparkles className="h-3.5 w-3.5 text-brand-orange" />
            <span className="font-outfit text-xs font-semibold uppercase tracking-[0.2em] text-zinc-200">
              Welcome to my portfolio
            </span>
          </div>

          <h1 className="mt-6 font-outfit text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl">
            I&apos;m{" "}
            <span className="pf-gradient-text">Bibhuti Ranjan Das</span>
            <span className="mt-2 block text-2xl font-semibold leading-snug text-zinc-300 sm:text-3xl md:text-4xl">
              A <span className="font-instrument italic text-brand-orange">B.Tech</span> Electrical &amp;
              Electronics Engineer and Full Stack Web Developer as well.
            </span>
          </h1>

          <p className="mt-6 max-w-xl font-manrope text-base leading-relaxed text-zinc-400 sm:text-lg">
            A keen learner and an organised developer — I build clean, fast and reliable web
            experiences. Check out some of my recent works below.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={profile.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="pf-btn-primary"
            >
              Hire Me
              <ArrowRight className="h-4 w-4" />
            </a>
            <a href={profile.resume} target="_blank" rel="noopener noreferrer" className="pf-btn-ghost">
              <Download className="h-4 w-4" />
              Resume
            </a>
          </div>

          <dl className="mt-12 grid max-w-lg grid-cols-3 gap-4">
            {[
              { value: "10+", label: "Technologies" },
              { value: "5", label: "Live Projects" },
              { value: "Full Stack", label: "Web Developer" },
            ].map((stat) => (
              <div key={stat.label} className="pf-glass rounded-2xl px-4 py-3">
                <dt className="font-outfit text-lg font-bold text-white sm:text-xl">{stat.value}</dt>
                <dd className="font-manrope text-xs text-zinc-400 sm:text-sm">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
