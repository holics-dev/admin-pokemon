interface BrandLogoProps {
  className?: string
}

export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <div className={className}>
      <span className="font-display text-2xl font-bold tracking-tight">
        slab<span className="text-[#34D399]">.</span>
      </span>
    </div>
  )
}
