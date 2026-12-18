import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, diffDays, monthKey, todayIST, weekStart, MONTH_NAMES, toYMD, parseYMD } from "./date";
import { DAILY_ACTIVITIES } from "./resources";
import { pct, sum } from "./utils";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Row = Record<string, any>;
export interface Core {
  profile: Row | null; months: Row[]; topics: Row[]; logs: Row[]; problems: Row[]; revisions: Row[];
  projects: Row[]; tasks: Row[]; mocks: Row[]; questions: Row[]; goals: Row[]; earned: Row[]; achievements: Row[];
}

export async function loadCore(sb: SupabaseClient, userId: string): Promise<Core> {
  const get = async (table: string, build?: (q: any) => any) => {
    const q = sb.from(table).select("*").limit(5000);
    const { data, error } = await (build ? build(q) : q);
    if (error) throw new Error(`${table}: ${error.message}`);
    return (data ?? []) as Row[];
  };
  const [profile, months, topics, logs, problems, revisions, projects, tasks, mocks, questions, goals, earned, achievements] = await Promise.all([
    sb.from("profiles").select("*").eq("id", userId).maybeSingle().then((r) => r.data as Row | null),
    get("learning_months", (q) => q.order("year").order("month_number")),
    get("learning_topics", (q) => q.order("sort_order")),
    get("daily_logs", (q) => q.order("log_date")),
    get("dsa_problems", (q) => q.order("attempt_date")),
    get("revision_schedules", (q) => q.order("due_date")),
    get("projects", (q) => q.order("sort_order")),
    get("project_tasks", (q) => q.order("sort_order")),
    get("mock_interviews", (q) => q.order("interview_date")),
    get("interview_questions"),
    get("study_goals"),
    get("user_achievements"),
    get("achievements"),
  ]);
  return { profile, months, topics, logs, problems, revisions, projects, tasks, mocks, questions, goals, earned, achievements };
}

const istDate = (ts: string) => toYMD(new Date(new Date(ts).getTime() + 5.5 * 3600000));
const active = (l: Row) => (l.duration_minutes ?? 0) > 0 || (l.activities?.length ?? 0) > 0 || (l.dsa_solved ?? 0) > 0 || (l.coding_tasks_done ?? 0) > 0;

