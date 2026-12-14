"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The whole product in one small loop: someone types a goal, and five agent steps run in turn —
 * strategy, outreach, personalisation per persona, scheduling, and learning a pattern that
 * becomes a new variant per persona and per touchpoint. Time-driven (not scroll-driven), it plays
 * while on screen and loops. Server HTML and reduced motion show the finished state.
 *
 * Demo data, labelled. Steps whose agent is not built (see `story.ts`) carry ◌ = in development.
 */

const GOAL = "Book 20 intro calls with CFOs at Series A fintechs this quarter.";

type Step = { n: string; label: string; doing: string; dev: boolean };
const STEPS: Step[] = [
  { n: "01", label: "Strategy", doing: "Building the strategy", dev: true },
  { n: "02", label: "Outreach", doing: "Configuring outreach", dev: false },
  { n: "03", label: "Personalised", doing: "Writing for each persona", dev: true },
  { n: "04", label: "Scheduled", doing: "Scheduling 48 people", dev: false },
  { n: "05", label: "Learning", doing: "Turning replies into variants", dev: true },
];

const TOUCHES = [
  { sh: 0, t: "Invite" },
  { sh: 3, t: "Message", w: "if accepted" },
  { sh: 1, t: "Email", w: "day 4" },
  { sh: 2, t: "Call task", w: "if engaged" },
];
const PERSONAS = [
  { p: "CFO", q: "The close breaks first." },
  { p: "Controller", q: "Approvals, out of email." },
  { p: "Founder", q: "Two lines. One ask." },
];
/** Persona × touchpoint cells that get a new variant once replies come in. */
const V2 = new Set(["0-1", "1-0", "1-2", "2-2", "2-3"]);

const TYPE_MS = 34;
const STEP_MS = 1700;
const HOLD_MS = 4200;
const DONE = 8; // phases: 0 idle · 1 typing · 2 sent · 3..7 steps · 8 running

export function AgentFlow() {
  const root = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState(DONE);
  const [typed, setTyped] = useState(GOAL.length);
  const [still, setStill] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setStill(false);
    setPhase(0);
    setTyped(0);
    let timers: number[] = [];
    let running = false;
    const at = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
    const clear = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const play = () => {
      clear();
      setPhase(1);
      setTyped(0);
      let t = 500;
      for (let i = 1; i <= GOAL.length; i++) at((t += TYPE_MS), () => setTyped(i));
      at((t += 450), () => setPhase(2));
      for (let s = 0; s < STEPS.length; s++) at((t += s === 0 ? 600 : STEP_MS), () => setPhase(3 + s));
      at((t += STEP_MS), () => setPhase(DONE));
      at((t += HOLD_MS), () => running && play());
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !running) {
          running = true;
          play();
        } else if (!e.isIntersecting && running) {
          running = false;
          clear();
        }
      },
      { threshold: 0.35 },
    );
    if (root.current) io.observe(root.current);
    return () => {
      io.disconnect();
      clear();
    };
  }, []);

  const state = (i: number) => (phase >= DONE || phase > 3 + i ? "done" : phase === 3 + i ? "now" : "todo");
  const doneCount = phase >= DONE ? STEPS.length : Math.max(0, phase - 3);
  const status =
    phase <= 1 ? "Waiting for your goal" : phase === 2 ? "Reading your goal" : phase < DONE ? STEPS[phase - 3].doing : "Running · learning from every reply";
  const current = phase >= DONE ? STEPS.length - 1 : Math.max(0, phase - 3);

  return (
    <div ref={root} className={`lp-flow${still ? " still" : ""}`} data-phase={phase} aria-label="How Flightpath works, as a short demo">
      <div className="lp-fl-prompt">
        <span className="who" aria-hidden="true">
          You
        </span>
        <p className="goal">
          <span className="sr">Your goal: </span>
          {GOAL.slice(0, typed)}
          {phase <= 1 ? <i className="caret" aria-hidden="true" /> : null}
        </p>
        <span className={`send${phase === 2 ? " hit" : ""}`} aria-hidden="true">
          →
        </span>
      </div>

      <div className="lp-fl-status">
        <span className={`dot${phase >= 2 && phase < DONE ? " busy" : phase >= DONE ? " live" : ""}`} aria-hidden="true" />
        <span aria-live="polite">{status}</span>
        <span className="count">{doneCount}/5</span>
        <span className="demo">Demo · ◌ in development</span>
      </div>

      <ol className="lp-fl-dots" aria-hidden="true">
        {STEPS.map((s, i) => (
          <li key={s.n} data-state={state(i)} />
        ))}
      </ol>

      <div className="lp-fl-steps" style={{ ["--p" as string]: doneCount / STEPS.length }}>
        <i className="rail" aria-hidden="true">
          <b />
        </i>
        {STEPS.map((s, i) => (
          <section key={s.n} className="lp-fl-step" data-state={state(i)} data-current={i === current ? "" : undefined}>
            <header>
              <span className="no">{s.n}</span>
              <b>
                {s.label}
                {s.dev ? <em title="In development"> ◌</em> : null}
              </b>
              <span className="mark" aria-hidden="true" />
            </header>
            <div className="vis">{VISUALS[i]}</div>
          </section>
        ))}
      </div>
    </div>
  );
}

