import { WifiOff } from "lucide-react";

export const metadata = { title: "Offline" };

export default function Offline() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <WifiOff className="h-10 w-10 text-muted-foreground" />
      <h1 className="text-2xl font-semibold">You&apos;re offline</h1>
      <p className="max-w-sm text-muted-foreground">Career OS needs a connection to load and save your records. Your data is safe in Supabase — reconnect and try again.</p>
      <a href="/" className="mt-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground">Retry</a>
    </main>
  );
}
