import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { todayIST } from "@/lib/date";

const TABLES = [
  "profiles", "learning_months", "learning_topics", "daily_logs", "dsa_problems", "revision_schedules", "projects", "project_tasks",
  "weekly_assessments", "interview_questions", "mock_interviews", "job_applications", "company_preferences", "user_achievements",
  "study_goals", "timetable_slots", "timetable_completions", "notification_preferences",
  "topic_concepts", "foundation_technologies", "foundation_concepts", "foundation_logs",
];

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), account_email: user.email };
  for (const t of TABLES) {
    const { data, error } = await supabase.from(t).select("*").limit(50000); // RLS limits rows to this user
    if (error?.code === "PGRST205" || error?.code === "42P01") continue; // table not created yet (migration not run)
    if (error) return NextResponse.json({ error: `${t}: ${error.message}` }, { status: 500 });
    out[t] = data;
  }
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="career-os-export-${todayIST()}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
