"use client";
import * as React from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { RecordDialog } from "@/components/resource/RecordDialog";
import { addDays, parseYMD, MONTH_NAMES } from "@/lib/date";
import { cn } from "@/lib/utils";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export function DailyCalendar({ logs, today }: { logs: Row[]; today: string }) {
  const [ym, setYm] = React.useState(today.slice(0, 7));
  const [selected, setSelected] = React.useState<string | null>(null);
  const byDate = React.useMemo(() => new Map(logs.map((l) => [l.log_date as string, l])), [logs]);
  const [y, m] = ym.split("-").map(Number);
  const first = `${ym}-01`;
  const lead = (parseYMD(first).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => addDays(first, i))];
  const shift = (n: number) => { const d = new Date(Date.UTC(y, m - 1 + n, 1)); setYm(d.toISOString().slice(0, 7)); };
  const monthLogs = logs.filter((l) => (l.log_date as string).startsWith(ym));
  const minutes = monthLogs.reduce((a, l) => a + (l.duration_minutes ?? 0), 0);
  const sel = selected ? byDate.get(selected) ?? null : null;

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">{MONTH_NAMES[m - 1]} {y}</h2>
          <p className="text-xs text-muted-foreground">{monthLogs.length} day{monthLogs.length === 1 ? "" : "s"} logged · {Math.round((minutes / 60) * 10) / 10} h</p>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Previous month" onClick={() => shift(-1)}><ChevronLeft className="h-5 w-5" /></Button>
          <Button variant="outline" size="sm" onClick={() => setYm(today.slice(0, 7))}>Today</Button>
          <Button variant="ghost" size="icon" aria-label="Next month" onClick={() => shift(1)}><ChevronRight className="h-5 w-5" /></Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="py-1">{d}</div>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <div key={`b${i}`} />;
          const log = byDate.get(d);
          const mins = log?.duration_minutes ?? 0;
          return (
            <button key={d} onClick={() => setSelected(d)} aria-label={`${d}${log ? `, ${mins} minutes logged` : ", no entry"}`}
              className={cn("relative flex aspect-square flex-col items-center justify-center rounded-xl border text-sm transition hover:border-primary active:scale-95",
                log ? (mins >= 120 ? "border-transparent bg-primary text-primary-foreground" : mins >= 45 ? "border-transparent bg-primary/60 text-primary-foreground" : "border-transparent bg-primary/25") : "bg-card",
                d === today && "ring-2 ring-primary ring-offset-2 ring-offset-card", d > today && !log && "opacity-60")}>
              <span className="font-medium">{Number(d.slice(8))}</span>
              {log && <span className="text-[9px] leading-none opacity-90">{mins ? `${Math.round(mins / 6) / 10}h` : "✓"}</span>}
            </button>
          );
        })}
      </div>
      <Button className="mt-4 w-full sm:w-auto" onClick={() => setSelected(today)}><Plus className="h-4 w-4" />{byDate.has(today) ? "Edit today's entry" : "Log today"}</Button>
      <RecordDialog resourceKey="daily" open={!!selected} onClose={() => setSelected(null)} row={sel} overrides={selected ? { log_date: selected } : undefined}
        title={selected ? `${sel ? "Edit" : "Add"} entry · ${selected}` : undefined} />
    </Card>
  );
}
