import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { About } from "@/components/About";
import { Projects } from "@/components/Projects";
import { Skills } from "@/components/Skills";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { SocialRail } from "@/components/SocialRail";
import { useTheme } from "@/hooks/useTheme";

export default function App() {
  // Keep the <html> class / data attribute in sync with the stored theme on first paint.
  useTheme();

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-[var(--pf-bg)] font-sans text-foreground">
        <Navbar />
        <main>
          <Hero />
          <About />
          <Projects />
          <Skills />
          <Contact />
        </main>
        <Footer />
        <SocialRail />
        <Toaster position="bottom-right" richColors />
      </div>
    </TooltipProvider>
  );
}
