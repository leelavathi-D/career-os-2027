"use client";
import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Dialog, Button, Input, Textarea, Select, Field, useToast } from "@/components/ui";
import { RESOURCES, buildSchema, toFormValues, type Field as F } from "@/lib/resources";
import { saveRecord } from "@/app/actions";

export type OptionSets = Record<string, { value: string; label: string; group?: string }[]>;

/** Checkbox group whose options come from the page (and can be limited to the chosen parent, e.g. concepts of one technology). */
function DynamicChecks({ fl, form, optionSets }: { fl: F; form: ReturnType<typeof useForm<Record<string, unknown>>>; optionSets: OptionSets }) {
  const parent = fl.dependsOn ? (form.watch(fl.dependsOn) as string) : "";
  const all = optionSets[fl.optionsKey ?? ""] ?? [];
  const options = fl.dependsOn ? all.filter((o) => o.group === parent) : all;
  const raw = form.watch(fl.name);
  const value = React.useMemo(() => (Array.isArray(raw) ? (raw as string[]) : []), [raw]);
  // Drop picks that no longer belong to the chosen parent.
  React.useEffect(() => {
    const valid = value.filter((v) => options.some((o) => o.value === v));
    if (valid.length !== value.length) form.setValue(fl.name, valid, { shouldDirty: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parent]);
  if (!options.length) return <p className="rounded-xl border border-dashed px-3 py-3 text-sm text-muted-foreground">{fl.dependsOn && !parent ? "Choose a technology first." : "No concepts yet for this technology."}</p>;
  const toggle = (v: string) => form.setValue(fl.name, value.includes(v) ? value.filter((x) => x !== v) : [...value, v], { shouldDirty: true });
  return (
    <div className="grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-2" role="group" aria-label={fl.label}>
      {options.map((o) => (
        <label key={o.value} className="flex min-h-11 items-center gap-3 rounded-xl border px-3 text-sm">
          <input type="checkbox" checked={value.includes(o.value)} onChange={() => toggle(o.value)} className="h-5 w-5 shrink-0 accent-[var(--primary)]" /> <span>{o.label}</span>
        </label>
      ))}
    </div>
  );
}

function Control({ fl, form, optionSets, error }: { fl: F; form: ReturnType<typeof useForm<Record<string, unknown>>>; optionSets: OptionSets; error?: string }) {
  const id = `f-${fl.name}`;
  const reg = form.register(fl.name);
  const common = { id, "aria-invalid": !!error, "aria-describedby": error ? `${id}-err` : undefined } as const;

  let control: React.ReactNode;
  switch (fl.type) {
    case "textarea":
      control = <Textarea {...common} {...reg} />;
      break;
    case "lines":
      control = <Textarea {...common} {...reg} placeholder="One per line" />;
      break;
    case "number":
      control = <Input {...common} {...reg} type="number" inputMode="decimal" min={fl.min} max={fl.max} step={fl.step ?? 1} />;
      break;
    case "rating":
      control = (
        <Select {...common} {...reg}>
          <option value="">Not rated</option>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} / 5</option>)}
        </Select>
      );
      break;
    case "date":
      control = <Input {...common} {...reg} type="date" />;
      break;
    case "time":
      control = <Input {...common} {...reg} type="time" />;
      break;
    case "url":
      control = <Input {...common} {...reg} type="url" inputMode="url" placeholder="https://" />;
      break;
    case "boolean":
      control = (
        <label className="flex h-11 items-center gap-3 rounded-xl border px-3 text-sm">
          <input type="checkbox" {...reg} id={id} className="h-5 w-5 accent-[var(--primary)]" />
          Yes
        </label>
      );
      break;
    case "multiselect":
      if (fl.optionsKey) { control = <DynamicChecks fl={fl} form={form} optionSets={optionSets} />; break; }
      control = (
        <div className="grid gap-2 sm:grid-cols-2" role="group" aria-labelledby={`${id}-label`}>
          {fl.options!.map((o) => (
            <label key={o} className="flex min-h-11 items-center gap-3 rounded-xl border px-3 text-sm">
              <input type="checkbox" value={o} {...reg} className="h-5 w-5 accent-[var(--primary)]" /> {o}
            </label>
          ))}
        </div>
      );
      break;
    case "select": {
      const opts = fl.options ? fl.options.map((o) => ({ value: o, label: o })) : optionSets[fl.optionsKey ?? ""] ?? [];
      control = (
        <Select {...common} {...reg}>
          {fl.optionsKey && <option value="">Choose…</option>}
          {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      );
      break;
    }
    default:
      control = (
        <>
          <Input {...common} {...reg} type="text" list={fl.suggest ? `${id}-list` : undefined} autoComplete="off" />
          {fl.suggest && <datalist id={`${id}-list`}>{fl.suggest.map((s) => <option key={s} value={s} />)}</datalist>}
        </>
      );
  }
  return (
    <div className={fl.full ? "sm:col-span-2" : ""}>
      <Field label={fl.label + (fl.required ? " *" : "")} htmlFor={id} error={error} hint={fl.hint}>{control}</Field>
    </div>
  );
}

export function RecordDialog({ resourceKey, open, onClose, row, optionSets = {}, overrides, title }: {
  resourceKey: string; open: boolean; onClose: () => void; row?: Record<string, unknown> | null; optionSets?: OptionSets; overrides?: Record<string, unknown>; title?: string;
}) {
  const res = RESOURCES[resourceKey];
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const [formError, setFormError] = React.useState("");
  const schema = React.useMemo(() => buildSchema(res), [res]);
  const form = useForm<Record<string, unknown>>({
    resolver: zodResolver(schema as never) as never,
    defaultValues: toFormValues(res, row, overrides),
  });

  React.useEffect(() => {
    if (open) {
      form.reset(toFormValues(res, row, overrides));
      setFormError("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, row?.id]);

  const onSubmit = form.handleSubmit((values) => {
    setFormError("");
    start(async () => {
      const r = await saveRecord(resourceKey, (row?.id as string) ?? null, values);
      if (r.ok) {
        toast(row ? `${cap(res.label)} updated` : `${cap(res.label)} added`);
        onClose();
        router.refresh();
      } else {
        setFormError(r.error);
        if (r.fieldErrors) for (const [k, m] of Object.entries(r.fieldErrors)) form.setError(k, { message: m });
        toast(r.error, "error");
      }
    });
  });

  const errs = form.formState.errors;
  return (
    <Dialog open={open} onClose={onClose} title={title ?? `${row ? "Edit" : "Add"} ${res.label}`} wide>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {res.fields.filter((f) => !f.hidden).map((fl) => (
            <Control key={fl.name} fl={fl} form={form} optionSets={optionSets} error={errs[fl.name]?.message as string | undefined} />
          ))}
        </div>
        {formError && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{formError}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={pending}>{row ? "Save changes" : `Add ${res.label}`}</Button>
        </div>
      </form>
    </Dialog>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
