import { getSession } from "@/lib/session";
import { todayIST } from "@/lib/date";
import { loadFoundation, foundationStats, decorateLogs, foundationOptions } from "@/lib/foundation";
import { Card, CardTitle, PageHeader } from "@/components/ui";
import { FoundationHeatmap } from "@/components/FoundationHeatmap";
import { ResourceManager } from "@/components/resource/ResourceManager";
import { FoundationMissing } from "@/components/FoundationMissing";

export const metadata = { title: "December daily log" };

export default async function FoundationDaily() {
  const { supabase } = await getSession();
  const loaded = await loadFoundation(supabase);
  const today = todayIST();
  return (
    <div className="space-y-6">
      <PageHeader title="December daily study log" description="One entry per technology per day — add several entries on a day if you studied more than one." />
      {loaded.missing ? <FoundationMissing /> : (
        <>
          <Card>
            <CardTitle>Activity</CardTitle>
            <div className="mx-auto mt-3 max-w-md"><FoundationHeatmap minutesByDay={foundationStats(loaded.data).minutesByDay} today={today} /></div>
          </Card>
          <ResourceManager resourceKey="flogs" rows={decorateLogs(loaded.data)} optionSets={foundationOptions(loaded.data)}
            overrides={{ log_date: today, technology_id: loaded.data.techs[0]?.id ?? "" }} pageSize={10} addLabel="Add entry"
            emptyHint="Log what you studied today to light up the heatmap." />
        </>
      )}
    </div>
  );
}
