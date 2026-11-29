// Logo do Estante Musical (nota musical sobre uma harpa). Fonte única: public/icon.svg.
export default function BrandMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/icon.svg" width={size} height={size} alt="" aria-hidden className={`shrink-0 ${className}`} />;
}
