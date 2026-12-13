import type { Metadata } from "next";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/martian-mono";
import "./landing.css";
import { Nav } from "@/components/landing/Nav";
import { Motion } from "@/components/landing/Motion";
import { Engine, Faq, FinalCta, Fit, Footer, Hero, Intelligence, Problem, Safety } from "@/components/landing/Sections";

export const metadata: Metadata = {
  title: "Flightpath — Your AI growth engineer",
  description:
    "You set the strategy; Flightpath runs the growth. It turns your positioning and ideal customer into audiences, personas and a plan, personalises every touch, executes across LinkedIn and email, and learns what converts.",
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
        <Intelligence />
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
