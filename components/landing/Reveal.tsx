"use client";

import { useEffect } from "react";

/** Fades `[data-reveal]` elements up as they enter the viewport. Without JS (or with reduced
 *  motion) they are simply visible: the hidden start state is gated on `.js` in landing.css. */
export function Reveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".lp [data-reveal]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }),
      { rootMargin: "0px 0px -8% 0px" },
    );
    els.forEach((el, i) => {
      el.style.setProperty("--d", `${(i % 6) * 70}ms`);
      io.observe(el);
    });
    return () => io.disconnect();
  }, []);
  return null;
}
