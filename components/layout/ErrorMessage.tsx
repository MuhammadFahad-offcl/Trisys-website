import { Container, Eyebrow } from "@/components/ui/Section";
import { routes } from "@/config/routes";
import { errorCopy } from "@/content/errors";
import { primaryButtonClasses, secondaryButtonClasses, textLinkClasses } from "@/lib/styles";

/** What Next.js passes to error.tsx and global-error.tsx. Anything can be thrown, not only an Error. */
export interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

/** Next.js gives errors from the server a number that also appears in the function log. */
function digestOf(error: unknown): string | undefined {
  const digest = error instanceof Error && "digest" in error ? error.digest : undefined;
  return typeof digest === "string" ? digest : undefined;
}

/** Body of both error pages. Never shows the error itself, which can contain internals. */
export function ErrorMessage({ error, retry }: ErrorPageProps) {
  const digest = digestOf(error);
  return (
    <Container className="flex flex-col items-start gap-6 py-section-lg lg:py-32">
      <div role="alert" className="flex flex-col items-start gap-6">
        <Eyebrow>{errorCopy.eyebrow}</Eyebrow>
        <h1 className="font-display text-display-lg-mobile text-balance text-deep-navy lg:text-display-lg">
          {errorCopy.heading}
        </h1>
        <p className="max-w-xl font-body text-body-lg text-on-surface-muted">
          {errorCopy.body}{" "}
          <a href={`mailto:${errorCopy.email}`} className={textLinkClasses}>
            {errorCopy.email}
          </a>
          .
        </p>
      </div>
      <div className="flex flex-wrap gap-4">
        <button type="button" onClick={() => retry()} className={primaryButtonClasses()}>
          {errorCopy.retry}
        </button>
        {/* A plain link on purpose: loading the page afresh also clears a broken state. */}
        <a href={routes.home} className={secondaryButtonClasses()}>
          {errorCopy.home}
        </a>
      </div>
      {digest ? (
        <p className="font-body text-label-md text-on-surface-muted">
          {errorCopy.reference} {digest}
        </p>
      ) : null}
    </Container>
  );
}
