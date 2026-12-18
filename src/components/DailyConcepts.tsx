"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { Button, Card, Input, Select, useToast } from "@/components/ui";
import { addConcept, deleteConcept } from "@/app/actions";

export type DayConcept = { id: string; topic_id: string; title: string; day: string; topic_name: string };

export function DailyConcepts({ topics, todays }: { topics: { id: string; name: string }[]; todays: DayConcept[] }) {
  const toast = useToast();
  const router = useRouter();
  const [topicId, setTopicId] = React.useState(topics[0]?.id ?? "");
  const [text, setText] = React.useState("");
  const [pending, start] = React.useTransition();
  const selected = topics.some((t) => t.id === topicId) ? topicId : topics[0]?.id ?? "";

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => { const r = await fn(); if (r.ok) { after?.(); router.refresh(); } else toast(r.error ?? "Failed", "error"); });

  return (
    <Card className="!p-4">
      <h2 className="text-sm font-semibold">Concepts learned today</h2>
      <p className="mb-3 text-xs text-muted-foreground">Saved under the topic on your Roadmap, so both pages always match.</p>
      {todays.length > 0 && (
        <ul className="mb-3 space-y-1">
          {todays.map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-sm">
              <span className="break-words"><span className="text-muted-foreground">{c.topic_name} · </span>{c.title}</span>
              <button type="button" aria-label={`Remove ${c.title}`} disabled={pending} onClick={() => run(() => deleteConcept(c.id))} className="mt-0.5 shrink-0 text-muted-foreground hover:text-danger"><X className="h-3.5 w-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
      {topics.length === 0 ? (
        <p className="text-sm text-muted-foreground">Start a topic on the Roadmap page to add concepts here.</p>
      ) : (
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (text.trim()) run(() => addConcept(selected, text), () => setText("")); }}>
          <Select aria-label="Topic" value={selected} onChange={(e) => setTopicId(e.target.value)} className="sm:w-60">
            {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
          <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="What did you learn?" aria-label="New concept" />
          <Button type="submit" disabled={pending || !text.trim()}>Add</Button>
        </form>
      )}
    </Card>
  );
}