export function computeStreaks(logs: Row[], today: string) {
  const days = new Set(logs.filter(active).map((l) => l.log_date as string));
  // Not punishing a missed day: the streak stays alive until the end of today.
  let cursor = days.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (days.has(cursor)) { current++; cursor = addDays(cursor, -1); }
  const sorted = [...days].sort();
  let longest = 0, run = 0, prev = "";
  for (const d of sorted) {
    run = prev && diffDays(d, prev) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  return { current, longest, days, loggedToday: days.has(today) };
}

export const goalTarget = (goals: Row[], period: string, metric: string, fallback: number) =>
  Number(goals.find((g) => g.period === period && g.metric === metric)?.target ?? fallback);

export interface WeekSummary {
  weekStart: string; hours: number; dsa: number; topics: number; tasks: number; days: number; mocks: number; score: number;
  targets: { hours: number; dsa: number; topics: number };
  strong: string[]; weak: string[]; missed: string[];
}

export function weekSummary(c: Core, ws: string): WeekSummary {
  const we = addDays(ws, 6);
  const inW = (d?: string | null) => !!d && d >= ws && d <= we;
  const logs = c.logs.filter((l) => inW(l.log_date));
  const hours = Math.round((sum(logs.map((l) => l.duration_minutes ?? 0)) / 60) * 10) / 10;
  const trackerDsa = c.problems.filter((p) => p.solved && inW(p.attempt_date)).length;
  const dsa = Math.max(trackerDsa, sum(logs.map((l) => l.dsa_solved ?? 0)));
  const topics = c.topics.filter((t) => t.status === "Completed" && inW(t.completion_date)).length;
  const tasks = c.tasks.filter((t) => t.done && t.completed_at && inW(istDate(t.completed_at))).length;
  const days = logs.filter(active).length;
  const mocks = c.mocks.filter((m) => inW(m.interview_date)).length;
  const targets = {
    hours: goalTarget(c.goals, "weekly", "study_hours", 18),
    dsa: goalTarget(c.goals, "weekly", "dsa_solved", 10),
    topics: goalTarget(c.goals, "weekly", "topics_completed", 3),
  };
  // Weekly performance score: hours 35%, DSA 25%, topics 20%, consistency (days studied of 7) 20%.
  const score = Math.round(
    35 * Math.min(hours / (targets.hours || 1), 1) + 25 * Math.min(dsa / (targets.dsa || 1), 1) + 20 * Math.min(topics / (targets.topics || 1), 1) + 20 * Math.min(days / 7, 1),
  );
  // Strong / weak areas from actual records of that week.
  const catMinutes = new Map<string, number>();
  c.topics.filter((t) => inW(t.completion_date) && t.status === "Completed").forEach((t) => catMinutes.set(t.category, (catMinutes.get(t.category) ?? 0) + 1));
  const strong = [...catMinutes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} (${v} topic${v > 1 ? "s" : ""} completed)`);
  const weak = c.topics.filter((t) => t.status === "Needs Revision").slice(0, 4).map((t) => t.name as string);
  const missed: string[] = [];
  if (hours < targets.hours) missed.push(`Study hours: ${hours} of ${targets.hours}`);
  if (dsa < targets.dsa) missed.push(`DSA problems: ${dsa} of ${targets.dsa}`);
  if (topics < targets.topics) missed.push(`Topics completed: ${topics} of ${targets.topics}`);
  return { weekStart: ws, hours, dsa, topics, tasks, days, mocks, score, targets, strong, weak, missed };
}

function interviewReadiness(c: Core) {
  const parts: { w: number; v: number }[] = [];
  const rated = c.questions.filter((q) => q.confidence != null);
  if (c.questions.length) {
    const ready = c.questions.filter((q) => q.readiness === "Interview Ready").length + 0.5 * c.questions.filter((q) => q.readiness === "Partially Ready").length;
    parts.push({ w: 30, v: pct(ready, c.questions.length) });
  }
  if (rated.length) parts.push({ w: 25, v: (sum(rated.map((q) => q.confidence)) / rated.length / 5) * 100 });
  const scored = c.mocks.filter((m) => m.technical_score != null);
  if (scored.length) parts.push({ w: 30, v: (sum(scored.map((m) => Number(m.technical_score))) / scored.length / 10) * 100 });
  parts.push({ w: 15, v: Math.min(100, (c.problems.filter((p) => p.solved).length / 150) * 100) });
  const w = sum(parts.map((p) => p.w));
  return Math.round(sum(parts.map((p) => p.v * p.w)) / w);
}

export function computeStats(c: Core, today = todayIST()) {
  const completedTopics = c.topics.filter((t) => t.status === "Completed");
  const solved = c.problems.filter((p) => p.solved);
  const minutes = sum(c.logs.map((l) => l.duration_minutes ?? 0));
  const streak = computeStreaks(c.logs, today);
  const ws = weekStart(today);
  const thisWeek = weekSummary(c, ws);

  // Roadmap by month
  const monthProgress = c.months.map((m) => {
    const ts = c.topics.filter((t) => t.month_id === m.id);
    const done = ts.filter((t) => t.status === "Completed").length;
    return { id: m.id, name: MONTH_NAMES[m.month_number - 1], short: MONTH_NAMES[m.month_number - 1].slice(0, 3), title: m.title, month_number: m.month_number, year: m.year, total: ts.length, done, pct: pct(done, ts.length) };
  });
  const catMap = new Map<string, { total: number; done: number }>();
  c.topics.forEach((t) => {
    const e = catMap.get(t.category) ?? { total: 0, done: 0 };
    e.total++; if (t.status === "Completed") e.done++;
    catMap.set(t.category, e);
  });
  const skills = [...catMap.entries()].map(([name, v]) => ({ name, ...v, pct: pct(v.done, v.total) })).sort((a, b) => b.total - a.total);

  // Weekly hours + DSA for last 8 weeks
  const weekly = Array.from({ length: 8 }, (_, i) => {
    const s = addDays(ws, -7 * (7 - i));
    const w = weekSummary(c, s);
    const d = parseYMD(s);
    return { week: `${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()].slice(0, 3)}`, start: s, hours: w.hours, dsa: w.dsa, score: w.score };
  });

  // DSA breakdowns
  const byTopic = new Map<string, number>();
  solved.forEach((p) => byTopic.set(p.topic, (byTopic.get(p.topic) ?? 0) + 1));
  const dsaByTopic = [...byTopic.entries()].map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count);
  const dsaByDifficulty = ["Easy", "Medium", "Hard"].map((d) => ({ name: d, value: solved.filter((p) => p.difficulty === d).length }));

  // Heatmap (26 weeks, Monday-first)
  const minutesByDay = new Map<string, number>();
  c.logs.forEach((l) => minutesByDay.set(l.log_date, (minutesByDay.get(l.log_date) ?? 0) + (l.duration_minutes ?? 0) + ((l.duration_minutes ?? 0) === 0 && active(l) ? 15 : 0)));

  // Current roadmap month
  const cm = monthKey(today);
  const calendarMonth = monthProgress.find((m) => `${m.year}-${String(m.month_number).padStart(2, "0")}` === cm);
  const currentMonth = calendarMonth ?? monthProgress.find((m) => m.pct < 100) ?? monthProgress[monthProgress.length - 1];

  // Daily mission
  const todayLog = c.logs.find((l) => l.log_date === today);
  const dsaGoal = goalTarget(c.goals, "daily", "dsa_solved", 2);
  const codingGoal = goalTarget(c.goals, "daily", "coding_tasks", 1);
  const dsaToday = Math.max(solved.filter((p) => p.attempt_date === today).length, todayLog?.dsa_solved ?? 0);
  const codingToday = todayLog?.coding_tasks_done ?? 0;
  const revDue = c.revisions.filter((r) => !r.completed_at && r.due_date <= today);
  const revisedToday = c.revisions.filter((r) => r.completed_at && istDate(r.completed_at) === today).length + (todayLog?.activities?.includes("Revision") ? 1 : 0);
  const monthTopics = currentMonth ? c.topics.filter((t) => t.month_id === currentMonth.id && t.status !== "Completed") : [];
  const missionTopics = [...monthTopics.filter((t) => t.status === "In Progress"), ...monthTopics.filter((t) => t.status === "Needs Revision"), ...monthTopics.filter((t) => t.status === "Not Started")].slice(0, 3);
  const learnedToday = todayLog?.activities?.includes("Technical concept learning") || c.topics.some((t) => t.completion_date === today);
  const missionParts = [
    { key: "learn", label: "Learn today's topics", done: !!learnedToday, pct: learnedToday ? 100 : 0 },
    { key: "dsa", label: `Solve ${dsaGoal} DSA problem${dsaGoal === 1 ? "" : "s"}`, done: dsaToday >= dsaGoal, pct: pct(dsaToday, dsaGoal), detail: `${dsaToday}/${dsaGoal}` },
    { key: "code", label: `Hands-on coding task${codingGoal > 1 ? "s" : ""}`, done: codingToday >= codingGoal || !!todayLog?.activities?.includes("Hands-on coding"), pct: pct(codingToday || (todayLog?.activities?.includes("Hands-on coding") ? codingGoal : 0), codingGoal), detail: `${codingToday}/${codingGoal}` },
    { key: "rev", label: revDue.length ? `Revise ${revDue.length} due problem${revDue.length > 1 ? "s" : ""}` : "Revision session", done: revisedToday > 0, pct: revisedToday > 0 ? 100 : 0 },
  ];
  const missionPct = Math.round(sum(missionParts.map((p) => p.pct)) / missionParts.length);

  // XP & level
  const xpTopics = completedTopics.length * 50;
  const xpDsa = sum(solved.map((p) => ({ Easy: 10, Medium: 20, Hard: 40 } as Record<string, number>)[p.difficulty] ?? 10));
  const xpHours = Math.round((minutes / 60) * 10);
  const xpDays = streak.days.size * 15;
  const xpMocks = c.mocks.length * 30;
  const xpTasks = c.tasks.filter((t) => t.done).length * 15;
  const earnedKeys = new Set(c.earned.map((e) => e.achievement_key));
  const xpBadges = sum(c.achievements.filter((a) => earnedKeys.has(a.key)).map((a) => a.xp));
  const xp = xpTopics + xpDsa + xpHours + xpDays + xpMocks + xpTasks + xpBadges;
  const level = Math.floor(xp / 500) + 1;

  // Personal bests
  const bests = {
    longestStreak: streak.longest,
    mostHoursDay: Math.max(0, ...c.logs.map((l) => (l.duration_minutes ?? 0) / 60)),
    mostDsaDay: Math.max(0, ...[...c.problems.reduce((m, p) => p.solved ? m.set(p.attempt_date, (m.get(p.attempt_date) ?? 0) + 1) : m, new Map<string, number>()).values()], ...c.logs.map((l) => l.dsa_solved ?? 0)),
    bestWeekHours: Math.max(0, ...weeklyAll(c).map((w) => w.hours)),
    bestWeekScore: Math.max(0, ...weeklyAll(c).map((w) => w.score)),
  };

  // Monthly goals
  const monthStartDay = `${cm}-01`;
  const monthlyTopicsDone = completedTopics.filter((t) => t.completion_date && t.completion_date >= monthStartDay && monthKey(t.completion_date) === cm).length;
  const monthlyDsa = solved.filter((p) => monthKey(p.attempt_date) === cm).length;

  const projectProgress = c.projects.map((p) => {
    const ts = c.tasks.filter((t) => t.project_id === p.id);
    return { ...p, total: ts.length, done: ts.filter((t) => t.done).length, pct: pct(ts.filter((t) => t.done).length, ts.length) };
  });

  const celebrations: { id: string; title: string; text: string }[] = [];
  monthProgress.filter((m) => m.total > 0 && m.pct === 100).forEach((m) => celebrations.push({ id: `month-${m.month_number}`, title: `${m.name} complete!`, text: `You finished every topic in “${m.title}”.` }));
  [7, 14, 30, 60, 100].filter((n) => streak.current >= n).slice(-1).forEach((n) => celebrations.push({ id: `streak-${n}`, title: `${n}-day streak!`, text: `${n} days of showing up. That's real momentum.` }));

  return {
    totalTopics: c.topics.length, completedTopics: completedTopics.length, roadmapPct: pct(completedTopics.length, c.topics.length),
    hours: Math.round((minutes / 60) * 10) / 10, dsaSolved: solved.length, dsaAttempted: c.problems.length,
    streak, weekHours: thisWeek.hours, thisWeek, projectsCompleted: c.projects.filter((p) => p.status === "Completed").length, projectsTotal: c.projects.length,
    readiness: interviewReadiness(c), monthProgress, skills, weekly, dsaByTopic, dsaByDifficulty, minutesByDay,
    currentMonth, missionTopics, missionParts, missionPct, dsaToday, dsaGoal, revDue, todayLog, xp, level, xpIntoLevel: xp % 500,
    bests, monthlyTopicsDone, monthlyDsa, monthlyTopicsGoal: goalTarget(c.goals, "monthly", "topics_completed", 15), monthlyDsaGoal: goalTarget(c.goals, "monthly", "dsa_solved", 40),
    projectProgress, celebrations, activityCount: DAILY_ACTIVITIES.length,
  };
}

