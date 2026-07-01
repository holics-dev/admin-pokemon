import { usePrivacy } from "@/contexts/privacy-context"

const MASKS: Record<string, string> = {
  text: "••••••",
  money: "R$ •••••",
  email: "••••@••••",
  cpf: "•••.•••.•••-••",
  phone: "(••) •••••-••••",
}

interface SensitiveProps {
  children: React.ReactNode
  type?: keyof typeof MASKS
  as?: React.ElementType
  className?: string
}

export function Sensitive({ children, type = "text", as: Tag, className }: SensitiveProps) {
  const { isHidden } = usePrivacy()

  if (!isHidden) {
    return Tag ? <Tag className={className}>{children}</Tag> : <>{children}</>
  }

  const mask = MASKS[type] ?? MASKS.text
  return Tag ? (
    <Tag className={className}>{mask}</Tag>
  ) : (
    <span className={className}>{mask}</span>
  )
}
