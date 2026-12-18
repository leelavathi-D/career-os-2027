import { getSession, must } from "@/lib/session";
import { todayIST, isWeekend, formatTime } from "@/lib/date";
import { Badge, Card, CardTitle, PageHeader, Progress } from "@/components/ui";
import { ResourceManager } from "@/components/resource/ResourceManager";
import { SessionCheck } from "@/components/QuickButton";
import { pct } from "@/lib/utils";

export const metadata = { title: "Timetable" };

export default async function Timetable() {
  const { supabase } = await getSession();
  const today = todayIST();
  const [slots, done] = await Promise.all([
    supabase.from("timetable_slots").select("*").order("start_time").then((r) => must(r, "timetable")),
    supabase.from("timetable_completions").select("slot_id").eq("done_date", today).then((r) => must(r, "completions")),
  ]);
  const doneIds = new Set(done.map((d) => d.slot_id));
  const type = isWeekend(today) ? "weekend" : "weekday";
  const todays = slots.filter((s) => s.day_type === type);
  const study = todays.filter((s) => s.activity !== "Break");
  const completed = study.filter((s) => doneIds.has(s.id)).length;

  return (
    <div className="space-y-8">
      <PageHeader title="Timetable" description="Your default schedule. Tick sessions off as you complete them; edit anything to fit your life." />
      <Card>
        <div className="flex items-center justify-between">
          <CardTitle>Today · {type === "weekday" ? "Monday–Friday" : "Weekend"} schedule</CardTitle>
          <span className="text-sm font-semibold text-primary">{completed}/{study.length} done</span>
        </div>
        <Progress value={pct(completed, study.length)} className="mt-2" label="Sessions completed today" />
        <ul className="mt-3 divide-y">
          {todays.map((s) => (
            <li key={s.id} className="py-0.5">
              {s.activity === "Break" ? (
                <div className="flex min-h-12 items-center gap-3 pl-8 text-sm text-muted-foreground"><span className="w-36 shrink-0 tabular-nums">{formatTime(s.start_time.slice(0, 5))} – {formatTime(s.end_time.slice(0, 5))}</span>{s.label}</div>
              ) : (
                <SessionCheck slotId={s.id} date={today} done={doneIds.has(s.id)}>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm"><span className="w-36 shrink-0 tabular-nums text-muted-foreground">{formatTime(s.start_time.slice(0, 5))} – {formatTime(s.end_time.slice(0, 5))}</span><span className="font-medium">{s.label}</span><Badge>{s.activity}</Badge></div>
                </SessionCheck>
              )}
            </li>
          ))}
          {todays.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">No sessions for today. Add some below.</li>}
        </ul>
      </Card>
      <section>
        <h2 className="mb-3 text-lg font-semibold">Edit timetable</h2>
        <ResourceManager resourceKey="slots" rows={slots} addLabel="Add session" pageSize={20} />
      </section>
    </div>
  );
}
