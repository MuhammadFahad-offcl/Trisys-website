/**
 * Filter value that shows every case study. Lives outside the client component
 * because a Server Component importing a constant from a "use client" file gets a
 * reference to it, not the value.
 */
export const ALL_CASES = "all";
