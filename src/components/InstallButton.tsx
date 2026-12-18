"use client";
import * as React from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function InstallButton({ className, full }: { className?: string; full?: boolean }) {
  const [evt, setEvt] = React.useState<BIPEvent | null>(null);
  const [installed, setInstalled] = React.useState(false);
  React.useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
    if (standalone) setInstalled(true);
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as BIPEvent); };
    const onInstalled = () => { setInstalled(true); setEvt(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);
  if (installed || !evt) return null; // only shown when the browser says the app is installable
  return (
    <Button variant="outline" size="sm" className={className} onClick={async () => { await evt.prompt(); await evt.userChoice; setEvt(null); }}>
      <Download className="h-4 w-4" />{full ? "Install app" : "Install"}
    </Button>
  );
}
