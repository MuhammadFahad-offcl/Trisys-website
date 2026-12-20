import { SectionDivider } from "@/components/layout/SectionDivider";
import { Container } from "@/components/ui/Section";
import { TextWithEmailLink } from "@/components/ui/TextWithEmailLink";
import { brand, type LegalBlock, type LegalDocument } from "@/content/site";
import { textLinkClasses } from "@/lib/styles";

function Text({ children }: { children: string }) {
  return <TextWithEmailLink text={children} email={brand.email} className={textLinkClasses} />;
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === "string") {
    return (
      <p>
        <Text>{block}</Text>
      </p>
    );
  }
  return (
    <ul className="flex list-disc flex-col gap-2 pl-6">
      {block.items.map((item) =>
        typeof item === "string" ? (
          <li key={item}>{item}</li>
        ) : (
          <li key={item.term}>
            <strong className="font-semibold text-deep-navy">{item.term}:</strong> {item.text}
          </li>
        ),
      )}
    </ul>
  );
}

/** Layout of /privacy and /terms. The text is in content/site.ts. */
export function LegalPage({ document }: { document: LegalDocument }) {
  return (
    <>
      <Container className="py-section-sm lg:py-section-lg">
        <article className="max-w-3xl">
          <h1 className="font-display text-display-lg-mobile text-deep-navy lg:text-display-lg">
            {document.heading}
          </h1>
          <p className="mt-4 font-body text-body-sm text-on-surface-muted">{document.updated}</p>
          <p className="mt-6 border-l-4 border-warm-gold bg-mist p-4 font-body text-body-md text-on-mist">
            {document.notice}
          </p>
          {document.sections.map((section) => (
            <section key={section.heading} className="mt-10">
              <h2 className="font-headline text-headline-md text-deep-navy">{section.heading}</h2>
              <div className="mt-3 flex flex-col gap-4 font-body text-body-md text-on-surface-muted">
                {section.blocks.map((block) => (
                  <Block key={JSON.stringify(block)} block={block} />
                ))}
              </div>
            </section>
          ))}
        </article>
      </Container>
      <SectionDivider from="canvas" to="deep-navy" accent="warm-gold" />
    </>
  );
}
