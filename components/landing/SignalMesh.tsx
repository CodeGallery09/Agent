"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Ban,
  Brain,
  Briefcase,
  CalendarDays,
  Check,
  Clock3,
  FileSpreadsheet,
  Layers,
  MailOpen,
  MessageSquareReply,
  MousePointerClick,
  PenLine,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserRound,
  Webhook,
} from "lucide-react";

/**
 * Signal infrastructure: every source Flightpath captures, merged into one engine.
 * Each tile states what is true today — Live, In development or Planned — so the diagram never
 * lists an integration the product cannot honour (CLAUDE.md content rules). No third-party logos:
 * tiles are monograms or icons. The wires are drawn in pixels from the real DOM positions, so
 * they line up at every desktop width; below 1024px the columns wrap and the wires are hidden.
 */

type State = "live" | "dev" | "plan";
type Tile = { name: string; state: State; ic: React.ReactNode };
type Column = { n: string; title: string; tiles: Tile[] };

const mono = (t: string, c: string) => (
  <span className="mono" style={{ background: c }}>
    {t}
  </span>
);

const COLUMNS: Column[] = [
  {
    n: "01",
    title: "Audiences",
    tiles: [
      { name: "CSV & Excel", state: "live", ic: <FileSpreadsheet size={14} /> },
      { name: "Segments", state: "live", ic: <Layers size={14} /> },
      { name: "ICP builder", state: "dev", ic: <Sparkles size={14} /> },
    ],
  },
  {
    n: "02",
    title: "Profile intelligence",
    tiles: [
      { name: "LinkedIn profiles", state: "live", ic: mono("in", "#0a66c2") },
      { name: "Role & tenure", state: "live", ic: <Briefcase size={14} /> },
      { name: "Hiring signals", state: "live", ic: <UserRound size={14} /> },
    ],
  },
  {
    n: "03",
    title: "Engagement signals",
    tiles: [
      { name: "Invite accepted", state: "live", ic: <UserCheck size={14} /> },
      { name: "Replies", state: "live", ic: <MessageSquareReply size={14} /> },
      { name: "Opens", state: "live", ic: <MailOpen size={14} /> },
      { name: "Clicks", state: "live", ic: <MousePointerClick size={14} /> },
    ],
  },
  {
    n: "04",
    title: "AI + reasoning",
    tiles: [
      { name: "Strategy agent", state: "dev", ic: <Brain size={14} /> },
      { name: "Message drafting", state: "dev", ic: <PenLine size={14} /> },
      { name: "Pattern learning", state: "dev", ic: <Sparkles size={14} /> },
    ],
  },
  {
    n: "05",
    title: "Channels",
    tiles: [
      { name: "LinkedIn", state: "live", ic: mono("in", "#0a66c2") },
      { name: "Gmail & Workspace", state: "live", ic: mono("G", "#b4441f") },
      { name: "Outlook & 365", state: "live", ic: mono("O", "#1f5a8a") },
      { name: "WhatsApp", state: "plan", ic: mono("W", "#2a6b4f") },
    ],
  },
  {
    n: "06",
    title: "Trust + delivery",
    tiles: [
      { name: "SPF · DKIM · DMARC", state: "live", ic: <ShieldCheck size={14} /> },
      { name: "Bounce detection", state: "live", ic: <Ban size={14} /> },
      { name: "Hours & warm-up", state: "live", ic: <Clock3 size={14} /> },
    ],
  },
  {
    n: "07",
    title: "CRM + automation",
    tiles: [
      { name: "HubSpot", state: "plan", ic: mono("H", "#8a4a1f") },
      { name: "Salesforce", state: "plan", ic: mono("S", "#1f5a8a") },
      { name: "Calendar", state: "plan", ic: <CalendarDays size={14} /> },
      { name: "Webhooks", state: "plan", ic: <Webhook size={14} /> },
    ],
  },
];

const OUTPUT = ["Right audiences", "Right personas", "Personalised touches", "Pipeline you can see"];

type Wire = { d: string; live: boolean };

