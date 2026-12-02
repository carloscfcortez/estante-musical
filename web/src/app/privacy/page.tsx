import LegalPage from "@/components/site/LegalPage";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata("/privacy", "meta.privacyTitle", "meta.privacyDescription");
}

export default function PrivacyPage() {
  return <LegalPage ns="privacy" sections={10} cookiesSection="privacy.s5" />;
}