const VISUALS = [
  // 01 · strategy
  <dl className="v-strat" key="s">
    {[
      ["Who", "Series A CFOs"],
      ["Angle", "Close faster"],
      ["Path", "LinkedIn → Email"],
    ].map(([k, v], i) => (
      <div key={k} style={{ ["--i" as string]: i }}>
        <dt>{k}</dt>
        <dd>{v}</dd>
      </div>
    ))}
  </dl>,
  // 02 · outreach
  <ol className="v-out" key="o">
    {TOUCHES.map((t, i) => (
      <li key={t.t} style={{ ["--i" as string]: i }}>
        <span className={`lp-sh lp-sh-${t.sh}`} aria-hidden="true" />
        <b>{t.t}</b>
        {t.w ? <em>{t.w}</em> : null}
      </li>
    ))}
  </ol>,
  // 03 · personalised
  <ul className="v-pers" key="p">
    {PERSONAS.map((p, i) => (
      <li key={p.p} style={{ ["--i" as string]: i }}>
        <em>{p.p}</em>
        <q>{p.q}</q>
      </li>
    ))}
  </ul>,
  // 04 · scheduled
  <div className="v-sched" key="c">
    <p className="big">
      48 <span>people</span>
    </p>
    <div className="cal" aria-hidden="true">
      {["M", "T", "W", "T", "F"].map((d, i) => (
        <span key={i} className="col">
          <em>{d}</em>
          {[0, 1, 2].map((r) => (
            <i key={r} style={{ ["--i" as string]: i * 3 + r }} />
          ))}
        </span>
      ))}
    </div>
    <p className="next">Next send 09:30</p>
  </div>,
  // 05 · learning: a variant per persona, per touchpoint
  <div className="v-learn" key="l">
    <div className="grid" aria-hidden="true">
      <span />
      {TOUCHES.map((t) => (
        <span key={t.t} className="th">
          <span className={`lp-sh lp-sh-${t.sh}`} />
        </span>
      ))}
      {PERSONAS.map((p, r) => [
        <span key={p.p} className="rh">
          {p.p}
        </span>,
        ...TOUCHES.map((_, c) => (
          <span key={`${r}-${c}`} className={`cell${V2.has(`${r}-${c}`) ? " v2" : ""}`} style={{ ["--i" as string]: r * 4 + c }}>
            <span className="a">v1</span>
            <span className="b">v2</span>
          </span>
        )),
      ])}
    </div>
    <p className="cap">New variant per persona, per touch</p>
  </div>,
];
