import { AuthForm } from "@/components/AuthForm";
import { resetPassword } from "../actions";

export const metadata = { title: "Set new password" };

export default function Page() {
  return (
    <>
      <h2 className="mb-4 text-lg font-semibold">Choose a new password</h2>
      <AuthForm kind="reset" action={resetPassword} />
    </>
  );
}
