"use client";

import { useSyncExternalStore } from "react";

export const tabIds = ["home", "tools", "chat", "library", "account"] as const;
export type TabId = (typeof tabIds)[number];

/** The tab lives in the address (#tools), so that the back button and links work. */
let current: TabId = "home";

function read(): TabId {
  const hash = window.location.hash.slice(1);
  // Another anchor, such as the skip link's, keeps the open tab.
  const tab = hash === "" ? "home" : tabIds.find((id) => id === hash);
  if (tab) current = tab;
  return current;
}

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export const useTab = (): TabId => useSyncExternalStore(subscribe, read, () => "home");

export function goToTab(tab: TabId): void {
  window.location.hash = tab;
}
