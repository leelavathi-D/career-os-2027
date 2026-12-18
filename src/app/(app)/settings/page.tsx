import { getSession, must } from "@/lib/session";
import { Card, CardTitle, PageHeader } from "@/components/ui";
import { ResourceManager } from "@/components/resource/ResourceManager";
import { NotificationSettings, ProfileForm, DataPanel, SignOutButton } from "@/components/SettingsPanels";
import { InstallButton } from "@/components/InstallButton";

export const metadata = { title: "Settings" };
const KINDS = ["daily_study", "dsa_practice", "revision", "weekly_assessment", "monthly_goals"];

export default async function Settings() {
  const { supabase, user } = await getSession();
  const [profile, prefs, goals] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then((r) => r.data),
    supabase.from("notification_preferences").select("*").then((r) => must(r, "reminders")),
    supabase.from("study_goals").select("*").then((r) => must(r, "goals")),
  ]);
  const sorted = [...prefs].sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind));

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description={user.email ?? ""} actions={<SignOutButton />} />
      <ProfileForm name={profile?.display_name ?? ""} ctc={Number(profile?.target_ctc_lpa ?? 12)} />
      <NotificationSettings prefs={sorted} />
      <section>
        <h2 className="mb-1 text-lg font-semibold">Study goals</h2>
        <p className="mb-3 text-sm text-muted-foreground">Targets used by the dashboard, daily mission and weekly score.</p>
        <ResourceManager resourceKey="goals" rows={goals} addLabel="Add / update goal" pageSize={20} />
      </section>
      <Card>
        <CardTitle className="mb-2">Install on your phone</CardTitle>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li><b>Android (Chrome):</b> menu ⋮ → “Install app” / “Add to Home screen”.</li>
          <li><b>iPhone (Safari):</b> Share → “Add to Home Screen”.</li>
          <li><b>Desktop (Chrome/Edge):</b> install icon in the address bar.</li>
        </ul>
        <div className="mt-3"><InstallButton full /></div>
      </Card>
      <DataPanel />
    </div>
  );
}
