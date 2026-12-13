"use client";

import { useEffect, useRef } from "react";

/**
 * The landing page's one piece of WebGL: a slow topographic chart (domain-warped noise drawn as
 * contour lines) with a lime flight path arcing across it. Raw WebGL1, one fragment shader, no
 * library. It renders at a reduced resolution, drops resolution further if frames run slow
 * (headless/software GL), pauses off-screen and in background tabs, and draws a single still
 * frame under `prefers-reduced-motion`. If WebGL is unavailable the CSS fallback behind it shows.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uFade;
uniform float uPath;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = r * p * 2.02; a *= 0.5; }
  return v;
}
float pathY(float x, float t){ return 0.1 + 0.62 * pow(max(x, 0.0), 1.45) + 0.035 * sin(x * 6.0 - t * 0.4); }

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  float t = uTime * 0.035;

  // Pointer lens: contours bulge gently away from the cursor.
  vec2 m = vec2(uMouse.x * asp, uMouse.y);
  vec2 dm = p - m;
  float lens = exp(-dot(dm, dm) * 7.0);
  p += dm * lens * 0.18;

  vec2 q = vec2(fbm(p * 1.3 + t), fbm(p * 1.3 - t + 3.7));
  float h = fbm(p * 1.6 + q * 1.4 + vec2(t * 0.6, -t * 0.4));

  // Contour lines, anti-aliased by screen-space derivative.
  float k = h * 16.0;
  float fw = fwidth(k);
  float line = 1.0 - smoothstep(0.0, fw * 1.4, abs(fract(k) - 0.5) - 0.5 + fw);
  float major = 1.0 - smoothstep(0.0, fw * 1.6, abs(fract(k / 5.0) - 0.5) - 0.5 + fw * 0.6);

  vec3 night = vec3(0.043, 0.051, 0.067);
  vec3 col = night;
  // Elevation tint: faint warm highs, cool lows.
  col += mix(vec3(0.02, 0.035, 0.06), vec3(0.06, 0.07, 0.03), smoothstep(0.35, 0.75, h)) * 0.9;
  col += vec3(0.94, 0.93, 0.9) * line * 0.07;
  col += vec3(0.94, 0.93, 0.9) * major * 0.09;

  // The flight path: a climbing arc, dashed, drawn in from the left by uPath.
  float x = uv.x;
  float y = pathY(x, uTime);
  float slope = (pathY(x + 0.002, uTime) - y) / 0.002;
  float d = abs(uv.y - y) / sqrt(1.0 + slope * slope / (asp * asp));
  float reveal = smoothstep(uPath, uPath - 0.04, x);
  float dash = step(0.45, fract(x * asp * 26.0 - uTime * 0.25));
  vec3 lime = vec3(0.84, 1.0, 0.24);
  col += lime * exp(-d * uRes.y * 0.6) * 0.85 * reveal * mix(0.45, 1.0, dash);
  col += lime * exp(-d * uRes.y * 0.06) * 0.035 * reveal;
  // Lime catches the contours near the path and near the pointer.
  col += lime * line * (exp(-d * 12.0) * 0.12 * reveal + lens * 0.12);

  // Vignette and fade-in.
  float vig = smoothstep(1.25, 0.25, length((uv - vec2(0.55, 0.55)) * vec2(1.0, 1.2)));
  col = mix(night, col, vig * uFade);
  gl_FragColor = vec4(col, 1.0);
}
`;

export function Shader({ className = "lp-shader", intensity = 1 }: { className?: string; intensity?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false, powerPreference: "high-performance" });
    if (!gl) return;
    const derivatives = gl.getExtension("OES_standard_derivatives");
    if (!derivatives) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uMouse = gl.getUniformLocation(prog, "uMouse");
    const uFade = gl.getUniformLocation(prog, "uFade");
    const uPath = gl.getUniformLocation(prog, "uPath");

    canvas.dataset.ready = "1";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.75;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * scale));
      canvas.height = Math.max(1, Math.round(r.height * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Pointer, eased toward its target so the lens drifts rather than jumps.
    const mouse = { x: 0.7, y: 0.6, tx: 0.7, ty: 0.6 };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.tx = (e.clientX - r.left) / r.width;
      mouse.ty = 1 - (e.clientY - r.top) / r.height;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !reduce) raf = requestAnimationFrame(frame);
    });
    io.observe(canvas);

    const start = performance.now();
    let raf = 0;
    let last = start;
    let slow = 0;
    const draw = (now: number) => {
      const t = (now - start) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reduce ? 12 : t + 8);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uFade, (reduce ? 1 : Math.min(1, t / 1.6)) * intensity);
      gl.uniform1f(uPath, reduce ? 1.1 : Math.min(1.1, 0.2 + t / 2.2));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    function frame(now: number) {
      raf = 0;
      if (!visible || document.hidden) return;
      // Adaptive resolution: software GL (headless browsers, old GPUs) gets fewer pixels.
      const dt = now - last;
      last = now;
      if (dt > 34 && scale > 0.35) {
        if (++slow > 20) {
          scale = Math.max(0.35, scale * 0.8);
          slow = 0;
          resize();
        }
      } else slow = Math.max(0, slow - 1);
      draw(now);
      raf = requestAnimationFrame(frame);
    }
    const onVis = () => {
      if (!document.hidden && visible && !raf && !reduce) raf = requestAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", onVis);
    if (reduce) draw(performance.now());
    else raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [intensity]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
