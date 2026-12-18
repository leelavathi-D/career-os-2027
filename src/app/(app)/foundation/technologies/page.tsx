import { getSession } from "@/lib/session";
import { loadFoundation } from "@/lib/foundation";
import { PageHeader } from "@/components/ui";
import { ResourceManager } from "@/components/resource/ResourceManager";
import { FoundationMissing } from "@/components/FoundationMissing";

export const metadata = { title: "Foundation technologies" };

export default async function Technologies() {
  const { supabase } = await getSession();
  const loaded = await loadFoundation(supabase);
  return (
    <div>
      <PageHeader title="Technologies" description="The five default tracks, plus any technology you add. Add its concepts on the Concepts page." />
      {loaded.missing ? <FoundationMissing /> : (
        <ResourceManager resourceKey="ftechs" rows={loaded.data.techs.map((t) => ({ ...t, is_custom_label: t.is_custom ? "Custom" : undefined }))} addLabel="Add technology" pageSize={20} />
      )}
    </div>
  );
}
