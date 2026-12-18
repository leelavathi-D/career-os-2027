import { AuthForm } from "@/components/AuthForm";
import { login } from "../actions";

export const metadata = { title: "Log in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <>
      <h2 className="mb-4 text-lg font-semibold">Welcome back</h2>
      {error === "link" && <p role="alert" className="mb-4 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">That link is invalid or has expired. Please try again.</p>}
      <AuthForm kind="login" action={login} />
    </>
  );
}
