/**
 * The landing page's sections. Short on purpose: a hero whose visual is the agent flow
 * (`AgentFlow.tsx`, the whole product in one small loop), the five agents, four trust lines and
 * one closing action. Motion is CSS started by `Reveal.tsx`; black and white only; one primary
 * action everywhere — Book a demo.
 *
 * Honesty (CLAUDE.md content rules): the flow is demo data and says so; agents and steps that are
 * not built carry "In development" (◌ in the flow).
 */

import Link from "next/link";
import { DEMO_HREF, FOUNDER_CALENDLY_URL, LOGIN_HREF } from "@/lib/site";
import { AGENTS } from "./story";
import { Mark } from "./Mark";
import { AgentFlow } from "./AgentFlow";

/* ================================================================== Hero */

export function Header() {
  return (
    <header className="lp-hero" id="top">
      <div className="lp-wrap">
        <p className="lp-eyebrow" data-reveal>
          <i aria-hidden="true" />
          Your AI growth engineer
        </p>
        <h1 className="lp-h1" data-reveal>
          You set the strategy.
          <br />
          <span className="lp-serif">It runs the growth.</span>
        </h1>
        <div className="lp-hero-row">
          <p className="lp-lede" data-reveal>
            Type the goal. Flightpath builds the strategy, writes for every persona and runs the outreach.
          </p>
          <div className="lp-hero-cta" data-reveal>
            <Link href={DEMO_HREF} className="lp-cta">
              Book a demo <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
      <div className="lp-wrap lp-wrap-wide lp-how" id="how">
        <div data-reveal>
          <AgentFlow />
        </div>
      </div>
    </header>
  );
}

/* ================================================================ Agents */

export function Agents() {
  return (
    <section className="lp-agents" id="agents" aria-labelledby="agents-title">
      <div className="lp-wrap">
        <h2 id="agents-title" className="lp-h2" data-reveal>
          Five agents. <span className="lp-serif">One engine.</span>
        </h2>
        <div className="lp-ag-grid">
          {AGENTS.map((a, i) => (
            <article className="lp-ag" key={a.n} data-reveal style={{ ["--d" as string]: `${i * 60}ms` }}>
              <span className="top">
                <span className="idx">0{i + 1}</span>
                <span className={a.dev ? "st dev" : "st live"}>{a.dev ? "In development" : "Live"}</span>
              </span>
              <b>{a.n}</b>
              <p>{a.r}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================================================================= Trust */

const TRUST: [string, string][] = [
  ["You launch it", "Nothing sends until you say so."],
  ["Your limits", "Working hours, daily caps, warm-up."],
  ["Every step logged", "Anything held back says why."],
  ["No passwords stored", "Hosted sign-in for LinkedIn and email."],
];

export function Trust() {
  return (
    <section className="lp-trust" aria-label="Trust">
      <div className="lp-wrap">
        <div className="lp-tr-grid">
          {TRUST.map(([b, p]) => (
            <div className="lp-tr" key={b} data-reveal>
              <b>{b}</b>
              <p>{p}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =============================================================== Closing */

export function FinalCta() {
  return (
    <section className="lp-after" id="founders" aria-labelledby="after-title">
      <div className="lp-wrap">
        <h2 id="after-title" className="lp-h2" data-reveal>
          Plan your first <span className="lp-serif">growth strategy.</span>
        </h2>
        <div data-reveal>
          <Link href={DEMO_HREF} className="lp-cta lg">
            Book a demo <span aria-hidden="true">→</span>
          </Link>
        </div>
        <a href={FOUNDER_CALENDLY_URL} target="_blank" rel="noreferrer" className="lp-alt" data-reveal>
          or pick a time with the founders
        </a>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="lp-foot">
      <div className="lp-wrap lp-foot-in">
        <span className="lp-logo">
          <Mark size={22} /> Flightpath
        </span>
        <nav aria-label="Footer">
          <Link href={LOGIN_HREF}>Sign in</Link>
          <Link href="/classic">Previous site</Link>
          <a href="#top">Back to top ↑</a>
        </nav>
        <span className="lp-copy">© {new Date().getFullYear()} Flightpath</span>
      </div>
    </footer>
  );
}
