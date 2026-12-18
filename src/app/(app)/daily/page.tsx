import { getSession, must } from "@/lib/session";
import { todayIST } from "@/lib/date";
import { PageHeader } from "@/components/ui";
import { ResourceManager } from "@/components/resource/ResourceManager";
import { DailyCalendar } from "@/components/DailyCalendar";

export const metadata = { title: "Daily tracker" };

export default async function Daily() {
  const { supabase } = await getSession();
  const logs = must(await supabase.from("daily_logs").select("*").order("log_date", { ascending: false }).limit(2000), "daily logs");
  return (
    <div className="space-y-8">
      <PageHeader title="Daily study tracker" description="Tap a date to add or edit that day. One entry per day — saving again updates it." />
      <DailyCalendar logs={logs} today={todayIST()} />
      <section>
        <h2 className="mb-3 text-lg font-semibold">History</h2>
        <ResourceManager resourceKey="daily" rows={logs} addLabel="Add entry" pageSize={10} emptyHint="Log your first study session to start your streak." />
      </section>
    </div>
  );
}
