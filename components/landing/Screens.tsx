/**
 * Product screens drawn in HTML/SVG for the landing page. Every figure and name on them is the
 * demo world, and each screen says so with a "Demo data" / "Sample" tag (content rule: product
 * figures stay labelled as illustrative). Motion is attached by `Motion.tsx` through the
 * data-* hooks; without JS each screen renders in its finished state.
 */

import { ArrowUpRight, Check, Clock, Mail, Phone, Users } from "lucide-react";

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

/* ---------- Builder canvas (Build) ---------- */

type Node = { id: string; x: number; y: number; c: string; ic: React.ReactNode; t: string; s: string; cond?: boolean };
const NODES: Node[] = [
  { id: "aud", x: 320, y: 46, c: "#5b6472", ic: <Users size={10} />, t: "Audience", s: "Fintech CFOs · 48 people" },
  { id: "inv", x: 320, y: 140, c: "#0a66c2", ic: "in", t: "LinkedIn invite", s: "Note · 186 / 200 chars" },
  { id: "if", x: 320, y: 236, c: "#d6ff3d", ic: "?", t: "If accepted", s: "within 5 days", cond: true },
  { id: "msg", x: 160, y: 330, c: "#0a66c2", ic: "in", t: "LinkedIn message", s: "Wait 1 day · {first_name}" },
  { id: "em", x: 480, y: 330, c: "#b4441f", ic: <Mail size={10} />, t: "Email", s: "From your mailbox" },
  { id: "call", x: 160, y: 412, c: "#3d4a5c", ic: <Phone size={10} />, t: "Call task", s: "To-do for the owner" },
  { id: "exit", x: 480, y: 412, c: "#5b6472", ic: <Check size={10} />, t: "Exit", s: "Leaves the plan" },
];
const WIRES: { d: string; yes?: boolean }[] = [
  { d: "M320 74 L320 112" },
  { d: "M320 168 L320 210" },
  { d: "M320 262 C320 296 160 280 160 302", yes: true },
  { d: "M320 262 C320 296 480 280 480 302" },
  { d: "M160 358 L160 384", yes: true },
  { d: "M480 358 L480 384" },
];

export function BuilderCanvas() {
  return (
    <div className="lp-canvas" data-canvas>
      <div data-canvas-in style={{ position: "absolute", left: "50%", top: 0, width: 640, height: 460, transformOrigin: "50% 0", transform: "translateX(-50%) scale(var(--s, 1))" }}>
        <svg className="wires" viewBox="0 0 640 460" aria-hidden="true">
          {WIRES.map((w, i) => (
            <path key={i} d={w.d} className={w.yes ? "y" : ""} pathLength={1} data-wire />
          ))}
          <path id="lp-route" d="M320 74 L320 112 M320 168 L320 210 M320 262 C320 296 160 280 160 302 M160 358 L160 384" fill="none" stroke="none" data-route />
        </svg>
        {NODES.map((n) => (
          <div key={n.id} className={`lp-node${n.cond ? " is-cond" : ""}`} style={{ left: n.x, top: n.y, ["--c" as string]: n.c }} data-node>
            <div className="band" />
            <div className="b">
              <div className="t">
                <span className="ic" style={n.cond ? { color: "#182000" } : undefined}>{n.ic}</span>
                {n.t}
              </div>
              <div className="s">{n.s}</div>
            </div>
          </div>
        ))}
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

export function ScreenTop({ label, href }: { label: string; href?: boolean }) {
  return (
    <div className="lp-screen-top">
      <span>{label}</span>
      <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <span className="lp-tag is-demo">Demo data</span>
        {href ? <ArrowUpRight size={13} aria-hidden="true" /> : null}
      </span>
    </div>
  );
}

