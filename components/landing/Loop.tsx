"use client";

import { useEffect, useRef } from "react";
import { DEMO_HREF } from "@/lib/site";
import { AGENTS, CATS } from "./story";

/**
 * "The loop": one continuous, scroll-driven canvas story — Brief → Plan → Execute → Improve.
 * The section is tall; the stage is sticky; progress p (0→1) is read from the section's position
 * and eased toward its target each frame, so the drawing glides rather than jumps. Everything is
 * drawn on one 2D canvas (DPR ≤ 2); titles, legend, nav pill and the hover card are DOM overlays.
 *
 * Honesty (CLAUDE.md content rules): people and outcomes on the canvas are demo data and the hover
 * card says so; agents that are not built carry "In development"; the Improve curve has no
 * numbers and is labelled Illustrative.
 */

type Pt = [number, number];
type Line = { pts: Pt[]; a: number };
type Group = { label: string; lx: number; ly: number; dots: { x: number; y: number; a: number }[] };
type Agent = (typeof AGENTS)[number] & { x: number; y: number; di: number; fire: number; typed: number };
type Part = {
  c: number; d: number; o: number; star: Pt; cl: Pt; row: Pt; ln: Pt; s: number; tw: number; ts: number;
  bright: boolean; name: string; out: string; x: number; y: number; a: number;
};

const NAMES = ["Priya S. · Ledgerline", "Omar K. · Northbeam", "Wei Ling T. · Kestrel", "Daniel R. · Halcyon", "Aisha M. · Corvid", "Rahul V. · Lumen", "Sofia L. · Brightwater", "Kenji M. · Orbit", "Fatima Z. · Meridian", "Arjun P. · Tessera"];
const OUT = [
  ["Invite accepted", "Replied to the note", "Viewed profile", "Message sent · 10:04"],
  ["Opened twice", "Clicked the link", "Sent · from your mailbox", "Opened · no reply yet"],
  ["Call task created", "Call due today", "Engaged twice → call", "Task completed"],
  ["Asked for more detail", "“Not now — next quarter”", "Wants a short call", "Looped in a colleague"],
  ["Call booked · Thu 15:00", "Demo scheduled", "Moved to Monday", "Booked · Fri 11:30"],
];
// which agent "fires" each touch category: LinkedIn, Email ← Writer · Call tasks ← Scheduler · Replies, Meetings ← Inbox
const ORIGIN = [2, 2, 3, 4, 4];
const PAL = {
  ink: "244,239,230",
  cats: ["110,165,240", "239,178,60", "80,205,155", "150,140,255", "242,118,85"],
  warm: "242,128,80",
  cool: "120,150,255",
  neon: "214,255,61",
  amber: "255,181,71",
};
const SANS = '"Schibsted Grotesk Variable", system-ui, sans-serif';
const MONO = '"Martian Mono Variable", ui-monospace, monospace';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const eOut = (t: number) => 1 - Math.pow(1 - t, 3);
const eio = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rgba = (c: string, a: number) => `rgba(${c},${a})`;

/** Stage text timings: [fade in from, to, fade out from, to] in loop progress. */
const TXT = [[0.04, 0.08, 0.16, 0.19], [0.27, 0.3, 0.41, 0.44], [0.48, 0.52, 0.57, 0.6], [0.84, 0.87, 0.93, 0.95]];
const STAGES = [
  { h: "Brief.", p: "Your positioning, audiences and live signals, in one place.", chips: ["Positioning · ICP · goals", "Profiles read automatically"], left: true },
  { h: "Plan.", p: "The engine decides the next best move for every person, and you approve it before launch.", chips: ["One plan per person", "Every step has a reason"], left: true },
  { h: "Execute.", p: "Every decision becomes a touch, across LinkedIn and email, inside your limits.", chips: ["LinkedIn · Email · Call tasks", "Hours, caps and warm-up enforced"], left: false },
  { h: "Improve.", p: "Every reply is measured. The next plan starts from what worked.", chips: ["Results by channel and step", "Pattern learning · in development"], left: false },
];
const GO = [0.11, 0.36, 0.62, 0.91];

