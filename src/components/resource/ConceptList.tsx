"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { Button, Input, useToast } from "@/components/ui";
import { addConcept, deleteConcept } from "@/app/actions";

export type Concept = { id: string; topic_id: string; title: string };

export function ConceptList({ topicId, concepts }: { topicId: string; concepts: Concept[] }) {
  const toast = useToast();
  const router = useRouter();
  const [text, setText] = React.useState("");
  const [pending, start] = React.useTransition();

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    start(async () => {
      const r = await addConcept(topicId, text);
      if (r.ok) { setText(""); router.refresh(); } else toast(r.error, "error");
    });
  };
  const remove = (id: string) => start(async () => {
    const r = await deleteConcept(id);
    if (r.ok) router.refresh(); else toast(r.error, "error");
  });

  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground">Concepts learned ({concepts.length})</p>
      {concepts.length > 0 && (
        <ul className="mt-1.5 space-y-1">
          {concepts.map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-sm">
              <span className="break-words">{c.title}</span>
              <button type="button" aria-label={`Remove ${c.title}`} disabled={pending} onClick={() => remove(c.id)} className="mt-0.5 shrink-0 text-muted-foreground hover:text-danger"><X className="h-3.5 w-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} className="mt-2 flex gap-2">
        <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Add a concept you learned…" aria-label="New concept" />
        <Button type="submit" size="sm" disabled={pending || !text.trim()}>Add</Button>
      </form>
    </div>
  );
}
