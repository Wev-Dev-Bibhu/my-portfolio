import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Menu, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useProfile } from "@/hooks/useProfile";
import { useProjects } from "@/hooks/useProjects";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ThemeToggle";

const LINKS = [
  { label: "About", href: "#about" },
  { label: "Work", href: "#work" },
  { label: "Projects", href: "#works" },
  { label: "Skills", href: "#skills" },
  { label: "Contact", href: "#contact" },
];

const PORTFOLIO_ENTRY = {
  title: "My Portfolio",
  description: "A little description about me",
  href: "https://developerbibhu.000webhostapp.com/",
};

export function Navbar() {
  const { profile } = useProfile();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSearchOpen(false);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const { projects } = useProjects();

  const searchIndex = useMemo(
    () => [
      PORTFOLIO_ENTRY,
      ...projects.map((p) => ({ title: p.title, description: p.description, href: p.href })),
    ],
    [projects],
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return searchIndex;
    return searchIndex.filter(
      (item) =>
        item.title.toLowerCase().includes(q) || item.description.toLowerCase().includes(q),
    );
  }, [query, searchIndex]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-white/5 bg-background/80 backdrop-blur-xl"
          : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <a href="#top" className="flex items-center gap-2 font-outfit text-lg font-bold tracking-tight">
          <span className="pf-gradient-brand flex h-8 w-8 items-center justify-center rounded-xl text-sm font-extrabold text-white shadow-[0_8px_24px_-8px_rgba(255,138,0,0.8)]">
            B
          </span>
          <span className="text-white">
            Bibhuti<span className="pf-brand-text">.</span>
          </span>
        </a>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-3.5 py-2 font-outfit text-sm font-medium text-zinc-300 transition-colors hover:bg-white/5 hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Search + actions */}
        <div className="flex items-center gap-2">
          <div ref={searchRef} className="relative hidden sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder="Search projects…"
              aria-label="Search projects"
              className="h-9 w-48 rounded-full border-white/10 bg-white/[0.03] pl-9 pr-10 font-manrope text-sm text-white placeholder:text-zinc-500 focus-visible:ring-1 focus-visible:ring-brand-orange lg:w-56"
            />
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 lg:block">
              ⌘K
            </kbd>

            {searchOpen ? (
              <div className="pf-glass absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-2xl p-2 shadow-2xl">
                {results.length > 0 ? (
                  <ul className="max-h-72 space-y-1 overflow-y-auto scrollbar-none">
                    {results.map((item) => (
                      <li key={item.href}>
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setSearchOpen(false)}
                          className="group flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-white/5"
                        >
                          <span>
                            <span className="block font-outfit text-sm font-semibold text-white">
                              {item.title}
                            </span>
                            <span className="block font-manrope text-xs text-zinc-400">
                              {item.description}
                            </span>
                          </span>
                          <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500 transition-colors group-hover:text-brand-orange" />
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-3 py-4 text-center font-manrope text-sm text-zinc-400">
                    No projects found for “{query.trim()}”.
                  </p>
                )}
              </div>
            ) : null}
          </div>

          <ThemeToggle />

          <a
            href={profile.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="pf-btn-primary hidden !px-5 !py-2 text-sm md:inline-flex"
          >
            Hire Me
          </a>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label="Toggle menu"
            className="h-9 w-9 rounded-full text-zinc-300 hover:bg-white/5 hover:text-white md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen ? (
        <div className="border-t border-white/5 bg-background/95 px-4 pb-5 pt-3 backdrop-blur-xl md:hidden">
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search projects…"
              aria-label="Search projects"
              className="h-10 rounded-full border-white/10 bg-white/[0.03] pl-9 font-manrope text-sm text-white placeholder:text-zinc-500"
            />
          </div>
          {query.trim() ? (
            <ul className="mb-3 space-y-1">
              {results.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileOpen(false)}
                    className="flex flex-col rounded-xl bg-white/[0.03] px-3 py-2"
                  >
                    <span className="font-outfit text-sm font-semibold text-white">{item.title}</span>
                    <span className="font-manrope text-xs text-zinc-400">{item.description}</span>
                  </a>
                </li>
              ))}
              {results.length === 0 ? (
                <li className="px-2 py-1 font-manrope text-sm text-zinc-400">No projects found.</li>
              ) : null}
            </ul>
          ) : null}
          <nav className="flex flex-col gap-1">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 font-outfit text-base font-medium text-zinc-200 transition-colors hover:bg-white/5 hover:text-white"
              >
                {link.label}
              </a>
            ))}
            <a
              href={profile.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="pf-btn-primary mt-2 justify-center text-sm"
            >
              Hire Me
            </a>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
