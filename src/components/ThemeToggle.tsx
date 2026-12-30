import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

type Props = {
  className?: string;
  /** Show a text label next to the icon (used in the admin sidebar). */
  showLabel?: boolean;
};

/** Shared light/dark theme switch — used in the public navbar and the admin area. */
export function ThemeToggle({ className, showLabel = false }: Props) {
  const { theme, toggleTheme } = useTheme();
  const label = theme === "dark" ? "Light mode" : "Dark mode";

  return (
    <Button
      type="button"
      variant="ghost"
      size={showLabel ? "sm" : "icon"}
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      className={cn(
        "rounded-full text-zinc-300 hover:bg-white/5 hover:text-white",
        showLabel ? "h-10 w-full justify-start gap-3 rounded-xl px-3 font-outfit text-sm font-medium" : "h-9 w-9",
        className,
      )}
    >
      {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      {showLabel ? <span>{label}</span> : null}
    </Button>
  );
}
