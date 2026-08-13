import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import type { Theme } from "@/contexts/ThemeContext";

const CYCLE: Theme[] = ["light", "dark", "system"];

function nextTheme(t: Theme): Theme {
  const i = CYCLE.indexOf(t);
  return CYCLE[(i + 1) % CYCLE.length];
}

function iconFor(t: Theme) {
  if (t === "dark") return Sun;
  if (t === "system") return Monitor;
  return Moon;
}

function labelFor(t: Theme): string {
  if (t === "dark") return "Light mode";
  if (t === "system") return "System";
  return "Dark mode";
}

/** Sidebar theme toggle with label. Cycles light → dark → system. */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const Icon = iconFor(theme);
  return (
    <button
      onClick={() => toggleTheme(nextTheme(theme))}
      aria-label={`Current: ${theme}. Switch theme.`}
      className="flex items-center gap-3 px-5 py-2.5 text-[13px] font-medium tracking-wide text-foreground/85 hover:text-foreground hover:bg-sidebar-accent transition-colors duration-150 w-full text-left"
    >
      <Icon className="size-4 shrink-0" strokeWidth={2} />
      {!compact && labelFor(theme)}
    </button>
  );
}

/** Compact icon-only toggle for the mobile top bar. Cycles light → dark → system. */
export function MobileThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const Icon = iconFor(theme);
  return (
    <button
      onClick={() => toggleTheme(nextTheme(theme))}
      aria-label={`Current: ${theme}. Switch theme.`}
      className="p-1.5 hover:bg-sidebar-accent"
    >
      <Icon className="size-4.5" strokeWidth={2} />
    </button>
  );
}
