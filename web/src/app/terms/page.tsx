import LegalPage from "@/components/site/LegalPage";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata("/terms", "meta.termsTitle", "meta.termsDescription");
}

export default function TermsPage() {
  return <LegalPage ns="terms" sections={11} />;
}
