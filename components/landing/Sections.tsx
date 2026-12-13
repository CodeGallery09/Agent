/**
 * The landing page's sections, top to bottom. Server components only: every animation is
 * attached by `Motion.tsx` through data-* hooks, so this markup is the complete, finished page
 * without JS. Copy follows the content rules in CLAUDE.md — no invented logos, testimonials,
 * metrics or integrations; every number here is a real product mechanic, and every product
 * screen is labelled demo data.
 */

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  CircleSlash,
  Clock,
  Gauge,
  Globe,
  Home,
  Inbox,
  Layers,
  Mail,
  MessageSquareReply,
  MousePointerClick,
  Plane,
  Settings2,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Video,
  Workflow,
  X,
} from "lucide-react";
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
            <span className="lp-pulse" aria-hidden="true" /> Live
          </b>
          LinkedIn + email sequences that really send
        </span>
        <h1 id="hero-title" className="lp-h1" data-split="hero">
          Plan the outreach once. <span className="lp-serif">Flightpath flies it.</span>
        </h1>
        <div className="lp-hero-row">
          <div data-intro>
            <p className="lp-lead">
              Draw a LinkedIn and email sequence on one canvas. Flightpath sends it inside each account&rsquo;s working hours and
              daily caps, pulls every reply into one inbox, and tells you why any step didn&rsquo;t go out.
            </p>
            <div className="lp-hero-actions" style={{ marginTop: 28 }}>
              <Cta href={DEMO_HREF} lime>
                Book a demo
              </Cta>
              <a href="#engine" className="lp-ghost">
                See how it flies
              </a>
            </div>
            <ul className="lp-checks">
              {["Invite-only access", "Hosted sign-in, no passwords stored", "Every refusal logged"].map((c) => (
                <li key={c}>
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                  {c}
                </li>
              ))}
            </ul>
          </div>
          <dl className="lp-facts" data-intro>
            {[
              ["2", "channels that really send", "LinkedIn + email"],
              ["14", "day warm-up", "on every new account"],
              ["30s", "reply sync", "LinkedIn chats to one inbox"],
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
          <span className="lp-eyebrow" data-reveal>The real bottleneck</span>
          <h2 id="problem-title" className="lp-h2" data-split>
            Your team is selling. <span className="lp-serif lp-mark">Follow-up isn&rsquo;t.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            Small sales teams rarely lose deals on the first message. They lose them on the third, the one nobody had time to
            send.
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
            <div className="foot">Touches decay when a person is the scheduler</div>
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
            <div className="foot">Tools pile up; a system never forms</div>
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
            <div className="foot">A skipped step looks exactly like a slow week</div>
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
    p: "Drag steps onto a canvas: invites, messages, emails, call tasks, waits, and conditions that branch on what the lead actually did.",
    li: ["One plan per strategy, single- or multichannel", "Templates copy in, so editing one never rewrites a live plan", "Every merge field it offers is filled, with a safe fallback"],
  },
  {
    k: "Run",
    tail: "it.",
    p: "Launch sends for real, from your own LinkedIn seats and mailboxes, paced across the working day. Replies land in one inbox and stop the plan for that lead.",
    li: ["Inbox pulls LinkedIn chats every 30 seconds", "Reply from the same seat or mailbox, in the same thread", "Out-of-office never counts as a reply"],
  },
  {
    k: "Learn",
    tail: "from it.",
    p: "Analytics reads the run records themselves: who was reached, who engaged, who replied, step by step. No modelled numbers on the results page.",
    li: ["Funnel by day, per channel", "Every touch on a lead's journey, in order", "Estimates on the canvas are marked with a ~"],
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
            One plan behind <span className="lp-serif" style={{ color: "var(--lime)" }}>every touch.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            Targeting, copy, timing, channels and replies, in one workflow that sends on its own and explains itself when it
            doesn&rsquo;t.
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

/* ================================================================== Signals */

export function Signals() {
  return (
    <section className="lp-sec" id="signals" aria-labelledby="signals-title">
      <div className="lp-wrap">
        <div className="lp-head center">
          <span className="lp-eyebrow" data-reveal>Signal-aware conditions</span>
          <h2 id="signals-title" className="lp-h2" data-split>
            Right lead. Right channel. <span className="lp-serif lp-mark">Right moment.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            A condition doesn&rsquo;t guess. It watches what LinkedIn and your mailbox report about the lead, takes Yes the moment
            the signal lands, and only takes No when its window runs out.
          </p>
        </div>
        <div className="lp-split" data-signals>
          <div className="lp-panel">
            <div className="lp-panel-h">
              <span>Signal feed · Tom Okafor</span>
              <span className="lp-tag is-demo">Demo data</span>
            </div>
            <ul className="lp-feed">
              {[
                ["inv", <UserCheck size={16} key="i" />, "Invite accepted", "LinkedIn · relation found", "Day 2 · 14:10", true],
                ["open", <Mail size={16} key="m" />, "Email opened", "Weak signal: scanners load pixels too", "Day 3 · 09:41"],
                ["click", <MousePointerClick size={16} key="c" />, "Link clicked", "Every distinct click is recorded", "Day 3 · 09:44"],
                ["reply", <MessageSquareReply size={16} key="r" />, "Replied", "Plan stops; thread opens in Inbox", "Day 4 · 11:52", true],
                ["ooo", <CircleSlash size={16} key="o" />, "Out of office", "Never counts as a reply", "Day 5 · 08:00", false, true],
              ].map(([k, ico, b, s, t, hot, dim]) => (
                <li key={k as string} className={`lp-ev${dim ? " dim" : ""}`} data-ev>
                  <span className={`ico${hot ? " hot" : ""}`} aria-hidden="true">
                    {ico}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <b>{b}</b>
                    <span>{s}</span>
                  </div>
                  <em>{t}</em>
                </li>
              ))}
            </ul>
          </div>
          <div className="lp-panel">
            <div className="lp-panel-h">
              <span>Condition · step 3</span>
              <span>Re-checks every 30 min</span>
            </div>
            <div className="lp-decide">
              <div className="lp-q">
                <span className="d" aria-hidden="true">
                  <Workflow size={15} />
                </span>
                <div>
                  <b>If they accepted the invite</b>
                  <span>Window · 5 days from the invite</span>
                </div>
              </div>
              <div>
                <div className="lp-rule" style={{ marginBottom: 8 }}>
                  <span>Window used</span>
                  <span data-window>Day 2 of 5</span>
                </div>
                <div className="lp-meter">
                  <i data-meter />
                </div>
              </div>
              <div className="lp-paths">
                <div className="lp-path is-on" data-yes>
                  <div className="h">Yes · signal seen</div>
                  <b>LinkedIn message</b>
                  <span>Sent inside the account&rsquo;s hours and cap.</span>
                </div>
                <div className="lp-path" data-no>
                  <div className="h">No · window ran out</div>
                  <b>Email follow-up</b>
                  <span>From the mailbox that wrote to them first.</span>
                </div>
              </div>
              <div className="lp-rule">
                <span>An invite to someone already connected</span>
                <span>Counts as accepted</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =============================================================== Guardrails */

export function Guardrails() {
  const rules = [
    ["Consent is recorded", "No consent on the lead, no send. Logged as a refusal with its reason."],
    ["Inside working hours", "Per account, in its own time zone. Outside them, a touch waits for the next opening."],
    ["Under the daily cap", "When today's allowance is spent, the rest of the queue rolls to the next working morning."],
    ["Paced across the day", "The remaining allowance is spread over the hours left, with jitter, so a seat drips rather than bursts."],
    ["Sent at most once", "A step is claimed before it sends. A missed step can be retried; a doubled invite can't be recalled."],
  ];
  return (
    <section className="lp-sec" id="guardrails" aria-labelledby="guard-title" style={{ paddingTop: 0 }}>
      <div className="lp-wrap">
        <div className="lp-head">
          <span className="lp-eyebrow" data-reveal>Sending standard</span>
          <h2 id="guard-title" className="lp-h2" data-split>
            Built to send. <span className="lp-serif lp-mark">Held back on purpose.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            Four checks run before every touch, in order, and a fifth rule decides how it goes out. None of them drops a step: they re-queue it, or refuse it and say why.
          </p>
        </div>
        <div className="lp-guard">
          <div className="lp-dark">
            <div className="lp-panel-h" style={{ borderColor: "var(--nline)", color: "var(--on-night-3)" }}>
              <span>Before every send</span>
              <span>whenCanSend()</span>
            </div>
            <ol className="lp-std" data-std>
              {rules.map(([b, s], i) => (
                <li key={b} data-rule>
                  <span className="n">0{i + 1}</span>
                  <div>
                    <b>{b}</b>
                    <span>{s}</span>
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
              Day one is a fifth of your cap. <span className="lp-serif">By day fourteen, all of it.</span>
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
              On by default, because the safe default is the slow one. It never exceeds the cap you set.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================== How it works */

const STEPS = [
  ["Connect", "Sign in to LinkedIn and your mailboxes through a hosted wizard. Your password and 2FA stay with the provider.", ["LinkedIn", "Gmail", "Outlook", "IMAP"]],
  ["Upload", "Drop a CSV or Excel file. Columns are checked by content, not header names, and anyone already in another strategy is set aside.", ["CSV · XLSX", "Dedupe", "Consent"]],
  ["Draw", "Put the sequence on the canvas, or write it as a list of touches. Branch on accepted, replied, opened or clicked.", ["Invite", "Message", "Email", "Call task"]],
  ["Launch", "Launch from the Strategies table. The confirmation names any step with no copy written before anything goes out.", ["Blank-copy check", "Pause · Resume"]],
  ["Reply", "Replies arrive in one inbox and stop the plan for that lead. Answer from the same seat or mailbox, in the same thread.", ["One inbox", "Same thread"]],
] as const;

export function HowItWorks() {
  return (
    <section className="lp-sec lp-how" id="how-it-works" aria-labelledby="how-title" data-how>
      <div className="lp-wrap">
        <div className="lp-head">
          <span className="lp-eyebrow" data-reveal>How it works</span>
          <h2 id="how-title" className="lp-h2" data-split>
            From a list of names <span className="lp-serif">to a live plan.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            Five steps, all in the product today. Nothing in this list is a promise on a roadmap.
          </p>
        </div>
      </div>
      <div className="lp-track-wrap" data-track-wrap>
        <div className="lp-wrap">
          <div className="lp-track" data-track>
            {STEPS.map(([t, p, ex], i) => (
              <article key={t} className={`lp-step${i === 4 ? " is-ink" : ""}`} data-step>
                <span className="no">0{i + 1}</span>
                <span className="ttl">{t}</span>
                <p>{p}</p>
                <div className="ex">
                  {ex.map((e) => (
                    <span key={e}>{e}</span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
      <div className="lp-wrap">
        <div className="lp-first" data-reveal>
          <div>
            <span className="lp-eyebrow is-lime">Your first two weeks</span>
            <h3 style={{ marginTop: 14 }}>
              Start slow. <span className="lp-serif">Arrive at full pace.</span>
            </h3>
          </div>
          <div className="lp-tl">
            <div className="line">
              <i data-tl />
            </div>
            <ol>
              {[
                ["Day 0", "Connect a seat, upload a list, draw the plan"],
                ["Day 1", "Launch. Sends start at a fifth of the cap"],
                ["Days 2–13", "The daily ceiling climbs toward your cap"],
                ["Day 14", "Warm-up ends at the cap you configured"],
              ].map(([b, s]) => (
                <li key={b}>
                  <b>{b}</b>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================================================================ Workspace */

const DESTS = [
  [Home, "Home", "Today's to-dos, what's running and what needs you.", "Start of day"],
  [Inbox, "Inbox", "Every LinkedIn and email reply in one list, answerable in place.", "Replies"],
  [Users, "Audiences", "Uploaded lists, live counts, and a LinkedIn briefing per lead.", "Who"],
  [Workflow, "Strategies", "The plans: launch, pause, and the run log behind each one.", "What + when"],
  [BarChart3, "Analytics", "Reached, engaged, replied, by day and channel.", "Results"],
  [Settings2, "Setup", "Accounts, hours, caps, warm-up, domains and message templates.", "Controls"],
] as const;

export function Workspace() {
  return (
    <section className="lp-sec" id="workspace" aria-labelledby="ws-title">
      <div className="lp-wrap">
        <div className="lp-head center">
          <span className="lp-eyebrow" data-reveal>The workspace</span>
          <h2 id="ws-title" className="lp-h2" data-split>
            Six places to look. <span className="lp-serif lp-mark">One engine underneath.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            The whole product is six screens, the same on a laptop and a phone. Each one reads your own workspace, live.
          </p>
        </div>
        <div className="lp-infra lp-grain" data-infra>
          <div className="lp-infra-grid" data-stagger>
            {DESTS.map(([Icon, t, p, k]) => (
              <div className="lp-dest" key={t}>
                <div className="t">
                  <Icon size={17} aria-hidden="true" />
                  {t}
                </div>
                <p>{p}</p>
                <span className="k">{k}</span>
              </div>
            ))}
          </div>
          <div className="lp-hub">
            <span style={{ width: 1, height: 36, background: "linear-gradient(var(--nline), rgb(214 255 61 / 0.6))" }} aria-hidden="true" />
            <span className="lp-core" data-core>
              <Plane size={30} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="lp-core-l">Flightpath engine · scheduler every 10 min</span>
          </div>
          <div className="lp-chans" data-stagger>
            {[
              ["in", "LinkedIn", "live", "#0a66c2"],
              ["@", "Email", "live", "#b4441f"],
              ["☎", "Calls", "to-do", "#3d4a5c"],
              ["W", "WhatsApp Business", "planned", "#2a6b4f"],
              ["T", "Twilio SMS", "planned", "#6b2a3a"],
              ["C", "Calendar", "planned", "#5b6472"],
              ["H", "HubSpot", "planned", "#8a4a1f"],
              ["S", "Salesforce", "planned", "#1f5a8a"],
              ["{}", "Webhooks", "planned", "#4a4f5b"],
            ].map(([i, n, s, c]) => (
              <span className="lp-chan" key={n}>
                <span className="lp-ch" style={{ background: c }} aria-hidden="true">
                  {i}
                </span>
                {n}
                <small className={s === "live" ? "live" : s === "to-do" ? "todo" : ""}>{s}</small>
              </span>
            ))}
          </div>
          <p className="lp-infra-foot">Live means it sends today. Planned means it doesn&rsquo;t, yet.</p>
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
            Flightpath works best when there&rsquo;s already something worth selling, and the follow-up system hasn&rsquo;t caught
            up.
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
                "You'd rather know why a step didn't send than guess from a quiet week",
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

/* =============================================================== Principles */

export function Principles() {
  return (
    <section className="lp-sec lp-night lp-grain" id="principles" aria-labelledby="pr-title">
      <div className="lp-wrap" style={{ position: "relative", zIndex: 2 }}>
        <div className="lp-head center">
          <span className="lp-eyebrow is-lime" data-reveal>How we build it</span>
          <h2 id="pr-title" className="lp-h2" data-split>
            Honest by design. <span className="lp-serif" style={{ color: "var(--lime)" }}>Not by disclaimer.</span>
          </h2>
          <p className="lp-lead" data-reveal>
            An outreach tool earns trust in the moments it doesn&rsquo;t send. These three rules are in the code, not the
            marketing.
          </p>
        </div>
        <div className="lp-principles" data-stagger>
          <article className="lp-pr">
            <ShieldCheck size={22} color="var(--lime)" aria-hidden="true" />
            <div className="big" style={{ marginTop: 22 }}>
              Logged<span className="lp-serif">.</span>
            </div>
            <span className="cap">Every refusal, with its reason</span>
            <p>
              No consent, no address, outside hours, cap spent: <b>a step that can&rsquo;t go out says why</b>, on the
              strategy&rsquo;s own run log.
            </p>
          </article>
          <article className="lp-pr">
            <Gauge size={22} color="var(--lime)" aria-hidden="true" />
            <div className="big" style={{ marginTop: 22 }}>
              Once<span className="lp-serif">.</span>
            </div>
            <span className="cap">At most once, on purpose</span>
            <p>
              A step is claimed before it sends. <b>A missed step can be retried; an invite sent twice can&rsquo;t be taken
              back.</b>
            </p>
          </article>
          <article className="lp-pr">
            <Sparkles size={22} color="var(--lime)" aria-hidden="true" />
            <div className="big" style={{ marginTop: 22 }}>
              Labelled<span className="lp-serif">.</span>
            </div>
            <span className="cap">Estimates wear a ~</span>
            <p>
              Canvas figures are projections and say so. <b>The sample strategy every workspace starts with is marked Sample</b>,
              everywhere it appears.
            </p>
          </article>
        </div>
        <p className="lp-quote" data-split>
          If it didn&rsquo;t send, <span className="lp-serif">you&rsquo;ll know why.</span>
        </p>
      </div>
    </section>
  );
}

/* ====================================================================== FAQ */

const FAQ: [string, string][] = [
  [
    "What does Flightpath actually send?",
    "LinkedIn invitations and messages from your connected LinkedIn seats, and emails from your connected mailboxes (Gmail, Google Workspace, Outlook, Microsoft 365 or IMAP). Call steps become to-dos for the owner. WhatsApp and SMS are planned and are never offered as steps until they can send.",
  ],
  [
    "Do I have to give you my LinkedIn password?",
    "No. Accounts connect through a hosted sign-in run by our LinkedIn and email provider, so your password and two-factor codes stay with them. Flightpath stores a reference to the connected account, not your credentials.",
  ],
  [
    "How do you keep my LinkedIn account safe?",
    "Each account has its own working hours and time zone, a daily cap, pacing that spreads sends across the day, and a 14-day warm-up for new accounts that starts at a fifth of the cap. When the cap is spent, the queue waits for the next working morning instead of bursting.",
  ],
  [
    "What happens when someone replies?",
    "The reply arrives in the Inbox, the lead counts as replied, and their plan stops. You answer from the same LinkedIn seat or mailbox, in the same thread. An out-of-office is recorded on the thread but never counts as a reply.",
  ],
  [
    "Can one plan send from several accounts?",
    "Yes. LinkedIn seats and mailboxes belong to the workspace, not to a strategy, so several strategies can share them. A lead sticks to the mailbox that first wrote to them; a new lead goes to the mailbox with the most allowance left today.",
  ],
  [
    "Why would a step not go out?",
    "Because one of the checks said no: no recorded consent, no address, outside the account's hours, the day's cap spent, or an address that bounced before. Each one is written on the run log with its reason. A free LinkedIn account also limits personalised invitation notes, which LinkedIn enforces without telling anyone.",
  ],
  [
    "Is my data shared between workspaces?",
    "No. Every read and write is scoped to your workspace on the server, from your session, never from anything a browser sends. Each new workspace starts with one clearly labelled sample strategy so the screens aren't empty.",
  ],
  [
    "How do I get access?",
    "Flightpath accounts are invite-only for now. Book a demo or a founder call below, and we'll walk through your current outbound and set up your workspace with you.",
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
              Plan it once. <span className="lp-serif">Let it fly.</span>
            </h2>
            <p className="lp-lead" style={{ marginTop: 20 }}>
              Thirty minutes with the people building Flightpath. Bring your current outbound; leave knowing whether a plan
              like this fits it.
            </p>
            <ul className="lp-checks">
              {["30 minutes", "Your list, your channels", "No slides"].map((c) => (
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
              Plan the outreach once. <span className="lp-serif">Flightpath flies it.</span>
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
            <h4>Product</h4>
            <ul>
              <li><a href="#guardrails">Sending standard</a></li>
              <li><a href="#workspace">The workspace</a></li>
              <li><a href="#principles">How we build it</a></li>
              <li><Link href="/classic">Previous site</Link></li>
            </ul>
          </div>
          <div>
            <h4>Get started</h4>
            <ul>
              <li><Link href={DEMO_HREF}>Book a demo</Link></li>
              <li><a href={FOUNDER_CALENDLY_URL} target="_blank" rel="noreferrer">Founder call</a></li>
              <li><Link href={LOGIN_HREF}>Sign in</Link></li>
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
