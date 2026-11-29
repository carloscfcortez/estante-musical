import type { Locale } from "@/i18n/config";

// Country flag for each language (inline SVG, so it looks the same on every OS).
const US_STARS = Array.from({ length: 5 }, (_, r) => Array.from({ length: 6 }, (_, c) => [1 + c * 1.85, 1.1 + r * 2.1])).flat();

export default function Flag({ locale, className = "h-3.5 w-5" }: { locale: Locale; className?: string }) {
  if (locale === "pt-BR") {
    return (
      <svg viewBox="0 0 28 20" className={`shrink-0 overflow-hidden rounded-[2px] ring-1 ring-black/10 ${className}`} aria-hidden>
        <rect width="28" height="20" fill="#009c3b" />
        <polygon points="14,2.2 25.6,10 14,17.8 2.4,10" fill="#ffdf00" />
        <circle cx="14" cy="10" r="4.6" fill="#002776" />
        <path d="M9.6 9.1 Q14 7.9 18.4 11" stroke="#fff" strokeWidth="0.8" fill="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 20" className={`shrink-0 overflow-hidden rounded-[2px] ring-1 ring-black/10 ${className}`} aria-hidden>
      <rect width="28" height="20" fill="#fff" />
      {Array.from({ length: 7 }, (_, i) => <rect key={i} y={(i * 2 * 20) / 13} width="28" height={20 / 13} fill="#b22234" />)}
      <rect width="11.2" height={(20 * 7) / 13} fill="#3c3b6e" />
      {US_STARS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.45" fill="#fff" />)}
    </svg>
  );
}
