/**
 * The landing page's static sections, around the canvas story (`Loop.tsx`). Server components;
 * motion is CSS, started by `Reveal.tsx` adding `.is-in` when a block enters the viewport.
 * Black and white only. One primary action everywhere — Book a demo.
 *
 * Honesty (CLAUDE.md content rules): the hero's product preview and every person in it are demo
 * data and say so; capabilities that are not built (per-person AI plans, AI-drafted messages,
 * pattern learning) carry "In development".
 */

import Link from "next/link";
import { DEMO_HREF, FOUNDER_CALENDLY_URL, LOGIN_HREF } from "@/lib/site";
import { AGENTS } from "./story";
import { Mark } from "./Mark";

/* ================================================================== Hero */

const PLAN = [
  { ch: 0, what: "LinkedIn invite", when: "Day 0", why: "Note on her hiring push", st: "Sent" },
  { ch: 3, what: "If accepted → message", when: "Day 1", why: "“The close breaks first”", st: "Accepted" },
  { ch: 1, what: "Email", when: "Day 4", why: "Audit-readiness angle", st: "09:30" },
  { ch: 2, what: "Call task", when: "Day 9", why: "Only if she engages twice", st: "Waiting" },
];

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
            Flightpath turns your positioning and ideal customer into audiences, a plan for every person, and execution across
            LinkedIn and email. Replies land in one inbox. Results show what to do next.
          </p>
          <div className="lp-hero-cta" data-reveal>
            <Link href={DEMO_HREF} className="lp-cta">
              Book a demo <span aria-hidden="true">→</span>
            </Link>
            <a href="#how" className="lp-link">
              How it works ↓
            </a>
          </div>
        </div>
      </div>

      <div className="lp-wrap lp-wrap-wide">
        <div className="lp-app" data-reveal aria-label="Product preview with demo data">
          <div className="lp-app-top">
            <span className="dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="crumb">Growth plan / Fintech CFOs · Q3 pipeline</span>
            <span className="tag">Product preview · demo data</span>
          </div>
          <div className="lp-app-body">
            <section className="col">
              <h3>01 · Strategy</h3>
              <dl>
                <div>
                  <dt>Positioning</dt>
                  <dd>Close the books in days, not weeks</dd>
                </div>
                <div>
                  <dt>Ideal customer</dt>
                  <dd>Series A fintech · CFO, VP Finance</dd>
                </div>
                <div>
                  <dt>Goal</dt>
                  <dd>Pipeline for Q3</dd>
                </div>
                <div>
                  <dt>Channels</dt>
                  <dd>LinkedIn · Email</dd>
                </div>
              </dl>
            </section>
            <section className="col">
              <h3>02 · Audience</h3>
              <p className="big">
                48 <span>people</span>
              </p>
              <ul className="personas">
                {[
                  ["Finance leader, scaling", 21],
                  ["Controller, hands-on", 15],
                  ["Founder-CFO", 12],
                ].map(([n, v], i) => (
                  <li key={n} style={{ ["--w" as string]: `${(Number(v) / 21) * 100}%`, ["--i" as string]: i }}>
                    <span>{n}</span>
                    <b>{v}</b>
                    <i aria-hidden="true" />
                  </li>
                ))}
              </ul>
              <p className="meta">Profiles read · 46 of 48</p>
            </section>
            <section className="col plan">
              <h3>
                03 · Plan for Maya Reyes, CFO <em className="dev">In development</em>
              </h3>
              <ol>
                {PLAN.map((s, i) => (
                  <li key={s.what} style={{ ["--i" as string]: i }}>
                    <span className={`lp-sh lp-sh-${s.ch}`} aria-hidden="true" />
                    <div>
                      <b>{s.what}</b>
                      <span className="why">
                        <em>because</em> {s.why}
                      </span>
                    </div>
                    <span className="when">{s.when}</span>
                    <span className={`st${i < 2 ? " done" : ""}`}>{s.st}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
          <div className="lp-app-foot">
            <span>
              <i className="live" aria-hidden="true" /> Plan running
            </span>
            <span>Inbox · 3 replies</span>
            <span>Next send · 09:30, inside working hours</span>
          </div>
        </div>
      </div>
    </header>
  );
}

/* ========================================================== How it works */

export function HowItWorks() {
  return (
    <section className="lp-how" id="how" aria-labelledby="how-title">
      <div className="lp-wrap">
        <p className="lp-eyebrow" data-reveal>
          <i aria-hidden="true" />
          How it works
        </p>
        <h2 id="how-title" className="lp-h2" data-reveal>
          Growth, in three <span className="lp-serif">sorted steps.</span>
        </h2>
        <ol className="lp-steps">
          <li data-reveal>
            <div className="vis v1" aria-hidden="true">
              {["Positioning", "Who you sell to", "Your goal"].map((f, i) => (
                <span key={f} className="field" style={{ ["--i" as string]: i }}>
                  <em>{f}</em>
                  <i />
                </span>
              ))}
            </div>
            <span className="no">01 · You</span>
            <h3>Set the direction</h3>
            <p>Your positioning, who you sell to and what you are aiming for. You decide once, and change it any time.</p>
          </li>
          <li data-reveal>
            <div className="vis v2" aria-hidden="true">
              {[0, 1, 2].map((r) => (
                <span key={r} className="lane" style={{ ["--i" as string]: r }}>
                  <i className="who" />
                  <i className="track" />
                  {[0, 1, 2].map((k) => (
                    <i key={k} className={`lp-sh lp-sh-${(r + k) % 3} tok`} style={{ ["--k" as string]: k }} />
                  ))}
                </span>
              ))}
            </div>
            <span className="no">02 · Flightpath</span>
            <h3>Build and run the plan</h3>
            <p>
              Audiences, a plan for every person, and execution across LinkedIn and email, inside working hours and daily limits.
            </p>
            <span className="note">Per-person AI plans · in development</span>
          </li>
          <li data-reveal>
            <div className="vis v3" aria-hidden="true">
              {[34, 46, 41, 58, 64, 72, 86].map((h, i) => (
                <i key={i} className="bar" style={{ ["--h" as string]: `${h}%`, ["--i" as string]: i }} />
              ))}
              <span className="badge">3 replies</span>
            </div>
            <span className="no">03 · You</span>
            <h3>See what is working</h3>
            <p>Replies land in one inbox, and results by channel and step show where your pipeline comes from.</p>
          </li>
        </ol>
      </div>
    </section>
  );
}

/* ================================================================ Agents */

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
          {AGENTS.map((a, i) => (
            <article className="lp-ag" key={a.n} data-reveal>
              <span className="top">
                <span className="idx">0{i + 1}</span>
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

/* ================================================================= Trust */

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

/* =============================================================== Closing */

export function FinalCta() {
  return (
    <section className="lp-after" id="founders" aria-labelledby="after-title">
      <div className="lp-wrap">
        <h2 id="after-title" className="lp-h2" data-reveal>
          Plan your first <span className="lp-serif">growth strategy.</span>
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
