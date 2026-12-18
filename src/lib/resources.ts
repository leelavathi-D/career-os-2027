import { z } from "zod";
import { todayIST } from "./date";

export type FieldType = "text" | "textarea" | "number" | "date" | "time" | "select" | "boolean" | "url" | "lines" | "multiselect" | "rating" | "uuid";

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  optionsKey?: string; // dynamic options supplied by the page (value/label pairs)
  suggest?: string[]; // datalist suggestions for text inputs
  min?: number;
  max?: number;
  step?: number;
  nullable?: boolean; // number/date/time: empty -> null (otherwise default)
  default?: string | number | boolean | string[]; // "today" is resolved to today's IST date
  hint?: string;
  full?: boolean; // span both columns in the form
  hidden?: boolean; // not rendered in the form (set programmatically)
  dependsOn?: string; // multiselect with optionsKey: only show options whose `group` equals this field's value
}

export interface Quick {
  label: string;
  when: (row: Record<string, unknown>) => boolean;
  patch: (row: Record<string, unknown>, today: string) => Record<string, unknown>;
  tone?: "primary" | "success" | "warning";
}

export interface Resource {
  key: string;
  table: string;
  label: string;
  plural: string;
  fields: Field[];
  titleField: string;
  badges: string[]; // fields rendered as chips
  meta: string[]; // fields rendered as "label: value"
  searchFields: string[];
  filters: { field: string; label: string }[];
  sorts: { label: string; field: string; asc: boolean }[];
  conflict?: string; // upsert target, e.g. "user_id,log_date"
  quick?: Record<string, Quick>;
  validate?: (d: Record<string, unknown>) => string | null;
  beforeSave?: (d: Record<string, unknown>) => Record<string, unknown>;
  paths: string[]; // routes to revalidate
  deleteNote?: string; // extra sentence in the delete confirmation
}

const opt = (s: string) => s.split("|");

export const DSA_TOPICS = ["Arrays","Strings","Hashing","Two pointers","Sliding window","Binary search","Sorting","Linked lists","Stacks","Queues","Trees","Binary search trees","Heaps","Graphs","Recursion","Backtracking","Dynamic programming","Greedy algorithms"];
export const INTERVIEW_CATEGORIES = ["DSA","Python","JavaScript","Backend","SQL","Database design","Kafka","Docker","Microservices","System design","AWS","AI and LLMs","Project explanations","HR questions"];
export const TOPIC_CATEGORIES = ["Python","DSA","Databases","Backend","Kafka","Distributed Systems","DevOps & Cloud","AWS","System Design","Fundamentals","AI & LLMs","Interview Prep","Career","English","Tools","JavaScript","General"];
export const DAILY_ACTIVITIES = ["DSA practice","Technical concept learning","Hands-on coding","Project development","Revision","Interview preparation"];
export const JOB_STATUSES = ["Interested","To Apply","Applied","Assessment","Technical Interview","HR Interview","Offer","Rejected","On Hold"];
export const TOPIC_STATUSES = ["Not Started","In Progress","Completed","Needs Revision"];
export const FOUNDATION_STATUSES = ["Not Started","Learning","Practiced","Completed","Needs Revision"];

const f = (name: string, label: string, type: FieldType, extra: Partial<Field> = {}): Field => ({ name, label, type, ...extra });

