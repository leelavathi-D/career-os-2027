import { Rocket } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--primary)_18%,transparent),transparent_60%)] p-4">
      <div className="animate-in w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary-2 text-primary-foreground shadow-lg"><Rocket className="h-6 w-6" /></div>
          <h1 className="text-2xl font-semibold tracking-tight">Career OS 2027</h1>
          <p className="text-sm text-muted-foreground">Your six-month path to a ₹12+ LPA engineering role.</p>
        </div>
        {!isSupabaseConfigured() && (
          <p role="alert" className="mb-4 rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm">
            Supabase isn&apos;t configured yet. Copy <code>.env.example</code> to <code>.env.local</code> and fill in your project URL and publishable key (see README).
          </p>
        )}
        <div className="rounded-2xl border bg-card p-5 shadow-xl sm:p-6">{children}</div>
      </div>
    </main>
  );
}