export function SignalMesh() {
  const root = useRef<HTMLDivElement>(null);
  const [wires, setWires] = useState<Wire[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    setAnimate(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const desktop = window.matchMedia("(min-width: 1024px)");

    const draw = () => {
      if (!desktop.matches) {
        setWires([]);
        return;
      }
      // Layout boxes, not getBoundingClientRect: the scroll reveal translates the columns while
      // they animate in, and wires measured mid-animation would miss their sockets.
      const rel = (n: HTMLElement) => {
        let x = 0;
        let y = 0;
        let cur: HTMLElement | null = n;
        while (cur && cur !== el) {
          x += cur.offsetLeft;
          y += cur.offsetTop;
          cur = cur.offsetParent as HTMLElement | null;
        }
        return { left: x, top: y, width: n.offsetWidth, height: n.offsetHeight, bottom: y + n.offsetHeight };
      };
      const at = (q: string) => rel(el.querySelector<HTMLElement>(q)!);
      const cols = Array.from(el.querySelectorAll<HTMLElement>("[data-col]")).map((c) => ({ ...rel(c), live: c.dataset.live === "1" }));
      const chip = at("[data-chip]");
      const out = at("[data-out]");
      const pill = at("[data-pill]");
      const cx = chip.left + chip.width / 2;
      const chipTop = chip.top;
      const colBottom = Math.max(...cols.map((c) => c.bottom));
      const bus = colBottom + (chipTop - colBottom) * 0.3;
      const r = 14;
      const next: Wire[] = cols.map((c) => {
        const x = c.left + c.width / 2;
        const y0 = c.bottom;
        const live = c.live;
        if (Math.abs(x - cx) < 2) return { d: `M${x} ${y0} L${cx} ${chipTop}`, live };
        const s = x < cx ? 1 : -1;
        return {
          d: `M${x} ${y0} L${x} ${bus - r} Q${x} ${bus} ${x + s * r} ${bus} L${cx - s * r} ${bus} Q${cx} ${bus} ${cx} ${bus + r} L${cx} ${chipTop}`,
          live,
        };
      });
      next.push({ d: `M${cx} ${chip.bottom} L${cx} ${out.top}`, live: true });
      next.push({ d: `M${cx} ${out.bottom} L${cx} ${pill.top}`, live: true });
      setSize({ w: el.offsetWidth, h: el.offsetHeight });
      setWires(next);
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    desktop.addEventListener("change", draw);
    document.fonts?.ready.then(draw);
    return () => {
      ro.disconnect();
      desktop.removeEventListener("change", draw);
    };
  }, []);

  return (
    <div className="lp-mesh lp-grain" ref={root} data-mesh>
      {wires.length ? (
        <svg className="lp-mesh-wires" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
          {wires.map((w, i) => (
            <path key={i} id={`lp-wire-${i}`} d={w.d} className={w.live ? "live" : ""} />
          ))}
          {animate
            ? wires.map((w, i) =>
                w.live ? (
                  <circle key={`p${i}`} r="2.6" className="lp-mesh-pkt">
                    <animateMotion dur={`${2.6 + (i % 3) * 0.5}s`} begin={`${(i * 0.37) % 2}s`} repeatCount="indefinite">
                      <mpath href={`#lp-wire-${i}`} />
                    </animateMotion>
                  </circle>
                ) : null,
              )
            : null}
        </svg>
      ) : null}

      <div className="lp-mesh-top">
        <span className="lp-mesh-title">
          <i aria-hidden="true" /> Signal infrastructure
        </span>
        <span className="lp-mesh-legend">
          <span><i className="live" aria-hidden="true" /> Live</span>
          <span><i className="dev" aria-hidden="true" /> In development</span>
          <span><i className="plan" aria-hidden="true" /> Planned</span>
        </span>
      </div>

      <div className="lp-mesh-cols" data-stagger>
        {COLUMNS.map((c) => (
          <div key={c.n} className="lp-mesh-col" data-col data-live={c.tiles.some((t) => t.state === "live") ? "1" : "0"}>
            <span className="n">{c.n}</span>
            <span className="t">{c.title}</span>
            <ul>
              {c.tiles.map((t) => (
                <li key={t.name} className={`is-${t.state}`}>
                  <span className="ic" aria-hidden="true">{t.ic}</span>
                  <span className="nm">{t.name}</span>
                  <span className="sr-only">
                    {t.state === "live" ? " (live)" : t.state === "dev" ? " (in development)" : " (planned)"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="lp-mesh-core">
        <div className="lp-chip" data-chip>
          <span className="ring r1" aria-hidden="true" />
          <span className="ring r2" aria-hidden="true" />
          <div className="die">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 1.5l2.9 7.6L22.5 12l-7.6 2.9L12 22.5l-2.9-7.6L1.5 12l7.6-2.9z" fill="currentColor" />
            </svg>
            <b>Flightpath</b>
            <span>Engine</span>
          </div>
        </div>
        <a href="#engine" className="lp-mesh-cta">
          See the engine in action <ArrowRight size={13} aria-hidden="true" />
        </a>
      </div>

      <div className="lp-mesh-out" data-out>
        <span className="lbl">
          <i aria-hidden="true" /> Pipeline output
        </span>
        {OUTPUT.map((o) => (
          <span key={o} className="it">
            <span className="ck" aria-hidden="true">
              <Check size={13} strokeWidth={3} />
            </span>
            {o}
          </span>
        ))}
      </div>

      <div className="lp-mesh-pill" data-pill>
        <BadgeCheck size={14} aria-hidden="true" /> Live analytics <span>by channel, step and day</span>
      </div>
    </div>
  );
}