export const RESOURCES: Record<string, Resource> = {
  topics: {
    key: "topics", table: "learning_topics", label: "topic", plural: "Topics",
    titleField: "name", badges: ["status", "difficulty", "priority"],
    meta: ["category", "estimated_hours", "actual_hours", "self_score", "completion_date"],
    searchFields: ["name", "description", "notes", "category"],
    filters: [{ field: "month_id", label: "Month" }, { field: "category", label: "Category" }, { field: "status", label: "Status" }],
    sorts: [{ label: "Roadmap order", field: "sort_order", asc: true }, { label: "Name", field: "name", asc: true }, { label: "Priority", field: "priority", asc: true }, { label: "Recently completed", field: "completion_date", asc: false }],
    paths: ["/", "/roadmap", "/achievements"],
    fields: [
      f("name", "Topic name", "text", { required: true, full: true }),
      f("month_id", "Month", "select", { optionsKey: "months", required: true }),
      f("category", "Category", "text", { suggest: TOPIC_CATEGORIES, required: true }),
      f("difficulty", "Difficulty", "select", { options: opt("Beginner|Intermediate|Advanced"), default: "Beginner" }),
      f("priority", "Priority", "select", { options: opt("High|Medium|Low"), default: "Medium" }),
      f("status", "Status", "select", { options: TOPIC_STATUSES, default: "Not Started" }),
      f("start_date", "Start date", "date", { nullable: true }),
      f("completion_date", "Completion date", "date", { nullable: true }),
      f("estimated_hours", "Estimated hours", "number", { min: 0, max: 1000, step: 0.5, default: 0 }),
      f("actual_hours", "Actual hours", "number", { min: 0, max: 1000, step: 0.5, default: 0 }),
      f("self_score", "Self-assessment (0–10)", "number", { min: 0, max: 10, nullable: true }),
      f("description", "Description", "textarea", { full: true }),
      f("resources", "Learning resource links (one per line)", "lines", { full: true }),
      f("assignment", "Practical assignment", "textarea", { full: true }),
      f("interview_questions", "Interview questions", "textarea", { full: true }),
      f("notes", "Personal notes", "textarea", { full: true }),
    ],
    beforeSave: (d) => (d.status === "Completed" && !d.completion_date ? { ...d, completion_date: todayIST() } : d),
    quick: {
      start: { label: "Start", tone: "primary", when: (r) => r.status === "Not Started", patch: (_r, t) => ({ status: "In Progress", start_date: t }) },
      complete: { label: "Mark complete", tone: "success", when: (r) => r.status === "In Progress" || r.status === "Needs Revision" || r.status === "Not Started", patch: (_r, t) => ({ status: "Completed", completion_date: t }) },
      reopen: { label: "Reopen for revision", tone: "warning", when: (r) => r.status === "Completed", patch: () => ({ status: "Needs Revision", completion_date: null }) },
    },
  },

  daily: {
    key: "daily", table: "daily_logs", label: "daily entry", plural: "Daily entries",
    titleField: "log_date", badges: ["confidence"], meta: ["duration_minutes", "dsa_solved", "coding_tasks_done", "completion_pct", "topics_studied"],
    searchFields: ["topics_studied", "notes", "challenges"], filters: [],
    sorts: [{ label: "Newest first", field: "log_date", asc: false }, { label: "Oldest first", field: "log_date", asc: true }],
    conflict: "user_id,log_date", paths: ["/", "/daily", "/weekly", "/achievements", "/timetable"],
    fields: [
      f("log_date", "Date", "date", { required: true, default: "today" }),
      f("start_time", "Study start time", "time", { nullable: true }),
      f("duration_minutes", "Study duration (minutes)", "number", { min: 0, max: 1440, step: 5, default: 0 }),
      f("activities", "Activities completed", "multiselect", { options: DAILY_ACTIVITIES, full: true }),
      f("dsa_attempted", "DSA problems attempted", "number", { min: 0, max: 100, default: 0 }),
      f("dsa_solved", "DSA problems solved", "number", { min: 0, max: 100, default: 0 }),
      f("coding_tasks_done", "Coding tasks completed", "number", { min: 0, max: 100, default: 0 }),
      f("confidence", "Confidence (1–5)", "rating", { min: 1, max: 5, nullable: true }),
      f("completion_pct", "Day completion %", "number", { min: 0, max: 100, nullable: true, hint: "Leave blank to calculate from the activities ticked." }),
      f("topics_studied", "Topics studied", "textarea", { full: true }),
      f("notes", "Learning notes", "textarea", { full: true }),
      f("challenges", "Challenges faced", "textarea", { full: true }),
    ],
    validate: (d) => (Number(d.dsa_solved) > Number(d.dsa_attempted) ? "Solved problems cannot exceed attempted problems." : null),
    beforeSave: (d) => ({ ...d, completion_pct: d.completion_pct ?? Math.round((((d.activities as string[]) ?? []).length / DAILY_ACTIVITIES.length) * 100) }),
  },

  dsa: {
    key: "dsa", table: "dsa_problems", label: "problem", plural: "Problems",
    titleField: "name", badges: ["difficulty", "solved", "revision_status"], meta: ["topic", "platform", "attempt_date", "time_taken_minutes", "attempts", "time_complexity", "next_revision_date"],
    searchFields: ["name", "topic", "solution_notes", "platform"],
    filters: [{ field: "topic", label: "Topic" }, { field: "difficulty", label: "Difficulty" }, { field: "solved", label: "Solved" }, { field: "revision_status", label: "Revision" }],
    sorts: [{ label: "Newest", field: "attempt_date", asc: false }, { label: "Oldest", field: "attempt_date", asc: true }, { label: "Name", field: "name", asc: true }],
    paths: ["/", "/dsa", "/weekly", "/achievements"],
    fields: [
      f("name", "Problem name", "text", { required: true, full: true }),
      f("platform", "Platform", "select", { options: ["LeetCode","HackerRank","GeeksforGeeks","Codeforces","CodeChef","NeetCode","Other"], default: "LeetCode" }),
      f("url", "Problem URL", "url"),
      f("topic", "Topic", "select", { options: DSA_TOPICS, default: "Arrays" }),
      f("difficulty", "Difficulty", "select", { options: ["Easy","Medium","Hard"], default: "Easy" }),
      f("attempt_date", "Attempt date", "date", { required: true, default: "today" }),
      f("solved", "Solved", "boolean", { default: false }),
      f("time_taken_minutes", "Time taken (min)", "number", { min: 0, max: 1440, nullable: true }),
      f("attempts", "Number of attempts", "number", { min: 1, max: 100, default: 1 }),
      f("time_complexity", "Time complexity", "text", { suggest: ["O(1)","O(log n)","O(n)","O(n log n)","O(n²)","O(2ⁿ)"] }),
      f("space_complexity", "Space complexity", "text", { suggest: ["O(1)","O(log n)","O(n)","O(n²)"] }),
      f("revision_status", "Revision status", "select", { options: ["Pending","Scheduled","Mastered"], default: "Pending" }),
      f("next_revision_date", "Next revision date", "date", { nullable: true, hint: "Set automatically (1, 3, 7, 21, 45 days) when you mark a problem solved." }),
      f("optimal_approach", "Optimal approach", "textarea", { full: true }),
      f("solution_notes", "Solution notes", "textarea", { full: true }),
    ],
    quick: { solve: { label: "Mark solved", tone: "success", when: (r) => !r.solved, patch: () => ({ solved: true }) } },
  },

  projects: {
    key: "projects", table: "projects", label: "project", plural: "Projects",
    titleField: "name", badges: ["status"], meta: [], searchFields: ["name", "description"], filters: [],
    sorts: [{ label: "Order", field: "sort_order", asc: true }], paths: ["/", "/projects", "/achievements"],
    fields: [
      f("name", "Project name", "text", { required: true, full: true }),
      f("status", "Status", "select", { options: ["Not Started","In Progress","Completed","On Hold"], default: "Not Started" }),
      f("repo_url", "GitHub repository URL", "url"),
      f("live_url", "Live deployment URL", "url"),
      f("description", "Description", "textarea", { full: true }),
      f("tech_stack", "Technology stack (one per line)", "lines", { full: true }),
      f("docs_links", "Screenshots / documentation links (one per line)", "lines", { full: true }),
      f("challenges", "Challenges and solutions", "textarea", { full: true }),
    ],
  },

  project_tasks: {
    key: "project_tasks", table: "project_tasks", label: "task", plural: "Tasks",
    titleField: "title", badges: [], meta: [], searchFields: ["title"], filters: [], sorts: [],
    paths: ["/", "/projects", "/weekly", "/achievements"],
    fields: [
      f("project_id", "Project", "uuid", { required: true, hidden: true }),
      f("title", "Title", "text", { required: true, full: true }),
      f("is_milestone", "Milestone", "boolean", { default: false }),
      f("done", "Done", "boolean", { default: false }),
    ],
  },

  weekly: {
    key: "weekly", table: "weekly_assessments", label: "weekly assessment", plural: "Weekly assessments",
    titleField: "week_start", badges: [], meta: ["performance_score", "total_hours", "dsa_solved", "topics_completed", "test_score"],
    searchFields: ["strong_areas", "weak_areas", "feedback"], filters: [],
    sorts: [{ label: "Newest", field: "week_start", asc: false }], conflict: "user_id,week_start", paths: ["/weekly", "/", "/achievements"],
    fields: [
      f("week_start", "Week starting (Monday)", "date", { required: true }),
      f("total_hours", "Total study hours", "number", { min: 0, max: 168, step: 0.5, default: 0 }),
      f("dsa_solved", "DSA problems solved", "number", { min: 0, default: 0 }),
      f("topics_completed", "Topics completed", "number", { min: 0, default: 0 }),
      f("project_tasks_done", "Project tasks done", "number", { min: 0, default: 0 }),
      f("days_studied", "Days studied (coding consistency)", "number", { min: 0, max: 7, default: 0 }),
      f("test_score", "Weekly test score (%)", "number", { min: 0, max: 100, nullable: true }),
      f("performance_score", "Performance score", "number", { min: 0, max: 100, default: 0 }),
      f("strong_areas", "Strong areas", "textarea", { full: true }),
      f("weak_areas", "Weak areas", "textarea", { full: true }),
      f("missed_targets", "Missed targets", "textarea", { full: true }),
      f("next_goals", "Next week's goals", "textarea", { full: true }),
      f("feedback", "Personal feedback", "textarea", { full: true }),
    ],
  },

  questions: {
    key: "questions", table: "interview_questions", label: "question", plural: "Questions",
    titleField: "question", badges: ["difficulty", "readiness", "revision_status"], meta: ["category", "topic", "confidence"],
    searchFields: ["question", "topic", "my_answer", "correct_answer"],
    filters: [{ field: "category", label: "Category" }, { field: "readiness", label: "Readiness" }, { field: "revision_status", label: "Revision" }],
    sorts: [{ label: "Newest", field: "created_at", asc: false }, { label: "Lowest confidence", field: "confidence", asc: true }],
    paths: ["/interview", "/", "/achievements"],
    fields: [
      f("question", "Question", "textarea", { required: true, full: true }),
      f("category", "Category", "select", { options: INTERVIEW_CATEGORIES, default: "DSA" }),
      f("topic", "Topic", "text"),
      f("difficulty", "Difficulty", "select", { options: ["Easy","Medium","Hard"], default: "Medium" }),
      f("confidence", "Confidence (1–5)", "rating", { min: 1, max: 5, nullable: true }),
      f("readiness", "Interview readiness", "select", { options: ["Not Ready","Partially Ready","Interview Ready"], default: "Not Ready" }),
      f("revision_status", "Revision status", "select", { options: ["Needs Revision","Revised","Mastered"], default: "Needs Revision" }),
      f("my_answer", "My answer", "textarea", { full: true }),
      f("correct_answer", "Correct answer", "textarea", { full: true }),
    ],
  },

  mocks: {
    key: "mocks", table: "mock_interviews", label: "mock interview", plural: "Mock interviews",
    titleField: "company", badges: [], meta: ["interview_date", "role", "technical_score", "communication_score", "feedback", "areas_to_improve"],
    searchFields: ["company", "role", "feedback"], filters: [],
    sorts: [{ label: "Newest", field: "interview_date", asc: false }], paths: ["/interview", "/", "/achievements"],
    fields: [
      f("interview_date", "Date", "date", { required: true, default: "today" }),
      f("role", "Role", "text"),
      f("company", "Company", "text", { hint: "Company or platform (e.g. Pramp, friend, Deloitte practice)" }),
      f("technical_score", "Technical score (0–10)", "number", { min: 0, max: 10, step: 0.5, nullable: true }),
      f("communication_score", "Communication score (0–10)", "number", { min: 0, max: 10, step: 0.5, nullable: true }),
      f("feedback", "Feedback", "textarea", { full: true }),
      f("areas_to_improve", "Areas to improve", "textarea", { full: true }),
    ],
  },

  jobs: {
    key: "jobs", table: "job_applications", label: "application", plural: "Applications",
    titleField: "company", badges: ["status"], meta: ["job_title", "location", "expected_ctc_lpa", "application_date", "interview_round", "interview_date", "recruiter_contact"],
    searchFields: ["company", "job_title", "notes", "location"],
    filters: [{ field: "status", label: "Status" }],
    sorts: [{ label: "Newest", field: "created_at", asc: false }, { label: "Company", field: "company", asc: true }, { label: "Highest CTC", field: "expected_ctc_lpa", asc: false }],
    paths: ["/jobs", "/"],
    fields: [
      f("company", "Company", "text", { required: true }),
      f("job_title", "Job title", "text", { required: true }),
      f("job_url", "Job URL", "url"),
      f("location", "Job location", "text"),
      f("required_experience", "Required experience", "text", { hint: "e.g. 0–2 years" }),
      f("expected_ctc_lpa", "Expected CTC (LPA, ₹)", "number", { min: 0, max: 500, step: 0.5, nullable: true }),
      f("status", "Application status", "select", { options: JOB_STATUSES, default: "Interested" }),
      f("application_date", "Application date", "date", { nullable: true }),
      f("recruiter_contact", "Recruiter contact", "text"),
      f("interview_date", "Interview date", "date", { nullable: true }),
      f("interview_round", "Interview round", "text"),
      f("required_skills", "Required skills (one per line)", "lines", { full: true }),
      f("feedback", "Feedback", "textarea", { full: true }),
      f("notes", "Notes", "textarea", { full: true }),
    ],
  },

  companies: {
    key: "companies", table: "company_preferences", label: "company", plural: "Company preferences",
    titleField: "company", badges: ["preference"], meta: ["notes"], searchFields: ["company", "notes"], filters: [],
    sorts: [{ label: "Preference", field: "preference", asc: true }, { label: "Name", field: "company", asc: true }],
    conflict: "user_id,company", paths: ["/jobs"],
    fields: [
      f("company", "Company", "text", { required: true }),
      f("preference", "Preference", "select", { options: ["Dream","High","Medium","Low"], default: "Medium" }),
      f("careers_url", "Careers page URL", "url"),
      f("notes", "Notes", "textarea", { full: true }),
    ],
  },

  goals: {
    key: "goals", table: "study_goals", label: "goal", plural: "Goals",
    titleField: "metric", badges: ["period"], meta: ["target"], searchFields: [], filters: [{ field: "period", label: "Period" }],
    sorts: [{ label: "Period", field: "period", asc: true }], conflict: "user_id,period,metric", paths: ["/", "/settings", "/weekly"],
    fields: [
      f("period", "Period", "select", { options: ["daily","weekly","monthly"], default: "weekly" }),
      f("metric", "Metric", "select", { options: ["study_hours","dsa_solved","topics_completed","coding_tasks","revisions"], default: "study_hours" }),
      f("target", "Target", "number", { min: 0, max: 10000, step: 0.5, default: 1 }),
    ],
  },

  slots: {
    key: "slots", table: "timetable_slots", label: "session", plural: "Sessions",
    titleField: "label", badges: ["activity"], meta: ["start_time", "end_time"], searchFields: ["label"],
    filters: [], sorts: [{ label: "Time", field: "start_time", asc: true }], paths: ["/timetable"],
    fields: [
      f("label", "Session", "text", { required: true, full: true }),
      f("day_type", "Applies to", "select", { options: ["weekday","weekend"], default: "weekday" }),
      f("activity", "Type", "select", { options: ["DSA","Learning","Coding","Project","Revision","Break"], default: "Learning" }),
      f("start_time", "Start", "time", { required: true }),
      f("end_time", "End", "time", { required: true }),
      f("sort_order", "Order", "number", { min: 0, max: 100, default: 0 }),
    ],
  },

  /* ───────── December Foundation Phase ───────── */
  ftechs: {
    key: "ftechs", table: "foundation_technologies", label: "technology", plural: "Technologies",
    titleField: "name", badges: ["is_custom_label"], meta: ["roadmap_category"], searchFields: ["name", "description"], filters: [],
    sorts: [{ label: "Order", field: "sort_order", asc: true }, { label: "Name", field: "name", asc: true }],
    paths: ["/foundation"], deleteNote: "All of its concepts are deleted too. Daily-log entries are kept.",
    fields: [
      f("name", "Technology name", "text", { required: true, full: true }),
      f("description", "Description", "textarea", { full: true }),
      f("roadmap_category", "Roadmap category", "text", { suggest: TOPIC_CATEGORIES, hint: "Category used if a concept is carried into January." }),
      f("is_custom", "Custom", "boolean", { default: true, hidden: true }),
      f("sort_order", "Order", "number", { min: 0, max: 1000, default: 100, hidden: true }),
    ],
  },

  fconcepts: {
    key: "fconcepts", table: "foundation_concepts", label: "concept", plural: "Concepts",
    titleField: "name", badges: ["status", "confidence", "carried_label"],
    meta: ["technology_id", "study_hours", "start_date", "completion_date"],
    searchFields: ["name", "description", "impl_notes"],
    filters: [{ field: "technology_id", label: "Technology" }, { field: "status", label: "Status" }],
    sorts: [{ label: "Track order", field: "sort_key", asc: true }, { label: "Name", field: "name", asc: true }, { label: "Most hours", field: "study_hours", asc: false }, { label: "Recently completed", field: "completion_date", asc: false }],
    paths: ["/foundation"],
    fields: [
      f("name", "Concept name", "text", { required: true, full: true }),
      f("technology_id", "Technology", "select", { optionsKey: "technologies", required: true }),
      f("status", "Status", "select", { options: FOUNDATION_STATUSES, default: "Not Started" }),
      f("description", "Description", "textarea", { full: true }),
      f("start_date", "Date started", "date", { nullable: true }),
      f("completion_date", "Date completed", "date", { nullable: true }),
      f("study_hours", "Study hours", "number", { min: 0, max: 1000, step: 0.5, default: 0 }),
      f("confidence", "Confidence (1–5)", "rating", { min: 1, max: 5, nullable: true }),
      f("resource_url", "Learning resource URL", "url", { full: true }),
      f("impl_notes", "Practical implementation notes", "textarea", { full: true }),
      f("is_custom", "Custom", "boolean", { default: true, hidden: true }),
      f("sort_order", "Order", "number", { min: 0, max: 10000, default: 1000, hidden: true }),
    ],
    validate: (d) => (d.start_date && d.completion_date && String(d.completion_date) < String(d.start_date) ? "Completion date can't be before the start date." : null),
    beforeSave: (d) => {
      const out = { ...d };
      const started = out.status !== "Not Started";
      if (started && !out.start_date) out.start_date = todayIST();
      if (out.status === "Completed" && !out.completion_date) out.completion_date = todayIST();
      if ((out.status === "Not Started" || out.status === "Learning") && out.completion_date) out.completion_date = null;
      return out;
    },
    quick: {
      start: { label: "Start learning", tone: "primary", when: (r) => r.status === "Not Started", patch: (r, t) => ({ status: "Learning", start_date: r.start_date ?? t }) },
      practiced: { label: "Mark practiced", tone: "primary", when: (r) => r.status === "Learning", patch: () => ({ status: "Practiced" }) },
      complete: { label: "Mark complete", tone: "success", when: (r) => r.status === "Learning" || r.status === "Practiced" || r.status === "Needs Revision", patch: (r, t) => ({ status: "Completed", start_date: r.start_date ?? t, completion_date: t }) },
      reopen: { label: "Needs revision", tone: "warning", when: (r) => r.status === "Completed", patch: () => ({ status: "Needs Revision", completion_date: null }) },
    },
  },

  flogs: {
    key: "flogs", table: "foundation_logs", label: "study entry", plural: "Study entries",
    titleField: "log_date", badges: [], meta: ["technology_id", "duration_minutes", "concept_ids"],
    searchFields: ["practical_work", "notes", "technology_name", "concept_names"], filters: [{ field: "technology_id", label: "Technology" }],
    sorts: [{ label: "Newest first", field: "log_date", asc: false }, { label: "Oldest first", field: "log_date", asc: true }, { label: "Longest", field: "duration_minutes", asc: false }],
    paths: ["/foundation"],
    fields: [
      f("log_date", "Date", "date", { required: true, default: "today" }),
      f("technology_id", "Technology studied", "select", { optionsKey: "technologies", required: true }),
      f("concept_ids", "Concepts covered", "multiselect", { optionsKey: "concepts", dependsOn: "technology_id", full: true }),
      f("duration_minutes", "Study duration (minutes)", "number", { min: 0, max: 1440, step: 5, default: 60 }),
      f("practical_work", "Practical work completed", "textarea", { full: true }),
      f("notes", "Notes and doubts", "textarea", { full: true }),
    ],
  },
};

