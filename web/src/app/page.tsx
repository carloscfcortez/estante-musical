import { currentUser } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo";
import HomeJsonLd from "@/components/site/JsonLd";
import Landing from "@/components/Landing";
import Dashboard from "@/components/Dashboard";

export async function generateMetadata() {
  return pageMetadata("/", "meta.homeTitle", "meta.homeDescription");
}

export default async function Home() {
  if (!(await currentUser())) return <><HomeJsonLd /><Landing /></>;
  return <Dashboard />;
}
