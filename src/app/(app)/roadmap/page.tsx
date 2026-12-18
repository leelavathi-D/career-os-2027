import { getSession, must } from "@/lib/session";
import { MONTH_NAMES } from "@/lib/date";
import { pct } from "@/lib/utils";
import { Card, PageHeader, Progress } from "@/components/ui";
import { ResourceManager } from "@/components/resource/ResourceManager";

export const metadata = { title: "Roadmap" };

export default async function Roadmap() {
  const { supabase } = await getSession();
  const [months, topics] = await Promise.all([
    supabase.from("learning_months").select("*").order("year").order("month_number").then((r) => must(r, "months")),
    supabase.from("learning_topics").select("*").order("sort_order").limit(2000).then((r) => must(r, "topics")),
  ]);
  const optionSets = { months: months.map((m) => ({ value: m.id as string, label: `${MONTH_NAMES[m.month_number - 1].slice(0, 3)} ${m.year} · ${m.title}` })) };

  return (
    <div>
      <PageHeader title="Six-month roadmap" description="January–June 2027. Topics are only completed when you mark them — never automatically." />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {months.map((m) => {
          const ts = topics.filter((t) => t.month_id === m.id);
          const done = ts.filter((t) => t.status === "Completed").length;
          return (
            <Card key={m.id} className="!p-3.5">
              <p className="text-xs text-muted-foreground">{MONTH_NAMES[m.month_number - 1]} {m.year}</p>
              <p className="mt-0.5 line-clamp-2 min-h-10 text-sm font-medium leading-snug">{m.title}</p>
              <Progress value={pct(done, ts.length)} className="mt-2" label={`${m.title} progress`} />
              <p className="mt-1 text-xs text-muted-foreground">{done}/{ts.length} topics</p>
            </Card>
          );
        })}
      </div>
      <ResourceManager resourceKey="topics" rows={topics} optionSets={optionSets} overrides={{ month_id: months[0]?.id ?? "" }} pageSize={20} addLabel="Add topic" />
    </div>
  );
}
