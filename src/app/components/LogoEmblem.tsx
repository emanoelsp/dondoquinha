import type React from "react"
import Image from "next/image"

interface LogoEmblemProps {
  className?: string
  size?: "sm" | "md" | "lg"
}

/**
 * Renderiza o emblema da logo enviada pelo usuário (sem a parte escrita)
 */
export function LogoEmblem({ className = "", size = "md" }: LogoEmblemProps) {
  const dimensions =
    size === "sm"
      ? "w-11 h-11"
      : size === "lg"
      ? "w-16 h-16"
      : "w-12 h-12 sm:w-14 sm:h-14"

  return (
    <div
      className={`relative ${dimensions} rounded-2xl bg-[#FAF3EF] border border-pink-200/90 shadow-xs group-hover:border-pink-300 group-hover:shadow-md flex items-center justify-center overflow-hidden p-0.5 transition-all duration-300 shrink-0 ${className}`}
    >
      <Image
        src="/imagens/logo.png?v=2"
        alt="Emblema Dondoquinha"
        width={140}
        height={140}
        unoptimized
        priority
        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
      />
    </div>
  )
}