function weeklyAll(c: Core) {
  if (!c.logs.length && !c.problems.length) return [];
  const starts = new Set<string>();
  c.logs.forEach((l) => starts.add(weekStart(l.log_date)));
  c.problems.forEach((p) => starts.add(weekStart(p.attempt_date)));
  return [...starts].map((s) => weekSummary(c, s));
}

export type Stats = ReturnType<typeof computeStats>;

/** Which achievements the user has genuinely earned, derived from real records. */
export function earnedAchievementKeys(c: Core, s: Stats): string[] {
  const keys: string[] = [];
  const monthDone = (n: number) => {
    const m = c.months.find((x) => x.month_number === n);
    const ts = m ? c.topics.filter((t) => t.month_id === m.id) : [];
    return ts.length > 0 && ts.every((t) => t.status === "Completed");
  };
  const catDone = (cat: string) => {
    const ts = c.topics.filter((t) => t.category === cat);
    return ts.length > 0 && ts.every((t) => t.status === "Completed");
  };
  const scored = c.mocks.filter((m) => m.technical_score != null);
  if (s.completedTopics >= 1) keys.push("first_step");
  if (s.dsaSolved >= 25) keys.push("problem_solver");
  if (s.streak.longest >= 7) keys.push("consistency_champion");
  if (monthDone(2)) keys.push("backend_builder");
  if (catDone("Kafka")) keys.push("kafka_explorer");
  if (catDone("AWS")) keys.push("cloud_learner");
  if (monthDone(5)) keys.push("ai_engineer");
  if (s.projectsCompleted >= 1) keys.push("project_finisher");
  if (c.mocks.length >= 5 && scored.length && sum(scored.map((m) => Number(m.technical_score))) / scored.length >= 7) keys.push("interview_ready");
  return keys;
}

