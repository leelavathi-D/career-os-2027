import { Card } from "@/components/ui";

export function FoundationMissing() {
  return (
    <Card className="border-warning/40">
      <h2 className="font-semibold">One-time database setup needed</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        The December Foundation Phase tables don&apos;t exist in your Supabase project yet. Open Supabase → SQL Editor, run
        <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">supabase/migrations/0007_foundation_phase.sql</code>
        and refresh this page.
      </p>
    </Card>
  );
}
