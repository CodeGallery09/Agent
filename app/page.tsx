import type { Metadata } from "next";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/martian-mono";
import "./landing.css";
import { Nav } from "@/components/landing/Nav";
import { Motion } from "@/components/landing/Motion";
import { Engine, Faq, FinalCta, Fit, Footer, Hero, Problem, Safety } from "@/components/landing/Sections";

export const metadata: Metadata = {
  title: "Flightpath — Outbound that runs itself, without risking your LinkedIn",
  description:
    "One plan runs your LinkedIn and email follow-up inside safe daily limits, every reply lands in one inbox, and every skipped step is explained. For founders and small B2B sales teams.",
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
        <Safety />
        <Fit />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <Motion />
    </div>
  );
}
