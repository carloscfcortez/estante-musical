import { getServerSession } from "next-auth";
import { authOptions, devLoginEnabled, googleEnabled } from "@/lib/auth";
import Login from "@/components/Login";
import Dashboard from "@/components/Dashboard";

export default async function Home() {
  const session = await getServerSession(authOptions);
  if (!session) return <Login google={googleEnabled} dev={devLoginEnabled} />;
  return <Dashboard />;
}
