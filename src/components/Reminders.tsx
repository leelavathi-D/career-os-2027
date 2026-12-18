"use client";
import * as React from "react";
import { dayOfWeek, nowIST, todayIST } from "@/lib/date";

export interface Pref { kind: string; enabled: boolean; remind_time: string; day_of_week: number; day_of_month: number }

export const REMINDER_COPY: Record<string, { label: string; title: string; body: string; url: string }> = {
  daily_study: { label: "Daily study", title: "Time to study 📚", body: "Your daily mission is waiting. Even 30 focused minutes counts.", url: "/" },
  dsa_practice: { label: "DSA practice", title: "DSA time 🧩", body: "Solve one problem today — every problem makes you stronger.", url: "/dsa" },
  revision: { label: "Revision", title: "Revision time 🔁", body: "Review your due problems and topics to lock them in.", url: "/dsa" },
  weekly_assessment: { label: "Weekly assessment", title: "Weekly review 📝", body: "Reflect on your week and plan the next one.", url: "/weekly" },
  monthly_goals: { label: "Monthly goals", title: "Monthly goals 🎯", body: "Check your monthly goals and roadmap progress.", url: "/" },
};

async function notify(kind: string) {
  const c = REMINDER_COPY[kind];
  const opts: NotificationOptions = { body: c.body, icon: "/icons/192", tag: `career-os-${kind}`, data: { url: c.url } };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) return void (await reg.showNotification(c.title, opts));
  } catch { /* fall through */ }
  new Notification(c.title, opts);
}

/** Fires reminders while the app (tab or installed PWA) is open. There is no push server, so nothing fires when the app is fully closed. */
export function Reminders({ prefs }: { prefs: Pref[] }) {
  React.useEffect(() => {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const tick = () => {
      const now = nowIST();
      const today = todayIST();
      for (const p of prefs) {
        if (!p.enabled || p.remind_time.slice(0, 5) !== now) continue;
        if (p.kind === "weekly_assessment" && dayOfWeek(today) !== p.day_of_week) continue;
        if (p.kind === "monthly_goals" && Number(today.slice(8)) !== p.day_of_month) continue;
        const key = `reminder:${p.kind}:${today}`;
        if (localStorage.getItem(key)) continue; // dedupe only; not used as data storage
        localStorage.setItem(key, "1");
        notify(p.kind);
      }
    };
    tick();
    const id = setInterval(tick, 20000);
    return () => clearInterval(id);
  }, [prefs]);
  return null;
}
