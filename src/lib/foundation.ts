import type { SupabaseClient } from "@supabase/supabase-js";
import { pct } from "./utils";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Row = Record<string, any>;

export const FOUNDATION_START = "2026-12-01";
export const FOUNDATION_END = "2026-12-31";

export interface FoundationData { techs: Row[]; concepts: Row[]; logs: Row[]; dsaSolved: number; dsaAttempted: number }

/** Loads the December phase. Returns `missing: true` when the migration has not been run yet. */
export async function loadFoundation(sb: SupabaseClient): Promise<{ data: FoundationData; missing: false } | { missing: true }> {
  const [techs, concepts, logs, dsa] = await Promise.all([
    sb.from("foundation_technologies").select("*").order("sort_order").order("name").limit(500),
    sb.from("foundation_concepts").select("*").order("sort_order").limit(5000),
    sb.from("foundation_logs").select("*").order("log_date", { ascending: false }).limit(5000),
    sb.from("dsa_problems").select("solved").gte("attempt_date", FOUNDATION_START).lte("attempt_date", FOUNDATION_END).limit(5000),
  ]);
  const err = techs.error ?? concepts.error ?? logs.error;
  if (err) {
    if (err.code === "PGRST205" || err.code === "42P01") return { missing: true };
    throw new Error(`Could not load the Foundation Phase: ${err.message}`);
  }
  const problems = (dsa.data ?? []) as Row[];
  return {
    missing: false,
    data: {
      techs: techs.data ?? [], concepts: concepts.data ?? [], logs: logs.data ?? [],
      dsaSolved: problems.filter((p) => p.solved).length, dsaAttempted: problems.length,
    },
  };
}

export function foundationStats(d: FoundationData) {
  const inDec = (l: Row) => l.log_date >= FOUNDATION_START && l.log_date <= FOUNDATION_END;
  const logs = d.logs.filter(inDec);
  const minutes = logs.reduce((a, l) => a + (l.duration_minutes ?? 0), 0);
  const minutesByDay: Record<string, number> = {};
  for (const l of logs) minutesByDay[l.log_date] = (minutesByDay[l.log_date] ?? 0) + (l.duration_minutes ?? 0);
  const studied = d.concepts.filter((c) => c.status !== "Not Started");
  const completed = d.concepts.filter((c) => c.status === "Completed");
  const unfinished = d.concepts.filter((c) => c.status !== "Completed" && !c.carried_topic_id);

  const perTech = d.techs.map((t) => {
    const cs = d.concepts.filter((c) => c.technology_id === t.id);
    const done = cs.filter((c) => c.status === "Completed").length;
    const started = cs.filter((c) => c.status !== "Not Started").length;
    const rated = cs.filter((c) => c.confidence != null);
    const tl = logs.filter((l) => l.technology_id === t.id);
    return {
      tech: t, total: cs.length, done, started,
      pct: pct(done, cs.length),
      conceptHours: Math.round(cs.reduce((a, c) => a + Number(c.study_hours ?? 0), 0) * 10) / 10,
      loggedHours: Math.round((tl.reduce((a, l) => a + (l.duration_minutes ?? 0), 0) / 60) * 10) / 10,
      confidence: rated.length ? Math.round((rated.reduce((a, c) => a + c.confidence, 0) / rated.length) * 10) / 10 : null,
    };
  });

  return {
    hours: Math.round((minutes / 60) * 10) / 10, minutes, activeDays: Object.keys(minutesByDay).length, minutesByDay,
    studied: studied.length, completed: completed.length, totalConcepts: d.concepts.length, unfinished, perTech,
    carried: d.concepts.filter((c) => c.carried_topic_id).length,
  };
}

/** Dropdown/checkbox options for the forms. Concepts carry `group` = their technology id. */
export function foundationOptions(d: FoundationData) {
  return {
    technologies: d.techs.map((t) => ({ value: t.id as string, label: t.name as string })),
    concepts: d.concepts.map((c) => ({ value: c.id as string, label: c.name as string, group: c.technology_id as string })),
  };
}

/** Adds display-only fields the list cards use (not stored in the database). */
export function decorateConcepts(d: FoundationData): Row[] {
  const tech = new Map(d.techs.map((t) => [t.id, t]));
  return d.concepts.map((c) => ({
    ...c,
    carried_label: c.carried_topic_id ? "Carried to Jan" : undefined,
    sort_key: (tech.get(c.technology_id)?.sort_order ?? 0) * 100000 + (c.sort_order ?? 0),
  }));
}
export function decorateLogs(d: FoundationData): Row[] {
  const tech = new Map(d.techs.map((t) => [t.id, t.name]));
  const con = new Map(d.concepts.map((c) => [c.id, c.name]));
  return d.logs.map((l) => ({ ...l, technology_name: tech.get(l.technology_id) ?? "", concept_names: (l.concept_ids ?? []).map((i: string) => con.get(i) ?? "").join(" ") }));
}
