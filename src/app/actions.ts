"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { RESOURCES, buildSchema } from "@/lib/resources";
import { todayIST } from "@/lib/date";

export type ActionResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

async function ctx() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Not signed in");
  return { supabase, user };
}

function dbError(e: { message: string; code?: string }): string {
  if (e.code === "23505") return "A record with these details already exists.";
  if (e.code === "23514") return "One of the values is outside the allowed range.";
  if (e.code === "23503") return "A linked record no longer exists.";
  if (e.code === "42501") return "You don't have permission to do that.";
  return e.message || "Database error. Please try again.";
}

function refresh() {
  revalidatePath("/", "layout");
}

async function guard<T>(fn: () => Promise<T>): Promise<T | { ok: false; error: string }> {
  try {
    return await fn();
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong" };
  }
}

export async function saveRecord(key: string, id: string | null, values: Record<string, unknown>): Promise<ActionResult> {
  return guard(async () => {
    const res = RESOURCES[key];
    if (!res) return { ok: false as const, error: "Unknown record type" };
    const { supabase, user } = await ctx();

    const parsed = buildSchema(res).safeParse(values);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
      return { ok: false as const, error: "Please fix the highlighted fields.", fieldErrors };
    }
    let data = parsed.data as Record<string, unknown>;
    const invalid = res.validate?.(data);
    if (invalid) return { ok: false as const, error: invalid };
    if (res.beforeSave) data = res.beforeSave(data);

    let error;
    if (id) {
      ({ error } = await supabase.from(res.table).update(data).eq("id", id));
    } else if (res.conflict) {
      ({ error } = await supabase.from(res.table).upsert({ ...data, user_id: user.id }, { onConflict: res.conflict }));
    } else {
      ({ error } = await supabase.from(res.table).insert({ ...data, user_id: user.id }));
    }
    if (error) return { ok: false as const, error: dbError(error) };
    refresh();
    return { ok: true as const };
  });
}

export async function deleteRecord(key: string, id: string): Promise<ActionResult> {
  return guard(async () => {
    const res = RESOURCES[key];
    if (!res) return { ok: false as const, error: "Unknown record type" };
    const { supabase } = await ctx();
    const { error } = await supabase.from(res.table).delete().eq("id", id);
    if (error) return { ok: false as const, error: dbError(error) };
    refresh();
    return { ok: true as const };
  });
}

export async function quickAction(key: string, id: string, action: string): Promise<ActionResult> {
  return guard(async () => {
    const q = RESOURCES[key]?.quick?.[action];
    const res = RESOURCES[key];
    if (!q || !res) return { ok: false as const, error: "Unknown action" };
    const { supabase } = await ctx();
    const { data: row, error: e1 } = await supabase.from(res.table).select("*").eq("id", id).single();
    if (e1 || !row) return { ok: false as const, error: "Record not found" };
    if (!q.when(row)) return { ok: false as const, error: "This action doesn't apply any more." };
    const { error } = await supabase.from(res.table).update(q.patch(row, todayIST())).eq("id", id);
    if (error) return { ok: false as const, error: dbError(error) };
    refresh();
    return { ok: true as const };
  });
}

export async function completeRevision(revisionId: string): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await ctx();
    const { data: rev, error } = await supabase
      .from("revision_schedules").update({ completed_at: new Date().toISOString() }).eq("id", revisionId).select("problem_id").single();
    if (error || !rev) return { ok: false as const, error: error ? dbError(error) : "Revision not found" };
    const { data: next } = await supabase
      .from("revision_schedules").select("due_date").eq("problem_id", rev.problem_id).is("completed_at", null).order("due_date").limit(1);
    await supabase.from("dsa_problems").update(
      next && next.length ? { revision_status: "Scheduled", next_revision_date: next[0].due_date } : { revision_status: "Mastered", next_revision_date: null },
    ).eq("id", rev.problem_id);
    refresh();
    return { ok: true as const };
  });
}

export async function toggleTask(id: string, done: boolean): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await ctx();
    const { error } = await supabase.from("project_tasks").update({ done, completed_at: done ? new Date().toISOString() : null }).eq("id", id);
    if (error) return { ok: false as const, error: dbError(error) };
    refresh();
    return { ok: true as const };
  });
}

export async function toggleSession(slotId: string, date: string, done: boolean): Promise<ActionResult> {
  return guard(async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false as const, error: "Invalid date" };
    const { supabase, user } = await ctx();
    const { error } = done
      ? await supabase.from("timetable_completions").upsert({ user_id: user.id, slot_id: slotId, done_date: date }, { onConflict: "slot_id,done_date" })
      : await supabase.from("timetable_completions").delete().eq("slot_id", slotId).eq("done_date", date);
    if (error) return { ok: false as const, error: dbError(error) };
    refresh();
    return { ok: true as const };
  });
}

