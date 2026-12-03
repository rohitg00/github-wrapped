"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export const count = (value: number) => value.toLocaleString("en");
export const plural = (value: number, noun: string) => `${count(value)} ${noun}${value === 1 ? "" : "s"}`;

const COUNT_MS = 600;

function CountUp({ value }: { value: number }) {
  const node = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = node.current;
    if (!element || value < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = 0;
    element.style.fontVariantNumeric = "tabular-nums";
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, now - start) / COUNT_MS);
      element.textContent = count(Math.round(value * (1 - (1 - progress) ** 4)));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else if (element.textContent.includes("0")) element.style.fontVariantNumeric = "";
    };
    tick(start);
    return () => { cancelAnimationFrame(frame); element.textContent = count(value); };
  }, [value]);
  return <><span className="sr-only">{count(value)} </span><span aria-hidden ref={node}>{count(value)}</span></>;
}

export function Figure({ value, children }: { value: number; children: ReactNode }) {
  const text = count(value), digits = text.replace(/\D/g, "").length;
  return (
    <h1 className="display figure" style={{ "--em": Math.max(1.6, digits * .76 + (text.length - digits) * .34) } as CSSProperties}>
      <span><CountUp value={value} /></span>
      <small>{children}</small>
    </h1>
  );
}

export function Headline({ text, line }: { text: string; line?: boolean }) {
  const longest = Math.max(...text.split(/\s+/).map(word => word.length));
  return <h1 className="display" style={{ "--em": Math.min(13, Math.max(6.2, longest * .68)), "--narrow": line && text.length < 20 ? Math.max(6.2, text.length * .66) : undefined } as CSSProperties}>{text}</h1>;
}

export function Facts({ items }: { items: [string, string | number][] }) {
  return (
    <dl className="facts">
      {items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}

export function Avatar({ src, name }: { src: string; name: string }) {
  return src
    ? <img className="avatar" src={src} alt="" />
    : <span className="avatar" aria-hidden>{name.slice(0, 1).toUpperCase()}</span>;
}
