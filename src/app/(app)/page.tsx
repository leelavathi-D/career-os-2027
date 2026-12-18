import Link from "next/link";
import { redirect } from "next/navigation";
import { Flame, Target, Clock, Code2, CheckCircle2, FolderCheck, Gauge, Trophy, Zap, CalendarDays, Sparkles, ListChecks, Circle, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { loadCore, computeStats, syncAchievements, motivation } from "@/lib/stats";
import { todayIST, formatDate } from "@/lib/date";
import { formatLPA, pct } from "@/lib/utils";
import { Badge, Card, CardTitle, Progress, ProgressRing } from "@/components/ui";
import { MonthlyProgressChart, WeeklyHoursChart, DsaWeeklyChart, SkillChart, Heatmap } from "@/components/charts";
import { Celebrations } from "@/components/Celebration";
import { TopicQuick, RevisionDone } from "@/components/QuickButton";

export const metadata = { title: "Dashboard" };

function Stat({ icon: Icon, label, value, sub, tone = "primary" }: { icon: React.ElementType; label: string; value: React.ReactNode; sub?: string; tone?: "primary" | "success" | "warning" }) {
  const c = { primary: "bg-primary/12 text-primary", success: "bg-success/15 text-success", warning: "bg-warning/15 text-warning" }[tone];
  return (
    <Card className="animate-in !p-3.5 sm:!p-4">
      <div className="flex items-center gap-3">
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${c}`}><Icon className="h-5 w-5" /></span>
        <div className="min-w-0">
          <p className="truncate text-xs text-muted-foreground">{label}</p>
          <p className="text-xl font-semibold leading-tight tracking-tight">{value}</p>
          {sub && <p className="truncate text-[11px] text-muted-foreground">{sub}</p>}
        </div>
      </div>
    </Card>
  );
}

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const today = todayIST();
  const core = await loadCore(supabase, user.id);
  const s = computeStats(core, today);
  const fresh = await syncAchievements(supabase, user.id, core, s);
  const p = core.profile;
  const freshTitles = core.achievements.filter((a) => fresh.includes(a.key));
  const celebrations = [
    ...freshTitles.map((a) => ({ id: `badge-${a.key}`, title: `Badge unlocked: ${a.title}`, text: a.description })),
    ...s.celebrations,
  ];
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false }).format(new Date()));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const { current: curStreak, longest } = s.streak;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{greeting}, {p?.display_name ?? "there"} 👋</h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><Sparkles className="h-4 w-4 text-primary" />{motivation(s, today)}</p>
      </div>

      <Celebrations items={celebrations} />

      {/* Goal + progress ring */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="relative overflow-hidden lg:col-span-2">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gradient-to-br from-primary/25 to-primary-2/10 blur-2xl" />
          <CardTitle className="flex items-center gap-2"><Target className="h-4 w-4" />Career goal</CardTitle>
          <p className="mt-2 text-3xl font-semibold tracking-tight">{formatLPA(Number(p?.target_ctc_lpa ?? 12))}<span className="text-lg text-muted-foreground"> or above</span></p>
          <p className="mt-1 text-sm text-muted-foreground">{p?.current_role_title} · {p?.current_company} · {p?.team}</p>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-muted-foreground">Preparation window</dt><dd className="font-medium">{formatDate(p?.prep_start, { month: "short", year: "numeric" })} – {formatDate(p?.prep_end, { month: "short", year: "numeric" })}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Preferred companies</dt><dd className="flex flex-wrap gap-1.5 pt-0.5">{(p?.preferred_companies ?? []).map((c: string) => <Badge key={c} tone="primary">{c}</Badge>)}</dd></div>
            <div className="sm:col-span-2"><dt className="text-xs text-muted-foreground">Target roles</dt><dd className="flex flex-wrap gap-1.5 pt-0.5">{(p?.target_roles ?? []).map((r: string) => <Badge key={r}>{r}</Badge>)}</dd></div>
          </dl>
        </Card>
        <Card className="flex flex-col items-center justify-center text-center">
          <CardTitle className="mb-3">Roadmap progress</CardTitle>
          <ProgressRing value={s.roadmapPct} size={150} stroke={13}>
            <span className="text-3xl font-semibold">{s.roadmapPct}%</span>
            <span className="text-xs text-muted-foreground">{s.completedTopics}/{s.totalTopics} topics</span>
          </ProgressRing>
          <p className="mt-3 text-sm text-muted-foreground">Level {s.level} · {s.xp.toLocaleString("en-IN")} XP</p>
          <div className="mt-1.5 w-full max-w-48"><Progress value={pct(s.xpIntoLevel, 500)} label="XP to next level" /></div>
        </Card>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat icon={CheckCircle2} label="Topics completed" value={s.completedTopics} sub={`of ${s.totalTopics}`} tone="success" />
        <Stat icon={Clock} label="Study hours" value={s.hours} sub="from daily logs" />
        <Stat icon={Code2} label="DSA solved" value={s.dsaSolved} sub={`${s.dsaAttempted} tracked`} tone="success" />
        <Stat icon={Flame} label="Current streak" value={`${curStreak} day${curStreak === 1 ? "" : "s"}`} sub={s.streak.loggedToday ? "Logged today ✓" : curStreak ? "Log today to extend it" : "Start a new one today"} tone="warning" />
        <Stat icon={Trophy} label="Longest streak" value={`${longest} day${longest === 1 ? "" : "s"}`} tone="warning" />
        <Stat icon={CalendarDays} label="This week" value={`${s.weekHours} h`} sub={`${s.thisWeek.days} day${s.thisWeek.days === 1 ? "" : "s"} studied`} />
        <Stat icon={FolderCheck} label="Projects completed" value={`${s.projectsCompleted}/${s.projectsTotal}`} tone="success" />
        <Stat icon={Gauge} label="Interview readiness" value={`${s.readiness}%`} sub="questions · mocks · DSA" />
        <Stat icon={Zap} label="Weekly score" value={s.thisWeek.score} sub="out of 100" tone="warning" />
      </div>

      {/* Daily mission */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2"><ListChecks className="h-4 w-4" />Today&apos;s mission</CardTitle>
            <span className="text-sm font-semibold text-primary">{s.missionPct}%</span>
          </div>
          <Progress value={s.missionPct} className="mt-2" label="Daily completion" />
          <ul className="mt-4 space-y-2.5">
            {s.missionParts.map((m) => (
              <li key={m.key} className="flex items-center gap-3 text-sm">
                {m.done ? <CheckCircle2 className="h-5 w-5 shrink-0 text-success" /> : <Circle className="h-5 w-5 shrink-0 text-muted-foreground" />}
                <span className={m.done ? "text-muted-foreground line-through" : ""}>{m.label}</span>
                {"detail" in m && m.detail && <Badge className="ml-auto">{m.detail}</Badge>}
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t pt-3">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Topics to focus on{s.currentMonth ? ` · ${s.currentMonth.name}: ${s.currentMonth.title}` : ""}</p>
            {s.missionTopics.length === 0 ? (
              <p className="text-sm text-muted-foreground">No open topics in this month. 🎉 Pick the next one from the roadmap.</p>
            ) : (
              <ul className="space-y-2">
                {s.missionTopics.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate">{t.name} <Badge className="ml-1">{t.status}</Badge></span>
                    <span className="flex shrink-0 gap-1.5">
                      {t.status === "Not Started" && <TopicQuick id={t.id} action="start" label="Start" />}
                      {t.status !== "Not Started" && <TopicQuick id={t.id} action="complete" label="Complete" variant="primary" />}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <Link href="/daily" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">Log today&apos;s study <ArrowRight className="h-4 w-4" /></Link>
        </Card>

        <Card>
          <CardTitle>Goals</CardTitle>
          <div className="mt-3 space-y-4 text-sm">
            {[
              { l: "Weekly study hours", v: s.thisWeek.hours, t: s.thisWeek.targets.hours },
              { l: "Weekly DSA problems", v: s.thisWeek.dsa, t: s.thisWeek.targets.dsa },
              { l: "Weekly topics", v: s.thisWeek.topics, t: s.thisWeek.targets.topics },
              { l: "Monthly topics", v: s.monthlyTopicsDone, t: s.monthlyTopicsGoal },
              { l: "Monthly DSA", v: s.monthlyDsa, t: s.monthlyDsaGoal },
            ].map((g) => (
              <div key={g.l}>
                <div className="mb-1 flex justify-between"><span>{g.l}</span><span className="text-muted-foreground">{g.v}/{g.t}</span></div>
                <Progress value={pct(g.v, g.t)} label={g.l} />
              </div>
            ))}
          </div>
          {s.revDue.length > 0 && (
            <div className="mt-4 border-t pt-3">
              <p className="mb-2 text-xs font-medium text-muted-foreground">DSA revisions due ({s.revDue.length})</p>
              <ul className="space-y-1.5">
                {s.revDue.slice(0, 3).map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate">{core.problems.find((x) => x.id === r.problem_id)?.name}</span><RevisionDone id={r.id} />
                  </li>
                ))}
              </ul>
              {s.revDue.length > 3 && <Link href="/dsa" className="mt-2 inline-block text-xs text-primary hover:underline">See all →</Link>}
            </div>
          )}
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card><CardTitle className="mb-2">Monthly roadmap progress</CardTitle><MonthlyProgressChart data={s.monthProgress} /></Card>
        <Card><CardTitle className="mb-2">Weekly study hours</CardTitle><WeeklyHoursChart data={s.weekly} /></Card>
        <Card><CardTitle className="mb-2">DSA problems solved per week</CardTitle><DsaWeeklyChart data={s.weekly} /></Card>
        <Card><CardTitle className="mb-2">Skill-wise completion</CardTitle><SkillChart data={s.skills} /></Card>
      </div>
      <Card>
        <CardTitle className="mb-3">Learning activity</CardTitle>
        <Heatmap minutesByDay={Object.fromEntries(s.minutesByDay)} today={today} />
      </Card>

      {/* Personal bests */}
      <Card>
        <CardTitle className="mb-3">Personal bests</CardTitle>
        <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-5">
          {[
            ["Longest streak", `${s.bests.longestStreak} days`],
            ["Most hours in a day", `${Math.round(s.bests.mostHoursDay * 10) / 10} h`],
            ["Most DSA in a day", `${s.bests.mostDsaDay}`],
            ["Best week (hours)", `${s.bests.bestWeekHours} h`],
            ["Best week score", `${s.bests.bestWeekScore}`],
          ].map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-lg font-semibold">{v}</dd></div>)}
        </dl>
      </Card>
    </div>
  );
}
