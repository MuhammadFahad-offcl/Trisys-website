/**
 * Moves focus and makes sure the visitor sees where it went. Safari's own scrolling on
 * focus() can leave the element off screen, and it ignores `scroll-margin`.
 */
export function focusInView(element: HTMLElement): void {
  element.focus({ preventScroll: true });
  element.scrollIntoView({ block: "nearest" });
}
