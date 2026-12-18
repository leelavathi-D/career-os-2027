import { getSession, must } from "@/lib/session";
import { loadCore, computeStats } from "@/lib/stats";
import { todayIST, formatDate } from "@/lib/date";
import { Badge, Card, CardTitle, PageHeader } from "@/components/ui";
import { ResourceManager } from "@/components/resource/ResourceManager";
import { DsaTopicChart, DifficultyChart, DsaWeeklyChart } from "@/components/charts";
import { RevisionDone } from "@/components/QuickButton";
import { Repeat } from "lucide-react";

export const metadata = { title: "DSA tracker" };

export default async function Dsa() {
  const { supabase, user } = await getSession();
  const today = todayIST();
  const core = await loadCore(supabase, user.id);
  const s = computeStats(core, today);
  const problems = must(await supabase.from("dsa_problems").select("*").order("attempt_date", { ascending: false }).limit(5000), "problems");
  const name = (id: string) => core.problems.find((p) => p.id === id);
  const open = core.revisions.filter((r) => !r.completed_at);
  const due = open.filter((r) => r.due_date <= today);
  const upcoming = open.filter((r) => r.due_date > today).slice(0, 6);

  return (
    <div>
      <PageHeader title="DSA tracker" description={`${s.dsaSolved} solved of ${s.dsaAttempted} tracked. Solved problems are scheduled for revision after 1, 3, 7, 21 and 45 days.`} />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle className="mb-3 flex items-center gap-2"><Repeat className="h-4 w-4" />Spaced revision</CardTitle>
          {due.length === 0 && upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing scheduled yet. Mark a problem as solved and revisions appear here automatically.</p>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">Due now ({due.length})</p>
                {due.length === 0 ? <p className="text-sm">All caught up 🎉</p> : (
                  <ul className="space-y-1.5">
                    {due.slice(0, 10).map((r) => {
                      const p = name(r.problem_id);
                      const overdue = r.due_date < today;
                      return (
                        <li key={r.id} className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm">
                          <span className="min-w-0 truncate">{p?.url ? <a href={p.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{p?.name}</a> : p?.name}
                            <span className="ml-2 text-xs text-muted-foreground">{p?.topic}</span></span>
                          <span className="flex shrink-0 items-center gap-2">{overdue && <Badge tone="warning">{formatDate(r.due_date, { day: "numeric", month: "short" })}</Badge>}<RevisionDone id={r.id} /></span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              {upcoming.length > 0 && (
                <div>
                  <p className="mb-1.5 text-xs font-medium text-muted-foreground">Coming up</p>
                  <ul className="space-y-1 text-sm text-muted-foreground">
                    {upcoming.map((r) => <li key={r.id} className="flex justify-between gap-2"><span className="truncate">{name(r.problem_id)?.name}</span><span>{formatDate(r.due_date, { day: "numeric", month: "short" })}</span></li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Card>
        <Card><CardTitle className="mb-1">By difficulty</CardTitle><DifficultyChart data={s.dsaByDifficulty} /></Card>
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Card><CardTitle className="mb-2">Solved by topic</CardTitle><DsaTopicChart data={s.dsaByTopic} /></Card>
        <Card><CardTitle className="mb-2">Solved per week</CardTitle><DsaWeeklyChart data={s.weekly} /></Card>
      </div>

      <ResourceManager resourceKey="dsa" rows={problems} addLabel="Add problem" pageSize={15} />
    </div>
  );
}
