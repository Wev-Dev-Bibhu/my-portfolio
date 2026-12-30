import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { About } from "@/components/About";
import { Work } from "@/components/Work";
import { Projects } from "@/components/Projects";
import { CoreSkills } from "@/components/CoreSkills";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { SocialRail } from "@/components/SocialRail";
import { useTheme } from "@/hooks/useTheme";

export default function PortfolioPage() {
  // Keep the <html> class / data attribute in sync with the stored theme on first paint.
  useTheme();

  return (
    <div className="min-h-screen bg-[var(--pf-bg)] font-sans text-foreground">
      <Navbar />
      <main>
        <Hero />
        <About />
        <Work />
        <Projects />
        <CoreSkills />
        <Contact />
      </main>
      <Footer />
      <SocialRail />
    </div>
  );
}
