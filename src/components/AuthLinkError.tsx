"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

// Supabase reports failed email links in the URL hash (#error_code=otp_expired&...), which the server never sees.
export function AuthLinkError({ serverError }: { serverError?: boolean }) {
  const [failed, setFailed] = useState(!!serverError);
  useEffect(() => {
    if (new URLSearchParams(window.location.hash.slice(1)).get("error")) {
      setFailed(true);
      history.replaceState(null, "", window.location.pathname);
    }
  }, []);
  if (!failed) return null;
  return (
    <p role="alert" className="mb-4 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
      That email link is invalid, expired or was already used. <Link href="/forgot-password" className="font-medium underline">Request a new reset link</Link>.
    </p>
  );
}