/* ───────── schema builder (shared by client form + server action) ───────── */
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}(:\d{2})?$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fieldSchema(fl: Field): z.ZodType {
  const blank = (v: unknown) => v === "" || v === undefined || v === null;
  switch (fl.type) {
    case "text":
    case "textarea": {
      const base = z.string().trim().max(fl.type === "text" ? 300 : 8000, "Too long");
      return fl.required ? base.min(1, `${fl.label} is required`) : z.preprocess((v) => (blank(v) ? "" : v), base);
    }
    case "url":
      return z.preprocess((v) => (blank(v) ? "" : String(v).trim()), z.string().max(2000).refine((s) => s === "" || /^https?:\/\/\S+$/i.test(s), "Enter a valid http(s) URL"));
    case "number":
    case "rating": {
      let n = z.number({ error: `${fl.label} must be a number` });
      if (fl.min !== undefined) n = n.min(fl.min, `Minimum ${fl.min}`);
      if (fl.max !== undefined) n = n.max(fl.max, `Maximum ${fl.max}`);
      const inner = fl.nullable ? n.nullable() : n;
      return z.preprocess((v) => (blank(v) ? (fl.nullable ? null : (fl.default ?? 0)) : Number(v)), inner);
    }
    case "date": {
      const s = z.string().regex(DATE_RE, "Use a valid date");
      return fl.required ? s : z.preprocess((v) => (blank(v) ? null : v), s.nullable());
    }
    case "time": {
      const s = z.string().regex(TIME_RE, "Use a valid time");
      return fl.required ? s : z.preprocess((v) => (blank(v) ? null : v), s.nullable());
    }
    case "select":
      return z.string().max(200);
    case "boolean":
      return z.preprocess((v) => v === true || v === "true" || v === "on", z.boolean());
    case "lines":
      return z.preprocess(
        (v) => (Array.isArray(v) ? v : String(v ?? "").split("\n")),
        z.array(z.string().trim().max(1000)).transform((a) => a.filter(Boolean)).pipe(z.array(z.string()).max(60)),
      );
    case "multiselect": {
      const list = (v: unknown) => (Array.isArray(v) ? v : typeof v === "string" && v ? [v] : []);
      const item = fl.options ? z.enum(fl.options as [string, ...string[]]) : z.string().regex(UUID_RE, "Invalid selection");
      return z.preprocess(list, z.array(item).max(200));
    }
    case "uuid":
      return z.string().regex(UUID_RE, "Invalid id");
  }
}

