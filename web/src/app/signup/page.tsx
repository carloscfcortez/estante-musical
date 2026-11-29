import { googleEnabled } from "@/lib/auth";
import SignupForm from "@/components/SignupForm";

export default function SignupPage() {
  return <SignupForm google={googleEnabled} />;
}
