import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { AppShell } from "@/components/AppShell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/login");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Accounts created before the migrations ran (or after "delete my data") get the default roadmap restored.
  const { count } = await supabase.from("learning_months").select("id", { count: "exact", head: true });
  if (!count) await supabase.rpc("seed_my_data");

  const [{ data: profile }, { data: prefs }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase.from("notification_preferences").select("kind,enabled,remind_time,day_of_week,day_of_month"),
  ]);
  return (
    <AppShell name={profile?.display_name ?? user.email ?? "You"} prefs={prefs ?? []}>
      {children}
    </AppShell>
  );
}
