"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Button, useToast } from "@/components/ui";
import { quickAction, completeRevision, toggleTask, toggleSession } from "@/app/actions";

type R = { ok: boolean; error?: string };
function useRun() {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const run = (fn: () => Promise<R>, ok: string) =>
    start(async () => {
      const r = await fn();
      if (r.ok) { toast(ok); router.refresh(); } else toast(r.error ?? "Failed", "error");
    });
  return { pending, run };
}

export function TopicQuick({ id, action, label, variant = "secondary" }: { id: string; action: "start" | "complete" | "reopen"; label: string; variant?: "secondary" | "outline" | "primary" }) {
  const { pending, run } = useRun();
  return <Button size="sm" variant={variant} loading={pending} onClick={() => run(() => quickAction("topics", id, action), action === "complete" ? "Topic completed 🎉" : "Updated")}>{label}</Button>;
}

export function RevisionDone({ id }: { id: string }) {
  const { pending, run } = useRun();
  return <Button size="sm" variant="secondary" loading={pending} onClick={() => run(() => completeRevision(id), "Revision done ✓")}>Revised</Button>;
}

export function TaskCheck({ id, done, label, milestone }: { id: string; done: boolean; label: string; milestone?: boolean }) {
  const { pending, run } = useRun();
  const [optimistic, setOptimistic] = React.useState(done);
  React.useEffect(() => setOptimistic(done), [done]);
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-muted/60">
      <input type="checkbox" className="h-5 w-5 accent-[var(--primary)]" checked={optimistic} disabled={pending}
        onChange={(e) => { setOptimistic(e.target.checked); run(() => toggleTask(id, e.target.checked), e.target.checked ? "Task completed ✓" : "Task reopened"); }} />
      <span className={optimistic ? "text-muted-foreground line-through" : ""}>{label}</span>
      {milestone && <span className="ml-auto text-[10px] font-medium uppercase tracking-wide text-primary">Milestone</span>}
    </label>
  );
}

export function SessionCheck({ slotId, date, done, children }: { slotId: string; date: string; done: boolean; children: React.ReactNode }) {
  const { pending, run } = useRun();
  const [v, setV] = React.useState(done);
  React.useEffect(() => setV(done), [done]);
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3">
      <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--primary)]" checked={v} disabled={pending}
        onChange={(e) => { setV(e.target.checked); run(() => toggleSession(slotId, date, e.target.checked), e.target.checked ? "Session completed ✓" : "Session unmarked"); }} />
      <div className={v ? "opacity-60" : ""}>{children}</div>
    </label>
  );
}
