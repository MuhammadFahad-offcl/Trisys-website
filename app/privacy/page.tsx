import { LegalPage } from "@/components/legal/LegalPage";
import { pageMetadata } from "@/config/metadata";
import { routes } from "@/config/site";
import { privacyCopy, seoCopy } from "@/content/site";
import { publicEnv } from "@/lib/public-env";
import { getServerEnv } from "@/server/env";

export const ensureStatic = "navigation";
export const metadata = pageMetadata(seoCopy.privacy, routes.privacy);

export default function PrivacyPage() {
  return (
    <LegalPage
      document={privacyCopy({
        analytics: publicEnv.analytics !== undefined,
        consentBanner: publicEnv.consentBanner,
        automation: getServerEnv().N8N_INQUIRY_WEBHOOK_URL !== undefined,
      })}
    />
  );
}
