"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

/**
 * Every animation on the landing page, in one place. Sections are server-rendered markup with
 * data-* hooks; this component (rendered once by app/page.tsx) attaches Lenis smooth scrolling
 * and GSAP + ScrollTrigger + SplitText to them, and tears all of it down on unmount so other
 * routes never inherit a scroll hijack.
 *
 * Rules: transform/opacity only; content is visible without JS (initial hidden states are gated
 * on `.js` in landing.css); `prefers-reduced-motion` gets no smooth scroll, no pinning, no
 * scrubbing and no loops — just the finished page.
 */
export function Motion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".lp");
    if (!root) return;
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduce) {
      root.querySelectorAll("[data-split]").forEach((el) => el.classList.add("is-split"));
      return;
    }

    const lenis = new Lenis({ duration: 1.15, anchors: { offset: -84 }, autoRaf: false });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const splits: SplitText[] = [];
    const cleanups: (() => void)[] = [];
    const $ = <T extends Element = HTMLElement>(sel: string, scope: ParentNode = root) => Array.from(scope.querySelectorAll<T>(sel));

    const ctx = gsap.context(() => {
      /* ---------- Headlines: masked line reveal ---------- */
      $("[data-split]").forEach((el) => {
        const hero = el.dataset.split === "hero";
        const split = SplitText.create(el, {
          type: "lines,words",
          mask: "lines",
          linesClass: "split-line",
          autoSplit: true,
          onSplit(self) {
            el.classList.add("is-split");
            return gsap.from(self.lines, {
              yPercent: 112,
              rotate: hero ? 0 : 1.5,
              duration: hero ? 1.25 : 1.05,
              ease: "expo.out",
              stagger: hero ? 0.11 : 0.08,
              delay: hero ? 0.25 : 0,
              scrollTrigger: hero ? undefined : { trigger: el, start: "top 86%", once: true },
            });
          },
        });
        splits.push(split);
      });
      $(".lp-mark").forEach((m) => {
        gsap.fromTo(m, { "--mk": 0 }, { "--mk": 1, duration: 0.9, ease: "power3.inOut", delay: 0.45, scrollTrigger: { trigger: m, start: "top 84%", once: true } });
      });

      /* ---------- Generic reveals ---------- */
      $("[data-reveal]").forEach((el) => {
        gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
      });
      $("[data-stagger]").forEach((group) => {
        gsap.from(group.children, {
          y: 48,
          opacity: 0,
          duration: 1,
          ease: "power3.out",
          stagger: 0.09,
          scrollTrigger: { trigger: group, start: "top 85%", once: true },
        });
      });

      /* ---------- Hero ---------- */
      const hero = root.querySelector<HTMLElement>(".lp-hero")!;
      gsap.to($("[data-intro]", hero), { opacity: 1, y: 0, duration: 1.1, ease: "power3.out", stagger: 0.12, delay: 0.55 });
      const stage = hero.querySelector<HTMLElement>("[data-stage]")!;
      const board = hero.querySelector<HTMLElement>("[data-board]")!;
      gsap.to(stage, { opacity: 1, y: 0, duration: 1.4, ease: "expo.out", delay: 0.9 });
      gsap.fromTo(
        board,
        { rotateX: 18, scale: 0.94, transformPerspective: 1600 },
        { rotateX: 0, scale: 1, ease: "none", scrollTrigger: { trigger: stage, start: "top 92%", end: "top 18%", scrub: 0.8 } },
      );
      gsap.to(hero.querySelector(".lp-hero-in"), {
        y: -90,
        opacity: 0.15,
        ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "60% top", scrub: true },
      });
      gsap.from($("[data-bars] i", board), { scaleY: 0, duration: 0.9, ease: "power3.out", stagger: 0.035, delay: 1.5 });
      const count = board.querySelector<HTMLElement>("[data-count]");
      if (count) {
        const o = { v: 0 };
        gsap.to(o, { v: 12, duration: 1.6, delay: 1.6, ease: "power2.out", onUpdate: () => (count.textContent = String(Math.round(o.v))) });
      }
      // Rows advance through their status cycle, one every couple of seconds.
      const LABEL: Record<string, string> = { q: "Queued", s: "Invite sent", a: "Accepted", r: "Replied", w: "Waiting · hours" };
      const pills = $("[data-status]", board);
      const state = pills.map(() => 0);
      let row = 0;
      const advance = () => {
        const pill = pills[row % pills.length];
        const i = row % pills.length;
        const seq = (pill.dataset.seq || "").split(",");
        state[i] = (state[i] + 1) % seq.length;
        const st = seq[state[i]];
        gsap.to(pill, {
          scale: 0.85,
          opacity: 0,
          duration: 0.18,
          ease: "power2.in",
          onComplete: () => {
            pill.className = `lp-st ${st}`;
            pill.textContent = LABEL[st];
            gsap.to(pill, { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(2.4)" });
          },
        });
        row += 2;
      };
      const cycle = gsap.timeline({ repeat: -1, delay: 3 });
      cycle.call(advance).to({}, { duration: 1.7 });

      /* ---------- Problem visuals ---------- */
      $("[data-week] i").forEach((bar, i) => {
        gsap.fromTo(bar, { "--h": "0%" }, { "--h": `${bar.dataset.h}%`, duration: 1.2, ease: "power3.out", delay: i * 0.06, scrollTrigger: { trigger: bar, start: "top 90%", once: true } });
      });
      $("[data-tangle] .lp-chipx").forEach((chip, i) => {
        gsap.to(chip, { y: i % 2 ? 7 : -7, rotate: `+=${i % 2 ? 3 : -3}`, duration: 2.4 + i * 0.3, ease: "sine.inOut", yoyo: true, repeat: -1 });
      });

      /* ---------- Engine: bundles + pinned Build / Run / Learn ---------- */
      const engine = root.querySelector<HTMLElement>("#engine")!;
      const bundle = $<SVGPathElement>("[data-bundle]", engine);
      gsap.set(bundle, { strokeDasharray: 1, strokeDashoffset: 1 });
      gsap.to(bundle, {
        strokeDashoffset: 0,
        ease: "none",
        stagger: 0.015,
        scrollTrigger: { trigger: engine, start: "top 80%", end: "top 10%", scrub: 1 },
      });

      const story = engine.querySelector<HTMLElement>("[data-story]")!;
      const beats = $("[data-beat]", story);
      const screens = $("[data-screen]", story);
      const nodes = $("[data-node]", story);
      const wires = $<SVGPathElement>("[data-wire]", story);
      const route = story.querySelector<SVGPathElement>("[data-route]");
      const packet = story.querySelector<HTMLElement>("[data-packet]");
      const msgs = $("[data-msg]", story);
      const typing = story.querySelector<HTMLElement>("[data-type]");
      const line = story.querySelector<SVGPathElement>("[data-line]");
      const area = story.querySelector<SVGPathElement>("[data-area]");
      const funnel = $("[data-fun]", story);
      const nums = $("[data-num]", story);

      // The builder canvas is drawn at 640×460 and scaled to its column.
      $("[data-canvas]", story).forEach((c) => {
        const inner = c.querySelector<HTMLElement>("[data-canvas-in]")!;
        const ro = new ResizeObserver(() => {
          const s = Math.min(1, c.clientWidth / 640);
          inner.style.setProperty("--s", String(s));
          c.style.height = s < 1 ? `${Math.max(260, 460 * s)}px` : "";
        });
        ro.observe(c);
        cleanups.push(() => ro.disconnect());
      });

      const typeText = typing?.dataset.type ?? "";
      const typeProxy = { n: typeText.length };
      const setType = () => typing && (typing.textContent = typeText.slice(0, Math.round(typeProxy.n)) || "​");
      const packetProxy = { p: 0 };
      const setPacket = () => {
        if (!route || !packet) return;
        const len = route.getTotalLength();
        const pt = route.getPointAtLength(len * packetProxy.p);
        packet.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
      };
      const numProxy = nums.map((n) => ({ el: n, raw: n.dataset.num || "", v: 0 }));
      const setNums = (f: number) =>
        numProxy.forEach((n) => {
          const target = parseFloat(n.raw);
          const pct = n.raw.endsWith("%");
          n.el.textContent = `${Math.round(target * f)}${pct ? "%" : ""}`;
        });

      const buildIn = (tl: gsap.core.Timeline) => {
        nodes.forEach((n, i) => {
          tl.fromTo(n, { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: 0.35, ease: "back.out(2)" }, i === 0 ? ">" : ">-0.1");
          if (wires[i]) tl.fromTo(wires[i], { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.3, ease: "none" }, ">-0.05");
        });
        if (packet) {
          tl.set(packet, { opacity: 1 });
          tl.fromTo(packetProxy, { p: 0 }, { p: 1, duration: 1.2, ease: "none", onUpdate: setPacket }, ">");
          tl.to(packet, { opacity: 0, duration: 0.2 });
        }
      };
      const runIn = (tl: gsap.core.Timeline) => {
        msgs.forEach((m, i) => tl.fromTo(m, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power3.out" }, i ? ">+0.15" : ">"));
        if (typing) tl.fromTo(typeProxy, { n: 0 }, { n: typeText.length, duration: 1, ease: "none", onUpdate: setType }, ">");
      };
      const learnIn = (tl: gsap.core.Timeline) => {
        const f = { v: 0 };
        tl.fromTo(f, { v: 0 }, { v: 1, duration: 0.8, ease: "power2.out", onUpdate: () => setNums(f.v) });
        if (line) tl.fromTo(line, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, ease: "power2.inOut" }, "<");
        if (area) tl.fromTo(area, { opacity: 0 }, { opacity: 1, duration: 0.6 }, ">-0.4");
        funnel.forEach((b, i) => tl.fromTo(b, { scaleX: 0 }, { scaleX: Number(b.dataset.fun), duration: 0.5, ease: "power3.out" }, i ? "<+0.1" : "<"));
      };

      const segBtns = $<HTMLButtonElement>("[data-seg-btn]", story);
      const thumb = story.querySelector<HTMLElement>("[data-thumb]");
      const progress = story.querySelector<HTMLElement>("[data-progress]");
      const setActive = (i: number) => {
        segBtns.forEach((b, j) => {
          b.classList.toggle("on", i === j);
          b.setAttribute("aria-selected", String(i === j));
        });
        const b = segBtns[i];
        if (thumb && b) {
          thumb.style.width = `${b.offsetWidth}px`;
          thumb.style.transform = `translateX(${b.offsetLeft - 4}px)`;
        }
      };

      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        story.classList.remove("lp-stack");
        gsap.set(beats.slice(1), { autoAlpha: 0, y: 40 });
        gsap.set(screens.slice(1), { autoAlpha: 0, y: 60, scale: 0.96 });
        gsap.set(msgs, { autoAlpha: 0 });
        setActive(0);

        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: {
            trigger: story,
            start: "center center",
            end: "+=3000",
            pin: true,
            scrub: 0.7,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const i = Math.min(2, Math.floor(self.progress * 3 + 0.02));
              setActive(i);
              if (progress) progress.style.transform = `scaleX(${self.progress})`;
            },
          },
        });
        buildIn(tl);
        tl.to({}, { duration: 0.6 });
        tl.addLabel("run");
        tl.to(beats[0], { autoAlpha: 0, y: -40, duration: 0.5 }, "run");
        tl.to(screens[0], { autoAlpha: 0, y: -40, scale: 0.97, duration: 0.5 }, "run");
        tl.to(beats[1], { autoAlpha: 1, y: 0, duration: 0.5 }, "run+=0.3");
        tl.to(screens[1], { autoAlpha: 1, y: 0, scale: 1, duration: 0.5 }, "run+=0.3");
        runIn(tl);
        tl.to({}, { duration: 0.6 });
        tl.addLabel("learn");
        tl.to(beats[1], { autoAlpha: 0, y: -40, duration: 0.5 }, "learn");
        tl.to(screens[1], { autoAlpha: 0, y: -40, scale: 0.97, duration: 0.5 }, "learn");
        tl.to(beats[2], { autoAlpha: 1, y: 0, duration: 0.5 }, "learn+=0.3");
        tl.to(screens[2], { autoAlpha: 1, y: 0, scale: 1, duration: 0.5 }, "learn+=0.3");
        learnIn(tl);
        tl.to({}, { duration: 0.5 });

        const onSeg = (e: Event) => {
          const i = Number((e.currentTarget as HTMLElement).dataset.segBtn);
          const st = tl.scrollTrigger!;
          const at = [0.2, 0.55, 0.9][i];
          lenis.scrollTo(st.start + (st.end - st.start) * at, { duration: 1.4 });
        };
        segBtns.forEach((b) => b.addEventListener("click", onSeg));
        return () => {
          segBtns.forEach((b) => b.removeEventListener("click", onSeg));
          story.classList.add("lp-stack");
          gsap.set([...beats, ...screens, ...msgs], { clearProps: "all" });
        };
      });
      mm.add("(max-width: 1023.98px)", () => {
        const mk = (el: Element) => gsap.timeline({ scrollTrigger: { trigger: el, start: "top 75%", once: true } });
        if (screens[0]) buildIn(mk(screens[0]));
        if (screens[1]) runIn(mk(screens[1]));
        if (screens[2]) learnIn(mk(screens[2]));
      });
      cleanups.push(() => mm.revert());

      /* ---------- Signals: the feed arrives as you scroll; the condition decides ---------- */
      const sig = root.querySelector<HTMLElement>("[data-signals]");
      if (sig) {
        const evs = $("[data-ev]", sig);
        const yes = sig.querySelector<HTMLElement>("[data-yes]");
        const meter = sig.querySelector<HTMLElement>("[data-meter]");
        yes?.classList.remove("is-on");
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: sig,
            start: "top 70%",
            end: "bottom 65%",
            scrub: 0.6,
            onUpdate: (self) => yes?.classList.toggle("is-on", self.progress > 0.22),
          },
        });
        tl.fromTo(meter, { scaleX: 0 }, { scaleX: 0.4, duration: 1, ease: "none" }, 0);
        evs.forEach((ev, i) => tl.fromTo(ev, { autoAlpha: 0, x: -36 }, { autoAlpha: i === 4 ? 0.6 : 1, x: 0, duration: 0.6, ease: "power2.out" }, i * 0.3));
      }

      /* ---------- Guardrails ---------- */
      const std = root.querySelector<HTMLElement>("[data-std]");
      if (std) {
        const rules = $("[data-rule]", std);
        rules.forEach((r) => r.classList.remove("is-on"));
        ScrollTrigger.create({
          trigger: std,
          start: "top 75%",
          end: "bottom 55%",
          onUpdate: (self) => {
            const n = Math.round(self.progress * rules.length);
            rules.forEach((r, i) => r.classList.toggle("is-on", i < n));
          },
          onLeave: () => rules.forEach((r) => r.classList.add("is-on")),
        });
      }
      const warm = $("[data-warm] i");
      if (warm.length) {
        gsap.from(warm, {
          scaleY: 0,
          ease: "none",
          stagger: 0.05,
          scrollTrigger: { trigger: warm[0].parentElement!, start: "top 85%", end: "bottom 45%", scrub: 0.6 },
        });
      }

      /* ---------- How it works: a horizontal track on desktop ---------- */
      const how = root.querySelector<HTMLElement>("[data-how]");
      if (how) {
        const wrap = how.querySelector<HTMLElement>("[data-track-wrap]")!;
        const track = how.querySelector<HTMLElement>("[data-track]")!;
        mm.add("(min-width: 1024px)", () => {
          how.classList.add("lp-horiz");
          const dist = () => Math.max(0, track.scrollWidth - (track.parentElement?.clientWidth ?? 0) + 40);
          gsap.to(track, {
            x: () => -dist(),
            ease: "none",
            scrollTrigger: { trigger: wrap, start: "center center", end: () => `+=${dist()}`, pin: true, scrub: 0.7, invalidateOnRefresh: true },
          });
          return () => how.classList.remove("lp-horiz");
        });
        gsap.from($("[data-step]", how), { y: 60, opacity: 0, duration: 1, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: track, start: "top 85%", once: true } });
        const tlLine = how.querySelector("[data-tl]");
        if (tlLine) gsap.to(tlLine, { scaleX: 1, ease: "none", scrollTrigger: { trigger: tlLine, start: "top 85%", end: "top 45%", scrub: 0.6 } });
      }

      /* ---------- Workspace hub ---------- */
      const core = root.querySelector("[data-core]");
      if (core) gsap.to(core, { scale: 1.06, duration: 1.6, ease: "sine.inOut", yoyo: true, repeat: -1 });

      /* ---------- Final CTA: rises into place ---------- */
      const fin = root.querySelector("[data-final]");
      if (fin) gsap.from(fin, { y: 80, scale: 0.96, ease: "none", scrollTrigger: { trigger: fin, start: "top bottom", end: "top 55%", scrub: 0.8 } });

      /* ---------- Footer wordmark fills letter by letter ---------- */
      const word = root.querySelector<HTMLElement>("[data-word]");
      if (word) {
        const letters = $("span", word);
        gsap.from(letters, { yPercent: 40, ease: "none", stagger: 0.04, scrollTrigger: { trigger: word, start: "top bottom", end: "bottom bottom", scrub: 0.6 } });
        ScrollTrigger.create({
          trigger: word,
          start: "top 95%",
          end: "bottom bottom",
          onUpdate: (self) => {
            const n = Math.round(self.progress * letters.length);
            letters.forEach((l, i) => l.classList.toggle("fill", i < n));
          },
        });
      }
    }, root);

    // Fonts change line breaks and section heights; re-measure once they are in.
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      cleanups.forEach((c) => c());
      splits.forEach((s) => s.revert());
      ctx.revert();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return null;
}
