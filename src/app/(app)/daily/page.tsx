import { getSession, must } from "@/lib/session";
import { todayIST } from "@/lib/date";
import { PageHeader } from "@/components/ui";
import { ResourceManager } from "@/components/resource/ResourceManager";
import { DailyConcepts, type DayConcept } from "@/components/DailyConcepts";
import { DailyCalendar } from "@/components/DailyCalendar";

export const metadata = { title: "Daily tracker" };

export default async function Daily() {
  const { supabase } = await getSession();
  const logs = must(await supabase.from("daily_logs").select("*").order("log_date", { ascending: false }).limit(2000), "daily logs");
  const today = todayIST();
  const topics = (await supabase.from("learning_topics").select("id,name,status").limit(2000)).data ?? [];
  const names = new Map(topics.map((t) => [t.id as string, t.name as string]));
  const rawConcepts = (await supabase.from("topic_concepts").select("id,topic_id,title,created_at").order("created_at").limit(5000)).data ?? [];
  const dayConcepts: DayConcept[] = rawConcepts.map((c) => ({ id: c.id, topic_id: c.topic_id, title: c.title, day: todayIST(new Date(c.created_at)), topic_name: names.get(c.topic_id) ?? "Topic" }));
  const inProgress = topics.filter((t) => t.status === "In Progress").map((t) => ({ id: t.id as string, name: t.name as string }));
  return (
    <div className="space-y-8">
      <PageHeader title="Daily study tracker" description="Tap a date to add or edit that day. One entry per day — saving again updates it." />
      <DailyCalendar logs={logs} today={today} />
      <DailyConcepts topics={inProgress} todays={dayConcepts.filter((c) => c.day === today)} />
      <section>
        <h2 className="mb-3 text-lg font-semibold">History</h2>
        <ResourceManager resourceKey="daily" rows={logs} dayConcepts={dayConcepts} addLabel="Add entry" pageSize={10} emptyHint="Log your first study session to start your streak." />
      </section>
    </div>
  );
}
