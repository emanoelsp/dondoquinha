export interface NamedColorOption {
  label: string
  value: string
  hex: string
  bgClass: string
  borderClass?: string
}

/**
 * 4 cores originais + 4 novas cores na grade rápida da página inicial e coleção
 */
export const QUICK_COLOR_OPTIONS: NamedColorOption[] = [
  { label: "Rosa", value: "Rosa", hex: "#f472b6", bgClass: "bg-pink-400" },
  { label: "Azul", value: "Azul", hex: "#60a5fa", bgClass: "bg-blue-400" },
  {
    label: "Branco",
    value: "Branco",
    hex: "#ffffff",
    bgClass: "bg-white",
    borderClass: "border border-gray-300",
  },
  { label: "Roxo", value: "Roxo", hex: "#c084fc", bgClass: "bg-purple-400" },
  // +4 cores novas adicionadas
  { label: "Vermelho", value: "Vermelho", hex: "#ef4444", bgClass: "bg-red-500" },
  { label: "Amarelo", value: "Amarelo", hex: "#facc15", bgClass: "bg-yellow-400" },
  { label: "Verde", value: "Verde", hex: "#34d399", bgClass: "bg-emerald-400" },
  { label: "Dourado", value: "Dourado", hex: "#eab308", bgClass: "bg-amber-500" },
]

/**
 * Lista completa com todas as cores principais por nome para a Paleta de Cores
 */
export const ALL_MAIN_NAMED_COLORS: NamedColorOption[] = [
  ...QUICK_COLOR_OPTIONS,
  { label: "Rosa Bebê", value: "Rosa Bebê", hex: "#fbcfe8", bgClass: "bg-pink-200" },
  { label: "Rosa Pink", value: "Rosa Pink", hex: "#db2777", bgClass: "bg-pink-600" },
  { label: "Lilás", value: "Lilás", hex: "#d8b4fe", bgClass: "bg-purple-300" },
  { label: "Lavanda", value: "Lavanda", hex: "#a78bfa", bgClass: "bg-violet-400" },
  { label: "Azul Bebê", value: "Azul Bebê", hex: "#bae6fd", bgClass: "bg-sky-200" },
  { label: "Azul Marinho", value: "Azul Marinho", hex: "#1e3a8a", bgClass: "bg-blue-900" },
  { label: "Verde Água", value: "Verde Água", hex: "#6ee7b7", bgClass: "bg-emerald-300" },
  { label: "Coral", value: "Coral", hex: "#fb7185", bgClass: "bg-rose-400" },
  { label: "Laranja", value: "Laranja", hex: "#fb923c", bgClass: "bg-orange-400" },
  {
    label: "Pérola / Off-White",
    value: "Pérola",
    hex: "#fef3c7",
    bgClass: "bg-amber-50",
    borderClass: "border border-amber-200",
  },
  { label: "Prata", value: "Prata", hex: "#cbd5e1", bgClass: "bg-slate-300" },
  { label: "Bege / Nude", value: "Bege", hex: "#fde68a", bgClass: "bg-amber-200" },
  { label: "Marrom", value: "Marrom", hex: "#92400e", bgClass: "bg-amber-800" },
  { label: "Cinza", value: "Cinza", hex: "#9ca3af", bgClass: "bg-gray-400" },
  { label: "Preto", value: "Preto", hex: "#111827", bgClass: "bg-gray-900" },
]

export const ACCESSORY_SUBCATEGORIES = [
  "Laços",
  "Tiaras",
  "Presilhas",
  "Pulseiras",
  "Bolsas",
  "Faixas",
] as const

