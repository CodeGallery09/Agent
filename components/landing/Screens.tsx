/**
 * Product screens drawn in HTML/SVG for the landing page. Every figure and name on them is the
 * demo world, and each screen says so with a "Demo data" / "Sample" tag (content rule: product
 * figures stay labelled as illustrative). Motion is attached by `Motion.tsx` through the
 * data-* hooks; without JS each screen renders in its finished state.
 */

import { ArrowUpRight, Clock, Mail, Phone } from "lucide-react";

type Run = { n: string; name: string; co: string; ch: "li" | "em" | "ca"; step: string; st: keyof typeof ST; seq: string };
const ST = { q: "Queued", s: "Invite sent", a: "Accepted", r: "Replied", w: "Waiting · hours" } as const;

/** `seq` is the status cycle the hero board animates through for that row. */
const RUNS: Run[] = [
  { n: "01", name: "Priya Raman", co: "Head of Sales · Ledgerline", ch: "li", step: "LinkedIn invite", st: "r", seq: "s,a,r" },
  { n: "02", name: "Tom Okafor", co: "Founder · Northbeam Labs", ch: "li", step: "LinkedIn message", st: "a", seq: "q,s,a" },
  { n: "03", name: "Elena Marsh", co: "VP Growth · Quillstack", ch: "em", step: "Email · follow-up", st: "s", seq: "w,q,s" },
  { n: "04", name: "Daniel Cho", co: "COO · Brightfold", ch: "ca", step: "Call task", st: "q", seq: "w,q" },
  { n: "05", name: "Sara Lindqvist", co: "CRO · Tessellate", ch: "li", step: "LinkedIn invite", st: "w", seq: "q,w" },
];

const BARS = [22, 30, 26, 38, 34, 46, 41, 52, 48, 60, 57, 68, 64, 74];

export function ChannelTile({ ch }: { ch: "li" | "em" | "ca" }) {
  return (
    <span className={`lp-ch ${ch}`} aria-hidden="true">
      {ch === "li" ? "in" : ch === "em" ? <Mail size={11} strokeWidth={2.4} /> : <Phone size={10} strokeWidth={2.4} />}
    </span>
  );
}

