import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  ExternalLink,
  FolderKanban,
  LogOut,
  Menu,
  Sparkles,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTheme } from "@/hooks/useTheme";
import { clearToken, getToken } from "@/lib/api";
import { cn } from "@/lib/utils";

type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  hint: string;
};

const NAV_ITEMS: NavItem[] = [
  { to: "/admin/projects", label: "Projects", icon: FolderKanban, hint: "Add, edit and reorder works" },
  { to: "/admin/work", label: "Work", icon: Briefcase, hint: "Internships and employment" },
  { to: "/admin/skills", label: "Core Skills", icon: Sparkles, hint: "Skills shown on the site" },
  { to: "/admin/profile", label: "Profile", icon: UserRound, hint: "Email, mobile number and photo" },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const navigate = useNavigate();

  const logout = () => {
    clearToken();
    toast.success("Signed out");
    navigate("/admin-login", { replace: true });
  };

  return (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 pb-5 pt-6">
        <span className="pf-gradient-brand flex h-10 w-10 items-center justify-center rounded-xl font-outfit text-base font-extrabold text-white shadow-[0_8px_24px_-8px_rgba(255,138,0,0.8)]">
          B
        </span>
        <div className="min-w-0">
          <p className="font-outfit text-base font-bold leading-tight text-white">Bibhuti.</p>
          <p className="font-manrope text-[11px] text-zinc-400">Admin panel</p>
        </div>
      </div>

      {/* Navigation */}
      <p className="px-5 pb-2 pt-2 font-outfit text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
        Manage
      </p>
      <nav className="flex-1 space-y-1 px-3">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors",
                isActive
                  ? "bg-brand-orange/10 text-brand-orange ring-1 ring-inset ring-brand-orange/25"
                  : "text-zinc-300 hover:bg-white/5 hover:text-white",
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn(
                    "mt-0.5 h-4 w-4 shrink-0 transition-colors",
                    isActive ? "text-brand-orange" : "text-zinc-500 group-hover:text-brand-orange",
                  )}
                />
                <span className="min-w-0">
                  <span className="block font-outfit text-sm font-semibold">{item.label}</span>
                  <span className="block font-manrope text-[11px] text-zinc-500">{item.hint}</span>
                </span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer actions */}
      <div className="space-y-1 border-t border-white/5 px-3 py-4">
        <ThemeToggle showLabel />
        <Link
          to="/"
          onClick={onNavigate}
          className="flex h-10 w-full items-center gap-3 rounded-xl px-3 font-outfit text-sm font-medium text-zinc-300 transition-colors hover:bg-white/5 hover:text-white"
        >
          <ExternalLink className="h-4 w-4" />
          View portfolio
          <ArrowLeft className="ml-auto h-3.5 w-3.5 rotate-180 text-zinc-500" />
        </Link>
        <Button
          type="button"
          variant="ghost"
          onClick={logout}
          className="h-10 w-full justify-start gap-3 rounded-xl px-3 font-outfit text-sm font-medium text-zinc-300 hover:bg-destructive/10 hover:text-destructive-text"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
    </div>
  );
}

/**
 * Admin shell — sidebar navigation modelled on the ai-skill-forge drawer
 * (brand header, grouped nav items with icons, footer actions). Guarded: if no
 * admin token is stored the visitor is sent to /admin-login.
 */
export default function AdminLayout() {
  useTheme();
  const token = getToken();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  if (!token) {
    return <Navigate to="/admin-login" replace />;
  }

  return (
    <div className="min-h-screen bg-[var(--pf-bg)] text-foreground">
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/5 bg-card/70 backdrop-blur-xl lg:flex">
          <SidebarContent />
        </aside>

        {/* Mobile drawer */}
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-white/10 bg-card shadow-2xl">
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-5 flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
            </aside>
          </div>
        ) : null}

        {/* Content column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile top bar */}
          <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/5 bg-background/80 px-4 backdrop-blur-xl lg:hidden">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 hover:bg-white/5 hover:text-white"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-outfit text-sm font-bold text-white">Admin panel</span>
            <ThemeToggle />
          </header>

          <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
