import { AuthForm } from "@/components/AuthForm";
import { AuthLinkError } from "@/components/AuthLinkError";
import { login } from "../actions";

export const metadata = { title: "Log in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <>
      <h2 className="mb-4 text-lg font-semibold">Welcome back</h2>
      <AuthLinkError serverError={error === "link"} />
      <AuthForm kind="login" action={login} />
    </>
  );
}