export function HeroBoard() {
  return (
    <div className="lp-board" data-board>
      <div className="lp-board-top">
        <span className="lp-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="lp-board-title">Growth plan / Fintech CFOs · Series A</span>
        <span className="lp-tag is-demo" style={{ marginLeft: "auto" }}>Sample · demo data</span>
      </div>
      <div className="lp-board-grid">
        <div className="lp-runs" role="table" aria-label="Sample strategy run, demo data">
          <div className="lp-runs-head" role="row">
            <span role="columnheader">#</span>
            <span role="columnheader">Person · persona</span>
            <span role="columnheader">Current step</span>
            <span role="columnheader">Status</span>
          </div>
          {RUNS.map((r) => (
            <div className="lp-run" role="row" key={r.n}>
              <span className="n" role="cell">{r.n}</span>
              <span className="who" role="cell">
                <b>{r.name}</b>
                <span>{r.co}</span>
              </span>
              <span className="step" role="cell">
                <ChannelTile ch={r.ch} />
                {r.step}
              </span>
              <span role="cell">
                <span className={`lp-st ${r.st}`} data-status data-seq={r.seq} data-final={r.st}>
                  {ST[r.st]}
                </span>
              </span>
            </div>
          ))}
        </div>
        <div className="lp-side">
          <div className="lp-tile">
            <div className="lp-tile-h">
              <span>Touches / day</span>
              <span>14 days</span>
            </div>
            <div className="lp-bars" data-bars aria-hidden="true">
              {BARS.map((h, i) => (
                <i key={i} className={i === BARS.length - 1 ? "now" : i > 8 ? "on" : ""} style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
          <div className="lp-tile lp-next">
            <div>
              <div className="lp-tile-h">Next send</div>
              <div className="lp-big" style={{ marginTop: 10 }}>09:30</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="lp-tile-h" style={{ justifyContent: "flex-end" }}>Today&rsquo;s cap</div>
              <div className="lp-big" style={{ marginTop: 10 }}>
                <span data-count="12">12</span>
                <span className="lp-muted" style={{ fontSize: 16 }}>/20</span>
              </div>
            </div>
          </div>
          <div className="lp-tile" style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12.5, color: "var(--ink-2)" }}>
            <Clock size={15} aria-hidden="true" />
            Outside Mon–Fri 09:30–17:30, touches wait for the next opening.
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Strategy engine (Plan) ----------
   Not a template: four kinds of input feed the agent, and it writes a plan for one person,
   with the reason for each step. The agent is in development, so the screen says so. */

type Input = { n: string; t: string; chips: string[]; dev?: boolean };
const INPUTS: Input[] = [
  { n: "01", t: "Your brief", chips: ["Positioning", "ICP · fintech", "Goal · Q3 pipeline"] },
  { n: "02", t: "Persona", chips: ["CFO, scaling", "Owns the close", "Buys on risk"] },
  { n: "03", t: "Live signals", chips: ["Hiring in finance", "4 months in seat", "Writes on audit"] },
  { n: "04", t: "Patterns", chips: ["Short notes win", "Day-4 email works"], dev: true },
];
const COL_W = 146;
const colX = (i: number) => 12 + i * 157;
const colMid = (i: number) => colX(i) + COL_W / 2;
const IN_WIRES = INPUTS.map((_, i) => `M${colMid(i)} 142 C${colMid(i)} 182, 320 168, 320 204`);

type Out = { ch: "li" | "em" | "ca" | "if"; when: string; what: string; why: string };
const OUTS: Out[] = [
  { ch: "li", when: "Day 0", what: "LinkedIn invite", why: "Note on her hiring push" },
  { ch: "if", when: "If accepted", what: "LinkedIn message", why: "“The close breaks first”" },
  { ch: "em", when: "Day 4", what: "Email", why: "Audit-readiness angle" },
  { ch: "ca", when: "Day 9", what: "Call task", why: "Only if she engaged twice" },
];

export function StrategyEngine() {
  return (
    <div className="lp-canvas" data-canvas>
      <div data-canvas-in style={{ position: "absolute", left: "50%", top: 0, width: 640, height: 460, transformOrigin: "50% 0", transform: "translateX(-50%) scale(var(--s, 1))" }}>
        <svg className="wires" viewBox="0 0 640 460" aria-hidden="true">
          {IN_WIRES.map((d, i) => (
            <path key={i} d={d} className={i === 2 ? "y" : ""} pathLength={1} data-wire />
          ))}
          <path d="M320 262 L320 300" className="y" pathLength={1} data-wire />
          <path d={`${IN_WIRES[2]} M320 262 L320 300`} fill="none" stroke="none" data-route />
        </svg>
        {INPUTS.map((c, i) => (
          <div key={c.t} className="lp-eng-in" style={{ left: colX(i), width: COL_W }} data-node>
            <div className="h">
              <span>{c.n}</span>
              {c.t}
              {c.dev ? <i className="dot" title="In development" /> : null}
            </div>
            {c.chips.map((x) => (
              <span key={x} className="chip">{x}</span>
            ))}
          </div>
        ))}
        <div className="lp-eng-core" data-node>
          <span className="glyph" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z" fill="currentColor" /></svg>
          </span>
          <div>
            <b>Flightpath agent</b>
            <span>Reasoning · 4 inputs</span>
          </div>
        </div>
        <div className="lp-eng-out">
          <div className="h">
            <span>Strategy for Maya Reyes · CFO</span>
            <span className="lime">Written for her, not a template</span>
          </div>
          <div className="row">
            {OUTS.map((o, i) => (
              <div key={o.what + i} className="step" data-node>
                <div className="t">
                  {o.ch === "if" ? <span className="lp-ch if" aria-hidden="true">?</span> : <ChannelTile ch={o.ch} />}
                  <span>{o.what}</span>
                </div>
                <span className="when">{o.when}</span>
                <span className="why">
                  <em>because</em> {o.why}
                </span>
              </div>
            ))}
          </div>
        </div>
        <span className="lp-packet" data-packet aria-hidden="true" />
      </div>
    </div>
  );
}

/* ---------- Inbox (Run) ---------- */

export function InboxScreen() {
  return (
    <div className="lp-inbox">
      <div className="lp-threads" aria-hidden="true">
        {[
          ["PR", "Priya Raman", "Happy to take a look — Thursday?", true],
          ["TO", "Tom Okafor", "Accepted your invitation"],
          ["EM", "Elena Marsh", "Out of office until Monday"],
          ["DC", "Daniel Cho", "Call task · due today"],
          ["SL", "Sara Lindqvist", "Invite queued for 09:30"],
        ].map(([i, n, s, on]) => (
          <div className={`lp-thread${on ? " on" : ""}`} key={n as string}>
            <span className="lp-av">{i}</span>
            <div style={{ minWidth: 0 }}>
              <b>{n}</b>
              <span>{s}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="lp-convo">
        <div className="lp-msg out" data-msg>
          Hi Priya — saw Ledgerline just opened a second sales pod. Curious how you keep follow-up consistent across both?
          <small>LinkedIn · step 2 · sent 10:04</small>
        </div>
        <div className="lp-sys" data-msg>Reply detected · plan stops for Priya</div>
        <div className="lp-msg in" data-msg>
          Funny timing, that&rsquo;s exactly the mess we&rsquo;re in. Happy to take a look — Thursday?
          <small>LinkedIn · 11:52</small>
        </div>
        <div className="lp-reply" data-msg>
          <span className="lp-typing" data-type="Thursday works. 15:00 your time?">Thursday works. 15:00 your time?</span>
          <span className="send">Send</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Analytics (Learn) ---------- */

const LINE = [8, 12, 11, 17, 21, 19, 26, 31, 29, 36, 41, 39, 47, 52];
function linePath(vals: number[], w: number, h: number, pad = 14) {
  const max = 60;
  return vals
    .map((v, i) => {
      const x = pad + (i * (w - pad * 2)) / (vals.length - 1);
      const y = h - pad - (v / max) * (h - pad * 2);
      return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

export function AnalyticsScreen() {
  const d = linePath(LINE, 640, 220);
  return (
    <div className="lp-ana">
      <div className="lp-kpis">
        {[
          ["Reached", "312"],
          ["Accepted", "41%"],
          ["Replied", "18%"],
          ["Meetings", "9"],
        ].map(([k, v]) => (
          <div className="lp-kpi" key={k}>
            <span>{k}</span>
            <b data-num={v}>{v}</b>
          </div>
        ))}
      </div>
      <div className="lp-chart">
        <svg viewBox="0 0 640 220" preserveAspectRatio="none" aria-hidden="true">
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1="0" x2="640" y1={220 * f} y2={220 * f} stroke="rgb(255 255 255 / 0.06)" />
          ))}
          <path d={`${d} L626 206 L14 206 Z`} fill="rgb(214 255 61 / 0.08)" data-area />
          <path d={d} fill="none" stroke="#d6ff3d" strokeWidth="2" pathLength={1} data-line />
        </svg>
      </div>
      <div className="lp-funnel" aria-hidden="true">
        {[
          ["Reached", 1],
          ["Engaged", 0.62],
          ["Replied", 0.31],
          ["Meeting", 0.12],
        ].map(([k, f]) => (
          <div key={k as string}>
            <i style={{ transform: `scaleX(${f})` }} data-fun={f} />
            {k}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ScreenTop({ label, href, dev }: { label: string; href?: boolean; dev?: boolean }) {
  return (
    <div className="lp-screen-top">
      <span>{label}</span>
      <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
        {dev ? <em className="lp-dev">In development</em> : null}
        <span className="lp-tag is-demo">Demo data</span>
        {href ? <ArrowUpRight size={13} aria-hidden="true" /> : null}
      </span>
    </div>
  );
}

