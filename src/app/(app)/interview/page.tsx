import { getSession, must } from "@/lib/session";
import { loadCore, computeStats } from "@/lib/stats";
import { Card, CardTitle, PageHeader, ProgressRing } from "@/components/ui";
import { ResourceManager } from "@/components/resource/ResourceManager";
import { INTERVIEW_CATEGORIES } from "@/lib/resources";
import { pct } from "@/lib/utils";

export const metadata = { title: "Interview prep" };

export default async function Interview() {
  const { supabase, user } = await getSession();
  const core = await loadCore(supabase, user.id);
  const s = computeStats(core);
  const questions = core.questions;
  const mocks = must(await supabase.from("mock_interviews").select("*").order("interview_date", { ascending: false }), "mock interviews");
  const scored = mocks.filter((m) => m.technical_score != null);
  const avg = (k: string) => { const xs = mocks.filter((m) => m[k] != null); return xs.length ? (xs.reduce((a, m) => a + Number(m[k]), 0) / xs.length).toFixed(1) : "—"; };
  const byCat = INTERVIEW_CATEGORIES.map((c) => {
    const qs = questions.filter((q) => q.category === c);
    return { c, total: qs.length, ready: qs.filter((q) => q.readiness === "Interview Ready").length };
  });

  return (
    <div className="space-y-8">
      <PageHeader title="Interview preparation" description="Build your question bank, rate your confidence and log mock interviews." />
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="flex flex-col items-center text-center">
          <CardTitle className="mb-3">Interview readiness</CardTitle>
          <ProgressRing value={s.readiness} size={120} stroke={11}><span className="text-2xl font-semibold">{s.readiness}%</span></ProgressRing>
          <p className="mt-2 text-xs text-muted-foreground">Questions 30% · confidence 25% · mock technical 30% · DSA volume 15% (only parts with data count)</p>
        </Card>
        <Card className="md:col-span-2">
          <CardTitle className="mb-3">Questions by category</CardTitle>
          <ul className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            {byCat.map((b) => (
              <li key={b.c} className="flex items-center justify-between gap-2"><span>{b.c}</span><span className="text-muted-foreground">{b.ready}/{b.total} ready{b.total ? ` · ${pct(b.ready, b.total)}%` : ""}</span></li>
            ))}
          </ul>
          <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">Mocks: {mocks.length} · avg technical {avg("technical_score")}/10 · avg communication {avg("communication_score")}/10 {scored.length ? "" : ""}</p>
        </Card>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Question bank</h2>
        <ResourceManager resourceKey="questions" rows={questions} addLabel="Add question" pageSize={10} />
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold">Mock interview history</h2>
        <ResourceManager resourceKey="mocks" rows={mocks} addLabel="Log mock interview" pageSize={10} emptyHint="Log your first mock interview to track technical and communication scores." />
      </section>
    </div>
  );
}
