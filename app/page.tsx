import type { Metadata } from "next";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource-variable/martian-mono";
import "./landing.css";
import { Nav } from "@/components/landing/Nav";
import { Reveal } from "@/components/landing/Reveal";
import { Agents, FinalCta, Footer, Header, Trust } from "@/components/landing/Home";

export const metadata: Metadata = {
  title: "Flightpath — Your AI growth engineer",
  description:
    "You set the strategy; Flightpath runs the growth. It plans the next move for every person, executes it across LinkedIn and email, and learns from every reply.",
};

/** The landing page, kept short: hero (its visual is the agent flow: goal → strategy → outreach →
 *  personalised → scheduled → learning) → the five agents → trust → one closing action. Its own
 *  stylesheet (`landing.css`, scoped to `.lp`); the previous glass landing page lives at `/classic`. */
export default function Home() {
  return (
    <div className="lp">
      <Nav />
      <main id="main">
        <Header />
        <Agents />
        <Trust />
        <FinalCta />
      </main>
      <Footer />
      <Reveal />
    </div>
  );
}
