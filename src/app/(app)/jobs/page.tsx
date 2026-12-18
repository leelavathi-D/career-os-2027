import { getSession, must } from "@/lib/session";
import { todayIST } from "@/lib/date";
import { formatLPA, pct } from "@/lib/utils";
import { JOB_STATUSES } from "@/lib/resources";
import { Badge, Card, CardTitle, PageHeader } from "@/components/ui";
import { ResourceManager } from "@/components/resource/ResourceManager";
import { valueTone } from "@/lib/resources";

export const metadata = { title: "Job applications" };

export default async function Jobs() {
  const { supabase } = await getSession();
  const [jobs, companies] = await Promise.all([
    supabase.from("job_applications").select("*").order("created_at", { ascending: false }).then((r) => must(r, "applications")),
    supabase.from("company_preferences").select("*").order("company").then((r) => must(r, "companies")),
  ]);
  const today = todayIST();
  const sent = jobs.filter((j) => !["Interested", "To Apply"].includes(j.status)).length;
  const interviews = jobs.filter((j) => ["Technical Interview", "HR Interview", "Offer"].includes(j.status) || (j.interview_date && j.interview_date <= today)).length;
  const offers = jobs.filter((j) => j.status === "Offer").length;
  const ctcs = jobs.map((j) => j.expected_ctc_lpa).filter((x) => x != null).map(Number);
  const avgCtc = ctcs.length ? ctcs.reduce((a, b) => a + b, 0) / ctcs.length : null;
  const upcoming = jobs.filter((j) => j.interview_date && j.interview_date >= today).sort((a, b) => a.interview_date.localeCompare(b.interview_date)).slice(0, 3);

  const stats = [
    ["Applications sent", String(sent)],
    ["Interviews attended", String(interviews)],
    ["Offers received", String(offers)],
    ["Average expected CTC", formatLPA(avgCtc == null ? null : Math.round(avgCtc * 10) / 10)],
    ["Conversion rate", sent ? `${pct(offers, sent)}% offers · ${pct(interviews, sent)}% interviews` : "—"],
  ];

  return (
    <div className="space-y-8">
      <PageHeader title="Job applications" description="Track every opportunity from interest to offer." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map(([k, v]) => <Card key={k} className="!p-3.5"><p className="text-xs text-muted-foreground">{k}</p><p className="mt-1 text-lg font-semibold leading-tight">{v}</p></Card>)}
      </div>

      <Card>
        <CardTitle className="mb-3">Pipeline</CardTitle>
        <div className="flex flex-wrap gap-2">
          {JOB_STATUSES.map((st) => <Badge key={st} tone={valueTone(st)} className="px-3 py-1">{st}: {jobs.filter((j) => j.status === st).length}</Badge>)}
        </div>
        {upcoming.length > 0 && (
          <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">Upcoming interviews: {upcoming.map((j) => `${j.company} (${j.interview_date})`).join(" · ")}</p>
        )}
      </Card>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Applications</h2>
        <ResourceManager resourceKey="jobs" rows={jobs} addLabel="Add application" emptyTitle="No applications yet" emptyHint="Add roles you're interested in at Deloitte, Thoughtworks and other companies." pageSize={10} />
      </section>

      <section>
        <h2 className="mb-1 text-lg font-semibold">Company preferences</h2>
        <p className="mb-3 text-sm text-muted-foreground">{companies.map((c) => `${c.company}: ${jobs.filter((j) => j.company.toLowerCase() === c.company.toLowerCase()).length} application(s)`).join(" · ")}</p>
        <ResourceManager resourceKey="companies" rows={companies} addLabel="Add company" pageSize={10} />
      </section>
    </div>
  );
}
