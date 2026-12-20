"use client";

import { useSyncExternalStore } from "react";

import { getConsent, getServerConsent, subscribeToConsent } from "@/lib/consent";

/** The consent state, live. */
export const useConsent = () =>
  useSyncExternalStore(subscribeToConsent, getConsent, getServerConsent);
