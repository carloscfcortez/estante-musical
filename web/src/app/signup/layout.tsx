import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata("/signup", "meta.signupTitle", "meta.homeDescription");
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
