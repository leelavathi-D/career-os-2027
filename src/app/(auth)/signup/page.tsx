import { AuthForm } from "@/components/AuthForm";
import { signup } from "../actions";

export const metadata = { title: "Create account" };

export default function Page() {
  return (
    <>
      <h2 className="mb-1 text-lg font-semibold">Create your account</h2>
      <p className="mb-4 text-sm text-muted-foreground">Your roadmap, projects and timetable are set up automatically.</p>
      <AuthForm kind="signup" action={signup} />
    </>
  );
}
