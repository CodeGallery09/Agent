import type { Metadata } from "next";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/martian-mono";
import "./landing.css";
import { Nav } from "@/components/landing/Nav";
import { Loop } from "@/components/landing/Loop";
import { Reveal } from "@/components/landing/Reveal";
import { Agents, FinalCta, Footer, Header, HowItWorks, Trust } from "@/components/landing/Home";

export const metadata: Metadata = {
  title: "Flightpath — Your AI growth engineer",
  description:
    "You set the strategy; Flightpath runs the growth. It plans the next move for every person, executes it across LinkedIn and email, and learns from every reply.",
};

/** The landing page: hero with a product preview → how it works (three steps) → one scroll-driven canvas story (Brief → Plan → Execute → Improve) →
 *  the agents → trust → one closing action. Its own stylesheet (`landing.css`, scoped to `.lp`);
 *  the previous glass landing page lives at `/classic`. */
export default function Home() {
  return (
    <div className="lp">
      <Nav />
      <main id="main">
        <Header />
        <HowItWorks />
        <Loop />
        <Agents />
        <Trust />
        <FinalCta />
      </main>
      <Footer />
      <Reveal />
    </div>
  );
}
