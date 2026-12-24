import { InquiryPanel } from "@/components/inquiry/InquiryPanel";
import { SectionDivider } from "@/components/layout/SectionDivider";
import { CapabilityTicker } from "@/components/sections/CapabilityTicker";
import { CaseStudies } from "@/components/sections/CaseStudies";
import { Contact } from "@/components/sections/Contact";
import { CtaBand } from "@/components/sections/CtaBand";
import { Hero } from "@/components/sections/Hero";
import { Impact } from "@/components/sections/Impact";
import { Pillars } from "@/components/sections/Pillars";
import { Team } from "@/components/sections/Team";
import { Workflow } from "@/components/sections/Workflow";
import { JsonLd } from "@/components/ui/JsonLd";
import { KeepQueryOnAnchors } from "@/components/ui/KeepQueryOnAnchors";
import { SmoothSectionLinks } from "@/components/ui/SmoothSectionLinks";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { getFeatures } from "@/config/features";
import { pageMetadata } from "@/config/metadata";
import { routes } from "@/config/site";
import { organizationJsonLd } from "@/config/structured-data";
import { seoCopy } from "@/content/site";

// The landing page must be served entirely from the CDN. With Cache Components
// on, this makes `next build` (and `next dev`) fail if anything here ever reads
// request data (headers, cookies, searchParams) or does an uncached fetch.
export const ensureStatic = "navigation";
export const metadata = pageMetadata(seoCopy.home, routes.home);

/** Landing page: section order and dividers follow design_final.html. */
export default function HomePage() {
  const features = getFeatures();
  // Impact and Team sit on the canvas colour; with neither, the dividers skip that band.
  const canvasRun = features.impact || features.team;
  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <ScrollReveal />
      <KeepQueryOnAnchors />
      <SmoothSectionLinks />
      <Hero />
      <CapabilityTicker />
      <SectionDivider from="deep-navy" to="canvas" accent="warm-gold" />
      <Pillars />
      <SectionDivider from="canvas" to="deep-navy" accent="warm-gold" />
      <Workflow />
      {features.caseStudies ? (
        <>
          <SectionDivider from="deep-navy" to="mist" accent="forest-green" />
          <CaseStudies />
          <SectionDivider
            from="mist"
            to={canvasRun ? "canvas" : "forest-green"}
            accent="warm-gold"
          />
        </>
      ) : (
        <SectionDivider
          from="deep-navy"
          to={canvasRun ? "canvas" : "forest-green"}
          accent="warm-gold"
        />
      )}
      {features.impact ? <Impact /> : null}
      {features.team ? <Team /> : null}
      {canvasRun ? <SectionDivider from="canvas" to="forest-green" accent="warm-gold" /> : null}
      <CtaBand />
      <SectionDivider from="forest-green" to="mist" accent="warm-gold" />
      <Contact form={<InquiryPanel />} />
      <SectionDivider from="mist" to="deep-navy" accent="warm-gold" />
    </>
  );
}
