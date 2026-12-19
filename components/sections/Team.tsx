import { getImageProps } from "next/image";

import { Container, SectionHeading } from "@/components/ui/Section";
import { teamCopy } from "@/content/site";

export type TeamMember = (typeof teamCopy.members)[number];

/**
 * "Who we are" (ARD §9, owner Q8). Rendered only with FEATURE_TEAM=true and at
 * least one member in content/site.ts. Photos use next/image optimisation
 * (AVIF/WebP srcset, lazy-loaded) through getImageProps(), which renders a plain
 * <img> on the server, so the next/image client component (~6 KB) is never shipped.
 * Each photo must carry descriptive alt text.
 */
function TeamPhoto({ photo }: { photo: { src: string; alt: string } }) {
  const { props } = getImageProps({
    src: photo.src,
    alt: photo.alt,
    width: 320,
    height: 320,
    sizes: "(min-width: 768px) 320px, 100vw",
    className: "aspect-square w-full object-cover",
  });
  // eslint-disable-next-line @next/next/no-img-element -- props come from next/image getImageProps (optimised srcset, lazy loading); avoids shipping the client Image component.
  return <img {...props} alt={photo.alt} />;
}

export function Team({ members = teamCopy.members }: { members?: ReadonlyArray<TeamMember> }) {
  if (members.length === 0) return null;
  return (
    <section
      aria-labelledby="team-heading"
      data-section="team"
      className="bg-canvas py-16 lg:py-20"
    >
      <Container>
        <div className="mb-12" data-reveal>
          <SectionHeading id="team-heading">{teamCopy.heading}</SectionHeading>
        </div>
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {members.map((member) => (
            <li
              key={member.name}
              data-reveal
              className="trisys-cut-card flex flex-col gap-4 border border-t-4 border-outline-subtle border-t-deep-navy bg-mist p-8"
            >
              {member.photo ? <TeamPhoto photo={member.photo} /> : null}
              <h3 className="font-headline text-title-lg text-deep-navy">{member.name}</h3>
              <p className="font-label text-label-md text-forest-green">{member.role}</p>
              <p className="font-body text-body-md text-pretty text-on-surface-muted">
                {member.bio}
              </p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
