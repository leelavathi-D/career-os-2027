"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type AuthState = { error?: string; message?: string } | undefined;

const email = z.string().trim().toLowerCase().email("Enter a valid email address");
const password = z.string().min(8, "Password must be at least 8 characters").max(72, "Password is too long");

async function origin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const notConfigured: AuthState = { error: "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and the publishable key to your environment." };

export async function login(_: AuthState, fd: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return notConfigured;
  const p = z.object({ email, password: z.string().min(1, "Enter your password") }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(p.data);
  if (error) return { error: error.message === "Email not confirmed" ? "Please confirm your email first (check your inbox)." : "Incorrect email or password." };
  redirect("/");
}

export async function signup(_: AuthState, fd: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return notConfigured;
  const p = z.object({ name: z.string().trim().min(1, "Enter your name").max(80), email, password, confirm: z.string() })
    .refine((d) => d.password === d.confirm, { message: "Passwords do not match", path: ["confirm"] })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };

  const allowed = (process.env.ALLOWED_SIGNUP_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (allowed.length && !allowed.includes(p.data.email)) return { error: "Sign-ups are restricted on this instance." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: p.data.email, password: p.data.password,
    options: { emailRedirectTo: `${await origin()}/auth/callback`, data: { display_name: p.data.name } },
  });
  if (error) return { error: error.message };
  if (data.session) redirect("/");
  return { message: "Account created. Check your email to confirm your address, then log in." };
}

export async function forgotPassword(_: AuthState, fd: FormData): Promise<AuthState> {
  if (!isSupabaseConfigured()) return notConfigured;
  const p = z.object({ email }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(p.data.email, { redirectTo: `${await origin()}/auth/callback?next=/reset-password` });
  // Same answer whether or not the account exists (no account enumeration).
  return { message: "If an account exists for that email, a reset link is on its way." };
}

export async function resetPassword(_: AuthState, fd: FormData): Promise<AuthState> {
  const p = z.object({ password, confirm: z.string() }).refine((d) => d.password === d.confirm, { message: "Passwords do not match", path: ["confirm"] }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "This reset link has expired. Request a new one." };
  const { error } = await supabase.auth.updateUser({ password: p.data.password });
  if (error) return { error: error.message };
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
