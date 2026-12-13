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
import { AnalyticsScreen, BuilderCanvas, HeroBoard, InboxScreen, ScreenTop } from "./Screens";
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
            <span className="lp-pulse" aria-hidden="true" /> LinkedIn + email
          </b>
          For founders and small B2B sales teams
        </span>
        <h1 id="hero-title" className="lp-h1" data-split="hero">
          Outbound that runs itself. <span className="lp-serif">Without risking your LinkedIn.</span>
        </h1>
        <div className="lp-hero-row">
          <div data-intro>
            <p className="lp-lead">
              One plan runs your LinkedIn and email follow-up, inside safe daily limits. Every reply lands in one inbox, and when a
              step doesn&rsquo;t send, Flightpath tells you why.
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
              {["30-minute founder call", "Hosted sign-in, no passwords stored", "Invite-only access"].map((c) => (
                <li key={c}>
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <dl className="lp-facts" data-intro>
            {[
              ["1", "plan", "LinkedIn + email together"],
              ["1", "inbox", "for every reply"],
              ["0", "silent skips", "each one has a reason"],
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
          <span className="lbl">Works with today · and what&rsquo;s planned</span>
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
          <span className="lp-eyebrow" data-reveal>Why outbound stalls</span>
          <h2 id="problem-title" className="lp-h2" data-split>
            Deals aren&rsquo;t lost on message one. <span className="lp-serif lp-mark">They&rsquo;re lost on message three.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            The follow-up nobody had time to send, across tools that don&rsquo;t talk, with no record of what was missed.
          </p>
        </div>
        <div className="lp-cards3" data-stagger>
          <article className="lp-pcard">
            <div className="num">
              <span>01</span>
              <span>The gap</span>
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
            <h3 className="lp-h3">Follow-up lives in someone&rsquo;s head.</h3>
            <p>Monday&rsquo;s list gets its first touch. By Friday the second and third have quietly fallen off.</p>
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
            <h3 className="lp-h3">Five tabs. No single plan.</h3>
            <p>The list is in one place, the messages in two others, and the next step in nobody&rsquo;s.</p>
          </article>
          <article className="lp-pcard">
            <div className="num">
              <span>03</span>
              <span>The silence</span>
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
            <h3 className="lp-h3">Nothing tells you what didn&rsquo;t send.</h3>
            <p>Most tools report what went out. The expensive part is what silently didn&rsquo;t.</p>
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

const BEATS = [
  {
    k: "Build",
    tail: "it.",
    p: "Drag LinkedIn invites, messages, emails and call tasks onto a canvas, with waits between them.",
    li: ["Branch on what they did: accepted, replied, opened, clicked", "Reuse message templates across plans", "Or write it as a simple list of touches"],
  },
  {
    k: "Run",
    tail: "it.",
    p: "Launch sends from your own LinkedIn and mailboxes. When someone replies, their plan stops and the conversation lands in one inbox.",
    li: ["Answer from the same account, in the same thread", "Out-of-office replies don't stop the plan", "Calls become to-dos for the owner"],
  },
  {
    k: "Learn",
    tail: "from it.",
    p: "See who was reached, who engaged and who replied, by day and channel, from what actually sent.",
    li: ["Every touch on a lead's journey, in order", "Each strategy's run log, skips included", "Projections are always marked as estimates"],
  },
];

export function Engine() {
  return (
    <section className="lp-sec lp-night lp-engine lp-grain" id="engine" aria-labelledby="engine-title">
      <Bundle />
      <div className="lp-wrap">
        <div className="lp-head">
          <span className="lp-eyebrow is-lime" data-reveal>The Flightpath engine</span>
          <h2 id="engine-title" className="lp-h2" data-split>
            One plan. Two channels. <span className="lp-serif" style={{ color: "var(--lime)" }}>Every reply.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            Draw the sequence once. Flightpath sends it from your own accounts, reacts to what each lead does, and shows you
            what came back.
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
                    {b.li.map((l) => (
                      <li key={l}>
                        <Check size={15} strokeWidth={2.6} aria-hidden="true" />
                        {l}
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
                <ScreenTop label="Builder · Founder-led outbound" />
                <BuilderCanvas />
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
          <span className="lp-eyebrow" data-reveal>Account safety</span>
          <h2 id="safety-title" className="lp-h2" data-split>
            Automation that protects <span className="lp-serif lp-mark">the account you sell from.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            Most outreach tools optimise for volume. Flightpath sends the way a careful rep would, and never hides what it
            held back.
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
            Built for a <span className="lp-serif lp-mark">specific team.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            Flightpath works best when there&rsquo;s already something worth selling, and follow-up hasn&rsquo;t caught up.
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
                "You sell B2B and your buyers are reachable on LinkedIn and email",
                "One to a handful of people do outbound, alongside everything else",
                "You want sequences that keep running without someone babysitting them",
                "Your list is your own: people you're allowed to contact",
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
                "You're looking for bought lists or scraped contacts",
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
    "How is this different from other LinkedIn automation tools?",
    "Most are built around volume on one channel. Flightpath runs LinkedIn and email from one plan, paces every account safely by default, and keeps a record of every step that didn't send and why, so a quiet week is never a mystery.",
  ],
  [
    "Do I have to give you my LinkedIn password?",
    "No. Accounts connect through a hosted sign-in run by our LinkedIn and email provider, so your password and two-factor codes stay with them. Flightpath keeps a reference to the connected account, not your credentials.",
  ],
  [
    "What does it send today?",
    "LinkedIn invitations and messages, and email from Gmail, Google Workspace, Outlook, Microsoft 365 or IMAP. Call steps become to-dos. WhatsApp, SMS and CRM sync (HubSpot, Salesforce) are planned, and the product doesn't offer them until they work.",
  ],
  [
    "What happens when someone replies?",
    "Their plan stops, the conversation lands in the Inbox, and you answer from the same account in the same thread. Out-of-office replies are noted but don't stop the plan.",
  ],
  [
    "How do I get access?",
    "Accounts are invite-only for now. Book a 30-minute call with the founders below. If Flightpath fits your outbound, we'll open your workspace.",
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
              See your outbound <span className="lp-serif">run itself.</span>
            </h2>
            <p className="lp-lead" style={{ marginTop: 20 }}>
              Thirty minutes with the founders. Bring your current outbound, and leave knowing whether Flightpath fits it.
            </p>
            <ul className="lp-checks">
              {["Your list, your channels", "No slides", "No commitment"].map((c) => (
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
              Outbound that runs itself. <span className="lp-serif">Safely.</span>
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