export async function savePreference(kind: string, input: { enabled: boolean; remind_time: string; day_of_week: number; day_of_month: number }): Promise<ActionResult> {
  return guard(async () => {
    const kinds = ["daily_study", "dsa_practice", "revision", "weekly_assessment", "monthly_goals"];
    if (!kinds.includes(kind) || !/^\d{2}:\d{2}$/.test(input.remind_time)) return { ok: false as const, error: "Invalid reminder" };
    const dow = Math.min(6, Math.max(0, Math.trunc(input.day_of_week)));
    const dom = Math.min(28, Math.max(1, Math.trunc(input.day_of_month)));
    const { supabase, user } = await ctx();
    const { error } = await supabase.from("notification_preferences").upsert(
      { user_id: user.id, kind, enabled: !!input.enabled, remind_time: input.remind_time, day_of_week: dow, day_of_month: dom },
      { onConflict: "user_id,kind" },
    );
    if (error) return { ok: false as const, error: dbError(error) };
    refresh();
    return { ok: true as const };
  });
}

export async function saveProfile(input: { display_name: string; target_ctc_lpa: number }): Promise<ActionResult> {
  return guard(async () => {
    const name = String(input.display_name ?? "").trim().slice(0, 80);
    const ctc = Number(input.target_ctc_lpa);
    if (!name) return { ok: false as const, error: "Name is required" };
    if (!Number.isFinite(ctc) || ctc < 0 || ctc > 500) return { ok: false as const, error: "Enter a valid target CTC" };
    const { supabase, user } = await ctx();
    const { error } = await supabase.from("profiles").update({ display_name: name, target_ctc_lpa: ctc }).eq("id", user.id);
    if (error) return { ok: false as const, error: dbError(error) };
    refresh();
    return { ok: true as const };
  });
}

const OWNED_TABLES = [
  "foundation_logs", "foundation_concepts", "foundation_technologies",
  "user_achievements", "timetable_completions", "timetable_slots", "revision_schedules", "dsa_problems", "project_tasks", "projects",
  "learning_topics", "learning_months", "daily_logs", "weekly_assessments", "interview_questions", "mock_interviews",
  "job_applications", "company_preferences", "study_goals", "notification_preferences",
];

/** Deletes all of the signed-in user's learning records. Optionally restores the default roadmap afterwards. */
export async function deleteMyData(confirm: string, reseed: boolean): Promise<ActionResult> {
  return guard(async () => {
    if (confirm !== "DELETE") return { ok: false as const, error: 'Type "DELETE" to confirm.' };
    const { supabase, user } = await ctx();
    for (const t of OWNED_TABLES) {
      const { error } = await supabase.from(t).delete().eq("user_id", user.id);
      if (error?.code === "PGRST205" || error?.code === "42P01") continue; // table not created yet (migration not run)
      if (error) return { ok: false as const, error: `Failed clearing ${t}: ${dbError(error)}` };
    }
    if (reseed) {
      const { error } = await supabase.rpc("seed_my_data");
      if (error) return { ok: false as const, error: dbError(error) };
    }
    refresh();
    return { ok: true as const };
  });
}

export async function seedMyData(): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await ctx();
    const { error } = await supabase.rpc("seed_my_data");
    if (error) return { ok: false as const, error: dbError(error) };
    refresh();
    return { ok: true as const };
  });
}

export async function addConcept(topicId: string, title: string): Promise<ActionResult> {
  return guard(async () => {
    const t = title.trim();
    if (!t || t.length > 300) return { ok: false as const, error: "Enter a concept (up to 300 characters)." };
    const { supabase, user } = await ctx();
    const { error } = await supabase.from("topic_concepts").insert({ topic_id: topicId, title: t, user_id: user.id });
    if (error) return { ok: false as const, error: dbError(error) };
    refresh();
    return { ok: true as const };
  });
}

export async function deleteConcept(id: string): Promise<ActionResult> {
  return guard(async () => {
    const { supabase } = await ctx();
    const { error } = await supabase.from("topic_concepts").delete().eq("id", id);
    if (error) return { ok: false as const, error: dbError(error) };
    refresh();
    return { ok: true as const };
  });
}

/** Copies unfinished December concepts into January 2027 as roadmap topics. The December records are left untouched. */
export async function carryToJanuary(ids: string[]): Promise<ActionResult & { moved?: number }> {
  return guard(async () => {
    if (!Array.isArray(ids) || !ids.length) return { ok: false as const, error: "Select at least one concept." };
    if (ids.length > 500 || ids.some((i) => typeof i !== "string")) return { ok: false as const, error: "Too many concepts selected." };
    const { supabase } = await ctx();
    const { data, error } = await supabase.rpc("carry_concepts_to_january", { concept_ids: ids });
    if (error) return { ok: false as const, error: dbError(error) };
    refresh();
    return { ok: true as const, moved: Number(data) };
  });
}
