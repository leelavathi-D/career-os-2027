import Link from "next/link";
import { Clock, BookOpenCheck, CheckCircle2, Code2, CalendarDays, Layers } from "lucide-react";
import { getSession } from "@/lib/session";
import { todayIST, diffDays } from "@/lib/date";
import { loadFoundation, foundationStats, FOUNDATION_END } from "@/lib/foundation";
import { Badge, Card, CardTitle, PageHeader, Progress } from "@/components/ui";
import { FoundationHeatmap } from "@/components/FoundationHeatmap";
import { CarryOver } from "@/components/CarryOver";
import { FoundationMissing } from "@/components/FoundationMissing";

export const metadata = { title: "December Foundation" };

function Stat({ icon: Icon, label, value, sub }: { icon: React.ElementType; label: string; value: React.ReactNode; sub?: string }) {
  return (
    <Card className="animate-in !p-3.5 sm:!p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary"><Icon className="h-5 w-5" /></span>
        <div className="min-w-0">
          <p className="truncate text-xs text-muted-foreground">{label}</p>
          <p className="text-xl font-semibold leading-tight tracking-tight">{value}</p>
          {sub && <p className="truncate text-[11px] text-muted-foreground">{sub}</p>}
        </div>
      </div>
    </Card>
  );
}

export default async function Foundation() {
  const { supabase } = await getSession();
  const loaded = await loadFoundation(supabase);
  const today = todayIST();
  const daysLeft = diffDays(FOUNDATION_END, today);

  return (
    <div className="space-y-5">
      <PageHeader title="December 2026 · Foundation Phase"
        description={daysLeft >= 0 ? `Docker, Kafka, Kubernetes, Linux and Microservices before the January roadmap starts. ${daysLeft} day${daysLeft === 1 ? "" : "s"} left in December.` : "December is over — carry any unfinished concepts into January below."}
        actions={<Link href="/foundation/daily" className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground">Log today</Link>} />
      {loaded.missing ? <FoundationMissing /> : <Body data={loaded.data} today={today} />}
    </div>
  );
}

function Body({ data, today }: { data: Parameters<typeof foundationStats>[0]; today: string }) {
  const s = foundationStats(data);
  const techName = new Map(data.techs.map((t) => [t.id, t.name]));
  const carryItems = s.unfinished.map((c) => ({ id: c.id as string, name: c.name as string, tech: (techName.get(c.technology_id) ?? "") as string, status: c.status as string, hours: Number(c.study_hours) }));
  return (
    <>
      <p className="text-xs text-muted-foreground">Kept separate from the January–June roadmap: nothing here changes its completion percentages.</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Clock} label="Total study hours" value={`${s.hours} h`} sub={`${s.activeDays} active day${s.activeDays === 1 ? "" : "s"}`} />
        <Stat icon={BookOpenCheck} label="Concepts studied" value={`${s.studied}/${s.totalConcepts}`} sub="started or beyond" />
        <Stat icon={CheckCircle2} label="Concepts completed" value={`${s.completed}/${s.totalConcepts}`} sub={`${s.carried} carried to January`} />
        <Stat icon={Code2} label="DSA solved in December" value={data.dsaSolved} sub={`${data.dsaAttempted} attempted`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle className="flex items-center gap-2"><Layers className="h-4 w-4" />Technology-wise progress</CardTitle>
          {s.perTech.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No technologies yet. <Link href="/foundation/technologies" className="text-primary underline">Add one</Link>.</p> : (
            <ul className="mt-3 space-y-4">
              {s.perTech.map(({ tech, total, done, started, pct, loggedHours, conceptHours, confidence }) => (
                <li key={tech.id}>
                  <div className="flex items-baseline justify-between gap-2">
                    <Link href="/foundation/concepts" className="font-medium hover:text-primary">{tech.name}</Link>
                    <span className="text-xs text-muted-foreground">{done}/{total} completed · {pct}%</span>
                  </div>
                  <Progress value={pct} className="mt-1.5" label={`${tech.name} progress`} />
                  <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    <span>{started} started</span><span>{loggedHours} h logged</span><span>{conceptHours} h on concepts</span>{confidence != null && <span>avg confidence {confidence}/5</span>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="lg:col-span-2">
          <CardTitle className="flex items-center gap-2"><CalendarDays className="h-4 w-4" />Daily activity</CardTitle>
          <div className="mt-3"><FoundationHeatmap minutesByDay={s.minutesByDay} today={today} /></div>
        </Card>
      </div>

      <CarryOver items={carryItems} />
      {s.carried > 0 && <p className="text-xs text-muted-foreground"><Badge tone="primary">{s.carried}</Badge> concept{s.carried === 1 ? "" : "s"} already live in January — find them on the <Link href="/roadmap" className="text-primary underline">Roadmap</Link>.</p>}
    </>
  );
}
