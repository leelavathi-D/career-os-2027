"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Pencil, Trash2, ChevronDown, ExternalLink, ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { Badge, Button, Card, ConfirmDialog, EmptyState, Input, Select, useToast } from "@/components/ui";
import { ConceptList, type Concept } from "./ConceptList";
import type { DayConcept } from "@/components/DailyConcepts";
import { RecordDialog, type OptionSets } from "./RecordDialog";
import { RESOURCES, valueTone, type Field } from "@/lib/resources";
import { deleteRecord, quickAction } from "@/app/actions";
import { formatDate, formatTime } from "@/lib/date";
import { cn } from "@/lib/utils";

type Row = Record<string, any> & { id: string }; // eslint-disable-line @typescript-eslint/no-explicit-any
const PAGE = 12;

function display(fl: Field | undefined, v: unknown, optionSets: OptionSets): React.ReactNode {
  if (v == null || v === "") return "—";
  if (!fl) return String(v);
  switch (fl.type) {
    case "date": return formatDate(String(v), { day: "numeric", month: "short", year: "numeric" });
    case "time": return formatTime(String(v));
    case "boolean": return v ? "Yes" : "No";
    case "lines": return (v as string[]).length ? (v as string[]).join(", ") : "—";
    case "multiselect": {
      const labels = (v as string[]).map((x) => (fl.optionsKey ? optionSets[fl.optionsKey]?.find((o) => o.value === x)?.label : x)).filter(Boolean);
      return labels.length ? labels.join(", ") : "—";
    }
    case "rating": return `${v}/5`;
    case "url": return <a href={String(v)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">Open <ExternalLink className="h-3 w-3" /></a>;
    case "select":
      if (fl.optionsKey) return optionSets[fl.optionsKey]?.find((o) => o.value === v)?.label ?? String(v);
      return String(v);
    case "number":
      if (fl.name === "duration_minutes" || fl.name === "time_taken_minutes") return `${v} min`;
      if (fl.name === "expected_ctc_lpa") return `₹${v} LPA`;
      if (fl.name.endsWith("hours")) return `${v} h`;
      if (fl.name === "completion_pct") return `${v}%`;
      return String(v);
    default: return String(v);
  }
}

export function ResourceManager({ resourceKey, rows: rawRows, optionSets = {}, overrides, addLabel, emptyTitle, emptyHint, pageSize = PAGE, concepts, dayConcepts }: {
  resourceKey: string; rows: Record<string, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
   optionSets?: OptionSets; overrides?: Record<string, unknown>; addLabel?: string; emptyTitle?: string; emptyHint?: string; pageSize?: number; concepts?: Concept[]; dayConcepts?: DayConcept[];
}) {
  const res = RESOURCES[resourceKey];
  const rows = rawRows as Row[];
  const toast = useToast();
  const router = useRouter();
  const [q, setQ] = React.useState("");
  const [filters, setFilters] = React.useState<Record<string, string>>({});
  const [sortIdx, setSortIdx] = React.useState(0);
  const [page, setPage] = React.useState(0);
  const [editing, setEditing] = React.useState<Row | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [deleting, setDeleting] = React.useState<Row | null>(null);
  const [open, setOpen] = React.useState<string | null>(null);
  const [busy, start] = React.useTransition();
  const fieldMap = React.useMemo(() => Object.fromEntries(res.fields.map((f) => [f.name, f])), [res]);

  const filterOptions = (field: string) => {
    const fl = fieldMap[field];
    if (fl?.optionsKey) return optionSets[fl.optionsKey] ?? [];
    if (fl?.options) return fl.options.map((o) => ({ value: o, label: o }));
    if (fl?.type === "boolean") return [{ value: "true", label: "Yes" }, { value: "false", label: "No" }];
    return [...new Set(rows.map((r) => String(r[field] ?? "")).filter(Boolean))].sort().map((o) => ({ value: o, label: o }));
  };

  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    let out = rows.filter((r) => {
      if (needle && !res.searchFields.some((f) => String(r[f] ?? "").toLowerCase().includes(needle))) return false;
      return Object.entries(filters).every(([k, v]) => !v || String(r[k]) === v);
    });
    const s = res.sorts[sortIdx];
    if (s) {
      out = [...out].sort((a, b) => {
        const av = a[s.field], bv = b[s.field];
        if (av == null && bv == null) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        const c = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv), undefined, { numeric: true });
        return s.asc ? c : -c;
      });
    }
    return out;
  }, [rows, q, filters, sortIdx, res]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages - 1);
  const visible = filtered.slice(cur * pageSize, cur * pageSize + pageSize);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, okMsg: string) =>
    start(async () => {
      const r = await fn();
      if (r.ok) { toast(okMsg); router.refresh(); } else toast(r.error ?? "Failed", "error");
    });

  const shown = new Set([res.titleField, ...res.badges, ...res.meta]);
  const detailFields = res.fields.filter((f) => !shown.has(f.name) && !f.hidden);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        {res.searchFields.length > 0 && (
          <div className="relative min-w-0 flex-1 sm:min-w-56">
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" aria-hidden />
            <Input aria-label={`Search ${res.plural.toLowerCase()}`} placeholder={`Search ${res.plural.toLowerCase()}…`} value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} className="pl-9" />
          </div>
        )}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {res.filters.map((fl) => (
            <Select key={fl.field} aria-label={fl.label} value={filters[fl.field] ?? ""} onChange={(e) => { setFilters((s) => ({ ...s, [fl.field]: e.target.value })); setPage(0); }} className="sm:w-40">
              <option value="">All {fl.label.toLowerCase()}s</option>
              {filterOptions(fl.field).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          ))}
          {res.sorts.length > 1 && (
            <Select aria-label="Sort by" value={sortIdx} onChange={(e) => setSortIdx(Number(e.target.value))} className="sm:w-44">
              {res.sorts.map((s, i) => <option key={s.label} value={i}>Sort: {s.label}</option>)}
            </Select>
          )}
        </div>
        <Button onClick={() => setCreating(true)} className="sm:ml-auto"><Plus className="h-4 w-4" />{addLabel ?? `Add ${res.label}`}</Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<Inbox className="h-8 w-8" />} title={rows.length ? "Nothing matches your filters" : emptyTitle ?? `No ${res.plural.toLowerCase()} yet`}
          hint={rows.length ? "Try clearing the search or filters." : emptyHint ?? `Add your first ${res.label} to get started.`}
          action={!rows.length ? <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" />{addLabel ?? `Add ${res.label}`}</Button> : undefined} />
      ) : (
        <ul className="space-y-2.5">
          {visible.map((r) => {
            const expanded = open === r.id;
            const titleField = fieldMap[res.titleField];
            const quick = Object.entries(res.quick ?? {}).filter(([, a]) => a.when(r));
            return (
              <li key={r.id}>
                <Card className="animate-in !p-3.5 transition hover:shadow-md sm:!p-4">
                  <div className="flex items-start gap-3">
                    <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(expanded ? null : r.id)} aria-expanded={expanded}>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-medium leading-snug">
                          {titleField?.type === "date" ? formatDate(String(r[res.titleField]), { weekday: "short", day: "numeric", month: "short", year: "numeric" })
                            : titleField?.name === "metric" ? String(r[res.titleField]).replaceAll("_", " ") : String(r[res.titleField] ?? "")}
                        </span>
                        {res.badges.map((b) => {
                          const v = r[b];
                          if (v == null || v === "") return null;
                          const fl = fieldMap[b];
                          const text = fl?.type === "boolean" ? (v ? "Solved" : "Unsolved") : fl?.type === "rating" ? `Confidence ${v}/5` : fl?.optionsKey ? optionSets[fl.optionsKey]?.find((o) => o.value === v)?.label ?? String(v) : String(v);
                          return <Badge key={b} tone={fl?.type === "boolean" ? (v ? "success" : "neutral") : valueTone(v)}>{text}</Badge>;
                        })}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                        {res.meta.map((m) => {
                          const v = r[m];
                          if (v == null || v === "" || (Array.isArray(v) && !v.length)) return null;
                          const long = typeof v === "string" && v.length > 60;
                          if (long) return null;
                          return <span key={m}>{fieldMap[m]?.label.split(" (")[0]}: <span className="text-foreground/80">{display(fieldMap[m], v, optionSets)}</span></span>;
                        })}
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button variant="ghost" size="icon" aria-label={`Edit ${String(r[res.titleField])}`} onClick={() => setEditing(r)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" aria-label={`Delete ${String(r[res.titleField])}`} onClick={() => setDeleting(r)}><Trash2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" aria-label={expanded ? "Collapse details" : "Expand details"} aria-expanded={expanded} onClick={() => setOpen(expanded ? null : r.id)}><ChevronDown className={cn("h-4 w-4 text-muted-foreground transition", expanded && "rotate-180")} aria-hidden /></Button>
                    </div>
                  </div>
                  {quick.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {quick.map(([k, a]) => (
                        <Button key={k} size="sm" variant={a.tone === "warning" ? "outline" : a.tone === "success" ? "secondary" : "secondary"} disabled={busy}
                          onClick={() => run(() => quickAction(resourceKey, r.id, k), a.label === "Mark complete" ? "Topic marked complete 🎉" : `${a.label} ✓`)}>{a.label}</Button>
                      ))}
                    </div>
                  )}
                  {expanded && (
                    <dl className="mt-3 grid gap-3 border-t pt-3 text-sm sm:grid-cols-2">
                      {[...res.meta.filter((m) => typeof r[m] === "string" && String(r[m]).length > 60).map((m) => fieldMap[m]), ...detailFields].map((fl) => {
                        const v = r[fl.name];
                        const empty = v == null || v === "" || (Array.isArray(v) && !v.length);
                        return (
                          <div key={fl.name} className={fl.full || fl.type === "textarea" ? "sm:col-span-2" : ""}>
                            <dt className="text-xs font-medium text-muted-foreground">{fl.label}</dt>
                            <dd className="mt-0.5 whitespace-pre-wrap break-words">
                              {empty ? "—" : fl.type === "lines" && fl.name.match(/resources|docs/) ? (
                                <ul className="space-y-0.5">{(v as string[]).map((u) => <li key={u}>{/^https?:/.test(u) ? <a className="text-primary hover:underline break-all" href={u} target="_blank" rel="noopener noreferrer">{u}</a> : u}</li>)}</ul>
                              ) : display(fl, v, optionSets)}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  )}
                  {expanded && dayConcepts && (() => {
                    const dc = dayConcepts.filter((c) => c.day === r.log_date);
                    return (
                      <div className="mt-3 border-t pt-3">
                        <p className="text-xs font-medium text-muted-foreground">Concepts learned ({dc.length})</p>
                        {dc.length ? <ul className="mt-1.5 space-y-1 text-sm">{dc.map((c) => <li key={c.id}><span className="text-muted-foreground">{c.topic_name} · </span>{c.title}</li>)}</ul> : <p className="mt-1 text-sm">—</p>}
                      </div>
                    );
                  })()}
                  {expanded && concepts && <div className="mt-3 border-t pt-3"><ConceptList topicId={r.id} concepts={concepts.filter((c) => c.topic_id === r.id)} /></div>}
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
          <span>{filtered.length} {res.plural.toLowerCase()} · page {cur + 1} of {pages}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={cur === 0} onClick={() => setPage(cur - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" />Prev</Button>
            <Button variant="outline" size="sm" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} aria-label="Next page">Next<ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      )}

      <RecordDialog resourceKey={resourceKey} open={creating} onClose={() => setCreating(false)} optionSets={optionSets} overrides={overrides} />
      <RecordDialog resourceKey={resourceKey} open={!!editing} onClose={() => setEditing(null)} row={editing} optionSets={optionSets} />
      <ConfirmDialog open={!!deleting} title={`Delete ${res.label}?`} loading={busy}
        message={`"${deleting ? String(deleting[res.titleField]) : ""}" will be permanently deleted. ${res.deleteNote ? res.deleteNote + " " : ""}This can't be undone.`}
        onClose={() => setDeleting(null)}
        onConfirm={() => { const d = deleting!; run(() => deleteRecord(resourceKey, d.id), `${res.label[0].toUpperCase() + res.label.slice(1)} deleted`); setDeleting(null); }} />
    </div>
  );
}
