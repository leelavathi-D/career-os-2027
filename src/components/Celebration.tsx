"use client";
import * as React from "react";
import { PartyPopper, X } from "lucide-react";

/** Milestone banner. Dismissal is remembered per milestone id (UI preference only). */
export function Celebrations({ items }: { items: { id: string; title: string; text: string }[] }) {
  const [hidden, setHidden] = React.useState<string[] | null>(null);
  React.useEffect(() => {
    try { setHidden(JSON.parse(localStorage.getItem("celebrations-dismissed") ?? "[]")); } catch { setHidden([]); }
  }, []);
  if (hidden === null) return null;
  const list = items.filter((i) => !hidden.includes(i.id));
  if (!list.length) return null;
  const dismiss = (id: string) => {
    const next = [...hidden, id];
    setHidden(next);
    localStorage.setItem("celebrations-dismissed", JSON.stringify(next));
  };
  return (
    <div className="mb-5 space-y-2">
      {list.map((c) => (
        <div key={c.id} className="animate-pop flex items-center gap-3 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/15 to-primary-2/15 p-4">
          <PartyPopper className="h-6 w-6 shrink-0 text-primary" />
          <div className="min-w-0 flex-1"><p className="font-semibold">{c.title}</p><p className="text-sm text-muted-foreground">{c.text}</p></div>
          <button onClick={() => dismiss(c.id)} aria-label="Dismiss" className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>
      ))}
    </div>
  );
}
