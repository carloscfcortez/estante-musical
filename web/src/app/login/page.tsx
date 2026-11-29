import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions, devLoginEnabled, googleEnabled } from "@/lib/auth";
import Login from "@/components/Login";

export const metadata = { title: "Entrar · Estante Musical" };

export default async function LoginPage() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/");
  return <Login google={googleEnabled} dev={devLoginEnabled} />;
}
