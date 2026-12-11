"use client";

import { useEffect, useRef, useState } from "react";

// DESIGN.md §5 Section index (added for the IMU page, 2026-12-10): section numbers stuck to the left edge on
// desktop, in the page's side padding. The section in view is full-strength with a short rule before it; hover
// shows its name. Number keys jump to sections (0 = top). Clicks go through the anchors, so Lenis (anchors: true)
// smooth-scrolls them, and under reduced motion they're plain jumps.

export type IndexItem = { id: string; n: string; label: string };

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export function SectionIndex({ items }: { items: IndexItem[] }) {
  const [active, setActive] = useState(items[0]?.id);
  const links = useRef<Record<string, HTMLAnchorElement | null>>({});

  // Active section: the one crossing the middle of the viewport.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-50% 0px -50% 0px" },
    );
    items.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [items]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target) || !/^[0-9]$/.test(e.key)) return;
      const item = items.find((i) => Number(i.n) === Number(e.key));
      const link = item && links.current[item.id];
      if (!link) return;
      e.preventDefault();
      link.click();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items]);

  return (
    <nav
      aria-label="Sections"
      className="fixed top-1/2 left-0 z-40 hidden w-[var(--pad-x)] -translate-y-1/2 lg:block"
    >
      <ol className="flex flex-col items-center gap-3">
        {items.map(({ id, n, label }) => {
          const on = active === id;
          return (
            <li key={id} className="group relative">
              <a
                ref={(el) => void (links.current[id] = el)}
                href={`#${id}`}
                aria-current={on ? "true" : undefined}
                aria-label={`${n} ${label} (key ${Number(n)})`}
                className={`type-label relative flex items-center py-1 transition-colors duration-200 ${
                  on ? "text-cream" : "text-grey-brown hover:text-cream"
                }`}
              >
                <span
                  aria-hidden
                  className={`absolute right-full mr-1.5 h-px bg-current transition-[width] duration-300 ease-out-expo ${on ? "w-2" : "w-0"}`}
                />
                {n}
              </a>
              <span
                aria-hidden
                className="type-label pointer-events-none absolute top-1/2 left-full ml-2 -translate-y-1/2 rounded-full border border-brown bg-ink-2 px-3 py-1 whitespace-nowrap text-cream opacity-0 transition-opacity duration-200 group-hover:opacity-100"
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
