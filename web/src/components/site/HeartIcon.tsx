/** Small filled heart, used next to "Support the project". */
export default function HeartIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden focusable="false">
      <path d="M12 21s-6.7-4.35-9.33-8.06C.6 9.98 2.02 5.5 6.06 5.03 8.3 4.77 9.9 6 12 8.2c2.1-2.2 3.7-3.43 5.94-3.17 4.04.47 5.46 4.95 3.39 7.91C18.7 16.65 12 21 12 21z" />
    </svg>
  );
}
