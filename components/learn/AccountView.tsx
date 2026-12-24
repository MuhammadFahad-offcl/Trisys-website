"use client";

import { ChevronRight, Laptop, Monitor, Smartphone } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { devices, personas, sampleNote } from "@/content/learn/tools";
import { cn } from "@/lib/cn";

import { BookDemo } from "./BookDemo";
import { useLearn } from "./LearnProvider";
import { RoleSwitcher } from "./RoleSwitcher";
import { card, focus, button, sectionTitle, textButton } from "./styles";
import { TrustBadges } from "./TrustBadges";
import { ViewTitle } from "./ViewTitle";

const deviceIcons = { phone: Smartphone, laptop: Laptop, desktop: Monitor };
const THIS_DEVICE = devices[0].id;

export function AccountView() {
  const { role } = useLearn();
  const [signedIn, setSignedIn] = useState<readonly string[]>(devices.map(({ id }) => id));
  const [notice, setNotice] = useState("");
  const persona = personas[role];

  if (!signedIn.includes(THIS_DEVICE)) {
    return (
      <div className="space-y-5 pt-16 text-center">
        <ViewTitle title="You’re signed out" detail="Your work stays in your library." />
        <button
          type="button"
          onClick={() => {
            setSignedIn([THIS_DEVICE, ...signedIn]);
            setNotice("");
          }}
          className={cn(button(), "w-full")}
        >
          Sign back in
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <ViewTitle title="Account" detail="Your profile, devices and plan." />

      <section aria-label="Profile" className={cn(card, "space-y-4 p-4")}>
        <div className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-display text-lg font-semibold text-white"
          >
            {persona.initials}
          </span>
          <div className="min-w-0">
            <p className="text-lg font-semibold text-slate-900">{persona.name}</p>
            <p className="text-base text-slate-600">{persona.detail}</p>
            <p className="truncate text-sm text-slate-600">{persona.email}</p>
          </div>
        </div>
        <RoleSwitcher />
      </section>

      <section aria-labelledby="account-demo" className="rounded-2xl bg-slate-900 p-5 text-white">
        <h2 id="account-demo" className="font-display text-xl font-semibold text-balance">
          Bring it to your whole school
        </h2>
        <p className="mt-2 mb-4 text-base text-slate-300">
          See it with your own subjects in a 30-minute call for schools and districts.
        </p>
        <BookDemo className={cn(button("secondary"), "w-full")} />
      </section>

      <section aria-labelledby="account-plan">
        <h2 id="account-plan" className={sectionTitle}>
          Plan
        </h2>
        <div className={cn(card, "mt-3 p-4")}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-base font-semibold text-slate-900">Free trial</p>
            <p className="text-sm font-semibold text-emerald-700">14 of 21 days left</p>
          </div>
          <p className="mt-1 text-base text-slate-600">
            All tools included. After the trial, from $15 a month per student.
          </p>
          <Link href="/learn/landing#pricing" className={cn(textButton(), "mt-2 -ml-2")}>
            See pricing
          </Link>
        </div>
      </section>

      <section aria-labelledby="account-sessions">
        <h2 id="account-sessions" className={sectionTitle}>
          Active sessions
        </h2>
        <ul className={cn(card, "mt-3 divide-y divide-slate-200")}>
          {devices
            .filter(({ id }) => signedIn.includes(id))
            .map(({ id, name, detail, lastSeen, kind }) => {
              const Icon = deviceIcons[kind];
              return (
                <li key={id} className="flex items-center gap-3 py-3 pr-2 pl-4">
                  <Icon aria-hidden="true" size={22} className="shrink-0 text-slate-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold text-slate-900">{name}</p>
                    <p className="text-sm text-slate-600">{detail}</p>
                    <p
                      className={cn(
                        "text-sm",
                        id === THIS_DEVICE ? "font-semibold text-emerald-700" : "text-slate-600",
                      )}
                    >
                      {id === THIS_DEVICE ? "This device" : lastSeen}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Sign out ${name}`}
                    onClick={() => {
                      setSignedIn(signedIn.filter((other) => other !== id));
                      setNotice(`${name} is signed out.`);
                    }}
                    className={cn(textButton("danger"), "shrink-0")}
                  >
                    Sign out
                  </button>
                </li>
              );
            })}
        </ul>
        <p role="status" className="mt-2 text-sm text-slate-600">
          {notice}
        </p>
      </section>

      <section aria-labelledby="account-trust">
        <h2 id="account-trust" className={cn(sectionTitle, "mb-3")}>
          Trust and compliance
        </h2>
        <TrustBadges />
      </section>

      <Link
        href="/learn/landing"
        className={cn(
          card,
          focus,
          "flex min-h-14 items-center justify-between px-4 text-base font-semibold text-slate-900 transition-colors duration-150 hover:border-slate-300",
        )}
      >
        Landing page preview
        <ChevronRight aria-hidden="true" size={20} className="text-slate-400" />
      </Link>
      <p className="text-sm text-slate-600">{sampleNote}</p>
    </div>
  );
}
