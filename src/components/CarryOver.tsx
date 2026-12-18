"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRightCircle } from "lucide-react";
import { Badge, Button, Card, CardTitle, useToast } from "@/components/ui";
import { carryToJanuary } from "@/app/actions";

export interface CarryItem { id: string; name: string; tech: string; status: string; hours: number }

export function CarryOver({ items }: { items: CarryItem[] }) {
  const toast = useToast();
  const router = useRouter();
  const [picked, setPicked] = React.useState<Set<string>>(new Set());
  const [pending, start] = React.useTransition();
  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const all = picked.size === items.length && items.length > 0;

  const submit = () => start(async () => {
    const r = await carryToJanuary([...picked]);
    if (r.ok) { toast(`${r.moved ?? picked.size} concept${r.moved === 1 ? "" : "s"} added to January`); setPicked(new Set()); router.refresh(); }
    else toast(r.error, "error");
  });

  return (
    <Card>
      <CardTitle className="flex items-center gap-2"><ArrowRightCircle className="h-4 w-4" />Carry unfinished concepts into January</CardTitle>
      <p className="mt-1 text-sm text-muted-foreground">Creates a January 2027 roadmap topic for each pick. The December concept keeps its status, hours and notes.</p>
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Nothing to carry — every concept is either completed or already carried over. 🎉</p>
      ) : (
        <>
          <div className="mt-3 flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[var(--primary)]" checked={all} onChange={() => setPicked(all ? new Set() : new Set(items.map((i) => i.id)))} />Select all ({items.length})</label>
            <Button onClick={submit} loading={pending} disabled={!picked.size}>Carry {picked.size || ""} to January</Button>
          </div>
          <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto">
            {items.map((i) => (
              <li key={i.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-1.5 text-sm">
                  <input type="checkbox" className="h-4 w-4 shrink-0 accent-[var(--primary)]" checked={picked.has(i.id)} onChange={() => toggle(i.id)} />
                  <span className="min-w-0 flex-1"><span className="text-muted-foreground">{i.tech} · </span>{i.name}</span>
                  <Badge tone={i.status === "Not Started" ? "neutral" : "primary"}>{i.status}</Badge>
                  {i.hours > 0 && <span className="shrink-0 text-xs text-muted-foreground">{i.hours} h</span>}
                </label>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
