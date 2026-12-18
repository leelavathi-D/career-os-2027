import { getSession } from "@/lib/session";
import { loadFoundation, decorateConcepts, foundationOptions } from "@/lib/foundation";
import { PageHeader } from "@/components/ui";
import { ResourceManager } from "@/components/resource/ResourceManager";
import { FoundationMissing } from "@/components/FoundationMissing";

export const metadata = { title: "Foundation concepts" };

export default async function Concepts() {
  const { supabase } = await getSession();
  const loaded = await loadFoundation(supabase);
  return (
    <div>
      <PageHeader title="Concepts" description="Every concept is tracked on its own: status, dates, hours, notes, resource and confidence. Open a card with the arrow for the details." />
      {loaded.missing ? <FoundationMissing /> : (
        <ResourceManager resourceKey="fconcepts" rows={decorateConcepts(loaded.data)} optionSets={foundationOptions(loaded.data)}
          overrides={{ technology_id: loaded.data.techs[0]?.id ?? "" }} pageSize={15} addLabel="Add concept"
          emptyHint="Add a technology first, then its concepts." />
      )}
    </div>
  );
}
