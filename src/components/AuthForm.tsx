"use client";
import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { Button, Input, Field } from "@/components/ui";
import type { AuthState } from "@/app/(auth)/actions";

type Kind = "login" | "signup" | "forgot" | "reset";
const copy: Record<Kind, { submit: string }> = {
  login: { submit: "Log in" }, signup: { submit: "Create account" }, forgot: { submit: "Send reset link" }, reset: { submit: "Set new password" },
};

export function AuthForm({ kind, action }: { kind: Kind; action: (s: AuthState, fd: FormData) => Promise<AuthState> }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4" noValidate>
      {kind === "signup" && (
        <Field label="Your name" htmlFor="name"><Input id="name" name="name" autoComplete="name" required /></Field>
      )}
      {kind !== "reset" && (
        <Field label="Email" htmlFor="email"><Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required /></Field>
      )}
      {kind !== "forgot" && (
        <Field label={kind === "reset" ? "New password" : "Password"} htmlFor="password" hint={kind === "login" ? undefined : "At least 8 characters"}>
          <Input id="password" name="password" type="password" autoComplete={kind === "login" ? "current-password" : "new-password"} required minLength={kind === "login" ? undefined : 8} />
        </Field>
      )}
      {(kind === "signup" || kind === "reset") && (
        <Field label="Confirm password" htmlFor="confirm"><Input id="confirm" name="confirm" type="password" autoComplete="new-password" required /></Field>
      )}
      {state?.error && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{state.error}</p>}
      {state?.message && <p role="status" className="rounded-xl bg-success/10 px-3 py-2 text-sm text-success">{state.message}</p>}
      <Button type="submit" className="w-full" loading={pending}>{copy[kind].submit}</Button>
      {kind === "login" && (
        <div className="flex justify-between text-sm">
          <Link href="/forgot-password" className="text-primary hover:underline">Forgot password?</Link>
          <Link href="/signup" className="text-primary hover:underline">Create account</Link>
        </div>
      )}
      {(kind === "signup" || kind === "forgot") && (
        <p className="text-center text-sm text-muted-foreground">Back to <Link href="/login" className="text-primary hover:underline">log in</Link></p>
      )}
    </form>
  );
}
