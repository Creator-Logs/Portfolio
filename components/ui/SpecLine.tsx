import { Fragment } from "react";

// Mono caps line with `·` separators: "CARBON PLATE · 20-PLY · WATERJET-CUT". Wraps after a separator, never
// inside an item ("JAN 2026 – PRESENT" stays on one line).
export function SpecLine({ children, className = "" }: { children: string; className?: string }) {
  const parts = children.split("·").map((p) => p.trim());
  return (
    <p className={`type-label text-grey-brown ${className}`}>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <>
              <span className="mx-2 text-brown">·</span>
              <wbr />
            </>
          )}
          <span className="whitespace-nowrap">{part}</span>
        </Fragment>
      ))}
    </p>
  );
}
