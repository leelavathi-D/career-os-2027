import { addDays, parseYMD } from "@/lib/date";
import { cn } from "@/lib/utils";

/** December 2026 calendar heatmap (Monday first). Darker = more minutes studied that day. */
export function FoundationHeatmap({ minutesByDay, today, start = "2026-12-01", days = 31 }: { minutesByDay: Record<string, number>; today: string; start?: string; days?: number }) {
  const lead = (parseYMD(start).getUTCDay() + 6) % 7;
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => addDays(start, i))];
  const level = (m: number) => (m <= 0 ? 0 : m < 30 ? 1 : m < 90 ? 2 : m < 150 ? 3 : 4);
  const shade = ["bg-muted", "bg-primary/25", "bg-primary/50", "bg-primary/75 text-primary-foreground", "bg-primary text-primary-foreground"];
  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-muted-foreground">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d}>{d}</div>)}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1.5" role="img" aria-label="December study activity heatmap">
        {cells.map((d, i) => {
          if (!d) return <div key={`b${i}`} />;
          const m = minutesByDay[d] ?? 0;
          return (
            <div key={d} title={`${d}: ${m ? `${Math.round(m)} min` : d > today ? "upcoming" : "no study logged"}`}
              className={cn("grid aspect-square place-items-center rounded-lg text-xs font-medium", shade[level(m)], d === today && "ring-2 ring-primary ring-offset-2 ring-offset-card", d > today && !m && "opacity-50")}>
              {Number(d.slice(8))}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground">
        Less {shade.map((c, i) => <span key={i} className={cn("h-3 w-3 rounded-[3px]", c.split(" ")[0])} />)} More
      </div>
    </div>
  );
}