export function buildSchema(res: Resource) {
  const shape: Record<string, z.ZodType> = {};
  for (const fl of res.fields) {
    let s = fieldSchema(fl);
    if (fl.type === "select" && fl.options) {
      const opts = fl.options;
      s = (s as z.ZodString).refine((v) => opts.includes(v), `Invalid ${fl.label.toLowerCase()}`);
    } else if (fl.type === "select" && fl.optionsKey) {
      s = (s as z.ZodString).regex(UUID_RE, `Choose a ${fl.label.toLowerCase()}`);
    }
    shape[fl.name] = s;
  }
  return z.object(shape);
}

export function resolveDefault(fl: Field) {
  if (fl.default === "today") return todayIST();
  if (fl.default !== undefined) return fl.default;
  if (fl.type === "boolean") return false;
  if (fl.type === "multiselect" || fl.type === "lines") return [];
  return "";
}

/** DB row -> react-hook-form values (everything inputs can hold as string/bool/array). */
export function toFormValues(res: Resource, row?: Record<string, unknown> | null, overrides: Record<string, unknown> = {}) {
  const out: Record<string, unknown> = {};
  for (const fl of res.fields) {
    const raw = row ? row[fl.name] : undefined;
    let v: unknown = row ? raw : resolveDefault(fl);
    if (row) {
      if (v == null) v = fl.type === "boolean" ? false : fl.type === "multiselect" ? [] : "";
      if (fl.type === "lines") v = ((v as string[]) ?? []).join("\n");
      if (fl.type === "time") v = String(v).slice(0, 5);
      if (fl.type === "number" || fl.type === "rating") v = v === "" ? "" : String(v);
    } else if (fl.type === "lines") v = Array.isArray(v) ? (v as string[]).join("\n") : v;
    if (!row && (fl.type === "number" || fl.type === "rating") && v !== "") v = String(v);
    out[fl.name] = v;
  }
  return { ...out, ...overrides };
}

export const valueTone = (v: unknown): string => {
  const s = String(v);
  if (["Completed", "Easy", "Beginner", "Offer", "Interview Ready", "Mastered", "Dream", "true"].includes(s)) return "success";
  if (["In Progress", "Learning", "Practiced", "Scheduled", "Applied", "High", "Revised", "Partially Ready", "daily", "weekly", "monthly"].includes(s)) return "primary";
  if (["Needs Revision", "Medium", "Intermediate", "Pending", "On Hold", "Assessment"].includes(s)) return "warning";
  if (["Hard", "Advanced", "Rejected", "Not Ready"].includes(s)) return "danger";
  return "neutral";
};
