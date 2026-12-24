import { GraduationCap } from "lucide-react";
import Link from "next/link";

import { productName, sampleNote } from "@/content/learn/tools";
import { cn } from "@/lib/cn";

import { BookDemo } from "./BookDemo";
import { ImpactStrip } from "./ImpactStrip";
import { LandingDemo } from "./LandingDemo";
import { LandingMenu } from "./LandingMenu";
import { LandingRoles } from "./LandingRoles";
import { card, focus, button } from "./styles";
import { TrustBadges } from "./TrustBadges";

const heading = "font-display text-2xl font-bold tracking-tight text-balance text-slate-900";
const TRIAL = "Start 21-Day Free Trial";

export function LandingView() {
  return (
    <>
      <header className="sticky top-0 z-20 flex h-16 items-center gap-1 border-b border-slate-200 bg-white pr-2 pl-5">
        <Link
          href="/learn/landing"
          className={cn(
            "mr-auto inline-flex min-h-11 items-center gap-2 rounded-lg font-display text-base font-bold whitespace-nowrap text-slate-900",
            focus,
          )}
        >
          <GraduationCap aria-hidden="true" size={24} className="text-indigo-600" />
          {productName}
        </Link>
        <BookDemo className={button("secondary", "sm")} />
        <LandingMenu />
      </header>

      <main id="main" tabIndex={-1} className="focus:outline-none">
        <section className="px-5 pt-8">
          <h1 className="font-display text-[2rem] leading-[1.12] font-bold tracking-tight text-balance text-slate-900">
            Your All-in-One AI Ecosystem for Education
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-pretty text-slate-600">
            Plan lessons, guide homework and see who needs help, in one place for teachers, students
            and school leaders.
          </p>
          <div className="mt-6 grid gap-3">
            <Link href="/learn" className={button()}>
              {TRIAL}
            </Link>
            <BookDemo className={button("secondary")} />
          </div>
          <p className="mt-4 text-center text-sm font-semibold text-emerald-700">
            FERPA • COPPA • SOC 2
          </p>
          <div className="mt-8">
            <LandingDemo />
          </div>
        </section>

        {/* The bar at the end sticks to the bottom of the screen as long as this block is in
            view, so it takes over once the buttons above have scrolled away. */}
        <div>
          <div className="px-5 pb-10">
            <section id="impact" aria-labelledby="impact-title" className="pt-14">
              <h2 id="impact-title" className={cn(heading, "mb-4")}>
                Less paperwork, earlier help
              </h2>
              <ImpactStrip />
            </section>

            <section id="roles" aria-labelledby="roles-title" className="pt-14">
              <h2 id="roles-title" className={heading}>
                One workspace, three points of view
              </h2>
              <LandingRoles />
            </section>

            <section id="pricing" aria-labelledby="pricing-title" className="pt-14">
              <h2 id="pricing-title" className={heading}>
                Pricing
              </h2>
              <div className={cn(card, "mt-5 p-5")}>
                <p className="text-base text-slate-600">From</p>
                <p className="font-display text-4xl font-bold tracking-tight text-slate-900">
                  $15
                  <span className="font-body text-lg font-normal tracking-normal text-slate-600">
                    /mo per student
                  </span>
                </p>
                <ul className="mt-4 list-disc space-y-1.5 pl-5 text-base text-slate-700 marker:text-emerald-600">
                  <li>Every tool, for teachers, students and admins</li>
                  <li>21 days free, then decide</li>
                  <li>Institutional discounts for schools and districts</li>
                </ul>
                <Link href="/learn" className={cn(button(), "mt-5 w-full")}>
                  {TRIAL}
                </Link>
              </div>
            </section>

            <section id="trust" aria-labelledby="trust-title" className="pt-14">
              <h2 id="trust-title" className={cn(heading, "mb-5")}>
                Built around student privacy
              </h2>
              <TrustBadges />
            </section>
            <p className="mt-10 text-sm text-slate-600">{sampleNote}</p>
          </div>
          <div className="sticky bottom-0 z-20 flex gap-2 border-t border-slate-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <Link href="/learn" className={cn(button("primary", "sm"), "flex-1")}>
              {TRIAL}
            </Link>
            <BookDemo className={button("secondary", "sm")} />
          </div>
        </div>
      </main>
    </>
  );
}
