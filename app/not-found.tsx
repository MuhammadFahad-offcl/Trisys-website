import { SectionDivider } from "@/components/layout/SectionDivider";
import { Container, Eyebrow } from "@/components/ui/Section";
import { pageMetadata } from "@/config/metadata";
import { anchors, homeAnchor, routes } from "@/config/site";
import { notFoundCopy, seoCopy } from "@/content/site";
import { primaryButtonClasses, secondaryButtonClasses } from "@/lib/styles";

export const metadata = pageMetadata(seoCopy.notFound);

/** Every unknown address (audit item 15, FR-12). Served with status 404. */
export default function NotFound() {
  return (
    <>
      <Container className="flex flex-col items-start gap-6 py-section-lg lg:py-32">
        <Eyebrow>{notFoundCopy.eyebrow}</Eyebrow>
        <h1 className="font-display text-display-lg-mobile text-balance text-deep-navy lg:text-display-lg">
          {notFoundCopy.heading}
        </h1>
        <p className="max-w-xl font-body text-body-lg text-on-surface-muted">{notFoundCopy.body}</p>
        <div className="flex flex-wrap gap-4">
          <a href={routes.home} className={primaryButtonClasses()}>
            {notFoundCopy.home}
          </a>
          <a href={homeAnchor(anchors.contact)} className={secondaryButtonClasses()}>
            {notFoundCopy.contact}
          </a>
        </div>
      </Container>
      <SectionDivider from="canvas" to="deep-navy" accent="warm-gold" />
    </>
  );
}
