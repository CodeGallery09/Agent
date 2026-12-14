/**
 * The landing page's static sections, around the canvas story (`Loop.tsx`). Server components;
 * the only motion is the `data-reveal` fade attached by `Reveal.tsx`. One primary action
 * everywhere — Book a demo — so the page never asks the visitor to choose.
 */

import Link from "next/link";
import { DEMO_HREF, FOUNDER_CALENDLY_URL, LOGIN_HREF } from "@/lib/site";
import { AGENTS } from "./story";
import { Mark } from "./Mark";

const CAT_COLOURS = ["110,165,240", "239,178,60", "80,205,155", "150,140,255", "242,118,85"];

export function Header() {
  return (
    <header className="lp-head" id="top">
      <div className="lp-wrap">
        <p className="lp-eyebrow" data-reveal>
          <i aria-hidden="true" />
          Your AI growth engineer
        </p>
        <h1 className="lp-h1" data-reveal>
          You set the strategy.
          <br />
          <span className="lp-serif lp-nd">It runs the growth.</span>
        </h1>
        <p className="lp-lede" data-reveal>
          Bring your positioning, audiences and channels together. Flightpath plans the next move for every person, executes
          it across LinkedIn and email, and learns from every reply.
        </p>
        <div className="lp-head-cta" data-reveal>
          <Link href={DEMO_HREF} className="lp-cta">
            Book a demo <span aria-hidden="true">→</span>
          </Link>
          <span className="lp-scroll" aria-hidden="true">
            Scroll to see how it works ↓
          </span>
        </div>
      </div>
    </header>
  );
}

export function Agents() {
  return (
    <section className="lp-agents" id="agents" aria-labelledby="agents-title">
      <div className="lp-wrap">
        <p className="lp-eyebrow" data-reveal>
          <i aria-hidden="true" />
          The agents behind every plan
        </p>
        <h2 id="agents-title" className="lp-h2" data-reveal>
          Five specialists. <span className="lp-serif">One engine.</span>
        </h2>
        <p className="lp-lede" data-reveal>
          Each agent owns one job and shares one picture of every person, so research, planning, writing, timing and replies
          happen in step, not in separate tools.
        </p>
        <div className="lp-ag-grid">
          {AGENTS.map((a) => (
            <article className="lp-ag" key={a.n} data-reveal>
              <span className="top">
                <i className="sw" style={{ background: `rgb(${CAT_COLOURS[a.c]})` }} aria-hidden="true" />
                <span className={a.dev ? "st dev" : "st live"}>{a.dev ? "In development" : "Live"}</span>
              </span>
              <b>{a.n}</b>
              <p>{a.r}.</p>
              <span className="ex">↳ {a.d[0]}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const TRUST: [string, string, string][] = [
  ["01 · Control", "You approve the launch", "Nothing goes out until you launch the plan, and you can pause it any time."],
  ["02 · Guardrails", "Your hours, your limits", "Working hours, daily caps and a 14-day warm-up are enforced before every send."],
  ["03 · Audit", "Every decision explained", "Each step is logged with its outcome, and anything held back says why."],
  ["04 · Access", "No passwords stored", "LinkedIn and mailboxes connect through a hosted sign-in, and workspaces never see each other."],
];

export function Trust() {
  return (
    <section className="lp-trust" aria-label="Trust">
      <div className="lp-wrap">
        <div className="lp-tr-grid">
          {TRUST.map(([k, b, p]) => (
            <div className="lp-tr" key={k} data-reveal>
              <span className="mono">{k}</span>
              <b>{b}</b>
              <p>{p}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="lp-after" id="founders" aria-labelledby="after-title">
      <div className="lp-wrap">
        <h2 id="after-title" className="lp-h2" data-reveal>
          Plan your first <span className="lp-serif lp-nd">growth strategy.</span>
        </h2>
        <p data-reveal>Accounts are invite-only. Start with a 30-minute call with the founders.</p>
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