/** Persist newly earned achievements; returns the keys that were newly unlocked. */
export async function syncAchievements(sb: SupabaseClient, userId: string, c: Core, s: Stats): Promise<string[]> {
  const have = new Set(c.earned.map((e) => e.achievement_key));
  const fresh = earnedAchievementKeys(c, s).filter((k) => !have.has(k));
  if (fresh.length) {
    await sb.from("user_achievements").upsert(fresh.map((k) => ({ user_id: userId, achievement_key: k })), { onConflict: "user_id,achievement_key", ignoreDuplicates: true });
  }
  return fresh;
}

export function motivation(s: Stats, today: string): string {
  const pool: string[] = [];
  if (s.streak.current >= 3) pool.push(`${s.streak.current} days in a row. Consistency beats intensity.`);
  if (!s.streak.loggedToday && s.streak.longest > 0 && s.streak.current === 0) pool.push("A missed day is just a pause. Start again today — one small session is enough.");
  if (s.missionPct >= 100) pool.push("Today's mission is complete. Rest well — you earned it.");
  if (s.dsaSolved > 0) pool.push("Every problem you solve makes you stronger.");
  if (s.roadmapPct >= 50) pool.push("You're past the halfway mark of the roadmap. Keep the momentum.");
  pool.push("Small progress is still progress.", "Your ₹12+ LPA goal starts with today's effort.", "Consistency beats intensity.", "Show up for 30 focused minutes. That's a win.");
  const idx = Math.abs([...today].reduce((a, ch) => a + ch.charCodeAt(0), 0)) % pool.length;
  return pool[idx];
}
