"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  LayoutDashboard, Map as MapIcon, CalendarCheck, Code2, FolderKanban, BarChart3, Mic, Briefcase, Clock, Trophy, Settings, MoreHorizontal, Sun, Moon, Rocket,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog } from "@/components/ui";
import { InstallButton } from "@/components/InstallButton";
import { Reminders, type Pref } from "@/components/Reminders";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/roadmap", label: "Roadmap", icon: MapIcon },
  { href: "/daily", label: "Daily", icon: CalendarCheck },
  { href: "/dsa", label: "DSA", icon: Code2 },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/weekly", label: "Weekly", icon: BarChart3 },
  { href: "/interview", label: "Interview", icon: Mic },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/timetable", label: "Timetable", icon: Clock },
  { href: "/achievements", label: "Achievements", icon: Trophy },
  { href: "/settings", label: "Settings", icon: Settings },
];
const PRIMARY = ["/", "/roadmap", "/daily", "/dsa"];

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <button onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="grid h-10 w-10 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground">
      {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}

export function AppShell({ name, prefs, children }: { name: string; prefs: Pref[]; children: React.ReactNode }) {
  const path = usePathname();
  const [more, setMore] = React.useState(false);
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  React.useEffect(() => setMore(false), [path]);

  return (
    <div className="min-h-dvh md:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r bg-card/60 p-4 backdrop-blur md:flex">
        <Link href="/" className="mb-6 flex items-center gap-2.5 px-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary-2 text-primary-foreground shadow"><Rocket className="h-5 w-5" /></span>
          <span className="font-semibold tracking-tight">Career OS <span className="text-primary">2027</span></span>
        </Link>
        <nav className="flex-1 space-y-0.5 overflow-y-auto" aria-label="Main">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined}
              className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition", isActive(href) ? "bg-primary/12 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
              <Icon className="h-[18px] w-[18px]" />{label}
            </Link>
          ))}
        </nav>
        <div className="mt-3 flex items-center justify-between border-t pt-3">
          <span className="truncate px-2 text-sm text-muted-foreground" title={name}>{name}</span>
          <div className="flex items-center gap-1"><InstallButton /><ThemeToggle /></div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b bg-background/85 px-4 py-2 backdrop-blur md:hidden" style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
        <Link href="/" className="flex items-center gap-2 font-semibold"><Rocket className="h-5 w-5 text-primary" />Career OS</Link>
        <div className="flex items-center gap-1"><InstallButton /><ThemeToggle /></div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 md:px-8 md:pb-10 md:pt-8">{children}</main>

      {/* Mobile bottom nav */}
      <nav aria-label="Main" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur md:hidden">
        <ul className="grid grid-cols-5">
          {NAV.filter((n) => PRIMARY.includes(n.href)).map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link href={href} aria-current={isActive(href) ? "page" : undefined}
                className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition active:scale-95", isActive(href) ? "text-primary" : "text-muted-foreground")}>
                <Icon className="h-5 w-5" />{label}
              </Link>
            </li>
          ))}
          <li>
            <button onClick={() => setMore(true)} className={cn("flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium", !PRIMARY.some(isActive) ? "text-primary" : "text-muted-foreground")}>
              <MoreHorizontal className="h-5 w-5" />More
            </button>
          </li>
        </ul>
      </nav>
      <Dialog open={more} onClose={() => setMore(false)} title="All sections">
        <div className="grid grid-cols-3 gap-2">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={cn("flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-medium", isActive(href) ? "border-primary text-primary" : "text-muted-foreground")}>
              <Icon className="h-5 w-5" />{label}
            </Link>
          ))}
        </div>
      </Dialog>
      <Reminders prefs={prefs} />
    </div>
  );
}
