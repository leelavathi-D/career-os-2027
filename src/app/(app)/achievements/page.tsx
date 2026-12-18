import { Award, Footprints, Puzzle, Flame, Server, Radio, Cloud, Brain, Rocket, Mic, Lock } from "lucide-react";
import { getSession } from "@/lib/session";
import { loadCore, computeStats, syncAchievements, earnedAchievementKeys } from "@/lib/stats";
import { formatDate, todayIST } from "@/lib/date";
import { Card, CardTitle, PageHeader, Progress, ProgressRing } from "@/components/ui";
import { pct } from "@/lib/utils";

export const metadata = { title: "Achievements" };
const ICONS: Record<string, React.ElementType> = { footprints: Footprints, puzzle: Puzzle, flame: Flame, server: Server, radio: Radio, cloud: Cloud, brain: Brain, rocket: Rocket, mic: Mic, award: Award };

export default async function Achievements() {
  const { supabase, user } = await getSession();
  const core = await loadCore(supabase, user.id);
  const s = computeStats(core, todayIST());
  await syncAchievements(supabase, user.id, core, s);
  const earnedNow = new Set(earnedAchievementKeys(core, s));
  const earnedAt = new Map(core.earned.map((e) => [e.achievement_key as string, e.earned_at as string]));

  const catProg = (cat: string) => { const t = core.topics.filter((x) => x.category === cat); return [t.filter((x) => x.status === "Completed").length, t.length] as const; };
  const monthProg = (n: number) => { const m = core.months.find((x) => x.month_number === n); const t = m ? core.topics.filter((x) => x.month_id === m.id) : []; return [t.filter((x) => x.status === "Completed").length, t.length] as const; };
  const progress: Record<string, readonly [number, number]> = {
    first_step: [Math.min(1, s.completedTopics), 1], problem_solver: [Math.min(25, s.dsaSolved), 25], consistency_champion: [Math.min(7, s.streak.longest), 7],
    backend_builder: monthProg(2), kafka_explorer: catProg("Kafka"), cloud_learner: catProg("AWS"), ai_engineer: monthProg(5),
    project_finisher: [Math.min(1, s.projectsCompleted), 1], interview_ready: [Math.min(5, core.mocks.length), 5],
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Achievements" description="Badges unlock from real activity — completed topics, solved problems, logged days — never from button clicks." />
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="flex flex-col items-center text-center">
          <CardTitle className="mb-3">Level {s.level}</CardTitle>
          <ProgressRing value={pct(s.xpIntoLevel, 500)} size={110} stroke={10}><span className="text-xl font-semibold">{s.xp}</span><span className="text-[10px] text-muted-foreground">XP</span></ProgressRing>
          <p className="mt-2 text-xs text-muted-foreground">{500 - s.xpIntoLevel} XP to level {s.level + 1}</p>
        </Card>
        <Card className="md:col-span-2">
          <CardTitle className="mb-3">Personal bests</CardTitle>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            {[["Longest streak", `${s.bests.longestStreak} days`], ["Current streak", `${s.streak.current} days`], ["Most hours in a day", `${Math.round(s.bests.mostHoursDay * 10) / 10} h`], ["Most DSA in a day", `${s.bests.mostDsaDay}`], ["Best week (hours)", `${s.bests.bestWeekHours} h`], ["Best week score", `${s.bests.bestWeekScore}/100`]]
              .map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-lg font-semibold">{v}</dd></div>)}
          </dl>
          <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">XP: 50 per topic · 10/20/40 per easy/medium/hard problem · 10 per study hour · 15 per active day · 30 per mock · 15 per project task · badge bonuses. Missed days never subtract XP.</p>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {core.achievements.map((a) => {
          const got = earnedNow.has(a.key);
          const Icon = ICONS[a.icon] ?? Award;
          const [v, t] = progress[a.key] ?? [0, 1];
          return (
            <Card key={a.key} className={got ? "border-primary/40 bg-gradient-to-br from-primary/10 to-transparent" : ""}>
              <div className="flex items-start gap-3">
                <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${got ? "bg-gradient-to-br from-primary to-primary-2 text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{got ? <Icon className="h-6 w-6" /> : <Lock className="h-5 w-5" />}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{a.title}</p><p className="text-sm text-muted-foreground">{a.description}</p>
                  {got ? <p className="mt-2 text-xs font-medium text-success">Unlocked{earnedAt.get(a.key) ? ` · ${formatDate(earnedAt.get(a.key))}` : ""} · +{a.xp} XP</p>
                    : <div className="mt-2"><Progress value={pct(v, t)} label={`${a.title} progress`} /><p className="mt-1 text-xs text-muted-foreground">{v}/{t} · +{a.xp} XP</p></div>}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
