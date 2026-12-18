import { getSession, must } from "@/lib/session";
import { pct } from "@/lib/utils";
import { PageHeader } from "@/components/ui";
import { ProjectBoard } from "@/components/ProjectBoard";

export const metadata = { title: "Projects" };

export default async function Projects() {
  const { supabase } = await getSession();
  const [projects, tasks] = await Promise.all([
    supabase.from("projects").select("*").order("sort_order").then((r) => must(r, "projects")),
    supabase.from("project_tasks").select("*").order("sort_order").order("created_at").then((r) => must(r, "tasks")),
  ]);
  const rows = projects.map((p) => {
    const ts = tasks.filter((t) => t.project_id === p.id);
    const done = ts.filter((t) => t.done).length;
    return { project: p, tasks: ts, done, total: ts.length, pct: pct(done, ts.length) };
  });
  return (
    <div>
      <PageHeader title="Project tracker" description="Progress is calculated from completed milestones and tasks." />
      <ProjectBoard rows={rows} />
    </div>
  );
}
