import type { Metadata } from "next";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/martian-mono";
import "./landing.css";
import { Nav } from "@/components/landing/Nav";
import { Motion } from "@/components/landing/Motion";
import {
  Engine,
  Faq,
  FinalCta,
  Fit,
  Footer,
  Guardrails,
  Hero,
  HowItWorks,
  Principles,
  Problem,
  Signals,
  Workspace,
} from "@/components/landing/Sections";

export const metadata: Metadata = {
  title: "Flightpath — Plan the outreach once. Flightpath flies it.",
  description:
    "LinkedIn and email sequences for small sales teams: drawn on one canvas, sent inside working hours and daily caps, with every reply in one inbox and every skipped step explained.",
};

/** The landing page. Its own stylesheet (`landing.css`, scoped to `.lp`), fonts and motion
 *  system (`components/landing/`); the previous glass landing page lives at `/classic`. */
export default function Home() {
  return (
    <div className="lp">
      <Nav />
      <main id="main">
        <Hero />
        <Problem />
        <Engine />
        <Signals />
        <Guardrails />
        <HowItWorks />
        <Workspace />
        <Fit />
        <Principles />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <Motion />
    </div>
  );
}
