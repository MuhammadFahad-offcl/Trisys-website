import type { AnchorHTMLAttributes, ReactNode } from "react";

import { commonCopy } from "@/content/site";

type SmartLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "target" | "rel"> & {
  href: string;
  external?: boolean;
  children: ReactNode;
};

/**
 * Plain anchor that, for external links, opens a new tab safely and tells
 * screen-reader users it will. Internal links are plain `<a>` elements because
 * every internal target is either a same-page anchor or a static page.
 */
export function SmartLink({ href, external = false, children, ...rest }: SmartLinkProps) {
  if (!external) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
      {/* The space sits outside the hidden span so names don't run together. */}{" "}
      <span className="sr-only">{commonCopy.opensInNewTab}</span>
    </a>
  );
}