export function Loop() {
  const loopRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const loop = loopRef.current!;
    const stage = loop.querySelector<HTMLElement>("[data-stage]")!;
    const cv = loop.querySelector<HTMLCanvasElement>("canvas")!;
    const c2d = cv.getContext("2d");
    if (!c2d) return;
    const ctx: CanvasRenderingContext2D = c2d;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const texts = Array.from(loop.querySelectorAll<HTMLElement>("[data-t]"));
    const key = loop.querySelector<HTMLElement>("[data-key]")!;
    const resolution = loop.querySelector<HTMLElement>("[data-resolution]")!;
    const prog = loop.querySelector<HTMLElement>("[data-prog]")!;
    const navBtns = Array.from(loop.querySelectorAll<HTMLButtonElement>("[data-go]"));
    const pillbg = loop.querySelector<HTMLElement>("[data-pillbg]")!;
    const dl = loop.querySelector<HTMLElement>("[data-dl]")!;
    const dlName = dl.querySelector<HTMLElement>("[data-dl-name]")!;
    const dlKind = dl.querySelector<HTMLElement>("[data-dl-kind]")!;
    const dlSw = dl.querySelector<HTMLElement>("[data-dl-sw]")!;
    const dlOut = dl.querySelector<HTMLElement>("[data-dl-out]")!;

    // seeded random so layouts are stable across resizes
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const gauss = () => {
      let u = 0;
      let v = 0;
      while (!u) u = rand();
      while (!v) v = rand();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    };

    let W = 0, H = 0, mobile = false;
    let groups: Group[] = [], lines: Line[] = [], parts: Part[] = [], agents: Agent[] = [], spokes: Pt[][] = [];
    let agentB = { x: 0, y: 0 }, hub = { x: 0, y: 0 };
    let rowsY: number[] = [], rowX0 = 0, rowX1 = 0, lineY = 0, lineX0 = 0, lineX1 = 0, markX = 0, tipX = 0, tipY = 0;

    const cubicPts = (x0: number, y0: number, c1x: number, c1y: number, c2x: number, c2y: number, x1: number, y1: number, n: number) => {
      const out: Pt[] = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, u = 1 - t;
        out.push([u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x1, u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y1]);
      }
      return out;
    };

    function layout() {
      W = stage.clientWidth;
      H = stage.clientHeight;
      mobile = W < 760;
      const DPR = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * DPR);
      cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      seed = 7;
      agentB = mobile ? { x: W * 0.84, y: H * 0.68 } : { x: W * 0.8, y: H * 0.69 };

      // Strands: one curve family for every group, so all bundles read as one funnel.
      groups = [];
      lines = [];
      const sm = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
      const CX = mobile ? [0.07, 0.15, 0.23] : [0.06, 0.1, 0.14];
      const CA = [1, 0.5, 0.24];
      const GS = mobile
        ? [{ label: "Your brief", cy: 0.5, h: 0.085, n: [10, 7, 5] }, { label: "Audiences", cy: 0.68, h: 0.04, n: [6, 4, 3] }, { label: "Live signals", cy: 0.86, h: 0.085, n: [10, 7, 5] }]
        : [{ label: "Your brief", cy: 0.52, h: 0.1, n: [12, 9, 6] }, { label: "Audiences", cy: 0.69, h: 0.05, n: [8, 5, 3] }, { label: "Live signals", cy: 0.86, h: 0.1, n: [12, 9, 6] }];
      const X0 = CX[0] * W, AX = agentB.x, XB = W * (mobile ? 0.44 : 0.36);
      GS.forEach((G) => {
        const gy = G.cy * H;
        const dots: Group["dots"] = [];
        G.n.forEach((n, ci) => {
          const hh = G.h * H * (1 - ci * 0.22);
          for (let k = 0; k < n; k++) dots.push({ x: CX[ci] * W, y: gy - hh / 2 + (n > 1 ? k / (n - 1) : 0.5) * hh - ci * H * 0.012, a: CA[ci] });
        });
        const sorted = [...dots].sort((p, q) => p.y - q.y), N = sorted.length;
        sorted.forEach((d, r) => {
          const ribbon = (r - (N - 1) / 2) * (mobile ? 0.9 : 1.25);
          const pts: Pt[] = [], steps = 72;
          for (let i = 0; i <= steps; i++) {
            const x = d.x + (AX - d.x) * (i / steps);
            const u = clamp((x - X0) / (AX - X0)), ub = clamp((x - d.x) / (XB - d.x));
            const B = sm(ub), S = sm(clamp((u - 0.18) / 0.82));
            const strand = (d.y - gy - ribbon) * (1 - B) + ribbon * (1 - S);
            pts.push([x, agentB.y + (gy - agentB.y) * (1 - S) + strand]);
          }
          lines.push({ pts, a: 0.05 + 0.17 * d.a });
        });
        groups.push({ label: G.label, lx: CX[0] * W, ly: gy - (G.h * H) / 2 - H * 0.045, dots });
      });

      // Engine hub + agents
      hub = mobile ? { x: W * 0.14, y: H * 0.62 } : { x: W * 0.27, y: H * 0.61 };
      const AP = mobile ? [[0.36, 0.4], [0.42, 0.51], [0.44, 0.62], [0.42, 0.73], [0.36, 0.84]] : [[0.5, 0.37], [0.555, 0.49], [0.575, 0.61], [0.555, 0.73], [0.5, 0.85]];
      agents = AGENTS.map((a, i) => ({ ...a, x: AP[i][0] * W, y: AP[i][1] * H, di: -1, fire: -1e9, typed: 0 }));
      spokes = agents.map((a) => cubicPts(hub.x, hub.y, hub.x + (a.x - hub.x) * 0.55, hub.y, a.x - (a.x - hub.x) * 0.4, a.y, a.x, a.y, 44));

      // Touches (particles)
      const N = mobile ? 380 : 760;
      const weights = [0.26, 0.26, 0.14, 0.2, 0.14];
      const cc = mobile ? [[0.3, 0.3], [0.7, 0.34], [0.26, 0.72], [0.62, 0.7], [0.82, 0.52]] : [[0.33, 0.33], [0.66, 0.36], [0.22, 0.7], [0.46, 0.72], [0.84, 0.6]];
      rowsY = CATS.map((_, i) => H * ((mobile ? 0.3 : 0.32) + i * 0.085));
      rowX0 = W * (mobile ? 0.26 : 0.17);
      rowX1 = W * (mobile ? 0.94 : 0.92);
      lineY = H * (mobile ? 0.72 : 0.7);
      lineX0 = W * 0.06;
      lineX1 = W * 0.94;
      markX = W * (mobile ? 0.4 : 0.46);
      tipX = W * (mobile ? 0.9 : 0.86);
      tipY = H * (mobile ? 0.4 : 0.36);
      parts = [];
      weights.map((w) => Math.round(w * N)).forEach((cnt, c) => {
        const perCol = 3, cols = Math.ceil(cnt / perCol), dx = (rowX1 - rowX0) / cols;
        for (let k = 0; k < cnt; k++) {
          const col = Math.floor(k / perCol), sub = k % perCol;
          const rx = rowX0 + col * dx + (rand() - 0.5) * dx * 0.35;
          parts.push({
            c, d: rand(), o: ORIGIN[c],
            star: [W * (0.03 + 0.94 * rand()), H * (0.08 + 0.86 * rand())],
            cl: [W * cc[c][0] + gauss() * W * (mobile ? 0.1 : 0.075), H * cc[c][1] + gauss() * H * 0.07],
            row: [rx, rowsY[c] + (sub - 1) * (mobile ? 4 : 5)],
            ln: [lineX0 + ((rx - rowX0) / (rowX1 - rowX0)) * (lineX1 - lineX0), lineY],
            s: 0.9 + rand() * 1.6, tw: rand() * 6.28, ts: 0.6 + rand() * 1.8, bright: rand() < 0.16,
            name: NAMES[Math.floor(rand() * NAMES.length)], out: OUT[c][Math.floor(rand() * OUT[c].length)],
            x: 0, y: 0, a: 0,
          });
        }
      });
    }

    /* ---------- progress ---------- */
    let pRaw = 0, p = 0;
    const readP = () => {
      const r = loop.getBoundingClientRect();
      pRaw = -r.top / (r.height - window.innerHeight);
    };

    /* ---------- overlays ---------- */
    let navOn = -1;
    function overlays(q: number) {
      texts.forEach((el, i) => {
        const [a, b, c, d] = TXT[i];
        el.style.opacity = (ss(a, b, q) * (1 - ss(c, d, q))).toFixed(3);
        el.style.transform = `translateY(${(1 - ss(a, b, q)) * 14 - ss(c, d, q) * 14}px)`;
      });
      key.style.opacity = (ss(0.47, 0.51, q) * (1 - ss(0.8, 0.83, q))).toFixed(3);
      resolution.style.opacity = ss(0.945, 0.97, q).toFixed(3);
      resolution.style.transform = `translateY(${(1 - ss(0.945, 0.97, q)) * 12}px)`;
      prog.style.width = `${(clamp(q) * 100).toFixed(1)}%`;
      const n = q < 0.24 ? 0 : q < 0.47 ? 1 : q < 0.81 ? 2 : 3;
      if (n !== navOn) {
        navOn = n;
        navBtns.forEach((b, i) => {
          b.classList.toggle("on", i === n);
          b.setAttribute("aria-current", i === n ? "step" : "false");
        });
        pillbg.style.transform = `translateX(${navBtns[n].offsetLeft}px)`;
      }
    }
    const onNav = (e: Event) => {
      const b = e.currentTarget as HTMLElement;
      const r = loop.getBoundingClientRect(), top = r.top + window.scrollY;
      window.scrollTo({ top: top + Number(b.dataset.go) * (r.height - window.innerHeight), behavior: reduce ? "auto" : "smooth" });
    };
    navBtns.forEach((b) => b.addEventListener("click", onNav));

    /* ---------- hover ---------- */
    let mouse: { x: number; y: number } | null = null;
    let hovered: Part | null = null;
    const onMove = (e: MouseEvent) => {
      const r = stage.getBoundingClientRect();
      mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onLeave = () => (mouse = null);
    stage.addEventListener("mousemove", onMove);
    stage.addEventListener("mouseleave", onLeave);

    /* ---------- draw ---------- */
    const pulses: { li: number; t0: number; dur: number }[] = [];
    const packets: { i: number; t0: number; dur: number }[] = [];
    let lastSpawn = 0, lastPacket = 0, rr = 0;
    const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    };
    const fitText = (txt: string, maxW: number) => {
      if (ctx.measureText(txt).width <= maxW) return txt;
      let t = txt;
      while (t.length > 4 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
      return t + "…";
    };

    function draw(t: number) {
      const q = p, ink = PAL.ink;
      ctx.clearRect(0, 0, W, H);

      // ===== BRIEF: strands converge =====
      const grow = reduce ? 1 : eio(ss(-0.12, 0.03, pRaw));
      const retract = eio(ss(0.18, 0.24, q));
      const buildA = 1 - ss(0.2, 0.24, q);
      if (retract < 1 && grow > 0) {
        ctx.lineWidth = 1;
        ctx.globalCompositeOperation = "lighter";
        for (const L of lines) {
          const n = L.pts.length - 1, i0 = Math.floor(retract * n), i1 = Math.ceil(grow * n);
          if (i1 - i0 < 1) continue;
          ctx.strokeStyle = rgba(ink, L.a * 0.9);
          ctx.beginPath();
          ctx.moveTo(L.pts[i0][0], L.pts[i0][1]);
          for (let i = i0 + 1; i <= i1; i++) ctx.lineTo(L.pts[i][0], L.pts[i][1]);
          ctx.stroke();
        }
        if (!reduce && buildA > 0 && grow > 0.98) {
          if (t - lastSpawn > 140 && pulses.length < 16) {
            lastSpawn = t;
            pulses.push({ li: Math.floor(Math.random() * lines.length), t0: t, dur: 2200 + Math.random() * 1600 });
          }
          ctx.lineWidth = 1.4;
          for (let k = pulses.length - 1; k >= 0; k--) {
            const P = pulses[k], u = (t - P.t0) / P.dur;
            if (u >= 1) {
              pulses.splice(k, 1);
              continue;
            }
            const pts = lines[P.li].pts, n = pts.length - 1, h = Math.floor(eio(u) * n), tail = Math.max(Math.floor(retract * n), h - 9);
            if (h <= tail) continue;
            const g = ctx.createLinearGradient(pts[tail][0], pts[tail][1], pts[h][0], pts[h][1]);
            g.addColorStop(0, rgba(ink, 0));
            g.addColorStop(1, rgba(ink, 0.75 * buildA));
            ctx.strokeStyle = g;
            ctx.beginPath();
            ctx.moveTo(pts[tail][0], pts[tail][1]);
            for (let i = tail + 1; i <= h; i++) ctx.lineTo(pts[i][0], pts[i][1]);
            ctx.stroke();
          }
        }
        ctx.globalCompositeOperation = "source-over";
      }
      if (buildA > 0 && grow > 0) {
        const da = buildA * ss(0, 0.5, grow);
        ctx.font = `${mobile ? 12 : 14}px ${SANS}`;
        for (const G of groups) {
          ctx.fillStyle = rgba(ink, 0.78 * da);
          ctx.fillText(G.label, G.lx, G.ly);
          for (const d of G.dots) {
            ctx.fillStyle = rgba(ink, d.a * 0.95 * da);
            ctx.fillRect(d.x - 1.4, d.y - 1.4, 2.8, 2.8);
          }
        }
      }

      // ===== strategy point → engine hub =====
      const mv = eio(ss(0.2, 0.25, q));
      const ax = lerp(agentB.x, hub.x, mv), ay = lerp(agentB.y, hub.y, mv);
      const hubA = ss(-0.04, 0.04, pRaw) * (1 - ss(0.48, 0.53, q));
      const orchA = ss(0.235, 0.28, q) * (1 - ss(0.48, 0.53, q));

      // ===== PLAN: spokes, agents, live decisions =====
      if (orchA > 0) {
        ctx.globalCompositeOperation = "lighter";
        agents.forEach((A, i) => {
          const sp = spokes[i], n = sp.length - 1;
          const g = ss(0.235 + i * 0.008, 0.285 + i * 0.008, q), upto = Math.max(1, Math.round(g * n));
          const hot = reduce ? 0 : Math.max(0, 1 - (t - A.fire) / 1100);
          ctx.lineWidth = 1 + hot * 0.6;
          ctx.strokeStyle = rgba(hot > 0 ? PAL.cats[A.c] : ink, (0.22 + hot * 0.5) * orchA);
          ctx.beginPath();
          ctx.moveTo(sp[0][0], sp[0][1]);
          for (let k = 1; k <= upto; k++) ctx.lineTo(sp[k][0], sp[k][1]);
          ctx.stroke();
        });
        ctx.globalCompositeOperation = "source-over";

        const live = q > 0.29 && q < 0.47;
        if (live && !reduce && t - lastPacket > 650) {
          lastPacket = t;
          const i = Math.random() < 0.55 ? rr++ % agents.length : Math.floor(Math.random() * agents.length);
          packets.push({ i, t0: t, dur: 620 });
        }
        for (let k = packets.length - 1; k >= 0; k--) {
          const P = packets[k], u = (t - P.t0) / P.dur, A = agents[P.i];
          if (u >= 1) {
            A.fire = t;
            A.di = (A.di + 1) % A.d.length;
            A.typed = t;
            packets.splice(k, 1);
            continue;
          }
          const sp = spokes[P.i], idx = Math.min(sp.length - 1, Math.floor(eio(u) * (sp.length - 1)));
          const [x, y] = sp[idx], col = PAL.cats[A.c];
          ctx.fillStyle = rgba(col, 0.25 * orchA);
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, 6.283);
          ctx.fill();
          ctx.fillStyle = rgba(col, orchA);
          ctx.fillRect(x - 2, y - 2, 4, 4);
        }

        const fs = mobile ? [12, 9, 10.5] : [14.5, 10, 12.5];
        const tx = mobile ? 14 : 20, maxW = W - (mobile ? 12 : 40);
        agents.forEach((A, i) => {
          const pop = eOut(ss(0.245 + i * 0.01, 0.295 + i * 0.01, q)) * orchA;
          if (pop <= 0) return;
          const hot = reduce ? 0 : Math.max(0, 1 - (t - A.fire) / 1100), col = PAL.cats[A.c];
          if (hot > 0) {
            ctx.fillStyle = rgba(col, 0.18 * hot * pop);
            ctx.beginPath();
            ctx.arc(A.x, A.y, 10 + hot * 10, 0, 6.283);
            ctx.fill();
          }
          ctx.fillStyle = rgba(col, pop);
          roundRect(A.x - 5, A.y - 5, 10, 10, 2.5);
          ctx.fill();
          ctx.strokeStyle = rgba(ink, 0.25 * pop);
          ctx.lineWidth = 1;
          roundRect(A.x - 9, A.y - 9, 18, 18, 5);
          ctx.stroke();
          if (hot > 0) {
            const u = 1 - hot, sx = A.x + 12 + u * (mobile ? 24 : 46);
            ctx.fillStyle = rgba(col, hot * pop);
            ctx.fillRect(sx, A.y - 1, mobile ? 6 : 10, 2);
          }
          ctx.font = `500 ${fs[0]}px ${SANS}`;
          ctx.fillStyle = rgba(ink, 0.92 * pop);
          ctx.fillText(A.n, A.x + tx, A.y - (mobile ? 6 : 8));
          if (A.dev) {
            const w = ctx.measureText(A.n).width;
            ctx.font = `600 ${mobile ? 8 : 9}px ${MONO}`;
            ctx.fillStyle = rgba(PAL.amber, 0.9 * pop);
            ctx.fillText("IN DEVELOPMENT", A.x + tx + w + 10, A.y - (mobile ? 6 : 8));
          }
          ctx.font = `${fs[1]}px ${MONO}`;
          ctx.fillStyle = rgba(ink, 0.45 * pop);
          ctx.fillText(fitText(A.r.toUpperCase(), maxW - A.x - tx), A.x + tx, A.y + (mobile ? 8 : 9));
          const di = reduce ? 0 : A.di;
          if (di >= 0) {
            const full = "↳ " + A.d[di];
            const nch = reduce ? full.length : Math.min(full.length, Math.floor((t - A.typed) / 16));
            ctx.font = `${fs[2]}px ${SANS}`;
            ctx.fillStyle = hot > 0 ? rgba(col, (0.55 + 0.45 * hot) * pop) : rgba(ink, 0.6 * pop);
            ctx.fillText(fitText(full.slice(0, nch), maxW - A.x - tx), A.x + tx, A.y + (mobile ? 22 : 27));
          }
        });
        ctx.font = `${mobile ? 9 : 10}px ${MONO}`;
        ctx.fillStyle = rgba(ink, 0.55 * orchA);
        ctx.textAlign = "center";
        ctx.fillText("FLIGHTPATH ENGINE", hub.x, hub.y + 34);
        ctx.textAlign = "left";
      }

      // hub / strategy point
      if (hubA > 0) {
        const pulse = reduce ? 0 : (Math.sin(t / 420) + 1) / 2;
        const ng = ctx.createRadialGradient(ax, ay, 0, ax, ay, 34 + pulse * 8);
        ng.addColorStop(0, rgba(PAL.neon, 0.45 * hubA));
        ng.addColorStop(1, rgba(PAL.neon, 0));
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.arc(ax, ay, 34 + pulse * 8, 0, 6.283);
        ctx.fill();
        ctx.save();
        ctx.shadowColor = rgba(PAL.neon, 0.9);
        ctx.shadowBlur = 14;
        ctx.fillStyle = rgba(PAL.neon, hubA);
        roundRect(ax - 7, ay - 7, 14, 14, 3.5);
        ctx.fill();
        ctx.restore();
        const la = hubA * (1 - ss(0.18, 0.21, q));
        if (la > 0) {
          ctx.font = `${mobile ? 13 : 15}px ${SANS}`;
          ctx.fillStyle = rgba(ink, 0.85 * la);
          if (mobile) {
            ctx.textAlign = "center";
            ctx.fillText("Your strategy", ax, ay + 32);
            ctx.textAlign = "left";
          } else ctx.fillText("Your strategy", ax + 22, ay + 5);
        }
      }

      // ===== EXECUTE: touches fired by the agents =====
      hovered = null;
      if (q > 0.42 && q < 0.86) {
        const restLoose = 1 - ss(0.65, 0.7, q);
        const lineFade = 1 - ss(0.815, 0.85, q);
        const rowLbl = ss(0.7, 0.73, q) * (1 - ss(0.78, 0.8, q));
        let best = 1e9;
        ctx.globalCompositeOperation = "lighter";
        for (const P of parts) {
          const b = eOut(ss(0.43 + P.d * 0.05, 0.5 + P.d * 0.05, q));
          if (b <= 0) continue;
          const O = agents[P.o];
          let x = lerp(O.x, P.star[0], b), y = lerp(O.y, P.star[1], b);
          const cl = eio(ss(0.58 + P.d * 0.02, 0.64 + P.d * 0.02, q));
          x = lerp(x, P.cl[0], cl);
          y = lerp(y, P.cl[1], cl);
          const rw = eio(ss(0.65 + P.d * 0.03, 0.71 + P.d * 0.03, q));
          x = lerp(x, P.row[0], rw);
          y = lerp(y, P.row[1], rw);
          const ln = eio(ss(0.79 + P.d * 0.03, 0.84 + P.d * 0.03, q));
          x = lerp(x, P.ln[0], ln);
          y = lerp(y, P.ln[1], ln);
          if (!reduce) {
            const w = 2.4 * restLoose * b;
            x += Math.sin(t * 0.0007 * P.ts + P.tw) * w;
            y += Math.cos(t * 0.0006 * P.ts + P.tw * 1.3) * w;
          }
          const tw = reduce ? 1 : lerp(0.45 + (0.55 * (Math.sin(t * 0.002 * P.ts + P.tw) + 1)) / 2, 1, rw);
          const a = b * tw * lineFade;
          P.x = x;
          P.y = y;
          P.a = a;
          if (a <= 0.01) continue;
          const col = PAL.cats[P.c], s = lerp(P.s, 2.1, rw);
          if (P.bright && restLoose > 0.2) {
            ctx.fillStyle = rgba(col, 0.16 * a * restLoose);
            ctx.beginPath();
            ctx.arc(x, y, s * 3.4, 0, 6.283);
            ctx.fill();
          }
          ctx.fillStyle = rgba(col, Math.min(1, a));
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
          if (mouse && q > 0.5 && q < 0.78 && a > 0.4) {
            const dd = (x - mouse.x) ** 2 + (y - mouse.y) ** 2;
            if (dd < best && dd < 196) {
              best = dd;
              hovered = P;
            }
          }
        }
        ctx.globalCompositeOperation = "source-over";
        if (rowLbl > 0) {
          ctx.font = `${mobile ? 11 : 13}px ${SANS}`;
          CATS.forEach((c, i) => {
            ctx.fillStyle = rgba(ink, 0.75 * rowLbl);
            ctx.fillText(c, W * (mobile ? 0.05 : 0.06), rowsY[i] + 4);
          });
          ctx.font = `9px ${MONO}`;
          ctx.fillStyle = rgba(ink, 0.4 * rowLbl);
          ctx.fillText("MON", rowX0, rowsY[0] - 26);
          ctx.textAlign = "right";
          ctx.fillText("FRI", rowX1, rowsY[0] - 26);
          ctx.textAlign = "left";
        }
        if (hovered) {
          ctx.strokeStyle = rgba(PAL.cats[hovered.c], 0.9);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(hovered.x, hovered.y, 7, 0, 6.283);
          ctx.stroke();
        }
      }
      if (hovered) {
        const h: Part = hovered;
        dlName.textContent = h.name;
        dlKind.textContent = `${CATS[h.c]} · ${AGENTS[h.o].n}`;
        dlSw.style.background = `rgb(${PAL.cats[h.c]})`;
        dlOut.textContent = h.out;
        const left = h.x > W - 240;
        dl.style.left = `${h.x}px`;
        dl.style.top = `${h.y}px`;
        dl.style.transform = left ? "translate(calc(-100% - 14px),-50%)" : "translate(14px,-50%)";
        dl.classList.add("on");
        stage.style.cursor = "pointer";
      } else {
        dl.classList.remove("on");
        stage.style.cursor = "";
      }

      // ===== IMPROVE: baseline + rising curve (illustrative, no numbers) =====
      const baseA = ss(0.8, 0.84, q);
      if (baseA > 0) {
        const drawn = ss(0.79, 0.85, q);
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = rgba(ink, 0.55 * baseA);
        ctx.beginPath();
        ctx.moveTo(lineX0, lineY);
        ctx.lineTo(lerp(lineX0, lineX1, drawn), lineY);
        ctx.stroke();
        ctx.fillStyle = rgba(ink, 0.6 * baseA);
        ctx.fillRect(lineX1 - 2, lineY - 2, 4, 4);
        ctx.font = `${mobile ? 12 : 13}px ${SANS}`;
        ctx.fillStyle = rgba(ink, 0.7 * baseA);
        ctx.fillText("Reply rate", W * (mobile ? 0.08 : 0.14), lineY - 14);
        ctx.font = `9px ${MONO}`;
        ctx.fillStyle = rgba(ink, 0.4 * baseA);
        ctx.textAlign = "right";
        ctx.fillText("ILLUSTRATIVE", lineX1, lineY - 14);
        ctx.textAlign = "left";

        const mA = ss(0.86, 0.88, q);
        if (mA > 0) {
          ctx.strokeStyle = rgba(ink, 0.6 * mA);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(markX, lineY - 6);
          ctx.lineTo(markX, lineY + 8);
          ctx.stroke();
          ctx.font = `${mobile ? 11.5 : 12.5}px ${SANS}`;
          ctx.fillStyle = rgba(ink, 0.7 * mA);
          ctx.textAlign = "center";
          ctx.fillText("Plan updated from what worked", markX, lineY + 28);
          ctx.textAlign = "left";
        }
        const cg = ss(0.87, 0.94, q);
        if (cg > 0) {
          const steps = 90, upto = Math.max(1, Math.round(steps * cg));
          const pt = (u: number): Pt => [lerp(markX, tipX, u), lineY - (lineY - tipY) * Math.pow(u, 2.4)];
          const end = pt(upto / steps);
          const gr = ctx.createRadialGradient(end[0], end[1], 0, end[0], end[1], Math.min(W, H) * 0.32);
          gr.addColorStop(0, rgba(PAL.warm, 0.22 * cg));
          gr.addColorStop(1, rgba(PAL.warm, 0));
          ctx.fillStyle = gr;
          ctx.fillRect(0, 0, W, H);
          const lg = ctx.createLinearGradient(markX, lineY, tipX, tipY);
          lg.addColorStop(0, rgba(ink, 0.5));
          lg.addColorStop(0.35, rgba(PAL.warm, 0.95));
          lg.addColorStop(1, rgba(PAL.cool, 1));
          ctx.save();
          ctx.shadowColor = rgba(PAL.warm, 0.9);
          ctx.shadowBlur = 16;
          ctx.strokeStyle = lg;
          ctx.lineWidth = 2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(markX, lineY);
          for (let i = 1; i <= upto; i++) {
            const [x, y] = pt(i / steps);
            ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = rgba(ink, 0.5 * cg);
          [0.3, 0.55, 0.78].forEach((u) => {
            if (u * steps <= upto) {
              const [x, y] = pt(u);
              ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
            }
          });
          ctx.save();
          ctx.shadowColor = rgba(PAL.neon, 1);
          ctx.shadowBlur = 18;
          ctx.fillStyle = rgba(PAL.neon, 1);
          roundRect(end[0] - 5, end[1] - 5, 10, 10, 2.5);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    /* ---------- frame loop ---------- */
    let last = performance.now(), visible = true, raf = 0;
    const io = new IntersectionObserver((es) => (visible = es[0].isIntersecting), { rootMargin: "200px 0px" });
    io.observe(loop);
    function frame(t: number) {
      const dt = Math.min(64, t - last);
      last = t;
      readP();
      const target = clamp(pRaw);
      p = reduce ? target : p + (target - p) * (1 - Math.pow(1 - 0.12, dt / 16.7));
      if (Math.abs(target - p) < 0.0002) p = target;
      if (visible) {
        draw(t);
        overlays(p);
      }
      raf = requestAnimationFrame(frame);
    }
    let rz = 0;
    const onResize = () => {
      window.clearTimeout(rz);
      rz = window.setTimeout(layout, 120);
    };
    window.addEventListener("resize", onResize);
    layout();
    readP();
    p = clamp(pRaw);
    document.fonts?.ready.then(layout);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", onResize);
      window.clearTimeout(rz);
      stage.removeEventListener("mousemove", onMove);
      stage.removeEventListener("mouseleave", onLeave);
      navBtns.forEach((b) => b.removeEventListener("click", onNav));
    };
  }, []);

  return (
    <section className="lp-loop" id="loop" ref={loopRef} aria-label="How Flightpath works: brief, plan, execute, improve">
      <div className="lp-stage" data-stage>
        <canvas aria-hidden="true" />
        <p className="sr-only">
          Scroll through one continuous animation. Brief: your positioning, audiences and live signals converge into one
          strategy. Plan: five specialist agents decide the next best move for each person. Execute: the plan fans out into
          touches across LinkedIn, email and call tasks, then sorts them by day. Improve: outcomes collapse into a reply-rate
          line that rises after each plan update. Figures are illustrative.
        </p>

        <div className="lp-key" data-key>
          {CATS.map((c, i) => (
            <span key={c}>
              <i style={{ background: `rgb(${PAL.cats[i]})` }} />
              {c}
            </span>
          ))}
        </div>

        <div className="lp-stage-texts">
          {STAGES.map((s, i) => (
            <div key={s.h} className={`lp-stage-text${s.left ? " left" : ""}`} data-t={i}>
              <h3>{s.h}</h3>
              <p>{s.p}</p>
              <span className="lp-chips">
                {s.chips.map((c) => (
                  <em key={c}>{c}</em>
                ))}
              </span>
            </div>
          ))}
        </div>

        <div className="lp-resolution" data-resolution>
          <p>What it learns becomes part of your next plan.</p>
          <span>THE NEXT CYCLE BEGINS.</span>
        </div>

        <div className="lp-dot-label" data-dl aria-hidden="true">
          <b data-dl-name />
          <span className="k">
            <i data-dl-sw />
            <span data-dl-kind />
          </span>
          <p className="o" data-dl-out />
          <span className="demo">Demo data</span>
        </div>

        <div className="lp-stage-nav">
          <nav aria-label="Story chapters">
            <span className="pillbg" data-pillbg aria-hidden="true" />
            {STAGES.map((s, i) => (
              <button key={s.h} type="button" data-go={GO[i]}>
                {s.h.replace(".", "")}
              </button>
            ))}
          </nav>
          <a href={DEMO_HREF}>
            <span>Book a demo</span> ↗
          </a>
          <span className="prog" aria-hidden="true">
            <i data-prog />
          </span>
        </div>
      </div>
    </section>
  );
}
