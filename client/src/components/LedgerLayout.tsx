import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  PlusCircle,
  BookOpenText,
  FileBarChart,
  Settings as SettingsIcon,
  Menu,
  X,
  BookOpen,
  CalendarDays,
  Moon,
  Sun,
  FileDown,
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { ThemeToggle, MobileThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/add", label: "Add Expense", icon: PlusCircle },
  { path: "/history", label: "Ledger", icon: BookOpenText },
  { path: "/reports", label: "Reports", icon: FileBarChart },
  { path: "/review", label: "Monthly Review", icon: CalendarDays },
  { path: "/import", label: "Import", icon: FileDown },
  { path: "/settings", label: "Settings", icon: SettingsIcon },
];

export default function LedgerLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isActive = (path: string) =>
    path === "/" ? pathname === "/" : pathname.startsWith(path);

  const sidebarContent = (
    <nav className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-5 py-6 border-b-2 border-foreground">
        <BookOpen className="size-5 shrink-0" strokeWidth={2} />
        <span className="font-slab font-bold tracking-tight text-base leading-none">
          Passbook Ledger
        </span>
      </div>
      <ul className="flex-1 py-4 flex flex-col gap-1 px-3">
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
          <li key={path}>
            <Link
              to={path}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 text-[13px] font-medium tracking-wide border transition-colors duration-150 no-underline ${
                isActive(path)
                  ? "border-foreground bg-foreground text-background"
                  : "border-transparent hover:border-border hover:bg-sidebar-accent text-foreground/85"
              }`}
            >
              <Icon className="size-4 shrink-0" strokeWidth={2} />
              {label}
            </Link>
          </li>
        ))}
      </ul>
      <ThemeToggle />
      <div className="px-5 py-5 border-t border-border text-[11px] font-ledger text-muted-foreground uppercase tracking-widest leading-relaxed">
        Personal Ledger<br />One Account · No Interest
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-56 flex-col bg-sidebar border-r border-sidebar-border z-40">
        {sidebarContent}
      </aside>

      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between bg-sidebar border-b border-border px-4 h-14">
        <button
          onClick={() => setDrawerOpen(true)}
          aria-label="Open navigation menu"
          className="p-1.5 -ml-1.5 hover:bg-sidebar-accent"
        >
          <Menu className="size-5" strokeWidth={2} />
        </button>
        <span className="font-slab font-bold tracking-tight text-sm">Passbook Ledger</span>
        <MobileThemeToggle />
      </header>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-foreground/30"
            onClick={() => setDrawerOpen(false)}
            aria-hidden
          />
          <div className="absolute inset-y-0 left-0 w-64 max-w-[85vw] bg-sidebar border-r border-sidebar-border fade-in-up">
            <div className="flex items-center justify-end px-3 py-3">
              <button
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 hover:bg-sidebar-accent"
              >
                <X className="size-5" strokeWidth={2} />
              </button>
            </div>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="lg:ml-56 min-h-screen">{children}</main>
    </div>
  );
}
