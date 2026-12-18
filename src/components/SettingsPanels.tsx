"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Bell, BellOff, Download, LogOut, Trash2 } from "lucide-react";
import { Badge, Button, Card, CardTitle, Field, Input, Select, useToast } from "@/components/ui";
import { REMINDER_COPY, type Pref } from "@/components/Reminders";
import { deleteMyData, savePreference, saveProfile } from "@/app/actions";
import { signOut } from "@/app/(auth)/actions";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function ProfileForm({ name, ctc }: { name: string; ctc: number }) {
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = React.useTransition();
  return (
    <Card>
      <CardTitle className="mb-3">Profile</CardTitle>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const r = await saveProfile({ display_name: String(fd.get("name")), target_ctc_lpa: Number(fd.get("ctc")) });
          if (r.ok) { toast("Profile saved"); router.refresh(); } else toast(r.error, "error");
        });
      }}>
        <Field label="Display name" htmlFor="name"><Input id="name" name="name" defaultValue={name} required maxLength={80} /></Field>
        <Field label="Target CTC (LPA, ₹)" htmlFor="ctc"><Input id="ctc" name="ctc" type="number" step="0.5" min={0} defaultValue={ctc} required /></Field>
        <div className="sm:col-span-2"><Button type="submit" loading={pending}>Save profile</Button></div>
      </form>
    </Card>
  );
}

export function NotificationSettings({ prefs }: { prefs: Pref[] }) {
  const toast = useToast();
  const router = useRouter();
  const [perm, setPerm] = React.useState<NotificationPermission | "unsupported">("default");
  const [pending, start] = React.useTransition();
  React.useEffect(() => { setPerm(typeof Notification === "undefined" ? "unsupported" : Notification.permission); }, []);

  const ask = async () => {
    if (typeof Notification === "undefined") return;
    const p = await Notification.requestPermission();
    setPerm(p);
    toast(p === "granted" ? "Notifications allowed" : "Permission not granted — reminders can't be shown", p === "granted" ? "success" : "error");
  };
  const save = (p: Pref, patch: Partial<Pref>) =>
    start(async () => {
      const n = { ...p, ...patch };
      const r = await savePreference(p.kind, { enabled: n.enabled, remind_time: n.remind_time.slice(0, 5), day_of_week: n.day_of_week, day_of_month: n.day_of_month });
      if (r.ok) { toast("Reminder saved"); router.refresh(); } else toast(r.error, "error");
    });
  const test = async () => {
    const reg = await navigator.serviceWorker?.getRegistration();
    const opts = { body: "This is how your reminders will look.", icon: "/icons/192" };
    if (reg) await reg.showNotification("Career OS test", opts); else new Notification("Career OS test", opts);
  };

  return (
    <Card>
      <CardTitle className="mb-3 flex items-center gap-2"><Bell className="h-4 w-4" />Reminders</CardTitle>
      <div className="mb-4 rounded-xl bg-muted/60 p-3 text-sm">
        {perm === "unsupported" && <p>This browser doesn&apos;t support notifications.</p>}
        {perm === "granted" && <p className="flex items-center gap-2"><Badge tone="success">Allowed</Badge>Browser notifications are enabled. <button onClick={test} className="text-primary hover:underline">Send a test</button></p>}
        {perm === "denied" && <p className="flex items-center gap-2"><BellOff className="h-4 w-4" />Notifications are blocked. Enable them in your browser&apos;s site settings, then reload — reminders won&apos;t appear until then.</p>}
        {perm === "default" && <div className="flex flex-wrap items-center gap-3"><span>Notifications are <b>not enabled</b> yet.</span><Button size="sm" onClick={ask}>Allow notifications</Button></div>}
        <p className="mt-2 text-xs text-muted-foreground">Reminders fire while Career OS is open (browser tab or installed app). There is no background push server, so nothing is delivered when the app is fully closed.</p>
      </div>
      <ul className="divide-y">
        {prefs.map((p) => (
          <li key={p.kind} className="flex flex-wrap items-center gap-3 py-3">
            <label className="flex min-w-44 flex-1 items-center gap-3 text-sm font-medium">
              <input type="checkbox" className="h-5 w-5 accent-[var(--primary)]" checked={p.enabled} disabled={pending || perm !== "granted"} onChange={(e) => save(p, { enabled: e.target.checked })} />
              {REMINDER_COPY[p.kind]?.label ?? p.kind}
            </label>
            {p.kind === "weekly_assessment" && (
              <Select aria-label="Day of week" className="w-36" value={p.day_of_week} onChange={(e) => save(p, { day_of_week: Number(e.target.value) })}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</Select>
            )}
            {p.kind === "monthly_goals" && (
              <Select aria-label="Day of month" className="w-32" value={p.day_of_month} onChange={(e) => save(p, { day_of_month: Number(e.target.value) })}>{Array.from({ length: 28 }, (_, i) => <option key={i} value={i + 1}>Day {i + 1}</option>)}</Select>
            )}
            <Input aria-label={`${REMINDER_COPY[p.kind]?.label} time (IST)`} type="time" className="w-32" defaultValue={p.remind_time.slice(0, 5)} onBlur={(e) => e.target.value && e.target.value !== p.remind_time.slice(0, 5) && save(p, { remind_time: e.target.value })} />
          </li>
        ))}
      </ul>
      {perm !== "granted" && <p className="mt-2 text-xs text-muted-foreground">Allow notifications first to enable individual reminders. Times are in IST.</p>}
    </Card>
  );
}

export function DataPanel() {
  const toast = useToast();
  const router = useRouter();
  const [confirm, setConfirm] = React.useState("");
  const [pending, start] = React.useTransition();
  return (
    <Card>
      <CardTitle className="mb-3">Your data</CardTitle>
      <div className="space-y-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-md text-muted-foreground">Download everything you&apos;ve stored (topics, logs, DSA, projects, jobs…) as a JSON file.</p>
          <a href="/api/export" download><Button variant="outline"><Download className="h-4 w-4" />Export my data</Button></a>
        </div>
        <div className="rounded-xl border border-danger/40 p-3">
          <p className="font-medium text-danger">Delete my personal data</p>
          <p className="mt-1 text-muted-foreground">Permanently erases all your notes, logs, problems, applications and progress, then restores the blank default roadmap template. To remove the login itself, delete the user in the Supabase dashboard (Authentication → Users).</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Input aria-label='Type DELETE to confirm' placeholder='Type DELETE to confirm' value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            <Button variant="danger" loading={pending} disabled={confirm !== "DELETE"} onClick={() => start(async () => {
              const r = await deleteMyData(confirm, true);
              if (r.ok) { toast("All personal data deleted"); setConfirm(""); router.refresh(); } else toast(r.error, "error");
            })}><Trash2 className="h-4 w-4" />Delete</Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function SignOutButton() {
  return <form action={signOut}><Button variant="outline" type="submit"><LogOut className="h-4 w-4" />Log out</Button></form>;
}
