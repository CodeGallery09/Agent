/**
 * The landing page's sections, top to bottom. Server components only: every animation is
 * attached by `Motion.tsx` through data-* hooks, so this markup is the complete, finished page
 * without JS. Copy follows the content rules in CLAUDE.md — no invented logos, testimonials,
 * metrics or integrations; every number here is a real product mechanic, and every product
 * screen is labelled demo data.
 */

import Link from "next/link";
import { ArrowRight, Check, Clock, Globe, Layers, Video, X } from "lucide-react";
import { DEMO_HREF, FOUNDER_CALENDLY_URL, LOGIN_HREF } from "@/lib/site";
import { AnalyticsScreen, HeroBoard, InboxScreen, ScreenTop, StrategyEngine } from "./Screens";
import { Shader } from "./Shader";
import { LANDING_LINKS } from "./links";
import { Mark } from "./Mark";

function Cta({ href, children, lime = false, external = false }: { href: string; children: React.ReactNode; lime?: boolean; external?: boolean }) {
  const inner = (
    <>
      {children}
      <span className="ar" aria-hidden="true">
        <ArrowRight size={15} />
      </span>
    </>
  );
  return external ? (
    <a href={href} className={`lp-cta${lime ? " is-lime" : ""}`} target="_blank" rel="noreferrer">
      {inner}
    </a>
  ) : (
    <Link href={href} className={`lp-cta${lime ? " is-lime" : ""}`}>
      {inner}
    </Link>
  );
}

/* ======================================================================= Hero */

