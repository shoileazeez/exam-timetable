import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/ThemeContext";
import { cn } from "@/lib/utils";

/** Sun / Moon switch for the light and dark palettes. */
export default function ThemeToggle({ className }) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      className={cn(
        "grid h-9 w-9 shrink-0 place-items-center rounded-[4px] border border-input bg-card text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1 focus-visible:ring-offset-background",
        className,
      )}
    >
      {isDark ? (
        <Sun aria-hidden="true" strokeWidth={1.8} className="h-4 w-4" />
      ) : (
        <Moon aria-hidden="true" strokeWidth={1.8} className="h-4 w-4" />
      )}
    </button>
  );
}