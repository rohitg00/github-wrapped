"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Palette } from "@/lib/card-palettes";
import { band, type Box, type Cell, type Target } from "@/lib/cell-field";

export type Mark = {
  x: number; y: number; text: string; sub?: string; color?: string; background?: string;
  anchor?: "start" | "middle"; image?: string; strong?: boolean; size?: number; width?: number;
  height?: number; corner?: number; press?: { label: string; pressed: boolean; onPress: () => void };
};
export type SceneSpec = {
  arrange: (cells: Cell[], box: Box, palette: Palette) => Target[];
  marks?: (cells: Cell[], box: Box, palette: Palette) => Mark[];
  label?: (cell: Cell, target: Target, index: number) => string | undefined;
};

type Goal = { x: number; y: number; w: number; h: number; r: number; g: number; b: number; a: number };
type Body = Goal & { vx: number; vy: number; vw: number; vh: number; turn: number; vt: number; goal: Goal; next?: Goal; at: number };

const STIFFNESS = 150, DAMPING = 17.5, WAVE = 220, REACH = 88, PUSH = 10, CROSSFADE = 200;
const HANDS_OFF = "button:not([data-through]), a, input, select, label, summary, details, video";

export const cornerOf = (width: number, height: number) => Math.min(width, height) * (Math.min(width, height) > 60 ? .16 : .22);

function rgb(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return { r: value >> 16, g: value >> 8 & 255, b: value & 255 };
}
const toGoal = (target: Target, left: number, top: number): Goal => ({
  x: left + target.x, y: top + target.y, w: target.size, h: target.tall ?? target.size, a: target.alpha, ...rgb(target.color),
});

class Engine {
  private bodies: Body[] = [];
  private targets: Target[] = [];
  private ghosts: Goal[] = [];
  private scene?: { element: HTMLElement; spec: SceneSpec; palette: Palette; setMarks: (marks: Mark[]) => void };
  private shape = "";
  private frame = 0;
  private last = 0;
  private fadeStart = 0;
  private pointer?: { x: number; y: number };
  private hover = -1;
  private release = 0;
  private observer?: ResizeObserver;
  private root?: HTMLElement;
  private canvas?: HTMLCanvasElement;
  private tip?: HTMLElement;
  private context?: CanvasRenderingContext2D | null;
  private calm?: MediaQueryList;

  constructor(private cells: Cell[]) {}

  attach(root: HTMLElement, canvas: HTMLCanvasElement, tip: HTMLElement) {
    this.root = root;
    this.canvas = canvas;
    this.tip = tip;
    this.context = canvas.getContext("2d");
    this.calm = matchMedia("(prefers-reduced-motion: reduce)");
    this.observer = new ResizeObserver(() => this.measure(false));
    this.observer.observe(root);
    if (this.scene) this.observer.observe(this.scene.element);
    const signal = new AbortController();
    const options = { signal: signal.signal, passive: true };
    const move = (event: PointerEvent) => this.point(event);
    const leave = () => this.lift();
    window.addEventListener("pointermove", move, options);
    window.addEventListener("pointerdown", move, options);
    window.addEventListener("pointerup", event => { if (event.pointerType !== "mouse") this.lift(1800); }, options);
    window.addEventListener("pointercancel", leave, options);
    window.addEventListener("scroll", leave, options);
    document.documentElement.addEventListener("pointerleave", leave, options);
    document.addEventListener("visibilitychange", () => document.hidden ? this.stop() : this.start(), options);
    this.measure(false);
    return () => {
      signal.abort();
      this.observer?.disconnect();
      window.clearTimeout(this.release);
      this.stop();
    };
  }

  show(element: HTMLElement, spec: SceneSpec, palette: Palette, setMarks: (marks: Mark[]) => void) {
    if (this.scene && this.scene.element !== element) this.observer?.unobserve(this.scene.element);
    this.scene = { element, spec, palette, setMarks };
    this.observer?.observe(element);
    this.measure(true);
  }

