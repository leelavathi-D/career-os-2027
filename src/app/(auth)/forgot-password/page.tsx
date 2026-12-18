import { AuthForm } from "@/components/AuthForm";
import { forgotPassword } from "../actions";

export const metadata = { title: "Forgot password" };

export default function Page() {
  return (
    <>
      <h2 className="mb-1 text-lg font-semibold">Reset your password</h2>
      <p className="mb-4 text-sm text-muted-foreground">Enter your email and we&apos;ll send you a reset link.</p>
      <AuthForm kind="forgot" action={forgotPassword} />
    </>
  );
}
