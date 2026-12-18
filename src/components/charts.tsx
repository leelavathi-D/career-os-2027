"use client";
import * as React from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { addDays, parseYMD, MONTH_NAMES } from "@/lib/date";
import { cn } from "@/lib/utils";

const axis = { fontSize: 11, fill: "var(--muted-foreground)" };
const tip = { contentStyle: { background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12, color: "var(--foreground)" }, cursor: { fill: "color-mix(in srgb, var(--primary) 8%, transparent)" } };
const DIFF_COLORS: Record<string, string> = { Easy: "var(--success)", Medium: "var(--warning)", Hard: "var(--danger)" };

function Empty({ text }: { text: string }) {
  return <div className="grid h-full place-items-center text-center text-sm text-muted-foreground">{text}</div>;
}

export function MonthlyProgressChart({ data }: { data: { short: string; pct: number; done: number; total: number }[] }) {
  return (
    <div className="h-56" role="img" aria-label="Monthly roadmap progress chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="short" tick={axis} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={axis} axisLine={false} tickLine={false} unit="%" />
          <Tooltip {...tip} formatter={(v, _n, p) => [`${v}% (${p.payload.done}/${p.payload.total} topics)`, "Complete"]} />
          <Bar dataKey="pct" radius={[8, 8, 0, 0]} fill="var(--primary)" maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WeeklyHoursChart({ data }: { data: { week: string; hours: number }[] }) {
  if (!data.some((d) => d.hours > 0)) return <div className="h-56"><Empty text="Log study sessions in the Daily tracker to see your weekly hours." /></div>;
  return (
    <div className="h-56" role="img" aria-label="Weekly study hours chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="week" tick={axis} axisLine={false} tickLine={false} />
          <YAxis tick={axis} axisLine={false} tickLine={false} />
          <Tooltip {...tip} formatter={(v) => [`${v} h`, "Study hours"]} labelFormatter={(l) => `Week of ${l}`} />
          <Bar dataKey="hours" radius={[8, 8, 0, 0]} fill="var(--primary-2)" maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DsaWeeklyChart({ data }: { data: { week: string; dsa: number }[] }) {
  if (!data.some((d) => d.dsa > 0)) return <div className="h-56"><Empty text="Solve and log DSA problems to see your trend." /></div>;
  return (
    <div className="h-56" role="img" aria-label="DSA problems solved per week">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="week" tick={axis} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
          <Tooltip {...tip} formatter={(v) => [v, "Solved"]} labelFormatter={(l) => `Week of ${l}`} />
          <Line type="monotone" dataKey="dsa" stroke="var(--success)" strokeWidth={2.5} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SkillChart({ data }: { data: { name: string; pct: number; done: number; total: number }[] }) {
  return (
    <div style={{ height: Math.max(180, data.length * 34) }} role="img" aria-label="Skill-wise completion chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
          <XAxis type="number" domain={[0, 100]} hide />
          <YAxis type="category" dataKey="name" width={110} tick={axis} axisLine={false} tickLine={false} />
          <Tooltip {...tip} formatter={(v, _n, p) => [`${v}% (${p.payload.done}/${p.payload.total})`, "Complete"]} />
          <Bar dataKey="pct" radius={6} fill="var(--primary)" background={{ fill: "var(--muted)", radius: 6 }} barSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DsaTopicChart({ data }: { data: { topic: string; count: number }[] }) {
  if (!data.length) return <div className="h-56"><Empty text="No solved problems yet." /></div>;
  return (
    <div style={{ height: Math.max(200, data.length * 30) }} role="img" aria-label="Problems solved by topic">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
          <XAxis type="number" allowDecimals={false} tick={axis} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="topic" width={120} tick={axis} axisLine={false} tickLine={false} />
          <Tooltip {...tip} formatter={(v) => [v, "Solved"]} />
          <Bar dataKey="count" radius={6} fill="var(--primary)" barSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DifficultyChart({ data }: { data: { name: string; value: number }[] }) {
  if (!data.some((d) => d.value > 0)) return <div className="h-56"><Empty text="No solved problems yet." /></div>;
  return (
    <div className="h-56" role="img" aria-label="Problems solved by difficulty">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={3} stroke="none">
            {data.map((d) => <Cell key={d.name} fill={DIFF_COLORS[d.name]} />)}
          </Pie>
          <Tooltip {...tip} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScoreTrendChart({ data }: { data: { week: string; score: number }[] }) {
  if (!data.some((d) => d.score > 0)) return <div className="h-48"><Empty text="Your weekly performance score will appear here." /></div>;
  return (
    <div className="h-48" role="img" aria-label="Weekly performance score trend">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="week" tick={axis} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} tick={axis} axisLine={false} tickLine={false} />
          <Tooltip {...tip} formatter={(v) => [v, "Score"]} />
          <Line type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** GitHub-style learning heatmap: last 26 weeks, Monday-first columns. */
export function Heatmap({ minutesByDay, today }: { minutesByDay: Record<string, number>; today: string }) {
  const WEEKS = 26;
  const startMonday = (() => {
    const dow = (parseYMD(today).getUTCDay() + 6) % 7;
    return addDays(today, -dow - 7 * (WEEKS - 1));
  })();
  const cols = Array.from({ length: WEEKS }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(startMonday, w * 7 + d)));
  const level = (m: number) => (m <= 0 ? 0 : m < 30 ? 1 : m < 90 ? 2 : m < 150 ? 3 : 4);
  const shade = ["bg-muted", "bg-primary/25", "bg-primary/50", "bg-primary/75", "bg-primary"];
  const monthLabels = cols.map((c, i) => {
    const d = parseYMD(c[0]);
    const prev = i > 0 ? parseYMD(cols[i - 1][0]) : null;
    return !prev || prev.getUTCMonth() !== d.getUTCMonth() ? MONTH_NAMES[d.getUTCMonth()].slice(0, 3) : "";
  });
  return (
    <div className="overflow-x-auto pb-1">
      <div className="inline-block min-w-full">
        <div className="mb-1 flex gap-[3px] pl-0 text-[10px] text-muted-foreground">
          {monthLabels.map((l, i) => <div key={i} className="w-3 shrink-0 overflow-visible whitespace-nowrap sm:w-3.5">{l}</div>)}
        </div>
        <div className="flex gap-[3px]" role="img" aria-label="Study activity heatmap for the last 26 weeks">
          {cols.map((col, i) => (
            <div key={i} className="flex flex-col gap-[3px]">
              {col.map((day) => {
                const m = minutesByDay[day] ?? 0;
                const future = day > today;
                return (
                  <div key={day} title={future ? day : `${day}: ${m ? `${Math.round(m)} min` : "no study logged"}`}
                    className={cn("h-3 w-3 rounded-[3px] sm:h-3.5 sm:w-3.5", future ? "opacity-0" : shade[level(m)], day === today && "ring-1 ring-primary ring-offset-1 ring-offset-card")} />
                );
              })}
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
          Less {shade.map((s, i) => <span key={i} className={cn("h-3 w-3 rounded-[3px]", s)} />)} More
        </div>
      </div>
    </div>
  );
}