  private measure(changed: boolean) {
    const { scene, root, canvas, context } = this;
    if (!scene || !root || !canvas || !context || !scene.element.isConnected) return;
    const outer = root.getBoundingClientRect(), inner = scene.element.getBoundingClientRect();
    const box = { width: inner.width, height: inner.height }, left = inner.left - outer.left, top = inner.top - outer.top;
    const shape = [left, top, box.width, box.height, outer.width, outer.height].map(Math.round).join();
    if (!changed && shape === this.shape) return;
    this.shape = shape;
    if (box.width < 2 || box.height < 2) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(outer.width * ratio), height = Math.round(outer.height * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    this.targets = scene.spec.arrange(this.cells, box, scene.palette);
    scene.setMarks(scene.spec.marks?.(this.cells, box, scene.palette) ?? []);
    this.hover = -1;
    this.caption();
    const goals = this.targets.map(target => toGoal(target, left, top));
    const calm = this.calm?.matches ?? false;
    const opening = !this.bodies.length;
    if (opening) {
      const strip = { width: box.width, height: Math.min(box.height, box.width / 7.4) };
      this.bodies = band(this.cells, strip, scene.palette.ramp).map((target, i) => {
        const goal = calm ? goals[i] : toGoal(target, left, top + (box.height - strip.height) / 2);
        return { ...goal, vx: 0, vy: 0, vw: 0, vh: 0, turn: 0, vt: 0, goal, at: 0 };
      });
    }
    const now = performance.now();
    if (calm) {
      if (changed && !opening) {
        this.ghosts = this.bodies.map(({ x, y, w, h, r, g, b, a }) => ({ x, y, w, h, r, g, b, a }));
        this.fadeStart = now;
      }
      this.settle(goals);
    } else if (changed || opening || this.frame) {
      this.bodies.forEach((body, i) => {
        body.next = goals[i];
        body.at = now + (opening ? 240 : 0) + (changed || opening ? (this.targets[i].order ?? 0) * WAVE : 0);
      });
    } else this.settle(goals);
    this.draw(now);
    this.start();
  }

  private settle(goals: Goal[]) {
    this.bodies.forEach((body, i) => Object.assign(body, goals[i], { goal: goals[i], next: undefined, vx: 0, vy: 0, vw: 0, vh: 0, turn: 0, vt: 0 }));
  }

  private point(event: PointerEvent) {
    if (!this.root || !this.scene) return;
    window.clearTimeout(this.release);
    const outer = this.root.getBoundingClientRect();
    this.pointer = { x: event.clientX - outer.left, y: event.clientY - outer.top };
    const busy = event.target instanceof Element && event.target.closest(HANDS_OFF);
    const { x, y } = this.pointer;
    const found = busy ? -1 : this.bodies.findIndex(({ goal, next }) =>
      !next && goal.a > .05 && Math.abs(goal.x - x) <= goal.w / 2 + 2 && Math.abs(goal.y - y) <= goal.h / 2 + 2);
    if (found !== this.hover) {
      this.hover = found;
      this.caption();
    }
    this.start();
  }

  private lift(delay = 0) {
    if (!this.pointer && this.hover < 0) return;
    this.pointer = undefined;
    window.clearTimeout(this.release);
    const clear = () => { this.hover = -1; this.caption(); this.start(); };
    if (delay) this.release = window.setTimeout(clear, delay);
    else clear();
    this.start();
  }

  private caption() {
    if (!this.tip || !this.root) return;
    const body = this.bodies[this.hover];
    const text = body && this.scene?.spec.label?.(this.cells[this.hover], this.targets[this.hover], this.hover);
    this.tip.dataset.open = String(Boolean(text));
    if (!text || !body) return;
    this.tip.textContent = text;
    const half = this.tip.offsetWidth / 2 + 8;
    const x = Math.max(half, Math.min(this.root.clientWidth - half, body.goal.x));
    const above = body.goal.y - Math.min(body.goal.h / 2, 40) - this.tip.offsetHeight - 12;
    this.tip.style.transform = `translate(${Math.round(x - half + 8)}px, ${Math.round(Math.max(8, above))}px)`;
  }

  private start() {
    if (this.frame || document.hidden || !this.bodies.length) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private tick = (now: number) => {
    this.frame = 0;
    const elapsed = Math.min(.04, Math.max(.001, (now - this.last) / 1000));
    this.last = now;
    const steps = Math.ceil(elapsed / .009);
    let moving = now - this.fadeStart < CROSSFADE;
    if (!this.calm?.matches) {
      for (let i = 0; i < this.bodies.length; i++) {
        for (let step = 0; step < steps; step++) if (this.advance(this.bodies[i], i, elapsed / steps, now)) moving = true;
      }
    }
    this.draw(now);
    if (moving) this.frame = requestAnimationFrame(this.tick);
  };

  private advance(body: Body, index: number, dt: number, now: number) {
    if (body.next && now >= body.at) {
      const dx = body.next.x - body.x, dy = body.next.y - body.y, distance = Math.hypot(dx, dy);
      body.goal = body.next;
      body.next = undefined;
      if (distance > 18) {
        const lean = index % 5 ? 2.6 : -1.8;
        body.vx -= dy * lean;
        body.vy += dx * lean;
        if (Math.abs(body.turn) < .8) body.turn -= (Math.abs(body.w - body.h) < 1.5 ? Math.PI / 2 : Math.PI) * Math.sign(dx || 1);
      }
    }
    const { goal } = body;
    let { x, y, w, h } = goal;
    if (this.pointer && !body.next) {
      const dx = goal.x - this.pointer.x, dy = goal.y - this.pointer.y, distance = Math.hypot(dx, dy);
      if (index !== this.hover && distance < REACH && distance > .01) {
        const force = Math.sin(distance / REACH * Math.PI) * PUSH * Math.min(1, 34 / Math.max(goal.w, goal.h, 1));
        x += dx / distance * force;
        y += dy / distance * force;
      }
    }
    if (index === this.hover) {
      const grow = Math.min(7, Math.max(goal.w, goal.h) * .5);
      w += grow;
      h += grow;
    }
    body.vx += ((x - body.x) * STIFFNESS - body.vx * DAMPING) * dt;
    body.vy += ((y - body.y) * STIFFNESS - body.vy * DAMPING) * dt;
    body.vw += ((w - body.w) * STIFFNESS - body.vw * DAMPING) * dt;
    body.vh += ((h - body.h) * STIFFNESS - body.vh * DAMPING) * dt;
    body.vt += (-body.turn * STIFFNESS * .7 - body.vt * DAMPING) * dt;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    body.w += body.vw * dt;
    body.h += body.vh * dt;
    body.turn += body.vt * dt;
    const blend = 1 - Math.exp(-dt * 12);
    body.r += (goal.r - body.r) * blend;
    body.g += (goal.g - body.g) * blend;
    body.b += (goal.b - body.b) * blend;
    body.a += (goal.a - body.a) * blend;
    const still = !body.next && Math.abs(body.vx) + Math.abs(body.vy) < 1.5 && Math.abs(body.vw) + Math.abs(body.vh) < 1.5 && Math.abs(body.vt) < .02
      && Math.abs(x - body.x) + Math.abs(y - body.y) + Math.abs(w - body.w) + Math.abs(h - body.h) < .15 && Math.abs(body.turn) < .004
      && Math.abs(goal.r - body.r) + Math.abs(goal.g - body.g) + Math.abs(goal.b - body.b) < 2 && Math.abs(goal.a - body.a) < .01;
    if (still) Object.assign(body, { x, y, w, h, r: goal.r, g: goal.g, b: goal.b, a: goal.a, turn: 0, vx: 0, vy: 0, vw: 0, vh: 0, vt: 0 });
    return !still;
  }

  private draw(now: number) {
    const { context, root } = this;
    if (!context || !root) return;
    context.clearRect(0, 0, root.clientWidth + 1, root.clientHeight + 1);
    const fade = this.calm?.matches ? Math.min(1, (now - this.fadeStart) / CROSSFADE) : 1;
    if (fade < 1) for (const ghost of this.ghosts) this.paint(ghost, 0, 1 - fade);
    this.bodies.forEach((body, i) => { if (i !== this.hover) this.paint(body, body.turn, fade); });
    const top = this.bodies[this.hover];
    if (top) this.paint(top, top.turn, fade);
    context.globalAlpha = 1;
  }

  private paint(cell: Goal, turn: number, opacity: number) {
    const context = this.context;
    if (!context || cell.w < .2 || cell.h < .2) return;
    const { w, h } = cell, radius = cornerOf(w, h);
    context.globalAlpha = Math.max(0, Math.min(1, cell.a * opacity));
    context.fillStyle = `rgb(${Math.round(cell.r)} ${Math.round(cell.g)} ${Math.round(cell.b)})`;
    context.beginPath();
    if (turn) {
      context.save();
      context.translate(cell.x, cell.y);
      context.rotate(turn);
      context.roundRect(-w / 2, -h / 2, w, h, radius);
      context.restore();
    } else context.roundRect(cell.x - w / 2, cell.y - h / 2, w, h, radius);
    context.fill();
  }
}

const Field = createContext<{ engine: Engine; palette: Palette } | null>(null);

export default function CellField({ cells, palette, children }: { cells: Cell[]; palette: Palette; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const [engine] = useState(() => new Engine(cells));
  useEffect(() => root.current && canvas.current && tip.current ? engine.attach(root.current, canvas.current, tip.current) : undefined, [engine]);
  return (
    <div className="field" ref={root}>
      <canvas ref={canvas} aria-hidden />
      <Field.Provider value={{ engine, palette }}>{children}</Field.Provider>
      <div className="field-tip figures" ref={tip} aria-hidden data-open="false" />
    </div>
  );
}

export function Scene({ spec }: { spec: SceneSpec }) {
  const field = useContext(Field);
  const element = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<Mark[]>([]);
  const engine = field?.engine, palette = field?.palette;
  useLayoutEffect(() => {
    if (engine && palette && element.current) engine.show(element.current, spec, palette, setMarks);
  }, [engine, palette, spec]);
  return (
    <div className="scene" ref={element}>
      {marks.map((mark, i) => {
        const { press } = mark;
        const style = {
          left: mark.x, top: mark.y, maxWidth: mark.background ? undefined : mark.width, color: mark.color, background: mark.background, borderRadius: mark.corner,
          width: mark.background || press ? mark.width : undefined, height: mark.height, "--mark": mark.size ? `${mark.size}px` : undefined,
        } as CSSProperties;
        if (press) {
          return <button key={mark.text} type="button" className="mark" data-through aria-label={press.label} aria-pressed={press.pressed} onClick={press.onPress} style={style}>{mark.text}</button>;
        }
        return (
          <span key={`${i}-${mark.text}`} aria-hidden className="mark" data-anchor={mark.anchor ?? "start"} data-strong={mark.strong ? "" : undefined} data-plate={mark.background ? "" : undefined} style={style}>
            {mark.image && <i style={{ backgroundImage: `url("${encodeURI(mark.image)}")` }} />}
            {mark.text}
            {mark.sub && <small>{mark.sub}</small>}
          </span>
        );
      })}
    </div>
  );
}
