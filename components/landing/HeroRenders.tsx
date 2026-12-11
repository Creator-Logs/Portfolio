import Image from "next/image";
import Link from "next/link";
import { heroRenders } from "@/content/heroRenders";

// Part renders floating in front of the centred hero name. Pure CSS (no WebGL): each bobs on its own phase,
// the float stops under reduced motion. The layer ignores pointer events except on the parts themselves.
export function HeroRenders({ className = "" }: { className?: string }) {
  return (
    <ul className={`pointer-events-none ${className}`}>
      {heroRenders.map((r, i) => (
        <li key={r.id} className={`absolute ${r.place}`}>
          <Link
            href={`/projects/${r.slug}`}
            className="hero-float group pointer-events-auto block"
            style={{ animationDelay: `${i * -1.9}s`, animationDuration: `${6.5 + i}s` }}
          >
            <Image
              src={r.src}
              alt={r.label}
              width={r.w}
              height={r.h}
              priority
              sizes="(max-width: 767px) 55vw, 25vw"
              className="h-auto w-full drop-shadow-[0_24px_28px_rgba(21,19,17,0.22)] transition-transform duration-300 ease-out-expo group-hover:scale-[1.04]"
            />
            <p className="type-label mt-2 whitespace-nowrap text-center text-grey-brown transition-colors duration-200 group-hover:text-cream">
              {r.label} →
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
