"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, GitBranch, Pencil, Plus, Trash2, BookOpen } from "lucide-react";
import { Badge, Button, Card, ConfirmDialog, EmptyState, Input, Progress, ProgressRing, useToast } from "@/components/ui";
import { RecordDialog } from "@/components/resource/RecordDialog";
import { TaskCheck } from "@/components/QuickButton";
import { deleteRecord, saveRecord } from "@/app/actions";
import { valueTone } from "@/lib/resources";

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
interface Item { project: Row; tasks: Row[]; done: number; total: number; pct: number }

export function ProjectBoard({ rows }: { rows: Item[] }) {
  const toast = useToast();
  const router = useRouter();
  const [editing, setEditing] = React.useState<Row | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [del, setDel] = React.useState<Row | null>(null);
  const [delTask, setDelTask] = React.useState<Row | null>(null);
  const [pending, start] = React.useTransition();

  const addTask = (projectId: string, title: string, milestone: boolean, reset: () => void) =>
    start(async () => {
      const r = await saveRecord("project_tasks", null, { project_id: projectId, title, is_milestone: milestone, done: false });
      if (r.ok) { toast(milestone ? "Milestone added" : "Task added"); reset(); router.refresh(); } else toast(r.error, "error");
    });
  const remove = (key: string, id: string, msg: string, after: () => void) =>
    start(async () => {
      const r = await deleteRecord(key, id);
      after();
      if (r.ok) { toast(msg); router.refresh(); } else toast(r.error, "error");
    });

  return (
    <div>
      <div className="mb-4 flex justify-end"><Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" />Add project</Button></div>
      {rows.length === 0 && <EmptyState title="No projects yet" hint="Add a project to start tracking milestones." />}
      <div className="space-y-5">
        {rows.map(({ project: p, tasks, done, total, pct }) => (
          <Card key={p.id} className="animate-in">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <ProgressRing value={pct} size={88} stroke={9}><span className="text-lg font-semibold">{pct}%</span></ProgressRing>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">{p.name}</h2><Badge tone={valueTone(p.status)}>{p.status}</Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">{(p.tech_stack ?? []).map((t: string) => <Badge key={t}>{t}</Badge>)}</div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {p.repo_url && <a className="inline-flex items-center gap-1 text-primary hover:underline" href={p.repo_url} target="_blank" rel="noopener noreferrer"><GitBranch className="h-4 w-4" />Repository</a>}
                  {p.live_url && <a className="inline-flex items-center gap-1 text-primary hover:underline" href={p.live_url} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" />Live</a>}
                  {(p.docs_links ?? []).map((u: string) => <a key={u} className="inline-flex items-center gap-1 text-primary hover:underline" href={u} target="_blank" rel="noopener noreferrer"><BookOpen className="h-4 w-4" />Docs</a>)}
                  {!p.repo_url && !p.live_url && <span className="text-muted-foreground">Add repository and live URLs via Edit.</span>}
                </div>
                {p.challenges && <p className="mt-3 whitespace-pre-wrap rounded-xl bg-muted/60 p-3 text-sm"><span className="font-medium">Challenges & solutions: </span>{p.challenges}</p>}
              </div>
              <div className="flex gap-1 sm:flex-col">
                <Button variant="ghost" size="icon" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" aria-label={`Delete ${p.name}`} onClick={() => setDel(p)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>

            <div className="mt-5 border-t pt-4">
              <div className="mb-2 flex items-center justify-between text-sm"><span className="font-medium">Milestones & tasks</span><span className="text-muted-foreground">{done}/{total} done</span></div>
              <Progress value={pct} className="mb-3" label={`${p.name} progress`} />
              <ul className="grid gap-x-4 sm:grid-cols-2">
                {tasks.map((t) => (
                  <li key={t.id} className="group flex items-center">
                    <div className="min-w-0 flex-1"><TaskCheck id={t.id} done={t.done} label={t.title} milestone={t.is_milestone} /></div>
                    <button aria-label={`Delete ${t.title}`} onClick={() => setDelTask(t)} className="rounded-lg p-2 text-muted-foreground opacity-60 hover:bg-muted hover:opacity-100"><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
              <NewTask onAdd={(title, m, reset) => addTask(p.id, title, m, reset)} pending={pending} />
            </div>
          </Card>
        ))}
      </div>

      <RecordDialog resourceKey="projects" open={creating} onClose={() => setCreating(false)} />
      <RecordDialog resourceKey="projects" open={!!editing} onClose={() => setEditing(null)} row={editing} />
      <ConfirmDialog open={!!del} title="Delete project?" message={`"${del?.name}" and all its tasks will be permanently deleted.`} loading={pending} onClose={() => setDel(null)}
        onConfirm={() => remove("projects", del!.id, "Project deleted", () => setDel(null))} />
      <ConfirmDialog open={!!delTask} title="Delete task?" message={`"${delTask?.title}" will be deleted.`} loading={pending} onClose={() => setDelTask(null)}
        onConfirm={() => remove("project_tasks", delTask!.id, "Task deleted", () => setDelTask(null))} />
    </div>
  );
}

function NewTask({ onAdd, pending }: { onAdd: (title: string, milestone: boolean, reset: () => void) => void; pending: boolean }) {
  const [title, setTitle] = React.useState("");
  const [ms, setMs] = React.useState(false);
  return (
    <form className="mt-3 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (title.trim()) onAdd(title.trim(), ms, () => { setTitle(""); setMs(false); }); }}>
      <Input aria-label="New task title" placeholder="Add a task or milestone…" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
      <label className="flex h-11 shrink-0 items-center gap-2 px-1 text-sm"><input type="checkbox" checked={ms} onChange={(e) => setMs(e.target.checked)} className="h-5 w-5 accent-[var(--primary)]" />Milestone</label>
      <Button type="submit" variant="secondary" loading={pending} disabled={!title.trim()}><Plus className="h-4 w-4" />Add</Button>
    </form>
  );
}