export function Hero() {
  return (
    <section id="top" className="lp-hero lp-grain" aria-labelledby="hero-title">
      <div className="lp-hero-fallback" aria-hidden="true" />
      <Shader />
      <div className="lp-hero-vignette" aria-hidden="true" />
      <div className="lp-wrap lp-hero-in">
        <span className="lp-pill" data-intro>
          <b>
            <span className="lp-pulse" aria-hidden="true" /> AI growth engineer
          </b>
          For founders and growth teams who&rsquo;d rather set strategy than run it
        </span>
        <h1 id="hero-title" className="lp-h1" data-split="hero">
          You set the strategy. <span className="lp-serif">It runs the growth.</span>
        </h1>
        <div className="lp-hero-row">
          <div data-intro>
            <p className="lp-lead">
              Give Flightpath your positioning, your ideal customers and your goal. It turns them into audiences, personas and a
              plan, personalises every touch, executes end to end, and learns what turns conversations into pipeline.
            </p>
            <div className="lp-hero-actions" style={{ marginTop: 28 }}>
              <Cta href={DEMO_HREF} lime>
                Book a demo
              </Cta>
              <a href="#engine" className="lp-ghost">
                See the product
              </a>
            </div>
            <ul className="lp-checks">
              {["Strategy in, pipeline out", "Nothing fails silently", "Invite-only access"].map((c) => (
                <li key={c}>
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <dl className="lp-facts" data-intro>
            {[
              ["Strategy", "You bring", "positioning, ICP, goals"],
              ["Execution", "It runs", "audiences, personas, every touch"],
              ["Patterns", "It learns", "what converts, and does more of it"],
            ].map(([n, k, s]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>
                  <b>{n}</b>
                  <span>{s}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="lp-wrap lp-stage" data-stage>
        <HeroBoard />
      </div>
      <div className="lp-wrap">
        <div className="lp-works" data-reveal>
          <span className="lbl">Executes through · live today and planned</span>
          {[
            ["LinkedIn", "live"],
            ["Gmail & Google Workspace", "live"],
            ["Outlook & Microsoft 365", "live"],
            ["IMAP mail", "live"],
            ["WhatsApp Business", "planned"],
            ["HubSpot", "planned"],
            ["Salesforce", "planned"],
          ].map(([n, s]) => (
            <span className="it" key={n}>
              {n} <small className={s === "live" ? "live" : ""}>{s}</small>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================================================================== Problem */

export function Problem() {
  return (
    <section className="lp-sec" id="problem" aria-labelledby="problem-title">
      <div className="lp-wrap">
        <div className="lp-head center">
          <span className="lp-eyebrow" data-reveal>Why growth stalls</span>
          <h2 id="problem-title" className="lp-h2" data-split>
            Strategy isn&rsquo;t the bottleneck. <span className="lp-serif lp-mark">Execution is.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            Most teams know who they should be talking to and what to say. The plan dies between the deck and the send button.
          </p>
        </div>
        <div className="lp-cards3" data-stagger>
          <article className="lp-pcard">
            <div className="num">
              <span>01</span>
              <span>The deck</span>
            </div>
            <div className="vis" aria-hidden="true">
              <div className="lp-week" data-week>
                {[92, 70, 54, 30, 18, 6, 0].map((h, i) => (
                  <div key={i} style={{ display: "grid", gap: 8 }}>
                    <i style={{ ["--h" as string]: `${h}%` }} data-h={h} />
                    <span>{["M", "T", "W", "T", "F", "S", "S"][i]}</span>
                  </div>
                ))}
              </div>
            </div>
            <h3 className="lp-h3">Strategy stays in a slide.</h3>
            <p>The positioning is sharp on Monday. By Friday, execution has drifted back to whatever was fastest.</p>
          </article>
          <article className="lp-pcard">
            <div className="num">
              <span>02</span>
              <span>The patchwork</span>
            </div>
            <div className="vis" aria-hidden="true">
              <div className="lp-chips" data-tangle>
                {[
                  ["Spreadsheet", "#2f8f5b", "8%", "12%", -8],
                  ["LinkedIn tab", "#0a66c2", "48%", "4%", 6],
                  ["Mail client", "#b4441f", "18%", "46%", 4],
                  ["CRM notes", "#7a5af8", "56%", "52%", -5],
                  ["Calendar", "#c27a0a", "30%", "80%", 7],
                ].map(([n, c, l, t, r]) => (
                  <span key={n as string} className="lp-chipx" style={{ left: l as string, top: t as string, transform: `rotate(${r}deg)` }}>
                    <i style={{ background: c as string }} />
                    {n}
                  </span>
                ))}
              </div>
            </div>
            <h3 className="lp-h3">Execution is a patchwork.</h3>
            <p>Audiences in one tool, messages in two others, and the next step in nobody&rsquo;s.</p>
          </article>
          <article className="lp-pcard">
            <div className="num">
              <span>03</span>
              <span>The blind spot</span>
            </div>
            <div className="vis" aria-hidden="true">
              <div className="lp-log">
                <div>
                  invite · priya <b>sent</b>
                </div>
                <div>
                  message · tom <b>sent</b>
                </div>
                <div className="gone">
                  email · elena <b>—</b>
                </div>
                <div className="gone">
                  invite · sara <b>—</b>
                </div>
              </div>
            </div>
            <h3 className="lp-h3">Nothing learns from it.</h3>
            <p>What worked last quarter, for which persona, on which channel, is lost. Every campaign starts from zero.</p>
          </article>
        </div>
      </div>
    </section>
  );
}

/* =================================================================== Engine */

function Bundle() {
  // Line bundles that gather from the left edge into one point: many inputs, one plan.
  const paths: string[] = [];
  for (let i = 0; i < 26; i++) {
    const y0 = 80 + i * 30;
    const c1 = 380 + (i % 5) * 30;
    paths.push(`M-20 ${y0} C ${c1} ${y0}, 620 ${450 + (y0 - 450) * 0.15}, 1020 450`);
  }
  for (let i = 0; i < 9; i++) {
    const y1 = 250 + i * 50;
    paths.push(`M1020 450 C 1200 450, 1300 ${y1}, 1480 ${y1}`);
  }
  return (
    <svg className="lp-bundle" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {paths.map((d, i) => (
        <path key={i} d={d} pathLength={1} className={i === 12 || i === 30 ? "hot" : ""} data-bundle />
      ))}
    </svg>
  );
}

type Beat = { k: string; tail: string; p: string; li: [string, boolean?][] };
/** `true` on a bullet marks a capability that is in development, and renders its label. */
const BEATS: Beat[] = [
  {
    k: "Plan",
    tail: "the growth.",
    p: "The agent reads your brief, each persona, their live signals and what has worked before, then writes a strategy for that person. Not a template.",
    li: [
      ["A strategy written per persona, with the reason for every step", true],
      ["A profile briefing for every person: role, signals, openers", false],
      ["Every plan editable on a canvas before it runs", false],
    ],
  },
  {
    k: "Execute",
    tail: "every touch.",
    p: "It runs the plan end to end, from your own LinkedIn and mailboxes, inside safe limits. Replies stop the sequence and land in one inbox.",
    li: [
      ["Messages written for each person, in your voice", true],
      ["Paced sends across LinkedIn and email", false],
      ["Every skipped step explained, never silent", false],
    ],
  },
  {
    k: "Learn",
    tail: "what converts.",
    p: "Every send and reply is measured, so the next plan starts from what worked, not from a blank page.",
    li: [
      ["Results by channel and step, from real sends", false],
      ["A/B splits on any step", false],
      ["Winning patterns by persona feed the next plan", true],
    ],
  },
];

export function Engine() {
  return (
    <section className="lp-sec lp-night lp-engine lp-grain" id="engine" aria-labelledby="engine-title">
      <Bundle />
      <div className="lp-wrap">
        <div className="lp-head">
          <span className="lp-eyebrow is-lime" data-reveal>The growth loop</span>
          <h2 id="engine-title" className="lp-h2" data-split>
            A growth engineer that <span className="lp-serif" style={{ color: "var(--lime)" }}>never stops shipping.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            Plan, execute, learn, repeat. One loop from strategy to pipeline, running every day without anyone babysitting it.
          </p>
        </div>
        <div className="lp-story lp-stack" data-story>
          <div className="lp-story-grid">
            <div className="lp-beats">
              {BEATS.map((b, i) => (
                <div className="lp-beat" key={b.k} style={{ order: i * 2 }} data-beat={i}>
                  <span className="lp-eyebrow is-lime">0{i + 1} · {b.k}</span>
                  <div className="k" style={{ marginTop: 14 }}>
                    {b.k} <span className="lp-serif">{b.tail}</span>
                  </div>
                  <p>{b.p}</p>
                  <ul>
                    {b.li.map(([l, next]) => (
                      <li key={l}>
                        <Check size={15} strokeWidth={2.6} aria-hidden="true" />
                        <span>
                          {l}
                          {next ? <em className="lp-dev">In development</em> : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="lp-seg" role="tablist" aria-label="Engine stages" data-seg style={{ order: 99 }}>
                <span className="thumb" aria-hidden="true" data-thumb />
                {BEATS.map((b, i) => (
                  <button key={b.k} type="button" role="tab" aria-selected={i === 0} className={i === 0 ? "on" : ""} data-seg-btn={i}>
                    {b.k}
                  </button>
                ))}
              </div>
            </div>
            <div className="lp-screens">
              <div className="lp-screen" style={{ order: 1 }} data-screen={0}>
                <ScreenTop label="Strategy engine · Fintech CFOs, Series A" dev />
                <StrategyEngine />
              </div>
              <div className="lp-screen" style={{ order: 3 }} data-screen={1}>
                <ScreenTop label="Inbox · 5 conversations" />
                <InboxScreen />
              </div>
              <div className="lp-screen" style={{ order: 5 }} data-screen={2}>
                <ScreenTop label="Analytics · last 14 days" />
                <AnalyticsScreen />
              </div>
            </div>
          </div>
          <div className="lp-progress" aria-hidden="true">
            <i data-progress />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================= Intelligence */

const SIGNALS: [string, string][] = [
  ["Role", "CFO · 4 months in the seat"],
  ["Company moment", "Hiring 3 finance roles"],
  ["What they work on", "FP&A, audit readiness, close"],
  ["In their words", "“Building finance at Ledgerline”"],
];

export function Intelligence() {
  return (
    <section className="lp-sec lp-intel" id="intelligence" aria-labelledby="intel-title">
      <div className="lp-wrap">
        <div className="lp-head center">
          <span className="lp-eyebrow" data-reveal>Persona intelligence</span>
          <h2 id="intel-title" className="lp-h2" data-split>
            Personal at scale. <span className="lp-serif lp-mark">It reads every profile first.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            Before anyone hears from you, Flightpath reads who they are: their role, their company&rsquo;s moment, what they
            work on. Personalisation comes from that, not from a first-name field.
          </p>
        </div>
        <div className="lp-intel-grid" data-stagger>
          <div className="lp-panel">
            <div className="lp-panel-h">
              <span>01 · The person</span>
              <span className="lp-tag is-demo">Demo data</span>
            </div>
            <div className="lp-person">
              <span className="lp-av lg" aria-hidden="true">MR</span>
              <b>Maya Reyes</b>
              <span>CFO · Ledgerline</span>
              <span className="lp-muted">Series A fintech · London</span>
              <span className="lp-persona">Persona · Finance leader, scaling</span>
            </div>
          </div>
          <div className="lp-panel">
            <div className="lp-panel-h">
              <span>02 · What it reads</span>
              <span className="lp-tag" style={{ background: "var(--lime)", color: "var(--lime-ink)" }}>Live</span>
            </div>
            <ul className="lp-signals">
              {SIGNALS.map(([k, v]) => (
                <li key={k}>
                  <span>{k}</span>
                  <b>{v}</b>
                </li>
              ))}
            </ul>
          </div>
          <div className="lp-dark lp-writes">
            <div className="lp-panel-h" style={{ borderColor: "var(--nline)", color: "var(--on-night-3)" }}>
              <span>03 · What it writes</span>
              <em className="lp-dev">In development</em>
            </div>
            <p className="lp-draft">
              Maya, <span className="lp-hl">four months into building finance at Ledgerline</span> and{" "}
              <span className="lp-hl">already hiring three roles</span>. Finance leaders at that stage usually tell us{" "}
              <span className="lp-hl">the close is what breaks first</span>. Worth comparing notes?
            </p>
            <p className="lp-draft-note">
              Live today: openers quoted from each person&rsquo;s own profile. AI-drafted messages in your voice are in
              development.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =================================================================== Safety */

export function Safety() {
  const rules = [
    ["Works your hours", "Sends only inside each account's working hours, in its own time zone. Outside them, a touch waits."],
    ["Stays under your limits", "A daily cap per account. When it's spent, the rest of the queue waits for the next working morning."],
    ["Paces itself", "The day's sends are spread across the hours left, never fired in a burst."],
    ["Never doubles up", "Each step is claimed before it sends. We'd rather retry a missed step than send an invite twice."],
    ["Explains every skip", "No consent, no address, outside hours, cap spent: the reason is written on the run log."],
  ];
  return (
    <section className="lp-sec" id="safety" aria-labelledby="safety-title">
      <div className="lp-wrap">
        <div className="lp-head">
          <span className="lp-eyebrow" data-reveal>Execution you can trust</span>
          <h2 id="safety-title" className="lp-h2" data-split>
            Hands-off execution. <span className="lp-serif lp-mark">Zero silent failures.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            Autonomous doesn&rsquo;t mean reckless. Every send passes five checks, new accounts warm up slowly, and anything
            held back is explained.
          </p>
        </div>
        <div className="lp-guard">
          <div className="lp-dark">
            <div className="lp-panel-h" style={{ borderColor: "var(--nline)", color: "var(--on-night-3)" }}>
              <span>Checked before every send</span>
              <span>Built in · on by default</span>
            </div>
            <ol className="lp-std" data-std>
              {rules.map(([b, t], i) => (
                <li key={b} data-rule>
                  <span className="n">0{i + 1}</span>
                  <div>
                    <b>{b}</b>
                    <span>{t}</span>
                  </div>
                  <span className="lp-tick" aria-hidden="true">
                    <Check size={15} strokeWidth={3} />
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="lp-panel lp-warm">
            <div className="lp-rule">
              <span>New account warm-up</span>
              <span>14 days</span>
            </div>
            <h3 className="lp-h3">
              Day one sends a fifth of your cap. <span className="lp-serif">By day fourteen, all of it.</span>
            </h3>
            <div className="row" data-warm aria-hidden="true">
              {Array.from({ length: 15 }, (_, i) => (
                <i key={i} className={i === 14 ? "cap" : ""} style={{ height: `${20 + (80 * Math.min(i, 14)) / 14}%` }} />
              ))}
            </div>
            <div className="axis">
              <span>Day 1</span>
              <span>Day 7</span>
              <span>Day 14 · full cap</span>
            </div>
            <p className="lp-muted" style={{ fontSize: 13.5 }}>
              On by default, because the safe default is the slow one. Sign-in is hosted by our provider, so your LinkedIn
              password never reaches us.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ====================================================================== Fit */

export function Fit() {
  return (
    <section className="lp-sec" id="fit" aria-labelledby="fit-title" style={{ paddingTop: 0 }}>
      <div className="lp-wrap">
        <div className="lp-head">
          <span className="lp-eyebrow" data-reveal>Who it&rsquo;s for</span>
          <h2 id="fit-title" className="lp-h2" data-split>
            Built for teams that want growth, <span className="lp-serif lp-mark">not another tool.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            Flightpath works best when there&rsquo;s already something worth selling, and execution hasn&rsquo;t kept up.
          </p>
        </div>
        <div className="lp-fit">
          <div className="lp-panel">
            <div className="lp-panel-h">
              <span>Flightpath fits when…</span>
              <span className="lp-tag" style={{ background: "var(--lime)", color: "var(--lime-ink)" }}>Good fit</span>
            </div>
            <ul className="lp-fitlist" data-stagger>
              {[
                "You know your market and can describe who you sell to",
                "You want pipeline without building a team to run campaigns first",
                "You'd rather set the strategy than operate the tools",
                "Your buyers are B2B and reachable on LinkedIn and email",
              ].map((t, i) => (
                <li key={t}>
                  <span className="n">0{i + 1}</span>
                  <span>{t}</span>
                  <span className="ok" aria-hidden="true">
                    <Check size={14} strokeWidth={3} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lp-panel">
            <div className="lp-panel-h">
              <span>Probably not yet if…</span>
            </div>
            <ul className="lp-notfit">
              {[
                "You need WhatsApp or SMS sending today; both are planned, not built",
                "You want to blast thousands a day; caps and pacing are deliberate",
                "You need a CRM sync on day one; HubSpot and Salesforce are planned",
                "You haven't decided who you sell to yet; strategy has to come first",
              ].map((t) => (
                <li key={t}>
                  <X size={15} aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ====================================================================== FAQ */

const FAQ: [string, string][] = [
  [
    "What do I actually have to do?",
    "Set the direction: your positioning, who you sell to, and what you're aiming for. Connect your LinkedIn and mailbox, approve the plan, and Flightpath runs it. You step in for the conversations that turn into pipeline.",
  ],
  [
    "What's live today, and what's in development?",
    "Live: profile briefings for every person, multichannel plans that branch on what people do, paced execution across LinkedIn and email, one inbox, and results by channel and step. In development: audiences assembled from your ICP, AI-drafted messages in your voice, and patterns that feed the next plan. We label which is which everywhere on this page.",
  ],
  [
    "How is it personalised?",
    "Each person's profile is read before they're contacted: role, tenure, company moment, what they work on. Openers are quoted from their own profile, so nothing is invented about them. AI drafting builds on the same briefing.",
  ],
  [
    "Is my LinkedIn account safe?",
    "Sign-in is hosted by our provider, so your password never reaches us. Every account sends only in its working hours, under a daily cap, paced across the day, with a 14-day warm-up for new accounts.",
  ],
  [
    "How do I get access?",
    "Accounts are invite-only for now. Book a 30-minute call with the founders below. If Flightpath fits your growth plan, we'll open your workspace.",
  ],
];

export function Faq() {
  return (
    <section className="lp-sec" id="faq" aria-labelledby="faq-title">
      <div className="lp-wrap">
        <div className="lp-head center">
          <span className="lp-eyebrow" data-reveal>FAQ</span>
          <h2 id="faq-title" className="lp-h2" data-split>
            Before you <span className="lp-serif lp-mark">launch.</span>
          </h2>
          <p className="lp-lead" data-reveal>The practical questions, answered plainly.</p>
        </div>
        <div className="lp-faq" data-stagger>
          {FAQ.map(([q, a], i) => (
            <details key={q} open={i === 0}>
              <summary>
                <span className="n">{String(i + 1).padStart(2, "0")}</span>
                <span>{q}</span>
                <span className="pm" aria-hidden="true">
                  <svg width="12" height="12" viewBox="0 0 12 12">
                    <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </span>
              </summary>
              <p className="a">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================================================================ Final CTA */

export function FinalCta() {
  return (
    <section className="lp-sec" id="founders" aria-labelledby="final-title" style={{ paddingTop: 0 }}>
      <div className="lp-wrap">
        <div className="lp-final lp-grain" data-final>
          <Shader intensity={0.9} />
          <div style={{ position: "relative", zIndex: 2 }}>
            <span className="lp-eyebrow is-lime">Talk to the founders</span>
            <h2 id="final-title" className="lp-h2" style={{ marginTop: 20 }} data-split>
              Bring the strategy. <span className="lp-serif">We&rsquo;ll run the growth.</span>
            </h2>
            <p className="lp-lead" style={{ marginTop: 20 }}>
              Thirty minutes with the founders. Bring your positioning and your goal, and leave with a view of how Flightpath
              would execute it.
            </p>
            <ul className="lp-checks">
              {["Your market, your goals", "No slides", "No commitment"].map((c) => (
                <li key={c}>
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <div className="lp-book" style={{ position: "relative", zIndex: 2 }} data-reveal>
            <div className="who">
              <span className="lp-av" aria-hidden="true">
                <Mark size={22} />
              </span>
              <div>
                <b>Intro call</b>
                <span>Flightpath founders</span>
              </div>
            </div>
            <ul>
              <li>
                <Clock size={16} aria-hidden="true" /> 30 minutes
              </li>
              <li>
                <Video size={16} aria-hidden="true" /> Video call, link sent on booking
              </li>
              <li>
                <Globe size={16} aria-hidden="true" /> Shown in your time zone
              </li>
            </ul>
            <div className="acts">
              <Cta href={FOUNDER_CALENDLY_URL} external>
                Pick a time on Calendly
              </Cta>
              <Link href={DEMO_HREF} className="lp-ghost">
                Request a demo instead <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <p className="note">
              Calendly shows the founders&rsquo; real availability. Rather suggest a time?{" "}
              <Link href="/classic#founders" style={{ textDecoration: "underline" }}>
                Send a preferred slot
              </Link>{" "}
              and a founder confirms by email. Nothing is booked until then.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =================================================================== Footer */

export function Footer() {
  return (
    <footer className="lp-foot" aria-labelledby="foot-title">
      <div className="lp-wrap">
        <div className="lp-foot-grid">
          <div>
            <span className="lp-brand" id="foot-title">
              <Mark /> Flightpath
            </span>
            <p className="tag">
              You set the strategy. <span className="lp-serif">It runs the growth.</span>
            </p>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              {LANDING_LINKS.map((l) => (
                <li key={l.href}>
                  <a href={l.href}>{l.label}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Get started</h4>
            <ul>
              <li><Link href={DEMO_HREF}>Book a demo</Link></li>
              <li><a href={FOUNDER_CALENDLY_URL} target="_blank" rel="noreferrer">Founder call</a></li>
              <li><Link href={LOGIN_HREF}>Sign in</Link></li>
              <li><Link href="/classic">Previous site</Link></li>
            </ul>
          </div>
        </div>
        <div className="lp-foot-bar">
          <span>© {new Date().getFullYear()} Flightpath</span>
          <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
            <Layers size={12} aria-hidden="true" /> LinkedIn + email live · everything else labelled planned
          </span>
          <a href="#top">Back to top ↑</a>
        </div>
      </div>
      <div className="lp-word" aria-hidden="true" data-word>
        {"flightpath".split("").map((c, i) => (
          <span key={i}>{c}</span>
        ))}
      </div>
    </footer>
  );
}
