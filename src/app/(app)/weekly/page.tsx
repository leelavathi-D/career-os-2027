import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getSession, must } from "@/lib/session";
import { loadCore, weekSummary } from "@/lib/stats";
import { addDays, formatDate, todayIST, weekStart } from "@/lib/date";
import { Card, CardTitle, PageHeader, Progress, ProgressRing } from "@/components/ui";
import { ResourceManager } from "@/components/resource/ResourceManager";
import { WeeklyActions } from "@/components/WeeklyActions";
import { ScoreTrendChart } from "@/components/charts";
import { pct } from "@/lib/utils";

export const metadata = { title: "Weekly assessment" };

export default async function Weekly({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const { supabase, user } = await getSession();
  const { week } = await searchParams;
  const today = todayIST();
  const ws = weekStart(week && /^\d{4}-\d{2}-\d{2}$/.test(week) ? week : today);
  const core = await loadCore(supabase, user.id);
  const sum = weekSummary(core, ws);
  const assessments = must(await supabase.from("weekly_assessments").select("*").order("week_start", { ascending: false }), "assessments");
  const saved = assessments.find((a) => a.week_start === ws) ?? null;
  const trend = Array.from({ length: 8 }, (_, i) => { const s = addDays(weekStart(today), -7 * (7 - i)); const w = weekSummary(core, s); return { week: formatDate(s, { day: "numeric", month: "short" }), score: w.score }; });

  const prefill = {
    week_start: ws, total_hours: sum.hours, dsa_solved: sum.dsa, topics_completed: sum.topics, project_tasks_done: sum.tasks, days_studied: sum.days, performance_score: sum.score,
    strong_areas: sum.strong.join("\n"), weak_areas: sum.weak.join("\n"), missed_targets: sum.missed.join("\n"),
  };
  const projectLines = core.projects.map((p) => { const ts = core.tasks.filter((t) => t.project_id === p.id); return { name: p.name as string, pct: pct(ts.filter((t) => t.done).length, ts.length) }; });
  const summaryText = `Week of ${formatDate(ws, { day: "numeric", month: "long" })}: you studied ${sum.hours} hours across ${sum.days} day${sum.days === 1 ? "" : "s"}, solved ${sum.dsa} DSA problem${sum.dsa === 1 ? "" : "s"}, completed ${sum.topics} topic${sum.topics === 1 ? "" : "s"} and finished ${sum.tasks} project task${sum.tasks === 1 ? "" : "s"}${sum.mocks ? `, plus ${sum.mocks} mock interview${sum.mocks === 1 ? "" : "s"}` : ""}. Performance score: ${sum.score}/100.`;
  const isCurrent = ws === weekStart(today);

  return (
    <div className="space-y-6">
      <PageHeader title="Weekly assessment" description="Summaries are generated from your saved records. Add your test score and reflections."
        actions={<WeeklyActions key={ws + (saved?.id ?? "")} row={saved} overrides={prefill} />} />

      <div className="flex items-center justify-between rounded-2xl border bg-card p-2">
        <Link href={`/weekly?week=${addDays(ws, -7)}`} className="flex h-10 items-center gap-1 rounded-xl px-3 text-sm hover:bg-muted"><ChevronLeft className="h-4 w-4" />Prev</Link>
        <div className="text-center"><p className="font-medium">{formatDate(ws, { day: "numeric", month: "short" })} – {formatDate(addDays(ws, 6), { day: "numeric", month: "short", year: "numeric" })}</p>{isCurrent && <p className="text-xs text-primary">This week</p>}</div>
        <Link href={`/weekly?week=${addDays(ws, 7)}`} className="flex h-10 items-center gap-1 rounded-xl px-3 text-sm hover:bg-muted">Next<ChevronRight className="h-4 w-4" /></Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="flex flex-col items-center text-center">
          <CardTitle className="mb-3">Performance score</CardTitle>
          <ProgressRing value={sum.score} size={120} stroke={11}><span className="text-3xl font-semibold">{sum.score}</span></ProgressRing>
          <p className="mt-2 text-xs text-muted-foreground">Hours 35% · DSA 25% · topics 20% · consistency 20%</p>
        </Card>
        <Card className="md:col-span-2">
          <CardTitle className="mb-3">Against your weekly targets</CardTitle>
          <div className="space-y-3 text-sm">
            {[["Study hours", sum.hours, sum.targets.hours], ["DSA problems solved", sum.dsa, sum.targets.dsa], ["Topics completed", sum.topics, sum.targets.topics], ["Days studied (consistency)", sum.days, 7]].map(([l, v, t]) => (
              <div key={String(l)}><div className="mb-1 flex justify-between"><span>{l}</span><span className="text-muted-foreground">{v} / {t}</span></div><Progress value={pct(Number(v), Number(t))} label={String(l)} /></div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardTitle className="mb-2">Generated summary</CardTitle>
        <p className="text-sm leading-relaxed">{summaryText}</p>
        <div className="mt-4 grid gap-4 text-sm md:grid-cols-3">
          <div><p className="mb-1 font-medium text-success">Strong areas</p>{sum.strong.length ? <ul className="list-disc space-y-0.5 pl-5">{sum.strong.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="text-muted-foreground">Complete topics this week to see strengths.</p>}</div>
          <div><p className="mb-1 font-medium text-warning">Needs revision</p>{sum.weak.length ? <ul className="list-disc space-y-0.5 pl-5">{sum.weak.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="text-muted-foreground">No topics flagged for revision.</p>}</div>
          <div><p className="mb-1 font-medium text-danger">Missed targets</p>{sum.missed.length ? <ul className="list-disc space-y-0.5 pl-5">{sum.missed.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="text-muted-foreground">All targets met 🎉</p>}</div>
        </div>
        <div className="mt-4 border-t pt-3 text-sm"><p className="mb-1 font-medium">Project progress (overall)</p><div className="flex flex-wrap gap-x-6 gap-y-1 text-muted-foreground">{projectLines.map((p) => <span key={p.name}>{p.name}: {p.pct}%</span>)}</div></div>
        {saved && (
          <div className="mt-4 grid gap-3 border-t pt-3 text-sm md:grid-cols-2">
            <p><span className="font-medium">Test score: </span>{saved.test_score ?? "—"}{saved.test_score != null ? "%" : ""}</p>
            {saved.next_goals && <p className="whitespace-pre-wrap"><span className="font-medium">Next week: </span>{saved.next_goals}</p>}
            {saved.feedback && <p className="whitespace-pre-wrap md:col-span-2"><span className="font-medium">Feedback: </span>{saved.feedback}</p>}
          </div>
        )}
      </Card>

      <Card><CardTitle className="mb-2">Performance trend (8 weeks)</CardTitle><ScoreTrendChart data={trend} /></Card>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Saved assessments</h2>
        <ResourceManager resourceKey="weekly" rows={assessments} addLabel="Add assessment" overrides={prefill} pageSize={8} emptyHint="Use “Write assessment” to save this week's review." />
      </section>
    </div>
  );
}
