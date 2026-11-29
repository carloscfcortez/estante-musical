import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getServerT } from "@/i18n/server";
import Landing from "@/components/Landing";
import Dashboard from "@/components/Dashboard";

export async function generateMetadata() {
  const t = await getServerT();
  return { title: t("meta.homeTitle"), description: t("meta.homeDescription") };
}

export default async function Home() {
  const session = await getServerSession(authOptions);
  if (!session) return <Landing />;
  return <Dashboard />;
}
