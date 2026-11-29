import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo";
import HomeJsonLd from "@/components/site/JsonLd";
import Landing from "@/components/Landing";
import Dashboard from "@/components/Dashboard";

export async function generateMetadata() {
  return pageMetadata("/", "meta.homeTitle", "meta.homeDescription");
}

export default async function Home() {
  const session = await getServerSession(authOptions);
  if (!session) return <><HomeJsonLd /><Landing /></>;
  return <Dashboard />;
}
