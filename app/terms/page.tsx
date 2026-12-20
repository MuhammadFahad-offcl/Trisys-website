import { LegalPage } from "@/components/legal/LegalPage";
import { pageMetadata } from "@/config/metadata";
import { routes } from "@/config/site";
import { seoCopy, termsCopy } from "@/content/site";

export const ensureStatic = "navigation";
export const metadata = pageMetadata(seoCopy.terms, routes.terms);

export default function TermsPage() {
  return <LegalPage document={termsCopy} />;
}
